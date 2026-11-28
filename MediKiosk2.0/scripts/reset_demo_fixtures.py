"""Deterministic synthetic demo reset and failure fixture generator (F-003).

Resets the local database to a known, reproducible synthetic state for the
SEVA 2026 demo without accumulating orphaned sessions or drifting audit chains.

Invariants enforced:
1. Zero PHI: Only opaque UUIDs, synthetic tokens (SYN-####), and mock IDs.
2. Idempotence: Running 1, 2, or 10 times results in the exact same database state.
3. Explicit boundary labels: All records match INTEGRATIONS.md vocabulary.
4. Non-binding referrals: Referral candidate records are local screening guidance only.
"""

# ruff: noqa: E402

from __future__ import annotations

import argparse
import asyncio
import hashlib
import json
import sys
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

# Ensure src is in python path
ROOT_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT_DIR / "src"))

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from medikiosk.adapters.config import get_settings
from medikiosk.adapters.database.engine import create_all_tables, get_engine
from medikiosk.adapters.database.models import (
    AuditEventModel,
    ConsentModel,
    DocumentModel,
    FHIRBundleModel,
    ReferralOutcomeModel,
    SessionModel,
    SummaryModel,
)
from medikiosk.adapters.logging import get_logger

log = get_logger(__name__)

# Canonical synthetic demo timestamps (fixed baseline to prevent hash drift)
DEMO_BASELINE_TIMESTAMP = datetime(2026, 11, 4, 10, 0, 0, tzinfo=UTC)

# Deterministic UUID constants for doctors and packages (required by SessionState contract)
DOC_CARDIO_SHARMA_UUID = "10000000-0000-0000-0000-000000000001"
DOC_CARDIO_IYER_UUID = "10000000-0000-0000-0000-000000000003"
PKG_CARDIAC_BASIC_UUID = "20000000-0000-0000-0000-000000000001"

