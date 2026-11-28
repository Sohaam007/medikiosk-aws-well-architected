"""Case lifecycle orchestration service for MediVoyage.

Manages the 20-stage cross-border medical inquiry lifecycle, enforcing strict
deterministic transitions, audit logging, and clinical record association.
Adheres strictly to Clean Architecture and zero-PHI logging principles.
"""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any
from uuid import UUID, uuid4

import structlog

from medikiosk.domain.contracts.medivoyage import (
    BudgetRange,
    CaseBrief,
    CaseStatus,
    MedicalCase,
    UrgencyLevel,
)
from medikiosk.ports.audit import AuditRepository
from medikiosk.ports.medivoyage import MedicalCaseRepository

log = structlog.get_logger(__name__)


class CaseService:
    """Orchestrates medical case lifecycle, state machine transitions, and audit records."""

    def __init__(
        self,
        case_repo: MedicalCaseRepository,
        audit_repo: AuditRepository | None = None,
    ) -> None:
        self._case_repo = case_repo
        self._audit_repo = audit_repo
        # Append-only in-memory case lifecycle audit ledger
        self._case_audit_trail: list[dict[str, Any]] = []

    async def create_case(
        self,
        patient_id: UUID,
        treatment_category: str,
        condition_description: str,
        preferred_destinations: list[str] | None = None,
        preferred_timeline: str | None = None,
        budget_range: BudgetRange | None = None,
        urgency_level: UrgencyLevel = UrgencyLevel.ROUTINE,
        document_ids: list[UUID] | None = None,
        initial_status: CaseStatus = CaseStatus.DRAFT,
    ) -> MedicalCase:
        """Create a new medical travel case.

        Args:
            patient_id: Patient account ID.
            treatment_category: Medical specialty/treatment category.
            condition_description: Clinical overview (anonymized in logs).
            preferred_destinations: List of country codes (e.g. ['IN', 'TH']).
            preferred_timeline: Patient's target travel timeline.
            budget_range: Budget parameters.
            urgency_level: Triage urgency rating.
            document_ids: Attached initial records from vault.
            initial_status: Lifecycle status, default DRAFT.

        Returns:
            Saved MedicalCase instance.
        """
        now = datetime.now(UTC)
        case_id = uuid4()

        medical_case = MedicalCase(
            case_id=case_id,
            patient_id=patient_id,
            treatment_category=treatment_category.strip(),
            condition_description=condition_description.strip(),
            preferred_destinations=preferred_destinations or [],
            preferred_timeline=preferred_timeline,
            budget_range=budget_range,
            urgency_level=urgency_level,
            status=initial_status,
            case_brief=None,
            selected_provider_id=None,
            selected_quote_id=None,
            booking_id=None,
            document_ids=document_ids or [],
            created_at=now,
            updated_at=now,
        )

        saved = await self._case_repo.save(medical_case)
        self._record_audit(
            case_id=case_id,
            from_status=None,
            to_status=initial_status.value,
            actor_id=patient_id,
            reason="Case created",
            timestamp=now,
        )
        log.info(
            "medical_case_created",
            case_id=str(case_id),
            patient_id=str(patient_id),
            status=initial_status.value,
        )
        return saved

    async def get_case(self, case_id: UUID) -> MedicalCase | None:
        """Fetch a medical case by unique ID."""
        return await self._case_repo.get_by_id(case_id)

    async def list_cases_for_patient(self, patient_id: UUID) -> list[MedicalCase]:
        """List all cases filed by a specific patient."""
        return await self._case_repo.list_by_patient(patient_id)

    async def list_cases_by_status(self, status: CaseStatus) -> list[MedicalCase]:
        """List cases currently in a specific lifecycle stage."""
        return await self._case_repo.list_by_status(status)

    async def transition_status(
        self,
        case_id: UUID,
        target_status: CaseStatus,
        actor_id: UUID | None = None,
        reason: str = "",
    ) -> MedicalCase:
        """Transition case to target status, enforcing state machine rules and logging audit.

        Args:
            case_id: Target case ID.
            target_status: Next lifecycle status.
            actor_id: Optional UUID of user or coordinator executing transition.
            reason: Operational or clinical rationale.

        Returns:
            Updated MedicalCase instance.

        Raises:
            ValueError: If case not found or if transition violates 20-stage state machine.
        """
        case = await self._case_repo.get_by_id(case_id)
        if not case:
            raise ValueError(f"Medical case {case_id} not found")

        previous_status = case.status
        now = datetime.now(UTC)
        updated_case = case.transition_to(target_status, updated_at=now)
        saved = await self._case_repo.save(updated_case)

        self._record_audit(
            case_id=case_id,
            from_status=previous_status.value,
            to_status=target_status.value,
            actor_id=actor_id,
            reason=reason or f"Transitioned from {previous_status.value} to {target_status.value}",
            timestamp=now,
        )
        log.info(
            "case_status_transitioned",
            case_id=str(case_id),
            previous_status=previous_status.value,
            target_status=target_status.value,
        )
        return saved

    async def submit_case(self, case_id: UUID, actor_id: UUID | None = None) -> MedicalCase:
        """Submit a draft case for clinical qualification."""
        return await self.transition_status(
            case_id=case_id,
            target_status=CaseStatus.SUBMITTED,
            actor_id=actor_id,
            reason="Patient submitted draft case for review",
        )

    async def cancel_case(
        self, case_id: UUID, actor_id: UUID | None = None, reason: str = ""
    ) -> MedicalCase:
        """Cancel an active case and record cancellation in audit ledger."""
        return await self.transition_status(
            case_id=case_id,
            target_status=CaseStatus.CANCELLED,
            actor_id=actor_id,
            reason=reason or "Case cancelled by user",
        )

    async def attach_documents(self, case_id: UUID, document_ids: list[UUID]) -> MedicalCase:
        """Attach medical record documents to a case.

        Raises:
            ValueError: If case not found.
        """
        case = await self._case_repo.get_by_id(case_id)
        if not case:
            raise ValueError(f"Medical case {case_id} not found")

        combined = list(dict.fromkeys(case.document_ids + document_ids))
        now = datetime.now(UTC)
        updated = case.model_copy(update={"document_ids": combined, "updated_at": now})
        saved = await self._case_repo.save(updated)
        log.info("case_documents_attached", case_id=str(case_id), count=len(document_ids))
        return saved

    async def set_case_brief(self, case_id: UUID, brief: CaseBrief) -> MedicalCase:
        """Attach structured anonymized clinical brief."""
        case = await self._case_repo.get_by_id(case_id)
        if not case:
            raise ValueError(f"Medical case {case_id} not found")

        now = datetime.now(UTC)
        updated = case.model_copy(update={"case_brief": brief, "updated_at": now})
        saved = await self._case_repo.save(updated)
        log.info("case_brief_attached", case_id=str(case_id), brief_id=str(brief.brief_id))
        return saved

    async def select_provider(self, case_id: UUID, provider_id: UUID) -> MedicalCase:
        """Record patient's selected hospital/clinic provider."""
        case = await self._case_repo.get_by_id(case_id)
        if not case:
            raise ValueError(f"Medical case {case_id} not found")

        now = datetime.now(UTC)
        updated = case.model_copy(update={"selected_provider_id": provider_id, "updated_at": now})
        saved = await self._case_repo.save(updated)
        log.info("case_provider_selected", case_id=str(case_id), provider_id=str(provider_id))
        return saved

    async def select_quote(self, case_id: UUID, quote_id: UUID) -> MedicalCase:
        """Record patient's accepted provider quote."""
        case = await self._case_repo.get_by_id(case_id)
        if not case:
            raise ValueError(f"Medical case {case_id} not found")

        now = datetime.now(UTC)
        updated = case.model_copy(update={"selected_quote_id": quote_id, "updated_at": now})
        saved = await self._case_repo.save(updated)
        log.info("case_quote_selected", case_id=str(case_id), quote_id=str(quote_id))
        return saved

    async def link_booking(self, case_id: UUID, booking_id: UUID) -> MedicalCase:
        """Associate confirmed booking with case."""
        case = await self._case_repo.get_by_id(case_id)
        if not case:
            raise ValueError(f"Medical case {case_id} not found")

        now = datetime.now(UTC)
        updated = case.model_copy(update={"booking_id": booking_id, "updated_at": now})
        saved = await self._case_repo.save(updated)
        log.info("case_booking_linked", case_id=str(case_id), booking_id=str(booking_id))
        return saved

    def get_audit_trail(self, case_id: UUID) -> list[dict[str, Any]]:
        """Retrieve audit history for a specific medical case."""
        cid_str = str(case_id)
        return [entry for entry in self._case_audit_trail if entry["case_id"] == cid_str]

    def _record_audit(
        self,
        case_id: UUID,
        from_status: str | None,
        to_status: str,
        actor_id: UUID | None,
        reason: str,
        timestamp: datetime,
    ) -> None:
        """Internal append-only audit record helper with bounded FIFO retention."""
        max_audit_entries = 5000
        if len(self._case_audit_trail) >= max_audit_entries:
            del self._case_audit_trail[: len(self._case_audit_trail) - max_audit_entries + 1]

        self._case_audit_trail.append(
            {
                "case_id": str(case_id),
                "from_status": from_status,
                "to_status": to_status,
                "actor_id": str(actor_id) if actor_id else None,
                "reason": reason,
                "timestamp": timestamp.isoformat(),
            }
        )
