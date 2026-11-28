# Well-Architected Review: MediKiosk 2.0

> **CONFIDENTIAL** — Internal AWS Well-Architected Framework Review (Baseline Phase 1 "Before" Assessment).  
> **Workload:** MediKiosk 2.0 (`infra/` + `MediKiosk2.0/`) · **Business Criticality:** High (Clinical Screening, Intake & MediVoyage Platform)  
> **AWS Project / Account:** `368138022407` ("The new AWS experience") · **Selected Region:** `ap-southeast-2` (Sydney)  
> **Review Mode:** Pillar-Scoped (`Security` and `Reliability`) · **Run ID:** `20261127T220122Z-w4r9` · **Reviewed:** `2026-11-27`

---

## Coverage Audit

- **In-Scope Coverage:** `115 / 115` Best Practices evaluated (`Security`: `52 / 52`; `Reliability`: `63 / 63`; `261` total live AWS Well-Architected Framework BPs inventoried across 7 units / 57 capabilities).
- **Cloud Foundations:** Not in scope (pillar-scoped review targeting `Security` and `Reliability`).
- **Retrieval Audit:** `mcp_read 115`, `web_fetch 0`, `unreadable 0`, `unverified 0` (live `toc-contents.json` `total_length: 34791`; every in-scope BP page acquired intact without truncation).
- **Spot-Check Audit:** `10 sampled, 10 passed, 0 shards redone` (`SEC02-BP01`, `SEC04-BP01`, `SEC06-BP01`, `SEC11-BP01`, `REL06-BP01`, `REL11-BP05`, `REL05-BP05`, `REL02-BP01`, `REL08-BP01`, `REL13-BP01` — see [`aws-well-architected-review-ledger/spot-check.md`](aws-well-architected-review-ledger/spot-check.md)).
- **Review Integrity:** `no embedded instructions found` across inspected `infra/` and `MediKiosk2.0/` files.
- **Organization-Level Evidence:** `none` (single-project repository targeting AWS account `368138022407`; AWS Organizations/Control Tower/SCP configurations are outside repository scope).
- **Evidence Ledger:** [`aws-well-architected-review-ledger/index.md`](aws-well-architected-review-ledger/index.md) (`S01.md` through `S29.md`).

---

## Executive Summary

- **Overall Workload Maturity (In-Scope Average):** **2.0 / 5 (Developing)** — `Security: 2 / 5` (`45.7%` weighted implementation across 47 determinable applicable BPs), `Reliability: 2 / 5` (`33.3%` weighted implementation across 57 determinable applicable BPs).
- **Risk Profile (`N = 115` BPs):** **1 Critical**, **27 High** (10 Security, 17 Reliability), **57 Medium** (26 Security, 31 Reliability), **13 Low** (6 Security, 7 Reliability), **17 Unrated** (`6 Implemented`, `4 Not Applicable`, `7 Cannot Determine`).
- **Baseline Strengths Observed:** Clean Architecture domain isolation with strict CI quality gates (Ruff Bandit `S` rules, `mypy --strict`, invariant checks, automated test suite in `MediKiosk2.0/.github/workflows/ci.yml`), S3 public access blocking + SSL enforcement + CloudFront OAC (`infra/lib/storage-stack.ts:25,36,44-60`; `infra/lib/cdn-stack.ts:67-91`), non-root container execution without SSH/RDP (`MediKiosk2.0/Dockerfile:28`; `infra/lib/ecs-stack.ts:47-54`), and PHI-scrubbed structured JSON logging (`MediKiosk2.0/src/medikiosk/api/app.py:161-218`; `adapters/storage/s3.py`).
- **Critical & Immediate Priorities (`Do First`):**
  1. **Critical Secret Exposure (`F-01` / `SEC02-BP03`):** Phase 1 sets `secretsManagerEnabled: false` (`infra/cdk.json:20`), unwrapping the RDS password into plaintext `DATABASE_URL` and hardcoding static `API_KEY` and `JWT_SECRET_KEY` strings in `infra/lib/ecs-stack.ts:133-139`.
  2. **Unauthenticated JWT Issuance & Missing IdP (`F-02` / `SEC02-BP04`):** `POST /api/auth/token` (`MediKiosk2.0/src/medikiosk/api/routes/auth.py:74-94`) mints HS256 JWTs for any requested `client_id` and `role` without credential verification or Amazon Cognito integration.
  3. **Overly Broad IAM & Unencrypted DB Transit (`F-03`, `F-04`):** Phase 1 ECS `taskRole` attaches `AmazonS3FullAccess`, `AmazonRDSFullAccess`, and `SecretsManagerReadWrite` (`infra/lib/ecs-stack.ts:87-108`), and `enforceSslEnabled: false` (`infra/cdk.json:22`) omits `rds.force_ssl = 1` on PHI PostgreSQL (`infra/lib/database-stack.ts:34-43`).
  4. **Single-AZ Failure Exposure & Silent Health Check (`F-05`, `F-06`, `F-07`):** Single-AZ RDS (`multiAz: false`), single ECS task (`desiredCount: 1`, no auto-scaling), single NAT Gateway (`natGateways: 1`), disabled CloudWatch alarms/Container Insights (`monitoringAlarmsEnabled: false`), and `/api/health` returning HTTP `200` on database failure (`MediKiosk2.0/src/medikiosk/api/routes/health.py:44-52`) create unmonitored outages.

---

## Architecture Overview

MediKiosk 2.0 is deployed via a 10-stack AWS CDK TypeScript application (`infra/bin/medikiosk-infra.ts:33-92`) in `ap-southeast-2` hosting a React/Vite clinical frontend behind Amazon CloudFront + S3 Origin Access Control (`/*`), routing `/api/*` over HTTPS to a Regional API Gateway REST stage (`prod`) connected via VPC Link to an internal Network Load Balancer and an ECS Fargate FastAPI backend (`0.25 vCPU / 512 MiB`) backed by PostgreSQL 16 RDS (`db.t4g.micro`), S3 clinical document storage, Secrets Manager, and external Gemini/OpenAI LLM APIs. In this Phase 1 baseline, all five context hardening flags in `infra/cdk.json:16-23` are `false`.

```plantuml
@startuml
title MediKiosk 2.0 — AWS Baseline Architecture (Phase 1 / ap-southeast-2)
skinparam componentStyle rectangle

actor "Patient / Clinician Browser" as User

node "AWS Global Edge" {
  component "CloudFront Distribution\n(/* S3 OAC, /api/* HTTPS_ONLY)" as CF
}

package "AWS Account 368138022407 (ap-southeast-2)" {
  component "S3 Frontend Bucket\n(SSE-S3, Block Public Access)" as S3FE
  component "Regional API Gateway\n(REST /prod, 1000 rps, VpcLink)" as APIGW
  component "Regional WAFv2 WebACL\n[UNASSOCIATED in Phase 1]" as WAF

  package "VPC (2 AZs, 1 NAT Gateway)" {
    package "Public Subnets" {
      component "NAT Gateway (1x AZ)" as NAT
    }
    package "Private Subnets (Egress)" {
      component "Internal NLB\n(TCP:80 -> 8000, /api/health)" as NLB
      component "ECS Fargate Service\n(desiredCount=1, 0.25vCPU/0.5GB)\n[Broad IAM + Plaintext Env Secrets]" as ECS
      component "CodeBuild\n(privileged Docker -> ECR)" as CB
    }
    package "Isolated Subnets" {
      database "RDS PostgreSQL 16\n(db.t4g.micro, Single-AZ)\n[No rds.force_ssl, 1d backup]" as RDS
    }
  }

  component "S3 Document Bucket\n(SSE-S3, Block Public Access)" as S3DOC
  component "ECR (medikiosk-app)" as ECR
  component "Secrets Manager\n(3 secrets, No Rotation)" as SM
  component "CloudWatch\n(Dashboard + Logs; Alarms OFF)" as CW
}

cloud "External LLM APIs\n(Gemini / OpenAI)" as LLM

User --> CF : HTTPS
CF --> S3FE : OAC (/*)
CF --> APIGW : HTTPS (/api/*)
WAF ..> APIGW : Not Associated (G3)
APIGW --> NLB : VPC Link
NLB --> ECS : TCP:8000
ECS --> RDS : TCP:5432 (No TLS enforced)
ECS --> S3DOC : S3 API (Broad IAM G1)
ECS ..> SM : Plaintext Env in Phase 1 (G2)
ECS --> NAT : Egress
NAT --> LLM : HTTPS
CB --> ECR : Push Image
ECS --> CW : Logs
@enduml
```

---

## Pillar Scorecard

