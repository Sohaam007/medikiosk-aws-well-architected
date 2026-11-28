"""Unit tests for PharmaSafetyService."""

from __future__ import annotations

from datetime import UTC, datetime
from unittest.mock import AsyncMock, MagicMock
from uuid import uuid4

import pytest

from medikiosk.domain.contracts.document import DocumentScan, DocumentType
from medikiosk.domain.contracts.session import InformantType, SessionState, SessionStatus
from medikiosk.services.pharma_safety_service import PharmaSafetyService


@pytest.mark.asyncio
async def test_verify_safety_clean_prescription() -> None:
    session_repo = MagicMock()
    document_repo = MagicMock()
    audit_repo = MagicMock()
    audit_repo.get_latest_sequence = AsyncMock(return_value=0)
    audit_repo.append = AsyncMock()

    service = PharmaSafetyService(
        session_repo=session_repo,
        document_repo=document_repo,
        audit_repo=audit_repo,
    )

    report, education, requires_override = await service.verify_safety(
        session_id=None,
        prescribed_medications=["Metoprolol 25mg"],
        existing_medications=[],
        allergies=[],
        vitals={"pulse": 75, "systolic": 120, "diastolic": 80},
        language="en",
    )

    assert report.is_safe is True
    assert report.severity == "SAFE"
    assert requires_override is False
    assert len(education) == 1
    assert education[0].drug_class == "Beta-Blocker"


@pytest.mark.asyncio
async def test_verify_safety_critical_contraindication_ddi() -> None:
    session_repo = MagicMock()
    session_repo.get = AsyncMock(return_value=None)
    document_repo = MagicMock()
    document_repo.list_for_session = AsyncMock(return_value=[])
    audit_repo = MagicMock()
    audit_repo.get_latest_sequence = AsyncMock(return_value=1)
    audit_repo.append = AsyncMock()

    service = PharmaSafetyService(
        session_repo=session_repo,
        document_repo=document_repo,
        audit_repo=audit_repo,
    )

    # Co-prescription of Anticoagulant (Eliquis) + NSAID (Combiflam)
    report, education, requires_override = await service.verify_safety(
        session_id=uuid4(),
        prescribed_medications=["Combiflam 400mg"],
        existing_medications=["Eliquis 5mg"],
        allergies=[],
        language="hi",
    )

    assert report.is_safe is False
    assert report.severity == "CRITICAL_CONTRAINDICATION"
    assert requires_override is True
    assert any(a.rule_id == "RULE-DDI-001" for a in report.alerts)
    assert len(education) == 1
    assert education[0].language == "hi"
    audit_repo.append.assert_called_once()


@pytest.mark.asyncio
async def test_verify_safety_with_ocr_documents() -> None:
    session_id = uuid4()
    session_repo = MagicMock()
    session_repo.get = AsyncMock(
        return_value=SessionState(
            session_id=session_id,
            patient_language="en",
            created_at=datetime.now(UTC),
            status=SessionStatus.ACTIVE,
            consent_status=True,
            intake_progress=0.5,
            informant_type=InformantType.PATIENT,
        )
    )

    document_repo = MagicMock()
    # Prior scanned prescription contains "Warfarin 5mg daily"
    doc = DocumentScan(
        scan_id=uuid4(),
        session_id=session_id,
        document_type=DocumentType.PRESCRIPTION,
        image_ref="documents/prescription_001.jpg",
        extracted_text="Rx: Warfarin 5mg PO OD for atrial fibrillation",
        confidence=0.95,
    )
    document_repo.list_for_session = AsyncMock(return_value=[doc])

    audit_repo = MagicMock()
    audit_repo.get_latest_sequence = AsyncMock(return_value=0)
    audit_repo.append = AsyncMock()

    service = PharmaSafetyService(
        session_repo=session_repo,
        document_repo=document_repo,
        audit_repo=audit_repo,
    )

    # Doctor tries to prescribe Aspirin without knowing about Warfarin in OCR history
    report, _education, requires_override = await service.verify_safety(
        session_id=session_id,
        prescribed_medications=["Aspirin 150mg"],
        existing_medications=[],
    )

    assert report.is_safe is False
    assert report.severity == "CRITICAL_CONTRAINDICATION"
    assert requires_override is True
    assert any(a.rule_id == "RULE-DDI-001" for a in report.alerts)
