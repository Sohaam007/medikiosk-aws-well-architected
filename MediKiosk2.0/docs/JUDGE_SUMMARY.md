# MediKiosk 2.0 — SEVA 2026 Judge Summary

**Demonstration Track:** Track A (Frozen Local Demo Slice)\
**Date:** November 2026\
**Audience:** SEVA 2026 Evaluators & Clinical Hackathon Judges\
**Team Roster:** Soham (Architecture/Safety), Soumyadeep (Product/UI), Swapnil (ML/CardioVision), Aditya (Integrations/Data), Pabitra (QA/Release)

---

## 1. Executive Summary & Problem Addressed

In rural and peri-urban India, access to cardiology specialists is severely constrained (~1 cardiologist per 50,000 people). Frontline healthcare kiosks often lack calibrated risk assessment and safe referral pathways.

**MediKiosk 2.0** turns a community health kiosk into a deterministic, offline-first care corridor:
1. **Screens** cardiovascular risk using calibrated, explainable scoring (CardioVision vertical slice).
2. **Gathers** multimodal patient intake (voice, touch, and documents) in Indian languages (Hindi and English baseline).
3. **Presents** non-binding local cardiology candidates based on deterministic directory matching.
4. **Handoffs** structured clinical summaries and FHIR-shaped payloads to a human clinician console for review.

---

## 2. Frozen Track A Demo Journey (5-Minute Workflow)

The frozen demonstration vertical slice follows this exact deterministic journey:

```text
Language Selection (Hindi/English) & Informant Context
  → CardioVision Risk Screening (Calibrated features, SHAP-derived explanations)
  → Clinical Explanation & Mandatory Screening Disclaimer
  → Non-Binding Local Referral Candidates (Local directory matcher)
  → Multimodal Clinical Intake & Document Capture (SOCRATES framework)
  → Clinician Console Review & Local Structured FHIR-Shaped Handoff
  → System Resilience (Visible offline fallback, auth rejection, deterministic demo reset)
```

---

## 3. Clinical Safety & Architectural Non-Negotiables

- **Screening is NOT Diagnosis:** CardioVision calculates risk signals and feature weights to assist human clinical decision-making. It is **never** an autonomous diagnosis or prescription engine.
- **Referral Candidates are Non-Binding:** The directory matcher suggests local cardiology candidates from local fixture data. It does **not** book appointments, accept payments, or claim live hospital bed availability.
- **Critical Clinical Veto:** Any life-threatening triage flags immediately bypass routine queues and commercial options, locking the session into an urgent local clinical alert.
- **Privacy & Zero-PHI Logging:** Absolutely no patient names, ABHA IDs, Aadhaar numbers, phone numbers, raw transcripts, or OCR text are recorded in operational logs. Only opaque session UUIDs and operational telemetry are logged.
- **Clean Architecture Dependency Direction:** Strict inward imports (`api → services → ports → domain`). Domain logic is pure, deterministic, and free from network, database, or SDK dependencies.

---

## 4. Honest Integration Truth Matrix (Canonical Statuses)

MediKiosk 2.0 rejects simulated successes masquerading as live systems. Every surface accurately reflects its true integration tier:

| Capability | Demonstrated Surface | Honest Canonical Label | Operational Boundary |
|---|---|---|---|
| **CardioVision Screening** | `/api/screening/cardiovascular` | Mock / Simulated default; local model assets | Risk estimate only; zero diagnostic or clinical validation claim. |
| **Explanation & Factors** | CardioVision explanation panel | Local | Factor contribution aid; not causal medical advice. |
| **Referral Matching** | `/api/screening/cardiovascular/referral` | Local | Non-binding candidate matches; no live booking, payment, or beds. |
| **Patient Intake** | Multilingual kiosk interface | Local (speech mock/simulated) | Demonstrates interactive workflow without live speech provider. |
| **Document OCR** | Document upload & OCR pipeline | Provider-capable (unverified) | Tested on synthetic test fixtures; no real PHI processed. |
| **Clinician Handoff** | Clinician console & queue | Local | Structured JSON / FHIR-shaped output; not externally certified. |
| **Resilience & Fallback** | Offline & auth-failure triggers | Local fallback | Honest error state; fails closed with zero silent mock spoofing. |
| **National Systems** | ABDM / PM-JAY / WhatsApp | Mock / Planned | No live NHA or Meta connectivity claimed; labeled explicitly in UI. |

---

## 5. Verification & Clean-Clone Reproducibility

Every capability is verifiable from a fresh Git clone with zero hidden dependencies:

- **Pinned Runtimes:** Python `3.11.9` (`.python-version`, `uv.lock`) and Node `24.19.0` (`.nvmrc`, `frontend/package-lock.json`).
- **One-Click Startup:** `start_dev.bat` (Windows) or `uv run uvicorn medikiosk.api.app:create_app --factory` + `npm run dev`.
- **Backend Quality:** 591 pytest tests passed; strict mypy (`--strict`) passed with 0 issues across 150 source files in `src/` + 1 script; Ruff check and format 100% clean across 247 files.
- **Frontend Quality:** Vite production build clean in 4.84s; zero TypeScript compilation errors; 0 lint errors across 71 files.
- **3D Asset & Pipeline Integrity:** Headless Blender pipeline validated via `scripts/validate_assets.py --strict --check-glb` (LOD1 GLB 334 KB, 17,892 triangles, 19 semantic nodes, SHA-256 match, 0 errors) with reliable 2D SVG fallback.
- **Hygiene & Boundary Security:** Automated repository hygiene (`check_repo_hygiene.py`) confirms 676 tracked files checked, 0 tracked secrets, 0 database files, and 0 real PHI.
- **Deterministic Reset:** `uv run python scripts/reset_demo.py` idempotently resets the stack to session `00000000-0000-0000-0000-000000000001` with a cryptographically valid audit chain.

---

## 6. Submission Evidence Index

- Full Verification Matrix: `docs/evidence/F-011-verification-matrix.md`
- Evidence Plan & Gate Checklist: `docs/DEMO_EVIDENCE.md`
- Frozen Scope Definition: `docs/SEVA_SUBMISSION.md`
- Integration Boundary Truth: `docs/INTEGRATIONS.md`
- Verification Guide & Exact Commands: `docs/TESTS.md`
