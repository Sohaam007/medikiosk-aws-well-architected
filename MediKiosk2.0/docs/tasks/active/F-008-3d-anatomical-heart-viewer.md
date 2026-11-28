# F-008 — 3D Anatomical Heart Viewer & Hemodynamic Simulator

## Identity

- Feature: 3D Anatomical Heart Viewer and Hemodynamic Telemetry Simulator
- Phase: Track B — Product Scale Foundation
- Owner: Soumyadeep (Viewer UX / Interaction) and Swapnil (CardioVision Model Alignment)
- Reviewer: Soham and Pabitra
- Branch: `feat/f008-3d-heart-viewer`

## User outcome

Patients and clinicians can interactively inspect realistic 3D cardiac anatomy, coronary circulation (LAD, LCX, RCA), chamber pressures, and phase-locked P-QRS-T ECG telemetry to understand cardiovascular screening results and pathophysiology in an intuitive, visual manner.

## Current evidence

- Runtime: React 19 + TypeScript + Vite + Three.js (`three` & `@types/three`) in `frontend/`.
- Isolated Module: `frontend/src/components/heart-viewer/`.
- Active Views: Mounted in top navigation (`App.tsx`), `LandingPage.tsx`, and accessible via `CardioVisionPanel.tsx`.

## Scope

- Allowed paths:
  - `frontend/src/components/heart-viewer/`
  - `frontend/src/App.tsx`
  - `frontend/src/components/CardioVisionPanel.tsx`
  - `frontend/src/components/LandingPage.tsx`
  - `frontend/src/components/index.ts`
  - `frontend/package.json`
  - `frontend/package-lock.json`
  - `docs/tasks/active/F-008-3d-anatomical-heart-viewer.md`
- Forbidden paths:
  - Backend clinical contracts without review.
  - Modifying existing patient intake or triage flows without fallback.
  - Adding unverified diagnostic claims.

## Key Capabilities Implemented

1. **10 Distinct Anatomical Sub-Meshes**:
   - Right Atrium (`ra`), Right Ventricle (`rv`), Left Atrium (`la`), Left Ventricle (`lv` conical apex tilted ~45°).
   - Great Vessels: Ascending Aorta & Arch (`aorta`) with 3 branches, Pulmonary Artery Trunk (`pulmonary-artery`) with L/R bifurcation, Superior Vena Cava (`svc`), Inferior Vena Cava (`ivc`), and Pulmonary Veins (`pulmonary-veins`).
   - Coronary Circulation: LAD, LCX, and RCA with great cardiac vein and epicardial sulcus adipose tissue pads.
2. **PBR Tissue Shading & Modes**:
   - Sampled from anatomical reference photography (arterial crimson `#A32E2E`, venous indigo `#2B3E6B`, myocardium `#84312E`, adipose `#C8A878`).
   - Tissue PBR (`roughness: 0.35`, `clearcoat: 0.75`).
   - X-Ray Translucent Ghost Mode (`opacity: 0.24`, `depthWrite: false`).
   - CAD Wireframe Mode.
   - Exploded Dissection Slider (`0%` to `100%`) with radial displacement vectors.
   - Axial Cross-Section Clipping Plane (`THREE.Plane` with `localClippingEnabled = true`).
3. **Phase-Locked Cardiac Cycle & Hemodynamics**:
   - Atrial Systole -> Ventricular Systole (apical twist + wringing torsion + arterial Windkessel pulse expansion) -> Diastole.
   - Instanced 3D hemodynamic spline particle flow for deoxygenated venous return and oxygenated arterial systemic ejection.
4. **Live Telemetry & Clinical Inspector HUD**:
   - Scrolling P-QRS-T lead II ECG Canvas synchronized to heartbeat phase.
   - BPM slider (30-180), rhythm modes (`normal`, `bradycardia`, `vtach`, `afib`), playback controls.
   - Clinical inspector panel with chamber pressure ranges (mmHg), O2 saturation (%), connected valves, and pathophysiology notes.
   - 3D Floating Callout Pins with leader lines.
   - Custom `.GLB` file drop-in support via `GLTFLoader`.

## Verification

- `cd frontend && npm run build` (PASS: `✓ built in 3.15s`)
- `cd frontend && npm run lint` (PASS: 0 errors)
- `python scripts/check_repo_hygiene.py` (PASS)
- `git diff --check` (clean)
