# Model Card: MediKiosk Respiratory / Obstructive Airway Screener

## Model Details
- **Model ID:** `medikiosk-respiratory`
- **Slot ID:** `respiratory-gold-v1`
- **Model Version:** `1.0.0` (Runtime: `respiratory-baseline-v1`)
- **Modality:** `RESPIRATORY`
- **Owner:** Swapnil (Model Calibrations & Evidence)
- **Guideline Basis:** Global Initiative for Chronic Obstructive Lung Disease (GOLD 2024 Report) & Modified Medical Research Council (mMRC) Dyspnea Scale.

## Intended Use & Boundaries
- **Intended Use:** Triage screening for chronic obstructive pulmonary disease (COPD) and asthma in community settings. Identifies candidates for post-bronchodilator spirometry.
- **Out of Scope / Prohibited Use:** Not an autonomous clinical diagnosis. Not an acute respiratory failure diagnostic system. Does not replace formal pulmonary function testing (PFT) or arterial blood gas (ABG) analysis.
- **Clinician Review:** 100% of screenings generate non-binding recommendations requiring physician sign-off.

## Input Schema
1. `Age`: Patient age in years.
2. `Smoking_Pack_Years`: Cumulative tobacco exposure ($\text{packs/day} \times \text{years}$).
3. `Dyspnea_mMRC`: Modified Medical Research Council dyspnea grade (0 to 4).
4. `Cough_Chronic`: Chronic cough presence $\ge 3$ months (0 or 1).
5. `Sputum_Production`: Chronic daily sputum production (0 or 1).
6. `SpO2`: Pulse oximetry oxygen saturation percentage.

## Safety & Critical Veto Policy
- Pulse oximetry $\text{SpO}_2 < 90.0\%$ triggers an emergency **Critical Veto** (`critical_veto = True`, `prob = 0.94`, `RiskBand.CRITICAL`).
- Alerts clinicians immediately to evaluate for hypoxemia, cyanosis, or respiratory decompensation.

## Visual Explanation & Fallbacks
- **Primary 3D Scene ID:** `respiratory.lungs-airways`
- **Highlight Targets:** `TRACHEA`, `BRONCHI` (airflow obstruction), `LUNGS` (parenchymal alveolar gas exchange)
- **2D Diagram Fallback:** `LungsAirwaysDiagram` with respiratory phase animation.

## Limitations & Unavailable Claims
- Spirometry-correlated FEV1/FVC ratios are **Unavailable** without spirometric sensor integration.
- Model is strictly an early-detection screening signal.
