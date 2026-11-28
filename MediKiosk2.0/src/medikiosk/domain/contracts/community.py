"""Domain contracts for the Verified Community Hospital Insights Hub.

Pure immutable Pydantic v2 value objects representing hospitals,
anti-PII-screened patient/caregiver reviews, district-to-Kolkata corridor
comparisons, and AI-synthesized qualitative insights.
"""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class VerificationTier(str, Enum):
    """Provenance level of a community hospital review."""

    VERIFIED_KIOSK_VISIT = "verified_kiosk_visit"
    PEER_REVIEWED_CONTRIBUTOR = "peer_reviewed_contributor"


class HospitalCategory(str, Enum):
    """Institutional classification of a healthcare facility."""

    GOVERNMENT_TERTIARY = "government_tertiary"
    DISTRICT_HOSPITAL = "district_hospital"
    CHARITY_TRUST = "charity_trust"
    PRIVATE_SPECIALTY = "private_specialty"
    AYUSH_INTEGRATED = "ayush_integrated"


class CorridorCategory(str, Enum):
    """Referral corridor tier connecting Bengal districts and Kolkata hubs."""

    KOLKATA_TERTIARY = "kolkata_tertiary"
    DISTRICT_HUB = "district_hub"
    BLOCK_REFERRAL = "block_referral"


class CommunityHospitalProfile(BaseModel):
    """Public non-PHI profile and community-aggregated metrics for a hospital."""

    model_config = ConfigDict(frozen=True)

    hospital_id: str = Field(..., min_length=2, max_length=64)
    name: str = Field(..., min_length=2, max_length=160)
    city: str = Field(..., min_length=2, max_length=80)
    district: str = Field(..., min_length=2, max_length=80)
    state: str = Field(default="West Bengal", min_length=2, max_length=80)
    corridor_category: CorridorCategory
    hospital_category: HospitalCategory
    abdm_hfr_id: str | None = Field(default=None, max_length=64)
    abdm_hip_verified: bool = False
    pmjay_empaneled: bool = False
    swasthya_sathi_empaneled: bool = False
    cashless_desks: tuple[str, ...] = Field(default_factory=tuple)
    specialties: tuple[str, ...] = Field(default_factory=tuple)
    average_opd_wait_mins: int = Field(default=45, ge=0, le=720)
    emergency_24x7: bool = True
    icu_beds_estimate: int | None = Field(default=None, ge=0)
    transparency_score: float = Field(default=4.0, ge=0.0, le=5.0)
    trust_score: float = Field(default=4.0, ge=0.0, le=5.0)
    total_reviews: int = Field(default=0, ge=0)
    verified_reviews_count: int = Field(default=0, ge=0)
    median_oop_bill_inr: int | None = Field(default=None, ge=0)
    cashless_honored_rate: float = Field(default=0.85, ge=0.0, le=1.0)
    highlights: tuple[str, ...] = Field(default_factory=tuple)


class CommunityReview(BaseModel):
    """Anti-PII-vetted patient or caregiver hospital experience report."""

    model_config = ConfigDict(frozen=True)

    review_id: UUID
    hospital_id: str = Field(..., min_length=2, max_length=64)
    verification_tier: VerificationTier
    session_id: UUID | None = None
    reviewer_alias: str = Field(..., min_length=2, max_length=64)
    visit_month: str = Field(..., pattern=r"^\d{4}-\d{2}$")
    department: str = Field(..., min_length=2, max_length=80)
    overall_rating: int = Field(..., ge=1, le=5)
    wait_time_minutes: int = Field(..., ge=0, le=720)
    hygiene_rating: int = Field(..., ge=1, le=5)
    billing_transparency_rating: int = Field(..., ge=1, le=5)
    staff_respect_rating: int = Field(..., ge=1, le=5)
    swasthya_sathi_honored: bool | None = None
    pmjay_honored: bool | None = None
    oop_cost_inr: int | None = Field(default=None, ge=0, le=2000000)
    pros: str = Field(..., min_length=8, max_length=600)
    cautions: str = Field(default="", max_length=600)
    content_hash: str = Field(..., min_length=16, max_length=128)
    author_fingerprint: str = Field(..., min_length=16, max_length=128)
    helpful_count: int = Field(default=0, ge=0)
    created_at: datetime


class HospitalAISynthesis(BaseModel):
    """Structured AI synthesis summarizing verified and peer community reviews."""

    model_config = ConfigDict(frozen=True)

    hospital_id: str
    summary_headline: str = Field(..., min_length=4, max_length=280)
    key_strengths: tuple[str, ...] = Field(default_factory=tuple)
    recurring_cautions: tuple[str, ...] = Field(default_factory=tuple)
    best_for: tuple[str, ...] = Field(default_factory=tuple)
    estimated_opd_wait_window: str
    cashless_reliability_note: str
    verified_sample_size: int = Field(default=0, ge=0)
    peer_sample_size: int = Field(default=0, ge=0)
    generated_by: str = Field(default="deterministic-fallback")
    generated_at: datetime


class CorridorComparisonSide(BaseModel):
    """Comparison summary for one side of the District <-> Kolkata care corridor."""

    model_config = ConfigDict(frozen=True)

    hospital_id: str
    name: str
    district: str
    corridor_category: CorridorCategory
    hospital_category: HospitalCategory
    average_opd_wait_mins: int
    median_oop_bill_inr: int | None = None
    cashless_honored_rate: float
    trust_score: float
    transparency_score: float
    abdm_hip_verified: bool
    swasthya_sathi_empaneled: bool
    pmjay_empaneled: bool
    specialties: tuple[str, ...]


class DistrictCorridorComparison(BaseModel):
    """Side-by-side comparison between a District hub and a Kolkata tertiary center."""

    model_config = ConfigDict(frozen=True)

    district_hospital: CorridorComparisonSide
    kolkata_hospital: CorridorComparisonSide
    wait_time_delta_mins: int
    oop_delta_inr: int | None = None
    recommended_corridor_strategy: str
    portable_profile_handoff_hint: str