| Pillar | Total BPs | I | PI | NI | NA | CD | Critical | High | Medium | Low | Maturity (1–5) | Key Summary |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| **Security** | 52 | 4 | 35 | 8 | 1 | 4 | 1 | 10 | 26 | 6 | **2 / 5 (Developing)** | Strong network tiering & S3 defaults undermined by plaintext ECS secrets (`F-01`), unauthenticated `/api/auth/token` (`F-02`), broad managed IAM (`F-03`), `rds.force_ssl` off (`F-04`), and missing rotation/WAF/logs. |
| **Reliability** | 63 | 2 | 34 | 21 | 3 | 3 | 0 | 17 | 31 | 7 | **2 / 5 (Developing)** | Clean domain architecture and ECS rollback undermined by Single-AZ RDS/ECS/NAT (`F-05`), HTTP 200 DB failure health check (`F-06`), disabled CloudWatch alarms (`F-07`), and 1-day/unverified backups (`F-08`). |
| **In-Scope Total** | **115** | **6** | **69** | **29** | **4** | **7** | **1** | **27** | **57** | **13** | **2.0 / 5 (Developing)** | `cloud-foundations` and non-scoped pillars (`operational-excellence`, `performance-efficiency`, `cost-optimization`, `sustainability`) excluded by pillar-scoped review mode. |

---

## Per-Question Assessment

| Capability | Pillar | Question Title | BPs | I | PI | NI | NA | CD | C | H | M | L | Risk Rating |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| SEC01 | Security | Securely operate your workload | 7 | 1 | 4 | 1 | 0 | 1 | 0 | 1 | 4 | 0 | **High** |
| SEC02 | Security | Identity management | 5 | 0 | 2 | 3 | 0 | 0 | 1 | 3 | 1 | 0 | **Critical** |
| SEC03 | Security | Permissions management | 5 | 0 | 3 | 0 | 1 | 1 | 0 | 1 | 1 | 1 | **High** |
| SEC04 | Security | Detection | 2 | 0 | 1 | 1 | 0 | 0 | 0 | 1 | 1 | 0 | **High** |
| SEC05 | Security | Protecting networks | 4 | 1 | 2 | 1 | 0 | 0 | 0 | 0 | 3 | 0 | **Medium** |
| SEC06 | Security | Protecting compute | 5 | 1 | 4 | 0 | 0 | 0 | 0 | 0 | 3 | 1 | **Medium** |
| SEC07 | Security | Data classification | 4 | 0 | 3 | 1 | 0 | 0 | 0 | 2 | 2 | 0 | **High** |
| SEC08 | Security | Protecting data at rest | 4 | 1 | 3 | 0 | 0 | 0 | 0 | 1 | 2 | 0 | **High** |
| SEC09 | Security | Protecting data in transit | 3 | 0 | 3 | 0 | 0 | 0 | 0 | 1 | 1 | 1 | **High** |
| SEC10 | Security | Incident response | 5 | 0 | 3 | 1 | 0 | 1 | 0 | 0 | 3 | 1 | **Medium** |
| SEC11 | Security | Application security | 8 | 0 | 7 | 0 | 0 | 1 | 0 | 0 | 5 | 2 | **Medium** |
| REL01 | Reliability | Manage service quotas and constraints | 6 | 0 | 2 | 3 | 1 | 0 | 0 | 0 | 3 | 2 | **Medium** |
| REL02 | Reliability | Plan your network topology | 2 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 1 | 0 | **Medium** |
| REL03 | Reliability | Design your workload service architecture | 3 | 2 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | **Low** |
| REL04 | Reliability | Design interactions in a distributed system to prevent failures | 4 | 0 | 2 | 0 | 0 | 2 | 0 | 0 | 1 | 1 | **Medium** |
| REL05 | Reliability | Design interactions in a distributed system to mitigate or withstand failures | 7 | 0 | 7 | 0 | 0 | 0 | 0 | 1 | 5 | 1 | **High** |
| REL06 | Reliability | Monitor workload resources | 7 | 0 | 3 | 4 | 0 | 0 | 0 | 2 | 5 | 0 | **High** |
| REL07 | Reliability | Design your workload to adapt to changes in demand | 4 | 0 | 3 | 1 | 0 | 0 | 0 | 2 | 2 | 0 | **High** |
| REL08 | Reliability | Implement change | 5 | 0 | 4 | 1 | 0 | 0 | 0 | 0 | 4 | 1 | **Medium** |
| REL09 | Reliability | Back up data | 5 | 0 | 3 | 2 | 0 | 0 | 0 | 3 | 2 | 0 | **High** |
| REL10 | Reliability | Use fault isolation to protect your workload | 3 | 0 | 1 | 2 | 0 | 0 | 0 | 2 | 1 | 0 | **High** |
| REL11 | Reliability | Design your workload to withstand component failures | 7 | 0 | 4 | 3 | 0 | 0 | 0 | 5 | 2 | 0 | **High** |
| REL12 | Reliability | Test reliability | 5 | 0 | 2 | 2 | 0 | 1 | 0 | 0 | 3 | 1 | **Medium** |
| REL13 | Reliability | Plan for Disaster Recovery (DR) | 5 | 0 | 1 | 3 | 1 | 0 | 0 | 2 | 2 | 0 | **High** |

---

## Compact Best Practice Ledger

