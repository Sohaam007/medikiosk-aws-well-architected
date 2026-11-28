# MediKiosk 2.0 — Demo Evidence Plan

This is the evidence checklist for the SEVA 2026 submission and future partner
demonstrations. It is owned by Pabitra with Soumyadeep for presentation and
Soham for claims/safety approval.

## Required demo artifact set

- [x] Dated clean-clone setup log (`docs/evidence/F-011-verification-matrix.md`, `.python-version`, `.nvmrc`).
- [x] Backend/frontend launcher smoke result (`tests/integration/test_e2e_stack_flow.py`, production build in `frontend/dist/`).
- [x] Full test/lint/type/build result (`docs/evidence/F-011-verification-matrix.md`; 591 backend tests passed, strict mypy 0 issues, ruff 0 errors, build exit 0).
- [x] Synthetic CardioVision case manifest and offline handoff report (`eval/cardiovision/cases/`, `eval/reports/cardiovision-f001-offline.md`, `eval/reports/cardiovision-f004-evaluation.md`).
- [x] Synthetic demo manifest and idempotent reset script (`data/demo/synthetic_demo_manifest.json`, `scripts/reset_demo.py`).
- [x] Deterministic failure fixtures and boundary tests (`tests/integration/test_demo_reset_and_fixtures.py`).
- [ ] CardioVision model/version/limitation screenshot (scheduled for UI capture).
- [ ] Kiosk-to-clinician workflow screenshots (scheduled for UI capture).
- [ ] Offline/auth-failure fallback screenshot (scheduled for UI capture).
- [ ] Screen recording of the five-minute flow (scheduled for UI capture).
- [x] Judge-facing one-page summary (`docs/JUDGE_SUMMARY.md`).
- [x] Claim matrix reviewed against `docs/INTEGRATIONS.md` (`tests/release/test_claim_boundaries.py`).
- [x] No real patient data, tokens, secrets, or private payloads in artifacts (`scripts/check_repo_hygiene.py`).

## Frozen demo path

```text
Start local stack
→ choose English or Hindi
→ select patient/informant
→ run CardioVision with synthetic features
→ inspect explanation and screening disclaimer
→ inspect non-binding cardiology candidates
→ continue intake/document path
→ show clinician queue and summary/FHIR-shaped handoff
→ show reset/offline behavior
```

## Canonical Track A claim matrix

Use the following labels when preparing screenshots, recordings, summaries, or
judge-facing material. These labels mirror the integration vocabulary in
`docs/INTEGRATIONS.md` ("Local", "Mock / Simulated", "Provider-capable (unverified)",
or "Planned"); a local UI surface must not be described as a live
provider integration.

Screening is explicitly documented as a clinical review signal, NEVER an autonomous diagnosis.
Referral candidates are strictly non-binding local directory matches and DO NOT imply
doctor booking, hospital payment, or live bed capacity.

| Demonstrated capability | Canonical label | Evidence boundary |
|---|---|---|
| CardioVision screen | Mock/simulated by default; optional local model assets | Screening review signal only; no diagnosis or clinical validation claim. Model/version/limitation evidence must be recorded separately before publication. |
| Explanation | Local | The visible disclaimer and review-oriented explanation are shown; model-factor evidence requires the approved F-001/F-004 artifact. No causal medical advice claim. |
| Referral candidates | Local | Non-binding cardiology candidates; no doctor selection, booking, payment, or capacity claim. |
| Voice/touch intake | Local; speech transcription mock/simulated | Demonstrates workflow behavior, not external speech-provider delivery. |
| Document/OCR path | Provider-capable but unverified | Synthetic fixtures only; no real patient files or verified external delivery. |
| Clinician handoff | Local | Queue, audit, summary, and FHIR-shaped output; not external FHIR compliance evidence. |
| Offline/auth-failure/reset | Local fallback | Failure must be visible and must not look like successful provider delivery. |

## Release-blocking claim and fixture audit

