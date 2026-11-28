# Active Feature Task Packets

This directory contains the bounded task packets for work that is currently
ready, in progress, or under review.

Create each packet from:

```text
docs/templates/FEATURE.md
```

Use the naming form:

```text
<feature-id>-<short-slug>.md
```

Examples:

```text
F-002-landing-page-theme.md
F-003-demo-reset-fixtures.md
```

The packet is the work contract for the agent. It must name one human owner and
one reviewer, define allowed and forbidden paths, state the user outcome, list
acceptance criteria, and record exact verification commands.

Update the matching row in `docs/FEATURES.md` in the same PR. Do not use
historical material outside the repository as an active backlog.

## Team launch board

These packets are the bounded starting points for the competition work window.
Each owner should work only inside the packet's allowed paths and record exact
verification evidence before handing off to the named reviewer.

| Packet | Owner | Reviewer | Depends on | First useful outcome |
|---|---|---|---|---|
| [F-010](F-010-seva-scope-claim-freeze.md) | Soham | Soumyadeep + Pabitra | None | Frozen claims and Track A acceptance gate |
| [F-001](F-001-cardiovision-handoff-evidence.md) | Swapnil | Soham + Pabitra | F-010 claim boundary | Reproducible CardioVision handoff evidence |
| [F-002](F-002-landing-page-theme.md) | Soumyadeep | Soham | F-010 claim boundary | Accessible kiosk/clinician visual system and demo polish |
| [F-003](F-003-demo-reset-fixtures.md) | Aditya | Pabitra + Soham | F-010 claim boundary | Resettable synthetic demo and visible failure fixtures |
| [F-004](F-004-cardiovision-model-evidence.md) | Swapnil | Soham + Pabitra | F-001 model outputs | Model card, manifest, limitations, and offline evaluation record |
| [F-006](F-006-care-navigator-referral-outcomes.md) | Soham | Soumyadeep + Pabitra | F-010 scope freeze | Local audited referral workflow status API |
| [F-011](F-011-seva-release-evidence.md) | Pabitra | Soham + affected owner | F-001–F-004 stabilization | Clean-clone, smoke, regression, and submission evidence |
| [F-012](F-012-research-provenance-and-validation-evidence.md) | Soham | Swapnil + Pabitra | F-010 claim boundary | Review-ready source register, literature review, clinical-evaluation plan, and 3D/LangChain research notes |
| [F-013](F-013-synthetic-evaluation-corpus.md) | Aditya | Swapnil + Pabitra | F-012 research handoff | Seeded synthetic evaluation corpus and provenance manifest |
| [F-014](F-014-readiness-review.md) | Soham | Pabitra + qualified external reviewers | F-012 research handoff | Clinical, regulatory, privacy, and usability review packet |
| [F-015](F-015-demo-claim-and-fixture-alignment.md) | Soumyadeep | Soham + Pabitra | F-010 claim freeze + F-003 fixture review | Honest integration labels and demo-safe clinician-console fixtures |
| [F-017](F-017-blender-3d-anatomy-pipeline.md) | Soham | Swapnil + Soumyadeep + Pabitra | F-008 + F-016 | Deterministic Blender 3D clinical anatomy pipeline, GLB export & asset manifest validation |

### Cross-lane rules

- F-010 defines the frozen Track A claims; no lane may widen them silently.
- F-001 and F-004 may not publish clinical-performance claims without Soham
  safety review and Pabitra reproducibility evidence.
- F-002 must consume generated API types and must not create handwritten API
  contracts.
- F-003 fixtures are synthetic only and must make provider boundaries visible.
- F-006 is Product Scale work and must not destabilize the frozen Track A path.
- F-011 is the release gate; a passing local test is not enough when screenshots,
  clean-clone proof, or human review evidence is missing.
- F-012 records evidence and gaps; it does not authorize clinical validation,
  regulatory approval, a LangChain runtime dependency, or a 3D release.
- F-013 must remain synthetic and offline; it does not repair the unresolved
  provenance of `demo_holdout_raw.json`.
- F-014 prepares external review; an internal document cannot self-certify pilot
  readiness or regulatory classification.
- F-015 must close before screenshots or recordings if the active UI contains
  unsupported live-provider, uptime, latency, or identifier claims.

## AI dispatch for the active board

The canonical model-tier policy is `docs/AI_WORK_ALLOCATION.md`. Use the
following routing when launching agents:

| Packet | Gemini Flash high-effort slice | Astra slice | Human gate |
|---|---|---|---|
| F-010 | Claim-matrix indexing and checklist mechanics | Scope, safety, and final-claim reconciliation | Soham |
| F-001 | Test/evidence scaffolding and manifest plumbing | Evaluation-boundary review | Swapnil + Soham |
| F-002 | Components, styles, UI states, a11y scaffolding | Cross-contract UI debugging only | Soumyadeep |
| F-003 | Reset scripts, synthetic fixtures, failure tests | Boundary escalation only | Aditya |
| F-004 | Evaluation harness and report serialization | Methodology and limitation review | Swapnil |
| F-011 | CI/evidence automation and report collection | Difficult verification diagnosis | Pabitra |
| F-012 | Cross-reference and evidence-index mechanics | Provenance and claim-boundary reasoning | Soham |
| F-013 | Seeded generators, schema tests, checksums | Provenance-risk escalation only | Aditya |
| F-014 | Review templates and evidence indexing | Decision-impact and readiness traceability | Soham + external reviewers |
| F-015 | UI labels/states only if a new patch is required | Claim escalation only | Soumyadeep |
| F-017 | Pipeline scripts, asset validator, schema tests, hygiene plumbing | Anatomy semantics, clinical disclaimer & export boundary | Soham |

F-015 already has an implementation in PR #9; agents must review and verify it
instead of recreating the patch. F-008 and F-009 are proposed Track B work and
must receive separate packets after the SEVA demo freeze. F-008 will be
Soham-accountable for clinical 3D meaning and the Blender/GLB pipeline, with
Swapnil on model factors, Soumyadeep on the viewer, and Pabitra on evidence.

Every dispatch must name one human owner, one packet ID, the exact task slice,
allowed paths, dependencies, forbidden boundaries, focused checks, and the
handoff format. Do not dispatch by name alone or give two agents the same write
surface.
