# MediKiosk 2.0 — AI Work Allocation and Dispatch Policy

**Effective:** 2026-11-04
**Owner:** Soham for architecture, safety, and final claims
**Reviewers:** Soumyadeep for product experience; Pabitra for verification and release

## Purpose

This document is the canonical routing policy for assigning work between:

- **Gemini Flash high-effort** — fast, bounded implementation and evidence
  automation;
- **Astra** — advanced architecture, safety, modelling, 3D, and difficult
  debugging; and
- **the named human owners** — accountable for decisions, review, evidence, and
  merge approval.

The percentages below are planning budgets for AI-assisted effort. They are not
proof of feature completion, clinical quality, or human ownership. Human owners
remain accountable for 100% of the result.

## Allocation decision

### Overall AI-assisted effort target

| Work class | Gemini | Astra | Human owner responsibility |
|---|---:|---:|---|
| Frozen SEVA demo track | 75% | 25% | Claims, evidence, review, merge |
| Product-scale and high-risk track | 50% | 50% | Safety, model, 3D, and external-review decisions |
| Combined planning target | **65%** | **35%** | **100% accountability** |

The combined target keeps most routine coding with Gemini while reserving Astra
for the small number of changes where a wrong decision could create clinical,
privacy, provider, model, or architectural risk.

### Packet-level effort budgets

These are target splits for agent effort inside each packet, not a promise that
an agent will author a particular number of lines.

| Packet | Gemini | Astra | Human owner and hard boundary |
|---|---:|---:|---|
| F-010 scope/claim freeze | 30% | 70% | Soham decides claims and safety |
| F-001 CardioVision handoff | 60% | 40% | Swapnil runs compute; Soham approves wording |
| F-002 UI/theme | 80% | 20% | Soumyadeep owns product and accessibility decisions |
| F-003 reset/fixtures | 85% | 15% | Aditya owns synthetic-data and mock boundaries |
| F-004 model evidence | 55% | 45% | Swapnil interprets evidence; no unsupported claims |
| F-011 release evidence | 75% | 25% | Pabitra independently blocks release when needed |
| F-012 research handoff | 35% | 65% | Soham owns evidence boundaries |
| F-013 synthetic corpus | 85% | 15% | Aditya owns provenance; no source-shaped health data |
| F-014 readiness review | 25% | 75% | Qualified external reviewers remain required |
| F-015 demo alignment | 80% | 20% | Soumyadeep owns presentation; F-015 code is already in PR #9 |
| F-008 future 3D/GLB | 45% | 55% | Soham owns clinical asset meaning and promotion |
| F-009 future assistant | 35% | 65% | Soham owns safety, schema, consent, and egress |

### Planned implementation volume by human lane

This second budget describes expected AI-generated code/output volume, not task
difficulty or decision ownership. It is intentionally weighted toward the three
implementation lanes while Soham and Soumyadeep retain the hardest product and
safety decisions.

| Human lane | Target share of implementation volume | Main output |
|---|---:|---|
| Aditya | 30% | Fixtures, reset, generators, mock/provider failure seams |
| Swapnil | 30% | Evaluation tooling, model evidence, compute-backed reports |
| Pabitra | 15% | Tests, CI, release evidence, reproducibility tooling |
| Soumyadeep | 15% | Frontend components, states, accessibility, future viewer |
| Soham | 10% | Advanced contracts, safety decisions, 3D pipeline tooling |

The volume target must never be used to pressure an owner into delegating a
protected decision. A small Soham change can carry more risk than a large fixture
change and still require Astra and human review.

## Human ownership model

AI agents implement work; they do not replace the human owner named in a task
packet.

| Human | Current packets | Gemini contribution | Astra contribution | Human decision that cannot be delegated |
|---|---|---|---|---|
| Soham | F-010; later F-014, F-008, F-009 | Evidence indexes, checklists, mechanical documentation | Contracts, safety analysis, 3D pipeline, difficult architecture | Clinical claims, thresholds, veto, consent, PHI, final claims |
| Soumyadeep | F-002; F-015 review | Components, styles, UI states, accessibility scaffolding | Cross-contract UI failures and difficult state design | Product interaction, visual hierarchy, demo narrative |
| Swapnil | F-001 → F-004 | Evaluation plumbing, manifests, test scaffolding, reports | Methodology and reproducibility review | Model execution, metric interpretation, limitations, rollback |
| Aditya | F-003 → F-013 | Reset scripts, fixtures, generators, checksum tests | Escalated adapter and boundary decisions | Synthetic provenance and mock/provider truth |
| Pabitra | F-011 | CI helpers, test matrices, evidence collectors | Difficult verification failures | Independent security, reproducibility, release decision |

### 3D ownership decision

The existing roadmap's single Swapnil-owned 3D row is replaced by a split
accountability model when F-008 receives its implementation packet:

- **Soham:** clinical visual brief, allowed claims, anatomy provenance, licenses,
  semantic-node contract, export/promotion gates, and final safety approval.
