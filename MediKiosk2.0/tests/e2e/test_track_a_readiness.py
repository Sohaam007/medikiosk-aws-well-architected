"""End-to-end and unit verification tests for Track A AWS Readiness & Community Hub."""

from __future__ import annotations

import hashlib
import hmac
import json
from collections.abc import AsyncGenerator
from datetime import UTC, datetime
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock, patch
from uuid import uuid4

import pytest
from google.genai import errors as genai_errors
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from medikiosk.adapters.config import Settings
from medikiosk.adapters.database.engine import create_all_tables, get_engine, get_session_factory
from medikiosk.adapters.llm.gemini import GeminiAdapter
from medikiosk.adapters.messaging.sqs_ocr import SQSOCRQueueAdapter
from medikiosk.api.app import create_app
from medikiosk.api.dependencies.auth import create_jwt_token
from medikiosk.api.dependencies.container import (
    get_cache_dep,
    get_db_dep,
    get_llm_dep,
    get_settings_dep,
)
from medikiosk.domain.contracts import DocumentType
from medikiosk.domain.errors import LLMError, ValidationError
from medikiosk.ports.ocr_queue import OCRQueuePort
from medikiosk.services.ocr_service import OCRService

# Minimal 1x1 valid PNG magic header + minimal IHDR-like trailing bytes for mock tests
_VALID_PNG_BYTES = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDRfake-png-content"
_VALID_JPEG_BYTES = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01fake-jpeg-content"


def _build_test_settings(tmp_path: Path, **overrides: object) -> Settings:
    """Construct isolated Settings pointing at a temp SQLite database."""
    tmp_path.mkdir(parents=True, exist_ok=True)
    db_file = tmp_path / "track_a_test.db"
    defaults: dict[str, object] = {
        "_env_file": None,
        "database_url": f"sqlite+aiosqlite:///{db_file.as_posix()}",
        "storage_base_path": str(tmp_path / "storage"),
        "environment": "development",
        "enable_demo_sandbox_auth": True,
        "abdm_webhook_secret": "test-abdm-hmac-secret",
    }
    defaults.update(overrides)
    return Settings(**defaults)  # type: ignore[arg-type]


async def _create_app_client(
    tmp_path: Path,
    **setting_overrides: object,
) -> tuple[object, async_sessionmaker[AsyncSession], Settings]:
    settings = _build_test_settings(tmp_path, **setting_overrides)
    get_engine.cache_clear()
    engine = get_engine(settings.effective_database_url)
    await create_all_tables(engine)
    factory = get_session_factory(engine)
    app = create_app()

    async def _override_settings() -> Settings:
        return settings

    async def _override_db() -> AsyncGenerator[AsyncSession, None]:
        async with factory() as session:
            try:
                yield session
                await session.commit()
            except Exception:
                await session.rollback()
                raise

    app.dependency_overrides[get_settings_dep] = _override_settings  # type: ignore[attr-defined]
    app.dependency_overrides[get_db_dep] = _override_db  # type: ignore[attr-defined]
    return app, factory, settings


@pytest.mark.asyncio
async def test_kiosk_session_and_clinician_preview_auth_gates(tmp_path: Path) -> None:
    """Public /kiosk-session issues Kiosk_Device JWT; /clinician-preview obeys sandbox flag."""
    app, _factory, _settings = await _create_app_client(tmp_path)
    async with AsyncClient(
        transport=ASGITransport(app=app),  # type: ignore[arg-type]
        base_url="http://test",
    ) as client:
        kiosk_resp = await client.post("/api/auth/kiosk-session")
        assert kiosk_resp.status_code == 200
        kiosk_body = kiosk_resp.json()
        assert kiosk_body["role"] == "Kiosk_Device"
        assert kiosk_body["expires_in"] == 1800
        kiosk_token = kiosk_body["access_token"]

        # Kiosk token works on kiosk route
        qr_resp = await client.get(
            "/api/abdm/generate-qr",
            headers={"Authorization": f"Bearer {kiosk_token}"},
        )
        assert qr_resp.status_code == 200

        # Unauthenticated request on newly locked routes returns 401
        for method, url in (
            ("GET", "/api/abdm/generate-qr"),
            ("GET", "/api/resources/status"),
            ("GET", f"/api/audit/verify-chain/{uuid4()}"),
        ):
            unauth = await client.request(method, url)
            assert unauth.status_code == 401

        # Kiosk token cannot access clinician endpoints
        forbidden_q = await client.get(
            "/api/clinician/queue",
            headers={"Authorization": f"Bearer {kiosk_token}"},
        )
        assert forbidden_q.status_code == 403

        # Clinician preview issues staff token when enable_demo_sandbox_auth=True
        prev_resp = await client.post("/api/auth/clinician-preview")
        assert prev_resp.status_code == 200
        staff_token = prev_resp.json()["access_token"]
        ok_q = await client.get(
            "/api/clinician/queue",
            headers={"Authorization": f"Bearer {staff_token}"},
        )
        assert ok_q.status_code == 200

    # Production with enable_demo_sandbox_auth=False blocks clinician-preview with 403
    prod_app, _f2, _s2 = await _create_app_client(
        tmp_path / "prod",
        environment="production",
        enable_demo_sandbox_auth=False,
        jwt_secret="A" * 40,
        api_key="B" * 40,
    )
    async with AsyncClient(
        transport=ASGITransport(app=prod_app),  # type: ignore[arg-type]
        base_url="http://test",
    ) as prod_client:
        denied = await prod_client.post("/api/auth/clinician-preview")
        assert denied.status_code == 403
    get_engine.cache_clear()


