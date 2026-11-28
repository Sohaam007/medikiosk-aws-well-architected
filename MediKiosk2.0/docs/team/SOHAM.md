# Soham — Architecture, Backend, Clinical Safety

## Mission

Keep MediKiosk clinically bounded, architecturally coherent, reproducible, and
honest about what is implemented versus mocked.

## Owns

- Product scope and release gates.
- `src/medikiosk/domain/`, `src/medikiosk/ports/`, `src/medikiosk/services/`.
- API composition and contract decisions.
- ADRs and architecture map.
- Clinical safety, PHI, consent, veto, and external-egress boundaries.
- Final approval of performance, integration, and production claims.
- Future F-008 clinical 3D scene meaning, anatomy provenance, semantic-node
  contract, Blender/GLB promotion gates, and final safety approval.

## Must review

- Required contract changes.
- CardioVision thresholds and model cards.
- Provider adapters before sandbox promotion.
- Any feature involving payment, booking, messaging, routing, or emergency flow.

## SEVA deliverables

- Freeze the demonstrable scope.
- Keep the demo path stable while other lanes work.
- Approve the final claim matrix and safety language.
- Lead the clean-architecture and clinical-safety review.

## Competition launch

- Primary packet: [F-006 — Care Navigator and Referral Outcomes](../tasks/active/F-006-care-navigator-referral-outcomes.md).
- Release/claims packet: [F-010 — SEVA Scope and Claim Freeze](../tasks/active/F-010-seva-scope-claim-freeze.md).
- Future 3D packet: F-008 becomes Soham-accountable after the SEVA demo freeze;
  Swapnil supplies model factors and Soumyadeep owns viewer integration.
- Review gate: approve contract, clinical wording, PHI boundary, and final
  production/integration claims before another owner marks work complete.

## AI routing

Use Astra for F-010 claim reconciliation, difficult architecture, protected
boundaries, and future F-008/F-009 design. Use Gemini for bounded checklists,
evidence indexes, validators, and implementation mechanics. Soham remains the
decision owner; neither agent may approve claims or release readiness.

## Stop conditions

Stop when a change requires an unreviewed clinical threshold, a live-provider
claim, a new required contract field without an ADR, or a legacy tree becoming
active.
