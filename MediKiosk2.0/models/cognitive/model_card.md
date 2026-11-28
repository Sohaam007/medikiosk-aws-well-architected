# Model Card: MediKiosk Cognitive / Neurocognitive Assessment Screener

## Model Details
- **Model ID:** `medikiosk-cognitive`
- **Slot ID:** `cognitive-minicog-v1`
- **Model Version:** `1.0.0` (Runtime: `cognitive-baseline-v1`)
- **Modality:** `COGNITIVE`
- **Owner:** Swapnil (Model Calibrations & Evidence)
- **Guideline Basis:** Mini-Cog Assessment Instrument & Montreal Cognitive Assessment (MoCA) Domain Weightings.

## Intended Use & Boundaries
- **Intended Use:** Early triage screening for mild cognitive impairment (MCI) and age-associated memory impairment to guide specialist neurology/psychiatry referral.
- **Out of Scope / Prohibited Use:** Not an autonomous clinical diagnosis. Not an autonomous dementia diagnosis (e.g. Alzheimer's, Lewy Body, Vascular Dementia). Does not replace full neuropsychological battery or brain MRI/PET imaging.
- **Clinician Review:** 100% of screenings generate non-binding recommendations requiring physician sign-off.

## Input Schema
1. `Age`: Patient age in years.
2. `Education_Years`: Formal education years (education-adjusted normative offset).
3. `Three_Word_Recall_Score`: 3-item delayed word recall performance (0 to 3).
4. `Clock_Drawing_Score`: Visuospatial & executive function clock test (0 to 2).
5. `Orientation_Score`: Temporal & spatial orientation question accuracy (0 to 5).
6. `Memory_Complaint_Duration_Months`: Duration of subjective or informant memory loss in months.

## Safety & Critical Veto Policy
- Severe disorientation ($\text{Orientation Score} \le 1.0$) triggers a **Critical Veto** (`critical_veto = True`, `prob = 0.91`, `RiskBand.CRITICAL`).
- Clinicians must immediately rule out reversible acute encephalopathy, delirium, sepsis, metabolic disturbance, or acute ischemic stroke.

## Visual Explanation & Fallbacks
- **Primary 3D Scene ID:** `cognitive.brain-lobes`
- **Highlight Targets:** `FRONTAL_LOBE` (executive/planning), `TEMPORAL_LOBE` (semantic/auditory), `HIPPOCAMPUS` (short-term episodic memory encoding)
- **2D Diagram Fallback:** `BrainLobesDiagram` with highlighted cortical lobes.

## Limitations & Unavailable Claims
- Longitudinal cognitive decline rates and amyloid/tau biomarker correlations are **Unavailable**.
- Model is strictly an early-detection screening signal.
