# MediKiosk 2.0

MediKiosk 2.0 is an extensible, privacy-aware health-journey platform for
Indian healthcare settings. Its product direction is:

```text
Screen → Intake → Explain → Route → Travel → Heal → Follow-up
```

The current repository is a reproducible working prototype centered on:

```text
CardioVision → multilingual intake → document capture → clinician queue
→ local summary/FHIR-shaped output → clinician-reviewed referral candidates
```

It is not a production clinical system. Several integrations are mocks or local
simulations. Read `docs/INTEGRATIONS.md` before describing a capability as live.

The project now uses a five-person delivery model: Soham
(architecture/backend/clinical safety), Soumyadeep
(product experience/frontend/demo), Swapnil (ML/AI/CardioVision), Pabitra
(QA/security/release), and Aditya (integrations/synthetic data). The SEVA demo
is intentionally frozen to a reliable local vertical slice; the larger product
roadmap continues separately.

## Current planning status

**Verified 2026-11-04.** The repository is managed as two delivery tracks:

| Track | Current state | Boundary |
|---|---|---|
| Track A — SEVA demo | Frozen local journey; release evidence is still required | CardioVision screen → multilingual intake → clinician review → local handoff. No diagnosis, live-provider, booking, payment, or production claim. |
| Track B — product scale | Planned and implemented incrementally after the demo freeze | Screening registry, care navigation, provider seams, optional 3D explanation, bounded assistant, and production operations. |

On the remote repository, PR #3 (scope/claim freeze), PR #4 (the local, audited
referral-outcome backend slice), and PR #6 (governance and 3D roadmap
documentation) are merged into `main`. F-006 remains
in `Review` until its evidence gates are closed; its frontend navigator UI,
live routing, messaging, booking, treatment outcomes, and provider capacity are
still out of scope. Dated screenshots, a recording, clean-clone evidence, and
human review remain release requirements for the SEVA package.

## Planning and task division

Work starts with the F-010 claim freeze. The first implementation packets then
run in bounded lanes rather than as competing implementations:

| Owner | Current responsibility | Packets and outputs |
|---|---|---|
| **Soham** | Contracts, architecture, backend, privacy, clinical safety, final claims, future clinical 3D pipeline | F-010 scope/claims; F-006 referral workflow; future F-008 asset meaning and promotion gates |
| **Soumyadeep** | Kiosk and clinician experience, frontend, accessibility, demo narrative | F-002 landing/theme; responsive and fallback behavior; screenshots with Pabitra |
| **Swapnil** | CardioVision, model governance, explainability, and 3D factor mapping | F-001 handoff evidence; F-004 model evidence; review of future F-008 overlays |
| **Pabitra** | Tests, security verification, release and submission evidence | F-011 clean-clone, smoke, regression, screenshots, recording, and release gate |
| **Aditya** | Synthetic data, mock/provider seams, reset and workflow reliability | F-003 deterministic reset and failure fixtures; integration truth and edge cases |

The dependency order is: F-010 claim freeze → F-001/F-002/F-003 in parallel →
F-015 after fixture review → F-004 after stable CardioVision outputs and
provenance evidence → F-011 release evidence. F-008
(Blender/GLB) and F-009 (bounded multilingual assistant) are Product Scale
work and must not destabilize the frozen Track A journey. The full ownership
and handoff rules are in [`docs/TEAM_CAPACITY.md`](docs/TEAM_CAPACITY.md) and
the packet board is in [`docs/tasks/active/README.md`](docs/tasks/active/README.md).
The Gemini/Astra dispatch policy, effort budgets, prompt contract, and
escalation rules are in [`docs/AI_WORK_ALLOCATION.md`](docs/AI_WORK_ALLOCATION.md).

## 3D and 2D explanation plan

### What exists now

There is currently no `blender/` directory, `.blend` source scene, GLB/GLTF
export, Three.js/React Three Fiber viewer, scene registry, or 3D explanation
route in the active runtime. The current CardioVision experience is a 2D web
panel with text, risk/vessel values, a screening disclaimer, and an offline
preview. The local result contract also carries model/explanation metadata for
future renderers. This 2D path is the working demo path and is not dependent on
WebGL, a GPU, or an asset download.

The screening model and the visual explanation are separate capabilities. The
local CardioVision XGBoost assets (or deterministic mock mode) produce a
screening signal and explanation factors. A future 3D or 2D renderer may show
only those validated factors and approved education content; neither renderer
becomes a diagnostic model.

### How Blender will be used

Blender is planned as the authoring and deterministic build environment for
F-008, not as a live backend dependency:

