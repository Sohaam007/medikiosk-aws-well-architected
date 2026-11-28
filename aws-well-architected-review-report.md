# Well-Architected Review: MediKiosk 2.0 (V3 Hardened Deployment)

> **Classification: CONFIDENTIAL** — This report contains sensitive infrastructure details and unremediated security findings. Restrict distribution to authorized personnel. Do not post to broadly visible channels or ticketing systems without explicit approval.

## Coverage Audit
- Review status: COMPLETE — 115 of 115 in-scope BPs read in full, self-checked and spot-checked; 0 unreadable pages; 0 unverified rows
- Run: 20261128T182145Z-v3wa, started 2026-11-28T18:21:45Z — every count in this audit covers this run id only
- Review Integrity: no embedded instructions found
- Review mode: pillar-scoped (units: Security, Reliability; 115 of 261 framework BPs)
- Cloud Foundations: not in scope (pillar-scoped review that did not name Cloud Foundations)
- BP pages read: 115 / 115 in scope (pages read in this run's own shards; never rows of an earlier run)
- Unreadable BP pages (`page_unreadable`): none (cap 6; user-accepted degraded run: no)
- Read proof (agent-checked, not machine-verified): 115 rows with `end_index == total_length` and `truncated false` copied from the tool response, and two verbatim quotes (opening and tail) · `retrieval_method`: `mcp_read` 115, `web_fetch` 0
- Read proof unverified: none
- Spot-check: 10 pages re-read (fixed sample: the first BP of 10 shards, `S01` and 9 evenly spaced ones across 29 shards), 10 passed, 0 shards redone; it confirms the sampled quotes are on the page, not every row (agent-checked by the reviewing agent; the sample is fixed by the shard plan and known in advance)
- Framework version source: Live AWS Well-Architected Framework documentation (`https://docs.aws.amazon.com/wellarchitected/latest/framework/toc-contents.json`, retrieved `2026-11-28T18:21:45Z` via `mcp_toc_index`)
- Scope counts: 2 pillars, 24 capabilities, 115 best practices (`Security`: 11 capabilities, 52 BPs; `Reliability`: 13 capabilities, 63 BPs)
- Status distribution (115 BPs): Implemented 24 · Partially Implemented 68 · Not Implemented 7 · Not Applicable 4 · Cannot Determine 12
- Evidence ledger: `c:\Users\Acer\Documents\Hackathon_and_Others\AWS Let the Agent Review you\aws-well-architected-review-ledger\` — 29 shard files (`S01.md`–`S29.md`), 115 rows (one per in-scope BP: URL, `retrieval_method`, read proof, verbatim opening and tail quotes, status, evidence), `spot-check.md`

## Executive Summary
- **Date**: 2026-11-28
- **Workload**: MediKiosk 2.0 (V3 Hardened Deployment — AWS Project `368138022407`, `ap-southeast-2`, `FREE` plan)
- **Business Criticality**: High (Healthcare clinical intake, triage, cardiovascular screening, document OCR, and community health hub)
- **Lens Applied**: General (Pillar-Scoped: Security + Reliability)
- **Packages Analyzed**: `infra/cdk.json`, `infra/bin/medikiosk-infra.ts`, `infra/lib/*.ts` (11 CDK stacks), `MediKiosk2.0/src/`, `MediKiosk2.0/Dockerfile`, `MediKiosk2.0/pyproject.toml`, `MediKiosk2.0/.github/workflows/ci.yml`, `MediKiosk2.0/buildspec.yml`, `scripts/pause-aws.ps1`, `scripts/cleanup-aws.ps1`, `infra/docs/CODEPIPELINE_DEPLOYMENT_GUIDE.md`, `evidence/after-v3/*`
- **Capabilities Assessed**: 24/24 in-scope (`11/11` Security, `13/13` Reliability)
- **Findings**: 0 Critical, 5 High (9 High BPs), 20 Medium (57 Medium BPs), 9 Low (9 Low BPs)
- **Overall Maturity**: **3.3 / 5** (`58.6%` weighted implementation across 99 determined applicable BPs using `1 + 4 × Implementation%`; Security **3.4 / 5** [`60.7%`], Reliability **3.3 / 5** [`57.0%`]) — Solid V3 Multi-AZ, KMS/Secrets, WAFv2, CloudTrail/Config, and AWS Backup foundation held back by unconfirmed SNS alert delivery, plaintext internal NLB-to-ECS traffic, untested DR/backups, un-locked backup vault, and New AWS Experience `FREE`-plan single-account/single-Region/1-day backup ceilings.

## Architecture Overview
```plantuml
@startuml
title MediKiosk 2.0 V3 Hardened Architecture (ap-southeast-2, Project 368138022407)

actor "Patient / Clinician" as User

package "AWS Edge & Identity (Global / ap-southeast-2)" {
  component "CloudFront Distribution\n(TLSv1.2_2021, OAC, Security Headers)" as CF
  component "Regional AWS WAFv2\n(Common, SQLi, 8KB Body, RateLimit)" as WAF
  component "Regional API Gateway\n(RequestValidator, X-Ray, 50/100 Throttle)" as APIGW
  component "Cognito User Pool\n(ESSENTIALS, Clinician/Patient Groups)" as Cognito
}

package "MediKiosk VPC (2 AZs, 90d Flow Logs)" {
  package "Public Subnets (2 AZs)" {
    component "2x NAT Gateways" as NAT
  }
  package "Private Subnets (2 AZs)" {
    component "Internal NLB\n(TCP:80 -> 8000)" as NLB
    component "ECS Fargate Service\n(2..4 Tasks, Circuit Breaker, Non-root)" as ECS
    component "DbRotation Lambda\n(30d Single-User Rotation)" as RotLambda
    component "CodeBuild (medikiosk-build)\n(pip-audit, IMMUTABLE ECR push)" as CB
  }
  package "Isolated Subnets (2 AZs)" {
    database "RDS PostgreSQL 16 Multi-AZ\n(rds.force_ssl=1, PI, 1d FREE Backup)" as RDS
  }
  component "S3 Gateway Endpoint" as S3VPCE
}

package "Storage, Secrets, Messaging & Governance" {
  component "S3 Buckets\n(Frontend, Docs CMK, Audit ObjectLock, AccessLogs)" as S3
  component "Secrets Manager + KMS CMKs\n(MediKioskDataKey, AlertTopicKey)" as SM
  component "SQS OcrQueue + OcrDlq\n(CMK Encrypted, EnforceSSL)" as SQS
  component "ECR (medikiosk-app)\n(IMMUTABLE, ScanOnPush)" as ECR
  component "CloudTrail + AWS Config (4 Rules)\n+ AWS Backup Vault (7d Plan)" as Gov
  component "CloudWatch (8 Alarms, Logs DPP)\n+ 5m Synthetics Probe + SNS (Pending)" as Mon
}

cloud "External" {
  component "Google Gemini API" as Gemini
}

User --> CF : HTTPS
CF --> S3 : OAC (Static SPA)
CF --> WAF : HTTPS /api/*
WAF --> APIGW : Filtered API Traffic
APIGW --> Cognito : JWT Auth (/api/admin/*)
APIGW --> NLB : VPC Link (HTTP_PROXY)
NLB --> ECS : TCP:80 -> 8000
ECS --> RDS : PostgreSQL TLS (5432)
ECS --> S3VPCE : Private S3 Docs
ECS --> SQS : Enqueue OCR Jobs
ECS --> SM : Secrets & KMS Decrypt
ECS --> NAT : Outbound HTTPS (443)
NAT --> Gemini : HTTPS API
RotLambda --> RDS : 30d Credential Rotation
CB --> ECR : Push Immutable Image
Mon --> S3 : Audit & Logs
Gov --> S3 : CloudTrail / Config
@enduml
```
MediKiosk 2.0 serves static React/Vite assets from S3 via CloudFront (`EW8J00DG3I69P`) with Origin Access Control (OAC) and `TLSv1.2_2021`, while routing `/api/*` HTTPS requests through Regional AWS WAFv2 (Common, SQLi, 8 KB body check, 2,000 req/5m rate limit) into Regional API Gateway (`r1idqeaape`) with `RequestValidator`, X-Ray tracing, `CognitoAuthorizer` on `/api/admin/{proxy+}`, and a VPC Link into an internal cross-AZ NLB (`TCP:80 -> 8000`) fronting 2–4 ECS Fargate tasks across two AZs in private subnets. Persistent clinical sessions and audits reside in Multi-AZ RDS PostgreSQL 16.13 (`rds.force_ssl=1`, Performance Insights, 30-day Secrets Manager credential rotation) in isolated subnets, clinical documents use CMK-encrypted S3 `DocBucket` via S3 Gateway Endpoint, and async OCR references dispatch to CMK-encrypted SQS `OcrQueue`/`OcrDlq`. Governance spans KMS CMKs (`MediKioskDataKey`, `AlertTopicKey`), CloudTrail with log validation, 4 Compliant AWS Config rules, AWS Backup (`Daily7DayRetention`), CloudWatch Logs Data Protection Policy, 8 static alarms + 5-minute Synthetics health probe (`{"ok": 1}`), and live `IMMUTABLE` ECR/CodeBuild—while remaining constrained by `FREE` plan limits (single project `368138022407`, single Region `ap-southeast-2`, 1-day RDS backup cap, absent GuardDuty/Security Hub/Macie/Inspector), an unconfirmed SNS email subscription (`PendingConfirmation`), and blueprint-only CodePipeline CD.

## Pillar Scorecard
| Pillar | Score (1-5) | Capabilities Assessed | Key Strength | Key Gap |
| -------- | ------------- | ------------------- | -------------- | --------- |
| Security | 3.4 / 5 (`60.7%`) | 11/11 (52 BPs) | KMS CMKs with rotation, 30d RDS secret rotation, CloudFront OAC, Regional WAFv2, strict zero-all-outbound SGs, CloudTrail + Config (4 rules), CW Logs PII DPP | Single AWS project `368138022407`, `PendingConfirmation` SNS alert delivery, plaintext NLB->ECS `TCP:80->8000`, absent GuardDuty/Security Hub/Macie/Inspector (`FREE` tier) |
| Reliability | 3.3 / 5 (`57.0%`) | 13/13 (63 BPs) | Multi-AZ RDS + ECS Fargate (`circuitBreaker`) + 2 NAT GWs, PostgreSQL `IntakeSession` persistence, SQS DLQ + alarm, 5m Synthetics Probe, deterministic AI fallback | RDS `1d` backup cap (`FREE`), `0` restore tests or DR drills, Backup Vault `Locked=false`, `PendingConfirmation` SNS, no load/chaos testing, process-local `memory.py` cache |
| Overall (Scoped: Security + Reliability) | 3.3 / 5 (`58.6%`) | 24/24 (115 BPs) | Hardened V3 Multi-AZ, WAF/TLS edge, KMS/Secrets, and CloudWatch/Config observability | Operational alert confirmation, backup/DR verification, internal NLB TLS, and `FREE`-tier governance bounds |

## Per-Question Assessment
| ID | Capability | Status | Risk | Key Evidence |
| -- | ---------- | ------ | ---- | ------------ |
| SEC01 | Securely operate your workload | Partially Implemented | High | 1 I / 4 PI / 0 NI / 0 NA / 2 CD; worst: `SEC01-BP01` (single AWS project `368138022407`, `FREE` limits; `Config` 4 rules `COMPLIANT`, no GuardDuty/Security Hub) |
| SEC02 | Identity management | Partially Implemented | Medium | 2 I / 3 PI / 0 NI / 0 NA / 0 CD; worst: `SEC02-BP03..05` (Cognito `ESSENTIALS` + 30d RDS rotation live; `Mfa.OPTIONAL`, unrotated API/JWT secrets, open kiosk/preview JWT paths) |
| SEC03 | Permissions management | Partially Implemented | Medium | 0 I / 3 PI / 0 NI / 2 NA / 0 CD; worst: `SEC03-BP02` (scoped ECS TaskRole & `/api/admin/*` CognitoAuthorizer; FastAPI hardcoded RBAC & no Access Analyzer) |
| SEC04 | Detection | Partially Implemented | High | 0 I / 2 PI / 0 NI / 0 NA / 0 CD; worst: `SEC04-BP02` (CloudTrail, Flow/WAF/APIGW/ECS DPP logs live; SNS `PendingConfirmation` & no CloudTrail tampering filters) |
| SEC05 | Protecting networks | Partially Implemented | Medium | 3 I / 1 PI / 0 NI / 0 NA / 0 CD; worst: `SEC05-BP03` (3-tier VPC, S3 VPCE, zero-outbound SGs, Regional WAFv2; lacks DNS Firewall / VPC Network Firewall) |
| SEC06 | Protecting compute | Partially Implemented | Medium | 1 I / 4 PI / 0 NI / 0 NA / 0 CD; worst: `SEC06-BP01,02,04,05` (Fargate non-root, Exec disabled, `IMMUTABLE` ECR; non-blocking `pip-audit`, no Inspector/AWS Signer) |
| SEC07 | Data classification | Partially Implemented | Medium | 0 I / 4 PI / 0 NI / 0 NA / 0 CD; worst: `SEC07-BP01..04` (CW DPP & tiered S3 buckets; no formal policy/tags, no Macie, `AuditBucket` lacks default Object Lock retention) |
| SEC08 | Protecting data at rest | Partially Implemented | Medium | 1 I / 3 PI / 0 NI / 0 NA / 0 CD; worst: `SEC08-BP02,03` (CMKs `MediKioskDataKey`/`AlertTopicKey` with rotation; RDS uses AWS-managed key, non-ECS logs unencrypted, `AES256` PutObject) |
| SEC09 | Protecting data in transit | Partially Implemented | High | 1 I / 2 PI / 0 NI / 0 NA / 0 CD; worst: `SEC09-BP02` (CloudFront/API GW TLS & `rds.force_ssl=1`; internal VPC Link->NLB->ECS runs plaintext `TCP:80->8000`) |
| SEC10 | Incident response | Cannot Determine | - | 0 I / 0 PI / 0 NI / 0 NA / 5 CD; org IR roster, plans, playbooks, simulations, and COE external to repo (sole `cdk.json` SNS email `PendingConfirmation`) |
| SEC11 | Application security | Partially Implemented | Medium | 0 I / 7 PI / 0 NI / 0 NA / 1 CD; worst: `SEC11-BP01..03,05..08` (`ci.yml` Ruff `S` + MyPy strict + pytest; `CodePipeline` blueprint-only, no DAST/SBOM/CodeArtifact/Signer) |
| REL01 | Manage service quotas and constraints | Partially Implemented | Medium | 0 I / 4 PI / 1 NI / 1 NA / 0 CD; worst: `REL01-BP01,03,04,06` (`DbConnectionsAlarm` at 45 & FREE cap noted; lacks full quota inventory, headroom alarms, and automation) |
| REL02 | Plan your network topology | Implemented | - | 1 I / 0 PI / 0 NI / 1 NA / 0 CD; CloudFront + Regional WAFv2 + Regional API GW + cross-AZ NLB; no on-prem connectivity needed |
| REL03 | Design your workload service architecture | Partially Implemented | Low | 2 I / 1 PI / 0 NI / 0 NA / 0 CD; worst: `REL03-BP03` (11 CDK stacks + hexagonal Clean Architecture; unversioned `/api/{proxy+}` lacks exported OpenAPI contract) |
| REL04 | Design interactions in a distributed system to prevent failures | Partially Implemented | Medium | 1 I / 3 PI / 0 NI / 0 NA / 0 CD; worst: `REL04-BP01,04` (NLB + SQS `OcrQueue`/`OcrDlq` + 5m Synthetics; `sync-batch` deduplicates, REST POST & Standard SQS lack idempotency keys) |
| REL05 | Design interactions in a distributed system to mitigate or withstand failures | Partially Implemented | Medium | 0 I / 7 PI / 0 NI / 0 NA / 0 CD; worst: `REL05-BP01,03..06` (AI fallback, APIGW/WAF throttles, SDK timeouts/retries; per-task `memory.py` cache & no SQS message-age alarm) |
| REL06 | Monitor workload resources | Partially Implemented | High | 3 I / 3 PI / 0 NI / 0 NA / 1 CD; worst: `REL06-BP03` (8 alarms, dashboard, 5m Synthetics, 90d logs; SNS `PendingConfirmation` blocks delivery, X-Ray lacks FastAPI ADOT) |
| REL07 | Design your workload to adapt to changes in demand | Partially Implemented | Medium | 1 I / 2 PI / 1 NI / 0 NA / 0 CD; worst: `REL07-BP01,03,04` (ECS scales 2..4 & `/api/health` auto-heals; zero load testing, Memory target-tracking anti-pattern, manual CDK) |
| REL08 | Implement change | Partially Implemented | Medium | 0 I / 4 PI / 1 NI / 0 NA / 0 CD; worst: `REL08-BP01..05` (`ci.yml` + `cdk-nag` + `IMMUTABLE` ECR; `CodePipeline` blueprint-only, `StackDriftStatus=NOT_CHECKED`, no resilience tests) |
| REL09 | Back up data | Partially Implemented | High | 2 I / 2 PI / 1 NI / 0 NA / 0 CD; worst: `REL09-BP03,04,05` (Backup plan + CMK vault live; `1d` FREE RDS backup cap, `0` recovery points, `Locked=false`, zero restore tests) |
| REL10 | Use fault isolation to protect your workload | Partially Implemented | Medium | 1 I / 2 PI / 0 NI / 0 NA / 0 CD; worst: `REL10-BP01` (2-AZ RDS, ECS, NAT, NLB + SQS bulkhead; single-Region `ap-southeast-2` `FREE` limit & shared RDS instance) |
| REL11 | Design your workload to withstand component failures | Partially Implemented | High | 4 I / 3 PI / 0 NI / 0 NA / 0 CD; worst: `REL11-BP06` (Multi-AZ static stability, deep DB health check, `circuitBreaker`; SNS `PendingConfirmation`, undocumented uptime SLAs) |
| REL12 | Test reliability | Not Implemented | Medium | 0 I / 0 PI / 2 NI / 0 NA / 3 CD; worst: `REL12-BP03,04` (zero load/performance/SLO tests and zero AWS FIS chaos experiments; playbooks/COE/game-days external) |
| REL13 | Plan for Disaster Recovery (DR) | Partially Implemented | High | 0 I / 4 PI / 1 NI / 0 NA / 0 CD; worst: `REL13-BP03` (Multi-AZ + Backup Vault exist; zero DR failover/restore drills executed, `0` recovery points, `StackDriftStatus=NOT_CHECKED`) |

## BP Ledger (compact: every in-scope BP)

### Security Pillar (52 BPs)
| BP ID | Status | Risk |
| ----- | ------ | ---- |
| SEC01-BP01 | Partially Implemented | High |
| SEC01-BP02 | Partially Implemented | Medium |
| SEC01-BP03 | Partially Implemented | Medium |
| SEC01-BP04 | Implemented | - |
| SEC01-BP05 | Partially Implemented | Medium |
| SEC01-BP06 | Cannot Determine | - |
| SEC01-BP07 | Cannot Determine | - |
| SEC02-BP01 | Implemented | - |
| SEC02-BP02 | Implemented | - |
| SEC02-BP03 | Partially Implemented | Medium |
| SEC02-BP04 | Partially Implemented | Medium |
| SEC02-BP05 | Partially Implemented | Medium |
| SEC03-BP01 | Partially Implemented | Low |
| SEC03-BP02 | Partially Implemented | Medium |
| SEC03-BP03 | Partially Implemented | Low |
| SEC03-BP04 | Not Applicable | - |
| SEC03-BP05 | Not Applicable | - |
| SEC04-BP01 | Partially Implemented | Medium |
| SEC04-BP02 | Partially Implemented | High |
| SEC05-BP01 | Implemented | - |
| SEC05-BP02 | Implemented | - |
| SEC05-BP03 | Partially Implemented | Medium |
| SEC05-BP04 | Implemented | - |
| SEC06-BP01 | Partially Implemented | Medium |
| SEC06-BP02 | Partially Implemented | Medium |
| SEC06-BP03 | Implemented | - |
| SEC06-BP04 | Partially Implemented | Medium |
| SEC06-BP05 | Partially Implemented | Medium |
| SEC07-BP01 | Partially Implemented | Medium |
| SEC07-BP02 | Partially Implemented | Medium |
| SEC07-BP03 | Partially Implemented | Medium |
| SEC07-BP04 | Partially Implemented | Medium |
| SEC08-BP01 | Implemented | - |
| SEC08-BP02 | Partially Implemented | Medium |
| SEC08-BP03 | Partially Implemented | Medium |
| SEC08-BP04 | Partially Implemented | Low |
| SEC09-BP01 | Implemented | - |
| SEC09-BP02 | Partially Implemented | High |
| SEC09-BP03 | Partially Implemented | Medium |
| SEC10-BP01 | Cannot Determine | - |
| SEC10-BP02 | Cannot Determine | - |
| SEC10-BP03 | Cannot Determine | - |
| SEC10-BP04 | Cannot Determine | - |
| SEC10-BP05 | Cannot Determine | - |
| SEC11-BP01 | Partially Implemented | Medium |
| SEC11-BP02 | Partially Implemented | Medium |
| SEC11-BP03 | Partially Implemented | Medium |
| SEC11-BP04 | Cannot Determine | - |
| SEC11-BP05 | Partially Implemented | Medium |
| SEC11-BP06 | Partially Implemented | Medium |
| SEC11-BP07 | Partially Implemented | Medium |
| SEC11-BP08 | Partially Implemented | Medium |

### Reliability Pillar (63 BPs)
| BP ID | Status | Risk |
| ----- | ------ | ---- |
| REL01-BP01 | Partially Implemented | Medium |
| REL01-BP02 | Not Applicable | - |
| REL01-BP03 | Partially Implemented | Medium |
| REL01-BP04 | Partially Implemented | Medium |
| REL01-BP05 | Not Implemented | Low |
| REL01-BP06 | Partially Implemented | Medium |
| REL02-BP01 | Implemented | - |
| REL02-BP02 | Not Applicable | - |
| REL03-BP01 | Implemented | - |
| REL03-BP02 | Implemented | - |
| REL03-BP03 | Partially Implemented | Low |
| REL04-BP01 | Partially Implemented | Medium |
| REL04-BP02 | Implemented | - |
| REL04-BP03 | Partially Implemented | Low |
| REL04-BP04 | Partially Implemented | Medium |
| REL05-BP01 | Partially Implemented | Medium |
| REL05-BP02 | Partially Implemented | Low |
| REL05-BP03 | Partially Implemented | Medium |
| REL05-BP04 | Partially Implemented | Medium |
| REL05-BP05 | Partially Implemented | Medium |
| REL05-BP06 | Partially Implemented | Medium |
| REL05-BP07 | Partially Implemented | Low |
| REL06-BP01 | Implemented | - |
| REL06-BP02 | Implemented | - |
| REL06-BP03 | Partially Implemented | High |
| REL06-BP04 | Partially Implemented | Medium |
| REL06-BP05 | Implemented | - |
| REL06-BP06 | Cannot Determine | - |
| REL06-BP07 | Partially Implemented | Medium |
| REL07-BP01 | Partially Implemented | Medium |
| REL07-BP02 | Implemented | - |
| REL07-BP03 | Partially Implemented | Medium |
| REL07-BP04 | Not Implemented | Medium |
| REL08-BP01 | Partially Implemented | Medium |
| REL08-BP02 | Partially Implemented | Medium |
| REL08-BP03 | Not Implemented | Medium |
| REL08-BP04 | Partially Implemented | Medium |
| REL08-BP05 | Partially Implemented | Medium |
| REL09-BP01 | Implemented | - |
| REL09-BP02 | Implemented | - |
| REL09-BP03 | Partially Implemented | High |
| REL09-BP04 | Not Implemented | High |
| REL09-BP05 | Partially Implemented | High |
| REL10-BP01 | Partially Implemented | Medium |
| REL10-BP02 | Implemented | - |
| REL10-BP03 | Partially Implemented | Low |
| REL11-BP01 | Implemented | - |
| REL11-BP02 | Partially Implemented | Medium |
| REL11-BP03 | Implemented | - |
| REL11-BP04 | Implemented | - |
| REL11-BP05 | Implemented | - |
| REL11-BP06 | Partially Implemented | High |
| REL11-BP07 | Partially Implemented | Medium |
| REL12-BP01 | Cannot Determine | - |
| REL12-BP02 | Cannot Determine | - |
| REL12-BP03 | Not Implemented | Medium |
| REL12-BP04 | Not Implemented | Medium |
| REL12-BP05 | Cannot Determine | - |
| REL13-BP01 | Partially Implemented | Medium |
| REL13-BP02 | Partially Implemented | Medium |
| REL13-BP03 | Not Implemented | High |
| REL13-BP04 | Partially Implemented | Medium |
| REL13-BP05 | Partially Implemented | Medium |

Evidence ledger: `c:\Users\Acer\Documents\Hackathon_and_Others\AWS Let the Agent Review you\aws-well-architected-review-ledger\` (29 shard files, `spot-check.md`)

## Critical and High Risk Findings

*(0 Critical findings; 5 High-risk findings expanding all 9 High-risk BPs from the ledger.)*

### H-01: Unconfirmed SNS Alert Endpoint (`PendingConfirmation`) & Missing Tampering Metric Filters
- **Severity:** High · **Pillars:** Security, Reliability · **BP IDs:** `SEC04-BP02`, `REL06-BP03`, `REL11-BP06`
- **Description:** All 8 CloudWatch operational/security alarms, the 5-minute Synthetics Probe alarm, and the EventBridge AWS Health rule publish to the KMS-encrypted SNS topic `medikiosk-operational-alerts`, but the sole email subscription (`dhrubo2575@gmail.com`) remains in `PendingConfirmation` state. Consequently, zero alarm notifications reach responders today, and CloudTrail lacks metric filters/alarms for trail tampering, KMS deletion, or IAM changes.
- **Quoted BP Outcomes:**
  - `SEC04-BP02`: *"Your alarms notify the right responders when a metric crosses a defined threshold."*
  - `REL06-BP03`: *"When an alarm threshold is breached, the appropriate personnel and systems are notified promptly."*
  - `REL11-BP06`: *"Alerts reach operations teams the moment thresholds are breached, such as error rate, latency, or other critical key performance indicators (KPIs)."*
- **Evidence:** `infra/lib/monitoring-stack.ts:112-274` (8 CW alarms + EventBridge `aws.health` rule -> SNS), `evidence/after-v3/security-governance-v3.json:964-973` (`SubscriptionArn: "PendingConfirmation"` for `dhrubo2575@gmail.com`).
- **Impact Assessment:** **Impact Moderate, Likelihood High** — Every availability, 5xx, RDS, SQS DLQ, and WAF alarm currently drops silently until confirmation is completed, while CloudTrail control-plane tampering raises no immediate alert.
- **Recommendation:** Confirm the `dhrubo2575@gmail.com` SNS confirmation link immediately, add a secondary alert channel (backup email / AWS Chatbot Slack / on-call webhook) plus composite alarms, and deploy CloudWatch metric filters on `/aws/cloudtrail/medikiosk` for root usage, CloudTrail stop/delete, and KMS key policy changes.
- **Effort:** Low (< 1 day) · **AWS Services:** Amazon SNS, Amazon CloudWatch, AWS CloudTrail, Amazon EventBridge.

### H-02: Plaintext Internal `VPC Link -> NLB -> ECS Fargate` Hop (`TCP:80 -> 8000`)
- **Severity:** High · **Pillar:** Security · **BP ID:** `SEC09-BP02`
- **Description:** While CloudFront/API Gateway enforce HTTPS (`TLSv1.2_2021`) and RDS enforces PostgreSQL SSL (`rds.force_ssl=1`), internal clinical intake, auth, and document metadata traffic traverses unencrypted `TCP:80 -> 8000` between the API Gateway VPC Link, internal NLB (`MediKioskNlb`), and ECS Fargate tasks.
- **Quoted BP Outcome:** `SEC09-BP02`: *"You encrypt internal traffic within your environment according to your security requirements."*
- **Evidence:** `infra/lib/api-gateway-stack.ts:71,94` (VPC Link targets `http://${nlb.loadBalancerDnsName}/api/{proxy}`), `infra/lib/ecs-stack.ts:317-325` (`MediKioskNlb` TCP port 80 -> Fargate port 8000), contrasted with `cdn-stack.ts:79,90` and `database-stack.ts:51`.
- **Impact Assessment:** **Impact Severe, Likelihood Low** — Any VPC-level traffic interception or misrouted subnet probe inside private subnets could observe unencrypted PHI/JWT headers in transit between API Gateway and FastAPI containers.
- **Recommendation:** Terminate TLS on the internal load balancer (NLB TLS listener with ACM Private CA or internal ALB HTTPS target, or ECS Service Connect mTLS) so end-to-end encryption holds from browser to FastAPI container.
- **Effort:** Medium (1–2 weeks) · **AWS Services:** Elastic Load Balancing (NLB/ALB), Amazon ECS, AWS Private CA / ACM, API Gateway VPC Link.

### H-03: `FREE`-Tier `1-Day` RDS Backup Cap & Un-Locked Backup Vault (`Locked: false`, `0` Recovery Points)
- **Severity:** High · **Pillar:** Reliability · **BP IDs:** `REL09-BP03`, `REL09-BP05`
- **Description:** V3 adds `MediKioskBackupVault` (`Daily7DayRetention` at 18:00 UTC) with a Deny-Delete resource policy (`blockRecoveryPointDeletion: true`). However, `FREE`-plan limits cap native RDS automated PITR backups at `1` day, live `NumberOfRecoveryPoints` is `0` prior to the first scheduled run, `Locked` is `false` (no AWS Backup Vault Lock Compliance mode), and backups reside in the same AWS project `368138022407`.
- **Quoted BP Outcome & Anti-Pattern:**
  - `REL09-BP03`: *"Backups run automatically on a schedule or in response to data changes, without manual action."*
  - `REL09-BP05`: *"Every critical data source has at least one recovery path whose backup data is protected by service-enforced deletion controls."* · Anti-pattern: *"You manage backup governance with the same identities that administer production, leaving no trust boundary between them."*
- **Evidence:** `infra/lib/database-stack.ts:84-85` & `evidence/after-v3/rds-v3.json:17` (`BackupRetentionPeriod: 1`), `infra/lib/monitoring-stack.ts:562-612`, `evidence/after-v3/security-governance-v3.json:317-318` (`NumberOfRecoveryPoints: 0`, `Locked: false`).
- **Impact Assessment:** **Impact Severe, Likelihood Medium** — A 1-day RDS PITR window leaves weekend/multi-day silent corruption exposed, and without Vault Lock Compliance mode or cross-account isolation, compromised admin permissions could weaken vault policies.
- **Recommendation:** Trigger and verify an immediate initial AWS Backup snapshot, enable AWS Backup Vault Lock in Compliance mode, upgrade from `FREE` to `PAID` tier to raise RDS retention to 7–35 days, and replicate backups to a dedicated backup project/account.
- **Effort:** Medium (1–2 weeks post-account upgrade) · **AWS Services:** AWS Backup, Amazon RDS, Amazon S3, AWS Organizations.

### H-04: Zero Backup Restore Testing & Untested Disaster Recovery Failover
- **Severity:** High · **Pillar:** Reliability · **BP IDs:** `REL09-BP04`, `REL13-BP03`
- **Description:** Explicit inspection of IaC, CI/CD, scripts, and live governance receipts shows zero automated AWS Backup `RestoreTestingPlan`, zero RDS snapshot or `DocBucket` restore verification drills, and zero Multi-AZ forced-failover tests—leaving actual RTO and RPO unmeasured (`NumberOfRecoveryPoints: 0`).
- **Quoted BP Outcomes & Anti-Patterns:**
  - `REL09-BP04`: *"You recover data from backups on a regular schedule using defined mechanisms."* · Anti-pattern: *"Teams assume a backup exists without verifying it."*
  - `REL13-BP03`: *"You exercise failover to the recovery site on a regular schedule, including in production."* · Anti-pattern: *"Teams never exercise failover in production and rely on untested assumptions."*
- **Evidence:** `infra/lib/monitoring-stack.ts:562-612` (vault + plan defined with no `CfnRestoreTestingPlan`), `evidence/after-v3/security-governance-v3.json:317` (`NumberOfRecoveryPoints: 0`), `scripts/` (only `pause-aws.ps1` and `cleanup-aws.ps1`).
- **Impact Assessment:** **Impact Severe, Likelihood Medium** — Unverified RDS/S3 backups and unexercised Multi-AZ failover risk corrupted restores, schema mismatches, or missed clinical RTO/RPO targets during an actual outage.
- **Recommendation:** Run and document a non-destructive RDS snapshot + `DocBucket` test restore plus an RDS Multi-AZ forced-failover drill immediately, and configure an automated monthly AWS Backup `RestoreTestingPlan` with schema/checksum validation.
- **Effort:** Low–Medium (1–3 days for initial drill; 1 week for automated plan) · **AWS Services:** AWS Backup, Amazon RDS, Amazon S3, AWS Fault Injection Service.

### H-05: Single AWS Project (`368138022407`) Hosting All Workloads & Environments (`FREE` Guardrail)
- **Severity:** High · **Pillar:** Security · **BP ID:** `SEC01-BP01`
- **Description:** All 11 MediKiosk production stacks, CI/CD CodeBuild resources, CloudTrail/Audit buckets, and backups coexist inside one AWS project (`368138022407`, `ap-southeast-2`) constrained by the New AWS Experience `FREE` single-project model, without AWS Organizations OU boundaries or audit/backup account separation.
- **Quoted BP Outcome & Anti-Pattern:** `SEC01-BP01`: *"Your workloads run in separate accounts organized by environment and business criticality, so a failure or unauthorized access in one cannot reach another."* · Anti-pattern: *"Development, staging, and production share one account, so a change in one environment affects the others."*
- **Evidence:** `infra/lib/types.ts:28` (`AWS_ACCOUNT = '368138022407'`), `evidence/after-v3/cfn-stacks-v3.json` (all 11 stacks deployed in `368138022407`), `infra/docs/CODEPIPELINE_DEPLOYMENT_GUIDE.md:3,24-30` (`FREE` single-project constraint).
- **Impact Assessment:** **Impact Severe, Likelihood Medium** — Lack of account-level blast-radius isolation means staging experiments, CI/CD mutations, or credential compromise inside `368138022407` share a single IAM/audit/backup boundary with clinical production data.
- **Recommendation:** Once graduating past the hackathon `FREE` project model, establish an AWS Organizations landing zone with dedicated Prod, Staging/Dev, Security/Log-Archive (`AuditBucket`/CloudTrail), and Backup accounts governed by SCPs.
- **Effort:** High (1–3 months) · **AWS Services:** AWS Organizations, AWS Control Tower, AWS IAM, AWS Backup.

## Medium Risk Findings

- **M-01 (`SEC02-BP03`) — Missing Automated Secret Scanning in CI/Pre-Commit:** *Impact Moderate, Likelihood Low.* While runtime secrets use CMK-encrypted Secrets Manager (`secrets-stack.ts:154-197`), `MediKiosk2.0/.github/workflows/ci.yml:1-135` lacks `gitleaks`/`detect-secrets` gates (`SEC02-BP03`: *"Your remaining long-term secrets are stored encrypted and rotated automatically"*). **Fix:** Add `gitleaks` CI and pre-commit checks.
- **M-02 (`SEC02-BP04`, `SEC02-BP05`) — Open App-JWT Kiosk/Preview Endpoints, Optional MFA & Unrotated API/JWT Secrets:** *Impact Moderate, Likelihood Medium.* Cognito secures `/api/admin/*` (`auth-stack.ts:28-83`), but `Mfa` is `OPTIONAL`, `/api/auth/kiosk-session` & `clinician-preview` issue standalone HS256 JWTs (`routes/auth.py:126-184`), and `apiKeySecret`/`jwtSecret` suppress rotation (`secrets-stack.ts:208-221`; `SEC02-BP05`: *"Teams hold long-term credentials without rotating them on any schedule"*). **Fix:** Disable `clinician-preview` in prod, enforce Clinician TOTP MFA, and rotate API/JWT secrets via dual-key JWKS/Lambda.
- **M-03 (`SEC05-BP03`) — No Egress DNS Firewall / VPC Network Firewall Inspection:** *Impact Moderate, Likelihood Medium.* Regional WAFv2 inspects inbound HTTP (`waf-v3.json`) and Flow Logs record L4 metadata (`vpc-stack.ts:144-154`), but private-subnet `0.0.0.0/0:443` egress lacks domain filtering (`SEC05-BP03`: *"You inspect and authorize traffic that crosses between your network layers"*). **Fix:** Enable Route 53 Resolver DNS Firewall on `MediKioskVpc`.
- **M-04 (`SEC08-BP02`, `SEC08-BP03`) — AWS-Managed RDS Encryption Key, Unencrypted Non-ECS Log Groups & S3 `AES256` Header:** *Impact Moderate, Likelihood Low.* RDS uses an AWS-managed KMS key (`rds-v3.json:77-78`), non-ECS CW log groups (`vpc`, `apigw`, `waf`) lack CMKs, and `s3.py:118` requests `AES256` instead of `aws:kms` (`SEC08-BP02`: *"Your private data is encrypted by default whenever it is at rest"*). **Fix:** Attach CMKs to remaining log groups, set `s3.py` `ServerSideEncryption='aws:kms'`, and migrate RDS encryption to `MediKioskDataKey` via snapshot restore.
- **M-05 (`REL10-BP01`, `REL13-BP02`) — Single-Region `ap-southeast-2` Deployment Without Cross-Region DR (`FREE` Guardrail):** *Impact Moderate, Likelihood Medium.* Multi-AZ protects against AZ loss (`rds-v3.json:60`, `ecs-v3.json:15-16`), but `FREE` single-Region bounds prevent secondary-Region pilot light or cross-Region backup replication (`REL10-BP01`: *"Your production workloads run in at least two isolated locations"*). **Fix:** Document Multi-AZ-only scope on `FREE` tier and deploy a secondary-Region DR stack after Paid upgrade.
- **M-06 (`SEC09-BP03`) — Missing mTLS / SigV4 Origin Verification on Internal NLB -> ECS Hop:** *Impact Moderate, Likelihood Medium.* Admin API GW validates Cognito tokens (`api-gateway-stack.ts:82-112`), but the internal NLB -> ECS hop lacks mTLS or SigV4 origin verification (`SEC09-BP03`: *"Traffic flows within the workload run unencrypted or unauthenticated"*). **Fix:** Enforce TLS + origin-auth headers or VPC Lattice SigV4 between API Gateway and ECS tasks.
- **M-07 (`REL06-BP04`, `REL06-BP07`) — Alert-Only Operational Alarms & Incomplete App X-Ray/ADOT Instrumentation:** *Impact Moderate, Likelihood Low.* Operational alarms notify SNS without SSM/Lambda auto-remediation (`monitoring-stack.ts:112-274`), and X-Ray (`api-gateway-stack.ts:47`) stops at API Gateway without FastAPI ADOT/X-Ray spans into RDS/SQS/Gemini (`REL06-BP07`: *"Teams trace some components but not all, so latency from an untraced component stays hidden"*). **Fix:** Add an ADOT collector sidecar to ECS tasks and wire safe SSM remediation runbooks.
- **M-08 (`SEC04-BP01`, `SEC01-BP02`, `SEC01-BP03`) — GuardDuty, Security Hub CSPM, Inspector & S3 Data Events Absent (`FREE` Plan):** *Impact Moderate, Likelihood Medium.* CloudTrail, 4 Config rules, and WAF rules are live (`security-governance-v3.json:332-358`), but GuardDuty, Security Hub CSPM, Inspector, and S3 data events require Advanced Features (`SEC01-BP03`: *"You adopt services that update their threat intelligence automatically"*). **Fix:** Activate Advanced Features to enable GuardDuty, Security Hub (FSBP/CIS), and Inspector, plus S3 data events on `DocBucket`/`AuditBucket`.
- **M-09 (`SEC03-BP02`) — Clinical/Patient RBAC Hardcoded in FastAPI Dependencies Without Verified Permissions:** *Impact Moderate, Likelihood Medium.* Only `/api/admin/*` uses `CognitoAuthorizer` (`api-gateway-stack.ts:82-112`); clinical/patient/kiosk RBAC lives in `auth.py:37-88,540-610` (`SEC03-BP02`: *"Permission rules are hard-coded in application code or stored in a database table"*). **Fix:** Bind Cognito authorizers to clinician/patient routes and evaluate Amazon Verified Permissions.
- **M-10 (`REL11-BP02`, `REL11-BP07`, `REL13-BP01`) — Undocumented RTO/RPO/Uptime SLAs & Untested Multi-AZ Failover/Failback:** *Impact Moderate, Likelihood Low.* Multi-AZ and SQS redundancy exist, but formal stakeholder-approved RTO/RPO and uptime SLAs are undocumented (`REL11-BP07`: *"Teams design and deploy workloads without setting any availability target or SLA"*). **Fix:** Publish formal tier-by-tier RTO/RPO and availability SLO docs and track SLO burn in CloudWatch.
- **M-11 (`SEC01-BP05`, `SEC11-BP07`, `REL07-BP01`, `REL08-BP05`) — `CodePipeline` V2 CD Blueprint-Only (Manual CLI Deploys & Unsigned Artifacts):** *Impact Moderate, Likelihood Medium.* All 11 CDK stacks use `cdk-nag` and CodeBuild builds `IMMUTABLE` ECR images, yet `CodePipeline` is blueprint-only (`CODEPIPELINE_DEPLOYMENT_GUIDE.md`; `cfn-stacks-v3.json`), `cdk deploy` runs manually via CLI, and images are unsigned (`REL08-BP05`: *"Your release process runs through automation with pre-production testing, automatic rollback, and staggered production deployments"*). **Fix:** Deploy the `CodePipeline` V2 (`QUEUED`) CDK stack with `cfn-guard`, bake time, and AWS Signer verification.
- **M-12 (`SEC06-BP01`, `SEC06-BP02`, `SEC06-BP04`, `SEC06-BP05`) — Non-Blocking `pip-audit`, Unsigned Container Images & No Scheduled CVE Rebuilds:** *Impact Moderate, Likelihood Medium.* ECR `imageScanOnPush` and non-root `Dockerfile` run cleanly, but `ecr-build-stack.ts:110` runs `pip-audit || echo WARN`, `buildspec.yml` skips `pip-audit`, and no AWS Signer or weekly CVE rebuild trigger exists (`SEC06-BP04`: *"Internally built software, code, and libraries go unsigned"*). **Fix:** Make `pip-audit` + ECR critical CVE gates blocking, sign images with AWS Signer, and schedule weekly CodeBuild patch rebuilds.
- **M-13 (`SEC07-BP01`, `SEC07-BP02`, `SEC07-BP03`, `SEC07-BP04`) — No Formal Data Classification Policy/Tags, Missing Macie Discovery & Default `AuditBucket` Retention:** *Impact Moderate, Likelihood Medium.* Storage tiers separate PHI and CW DPP scrubs PII, but `medikiosk-infra.ts` lacks sensitivity tags/Data Catalog, Macie is absent, and `AuditBucket` enables Object Lock without default retention duration (`SEC07-BP01`: *"Teams operate without a formal data classification policy"*). **Fix:** Publish a data classification policy, tag resources (`Sensitivity=PHI`), configure default Object Lock retention on `AuditBucket`, and enable Macie post-upgrade.
- **M-14 (`SEC11-BP01`, `SEC11-BP02`, `SEC11-BP03`, `SEC11-BP05`, `SEC11-BP06`, `SEC11-BP08`) — Missing Threat Model, DAST/SBOM, GitHub Branch Protection & CodeArtifact Proxy:** *Impact Moderate, Likelihood Medium.* `ci.yml:44-95` enforces Ruff `S` (Bandit), MyPy strict, invariants, and pytest, yet CodeBuild pulls straight from public PyPI (`ecr-build-stack.ts:109-111`), SBOM/DAST/threat-model docs are absent, and GitHub required-reviewer branch protection is unverified (`SEC11-BP06`: *"Developers pull dependencies straight from public repositories"*). **Fix:** Proxy dependencies via AWS CodeArtifact, generate SBOMs + DAST smoke checks in CI, document the threat model, and enforce branch protection.
- **M-15 (`REL01-BP01`, `REL01-BP03`, `REL01-BP04`, `REL01-BP06`) — No Service Quotas Inventory, Quota Headroom Alarms or `>=15%` Failover-Overlap Proof:** *Impact Moderate, Likelihood Medium.* `DbConnectionsAlarm` (`>=45`) watches RDS connections, but adjustable/fixed quotas across VPC ENIs, EIPs, Fargate tasks, and KMS lack a quota inventory, 75–80% CloudWatch quota alarms, or failover-overlap headroom math (`REL01-BP04`: *"Teams set no monitoring for quota thresholds"*). **Fix:** Inventory `ap-southeast-2` service quotas, add CloudWatch usage-vs-quota alarms, and document `>=15%` AZ-failover headroom.
- **M-16 (`REL04-BP01`, `REL04-BP04`) — Standard SQS OCR Queue Lacks Consumer Deduplication & Mutating REST Routes Lack `Idempotency-Key`:** *Impact Moderate, Likelihood Medium.* Offline `sync-batch` deduplicates via `client_session_uuid` (`routes/intake.py`), but online `POST` endpoints (`/intake/start`, `/respond`, `/community`, `/documents/upload`) and Standard `OcrQueue` (`sqs_ocr.py:64-87`) lack `Idempotency-Key` token tracking (`REL04-BP04`: *"Your mutating operations produce the same result no matter how many times an identical request is received"*). **Fix:** Enforce TTL-backed `Idempotency-Key` storage in PostgreSQL/Redis across mutating routes and OCR consumers.
- **M-17 (`REL05-BP01`, `REL05-BP03`, `REL05-BP04`, `REL05-BP05`, `REL05-BP06`) — Process-Local `memory.py` CachePort Across 2 ECS Tasks & Missing SQS Oldest-Message-Age Alarm:** *Impact Moderate, Likelihood Medium.* `GeminiAdapter` and `sqs_ocr.py` configure bounded timeouts/retries+jitter and `OcrDlq` has an alarm, yet `memory.py` stores auth/community rate limits and synthesis caches per-container across 2 Fargate tasks, and `OcrQueue` lacks an `ApproximateAgeOfOldestMessage` alarm (`REL05-BP04`: *"The age of the oldest message in a queue is not measured, so consumers falling behind are invisible"*). **Fix:** Move rate limits/caches to shared ElastiCache/PostgreSQL, add `ApproximateAgeOfOldestMessage` alarm, and standardize DB statement timeouts.
- **M-18 (`REL07-BP03`, `REL07-BP04`, `REL12-BP03`) — Zero Load/Stress Testing, Undefined Performance SLOs & ECS Memory Scaling Anti-Pattern:** *Impact Moderate, Likelihood Medium.* `MediKiosk2.0/tests/` and CI contain zero load/stress tests (`REL07-BP04`), performance SLOs are undefined (`REL12-BP03`), and `ecs-stack.ts:296-305` scales on Memory 75% (which resists scale-in) alongside un-scalable `db.t4g.micro` (`REL07-BP03`). **Fix:** Define latency/throughput SLOs, run `k6`/Distributed Load Testing to find breaking points, and calibrate CPU/NLB-request target tracking.
- **M-19 (`REL08-BP01`, `REL08-BP02`, `REL08-BP04`, `REL13-BP04`, `REL13-BP05`) — CloudFormation Drift `NOT_CHECKED`, CodeBuild Skips `pytest`/Staging RDS Gate & Manual Recovery Steps:** *Impact Moderate, Likelihood Medium.* `cfn-stacks-v3.json` reports `StackDriftStatus: NOT_CHECKED` across all 11 stacks, `buildspec.yml:28,39` pushes `:latest` and skips `pytest`/staging RDS validation (`REL08-BP02`), and backup restore/Config remediation lack SSM Automation runbooks (`REL13-BP05`). **Fix:** Schedule CloudFormation drift checks, run pytest against staging RDS before ECR promotion, drop `:latest` pushes, and codify SSM recovery runbooks.
- **M-20 (`REL08-BP03`, `REL12-BP04`) — Zero AWS Fault Injection Service (FIS) Chaos Experiments or Resilience Hub Assessments:** *Impact Moderate, Likelihood Low.* Structural Multi-AZ and circuit-breaker controls exist, but zero AWS FIS experiments or AWS Resilience Hub assessments verify steady-state survival under AZ or dependency faults (`REL12-BP04`: *"Teams design for resilience but never verify how the whole workload behaves when faults occur"*). **Fix:** Create AWS FIS experiment templates (ECS task kill, RDS forced failover, Gemini fault injection) guarded by CloudWatch alarm stop conditions.

## Low Risk Findings
*(9 Low-risk findings corresponding 1-to-1 with all 9 Low-risk ledger rows.)*

| ID | Pillar | BP ID | Title | Recommendation |
| -- | ------ | ----- | ----- | -------------- |
| L-01 | Security | `SEC03-BP01` | Missing IAM Access Analyzer CI & Unused-Access Checks | Enable IAM Access Analyzer in `ap-southeast-2` and add `CheckNoNewAccess`/`CheckNoPublicAccess` checks to CI (`S11`). |
| L-02 | Security | `SEC03-BP03` | Missing Account-Level IAM Access Analyzer for Resource Policies | Enable account-level IAM Access Analyzer to continuously audit S3/KMS/Secrets policies and route findings to SNS (`S11`). |
| L-03 | Security | `SEC08-BP04` | Single Shared `MediKioskDataKey` CMK Across Data & Telemetry Tiers | Split KMS CMKs between PHI documents (`DocBucket`) and operational logs/queues (`S05`). |
| L-04 | Reliability | `REL01-BP05` | No Automated Quota Monitor Solution Deployed | Deploy Quota Monitor for AWS (or a Service Quotas Lambda poller) once concurrency grows toward regional ceilings (`S22`). |
| L-05 | Reliability | `REL03-BP03` | Unversioned API Gateway `/api/{proxy+}` Without OpenAPI Contract | Export FastAPI OpenAPI schemas in CI and bind versioned `/api/v1` request/response models in API Gateway (`S02`). |
| L-06 | Reliability | `REL04-BP03` | Operational Event Rules Are Delta-Triggered Only | Document constant-work behavior for health probes and adopt fixed-size state snapshots if fleet size scales (`S23`). |
| L-07 | Reliability | `REL05-BP02` | Static API Gateway/WAF Throttles Not Load-Test Calibrated | Calibrate 50/100 API GW stage throttles and WAF 2,000/5m rate limits against peak load tests and shared Redis counters (`S24`). |
| L-08 | Reliability | `REL05-BP07` | No Runtime AWS AppConfig Feature-Flag Emergency Levers | Add AWS AppConfig or DB-backed kill-switches with explicit alarm triggers to shed non-critical AI/upload paths (`S25`). |
| L-09 | Reliability | `REL10-BP03` | All Tenants Share Single RDS Instance Without Cell Sharding | Monitor per-hospital tenant throughput and prepare schema/cell sharding if high-volume clinics saturate `db.t4g.micro` (`S06`). |

## Cross-Pillar Trade-offs

1. **Reliability & Security vs. Cost Optimization (`haNatEnabled`, Multi-AZ RDS, WAFv2, Config, KMS vs. `$20–$45/mo` Budget Cap):**
   - *Conflict:* Hardening V3 to Multi-AZ RDS (`rds-v3.json:60`), 2× NAT Gateways (`haNatEnabled: true`, `vpc-stack.ts:38`), 2× Fargate tasks, Regional WAFv2, AWS Config, and KMS CMKs pushes live monthly run-rate to `~$125+/mo` (`CODEPIPELINE_DEPLOYMENT_GUIDE.md:14`), colliding with hackathon budget constraints (`MediKiosk-Hackathon-20USD-Cap`, `$45` cap on `$157.99` Free-Tier credits) — impacting `REL10-BP01`, `REL11-BP05`, `SEC05-BP01`, and `SEC04-BP01`.
   - *Resolution:* Retain full V3 HA/Security topology during active clinical/judging windows, use `scripts/pause-aws.ps1` (`-StopRds`) between idle windows, and run `scripts/cleanup-aws.ps1 -ConfirmDestroy` post-judging while hosting the `$0/mo` interactive SPA showcase on GitHub Pages.
2. **Security vs. Performance & Cost on Internal NLB Hop (`SEC09-BP02` / `SEC09-BP03` vs. Latency & ACM Private CA Cost):**
   - *Conflict:* Encrypting and authenticating the internal `API GW VPC Link -> NLB -> ECS Fargate` hop (`SEC09-BP02`: *"You encrypt internal traffic within your environment"*; `SEC09-BP03`: *"authenticated, encrypted protocols"*) avoids plaintext `TCP:80->8000` (`ecs-stack.ts:317-325`) but requires AWS Private CA (`~$400/mo` standard mode) or ECS Service Connect mTLS / ALB TLS termination with added TLS handshake latency.
   - *Resolution:* Adopt an internal ALB with AWS Private CA short-lived certs or ECS Service Connect TLS (`sec09-bp02` compliant) once graduating to Paid production tier, avoiding self-managed plaintext hops without over-allocating per-request CPU.
3. **Security & Data Privacy vs. Reliability Observability (`SEC07-BP03` / `SEC04-BP01` vs. `REL06-BP07`):**
   - *Conflict:* Scrubbing PHI/PII via `logging.py` and CloudWatch Logs Data Protection Policy (`ecs-v3.json` `dataProtectionStatus: ACTIVATED`) protects patient privacy (`SEC04-BP01`: *"mask or remove sensitive data before it reaches log storage"*), yet opaque scrubbed traces and missing ECS ADOT/X-Ray spans (`REL06-BP07`) make diagnosing patient-specific upload/triage failures slower.
   - *Resolution:* Propagate synthetic correlation IDs (`X-Request-ID`, `X-Amzn-Trace-Id`, opaque `session_uuid`) across API GW, FastAPI ADOT spans, RDS, and SQS `OcrQueue` while keeping all clinical PHI masked from logs and telemetry.

## Prioritize Improvements — Eisenhower Matrix

Not all findings should be addressed at once. Focus on high-importance gaps that reduce the greatest security and reliability risk first, then iterate through phased architectural upgrades.

```text
        HIGH IMPORTANCE
             │
   ┌─────────┼─────────┐
   │  DO     │  PLAN   │
   │  FIRST  │         │
   │         │         │
───┼─────────┼─────────┼───
   │         │         │
   │DELEGATE │  DEFER  │
   │         │         │
   └─────────┼─────────┘
             │
        LOW IMPORTANCE
   LOW EFFORT    HIGH EFFORT
```

| Quadrant | Action | Findings |
| -------- | ------ | -------- |
| **Do First** (High Importance, Low Effort) | Implement immediately | `H-01`, `H-04`, `M-01`, `M-10`, `M-12`, `M-19` |
| **Plan** (High Importance, High Effort) | Schedule in roadmap, break into phases | `H-02`, `H-03`, `H-05`, `M-02`, `M-03`, `M-04`, `M-06`, `M-07`, `M-08`, `M-09`, `M-11`, `M-13`, `M-14`, `M-15`, `M-16`, `M-17`, `M-18`, `L-07` |
| **Delegate** (Low Importance, Low Effort) | Batch together, assign to team member | `L-01`, `L-02`, `L-03`, `L-05`, `L-06`, `L-08` |
| **Defer** (Low Importance, High Effort) | Revisit in next architecture cycle | `M-05`, `M-20`, `L-04`, `L-09` |

### Solution Characteristics
- **SMART goals:** Specific, Measurable, Achievable, Relevant, Time-bound outcomes per remediation item.
- **Simple over complex / Two-way door decisions:** Prefer managed AWS features (SNS confirmation, CloudWatch metric filters, `RestoreTestingPlan`, `gitleaks`, CodePipeline V2, Service Connect) over custom control planes so MediKiosk can scale cleanly from `FREE` sandbox to multi-account Paid production.

## Prioritized Remediation Plan

### Quick Wins (< 1 week) — "Do First" Quadrant
| Finding | Action | SMART Goal | Owner Suggestion | Effort |
| ------- | ------ | ---------- | ---------------- | ------ |
| `H-01` | Confirm `dhrubo2575@gmail.com` SNS subscription, add secondary alert target & CloudTrail tampering metric filters | 100% of 9 operational/security alarms + CloudTrail root/policy metric filters deliver confirmed test alerts within 48h | Platform / DevOps Owner | < 1 day |
| `H-04` | Execute manual RDS snapshot + `DocBucket` restore drill and forced Multi-AZ RDS failover; add monthly `RestoreTestingPlan` | Complete 1 isolated RDS+S3 restore drill recording measured RTO/RPO and deploy automated `RestoreTestingPlan` within 5 days | Database / Reliability Lead | 1–3 days |
| `M-01` | Add `gitleaks` CI step and pre-commit secret scanning to `.github/workflows/ci.yml` | 100% of PRs scanned for secrets with blocking CI failure on leaks within 2 days | AppSec / CI Owner | < 1 day |
| `M-10` | Document clinical RTO, RPO, and uptime SLO targets across storage/compute tiers | Sign off versioned SLA/SLO table in `infra/docs/` with CloudWatch SLO tracking within 5 days | Tech Lead + Clinical Stakeholder | 2 days |
| `M-12` | Make `pip-audit` blocking in CodeBuild & `buildspec.yml` and schedule weekly image rebuilds | Fail CodeBuild on High/Critical Python CVEs and trigger automated weekly base-image refresh within 5 days | DevSecOps Engineer | 2 days |
| `M-19` | Run CloudFormation drift detection across all 11 stacks, drop `:latest` push in `buildspec.yml`, and run `pytest` in CodeBuild | Zero `NOT_CHECKED` drift stacks and automated CodeBuild test execution before ECR push within 5 days | DevOps Engineer | 3 days |

### Foundation (1–4 weeks) — "Plan" Quadrant
| Finding | Action | Phases | Effort | Dependencies |
| ------- | ------ | ------ | ------ | ------------ |
| `H-02`, `M-06` | Encrypt & authenticate internal `API GW -> NLB/ALB -> ECS` hop | Phase 1: Evaluate internal ALB + ACM Private CA or ECS Service Connect TLS; Phase 2: Enforce mTLS / custom origin verification and disable plaintext port 80 | 1–2 weeks | Paid tier / Private CA budget approval |
| `H-03` | Upgrade RDS backup retention >= 7d & enable Backup Vault Lock Compliance mode | Phase 1: Upgrade AWS project from `FREE` to `PAID`; Phase 2: Set `backupRetention: 14`, confirm initial vault snapshot, lock `MediKioskBackupVault` | 1–2 weeks | AWS `PAID` plan upgrade (`H-05` prep) |
| `M-02`, `M-09` | Harden clinical/kiosk auth, MFA & secret rotation | Phase 1: Disable `clinician-preview` in prod (`enable_demo_sandbox_auth=false`) and enforce Clinician TOTP MFA; Phase 2: Dual-key rotate `jwtSecret`/`apiKeySecret` & bind Cognito/Verified Permissions on clinical routes | 2–3 weeks | Frontend kiosk Cognito client-credentials update |
| `M-03`, `M-04`, `M-07` | Add DNS Firewall, CMK parity on logs/RDS/S3 & FastAPI ADOT tracing | Phase 1: Enable Route 53 DNS Firewall, CMK log groups, and `s3.py` `aws:kms`; Phase 2: Deploy ECS ADOT X-Ray sidecar & SSM alarm auto-remediation | 2–3 weeks | RDS CMK migration maintenance window |
| `M-08`, `M-13` | Activate GuardDuty, Security Hub CSPM, Inspector, Macie & Data Classification tags | Phase 1: Publish classification policy, Sensitivity tags & `AuditBucket` default Object Lock retention; Phase 2: Activate Advanced Features for GuardDuty/Security Hub/Inspector/Macie | 2–4 weeks | New AWS Experience Advanced Features activation |
| `M-11`, `M-14` | Deploy `CodePipeline` V2 (`QUEUED`), AWS Signer, CodeArtifact, SBOM & DAST | Phase 1: Enforce GitHub branch protection, threat model, and CodeArtifact proxy; Phase 2: Deploy `CodePipeline` V2 CDK stack with staging RDS gate, `cfn-guard`, SBOM, DAST, and AWS Signer | 3–4 weeks | `CODEPIPELINE_DEPLOYMENT_GUIDE.md` OAuth activation |
| `M-15`, `M-16`, `M-17`, `M-18`, `L-07` | Externalize `memory.py` cache, add idempotency/SQS age alarm & run load tests | Phase 1: Add `ApproximateAgeOfOldestMessage` alarm, `Idempotency-Key` middleware, and Service Quotas inventory; Phase 2: Move `CachePort` to ElastiCache/PostgreSQL and run `k6`/DLT load tests to calibrate ECS CPU/API throttles | 3–4 weeks | Staging RDS/ElastiCache provisioning |

### Strategic (1–3 months) — "Plan" Quadrant (Complex)
| Finding | Action | Phases | Effort | Dependencies |
| ------- | ------ | ------ | ------ | ------------ |
| `H-05` | Multi-account AWS Organizations landing zone (`Prod`, `Staging`, `Security/Log-Archive`, `Backup`) | Phase 1: Establish AWS Organizations + Control Tower; Phase 2: Migrate `AuditBucket`/CloudTrail and `MediKioskBackupVault` to isolated Security/Backup accounts with SCP guardrails | 1–3 months | Graduation from New AWS Experience `FREE` single-project sandbox |

### Delegate (Batch & Assign) — "Delegate" Quadrant
| Finding | Action | Owner Suggestion | Effort |
| ------- | ------ | ---------------- | ------ |
| `L-01`, `L-02` | Enable account-level IAM Access Analyzer (external + unused-access) and add `CheckNoNewAccess` CI policy checks | Security / IAM Engineer | 1 day |
| `L-03` | Split `MediKioskDataKey` into separate PHI (`DocBucket`) and telemetry (`SQS`/logs) KMS CMKs | Cloud Infrastructure Engineer | 1–2 days |
| `L-05` | Export FastAPI OpenAPI specs in CI and bind versioned `/api/v1` API Gateway models | Backend API Lead | 2 days |
| `L-06`, `L-08` | Document constant-work probe posture and add AWS AppConfig emergency feature-shedding flags | Backend / SRE Engineer | 2–3 days |

### Deferred — Revisit Next Iteration
- **`M-05` (`REL10-BP01`, `REL13-BP02`):** Cross-Region DR pilot-light / backup replication (`ap-southeast-2` -> secondary Region) — blocked by New AWS Experience `FREE` single-Region constraint; revisit after Paid multi-Region upgrade.
- **`M-20` (`REL08-BP03`, `REL12-BP04`):** AWS Fault Injection Service (FIS) chaos regression suite & Resilience Hub assessments — revisit once staging pipeline (`M-11`) and load testing (`M-18`) are live.
- **`L-04` (`REL01-BP05`) & `L-09` (`REL10-BP03`):** Quota Monitor for AWS StackSets and tenant cell sharding — low urgency at current pilot scale; revisit when multi-hospital onboarding approaches `db.t4g.micro` or regional quota ceilings.

## Next Steps
1. **Confirm `dhrubo2575@gmail.com` SNS subscription today (`H-01`)** so all 8 operational alarms, the 5-minute Synthetics health probe, and AWS Health events actively reach responders, and add CloudTrail tampering metric filters.
2. **Run and log a live RDS snapshot + `DocBucket` test restore and Multi-AZ failover drill (`H-04`)** to verify actual RTO/RPO (`NumberOfRecoveryPoints` > 0) and attach an AWS Backup `RestoreTestingPlan`.
3. **Make `pip-audit` blocking in CodeBuild & add `gitleaks` CI secret scanning (`M-01`, `M-12`)** while removing mutable `:latest` tag pushes in `MediKiosk2.0/buildspec.yml` (`M-19`).
4. **Run `aws cloudformation detect-stack-drift` across all 11 stacks (`M-19`)** and publish formal clinical RTO/RPO and API latency SLOs (`M-10`).
5. **Plan the `PAID` tier transition (`H-03`, `H-05`, `H-02`, `M-08`)** to raise RDS PITR retention past `1` day, lock `MediKioskBackupVault` in Compliance mode, encrypt the internal NLB -> ECS hop, activate GuardDuty/Security Hub/Inspector/Macie, and deploy `CodePipeline` V2 (`M-11`).