@pytest.mark.asyncio
async def test_abdm_webhook_accepts_hmac_signature_and_rejects_bad_sig(tmp_path: Path) -> None:
    """POST /api/abdm/webhook accepts valid X-ABDM-Signature and rejects invalid signatures."""
    app, _factory, settings = await _create_app_client(tmp_path)
    kiosk_jwt = create_jwt_token(
        "kiosk-test",
        "Kiosk_Device",
        settings.effective_jwt_secret,
    )
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:  # type: ignore[arg-type]
        qr = await client.get(
            "/api/abdm/generate-qr",
            headers={"Authorization": f"Bearer {kiosk_jwt}"},
        )
        token = qr.json()["token"]
        payload = {
            "token": token,
            "abha_id": "12-3456-7890-1234",
            "name": "Aarav Test",
            "age": 42,
            "gender": "M",
        }
        raw_body = json.dumps(payload).encode("utf-8")
        sig = hmac.new(
            settings.abdm_webhook_secret.get_secret_value().encode("utf-8"),
            raw_body,
            hashlib.sha256,
        ).hexdigest()

        bad = await client.post(
            "/api/abdm/webhook",
            content=raw_body,
            headers={"Content-Type": "application/json", "X-ABDM-Signature": "sha256=deadbeef"},
        )
        assert bad.status_code == 401

        good = await client.post(
            "/api/abdm/webhook",
            content=raw_body,
            headers={"Content-Type": "application/json", "X-ABDM-Signature": f"sha256={sig}"},
        )
        assert good.status_code == 200
        assert good.json()["status"] == "ACK"
    get_engine.cache_clear()


@pytest.mark.asyncio
async def test_intake_state_recovers_after_cache_loss_and_clinician_sse_works(
    tmp_path: Path,
) -> None:
    """IntakeSession persists to DB and powers clinician queue, overview & SSE."""
    app, _factory, settings = await _create_app_client(tmp_path)
    kiosk_tok = create_jwt_token("kiosk-1", "Kiosk_Device", settings.effective_jwt_secret)
    clin_tok = create_jwt_token("doc-1", "Attending_Physician", settings.effective_jwt_secret)
    kiosk_hdr = {"Authorization": f"Bearer {kiosk_tok}"}
    clin_hdr = {"Authorization": f"Bearer {clin_tok}"}
    async with AsyncClient(
        transport=ASGITransport(app=app),  # type: ignore[arg-type]
        base_url="http://test",
    ) as client:
        start = await client.post(
            "/api/intake/start",
            json={"patient_language": "en", "department_id": "general"},
            headers=kiosk_hdr,
        )
        assert start.status_code == 201
        session_id = start.json()["session_id"]

        resp = await client.post(
            "/api/intake/respond",
            json={
                "session_id": session_id,
                "response_text": "Severe crushing chest pain radiating to left arm",
                "response_source": "text",
            },
            headers=kiosk_hdr,
        )
        assert resp.status_code == 200

        # Simulate multi-task ECS instance change / cache eviction
        cache = get_cache_dep()
        await cache.delete(f"intake:{session_id}")

        # Clinician detail + queue still hydrate red flags from SQLite/Postgres intake_state_json
        detail = await client.get(f"/api/clinician/session/{session_id}", headers=clin_hdr)
        assert detail.status_code == 200
        assert len(detail.json()["triage_alerts"]) >= 1

        q_resp = await client.get(
            "/api/clinician/queue",
            params={"department_id": "general"},
            headers=clin_hdr,
        )
        assert q_resp.status_code == 200
        row = next(e for e in q_resp.json()["entries"] if e["session_id"] == session_id)
        assert row["triage_priority"] == "critical"

        # Bounded SSE poll uses short-lived DB scope and streams queue_state event
        sse = await client.get(
            "/api/clinician/queue/live",
            params={"department_id": "general", "max_events": 1},
            headers=clin_hdr,
        )
        assert sse.status_code == 200
        assert "queue_state" in sse.text
        assert session_id in sse.text
    get_engine.cache_clear()


