"""Application service orchestrating Community Screening Campaigns (F-005).

Coordinates:
- CampaignRepository: persistent storage of campaigns and offline batch screening items.
- AuditRepository: append-only zero-PHI medico-legal audit ledger.
- Pure domain policy: deterministic transitions, Merkle manifest digests, and HMAC signatures.

INVARIANTS:
- Inward dependency rule: imports structlog directly, never adapters.logging.
- Zero-PHI: audit payloads contain only opaque UUIDs, status values, and digests.
"""

from __future__ import annotations

import hmac
from datetime import datetime
from uuid import UUID, uuid4

import structlog

from medikiosk.domain.campaign import (
    aggregate_campaign_metrics,
    assert_campaign_allows_intake,
    compute_manifest_digest,
    compute_screening_item_digest,
    generate_manifest_signature,
    validate_campaign_transition,
    verify_manifest_signature,
)
from medikiosk.domain.contracts.audit import AuditEvent, AuditEventType
from medikiosk.domain.contracts.campaign import (
    BatchScreeningItem,
    Campaign,
    CampaignAggregateMetrics,
    CampaignManifest,
    CampaignStatus,
    SyncStatus,
)
from medikiosk.domain.errors import (
    CampaignInvalidStateError,
    CampaignManifestVerificationError,
    CampaignNotFoundError,
)
from medikiosk.ports.audit import AuditRepository
from medikiosk.ports.campaign import CampaignRepository

log = structlog.get_logger(__name__)


