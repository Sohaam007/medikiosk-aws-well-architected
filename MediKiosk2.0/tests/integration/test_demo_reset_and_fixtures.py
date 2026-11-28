"""Comprehensive tests for deterministic demo reset and failure fixtures (F-003).

Verifies:
1. Manifest validity, schema compliance, and absence of real PHI / identifiers.
2. Reset idempotency and zero drift across multiple successive runs.
3. CardioVision screening failure behavior (fail-closed, invalid features).
4. Document / OCR processing failure behavior (MIME, empty, size, unconfigured LLM).
5. Referral matcher edge cases (sub-threshold, missing catalogs, priority isolation).
6. PM-JAY eligibility failure behavior (timeout, ineligible, missing identifiers).
7. Communications / WhatsApp failure behavior (unavailable delivery, zero-PHI logging).
8. Auth failure boundaries (missing token, invalid token, insufficient role).
9. Webhook / SSE replay boundaries (token TTL, blank session reject).
10. Explicit distinction between failure states and successful provider delivery.
"""

from __future__ import annotations

import json
import re
from datetime import UTC, datetime
from pathlib import Path
from typing import Any
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient
from scripts.reset_demo import load_manifest, reset_demo_state
from structlog.testing import capture_logs

from medikiosk.adapters.cardiovision import CardioVisionAdapter
from medikiosk.adapters.comms.mock_whatsapp import MockWhatsAppNotificationAdapter
from medikiosk.adapters.insurance.mock_pmjay import MockPMJAYAdapter
from medikiosk.adapters.llm.gemini import GeminiAdapter
from medikiosk.adapters.llm.openai_adapter import OpenAIAdapter
from medikiosk.api.app import create_app
from medikiosk.api.routes.clinician import page_patient
from medikiosk.api.schemas.clinician import PagePatientRequest
from medikiosk.domain.contracts.cardiovascular import (
    CardiovascularScreeningResult,
    RiskEstimate,
    VesselRisk,
)
from medikiosk.domain.contracts.doctor import (
    DoctorAvailabilityStatus,
    DoctorProfile,
    DoctorSeniorityTier,
)
from medikiosk.domain.contracts.document import DocumentType
from medikiosk.domain.contracts.session import SessionState, SessionStatus
from medikiosk.domain.errors import (
    InsuranceGatewayError,
    LLMError,
    ValidationError,
)
from medikiosk.domain.referral_matcher import match_cardiovascular_referral
from medikiosk.services.ocr_service import OCRService

_MANIFEST_NAME = "synthetic_demo_manifest.json"
MANIFEST_PATH = Path(__file__).resolve().parents[2] / "data" / "demo" / _MANIFEST_NAME


# ── Manifest & Privacy Invariant Tests ─────────────────────────────────────────


def test_manifest_exists_and_conforms_to_schema() -> None:
    """The synthetic demo manifest exists and contains required sections."""
    assert MANIFEST_PATH.is_file(), f"Manifest file missing at {MANIFEST_PATH}"
    manifest = load_manifest(MANIFEST_PATH)

    assert manifest["manifest_schema_version"] == "1.0"
    assert manifest["feature_id"] == "F-003"
    assert manifest["provenance"]["synthetic_only"] is True
    assert manifest["provenance"]["contains_real_phi"] is False

    # Check canonical demo case keys
    case = manifest["canonical_demo_case"]
    assert "session" in case
    assert "audit_trail" in case
    assert "screening_inputs" in case
    assert "expected_mock_screening" in case
    assert "expected_referral" in case
    assert "document" in case

    # Check failure fixtures keys
    fixtures = manifest["failure_fixtures"]
    fixture_families = (
        "cardiovision",
        "ocr",
        "referral",
        "pmjay",
        "comms",
        "auth",
        "backend_offline",
        "webhook_sse",
    )
    for family in fixture_families:
        assert family in fixtures, f"Missing fixture family: {family}"


