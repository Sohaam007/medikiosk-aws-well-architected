# MediKiosk 2.0 — Lane Ownership & File Boundaries

**Role:** strict file boundaries and lane ownership matrix for the Interactive Body Map feature (`feature/body-map`).
**Rule:** No two lanes edit the same file. Shared files or cross-cutting contracts go through the Integrator (Lane H).

## Lane Matrix

| Lane | Focus | Owner Role | Primary Output Files |
|---|---|---|---|
| **Lane A** | Organ Registry & Medical Reference | Medical Knowledge Engineer (Soham) & Research Scientist Agent | `data/organ-registry.json`, `docs/medical-reference.md`, `tests/unit/domain/test_organ_registry.py` |
| **Research Scientist** | Literature Research & Continuous Rectification | Research Scientist Agent (`research_scientist`) | `docs/research/`, `docs/medical-reference.md`, Cross-verification audits, Rectification PRs |
| **Lane B** | 3D Model Upgrade (MODEL-01) | 3D Graphics / Blender Specialist (Swapnil/Teamwork) | `scripts/model/*`, `assets/original/*`, `assets/model/*`, `docs/qa/model-audit.md`, `tests/unit/assets/test_anatomical_bounding_boxes.py` |
| **Lane C** | 2D Body Map (SVG) | A11y & Vector Specialist (Soumyadeep) | `frontend/src/components/anatomy-overlays/InteractiveBodyMap2D.tsx`, `frontend/src/components/anatomy-overlays/bodyMap2DData.ts`, `tests/unit/components/test_body_map_2d.py` |
| **Lane D** | Report-to-Organ AI Pipeline | ML / Extraction Engineer (Soham / Swapnil) | `src/medikiosk/domain/report_analyzer.py`, `src/medikiosk/services/report_organ_service.py`, `src/medikiosk/api/routes/report_organ.py`, `tests/unit/domain/test_report_analyzer.py` |
| **Lane E** | Kiosk UX Redesign & Background | UI/UX Design Technologist (Soumyadeep) | `frontend/src/components/MedicalBackgroundCanvas.tsx`, `frontend/src/components/BodyMapContainer.tsx`, `frontend/src/components/OrganDetailDrawer.tsx` |
| **Lane F** | Journey Integration | Integration Engineer (Aditya) | `src/medikiosk/domain/fhir/organ_observation.py`, `src/medikiosk/services/journey_body_service.py`, `tests/integration/test_body_journey_flow.py` |
| **Lane G** | Independent Review (Read-only) | Medical Reviewer / Red Team / Logic Auditor (Pabitra & external reviewers) | `docs/qa/review-medical.md`, `docs/qa/review-security.md`, `docs/qa/review-logic.md` |
| **Lane H** | Integrator & Final QA | Lead Integrator & Release QA (Soham & Pabitra) | `frontend/src/views/KioskIntakeView.tsx`, `frontend/src/components/BodyMapSelector.tsx`, `frontend/src/App.tsx`, `docs/STATUS.md`, `docs/INTEGRATIONS.md`, `docs/qa/baseline.md`, `CHANGELOG.md` |

## Strict File Ownership Allocation

### Lane A: Organ Registry & Medical Knowledge
- `data/organ-registry.json`
- `docs/medical-reference.md`
- `src/medikiosk/domain/contracts/organ_registry.py`
- `tests/unit/domain/test_organ_registry.py`

### Lane B: 3D Model Upgrade (MODEL-01)
- `scripts/model/audit_body.py`
- `scripts/model/optimize_body.py`
- `scripts/model/export_body_tiers.py`
- `scripts/model/README.md`
- `assets/original/` (unmodified originals)
- `assets/model/body.high.glb`
- `assets/model/body.low.glb`
- `docs/qa/model-audit.md`
- `docs/qa/rubric-scores.md`
- `docs/qa/model/` (contact sheet screenshots)
- `tests/unit/assets/test_anatomical_bounding_boxes.py`
- `LICENSES` (anatomical attributions)

### Lane C: 2D Body Map (SVG)
- `frontend/src/components/anatomy-overlays/InteractiveBodyMap2D.tsx`
- `frontend/src/components/anatomy-overlays/bodyMap2DData.ts`
- `frontend/src/components/anatomy-overlays/BodyMap2DLegend.tsx`
- `frontend/src/components/anatomy-overlays/body-map-2d.css`

### Lane D: Report-to-Organ AI Pipeline
- `src/medikiosk/domain/contracts/report_organ.py`
- `src/medikiosk/domain/report_analyzer.py`
- `src/medikiosk/ports/report_organ_repository.py`
- `src/medikiosk/services/report_organ_service.py`
- `src/medikiosk/api/routes/report_organ.py`
- `tests/unit/domain/test_report_analyzer.py`
- `tests/e2e/test_report_organ_api.py`
- `tests/fixtures/reports/` (fixture reports including prompt-injection adversarial test)

### Lane E: Kiosk UX Redesign
- `frontend/src/components/MedicalBackgroundCanvas.tsx`
- `frontend/src/components/BodyMapContainer.tsx`
- `frontend/src/components/OrganDetailDrawer.tsx`
- `frontend/src/components/OrganQASection.tsx`

### Lane F: Journey Integration
- `src/medikiosk/domain/fhir/organ_observation.py`
- `src/medikiosk/services/journey_body_service.py`
- `src/medikiosk/api/routes/journey_body.py`
- `tests/integration/test_body_journey_flow.py`

### Lane G: Independent Review
- `docs/qa/review-medical.md` (read-only audit of UI ranges vs sources)
- `docs/qa/review-security.md` (red-team PHI, prompt-injection, consent audit)
- `docs/qa/review-logic.md` (logic auditor: units, edge cases, 2D/3D sync)

### Lane H: Integrator & Final QA (Shared Files & Composition)
- `src/medikiosk/api/app.py`
- `src/medikiosk/api/dependencies/container.py`
- `frontend/src/App.tsx`
- `frontend/src/views/KioskIntakeView.tsx`
- `frontend/src/components/BodyMapSelector.tsx`
- `frontend/src/client/*` (generated client via `npm run generate-client`)
- `docs/openapi.json` (generated via `scripts/export_openapi.py`)
- `scripts/check_repo_hygiene.py`
- `docs/FEATURES.md`
- `docs/tasks/active/README.md`
- `docs/tasks/active/F-018-interactive-body-map.md`
- `docs/tasks/MODEL-01.md`
- `docs/STATUS.md`
- `docs/INTEGRATIONS.md`
- `docs/qa/baseline.md`
- `docs/qa/final-report.md`
- `CHANGELOG.md`

## Research Scientist & Cross-Verification Protocol

1. **Literature Research:** The `research_scientist` agent retrieves peer-reviewed clinical literature, exact anatomical bounding boxes, LOINC codes, standard units, adult reference ranges, and emergency red-flag thresholds from PubMed, Europe PMC, OpenAlex, and gold-standard guidelines (ACC/AHA, ESC, ADA, KDIGO, GOLD, ACG, EAU).
2. **Cross-Verification:** As Lane B (3D body model), Lane C (2D SVG body map), and Lane D (Report-to-Organ AI) generate models, bounding boxes, mappings, and UI ranges, they are cross-verified against the research scientist's canonical findings.
3. **Rectification:** Any anatomical anomalies (e.g. lateralization flip, unnatural organ dimensions, missing clearcoat on serous surfaces, unsourced lab ranges) are flagged with exact literature citations and rectified in `data/organ-registry.json`, `docs/medical-reference.md`, and automated test assertions.