# Canonical synthetic demo cases
CANONICAL_DEMO_SESSIONS: list[dict[str, Any]] = [
    {
        "session_id": "00000000-0000-0000-0000-000000000204",
        "tenant_id": "default",
        "department_id": "cardiology",
        "patient_language": "en",
        "created_at": DEMO_BASELINE_TIMESTAMP,
        "status": "completed",
        "consent_status": True,
        "intake_progress": 1.0,
        "informant_type": "patient",
        "informant_relationship": None,
        "token_number": "SYN-0204",
        "chamber_room": "Room 204",
        "billing_status": "PAID_LOCAL",
        "total_fees_inr": 850,
        "selected_doctor_id": DOC_CARDIO_SHARMA_UUID,
        "selected_package_ids": json.dumps([PKG_CARDIAC_BASIC_UUID]),
        "predicted_wait_seconds": 420,
        "news2_score": 6,
        "news2_risk_band": "medium",
        "vitals_json": json.dumps(
            {
                "heart_rate_bpm": 88,
                "blood_pressure_systolic": 142,
                "blood_pressure_diastolic": 92,
                "respiratory_rate_bpm": 18,
                "spo2_percent": 96,
                "temperature_celsius": 37.1,
            }
        ),
        "recommended_labs_json": json.dumps(["Lipid Profile", "12-Lead ECG", "Serum Creatinine"]),
        "allocated_resource_id": "Bay-04",
        "porter_ticket_id": None,
        "referral_outcomes": [
            {
                "outcome_id": "outc-syn-2041-0000-0000-000000000001",
                "candidate_id": "doc_cardio_sharma",
                "candidate_type": "doctor",
                "status": "reviewed",
            },
            {
                "outcome_id": "outc-syn-2042-0000-0000-000000000002",
                "candidate_id": "pkg_cardiac_basic",
                "candidate_type": "package",
                "status": "recommended",
            },
        ],
        "document": {
            "scan_id": "doc-syn-2040-0000-0000-000000000001",
            "document_type": "prescription",
            "image_ref": "local://fixtures/syn_rx_0204.png",
            "extracted_text": (
                "[SYNTHETIC PRESCRIPTION] Rx: Tab Amlodipine 5mg OD, "
                "Tab Atorvastatin 20mg HS. Follow-up 2 weeks."
            ),
            "confidence": 0.94,
        },
    },
    {
        "session_id": "00000000-0000-0000-0000-000000000101",
        "tenant_id": "default",
        "department_id": "emergency",
        "patient_language": "hi",
        "created_at": DEMO_BASELINE_TIMESTAMP,
        "status": "active",
        "consent_status": True,
        "intake_progress": 0.4,
        "informant_type": "relative",
        "informant_relationship": "son",
        "token_number": "SYN-0101",
        "chamber_room": "Resuscitation Bay 1",
        "billing_status": "EMERGENCY_DEFERRED",
        "total_fees_inr": 0,
        "selected_doctor_id": None,
        "selected_package_ids": None,
        "predicted_wait_seconds": 0,
        "news2_score": 9,
        "news2_risk_band": "high",
        "vitals_json": json.dumps(
            {
                "heart_rate_bpm": 118,
                "blood_pressure_systolic": 88,
                "blood_pressure_diastolic": 54,
                "respiratory_rate_bpm": 26,
                "spo2_percent": 91,
                "temperature_celsius": 36.6,
            }
        ),
        "recommended_labs_json": json.dumps(
            ["STAT Troponin-I", "Emergency 12-Lead ECG", "Arterial Blood Gas"]
        ),
        "allocated_resource_id": "Bay-01 (Resuscitation)",
        "porter_ticket_id": "PORT-0101",
        "referral_outcomes": [],
        "document": None,
    },
    {
        "session_id": "00000000-0000-0000-0000-000000000305",
        "tenant_id": "default",
        "department_id": "general",
        "patient_language": "hi",
        "created_at": DEMO_BASELINE_TIMESTAMP,
        "status": "completed",
        "consent_status": True,
        "intake_progress": 1.0,
        "informant_type": "patient",
        "informant_relationship": None,
        "token_number": "SYN-0305",
        "chamber_room": "Room 102",
        "billing_status": "PAID_LOCAL",
        "total_fees_inr": 350,
        "selected_doctor_id": DOC_CARDIO_IYER_UUID,
        "selected_package_ids": json.dumps([PKG_CARDIAC_BASIC_UUID]),
        "predicted_wait_seconds": 900,
        "news2_score": 1,
        "news2_risk_band": "low",
        "vitals_json": json.dumps(
            {
                "heart_rate_bpm": 72,
                "blood_pressure_systolic": 124,
                "blood_pressure_diastolic": 80,
                "respiratory_rate_bpm": 16,
                "spo2_percent": 98,
                "temperature_celsius": 36.8,
            }
        ),
        "recommended_labs_json": json.dumps(["Routine Blood Sugar"]),
        "allocated_resource_id": "Bay-06",
        "porter_ticket_id": None,
        "referral_outcomes": [
            {
                "outcome_id": "outc-syn-3051-0000-0000-000000000003",
                "candidate_id": "doc_cardio_iyer",
                "candidate_type": "doctor",
                "status": "attended",
            }
        ],
        "document": None,
    },
]

# Canonical synthetic demo failure matrix
SYNTHETIC_FAILURE_MATRIX: list[dict[str, str]] = [
    {
        "integration": "PM-JAY eligibility",
        "fixture_id": "PMJAY-TIMEOUT-DEMO",
        "status_label": "Mock / Simulated",
        "behavior": (
            "Fails closed with InsuranceGatewayError; does not claim successful coverage."
        ),
    },
    {
        "integration": "WhatsApp notifications",
        "fixture_id": "WHATSAPP-FAIL-CLOSED",
        "status_label": "Mock / Simulated",
        "behavior": (
            "Zero-PHI operational logging only; returns delivery boolean without external egress."
        ),
    },
    {
        "integration": "Gemini LLM Vision / Extraction",
        "fixture_id": "LLM-NO-KEY-FALLBACK",
        "status_label": "Provider-capable (unverified)",
        "behavior": ("Fails closed with LLMError when unconfigured; prompt and PHI never logged."),
    },
    {
        "integration": "OCR document validation",
        "fixture_id": "OCR-INVALID-MIME",
        "status_label": "Local",
        "behavior": ("Rejects disallowed MIME types and empty files before storage or inference."),
    },
    {
        "integration": "CardioVision screening",
        "fixture_id": "CARDIOVISION-UNKNOWN-FEATURE",
        "status_label": "Local",
        "behavior": (
            "Rejects unvalidated features with ValidationError; "
            "retains deterministic mock fallback."
        ),
    },
    {
        "integration": "Casualty / Veto engine",
        "fixture_id": "VETO-CRITICAL-CHEST-PAIN",
        "status_label": "Local",
        "behavior": (
            "Deterministic clinical veto bypasses package selection, booking, and routine routing."
        ),
    },
]


