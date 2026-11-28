# F-011 — SEVA Release Verification Matrix

**Status:** Verified on 2026-11-05; refreshed and re-verified on 2026-11-08; all required local checks and boundary gates passed.

This matrix is the release-gate handoff for the frozen local SEVA demo. Records
the exact date, exit codes, runtime versions, mode, fixture classes, and artifact
references after each check. Synthetic fixtures are required for every demo
workflow; no real patient data, credentials, tokens, or provider payloads are
included.

## Execution Environment

- **Verification Date:** 2026-11-05 (Baseline); 2026-11-08 (Release Candidate Verification)
- **Python Version:** `3.11.9` (pinned by `.python-version`)
- **Node Version:** `24.19.0` (pinned by `.nvmrc`)
- **Platform:** Windows (`Windows-10-10.0.19045-SP0`)
- **Runtime Mode:** Local / Offline; external network egress disabled
- **Branch:** `chore/soham-pabitra-release-closure`
- **Lead Release QA:** Pabitra
- **Architecture & Clinical Safety Sign-off:** Soham

## Required Checks

| Area | Exact command | Mode / fixture | Result | Artifact or gap |
|---|---|---|---|---|
| Backend suite | `uv run --extra dev python -m pytest tests/ -q` | Local; synthetic fixtures | **PASS (exit 0)** | 593 passed in 43.23s |
| Ruff | `uv run --extra dev ruff check src/ tests/ scripts/ blender/` | Local | **PASS (exit 0)** | All checks passed (0 errors) |
| Format | `uv run --extra dev ruff format --check src/ tests/ scripts/ blender/` | Local | **PASS (exit 0)** | 229 files already formatted |
| Strict typing | `uv run --extra dev mypy src/ --strict && uv run --extra dev mypy scripts/validate_assets.py --strict` | Local | **PASS (exit 0)** | Success: 0 issues across 150 source files in `src/` + 1 script |
| 3D asset validation | `uv run --extra dev python scripts/validate_assets.py --strict --check-glb --verbose` | Local / Offline | **PASS (exit 0)** | 1 asset, 1 export verified (LOD1 GLB 334 KB, 17,892 triangles, 19 semantic nodes, SHA-256 match, 0 errors) |
| Frontend lint | `cd frontend && npm run lint` | Local browser build | **PASS (exit 0)** | 24 non-blocking React warnings, 0 errors |
| Frontend build | `cd frontend && npm run build` | Local production build | **PASS (exit 0)** | Built production bundle in `dist/` (4.36s, clean code-split assets) |
| Repository hygiene | `python scripts/check_repo_hygiene.py` | Clean working tree review | **PASS (exit 0)** | 677 tracked files checked, 0 errors |
| Diff hygiene | `git diff --check` | Task branch | **PASS (exit 0)** | Clean; 0 whitespace or line-ending errors |
| Release check runner | `uv run python scripts/run_release_checks.py` | Local automated runner | **PASS (exit 0)** | All 9 release verification gates passed cleanly |
| Backend smoke | `uv run python -m pytest tests/integration/test_e2e_stack_flow.py` | Local FastAPI factory | **PASS (exit 0)** | Status 200 OK across full lifecycle (`/api/health`, intake, screening, clinician handoff) |
| Frontend smoke | `cd frontend && npm run build` | Local production build | **PASS (exit 0)** | `dist/index.html` (0.57 kB), `dist/assets/index-BZA7tiS_.js` (1,780.37 kB) |

## Boundary Checks

| Scenario | Evidence required | Result | Verified Invariants / Artifacts |
|---|---|---|---|
| Synthetic reset | Reset command, repeated-run counts/checksum, manifest path | **PASS (exit 0)** | `scripts/reset_demo.py` & `test_demo_reset_is_idempotent_with_zero_drift`; deterministic session `00000000-0000-0000-0000-000000000001`, 3 audit events, 1 document, valid cryptographic audit chain |
| Offline fallback | Visible local/fallback state; no provider-delivery claim | **PASS (exit 0)** | `test_ocr_fixture_unconfigured_provider_fails_closed`; unconfigured LLM adapters fail closed with explicit `LLMError`, zero PHI egress |
| Auth failure | Visible unauthorized state and non-successful protected action | **PASS (exit 0)** | `test_auth_fixtures_visibly_distinct_from_success`; HTTP 401/403 with structured details |
| CardioVision failure | Deterministic failure result with screening-only wording | **PASS (exit 0)** | `test_cardiovision_fixture_invalid_features_fails_closed` & `test_cardiovision_f004_evaluation.py`; invalid inputs raise `ValidationError`, 100% clinician review enforced |
| Provider-capable OCR/LLM | Credentialless or disabled path fails closed; no raw payload logging | **PASS (exit 0)** | `test_ocr_fixtures_validation_boundaries`; validation catches MIME, size, empty input; provider calls fail closed |
| Notification failure | A false adapter result is not recorded or returned as a successful page | **PASS (exit 0)** | `test_comms_fixture_unavailable_and_scrubbed_logs`; returns failure status, zero PHI logged |

## Claim and Submission Gates

The frozen Track A package claims only a working local prototype, deterministic
offline behavior, structured contracts, a bounded screening path, and a
clinician-review handoff:

1. **Screening is NOT Diagnosis:** Screening estimates a risk flag to support clinical oversight; it is NEVER an autonomous diagnosis.
2. **Referrals are Non-Binding:** Local candidate matches suggest potential specialties from local fixture data; they DO NOT imply doctor booking, hospital payment, or live bed capacity.
3. **Quarantine of Source-Derived Holdout:** `models/cardiovision/demo_holdout_raw.json` remains strictly quarantined.
4. **Media and Recording Gate:** Screenshots and five-minute screen recording are scheduled for final capture using the verified clean UI and synthetic demo session.
5. **No Live Claims:** External provider connectivity, clinical validation, FHIR destination acceptance, live capacity, payment, messaging, and emergency dispatch remain explicitly unverified and labeled local/mock.
