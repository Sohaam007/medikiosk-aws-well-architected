from datetime import UTC, datetime
from uuid import UUID, uuid4

import pytest

from medikiosk.domain.contracts.audit import AuditEvent, AuditEventType
from medikiosk.domain.contracts.campaign import (
    BatchScreeningItem,
    Campaign,
    CampaignStatus,
    SyncStatus,
)
from medikiosk.domain.errors import (
    CampaignInvalidStateError,
    CampaignManifestVerificationError,
    CampaignNotFoundError,
)
from medikiosk.services.campaign_service import CampaignService

NOW = datetime(2026, 11, 5, 12, 0, tzinfo=UTC)
SECRET = "test-cluster-secret-key-32chars-min"  # noqa: S105


class FakeCampaignRepository:
    def __init__(self) -> None:
        self.campaigns: dict[UUID, Campaign] = {}
        self.items: dict[UUID, BatchScreeningItem] = {}

    async def create_campaign(self, campaign: Campaign) -> Campaign:
        self.campaigns[campaign.campaign_id] = campaign
        return campaign

    async def get_campaign(self, campaign_id: UUID) -> Campaign | None:
        return self.campaigns.get(campaign_id)

    async def update_campaign(self, campaign: Campaign) -> Campaign:
        if campaign.campaign_id not in self.campaigns:
            raise CampaignNotFoundError("Not found")
        self.campaigns[campaign.campaign_id] = campaign
        return campaign

    async def list_campaigns(self, *, status: CampaignStatus | None = None) -> list[Campaign]:
        all_c = list(self.campaigns.values())
        if status is not None:
            return [c for c in all_c if c.status == status]
        return all_c

    async def add_screening_item(self, item: BatchScreeningItem) -> BatchScreeningItem:
        if item.campaign_id not in self.campaigns:
            raise CampaignNotFoundError("Parent campaign not found")
        self.items[item.item_id] = item
        return item

    async def get_screening_item(self, item_id: UUID) -> BatchScreeningItem | None:
        return self.items.get(item_id)

    async def get_screening_item_by_session(self, session_id: UUID) -> BatchScreeningItem | None:
        for it in self.items.values():
            if it.session_id == session_id:
                return it
        return None

    async def list_screening_items(self, campaign_id: UUID) -> list[BatchScreeningItem]:
        return [it for it in self.items.values() if it.campaign_id == campaign_id]

    async def update_screening_item_sync_status(
        self, item_id: UUID, sync_status: SyncStatus
    ) -> BatchScreeningItem:
        if item_id not in self.items:
            raise CampaignNotFoundError("Item not found")
        it = self.items[item_id]
        updated = it.model_copy(update={"sync_status": sync_status})
        self.items[item_id] = updated
        return updated


class FakeAuditRepository:
    def __init__(self) -> None:
        self.events: list[AuditEvent] = []

    async def append(self, event: AuditEvent) -> AuditEvent:
        self.events.append(event)
        return event

    async def get_latest_sequence(self, session_id: UUID) -> int:
        matched = [e for e in self.events if e.session_id == session_id]
        return max((e.sequence_number for e in matched), default=-1)


@pytest.fixture
def service_fixture():
    campaign_repo = FakeCampaignRepository()
    audit_repo = FakeAuditRepository()
    service = CampaignService(
        campaign_repo=campaign_repo,
        audit_repo=audit_repo,
        sync_secret=SECRET,
    )
    return service, campaign_repo, audit_repo


@pytest.mark.asyncio
async def test_create_and_transition_campaign(service_fixture) -> None:
    service, _campaign_repo, audit_repo = service_fixture

    campaign = await service.create_campaign(
        name="Field Health Camp 01",
        location_code="DEL-01",
        target_screenings=100,
        start_date=NOW,
        end_date=None,
        actor_role="Triage_Nurse",
        now=NOW,
    )
    assert campaign.status == CampaignStatus.DRAFT
    assert len(audit_repo.events) == 1
    assert audit_repo.events[0].event_type == AuditEventType.CAMPAIGN_CREATED

    # Transition DRAFT -> ACTIVE
    active = await service.transition_status(
        campaign_id=campaign.campaign_id,
        target_status=CampaignStatus.ACTIVE,
        actor_role="Triage_Nurse",
        now=NOW,
    )
    assert active.status == CampaignStatus.ACTIVE
    assert len(audit_repo.events) == 2
    assert audit_repo.events[1].event_type == AuditEventType.CAMPAIGN_STATUS_TRANSITIONED


