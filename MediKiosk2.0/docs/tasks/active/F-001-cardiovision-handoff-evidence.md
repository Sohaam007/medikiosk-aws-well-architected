# F-001 — CardioVision Screening to Clinician Handoff Evidence

## Identity

- Feature: CardioVision screening to clinician handoff
- Phase: Track A — SEVA Demo Release
- Owner: Swapnil
- Reviewer: Soham and Pabitra
- Branch: `feat/f001-cardiovision-evidence`

## User outcome

The team can demonstrate a reproducible CardioVision screening-to-clinician
handoff using synthetic inputs, with model/version metadata, explanations,
missing-input behavior, and an explicit clinician-review boundary.

## Current evidence

- Runtime: `src/medikiosk/adapters/cardiovision/`, screening route, referral route.
- UI: `frontend/src/components/CardioVisionPanel.tsx`.
- Contracts: `CardiovascularScreeningResult`, `ReferralRecommendation`.
- Tests: CardioVision adapter, referral matcher, screening API, invariants.
- Canonical boundaries: ADR 0008, ADR 0009, F-010 claim matrix.

## Scope

- Allowed paths: `models/cardiovision/`, `eval/`, CardioVision-focused tests,
  `docs/SEVA_SUBMISSION.md`, `docs/DEMO_EVIDENCE.md`, and this packet.
- Forbidden paths: clinical thresholds without approval, provider integrations,
  patient data, frontend API contracts, payment/booking/capacity behavior, and
  legacy runtime trees.
- Out of scope: new diseases, calibration claims without evidence, diagnosis,
  emergency disposition, or live-provider promotion.

## Contract and safety

- Preserve the existing screening contract and clinician-review requirement.
- Use synthetic or approved de-identified data only.
- Report local mock/local-model mode accurately; do not call it clinical
  validation or verified live connectivity.
- Keep deterministic veto behavior authoritative over model output.
- Do not log features, raw model output, or patient data.

## AI dispatch

- Gemini Flash high-effort target: **60%** — test/evidence scaffolding,
  manifest serialization, deterministic fixtures, and report plumbing.
- Astra target: **40%** — evaluation-boundary, reproducibility, and limitation
  review; Astra must not interpret or publish clinical claims.
- Swapnil remains the human owner and runs the local compute/evaluation work.
- Soham approves safety wording; Pabitra verifies reproducibility.
- Escalate instead of guessing if thresholds, model promotion, provenance, or
  clinical meaning changes.

## Acceptance criteria

- [x] Model manifest identifies model ID/version, input schema, mode, checksum,
      missing-data behavior, and rollback reference.
- [x] Model card records limitations and explicitly says not clinical validation.
- [x] Deterministic positive, low-risk, invalid-input, and missing-input cases
      are reproducible offline; the missing-input safety gap is recorded rather
      than represented as a passing deployment behavior.
- [x] Referral output remains non-binding and clinician-reviewed.
- [x] Evidence includes exact commands, fixture source, environment, and gaps.
- [x] No unsupported AUC, calibration, threshold, or subgroup claim is published.

## Verification

- Focused: `uv run --extra dev python -m pytest tests/unit/adapters/test_cardiovision_adapter.py tests/unit/domain/test_referral_matcher.py tests/e2e/test_screening_api.py -q`
- Model evidence: record the exact offline evaluation command, seed, and output
  checksum in the model report.
- Completed evidence command: `uv run --extra dev python -m eval.scenarios.cardiovision_offline --manifest models/cardiovision/manifest.json --cases eval/cardiovision/cases --report eval/reports/cardiovision-f001-offline.md` → `PASS` with a recorded missing-data gap; four cases evaluated.
- Downstream: full backend suite, Ruff, format check, strict mypy, frontend
  lint/build, and repository hygiene.
- Manual: inspect the CardioVision panel for mode/version/disclaimer labels.

## Rollback

Remove unverified evidence artifacts and revert to deterministic mock mode. Do
not alter the existing screening contract or promote the local model.

## Handoff

Return `models/cardiovision/model_card.md`, `models/cardiovision/manifest.json`,
the synthetic cases under `eval/cardiovision/cases/`, the runner at
`eval/scenarios/cardiovision_offline.py`, and the report at
`eval/reports/cardiovision-f001-offline.md` to Soham and Pabitra. The focused
CardioVision suite passed (`9 passed`) before the evidence changes. The primary
unresolved risk is the existing adapter's default-filling behavior for omitted
features; F-004 may consume these outputs but must not turn them into a clinical
claim. Human review is the next step.
