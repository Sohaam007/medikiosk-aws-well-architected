"""Port interface for Community Screening Campaign persistence.

Abstract repository contract for managing campaigns and offline batch screening records.
Implementations live under adapters/database/.

INVARIANT: All domain and service layers import from ports, never from adapters.
"""

from __future__ import annotations

from typing import Protocol, runtime_checkable
from uuid import UUID

from medikiosk.domain.contracts.campaign import (
    BatchScreeningItem,
    Campaign,
    CampaignStatus,
    SyncStatus,
)


@runtime_checkable
class CampaignRepository(Protocol):
    """Repository port for community screening campaign persistence."""

    async def create_campaign(self, campaign: Campaign) -> Campaign:
        """Persist a new campaign.

        Raises:
            CampaignConflictError: If campaign_id already exists.
            StorageError: On database failure.
        """
        ...

    async def get_campaign(self, campaign_id: UUID) -> Campaign | None:
        """Retrieve a campaign by UUID.

        Raises:
            StorageError: On database failure.
        """
        ...

    async def update_campaign(self, campaign: Campaign) -> Campaign:
        """Update campaign metadata or status.

        Raises:
            CampaignNotFoundError: If campaign does not exist.
            StorageError: On database failure.
        """
        ...

    async def list_campaigns(self, *, status: CampaignStatus | None = None) -> list[Campaign]:
        """List campaigns with optional status filtering.

        Raises:
            StorageError: On database failure.
        """
        ...

    async def add_screening_item(self, item: BatchScreeningItem) -> BatchScreeningItem:
        """Record an opaque screening result item into the campaign batch.

        Raises:
            CampaignConflictError: If session_id is already registered in a batch.
            CampaignNotFoundError: If campaign_id does not exist.
            StorageError: On database failure.
        """
        ...

    async def get_screening_item(self, item_id: UUID) -> BatchScreeningItem | None:
        """Fetch a single screening record by item UUID.

        Raises:
            StorageError: On database failure.
        """
        ...

    async def get_screening_item_by_session(self, session_id: UUID) -> BatchScreeningItem | None:
        """Fetch a screening record by linked intake session UUID.

        Raises:
            StorageError: On database failure.
        """
        ...

    async def list_screening_items(self, campaign_id: UUID) -> list[BatchScreeningItem]:
        """Retrieve all screening items recorded for a campaign.

        Raises:
            StorageError: On database failure.
        """
        ...

    async def update_screening_item_sync_status(
        self, item_id: UUID, sync_status: SyncStatus
    ) -> BatchScreeningItem:
        """Update the sync status of an individual screening item.

        Raises:
            CampaignNotFoundError: If item does not exist.
            StorageError: On database failure.
        """
        ...
