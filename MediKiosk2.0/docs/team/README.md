# MediKiosk 2.0 — Team Directory

Read `docs/TEAM_CAPACITY.md` for the operating model, parallel lanes, and
capacity limits. Read `docs/AI_WORK_ALLOCATION.md` before dispatching Gemini or
Astra. These pages define the default scope for each named owner.

| Person | Profile |
|---|---|
| Soham | [Architecture, Backend, Clinical Safety](SOHAM.md) |
| Soumyadeep | [Product Experience and Frontend](SOUMYADEEP.md) |
| Swapnil | [ML/AI and CardioVision](SWAPNIL.md) |
| Pabitra | [QA, Security Verification, Release Operations](PABITRA.md) |
| Aditya | [Integrations, Synthetic Data, Workflow Reliability](ADITYA.md) |

## Review pairing

- Soham ↔ Soumyadeep: cross-review API/UI and scope decisions.
- Swapnil → Soham: clinical/model boundary review.
- Aditya → Soham: integration/PHI boundary review.
- Pabitra → everyone: evidence, security, reproducibility, and release gates.

## Competition launch packets

Start from the packet, not from an unbounded chat request:

| Owner | First packet | Follow-on packet |
|---|---|---|
| Soham | [F-010](../tasks/active/F-010-seva-scope-claim-freeze.md) | [F-014](../tasks/active/F-014-readiness-review.md) after F-012; future F-008 3D ownership |
| Soumyadeep | [F-002](../tasks/active/F-002-landing-page-theme.md) | [F-015](../tasks/active/F-015-demo-claim-and-fixture-alignment.md) review; future viewer integration |
| Swapnil | [F-001](../tasks/active/F-001-cardiovision-handoff-evidence.md) | [F-004](../tasks/active/F-004-cardiovision-model-evidence.md) |
| Pabitra | [F-011](../tasks/active/F-011-seva-release-evidence.md) | Evidence review for F-001–F-004 and release blocking |
| Aditya | [F-003](../tasks/active/F-003-demo-reset-fixtures.md) | [F-013](../tasks/active/F-013-synthetic-evaluation-corpus.md) after F-012 |

The active packet board is `docs/tasks/active/README.md`. The five lanes may
work in parallel only when their write surfaces are isolated and the packet's
reviewer is named.

## Shared skill usage

Before starting, each member should use the skill that matches the work rather
than treating every request as a generic coding task. The exact routing table and
owner defaults are in [`docs/AI_ORCHESTRATION.md`](../AI_ORCHESTRATION.md).

- Use `graphify` for architecture/codebase questions when a graph exists.
- Use `project-feature` for bounded feature or documentation work.
- Use `project-debug`, `project-build`, `project-test`, `project-review`, or
  `project-refactor` for the corresponding task type.
- Use `project-handoff` when work spans sessions.
- Use `langchain` for LangChain source/API research; it does not authorize adding
  LangChain to MediKiosk or sending PHI to a provider.

### Agent model routing

- Gemini Flash high-effort performs most reversible implementation mechanics:
  fixtures, tests, UI states, manifests, generators, and evidence automation.
- Astra handles the smaller advanced slice: contracts, clinical safety,
  model-evidence methodology, protected-boundary debugging, and future 3D or
  assistant architecture.
- The planning target is 65% Gemini and 35% Astra across AI-assisted effort.
  This does not reduce human review or accountability.
- Every dispatch must use `Owner + F-###`; a name-only request is invalid.

Names are human ownership labels, not GitHub usernames. Add verified GitHub
handles to CODEOWNERS only after the team confirms them.
