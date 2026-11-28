"""API routes for Community Screening Campaign Mode (F-005).

Provides endpoints for:
- Campaign management (create, list, transition lifecycle status).
- Offline-capable batch screening registration.
- Cryptographically signed manifest export and sync ingestion.
- Zero-PHI aggregate operational metrics.
"""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Annotated
from uuid import UUID

import structlog
from fastapi import APIRouter, Depends, Query, status

from medikiosk.api.dependencies.auth import require_kiosk_or_clinician
from medikiosk.api.dependencies.container import get_campaign_service_dep
from medikiosk.api.schemas.campaign import (
    BatchScreeningItemCreateRequest,
    BatchScreeningItemListResponse,
    BatchScreeningItemResponse,
    CampaignCreateRequest,
    CampaignListResponse,
    CampaignManifestResponse,
    CampaignMetricsResponse,
    CampaignResponse,
    CampaignSyncRequest,
    CampaignSyncResponse,
    CampaignTransitionRequest,
)
from medikiosk.domain.contracts.campaign import CampaignStatus
from medikiosk.services.campaign_service import CampaignService

log = structlog.get_logger(__name__)

router = APIRouter(prefix="/api/campaigns", tags=["campaigns"])

_UserDep = Annotated[dict[str, object], Depends(require_kiosk_or_clinician)]
_ServiceDep = Annotated[CampaignService, Depends(get_campaign_service_dep)]


@router.post("", response_model=CampaignResponse, status_code=status.HTTP_201_CREATED)
async def create_campaign(
    body: CampaignCreateRequest,
    current_user: _UserDep,
    service: _ServiceDep,
) -> CampaignResponse:
    """Register a new community screening drive."""
    now = datetime.now(UTC)
    actor_role = str(current_user.get("role", "unknown"))
    campaign = await service.create_campaign(
        name=body.name,
        location_code=body.location_code,
        target_screenings=body.target_screenings,
        start_date=body.start_date,
        end_date=body.end_date,
        actor_role=actor_role,
        now=now,
    )
    return CampaignResponse.from_domain(campaign)


@router.get("", response_model=CampaignListResponse)
async def list_campaigns(
    service: _ServiceDep,
    _current_user: _UserDep,
    status_filter: Annotated[CampaignStatus | None, Query(alias="status")] = None,
) -> CampaignListResponse:
    """List screening campaigns, optionally filtered by status."""
    campaigns = await service.list_campaigns(status=status_filter)
    return CampaignListResponse(
        campaigns=[CampaignResponse.from_domain(c) for c in campaigns],
        total_count=len(campaigns),
    )


@router.get("/{campaign_id}", response_model=CampaignResponse)
async def get_campaign(
    campaign_id: UUID,
    _current_user: _UserDep,
    service: _ServiceDep,
) -> CampaignResponse:
    """Fetch campaign details by ID."""
    campaign = await service.get_campaign(campaign_id)
    return CampaignResponse.from_domain(campaign)


@router.post("/{campaign_id}/transition", response_model=CampaignResponse)
async def transition_campaign_status(
    campaign_id: UUID,
    body: CampaignTransitionRequest,
    current_user: _UserDep,
    service: _ServiceDep,
) -> CampaignResponse:
    """Transition campaign to a new status (e.g. DRAFT -> ACTIVE)."""
    now = datetime.now(UTC)
    actor_role = str(current_user.get("role", "unknown"))
    updated = await service.transition_status(
        campaign_id=campaign_id,
        target_status=body.status,
        actor_role=actor_role,
        now=now,
    )
    return CampaignResponse.from_domain(updated)


@router.post(
    "/{campaign_id}/items",
    response_model=BatchScreeningItemResponse,
    status_code=status.HTTP_201_CREATED,
)
async def record_screening_item(
    campaign_id: UUID,
    body: BatchScreeningItemCreateRequest,
    current_user: _UserDep,
    service: _ServiceDep,
) -> BatchScreeningItemResponse:
    """Record an individual completed screening session into the campaign batch."""
    now = datetime.now(UTC)
    actor_role = str(current_user.get("role", "unknown"))
    item = await service.record_screening_item(
        campaign_id=campaign_id,
        session_id=body.session_id,
        anonymous_subject_id=body.anonymous_subject_id,
        cardio_risk_band=body.cardio_risk_band,
        news2_risk_band=body.news2_risk_band,
        critical_veto_triggered=body.critical_veto_triggered,
        screened_at=body.screened_at,
        actor_role=actor_role,
        now=now,
    )
    return BatchScreeningItemResponse.from_domain(item)


@router.get("/{campaign_id}/items", response_model=BatchScreeningItemListResponse)
async def list_campaign_screening_items(
    campaign_id: UUID,
    _current_user: _UserDep,
    service: _ServiceDep,
) -> BatchScreeningItemListResponse:
    """List all opaque screening items recorded in a campaign."""
    items = await service.list_screening_items(campaign_id)
    return BatchScreeningItemListResponse(
        campaign_id=campaign_id,
        items=[BatchScreeningItemResponse.from_domain(it) for it in items],
        total_count=len(items),
    )


@router.post("/{campaign_id}/export-manifest", response_model=CampaignManifestResponse)
async def export_campaign_manifest(
    campaign_id: UUID,
    current_user: _UserDep,
    service: _ServiceDep,
) -> CampaignManifestResponse:
    """Generate a signed cryptographic manifest of all campaign items for offline transfer."""
    now = datetime.now(UTC)
    actor_role = str(current_user.get("role", "unknown"))
    manifest = await service.export_manifest(campaign_id, now, actor_role=actor_role)
    return CampaignManifestResponse.from_domain(manifest)


@router.post("/sync-manifest", response_model=CampaignSyncResponse)
async def sync_campaign_manifest(
    body: CampaignSyncRequest,
    current_user: _UserDep,
    service: _ServiceDep,
) -> CampaignSyncResponse:
    """Verify cryptographic signature and ingest an offline batch manifest."""
    now = datetime.now(UTC)
    actor_role = str(current_user.get("role", "unknown"))
    synced_count = await service.sync_manifest(
        manifest=body.manifest,
        actor_role=actor_role,
        now=now,
    )
    return CampaignSyncResponse(
        campaign_id=body.manifest.campaign_id,
        synced_items_count=synced_count,
        synced_at=now,
    )


@router.get("/{campaign_id}/metrics", response_model=CampaignMetricsResponse)
async def get_campaign_metrics(
    campaign_id: UUID,
    _current_user: _UserDep,
    service: _ServiceDep,
) -> CampaignMetricsResponse:
    """Retrieve de-identified aggregate operational dashboard metrics."""
    metrics = await service.get_metrics(campaign_id)
    return CampaignMetricsResponse.from_domain(metrics)
