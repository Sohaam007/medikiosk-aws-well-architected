"""Quote domain contracts for MediVoyage."""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class QuoteStatus(str, Enum):
    """Quote lifecycle state."""

    DRAFT = "draft"
    SUBMITTED = "submitted"
    VIEWED = "viewed"
    ACCEPTED = "accepted"
    REJECTED = "rejected"
    EXPIRED = "expired"
    REVISED = "revised"


VALID_QUOTE_TRANSITIONS: dict[QuoteStatus, set[QuoteStatus]] = {
    QuoteStatus.DRAFT: {QuoteStatus.SUBMITTED, QuoteStatus.EXPIRED},
    QuoteStatus.SUBMITTED: {
        QuoteStatus.VIEWED,
        QuoteStatus.ACCEPTED,
        QuoteStatus.REJECTED,
        QuoteStatus.EXPIRED,
        QuoteStatus.REVISED,
    },
    QuoteStatus.VIEWED: {
        QuoteStatus.ACCEPTED,
        QuoteStatus.REJECTED,
        QuoteStatus.EXPIRED,
        QuoteStatus.REVISED,
    },
    QuoteStatus.ACCEPTED: {QuoteStatus.REVISED, QuoteStatus.EXPIRED},
    QuoteStatus.REJECTED: {QuoteStatus.REVISED},
    QuoteStatus.EXPIRED: {QuoteStatus.REVISED},
    QuoteStatus.REVISED: {QuoteStatus.SUBMITTED},
}


def can_transition_quote(current: QuoteStatus, target: QuoteStatus) -> bool:
    """Check if quote status transition is valid."""
    if current == target:
        return True
    return target in VALID_QUOTE_TRANSITIONS.get(current, set())


def validate_quote_transition(current: QuoteStatus, target: QuoteStatus) -> None:
    """Validate quote status transition, raising ValueError if disallowed."""
    if not can_transition_quote(current, target):
        raise ValueError(
            f"Invalid quote status transition from '{current.value}' to '{target.value}'."
        )


class QuoteLineItem(BaseModel):
    """Itemized breakdown in a hospital quote."""

    model_config = ConfigDict(frozen=True)

    category: str
    description: str
    amount: float
    currency: str = "USD"
    is_optional: bool = False
    notes: str | None = None


class ProviderQuote(BaseModel):
    """Itemized medical travel package quote from an accredited provider."""

    model_config = ConfigDict(frozen=True)

    quote_id: UUID
    case_id: UUID
    provider_id: UUID
    doctor_id: UUID | None = None
    status: QuoteStatus = QuoteStatus.SUBMITTED
    line_items: list[QuoteLineItem] = Field(default_factory=list)
    total_amount: float
    currency: str = "USD"
    converted_amount: float | None = None
    patient_currency: str | None = None
    estimated_stay_days: int | None = None
    room_category: str | None = None
    inclusions: list[str] = Field(default_factory=list)
    exclusions: list[str] = Field(default_factory=list)
    terms_conditions: str | None = None
    valid_until: str  # ISO date YYYY-MM-DD
    created_at: datetime
    updated_at: datetime
    notes: str | None = None

    def transition_to(self, target_status: QuoteStatus, updated_at: datetime) -> ProviderQuote:
        """Return updated immutable copy after validating state transition."""
        validate_quote_transition(self.status, target_status)
        return self.model_copy(update={"status": target_status, "updated_at": updated_at})
