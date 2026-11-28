# ADR 0019: MediVoyage International Medical Tourism Surface and React Router Migration

> **Status:** Proposed
> **Date:** 2026-11-15
> **Author:** Soham (Architecture/Backend/Clinical Safety)
> **Reviewers:** Soumyadeep (Frontend/Product), Pabitra (QA/Security), Swapnil (AI/ML), Aditya (Integrations)

## Context

### 1. Problem Statement: Cross-Border Patient Journey Fragmentation
Patients seeking cross-border medical care (e.g., traveling to centers of excellence in India, Thailand, Turkey, Singapore, Malaysia, and Germany for complex interventions such as coronary artery bypass grafting [CABG], oncology therapies, joint replacements, and organ transplants) confront a severely fractured and hazardous healthcare corridor:

1. **Unregulated Discovery & Pre-Qualification Void:** Prospective international patients navigate opaque search engine advertising and non-clinical commercial brokers. There is no standardized, objective clinical screening or preliminary qualification before traveling thousands of miles, leading to misdiagnosed suitability, elevated flight risks, or wasted journeys.
2. **Privacy Vulnerability & Record Sprawl:** Sensitive medical scans (DICOM, CT, MRI), biopsy reports, and prescriptions are routinely transmitted across consumer messaging channels (e.g., WhatsApp) or unencrypted emails. This introduces catastrophic Protected Health Information (PHI) leakage, zero audit trails, and broken chain-of-custody across international boundaries.
3. **Pricing Opacity & Incommensurable Hospital Quotes:** Hospital packages and quotes vary wildly in categorization, line-item granularity, inclusions, hidden post-operative ICU fees, and fluctuating foreign exchange rates. Patients cannot reliably compare quotes across institutions or make informed financial plans.
4. **Post-Discharge Care Void:** Upon hospital discharge, cross-border patients return to their countries of residence with disconnected discharge paperwork, no structured teleconsultation or remote monitoring channels, no medication adherence tracking, and no standardized health record portability (e.g., FHIR R4).

### 2. MediKiosk 2.0 Architectural Baseline
MediKiosk 2.0 currently delivers an offline-first clinical intake and screening platform featuring a CardioVision XGBoost screening vertical slice. The architecture adheres strictly to Clean Architecture (`api → services → ports → domain`), maintains zero-PHI logging invariants, enforces deterministic clinical safety vetoes, preserves frozen contracts for `DoctorProfile` and `HospitalPackage`, and passes a 635-test verification suite.

The product evolution roadmap targets the expanded end-to-end patient journey:
```text
Screen → Intake → Explain → Route → Travel → Heal → Follow-up
```

To support this mission, **MediVoyage** must be introduced as an integrated, multi-tenant digital surface on top of the MediKiosk 2.0 backend and frontend runtime.

### 3. Frontend Routing Limitation
The current frontend (`frontend/src/App.tsx`) employs an in-memory view switch (`currentView = "kiosk" | "clinician"`). This single-page state approach prohibits:
- URL-driven navigation and deep-linking (e.g., sharing a direct link to a treatment or hospital profile).
- Browser history, back/forward button fidelity, and refresh persistence.
- Public search engine indexing (SEO) and OpenGraph meta-tag previews for marketing and discovery.
- Role-gated route guards separating public visitors, authenticated patients, authenticated hospital providers, and kiosk operators.
- Dynamic code splitting and lazy loading of portal sub-trees.

A disciplined migration to **React Router v6** is required that supports the full MediVoyage information architecture while strictly preserving the existing competition demo tracks (`/kiosk` and `/clinician`).

---

## Decision

We propose and authorize the implementation of the **MediVoyage International Medical Tourism Portal** as a modular extension of the MediKiosk 2.0 system, governed by the following architectural commitments:

### 1. Inward Architectural Dependencies & Contract Isolation
All new MediVoyage backend capabilities will strictly respect the dependency direction:
```text
api → services → ports → domain
adapters → ports and domain contracts
```

