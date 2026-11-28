# F-010 — SEVA Demo Scope, Claim, and Acceptance Freeze

## Identity

- Feature: SEVA demo scope, claim, and acceptance freeze
- Phase: Track A — SEVA Demo Release
- Owner: Soham
- Reviewer: Soumyadeep and Pabitra
- Branch: `feat/f010-claim-freeze`

## User outcome

The team has one explicit, reviewable boundary for the SEVA demonstration. The
CardioVision → intake → clinician handoff journey can proceed without adding
unsupported clinical, provider, production, or interoperability claims.

## Current evidence

- Entry points:
  - `docs/SEVA_SUBMISSION.md`
  - `docs/DEMO_EVIDENCE.md`
  - `docs/ROADMAP.md`
  - `src/medikiosk/api/routes/screening.py`
- Existing contracts/ports:
  - `CardiovascularScreeningPort`
  - `CardiovascularScreeningResult`
  - `CardiovascularReferralResponse`
- Callers:
  - CardioVision panel and clinician-facing screening/referral flow.
  - Local intake and clinician queue journey.
- Relevant tests:
  - `tests/e2e/test_screening_api.py`
  - `tests/unit/adapters/test_cardiovision_adapter.py`
  - `tests/unit/domain/test_referral_matcher.py`
  - `tests/invariants/`
- Relevant ADRs:
  - ADR 0008 — CardioVision screening boundary.
  - ADR 0009 — non-binding CardioVision referral policy.
  - ADR 0011 — five-person two-track delivery.
  - ADR 0012 — clinical and regulatory readiness gate.

## Scope

- Allowed paths:
  - `docs/FEATURES.md`
  - `docs/tasks/active/F-010-seva-scope-claim-freeze.md`
  - `docs/SEVA_SUBMISSION.md`
  - `docs/DEMO_EVIDENCE.md`
  - `docs/STATUS.md`, only when a verified current-state fact changes.
- Forbidden paths:
  - `backend/`, `core/`, `server/`, and `kiosk/`.
  - Runtime code, frontend code, model assets, generated clients, and OpenAPI
    artifacts unless a later approved unit explicitly changes its scope.
  - Secrets, real patient data, provider credentials, and external systems.
- Explicitly out of scope:
  - New clinical thresholds or model behavior.
  - New required API fields or persistence migrations.
  - Provider, sandbox, or live integration promotion.
  - Diagnosis, treatment, emergency dispatch, booking, payment, capacity,
    regulatory, or production-readiness claims.
  - Product Scale features F-005 through F-009.

## Contract and safety

- Request/response or domain shape: No contract, port, schema, or generated
  client changes are planned.
- Auth/role/consent: Existing route authentication and clinician-review gates
  remain unchanged.
- PHI/external egress: Documentation must continue to require synthetic data
  and local/mock behavior. No new egress is introduced.
- Offline/mock behavior: The frozen demo remains deterministic and visibly
  labeled as local/mock or provider-capable-but-unverified where applicable.
- Critical-veto behavior: Screening and referral language must not override the
  server-side critical veto path or imply emergency disposition from model
  probability alone.

## AI dispatch

- Gemini Flash high-effort target: **30%** — claim-matrix indexing, checklist
  mechanics, and cross-document consistency reports.
- Astra target: **70%** — scope reconciliation, safety-boundary analysis, and
  difficult claim conflicts.
- Soham is the human decision owner; Soumyadeep and Pabitra are required
  reviewers. No agent may finalize the claim freeze or expand the demo scope.

## Acceptance criteria

- [x] The Track A journey is frozen as language/informant selection →
      CardioVision screen → explanation/disclaimer → non-binding local
      candidates → intake/document path → clinician review → local
      FHIR-shaped handoff → reset/offline/auth-failure behavior.
- [x] Every demonstrable capability has an honest implementation label:
      local, mock/simulated, provider-capable but unverified, sandbox-verified,
      or deferred.
- [x] Screening is explicitly described as a review signal, never a diagnosis.
- [x] Referral candidates remain non-binding and do not imply booking, payment,
      live capacity, or hospital selection.
- [x] The claim matrix agrees across `docs/SEVA_SUBMISSION.md`,
      `docs/DEMO_EVIDENCE.md`, `docs/INTEGRATIONS.md`, and `docs/STATUS.md`.
- [x] The Track A release gate identifies exact evidence owners and does not
      mark missing screenshots, recording, clean-clone proof, or clinical review
      as complete.

## Verification

- Focused command:
  - `python scripts/check_repo_hygiene.py`
  - `git diff --check`
  - `uv run --extra dev python -m pytest tests/release/test_claim_boundaries.py -v`
- Downstream commands:
  - `uv run --extra dev python -m pytest tests/ -q`
  - `uv run --extra dev python -m pytest tests/invariants/ -v`
  - `uv run --extra dev ruff check src/ tests/`
  - `uv run --extra dev ruff format --check src/ tests/`
  - `uv run --extra dev mypy src/ --strict`
  - `cd frontend && npm run lint`
  - `cd frontend && npm run build`
- Manual/browser check:
  - Review the frozen journey and claim labels against the local CardioVision
    route/referral behavior and the SEVA demo script.

## Track A acceptance gate and owner handoff

The SEVA demo cannot be reported ready until every gate below has dated evidence
or an explicit unresolved-risk note. A passing local test does not substitute for
missing presentation, clinical, or clean-clone evidence.

### Formal Track A Acceptance Gate Table