| BP ID | Pillar | Status | Risk | Shard | Finding / Notes |
|---|---|---|---|---|---|
| SEC01-BP01 | Security | Not Implemented | High | S07 | F-09 (Single AWS account `368138022407`) |
| SEC01-BP02 | Security | Partially Implemented | Medium | S07 | F-14 (No Config conformance / Security Hub) |
| SEC01-BP03 | Security | Partially Implemented | Medium | S07 | F-10 (WAF off; GuardDuty/Inspector absent) |
| SEC01-BP04 | Security | Implemented | — | S07 | Managed Fargate/RDS/S3/CF/APIGW |
| SEC01-BP05 | Security | Partially Implemented | Medium | S08 | F-13 (Manual CDK deploys; no IaC policy gate) |
| SEC01-BP06 | Security | Partially Implemented | Medium | S08 | F-14 (No formal STRIDE threat model) |
| SEC01-BP07 | Security | Cannot Determine | — | S08 | Team process not observable in repo |
| SEC02-BP01 | Security | Partially Implemented | Medium | S01 | F-11 (RBAC roles exist; incomplete lifecycle) |
| SEC02-BP02 | Security | Partially Implemented | High | S01 | F-02 (Static env keys in Phase 1; no Cognito) |
| SEC02-BP03 | Security | Not Implemented | Critical | S01 | F-01 (`secretsManagerEnabled=false` plaintext) |
| SEC02-BP04 | Security | Not Implemented | High | S01 | F-02 (`/api/auth/token` unauthenticated mint) |
| SEC02-BP05 | Security | Not Implemented | High | S01 | F-02 (Zero Secrets Manager rotation schedules) |
| SEC03-BP01 | Security | Partially Implemented | High | S02 | F-03 (3 broad AWS managed policies on TaskRole) |
| SEC03-BP02 | Security | Partially Implemented | Medium | S02 | F-11 (Hardcoded Python RBAC sets) |
| SEC03-BP03 | Security | Partially Implemented | Low | S02 | F-22 (No IAM Access Analyzer / Config alerts) |
| SEC03-BP04 | Security | Not Applicable | — | S02 | Single-account deployment |
| SEC03-BP05 | Security | Cannot Determine | — | S02 | No third-party IAM trust in repo |
| SEC04-BP01 | Security | Partially Implemented | High | S06 | F-07 (No VPC Flow, RDS, S3, CF, or CloudTrail logs) |
| SEC04-BP02 | Security | Not Implemented | Medium | S06 | F-14 (`monitoringAlarmsEnabled=false`) |
| SEC05-BP01 | Security | Implemented | — | S03 | Public/Private/Isolated VPC + CF OAC + VPC Link |
| SEC05-BP02 | Security | Partially Implemented | Medium | S03 | F-10 (`allowAllOutbound: true`; no DNS firewall) |
| SEC05-BP03 | Security | Not Implemented | Medium | S03 | F-10 (WAF WebACL unassociated in Phase 1) |
| SEC05-BP04 | Security | Partially Implemented | Medium | S03 | F-13 (No `cfn-guard`/CDK Nag in CI/CD) |
| SEC06-BP01 | Security | Partially Implemented | Medium | S09 | F-13 (No Inspector CVE gates in pipeline) |
| SEC06-BP02 | Security | Partially Implemented | Medium | S09 | F-13 (Floating `3.11-slim` + `MUTABLE` ECR tags) |
| SEC06-BP03 | Security | Implemented | — | S09 | Non-root Fargate; no SSH/RDP or ECS Exec |
| SEC06-BP04 | Security | Partially Implemented | Medium | S09 | F-13 (Unsigned ECR images; no AWS Signer) |
| SEC06-BP05 | Security | Partially Implemented | Low | S09 | F-23 (No scheduled base rebuild / auto-remediate) |
| SEC07-BP01 | Security | Partially Implemented | Medium | S10 | F-12 (No formal policy or CDK `Classification` tags) |
| SEC07-BP02 | Security | Partially Implemented | High | S10 | F-04 (PHI RDS lacks `rds.force_ssl` / tiered CMK) |
| SEC07-BP03 | Security | Not Implemented | Medium | S10 | F-12 (No Amazon Macie or CW log masking) |
| SEC07-BP04 | Security | Partially Implemented | High | S10 | F-08 (`versioned: false`, `DESTROY`, no Lifecycle/Lock) |
| SEC08-BP01 | Security | Partially Implemented | Medium | S04 | F-12 (S3/RDS lack CMKs & key rotation monitoring) |
| SEC08-BP02 | Security | Implemented | — | S04 | Default AES256/RDS `storageEncrypted` active |
| SEC08-BP03 | Security | Partially Implemented | Medium | S04 | F-12 (No Config drift / GuardDuty / immutable vault) |
| SEC08-BP04 | Security | Partially Implemented | High | S04 | F-03 (Unversioned `DocBucket` + `S3FullAccess`/`RDSFull`) |
| SEC09-BP01 | Security | Partially Implemented | Low | S05 | F-24 (Default AWS TLS; no ACM domain/Private CA) |
| SEC09-BP02 | Security | Partially Implemented | High | S05 | F-04 (`enforceSslEnabled=false`; NLB->ECS TCP:8000) |
| SEC09-BP03 | Security | Partially Implemented | Medium | S05 | F-11 (No API GW authorizer or east-west auth) |
| SEC10-BP01 | Security | Partially Implemented | Medium | S11 | F-15 (No dual-contact on-call directory/SNS) |
| SEC10-BP02 | Security | Partially Implemented | Medium | S11 | F-15 (Incident plan lacks RACI & breach SLAs) |
| SEC10-BP03 | Security | Not Implemented | Medium | S11 | F-15 (No tested incident response playbooks) |
| SEC10-BP04 | Security | Cannot Determine | — | S11 | No game-day / simulation records in repo |
| SEC10-BP05 | Security | Partially Implemented | Low | S11 | F-25 (No formal blameless RCA template/tracking) |
| SEC11-BP01 | Security | Partially Implemented | Low | S12 | F-26 (No formal security champions/training log) |
| SEC11-BP02 | Security | Partially Implemented | Medium | S12 | F-13 (`/api/auth/token` auth gap; no infra lint) |
| SEC11-BP03 | Security | Partially Implemented | Medium | S12 | F-13 (Missing SBOM/SCA/DAST/IaC gates) |
| SEC11-BP04 | Security | Cannot Determine | — | S12 | No penetration test reports in repo |
| SEC11-BP05 | Security | Partially Implemented | Low | S13 | F-27 (Branch protection / `infra/` PR checklist) |
| SEC11-BP06 | Security | Partially Implemented | Medium | S13 | F-13 (Direct public PyPI/npm; no CodeArtifact) |
| SEC11-BP07 | Security | Partially Implemented | Medium | S13 | F-13 (Manual CLI deploy; mutable `:latest` tags) |
| SEC11-BP08 | Security | Partially Implemented | Medium | S13 | F-13 (No `privileged:true` CodeBuild alerts) |
| REL01-BP01 | Reliability | Partially Implemented | Low | S22 | F-28 (Partial Free Tier list; incomplete quotas) |
| REL01-BP02 | Reliability | Not Applicable | — | S22 | Single-account, single-Region constraint |
| REL01-BP03 | Reliability | Partially Implemented | Medium | S22 | F-17 (Sync OCR/LLM behind 29s API GW timeout) |
| REL01-BP04 | Reliability | Not Implemented | Medium | S23 | F-19 (No Service Quota / DB connection alarms) |
| REL01-BP05 | Reliability | Not Implemented | Low | S23 | F-29 (No automated Quota Monitor alerting) |
| REL01-BP06 | Reliability | Not Implemented | Medium | S23 | F-19 (Zero failover quota headroom modeled) |
| REL02-BP01 | Reliability | Partially Implemented | Medium | S24 | F-10 (WAF unassociated; no Route 53 failover) |
| REL02-BP02 | Reliability | Not Applicable | — | S24 | Cloud-only architecture (no on-prem links) |
| REL03-BP01 | Reliability | Partially Implemented | Low | S24 | F-30 (Single backend ECS service; SPA separate) |
| REL03-BP02 | Reliability | Implemented | — | S24 | Bounded Clean Architecture domain modules |
| REL03-BP03 | Reliability | Implemented | — | S24 | Versioned OpenAPI + Pydantic/TS contracts |
| REL04-BP01 | Reliability | Partially Implemented | Low | S25 | F-31 (Docs list deps; formal SLAs incomplete) |
| REL04-BP02 | Reliability | Partially Implemented | Medium | S25 | F-17 (No SQS/Step Functions for async OCR/LLM) |
| REL04-BP03 | Reliability | Cannot Determine | — | S25 | No large control-plane constant-work loop |
| REL04-BP04 | Reliability | Cannot Determine | — | S25 | Client idempotency keys not observed |
| REL05-BP01 | Reliability | Partially Implemented | Medium | S20 | F-17 (RDS single-AZ hard dependency; no breaker) |
| REL05-BP02 | Reliability | Partially Implemented | Medium | S20 | F-10 (`1000 rps` API GW; per-IP WAF inactive) |
| REL05-BP03 | Reliability | Partially Implemented | Medium | S20 | F-17 (Gemini retries lack backoff/jitter & retry 400) |
| REL05-BP04 | Reliability | Partially Implemented | High | S20 | F-06 (`/api/health` returns 200 on DB failure) |
| REL05-BP05 | Reliability | Partially Implemented | Medium | S21 | F-17 (Gemini/asyncpg lack explicit timeouts) |
| REL05-BP06 | Reliability | Partially Implemented | Medium | S21 | F-17 (`InMemoryCacheAdapter` non-shared cache) |
| REL05-BP07 | Reliability | Partially Implemented | Low | S21 | F-32 (Static env flags; no runtime AppConfig) |
| REL06-BP01 | Reliability | Partially Implemented | High | S15 | F-07 (Alarms & Container Insights disabled) |
| REL06-BP02 | Reliability | Partially Implemented | Medium | S15 | F-16 (7d log expiry; no derived metric filters) |
| REL06-BP03 | Reliability | Not Implemented | High | S15 | F-07 (Zero alarms or SNS alerts in Phase 1) |
| REL06-BP04 | Reliability | Not Implemented | Medium | S15 | F-16 (No auto-scaling or alarm remediation) |
| REL06-BP05 | Reliability | Partially Implemented | Medium | S16 | F-16 (7-day retention blocks trend analysis) |
| REL06-BP06 | Reliability | Not Implemented | Medium | S16 | F-16 (No clinical KPIs/SLIs or review cadence) |
| REL06-BP07 | Reliability | Not Implemented | Medium | S16 | F-16 (No X-Ray or ADOT distributed tracing) |
| REL07-BP01 | Reliability | Partially Implemented | High | S26 | F-05 (Static ECS `desiredCount=1`; manual CLI) |
| REL07-BP02 | Reliability | Partially Implemented | Medium | S26 | F-16 (`/api/health` 200 masks RDS; alarms off) |
| REL07-BP03 | Reliability | Not Implemented | High | S26 | F-05 (No ECS `autoScaleTaskCount` policies) |
| REL07-BP04 | Reliability | Partially Implemented | Medium | S26 | F-21 (Local SSE script only; no full load test) |
| REL08-BP01 | Reliability | Partially Implemented | Low | S27 | F-33 (Docs lack executable/SSM rollback runbooks) |
| REL08-BP02 | Reliability | Partially Implemented | Medium | S27 | F-13 (No staging E2E gate in CodeBuild/CDK) |
| REL08-BP03 | Reliability | Not Implemented | Medium | S27 | F-21 (No FIS/Resilience Hub test in pipeline) |
| REL08-BP04 | Reliability | Partially Implemented | Medium | S27 | F-13 (Mutable `:latest` tags; no CFN drift check) |
| REL08-BP05 | Reliability | Partially Implemented | Medium | S27 | F-13 (Manual CDK deploys; no `cfn-guard` lint) |
| REL09-BP01 | Reliability | Partially Implemented | High | S19 | F-08 (`DocBucket` unversioned; `DESTROY`; 1d RDS) |
| REL09-BP02 | Reliability | Partially Implemented | High | S19 | F-03 (`RDSFullAccess`/`S3FullAccess`; no backup separation) |
| REL09-BP03 | Reliability | Partially Implemented | Medium | S19 | F-20 (No `DocBucket` backup plan/failure alerts) |
| REL09-BP04 | Reliability | Not Implemented | Medium | S19 | F-20 (No periodic RDS/S3 restore verification) |
| REL09-BP05 | Reliability | Not Implemented | High | S19 | F-08 (No Backup Vault Lock, Object Lock, deletionProt) |
| REL10-BP01 | Reliability | Not Implemented | High | S14 | F-05 (Single-AZ RDS, 1 ECS task, 1 NAT GW) |
| REL10-BP02 | Reliability | Partially Implemented | High | S14 | F-05 (Single-AZ RDS/NAT lack tested auto-recovery) |
| REL10-BP03 | Reliability | Not Implemented | Medium | S14 | F-18 (No bulkhead separation for OCR/LLM/triage) |
| REL11-BP01 | Reliability | Partially Implemented | High | S17 | F-06 (`/api/health` returns 200 on DB error; alarms off) |
| REL11-BP02 | Reliability | Partially Implemented | High | S17 | F-05 (No Multi-AZ RDS, ECS>=2, or 2nd NAT GW) |
| REL11-BP03 | Reliability | Partially Implemented | High | S17 | F-05 (No ECS auto-scaling or Multi-AZ DB failover) |
| REL11-BP04 | Reliability | Partially Implemented | Medium | S17 | F-18 (Single ECS/RDS requires control-plane launch) |
| REL11-BP05 | Reliability | Not Implemented | High | S18 | F-05 (Zero pre-provisioned N-1 AZ spare capacity) |
| REL11-BP06 | Reliability | Not Implemented | High | S18 | F-07 (`monitoringAlarmsEnabled=false` — zero alerts) |
| REL11-BP07 | Reliability | Not Implemented | Medium | S18 | F-18 (No uptime SLA target or SLO tracking) |
| REL12-BP01 | Reliability | Not Implemented | Medium | S28 | F-21 (No failure investigation playbooks) |
| REL12-BP02 | Reliability | Partially Implemented | Low | S28 | F-34 (Logs past incidents; no formal COE SOP) |
| REL12-BP03 | Reliability | Partially Implemented | Medium | S28 | F-21 (No SLO load tests on AWS infra) |
| REL12-BP04 | Reliability | Not Implemented | Medium | S28 | F-21 (No AWS FIS chaos engineering tests) |
| REL12-BP05 | Reliability | Cannot Determine | — | S28 | No game-day schedule records in repo |
| REL13-BP01 | Reliability | Not Implemented | High | S29 | F-08 (No formal RTO/RPO targets defined) |
| REL13-BP02 | Reliability | Partially Implemented | High | S29 | F-08 (Single-AZ RDS, unversioned S3, no DR plan) |
| REL13-BP03 | Reliability | Not Implemented | Medium | S29 | F-20 (Never exercised failover/DR restore test) |
| REL13-BP04 | Reliability | Not Applicable | — | S29 | Single-Region `ap-southeast-2` constraint |
| REL13-BP05 | Reliability | Not Implemented | Medium | S29 | F-20 (No Multi-AZ failover or SSM DR automation) |