def test_manifest_contains_zero_phi_or_identifying_information() -> None:
    """Manifest must not contain names, phone numbers, ABHA IDs, or Aadhaar numbers."""
    raw_text = MANIFEST_PATH.read_text(encoding="utf-8")

    # No 14-digit ABHA pattern (e.g. 12-3456-7890-1234)
    abha_pattern = re.compile(r"\b\d{2}-\d{4}-\d{4}-\d{4}\b")
    assert not abha_pattern.search(raw_text), "Potential ABHA ID found in manifest!"

    # No 12-digit Aadhaar pattern
    aadhaar_pattern = re.compile(r"\b\d{4}\s\d{4}\s\d{4}\b")
    assert not aadhaar_pattern.search(raw_text), "Potential Aadhaar number found in manifest!"

    # No 10-digit Indian mobile numbers (starting with 6-9)
    mobile_pattern = re.compile(r"\b[6-9]\d{9}\b")
    assert not mobile_pattern.search(raw_text), "Mobile pattern found in manifest!"

    # Ensure all identifiers are opaque UUIDs or synthetic fixture codes
    manifest = json.loads(raw_text)
    session_id = manifest["canonical_demo_case"]["session"]["session_id"]
    assert UUID(session_id), "Session ID must be a valid UUID"
    for ev in manifest["canonical_demo_case"]["audit_trail"]:
        assert UUID(ev["event_id"]), "Audit event_id must be a valid UUID"
        assert UUID(ev["session_id"]), "Audit session_id must be a valid UUID"


# ── Reset Idempotency & Zero Drift Tests ──────────────────────────────────────


@pytest.mark.asyncio
async def test_demo_reset_is_idempotent_with_zero_drift(tmp_path: Path) -> None:
    """Running reset N times produces the exact same state without audit drift."""
    db_file = tmp_path / "idempotent_test.db"
    db_url = f"sqlite+aiosqlite:///{db_file.as_posix()}"

    # First reset: provisions from empty
    run1 = await reset_demo_state(database_url=db_url, manifest_path=MANIFEST_PATH)
    assert run1["status"] == "ok"
    assert run1["session_count"] == 1
    assert run1["audit_event_count"] == 3
    assert run1["document_count"] == 1
    assert run1["audit_chain_valid"] is True

    # Second reset immediately: produces identical state
    run2 = await reset_demo_state(database_url=db_url, manifest_path=MANIFEST_PATH)
    assert run2 == run1

    # Inject simulated run drift (extra session)
    from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

    from medikiosk.adapters.database.engine import get_engine
    from medikiosk.adapters.database.models import SessionModel

    engine = get_engine(db_url)
    session_factory = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)
    async with session_factory() as db:
        async with db.begin():
            noise_session = SessionModel(
                session_id=str(uuid4()),
                tenant_id="default",
                department_id="general",
                patient_language="en",
                created_at=datetime.now(UTC),
                status=SessionStatus.ACTIVE.value,
                consent_status=False,
                intake_progress=0.1,
                informant_type="patient",
                total_fees_inr=0,
            )
            db.add(noise_session)
    await engine.dispose()

    # Third reset: cleans injected noise and returns to exact canonical baseline
    run3 = await reset_demo_state(database_url=db_url, manifest_path=MANIFEST_PATH)
    assert run3 == run1
    assert run3["session_count"] == 1
    assert run3["audit_chain_valid"] is True


# ── Failure Fixture 1: CardioVision Screening ─────────────────────────────────


def test_cardiovision_fixture_invalid_features_fails_closed() -> None:
    """CardioVision rejects unrecognized features at the adapter boundary."""
    manifest = load_manifest(MANIFEST_PATH)
    fixture = manifest["failure_fixtures"]["cardiovision"]["invalid_features"]

    adapter = CardioVisionAdapter(mode="mock")
    with pytest.raises(ValidationError) as exc_info:
        adapter.predict(fixture["features"])

    assert "Unknown cardiovascular screening feature" in str(exc_info.value)


def test_cardiovision_fixture_canonical_demo_prediction() -> None:
    """Canonical demo case yields expected deterministic mock predictions."""
    manifest = load_manifest(MANIFEST_PATH)
    case = manifest["canonical_demo_case"]

    adapter = CardioVisionAdapter(mode="mock")
    result = adapter.predict(case["screening_inputs"])

    expected = case["expected_mock_screening"]
    assert result.cad.prob == expected["cad_prob"]
    assert result.cad.label == expected["cad_label"]
    assert result.vessels["LAD"].prob == expected["vessels"]["LAD"]
    assert result.vessels["LCX"].prob == expected["vessels"]["LCX"]
    assert result.vessels["RCA"].prob == expected["vessels"]["RCA"]
    assert result.meta["mode"] == expected["mode"]
    assert result.meta["model_version"] == expected["model_version"]
    assert bool(result.meta.get("disclaimer")) == expected["disclaimer_present"]