#### Dedicated Domain Submodule
Existing frozen contracts in `src/medikiosk/domain/contracts/` (`doctor.py`, `package.py`, `session_state.py`, `cardiovision.py`) **will not be mutated or widened** without independent ADRs. All MediVoyage domain models are isolated in a new dedicated directory:
`src/medikiosk/domain/contracts/medivoyage/`

The domain contracts possess zero dependencies on database engines, web frameworks (FastAPI), network clients, filesystem paths, or wall-clock calls:
- `patient_account.py`: Defines `PatientAccount`, `ConsentPreferences`, `EmergencyContact`.
- `medical_case.py`: Defines `MedicalCase`, `CaseStatus` (finite state machine with 19 deterministic states from `DRAFT` to `COMPLETED`), `CaseBrief`, `UrgencyLevel`, `BudgetRange`, `ConditionStructured`.
- `medical_record.py`: Defines `MedicalDocument`, `DocumentType` (10 clinical categories), `DocumentVaultMetadata`, `ConsentGrant`.
- `provider.py`: Defines `ProviderProfile`, `ProviderType` (`hospital`, `clinic`, `diagnostic_center`, `wellness_center`), `ProviderAccreditation` (`jci`, `nabh`, `nabl`, `iso_9001`, `himss`). MediVoyage providers reference core `DoctorProfile` and `HospitalPackage` instances through typed UUID references (`doctor_ids: list[UUID]`, `package_ids: list[UUID]`), decoupling lifecycle management.
- `quote.py`: Defines `ProviderQuote`, `QuoteStatus`, `QuoteLineItem` (categorized line items with dual-currency projections).
- `booking.py`: Defines `Booking`, `BookingStatus`, `TravelService` (airport transfer, visa assistance, accommodation, medical interpreter), `ChecklistItem`.
- `consultation.py`: Defines `Consultation`, `ConsultationMode` (`video`, `audio`, `chat`), `ConsultationStatus`.
- `review.py`: Defines `Review`, `RatingBreakdown` (treatment, communication, facilities, value).
- `messaging.py`: Defines `MessageThread`, `Message` (secure case-anchored communication).
- `catalogue.py`: Defines `Treatment`, `TreatmentCategory`, `Destination` (country healthcare infrastructure metadata).

#### Ports Layer
New interfaces defined under `src/medikiosk/ports/medivoyage/`:
- Repositories: `PatientAccountRepository`, `MedicalCaseRepository`, `ProviderProfileRepository`, `QuoteRepository`, `BookingRepository`, `ReviewRepository`, `MessagingRepository`, `TreatmentCatalogueRepository`, `DestinationRepository`.
- Capability Ports:
  - `MedicalRecordVaultPort`: Secure document persistence, consent evaluation, and digest verification.
  - `PaymentGatewayPort`: Idempotent multi-currency checkout, escrow hold, and simulated settlement.
  - `NotificationPort`: Transactional notifications (email, SMS, push, WhatsApp).
  - `CurrencyExchangePort`: Live and cached exchange rate calculations.

#### Services Layer
Domain orchestration housed in `src/medikiosk/services/medivoyage/`:
- `PatientAccountService`, `CaseLifecycleService`, `QualificationService`, `MatchingService`, `QuoteService`, `BookingService`, `ConsultationService`, `AftercareService`, `SearchService`, `NotificationService`.

#### API Routers
New modular routers in `src/medikiosk/api/routes/medivoyage/`:
- `public_routes.py`: Mounted at `/api/public` (unauthenticated discovery, rate-limited).
- `patient_routes.py`: Mounted at `/api/patient` (authenticated patient operations).
- `provider_routes.py`: Mounted at `/api/provider` (authenticated provider operations).

---

### 2. Trust Boundaries, External Egress, and Mock-First Auth Isolation