class CampaignService:
    """Orchestrates campaign lifecycle, batch registrations, and offline sync."""

    def __init__(
        self,
        campaign_repo: CampaignRepository,
        audit_repo: AuditRepository,
        sync_secret: str,
    ) -> None:
        self._campaign_repo = campaign_repo
        self._audit_repo = audit_repo
        self._sync_secret = sync_secret

    async def _append_audit(
        self,
        *,
        session_id: UUID,
        event_type: AuditEventType,
        payload: dict[str, object],
        now: datetime,
    ) -> None:
        seq = await self._audit_repo.get_latest_sequence(session_id) + 1
        await self._audit_repo.append(
            AuditEvent(
                event_id=uuid4(),
                session_id=session_id,
                event_type=event_type,
                timestamp=now,
                sequence_number=seq,
                payload=payload,
            )
        )

    async def create_campaign(
        self,
        *,
        name: str,
        location_code: str,
        target_screenings: int,
        start_date: datetime,
        end_date: datetime | None,
        actor_role: str,
        now: datetime,
    ) -> Campaign:
        """Create a new community screening campaign in DRAFT state."""
        campaign_id = uuid4()
        campaign = Campaign(
            campaign_id=campaign_id,
            name=name,
            location_code=location_code,
            target_screenings=target_screenings,
            status=CampaignStatus.DRAFT,
            start_date=start_date,
            end_date=end_date,
            created_at=now,
            updated_at=now,
        )
        created = await self._campaign_repo.create_campaign(campaign)
        log.info(
            "campaign_created",
            campaign_id=str(campaign_id),
            location=location_code,
            target=target_screenings,
        )
        await self._append_audit(
            session_id=campaign_id,
            event_type=AuditEventType.CAMPAIGN_CREATED,
            payload={
                "action": "create_campaign",
                "campaign_id": str(campaign_id),
                "location_code": location_code,
                "actor_role": actor_role,
            },
            now=now,
        )
        return created

    async def get_campaign(self, campaign_id: UUID) -> Campaign:
        """Fetch a campaign by UUID."""
        campaign = await self._campaign_repo.get_campaign(campaign_id)
        if campaign is None:
            raise CampaignNotFoundError(f"Campaign {campaign_id} not found")
        return campaign

    async def list_campaigns(self, *, status: CampaignStatus | None = None) -> list[Campaign]:
        """List campaigns with optional status filtering."""
        return await self._campaign_repo.list_campaigns(status=status)

    async def transition_status(
        self,
        *,
        campaign_id: UUID,
        target_status: CampaignStatus,
        actor_role: str,
        now: datetime,
    ) -> Campaign:
        """Transition a campaign to a new lifecycle state."""
        current = await self.get_campaign(campaign_id)
        validate_campaign_transition(current.status, target_status)

        updated = current.model_copy(update={"status": target_status, "updated_at": now})
        persisted = await self._campaign_repo.update_campaign(updated)
        log.info(
            "campaign_status_transitioned",
            campaign_id=str(campaign_id),
            prior_status=current.status.value,
            new_status=target_status.value,
        )
        await self._append_audit(
            session_id=campaign_id,
            event_type=AuditEventType.CAMPAIGN_STATUS_TRANSITIONED,
            payload={
                "action": "transition_status",
                "campaign_id": str(campaign_id),
                "prior_status": current.status.value,
                "new_status": target_status.value,
                "actor_role": actor_role,
            },
            now=now,
        )
        return persisted

    async def record_screening_item(
        self,
        *,
        campaign_id: UUID,
        session_id: UUID,
        anonymous_subject_id: str,
        cardio_risk_band: str,
        news2_risk_band: str | None,
        critical_veto_triggered: bool,
        screened_at: datetime,
        actor_role: str,
        now: datetime,
    ) -> BatchScreeningItem:
        """Record an individual completed screening session into the campaign batch."""
        campaign = await self.get_campaign(campaign_id)
        assert_campaign_allows_intake(campaign)

        item_digest = compute_screening_item_digest(
            session_id=session_id,
            anonymous_subject_id=anonymous_subject_id,
            cardio_risk_band=cardio_risk_band,
            news2_risk_band=news2_risk_band,
            critical_veto_triggered=critical_veto_triggered,
            screened_at_iso=screened_at.isoformat(),
        )

        item = BatchScreeningItem(
            item_id=uuid4(),
            campaign_id=campaign_id,
            session_id=session_id,
            anonymous_subject_id=anonymous_subject_id,
            cardio_risk_band=cardio_risk_band,
            news2_risk_band=news2_risk_band,
            critical_veto_triggered=critical_veto_triggered,
            sync_status=SyncStatus.PENDING_SYNC,
            screened_at=screened_at,
            item_digest=item_digest,
        )

        stored = await self._campaign_repo.add_screening_item(item)
        log.info(
            "campaign_item_recorded",
            campaign_id=str(campaign_id),
            session_id=str(session_id),
            veto=critical_veto_triggered,
        )
        await self._append_audit(
            session_id=session_id,
            event_type=AuditEventType.CAMPAIGN_BATCH_ITEM_ADDED,
            payload={
                "action": "record_screening_item",
                "campaign_id": str(campaign_id),
                "item_id": str(stored.item_id),
                "cardio_risk_band": cardio_risk_band,
                "veto": critical_veto_triggered,
                "digest": item_digest,
                "actor_role": actor_role,
            },
            now=now,
        )
        return stored

    async def list_screening_items(self, campaign_id: UUID) -> list[BatchScreeningItem]:
        """Fetch all items recorded for a campaign."""
        await self.get_campaign(campaign_id)
        return await self._campaign_repo.list_screening_items(campaign_id)

    async def export_manifest(
        self,
        campaign_id: UUID,
        now: datetime,
        actor_role: str = "kiosk",
    ) -> CampaignManifest:
        """Generate a signed cryptographic manifest of all campaign items for offline transfer."""
        await self.get_campaign(campaign_id)
        items = await self._campaign_repo.list_screening_items(campaign_id)

        item_digests = [it.item_digest for it in items]
        manifest_hash = compute_manifest_digest(
            campaign_id=campaign_id,
            item_digests=item_digests,
            exported_at_iso=now.isoformat(),
        )
        signature = generate_manifest_signature(manifest_hash, self._sync_secret)

        manifest = CampaignManifest(
            manifest_id=uuid4(),
            campaign_id=campaign_id,
            total_screenings=len(items),
            critical_veto_count=sum(1 for it in items if it.critical_veto_triggered),
            items=items,
            manifest_hash=manifest_hash,
            signature=signature,
            exported_at=now,
        )
        log.info(
            "campaign_manifest_exported",
            campaign_id=str(campaign_id),
            manifest_id=str(manifest.manifest_id),
            total=len(items),
        )
        await self._append_audit(
            session_id=campaign_id,
            event_type=AuditEventType.CAMPAIGN_MANIFEST_EXPORTED,
            payload={
                "action": "export_manifest",
                "manifest_id": str(manifest.manifest_id),
                "campaign_id": str(campaign_id),
                "total": len(items),
                "manifest_hash": manifest_hash,
                "actor_role": actor_role,
            },
            now=now,
        )
        return manifest

    async def sync_manifest(
        self,
        *,
        manifest: CampaignManifest,
        actor_role: str,
        now: datetime,
    ) -> int:
        """Verify and ingest an offline batch manifest, marking items as SYNCED."""
        # 1. Validate campaign existence, status, and item correlation
        campaign = await self.get_campaign(manifest.campaign_id)
        if campaign.status in {CampaignStatus.ARCHIVED, CampaignStatus.DRAFT}:
            raise CampaignInvalidStateError(
                f"Cannot sync batch to campaign in {campaign.status.value!r} state"
            )
        if any(it.campaign_id != manifest.campaign_id for it in manifest.items):
            raise CampaignManifestVerificationError(
                "Manifest contains screening items referencing a different campaign_id"
            )

        # 2. Validate declared metadata counts
        if manifest.total_screenings != len(manifest.items):
            raise CampaignManifestVerificationError(
                f"Declared total_screenings ({manifest.total_screenings}) "
                f"does not match item count ({len(manifest.items)})"
            )
        actual_vetos = sum(1 for it in manifest.items if it.critical_veto_triggered)
        if manifest.critical_veto_count != actual_vetos:
            raise CampaignManifestVerificationError(
                f"Declared critical_veto_count ({manifest.critical_veto_count}) "
                f"does not match items ({actual_vetos})"
            )

        # 3. Verify HMAC cryptographic signature
        if not verify_manifest_signature(
            manifest.manifest_hash, manifest.signature, self._sync_secret
        ):
            log.warning("manifest_signature_invalid", campaign_id=str(manifest.campaign_id))
            raise CampaignManifestVerificationError(
                "Manifest cryptographic signature verification failed"
            )

        # 4. Verify individual leaf item digests (tamper detection)
        for it in manifest.items:
            expected_digest = compute_screening_item_digest(
                session_id=it.session_id,
                anonymous_subject_id=it.anonymous_subject_id,
                cardio_risk_band=it.cardio_risk_band,
                news2_risk_band=it.news2_risk_band,
                critical_veto_triggered=it.critical_veto_triggered,
                screened_at_iso=it.screened_at.isoformat(),
            )
            if not hmac.compare_digest(it.item_digest, expected_digest):
                log.warning(
                    "manifest_leaf_digest_tampered",
                    campaign_id=str(manifest.campaign_id),
                    item_id=str(it.item_id),
                )
                raise CampaignManifestVerificationError(
                    f"Screening item {it.item_id} leaf digest mismatch: data tampering detected"
                )

        # 5. Verify Merkle hash integrity in constant time
        recomputed_hash = compute_manifest_digest(
            campaign_id=manifest.campaign_id,
            item_digests=[it.item_digest for it in manifest.items],
            exported_at_iso=manifest.exported_at.isoformat(),
        )
        if not hmac.compare_digest(recomputed_hash, manifest.manifest_hash):
            log.warning("manifest_hash_mismatch", campaign_id=str(manifest.campaign_id))
            raise CampaignManifestVerificationError(
                "Manifest digest does not match recomputed item Merkle digest"
            )

        # 6. Idempotently update or insert items in repository
        synced_count = 0
        for item in manifest.items:
            existing = await self._campaign_repo.get_screening_item(item.item_id)
            if existing is None:
                existing = await self._campaign_repo.get_screening_item_by_session(item.session_id)

            if existing is not None:
                await self._campaign_repo.update_screening_item_sync_status(
                    existing.item_id, SyncStatus.SYNCED
                )
                synced_count += 1
            else:
                # Store new item synced from offline remote kiosk
                new_item = item.model_copy(update={"sync_status": SyncStatus.SYNCED})
                await self._campaign_repo.add_screening_item(new_item)
                synced_count += 1

        log.info(
            "campaign_manifest_synced",
            campaign_id=str(manifest.campaign_id),
            synced_count=synced_count,
        )
        await self._append_audit(
            session_id=manifest.campaign_id,
            event_type=AuditEventType.CAMPAIGN_BATCH_SYNCED,
            payload={
                "action": "sync_manifest",
                "manifest_id": str(manifest.manifest_id),
                "campaign_id": str(manifest.campaign_id),
                "synced_count": synced_count,
                "actor_role": actor_role,
            },
            now=now,
        )
        return synced_count

    async def get_metrics(self, campaign_id: UUID) -> CampaignAggregateMetrics:
        """Calculate live aggregate operational dashboard metrics."""
        campaign = await self.get_campaign(campaign_id)
        items = await self._campaign_repo.list_screening_items(campaign_id)
        return aggregate_campaign_metrics(campaign, items)
