"""Provider profile domain contracts for MediVoyage."""

from __future__ import annotations

from enum import Enum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class ProviderType(str, Enum):
    """Institutional classification."""

    HOSPITAL = "hospital"
    CLINIC = "clinic"
    DIAGNOSTIC_CENTER = "diagnostic_center"
    WELLNESS_CENTER = "wellness_center"


class ProviderAccreditation(str, Enum):
    """Accreditation standard."""

    JCI = "jci"
    NABH = "nabh"
    NABL = "nabl"
    ISO_9001 = "iso_9001"
    HIMSS = "himss"
    OTHER = "other"


class ProviderProfile(BaseModel):
    """Accredited medical tourism hospital or clinic profile."""

    model_config = ConfigDict(frozen=True)

    provider_id: UUID
    name: str
    slug: str
    provider_type: ProviderType = ProviderType.HOSPITAL
    country: str
    city: str
    address: str
    geo_lat: float | None = None
    geo_lng: float | None = None
    accreditations: list[ProviderAccreditation] = Field(default_factory=list)
    specialties: list[str] = Field(default_factory=list)
    departments: list[str] = Field(default_factory=list)
    languages: list[str] = Field(default_factory=list)
    bed_count: int | None = None
    established_year: int | None = None
    international_patient_desk: bool = True
    description: str = ""
    logo_ref: str | None = None
    images: list[str] = Field(default_factory=list)
    virtual_tour_url: str | None = None
    website_url: str | None = None
    rating: float = 0.0
    review_count: int = 0
    doctor_ids: list[UUID] = Field(default_factory=list)
    package_ids: list[UUID] = Field(default_factory=list)
    is_verified: bool = False
    is_active: bool = True
    contact_email: str | None = None
    contact_phone: str | None = None
