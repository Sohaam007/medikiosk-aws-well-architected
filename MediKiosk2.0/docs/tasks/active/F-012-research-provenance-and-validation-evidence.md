# F-012 — Research, Provenance, and Validation Evidence

## Identity

- Feature: Research, provenance, and validation evidence pack
- Phase: Track B foundation with SEVA claim support
- Owner: Soham
- Reviewers: Swapnil and Pabitra
- Supporting owners: Aditya (data provenance), Soumyadeep (3D education/UX)
- Branch: `docs/research-provenance`
- Status: Review-ready as of 2026-11-03

## User outcome

Reviewers can distinguish published evidence, local artifact claims, engineering
hypotheses, and unresolved gaps before the team describes CardioVision, 3D
education, or LangChain-assisted behavior as validated.

## Scope

- Allowed paths:
  - `eval/corpora/SOURCES.md`
  - `docs/research/`
  - `docs/FEATURES.md`
  - `docs/STATUS.md`
  - `docs/UNVERIFIED.md`
  - `docs/tasks/active/README.md`
  - this packet
  - `README.md` and `.gitignore` for navigation and local-artifact hygiene
- Forbidden paths:
  - raw patient data, secrets, provider credentials, and unlicensed assets;
  - model thresholds, runtime contracts, generated clients, or provider wiring;
  - `backend/`, `core/`, `server/`, and `kiosk/`;
  - direct edits to the upstream LangChain repository.
- Out of scope:
  - clinical validation or regulatory classification;
  - a systematic review or meta-analysis;
  - adding LangChain to the MediKiosk dependency graph;
  - creating or shipping a Blender/GLB asset.

## Evidence boundary

- The source register records provenance and limitations; it does not validate
  the model.
- The literature note is a targeted scoping review, not a systematic review.
- The clinical document is a plan, not a clinical validation report.
- The 3D document supports an education hypothesis, not a diagnostic claim.
- The LangChain document is an adoption study, not a runtime integration.

## AI dispatch

- Gemini Flash high-effort target: **35%** — source-register mechanics,
  cross-reference checks, evidence indexes, and documentation formatting.
- Astra target: **65%** — provenance reasoning, validation-boundary analysis,
  3D/assistant separation, and difficult research synthesis.
- Soham remains the human owner; Swapnil and Pabitra perform the required
  review. No agent may turn this packet into clinical validation or a runtime
  dependency.

## Acceptance criteria

- [x] `eval/corpora/SOURCES.md` identifies the source dataset, local artifacts,
      checksums, source-derived holdout risk, and empty generator gap.
- [x] Literature sources have stable URLs/DOIs, access dates, findings, and
      project-specific implications.
- [x] Clinical evidence is separated into valid association, analytical
      validation, and clinical validation with explicit missing gates.
- [x] 3D evidence distinguishes education outcomes from clinical performance and
      records the 2D fallback requirement.
- [x] LangChain is available as a reference without adding an unreviewed runtime
      dependency or PHI-egress path.
- [x] Status and unverified-gap documents agree with the evidence pack.

## Verification

- `python scripts/check_repo_hygiene.py`
- `git diff --check`
- inspect all source URLs/DOIs and access dates;
- confirm no raw patient payloads, secrets, or generated build artifacts were
  added;
- run the existing backend/frontend checks only if runtime files change.

## Completion and handoff — 2026-11-03

- Reviewed the source register against the current UCI dataset page and the
  committed CardioVision artifacts. The checksums identify the reviewed local
  files; they do not prove clinical validity.
- Reviewed WHO AI-health guidance, IMDRF SaMD clinical-evaluation structure,
  FDA/IMDRF good-ML-practice guidance, TRIPOD+AI, the CardioVision source
  dataset, and the cited 3D education literature. The literature note remains a
  targeted scoping review.
- Reviewed the configured LangChain reference, its current Python documentation,
  and the upstream repository guidance. The result is a reference-only
  adoption recommendation; no MediKiosk dependency or provider call was added.
- Confirmed that both evaluation-corpus generator modules are empty placeholders
  and that `demo_holdout_raw.json` remains source-shaped health data with
  unresolved import and permission lineage.

The research packet is ready for Swapnil and Pabitra review. The unresolved
evidence is intentionally handed to F-004 and the new F-013/F-014 packets; it
must not be converted into a clinical, regulatory, production, or live-provider
claim.

## Rollback

Revert the research packet and documents. Keep the existing claim boundaries and
mark the missing evidence gaps as unresolved; do not replace missing evidence
with a stronger product claim.

## Documentation owners

- Dataset provenance: `eval/corpora/SOURCES.md`.
- Research index and findings: `docs/research/`.
- Current health and blockers: `docs/STATUS.md`.
- Unverified promotion gaps: `docs/UNVERIFIED.md`.
- Feature/task index: `docs/FEATURES.md` and `docs/tasks/active/README.md`.
