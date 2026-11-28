# F-005 — Community Screening Campaign Mode

## Identity

- Feature: Community screening campaign mode
- Track: Track B — Product Scale, B1/B4 foundation
- Owner: Aditya (Integrations/Data) + Soham (Architecture/Clinical Safety)
- Reviewer: Pabitra and Soumyadeep
- Branch: `feat/f005-community-campaign-mode`

## User outcome

Community health workers (ASHA workers, camp nurses, mobile health van operators)
can organize, track, and aggregate field screening campaigns with offline batch
registration, cryptographic HMAC/SHA-256 sync manifests, zero-PHI telemetry, and
referral queue handoff without pretending that live internet connectivity or
external hospital server confirmation is required.

## Safety & architectural invariants

- **Zero-PHI Egress**: All campaign payloads, records, and sync manifests contain
  ONLY opaque UUIDs, anonymous participant tokens (`anonymous_subject_id`), and
  aggregate statistical counters. Patient names, phone numbers, Aadhaar/ABHA,
  and clinical free text are strictly forbidden.
- **Cryptographic Tamper-Evidence**: Batches compiled offline produce a canonical
  `CampaignSyncManifest` with SHA-256 item digests and HMAC-SHA256 signatures
  using cluster signing secrets.
- **Deterministic State Transitions**:
  `DRAFT → ACTIVE → PAUSED → COMPLETED → ARCHIVED`.
- **Screening Disclaimer**: Screening is strictly non-diagnostic; every campaign
  referral candidate or critical veto triggers mandatory clinician review.

## Scope

- Allowed paths:
  - `docs/tasks/active/F-005-community-screening-campaign-mode.md`
  - `docs/FEATURES.md`
  - `docs/openapi.json`
  - `src/medikiosk/domain/contracts/campaign.py`
  - `src/medikiosk/domain/contracts/__init__.py`
  - `src/medikiosk/domain/contracts/audit.py`
  - `src/medikiosk/domain/campaign.py`
  - `src/medikiosk/domain/errors.py`
  - `src/medikiosk/ports/campaign.py`
  - `src/medikiosk/adapters/database/models.py`
  - `src/medikiosk/adapters/database/campaign_repo.py`
  - `src/medikiosk/services/campaign_service.py`
  - `src/medikiosk/api/schemas/campaign.py`
  - `src/medikiosk/api/routes/campaigns.py`
  - `src/medikiosk/api/dependencies/container.py`
  - `src/medikiosk/api/app.py`
  - `frontend/src/client/`
  - `tests/unit/domain/test_campaign.py`
  - `tests/unit/services/test_campaign_service.py`
  - `tests/integration/test_campaign_repo.py`
  - `tests/e2e/test_campaign_routes.py`

## Acceptance criteria

- [x] Pure domain contracts and state machine for `Campaign`, `BatchScreeningItem`, `CampaignManifest`, and `CampaignAggregateMetrics`.
- [x] Deterministic SHA-256 digest computation and HMAC-SHA256 tamper-evident signing and verification.
- [x] Append-only audit trail logging for campaign creation, status transitions, batch item registration, manifest export, and sync.
- [x] SQLite repository with foreign key cascade, unique constraint on session items, and indexed lookups.
- [x] FastAPI routes under `/api/campaigns` protected with RBAC authentication.
- [x] Exported OpenAPI schema and synchronized TypeScript client.
- [x] Strict mypy, ruff, repo hygiene, unit, integration, and E2E test suites passing.
