# CardioVision F-001 Offline Handoff Evidence

- **Status:** `PASS_WITH_RECORDED_GAP`
- **Generated:** `cardiovision-f001-offline.md`
- **Evaluation revision:** `6c02b3480219729f889e961f8c2aeb9397679e65`
- **Python:** `3.11.9`
- **Environment:** `Windows-10-10.0.26300-SP0`; offline/local process; external egress disabled
- **Command:** `uv run --extra dev python -m eval.scenarios.cardiovision_offline --manifest models/cardiovision/manifest.json --cases eval/cardiovision/cases --report eval/reports/cardiovision-f001-offline.md`
- **Fixture source:** hand-authored synthetic feature maps committed under `eval/cardiovision/cases/`; fixed seed `42`; no raw or source-shaped holdout data used
- **Manifest SHA-256:** `757b756df56b8626dc724f846127e3e458ef643fd52e743aaf521f7f558845dc`

## Case results

| Case | Status | Mode | Model version | Deterministic | Clinician review | Output hash |
|---|---|---|---|---:|---:|---|
| `invalid_input_v1` | `PASS` | `n/a` | `n/a` | n/a | n/a | `n/a` |
| `low_signal_v1` | `PASS` | `mock` | `cardiovision-demo-v1` | True | True | `25516e1b5b673e9a3cde4b3cae47492b950b227ca2570dd396fe9b011ac6e67e` |
| `missing_input_v1` | `PASS_WITH_RECORDED_GAP` | `mock` | `cardiovision-demo-v1` | True | True | `f9c94d654250182e7df9e354cd39bdc2c97d0bbe158d492c58b1d722d0dc1c22` |
| `positive_screen_v1` | `PASS` | `mock` | `cardiovision-demo-v1` | True | True | `6f909be36258a0a44d39238834fad09d6cd47e5fc6f4511e48cba66993854696` |

## Safety boundary observed

- The positive case produces local, non-binding referral candidates only.
- Every referral result is required to remain clinician-reviewed; no booking, payment, capacity, or provider call is performed.
- Invalid feature names fail at the adapter boundary with `VALIDATION_ERROR` behavior.
- The missing-input case is deterministic but records a known gap: the current adapter applies schema defaults and does not expose an explicit insufficient-data state.

## Evidence gaps

- This run does not establish clinical validation, external validation, calibration, subgroup performance, threshold suitability, or live connectivity.
- `models/cardiovision/demo_holdout_raw.json` was excluded because its source mapping and de-identification/permission history are unresolved.
- Model training and source-to-artifact transformation are not reproducible from this repository; the local artifacts are treated as optional demo assets.

## Rollback

Remove the evidence artifacts and use the deterministic `cardiovision-demo-v1` mock mode. Do not promote the local assets or change the screening contract.
