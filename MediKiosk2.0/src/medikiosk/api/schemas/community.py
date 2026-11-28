"""Pydantic HTTP schemas for the Verified Community Hospital Insights Hub API."""

from __future__ import annotations

from uuid import UUID

from pydantic import BaseModel, Field

from medikiosk.domain.contracts.community import (
    CommunityHospitalProfile,
    CommunityReview,
    HospitalAISynthesis,
)


class CommunityHospitalListResponse(BaseModel):
    """Response for GET /api/community/hospitals."""

    hospitals: list[CommunityHospitalProfile]
    total_count: int = Field(..., ge=0)
    districts: list[str] = Field(default_factory=list)


class CommunityHospitalDetailResponse(BaseModel):
    """Response for GET /api/community/hospitals/{hospital_id}."""

    hospital: CommunityHospitalProfile
    reviews: list[CommunityReview]
    synthesis: HospitalAISynthesis


class SubmitCommunityReviewRequest(BaseModel):
    """Request body for POST /api/community/hospitals/{hospital_id}/reviews."""

    reviewer_alias: str = Field(
        default="Anonymous Caregiver",
        min_length=2,
        max_length=48,
        description="Non-identifying alias (no full real name or phone number).",
    )
    visit_month: str = Field(..., pattern=r"^\d{4}-\d{2}$", description="YYYY-MM visit window")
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
    session_id: UUID | None = Field(
        default=None,
        description="Optional active MediKiosk session UUID for Verified Kiosk Visit badge.",
    )
    honeypot_website: str = Field(
        default="",
        max_length=120,
        description="Hidden anti-bot field; must stay empty.",
    )


class SubmitCommunityReviewResponse(BaseModel):
    """Response body for POST /api/community/hospitals/{hospital_id}/reviews."""

    review: CommunityReview
    updated_hospital: CommunityHospitalProfile
