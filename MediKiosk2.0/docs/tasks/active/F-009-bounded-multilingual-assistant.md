# F-009 — Bounded Multilingual AI Intake and Explanation Assistant

## Identity

- Feature: Bounded Multilingual AI Intake and Explanation Assistant
- Phase: Track B — Product Scale Foundation
- Owner: Soham
- Reviewers: Swapnil, Soumyadeep, Pabitra
- Branch: `feat/f009-bounded-multilingual-assistant`

## User outcome

Patients and clinicians can receive empathetic, culturally tailored, multilingual explanations of screening results and structured intake guidance across 8 Scheduled Indian Languages without an LLM acting as an unconstrained diagnostician, inventing anatomy, or bypassing clinician review.

## Current evidence

- Architectural specification: `docs/3D_AND_ASSISTANT_ARCHITECTURE.md` (lines 100-272)
- Governance: `docs/MODEL_GOVERNANCE.md`, `ADR 0013`
- Existing LLM Port & Adapter: `src/medikiosk/ports/llm.py`, `src/medikiosk/adapters/llm/gemini.py`
- CardioVision contracts: `src/medikiosk/domain/contracts/cardiovascular.py`
- 3D Viewer integration: `frontend/src/components/heart-viewer/`

## Scope

- Allowed paths:
  - `docs/tasks/active/F-009-bounded-multilingual-assistant.md`
  - `docs/FEATURES.md`
  - `src/medikiosk/domain/contracts/assistant.py`
  - `src/medikiosk/domain/contracts/__init__.py`
  - `src/medikiosk/ports/assistant.py`
  - `src/medikiosk/ports/__init__.py`
  - `src/medikiosk/services/assistant_service.py`
  - `src/medikiosk/api/schemas/assistant.py`
  - `src/medikiosk/api/routes/assistant.py`
  - `src/medikiosk/api/dependencies/container.py`
  - `src/medikiosk/api/app.py`
  - `docs/openapi.json`
  - `frontend/src/client/`
  - `frontend/src/components/assistant/CloudPrivacyConsentModal.tsx`
  - `frontend/src/components/assistant/index.ts`
  - `frontend/src/components/index.ts`
  - `tests/unit/domain/test_assistant_contracts.py`
  - `tests/unit/services/test_assistant_service.py`
  - `tests/e2e/test_assistant_routes.py`
- Forbidden paths:
  - Bypassing deterministic red-flags or critical safety vetoes.
  - Allowing the LLM to emit diagnoses, prescribe medications, or alter clinical thresholds.
  - Transmitting unconsented PHI (patient names, phone numbers, ABHA IDs) to external LLM providers.
  - Making live hospital booking or payment commitments.

## Contract and safety

- Request/response: Strongly-typed `TypedExplanation`, `ExplanationFactor`, `AssistantChatRequest`, `AssistantChatResponse`, `ExplanationGenerationRequest`, `ExplanationGenerationResponse`.
- Auth/role: Protected by `require_kiosk_or_clinician` dependency.
- PHI/external egress: Zero-PHI transmission. Only anonymous clinical signals and opaque IDs sent to LLM.
- Offline/mock behavior: Guaranteed deterministic fallback using local scene registry and multi-language template dictionaries (`LOCALIZED_FALLBACKS`) if the LLM is unavailable or offline.
- Anti-injection: Prepends strict anti-injection preamble; bounds max input tokens to 8192 and output to 4096.

## Acceptance criteria

- [x] Strongly-typed domain contracts (`TypedExplanation`, `ExplanationFactor`, etc.) defined in pure domain.
- [x] `AssistantPort` protocol defined in ports package.
- [x] `AssistantService` orchestrates CardioVision factor mapping to 3D scene IDs (`cardio.coronary-vessels`) and highlight targets (`LAD`, `LCX`, `RCA`).
- [x] Deterministic fallback functions reliably for all 8 Indian languages (en, hi, bn, ta, te, mr, gu, kn) when offline or in mock mode.
- [x] API routes `/api/assistant/chat` and `/api/assistant/explain` implemented, container-wired, and tested.
- [x] OpenAPI schema exported and TypeScript client generated cleanly.
- [x] Unit and E2E test suites pass with 100% assertions satisfied.
- [x] Strict mypy and ruff checks pass.
- [x] Patient cloud privacy consent UI (`CloudPrivacyConsentModal.tsx`) implemented with explicit consent choice, offline deterministic fallback choice, zero-PHI assurance, WCAG AAA accessibility, touch targets >= 48px, and complete coverage across 8 Indian languages (`en`, `hi`, `bn`, `ta`, `te`, `mr`, `gu`, `kn`).
- [x] Assistant component module exports configured via `frontend/src/components/assistant/index.ts` and `frontend/src/components/index.ts`.
- [x] Frontend passes strict TypeScript check (`tsc -b`), production build (`vite build`), and linting (`oxlint`).

## Verification

The following verification suite was executed and confirmed passing:

1. **Python Unit & E2E Tests**:
   - Command: `uv run --extra dev python -m pytest tests/unit/domain/test_assistant_contracts.py tests/unit/services/test_assistant_service.py tests/e2e/test_assistant_routes.py -q`
   - Result: `11 passed in 1.04s` (100% pass rate).
2. **Code Formatting & Linting**:
   - Command: `uv run --extra dev ruff check src/ tests/`
   - Result: `All checks passed!`
3. **Strict Static Type Checking**:
   - Command: `uv run --extra dev mypy src/ --strict`
   - Result: `Success: no issues found in 127 source files`
4. **Repository Hygiene**:
   - Command: `python scripts/check_repo_hygiene.py`
   - Result: `Repository hygiene: PASS (581 tracked files checked)`
5. **Frontend Build & TypeScript Verification**:
   - Command: `cd frontend && npm run build`
   - Result: `tsc -b && vite build` completed in 3.81s with 0 errors.
6. **Frontend Linting**:
   - Command: `cd frontend && npm run lint`
   - Result: `Finished in 451ms on 58 files with 0 errors`.

## Clinical Safety and Privacy Guardrails

- **Zero PHI Egress Guarantee**: No patient names, phone numbers, Aadhaar, ABHA identifiers, or raw media are ever transmitted to external LLM services. Only anonymous clinical signals (e.g. blood pressure, age bracket, chest pain category) and non-identifying health factors are sent.
- **Mandatory Patient Consent**: The `CloudPrivacyConsentModal` component enforces an explicit opt-in gate before routing queries to Google Gemini cloud LLM.
- **Local Deterministic Fallback**: If a patient chooses "Use Offline Mode (Local Deterministic Only)" or if cloud connectivity is disrupted, the system seamlessly falls back to local deterministic clinical scripts and localized templates without degradation of safety.
- **Non-Diagnostic Educational Boundaries**: All assistant replies and explanations strictly include mandatory screening disclaimers stating that insights are educational screening aids and require human clinician review.
- **Multilingual Equivalence**: Complete localized notice, assurance, and consent actions across 8 Scheduled Indian Languages (`en`, `hi`, `bn`, `ta`, `te`, `mr`, `gu`, `kn`).
