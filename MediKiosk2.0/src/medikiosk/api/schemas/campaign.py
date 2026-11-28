"""HTTP schemas for Community Screening Campaigns (F-005).

All models follow strict Pydantic v2 validation.
Zero-PHI: Never include patient names, contact info, or raw free text.
"""

from __future__ import annotations

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

from medikiosk.domain.contracts.campaign import (
    BatchScreeningItem,
    Campaign,
    CampaignAggregateMetrics,
    CampaignManifest,
    CampaignStatus,
    SyncStatus,
)


class CampaignCreateRequest(BaseModel):
    """Request payload to register a new screening campaign."""

    name: str = Field(..., min_length=3, max_length=120, description="Campaign display name")
    location_code: str = Field(
        ..., min_length=2, max_length=50, description="Geographic or facility code"
    )
    target_screenings: int = Field(..., ge=1, description="Planned screening quota")
    start_date: datetime = Field(..., description="Start date/time UTC")
    end_date: datetime | None = Field(default=None, description="Optional conclusion date/time UTC")

    @model_validator(mode="after")
    def validate_date_range(self) -> CampaignCreateRequest:
        if self.end_date is not None and self.end_date < self.start_date:
            raise ValueError("end_date cannot precede start_date")
        return self


class CampaignTransitionRequest(BaseModel):
    """Request payload to transition campaign lifecycle status."""

    status: CampaignStatus = Field(..., description="Target lifecycle state")


class CampaignResponse(BaseModel):
    """Response payload representing a screening campaign."""

    campaign_id: UUID
    name: str
    location_code: str
    target_screenings: int
    status: CampaignStatus
    start_date: datetime
    end_date: datetime | None
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_domain(cls, c: Campaign) -> CampaignResponse:
        return cls.model_validate(c.model_dump())


class CampaignListResponse(BaseModel):
    """Response payload listing campaigns."""

    campaigns: list[CampaignResponse]
    total_count: int = Field(ge=0)


class BatchScreeningItemCreateRequest(BaseModel):
    """Request payload to record a completed screening into a campaign."""

    session_id: UUID = Field(..., description="Linked intake session UUID")
    anonymous_subject_id: str = Field(
        ...,
        min_length=6,
        max_length=64,
        description="Opaque hashed or tokenized subject identifier",
    )
    cardio_risk_band: str = Field(..., description="Calculated cardiovascular risk band")
    news2_risk_band: str | None = Field(
        default=None, description="Optional physiological NEWS2 risk band"
    )
    critical_veto_triggered: bool = Field(
        default=False, description="True if red-flag clinical veto was activated"
    )
    screened_at: datetime = Field(..., description="Screening completion timestamp UTC")


class BatchScreeningItemResponse(BaseModel):
    """Response payload representing an opaque screening item."""

    item_id: UUID
    campaign_id: UUID
    session_id: UUID
    anonymous_subject_id: str
    cardio_risk_band: str
    news2_risk_band: str | None
    critical_veto_triggered: bool
    sync_status: SyncStatus
    screened_at: datetime
    item_digest: str

    @classmethod
    def from_domain(cls, it: BatchScreeningItem) -> BatchScreeningItemResponse:
        return cls.model_validate(it.model_dump())


class BatchScreeningItemListResponse(BaseModel):
    """Response payload listing batch screening items."""

    campaign_id: UUID
    items: list[BatchScreeningItemResponse]
    total_count: int = Field(ge=0)


class CampaignManifestResponse(BaseModel):
    """Response payload containing a signed offline sync manifest."""

    manifest_id: UUID
    campaign_id: UUID
    total_screenings: int
    critical_veto_count: int
    items: list[BatchScreeningItemResponse]
    manifest_hash: str
    signature: str
    exported_at: datetime

    @classmethod
    def from_domain(cls, m: CampaignManifest) -> CampaignManifestResponse:
        return cls(
            manifest_id=m.manifest_id,
            campaign_id=m.campaign_id,
            total_screenings=m.total_screenings,
            critical_veto_count=m.critical_veto_count,
            items=[BatchScreeningItemResponse.from_domain(it) for it in m.items],
            manifest_hash=m.manifest_hash,
            signature=m.signature,
            exported_at=m.exported_at,
        )


class CampaignSyncRequest(BaseModel):
    """Request payload to ingest an offline batch manifest."""

    manifest: CampaignManifest = Field(..., description="Signed campaign manifest")


class CampaignSyncResponse(BaseModel):
    """Response payload confirming offline manifest synchronization."""

    campaign_id: UUID
    synced_items_count: int = Field(ge=0)
    synced_at: datetime


class CampaignMetricsResponse(BaseModel):
    """De-identified aggregate operational dashboard metrics response."""

    campaign_id: UUID
    total_screened: int
    target_screenings: int
    completion_rate: float
    critical_veto_count: int
    high_risk_count: int
    synced_count: int
    pending_sync_count: int

    @classmethod
    def from_domain(cls, m: CampaignAggregateMetrics) -> CampaignMetricsResponse:
        return cls.model_validate(m.model_dump())
