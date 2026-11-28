"""Medical case domain contracts and 20-stage state machine for MediVoyage."""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class CaseStatus(str, Enum):
    """Lifecycle state machine for a cross-border medical inquiry/case (20 stages)."""

    DRAFT = "draft"
    SUBMITTED = "submitted"
    QUALIFYING = "qualifying"
    QUALIFIED = "qualified"
    MATCHING = "matching"
    MATCHED = "matched"
    QUOTING = "quoting"
    QUOTES_RECEIVED = "quotes_received"
    PROVIDER_SELECTED = "provider_selected"
    BOOKING_PENDING = "booking_pending"
    BOOKED = "booked"
    CONSULTATION_SCHEDULED = "consultation_scheduled"
    CONSULTATION_COMPLETED = "consultation_completed"
    TRAVEL_PLANNING = "travel_planning"
    IN_TREATMENT = "in_treatment"
    DISCHARGED = "discharged"
    AFTERCARE = "aftercare"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    ON_HOLD = "on_hold"


# Deterministic transition graph for the 20-stage lifecycle
VALID_CASE_TRANSITIONS: dict[CaseStatus, set[CaseStatus]] = {
    CaseStatus.DRAFT: {CaseStatus.SUBMITTED, CaseStatus.CANCELLED},
    CaseStatus.SUBMITTED: {CaseStatus.QUALIFYING, CaseStatus.CANCELLED, CaseStatus.ON_HOLD},
    CaseStatus.QUALIFYING: {
        CaseStatus.QUALIFIED,
        CaseStatus.SUBMITTED,
        CaseStatus.CANCELLED,
        CaseStatus.ON_HOLD,
    },
    CaseStatus.QUALIFIED: {CaseStatus.MATCHING, CaseStatus.CANCELLED, CaseStatus.ON_HOLD},
    CaseStatus.MATCHING: {CaseStatus.MATCHED, CaseStatus.CANCELLED, CaseStatus.ON_HOLD},
    CaseStatus.MATCHED: {
        CaseStatus.QUOTING,
        CaseStatus.MATCHING,
        CaseStatus.CANCELLED,
        CaseStatus.ON_HOLD,
    },
    CaseStatus.QUOTING: {CaseStatus.QUOTES_RECEIVED, CaseStatus.CANCELLED, CaseStatus.ON_HOLD},
    CaseStatus.QUOTES_RECEIVED: {
        CaseStatus.PROVIDER_SELECTED,
        CaseStatus.QUOTING,
        CaseStatus.CANCELLED,
        CaseStatus.ON_HOLD,
    },
    CaseStatus.PROVIDER_SELECTED: {
        CaseStatus.BOOKING_PENDING,
        CaseStatus.QUOTES_RECEIVED,
        CaseStatus.CANCELLED,
        CaseStatus.ON_HOLD,
    },
    CaseStatus.BOOKING_PENDING: {
        CaseStatus.BOOKED,
        CaseStatus.PROVIDER_SELECTED,
        CaseStatus.CANCELLED,
        CaseStatus.ON_HOLD,
    },
    CaseStatus.BOOKED: {
        CaseStatus.CONSULTATION_SCHEDULED,
        CaseStatus.TRAVEL_PLANNING,
        CaseStatus.CANCELLED,
        CaseStatus.ON_HOLD,
    },
    CaseStatus.CONSULTATION_SCHEDULED: {
        CaseStatus.CONSULTATION_COMPLETED,
        CaseStatus.BOOKED,
        CaseStatus.CANCELLED,
        CaseStatus.ON_HOLD,
    },
    CaseStatus.CONSULTATION_COMPLETED: {
        CaseStatus.TRAVEL_PLANNING,
        CaseStatus.IN_TREATMENT,
        CaseStatus.CANCELLED,
        CaseStatus.ON_HOLD,
    },
    CaseStatus.TRAVEL_PLANNING: {
        CaseStatus.IN_TREATMENT,
        CaseStatus.CANCELLED,
        CaseStatus.ON_HOLD,
    },
    CaseStatus.IN_TREATMENT: {CaseStatus.DISCHARGED, CaseStatus.ON_HOLD},
    CaseStatus.DISCHARGED: {CaseStatus.AFTERCARE, CaseStatus.COMPLETED},
    CaseStatus.AFTERCARE: {CaseStatus.COMPLETED},
    CaseStatus.COMPLETED: set(),  # Terminal state
    CaseStatus.CANCELLED: set(),  # Terminal state
    CaseStatus.ON_HOLD: {
        status for status in CaseStatus if status not in {CaseStatus.ON_HOLD, CaseStatus.COMPLETED}
    },
}


def can_transition(current: CaseStatus, target: CaseStatus) -> bool:
    """Check if transitioning from current to target status is permitted.

    Args:
        current: Active lifecycle status.
        target: Requested destination status.

    Returns:
        True if the transition is allowed by the 20-stage state machine.
    """
    if current == target:
        return True
    return target in VALID_CASE_TRANSITIONS.get(current, set())


def validate_case_transition(current: CaseStatus, target: CaseStatus) -> None:
    """Validate status transition and raise ValueError on invalid state jumps.

    Args:
        current: Active lifecycle status.
        target: Desired target status.

    Raises:
        ValueError: If the transition violates the clinical lifecycle protocol.
    """
    if not can_transition(current, target):
        raise ValueError(
            f"Invalid case status transition from '{current.value}' to '{target.value}'."
        )


class UrgencyLevel(str, Enum):
    """Clinical triage urgency."""

    ROUTINE = "routine"
    SOON = "soon"
    URGENT = "urgent"
    EMERGENCY = "emergency"


class BudgetRange(BaseModel):
    """Patient financial parameters."""

    model_config = ConfigDict(frozen=True)

    min_amount: float
    max_amount: float
    currency: str = "USD"


class CaseBrief(BaseModel):
    """Anonymized structured clinical case brief for provider matching."""

    model_config = ConfigDict(frozen=True)

    brief_id: UUID
    primary_condition: str
    icd10_code: str | None = None
    urgency: UrgencyLevel = UrgencyLevel.ROUTINE
    recommended_procedures: list[str] = Field(default_factory=list)
    key_clinical_findings: list[str] = Field(default_factory=list)
    patient_age_group: str | None = None
    patient_gender: str | None = None
    patient_country_of_origin: str | None = None
    summary_text: str


class MedicalCase(BaseModel):
    """Cross-border case domain contract."""

    model_config = ConfigDict(frozen=True)

    case_id: UUID
    patient_id: UUID
    treatment_category: str
    condition_description: str
    condition_structured: dict[str, object] | None = None
    preferred_destinations: list[str] = Field(default_factory=list)
    preferred_timeline: str | None = None
    budget_range: BudgetRange | None = None
    urgency_level: UrgencyLevel = UrgencyLevel.ROUTINE
    status: CaseStatus = CaseStatus.DRAFT
    case_brief: CaseBrief | None = None
    selected_provider_id: UUID | None = None
    selected_quote_id: UUID | None = None
    booking_id: UUID | None = None
    document_ids: list[UUID] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime

    def transition_to(self, target_status: CaseStatus, updated_at: datetime) -> MedicalCase:
        """Return a new instance with the validated status transition.

        Args:
            target_status: Next lifecycle status.
            updated_at: Timestamp of status update.

        Returns:
            New MedicalCase instance in target_status.

        Raises:
            ValueError: If the transition is prohibited.
        """
        validate_case_transition(self.status, target_status)
        return self.model_copy(update={"status": target_status, "updated_at": updated_at})
