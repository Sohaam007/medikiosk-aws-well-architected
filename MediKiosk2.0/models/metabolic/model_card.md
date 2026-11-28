# Model Card: MediKiosk Metabolic / Type-2 Diabetes Screener

## Model Details
- **Model ID:** `medikiosk-metabolic`
- **Slot ID:** `metabolic-idrs-v1`
- **Model Version:** `1.0.0` (Runtime: `metabolic-baseline-v1`)
- **Modality:** `METABOLIC_DIABETES`
- **Owner:** Swapnil (Model Calibrations & Evidence)
- **Guideline Basis:** Madras Diabetes Research Foundation - Indian Diabetes Risk Score (MDRS-IDRS) & ADA 2024 Standards of Care.

## Intended Use & Boundaries
- **Intended Use:** Triage screening for prediabetes and type-2 diabetes in community kiosks to support clinician-guided preventive lifestyle and laboratory referral.
- **Out of Scope / Prohibited Use:** Not an autonomous clinical diagnosis. Must not be used to titrate insulin, prescribe metformin, or manage diabetic ketoacidosis without laboratory HbA1c/plasma confirmation.
- **Clinician Review:** 100% of screenings generate non-binding recommendations requiring physician sign-off.

## Input Schema
1. `Age`: Patient age in years.
2. `BMI`: Body Mass Index ($kg/m^2$).
3. `Waist_Circumference_cm`: Abdominal adiposity proxy ($cm$).
4. `Fasting_Glucose_mg_dL`: Capillary or laboratory fasting plasma glucose ($mg/dL$).
5. `Physical_Activity`: 0 (vigorous/exercise), 1 (moderate), 2 (sedentary).
6. `Family_History_DM`: 0 (no family history), 1 (one parent), 2 (both parents).

## Safety & Critical Veto Policy
- Blood glucose $\ge 350.0\text{ mg/dL}$ or reported symptoms of diabetic ketoacidosis (nausea, confusion, fruity breath odor) trigger an immediate **Critical Veto** (`critical_veto = True`, `prob = 0.92`, `RiskBand.CRITICAL`).
- Bypasses standard routine intake and raises high-priority clinical alert flags in the clinician console.

## Visual Explanation & Fallbacks
- **Primary 3D Scene ID:** `metabolic.pancreas-liver`
- **Highlight Targets:** `PANCREAS` (beta cell dysfunction), `LIVER` (gluconeogenesis), `VASCULAR_BED` (endothelial risk)
- **2D Diagram Fallback:** `PancreasLiverDiagram` for low-power and offline kiosk environments.

## Limitations & Unavailable Claims
- Prospective clinical cohort sensitivity/specificity across distinct regional Indian populations is marked **Unavailable** pending clinical partner validation.
- Model is strictly an early-detection screening signal.
