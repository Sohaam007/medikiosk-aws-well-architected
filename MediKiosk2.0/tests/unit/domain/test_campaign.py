from datetime import UTC, datetime
from uuid import uuid4

import pytest

from medikiosk.domain.campaign import (
    aggregate_campaign_metrics,
    assert_campaign_allows_intake,
    compute_manifest_digest,
    compute_screening_item_digest,
    generate_manifest_signature,
    validate_campaign_transition,
    verify_manifest_signature,
)
from medikiosk.domain.contracts.campaign import (
    BatchScreeningItem,
    Campaign,
    CampaignStatus,
    SyncStatus,
)
from medikiosk.domain.errors import CampaignInvalidStateError, ValidationError

NOW = datetime(2026, 11, 5, 12, 0, tzinfo=UTC)


def test_campaign_contract_preserves_operational_metadata() -> None:
    campaign_id = uuid4()
    campaign = Campaign(
        campaign_id=campaign_id,
        name="Rural Health Camp 01",
        location_code="WB-MUR-01",
        target_screenings=150,
        status=CampaignStatus.DRAFT,
        start_date=NOW,
        end_date=None,
        created_at=NOW,
        updated_at=NOW,
    )
    assert campaign.campaign_id == campaign_id
    assert campaign.status == CampaignStatus.DRAFT
    assert campaign.target_screenings == 150
    assert "name" in campaign.model_dump()


@pytest.mark.parametrize(
    ("current", "target"),
    [
        (CampaignStatus.DRAFT, CampaignStatus.ACTIVE),
        (CampaignStatus.DRAFT, CampaignStatus.ARCHIVED),
        (CampaignStatus.ACTIVE, CampaignStatus.PAUSED),
        (CampaignStatus.ACTIVE, CampaignStatus.COMPLETED),
        (CampaignStatus.ACTIVE, CampaignStatus.ARCHIVED),
        (CampaignStatus.PAUSED, CampaignStatus.ACTIVE),
        (CampaignStatus.PAUSED, CampaignStatus.ARCHIVED),
        (CampaignStatus.COMPLETED, CampaignStatus.ARCHIVED),
    ],
)
def test_valid_campaign_transitions(current: CampaignStatus, target: CampaignStatus) -> None:
    validate_campaign_transition(current, target)


@pytest.mark.parametrize(
    ("current", "target"),
    [
        (CampaignStatus.DRAFT, CampaignStatus.COMPLETED),
        (CampaignStatus.DRAFT, CampaignStatus.PAUSED),
        (CampaignStatus.PAUSED, CampaignStatus.COMPLETED),
        (CampaignStatus.COMPLETED, CampaignStatus.ACTIVE),
        (CampaignStatus.COMPLETED, CampaignStatus.DRAFT),
        (CampaignStatus.ARCHIVED, CampaignStatus.ACTIVE),
        (CampaignStatus.ARCHIVED, CampaignStatus.DRAFT),
        (CampaignStatus.ACTIVE, CampaignStatus.ACTIVE),
    ],
)
def test_invalid_campaign_transitions_raise_validation_error(
    current: CampaignStatus, target: CampaignStatus
) -> None:
    with pytest.raises(ValidationError):
        validate_campaign_transition(current, target)


def test_compute_screening_item_digest_is_deterministic() -> None:
    session_id = uuid4()
    d1 = compute_screening_item_digest(
        session_id=session_id,
        anonymous_subject_id="SUBJ-99214A",
        cardio_risk_band="HIGH",
        news2_risk_band="MEDIUM",
        critical_veto_triggered=False,
        screened_at_iso=NOW.isoformat(),
    )
    d2 = compute_screening_item_digest(
        session_id=session_id,
        anonymous_subject_id="SUBJ-99214A",
        cardio_risk_band="HIGH",
        news2_risk_band="MEDIUM",
        critical_veto_triggered=False,
        screened_at_iso=NOW.isoformat(),
    )
    assert len(d1) == 64
    assert d1 == d2

    # Varying critical veto changes digest
    d3 = compute_screening_item_digest(
        session_id=session_id,
        anonymous_subject_id="SUBJ-99214A",
        cardio_risk_band="HIGH",
        news2_risk_band="MEDIUM",
        critical_veto_triggered=True,
        screened_at_iso=NOW.isoformat(),
    )
    assert d1 != d3