def _hash_event(prev_hash: str, payload_str: str, seq: int) -> str:
    """Compute deterministic SHA-256 for audit chain."""
    content = f"{prev_hash}:{payload_str}:{seq}"
    return hashlib.sha256(content.encode("utf-8")).hexdigest()


async def reset_demo_database(
    session_factory: async_sessionmaker[AsyncSession],
    dry_run: bool = False,
) -> dict[str, Any]:
    """Idempotently clear and seed canonical synthetic demo sessions."""
    async with session_factory() as session:
        if dry_run:
            log.info("dry_run_enabled_skipping_mutations")
            existing = await session.execute(select(SessionModel.session_id))
            return {
                "dry_run": True,
                "existing_session_count": len(existing.scalars().all()),
                "target_sessions": [s["session_id"] for s in CANONICAL_DEMO_SESSIONS],
            }

        # 1. Clear existing demo records
        log.info("clearing_existing_demo_records")
        await session.execute(delete(FHIRBundleModel))
        await session.execute(delete(SummaryModel))
        await session.execute(delete(DocumentModel))
        await session.execute(delete(ConsentModel))
        await session.execute(delete(ReferralOutcomeModel))
        await session.execute(delete(AuditEventModel))
        await session.execute(delete(SessionModel))
        await session.flush()

        # 2. Seed canonical synthetic sessions
        log.info("seeding_canonical_demo_sessions", count=len(CANONICAL_DEMO_SESSIONS))
        seeded_sessions: list[str] = []

        for item in CANONICAL_DEMO_SESSIONS:
            sess_model = SessionModel(
                session_id=item["session_id"],
                tenant_id=item["tenant_id"],
                department_id=item["department_id"],
                patient_language=item["patient_language"],
                created_at=item["created_at"],
                status=item["status"],
                consent_status=item["consent_status"],
                intake_progress=item["intake_progress"],
                informant_type=item["informant_type"],
                informant_relationship=item["informant_relationship"],
                token_number=item["token_number"],
                chamber_room=item["chamber_room"],
                billing_status=item["billing_status"],
                total_fees_inr=item["total_fees_inr"],
                selected_doctor_id=item["selected_doctor_id"],
                selected_package_ids=item["selected_package_ids"],
                predicted_wait_seconds=item["predicted_wait_seconds"],
                news2_score=item["news2_score"],
                news2_risk_band=item["news2_risk_band"],
                vitals_json=item["vitals_json"],
                recommended_labs_json=item["recommended_labs_json"],
                allocated_resource_id=item["allocated_resource_id"],
                porter_ticket_id=item["porter_ticket_id"],
            )
            session.add(sess_model)
            seeded_sessions.append(item["session_id"])

            # Add referral outcomes if any
            for ro in item["referral_outcomes"]:
                outcome_model = ReferralOutcomeModel(
                    outcome_id=ro["outcome_id"],
                    session_id=item["session_id"],
                    candidate_id=ro["candidate_id"],
                    candidate_type=ro["candidate_type"],
                    status=ro["status"],
                    created_at=item["created_at"],
                    updated_at=item["created_at"],
                )
                session.add(outcome_model)

            # Add document scan if any
            if item.get("document"):
                doc_info = item["document"]
                doc_model = DocumentModel(
                    scan_id=doc_info["scan_id"],
                    session_id=item["session_id"],
                    document_type=doc_info["document_type"],
                    image_ref=doc_info["image_ref"],
                    extracted_text=doc_info["extracted_text"],
                    confidence=doc_info["confidence"],
                )
                session.add(doc_model)

            # Add canonical append-only audit event chain
            prev_hash = "0" * 64
            payload = json.dumps(
                {
                    "action": "DEMO_SESSION_SEEDED",
                    "token_number": item["token_number"],
                    "synthetic_id": item["session_id"],
                }
            )
            event_hash = _hash_event(prev_hash, payload, 1)

            audit_model = AuditEventModel(
                event_id=f"audit-{item['session_id'][-12:]}",
                session_id=item["session_id"],
                event_type="SESSION_STARTED",
                timestamp=item["created_at"],
                payload=payload,
                sequence_number=1,
                prev_hash=prev_hash,
                event_hash=event_hash,
            )
            session.add(audit_model)

        await session.commit()
        log.info("demo_seed_committed_successfully", sessions=seeded_sessions)

        return {
            "status": "success",
            "seeded_sessions": seeded_sessions,
            "session_count": len(seeded_sessions),
            "timestamp": DEMO_BASELINE_TIMESTAMP.isoformat(),
        }


