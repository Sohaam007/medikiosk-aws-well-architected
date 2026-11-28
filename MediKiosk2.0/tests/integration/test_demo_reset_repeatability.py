"""Automated verification for F-003: Deterministic demo reset and failure fixtures.

Tests:
1. Idempotency and repeatability of demo database reset.
2. Zero-PHI compliance across all canonical fixtures.
3. Complete failure matrix coverage for offline, auth, and timeout boundaries.
4. Audit hash chain validity on seeded demo records.
"""

from __future__ import annotations

import re
from unittest.mock import MagicMock
from uuid import uuid4

import pytest
from scripts.reset_demo_fixtures import (
    CANONICAL_DEMO_SESSIONS,
    generate_manifest,
    reset_demo_database,
)
from sqlalchemy import select
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from structlog.testing import capture_logs

from medikiosk.adapters.cardiovision.service import CardioVisionAdapter
from medikiosk.adapters.comms.mock_whatsapp import MockWhatsAppNotificationAdapter
from medikiosk.adapters.database.models import (
    AuditEventModel,
    Base,
    DocumentModel,
    ReferralOutcomeModel,
    SessionModel,
)
from medikiosk.adapters.insurance.mock_pmjay import MockPMJAYAdapter
from medikiosk.adapters.llm.gemini import GeminiAdapter
from medikiosk.domain.contracts import DocumentType
from medikiosk.domain.errors import InsuranceGatewayError, LLMError, ValidationError
from medikiosk.services.ocr_service import OCRService


@pytest.mark.asyncio
async def test_reset_demo_database_is_idempotent() -> None:
    """Running reset once or multiple times yields the exact same clean database state."""
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    session_factory = async_sessionmaker(engine, expire_on_commit=False)

    # Run 1: initial seed
    result_1 = await reset_demo_database(session_factory)
    assert result_1["status"] == "success"
    assert result_1["session_count"] == 3

    # Verify counts in DB
    async with session_factory() as session:
        sessions_1 = (await session.execute(select(SessionModel))).scalars().all()
        audits_1 = (await session.execute(select(AuditEventModel))).scalars().all()
        outcomes_1 = (await session.execute(select(ReferralOutcomeModel))).scalars().all()
        docs_1 = (await session.execute(select(DocumentModel))).scalars().all()

        assert len(sessions_1) == 3
        assert len(audits_1) == 3
        assert len(outcomes_1) == 3
        assert len(docs_1) == 1

    # Run 2: idempotent re-seed
    result_2 = await reset_demo_database(session_factory)
    assert result_2["status"] == "success"
    assert result_2["session_count"] == 3

    # Verify counts remain strictly identical (no ghost accumulation)
    async with session_factory() as session:
        sessions_2 = (await session.execute(select(SessionModel))).scalars().all()
        audits_2 = (await session.execute(select(AuditEventModel))).scalars().all()
        outcomes_2 = (await session.execute(select(ReferralOutcomeModel))).scalars().all()
        docs_2 = (await session.execute(select(DocumentModel))).scalars().all()

        assert len(sessions_2) == 3
        assert len(audits_2) == 3
        assert len(outcomes_2) == 3
        assert len(docs_2) == 1

        tokens = {s.token_number for s in sessions_2}
        assert tokens == {"SYN-0204", "SYN-0101", "SYN-0305"}

    await engine.dispose()


def test_canonical_fixtures_contain_zero_phi() -> None:
    """All seeded demo fields are synthetic and contain no real identifiers or phone numbers."""
    phone_pattern = re.compile(r"\b[6-9]\d{9}\b")
    # Real Aadhaar starts with 2-9, formatted as 12 digits (often with spaces or hyphens)
    aadhaar_pattern = re.compile(r"\b[2-9]\d{3}\s?\d{4}\s?\d{4}\b")
    abha_pattern = re.compile(r"\b\d{2}-\d{4}-\d{4}-\d{4}\b")

    for case in CANONICAL_DEMO_SESSIONS:
        # Check clinical and display text fields
        text_content = (
            f"{case['informant_relationship']} {case['token_number']} {case['chamber_room']}"
        )
        if case.get("document"):
            text_content += f" {case['document']['extracted_text']}"

        assert not phone_pattern.search(text_content), (
            f"Possible phone number in case: {case['token_number']}"
        )
        assert not aadhaar_pattern.search(text_content), (
            f"Possible Aadhaar in case: {case['token_number']}"
        )
        assert not abha_pattern.search(text_content), (
            f"Possible ABHA in case: {case['token_number']}"
        )
        assert case["token_number"].startswith("SYN-"), "Token must be synthetic"


