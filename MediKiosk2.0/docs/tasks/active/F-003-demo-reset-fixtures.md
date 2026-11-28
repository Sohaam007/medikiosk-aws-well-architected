# F-003 — Deterministic Synthetic Demo Reset and Failure Fixtures

## Identity

- Feature: Deterministic synthetic demo reset and failure fixtures
- Phase: Track A — SEVA Demo Release
- Owner: Aditya
- Reviewer: Pabitra and Soham
- Branch: `feat/f003-demo-reset-fixtures`

## User outcome

The five-minute demo can be reset to a known synthetic state and can visibly
demonstrate offline, auth-failure, timeout, and provider-capable boundaries
without sending real patient data or pretending that a mock delivered externally.

## Current evidence

- Existing local adapters: CardioVision, OCR/LLM boundary, PM-JAY mock,
  WhatsApp mock, local doctor/package catalogs, cache, and database bootstrap.
- Existing evidence owners: `docs/INTEGRATIONS.md`, `docs/UNVERIFIED.md`,
  `docs/DEMO_EVIDENCE.md`.
- Existing tests: adapter integration tests, API tests, and stack-flow tests.

## Scope

- Allowed paths: synthetic fixtures, reset/demo scripts, adapter boundary tests,
  `docs/INTEGRATIONS.md`, `docs/UNVERIFIED.md`, `docs/DEMO_EVIDENCE.md`, and
  this packet.
- Forbidden paths: real patient data, credentials, external calls, legacy trees,
  clinical thresholds, provider promotion, and unreviewed API contract changes.
- Out of scope: live ABDM, PM-JAY, WhatsApp, payment, hospital capacity,
  ambulance, travel, or messaging delivery.

## Contract and safety

- Fixtures must use opaque UUIDs and synthetic values only.
- Reset must be idempotent and leave the same demo case every time.
- Failure fixtures must fail closed and use explicit local/mock/provider-capable
  labels.
- Webhook/SSE fixtures must document replay/auth behavior; no raw payload logging.
- Any external adapter remains disabled unless separately configured and reviewed.

## AI dispatch

- Gemini Flash high-effort target: **85%** — reset scripts, synthetic fixture
  builders, failure matrices, schema checks, and repeatability tests.
- Astra target: **15%** — only provider-boundary, auth, replay, or external-egress
  escalations.
- Aditya remains the human owner of synthetic provenance and mock/provider truth.
- Pabitra verifies repeatability and Soham reviews claims and egress boundaries.
- Gemini must stop if a fixture would require raw/source-shaped health data.

## Acceptance criteria

- [x] Documented synthetic demo manifests exist (`data/demo/synthetic_demo_manifest.json` and `eval/manifests/synthetic_demo_manifest.json`).
- [x] Reset can be run repeatedly without accumulating sessions or audit drift (`python scripts/reset_demo.py` and `python scripts/reset_demo_fixtures.py`).
- [x] CardioVision, OCR, referral, PM-JAY, communications, auth, and webhook failure cases are deterministic and covered by tests (`tests/integration/test_demo_reset_and_fixtures.py` and `tests/integration/test_demo_reset_repeatability.py`).
- [x] Offline/auth failure is visibly distinct from successful provider delivery.
- [x] Integration matrix and unverified log match executable behavior.
- [x] No fixture contains names, phone numbers, ABHA/Aadhaar IDs, or raw PHI.

## Verification

- Focused adapter and integration tests:
  `uv run --extra dev python -m pytest tests/integration/test_demo_reset_and_fixtures.py -v` (13 passed)
  `uv run --extra dev python -m pytest tests/integration/test_demo_reset_repeatability.py -v` (8 passed)
  `uv run --extra dev python -m pytest tests/integration/test_demo_boundary_failures.py -v` (4 passed)
- Full backend suite and repository hygiene:
  `python scripts/check_repo_hygiene.py` (PASS)
  `uv run --extra dev ruff check src/ tests/` (PASS)
  `uv run --extra dev ruff format --check src/ tests/` (PASS)
  `uv run --extra dev mypy src/ --strict` (PASS)
- Repeatable reset smoke:
  `uv run --extra dev python scripts/reset_demo.py` (idempotent, valid Merkle audit hash chain verified)
  `uv run --extra dev python scripts/reset_demo_fixtures.py` (idempotent, checksum verified)
- Pabitra reviews reproducibility; Soham reviews claims and external-egress boundaries.

## Rollback

Disable the new fixture/reset path and retain the existing deterministic local
demo. Remove any fixture that cannot be proven synthetic and repeatable.

## Handoff

- Manifests: `data/demo/synthetic_demo_manifest.json` and `eval/manifests/synthetic_demo_manifest.json`.
- Reset commands: `uv run --extra dev python scripts/reset_demo.py` and `uv run --extra dev python scripts/reset_demo_fixtures.py`.
- Seed cases: `CARD-R-01` (CardioVision screening, referral outcomes, synthetic prescription, 3-event Merkle chain), `SYN-0204`, `SYN-0101` (Critical casualty triage veto), `SYN-0305` (Routine checkup).
- Failure matrix: 8 families documented and verified (CardioVision, OCR, referral, PM-JAY, comms, auth, backend offline, webhook/SSE).
- Limitations: All integrations remain Local or Mock/Simulated; no live credentials or external egress. Handoff to Pabitra (QA) and Soham (lead architect).