@pytest.mark.asyncio
async def test_record_screening_item_and_export_manifest(service_fixture) -> None:
    service, _campaign_repo, _audit_repo = service_fixture

    # Try recording item in draft state -> raises
    campaign = await service.create_campaign(
        name="Camp",
        location_code="LOC",
        target_screenings=50,
        start_date=NOW,
        end_date=None,
        actor_role="Triage_Nurse",
        now=NOW,
    )
    session_id = uuid4()
    with pytest.raises(CampaignInvalidStateError):
        await service.record_screening_item(
            campaign_id=campaign.campaign_id,
            session_id=session_id,
            anonymous_subject_id="SUBJ-12345",
            cardio_risk_band="MODERATE",
            news2_risk_band="LOW",
            critical_veto_triggered=False,
            screened_at=NOW,
            actor_role="Kiosk_Device",
            now=NOW,
        )

    # Activate
    await service.transition_status(
        campaign_id=campaign.campaign_id,
        target_status=CampaignStatus.ACTIVE,
        actor_role="Triage_Nurse",
        now=NOW,
    )

    # Record item
    item = await service.record_screening_item(
        campaign_id=campaign.campaign_id,
        session_id=session_id,
        anonymous_subject_id="SUBJ-12345",
        cardio_risk_band="HIGH",
        news2_risk_band="HIGH",
        critical_veto_triggered=True,
        screened_at=NOW,
        actor_role="Kiosk_Device",
        now=NOW,
    )
    assert item.critical_veto_triggered is True
    assert item.sync_status == SyncStatus.PENDING_SYNC

    # Export manifest
    manifest = await service.export_manifest(campaign.campaign_id, NOW)
    assert manifest.total_screenings == 1
    assert manifest.critical_veto_count == 1
    assert len(manifest.signature) == 64
    assert len(manifest.manifest_hash) == 64


@pytest.mark.asyncio
async def test_sync_manifest_success_and_tamper_rejections(service_fixture) -> None:
    service, campaign_repo, _audit_repo = service_fixture

    campaign = await service.create_campaign(
        name="Camp Sync",
        location_code="PUN-01",
        target_screenings=50,
        start_date=NOW,
        end_date=None,
        actor_role="Triage_Nurse",
        now=NOW,
    )
    await service.transition_status(
        campaign_id=campaign.campaign_id,
        target_status=CampaignStatus.ACTIVE,
        actor_role="Triage_Nurse",
        now=NOW,
    )
    item = await service.record_screening_item(
        campaign_id=campaign.campaign_id,
        session_id=uuid4(),
        anonymous_subject_id="SUBJ-ABCDE",
        cardio_risk_band="LOW",
        news2_risk_band=None,
        critical_veto_triggered=False,
        screened_at=NOW,
        actor_role="Kiosk_Device",
        now=NOW,
    )
    manifest = await service.export_manifest(campaign.campaign_id, NOW)

    # Tampered signature -> raises
    tampered_sig_manifest = manifest.model_copy(update={"signature": "0" * 64})
    with pytest.raises(CampaignManifestVerificationError, match="signature verification failed"):
        await service.sync_manifest(manifest=tampered_sig_manifest, actor_role="Clinician", now=NOW)

    # Tampered manifest hash -> raises
    tampered_hash_manifest = manifest.model_copy(update={"manifest_hash": "f" * 64})
    with pytest.raises(CampaignManifestVerificationError):
        await service.sync_manifest(
            manifest=tampered_hash_manifest, actor_role="Clinician", now=NOW
        )

    # Valid sync
    synced_count = await service.sync_manifest(manifest=manifest, actor_role="Clinician", now=NOW)
    assert synced_count == 1

    stored_item = await campaign_repo.get_screening_item(item.item_id)
    assert stored_item is not None
    assert stored_item.sync_status == SyncStatus.SYNCED


