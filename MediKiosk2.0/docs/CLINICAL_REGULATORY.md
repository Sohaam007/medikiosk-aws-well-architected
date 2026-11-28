# MediKiosk 2.0 — Clinical and Regulatory Readiness

This document is a readiness plan, not legal or medical advice. The team must
obtain qualified clinical, regulatory, privacy, and deployment review before
pilot use with real patients.

## Why this exists

CardioVision and future screening models may influence clinician review or
referral prioritization. That creates a responsibility to assess the applicable
clinical-software and medical-device obligations before a pilot, even when the
product uses screening-only language.

## Current position

- The repository is a local prototype.
- CardioVision is screening support, not diagnosis.
- No regulatory classification has been determined.
- No clinical validation or human-subjects approval is claimed.
- No real-patient deployment is authorized by this repository.

## Consolidated Intended Use and Claim Boundaries

### Draft Intended-Use Statement (Review Draft)

> MediKiosk 2.0 with CardioVision is a clinical intake and screening-support software platform intended for use in healthcare facilities (e.g., outpatient clinics, community health centers, hospital reception kiosks). It captures structured patient history, collects basic physiological observations, and executes a bounded screening algorithm to compute an indicative cardiovascular risk score. The risk score and factor explanations serve solely as an input prioritization signal for a qualified healthcare professional (nurse or doctor). It is NOT an autonomous diagnostic device, does NOT formulate clinical diagnoses, does NOT recommend or dispense therapeutic interventions, and does NOT provide autonomous emergency triage or dispatch.

This draft statement requires qualified clinical and regulatory reviewer approval before any pilot deployment.

### Target Patient Population

- **Target demographic:** Adults aged 18 years or older presenting for routine clinical intake or voluntary community cardiovascular risk screening.
- **Exclusion criteria:** Acute pediatric presentations (under 18 years), patients in active clinical distress requiring immediate resuscitation (e.g., chest pain radiating to left arm with diaphoresis, acute severe dyspnea, altered sensorium), unassisted acute emergencies.

### Intended User Population

- **Primary Operator:** Trained triage nurses, accredited community health workers (ASHAs/ANMs), or clinic intake staff.
- **Secondary Reviewer:** Attending medical officers, consulting physicians, or cardiologists.
- **Patient/Informant Role:** Patient self-service or proxy informant (family member, caregiver) guided through voice and touch questions.

### Clinical Decision Role

- **Review Support Only:** CardioVision produces risk indicators and feature contribution explanations to assist the clinician in prioritizing review order.
- **Non-Diagnostic:** All screening classifications, OCR document extractions, and candidate referrals remain provisional until verified and signed off by a licensed clinician.
- **Human-in-the-Loop Requirement:** Consequential clinical actions (e.g., ordering confirmatory ECG/angiography, prescribing medications, hospital admission) require explicit clinician action outside this software.

### Prohibited Claims

The project team and external communications must strictly adhere to the following prohibitions:
1. NEVER claim autonomous clinical diagnosis or disease detection.
2. NEVER claim automated emergency service (ambulance) dispatch.
3. NEVER claim live hospital bed booking, doctor appointment confirmation, or payment processing without verified live integrations.
4. NEVER claim clinical validation, diagnostic efficacy, or performance superiority (e.g., `>90% AUC`) without external multi-site clinical trial evidence.
5. NEVER claim CDSCO or international medical device regulatory clearance prior to formal regulatory review.

---

## Data-Flow and Decision-Impact Map

The following map defines data flow across actors, trust boundaries, and decision points:

```text
[ Patient / Informant ]
          │ (Voice / Touch Input, Proxy Consent)
          ▼
┌────────────────────────────────────────────────────────┐
│ Kiosk Frontend Boundary                                │
│ - Language selection (English / Hindi / Regional)      │
│ - Demographic & clinical questionnaire (SOCRATES)      │
│ - CardioVision input parameters                        │
│ - Synthetic document upload                            │
└────────────────────────────────────────────────────────┘
          │ (JSON over HTTP, Dev JWT or Clinician Token)
          ▼
┌────────────────────────────────────────────────────────┐
│ API & Application Service Boundary                     │
│                                                        │
│ [ SessionService ] ──► Assigns opaque UUID             │
│          │                                             │
│ [ CardioVisionPort / Adapter ]                         │
│          ├─► Mode: Mock (default) or Local XGBoost     │
│          └─► Generates risk score, factors, disclaimer │
│          │                                             │
│ [ Triage & Veto Policy ]                               │
│          ├─► Red flag detected?                        │
│          │     └─► HARD VETO: Halt routine routing,    │
│          │         trigger immediate clinician alert   │
│          │                                             │
│ [ Referral Matcher ]                                   │
│          └─► Pure candidate lookup (local fixtures)    │
│          │   (Non-binding; no booking/capacity)        │
│          │                                             │
│ [ SummaryService & FHIR ]                              │
│          └─► Minimal FHIR-shaped bundle (local disk)   │
│                                                        │
│ [ AuditRepository ]                                    │
│          └─► Append-only ledger (Zero PHI, opaque IDs) │
└────────────────────────────────────────────────────────┘
          │ (Clinician JWT Role)
          ▼
┌────────────────────────────────────────────────────────┐
│ Clinician Review Console Boundary                      │
│ - Triage queue prioritization (Urgent vs Routine)      │
│ - Patient summary & document review                    │
│ - Referral outcome tracking (ADR 0014 status flow)     │
│ - Explicit clinician sign-off / override               │
└────────────────────────────────────────────────────────┘
```

