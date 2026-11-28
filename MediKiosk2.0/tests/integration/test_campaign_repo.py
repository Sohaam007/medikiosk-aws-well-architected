from datetime import UTC, datetime
from uuid import uuid4

import pytest
import pytest_asyncio

from medikiosk.adapters.database.campaign_repo import SQLCampaignRepository
from medikiosk.adapters.database.engine import (
    create_all_tables,
    get_engine,
    get_session_factory,
)
from medikiosk.adapters.database.session_repo import SQLSessionRepository
from medikiosk.domain.contracts import (
    InformantType,
    SessionState,
    SessionStatus,
)
from medikiosk.domain.contracts.campaign import (
    BatchScreeningItem,
    Campaign,
    CampaignStatus,
    SyncStatus,
)
from medikiosk.domain.errors import CampaignConflictError

TEST_DB_URL = "sqlite+aiosqlite:///:memory:"
NOW = datetime(2026, 11, 5, 12, 0, tzinfo=UTC)


@pytest_asyncio.fixture
async def db_session_factory():
    get_engine.cache_clear()
    engine = get_engine(TEST_DB_URL)
    await create_all_tables(engine)
    factory = get_session_factory(engine)
    yield factory
    await engine.dispose()
    get_engine.cache_clear()


@pytest.mark.asyncio
async def test_campaign_crud_in_sqlite(db_session_factory) -> None:
    async with db_session_factory() as db:
        repo = SQLCampaignRepository(db)
        campaign_id = uuid4()
        c = Campaign(
            campaign_id=campaign_id,
            name="Rural Outreach Camp",
            location_code="WB-MUR-01",
            target_screenings=200,
            status=CampaignStatus.DRAFT,
            start_date=NOW,
            end_date=None,
            created_at=NOW,
            updated_at=NOW,
        )

        created = await repo.create_campaign(c)
        assert created.campaign_id == campaign_id

        fetched = await repo.get_campaign(campaign_id)
        assert fetched == c

        updated = c.model_copy(update={"status": CampaignStatus.ACTIVE, "updated_at": NOW})
        await repo.update_campaign(updated)

        refetched = await repo.get_campaign(campaign_id)
        assert refetched is not None
        assert refetched.status == CampaignStatus.ACTIVE

        all_campaigns = await repo.list_campaigns()
        assert len(all_campaigns) == 1
        assert all_campaigns[0].campaign_id == campaign_id

        filtered = await repo.list_campaigns(status=CampaignStatus.ACTIVE)
        assert len(filtered) == 1


@pytest.mark.asyncio
async def test_screening_item_persistence_and_constraints(db_session_factory) -> None:
    async with db_session_factory() as db:
        session_repo = SQLSessionRepository(db)
        campaign_repo = SQLCampaignRepository(db)

        # 1. Setup session and campaign
        session_id = uuid4()
        await session_repo.create(
            SessionState(
                session_id=session_id,
                patient_language="hi",
                created_at=NOW,
                status=SessionStatus.ACTIVE,
                consent_status=True,
                intake_progress=1.0,
                informant_type=InformantType.PATIENT,
            )
        )

        campaign_id = uuid4()
        await campaign_repo.create_campaign(
            Campaign(
                campaign_id=campaign_id,
                name="Cardio Van Drive",
                location_code="VAN-01",
                target_screenings=50,
                status=CampaignStatus.ACTIVE,
                start_date=NOW,
                end_date=None,
                created_at=NOW,
                updated_at=NOW,
            )
        )

        # 2. Add screening item
        item_id = uuid4()
        item = BatchScreeningItem(
            item_id=item_id,
            campaign_id=campaign_id,
            session_id=session_id,
            anonymous_subject_id="ANON-77889",
            cardio_risk_band="CRITICAL",
            news2_risk_band="HIGH",
            critical_veto_triggered=True,
            sync_status=SyncStatus.PENDING_SYNC,
            screened_at=NOW,
            item_digest="e" * 64,
        )
        await campaign_repo.add_screening_item(item)
        await db.commit()

        fetched = await campaign_repo.get_screening_item(item_id)
        assert fetched == item

        by_session = await campaign_repo.get_screening_item_by_session(session_id)
        assert by_session == item

        # 3. Duplicate session_id raises conflict
        duplicate_item = item.model_copy(update={"item_id": uuid4()})
        with pytest.raises(CampaignConflictError):
            await campaign_repo.add_screening_item(duplicate_item)

        # 4. Update sync status
        updated_item = await campaign_repo.update_screening_item_sync_status(
            item_id, SyncStatus.SYNCED
        )
        assert updated_item.sync_status == SyncStatus.SYNCED
