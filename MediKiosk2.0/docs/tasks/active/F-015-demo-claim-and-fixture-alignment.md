# F-015 — Demo Claim and Fixture Alignment

## Identity

- Feature: Demo claim and fixture alignment
- Phase: Track A corrective hardening before screenshots or public demo
- Owner: Soumyadeep
- Reviewers: Soham and Pabitra
- Supporting owner: Aditya for synthetic fixture/reset coordination
- Branch: `fix/f015-demo-claim-alignment`
- Depends on: F-010 claim freeze and F-003 fixture review

## User outcome

Clinicians, judges, and patients see the active prototype's integrations and
demo records labeled exactly as implemented: local, mock, or provider-capable but
unverified. No fixture-style production claim or raw identifier can be mistaken
for live healthcare connectivity.

## Current evidence

- Active view: `frontend/src/views/ClinicianQueueView.tsx`.
- Canonical integration truth: `docs/INTEGRATIONS.md`.
- Submission claim matrix: `docs/SEVA_SUBMISSION.md` and `docs/DEMO_EVIDENCE.md`.
- Source-shaped demo risk: `eval/corpora/SOURCES.md` and F-003.
- Relevant checks: frontend lint/build, manual clinician-console smoke, and
  repository hygiene.

## Scope

- Allowed paths:
  - `frontend/` UI labels, states, and demo-safe fixture consumption
  - `docs/DEMO_EVIDENCE.md`, only for evidence instructions affected by the UI
  - this packet
- Forbidden paths:
  - live provider wiring, new API contracts, credentials, external calls, and
    production connectivity claims;
  - raw or source-derived health data;
  - backend, model thresholds, generated client, and legacy runtime trees;
  - changing a mock into a provider or silently removing a safety boundary.
- Explicitly out of scope:
  - proving ABDM, PM-JAY, WhatsApp, EHR, FHIR, or hospital connectivity;
  - adding real health-network credentials or a live health probe;
  - clinical validation, regulatory approval, and new product capabilities.

## Contract and safety

- The integration tab must use the vocabulary from `docs/INTEGRATIONS.md` and
  `docs/DEMO_EVIDENCE.md`.
- Hard-coded production gateway names, SLA/uptime claims, latency claims, and
  “all bridges online” language must be removed or clearly labeled as a local
  demo fixture; preferred behavior is to show local/mock/unverified status.
- e-Rx, ABHA, PM-JAY, EHR, and FHIR-shaped actions must visibly state their local
  or simulated boundary and must not imply delivery, booking, eligibility, or
  destination acceptance.
- Screenshots and fallback data use opaque synthetic IDs only. F-003 owns the
  reset/fixture manifest; F-015 owns safe presentation of those fixtures.

## AI dispatch

- Gemini Flash high-effort target: **80%** — UI labels, states, fixture-safe
  presentation, and focused frontend checks if a new patch is required.
- Astra target: **20%** — claim escalation or cross-contract review only.
- Soumyadeep remains the human owner with Soham and Pabitra as reviewers.
- The implementation is already present in PR #9; agents must review and verify
  it instead of recreating or broadening the patch.

## Acceptance criteria

- [x] The integration summary and every card display an honest local/mock/
      provider-capable-but-unverified label.
- [x] No active demo view claims national or hospital bridges are online, gives a
      production gateway name, or presents fabricated SLA/latency as live proof.
- [x] e-Rx and integration actions have clear simulated/offline behavior and
      cannot look like external delivery success.
- [x] Clinician-console demo records contain no raw names, phone numbers,
      Aadhaar/ABHA identifiers, or source-derived health payloads.
- [x] The claim matrix and UI wording agree after the change.
- [x] Screenshots can be captured using synthetic fixtures without creating a
      new external-egress path.

## Verification

- Focused commands: `cd frontend && npm run lint` and `npm run build`.
- Downstream commands: `python scripts/check_repo_hygiene.py` and `git diff --check`.
- Manual check: open the clinician integration tab, inspect each status/action,
  toggle and failure state, and confirm no screen implies live delivery.

## Rollback

Revert the presentation changes independently while retaining the canonical
local/mock claim labels. Do not restore unsupported live-provider wording to make
the demo appear more complete.

## Documentation updates

- [x] `docs/DEMO_EVIDENCE.md`
- [ ] `docs/STATUS.md`, only for verified evidence-state changes
- [ ] `docs/INTEGRATIONS.md`, only if implementation truth changes
- [ ] `docs/REGRESSION.md`, if a new frontend regression check is added
