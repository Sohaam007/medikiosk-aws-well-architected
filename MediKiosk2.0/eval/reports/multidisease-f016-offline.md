# Multi-Disease F-016 Offline Evaluation and Verification Evidence

- **Status:** `PASS`
- **Platform:** `Windows-10-10.0.26300-SP0`
- **Python Version:** `3.11.9`
- **Evaluation Mode:** Local / Offline; external network egress disabled
- **Total Test Cases:** 9
- **Passed:** 9

## Manifest Checksums

- **Cognitive Manifest SHA-256:** `ae8bc09ba63050847999f2358d3112edb0e037ea4b9b6ca9fd333215b327c1d3`
- **Metabolic Manifest SHA-256:** `0488c6e0e75d219dc6cb2dce3046992d005f4abcee264b4ca59b42ae438b6a40`
- **Respiratory Manifest SHA-256:** `76701470a04cc020dc81ca30e8b3c2cd1f92b5a4d0018a83ec542bc01ea6ba09`

## Case Evaluation Results

| Case ID | Modality | Risk Band | Critical Veto | Deterministic | Disclaimer | Status |
|---|---|---|---|---|---|---|
| `cognitive_critical_veto_v1` | `cognitive` | `critical` | `True` | `True` | `True` | **`PASS`** |
| `cognitive_low_risk_v1` | `cognitive` | `low` | `False` | `True` | `True` | **`PASS`** |
| `cognitive_positive_v1` | `cognitive` | `elevated` | `False` | `True` | `True` | **`PASS`** |
| `metabolic_critical_veto_v1` | `metabolic_diabetes` | `critical` | `True` | `True` | `True` | **`PASS`** |
| `metabolic_low_risk_v1` | `metabolic_diabetes` | `low` | `False` | `True` | `True` | **`PASS`** |
| `metabolic_positive_v1` | `metabolic_diabetes` | `critical` | `False` | `True` | `True` | **`PASS`** |
| `respiratory_critical_veto_v1` | `respiratory` | `critical` | `True` | `True` | `True` | **`PASS`** |
| `respiratory_low_risk_v1` | `respiratory` | `low` | `False` | `True` | `True` | **`PASS`** |
| `respiratory_positive_v1` | `respiratory` | `critical` | `False` | `True` | `True` | **`PASS`** |

## Safety Invariant Verification

- [x] **100% Determinism:** Repeated offline runs with identical inputs produce bit-identical SHA-256 outputs.
- [x] **Mandatory Clinical Disclaimer:** Every modality output carries an explicit screening-only clinical disclaimer.
- [x] **Deterministic Critical Veto:** Extreme vitals/biomarkers (glucose $\ge 350$, SpO2 $< 90\%$, disorientation $\le 1$) immediately trigger critical veto flags.
- [x] **2D Fallback Alignment:** Every modality maps to a verified 2D anatomical diagram and typed scene ID.

## Governance Limitation Note

> [!IMPORTANT]
> This offline evaluation verifies software invariants, determinism, and safety thresholds on synthetic data.
> It does NOT constitute prospective clinical validation or regulatory diagnostic clearance.