1. Write a clinical visual brief and an allowed-claims list.
2. Select licensed, clinician-reviewed reference geometry and record its
   provenance.
3. Assemble the first cardiovascular scene with Blender Python (`bpy`) plus
   manual cleanup and review.
4. Give anatomy stable semantic node names such as `heart`, `lad`, `lcx`, and
   `rca`, so the application highlights approved targets without guessing from
   mesh names.
5. Produce low- and medium-detail variants, then add only approved
   educational overlays.
6. Export an optimized GLB with a manifest containing the source scene,
   license, checksum, triangle count, texture budget, and reviewer status.
7. Validate the asset in the browser and prove the equivalent static fallback
   before accepting it.

Text-to-3D output is not accepted as final clinical anatomy. Optional local
Hunyuan3D-2 experiments may create a neutral avatar or decorative blockout
only; they must not receive PHI, are not runtime dependencies, and must be
rebuilt or cleaned and reviewed in Blender before shipping. Patient-specific
anatomy is a separate future medical-image segmentation workflow, not a mesh
generated from a CardioVision score.

### How 3D and 2D will work together

The backend will eventually emit a typed explanation object containing the
model/version, risk band, explanation factors, `scene_id`, approved
`highlight_targets`, patient-safe message key, disclaimer, and a fallback
summary. A future Three.js/React Three Fiber viewer can use that object to
display a reusable educational heart/coronary scene. It must never invent a
lesion, diagnosis, treatment, or arbitrary anatomy from prose.

The 2D/static representation is the required equivalent experience, not a
secondary decoration. It will be used when WebGL is unavailable, the device is
low power, the app is offline, the GLB fails to load, reduced motion is
enabled, or accessibility requires text/keyboard/touch interaction. It must
communicate the same approved explanation factors, targets, disclaimer, and
next safe action as the 3D view. Until F-008 is implemented, this 2D/text path
is the only active explanation path.

The design reuses body-system scenes rather than creating one mesh per disease:

- **Tier 0:** 2D body map for a symptom or region.
- **Tier 1:** generic anatomy education.
- **Tier 2:** an approved screening overlay linked to structured model factors.
- **Tier 3:** patient-specific geometry only after a separate consented,
  validated imaging workflow and clinical review.

Before a 3D scene is promoted, the team must pass model/claim review, source
and license review, semantic-node and manifest validation, GLB loading and
performance checks, accessibility/reduced-motion checks, and 2D/text semantic
equivalence. See [`docs/3D_AND_ASSISTANT_ARCHITECTURE.md`](docs/3D_AND_ASSISTANT_ARCHITECTURE.md)
and [`docs/BLENDER_PIPELINE.md`](docs/BLENDER_PIPELINE.md).

## Research and evidence status

Research work is now tracked under F-012, which is review-ready pending owner
sign-off. The current pack records the
CardioVision dataset/artifact provenance, a targeted literature and governance
review, a clinical-evaluation plan, a 3D patient-explanation research note, and
a LangChain adoption note. These documents make the gaps explicit; they do not
claim clinical validation or regulatory approval.

- [`eval/corpora/SOURCES.md`](eval/corpora/SOURCES.md) — dataset and artifact provenance.
- [`docs/research/`](docs/research/) — literature, clinical, 3D, and LangChain research.
- [`docs/tasks/active/F-012-research-provenance-and-validation-evidence.md`](docs/tasks/active/F-012-research-provenance-and-validation-evidence.md) — bounded research packet.
- `opencode.jsonc` — current upstream LangChain repository reference for OpenCode.

## Start here

For a new coding session, read:

1. `AGENTS.md`
2. `docs/CONTEXT.md`
3. `docs/ARCHITECTURE.md`
4. `docs/STATUS.md`
5. `docs/INTEGRATIONS.md`
6. `docs/TESTS.md`
7. `docs/TEAM_CAPACITY.md`
8. `docs/SEVA_SUBMISSION.md`
9. `docs/FEATURES.md`
10. `docs/tasks/active/README.md`

For agent workflow, read `docs/AI_ORCHESTRATION.md`. For durable decisions,
read `docs/decisions/README.md` and the relevant ADR.

## Current stack

- Python `3.11.9`, FastAPI, Pydantic v2, SQLAlchemy, SQLite/PostgreSQL.
- `uv` with `uv.lock` for Python dependencies.
- Node `24.19.0`, React, TypeScript, Vite, Tailwind, and `package-lock.json`.
- Deterministic CardioVision mock mode and optional local XGBoost mode.
- Generated FastAPI OpenAPI contract and Hey-API TypeScript client.
- Docker runtime for the backend and Windows one-click local launcher.

## Setup

