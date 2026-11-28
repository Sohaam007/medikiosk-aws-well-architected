"""Deterministic synthetic demo reset and baseline fixture provisioner for MediKiosk 2.0.

This script ensures an idempotent, zero-drift demo environment:
1. Purges all previous session, audit, document, summary, and referral records.
2. Re-provisions the canonical synthetic baseline state from the synthetic demo manifest.
3. Cryptographically verifies the Merkle audit hash chain.
4. Cleans up temporary demo session storage artifacts.

Zero PHI rule:
Never inject or log real names, phone numbers, ABHA/Aadhaar IDs, or clinical transcripts.
"""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import sys
from datetime import UTC, datetime
from pathlib import Path
from typing import Any
from uuid import UUID

# Ensure src is on sys.path
_ROOT = Path(__file__).resolve().parents[1]
if str(_ROOT / "src") not in sys.path:
    sys.path.insert(0, str(_ROOT / "src"))

from sqlalchemy import delete, select  # noqa: E402
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker  # noqa: E402

from medikiosk.adapters.database.audit_repo import SQLAuditRepository  # noqa: E402
from medikiosk.adapters.database.engine import create_all_tables, get_engine  # noqa: E402
from medikiosk.adapters.database.models import (  # noqa: E402
    AuditEventModel,
    ConsentModel,
    DocumentModel,
    FHIRBundleModel,
    ReferralOutcomeModel,
    SessionModel,
    SummaryModel,
)
from medikiosk.adapters.logging import get_logger  # noqa: E402
from medikiosk.domain.audit_chain import verify_audit_chain  # noqa: E402

log = get_logger(__name__)

DEFAULT_MANIFEST_PATH = _ROOT / "data" / "demo" / "synthetic_demo_manifest.json"


def load_manifest(manifest_path: Path | str = DEFAULT_MANIFEST_PATH) -> dict[str, Any]:
    """Load and validate the synthetic demo manifest."""
    path = Path(manifest_path)
    if not path.is_file():
        raise FileNotFoundError(f"Synthetic demo manifest not found at {path}")
    with path.open("r", encoding="utf-8") as handle:
        manifest: dict[str, Any] = json.load(handle)

    # Basic structural check
    if "canonical_demo_case" not in manifest:
        raise ValueError("Manifest is missing 'canonical_demo_case'")
    return manifest