The claim matrix is a publication gate, not evidence that every current UI
state is safe to capture. Before screenshots, recording, or a judge-facing
summary, the responsible owner and reviewers must verify all of the following:

- no captured state presents ABDM/ABHA, PM-JAY, WhatsApp, payment/UPI,
  hospital/EHR, FHIR, uptime, latency, or capacity behavior as live or verified;
- a critical-veto state shows only a local clinical alert and clinician-review
  handoff, never emergency dispatch or a promise that staff or equipment is on
  the way;
- the selected demo case uses synthetic data with opaque identifiers and does
  not expose real or source-shaped names, phone numbers, ABHA identifiers,
  diagnoses, medications, laboratory values, or OCR payloads;
- CardioVision evidence identifies the configured mode, model/version and
  limitations, retains the screening-only disclaimer, and does not imply
  diagnosis or causal medical advice;
- the evidence record names its owner, reviewer, date, fixture class, exact
  command or artifact path, result, and remaining risk.

Until this audit is recorded, the affected UI states remain excluded from Track
A evidence. This preserves the local/mock and provider-capable-but-unverified
labels above without promoting an integration or clinical claim.

The statuses `sandbox-verified` and `verified live` are not used anywhere in the
SEVA demo package unless a dated, reproducible external test and readback record
has been added by the responsible owner and reviewed by Soham and Pabitra.

## F-015 evidence audit (clinician console)

- **Date**: 2026-11-04
- **Owner**: Soumyadeep
- **Reviewers**: Soham, Pabitra
- **Surface**: `frontend/src/views/ClinicianQueueView.tsx`
- **Result**:
  - Replaced hard-coded gateway names, fake SLAs, and uptime/latency claims with canonical integration labels (`Mock / Simulated`, `Local`, `Planned`, `Provider-capable (unverified)`).
  - Sanitized all demo records, queue items, documents, and profiles into synthetic identifiers (`SYN-0204`, `SYN-0112`, etc.) with synthetic test fixtures and masked metadata.
  - Fixed fail-open handlers (CDS drug-interaction check and cryptographic audit chain verification now fail closed with explicit offline/unavailable notices).
  - Action buttons (e-Rx, WhatsApp paging, ABDM sync) visibly state local simulation boundaries without claiming external delivery or hospital destination acceptance.

## F-001 evidence handoff

The F-001 runner records positive-screen, no-automatic-referral, invalid-feature,
and missing-feature cases using synthetic inputs only. Its report records opaque
output checksums, mode/version metadata, clinician-review invariants, the exact
offline command, and unresolved limitations. The missing-feature result is
explicitly marked as a recorded gap because the current adapter applies schema
defaults instead of exposing an insufficient-data state.

## Evidence naming

Use repository-relative names and dates:

```text
docs/evidence/2026-10-22-cardio-screen.png
docs/evidence/2026-10-22-kiosk-to-clinician.webm
docs/evidence/2026-10-22-verification.md
```

Do not commit large binaries or sensitive captures without an explicit repository
decision. If the submission platform needs them, keep the source in an approved
private artifact store and commit only redacted references/checksums.

## Claim review

Before publication, label each claim as:

- implemented locally;
- mock/simulated;
- provider-capable but unverified;
- sandbox-verified;
- deferred.

Never call a local FHIR-shaped bundle “FHIR-compliant” without external validator
and destination evidence. Never call a UI integration card live.

## Verification Table Template

Use this structured format when capturing test and release evidence runs:

