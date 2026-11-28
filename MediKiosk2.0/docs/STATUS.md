# MediKiosk 2.0 — Current Status

**Last status refresh:** 2026-11-09

This page records the current verified state. Historical wave narratives belong
in Git history or an ignored local area outside the repository; they do not
override this page.

## Executive state

| Area | State | Evidence / limitation |
|---|---|---|
| Backend | Working prototype | FastAPI factory and route suite are active. |
| Frontend | Working prototype | React/Vite kiosk and clinician views build locally. |
| Team | Five-person delivery model | Soham architecture/backend/clinical safety; Soumyadeep product experience/frontend/demo; Swapnil ML/CardioVision; Pabitra QA/security/release; Aditya integrations/data. |
| AI delivery routing | Defined | Gemini Flash high-effort targets 65% of combined AI-assisted effort; Astra targets 35% for advanced slices. Human owners retain 100% accountability. See `docs/AI_WORK_ALLOCATION.md`. |
| SEVA scope | Frozen local demo track | CardioVision → intake → clinician handoff; no live provider claims. |
| CardioVision | Working bounded slice | Deterministic mock plus optional local XGBoost assets; not clinical validation. |
| Intake | Working local flow | Voice/touch/UI flow exists; provider speech path is mocked. |
| OCR | Provider-capable boundary | LLM-backed path needs configured credentials; no real patient files. |
| Summary/FHIR | Local output | FHIR-shaped/minimal bundle; external validator/destination push unproven. |
| ABDM | Local simulation | QR/webhook/SSE behavior is in-process; production gateway not connected. |
| PM-JAY | Mock | No live NHA eligibility verification. |
| WhatsApp | Mock | No live Meta delivery/readback. |
| Referral candidates | Local matching | Non-binding candidate IDs; no doctor booking, payment, or live bed capacity. |
| Referral outcomes | Local workflow | Audited SQLite status transitions (ADR 0014); no booking or treatment outcome. |
| Product-scale roadmap | Planned | Multi-disease, passport, routing, integrations, 3D, and operations are Track B. F-008 is Soham-accountable for clinical 3D meaning/pipeline; Swapnil owns model factors/evidence and Soumyadeep owns viewer UX. |
| Research/evidence | Review-ready | F-012 records the source register, targeted literature review, clinical-evaluation plan, 3D note, and current LangChain reference findings; no clinical validation is claimed. F-013/F-014 carry the next evidence gates. |
| CI/CD | Hosted PR checks passing | Latest `main` CI passed through PR #42 (F-018). All features F-001 through F-018 merged and verified. |
| Production readiness | Not ready | Clinical, regulatory, provider, operational, and deployment evidence incomplete. |

## Verified local baseline

Verification run on November 09, 2026 post-F-018 / MODEL-01 Interactive Body Map delivery:

- backend tests: `625 passed` (0 failed, 0 skipped);
- Ruff check/format: passed (0 errors in 242 files);
- strict mypy: passed (0 errors across 157 source files in `src/`);
- frontend lint: exit 0 (0 errors, 24 non-blocking warnings);
- frontend production build: passed cleanly (5.43s);
- 3D asset validation & acceptance gate: passed (multi-tier `body.high.glb` and `body.low.glb`, normalized scale, all 9 bounding-box tests passed);
- repository hygiene: passed (745 tracked files verified);
- feature delivery: F-018 Interactive Body Map, report analyzer, FHIR R4 observations, and MODEL-01 M0–M6 upgrade verified on `feature/body-map`.

Verification run on November 08, 2026 post-PR #40 harmonization:

- backend tests: `593 passed`;
- Ruff check/format: passed (0 errors in 229 files);
- strict mypy: passed (0 errors across 150 source files in `src/` + 1 script);
- frontend lint: exit 0 (0 errors, 24 non-blocking warnings);
- frontend production build: passed cleanly (4.36s);
- launcher/backend/frontend smoke: passed;
- CardioVision referral smoke: passed;
- 3D asset validation: passed (LOD1 GLB 334 KB, 17,892 triangles, SHA-256 match);
- repository hygiene: passed (677 tracked files verified);
- `main` includes merged governance, claim freeze, care navigation, research pack, readiness review, theme, demo fixtures, synthetic corpus, multi-disease screening, 3D anatomical viewer, dev JWT auth auto-negotiation, and UUID validation through PR #40.

## Current blockers and evidence gaps

1. Dated screenshots and a screen recording are still required for the SEVA
   submission package.
2. CardioVision has no complete reproducible training/provenance pipeline,
   external evaluation, or clinical validation report.
3. `demo_holdout_raw.json` is source-shaped health data whose exact upstream
   mapping and permission status are not recorded; it must not be presented as
   synthetic data.
4. The synthetic evaluation corpus generators are implemented and verified under F-013 (`eval/corpora/synthetic_patients.py`, `eval/corpora/synthetic_documents.py`, `eval/corpora/manifest.json`); source-derived holdout D-003 remains quarantined.
5. Regulatory classification and intended-use review require qualified external
   clinical/regulatory input before pilot use.
6. Provider credentials, sandbox environments, and a pilot hospital/clinical
   reviewer are not available in the local repository.
7. F-015 corrected one clinician integration-tab presentation on the current
   review line, but other UI states still require an audit for unsupported
   national/EHR, gateway, uptime, latency, payment, messaging, emergency, and
   FHIR-success claims before public screenshots or video.