@pytest.mark.asyncio
async def test_get_metrics(service_fixture) -> None:
    service, _campaign_repo, _ = service_fixture

    campaign = await service.create_campaign(
        name="Metrics Camp",
        location_code="BLR-01",
        target_screenings=20,
        start_date=NOW,
        end_date=None,
        actor_role="Triage_Nurse",
        now=NOW,
    )
    await service.transition_status(
        campaign_id=campaign.campaign_id,
        target_status=CampaignStatus.ACTIVE,
        actor_role="Triage_Nurse",
        now=NOW,
    )
    await service.record_screening_item(
        campaign_id=campaign.campaign_id,
        session_id=uuid4(),
        anonymous_subject_id="SUBJ-001",
        cardio_risk_band="HIGH",
        news2_risk_band="HIGH",
        critical_veto_triggered=True,
        screened_at=NOW,
        actor_role="Kiosk_Device",
        now=NOW,
    )

    metrics = await service.get_metrics(campaign.campaign_id)
    assert metrics.total_screened == 1
    assert metrics.critical_veto_count == 1
    assert metrics.completion_rate == 0.05
    assert metrics.pending_sync_count == 1


@pytest.mark.asyncio
async def test_sync_manifest_leaf_digest_tamper_rejection(service_fixture) -> None:
    service, _, _ = service_fixture
    campaign = await service.create_campaign(
        name="Field Health Camp",
        location_code="DEL-01",
        target_screenings=10,
        start_date=NOW,
        end_date=None,
        actor_role="Triage_Nurse",
        now=NOW,
    )
    await service.transition_status(
        campaign_id=campaign.campaign_id,
        target_status=CampaignStatus.ACTIVE,
        actor_role="Triage_Nurse",
        now=NOW,
    )
    item = await service.record_screening_item(
        campaign_id=campaign.campaign_id,
        session_id=uuid4(),
        anonymous_subject_id="SUBJ-VETO",
        cardio_risk_band="CRITICAL",
        news2_risk_band="HIGH",
        critical_veto_triggered=True,
        screened_at=NOW,
        actor_role="Kiosk_Device",
        now=NOW,
    )
    manifest = await service.export_manifest(campaign.campaign_id, NOW)

    # Tamper with leaf item attributes (suppress veto & downgrade risk) while keeping item_digest
    tampered_item = item.model_copy(
        update={"critical_veto_triggered": False, "cardio_risk_band": "LOW"}
    )
    tampered_manifest = manifest.model_copy(
        update={"items": [tampered_item], "critical_veto_count": 0}
    )

    with pytest.raises(CampaignManifestVerificationError, match="leaf digest mismatch"):
        await service.sync_manifest(manifest=tampered_manifest, actor_role="Clinician", now=NOW)


@pytest.mark.asyncio
async def test_sync_manifest_idempotency_on_resync(service_fixture) -> None:
    service, campaign_repo, _ = service_fixture
    campaign = await service.create_campaign(
        name="Idempotency Camp",
        location_code="KOL-01",
        target_screenings=20,
        start_date=NOW,
        end_date=None,
        actor_role="Triage_Nurse",
        now=NOW,
    )
    await service.transition_status(
        campaign_id=campaign.campaign_id,
        target_status=CampaignStatus.ACTIVE,
        actor_role="Triage_Nurse",
        now=NOW,
    )
    item = await service.record_screening_item(
        campaign_id=campaign.campaign_id,
        session_id=uuid4(),
        anonymous_subject_id="SUBJ-IDEMP-01",
        cardio_risk_band="MODERATE",
        news2_risk_band=None,
        critical_veto_triggered=False,
        screened_at=NOW,
        actor_role="Kiosk_Device",
        now=NOW,
    )
    manifest = await service.export_manifest(campaign.campaign_id, NOW)

    # First sync
    synced_1 = await service.sync_manifest(manifest=manifest, actor_role="Clinician", now=NOW)
    assert synced_1 == 1
    stored = await campaign_repo.get_screening_item(item.item_id)
    assert stored is not None and stored.sync_status == SyncStatus.SYNCED

    # Second sync (identical manifest re-sent due to network retry)
    synced_2 = await service.sync_manifest(manifest=manifest, actor_role="Clinician", now=NOW)
    assert synced_2 == 1
    stored_again = await campaign_repo.get_screening_item(item.item_id)
    assert stored_again is not None and stored_again.sync_status == SyncStatus.SYNCED
