"""API routes for the Verified Community Hospital Insights Hub."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from medikiosk.api.dependencies.auth import require_kiosk_or_clinician
from medikiosk.api.dependencies.container import get_community_service_dep
from medikiosk.api.schemas.community import (
    CommunityHospitalDetailResponse,
    CommunityHospitalListResponse,
    SubmitCommunityReviewRequest,
    SubmitCommunityReviewResponse,
)
from medikiosk.domain.contracts.community import (
    CommunityReview,
    CorridorCategory,
    DistrictCorridorComparison,
    HospitalAISynthesis,
)
from medikiosk.services.community_service import CommunityService

router = APIRouter(prefix="/api/community", tags=["community"])

_CommunityServiceDep = Annotated[CommunityService, Depends(get_community_service_dep)]
_AuthDep = Annotated[dict[str, object], Depends(require_kiosk_or_clinician)]


@router.get("/hospitals", response_model=CommunityHospitalListResponse)
async def list_community_hospitals(
    community_svc: _CommunityServiceDep,
    district: Annotated[str | None, Query(description="Optional district filter")] = None,
    corridor_category: Annotated[
        CorridorCategory | None, Query(description="Optional corridor tier filter")
    ] = None,
    search: Annotated[str | None, Query(description="Search by hospital or specialty")] = None,
    swasthya_sathi_only: Annotated[bool, Query()] = False,
    pmjay_only: Annotated[bool, Query()] = False,
) -> CommunityHospitalListResponse:
    """List regional hospitals with live community trust, billing, and wait-time scores."""
    hospitals = await community_svc.list_hospitals(
        district=district,
        corridor_category=corridor_category,
        search=search,
        swasthya_sathi_only=swasthya_sathi_only,
        pmjay_only=pmjay_only,
    )
    all_districts = sorted({h.district for h in hospitals})
    return CommunityHospitalListResponse(
        hospitals=hospitals,
        total_count=len(hospitals),
        districts=all_districts,
    )


@router.get("/corridor/compare", response_model=DistrictCorridorComparison)
async def compare_care_corridor(
    community_svc: _CommunityServiceDep,
    district_hospital_id: str | None = Query(default=None),
    kolkata_hospital_id: str | None = Query(default=None),
) -> DistrictCorridorComparison:
    """Compare a Bengal District hub hospital vs a Kolkata tertiary referral hospital."""
    return await community_svc.compare_corridor(
        district_hospital_id=district_hospital_id,
        kolkata_hospital_id=kolkata_hospital_id,
    )


@router.get("/hospitals/{hospital_id}", response_model=CommunityHospitalDetailResponse)
async def get_community_hospital_detail(
    hospital_id: str,
    community_svc: _CommunityServiceDep,
) -> CommunityHospitalDetailResponse:
    """Return full profile, verified-first reviews, and AI summary for a hospital."""
    detail = await community_svc.get_hospital_detail(hospital_id)
    if detail is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Hospital not found in community directory",
        )
    hospital, reviews, synthesis = detail
    return CommunityHospitalDetailResponse(
        hospital=hospital,
        reviews=reviews,
        synthesis=synthesis,
    )


@router.get("/hospitals/{hospital_id}/synthesis", response_model=HospitalAISynthesis)
async def get_hospital_synthesis(
    hospital_id: str,
    community_svc: _CommunityServiceDep,
) -> HospitalAISynthesis:
    """Return cached or fresh qualitative community synthesis for a hospital."""
    synthesis = await community_svc.synthesize_hospital(hospital_id, force_refresh=False)
    if synthesis is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Hospital not found in community directory",
        )
    return synthesis


@router.post("/hospitals/{hospital_id}/synthesize", response_model=HospitalAISynthesis)
async def refresh_hospital_synthesis(
    hospital_id: str,
    current_user: _AuthDep,
    community_svc: _CommunityServiceDep,
) -> HospitalAISynthesis:
    """Trigger fresh AI synthesis over latest vetted community reports."""
    synthesis = await community_svc.synthesize_hospital(hospital_id, force_refresh=True)
    if synthesis is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Hospital not found in community directory",
        )
    return synthesis


@router.post(
    "/hospitals/{hospital_id}/reviews",
    response_model=SubmitCommunityReviewResponse,
    status_code=status.HTTP_201_CREATED,
)
async def submit_community_review(
    hospital_id: str,
    body: SubmitCommunityReviewRequest,
    request: Request,
    current_user: _AuthDep,
    community_svc: _CommunityServiceDep,
) -> SubmitCommunityReviewResponse:
    """Submit an anti-PII-screened, dedup-protected hospital experience report."""
    sub = str(current_user.get("sub") or "anonymous")
    client_ip = request.client.host if request.client else "unknown"
    author_key = f"{sub}:{client_ip}:{body.reviewer_alias.strip().lower()}"

    result = await community_svc.submit_review(
        hospital_id=hospital_id,
        author_key=author_key,
        reviewer_alias=body.reviewer_alias,
        visit_month=body.visit_month,
        department=body.department,
        overall_rating=body.overall_rating,
        wait_time_minutes=body.wait_time_minutes,
        hygiene_rating=body.hygiene_rating,
        billing_transparency_rating=body.billing_transparency_rating,
        staff_respect_rating=body.staff_respect_rating,
        swasthya_sathi_honored=body.swasthya_sathi_honored,
        pmjay_honored=body.pmjay_honored,
        oop_cost_inr=body.oop_cost_inr,
        pros=body.pros,
        cautions=body.cautions,
        session_id=body.session_id,
        honeypot_website=body.honeypot_website,
    )
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Hospital not found in community directory",
        )
    review, updated_hospital = result
    return SubmitCommunityReviewResponse(
        review=review,
        updated_hospital=updated_hospital,
    )


@router.post("/reviews/{review_id}/helpful", response_model=CommunityReview)
async def upvote_helpful_review(
    review_id: UUID,
    current_user: _AuthDep,
    community_svc: _CommunityServiceDep,
) -> CommunityReview:
    """Mark a community review as helpful."""
    updated = await community_svc.mark_helpful(review_id)
    if updated is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Community review not found",
        )
    return updated