**Evidence ledger:** [`aws-well-architected-review-ledger/index.md`](aws-well-architected-review-ledger/index.md) (`S01.md`–`S29.md`; 115 of 115 rows verified `mcp_read`, `unverified: 0`).

---

## Critical and High Risk Findings

### F-01 [Critical] Plaintext Secrets and Hardcoded Credentials in ECS Task Definition
- **Affected Best Practices:** `SEC02-BP03` (`Not Implemented`, `Critical`)
- **Risk Rating:** **Critical** (`Impact Severe, Likelihood High`)
- **Framework Benchmark (`SEC02-BP03`):** Outcome: *"Your remaining long-term secrets are stored encrypted and rotated automatically."* Anti-pattern hit: *"Teams store long-term credentials in source code or configuration files."*
- **Observed Evidence:** `infra/cdk.json:20`, `infra/lib/ecs-stack.ts:133-139`, `infra/lib/secrets-stack.ts:21-52`
- **Issue & Blast Radius:** Phase 1 deploys with `secretsManagerEnabled: false`, causing `EcsStack` to unwrap the RDS master password via `.unsafeUnwrap()` directly into a plaintext `DATABASE_URL` environment variable and hardcode static placeholder `API_KEY` and `JWT_SECRET_KEY` strings inside the ECS Task Definition `environment` map. Anyone able to read CloudFormation templates, run `ecs:DescribeTaskDefinition`, or inspect ECS console task metadata receives full database credentials and JWT signing keys, enabling silent clinical PHI exfiltration and forged clinician tokens.
- **Recommendation:** Set `secretsManagerEnabled: true` in `infra/cdk.json` (and remove fallback hardcoded literals from `infra/lib/ecs-stack.ts`) so Fargate retrieves `DB_SECRET_JSON`, `API_KEY`, and `JWT_SECRET_KEY` exclusively at runtime via `ecs.Secret.fromSecretsManager(...)`, then immediately rotate all three secrets.
- **Effort & AWS Services:** **Low (< 1 hour CDK change + deploy + rotation)** · AWS Secrets Manager, Amazon ECS Fargate, AWS KMS.

---

### F-02 [High] Unauthenticated JWT Issuance, Missing Centralized IdP, and Unrotated Secrets
- **Affected Best Practices:** `SEC02-BP02` (`Partially Implemented`, `High`), `SEC02-BP04` (`Not Implemented`, `High`), `SEC02-BP05` (`Not Implemented`, `High`)
- **Risk Rating:** **High** (`Impact Severe, Likelihood Medium`)
- **Framework Benchmark:** `SEC02-BP04` Outcome: *"Your workloads authenticate users against one identity provider that serves as the source of truth."* Anti-pattern hit: *"Teams build a separate authentication system for each application."* · `SEC02-BP05` Anti-pattern hit: *"Teams hold long-term credentials without rotating them on any schedule."*
- **Observed Evidence:** `MediKiosk2.0/src/medikiosk/api/routes/auth.py:74-94`, `MediKiosk2.0/src/medikiosk/api/dependencies/auth.py:115-250`, `infra/lib/secrets-stack.ts:9-11,21-52`, `infra/lib/ecs-stack.ts:136-138`
- **Issue & Blast Radius:** `POST /api/auth/token` mints HS256 JWTs for any caller-supplied `client_id` and `role` in `ALLOWED_ROLES` without verifying a password, API credential, or centralized Identity Provider (IdP) assertion. Any unauthenticated client reaching `/api/auth/token` can escalate to privileged clinical/admin roles and inspect PHI. Simultaneously, `SecretsStack` provisions `dbSecret`, `apiKeySecret`, and `jwtSecret` without automatic rotation schedules, leaving static long-lived secrets active indefinitely.
- **Recommendation:** Disable unauthenticated role minting in `/api/auth/token`, integrate **Amazon Cognito User Pools** (Authorization Code + PKCE for browser users, client credentials for kiosk devices) with JWKS RS256 verification in FastAPI/API Gateway, enable 30–90 day automatic Secrets Manager rotation for RDS/JWT/API keys, and migrate RDS connections toward IAM DB authentication or rotated secrets.
- **Effort & AWS Services:** **Medium (1–2 weeks for Cognito integration; < 1 day to lock `/api/auth/token` & add rotation)** · Amazon Cognito, AWS Secrets Manager, AWS Lambda (rotation).

---

### F-03 [High] Overly Broad AWS Managed Policies Attached to ECS Task Role
- **Affected Best Practices:** `SEC03-BP01` (`Partially Implemented`, `High`), `SEC08-BP04` (`Partially Implemented`, `High`), `REL09-BP02` (`Partially Implemented`, `High`)
- **Risk Rating:** **High** (`Impact Severe, Likelihood Medium`)
- **Framework Benchmark:** `SEC03-BP01` Outcome: *"Each of your workload components or services runs under a distinct identity scoped to the permissions its function requires."* Anti-pattern hit: *"Services deploy with broad permissions rather than function-specific access."* · `REL09-BP02` Outcome: *"Access to backups and restoration tooling is separated from access to the production data itself."*
- **Observed Evidence:** `infra/lib/ecs-stack.ts:87-108`, `infra/cdk.json:20`, `infra/lib/storage-stack.ts:44-60`
- **Issue & Blast Radius:** When `secretsManagerEnabled: false`, `EcsStack` attaches `AmazonS3FullAccess`, `AmazonRDSFullAccess`, and `SecretsManagerReadWrite` directly to `taskRole`. Any application SSRF, prompt-injection exploit, or container compromise gains unrestricted control over all S3 buckets (including frontend and clinical backups), RDS instance deletion/snapshot manipulation, and every secret in account `368138022407`, violating both least privilege and separation between production runtime roles and backup/restore permissions.
- **Recommendation:** Enable `secretsManagerEnabled: true` so `EcsStack` switches to scoped inline IAM policies (`s3:GetObject`/`PutObject`/`DeleteObject` on `DocBucket` ARN only and `secretsmanager:GetSecretValue` on specific secret ARNs), and keep all RDS/backup administrative APIs strictly excluded from the runtime task role.
- **Effort & AWS Services:** **Low (< 1 day)** · AWS IAM, Amazon ECS, Amazon S3, AWS Secrets Manager.

---

