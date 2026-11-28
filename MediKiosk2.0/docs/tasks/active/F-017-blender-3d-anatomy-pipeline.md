# F-017 — Blender 3D Clinical Anatomy Pipeline & Asset Generation

## Identity

- Feature: Blender 3D Clinical Anatomy Pipeline & Asset Generation
- Phase: Track B — Product Scale Foundation
- Owner: Soham (Clinical 3D Visual Brief, Anatomy Semantics, Governance)
- Reviewer: Swapnil (CardioVision Model Alignment), Soumyadeep (Frontend Viewer & GLB Ingestion), Pabitra (QA & Asset Validation Gates)
- Branch: `feat/f017-blender-3d-pipeline`

## User outcome

Rural and community clinic patients and frontline healthcare workers can interact with an offline-first, realistic 3D anatomical heart visualization. Coronary circulation branches (LAD, LCX, RCA) and key cardiovascular chambers/vessels illuminate based on CardioVision AI risk predictions, with verified zero-PHI synthetic provenance, cryptographic SHA-256 integrity, strict kiosk performance budgets (<5MB GLB, <50k triangles), and accessible 2D SVG fallback diagrams on low-spec hardware.

## Current evidence

- Entry points:
  - Headless Blender scripts: `blender/scripts/build_heart_model.py` and `blender/scripts/export_glb.py`
  - Zero-dependency asset validator: `scripts/validate_assets.py` (and forwarder `blender/scripts/validate_assets.py`)
  - Asset Manifest: `blender/manifests/asset-manifest.json`
  - Frontend GLB ingestion: `frontend/src/components/heart-viewer/ProceduralHeartMesh.ts` (`loadGlbModel`)
  - Frontend Viewer view: `frontend/src/components/heart-viewer/AnatomicalHeartViewer.tsx`
  - Registered scenes: `scripts/verify_scene_manifests.py` (`cardio.coronary-vessels`)
- Existing contracts/ports:
  - `src/medikiosk/domain/contracts/assistant.py` (`TypedExplanation` with `scene_id="cardio.coronary-vessels"` and `highlight_targets`)
  - `src/medikiosk/domain/contracts/multidisease.py` (`DiseaseScreeningResult`)
  - `docs/BLENDER_PIPELINE.md` (pipeline architecture and asset promotion rules)
  - `docs/3D_AND_ASSISTANT_ARCHITECTURE.md` (semantic node naming, LOD budgets, and fallback hierarchy)
- Callers:
  - Frontend navigation & intake: `frontend/src/App.tsx`, `frontend/src/components/CardioVisionPanel.tsx`
  - Backend explanation service: `src/medikiosk/services/assistant_service.py`
  - CI/CD validation gates: `python scripts/validate_assets.py`, `python scripts/check_repo_hygiene.py`
- Relevant tests:
  - `tests/unit/assets/test_validate_assets.py` (manifest schema, corrupted hashes, budget violations, binary GLB header parsing, node presence)
  - `scripts/verify_scene_manifests.py` (screening modality scene alignment)
  - `python scripts/check_repo_hygiene.py` (repository hygiene allowlist check)
- Relevant ADRs:
  - ADR on zero-PHI offline clinical visual aids and deterministic anatomy assets (`docs/BLENDER_PIPELINE.md`)

## Scope

- Allowed paths:
  - `blender/` (all subdirectories: `scenes/`, `scripts/`, `materials/`, `textures/`, `exports/`, `manifests/`, `README.md`)
  - `scripts/validate_assets.py`
  - `scripts/check_repo_hygiene.py`
  - `.gitignore`
  - `docs/FEATURES.md`
  - `docs/tasks/active/README.md`
  - `docs/tasks/active/F-017-blender-3d-anatomy-pipeline.md`
  - `tests/unit/assets/test_validate_assets.py`
  - `tests/unit/assets/test_validate_assets_adversarial.py`
  - `tests/unit/assets/__init__.py`
  - `.github/workflows/ci.yml`
- Forbidden paths:
  - `src/medikiosk/domain/` (no contract modifications without ADR)
  - Modifying existing patient intake or clinical veto rules
  - Adding unvetted external web models, CDN downloads, or third-party iframe dependencies
  - Placing generated 3D binaries or assets inside `.agents/teamwork/`
  - Committing Blender auto-save files (`*.blend1`, `*.blend2`)
- Explicitly out of scope:
  - Deforming anatomical meshes based on patient-specific ML logit values (clinical safety violation)
  - Real-time physics / CFD blood flow simulation (kiosk hardware constraint)
  - Live patient imaging reconstruction (CT/MRI DICOM parsing)
  - Requiring Blender/`bpy` installation in CI/CD runner environments