- **Swapnil:** validated CardioVision explanation factors and review that an
  overlay does not imply unsupported causality.
- **Soumyadeep:** viewer hierarchy, interaction, accessibility, reduced motion,
  low-power fallback, and patient comprehension.
- **Pabitra:** manifest, checksum, performance, browser, accessibility, and
  reproducibility evidence.
- **Gemini:** bounded Blender scripts, validators, manifests, and test plumbing.
- **Astra:** typed explanation contract, difficult Blender pipeline decisions,
  and advanced review.

Soham is accountable for what the 3D scene is allowed to mean; he is not
required to perform every mesh-editing or tooling task personally. The first
scene is Tier 2 illustrative screening with a Tier 1 educational anatomy base.
Patient-specific anatomy and diagnostic visual claims remain out of scope.

## Gemini dispatch rules

Gemini may receive a task only when the human owner has supplied a bounded
packet, allowed paths, dependencies, and focused checks.

### Good Gemini tasks

- deterministic synthetic fixture and reset implementation;
- fixed-seed corpus generators and checksum tests;
- unit/integration test scaffolding;
- frontend components, labels, loading/error/offline states, and styles;
- evidence-table and report serialization;
- CI, release-check, and manifest automation;
- mock adapters and timeout/failure fixtures after the port is approved;
- Blender export validators and GLB manifest tooling after claims are approved;
- structured-output schema tests for the bounded assistant.

### Gemini must stop instead of guessing when a task involves

- a new required contract field, port, dependency, or provider;
- clinical thresholds, veto, consent, retention, authorization, or safety wording;
- PHI, raw model payloads, credentials, patient images, or external egress;
- model promotion, calibration, subgroup, threshold, or clinical-performance claims;
- selection of anatomy, licenses, highlight targets, or clinical 3D meaning;
- live, sandbox, delivery, uptime, capacity, interoperability, or production claims;
- merging, marking a packet Done, or overriding a human review decision.

## Astra dispatch rules

Astra is used for the advanced slice, not for routine formatting or repetitive
boilerplate.

### Good Astra tasks

- freeze or reconcile cross-document claims and acceptance boundaries;
- inspect contract callers and design a port or ADR before implementation;
- resolve difficult backend/frontend contract drift;
- design model-evaluation methodology and limitation reporting;
- design the typed explanation contract and safe 3D scene registry;
- write or repair deterministic Blender build/export pipelines;
- diagnose cross-module failures after Gemini has produced a focused patch;
- review PHI-egress, provider-boundary, veto, consent, and rollback behavior;
- prepare evidence traceability for qualified external review.

### Astra must not finalize without the human owner

- clinical or regulatory approval;
- clinical validation or model-performance claims;
- live-provider or sandbox promotion;
- 3D clinical asset approval;
- pilot readiness, release approval, or merge approval.

## Required dispatch format

Every agent request must contain all of the following:

```text
Owner: <one named human>
Packet: F-###
Model tier: Gemini Flash high-effort | Astra
Reviewer: <named reviewer(s)>
Allowed paths: <exact paths from the packet>
Task slice: <one bounded outcome>
Dependencies: <packets or approvals already complete>
Forbidden: <clinical, PHI, provider, model, legacy, or generated-file limits>
Checks: <exact focused commands>
Handoff: changed files, commands/results, risks, and next step
```

Do not dispatch by a person's name alone. Do not give two agents write access
to the same file at the same time. Do not send raw patient data or secrets to
any agent.

## Execution sequence

### Wave 0 — freeze and review

1. Human review and merge PR #8, then review the stacked PR #9.
2. Soham completes F-010 claim freeze.
3. Pabitra scaffolds F-011 evidence tables and release checks.
4. Soumyadeep reviews F-015; agents must not recreate its existing PR #9 patch.

### Wave 1 — demo implementation

Run these isolated packets in parallel after F-010:

- Swapnil: F-001;
- Aditya: F-003;
- Soumyadeep: F-002;
- Pabitra: F-011 scaffolding.

F-015 follows F-003 fixture review where shared demo data is involved.

### Wave 2 — evidence and release

1. Accept the F-012 research handoff.
2. Aditya runs F-013.
3. Swapnil runs F-004 after stable F-001 outputs and preferably F-013.
4. Pabitra completes F-011 after F-001–F-004 and F-015 stabilize.
5. Soham prepares F-014, but external review remains a real gate.

### Wave 3 — product scale

After the demo gate, create separate bounded packets for F-008 and F-009.
Implement the typed explanation contract, deterministic mocks, and static
fallback before Blender or assistant integration. Do not run F-008 and F-009
as one unbounded AI project.

## Evidence and escalation

Every agent handoff must record exact commands and results. A passing test is
not evidence of clinical validation or provider connectivity. Escalate to Astra
and the human owner when a task crosses a protected boundary; do not silently
increase the packet scope.

The canonical project checks remain those in `docs/TESTS.md`. Agents must use
task branches and pull requests. Agents do not merge, publish claims, or mark
clinical, regulatory, provider, or production readiness complete.
