# F-018 — Interactive Body Map & Report-to-Organ Clinical Intelligence

## Identity

- Feature: Interactive Body Map & Report-to-Organ Clinical Intelligence
- Phase: Track B — Product Scale Vertical Slice
- Owner: Soham (Lead Architect / Clinical Safety / Integration)
- Reviewers: Soumyadeep (UI/UX & A11y), Swapnil (ML / 3D Anatomy), Pabitra (Security & Independent Review), Aditya (Synthetic Data & FHIR)
- Branch: `feature/body-map`

## User outcome

Patients and community clinic workers can interact with a dual-view (3D Three.js + accessible 2D SVG) anatomical body map. Selecting an organ or scanning a clinical report illuminates affected organ systems based on a deterministic, sourced organ registry. AI extracts report values, grounds patient explanations with cited reference ranges, and prompts doctor consultation questions without providing autonomous medical diagnoses or dosages.

## Current evidence

- Existing 2D silhouette: `frontend/src/components/BodyMapSelector.tsx`
- Existing 3D viewer & assets: `frontend/src/components/heart-viewer/`, `blender/`
- Existing OCR and assistant pipelines: `src/medikiosk/services/ocr_service.py`, `src/medikiosk/services/assistant_service.py`
- Organ registry: `data/organ-registry.json`
- Medical reference: `docs/medical-reference.md`
- Ownership & lane split: `docs/qa/ownership.md`
- Execution runbook: `docs/qa/RUNBOOK.md`
- 3D Model specification: `docs/tasks/MODEL-01.md`

## Scope

### Allowed paths:
- `data/organ-registry.json`
- `docs/medical-reference.md`
- `docs/qa/` (all QA reports, baselines, ownership, and runbooks)
- `docs/tasks/MODEL-01.md`
- `docs/tasks/active/F-018-interactive-body-map.md`
- `docs/tasks/active/README.md`
- `docs/FEATURES.md`
- `scripts/model/`
- `assets/original/`
- `assets/model/`
- `src/medikiosk/domain/` (organ registry contracts, report analyzer, FHIR organ observation)
- `src/medikiosk/services/` (report organ service, journey body service)
- `src/medikiosk/api/routes/` (report organ routes, journey body routes)
- `frontend/src/components/anatomy-overlays/`
- `frontend/src/components/` (`BodyMapContainer.tsx`, `OrganDetailDrawer.tsx`, `MedicalBackgroundCanvas.tsx`, `BodyMapSelector.tsx`)
- `tests/unit/domain/`
- `tests/unit/assets/`
- `tests/e2e/`
- `tests/fixtures/reports/`

### Forbidden paths:
- Modifying core patient intake clinical veto rules (`DEF-02` safety chokepoint)
- Removing or bypassing clinician review boundaries
- Autonomous diagnoses, treatment advice, or drug dosage calculation
- Committing real PHI or unredacted patient data

## Acceptance criteria

### Lane A: Organ Registry & Medical Knowledge
- [x] Comprehensive `data/organ-registry.json` covering all major organs and systems with stable IDs, multi-language names, normal reference ranges, LOINC codes, specialist routing, red flags, and sourced citations.
- [x] `docs/medical-reference.md` detailing clinical evidence and literature sources for each analyte-organ mapping.
- [x] Unit tests in `tests/unit/domain/test_organ_registry.py` validating schema and consistency.

### Lane B: 3D Model Upgrade (MODEL-01)
- [x] Headless Blender audit and optimization scripts in `scripts/model/`.
- [x] Original assets backed up to `assets/original/`.
- [x] High-tier (`<= 1.5M tris`) and low-tier (`<= 300k tris`) GLBs exported to `assets/model/`.
- [x] `docs/qa/model-audit.md` and rubric scores recorded.
- [x] Automated bounding box tests in `tests/unit/assets/test_anatomical_bounding_boxes.py` passing.

### Lane C: 2D Body Map (SVG)
- [x] Clean layered SVG torso in `frontend/src/components/anatomy-overlays/InteractiveBodyMap2D.tsx`.
- [x] Shares identical organ IDs and selection state with 3D view.
- [x] Full keyboard navigation, ARIA labels, front/back toggle, and high-contrast accessibility.

### Lane D: Report-to-Organ AI Pipeline
- [x] Deterministic rule-based extraction and analyte-to-organ mapping in `src/medikiosk/domain/report_analyzer.py`.
- [x] Rule-based red-flag detection for critical lab values and emergency symptoms.
- [x] Grounded organ Q&A refusing diagnosis/dosage and answering strictly from registry.
- [x] Comprehensive fixtures in `tests/fixtures/reports/` including adversarial prompt-injection documents.

### Lane E: Kiosk UX Redesign
- [x] Design tokens compliant with `docs/DESIGN_SYSTEM.md` (`--mk-*`, 48px touch targets, calm high-contrast).
- [x] Lightweight interactive canvas medical background with idle pausing and `prefers-reduced-motion` support.
- [x] Organ detail drawer showing values, confidence, user corrections, and doctor discussion points.

### Lane F: Journey Integration
- [x] Intake pre-fill from selected organ.
- [x] Route specialist matching from affected organ systems.
- [x] FHIR Observation generation with valid LOINC mapping.

### Lane G: Independent Review
- [x] Medical review report in `docs/qa/review-medical.md`.
- [x] Red team security report in `docs/qa/review-security.md`.
- [x] Logic auditor report in `docs/qa/review-logic.md`.

### Lane H: Integrator & Final QA
- [x] Clean integration across all lanes without console errors.
- [x] Baseline vs After comparison in `docs/qa/baseline.md`.
- [x] Full regression suite passing (`ruff`, `mypy`, `pytest`, `npm test/build`, `check_repo_hygiene.py`).
- [x] Final report in `docs/qa/final-report.md`.
