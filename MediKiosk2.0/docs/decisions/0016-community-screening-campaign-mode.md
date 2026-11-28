# 0016. Community Screening Campaign Mode and Offline Batch Synchronization

Date: 2026-11-08
Status: Accepted
Owner: Aditya (Integrations) + Soham (Clinical Safety/Architecture)
Reviewers: Pabitra (QA/Security) and Soumyadeep (Frontend/Product)

## Context

Field health camps and mobile screening vans operate in network-constrained and intermittently disconnected rural environments. Health workers need to organize community screening drives, register screening participants, compute aggregate metrics, and synchronize batches to central hospital hubs when connectivity becomes available.

Live network connectivity cannot be assumed, nor can central server confirmation be required during field operation. At the same time, clinical safety and tamper-evident guarantees must be preserved: patient risk stratifications and critical clinical vetos must not be vulnerable to unauthorized modification or data corruption during offline transit.

## Decision

1. **State Machine Lifecycle**: Campaigns follow deterministic lifecycle transitions:
   `DRAFT → ACTIVE → PAUSED / COMPLETED / ARCHIVED`.
   Screening registrations are permitted exclusively when the campaign is in `ACTIVE` state.

2. **Zero-PHI Data Boundary**: All campaign persistence, manifests, and telemetry store only opaque UUIDs, anonymous participant tokens (`anonymous_subject_id`), risk bands (`cardio_risk_band`, `news2_risk_band`), boolean flags (`critical_veto_triggered`), and timestamps. Raw patient identifiers (names, phone numbers, Aadhaar, ABHA) are strictly forbidden.

3. **Cryptographic Batch Integrity & Merkle Tree Manifests**:
   - Each batch screening record produces a SHA-256 item digest over its normalized payload.
   - Offline batch manifests compile an order-independent Merkle digest by sorting leaf digests.
   - The root Merkle digest is signed using HMAC-SHA256 with the active cluster signing secret.

4. **Tamper-Evident Ingestion**:
   - `sync_manifest` verifies both the top-level HMAC signature, the root Merkle hash (using constant-time comparison), and individual leaf item digests against their clinical payloads.
   - Any tampering with risk bands, clinical vetos, or participant tokens is rejected with `CampaignManifestVerificationError`.

5. **Decoupled Session Persistence**:
   - `batch_screening_items.session_id` is stored as an unconstrained indexed UUID string, decoupled from foreign key constraints to the central `sessions` table. This allows disconnected kiosks to sync manifests before full intake sessions are transmitted.

6. **Idempotent Batch Synchronization**:
   - Ingestion is idempotent: re-syncing an existing item by `item_id` or `session_id` updates its status to `SYNCED` without throwing uniqueness conflicts or duplicating records.

## Consequences

### Positive
- Field teams can execute hundreds of screenings fully offline without cloud dependencies.
- Zero-PHI boundary prevents inadvertent privacy egress in field telemetry.
- Cryptographic Merkle tree and HMAC verification prevents clinical veto suppression or data tampering.
- Idempotent sync handles unstable network retry loops gracefully.

### Negative / Trade-offs
- Recomputing item and Merkle digests adds minimal CPU overhead during manifest export and ingestion.
- Field workers cannot access centralized EHR records while completely offline; screening remains strictly an early-detection triage signal requiring downstream clinician review.