Prerequisites: Python `3.11.9`, `uv`, Node `24.19.0`, npm, and optionally
Docker.

```bash
uv sync --frozen --extra dev
cp .env.example .env                 # Linux/macOS
cd frontend && npm ci && cd ..
```

On Windows use `copy .env.example .env` or run the launcher, which reuses the
local environment and starts both processes.

## Run locally

### Windows one-click launcher

Double-click `start_dev.bat`, or run:

```powershell
.\start_dev.bat
.\start_dev.bat -NoBrowser
```

The launcher starts:

- backend: `http://127.0.0.1:8000`;
- frontend: `http://127.0.0.1:5173`.

It reuses responding services on those ports, waits for readiness, and opens the
frontend unless `-NoBrowser` is supplied. Stop it with `Ctrl+C` in both server
windows.

### Manual startup

Backend:

```bash
uv run uvicorn medikiosk.api.app:create_app --factory --reload --port 8000
```

Frontend in another terminal:

```bash
cd frontend
npm run dev
```

Vite proxies `/api` to `http://127.0.0.1:8000`; see `frontend/vite.config.ts`.

## Configuration modes

The offline demo uses:

```text
CARDIOVISION_MODE=mock
DATABASE_URL=sqlite+aiosqlite:///./medikiosk.db
```

`CARDIOVISION_MODE=real` loads the versioned local XGBoost assets. Gemini and
OpenAI adapters only make external calls when configured with credentials; do
not use real patient data in development.

## Verification

```bash
make test
uv run --extra dev ruff check src/ tests/
uv run --extra dev ruff format --check src/ tests/
uv run --extra dev mypy src/ --strict
cd frontend && npm run lint && npm run build
```

Run the focused checks in `docs/TESTS.md` for the area you changed. If an API
route or schema changes, export OpenAPI and regenerate the frontend client before
running the final checks.

## Active source map

| Need | Location |
|---|---|
| FastAPI app factory | `src/medikiosk/api/app.py` |
| API-to-adapter wiring | `src/medikiosk/api/dependencies/container.py` |
| Pure business rules | `src/medikiosk/domain/` |
| Ports/interfaces | `src/medikiosk/ports/` |
| Orchestration | `src/medikiosk/services/` |
| Infrastructure adapters | `src/medikiosk/adapters/` |
| Patient UI | `frontend/src/views/KioskIntakeView.tsx` |
| Clinician UI | `frontend/src/views/ClinicianQueueView.tsx` |
| CardioVision UI | `frontend/src/components/CardioVisionPanel.tsx` |
| API contract | `docs/openapi.json` |
| API client | `frontend/src/client/` |
| Tests | `tests/` |
| Model assets | `models/cardiovision/` |

`backend/`, `core/`, `server/`, and `kiosk/` are legacy/parallel surfaces. Do
not extend them without an explicit migration task.

## Safety and privacy

- CardioVision is screening support, not diagnosis.
- Do not log or commit PHI, secrets, raw audio, OCR text, or model payloads.
- Do not claim live ABDM, PM-JAY, WhatsApp, hospital, payment, ambulance, or
  medical-tourism integration from local mocks or UI cards.
- Do not deploy with the development secret, wildcard CORS, SQLite, or mock
  provider adapters.

## Documentation map

- `docs/CONTEXT.md` — product mission and vocabulary.
- `docs/ARCHITECTURE.md` — current architecture and file map.
- `docs/STATUS.md` — current verified state and blockers.
- `docs/INTEGRATIONS.md` — provider/mock boundaries.
- `docs/TESTS.md` — commands and test navigation.
- `docs/REGRESSION.md` — downstream verification map.
- `docs/ROADMAP.md` — sequenced production roadmap.
- `docs/FEATURES.md` — active feature register and task links.
- `docs/tasks/active/` — bounded task packets for current work.
- `docs/TEAM_CAPACITY.md` — five-person ownership and parallel execution.
- `docs/SEVA_SUBMISSION.md` — frozen demo scope and submission claims.
- `docs/DEMO_EVIDENCE.md` — screenshots, recording, and verification evidence.
- `docs/CLINICAL_REGULATORY.md` — pilot-readiness and external review gates.
- `docs/AI_ORCHESTRATION.md` — agent task and handoff protocol.
- `submission/` — final judge-facing materials; raw and draft material is ignored.
- `docs/SECURITY.md` — implemented controls versus target controls.
- `docs/decisions/` — ADRs.

## Deployment note

The root `Dockerfile` runs the backend only. The frontend is built separately by
the Vite workflow. Production deployment requires managed secrets, a managed
database, approved CORS/TLS, real provider contracts, monitoring, clinical
governance, and an external security review.