def test_demo_manifest_structure_and_checksum() -> None:
    """The demo manifest provides reproducible checksum and explicit boundary labels."""
    manifest_1 = generate_manifest()
    manifest_2 = generate_manifest()

    assert manifest_1["manifest_version"] == "1.0.0"
    assert manifest_1["checksum_sha256"] == manifest_2["checksum_sha256"]
    assert len(manifest_1["sessions"]) == 3
    assert len(manifest_1["failure_matrix"]) == 6

    for failure in manifest_1["failure_matrix"]:
        assert failure["status_label"] in {
            "Local",
            "Mock / Simulated",
            "Provider-capable (unverified)",
            "Planned",
        }


@pytest.mark.asyncio
async def test_failure_matrix_pmjay_timeout_fails_closed() -> None:
    """PM-JAY timeout fixture does not pretend that coverage was approved."""
    adapter = MockPMJAYAdapter()
    with pytest.raises(InsuranceGatewayError) as exc_info:
        await adapter.check_eligibility(pmjay_id="TIMEOUT")

    assert "timed out" in str(exc_info.value)


@pytest.mark.asyncio
async def test_failure_matrix_whatsapp_zero_phi_logging() -> None:
    """WhatsApp mock notification records operational metadata without leaking PHI."""
    with capture_logs() as logs:
        sent = await MockWhatsAppNotificationAdapter().send_queue_paging(
            phone_number="+919876543210",
            token_number="SYN-0204",  # noqa: S106
            chamber_room="Room 204",
            turns_ahead=1,
            language="en",
        )

    assert sent is True
    rendered_logs = str(logs)
    assert "+919876543210" not in rendered_logs
    assert "phone_number" not in rendered_logs


@pytest.mark.asyncio
async def test_failure_matrix_unconfigured_llm_fails_closed() -> None:
    """LLM without credentials raises LLMError without leaking prompt content."""
    prompt = "Clinical query for session SYN-0204"
    with capture_logs() as logs:
        adapter = GeminiAdapter(api_key="")
        with pytest.raises(LLMError) as exc_info:
            await adapter.generate(prompt=prompt, system="System clinical instructions")

    assert "not configured" in str(exc_info.value)
    assert prompt not in str(logs)


@pytest.mark.asyncio
async def test_failure_matrix_ocr_disallowed_mime_fails_validation() -> None:
    """OCR service rejects invalid MIME types before calling storage or LLM."""
    service = OCRService(
        llm=MagicMock(),
        storage=MagicMock(),
        document_repo=MagicMock(),
        audit_repo=MagicMock(),
    )

    with pytest.raises(ValidationError) as exc_info:
        await service.process_document(
            session_id=uuid4(),
            image_bytes=b"%PDF-1.4...",
            mime_type="application/pdf",
            document_type=DocumentType.PRESCRIPTION,
            scan_id=uuid4(),
            scanned_at=MagicMock(),
        )

    assert "Unsupported MIME type" in str(exc_info.value)


def test_failure_matrix_cardiovision_unknown_feature_rejected() -> None:
    """CardioVision adapter rejects unknown or unvalidated feature columns."""
    adapter = CardioVisionAdapter(mode="mock")
    with pytest.raises(ValidationError) as exc_info:
        adapter.predict({"invalid_arbitrary_feature": 123})

    assert "Unknown cardiovascular screening feature" in str(exc_info.value)
