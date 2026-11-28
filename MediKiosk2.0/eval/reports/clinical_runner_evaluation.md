# Cross-Modality Clinical Runner — Offline Evaluation Report (Track B)

- **Status:** `PASS`
- **Timestamp:** `2026-11-08 09:44:28Z`
- **Git Revision:** `46d752e98e7633a1c1bb65d538d402c4cdb27e4a`
- **Platform:** `Windows 10 (Python 3.11.9)`
- **Total Patients Evaluated:** `50` (Synthetic Corpus `eval/corpora/synthetic_patients.json`)
- **Total Screening Inferences:** `200`

## Invariant Verification

| Invariant | Target | Measured | Result |
|---|---|---|---|
| Seeded determinism | 100% | 200/200 (100.0%) | PASS |
| Clinician review disclaimer | 100% enforcement | 200/200 | PASS |
| Latency SLA budget | p95 <= 500.0 ms | p95 = 0.122 ms | PASS |
| Zero-PHI policy | No names/phones/Aadhaars | Clean UUID namespace | PASS |
| Offline operation | Zero network calls | Pure in-memory adapters | PASS |

## Latency Distribution (ms)

| Modality | Samples | Mean (ms) | p50 (ms) | p90 (ms) | p95 (ms) | p99 (ms) |
|---|---:|---:|---:|---:|---:|---:|
| `cardiovascular` | 50 | 0.12 | 0.11 | 0.15 | 0.19 | 0.21 |
| `metabolic_diabetes` | 50 | 0.06 | 0.06 | 0.07 | 0.07 | 0.08 |
| `respiratory` | 50 | 0.07 | 0.07 | 0.07 | 0.07 | 0.09 |
| `cognitive` | 50 | 0.08 | 0.07 | 0.09 | 0.12 | 0.24 |
| **Overall** | **200** | **0.08** | **0.07** | **0.11** | **0.12** | **0.20** |

## Clinical Triage and Veto Metrics

| Modality | Samples | Accuracy | Sensitivity | Specificity | Veto Recall |
|---|---:|---:|---:|---:|---:|
| `cardiovascular` | 50 | 0.8200 | 1.0000 | 0.6250 | 1.0000 |
| `metabolic_diabetes` | 50 | 0.8800 | 0.8125 | 1.0000 | 1.0000 |
| `respiratory` | 50 | 0.5800 | 0.0000 | 1.0000 | 1.0000 |
| `cognitive` | 50 | 0.7800 | 0.0000 | 1.0000 | 1.0000 |

## Governance & Disclaimer Notice

> [!IMPORTANT]
> All evaluations in this report were performed entirely offline on synthetic patient records
> generated from independent physiological distributions bounded by reference ranges.
> These results demonstrate software determinism, emergency veto safety chokepoints, and
> performance SLAs. They do not constitute prospective clinical trial validation or
> autonomous diagnostic authorization.