8. The demo fixture audit is not complete: patient-shaped identifiers and
   clinical examples remain in the active UI path, so public evidence must wait
   for synthetic opaque-ID fixtures and reviewer confirmation.

## Next sequence

### SEVA Demo Track

1. Soham completes F-010 scope and claim reconciliation, formalizes Track A
   acceptance gates, and submits task packet for reviewer sign-off by
   Soumyadeep and Pabitra before public Track A evidence is captured.
2. Soumyadeep starts F-002 and Aditya starts F-003 on isolated branches.
3. Swapnil starts F-001, then F-004 after stable model outputs exist.
4. Pabitra starts F-011 evidence scaffolding and runs release gates after handoffs.
5. The full team reviews the submission package and records unresolved gaps;
   screenshots and recording wait for F-015 and F-011 evidence.

### Product Scale Track

1. Review the F-012 handoff, start F-013 synthetic corpus work, and feed its manifest into F-004 model evidence where provenance is required.
2. F-014 external review discovery packet prepared in `docs/CLINICAL_REGULATORY.md` (REV-01 through REV-07 logged); awaiting qualified external reviewer assessment before any pilot discussion.
3. Clinical/regulatory readiness and screening registry.
4. Custom design system, landing page, and community screening mode.
5. Model evaluation, multi-disease slots, and optional Blender/3D. Create
   separate packets for F-008 and F-009; do not start them as one AI project.
6. ABDM/FHIR/PM-JAY/communications/provider routing adapters.
7. Digital passport, follow-up, observability, and production operations.

## Delete zone / do not recreate

| Item | Reason | Replacement |
|---|---|---|
| New active code in `server/`, `kiosk/`, `backend/`, or `core/` | Parallel runtime creates drift | `src/medikiosk/` and `frontend/` |
| Claims that local mocks are live | Misrepresents external connectivity | `docs/INTEGRATIONS.md` and `docs/SEVA_SUBMISSION.md` |
| Hand-edited OpenAPI/generated client | Contract drift | Export/generate scripts |
| Raw patient examples | PHI/privacy risk | Synthetic fixtures |
| Full product features added to the demo freeze | Destabilizes submission | Track B roadmap/task packet |

## 2026-10-23 documentation refresh

The Product Scale Track now has a documented separation between clinical
screening models, deterministic safety policy, the bounded AI assistant, and the
Blender/GLB explanation layer:

- canonical design: `docs/3D_AND_ASSISTANT_ARCHITECTURE.md`;
- asset workflow and generation policy: `docs/BLENDER_PIPELINE.md`;
- model/assistant governance: `docs/MODEL_GOVERNANCE.md`;
- durable decision draft: ADR 0013;
- feature register: F-008 and F-009;
- regression coverage expectations: `docs/REGRESSION.md`.

The selected clinical-asset approach is deterministic Blender Python assembly
from licensed, clinician-reviewed reference geometry. Optional Hunyuan3D-2 use
is limited to local, non-clinical blockouts and is not a runtime dependency.
The 3D runtime, GLB exports, scene registry, and assistant contract are still
unimplemented; the SEVA demo remains valid without them.

As of this refresh, the GitHub API reports `main` as currently unprotected;
latest hosted CI is passing on the branch. The repository workflow still
requires task branches, reviewable PRs, and human ownership of merge/claim
decisions. Agents must not bypass the PR workflow or merge PRs.

## Competition documentation readiness — 2026-10-25

The active team now has bounded launch packets for the first implementation
window:

- F-001: CardioVision handoff evidence — Swapnil;
- F-002: landing page and kiosk theme — Soumyadeep;
- F-003: deterministic reset and failure fixtures — Aditya;
- F-004: CardioVision model evidence — Swapnil, after F-001;
- F-006: local audited referral workflow outcomes — Soham;
- F-011: release evidence and clean-clone verification — Pabitra.

These packets are documentation/planning readiness, not evidence that the
features are implemented or that the SEVA submission is complete. F-001–F-004
remain subject to F-010 claim boundaries and F-011 release gates.

## F-006 backend slice — merged 2026-10-24

The first local care-navigation slice was implemented and merged through PR #4:

- deterministic referral workflow statuses and legal transitions;
- clinician-only create/transition/read routes;
- local SQLite persistence through the existing `create_all` bootstrap;
- append-only audit events for create and transition operations;
- critical-veto blocking for routine referral workflow writes;
- generated OpenAPI and TypeScript client outputs.

Verification evidence for this slice was `307 passed` for the full backend suite,
focused domain/service/integration/API checks, Ruff, strict mypy on `src/`, and
repository hygiene. The frontend care-navigator UI, migration-controlled
production persistence, provider routing, messaging, booking, and treatment
outcome recording remain out of scope.

## AI work-allocation refresh — 2026-11-04

The team now uses `docs/AI_WORK_ALLOCATION.md` as the canonical dispatch policy.
The immediate coding load is intentionally concentrated in Aditya's fixtures and
synthetic corpus, Swapnil's evaluation harnesses and compute runs,
Soumyadeep's bounded frontend slices, and Pabitra's test/release automation.
Astra handles F-010 claim reconciliation, model-evidence methodology,
protected-boundary debugging, and later 3D/assistant architecture. Gemini handles
the reversible implementation mechanics inside those packets.

F-008 and F-009 remain proposed and require separate post-demo packets. This
allocation does not change the production-readiness, clinical-review, or
external-provider blockers recorded above.