@pytest.mark.asyncio
async def test_ocr_magic_bytes_pdf_422_and_sqs_async_dispatch(tmp_path: Path) -> None:
    """OCRService blocks spoofing & PDFs before storage; SQS adapter queues safely."""
    llm = MagicMock()
    llm.generate_vision = AsyncMock(return_value="RX text")
    storage = MagicMock()
    storage.save = AsyncMock(return_value="k")
    doc_repo = MagicMock()
    doc_repo.save = AsyncMock()
    audit_repo = MagicMock()
    audit_repo.get_latest_sequence = AsyncMock(return_value=0)
    audit_repo.append = AsyncMock()

    svc = OCRService(llm=llm, storage=storage, document_repo=doc_repo, audit_repo=audit_repo)
    sid = uuid4()
    now = datetime.now(UTC)

    # Spoofed HTML bytes claiming PNG -> blocked before storage or LLM
    with pytest.raises(ValidationError, match="header bytes"):
        await svc.process_document(
            session_id=sid,
            image_bytes=b"<html><script>alert(1)</script></html>",
            mime_type="image/png",
            document_type=DocumentType.PRESCRIPTION,
            scan_id=uuid4(),
            scanned_at=now,
        )
    storage.save.assert_not_called()
    llm.generate_vision.assert_not_called()

    # PDF magic bytes masquerading as JPEG -> clean ValidationError before storage or LLM
    with pytest.raises(ValidationError, match="Unsupported MIME type"):
        await svc.process_document(
            session_id=sid,
            image_bytes=b"%PDF-1.7\n...",
            mime_type="image/jpeg",
            document_type=DocumentType.LAB_REPORT,
            scan_id=uuid4(),
            scanned_at=now,
        )
    storage.save.assert_not_called()

    # Valid JPEG magic succeeds
    doc = await svc.process_document(
        session_id=sid,
        image_bytes=_VALID_JPEG_BYTES,
        mime_type="image/jpeg",
        document_type=DocumentType.PRESCRIPTION,
        scan_id=uuid4(),
        scanned_at=now,
    )
    assert doc.extracted_text == "RX text"
    assert doc.processing_status == "completed"

    # SQSOCRQueueAdapter + async enqueue path + GET /api/documents/{scan_id}
    mock_sqs = MagicMock()
    mock_sqs.send_message.return_value = {"MessageId": "sqs-msg-123"}
    queue_adapter = SQSOCRQueueAdapter(
        "https://sqs.ap-south-1.amazonaws.com/123/medikiosk-ocr", client=mock_sqs
    )
    assert isinstance(queue_adapter, OCRQueuePort)

    scan_id = uuid4()
    svc_async = OCRService(
        llm=llm,
        storage=storage,
        document_repo=doc_repo,
        audit_repo=audit_repo,
        ocr_queue=queue_adapter,
    )
    queued_doc = await svc_async.enqueue_document(
        session_id=sid,
        image_bytes=_VALID_PNG_BYTES,
        mime_type="image/png",
        document_type=DocumentType.LAB_REPORT,
        scan_id=scan_id,
        scanned_at=now,
    )
    assert queued_doc.processing_status == "queued"
    assert queued_doc.extracted_text == ""
    mock_sqs.send_message.assert_called_once()
    sent_body = json.loads(mock_sqs.send_message.call_args.kwargs["MessageBody"])
    assert sent_body["scan_id"] == str(scan_id)
    assert "image" not in sent_body

    # Also check endpoint GET /api/documents/{scan_id} after real upload
    app, _factory, settings = await _create_app_client(tmp_path / "doc")
    mock_llm = MagicMock()
    mock_llm.generate_vision = AsyncMock(return_value="Tab Metformin 500mg BD")
    app.dependency_overrides[get_llm_dep] = lambda: mock_llm  # type: ignore[attr-defined]
    kiosk_tok = create_jwt_token("kiosk-doc", "Kiosk_Device", settings.effective_jwt_secret)
    clin_tok = create_jwt_token("doc-ov", "Attending_Physician", settings.effective_jwt_secret)
    kiosk_hdr = {"Authorization": f"Bearer {kiosk_tok}"}
    clin_hdr = {"Authorization": f"Bearer {clin_tok}"}
    async with AsyncClient(
        transport=ASGITransport(app=app),  # type: ignore[arg-type]
        base_url="http://test",
    ) as client:
        s_resp = await client.post(
            "/api/intake/start", json={"patient_language": "en"}, headers=kiosk_hdr
        )
        sess_uuid = s_resp.json()["session_id"]

        pdf_up = await client.post(
            "/api/documents/upload",
            files={"file": ("report.pdf", b"%PDF-1.4\n...", "application/pdf")},
            data={"session_id": sess_uuid, "document_type": "lab_report"},
            headers=kiosk_hdr,
        )
        assert pdf_up.status_code == 422

        ok_up = await client.post(
            "/api/documents/upload",
            files={"file": ("rx.png", _VALID_PNG_BYTES, "image/png")},
            data={"session_id": sess_uuid, "document_type": "prescription"},
            headers=kiosk_hdr,
        )
        assert ok_up.status_code == 200
        uploaded_scan_id = ok_up.json()["scan_id"]

        fetch_doc = await client.get(f"/api/documents/{uploaded_scan_id}", headers=kiosk_hdr)
        assert fetch_doc.status_code == 200
        assert fetch_doc.json()["scan_id"] == uploaded_scan_id

        overview = await client.get("/api/clinician/overview", headers=clin_hdr)
        assert overview.status_code == 200
        assert overview.json()["documents_processed"] >= 1
    get_engine.cache_clear()


