"""SQLAlchemy repository for Community Screening Campaigns (F-005)."""

from __future__ import annotations

from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from medikiosk.adapters.database.models import BatchScreeningItemModel, CampaignModel
from medikiosk.domain.contracts.campaign import (
    BatchScreeningItem,
    Campaign,
    CampaignStatus,
    SyncStatus,
)
from medikiosk.domain.errors import (
    CampaignConflictError,
    CampaignNotFoundError,
    StorageError,
)


def _with_utc(val: datetime | None) -> datetime | None:
    if val is None:
        return None
    return val if val.tzinfo is not None else val.replace(tzinfo=UTC)


def _require_utc(val: datetime) -> datetime:
    res = _with_utc(val)
    assert res is not None
    return res


class SQLCampaignRepository:
    """SQLAlchemy-backed persistence for campaigns and batch screening items."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    @staticmethod
    def _campaign_to_model(c: Campaign) -> CampaignModel:
        return CampaignModel(
            campaign_id=str(c.campaign_id),
            name=c.name,
            location_code=c.location_code,
            target_screenings=c.target_screenings,
            status=c.status.value,
            start_date=c.start_date,
            end_date=c.end_date,
            created_at=c.created_at,
            updated_at=c.updated_at,
        )

    @staticmethod
    def _campaign_to_domain(m: CampaignModel) -> Campaign:
        return Campaign(
            campaign_id=UUID(m.campaign_id),
            name=m.name,
            location_code=m.location_code,
            target_screenings=m.target_screenings,
            status=CampaignStatus(m.status),
            start_date=_require_utc(m.start_date),
            end_date=_with_utc(m.end_date),
            created_at=_require_utc(m.created_at),
            updated_at=_require_utc(m.updated_at),
        )

    @staticmethod
    def _item_to_model(it: BatchScreeningItem) -> BatchScreeningItemModel:
        return BatchScreeningItemModel(
            item_id=str(it.item_id),
            campaign_id=str(it.campaign_id),
            session_id=str(it.session_id),
            anonymous_subject_id=it.anonymous_subject_id,
            cardio_risk_band=it.cardio_risk_band,
            news2_risk_band=it.news2_risk_band,
            critical_veto_triggered=it.critical_veto_triggered,
            sync_status=it.sync_status.value,
            screened_at=it.screened_at,
            item_digest=it.item_digest,
        )

    @staticmethod
    def _item_to_domain(m: BatchScreeningItemModel) -> BatchScreeningItem:
        return BatchScreeningItem(
            item_id=UUID(m.item_id),
            campaign_id=UUID(m.campaign_id),
            session_id=UUID(m.session_id),
            anonymous_subject_id=m.anonymous_subject_id,
            cardio_risk_band=m.cardio_risk_band,
            news2_risk_band=m.news2_risk_band,
            critical_veto_triggered=m.critical_veto_triggered,
            sync_status=SyncStatus(m.sync_status),
            screened_at=_require_utc(m.screened_at),
            item_digest=m.item_digest,
        )

    async def create_campaign(self, campaign: Campaign) -> Campaign:
        try:
            self._session.add(self._campaign_to_model(campaign))
            await self._session.flush()
            return campaign
        except IntegrityError as exc:
            await self._session.rollback()
            raise CampaignConflictError("Campaign already exists") from exc
        except SQLAlchemyError as exc:
            await self._session.rollback()
            raise StorageError(f"Failed to create campaign: {type(exc).__name__}") from exc

    async def get_campaign(self, campaign_id: UUID) -> Campaign | None:
        try:
            result = await self._session.execute(
                select(CampaignModel).where(CampaignModel.campaign_id == str(campaign_id))
            )
            model = result.scalar_one_or_none()
            return self._campaign_to_domain(model) if model is not None else None
        except SQLAlchemyError as exc:
            raise StorageError(f"Failed to fetch campaign: {type(exc).__name__}") from exc

    async def update_campaign(self, campaign: Campaign) -> Campaign:
        try:
            result = await self._session.execute(
                select(CampaignModel).where(CampaignModel.campaign_id == str(campaign.campaign_id))
            )
            model = result.scalar_one_or_none()
            if model is None:
                raise CampaignNotFoundError("Campaign not found")
            model.name = campaign.name
            model.location_code = campaign.location_code
            model.target_screenings = campaign.target_screenings
            model.status = campaign.status.value
            model.start_date = campaign.start_date
            model.end_date = campaign.end_date
            model.updated_at = campaign.updated_at
            await self._session.flush()
            return campaign
        except CampaignNotFoundError:
            raise
        except SQLAlchemyError as exc:
            raise StorageError(f"Failed to update campaign: {type(exc).__name__}") from exc

    async def list_campaigns(self, *, status: CampaignStatus | None = None) -> list[Campaign]:
        try:
            query = select(CampaignModel)
            if status is not None:
                query = query.where(CampaignModel.status == status.value)
            query = query.order_by(CampaignModel.created_at.desc())
            result = await self._session.execute(query)
            return [self._campaign_to_domain(m) for m in result.scalars().all()]
        except SQLAlchemyError as exc:
            raise StorageError(f"Failed to list campaigns: {type(exc).__name__}") from exc

    async def add_screening_item(self, item: BatchScreeningItem) -> BatchScreeningItem:
        try:
            # Check campaign exists
            campaign = await self.get_campaign(item.campaign_id)
            if campaign is None:
                raise CampaignNotFoundError("Parent campaign not found")

            self._session.add(self._item_to_model(item))
            await self._session.flush()
            return item
        except (CampaignNotFoundError, CampaignConflictError):
            raise
        except IntegrityError as exc:
            await self._session.rollback()
            raise CampaignConflictError(
                "Screening item already registered for this session or UUID"
            ) from exc
        except SQLAlchemyError as exc:
            await self._session.rollback()
            raise StorageError(f"Failed to add screening item: {type(exc).__name__}") from exc

    async def get_screening_item(self, item_id: UUID) -> BatchScreeningItem | None:
        try:
            result = await self._session.execute(
                select(BatchScreeningItemModel).where(
                    BatchScreeningItemModel.item_id == str(item_id)
                )
            )
            model = result.scalar_one_or_none()
            return self._item_to_domain(model) if model is not None else None
        except SQLAlchemyError as exc:
            raise StorageError(f"Failed to get screening item: {type(exc).__name__}") from exc

    async def get_screening_item_by_session(self, session_id: UUID) -> BatchScreeningItem | None:
        try:
            result = await self._session.execute(
                select(BatchScreeningItemModel).where(
                    BatchScreeningItemModel.session_id == str(session_id)
                )
            )
            model = result.scalar_one_or_none()
            return self._item_to_domain(model) if model is not None else None
        except SQLAlchemyError as exc:
            raise StorageError(
                f"Failed to get screening item by session: {type(exc).__name__}"
            ) from exc

    async def list_screening_items(self, campaign_id: UUID) -> list[BatchScreeningItem]:
        try:
            result = await self._session.execute(
                select(BatchScreeningItemModel)
                .where(BatchScreeningItemModel.campaign_id == str(campaign_id))
                .order_by(
                    BatchScreeningItemModel.screened_at.asc(),
                    BatchScreeningItemModel.item_id.asc(),
                )
            )
            return [self._item_to_domain(m) for m in result.scalars().all()]
        except SQLAlchemyError as exc:
            raise StorageError(f"Failed to list screening items: {type(exc).__name__}") from exc

    async def update_screening_item_sync_status(
        self, item_id: UUID, sync_status: SyncStatus
    ) -> BatchScreeningItem:
        try:
            result = await self._session.execute(
                select(BatchScreeningItemModel).where(
                    BatchScreeningItemModel.item_id == str(item_id)
                )
            )
            model = result.scalar_one_or_none()
            if model is None:
                raise CampaignNotFoundError("Screening item not found")
            model.sync_status = sync_status.value
            await self._session.flush()
            return self._item_to_domain(model)
        except CampaignNotFoundError:
            raise
        except SQLAlchemyError as exc:
            raise StorageError(
                f"Failed to update screening item sync status: {type(exc).__name__}"
            ) from exc