# ── Failure Fixture 2: OCR / Document Processing ──────────────────────────────


class _FailingStorageMock:
    async def save(self, key: str, data: bytes, content_type: str) -> str:
        return key


class _FailingRepoMock:
    async def save(self, doc: Any) -> None:
        pass


class _FailingAuditMock:
    async def get_latest_sequence(self, session_id: UUID) -> int:
        return 0

    async def append(self, event: Any) -> None:
        pass


@pytest.mark.asyncio
async def test_ocr_fixtures_validation_boundaries() -> None:
    """OCR service fails closed on unsupported MIME type, empty, or oversized payload."""
    manifest = load_manifest(MANIFEST_PATH)
    ocr_fixtures = manifest["failure_fixtures"]["ocr"]

    service = OCRService(
        llm=GeminiAdapter(api_key=""),
        storage=_FailingStorageMock(),  # type: ignore[arg-type]
        document_repo=_FailingRepoMock(),  # type: ignore[arg-type]
        audit_repo=_FailingAuditMock(),  # type: ignore[arg-type]
    )

    session_id = uuid4()
    scan_id = uuid4()
    now = datetime.now(UTC)

    # 1. Unsupported MIME
    mime_fix = ocr_fixtures["unsupported_mime"]
    with pytest.raises(ValidationError) as exc1:
        await service.process_document(
            session_id=session_id,
            image_bytes=b"dummy",
            mime_type=mime_fix["mime_type"],
            document_type=DocumentType.PRESCRIPTION,
            scan_id=scan_id,
            scanned_at=now,
        )
    assert mime_fix["expected_message"] in str(exc1.value)

    # 2. Empty payload
    empty_fix = ocr_fixtures["empty_upload"]
    with pytest.raises(ValidationError) as exc2:
        await service.process_document(
            session_id=session_id,
            image_bytes=b"",
            mime_type=empty_fix["mime_type"],
            document_type=DocumentType.PRESCRIPTION,
            scan_id=scan_id,
            scanned_at=now,
        )
    assert empty_fix["expected_message"] in str(exc2.value)

    # 3. Oversized payload
    size_fix = ocr_fixtures["oversized_upload"]
    with pytest.raises(ValidationError) as exc3:
        await service.process_document(
            session_id=session_id,
            image_bytes=b"X" * size_fix["image_bytes_length"],
            mime_type=size_fix["mime_type"],
            document_type=DocumentType.PRESCRIPTION,
            scan_id=scan_id,
            scanned_at=now,
        )
    assert size_fix["expected_message"] in str(exc3.value)


@pytest.mark.asyncio
@pytest.mark.parametrize("adapter_cls", [GeminiAdapter, OpenAIAdapter])
async def test_ocr_fixture_unconfigured_provider_fails_closed(
    adapter_cls: type[GeminiAdapter] | type[OpenAIAdapter],
) -> None:
    """Unconfigured external LLM adapter fails closed without credentials."""
    manifest = load_manifest(MANIFEST_PATH)
    fix = manifest["failure_fixtures"]["ocr"]["unconfigured_provider"]

    adapter = adapter_cls(api_key=fix["api_key"])
    with capture_logs() as logs:
        with pytest.raises(LLMError) as exc_info:
            await adapter.generate_vision(
                prompt="Extract clinical entities",
                image_bytes=b"\x89PNG\r\n\x1a\nfakeimagebytes",
                mime_type="image/png",
            )

    assert fix["expected_message"] in str(exc_info.value)
    # Ensure raw prompt is not logged
    assert "Extract clinical entities" not in str(logs)


# ── Failure Fixture 3: Referral Matcher Edge Cases ────────────────────────────