@pytest.mark.asyncio
async def test_community_hub_anti_pii_dedup_verified_tier_corridor_and_synthesis(
    tmp_path: Path,
) -> None:
    """Community Hub seeds WB corridor, blocks PII/bots/dups, verifies visits & synthesis."""
    app, _factory, settings = await _create_app_client(tmp_path / "comm")
    kiosk_tok = create_jwt_token("kiosk-comm", "Kiosk_Device", settings.effective_jwt_secret)
    kiosk_hdr = {"Authorization": f"Bearer {kiosk_tok}"}
    async with AsyncClient(
        transport=ASGITransport(app=app),  # type: ignore[arg-type]
        base_url="http://test",
    ) as client:
        # 1. Seeded hospital directory + corridor comparison
        list_resp = await client.get("/api/community/hospitals")
        assert list_resp.status_code == 200
        body = list_resp.json()
        assert body["total_count"] >= 8
        assert any(h["hospital_id"] == "ipgmer-sskm-kolkata" for h in body["hospitals"])
        assert any(h["hospital_id"] == "burdwan-medical-college" for h in body["hospitals"])

        corr_resp = await client.get(
            "/api/community/corridor/compare",
            params={
                "district_hospital_id": "bankura-sammilani-medical",
                "kolkata_hospital_id": "ipgmer-sskm-kolkata",
            },
        )
        assert corr_resp.status_code == 200
        corr = corr_resp.json()
        assert corr["district_hospital"]["hospital_id"] == "bankura-sammilani-medical"
        assert corr["kolkata_hospital"]["hospital_id"] == "ipgmer-sskm-kolkata"
        assert isinstance(corr["wait_time_delta_mins"], int)

        # 2. Unauthenticated review post rejected
        unauth = await client.post(
            "/api/community/hospitals/ipgmer-sskm-kolkata/reviews",
            json={
                "reviewer_alias": "Caregiver-Test",
                "visit_month": "2026-10",
                "department": "Cardiology",
                "overall_rating": 5,
                "wait_time_minutes": 40,
                "hygiene_rating": 4,
                "billing_transparency_rating": 5,
                "staff_respect_rating": 5,
                "pros": "Fast cashless desk handling with printed summary.",
            },
        )
        assert unauth.status_code == 401

        # 3. Honeypot rejected
        bot_resp = await client.post(
            "/api/community/hospitals/ipgmer-sskm-kolkata/reviews",
            headers=kiosk_hdr,
            json={
                "reviewer_alias": "BotAccount",
                "visit_month": "2026-10",
                "department": "Cardiology",
                "overall_rating": 5,
                "wait_time_minutes": 20,
                "hygiene_rating": 5,
                "billing_transparency_rating": 5,
                "staff_respect_rating": 5,
                "pros": "Automated spam content here",
                "honeypot_website": "http://spam.example.com",
            },
        )
        assert bot_resp.status_code == 422

        # 4. PII phone/email/ABHA blocked without echoing
        pii_resp = await client.post(
            "/api/community/hospitals/ipgmer-sskm-kolkata/reviews",
            headers=kiosk_hdr,
            json={
                "reviewer_alias": "Caregiver-Nadia",
                "visit_month": "2026-10",
                "department": "Cardiology",
                "overall_rating": 4,
                "wait_time_minutes": 60,
                "hygiene_rating": 4,
                "billing_transparency_rating": 4,
                "staff_respect_rating": 4,
                "pros": "Call me at +919876543210 or email pii@example.com about my stay.",
            },
        )
        assert pii_resp.status_code == 422
        assert "9876543210" not in pii_resp.text
        assert "pii@example.com" not in pii_resp.text

        # 5. Start real MediKiosk session -> submit Verified Kiosk Visit review
        s_resp = await client.post(
            "/api/intake/start", json={"patient_language": "en"}, headers=kiosk_hdr
        )
        sess_uuid = s_resp.json()["session_id"]

        review_payload = {
            "reviewer_alias": "VerifiedPatient-Burdwan",
            "visit_month": "2026-11",
            "department": "Cardiology OPD",
            "overall_rating": 5,
            "wait_time_minutes": 55,
            "hygiene_rating": 5,
            "billing_transparency_rating": 5,
            "staff_respect_rating": 5,
            "swasthya_sathi_honored": True,
            "pmjay_honored": True,
            "oop_cost_inr": 250,
            "pros": "Swasthya Sathi desk honored cashless ECG and MediKiosk summary sped triage.",
            "cautions": "Carry photocopy of referral slip to Counter 2 early morning.",
            "session_id": sess_uuid,
        }
        ok_rev = await client.post(
            "/api/community/hospitals/ipgmer-sskm-kolkata/reviews",
            headers=kiosk_hdr,
            json=review_payload,
        )
        assert ok_rev.status_code == 201
        rev_data = ok_rev.json()
        assert rev_data["review"]["verification_tier"] == "verified_kiosk_visit"
        assert rev_data["updated_hospital"]["verified_reviews_count"] >= 1

        # 6. Duplicate review blocked
        dup_rev = await client.post(
            "/api/community/hospitals/ipgmer-sskm-kolkata/reviews",
            headers=kiosk_hdr,
            json=review_payload,
        )
        assert dup_rev.status_code == 422

        # 7. Deterministic offline synthesis works seamlessly without Gemini API key
        syn_resp = await client.get("/api/community/hospitals/ipgmer-sskm-kolkata/synthesis")
        assert syn_resp.status_code == 200
        assert syn_resp.json()["generated_by"] == "deterministic-fallback"
        assert syn_resp.json()["verified_sample_size"] >= 1
    get_engine.cache_clear()