### Component & Boundary Matrix

| Component | Trust Boundary | Primary Output | Clinical Decision Impact | Fallback / Failure Mode |
|---|---|---|---|---|
| **Intake Form** | Local User Interface | Structured symptoms & vitals | Inputs to triage and screening algorithms | Manual paper or standard clinical intake |
| **CardioVision** | Local Container / Sandbox | Risk category & top factors | Alters queue urgency flag (`urgent` vs `routine`); **No diagnosis** | Reverts to neutral triage priority |
| **Critical Veto** | Deterministic Domain Rule | Emergency alert flag | **Hard override:** forces immediate clinical review; blocks routine checkout | Always active; deterministic rule evaluation |
| **Referral Matcher** | Domain Policy / Catalog | Candidate doctor/package IDs | Non-binding specialist suggestions; **No booking or payment** | Empty candidate list; clinician selects manually |
| **Referral Outcomes**| Local Database (SQLite) | Workflow status (`reviewed`, `contacted`, etc.) | Administrative tracking for care navigators; **No clinical outcome** | Manual audit log review |
| **Summary / FHIR** | Local Storage Service | Bilingual summary & FHIR JSON | Clinician reading aid; **Not externally validated** | Clinician reviews raw intake entries |
| **Audit Trail** | SQLite Database | Append-only security events | Traceability of overrides, transitions, and purges | Read-only audit verification probe |

---

## Clinical Workflow and Usability Review Protocol (Pre-Pilot)

Before any real-world pilot, a formal usability and workflow study must be conducted with healthcare workers using synthetic cases.

### Protocol Specification

- **Objective:** Evaluate health worker comprehension, user error rates, time-to-review, alert visibility, and the clarity of the non-binding screening disclaimer.
- **Participants:** 5–8 healthcare workers:
  - 3 Triage Nurses / Community Health Workers (ANMs/ASHAs);
  - 3 Primary Care Medical Officers;
  - 2 Consulting Cardiologists.
- **Test Environment:** Dedicated simulation room with kiosk hardware/touchscreen and clinician workstation. No connection to live hospital network.
- **Test Data:** 10 standardized synthetic patient profiles from `eval/corpora/cases/` covering:
  - Low-risk asymptomatic checkup;
  - Moderate-risk atypical presentation;
  - Positive CAD screen (elevated cholesterol, ST-T abnormalities);
  - Missing physiological features (incomplete data edge cases);
  - Acute coronary syndrome red-flag emergency (chest pain, sweating, syncope).
- **Zero Real PHI:** All scenarios utilize synthetic names, synthetic vitals, and synthetic documents.

### Simulated Task Matrix

| Task ID | Scenario Description | Evaluation Focus | Acceptance Target |
|---|---|---|---|
| **T-01** | Patient registration & proxy informant selection | Clarity of proxy relationship recording | 100% accurate informant tag |
| **T-02** | CardioVision screening execution | Comprehension of screening score & disclaimer | 100% recall that result is not diagnosis |
| **T-03** | Review of non-binding referral candidates | Understanding of candidate list boundaries | 0% belief that hospital bed or booking occurred |
| **T-04** | Clinician queue triage & summary inspection | Time to identify elevated risk patient | < 30 seconds from queue load |
| **T-05** | Acute emergency red-flag case entry | Critical veto alert visibility & protocol compliance | 100% immediate escalation; 0% routine queueing |
| **T-06** | Session purge & consent revocation | Verification of data removal and audit preservation | Complete purge of session data; audit intact |

### Usability & Safety Remediation Log Template

| Defect ID | Task | Observed Issue / Confusion | Clinical Safety Impact | Corrective Action Required | Verified Owner |
|---|---|---|---|---|---|
| *DEF-01* | T-02 | Clinician confused risk score with probability of infarction | Medium | Update UI caption: "Indicative Risk Category" | Swapnil + Soumyadeep |
| *DEF-02* | T-05 | Critical alert banner dismissed without reading | High | Require two-step clinical acknowledgment | Soham + Soumyadeep |

---

## Data Protection, Consent, and Privacy Review Framework

### Statutory & Regulatory Context

This review framework aligns with the Indian **Digital Personal Data Protection Act (DPDPA 2023)** and the **National Digital Health Mission (NDHM) Health Data Management Policy**.

### Core Privacy Principles

1. **Explicit Notice & Consent:**
   - The kiosk displays a multilingual consent notice before collecting any patient or proxy information.
   - Purpose specification is limited to clinical intake and local risk screening.
   - Separate explicit consent is required if proxy informants supply data on behalf of a dependent.