#### Zero-PHI Logging Invariant
Under no circumstances may patient full names, passport numbers, national identity identifiers (Aadhaar, ABHA), contact numbers, email addresses, medical scan contents, OCR texts, or raw LLM inference buffers be emitted to logging aggregators or console output. Logging is strictly limited to opaque UUID identifiers (`patient_id`, `case_id`, `document_id`) and structured operational metadata.

#### Multi-Role Authorization Matrix
We introduce a comprehensive `UserRole` enum within the auth domain:
- `patient`: Registered international patient.
- `provider_admin`: Hospital administrator managing institution profiles, rate cards, and clinical teams.
- `provider_doctor`: Attending specialist reviewing case briefs and delivering consultations.
- `provider_coordinator`: Hospital international patient desk officer.
- `medivoyage_coordinator`: Platform care navigator facilitating case triage.
- `medivoyage_admin`: System operations and compliance administrator.
- `clinician`: Existing MediKiosk triage clinician role (`ClinicianQueueView`).
- `kiosk`: Existing walk-in physical kiosk terminal session (`KioskIntakeView`).

#### Mock-First Auth Isolation (MVP Phase)
To preserve rapid development velocity, full offline testability, and zero dependency on third-party Identity Providers (IdPs):
- The auth engine operates on signed JWTs generated via the existing standard-library HMAC-SHA256 engine (`auth_jwt_backend = stdlib-hmac-hs256-fallback`).
- Patient and provider registrations, logins, password resets, and mock OAuth buttons (Google, Apple) execute entirely within local mock auth adapters.
- Tokens encode only `sub: UUID`, `role: UserRole`, and standard expiration timestamps (`exp`, `iat`). No PHI or demographic data is packed into JWT claims.

#### Route Guard Matrix

| Route Pattern | Required Role(s) | Authentication Required | Egress Gate |
|---|---|---|---|
| `/api/public/*` | Any / Anonymous | No | Strictly cached, public catalogue data |
| `/api/patient/*` | `patient` | Yes (Bearer JWT) | Local encrypted vault / mock persistence |
| `/api/provider/*` | `provider_admin`, `provider_doctor`, `provider_coordinator` | Yes (Bearer JWT) | Consent-gated case access only |
| `/api/coordinator/*`| `medivoyage_coordinator`, `medivoyage_admin` | Yes (Bearer JWT) | Audited platform administration |
| `/api/clinician/*` | `clinician` | Yes (Bearer JWT) | Existing SEVA clinician queue (unchanged) |
| `/api/intake/*` | `kiosk`, `patient`, `clinician` | Yes (Bearer / Session) | Existing intake pipeline (unchanged) |

#### External Egress Isolation Gates
All external service dependencies are isolated behind port protocols with default offline mock adapters:
1. **Payment Processing:** `MockPaymentGatewayAdapter` simulates Stripe/Razorpay payment intents, deposit escrow holds, and payment confirmations idempotently without communicating with live external banking APIs.
2. **Video Teleconsultations:** `MockConsultationAdapter` generates locally hosted, mock-embedded video rooms with simulated stream connections.
3. **AI / LLM Integration:** AI document classification, case qualification, and multi-criteria provider matching utilize the existing `LLMPort`. In standard local/demo execution, heuristic and deterministic rule-based engines execute locally. If Gemini/OpenAI cloud adapters are enabled, payloads undergo de-identification, and patient consent must explicitly permit AI-assisted processing.
4. **Medical Records Vault:** Client uploads undergo client- and server-side MIME sniffing (PDF, PNG, JPEG, DICOM), a strict 20 MB file size limit, and encrypted local filesystem storage. Provider access is gated by explicit consent grants (`consent_shared_with: list[UUID]`).

---

### 3. Frontend Migration to React Router v6 & SEVA Preservation

#### Routing Architecture
The frontend will migrate from the state-based selector in `App.tsx` to **React Router v6** (`react-router-dom`), structured as follows:

```text
/ (Root)
├── / (Public Marketing & Catalogue Layout)
│   ├── / .................................... Homepage (Hero, Trust, Steps, Featured)
│   ├── /treatments/ ......................... Treatment Catalogue & Search Filters
│   ├── /treatments/:category/:slug .......... Treatment Detail & Cost Benchmarks
│   ├── /destinations/ ....................... Destination Country Directory & Travel Guides
│   ├── /destinations/:country ............... Country Profile & Accredited Hospitals
│   ├── /hospitals/ .......................... Hospital Directory & Search
│   ├── /hospitals/:slug ..................... Hospital Profile (Doctors, Packages, Reviews)
│   ├── /doctors/ ............................ Doctor Directory (Specialty & Language filters)
│   ├── /doctors/:slug ....................... Doctor Profile & Consultation Booking
│   ├── /packages/ ........................... Package Explorer & Inclusions/Exclusions
│   ├── /packages/:id ........................ Package Detail Page
│   ├── /reviews ............................. Verified Patient Review Wall
│   ├── /how-it-works, /about, /contact ...... Static Information & Educational Pages
│   └── /help/*, /legal/* .................... Help Center, FAQ, Privacy Policy, Terms
│
├── /kiosk/* ................................. PRESERVED SEVA KIOSK INTAKE VIEW
│   └── Directly mounts KioskIntakeView with full state machine, CardioVision, 2D/3D anatomy
│
├── /clinician/* ............................. PRESERVED SEVA CLINICIAN QUEUE VIEW
│   └── Directly mounts ClinicianQueueView with full queue triage & clinical veto controls
│
├── /patient/* (Authenticated Patient Portal Layout)
│   ├── /patient/dashboard ................... Case status cards, upcoming milestones, timeline
│   ├── /patient/cases ....................... Active & historical medical cases
│   ├── /patient/cases/new ................... Multi-step case creation wizard
│   ├── /patient/cases/:id ................... Case detail, case brief, and progress tracker
│   ├── /patient/records ..................... Medical Records Vault (upload, classify, share)
│   ├── /patient/quotes ...................... Side-by-side quote comparison & FX converter
│   ├── /patient/bookings .................... Booking management, escrow payment, checklist
│   ├── /patient/consultations ............... Scheduled teleconsultations & clinical notes
│   ├── /patient/messages .................... Secure provider messaging threads
│   ├── /patient/aftercare ................... Post-discharge rehabilitation & reminders
│   ├── /patient/profile ..................... Demographic profile, language, emergency contacts
│   └── /patient/kiosk ....................... KioskIntakeBridge (launches intake pre-filled from vault)
│
└── /provider/* (Authenticated Provider Portal Layout)
    ├── /provider/dashboard .................. Daily overview: new leads, pending quotes, appointments
    ├── /provider/leads ...................... Lead inbox with urgency badges & case briefs
    ├── /provider/cases ...................... Hospital case management & consented records view
    ├── /provider/quotes/builder ............. Itemized quote builder with standard rate cards
    ├── /provider/appointments ............... Calendar consultation slot scheduler
    ├── /provider/messages ................... Secure patient-provider communication console
    └── /provider/profile .................... Hospital profile, doctor roster, and specialties
```

#### Preservation of SEVA Demo Track Non-Negotiables
1. **Unbroken Kiosk & Clinician URLs:** Navigating directly to `/kiosk` or `/clinician` loads the exact SEVA competition views (`KioskIntakeView` and `ClinicianQueueView`).
2. **Zero Functional Drift:** The state machines, form validation, CardioVision ML inference, audio readout, bilingual Hindi/English synthesis, and clinical veto alerts in `KioskIntakeView` remain functionally untouched.
3. **Global Demo Navigation Header:** During development and evaluation, a lightweight global utility header provides persistent one-click switching between `/` (MediVoyage Public), `/patient/dashboard` (Patient Portal), `/provider/dashboard` (Provider Portal), `/kiosk` (Kiosk Intake), and `/clinician` (Clinician Queue).
4. **Development Launcher Compatibility:** Scripts `start_dev.bat` and `start_dev.ps1` continue to open the local development environment reliably.