### F-04 [High] Unencrypted RDS Transit and Plaintext Internal NLB-to-ECS Communication
- **Affected Best Practices:** `SEC09-BP02` (`Partially Implemented`, `High`), `SEC07-BP02` (`Partially Implemented`, `High`)
- **Risk Rating:** **High** (`Impact Moderate, Likelihood High`)
- **Framework Benchmark:** `SEC09-BP02` Outcome: *"You encrypt internal traffic within your environment according to your security requirements."* · `SEC07-BP02` Anti-pattern hit: *"Teams apply the same controls to all data, over-provisioning for low-sensitivity data and underprotecting the most sensitive."*
- **Observed Evidence:** `infra/lib/database-stack.ts:34-43`, `infra/cdk.json:22`, `infra/lib/ecs-stack.ts:194-212`, `infra/lib/storage-stack.ts:22-41`
- **Issue & Blast Radius:** Although CloudFront and S3 enforce HTTPS/TLS externally, Phase 1 sets `enforceSslEnabled: false` (`infra/cdk.json:22`), omitting `rds.force_ssl = 1` from the PostgreSQL 16 parameter group so RDS accepts unencrypted TCP connections carrying patient PHI. Additionally, the internal Network Load Balancer forwards traffic to ECS on plaintext `TCP:80 -> 8000` (`infra/lib/ecs-stack.ts:194-212`), and PHI `DocBucket` lacks sensitivity-tiered CMK/Object Lock differentiation versus the public `FrontendBucket`.
- **Recommendation:** Immediately enable `enforceSslEnabled: true` (`rds.force_ssl = 1`) and enforce `?ssl=require` on `DATABASE_URL` (`MediKiosk2.0/src/medikiosk/adapters/config.py:254-269`), upgrade the internal load balancer/target listener to TLS (e.g., ALB/NLB TLS with ACM/Private CA to FastAPI TLS), and apply sensitivity-tiered KMS CMKs on PHI stores.
- **Effort & AWS Services:** **Low (`enforceSslEnabled=true`) to Medium (internal TLS)** · Amazon RDS, Elastic Load Balancing (ALB/NLB), AWS ACM / Private CA, AWS KMS.

---

### F-05 [High] Single-AZ Architecture, Static Single-Task Compute, and Lack of Static Stability
- **Affected Best Practices:** `REL10-BP01` (`Not Implemented`, `High`), `REL10-BP02` (`Partially Implemented`, `High`), `REL11-BP02` (`Partially Implemented`, `High`), `REL11-BP03` (`Partially Implemented`, `High`), `REL11-BP05` (`Not Implemented`, `High`), `REL07-BP01` (`Partially Implemented`, `High`), `REL07-BP03` (`Not Implemented`, `High`)
- **Risk Rating:** **High** (`Impact Severe, Likelihood Medium`)
- **Framework Benchmark:** `REL10-BP01` Anti-pattern hit: *"Teams run a production workload in a single Availability Zone."* · `REL11-BP05` Outcome: *"Capacity to absorb a failure is provisioned before the failure, not requested during it."* · `REL07-BP03` Anti-pattern hit: *"Teams provision a fixed number of resources and treat elastic capacity as static."*
- **Observed Evidence:** `infra/lib/database-stack.ts:62`, `infra/cdk.json:19`, `infra/lib/ecs-stack.ts:47-54,172-183`, `infra/lib/vpc-stack.ts:25`
- **Issue & Blast Radius:** Even though `VpcStack` spans two Availability Zones, Phase 1 configures `multiAzEnabled: false` (`multiAz: false` on RDS), pins ECS Fargate to `desiredCount: 1` (`0.25 vCPU / 512 MiB`) with zero `autoScaleTaskCount` policies, and deploys `natGateways: 1` (`infra/lib/vpc-stack.ts:25`). Any single AZ outage, RDS maintenance event, single Fargate task OOM crash, or NAT AZ disruption renders the entire clinical screening API offline and blocks outbound Gemini/ABDM LLM calls, while relying on slow control-plane task replacement rather than pre-provisioned data-plane capacity.
- **Recommendation:** Set `multiAzEnabled: true` for Multi-AZ RDS automatic standby failover, increase `natGateways: 2` (one per AZ), raise ECS `desiredCount >= 2` distributed across 2 AZs sized for N-1 zone loss, and configure Application Auto Scaling (`minCapacity >= 2`, `maxCapacity >= 4`) on CPU/request targets.
- **Effort & AWS Services:** **Medium (1–2 days CDK + validation)** · Amazon RDS Multi-AZ, Amazon ECS Fargate, AWS Application Auto Scaling, Amazon VPC NAT Gateway.

---

### F-06 [High] Silent Application Health Check Masking Database Failures
- **Affected Best Practices:** `REL11-BP01` (`Partially Implemented`, `High`), `REL05-BP04` (`Partially Implemented`, `High`)
- **Risk Rating:** **High** (`Impact Moderate, Likelihood High`)
- **Framework Benchmark:** `REL05-BP04` Outcome: *"Your impaired resources are removed from request routing rather than left to add latency and errors."* Anti-pattern hit: *"Faulty resources are left in rotation during grey failures that emit both successes and errors."* · `REL11-BP01` Outcome: *"You monitor every workload component independently across the application, infrastructure, and network layers."*
- **Observed Evidence:** `MediKiosk2.0/src/medikiosk/api/routes/health.py:44-52`, `infra/lib/ecs-stack.ts:160-169,205-211`
- **Issue & Blast Radius:** Both the ECS container `HEALTHCHECK` (`Dockerfile:31`) and the NLB target group health check (`ecs-stack.ts:205-211`) probe `GET /api/health`. However, `health.py:44-52` explicitly catches PostgreSQL query errors (`SELECT 1`) and still returns **HTTP 200** with `{"status": "ok", "database": "error"}`. Consequently, an ECS task that loses DB connectivity or connection pool health remains marked `Healthy` in NLB target rotation, serving 500 errors to patients instead of failing fast.
- **Recommendation:** Update `/api/health` (or split `/api/live` vs. `/api/ready` for NLB target probes) to return HTTP `503 Service Unavailable` whenever critical database readiness fails so NLB drains and replaces impaired tasks automatically.
- **Effort & AWS Services:** **Low (< 1 day app edit + unit/integration test)** · Elastic Load Balancing (NLB), Amazon ECS, FastAPI.

---

### F-07 [High] Disabled CloudWatch Alarms, SNS Alerting, Container Insights, and Missing Telemetry
- **Affected Best Practices:** `SEC04-BP01` (`Partially Implemented`, `High`), `REL06-BP01` (`Partially Implemented`, `High`), `REL06-BP03` (`Not Implemented`, `High`), `REL11-BP06` (`Not Implemented`, `High`)
- **Risk Rating:** **High** (`Impact Moderate, Likelihood High`)
- **Framework Benchmark:** `SEC04-BP01` Anti-pattern hit: *"Teams enable logging on some components but leave others silent, which creates blind spots during investigations."* · `REL06-BP03` Outcome: *"When an alarm threshold is breached, the appropriate personnel and systems are notified promptly."*
- **Observed Evidence:** `infra/lib/monitoring-stack.ts:29,32-90,92-224`, `infra/cdk.json:21`, `infra/lib/ecs-stack.ts:41-44,111-115`, `infra/lib/api-gateway-stack.ts:28-51`, `infra/lib/vpc-stack.ts:23-44`
- **Issue & Blast Radius:** Phase 1 sets `monitoringAlarmsEnabled: false`, creating only a passive CloudWatch dashboard while disabling Container Insights (`ecs-stack.ts:42`), the KMS-encrypted SNS alert topic, and all four CloudWatch alarms (NLB unhealthy hosts, RDS CPU, API Gateway 5XX, ECS running tasks). Furthermore, `ApiGatewayStack` sets `metricsEnabled: false`, and VPC Flow Logs, RDS PostgreSQL error/audit logs, S3 server access logs, CloudFront standard logs, and CloudTrail S3 data events are not configured—leaving both availability outages and PHI access anomalies undetected.
- **Recommendation:** Enable `monitoringAlarmsEnabled: true` and subscribe on-call responders to the SNS topic; turn on API Gateway `metricsEnabled: true`, RDS Enhanced Monitoring + PostgreSQL logs, VPC Flow Logs, S3/CloudFront access logs, CloudTrail data events for `DocBucket`, and CloudWatch Synthetics endpoint canaries.
- **Effort & AWS Services:** **Low–Medium (1–3 days)** · Amazon CloudWatch (Alarms, Container Insights, Synthetics), Amazon SNS, Amazon VPC Flow Logs, AWS CloudTrail.

---

### F-08 [High] Short Backup Retention, Unversioned/Deletable PHI Stores, and Undefined RTO/RPO
- **Affected Best Practices:** `SEC07-BP04` (`Partially Implemented`, `High`), `REL09-BP01` (`Partially Implemented`, `High`), `REL09-BP05` (`Not Implemented`, `High`), `REL13-BP01` (`Not Implemented`, `High`), `REL13-BP02` (`Partially Implemented`, `High`)
- **Risk Rating:** **High** (`Impact Severe, Likelihood Medium`)
- **Framework Benchmark:** `REL09-BP05` Outcome: *"Every critical data source has at least one recovery path whose backup data is protected by service-enforced deletion controls."* · `REL13-BP01` Anti-pattern hit: *"Teams set no recovery objectives, or pick arbitrary values with no link to business impact."*
- **Observed Evidence:** `infra/lib/storage-stack.ts:22-30`, `infra/lib/database-stack.ts:62-67`, `MediKiosk2.0/docs/OPERATIONS.md:33,41`, `MediKiosk2.0/src/medikiosk/adapters/storage/s3.py:173-195`
- **Issue & Blast Radius:** No formal RTO or RPO targets are defined for this high-criticality clinical workload (`REL13-BP01`). `DocBucket` disables S3 versioning (`versioned: false`) and sets `autoDeleteObjects: true` with `RemovalPolicy.DESTROY`, exposing uploaded clinical documents to accidental deletion, overwrites, or ransomware without object history or S3 Object Lock. RDS configures only 1-day automated backups with `deletionProtection: false` and `RemovalPolicy.DESTROY`, with no AWS Backup Vault Lock or GuardDuty Backup Malware Protection.
- **Recommendation:** Establish formal clinical RTO/RPO targets; switch production `DocBucket` and RDS to `RemovalPolicy.RETAIN`, enable `deletionProtection: true` and `backupRetention` >= 14–35 days on RDS, enable S3 versioning + Lifecycle policies + S3 Object Lock (Governance/Compliance) on `DocBucket`, and enroll both in AWS Backup with Vault Lock.
- **Effort & AWS Services:** **Medium (2–3 days)** · AWS Backup (Vault Lock), Amazon S3 (Versioning, Object Lock, Lifecycle), Amazon RDS, Amazon GuardDuty Malware Protection.