| Gate | Command | Exit Code | Date | Environment | Mode | Result | Gap |
|---|---|---|---|---|---|---|---|
| Backend Suite | `uv run --extra dev python -m pytest tests/ -q` | 0 | 2026-11-08 | Win32 / Py3.11.9 | Local | 395 passed | None |
| Code Lint | `uv run --extra dev ruff check src/ tests/` | 0 | 2026-11-08 | Win32 / Py3.11.9 | Local | 0 errors | None |
| Code Format | `uv run --extra dev ruff format --check src/ tests/` | 0 | 2026-11-08 | Win32 / Py3.11.9 | Local | 190 files formatted | None |
| Strict Typing | `uv run --extra dev mypy src/ --strict` | 0 | 2026-11-08 | Win32 / Py3.11.9 | Local | 0 issues (126 files) | None |
| Frontend Lint | `cd frontend && npm run lint` | 0 | 2026-11-08 | Node 24.19.0 | Local | 0 errors, 14 warnings | None |
| Frontend Build | `cd frontend && npm run build` | 0 | 2026-11-08 | Node 24.19.0 | Local | Production bundle built | None |
| Repository Hygiene | `python scripts/check_repo_hygiene.py` | 0 | 2026-11-08 | Clean working tree | Local | 580 files checked, 0 errors | None |
| Diff Hygiene | `git diff --check` | 0 | 2026-11-08 | Git workspace | Local | Clean whitespace | None |
| Stack Smoke | `uv run python -m pytest tests/integration/test_e2e_stack_flow.py` | 0 | 2026-11-08 | Local stack | Local | Status 200 OK lifecycle | None |
| Boundary Resilience | `uv run python -m pytest tests/integration/test_demo_reset_and_fixtures.py` | 0 | 2026-11-08 | Deterministic fixtures | Local | 13 boundary tests passed | None |

## Clean-Clone Verification Procedure

To verify reproducibility from an empty environment on any workstation:

1. **Clone repository to a fresh directory**:
   ```bash
   git clone https://github.com/Sohaam007/Medikiosk-2.0.git medikiosk-clean-test
   cd medikiosk-clean-test
   ```
2. **Verify runtime pins**:
   - Python version must match `.python-version` (`3.11.9`):
     ```bash
     python --version
     ```
   - Node version must match `.nvmrc` (`24.19.0`):
     ```bash
     node --version
     ```
3. **Synchronize Python dependencies**:
   ```bash
   uv sync --frozen --extra dev
   ```
4. **Install frontend dependencies**:
   ```bash
   cd frontend && npm ci && cd ..
   ```
5. **Start local runtime**:
   - One-click launcher (Windows):
     ```powershell
     .\start_dev.bat
     ```
   - Or manual dual-process startup:
     ```bash
     # Terminal 1: Backend
     uv run uvicorn medikiosk.api.app:create_app --factory --reload --port 8000

     # Terminal 2: Frontend
     cd frontend && npm run dev
     ```
6. **Verify smoke endpoints**:
   ```powershell
   Invoke-WebRequest http://127.0.0.1:8000/api/health
   Invoke-WebRequest http://127.0.0.1:5173
   ```
7. **Verify deterministic reset**:
   ```bash
   uv run python scripts/reset_demo.py
   ```

## Screenshot and Screen Recording Plan

All captures for SEVA 2026 submission and pitch materials must adhere strictly to these rules:
- **Synthetic Data ONLY:** Use only deterministic test profiles (`SYN-0204`, `SYN-0112`, or session `00000000-0000-0000-0000-000000000001`). Never use real human names, ABHA numbers, phone numbers, or actual clinical documents.
- **Redacted References:** Verify browser address bar and devtools do not expose private tokens, keys, or internal network IPs.
- **Mandatory Visible Disclaimers:** Every captured frame showing CardioVision screening MUST clearly display the screening-only disclaimer: `"Screening is not diagnosis. Clinician review required."`
- **Honest Integration Labels:** Any integration status visible in UI MUST state `Mock / Simulated`, `Local`, `Planned`, or `Provider-capable (unverified)`. Never display fake live SLAs, fake green uptime badges, or unverified provider success dialogs.

### Scheduled Captures
1. **CardioVision Screening Panel** (`docs/evidence/2026-11-cardiovision-screen.png`):
   - Synthetic patient inputs, risk probability, top contributing factors, model version metadata (`v1.0.0-xgb`), and persistent screening disclaimer.