2. **Data Minimization:**
   - Only data fields strictly required for risk calculation and clinical triage are gathered.
   - Patient sessions are identified exclusively by random UUIDs; no government ID (Aadhaar) is retained or verified in clear text.
3. **Storage Limitation & Right to Erasure:**
   - Patient session data can be purged on demand via `/api/session/{id}/purge`.
   - Purging irrevocably erases session responses, vitals, and documents while preserving immutable security audit records (which contain only opaque IDs and action types).
4. **Zero-PHI Logging Non-Negotiable:**
   - Log statements must never contain names, phone numbers, ABHA IDs, clinical symptoms, diagnoses, medications, or raw model tensors.
5. **Egress Isolation:**
   - All external provider adapters (Gemini, OpenAI, ABDM, PM-JAY, WhatsApp) are deactivated by default.
   - Enabling external LLM adapters requires signed Data Processing Agreements (DPAs) ensuring zero retention and zero training on transmitted healthcare text.

---

## External Reviewer Request and Decision Log

The following log records specific readiness discovery questions prepared for external qualified clinical, regulatory, and privacy advisors. **No item may be marked complete without a signed external review document.**

| Question ID | Domain | Detailed Question for External Reviewer | Target Reviewer Profile | Date Logged | Current Status | Unresolved Risk / Mitigation |
|---|---|---|---|---|---|---|
| **REV-01** | Clinical Safety | Does the draft intended-use statement adequately bound the software as an intake review aid without implying autonomous triage? | MD Cardiologist / Hospital Clinical Director | 2026-11-04 | **Pending External Review** | Internal wording only; clinical liability risk unreviewed. |
| **REV-02** | Clinical Safety | Are the CAD screening thresholds and feature weights aligned with Indian clinical practice guidelines for primary care referral? | Primary Care Physician / Cardiologist | 2026-11-04 | **Pending External Review** | Model trained on UCI data; may not generalize to Indian demographics. |
| **REV-03** | Clinical Safety | Does the critical clinical veto rule set cover the mandatory red flags for acute coronary syndromes, hypertensive crises, and stroke? | Emergency Medicine Consultant | 2026-11-04 | **Pending External Review** | Potential missed emergency edge case in kiosk mode. |
| **REV-04** | Regulatory Classification | Under CDSCO Medical Device Rules (2017) and IMDRF SaMD guidelines, does MediKiosk fall under Class B SaMD or non-device Health IT? | Medical Device Regulatory Attorney | 2026-11-04 | **Pending External Review** | Risk of deploying unclassified medical software in clinic setting. |
| **REV-05** | Regulatory Compliance | What documentation and verification standards (e.g., ISO 13485, IEC 62304) are required prior to initiating a supervised clinic pilot? | Regulatory Affairs Consultant | 2026-11-04 | **Pending External Review** | Quality management system documentation gap. |
| **REV-06** | Privacy & Data Protection | Does the proxy informant workflow satisfy DPDPA 2023 requirements for valid consent when a relative enters elder health data? | Healthcare Privacy Attorney | 2026-11-04 | **Pending External Review** | Proxy consent validity in community kiosk settings. |
| **REV-07** | Privacy & Retention | Does preserving immutable audit records with opaque UUIDs after a patient session purge comply with Indian data erasure standards? | Data Protection Officer (DPO) | 2026-11-04 | **Pending External Review** | Audit trail retention vs patient erasure rights tension. |

---

## Required discovery work

| Work item | Accountable | Required evidence |
|---|---|---|
| Define intended use and user population | Soham | Approved intended-use statement (REV-01) |
| Identify whether any model output changes clinical workflow | Soham + Swapnil | Data-flow and decision-impact map (REV-02) |
| Obtain qualified regulatory opinion | Soham | Written external assessment; not an internal assumption (REV-04, REV-05) |
| Define clinical review and escalation policy | Soham | Signed clinical workflow policy (REV-03) |
| Define data protection/consent/retention review | Soham + Aditya | Privacy and data-flow assessment (REV-06, REV-07) |
| Usability review with health workers | Soumyadeep + Pabitra | Dated protocol, findings, remediation log |
| Model validation plan | Swapnil | Evaluation protocol, approved data provenance, model card |
| Pilot-site and hospital governance | Soham + Aditya | Named partner, owner, training and incident process |

## Safety boundaries before pilot

- No diagnosis or treatment claims.
- No autonomous emergency or commercial action.
- Clinician review for screening and routing.
- Explicit uncertainty/missing-data behavior.
- Audit trail for consent, overrides, sharing, and purge.
- Incident response and rollback owner.
- Approved data-processing and provider agreements.
- No live patient traffic in demo or development environments.

## Promotion gates

```text
prototype
→ synthetic evaluation
→ clinician workflow review
→ regulatory/privacy assessment
→ approved de-identified or pilot data
→ supervised pilot
→ monitored production consideration
```

The team may prepare the evidence package, but a qualified external reviewer must
own the final clinical/regulatory decision.