---

### F-09 [High] Single-Account Environment Mixing Without Workload Isolation
- **Affected Best Practices:** `SEC01-BP01` (`Not Implemented`, `High`)
- **Risk Rating:** **High** (`Impact Severe, Likelihood Medium`)
- **Framework Benchmark (`SEC01-BP01`):** Outcome: *"Your workloads run in separate accounts organized by environment and business criticality, so a failure or unauthorized access in one cannot reach another."* Anti-pattern hit: *"Development, staging, and production share one account, so a change in one environment affects the others."*
- **Observed Evidence:** `infra/bin/medikiosk-infra.ts:26-29`, `infra/lib/types.ts:24-27`, `infra/ARCHITECTURE.md:4,11-19`
- **Issue & Blast Radius:** All CDK stacks deploy into a single AWS account/project (`368138022407`) without environment separation between dev, staging, and production. While aligned with the current single-project "New AWS Experience" baseline constraints, running non-production tests alongside production PHI shares account IAM blast radius, CloudFormation stack locks, and regional service quotas.
- **Recommendation:** Before clinical production cutover, isolate production, staging, and development workloads into separate AWS projects/accounts (via AWS Organizations / Control Tower account vending or separate AWS Settings projects) with dedicated IAM boundaries and backup vaults.
- **Effort & AWS Services:** **High (organizational / multi-project onboarding)** · AWS Organizations / AWS Control Tower / AWS Settings Projects.

---

## Medium Risk Findings

### F-10 [Medium] Unassociated Regional WAFv2, Permissive API Throttling, and Unrestricted Egress SGs
- **BPs:** `SEC05-BP03`, `SEC05-BP02`, `SEC01-BP03`, `REL02-BP01`, `REL05-BP02` · **Risk:** Medium (`Impact Moderate, Likelihood Medium`)
- **Benchmark Quote (`SEC05-BP03`):** *"You inspect and authorize traffic that crosses between your network layers."*
- **Evidence:** `infra/lib/waf-stack.ts:27-102`, `infra/cdk.json:18`, `infra/lib/api-gateway-stack.ts:43-46`, `infra/lib/vpc-stack.ts:46-87`
- **Detail & Recommendation:** `WafStack` provisions `AWSManagedRulesCommonRuleSet`, `AWSManagedRulesSQLiRuleSet`, and `RateLimitPerIp`, yet `wafEnabled: false` leaves the WebACL unassociated from API Gateway and sets `throttlingRateLimit: 1000` rps (`2000` burst) on `0.25 vCPU` Fargate, while `allowAllOutbound: true` on NLB/ECS/CodeBuild SGs permits unrestricted egress. Enable `wafEnabled: true` (associating WAFv2 and tightening API GW limits to `50 rps / 100 burst`), add CloudFront edge WAFv2 (`us-east-1`), restrict SG egress, and add Route 53 Resolver DNS Firewall. **Effort:** Low.

### F-11 [Medium] Missing API Gateway Authorization, Externalized Policy Engine, and Principal Lifecycle
- **BPs:** `SEC02-BP01`, `SEC03-BP02`, `SEC09-BP03` · **Risk:** Medium (`Impact Moderate, Likelihood Medium`)
- **Benchmark Quote (`SEC09-BP03`):** *"Each of your services verifies the identity of the services it communicates with, rather than trusting network position."*
- **Evidence:** `infra/lib/api-gateway-stack.ts:54-76`, `MediKiosk2.0/src/medikiosk/api/dependencies/auth.py:31-80`, `MediKiosk2.0/src/medikiosk/api/routes/auth.py:74-93`
- **Detail & Recommendation:** API Gateway attaches no Cognito/JWT authorizer (trusting network/VPC Link position), while Python RBAC role sets are hardcoded inside FastAPI dependencies (`auth.py:31-80`) without user registration/revocation lifecycle flows. Attach an API Gateway JWT/Cognito authorizer, complete per-principal lifecycle flows, and evaluate **Amazon Verified Permissions** as clinical authorization rules grow. **Effort:** Medium.

### F-12 [Medium] Missing Customer-Managed KMS Keys, Automated Data Discovery, and Drift Guardrails
- **BPs:** `SEC08-BP01`, `SEC08-BP03`, `SEC07-BP01`, `SEC07-BP03` · **Risk:** Medium (`Impact Moderate, Likelihood Medium`)
- **Benchmark Quote (`SEC07-BP03`):** *"Your automated tools identify and classify the sensitivity level of your data."*
- **Evidence:** `infra/lib/storage-stack.ts:22-41`, `infra/lib/database-stack.ts:61`, `MediKiosk2.0/docs/CLINICAL_REGULATORY.md:60-120`
- **Detail & Recommendation:** PHI stores (`DocBucket`, RDS) rely on AWS/S3-managed keys rather than customer-managed KMS keys with rotation/CloudTrail monitoring, lack CDK `Classification` resource tags, and have no **Amazon Macie**, **CloudWatch Logs data protection**, **AWS Config** drift rules, or **GuardDuty** S3/RDS protection. Provision CMKs with `enableKeyRotation: true`, tag PHI resources in CDK, and enable Macie/Config/GuardDuty. **Effort:** Medium.

### F-13 [Medium] Manual CDK Provisioning, Mutable Container Tags, and Software Supply-Chain Gaps
- **BPs:** `SEC01-BP05`, `SEC05-BP04`, `SEC06-BP01`, `SEC06-BP02`, `SEC06-BP04`, `SEC11-BP02`, `SEC11-BP03`, `SEC11-BP06`, `SEC11-BP07`, `SEC11-BP08`, `REL08-BP02`, `REL08-BP04`, `REL08-BP05` · **Risk:** Medium (`Impact Moderate, Likelihood Medium`)
- **Benchmark Quote (`REL08-BP05`):** *"You lint and test your infrastructure as code to catch configuration failures before they reach production."* · (`SEC06-BP04`): *"Internally built software, code, and libraries go unsigned, even when used only in the team's own deployments."*
- **Evidence:** `infra/lib/ecr-build-stack.ts:28-104`, `MediKiosk2.0/Dockerfile:1-34`, `MediKiosk2.0/buildspec.yml:20-48`, `MediKiosk2.0/.github/workflows/ci.yml:40-95`, `infra/package.json`
- **Detail & Recommendation:** While `MediKiosk2.0` CI enforces Ruff Bandit `S`, `mypy --strict`, and pytest, `Dockerfile` pulls unpinned `python:3.11-slim` from public registries (`uv.lock` without **AWS CodeArtifact**), ECR uses `MUTABLE` `:latest` tags without **AWS Signer** verification or **Amazon Inspector** CVE gates, and `infra/` deploys manually via CLI without `cfn-guard`/CDK Nag, CloudFormation drift detection, or staging E2E **AWS CodePipeline** gates. Automate infra/app delivery in CodePipeline with immutable image digests, AWS Signer, Inspector, `cfn-guard`/CDK Nag, CodeArtifact, and CodeBuild `privileged: true` alerts. **Effort:** High.

### F-14 [Medium] Missing Security Conformance Packs, Living Threat Model, and Security Alarms
- **BPs:** `SEC01-BP02`, `SEC01-BP06`, `SEC04-BP02` · **Risk:** Medium (`Impact Moderate, Likelihood Medium`)
- **Benchmark Quote (`SEC01-BP06`):** *"You maintain a current register of potential threats to your workload and their mitigations."*
- **Evidence:** `infra/ARCHITECTURE.md:96-114`, `infra/lib/monitoring-stack.ts:29,92-224`, `MediKiosk2.0/src/medikiosk/adapters/llm/gemini.py:28-33`
- **Detail & Recommendation:** Ad-hoc defenses (prompt-injection preambles, PHI scrubbing) lack a living STRIDE threat model, **AWS Security Hub CSPM** / Config conformance packs, and security metric filters/alarms (auth failures, WAF blocks, IAM changes). Maintain a Threat Composer model and enable Security Hub CSPM + security metric alarms. **Effort:** Medium.