async def reset_demo_state(
    database_url: str | None = None,
    manifest_path: Path | str = DEFAULT_MANIFEST_PATH,
    clean_only: bool = False,
    clean_storage: bool = True,
) -> dict[str, Any]:
    """Idempotently reset database and storage to canonical synthetic demo state.

    Args:
        database_url: Optional override for database URL.
        manifest_path: Path to the synthetic demo manifest JSON.
        clean_only: If True, purges without reseeding.
        clean_storage: If True, cleans temporary demo session files.

    Returns:
        Structured summary dictionary.
    """
    resolved_db_url = database_url or os.getenv(
        "DATABASE_URL", "sqlite+aiosqlite:///./medikiosk.db"
    )
    engine = get_engine(resolved_db_url)

    # Ensure all tables exist before deleting/inserting
    await create_all_tables(engine)

    session_factory = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)

    async with session_factory() as db_session:
        async with db_session.begin():
            # 1. Purge dependent tables in topological order
            await db_session.execute(delete(ReferralOutcomeModel))
            await db_session.execute(delete(FHIRBundleModel))
            await db_session.execute(delete(SummaryModel))
            await db_session.execute(delete(ConsentModel))
            await db_session.execute(delete(DocumentModel))
            await db_session.execute(delete(AuditEventModel))
            await db_session.execute(delete(SessionModel))

            if not clean_only:
                manifest = load_manifest(manifest_path)
                demo_case = manifest["canonical_demo_case"]
                sess_data = demo_case["session"]

                # Parse timestamps to ensure proper timezone handling
                sess_created_at = datetime.fromisoformat(sess_data["created_at"])
                if sess_created_at.tzinfo is None:
                    sess_created_at = sess_created_at.replace(tzinfo=UTC)

                # 2. Seed canonical session
                canonical_session = SessionModel(
                    session_id=sess_data["session_id"],
                    tenant_id=sess_data.get("tenant_id", "default"),
                    department_id=sess_data.get("department_id", "general"),
                    patient_language=sess_data["patient_language"],
                    created_at=sess_created_at,
                    status=sess_data["status"],
                    consent_status=sess_data["consent_status"],
                    intake_progress=sess_data["intake_progress"],
                    informant_type=sess_data["informant_type"],
                    informant_relationship=sess_data["informant_relationship"],
                    token_number=sess_data["token_number"],
                    chamber_room=sess_data["chamber_room"],
                    billing_status=sess_data["billing_status"],
                    total_fees_inr=sess_data["total_fees_inr"],
                    selected_doctor_id=sess_data["selected_doctor_id"],
                    selected_package_ids=json.dumps(sess_data["selected_package_ids"])
                    if sess_data["selected_package_ids"]
                    else None,
                    predicted_wait_seconds=sess_data["predicted_wait_seconds"],
                    news2_score=sess_data["news2_score"],
                    news2_risk_band=sess_data["news2_risk_band"],
                    vitals_json=sess_data["vitals_json"],
                    recommended_labs_json=sess_data["recommended_labs_json"],
                    allocated_resource_id=sess_data["allocated_resource_id"],
                    porter_ticket_id=sess_data["porter_ticket_id"],
                )
                db_session.add(canonical_session)

                # 3. Seed canonical audit events with cryptographic chaining
                audit_records: list[AuditEventModel] = []
                for ev in demo_case["audit_trail"]:
                    ev_ts = datetime.fromisoformat(ev["timestamp"])
                    if ev_ts.tzinfo is None:
                        ev_ts = ev_ts.replace(tzinfo=UTC)

                    audit_model = AuditEventModel(
                        event_id=ev["event_id"],
                        session_id=ev["session_id"],
                        event_type=ev["event_type"],
                        sequence_number=ev["sequence_number"],
                        timestamp=ev_ts,
                        payload=json.dumps(ev["payload"], sort_keys=True),
                        prev_hash=ev["prev_hash"],
                        event_hash=ev["event_hash"],
                    )
                    audit_records.append(audit_model)
                    db_session.add(audit_model)

                # 4. Seed canonical document scan
                doc_data = demo_case["document"]
                doc_model = DocumentModel(
                    scan_id=doc_data["scan_id"],
                    session_id=doc_data["session_id"],
                    document_type=doc_data["document_type"],
                    image_ref=doc_data["image_ref"],
                    extracted_text=doc_data["extracted_text"],
                    confidence=doc_data["confidence"],
                )
                db_session.add(doc_model)

                # 5. Seed canonical consent record
                consent_model = ConsentModel(
                    consent_id=str(UUID("00000000-0000-0000-0003-000000000001")),
                    session_id=sess_data["session_id"],
                    purpose="clinical_triage",
                    granted=True,
                    granted_at=sess_created_at,
                    consent_text_hash="synthetic_consent_hash_v1",
                    ip_address="127.0.0.1",
                    verification_method="kiosk_touchscreen",
                )
                db_session.add(consent_model)

        # 6. Verification query within a read session
        async with session_factory() as read_session:
            sess_res = await read_session.execute(select(SessionModel))
            active_sessions = sess_res.scalars().all()

            audit_res = await read_session.execute(select(AuditEventModel))
            audit_events = audit_res.scalars().all()

            doc_res = await read_session.execute(select(DocumentModel))
            documents = doc_res.scalars().all()

            # Verify audit chain integrity using domain contracts
            domain_events = [SQLAuditRepository._to_domain(m) for m in audit_events]
            verification = verify_audit_chain(domain_events)

    # 7. Clean up file storage directory if requested
    if clean_storage:
        storage_dirs = [_ROOT / "data" / "storage", _ROOT / "storage"]
        for s_dir in storage_dirs:
            if s_dir.is_dir():
                # Remove session subdirectories or temporary demo files
                for item in s_dir.iterdir():
                    if item.is_dir() and item.name.startswith("documents"):
                        import shutil

                        shutil.rmtree(item, ignore_errors=True)

    await engine.dispose()

    result_summary = {
        "status": "ok",
        "clean_only": clean_only,
        "session_count": len(active_sessions),
        "audit_event_count": len(audit_events),
        "document_count": len(documents),
        "audit_chain_valid": verification.is_valid,
        "audit_chain_events_checked": verification.checked_events,
        "seeded_session_id": str(active_sessions[0].session_id) if active_sessions else None,
    }

    log.info(
        "demo_reset_completed",
        session_count=result_summary["session_count"],
        audit_event_count=result_summary["audit_event_count"],
        audit_chain_valid=result_summary["audit_chain_valid"],
    )

    return result_summary


def main() -> None:
    """CLI entrypoint for reset script."""
    parser = argparse.ArgumentParser(
        description="Idempotent reset of MediKiosk demo database and synthetic fixtures."
    )
    parser.add_argument(
        "--manifest",
        type=Path,
        default=DEFAULT_MANIFEST_PATH,
        help="Path to synthetic demo manifest JSON",
    )
    parser.add_argument(
        "--clean-only",
        action="store_true",
        help="Purge all demo sessions without reseeding",
    )
    parser.add_argument(
        "--database-url",
        type=str,
        default=None,
        help="Database connection URL (defaults to DATABASE_URL or local sqlite)",
    )

    args = parser.parse_args()

    try:
        summary = asyncio.run(
            reset_demo_state(
                database_url=args.database_url,
                manifest_path=args.manifest,
                clean_only=args.clean_only,
            )
        )
        print("\n" + "=" * 60)
        print("MEDIKIOSK 2.0 DEMO RESET COMPLETE")
        print("=" * 60)
        print(f"Status:            {summary['status']}")
        print(f"Clean Only:        {summary['clean_only']}")
        print(f"Active Sessions:   {summary['session_count']}")
        print(f"Audit Events:      {summary['audit_event_count']}")
        print(f"Documents:         {summary['document_count']}")
        print(f"Audit Chain Valid: {summary['audit_chain_valid']}")
        print(f"Seeded Session ID: {summary['seeded_session_id']}")
        print("=" * 60)
    except Exception as exc:
        print(f"\n[ERROR] Reset failed: {exc}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
