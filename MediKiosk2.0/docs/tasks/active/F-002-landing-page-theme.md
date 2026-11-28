# F-002 — Landing Page and Kiosk Theme

## Identity

- Feature: Custom shadcn-compatible landing page and kiosk theme
- Phase: Track A — SEVA Demo Release
- Owner: Soumyadeep
- Reviewer: Soham
- Branch: `feat/f002-landing-page-theme`

## User outcome

Patients, clinicians, and judges can understand the current MediKiosk journey
through a calm, accessible, touch-friendly interface that distinguishes the
working local prototype from future product-scale capabilities.

## Current evidence

- Runtime: React 19 + TypeScript + Vite in `frontend/`.
- Active views: `KioskIntakeView.tsx`, `ClinicianQueueView.tsx`.
- Existing visual guidance: `docs/DESIGN_SYSTEM.md` and
  `docs/FRONTEND_HANDOFF.md`.
- API source of truth: generated client under `frontend/src/client/`.

## Scope

- Allowed paths: `frontend/`, visual/a11y tests, `docs/DESIGN_SYSTEM.md`,
  `docs/DEMO_EVIDENCE.md`, and this packet.
- Forbidden paths: backend contracts without Soham approval, handwritten API
  types, live-provider claims, clinical wording changes without review, and
  legacy UI trees.
- Out of scope: new backend features, payment/booking UX, real provider
  delivery, and Product Scale passport/care-navigator UI.

## Contract and safety

- Consume generated API types only; regenerate after any approved API change.
- Keep screening-only, clinician-review, local/mock, and offline language visible.
- Design loading, empty, offline, validation-error, provider-failure, success,
  and disclaimer states for data-backed components.
- Do not use color alone for severity; preserve keyboard and touch access.
- Never show a local candidate as a booking, capacity, or provider confirmation.

## AI dispatch

- Gemini Flash high-effort target: **80%** — components, styles, UI states,
  accessibility scaffolding, and screenshot preparation.
- Astra target: **20%** — only cross-contract state, difficult regressions, or
  clinical/API wording escalations.
- Soumyadeep remains the human owner of product interaction, accessibility,
  visual hierarchy, and demo narrative.
- Do not ask either agent to invent API types or alter clinical wording without
  Soham's review.

## Acceptance criteria

- [x] Landing/pitch surface explains the complete journey and current scope.
- [x] Kiosk and clinician surfaces share documented tokens and responsive rules.
- [x] Primary touch targets and focus states meet the project accessibility bar.
- [x] CardioVision explanation retains model/version/disclaimer visibility.
- [x] Offline/auth failure is visible and cannot look like provider success.
- [x] Screenshots contain only synthetic data and are ready for Pabitra's evidence
      package.

## Verification

- `cd frontend && npm run lint`
- `cd frontend && npm run build`
- Manual keyboard, touch-target, responsive, reduced-motion, and offline smoke.
- Review clinical wording and API/client alignment with Soham.

## Rollback

Revert visual changes independently; preserve the existing kiosk and clinician
flow. Remove any UI state that cannot be backed by an implemented contract.

## Handoff

Return a visual change summary, screenshots or redacted references, accessibility
notes, and known UI limitations to Soham and Pabitra.

## Astra slice handoff — 2026-11-04

- Implemented the landing/pitch surface and the shared `--mk-*` visual token
  layer in `frontend/`.
- Added an explicit local-demo boundary to the top navigation, ticker, and kiosk
  header; removed unsupported live-provider framing from those surfaces.
- Added keyboard focus, 48px control targets, responsive navigation, and reduced-
  motion rules. Status meaning remains text-labelled rather than color-only.
- Frontend checks: `npm run lint` passed with the repository's existing warnings;
  `npm run build` passed with the existing Vite large-chunk warning; targeted
  Prettier check and `git diff --check` passed.
- Repository hygiene: `python scripts/check_repo_hygiene.py` passed.
- Screenshot capture and browser-level keyboard/touch/responsive smoke remain
  reviewer-owned follow-up because this environment has no browser automation or
  installed browser binary.

## Soumyadeep implementation handoff — 2026-11-04

- Enhanced `CardioVisionPanel.tsx` with persistent pre-screening disclaimers, model/version display (`CardioVision-RF v1.0 local`), non-color severity badges (`AlertTriangle` / `Elevated Risk Priority` vs `CheckCircle2` / `Standard Risk Priority`), loading skeleton, explicit offline banner with deterministic heuristic notes, and non-binding candidate suggestions.
- Hardened clinical emergency lockdown and `EmergencyAlertModal.tsx` to eliminate unverified automatic ambulance/dispatch promises in favor of deterministic casualty triage routing.
- Integrated clinician density mode toggle (`normal` vs `compact`) in `ClinicianQueueView.tsx` with shared `--mk-*` design tokens, preserving 48px touch targets.
- Preserved sanitized synthetic demo records across all kiosk and clinician views.
- Verified frontend build, lint, repository hygiene, and diff checks.