def generate_manifest(output_path: Path | None = None) -> dict[str, Any]:
    """Generate and write the deterministic synthetic demo manifest."""
    manifest_data = {
        "manifest_version": "1.0.0",
        "generated_at": DEMO_BASELINE_TIMESTAMP.isoformat(),
        "purpose": "SEVA 2026 MediKiosk 2.0 Track A Demo Baseline",
        "invariants": {
            "zero_phi": True,
            "no_live_external_connectivity": True,
            "screening_is_not_diagnosis": True,
            "referrals_are_non_binding": True,
        },
        "sessions": [
            {
                "session_id": s["session_id"],
                "token_number": s["token_number"],
                "language": s["patient_language"],
                "triage_priority": s["news2_risk_band"],
                "status": s["status"],
                "has_referral_outcomes": len(s["referral_outcomes"]) > 0,
                "has_document": s.get("document") is not None,
            }
            for s in CANONICAL_DEMO_SESSIONS
        ],
        "failure_matrix": SYNTHETIC_FAILURE_MATRIX,
        "integration_status_summary": {
            "cardiovision": "Local",
            "pmjay": "Mock / Simulated",
            "whatsapp": "Mock / Simulated",
            "abdm": "Local / Simulated",
            "llm_vision": "Provider-capable (unverified)",
            "external_egress": "None in local baseline",
        },
    }

    serialized = json.dumps(manifest_data, indent=2)
    manifest_hash = hashlib.sha256(serialized.encode("utf-8")).hexdigest()
    manifest_data["checksum_sha256"] = manifest_hash

    if output_path is not None:
        output_path.parent.mkdir(parents=True, exist_ok=True)
        with output_path.open("w", encoding="utf-8") as f:
            json.dump(manifest_data, f, indent=2)
        log.info("manifest_written_to_disk", path=str(output_path), sha256=manifest_hash)

    return manifest_data


async def main() -> int:
    """CLI entrypoint for resetting demo fixtures."""
    parser = argparse.ArgumentParser(
        description="Deterministic Synthetic Demo Reset and Failure Fixture Generator (F-003)"
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Inspect database without executing deletions or insertions.",
    )
    parser.add_argument(
        "--manifest-only",
        action="store_true",
        help="Generate synthetic demo manifest without touching the database.",
    )
    parser.add_argument(
        "--output-manifest",
        type=Path,
        default=ROOT_DIR / "eval" / "manifests" / "synthetic_demo_manifest.json",
        help="Path where the synthetic demo manifest JSON will be written.",
    )
    args = parser.parse_args()

    # Generate manifest first
    manifest = generate_manifest(output_path=args.output_manifest)
    print("\n" + "=" * 70)
    print("MEDIKIOSK 2.0 — DETERMINISTIC DEMO RESET & FIXTURE MANIFEST")
    print("=" * 70)
    print(f"Manifest Version: {manifest['manifest_version']}")
    print(f"Checksum (SHA-256): {manifest['checksum_sha256']}")
    print(f"Canonical Demo Cases: {len(manifest['sessions'])}")
    for s in manifest["sessions"]:
        print(
            f"  • Token: {s['token_number']} | "
            f"UUID: {s['session_id']} | Priority: {s['triage_priority']}"
        )
    print(f"Failure Modes Documented: {len(manifest['failure_matrix'])}")
    for f in manifest["failure_matrix"]:
        print(f"  • {f['integration']}: {f['status_label']} ({f['fixture_id']})")
    print("=" * 70 + "\n")

    if args.manifest_only:
        print("Manifest generated successfully. Database operations skipped.")
        return 0

    # Execute DB reset
    settings = get_settings()
    engine = get_engine(settings.database_url)
    await create_all_tables(engine)

    session_factory = async_sessionmaker(engine, expire_on_commit=False)
    result = await reset_demo_database(session_factory, dry_run=args.dry_run)

    print(f"Demo Reset Result: {result['status']}")
    print(f"Seeded Sessions: {result.get('seeded_sessions', [])}")
    await engine.dispose()
    return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
