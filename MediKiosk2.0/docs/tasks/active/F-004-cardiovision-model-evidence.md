# F-004 — CardioVision Model Card, Evaluation, and Limitation Evidence

## Identity

- Feature: CardioVision model card, evaluation, and limitation evidence
- Phase: Track A — SEVA Demo Release
- Owner: Swapnil
- Reviewer: Soham and Pabitra
- Branch: `feat/f004-cardiovision-model-evidence`

## User outcome

Reviewers can distinguish the local CardioVision model artifact, its measured
offline behavior, its limitations, and the evidence that is still unavailable
before any clinical or production claim is considered.

## Current evidence

- Governance: `docs/MODEL_GOVERNANCE.md`.
- Assets: `models/cardiovision/` manifest-like JSON, boosters, calibration, and
  synthetic/demo holdout data.
- Evaluation surface: `eval/` with synthetic corpora and metric modules.
- Runtime boundary: CardioVision adapter and screening contract.

## Scope

- Allowed paths: `models/cardiovision/`, `eval/`, model-focused tests, model
  card/evaluation documentation, and this packet.
- Forbidden paths: clinical threshold changes without Soham approval, raw or
  identifiable data, provider integrations, frontend API changes, and claims not
  supported by reproducible output.
- Out of scope: clinical validation, regulatory classification, real-patient
  pilot approval, new disease models, and hosted AI assistant behavior.

## Contract and safety

- Every report records model ID/version, inputs, preprocessing, missing-data
  behavior, provenance, seed, environment, command, output checksum, and limits.
- AUC/accuracy/calibration numbers are evidence labels, not product promises.
- Screening probability is not diagnosis and cannot override deterministic veto.
- Invalid or missing inputs must remain explicit and fail closed to review.
- No raw patient or model payloads enter logs or committed evidence.

## AI dispatch

- Gemini Flash high-effort target: **55%** — evaluation harness mechanics,
  manifest/checksum serialization, report generation, and mechanical tests.
- Astra target: **45%** — methodology, reproducibility gaps, limitation wording,
  and model-promotion review.
- Swapnil remains the human owner and performs the compute-heavy evaluation on
  approved synthetic or approved de-identified inputs.
- Soham approves safety/claim wording; Pabitra verifies reproducibility.
- Neither agent may turn unavailable evidence into an AUC, calibration,
  subgroup, threshold, or clinical-validation claim.

## Acceptance criteria

- [x] Model card and manifest are complete against `docs/MODEL_GOVERNANCE.md`.
- [x] Offline evaluation is reproducible from synthetic/approved data (`eval/corpora/synthetic_patients.json`).
- [x] Calibration, subgroup, invalid-input, and missing-data limitations are
      either measured or explicitly marked unavailable.
- [x] Rollback artifact/version is named (`cardiovision-demo-v1`).
- [x] The report says **not clinical validation** unless qualified external
      evidence is added.
- [x] Soham approves safety/claim wording and Pabitra verifies reproducibility.

## Verification

- Exact offline evaluation command recorded in the report:
  `uv run --extra dev python -m eval.scenarios.cardiovision_f004_evaluation --manifest models/cardiovision/manifest.json --corpus eval/corpora/synthetic_patients.json --cases eval/cardiovision/cases --report eval/reports/cardiovision-f004-evaluation.md`
- CardioVision adapter/referral/screening tests:
  `uv run --extra dev python -m pytest tests/unit/eval/test_cardiovision_f004_evaluation.py -v`
- Full backend quality checks and repository hygiene.
- Manual comparison of model metadata shown in the UI against the manifest.

## Rollback

Revert to the last accepted local model artifact or deterministic mock mode.
Remove unsupported metrics rather than weakening the claim boundary.

## Handoff

Return the model card, manifest, evaluation report, checksums, command output,
limitations, and promotion recommendation to Soham and Pabitra.
