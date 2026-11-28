"""Booking domain contracts for MediVoyage."""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class BookingStatus(str, Enum):
    """Booking progress states."""

    PENDING_PAYMENT = "pending_payment"
    DEPOSIT_PAID = "deposit_paid"
    FULLY_PAID = "fully_paid"
    CONFIRMED = "confirmed"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    REFUNDED = "refunded"


VALID_BOOKING_TRANSITIONS: dict[BookingStatus, set[BookingStatus]] = {
    BookingStatus.PENDING_PAYMENT: {
        BookingStatus.DEPOSIT_PAID,
        BookingStatus.FULLY_PAID,
        BookingStatus.CANCELLED,
    },
    BookingStatus.DEPOSIT_PAID: {
        BookingStatus.FULLY_PAID,
        BookingStatus.CONFIRMED,
        BookingStatus.CANCELLED,
        BookingStatus.REFUNDED,
    },
    BookingStatus.FULLY_PAID: {
        BookingStatus.CONFIRMED,
        BookingStatus.CANCELLED,
        BookingStatus.REFUNDED,
    },
    BookingStatus.CONFIRMED: {
        BookingStatus.IN_PROGRESS,
        BookingStatus.CANCELLED,
        BookingStatus.REFUNDED,
    },
    BookingStatus.IN_PROGRESS: {
        BookingStatus.COMPLETED,
        BookingStatus.CANCELLED,
    },
    BookingStatus.COMPLETED: {BookingStatus.REFUNDED},
    BookingStatus.CANCELLED: {BookingStatus.REFUNDED},
    BookingStatus.REFUNDED: set(),
}


def can_transition_booking(current: BookingStatus, target: BookingStatus) -> bool:
    """Check if booking transition is valid."""
    if current == target:
        return True
    return target in VALID_BOOKING_TRANSITIONS.get(current, set())


def validate_booking_transition(current: BookingStatus, target: BookingStatus) -> None:
    """Validate booking transition, raising ValueError if illegal."""
    if not can_transition_booking(current, target):
        raise ValueError(
            f"Invalid booking status transition from '{current.value}' to '{target.value}'."
        )


class TravelService(BaseModel):
    """Ancillary cross-border support service."""

    model_config = ConfigDict(frozen=True)

    service_type: str  # "airport_transfer", "visa_support_letter", "hotel_booking", "interpreter"
    description: str
    status: str = "requested"
    notes: str | None = None


class ChecklistItem(BaseModel):
    """Pre-departure checklist item."""

    model_config = ConfigDict(frozen=True)

    item_id: str
    label: str
    category: str  # "medical", "travel", "financial"
    completed: bool = False
    due_date: str | None = None


class Booking(BaseModel):
    """Treatment booking domain contract."""

    model_config = ConfigDict(frozen=True)

    booking_id: UUID
    case_id: UUID
    patient_id: UUID
    provider_id: UUID
    quote_id: UUID
    doctor_id: UUID | None = None
    status: BookingStatus = BookingStatus.PENDING_PAYMENT
    treatment_date_start: str | None = None  # YYYY-MM-DD
    treatment_date_end: str | None = None  # YYYY-MM-DD
    total_amount: float
    currency: str = "USD"
    amount_paid: float = 0.0
    travel_services: list[TravelService] = Field(default_factory=list)
    pre_travel_checklist: list[ChecklistItem] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime

    def transition_to(self, target_status: BookingStatus, updated_at: datetime) -> Booking:
        """Return updated immutable copy after validating state transition."""
        validate_booking_transition(self.status, target_status)
        return self.model_copy(update={"status": target_status, "updated_at": updated_at})
