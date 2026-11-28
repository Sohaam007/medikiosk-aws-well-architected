"""Post-treatment aftercare and follow-up domain contracts for MediVoyage."""

from __future__ import annotations

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class MedicationItem(BaseModel):
    """Prescription medication schedule for post-treatment recovery."""

    model_config = ConfigDict(frozen=True)

    medication_id: str
    name: str
    dosage: str
    frequency: str
    duration_days: int
    instructions: str
    taken_log: list[str] = Field(default_factory=list)  # ISO dates when dose confirmed taken


class FollowUpMilestone(BaseModel):
    """Scheduled clinical recovery checkpoint."""

    model_config = ConfigDict(frozen=True)

    milestone_id: str
    title: str
    target_days_post_op: int
    scheduled_date: str | None = None  # YYYY-MM-DD
    milestone_type: str = "remote_checkin"  # "remote_checkin", "teleconsultation", "local_lab_test"
    status: str = "pending"  # "pending", "completed", "missed"
    completed_at: datetime | None = None
    notes: str | None = None


class AftercarePlan(BaseModel):
    """Comprehensive post-treatment rehabilitation and follow-up plan."""

    model_config = ConfigDict(frozen=True)

    plan_id: UUID
    case_id: UUID
    patient_id: UUID
    provider_id: UUID
    discharge_summary: str
    medications: list[MedicationItem] = Field(default_factory=list)
    follow_up_schedule: list[FollowUpMilestone] = Field(default_factory=list)
    emergency_contact_instructions: str
    created_at: datetime
    updated_at: datetime
