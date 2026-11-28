"""Unit tests for MediVoyage domain contracts and in-memory mock adapters."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from uuid import uuid4

import pytest
from pydantic import ValidationError

from medikiosk.adapters.medivoyage.mock_adapters import (
    MockMedicalCaseRepository,
    MockMedicalRecordVaultAdapter,
    MockPatientAccountRepository,
)
from medikiosk.domain.contracts.medivoyage import (
    BudgetRange,
    CaseStatus,
    ConsentSharingRule,
    DocumentType,
    EmergencyContact,
    MedicalCase,
    MedicalDocument,
    PatientAccount,
    UrgencyLevel,
    can_transition,
    validate_case_transition,
)

# ============================================================================
# 1. Patient Account Domain Contract Tests
# ============================================================================


def test_patient_account_validation_and_immutability() -> None:
    """Verify PatientAccount creation, defaults, and immutability."""
    patient_id = uuid4()
    now = datetime.now(UTC)

    contact = EmergencyContact(
        name="Jane Doe",
        relationship="Spouse",
        phone="+1-555-0199",
        email="jane.doe@example.com",
    )

    account = PatientAccount(
        patient_id=patient_id,
        email="patient@example.com",
        full_name="John Doe",
        emergency_contact=contact,
        created_at=now,
    )

    assert account.patient_id == patient_id
    assert account.preferred_language == "en"
    assert account.consent_preferences.share_records_with_matched_providers is True
    assert account.consent_preferences.marketing_consent is False
    assert account.is_verified is False

    # Immutability check: modifying attributes must raise ValidationError
    with pytest.raises(ValidationError):
        account.full_name = "New Name"  # type: ignore[misc]

    with pytest.raises(ValidationError):
        contact.phone = "+1-555-0000"  # type: ignore[misc]


# ============================================================================
# 2. Medical Case 20-Stage State Machine Tests
# ============================================================================


def test_case_status_has_exactly_20_stages() -> None:
    """Verify the state machine defines exactly the 20 required clinical stages."""
    assert len(CaseStatus) == 20
    expected_statuses = {
        "draft",
        "submitted",
        "qualifying",
        "qualified",
        "matching",
        "matched",
        "quoting",
        "quotes_received",
        "provider_selected",
        "booking_pending",
        "booked",
        "consultation_scheduled",
        "consultation_completed",
        "travel_planning",
        "in_treatment",
        "discharged",
        "aftercare",
        "completed",
        "cancelled",
        "on_hold",
    }
    assert {s.value for s in CaseStatus} == expected_statuses


def test_valid_linear_lifecycle_transitions() -> None:
    """Verify that the standard linear happy path transitions are permitted."""
    happy_path = [
        CaseStatus.DRAFT,
        CaseStatus.SUBMITTED,
        CaseStatus.QUALIFYING,
        CaseStatus.QUALIFIED,
        CaseStatus.MATCHING,
        CaseStatus.MATCHED,
        CaseStatus.QUOTING,
        CaseStatus.QUOTES_RECEIVED,
        CaseStatus.PROVIDER_SELECTED,
        CaseStatus.BOOKING_PENDING,
        CaseStatus.BOOKED,
        CaseStatus.CONSULTATION_SCHEDULED,
        CaseStatus.CONSULTATION_COMPLETED,
        CaseStatus.TRAVEL_PLANNING,
        CaseStatus.IN_TREATMENT,
        CaseStatus.DISCHARGED,
        CaseStatus.AFTERCARE,
        CaseStatus.COMPLETED,
    ]

    for i in range(len(happy_path) - 1):
        curr = happy_path[i]
        nxt = happy_path[i + 1]
        assert can_transition(curr, nxt) is True, f"Expected {curr} -> {nxt} to be valid"
        validate_case_transition(curr, nxt)  # Must not raise


def test_terminal_and_on_hold_transitions() -> None:
    """Verify terminal status boundaries and on-hold pause/resume rules."""
    # Terminal: COMPLETED cannot transition
    for target in CaseStatus:
        if target != CaseStatus.COMPLETED:
            assert can_transition(CaseStatus.COMPLETED, target) is False
            with pytest.raises(ValueError, match="Invalid case status transition"):
                validate_case_transition(CaseStatus.COMPLETED, target)

    # Terminal: CANCELLED cannot transition
    for target in CaseStatus:
        if target != CaseStatus.CANCELLED:
            assert can_transition(CaseStatus.CANCELLED, target) is False
            with pytest.raises(ValueError, match="Invalid case status transition"):
                validate_case_transition(CaseStatus.CANCELLED, target)

    # Cancellation is accessible from pre-treatment stages
    assert can_transition(CaseStatus.DRAFT, CaseStatus.CANCELLED) is True
    assert can_transition(CaseStatus.SUBMITTED, CaseStatus.CANCELLED) is True
    assert can_transition(CaseStatus.BOOKED, CaseStatus.CANCELLED) is True

    # On-hold can be entered from active stages
    assert can_transition(CaseStatus.SUBMITTED, CaseStatus.ON_HOLD) is True
    assert can_transition(CaseStatus.IN_TREATMENT, CaseStatus.ON_HOLD) is True
    # On-hold can resume to active stages
    assert can_transition(CaseStatus.ON_HOLD, CaseStatus.SUBMITTED) is True
    assert can_transition(CaseStatus.ON_HOLD, CaseStatus.IN_TREATMENT) is True


def test_illegal_status_jump_raises_value_error() -> None:
    """Ensure skipping lifecycle stages raises ValueError."""
    # Cannot jump directly from DRAFT to IN_TREATMENT or COMPLETED
    assert can_transition(CaseStatus.DRAFT, CaseStatus.IN_TREATMENT) is False
    with pytest.raises(ValueError, match="Invalid case status transition"):
        validate_case_transition(CaseStatus.DRAFT, CaseStatus.IN_TREATMENT)

    assert can_transition(CaseStatus.DRAFT, CaseStatus.COMPLETED) is False
    with pytest.raises(ValueError, match="Invalid case status transition"):
        validate_case_transition(CaseStatus.DRAFT, CaseStatus.COMPLETED)


def test_medical_case_model_transition_to_immutability() -> None:
    """Verify transition_to produces a new instance without mutating the original."""
    case_id = uuid4()
    patient_id = uuid4()
    now = datetime.now(UTC)

    case = MedicalCase(
        case_id=case_id,
        patient_id=patient_id,
        treatment_category="cardiac",
        condition_description="Aortic valve stenosis",
        budget_range=BudgetRange(min_amount=5000, max_amount=10000),
        urgency_level=UrgencyLevel.URGENT,
        status=CaseStatus.DRAFT,
        created_at=now,
        updated_at=now,
    )

    t1 = now + timedelta(minutes=5)
    updated_case = case.transition_to(CaseStatus.SUBMITTED, updated_at=t1)

    assert case.status == CaseStatus.DRAFT  # Original unchanged
    assert updated_case.status == CaseStatus.SUBMITTED
    assert updated_case.updated_at == t1
    assert updated_case.case_id == case.case_id

    # Illegal transition raises
    with pytest.raises(ValueError):
        case.transition_to(CaseStatus.COMPLETED, updated_at=t1)


# ============================================================================
# 3. Medical Record Vault Domain Contracts Tests
# ============================================================================


def test_medical_document_and_sharing_rules() -> None:
    """Verify vault document creation, immutability, and consent authorization logic."""
    doc_id = uuid4()
    patient_id = uuid4()
    provider_a = uuid4()
    provider_b = uuid4()
    now = datetime.now(UTC)

    rule = ConsentSharingRule(
        rule_id=uuid4(),
        document_id=doc_id,
        recipient_provider_ids=[provider_a],
        allow_ai_qualification=True,
        allow_teleconsultation_access=False,
        expires_at=now + timedelta(days=30),
    )

    doc = MedicalDocument(
        document_id=doc_id,
        patient_id=patient_id,
        document_type=DocumentType.IMAGING_SCAN,
        file_name="cardiac_ct_scan.dicom",
        mime_type="application/dicom",
        file_size_bytes=24580000,
        storage_ref="vault/scans/2026/ct_01.enc",
        encryption_algorithm="AES-256-GCM",
        file_hash_sha256="e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
        uploaded_at=now,
        sharing_rules=[rule],
    )

    # Immutability
    with pytest.raises(ValidationError):
        doc.file_name = "modified.dicom"  # type: ignore[misc]

    # Authorized provider A can view and ai_qualify
    assert doc.is_shareable_with(provider_a, access_type="view") is True
    assert doc.is_shareable_with(provider_a, access_type="ai_qualification") is True
    # Teleconsultation access was explicitly disallowed
    assert doc.is_shareable_with(provider_a, access_type="teleconsultation") is False

    # Unauthorized provider B is rejected
    assert doc.is_shareable_with(provider_b, access_type="view") is False

    # Revoked rule rejects everyone
    revoked_rule = rule.model_copy(update={"revoked": True})
    doc_revoked = doc.model_copy(update={"sharing_rules": [revoked_rule]})
    assert doc_revoked.is_shareable_with(provider_a, access_type="view") is False

    # Expired rule rejects
    expired_rule = rule.model_copy(update={"expires_at": now - timedelta(days=1)})
    doc_expired = doc.model_copy(update={"sharing_rules": [expired_rule]})
    assert doc_expired.is_shareable_with(provider_a, access_type="view", current_time=now) is False


# ============================================================================
# 4. In-Memory Mock Adapter Tests
# ============================================================================


@pytest.mark.asyncio
async def test_mock_patient_account_repository() -> None:
    """Verify MockPatientAccountRepository operations."""
    repo = MockPatientAccountRepository()
    repo.clear()

    pid = uuid4()
    now = datetime.now(UTC)
    acct = PatientAccount(
        patient_id=pid,
        email="Test.User@Example.com",
        full_name="Test User",
        created_at=now,
    )

    await repo.save(acct)

    # By ID
    found_by_id = await repo.get_by_id(pid)
    assert found_by_id is not None
    assert found_by_id.full_name == "Test User"

    # By Email (case-insensitive)
    found_by_email = await repo.get_by_email("test.user@example.com")
    assert found_by_email is not None
    assert found_by_email.patient_id == pid

    # Update last login
    t1 = now + timedelta(hours=1)
    await repo.update_last_login(pid, t1)
    updated = await repo.get_by_id(pid)
    assert updated is not None
    assert updated.last_login_at == t1


@pytest.mark.asyncio
async def test_mock_medical_case_repository() -> None:
    """Verify MockMedicalCaseRepository queries and transition enforcement."""
    repo = MockMedicalCaseRepository()
    repo.clear()

    case_id = uuid4()
    patient_id = uuid4()
    now = datetime.now(UTC)

    case = MedicalCase(
        case_id=case_id,
        patient_id=patient_id,
        treatment_category="orthopedic",
        condition_description="Meniscus tear",
        status=CaseStatus.DRAFT,
        created_at=now,
        updated_at=now,
    )
    await repo.save(case)

    # Fetch by ID
    fetched = await repo.get_by_id(case_id)
    assert fetched is not None
    assert fetched.condition_description == "Meniscus tear"

    # List by patient
    pat_cases = await repo.list_by_patient(patient_id)
    assert len(pat_cases) == 1

    # Valid status update
    updated = await repo.update_status(case_id, CaseStatus.SUBMITTED)
    assert updated is not None
    assert updated.status == CaseStatus.SUBMITTED

    # Illegal transition raises
    with pytest.raises(ValueError):
        await repo.update_status(case_id, CaseStatus.COMPLETED)


@pytest.mark.asyncio
async def test_mock_medical_record_vault_adapter() -> None:
    """Verify MockMedicalRecordVaultAdapter encrypted storage and consent access controls."""
    vault = MockMedicalRecordVaultAdapter()
    vault.clear()

    doc_id = uuid4()
    patient_id = uuid4()
    case_id = uuid4()
    provider_id = uuid4()
    unauth_provider_id = uuid4()
    now = datetime.now(UTC)

    rule = ConsentSharingRule(
        rule_id=uuid4(),
        document_id=doc_id,
        recipient_provider_ids=[provider_id],
        allow_ai_qualification=True,
    )

    doc = MedicalDocument(
        document_id=doc_id,
        patient_id=patient_id,
        case_id=case_id,
        document_type=DocumentType.LAB_REPORT,
        file_name="blood_panel.pdf",
        mime_type="application/pdf",
        file_size_bytes=1024,
        storage_ref="vault/docs/blood_panel.enc",
        file_hash_sha256="abc123hash",
        uploaded_at=now,
        sharing_rules=[rule],
    )
    payload = b"%PDF-1.4 simulated clinical report content"

    await vault.store_document(doc, payload)

    # Metadata check
    meta = await vault.get_document_metadata(doc_id)
    assert meta is not None
    assert meta.file_name == "blood_panel.pdf"

    # Patient can retrieve directly
    patient_retrieval = await vault.retrieve_document_content(
        doc_id, requester_id=patient_id, is_provider=False
    )
    assert patient_retrieval == payload

    # Other patient is denied
    other_patient_retrieval = await vault.retrieve_document_content(
        doc_id, requester_id=uuid4(), is_provider=False
    )
    assert other_patient_retrieval is None

    # Consented provider can retrieve
    prov_retrieval = await vault.retrieve_document_content(
        doc_id, requester_id=provider_id, is_provider=True
    )
    assert prov_retrieval == payload

    # Unconsented provider is denied
    unauth_retrieval = await vault.retrieve_document_content(
        doc_id, requester_id=unauth_provider_id, is_provider=True
    )
    assert unauth_retrieval is None

    # Revoke rule -> provider is denied
    await vault.revoke_sharing_rule(rule.rule_id)
    revoked_retrieval = await vault.retrieve_document_content(
        doc_id, requester_id=provider_id, is_provider=True
    )
    assert revoked_retrieval is None

    # List by patient / case
    docs_by_pat = await vault.list_documents_by_patient(patient_id)
    assert len(docs_by_pat) == 1
    docs_by_case = await vault.list_documents_by_case(case_id)
    assert len(docs_by_case) == 1

    # Delete document
    deleted = await vault.delete_document(doc_id)
    assert deleted is True
    assert await vault.get_document_metadata(doc_id) is None
    assert await vault.retrieve_document_content(doc_id, requester_id=patient_id) is None
