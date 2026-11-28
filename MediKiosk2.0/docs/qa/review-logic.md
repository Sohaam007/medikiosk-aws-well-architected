# Logic & Algorithmic Quality Review (`review-logic.md`)

**Date**: 2026-11-09
**Reviewer**: Architecture & Clinical Safety Lead (Soham / Lead Software Engineer)
**Scope**: 2D/3D Synchronization, Report-to-Organ Parsing, Severity Stratification, and Clinical Routing
**Status**: **APPROVED & PASSING**

---

## 1. 2D SVG & 3D WebGL Bidirectional Synchronization

### Core Invariant
- A single canonical source of truth for all organ identifiers (`data/organ-registry.json`) governs both:
  - 2D Layered SVG Torso (`frontend/src/components/anatomy-overlays/InteractiveBodyMap2D.tsx`)
  - 3D WebGL Torso Canvas (`frontend/src/components/MedicalBackgroundCanvas.tsx` / Three.js)
  - Organ Detail Drawer (`frontend/src/components/OrganDetailDrawer.tsx`)

### Verification
- Selecting an organ in either modality triggers the same `onSelectOrgan(id)` callback.
- The 2D view highlights the organ with high-contrast SVG path strokes and fills matching severity tokens.
- The 3D view smoothly orbits the camera to the target coordinates defined in `organ.camera_focus.center` and highlights the corresponding mesh nodes.
- When WebGL is unavailable or encounters context loss, graceful degradation to the 2D view occurs automatically with zero loss of interactive state.

---

## 2. Report Analyte Extraction & Severity Mapping

### Deterministic Pipeline Flow
1. **Extraction**:
   - `REPORT_ANALYTE_PATTERNS` in `src/medikiosk/domain/report_analyzer.py` matches test names, numeric values, and units via regular expressions.
2. **Range Comparison**:
   - Compares the extracted value against the report's printed reference range if detected in OCR text.
   - If no range was printed, defaults to the peer-reviewed canonical reference ranges in `data/organ-registry.json`.
3. **Severity Classification**:
   - `normal`: Within adult normal reference interval.
   - `borderline`: Within 10% outside upper/lower limit.
   - `out_of_range`: Exceeds normal interval beyond 10%.
   - `critical`: Meets or exceeds acute life-threatening threshold (e.g., hs-cTnI $> 52\text{ ng/L}$, Potassium $< 2.8$ or $> 6.0\text{ mEq/L}$).

---

## 3. Critical Veto & Specialist Deduplication

### DEF-02 Safety Chokepoint
- If `severity == "critical"` on any finding:
  - `emergency_veto` flag is set to `True`.
  - Generative explanation text is suppressed in favor of deterministic emergency action advisories.
  - The Kiosk UI surfaces a red priority modal advising immediate triage and physician intervention.

### Specialist Routing Deduplication
- Multi-organ or multi-analyte findings often produce overlapping specialist referrals.
- `src/medikiosk/services/journey_body_service.py` (`_deduplicate_specialists`) aggregates and standardizes referrals:
  - Preserves urgency hierarchy (Emergency Medicine > Cardiology/Nephrology > General Physician).
  - Deduplicates recommendations so the patient receives a clear, non-confusing routing summary.

---

## 4. Test Verification
- `tests/unit/domain/test_report_analyzer.py`: 10/10 tests pass.
- `tests/unit/domain/test_fhir_organ_observation.py`: 4/4 tests pass.
- `tests/integration/test_body_journey_flow.py`: 4/4 tests pass.
- `tests/e2e/test_report_organ_api.py`: 5/5 tests pass.