---

## Alternatives Considered

| Option | Pros | Cons | Decision |
|---|---|---|---|
| **Option A: Keep Single-State Switching in `App.tsx`** | • Zero router configuration required.<br>• Minimal frontend refactoring risk. | • Prohibits deep-linking, bookmarking, and browser back/forward buttons.<br>• Zero SEO or OpenGraph crawlability for public hospital/treatment pages.<br>• Cannot cleanly isolate role-based route guards.<br>• Leads to an unmaintainable monolithic component file. | **Rejected** |
| **Option B: Split into Two Separate Frontend Repositories / Apps** | • Total physical isolation between MediKiosk and MediVoyage.<br>• Independent bundle sizes and deployment targets. | • Duplicates shared UI components, design tokens, and TypeScript API clients.<br>• Destroys the planned `KioskIntakeBridge` where patients launch kiosk screening directly from their portal.<br>• Doubles CI/CD overhead and violates monorepo governance. | **Rejected** |
| **Option C: Mutate Existing `DoctorProfile` and `HospitalPackage` Domain Contracts** | • Fewer new files to create.<br>• Direct re-use of existing database tables and models. | • Violates the frozen contract rule established in ADR 0001 and ADR 0007.<br>• Directly destabilizes existing referral matching algorithms and test suites.<br>• Widespread schema churn across the SEVA demo track. | **Rejected** |
| **Option D: Real Cloud Integrations for MVP (Stripe, Twilio, Auth0)** | • Production-ready third-party backing out of the box. | • Requires paid subscriptions, external credentials, and live internet connectivity.<br>• Violates the offline-first clinical demo requirement.<br>• Introduces real PHI and PCI compliance liabilities during prototype phase. | **Rejected** |
| **Option E: Unified Monorepo with React Router v6 & Dedicated `medivoyage` Domain Contracts (Proposed)** | • Clean Architecture preserved with inward dependency direction.<br>• Existing SEVA demo track preserved with 100% test compatibility.<br>• Clean isolation of new contracts in `contracts/medivoyage/`.<br>• Full URL routing, SEO, deep-linking, and role guards enabled.<br>• Mock-first adapters ensure 100% offline functionality. | • Requires introducing `react-router-dom` v6 and restructuring `App.tsx`.<br>• Requires adding repository protocols and services. | **Accepted** |

---

## Consequences

### Positive
- **Architectural Cohesion:** Unifies the full patient journey (`Screen → Intake → Explain → Route → Travel → Heal → Follow-up`) within a single, coherent Clean Architecture codebase.
- **Contract Safety:** Isolating new contracts under `src/medikiosk/domain/contracts/medivoyage/` leaves existing frozen SEVA contracts completely stable.
- **Modern Web Routing:** React Router v6 enables rich browser navigation, URL sharing, deep-linked patient case tracking, and SEO-friendly public catalogue pages.
- **Mock-First Predictability:** Complete portal functionality (registration, lead matching, quote comparison, simulated escrow payment, video consultation) functions 100% locally and offline without external API keys.
- **Preserved Competition Scope:** The SEVA 2026 CardioVision demo track (`KioskIntakeView` and `ClinicianQueueView`) remains isolated, uncompromised, and directly accessible.

### Negative & Trade-offs
- **Bundle Size Growth:** Adding React Router v6 and multiple new views will increase the client JavaScript bundle. Mitigated by Vite dynamic `import()` route-based code splitting.
- **Surface Area Expansion:** Introducing 10 new domain entities, 9 repository ports, and 3 new API routers expands the maintenance and testing surface. Mitigated by strictly typed Pydantic models, protocol-based mock adapters, and automated regression suites.