## Contract and safety

- Request/response or domain shape:
  - Manifest Schema version: `"1.0"`, feature ID: `"F-017"`, pipeline version: `"1.0.0"`
  - Budgets: `max_file_size_bytes` (5,242,880), `max_triangle_count` (50,000), `max_texture_dimension` (1024)
  - Assets array: `asset_id`, `scene_id` (`cardio.coronary-vessels`), `modality` (`cardiovascular`), `display_name`, `description`, `source`, `exports` (`lod`, `path`, `sha256`, `file_size_bytes`, `metrics`), `semantic_nodes` (`LAD`, `LCX`, `RCA`, `AORTA`, `LV`, `RV`, etc.), `fallbacks` (`fallback_2d`, `fallback_3d`, `fallback_summary`), `provenance_and_licensing` (`synthetic_only: true`, `zero_phi: true`, `license`, `clinical_signoff`, `clinical_disclaimer`).
- Auth/role/consent:
  - Visual consultation aid only; requires patient consent before interactive presentation; clinician review mandatory.
- PHI/external egress:
  - Strictly zero PHI. All models are 100% synthetic anatomical reference assets. Zero external egress.
- Offline/mock behavior:
  - Completely offline-first; all `.glb` files and manifests are stored locally and loaded via file/blob URL.
- Critical-veto behavior:
  - If a critical clinical veto is flagged (e.g., suspected acute coronary syndrome), 3D visualization is secondary to immediate emergency clinical escalation and must not block urgent triage.

## Acceptance criteria

- [x] `scripts/check_repo_hygiene.py` updated with `"blender"` in `ALLOWED_TOP_LEVEL_DIRS` and passes cleanly.
- [x] `.gitignore` updated to ignore `*.blend1` and `*.blend2`.
- [x] `blender/` layout established per `docs/BLENDER_PIPELINE.md` with pipeline `README.md`.
- [x] Deterministic Blender Python script `blender/scripts/build_heart_model.py` generates procedural cardiac anatomy with semantic sub-objects (`ra`, `rv`, `la`, `lv`, `aorta`, `pulmonary-artery`, `svc`, `ivc`, `pulmonary-veins`, `lad`, `lcx`, `rca`, valves, electrical conduction markers) and saves `blender/scenes/cardio_heart.blend`.
- [x] Headless Blender export script `blender/scripts/export_glb.py` exports binary glTF 2.0 `blender/exports/cardio_heart_lod1.glb` preserving node names and transforms.
- [x] Baseline asset `blender/exports/cardio_heart_lod1.glb` generated and checked for triangle/file size budgets.
- [x] `blender/manifests/asset-manifest.json` defines canonical 1.0 manifest with exact SHA-256 hashes, LOD specifications, semantic nodes, and clinical signoff.
- [x] `scripts/validate_assets.py` and forwarder `blender/scripts/validate_assets.py` implemented in pure Python stdlib with streaming SHA-256, binary GLB header/JSON chunk parsing, schema validation, and CLI flags (`--manifest`, `--strict`, `--check-glb`).
- [x] `tests/unit/assets/test_validate_assets.py` covers manifest schema, missing files, corrupted SHA-256 hashes, budget breaches, binary GLB header parsing, and semantic node matching.
- [x] `docs/FEATURES.md` and `docs/tasks/active/README.md` updated to register F-017.
- [x] All linters, type checks, and tests pass (`ruff`, `mypy`, `pytest`, `check_repo_hygiene.py`).

## Verification

- Focused command:
  - `python scripts/validate_assets.py --manifest blender/manifests/asset-manifest.json --strict --check-glb`
  - `uv run --extra dev python -m pytest tests/unit/assets/test_validate_assets.py -v`
  - `python scripts/check_repo_hygiene.py`
- Downstream commands:
  - `uv run python scripts/verify_scene_manifests.py`
  - `uv run --extra dev ruff check scripts/ tests/`
  - `uv run --extra dev python -m pytest tests/ -q`
  - `cd frontend && npm run build`
- Manual/browser check:
  - In Three.js viewer or 3D inspection tool, verify `cardio_heart_lod1.glb` loads with correct orientation, textures, and interactive node highlights for LAD, LCX, and RCA.

## Rollback

- Remove `blender/` directory, revert edits to `scripts/check_repo_hygiene.py`, `.gitignore`, `docs/FEATURES.md`, and `docs/tasks/active/README.md`.

## Documentation updates

- [ ] `docs/STATUS.md`
- [ ] `docs/REGRESSION.md`
- [x] `docs/FEATURES.md`
- [x] `docs/tasks/active/README.md`
