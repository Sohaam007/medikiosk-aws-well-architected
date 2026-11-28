"""Domain contracts for MediVoyage international inbound medical tourism to India."""

from __future__ import annotations

from enum import Enum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class VisaType(str, Enum):
    """Medical visa classifications for travel to India."""

    MEDICAL_VISA = "medical_visa"
    E_MEDICAL_VISA = "e_medical_visa"
    MEDICAL_ATTENDANT_VISA = "medical_attendant_visa"


class InboundPatientProfile(BaseModel):
    """International patient seeking clinical treatment in India."""

    model_config = ConfigDict(frozen=True)

    nationality: str  # ISO 3166-1 alpha-2, e.g. "US", "GB", "AE", "BD"
    visa_type: VisaType = VisaType.E_MEDICAL_VISA
    preferred_currency: str = "USD"
    language_preference: str = "en"
    airport_arrival: str = "DEL"
    needs_concierge: bool = True
    insurance_provider: str | None = None
    companion_count: int = 0


class InboundPackage(BaseModel):
    """All-inclusive international patient package at an Indian accredited hospital."""

    model_config = ConfigDict(frozen=True)

    package_id: str
    provider_id: UUID
    provider_name: str
    city: str
    treatment_category: str
    procedure_name: str
    includes_airport_pickup: bool = True
    includes_accommodation: bool = True
    includes_interpreter: bool = False
    includes_visa_assistance: bool = True
    includes_post_discharge_teleconsult: bool = True
    cost_inr: float
    cost_usd: float
    duration_days: int
    accreditation_required: list[str] = Field(default_factory=lambda: ["nabh"])
    savings_vs_us_percent: int = 70
