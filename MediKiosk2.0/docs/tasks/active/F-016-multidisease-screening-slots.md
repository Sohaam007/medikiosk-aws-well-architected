# F-016 — Multi-Disease Screening Slots & Calibrated Model Registry

## Identity

- Feature: Multi-disease screening slots, calibrated registry, and model-aware explanation overlays
- Phase: Track B — Product Scale, Phase B3
- Owner: Soham (Clinical Safety & 3D Meaning) & Swapnil (Model Calibrations/Evidence)
- Reviewer: Soumyadeep (UX & 2D/3D Overlays) and Pabitra (QA & Invariants)
- Branch: `feat/f016-multidisease-screening-slots`

## User outcome

Clinicians and patients at the kiosk can access calibrated, explainable multi-disease screening beyond cardiology alone—including Type 2 Diabetes/Metabolic risk, Respiratory/COPD risk, and Cognitive decline screening—with deterministic safety vetoes, transparent calibration metrics, and model-aware visual overlays with reliable 2D fallbacks.

## Clinical and safety boundaries

- Screening is an early-detection triage signal, NEVER an autonomous diagnosis.
- Every model slot includes explicit clinical disclaimers, calibration confidence intervals, and required input schemas.
- A critical clinical veto (e.g. SpO2 < 90%, malignant BP, acute disorientation) immediately halts standard routine flow and escalates to clinician attention.
- No real patient data leaves the kiosk; zero-PHI audit trail with opaque UUIDs and cryptographic hashing.

## Scope

- Allowed paths:
  - `src/medikiosk/domain/contracts/`
  - `src/medikiosk/domain/`
  - `src/medikiosk/ports/`
  - `src/medikiosk/services/`
  - `src/medikiosk/adapters/screening/`
  - `src/medikiosk/api/schemas/`
  - `src/medikiosk/api/routes/`
  - `src/medikiosk/api/dependencies/`
  - `src/medikiosk/api/app.py`
  - `frontend/src/`
  - `tests/`
  - `docs/tasks/active/F-016-multidisease-screening-slots.md`
  - `docs/decisions/0015-multidisease-screening-slots.md`
  - `docs/FEATURES.md`
- Forbidden paths:
  - `backend/`, `core/`, `server/`, `kiosk/`
  - Direct external cloud API calls without consent/offline fallback

## Acceptance criteria

1. **Model Registry & Slots**: `DiseaseModality` supports `CARDIOVASCULAR`, `METABOLIC_DIABETES`, `RESPIRATORY`, and `COGNITIVE`.
2. **Deterministic Baseline Adapters**: Calibrated offline screening engines for each modality with SHAP/log-odds factor explanations.
3. **Safety Engine**: Deterministic critical veto checks for malignant vitals or acute clinical thresholds.
4. **API Endpoints**: `GET /api/screening/registry`, `POST /api/screening/{modality}`, `POST /api/screening/multi`, and `GET /api/screening/{modality}/explanation-scene`.
5. **Frontend Experience**: Multi-Disease Screening panel in UI with tab switching, risk gauges, contributing factor breakdowns, and 2D anatomical fallback diagrams (pancreas/liver, lungs/airways, brain/lobes).
6. **Zero-PHI & Invariants**: Verified import graph, domain purity, immutable audit ledger, strict typing, and passing pytest suite.