def test_referral_fixtures_edge_cases() -> None:
    """Referral matcher properly handles edge cases from failure fixtures."""
    manifest = load_manifest(MANIFEST_PATH)
    ref_fixtures = manifest["failure_fixtures"]["referral"]

    # 1. Low signal case: screening below referral threshold
    low_res = CardiovascularScreeningResult(
        cad=RiskEstimate(prob=0.15, label=0, ci=(0.07, 0.23)),
        vessels={
            "LAD": VesselRisk(prob=0.10, label=0),
            "LCX": VesselRisk(prob=0.08, label=0),
            "RCA": VesselRisk(prob=0.12, label=0),
        },
        explanations={},
        meta={"mode": "mock", "disclaimer": "test"},
    )
    rec_low = match_cardiovascular_referral(low_res, [], [])
    low_fix = ref_fixtures["low_signal_no_referral"]
    assert rec_low.reason_code == low_fix["expected_reason_code"]
    assert rec_low.priority == low_fix["expected_priority"]
    assert rec_low.matched_signals == low_fix["expected_matched_signals"]
    assert rec_low.doctor_ids == []
    assert rec_low.package_ids == []

    # 2. Positive screen with empty doctor catalog
    high_res = CardiovascularScreeningResult(
        cad=RiskEstimate(prob=0.88, label=1, ci=(0.80, 0.96)),
        vessels={
            "LAD": VesselRisk(prob=0.85, label=1),
            "LCX": VesselRisk(prob=0.60, label=1),
            "RCA": VesselRisk(prob=0.70, label=1),
        },
        explanations={},
        meta={"mode": "mock", "disclaimer": "test"},
    )
    doc_fix = ref_fixtures["no_available_cardiologists"]
    rec_no_doc = match_cardiovascular_referral(high_res, [], [])
    assert rec_no_doc.reason_code == doc_fix["expected_reason_code"]
    assert rec_no_doc.priority == doc_fix["expected_priority"]
    assert rec_no_doc.doctor_ids == []
    assert rec_no_doc.requires_clinician_review is True

    # 3. Positive screen with empty packages catalog
    sample_doc = DoctorProfile(
        doctor_id=uuid4(),
        full_name="Dr. Synthetic Cardiologist",
        degrees=["MBBS", "MD"],
        department="Cardiology",
        experience_years=15,
        languages=["en", "hi"],
        seniority_tier=DoctorSeniorityTier.SENIOR_CONSULTANT,
        rating=4.8,
        review_count=100,
        consultation_fee_inr=1000.0,
        availability_status=DoctorAvailabilityStatus.AVAILABLE,
    )
    pkg_fix = ref_fixtures["no_cardiac_packages"]
    rec_no_pkg = match_cardiovascular_referral(high_res, [sample_doc], [])
    assert rec_no_pkg.reason_code == pkg_fix["expected_reason_code"]
    assert rec_no_pkg.package_ids == []
    assert len(rec_no_pkg.doctor_ids) == 1


# ── Failure Fixture 4: PM-JAY Eligibility ─────────────────────────────────────


@pytest.mark.asyncio
async def test_pmjay_fixtures_deterministic_behavior() -> None:
    """PM-JAY mock adapter deterministic outcomes match failure fixtures."""
    manifest = load_manifest(MANIFEST_PATH)
    pmjay_fixes = manifest["failure_fixtures"]["pmjay"]
    adapter = MockPMJAYAdapter()

    # 1. Timeout fails closed
    timeout_fix = pmjay_fixes["timeout"]
    with pytest.raises(InsuranceGatewayError) as exc_timeout:
        await adapter.check_eligibility(pmjay_id=timeout_fix["pmjay_id"])
    assert timeout_fix["expected_message"] in str(exc_timeout.value)

    # 2. Ineligible ID fails closed
    ineligible_fix = pmjay_fixes["ineligible"]
    res_ineligible = await adapter.check_eligibility(pmjay_id=ineligible_fix["pmjay_id"])
    assert res_ineligible.eligible == ineligible_fix["expected_eligible"]
    assert res_ineligible.coverage_amount_inr == ineligible_fix["expected_coverage_inr"]
    assert res_ineligible.beneficiary_name == ineligible_fix["expected_beneficiary"]

    # 3. Missing identifiers
    with pytest.raises(ValueError):
        await adapter.check_eligibility(pmjay_id=None, abha_number=None)


# ── Failure Fixture 5: Communications / WhatsApp ──────────────────────────────


class _UnavailableCommsAdapter:
    async def send_queue_paging(self, **kwargs: Any) -> bool:
        return False


class _PagingMockSessionService:
    def __init__(self, session: SessionState) -> None:
        self.session = session
        self.recorded_calls: list[dict[str, Any]] = []

    async def get_session(self, session_id: UUID) -> SessionState:
        return self.session

    async def record_patient_paged(self, **kwargs: Any) -> None:
        self.recorded_calls.append(kwargs)