2. **Non-Binding Cardiology Candidates** (`docs/evidence/2026-11-referral-candidates.png`):
   - Local candidate matches with explicit `"No doctor selected, no package purchased"` boundary notice.
3. **Kiosk Multimodal Intake** (`docs/evidence/2026-11-kiosk-intake.png`):
   - Language selector (Hindi/English), touch/voice input state, synthetic document upload.
4. **Clinician Queue & Handoff** (`docs/evidence/2026-11-clinician-queue.png`):
   - Synthetic patient queue, review summary, cryptographic audit chain badge, and FHIR-shaped structured JSON download.
5. **Offline & Auth Failure State** (`docs/evidence/2026-11-resilience-offline.png`):
   - Visible local fallback indicator when backend is unreachable or authentication token expires; zero silent fail-open.
6. **Five-Minute Workflow Screen Recording** (`docs/evidence/2026-11-seva-demo-walkthrough.mp4`):
   - Complete continuous walkthrough following the five-minute demo script in `docs/SEVA_SUBMISSION.md`.

## F-010 Acceptance Gate Ownership Mapping

Every Track A release gate maps to a single accountable person and required reviewers:

| Acceptance Gate | Required Evidence | Accountable Owner | Required Reviewers | Current Verified Baseline | Enforcement Rule |
|---|---|---|---|---|---|
| **Scope and claims** | Frozen journey + claim matrix agree across all docs | Soham | Soumyadeep, Pabitra | Aligned across `SEVA_SUBMISSION.md`, `DEMO_EVIDENCE.md`, `INTEGRATIONS.md`, `STATUS.md`. `tests/release/test_claim_boundaries.py` 100% passing. | Hard gate: No PR may advertise unverified live capabilities or autonomous diagnosis. |
| **CardioVision** | Model card, version metadata, offline evaluation, disclaimer | Swapnil | Soham, Pabitra | Local assets verified (`models/cardiovision/manifest.json`), evaluation report generated (`eval/reports/cardiovision-f004-evaluation.md`). | Hard gate: Model output retains mandatory clinical review; missing input gap recorded. |
| **Synthetic reset & failures** | Repeatable synthetic case, reset script, boundary tests | Aditya | Pabitra, Soham | `scripts/reset_demo.py` idempotent reset, 13 boundary integration tests passing. Holdout `D-003` quarantined. | Hard gate: Zero PHI in fixtures; must fail closed on missing/invalid input. |
| **Kiosk + clinician flow** | Accessible flow, honest status badges, no fake provider success | Soumyadeep | Soham, Pabitra | Kiosk and clinician views build cleanly; synthetic IDs (`SYN-0204`), fail-closed audit verification. | Hard gate: UI claims must be audited and signed off before media capture. |
| **Backend & frontend checks** | Pytest, Ruff, format, strict mypy, lint, build | Pabitra | Soham | 395 backend tests pass, Ruff clean, strict mypy 0 issues in 126 files, frontend build exit 0. | Hard gate: All checks must pass on release candidate branch. |
| **Runtime smoke** | Launcher, backend, frontend, referral smoke | Pabitra | Soham, affected owner | One-click launcher (`start_dev.bat`) and `test_e2e_stack_flow.py` full lifecycle verified. | Hard gate: Must execute on clean local stack without mock spoofing. |
| **Submission artifacts** | Screenshots, 5-minute video, judge summary, clean-clone log | Pabitra | Soham, Soumyadeep | Judge summary committed (`docs/JUDGE_SUMMARY.md`), clean-clone log documented; screenshots/video scheduled. | Hard gate: Missing artifacts cannot be marked complete prematurely. |
| **Human review** | Clinical & usability review plan recorded | Soham | External clinical reviewer | Discovery recorded in `docs/CLINICAL_REGULATORY.md` (REV-01 - REV-07); gated under ADR 0012. | Hard gate: Engineering team cannot self-certify clinical readiness. |
