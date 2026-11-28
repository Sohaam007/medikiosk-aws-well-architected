# CardioVision F-004 Model Card, Evaluation, and Limitation Evidence

- **Evaluation Status:** `PASS_WITH_RECORDED_GAP`
- **Git Revision:** `40f1e555c6fee40aa11f1515fae897c8508413e3`
- **Python Version:** `3.11.9`
- **Platform:** `Windows-10-10.0.19045-SP0`
- **Evaluation Date:** `2026-11-05`
- **Evaluation Mode:** Local / Offline; external network egress disabled
- **Synthetic Corpus:** `eval/corpora/synthetic_patients.json` (Seed: 42, Count: 50)
- **Corpus SHA-256:** `91aa47cb2912182e8e5be9a79ee1b9d56f6b43ba3b84b6f4c49255b6361a5ca5`
- **Holdout Quarantine:** `models/cardiovision/demo_holdout_raw.json` strictly excluded

## Summary of Measured Invariants

| Evaluation Metric | Measured Result | Claim Boundary |
|---|---:|---|
| Synthetic Patients Evaluated | 50 | Seeded synthetic corpus |
| Boundary Scenarios Evaluated | 4 | 4 hand-authored edge cases |
| Output Determinism Rate | 100.0% | Verified via repeated prediction hash match |
| Clinician Review Enforcement | 100.0% | 100% of outputs require clinician review |
| Referral Candidate Policy | 100% non-binding | Local catalog matching only; no booking/payment |
| Unknown Feature Boundary | Fails closed | Raises `ValidationError` |
| Missing Known Feature Behavior | Schema defaults applied | Recorded gap: lacks explicit `insufficient_data` state |

## Measured vs Unavailable Clinical Metrics

Per the anti-hallucination directive and clinical safety constitution, unmeasured clinical and population statistics must be explicitly marked `unavailable`. They must not be fabricated.

| Metric / Property | Status | Value / Reason |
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

## Cohort Screening Breakdown (Synthetic)

| Synthetic Cohort | Record Count | Clinician Review Required | Determinism |
|---|---:|---:|---:|
| `elderly_metabolic` | 12 | 100% | 100% |
| `high_risk_cad` | 12 | 100% | 100% |
| `low_risk_normotensive` | 13 | 100% | 100% |
| `moderate_risk_lifestyle` | 13 | 100% | 100% |

## Boundary Cases Evaluation

| Case ID | Status | Notes |
|---|---|---|
| `invalid_input_v1` | `PASS` | `fails_closed_validation` |
| `low_signal_v1` | `PASS` | `25516e1b5b673e9a3cde4b3cae47492b950b227ca2570dd396fe9b011ac6e67e` |
| `missing_input_v1` | `PASS_WITH_RECORDED_GAP` | `f9c94d654250182e7df9e354cd39bdc2c97d0bbe158d492c58b1d722d0dc1c22` |
| `positive_screen_v1` | `PASS` | `6f909be36258a0a44d39238834fad09d6cd47e5fc6f4511e48cba66993854696` |

## Safety and Regulatory Claim Boundary

1. **NOT CLINICAL VALIDATION:** This evaluation is an offline engineering verification of model adapter determinism and boundary safety. It does NOT constitute clinical validation, prospective accuracy evidence, diagnostic certification, or medical device clearance.
2. **CLINICIAN REVIEW RETAINED:** CardioVision is a decision-support screening aid. Every output retains human clinician review before any care action is initiated.
3. **DETERMINISTIC VETO SUPREMACY:** Clinical veto rules and emergency flags strictly override model probabilities.
4. **HOLDOUT DATA QUARANTINE:** `models/cardiovision/demo_holdout_raw.json` remains strictly quarantined and was not used in training or evaluation.
5. **ROLLBACK PLAN:** If anomalies occur, revert to the deterministic `cardiovision-demo-v1` mock mode without altering the screening API contract.