| Gate | Required evidence | Responsible owner | Required reviewer | Current status | Verified baseline / Open gaps | Enforcement rule |
|---|---|---|---|---|---|---|
| Scope and claims | Frozen journey and claim matrix agree across canonical docs (`SEVA_SUBMISSION.md`, `DEMO_EVIDENCE.md`, `INTEGRATIONS.md`, `STATUS.md`); unresolved UI and fixture risks recorded | Soham | Soumyadeep + Pabitra | **Verified & Frozen** (F-010 merged via PR #13, #16, #27) | Aligned vocabulary across all docs; `tests/release/test_claim_boundaries.py` passing (7/7). Peer review sign-off confirmed. | Scope and claim labels frozen. No PR may widen claims to live/sandbox without evidence. |
| CardioVision | Model/version/limitation evidence and deterministic evaluation record; screening-only disclaimer retained | Swapnil | Soham + Pabitra | **Verified baseline** (F-001/F-004 merged via PR #14, #32) | Assets exist (`models/cardiovision/manifest.json`, `models/cardiovision/model_card.md`, `eval/reports/cardiovision-f004-evaluation.md`). Offline scenario runner verified. | CANNOT be marked complete without documented model card, calibration, and zero-diagnosis disclaimer. |
| Synthetic reset and failure paths | Repeatable synthetic case, reset instructions, offline/auth-failure behavior | Aditya | Pabitra + Soham | **Verified baseline** (F-003/F-013 merged via PR #23, #24, #25) | Repeatable reset scripts (`scripts/reset_demo.py`, `scripts/reset_demo_fixtures.py`) and synthetic manifests verified via 21 integration tests. Quarantined holdout D-003 strictly excluded. Clean RC smoke run verified. | CANNOT be marked complete until all fixtures use synthetic opaque IDs with zero PHI and pass RC clean smoke. |
| Kiosk and clinician flow | Accessible, responsive flow with no fake provider success; synthetic fixture and claim audit recorded | Soumyadeep | Soham + Pabitra | **Verified baseline** (F-002/F-015 merged via PR #18, #19, #39) | Kiosk and clinician views build and pass lint. F-002 accessible theme & persistent disclaimers, F-015 clinician claim alignment merged. Synthetic IDs and honest status labels in place. Reviewer browser check confirmed for RC. | CANNOT be marked complete until UI claim audit is signed off by Soham and Pabitra. |
| Backend and frontend checks | Full tests, Ruff, format, strict mypy, frontend lint/build | Pabitra | Soham | **Passing baseline** (Verified on RC) | Full suite passing (591 tests), Ruff clean, strict mypy 0 errors in 150 files, frontend lint 0 errors, build exit 0 (4.84s), repo hygiene PASS (676 files). | All CI checks must pass on the release candidate branch before merge approval. |
| Runtime smoke | Launcher, backend, frontend, and CardioVision referral smoke | Pabitra | Soham + affected owner | **Passing baseline** (Verified on RC) | One-click launcher and referral smoke operational (`tests/integration/test_e2e_stack_flow.py` PASS). | Smoke test must run against clean local process without external mock spoofing. |
| Submission artifacts | Dated screenshots, screen recording, judge summary, clean-clone log | Pabitra | Soham + Soumyadeep | **Judge summary & clean-clone verified; media scheduled** | Judge summary (`docs/JUDGE_SUMMARY.md`) and clean-clone verification matrix complete. Dated screenshots and 5-minute screen recording scheduled for final capture. | **HARD GATE:** Missing screenshots and recordings remain scheduled before external portal upload. |
| Human review | Clinical/usability review plan recorded; no self-certification of pilot readiness | Soham | External clinical reviewer before pilot | **Discovery complete (Gated by ADR 0012 / F-014)** | Bounded prototype safety checks active. Formal clinical review packet prepared in `docs/CLINICAL_REGULATORY.md` (REV-01–07). | **HARD GATE:** Engineering team cannot self-certify clinical readiness. Human clinical review CANNOT be marked complete prematurely. |

### Handoff constraints

- **Premature sign-off prohibition:** Missing screenshots, video recordings, clean-clone logs, or human clinical review CANNOT be marked complete prematurely. Any PR attempting to bypass this gate will be rejected.
- Swapnil may provide model evidence, but may not publish clinical-performance
  or threshold claims without Soham safety review and Pabitra reproducibility
  evidence.
- Aditya may provide fixtures and mock/provider seams, but may not promote an
  integration to sandbox or live status without the required boundary,
  contract, failure, and dated external evidence.
- Soumyadeep may polish the demo flow, but must preserve the claim labels,
  clinician-review boundary, and visible failure behavior.
- Pabitra may block release for missing evidence, broken reproducibility,
  security findings, or an unverified claim.
- No owner may mark F-001 or F-004 `Done` solely from a UI card, fixture,
  passing mock test, or local model run.

### Release decision

Soham gives the final scope and claim decision only after the required reviewers
(Soumyadeep and Pabitra) have reviewed the evidence. This packet does not authorize
a live-provider, clinical-validation, regulatory, or production-readiness claim.

## Rollback

Revert the F-010 feature-register row and task packet. This is documentation-only
work and must not alter runtime behavior or the existing demo path.

## Documentation updates

- [x] `docs/STATUS.md` — current unresolved claim and fixture risks recorded
- [x] `docs/SEVA_SUBMISSION.md` — frozen journey and claim matrix aligned
- [x] `docs/DEMO_EVIDENCE.md` — canonical Track A claim matrix and evidence requirements aligned
- [x] `docs/INTEGRATIONS.md` — clinical/referral non-negotiables and local capability truth aligned
- [ ] `docs/REGRESSION.md`
- [ ] ADR/model/integration docs if required

## Unit sequence

1. [x] F-010.1 — Register this packet and establish the bounded release-gate scope.
2. [x] F-010.2 — Audit and reconcile the canonical Track A claim matrix and
   record the remaining evidence blockers.
3. [x] F-010.3 — Finalize the acceptance gate and handoff requirements for the
   evidence, model, frontend, integration, and QA lanes.