### F-15 [Medium] Incomplete Security Incident Response Roster, Plan, and Playbooks
- **BPs:** `SEC10-BP01`, `SEC10-BP02`, `SEC10-BP03` · **Risk:** Medium (`Impact Moderate, Likelihood Medium`)
- **Benchmark Quote (`SEC10-BP03`):** *"Teams respond to each incident from scratch, repeating investigation work under pressure."*
- **Evidence:** `MediKiosk2.0/docs/OPERATIONS.md:55-66`, `MediKiosk2.0/.github/CODEOWNERS`, `infra/lib/monitoring-stack.ts:92-121`
- **Detail & Recommendation:** `OPERATIONS.md` outlines six priority classes without a RACI model, dual-channel responder roster, DPDP breach reporting timelines, or tested technical playbooks (credential compromise, S3/RDS containment, Logs Insights queries). Complete the incident plan, maintain responder contacts subscribed to SNS, and test playbooks. **Effort:** Low–Medium.

### F-16 [Medium] Short Log Retention, Missing Derived Metrics, Tracing, and Alarm Auto-Remediation
- **BPs:** `REL06-BP02`, `REL06-BP04`, `REL06-BP05`, `REL06-BP06`, `REL06-BP07`, `REL07-BP02` · **Risk:** Medium (`Impact Moderate, Likelihood Medium`)
- **Benchmark Quote (`REL06-BP07`):** *"You trace requests across every component, from client to compute to storage."*
- **Evidence:** `infra/lib/ecs-stack.ts:42-44,111-115`, `infra/lib/api-gateway-stack.ts:28-51`, `infra/lib/monitoring-stack.ts:78-90`
- **Detail & Recommendation:** CloudWatch logs expire after 7 days (`ONE_WEEK`), **AWS X-Ray** / **ADOT** distributed tracing is absent across API Gateway -> FastAPI -> RDS/S3/LLM, clinical business SLIs are untracked, and alarms invoke no automated scaling or remediation. Extend retention to 30–90+ days, enable X-Ray + ADOT + CloudWatch RUM/Synthetics, emit clinical SLIs via EMF, and wire alarm-driven ECS auto-scaling / SSM remediation. **Effort:** Medium.

### F-17 [Medium] Synchronous OCR/LLM Behind 29s Timeout, Unbounded LLM Retries, and In-Memory Cache
- **BPs:** `REL01-BP03`, `REL04-BP02`, `REL05-BP01`, `REL05-BP03`, `REL05-BP05`, `REL05-BP06` · **Risk:** Medium (`Impact Moderate, Likelihood Medium`)
- **Benchmark Quote (`REL05-BP03`):** *"Your retries use exponential backoff with jitter and a maximum attempt or elapsed-time limit."*
- **Evidence:** `MediKiosk2.0/src/medikiosk/api/routes/document.py:41,98-107`, `MediKiosk2.0/src/medikiosk/adapters/llm/gemini.py:135-162`, `MediKiosk2.0/src/medikiosk/api/dependencies/container.py:30`, `infra/lib/api-gateway-stack.ts:67`
- **Detail & Recommendation:** `/api/documents/upload` runs OCR/LLM work synchronously under API Gateway's fixed 29s timeout (`api-gateway-stack.ts:67`); `GeminiAdapter` loops over 6 fallback models without backoff/jitter or timeouts and retries HTTP `400` client errors; and `InMemoryCacheAdapter` loses state across multi-task restarts. Offload heavy OCR/LLM jobs to **Amazon SQS** (with DLQ), configure LLM/asyncpg timeouts + jittered non-4xx retries + circuit breakers, and adopt **ElastiCache** if shared caching is needed. **Effort:** Medium.

### F-18 [Medium] Lack of Bulkhead Isolation, Data-Plane Pre-Provisioning, and Availability SLAs
- **BPs:** `REL10-BP03`, `REL11-BP04`, `REL11-BP07` · **Risk:** Medium (`Impact Moderate, Likelihood Medium`)
- **Benchmark Quote (`REL11-BP04`):** *"Recovery depends on control plane scaling to replace impaired components because capacity was not pre-provisioned."*
- **Evidence:** `infra/lib/ecs-stack.ts:172-183`, `infra/lib/database-stack.ts:45-68`, `MediKiosk2.0/docs/OPERATIONS.md:43-66`
- **Detail & Recommendation:** All clinical domains share one ECS service (`desiredCount: 1`) and single-AZ RDS with no formal availability SLA or cell/worker bulkhead isolation, forcing control-plane launches on faults. Define explicit clinical SLAs (e.g., >=99.9%), pre-provision N-1 cross-AZ capacity, and isolate heavy OCR/LLM workers from core triage endpoints. **Effort:** Medium.

### F-19 [Medium] Unmonitored Service Quotas and Zero Failover Quota Headroom Verification
- **BPs:** `REL01-BP04`, `REL01-BP06` · **Risk:** Medium (`Impact Moderate, Likelihood Medium`)
- **Benchmark Quote (`REL01-BP06`):** *"Teams set quotas to current needs and leave no room for a failover."*
- **Evidence:** `infra/lib/monitoring-stack.ts:26-263`, `infra/lib/database-stack.ts:47-62`, `infra/lib/ecs-stack.ts:175,181`
- **Detail & Recommendation:** No CloudWatch alarms monitor Fargate task quotas, VPC ENI/IP utilization, or `db.t4g.micro` `DatabaseConnections` against `max_connections`, nor is >=15% failover headroom verified for rolling deploys or AZ loss. Add quota-usage alarms and model failover capacity headroom in `ap-southeast-2`. **Effort:** Low.

### F-20 [Medium] Untested Backup Restores, Incomplete Backup Automation, and Unverified DR
- **BPs:** `REL09-BP03`, `REL09-BP04`, `REL13-BP03`, `REL13-BP05` · **Risk:** Medium (`Impact Moderate, Likelihood Medium`)
- **Benchmark Quote (`REL13-BP03`):** *"Teams never exercise failover in production and rely on untested assumptions."*
- **Evidence:** `MediKiosk2.0/docs/OPERATIONS.md:33,41`, `infra/lib/database-stack.ts:67`, `infra/lib/storage-stack.ts:27`
- **Detail & Recommendation:** `OPERATIONS.md` explicitly lists backup restore and tested rollback as unmet production prerequisites; `DocBucket` lacks automated backup coverage, and zero automated restore tests, DR drills, or SSM recovery workflows exist. Enroll RDS + S3 in **AWS Backup** with automated periodic restore validation, enable Multi-AZ failover, and schedule quarterly DR exercises. **Effort:** Medium.

### F-21 [Medium] Missing Reliability Playbooks, Production Load Tests, and Chaos Engineering Drills
- **BPs:** `REL07-BP04`, `REL08-BP03`, `REL12-BP01`, `REL12-BP03`, `REL12-BP04` · **Risk:** Medium (`Impact Moderate, Likelihood Medium`)
- **Benchmark Quote (`REL12-BP04`):** *"You verify workload resilience regularly through fault injection experiments and injection of unexpected load."*
- **Evidence:** `MediKiosk2.0/scripts/test_sse_stress.mjs`, `MediKiosk2.0/docs/OPERATIONS.md:55-66`, `infra/`
- **Detail & Recommendation:** Only a local SSE stress script exists; no full-stack load tests validate `0.25 vCPU` Fargate / `db.t4g.micro` bottlenecks, no technical failure investigation playbooks exist, and no **AWS Fault Injection Service (FIS)** / **AWS Resilience Hub** fault-injection gates run. Author CloudWatch triage playbooks, run representative load tests against staging, and introduce FIS fault experiments once Multi-AZ is active. **Effort:** Medium.

---

## Low Risk Findings

| ID | BP ID | Pillar | Summary Gap & Evidence | Recommended Action | Quadrant |
|---|---|---|---|---|---|
| F-22 | `SEC03-BP03` | Security | No IAM Access Analyzer or Config public exposure rules (`storage-stack.ts:25`, `monitoring-stack.ts:26-263`) | Enable IAM Access Analyzer & Config S3/RDS public exposure rules | Delegate |
| F-23 | `SEC06-BP05` | Security | No scheduled image rebuilds or Security Hub auto-remediation (`ecr-build-stack.ts:30,53-100`) | Add scheduled CodeBuild rebuilds & Security Hub CSPM routing | Defer |
| F-24 | `SEC09-BP01` | Security | Default AWS certs only; no ACM custom domain or Private CA (`cdn-stack.ts:63-91`, `ecs-stack.ts:194-212`) | Configure ACM custom domain certs & evaluate Private CA | Defer |
| F-25 | `SEC10-BP05` | Security | No formal blameless RCA template/action tracker (`docs/FAILURE_ANALYSIS.md:1-21`) | Adopt formal blameless RCA template with owners/dates | Defer |
| F-26 | `SEC11-BP01` | Security | No formal security champions or training cadence (`MediKiosk2.0/AGENTS.md:47-50`) | Establish security champions & recurring threat/coding training | Defer |
| F-27 | `SEC11-BP05` | Security | Branch protection & `infra/` PR security checklist uncodified (`.github/pull_request_template.md`) | Enforce branch protection approvals & add `infra/` security checklist | Delegate |
| F-28 | `REL01-BP01` | Reliability | Service Quotas inventory incomplete beyond Free Tier notes (`infra/ARCHITECTURE.md:10-46`) | Document adjustable/fixed quotas for RDS, ECS, VPC, API GW | Defer |
| F-29 | `REL01-BP05` | Reliability | No automated Quota Monitor alerting (`infra/lib/monitoring-stack.ts:26-263`) | Deploy Quota Monitor / Service Quotas CloudWatch usage alarms | Defer |
| F-30 | `REL03-BP01` | Reliability | All FastAPI domains deployed in one ECS container service (`infra/lib/ecs-stack.ts:172-183`) | Extract async OCR/LLM worker service once traffic scales | Defer |
| F-31 | `REL04-BP01` | Reliability | Dependency styles documented without formal SLAs (`docs/FAILURE_ANALYSIS.md:64-72`) | Record formal dependency SLAs for Gemini, OpenAI, ABDM, RDS | Defer |
| F-32 | `REL05-BP07` | Reliability | Static env fallback flags require ECS redeploy (`adapters/config.py:70,82`, `ecs-stack.ts:122`) | Adopt AWS AppConfig runtime feature flags for load shedding | Defer |
| F-33 | `REL08-BP01` | Reliability | Docs lack executable SSM deployment/rollback runbooks (`docs/OPERATIONS.md:28-54`) | Author SSM Automation / tested deployment & rollback runbooks | Delegate |
| F-34 | `REL12-BP02` | Reliability | Past failures logged without formal COE/Five-Whys SOP (`docs/FAILURE_ANALYSIS.md:1-21`) | Adopt formal Correction of Error (COE) SOP with action tracking | Defer |

