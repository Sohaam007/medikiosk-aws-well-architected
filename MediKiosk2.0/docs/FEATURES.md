# MediKiosk 2.0 — Active Feature Register

**Role:** the small, current index of capabilities that the team is actively
building, verifying, reviewing, or intentionally deferring.

This is an index, not a replacement for task packets, architecture docs, tests,
or ADRs. A row may claim `Done` only when its implementation, evidence, and
required checks are recorded in the linked task packet or PR.

## Status vocabulary

```text
Proposed → Ready → In Progress → Review → Done
                         ↘ Blocked
Proposed/Ready/In Progress → Deferred
```

## Active register

| ID | Capability | Track | Owner | Required reviewer | Status | Task packet / evidence |
|---|---|---|---|---|---|---|
| F-010 | SEVA demo scope, claim, and acceptance freeze | SEVA demo | Soham | Soumyadeep + Pabitra | Done | `docs/tasks/active/F-010-seva-scope-claim-freeze.md`; PR #13, #16, #27 |
| F-001 | CardioVision screening to clinician handoff | SEVA demo | Swapnil | Soham + Pabitra | Done | `docs/tasks/active/F-001-cardiovision-handoff-evidence.md`; PR #14 |
| F-002 | Custom shadcn-compatible landing page and kiosk theme | SEVA demo | Soumyadeep | Soham | Done | `docs/tasks/active/F-002-landing-page-theme.md`; PR #19 |
| F-003 | Deterministic synthetic demo reset and failure fixtures | SEVA demo | Aditya | Pabitra + Soham | Done | `docs/tasks/active/F-003-demo-reset-fixtures.md`; PR #21, #23, #25 |
| F-004 | CardioVision model card, evaluation, and limitation evidence | SEVA demo | Swapnil | Soham + Pabitra | Done | `docs/tasks/active/F-004-cardiovision-model-evidence.md`; PR #32 |
| F-005 | Community screening campaign mode | Product scale | Aditya | Soham + Pabitra | Done | `docs/tasks/active/F-005-community-screening-campaign-mode.md`; PR #31, #39 |
| F-006 | Care navigator workspace and referral outcome tracking | Product scale | Soham | Soumyadeep + Pabitra | Done | `docs/tasks/active/F-006-care-navigator-referral-outcomes.md`; PR #4, #20 |
| F-007 | Medication-safety review and multilingual education library | Product scale | Soham | Swapnil + Pabitra | Done | `docs/tasks/active/F-007-medication-safety-education.md`; PR #30 |
| F-008 | 3D Anatomical Heart Viewer & Hemodynamic Simulator | Product scale | Soumyadeep | Soham + Pabitra | Done | `docs/tasks/active/F-008-3d-anatomical-heart-viewer.md`; PR #26, #39 |
| F-009 | Bounded multilingual AI intake and explanation assistant | Product scale | Soham | Swapnil + Soumyadeep + Pabitra | Done | `docs/tasks/active/F-009-bounded-multilingual-assistant.md`; PR #29 |
| F-011 | SEVA release evidence and clean-clone verification | SEVA demo | Pabitra | Soham + affected owner | Done | `docs/tasks/active/F-011-seva-release-evidence.md`; PR #33, #36 |
| F-012 | Research, provenance, and validation evidence pack | Product scale foundation | Soham | Swapnil + Pabitra | Done | `docs/tasks/active/F-012-research-provenance-and-validation-evidence.md`; PR #15 |
| F-013 | Synthetic evaluation corpus and provenance manifest | Product scale foundation | Aditya | Swapnil + Pabitra | Done | `docs/tasks/active/F-013-synthetic-evaluation-corpus.md`; PR #22, #24, #25 |
| F-014 | Clinical, regulatory, privacy, and usability readiness review | Product scale foundation | Soham | Pabitra + qualified external reviewers | Review | `docs/tasks/active/F-014-readiness-review.md`; PR #17 |
| F-015 | Demo claim and fixture alignment | SEVA demo corrective hardening | Soumyadeep | Soham + Pabitra | Done | `docs/tasks/active/F-015-demo-claim-and-fixture-alignment.md`; PR #18 |
| F-016 | Multi-disease screening slots, calibrated registry & explanation overlays | Product scale | Soham + Swapnil | Soumyadeep + Pabitra | Done | `docs/tasks/active/F-016-multidisease-screening-slots.md`; PR #34, #39 |
| F-017 | Blender 3D clinical anatomy pipeline and asset generation | Product scale | Soham | Swapnil + Soumyadeep + Pabitra | Done | `docs/tasks/active/F-017-blender-3d-anatomy-pipeline.md`; PR #38 |
| F-018 | Interactive Body Map & MODEL-01 3D Torso Upgrade | Product scale | Soham + Swapnil | Soumyadeep + Pabitra | Done | `docs/tasks/active/F-018-interactive-body-map.md`; `docs/qa/final-report.md`; PR #42 |

## Rules for agents

1. Find or create the feature row before implementation.
2. Create a bounded packet from `docs/templates/FEATURE.md` under
   `docs/tasks/active/` before making a non-trivial change.
3. Put the human owner, reviewer, branch, allowed paths, acceptance criteria,
   verification commands, rollback, and documentation owner in that packet.
4. Update only the canonical documentation owner for facts that changed. Do not
   copy the same status into several documents.
5. Update the row's status and PR link in the same PR as the implementation.
6. Move completed packets to an explicitly tracked archive only when their
   acceptance evidence is complete; do not silently delete history.

## AI dispatch reference

Use `docs/AI_WORK_ALLOCATION.md` for the Gemini/Astra effort budget, packet-level
model routing, prompt contract, escalation rules, and the F-008 ownership split.
The feature owner remains accountable even when Gemini or Astra writes code.

## Definition of done

A feature is `Done` only when:

- the acceptance criteria are checked;
- focused and downstream checks have passed;
- generated artifacts are synchronized when applicable;
- security, PHI, consent, and external-egress boundaries were reviewed;
- the canonical docs were updated;
- the PR was approved and merged by a human owner;
- remaining limitations are recorded.
