"""Virtual consultation domain contracts and state machine for MediVoyage."""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class ConsultationMode(str, Enum):
    """Channel mode for clinical consultation."""

    VIDEO = "video"
    AUDIO = "audio"
    CHAT = "chat"
    IN_PERSON = "in_person"


class ConsultationStatus(str, Enum):
    """Lifecycle status for doctor-patient consultation."""

    REQUESTED = "requested"
    SCHEDULED = "scheduled"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    NO_SHOW = "no_show"


VALID_CONSULTATION_TRANSITIONS: dict[ConsultationStatus, set[ConsultationStatus]] = {
    ConsultationStatus.REQUESTED: {
        ConsultationStatus.SCHEDULED,
        ConsultationStatus.CANCELLED,
    },
    ConsultationStatus.SCHEDULED: {
        ConsultationStatus.IN_PROGRESS,
        ConsultationStatus.CANCELLED,
        ConsultationStatus.NO_SHOW,
    },
    ConsultationStatus.IN_PROGRESS: {
        ConsultationStatus.COMPLETED,
        ConsultationStatus.CANCELLED,
    },
    ConsultationStatus.COMPLETED: set(),
    ConsultationStatus.CANCELLED: set(),
    ConsultationStatus.NO_SHOW: set(),
}


def can_transition_consultation(
    current: ConsultationStatus, next_status: ConsultationStatus
) -> bool:
    """Check if consultation status transition is valid according to state policy."""
    if current == next_status:
        return True
    return next_status in VALID_CONSULTATION_TRANSITIONS.get(current, set())


def validate_consultation_transition(
    current: ConsultationStatus, next_status: ConsultationStatus
) -> None:
    """Validate consultation status transition or raise ValueError."""
    if not can_transition_consultation(current, next_status):
        raise ValueError(
            f"Invalid consultation transition: cannot move from {current.value} "
            f"to {next_status.value}"
        )


class Consultation(BaseModel):
    """Doctor-patient teleconsultation or in-person pre-treatment meeting."""

    model_config = ConfigDict(frozen=True)

    consultation_id: UUID
    case_id: UUID
    patient_id: UUID
    doctor_id: UUID
    provider_id: UUID
    mode: ConsultationMode
    status: ConsultationStatus = ConsultationStatus.SCHEDULED
    scheduled_at: datetime
    duration_minutes: int | None = 30
    session_url: str | None = None
    recording_ref: str | None = None
    ai_notes: str | None = None
    doctor_notes: str | None = None
    prescription_ref: str | None = None
    created_at: datetime
    updated_at: datetime | None = None

    def transition_to(self, new_status: ConsultationStatus, timestamp: datetime) -> Consultation:
        """Transition consultation to new status enforcing state policy."""
        validate_consultation_transition(self.status, new_status)
        return self.model_copy(update={"status": new_status, "updated_at": timestamp})
