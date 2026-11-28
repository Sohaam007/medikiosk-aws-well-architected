# F-014 — Clinical, Regulatory, Privacy, and Usability Readiness Review

## Identity

- Feature: Clinical, regulatory, privacy, and usability readiness review
- Phase: Track B foundation before any pilot discussion
- Owner: Soham
- Reviewers: Pabitra and qualified external clinical/regulatory/privacy reviewers
- Supporting owners: Soumyadeep, Swapnil, and Aditya
- Branch: `docs/f014-readiness-review`
- Depends on: F-012 research handoff

## User outcome

The team has a reviewable readiness packet that an appropriately qualified
external reviewer can use to assess intended use, workflow impact, data
boundaries, usability, and pilot prerequisites without the repository claiming
approval or clinical validation.

## Current evidence

- Readiness plan: `docs/CLINICAL_REGULATORY.md`.
- Clinical evidence plan: `docs/research/clinical-validation-plan.md`.
- Product and AI boundaries: `docs/CONTEXT.md`, `docs/MODEL_GOVERNANCE.md`, and
  `docs/3D_AND_ASSISTANT_ARCHITECTURE.md`.
- Integration truth and gaps: `docs/INTEGRATIONS.md` and `docs/UNVERIFIED.md`.
- Release evidence owner: F-011 and `docs/DEMO_EVIDENCE.md`.

## Scope

- Allowed paths:
  - `docs/CLINICAL_REGULATORY.md`
  - `docs/research/clinical-validation-plan.md`
  - `docs/research/README.md`
  - `docs/UNVERIFIED.md`
  - `docs/DEMO_EVIDENCE.md`, only for readiness-gate references
  - redacted review templates and evidence indexes
  - this packet
- Forbidden paths:
  - patient recruitment, real patient data, credentials, or external uploads;
  - clinical thresholds, runtime contracts, provider wiring, or new dependencies;
  - regulatory or clinical approval language without a named qualified reviewer;
  - pilot deployment or production claims.
- Explicitly out of scope:
  - self-certifying regulatory classification;
  - performing clinical validation inside the repository;
  - changing the frozen SEVA demo journey;
  - adding LangChain, Blender, or a provider integration.

## Contract and safety

- The packet must preserve the draft intended-use statement and label it as
  pending external approval.
- It must map screening output, clinician review, referral candidates, critical
  veto, consent, retention, purge, and escalation boundaries.
- It must name missing external owners, evidence, and stop conditions rather than
  filling gaps with internal assumptions.
- No PHI or external egress is introduced; review artifacts are redacted and
  synthetic-only.

## AI dispatch

- Gemini Flash high-effort target: **25%** — review templates, evidence indexes,
  question tables, and consistency checks.
- Astra target: **75%** — data-flow, decision-impact, unresolved-gate, and
  external-review traceability analysis.
- Soham remains the human owner. Pabitra and qualified external reviewers must
  review the packet; no agent may self-certify readiness, approval, or pilot use.

## Acceptance criteria

- [x] Draft intended use, target population, decision role, and prohibited claims
      are consolidated for external review.
- [x] A data-flow and decision-impact map identifies model, clinician, patient,
      informant, document, provider, and audit boundaries.
- [x] A clinical workflow/usability review protocol defines participants,
      synthetic or approved data, tasks, comprehension/safety measures, and
      remediation recording.
- [x] Privacy, consent, retention, purge, external-egress, and incident/rollback
      questions are prepared for qualified review.
- [x] A dated reviewer-request and decision log records what remains unanswered;
      no approval or pilot-readiness claim is marked complete internally.
- [x] `docs/CLINICAL_REGULATORY.md`, F-012, and `docs/UNVERIFIED.md` remain
      consistent.

## Verification

- Focused command: `python scripts/check_repo_hygiene.py` and `git diff --check`.
- Downstream commands: inspect every referenced evidence item and run the full
  project checks only if runtime files change.
- Manual check: an external reviewer can trace each proposed claim to evidence or
  an explicit open question, and every unresolved gate has an owner.

## Rollback

Remove incomplete review references and keep pilot/release readiness blocked.
Never replace an unanswered external review with stronger internal wording.

## Documentation updates

- [x] `docs/CLINICAL_REGULATORY.md`
- [x] `docs/UNVERIFIED.md`
- [x] `docs/research/README.md`
- [x] `docs/STATUS.md`
- [x] `docs/FEATURES.md`

## Completion and handoff — 2026-11-04

- Consolidated draft intended-use statement, adult target demographic, exclusion
  criteria, operator/reviewer definitions, and 5 strict prohibited claim categories
  in `docs/CLINICAL_REGULATORY.md`.
- Formulated the end-to-end data-flow diagram and component decision-impact matrix
  identifying intake, CardioVision, critical veto, referral matcher, summary/FHIR,
  and append-only audit boundaries.
- Established the pre-pilot clinical usability and workflow protocol with 5–8
  clinical participants across 6 simulated synthetic tasks, target metrics, and a
  safety remediation log.
- Drafted the DPDPA 2023 / NDHM data protection framework covering explicit consent,
  proxy informants, zero-PHI logging, and session purge retention.
- Created the dated external reviewer request and decision log (REV-01 through REV-07)
  documenting unanswered clinical, regulatory, and privacy questions. No regulatory
  clearance or clinical validation is marked complete internally.
- The readiness review packet is handed off to Pabitra and external qualified
  clinical/regulatory advisors for formal discovery evaluation.
