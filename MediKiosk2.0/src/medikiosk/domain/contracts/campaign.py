"""Domain contracts for Community Screening Campaign Mode (F-005).

Defines immutable value objects for managing offline/field screening campaigns,
tamper-evident batch synchronization manifests, and aggregate operational metrics.

INVARIANTS:
- Zero PHI: Only opaque UUIDs, anonymous tokens, risk classifications, and hashes.
- Pure value objects: Frozen Pydantic models.
"""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class CampaignStatus(str, Enum):
    """Lifecycle state machine for a community screening campaign."""

    DRAFT = "draft"
    ACTIVE = "active"
    PAUSED = "paused"
    COMPLETED = "completed"
    ARCHIVED = "archived"


class SyncStatus(str, Enum):
    """Synchronization status of an individual screening session or batch item."""

    PENDING_SYNC = "pending_sync"
    SYNCING = "syncing"
    SYNCED = "synced"
    CONFLICT = "conflict"


class Campaign(BaseModel):
    """Root metadata entity for a community screening drive.

    Attributes:
        campaign_id: Unique identifier for this screening campaign.
        name: Short descriptive label (e.g. 'Kolkata Ward 42 Cardiac Camp').
        location_code: Standard facility/ward/geocoding tag (e.g. 'WB-KOL-W42').
        target_screenings: Planned number of target participants (>= 1).
        status: Current campaign lifecycle state.
        start_date: Scheduled or actual kickoff timestamp.
        end_date: Concluded or scheduled wrap-up timestamp.
        created_at: UTC timestamp when the campaign was registered.
        updated_at: UTC timestamp of last status or metadata modification.
    """

    model_config = ConfigDict(frozen=True)

    campaign_id: UUID = Field(..., description="Unique campaign UUID")
    name: str = Field(..., min_length=3, max_length=120, description="Campaign display name")
    location_code: str = Field(
        ..., min_length=2, max_length=50, description="Geographic or facility code"
    )
    target_screenings: int = Field(..., ge=1, description="Target screening quota")
    status: CampaignStatus = Field(
        default=CampaignStatus.DRAFT, description="Current lifecycle status"
    )
    start_date: datetime = Field(..., description="Start date/time UTC")
    end_date: datetime | None = Field(default=None, description="Optional completion date/time UTC")
    created_at: datetime = Field(..., description="Creation timestamp UTC")
    updated_at: datetime = Field(..., description="Last modification timestamp UTC")


class BatchScreeningItem(BaseModel):
    """Opaque screening record within a campaign batch.

    Contains zero patient-identifiable data.
    """

    model_config = ConfigDict(frozen=True)

    item_id: UUID = Field(..., description="Unique record identifier")
    campaign_id: UUID = Field(..., description="Parent campaign UUID")
    session_id: UUID = Field(..., description="Linked intake session UUID")
    anonymous_subject_id: str = Field(
        ...,
        min_length=6,
        max_length=64,
        description="Opaque hashed or tokenized subject identifier",
    )
    cardio_risk_band: str = Field(
        ..., description="Calculated cardiovascular risk band (e.g. LOW, HIGH)"
    )
    news2_risk_band: str | None = Field(
        default=None, description="Optional physiological NEWS2 risk band"
    )
    critical_veto_triggered: bool = Field(
        default=False, description="True if red-flag clinical veto was activated"
    )
    sync_status: SyncStatus = Field(
        default=SyncStatus.PENDING_SYNC, description="Current sync status"
    )
    screened_at: datetime = Field(..., description="Screening completion timestamp UTC")
    item_digest: str = Field(
        ..., min_length=64, max_length=64, description="SHA-256 digest of record contents"
    )


class CampaignManifest(BaseModel):
    """Cryptographically signed offline batch manifest for field synchronization."""

    model_config = ConfigDict(frozen=True)

    manifest_id: UUID = Field(..., description="Unique manifest batch UUID")
    campaign_id: UUID = Field(..., description="Parent campaign UUID")
    total_screenings: int = Field(..., ge=0, description="Total batch screening records")
    critical_veto_count: int = Field(..., ge=0, description="Number of critical veto records")
    items: list[BatchScreeningItem] = Field(
        default_factory=list, description="Ordered batch screening items"
    )
    manifest_hash: str = Field(
        ..., min_length=64, max_length=64, description="SHA-256 Merkle digest of all batch items"
    )
    signature: str = Field(
        ..., min_length=64, max_length=64, description="HMAC-SHA256 cluster signature"
    )
    exported_at: datetime = Field(..., description="Export timestamp UTC")


class CampaignAggregateMetrics(BaseModel):
    """De-identified aggregate operational dashboard metrics for a campaign."""

    model_config = ConfigDict(frozen=True)

    campaign_id: UUID = Field(..., description="Campaign UUID")
    total_screened: int = Field(..., ge=0, description="Total screened participants")
    target_screenings: int = Field(..., ge=0, description="Campaign screening target")
    completion_rate: float = Field(
        ..., ge=0.0, le=1.0, description="Completion fraction [0.0, 1.0]"
    )
    critical_veto_count: int = Field(..., ge=0, description="Total critical veto count")
    high_risk_count: int = Field(..., ge=0, description="Total high cardio/NEWS2 risk count")
    synced_count: int = Field(..., ge=0, description="Total synced items")
    pending_sync_count: int = Field(..., ge=0, description="Total pending sync items")