@pytest.mark.asyncio
async def test_gemini_adapter_hardening_400_fast_fail_and_429_backoff() -> None:
    """GeminiAdapter fails fast on 400/403, retries jittered on 429, and bounds input tokens."""
    adapter = GeminiAdapter(
        api_key="live-test-key",
        max_input_tokens=500,
        max_rate_limit_retries=2,
        request_timeout_seconds=5.0,
    )
    # Over-limit token estimate rejected before calling client
    with pytest.raises(LLMError, match="exceed ceiling"):
        await adapter.generate("word " * 600, system="short")

    client = MagicMock()
    adapter._client = client

    # 400 INVALID_ARGUMENT fails fast (1 call, 0 retries)
    client.aio.models.generate_content = AsyncMock(
        side_effect=genai_errors.APIError(400, {"error": {"message": "bad request"}})
    )
    with patch("medikiosk.adapters.llm.gemini.asyncio.sleep", new_callable=AsyncMock) as mock_sleep:
        with pytest.raises(LLMError):
            await adapter.generate("hi", system="sys")
    assert client.aio.models.generate_content.await_count == 1
    mock_sleep.assert_not_awaited()

    # 429 transient then succeeds on retry 2
    ok_resp = MagicMock()
    ok_resp.text = "Recovered answer"
    client.aio.models.generate_content = AsyncMock(
        side_effect=[genai_errors.APIError(429, {"error": {"message": "quota"}}), ok_resp]
    )
    with patch("medikiosk.adapters.llm.gemini.asyncio.sleep", new_callable=AsyncMock) as mock_sleep:
        out = await adapter.generate("hi", system="sys")
    assert out == "Recovered answer"
    assert client.aio.models.generate_content.await_count == 2
    mock_sleep.assert_awaited_once()
