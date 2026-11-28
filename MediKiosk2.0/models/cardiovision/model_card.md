# CardioVision Local Model Card — F-001 & F-004

## Scope and status

This artifact documents the local CardioVision assets and evaluation evidence used by
the MediKiosk prototype. It is an offline evidence and governance aid, **not clinical
validation, external validation, diagnosis, treatment advice, or production suitability**.
The named human owner is Swapnil; Soham owns safety wording and Pabitra owns
reproducibility review.

## Model identity and modes

- **Model ID:** `medikiosk-cardiovision`
- **Local artifact version:** `3.2.0` XGBoost JSON boosters
- **Default runtime mode:** `mock`, version `cardiovision-demo-v1`
- **Optional local mode:** `real`, version `cardiovision-assets-v1`
- **Network behavior:** local files only; no provider call or external egress
- **Rollback:** use the deterministic `mock` mode and `cardiovision-demo-v1`

The runtime distinguishes the deterministic mock from the optional local model
assets. A model version label is metadata for reproducibility; it is not a claim
that the assets are clinically validated.

## Inputs and missing data

The declared input schema is the 54-feature file at
`models/cardiovision/feature_schema.json`; feature order is fixed by
`feature_names.json`. The adapter rejects unknown feature names. The current
adapter applies schema defaults to omitted known features, including an empty
feature map, and returns a deterministic result without an explicit
`insufficient_data` metadata state. This is a recorded safety gap, not an
approved clinical missing-data policy. The missing-input case is therefore
reported as `PASS_WITH_RECORDED_GAP` by the evaluation runners and must not be used to
represent safe deployment behavior.

Value-range and value-type validation are bounded by `reference_ranges.json`.
Do not interpret the local result when the input source is invalid, incomplete, or
outside the declared schema.

## Outputs and review boundary

The output contains CAD and vessel screening estimates, ranked contribution aids,
mode/version metadata, and a screening-only disclaimer. Contributions are aids
to understanding model output; they are not causal medical explanations.

Referral matching produces local, non-binding candidate lists. It does not select
a doctor, book an appointment, purchase a package, assert live capacity, or call a
provider. A clinician must review the screening and referral recommendation.
Deterministic safety/veto behavior remains authoritative over model output.

## Offline Evaluation Evidence (F-004)

The model evaluation harness was executed offline against the fixed-seed synthetic
patient corpus (`eval/corpora/synthetic_patients.json`, Seed 42, 50 patients across 4 cohorts)
and 4 boundary scenario fixtures.

Command:
```bash
uv run --extra dev python -m eval.scenarios.cardiovision_f004_evaluation --manifest models/cardiovision/manifest.json --corpus eval/corpora/synthetic_patients.json --cases eval/cardiovision/cases --report eval/reports/cardiovision-f004-evaluation.md
```

### Measured Invariants vs. Unavailable Claims

| Metric / Property | Status | Value / Ground Truth Reason |
|---|---|---|
| Output Determinism | Measured | `100.0%` reproducible across repeated evaluations |
| Clinician Review Gate | Measured | `100.0%` of cases routed for clinician review |
| Non-Binding Referral Gate | Measured | `100.0%` non-binding candidate recommendations |
| Invalid Input Rejection | Measured | Fails closed with `VALIDATION_ERROR` |
| Missing Input Safety State | Measured Gap | Recorded safety gap (schema defaults applied) |
| Prospective Clinical ROC-AUC | Unavailable | `unavailable` (synthetic corpus is not clinical ground truth) |
| PR-AUC / Precision-Recall | Unavailable | `unavailable` |
| Clinical Sensitivity / Specificity | Unavailable | `unavailable` |
| Expected Calibration Error (ECE) | Unavailable | `unavailable` |
| Demographic / Geographic Subgroups | Unavailable | `unavailable` (synthetic Indian demographic cohorts only) |
| Live EHR / Provider Connectivity | Unavailable | `unavailable` (all integrations local/mock) |

## Provenance and limitations

- The local artifact lineage points to the source register entry D-001, but the
  repository does not contain a reproducible source import/training pipeline.
- `demo_holdout_raw.json` is source-shaped health data with unresolved mapping and
  permission history. It is explicitly quarantined and excluded from F-001 and F-004 evidence.
- The committed metrics and calibration artifacts are not independently
  reproduced by this packet and must not be presented as a clinical-performance
  claim.
- No independent cohort, prospective evaluation, subgroup review, or clinical
  workflow validation is established here.
- The global factor file is not patient-specific causal explanation evidence.

## Claim boundary

This card supports a local, deterministic prototype demonstration of screening
metadata, explanation aids, missing-input observation, and clinician-reviewed
handoff behavior. It does not authorize claims of AUC, calibration, threshold
suitability, subgroup performance, diagnosis, emergency disposition, clinical
validation, production readiness, or live provider connectivity.