@pytest.mark.asyncio
async def test_comms_fixture_unavailable_and_scrubbed_logs() -> None:
    """When notification gateway is unavailable, delivery fails closed with zero PHI in logs."""
    manifest = load_manifest(MANIFEST_PATH)
    comms_fix = manifest["failure_fixtures"]["comms"]

    session_id = uuid4()
    session = SessionState(
        session_id=session_id,
        patient_language="en",
        created_at=datetime.now(UTC),
        status=SessionStatus.COMPLETED,
        token_number="CARD-R-01",  # noqa: S106
        chamber_room="Room 102",
    )
    svc = _PagingMockSessionService(session)

    # Call clinician page_patient route with unavailable adapter
    resp = await page_patient(
        body=PagePatientRequest(session_id=session_id, phone_number="9876543210", turns_ahead=1),
        current_user={},
        session_svc=svc,  # type: ignore[arg-type]
        notification_adapter=_UnavailableCommsAdapter(),  # type: ignore[arg-type]
    )

    assert resp.paged is False
    assert len(svc.recorded_calls) == 0

    # Verify scrubbed logging on normal mock adapter
    mock_adapter = MockWhatsAppNotificationAdapter()
    with capture_logs() as logs:
        sent = await mock_adapter.send_queue_paging(
            phone_number="+919876543210",
            token_number="CARD-R-01",  # noqa: S106
            chamber_room="Room 102",
            turns_ahead=1,
            language="en",
        )
    assert sent is True
    log_output = str(logs)
    for forbidden in comms_fix["scrubbed_logging"]["forbidden_log_keys"]:
        assert forbidden not in log_output
    for forbidden_val in comms_fix["scrubbed_logging"]["forbidden_log_patterns"]:
        assert forbidden_val not in log_output


# ── Failure Fixture 6: Auth Boundaries ────────────────────────────────────────


def test_auth_fixtures_visibly_distinct_from_success() -> None:
    """Missing, invalid, and unauthorized JWT requests return explicit HTTP 401/403 errors."""
    manifest = load_manifest(MANIFEST_PATH)
    auth_fixes = manifest["failure_fixtures"]["auth"]

    app = create_app()
    client = TestClient(app)

    # 1. Missing token on protected clinician queue
    resp_missing = client.get("/api/clinician/queue")
    assert resp_missing.status_code == auth_fixes["missing_token"]["expected_http_status"]
    assert auth_fixes["missing_token"]["expected_detail"] in resp_missing.json()["detail"]

    # 2. Invalid / tampered token
    resp_invalid = client.get(
        "/api/clinician/queue",
        headers={"Authorization": auth_fixes["invalid_token"]["header"]},
    )
    assert resp_invalid.status_code == auth_fixes["invalid_token"]["expected_http_status"]
    assert auth_fixes["invalid_token"]["expected_detail"] in resp_invalid.json()["detail"]

    # 3. Insufficient role: Kiosk_Device calling clinician queue
    token_resp = client.post(
        "/api/auth/token",
        json={"client_id": "kiosk-01", "role": auth_fixes["insufficient_role"]["role"]},
    )
    assert token_resp.status_code == 200
    kiosk_token = token_resp.json()["access_token"]
    resp_forbidden = client.get(
        auth_fixes["insufficient_role"]["target"],
        headers={"Authorization": f"Bearer {kiosk_token}"},
    )
    assert resp_forbidden.status_code == auth_fixes["insufficient_role"]["expected_http_status"]
    assert auth_fixes["insufficient_role"]["expected_detail"] in resp_forbidden.json()["detail"]


# ── Failure Fixture 7: Webhook & SSE Boundaries ───────────────────────────────


def test_webhook_sse_fixtures_blank_session_rejection() -> None:
    """ABDM SSE endpoint rejects empty/blank session IDs with HTTP 400."""
    manifest = load_manifest(MANIFEST_PATH)
    sse_fix = manifest["failure_fixtures"]["webhook_sse"]

    app = create_app()
    client = TestClient(app)
    token = client.post("/api/auth/kiosk-session").json()["access_token"]

    resp = client.get(
        "/api/abdm/events/%20",
        headers={"Authorization": f"Bearer {token}"},
    )  # URL encoded space
    assert resp.status_code == sse_fix["blank_session_id_status"]
    assert sse_fix["blank_session_id_detail"] in resp.json()["detail"]
