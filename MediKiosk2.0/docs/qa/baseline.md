# MediKiosk 2.0 — Baseline QA Reconnaissance Report

**Date:** 2026-11-08
**Environment:** Windows, Chromium Headless/Headed, Python 3.11.9, Node 24.19.0, Vite 6.x
**Entry points:** `http://127.0.0.1:8000` (FastAPI), `http://127.0.0.1:5173` (Vite dev)
**Rule:** Evidence or UNVERIFIED. All entries grounded in executable logs, console traps, and screenshot evidence.

## Baseline Feature Audit Matrix

| Feature | Steps | PASS/FAIL | Evidence | Cause / Weakness / Medical Critique |
|---|---|---|---|---|
| **App Shell & Landing Page** | Navigate to `http://127.0.0.1:5173/`, verify header, hero banner, navigation buttons, and responsive grid. | **PASS** | `docs/qa/baseline/01_landing.png` | Landing page renders cleanly with calm theme (`--mk-*` tokens). Working disclaimers for "Local demo · no live provider delivery" visible. |
| **2D Body Map Selector (Existing Intake)** | Open Kiosk Intake (`/kiosk`), scroll to Body Map section, toggle regions. | **PASS (Limited)** | `docs/qa/baseline/02_kiosk_intake.png`, `frontend/src/components/BodyMapSelector.tsx` | **Medically Weak:** Only 6 coarse anatomical regions (`head`, `chest`, `left_arm`, `abdomen`, `back`, `legs`). Lacks true major organs (thyroid, lungs, liver, stomach, spleen, pancreas, kidneys, intestines, bladder). No lab test mapping, no LOINC codes, no reference ranges. |
| **Clinician Queue View** | Click "Clinician console" in navigation bar. | **PASS (with 401 warnings)** | `docs/qa/baseline/03_clinician_queue.png`, `docs/qa/baseline/console_network_summary.json` | Shows queue and triage metrics. 401s occur on initial load before synthetic demo auth token is injected into headers. |
| **3D Heart Viewer & Hemodynamic Simulator** | Click "3D Heart Viewer", inspect WebGL scene and telemetry HUD. | **PASS (with WebGL console warnings)** | `docs/qa/baseline/04_heart_viewer.png`, `blender/exports/cardio_heart_lod1.glb` | Heart loads and animates. **Console warnings:** `THREE.Clock: This module has been deprecated`, and repeated `THREE.Material: parameter 'roughnessMap' has value of undefined`. Scope is restricted to cardiac anatomy; no full torso or non-cardiac organ systems exist. |
| **Multi-Disease Screening Panel** | Click "Multi-Disease Screening", check screening slots and 2D overlays. | **PASS** | `docs/qa/baseline/05_multidisease_screening.png`, `frontend/src/components/MultiDiseaseScreeningPanel.tsx` | Cardiovascular, Metabolic, Respiratory, and Cognitive slots present with 2D SVG diagrams. However, slots operate in silos without an integrated full-body anatomical map or report ingestion flow. |
| **Community Campaigns Mode** | Click "Community Campaigns" (`/campaign`), inspect campaign metrics and setup modal. | **PASS** | `docs/qa/baseline/06_community_campaigns.png` | Campaign setup, target cohorts, and sync dashboard render correctly. |
| **Multilingual AI Health Assistant Drawer** | Click bottom floating "AI Health Assistant" button, inspect drawer and consent prompt. | **PASS** | `docs/qa/baseline/07_assistant_drawer.png`, `frontend/src/components/assistant/AssistantDrawer.tsx` | Drawer opens with privacy consent banner and quick chips. Assistant is currently not wired to report-level organ extraction or grounded organ Q&A. |
| **Report-to-Organ Mapping** | Upload a clinical lab report (e.g., lipid panel, LFT, KFT, CBC) and view affected organs. | **FAIL (Missing Feature)** | `frontend/src/components/DocumentScanner.tsx` | Document scanner performs OCR/text extraction, but has **zero** deterministic mapping from analytes/values to specific anatomical organs, severity highlighting, or doctor discussion prompts. |
| **Anatomical Torso 3D Model** | Inspect repository 3D models for full body/torso anatomy. | **FAIL (Missing Feature)** | Repository scan | Repository only contains `cardio_heart.blend` / `cardio_heart_lod1.glb`. Full-torso organ geometry requires Lane B upgrade and export. |

## Console and Network Anomalies

1. **HTTP 401 on Queue Fetch:** Clinician queue triggers 401 when API key is missing or session token is unauthenticated on cold boot.
2. **Three.js Deprecation Warnings:** `THREE.Clock` is deprecated in Three.js r160+; should use `THREE.Timer` or custom delta.
3. **RoughnessMap Undefined Warnings:** Multiple shader materials initialize `roughnessMap: undefined` instead of omitting the parameter.
4. **HTTP 422 Unprocessable Entity:** Attempting to submit empty or malformed screening payloads triggers 422 validation responses.

## Key Medical and Architecture Deficiencies Identified

1. **No Unified Organ Registry:** Organ knowledge is scattered across hardcoded strings in `BodyMapSelector.tsx`, `clinicalQuestions.ts`, and individual screening panels.
2. **Missing Reference Ranges & Sources:** No citations (guidelines, LOINC, textbooks) backing normal ranges or abnormal clinical thresholds.
3. **No Dynamic Severity Visuals:** The current 2D body map only supports binary selection (selected/unselected), not multi-tier clinical severity (normal, borderline, out-of-range, critical).
4. **No Document Provenance in UI:** When a user uploads a document, extracted values do not cite document source or allow user correction.
5. **No Grounded Refusal in Assistant:** The AI assistant needs strict guardrails to refuse autonomous diagnoses or drug dosages and cite only registry sources.