def test_manifest_digest_is_order_independent() -> None:
    campaign_id = uuid4()
    item_hashes_1 = ["hash_c", "hash_a", "hash_b"]
    item_hashes_2 = ["hash_b", "hash_c", "hash_a"]

    m1 = compute_manifest_digest(
        campaign_id=campaign_id,
        item_digests=item_hashes_1,
        exported_at_iso=NOW.isoformat(),
    )
    m2 = compute_manifest_digest(
        campaign_id=campaign_id,
        item_digests=item_hashes_2,
        exported_at_iso=NOW.isoformat(),
    )
    assert m1 == m2


def test_hmac_signature_generation_and_verification() -> None:
    manifest_hash = "a" * 64
    secret = "test-secret-key-entropy-64chars"  # noqa: S105

    sig = generate_manifest_signature(manifest_hash, secret)
    assert len(sig) == 64
    assert verify_manifest_signature(manifest_hash, sig, secret) is True
    tampered_sig = "tampered_signature" + "0" * 46
    assert verify_manifest_signature(manifest_hash, tampered_sig, secret) is False
    assert verify_manifest_signature("b" * 64, sig, secret) is False
    assert verify_manifest_signature(manifest_hash, sig, "wrong_secret") is False


def test_aggregate_campaign_metrics_calculation() -> None:
    campaign_id = uuid4()
    campaign = Campaign(
        campaign_id=campaign_id,
        name="Camp A",
        location_code="WB-01",
        target_screenings=10,
        status=CampaignStatus.ACTIVE,
        start_date=NOW,
        created_at=NOW,
        updated_at=NOW,
    )
    items = [
        BatchScreeningItem(
            item_id=uuid4(),
            campaign_id=campaign_id,
            session_id=uuid4(),
            anonymous_subject_id="SUBJ-001",
            cardio_risk_band="LOW",
            news2_risk_band=None,
            critical_veto_triggered=False,
            sync_status=SyncStatus.SYNCED,
            screened_at=NOW,
            item_digest="0" * 64,
        ),
        BatchScreeningItem(
            item_id=uuid4(),
            campaign_id=campaign_id,
            session_id=uuid4(),
            anonymous_subject_id="SUBJ-002",
            cardio_risk_band="CRITICAL",
            news2_risk_band="HIGH",
            critical_veto_triggered=True,
            sync_status=SyncStatus.PENDING_SYNC,
            screened_at=NOW,
            item_digest="1" * 64,
        ),
    ]

    metrics = aggregate_campaign_metrics(campaign, items)
    assert metrics.total_screened == 2
    assert metrics.target_screenings == 10
    assert metrics.completion_rate == 0.2
    assert metrics.critical_veto_count == 1
    assert metrics.high_risk_count == 1
    assert metrics.synced_count == 1
    assert metrics.pending_sync_count == 1


def test_assert_campaign_allows_intake_enforces_active_state() -> None:
    campaign_id = uuid4()
    draft = Campaign(
        campaign_id=campaign_id,
        name="Camp A",
        location_code="WB-01",
        target_screenings=10,
        status=CampaignStatus.DRAFT,
        start_date=NOW,
        created_at=NOW,
        updated_at=NOW,
    )
    with pytest.raises(CampaignInvalidStateError):
        assert_campaign_allows_intake(draft)

    active = draft.model_copy(update={"status": CampaignStatus.ACTIVE})
    assert_campaign_allows_intake(active)


def test_aggregate_campaign_metrics_zero_target_guard() -> None:
    campaign = Campaign(
        campaign_id=uuid4(),
        name="Zero Target Camp",
        location_code="WB-01",
        target_screenings=1,
        status=CampaignStatus.ACTIVE,
        start_date=NOW,
        created_at=NOW,
        updated_at=NOW,
    )
    # Using model_construct to test division-by-zero defense in aggregate_campaign_metrics
    zero_target_campaign = Campaign.model_construct(
        campaign_id=campaign.campaign_id,
        name=campaign.name,
        location_code=campaign.location_code,
        target_screenings=0,
        status=campaign.status,
        start_date=campaign.start_date,
        end_date=campaign.end_date,
        created_at=campaign.created_at,
        updated_at=campaign.updated_at,
    )
    metrics = aggregate_campaign_metrics(zero_target_campaign, [])
    assert metrics.completion_rate == 0.0
