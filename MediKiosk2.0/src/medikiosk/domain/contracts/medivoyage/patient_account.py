"""Patient account domain contracts for MediVoyage."""

from __future__ import annotations

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class EmergencyContact(BaseModel):
    """Emergency contact information."""

    model_config = ConfigDict(frozen=True)

    name: str
    relationship: str
    phone: str
    email: str | None = None


class ConsentPreferences(BaseModel):
    """Patient consent preferences for cross-border data sharing."""

    model_config = ConfigDict(frozen=True)

    share_records_with_matched_providers: bool = True
    ai_qualification_consent: bool = True
    marketing_consent: bool = False
    teleconsultation_recording_consent: bool = False


class PatientAccount(BaseModel):
    """Patient profile domain contract."""

    model_config = ConfigDict(frozen=True)

    patient_id: UUID
    email: str
    full_name: str
    phone: str | None = None
    date_of_birth: str | None = None
    gender: str | None = None
    nationality: str | None = None
    country_of_residence: str | None = None
    preferred_language: str = "en"
    profile_image_ref: str | None = None
    abha_id: str | None = None
    passport_country: str | None = None
    emergency_contact: EmergencyContact | None = None
    consent_preferences: ConsentPreferences = Field(default_factory=ConsentPreferences)
    is_verified: bool = False
    created_at: datetime
    last_login_at: datetime | None = None
