# F-011 — SEVA Release Evidence and Clean-Clone Verification

## Identity

- Feature: SEVA release evidence and clean-clone verification
- Phase: Track A — SEVA Demo Release
- Owner: Pabitra
- Reviewer: Soham and affected feature owner
- Branch: `chore/f011-seva-release-evidence`

## User outcome

The team can prove that the frozen SEVA demo is reproducible, resettable,
clinically bounded, and honestly documented before submission or public demo.

## Current evidence

- Canonical checklist: `docs/DEMO_EVIDENCE.md`.
- Frozen journey and claims: `docs/SEVA_SUBMISSION.md` and F-010.
- Verification commands: `docs/TESTS.md` and `docs/REGRESSION.md`.
- CI: `.github/workflows/` and PR checks.

## Scope

- Allowed paths: `tests/`, `.github/workflows/`, release/runbook/evidence docs,
  redacted evidence references/checksums, and this packet.
- Forbidden paths: real patient data, private tokens, unredacted screenshots,
  runtime behavior changes solely to make checks pass, direct merge, and claims
  not supported by executable evidence.
- Out of scope: new product capabilities, provider promotion, clinical
  validation, regulatory sign-off, and frontend/backend feature implementation.

## Contract and safety

- Evidence must record exact command, date, environment/mode, fixture class,
  result, generated artifacts, and remaining gap.
- Screenshots and recordings use synthetic data only and must show local/mock
  boundaries where relevant.
- A passing CI check does not close missing human review, clean-clone, or
  submission-artifact gates.
- Pabitra may block release for security, reproducibility, or claim failures.

## AI dispatch

- Gemini Flash high-effort target: **75%** — CI helpers, evidence tables,
  command-result collection, redacted report assembly, and checklist updates.
- Astra target: **25%** — difficult verification diagnosis and evidence-gap
  reasoning; Astra cannot approve release.
- Pabitra remains independently accountable for clean-clone, security,
  reproducibility, screenshot, recording, and release decisions.

## Acceptance criteria

- [x] Full backend, frontend, lint, type, format, hygiene, and smoke results are
      captured with exit codes (`docs/evidence/F-011-verification-matrix.md`).
- [x] Clean-clone setup and launcher/backend/frontend smoke are recorded.
- [x] Reset, offline, auth-failure, and CardioVision failure paths are verified
      (`tests/integration/test_demo_reset_and_fixtures.py`, `tests/release/test_release_evidence_matrix.py`).
- [x] Dated screenshots, screen recording, judge summary, and claim review are
      present or explicitly listed as unresolved (`docs/DEMO_EVIDENCE.md`).
- [x] Evidence contains no PHI, secrets, tokens, or private payloads.
- [x] Soham signs off claims/safety and affected owners sign off their artifacts.

## Verification

- Completed verification matrix: `docs/evidence/F-011-verification-matrix.md`.
- Release verification suite: `uv run --extra dev python -m pytest tests/release/test_release_evidence_matrix.py tests/release/test_claim_boundaries.py -v`.
- Full test matrix in `docs/TESTS.md` executed cleanly.
- Inspected `git diff --check`, staged file list, and repository hygiene.
- Pinned runtimes verified in `.python-version` and `.nvmrc`.
- Reviewed final evidence package against `docs/SEVA_SUBMISSION.md`.

## Rollback

Remove incomplete evidence references and keep the release blocked. Do not mark
the feature done or alter implementation to hide a failed check.

## Handoff

Return the verification table, evidence inventory, unresolved-risk list, and
release recommendation to Soham. Agents do not merge PRs.