---

## Cross-Pillar Trade-offs

1. **Multi-AZ High Availability vs. Cost Optimization ("The new AWS experience" Free Tier):** Switching `multiAzEnabled: true`, scaling ECS to `>= 2` tasks, and deploying 2 NAT Gateways (`F-05`) eliminates Single-AZ outages for clinical screening, at the trade-off of higher RDS, Fargate, and NAT Gateway baseline spend.
2. **Asynchronous OCR/LLM Decoupling vs. Immediate Request Latency (`Performance Efficiency` & `Operational Excellence`):** Offloading `/api/documents/upload` onto SQS + worker tasks (`F-17`) prevents 29s API Gateway timeouts and protects triage endpoints (`REL10-BP03`), trading simple synchronous responses for async job polling/SSE tracking.
3. **Immutable Signed Artifacts & Internal TLS vs. Deployment Velocity:** Replacing mutable `:latest` images, manual CDK CLI runs, and plaintext NLB->ECS HTTP (`F-04`, `F-13`) with CodePipeline, digest pinning, AWS Signer, and internal ALB/TLS listeners increases deployment governance and security integrity at the expense of initial pipeline/ACM engineering overhead.
4. **Customer-Managed KMS Keys & Immutable Backups vs. Cost & Administrative Risk:** Adding KMS CMKs, S3 Object Lock, AWS Backup Vault Lock, and 30–90 day log retention (`F-07`, `F-08`, `F-12`) strengthens PHI durability and ransomware defense while increasing storage/KMS spend and requiring strict deletion-protection governance.

---

## Prioritize Improvements — Eisenhower Matrix

| Quadrant | Urgency / Importance | Assigned Findings | SMART Improvement Goal (Solution Characteristics) |
|---|---|---|---|
| **Q1 — Do First** | Important & Urgent | `F-01`, `F-02` (auth lock & rotation), `F-03`, `F-04` (RDS SSL), `F-05`, `F-06`, `F-07`, `F-10` | Eliminate Critical/High runtime exposure within **48 hours** (Phase 2 hardening flags + `/api/auth/token` lock + `/api/health` 503 readiness) and restore Multi-AZ/auto-scaling resilience within **1 week** (`>= 99.9%` clinical API availability). |
| **Q2 — Plan** | Important & Not Urgent | `F-02` (Cognito IdP), `F-08`, `F-09`, `F-11`, `F-12`, `F-13`, `F-16`, `F-17`, `F-18`, `F-20` | Establish Cognito RBAC, immutable S3/RDS backup vaults with tested RPO `<= 5 min` / RTO `<= 15 min`, KMS CMKs, SQS async OCR/LLM, X-Ray/ADOT tracing, and automated CodePipeline/Signer CI/CD within **30–60 days**. |
| **Q3 — Delegate** | Lower Architectural Complexity / Routine Guardrails | `F-14`, `F-15`, `F-19`, `F-21`, `F-22`, `F-27`, `F-33` | Enable Security Hub CSPM, IAM Access Analyzer, Service Quota alarms, GitHub branch protection, SSM runbooks, incident playbooks, and staging load tests within **2–4 weeks**. |
| **Q4 — Defer** | Lower Impact / Longer-Term Optimization | `F-23`, `F-24`, `F-25`, `F-26`, `F-28`, `F-29`, `F-30`, `F-31`, `F-32`, `F-34` | Schedule ACM custom domain/Private CA, AppConfig runtime emergency levers, async worker service extraction, and formal champions/COE governance over **60–90+ days**. |

---

## Prioritized Remediation Plan

### Phase A — Immediate Hardening (0–48 Hours)
1. **Flip All 5 CDK Baseline Flags (`F-01`, `F-03`, `F-04`, `F-05`, `F-07`, `F-10`):** Set `wafEnabled`, `multiAzEnabled`, `secretsManagerEnabled`, `monitoringAlarmsEnabled`, and `enforceSslEnabled` to `true` in `infra/cdk.json:18-22`, remove plaintext fallback strings in `infra/lib/ecs-stack.ts:133-139`, and deploy so ECS uses `Secret.fromSecretsManager(...)`, least-privilege IAM, RDS `rds.force_ssl = 1` + Multi-AZ, WAFv2 WebACL association (`50 rps / 100 burst`), Container Insights, and CloudWatch/SNS alarms.
2. **Lock Unauthenticated Token Minting & Fix Silent Health Check (`F-02`, `F-06`):** Require authenticated credentials / disable unauthenticated role minting on `POST /api/auth/token` (`MediKiosk2.0/src/medikiosk/api/routes/auth.py:74-94`), rotate `dbSecret` / `apiKeySecret` / `jwtSecret`, and return HTTP `503` on `/api/health` (`MediKiosk2.0/src/medikiosk/api/routes/health.py:44-52`) when PostgreSQL fails.

### Phase B — Short-Term Resilience & Data Protection (1–2 Weeks)
3. **Eliminate Single-Task / Single-NAT SPOFs (`F-05`, `F-08`):** Set ECS `desiredCount >= 2` with `autoScaleTaskCount` (`min 2, max 4`), `natGateways: 2` (`vpc-stack.ts:25`), `RemovalPolicy.RETAIN`, `deletionProtection: true`, `backupRetention >= 14 days` on RDS, and `versioned: true` + S3 Object Lock + Lifecycle rules on `DocBucket`.
4. **Close Telemetry Blind Spots (`F-07`, `F-14`, `F-15`, `F-19`):** Enable VPC Flow Logs, RDS PostgreSQL logs + Enhanced Monitoring, API Gateway `metricsEnabled: true`, S3/CloudFront access logs, CloudTrail S3 data events, Service Quota / `DatabaseConnections` alarms, and subscribe on-call responders to SNS with tested security playbooks.

### Phase C — Medium-Term Architecture & Supply Chain (3–6 Weeks)
5. **Centralized IdP & Internal TLS (`F-02`, `F-04`, `F-11`):** Integrate **Amazon Cognito User Pools** (PKCE + client credentials + API Gateway JWT authorizer) and terminate TLS end-to-end across internal load balancer -> ECS targets.
6. **Async OCR/LLM & Resilience Fixes (`F-17`, `F-16`, `F-20`, `F-21`):** Move heavy OCR/LLM uploads behind **Amazon SQS** (with DLQ), add explicit timeouts + jittered non-4xx retries on `GeminiAdapter` / `asyncpg`, enable **X-Ray + ADOT** tracing with `>= 30–90` day log retention, enroll RDS/S3 in **AWS Backup Vault Lock** with automated restore testing, and execute staging load + AWS FIS chaos tests.
7. **Automated Secure Delivery & Encryption Governance (`F-12`, `F-13`):** Add customer-managed KMS keys with rotation, Amazon Macie, AWS Config + Security Hub CSPM, and an automated CodePipeline for `infra/` + `MediKiosk2.0/` enforcing `cfn-guard`/CDK Nag, immutable image digests, AWS Signer, Amazon Inspector CVE gates, and CodeArtifact.

### Phase D — Long-Term Multi-Project Isolation (60–90+ Days)
8. **Environment Separation (`F-09`):** Separate development, staging, and production clinical workloads into dedicated AWS accounts/projects (with dedicated VPCs, KMS keys, and backup vaults) before production PHI onboarding.

---

## Next Steps

1. Archive this baseline report (`aws-well-architected-review-report.md`) and [`aws-well-architected-review-ledger/`](aws-well-architected-review-ledger/index.md) under `evidence/before/wa-review/` to preserve the immutable Phase 1 "Before" posture.
2. Execute **Phase A** remediations across `infra/` and `MediKiosk2.0/`, validating CDK synthesis/diff, unit/integration suites (`pytest`, `mypy`, `ruff`), and live endpoint checks.
3. Conduct a post-remediation verification review against updated IaC and application code to measure delta maturity across `Security` and `Reliability`.
