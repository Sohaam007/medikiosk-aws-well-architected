"""Pure domain policy and cryptographic integrity engine for Community Screening Campaigns.

Handles:
- Deterministic lifecycle transitions for campaigns.
- Cryptographic SHA-256 item digest and Merkle manifest hash computation.
- Constant-time HMAC-SHA256 signature generation and verification.
- Pure operational metric aggregations.

INVARIANTS:
- Zero I/O, zero network, zero logging, zero framework imports.
- Pure functions and deterministic computations only.
"""

from __future__ import annotations

import hashlib
import hmac
from collections.abc import Sequence
from uuid import UUID

from medikiosk.domain.contracts.campaign import (
    BatchScreeningItem,
    Campaign,
    CampaignAggregateMetrics,
    CampaignStatus,
    SyncStatus,
)
from medikiosk.domain.errors import CampaignInvalidStateError, ValidationError

_VALID_CAMPAIGN_TRANSITIONS: dict[CampaignStatus, frozenset[CampaignStatus]] = {
    CampaignStatus.DRAFT: frozenset({CampaignStatus.ACTIVE, CampaignStatus.ARCHIVED}),
    CampaignStatus.ACTIVE: frozenset(
        {CampaignStatus.PAUSED, CampaignStatus.COMPLETED, CampaignStatus.ARCHIVED}
    ),
    CampaignStatus.PAUSED: frozenset({CampaignStatus.ACTIVE, CampaignStatus.ARCHIVED}),
    CampaignStatus.COMPLETED: frozenset({CampaignStatus.ARCHIVED}),
    CampaignStatus.ARCHIVED: frozenset(),
}


def validate_campaign_transition(current: CampaignStatus, target: CampaignStatus) -> None:
    """Validate that moving from `current` to `target` status is permissible.

    Raises:
        ValidationError: If the transition is illegal or attempts backward/terminal jumps.
    """
    if current == target:
        raise ValidationError(f"Campaign is already in status {current.value!r}")
    if target not in _VALID_CAMPAIGN_TRANSITIONS[current]:
        raise ValidationError(
            f"Invalid campaign state transition from {current.value!r} to {target.value!r}"
        )


def compute_screening_item_digest(
    *,
    session_id: UUID | str,
    anonymous_subject_id: str,
    cardio_risk_band: str,
    news2_risk_band: str | None,
    critical_veto_triggered: bool,
    screened_at_iso: str,
) -> str:
    """Compute deterministic SHA-256 digest for an individual screening item.

    Format:
        sha256("{session_id}:{anonymous_subject_id}:{cardio_risk_band}:{news2_risk_band}:{veto}:{timestamp}")
    """
    n2 = news2_risk_band or ""
    veto_str = "1" if critical_veto_triggered else "0"
    raw = (
        f"{session_id!s}:{anonymous_subject_id}:{cardio_risk_band.upper()}:"
        f"{n2.upper()}:{veto_str}:{screened_at_iso}"
    )
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def compute_manifest_digest(
    *,
    campaign_id: UUID | str,
    item_digests: Sequence[str],
    exported_at_iso: str,
) -> str:
    """Compute deterministic SHA-256 Merkle digest for a campaign batch manifest.

    Sorts item digests deterministically before joining.
    """
    sorted_items = "|".join(sorted(item_digests))
    raw = f"{campaign_id!s}:{exported_at_iso}:{sorted_items}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def generate_manifest_signature(manifest_hash: str, secret: str) -> str:
    """Generate HMAC-SHA256 signature for a manifest hash using a cluster secret."""
    if not secret:
        raise ValueError("Cannot sign manifest with empty secret")
    return hmac.new(
        secret.encode("utf-8"), manifest_hash.encode("utf-8"), hashlib.sha256
    ).hexdigest()


def verify_manifest_signature(manifest_hash: str, signature: str, secret: str) -> bool:
    """Constant-time verification of an HMAC-SHA256 manifest signature."""
    if not secret or not signature or not manifest_hash:
        return False
    expected = generate_manifest_signature(manifest_hash, secret)
    return hmac.compare_digest(expected, signature)


def aggregate_campaign_metrics(
    campaign: Campaign,
    items: Sequence[BatchScreeningItem],
) -> CampaignAggregateMetrics:
    """Compute deterministic operational dashboard metrics across campaign items."""
    total_screened = len(items)
    critical_veto_count = sum(1 for it in items if it.critical_veto_triggered)
    high_risk_count = sum(
        1
        for it in items
        if it.cardio_risk_band.upper() in {"HIGH", "CRITICAL", "VERY_HIGH"}
        or (it.news2_risk_band and it.news2_risk_band.upper() in {"HIGH", "MEDIUM"})
    )
    synced_count = sum(1 for it in items if it.sync_status == SyncStatus.SYNCED)
    pending_sync_count = sum(1 for it in items if it.sync_status == SyncStatus.PENDING_SYNC)

    completion_rate = (
        min(1.0, round(total_screened / campaign.target_screenings, 4))
        if campaign.target_screenings > 0
        else 0.0
    )

    return CampaignAggregateMetrics(
        campaign_id=campaign.campaign_id,
        total_screened=total_screened,
        target_screenings=campaign.target_screenings,
        completion_rate=completion_rate,
        critical_veto_count=critical_veto_count,
        high_risk_count=high_risk_count,
        synced_count=synced_count,
        pending_sync_count=pending_sync_count,
    )


def assert_campaign_allows_intake(campaign: Campaign) -> None:
    """Assert that a campaign is active and accepts new screening registrations."""
    if campaign.status != CampaignStatus.ACTIVE:
        raise CampaignInvalidStateError(
            f"Cannot register screenings for campaign in {campaign.status.value!r} state"
        )