### Risks
- **Route Regression in SEVA Views:** Introducing the React Router tree might inadvertently alter props, layout contexts, or CSS positioning in `KioskIntakeView`. Mitigated by comprehensive smoke testing and maintaining `/kiosk` as a top-level route with identical component wrappers.
- **Contract Desynchronization:** Frontend client types could diverge from backend models. Mitigated by mandatory execution of OpenAPI and TypeScript client generation on schema changes.

---

## Invariant Enforcement

The following five invariants are non-negotiable and must be verified continuously:

1. **Clean Architecture Inward Import Rule:**
   Modules under `src/medikiosk/domain/contracts/medivoyage/` must NEVER import from outer layers (`services`, `ports`, `adapters`, `api`). Enforced via `uv run --extra dev mypy src/ --strict` and `python scripts/check_repo_hygiene.py`.
2. **SEVA Demo Track Zero-Regression:**
   Existing test suites (`tests/test_kiosk_intake.py`, `tests/test_clinician_queue.py`, and all 635 baseline tests) must continue to pass at 100% without modification:
   `uv run --extra dev python -m pytest tests/ -q`
3. **Deterministic Clinical Veto Supremacy:**
   If a screening or intake session triggers a critical clinical veto (NEWS2 high risk or CardioVision critical risk), commercial features (provider selection, quote comparison, travel packages, payment gateways) are immediately bypassed. Emergency clinical guidance takes precedence over all commercial flows.
4. **Mandatory Schema & Client Generation Pipeline:**
   Any modification to Pydantic models or API routes must immediately trigger:
   ```bash
   uv run --extra dev python scripts/export_openapi.py
   cd frontend && npm run generate-client
   ```
   Direct manual editing of `docs/openapi.json` or files in `frontend/src/client/` is strictly prohibited.
5. **Zero-PHI Egress and Logging:**
   Log aggregators and telemetry must never receive plain patient identifiers or raw medical data. Only opaque UUIDs and clinical risk bands may be persisted or logged.

---

## Rollback and Promotion Plan

- **Branch Isolation:** All MediVoyage work is isolated on the `feature/medivoyage-portal` branch. The `main` branch remains protected.
- **Phase 0 Rollback (React Router):** If React Router v6 migration encounters unforeseen runtime incompatibilities with existing views, `App.tsx` can revert immediately to the state-based view switcher by toggling a fallback wrapper component, without discarding the modular view implementations.
- **API Router De-coupling:** MediVoyage API routers (`/api/public`, `/api/patient`, `/api/provider`) are mounted conditionally in `src/medikiosk/api/app.py`. Disabling or unmounting these routers takes exactly one line of configuration in `container.py` / `app.py`, instantly restoring the backend to pure MediKiosk 2.0 operation.
- **OpenAPI / Client Rollback:** In the event of schema collisions, `git checkout docs/openapi.json frontend/src/client/` immediately restores the frozen client contract.
- **Production Promotion Gate:** MediVoyage features will remain marked as prototype/mock-backed until passing the clinical safety and regulatory readiness gates documented in ADR 0012.

---

## Required Follow-Up (Implementation Order)

In accordance with the Master Plan, execution proceeds through the following sequential phases:

1. **ET-002:** React Router v6 migration in `frontend/` preserving `/kiosk` and `/clinician` routes.
2. **ET-003:** Authentication system expansion with multi-role support and mock auth adapters.
3. **ET-004 & ET-005:** Database schema migrations and comprehensive demo fixtures.
4. **ET-006 through ET-019:** Phase 1 Domain Contracts and Ports under `src/medikiosk/domain/contracts/medivoyage/` and `src/medikiosk/ports/medivoyage/`.
5. **ET-020 through ET-031:** Phase 2 Services and domain orchestration.
6. **ET-032 through ET-053:** Phase 3 API routes, OpenAPI export, and TypeScript client generation.
7. **ET-054 through ET-090:** Frontend Public Website, Patient Portal, and Provider Portal views.
8. **ET-091 through ET-100:** AI integration, accessibility audits, end-to-end verification, and documentation updates.
