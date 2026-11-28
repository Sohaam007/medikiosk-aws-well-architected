# AWS Well-Architected Framework Review — MediKiosk 2.0 (Phase 3 Hardened State)

| Field | Value |
|---|---|
| **Workload** | MediKiosk 2.0 (`infra/` AWS CDK + `MediKiosk2.0/` FastAPI & React SPA) |
| **Review Mode** | Pillar-scoped (`Security` & `Reliability` — full Best Practice evaluation) |
| **Business Criticality** | `high` (Clinical screening, intake, triage veto, and patient health-journey platform) |
| **AWS Project / Account** | `368138022407` ("The new AWS experience", `FREE` plan) |
| **Selected Region** | `ap-southeast-2` (Sydney) — single-Region constraint |
| **Review Date / Run ID** | `2026-11-28` / `20261128T103500Z-p3wa` |
| **Scope Boundary** | Source & IaC repository (`infra/`, `MediKiosk2.0/`); AWS Control Tower / Organizations / Account-level runtime console state out of repo scope |

---

## Coverage Audit

| Metric | Count / Result |
|---|---|
| **Framework Corpus** | Live AWS Well-Architected Framework (`toc-contents.json`, `34,791` bytes, 261 total BPs across 6 pillars + Foundational) |
| **In-Scope BPs** | `115` (`Security`: `52`, `Reliability`: `63`) |
| **BPs Read Live (`aws___read_documentation`)** | `115 of 115` (`100%`) across `29` shards (`S01`–`S29`) |
| **Unreadable / Unverified BPs** | `0` unreadable / `0` unverified |
| **Step 5c Verification Spot-Check** | `10` sampled across shards `S01, S06, S09, S12, S15, S18, S21, S24, S27, S29` — **`10 passed, 0 shards redone`** ([`spot-check.md`](aws-well-architected-review-ledger/spot-check.md)) |
| **Evidence Ledger** | [`aws-well-architected-review-ledger/index.md`](aws-well-architected-review-ledger/index.md) (`S01.md`–`S29.md` + `spot-check.md`) |

---

## Executive Summary

**MediKiosk 2.0** (Phase 3 hardened state) achieves a **Developing-to-Defined (`3.0 / 5`)** Well-Architected posture across the **Security (`3 / 5`)** and **Reliability (`3 / 5`)** pillars, with **0 Critical**, **4 High**, **68 Medium**, and **25 Low** best-practice risk findings across **115** evaluated best practices (`7 Implemented`, `79 Partially Implemented`, `18 Not Implemented`, `4 Not Applicable`, `7 Cannot Determine`).

### Verified Hardened Controls
- **Zero Critical Exposures & Least-Privilege IAM / Secrets** ([`infra/cdk.json:18-22`](infra/cdk.json#L18-L22), [`infra/lib/ecs-stack.ts:57-86,126-149`](infra/lib/ecs-stack.ts#L57-L86), [`MediKiosk2.0/src/medikiosk/api/routes/auth.py:74-104`](MediKiosk2.0/src/medikiosk/api/routes/auth.py#L74-L104)): `secretsManagerEnabled: true` removes broad AWS managed policies (`AmazonS3FullAccess` / `AmazonRDSFullAccess` / `SecretsManagerReadWrite`) from the ECS task role in favor of scoped inline policies for `DocBucket` and three specific secret ARNs, injects `DB_SECRET_JSON`, `API_KEY`, and `JWT_SECRET_KEY` at runtime via `ecs.Secret.fromSecretsManager(...)`, and enforces constant-time `hmac.compare_digest` `X-API-Key` validation on `POST /api/auth/token` in production.
- **Multi-AZ Resilience, Auto Scaling & Dependency-Aware Health Probes** ([`infra/lib/database-stack.ts:35-69`](infra/lib/database-stack.ts#L35-L69), [`infra/lib/ecs-stack.ts:43-45,176-213`](infra/lib/ecs-stack.ts#L43-L45), [`MediKiosk2.0/src/medikiosk/api/routes/health.py:44-57`](MediKiosk2.0/src/medikiosk/api/routes/health.py#L44-L57)): `multiAzEnabled: true` deploys Multi-AZ RDS PostgreSQL 16 (`db.t4g.micro`) with enforced TLS (`rds.force_ssl: '1'`), runs `desiredCount: 2` ECS Fargate tasks across 2 AZs with target-tracking auto scaling (`2..4` tasks at 70% CPU) and deployment circuit-breaker rollback, and returns HTTP `503` on `/api/health` when `SELECT 1` fails so NLB drains impaired tasks.
- **Edge Protection, VPC Flow Logs, Storage Versioning & KMS-Encrypted Monitoring** ([`infra/lib/waf-stack.ts:27-102`](infra/lib/waf-stack.ts#L27-L102), [`infra/lib/vpc-stack.ts:95-107`](infra/lib/vpc-stack.ts#L95-L107), [`infra/lib/storage-stack.ts:22-47`](infra/lib/storage-stack.ts#L22-L47), [`infra/lib/monitoring-stack.ts:92-213`](infra/lib/monitoring-stack.ts#L92-L213)): Regional WAFv2 (`CommonRuleSet`, `SQLiRuleSet`, `RateLimitPerIp`) is attached to API Gateway `prod` (`50 rps / 100 burst`, `metricsEnabled: true`); VPC Flow Logs stream to `/vpc/medikiosk-flow-logs`; `DocBucket` enables S3 versioning with 30-day noncurrent version expiry; KMS CMK (`enableKeyRotation: true`) encrypts the `medikiosk-operational-alerts` SNS topic wired to 4 CloudWatch alarms + Container Insights.

### Key Remaining Risks (`4 High`, Plus Platform-Constrained & Architectural Gaps)
1. **Single-Account Workload Mixing (`F-01`, `SEC01-BP01`, High)**: All stacks deploy to single AWS project `368138022407` (currently constrained by the single-project `FREE` tier under The new AWS experience).
2. **Missing Automated Secret Rotation & Credential Audits (`F-02`, `SEC02-BP05`, High)**: `SecretsStack` injects secrets securely at runtime yet configures zero automatic rotation schedules across `dbSecret`, `apiKeySecret`, and `jwtSecret`.
3. **No Immutable Backup Lock & Destructive Stack Removal (`F-03`, `REL09-BP05`, High)**: `DocBucket` and RDS lack AWS Backup Vault Lock (Compliance mode), S3 Object Lock, and GuardDuty Malware Protection, while keeping `RemovalPolicy.DESTROY` (`autoDeleteObjects: true`, `deletionProtection: false`).
4. **Undefined Clinical RTO/RPO Targets & 1-Day RDS Backup Cap (`F-04`, `REL13-BP01`, High)**: Formal RTO/RPO objectives are undocumented, and RDS automated backup retention is capped at `1 day` (`FREE` plan ceiling).
5. **High-Leverage Medium Clusters**: Single-AZ `natGateways: 1` egress bottleneck (`vpc-stack.ts:31`); plaintext internal `NLB TCP:80 -> ECS:8000`; app-minted HS256 JWTs without Cognito/API GW authorizer; absent GuardDuty, Security Hub CSPM, Inspector, Macie, Config, X-Ray/ADOT, Synthetics, SNS alert subscribers, and CI/CD gates (`CodePipeline`, `cfn-guard`, AWS Signer, k6/FIS); synchronous OCR/LLM routes behind API Gateway's fixed `29s` timeout (`document.py`, `gemini.py`).

---

## Architecture Overview

MediKiosk 2.0 follows a three-tier cloud-native web & API topology in `ap-southeast-2`: static React SPA assets are served via CloudFront OAC from `FrontendBucket`, while `/api/*` requests traverse CloudFront (`HTTPS_ONLY`) -> Regional WAFv2 (`CommonRuleSet`, `SQLiRuleSet`, `RateLimitPerIp`) -> Regional REST API Gateway (`prod`, `50 rps / 100 burst`, VPC Link) -> internal cross-AZ NLB (`TCP:80 -> 8000`) -> Multi-AZ ECS Fargate tasks (`2..4` tasks) -> Multi-AZ RDS PostgreSQL (`rds.force_ssl: '1'`) and `DocBucket` (SSE-S3 + versioning), with outbound AI/ABDM calls egressing through a single NAT Gateway (`natGateways: 1`).

```plantuml
@startuml
title MediKiosk 2.0 — AWS Hardened Architecture (Phase 3 / ap-southeast-2)
skinparam componentStyle rectangle

actor "Patient / Clinician Browser" as User

node "AWS Global Edge" {
  component "CloudFront Distribution\n(/* S3 OAC + Security Headers,\n/api/* HTTPS_ONLY)" as CF
}

package "AWS Account 368138022407 (ap-southeast-2, FREE plan)" {
  component "S3 Frontend Bucket\n(SSE-S3, Block Public Access, OAC)" as S3FE
  component "Regional WAFv2 WebACL\n[ASSOCIATED: Common + SQLi + RateLimit]" as WAF
  component "Regional API Gateway\n(REST /prod, 50 rps/100 burst,\nmetricsEnabled=true, VpcLink)" as APIGW

  package "VPC (2 AZs, 1 NAT Gateway, Flow Logs ON)" {
    package "Public Subnets" {
      component "NAT Gateway (1x AZ)" as NAT
    }
    package "Private Subnets (Egress)" {
      component "Internal NLB\n(Cross-AZ, TCP:80 -> 8000,\n/api/health 503 on DB error)" as NLB
      component "ECS Fargate Service\n(desiredCount=2, AutoScale 2..4,\nContainerInsights ENABLED,\nScoped Inline IAM + SM Secrets)" as ECS
      component "CodeBuild\n(privileged Docker -> ECR)" as CB
    }
    package "Isolated Subnets" {
      database "RDS PostgreSQL 16\n(db.t4g.micro, Multi-AZ=true,\nrds.force_ssl=1, 1d backup cap)" as RDS
    }
  }

  component "S3 Document Bucket\n(SSE-S3, Versioned + 30d Lifecycle,\nBlock Public Access)" as S3DOC
  component "ECR (medikiosk-app)" as ECR
  component "Secrets Manager\n(3 secrets, No Rotation)" as SM
  component "CloudWatch + KMS SNS Alerts\n(Dashboard + 4 Alarms ACTIVE +\nVPC Flow Logs)" as CW
}

cloud "External LLM APIs\n(Gemini / OpenAI)" as LLM

User --> CF : HTTPS
CF --> S3FE : OAC (/*)
CF --> WAF : HTTPS (/api/*)
WAF --> APIGW : Inspect & Throttle
APIGW --> NLB : VPC Link
NLB --> ECS : TCP:8000
ECS --> RDS : TCP:5432 (TLS rds.force_ssl=1)
ECS --> S3DOC : S3 API (Scoped Inline IAM)
ECS --> SM : Runtime Secret Injection
ECS --> NAT : Egress
NAT --> LLM : HTTPS
CB --> ECR : Push Image
ECS --> CW : Logs & Container Insights
@enduml
```

---

## Pillar Scorecard

*Pillar-scoped review (`Security` and `Reliability` only; remaining framework pillars are excluded by declared scope).*

| Pillar | Total BPs | Implemented | Partially Implemented | Not Implemented | Not Applicable | Cannot Determine | Critical | High | Medium | Low | Unrated | Maturity |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| **Security** | 52 | 5 | 38 | 4 | 1 | 4 | 0 | 2 | 33 | 7 | 10 | **3 / 5** |
| **Reliability** | 63 | 2 | 41 | 14 | 3 | 3 | 0 | 2 | 35 | 18 | 8 | **3 / 5** |
| **In-Scope Total** | **115** | **7** | **79** | **18** | **4** | **7** | **0** | **4** | **68** | **25** | **18** | **3.0 / 5** |

---

## Per-Question Assessment

### Security Pillar (`SEC01`–`SEC11`, 52 BPs)

| Question / Capability | BPs | I / PI / NI / NA / CD | Highest Risk | Assessment Summary |
|---|---:|---|---|---|
| **SEC01** Security foundations | 7 | `1 / 4 / 1 / 0 / 1` | **High** (`SEC01-BP01`) | Managed serverless services (`SEC01-BP04`) and active WAF/SSL/Secrets CDK controls (`SEC01-BP05`) reduce management scope; gaps remain in single-account `368138022407` mixing (`SEC01-BP01`), GuardDuty/Inspector (`SEC01-BP03`), Security Hub CSPM (`SEC01-BP02`), and Threat Composer register (`SEC01-BP06`). |
| **SEC02** Identity management | 5 | `0 / 4 / 1 / 0 / 0` | **High** (`SEC02-BP05`) | Runtime Secrets Manager injection (`secretsManagerEnabled: true`) and `X-API-Key` validation on `/api/auth/token` eliminate unauthenticated token minting and plaintext task secrets; zero Secrets Manager rotation (`SEC02-BP05`) and lack of Cognito central IdP remain. |
| **SEC03** Permissions management | 5 | `1 / 2 / 0 / 1 / 1` | Medium (`SEC03-BP02`) | Scoped inline ECS `taskRole`, S3 `BLOCK_ALL`, and CloudFront OAC achieve `SEC03-BP01`; hardcoded FastAPI RBAC (`auth.py`) and missing IAM Access Analyzer leave permissions governance gaps. |
| **SEC04** Detective controls | 2 | `0 / 2 / 0 / 0 / 0` | Medium (`SEC04-BP01`, `SEC04-BP02`) | VPC Flow Logs, PHI-scrubbed ECS logs, API GW JSON logs, KMS SNS topic, and 4 CloudWatch alarms are active; 7-day log retention, absent RDS/S3/CloudFront/CloudTrail data logs, and unsubscribed SNS alert targets remain. |
| **SEC05** Infrastructure protection | 4 | `1 / 3 / 0 / 0 / 0` | Medium (`SEC05-BP02`, `SEC05-BP04`) | Public/Private/Isolated VPC segmentation (`SEC05-BP01`) and associated Regional WAFv2 rules harden boundaries; `allowAllOutbound: true` SGs, missing DNS Firewall, and manual CDK CLI deploys remain. |
| **SEC06** Compute protection | 5 | `1 / 4 / 0 / 0 / 0` | Medium (`SEC06-BP01`, `BP02`, `BP04`) | Non-root Fargate without SSH/ECS Exec (`SEC06-BP03`), deterministic `/usr/local/bin/python3` `uv.lock` build (`Dockerfile`), and ECR `imageScanOnPush`; Inspector, immutable ECR tags, and AWS Signer are absent. |
| **SEC07** Data classification | 4 | `0 / 3 / 1 / 0 / 0` | Medium (`SEC07-BP01`–`BP04`) | Clinical docs separate PHI vs. opaque logs alongside S3 versioning and `rds.force_ssl: '1'`; formal classification policy/CDK tags, Amazon Macie (`SEC07-BP03`), Log data protection, and `RemovalPolicy.RETAIN` are missing. |
| **SEC08** Data protection at rest | 4 | `1 / 3 / 0 / 0 / 0` | Medium (`SEC08-BP01`, `BP03`, `BP04`) | Encryption at rest enforced across RDS, S3, Secrets Manager, and SNS (`SEC08-BP02`) plus `DocBucket` versioning; DocBucket/RDS lack CMKs, S3 Object Lock, Vault Lock, and `RemovalPolicy.RETAIN`. |
| **SEC09** Data protection in transit | 3 | `0 / 3 / 0 / 0 / 0` | Medium (`SEC09-BP02`, `SEC09-BP03`) | CloudFront `HTTPS_ONLY`, S3 `enforceSSL`, `rds.force_ssl: '1'`, and `/api/auth/token` key validation harden transit; internal `NLB TCP:80 -> ECS:8000` plaintext and missing API GW JWT authorizer remain. |
| **SEC10** Incident response | 5 | `0 / 3 / 1 / 0 / 1` | Medium (`SEC10-BP01`–`BP03`) | `OPERATIONS.md` defines triage priorities and sanitized post-incident notes; dual-channel on-call roster, SNS AlertTopic subscribers, RACI plan, and tested security playbooks (`SEC10-BP03`) are missing. |
| **SEC11** Application security | 8 | `0 / 7 / 0 / 0 / 1` | Medium (`SEC11-BP02`, `BP03`, `BP06`–`BP08`) | App CI enforces Ruff Bandit, `mypy --strict`, invariants, and `pytest` with lockfiles; CodeArtifact proxy, `cfn-guard`/CDK Nag on `infra/`, AWS Signer + CodePipeline, and Inspector code scans are absent. |

### Reliability Pillar (`REL01`–`REL13`, 63 BPs)

| Question / Capability | BPs | I / PI / NI / NA / CD | Highest Risk | Assessment Summary |
|---|---:|---|---|---|
| **REL01** Service quotas & constraints | 6 | `0 / 2 / 3 / 1 / 0` | Medium (`REL01-BP03`, `BP04`, `BP06`) | Code acknowledges FREE-plan 1d RDS backup cap, 29s API GW timeout, and 10MB upload limits; sync OCR/LLM exceeds safe 29s margins (`REL01-BP03`) and quota monitoring/failover headroom alerts are missing (`REL01-BP04`–`BP06`). |
| **REL02** Network topology | 2 | `0 / 1 / 0 / 1 / 0` | Low (`REL02-BP01`) | CloudFront, Regional API GW, cross-AZ NLB, and active Regional WAFv2 protect public ingress (`REL02-BP01`); Route 53 custom-domain health checks and connectivity-loss failover tests remain. |
| **REL03** Workload architecture | 3 | `2 / 1 / 0 / 0 / 0` | Low (`REL03-BP01`) | Clean Architecture domain boundaries (`REL03-BP02`) and typed OpenAPI/Pydantic contracts (`REL03-BP03`) are fully implemented; heavy OCR/LLM tasks still share the main ECS service (`REL03-BP01`). |
| **REL04** Distributed system design | 4 | `0 / 2 / 0 / 0 / 2` | Medium (`REL04-BP02`) | NLB + Multi-AZ ECS decouple request ingress; clinical OCR/LLM upload remains synchronous without SQS/Step Functions buffering (`REL04-BP02`) or idempotency keys (`REL04-BP03`, `BP04`). |
| **REL05** Failure prevention / Interactions | 7 | `0 / 7 / 0 / 0 / 0` | Medium (`REL05-BP03`, `BP05`, `BP06`) | Multi-AZ RDS, `/api/health` HTTP 503 draining (`health.py`), and `50 rps / 100 burst` + WAF limits mitigate overload; `GeminiAdapter` lacks jittered backoff/explicit timeouts, and active container uses in-memory cache across `2..4` ECS tasks. |
| **REL06** Failure detection / Monitoring | 7 | `0 / 5 / 2 / 0 / 0` | Medium (`REL06-BP01`, `BP02`, `BP04`–`BP07`) | Container Insights, VPC Flow Logs, API metrics, ECS auto scaling, and 4 CloudWatch alarms are active; 7-day log expiry, unsubscribed AlertTopic, missing Synthetics, X-Ray/ADOT, and clinical KPIs remain. |
| **REL07** Adapting to demand | 4 | `0 / 4 / 0 / 0 / 0` | Medium (`REL07-BP01`, `REL07-BP04`) | ECS auto scaling (`2..4` tasks @ 70% CPU) and HTTP 503 impairment draining are active; automated CI/CD provisioning (`REL07-BP01`), memory/request scaling triggers, and load saturation tests (`REL07-BP04`) are absent. |
| **REL08** Implementing change | 5 | `0 / 4 / 1 / 0 / 0` | Medium (`REL08-BP02`–`BP05`) | `OPERATIONS.md` documents procedures and `MediKiosk2.0` has CI tests + CDK IaC; CI/CD deployment automation, pipeline resiliency tests (`REL08-BP03`), immutable ECR tags, and `cfn-guard` linting are absent. |
| **REL09** Backing up data | 5 | `0 / 3 / 2 / 0 / 0` | **High** (`REL09-BP05`) | Scoped ECS IAM protects RDS backups (`REL09-BP02`) and `DocBucket` versioning + 1d RDS snapshots exist; immutable Backup Vault Lock / S3 Object Lock + `RemovalPolicy.RETAIN` (`REL09-BP05`) and restore verification (`REL09-BP04`) are missing. |
| **REL10** Fault isolation | 3 | `0 / 2 / 1 / 0 / 0` | Medium (`REL10-BP01`–`BP03`) | RDS `multiAz: true` and 2+ ECS Fargate tasks across 2 AZs eliminate compute/DB AZ SPOFs; single-AZ `natGateways: 1` (`vpc-stack.ts:31`) constrains outbound AI egress and workload lacks cell/worker bulkheads (`REL10-BP03`). |
| **REL11** Withstanding component failure | 7 | `0 / 6 / 1 / 0 / 0` | Medium (`REL11-BP01`, `BP02`, `BP05`, `BP07`) | Multi-AZ RDS + ECS + `/api/health` 503 draining provide data-plane resilience and self-healing; `natGateways: 1`, absent formal availability SLAs (`REL11-BP07`), unsubscribed alerts, and missing Synthetics remain. |
| **REL12** Testing reliability | 5 | `0 / 2 / 2 / 0 / 1` | Medium (`REL12-BP01`, `BP03`, `BP04`) | Unit tests and incident history exist; failure investigation playbooks (`REL12-BP01`), continuous load tests (`REL12-BP03`), and AWS FIS fault-injection tests (`REL12-BP04`) are not implemented. |
| **REL13** Planning for DR | 5 | `0 / 2 / 2 / 1 / 0` | **High** (`REL13-BP01`) | Multi-AZ RDS, S3 versioning, and CDK IaC support single-Region rebuild/failover; clinical RTO/RPO targets are undefined alongside the 1-day `FREE` RDS backup cap (`REL13-BP01`) and untested DR drills (`REL13-BP03`). |

---

## Compact Best Practice Ledger (All 115 In-Scope BPs)

*Legend: `I` = Implemented, `PI` = Partially Implemented, `NI` = Not Implemented, `NA` = Not Applicable, `CD` = Cannot Determine. Shard details and full verbatim quotes live in [`aws-well-architected-review-ledger/`](aws-well-architected-review-ledger/index.md).*

### Security Pillar Ledger (`SEC01`–`SEC11`, 52 BPs)

| BP ID | Best Practice Title | Status | Risk | Primary Evidence | Shard |
|---|---|---|---|---|---|
| `SEC01-BP01` | Separate workloads using accounts | `NI` | **High** | `infra/bin/medikiosk-infra.ts:26-29` | [`S07`](aws-well-architected-review-ledger/S07.md) |
| `SEC01-BP02` | Identify and validate control objectives | `PI` | Medium | `infra/cdk.json:18-22`, `monitoring-stack.ts:92-213` | [`S07`](aws-well-architected-review-ledger/S07.md) |
| `SEC01-BP03` | Stay up to date with security threats and recommendations | `PI` | Medium | `infra/lib/waf-stack.ts:38-95`, `ecr-build-stack.ts:30` | [`S07`](aws-well-architected-review-ledger/S07.md) |
| `SEC01-BP04` | Reduce security management scope | `I` | — | `ecs-stack.ts:48-55`, `database-stack.ts:45-69` | [`S07`](aws-well-architected-review-ledger/S07.md) |
| `SEC01-BP05` | Automate deployment of standard security controls | `PI` | Medium | `infra/cdk.json:18-22`, `medikiosk-infra.ts:1-94` | [`S08`](aws-well-architected-review-ledger/S08.md) |
| `SEC01-BP06` | Identify threats and prioritize mitigations using a threat model | `PI` | Medium | `adapters/llm/gemini.py:36-41`, `waf-stack.ts:27-95` | [`S08`](aws-well-architected-review-ledger/S08.md) |
| `SEC01-BP07` | Evaluate and implement new security services and features regularly | `CD` | — | Out of repo scope (`infra/`, `docs/`) | [`S08`](aws-well-architected-review-ledger/S08.md) |
| `SEC02-BP01` | Identify principals and identity use-cases | `PI` | Medium | `dependencies/auth.py:31-80`, `routes/auth.py:74-104` | [`S01`](aws-well-architected-review-ledger/S01.md) |
| `SEC02-BP02` | Use temporary credentials | `PI` | Medium | `ecs-stack.ts:57-86,142-149`, `secrets-stack.ts:34-52` | [`S01`](aws-well-architected-review-ledger/S01.md) |
| `SEC02-BP03` | Store and use secrets securely | `PI` | Medium | `infra/cdk.json:20`, `ecs-stack.ts:126-149`, `secrets-stack.ts:21-52` | [`S01`](aws-well-architected-review-ledger/S01.md) |
| `SEC02-BP04` | Rely on a centralized identity provider for users and machines | `PI` | Medium | `routes/auth.py:74-104`, `dependencies/auth.py:117-250` | [`S01`](aws-well-architected-review-ledger/S01.md) |
| `SEC02-BP05` | Audit and rotate credentials periodically | `NI` | **High** | `secrets-stack.ts:9-11,21-52`, `monitoring-stack.ts:26-263` | [`S01`](aws-well-architected-review-ledger/S01.md) |
| `SEC03-BP01` | Grant least privilege access in workload components | `I` | — | `ecs-stack.ts:57-86`, `storage-stack.ts:50-66` | [`S02`](aws-well-architected-review-ledger/S02.md) |
| `SEC03-BP02` | Use scalable and centralized permissions management in your workload | `PI` | Medium | `MediKiosk2.0/src/medikiosk/api/dependencies/auth.py:31-82` | [`S02`](aws-well-architected-review-ledger/S02.md) |
| `SEC03-BP03` | Analyze public and cross-account access | `PI` | Low | `storage-stack.ts:25,42,50-66`, `database-stack.ts:64` | [`S02`](aws-well-architected-review-ledger/S02.md) |
| `SEC03-BP04` | Share resources securely within your organization | `NA` | — | `medikiosk-infra.ts:26-29` (single project) | [`S02`](aws-well-architected-review-ledger/S02.md) |
| `SEC03-BP05` | Share resources securely with a third party | `CD` | — | `adapters/config.py:98-152`, `ecs-stack.ts:57-86` | [`S02`](aws-well-architected-review-ledger/S02.md) |
| `SEC04-BP01` | Configure service and application logging | `PI` | Medium | `vpc-stack.ts:95-107`, `ecs-stack.ts:112-116`, `api-gateway-stack.ts:28-51` | [`S06`](aws-well-architected-review-ledger/S06.md) |
| `SEC04-BP02` | Prepare metrics, alarms, and dashboards | `PI` | Medium | `infra/cdk.json:21`, `monitoring-stack.ts:92-213` | [`S06`](aws-well-architected-review-ledger/S06.md) |
| `SEC05-BP01` | Create network layers | `I` | — | `vpc-stack.ts:29-49`, `database-stack.ts:52,64`, `ecs-stack.ts:176-203` | [`S03`](aws-well-architected-review-ledger/S03.md) |
| `SEC05-BP02` | Control traffic flow within your network layers | `PI` | Medium | `infra/lib/vpc-stack.ts:52-93` | [`S03`](aws-well-architected-review-ledger/S03.md) |
| `SEC05-BP03` | Implement inspection-based protection | `PI` | Low | `infra/cdk.json:18`, `waf-stack.ts:27-102`, `cdn-stack.ts:63-91` | [`S03`](aws-well-architected-review-ledger/S03.md) |
| `SEC05-BP04` | Automate network protection | `PI` | Medium | `vpc-stack.ts:19-114`, `waf-stack.ts:19-115` | [`S03`](aws-well-architected-review-ledger/S03.md) |
| `SEC06-BP01` | Perform vulnerability management | `PI` | Medium | `ecr-build-stack.ts:30`, `pyproject.toml:106`, `Dockerfile:32-33` | [`S09`](aws-well-architected-review-ledger/S09.md) |
| `SEC06-BP02` | Provision compute from hardened images | `PI` | Medium | `Dockerfile:1,5-7,19,31-33`, `ecr-build-stack.ts:28-31` | [`S09`](aws-well-architected-review-ledger/S09.md) |
| `SEC06-BP03` | Reduce manual management and interactive access | `I` | — | `ecs-stack.ts:48-55,173-184`, `Dockerfile:31` | [`S09`](aws-well-architected-review-ledger/S09.md) |
| `SEC06-BP04` | Validate software integrity | `PI` | Medium | `ecr-build-stack.ts:70-95`, `uv.lock`, `Dockerfile:14-17` | [`S09`](aws-well-architected-review-ledger/S09.md) |
| `SEC06-BP05` | Automate compute protection | `PI` | Low | `ecr-build-stack.ts:30,53-100`, `ecs-stack.ts:183` | [`S09`](aws-well-architected-review-ledger/S09.md) |
| `SEC07-BP01` | Understand your data classification scheme | `PI` | Medium | `CLINICAL_REGULATORY.md:60-120`, `OPERATIONS.md:38` | [`S10`](aws-well-architected-review-ledger/S10.md) |
| `SEC07-BP02` | Apply data protection controls based on data sensitivity | `PI` | Medium | `database-stack.ts:35-43,63`, `storage-stack.ts:22-47` | [`S10`](aws-well-architected-review-ledger/S10.md) |
| `SEC07-BP03` | Automate identification and classification | `NI` | Medium | `storage-stack.ts:22-47`, `monitoring-stack.ts:26-263` | [`S10`](aws-well-architected-review-ledger/S10.md) |
| `SEC07-BP04` | Define scalable data lifecycle management | `PI` | Medium | `storage-stack.ts:27-36`, `database-stack.ts:65-68` | [`S10`](aws-well-architected-review-ledger/S10.md) |
| `SEC08-BP01` | Implement secure key management | `PI` | Medium | `monitoring-stack.ts:93-113`, `storage-stack.ts:24,41`, `database-stack.ts:61` | [`S04`](aws-well-architected-review-ledger/S04.md) |
| `SEC08-BP02` | Enforce encryption at rest | `I` | — | `database-stack.ts:61`, `storage-stack.ts:24,41`, `monitoring-stack.ts:93-119` | [`S04`](aws-well-architected-review-ledger/S04.md) |
| `SEC08-BP03` | Automate data at rest protection | `PI` | Medium | `storage-stack.ts:22-47`, `database-stack.ts:61-68` | [`S04`](aws-well-architected-review-ledger/S04.md) |
| `SEC08-BP04` | Enforce access control | `PI` | Medium | `storage-stack.ts:22-36`, `ecs-stack.ts:57-86` | [`S04`](aws-well-architected-review-ledger/S04.md) |
| `SEC09-BP01` | Implement secure key and certificate management | `PI` | Low | `cdn-stack.ts:63-91`, `api-gateway-stack.ts:35-51` | [`S05`](aws-well-architected-review-ledger/S05.md) |
| `SEC09-BP02` | Enforce encryption in transit | `PI` | Medium | `cdk.json:22`, `database-stack.ts:35-43,63`, `ecs-stack.ts:132,205-213` | [`S05`](aws-well-architected-review-ledger/S05.md) |
| `SEC09-BP03` | Authenticate network communications | `PI` | Medium | `api-gateway-stack.ts:54-76`, `ecs-stack.ts:205-213`, `auth.py:74-104` | [`S05`](aws-well-architected-review-ledger/S05.md) |
| `SEC10-BP01` | Identify key personnel and external resources | `PI` | Medium | `CODEOWNERS`, `OPERATIONS.md:55-66`, `monitoring-stack.ts:115-121` | [`S11`](aws-well-architected-review-ledger/S11.md) |
| `SEC10-BP02` | Develop incident management plans | `PI` | Medium | `OPERATIONS.md:55-66`, `CLINICAL_REGULATORY.md:14-20` | [`S11`](aws-well-architected-review-ledger/S11.md) |
| `SEC10-BP03` | Develop and test security incident response playbooks | `NI` | Medium | `OPERATIONS.md:55-66`, `monitoring-stack.ts:123-175` | [`S11`](aws-well-architected-review-ledger/S11.md) |
| `SEC10-BP04` | Run simulations | `CD` | — | Out of repo scope (`docs/OPERATIONS.md`, `infra/`) | [`S11`](aws-well-architected-review-ledger/S11.md) |
| `SEC10-BP05` | Establish a framework for learning from incidents | `PI` | Low | `FAILURE_ANALYSIS.md:1-21`, `OPERATIONS.md:64-66` | [`S11`](aws-well-architected-review-ledger/S11.md) |
| `SEC11-BP01` | Embed security ownership in workload teams, and train for application security | `PI` | Low | `MediKiosk2.0/AGENTS.md:47-50,90-105`, `CODEOWNERS` | [`S12`](aws-well-architected-review-ledger/S12.md) |
| `SEC11-BP02` | Follow established secure coding guidelines | `PI` | Medium | `pyproject.toml:98-118`, `auth.py:81-89`, `infra/eslint.config.mjs` | [`S12`](aws-well-architected-review-ledger/S12.md) |
| `SEC11-BP03` | Automate testing throughout the development and release lifecycle | `PI` | Medium | `.github/workflows/ci.yml:43-95`, `ecr-build-stack.ts:53-100` | [`S12`](aws-well-architected-review-ledger/S12.md) |
| `SEC11-BP04` | Perform regular penetration testing | `CD` | — | Out of repo scope (`MediKiosk2.0/docs/`, `infra/`) | [`S12`](aws-well-architected-review-ledger/S12.md) |
| `SEC11-BP05` | Conduct code reviews | `PI` | Low | `pull_request_template.md`, `CODEOWNERS`, `ci.yml:4-7` | [`S13`](aws-well-architected-review-ledger/S13.md) |
| `SEC11-BP06` | Centralize services for packages and dependencies | `PI` | Medium | `uv.lock`, `Dockerfile:14-17`, `infra/package-lock.json` | [`S13`](aws-well-architected-review-ledger/S13.md) |
| `SEC11-BP07` | Deploy software programmatically | `PI` | Medium | `ecr-build-stack.ts:53-100`, `ecs-stack.ts:153`, `medikiosk-infra.ts` | [`S13`](aws-well-architected-review-ledger/S13.md) |
| `SEC11-BP08` | Regularly assess security properties of the pipelines | `PI` | Medium | `ci.yml:9-10`, `ecr-build-stack.ts:62,96-104` | [`S13`](aws-well-architected-review-ledger/S13.md) |

### Reliability Pillar Ledger (`REL01`–`REL13`, 63 BPs)

| BP ID | Best Practice Title | Status | Risk | Primary Evidence | Shard |
|---|---|---|---|---|---|
| `REL01-BP01` | Aware of service quotas and constraints | `PI` | Low | `database-stack.ts:47-50,67`, `api-gateway-stack.ts:67` | [`S22`](aws-well-architected-review-ledger/S22.md) |
| `REL01-BP02` | Manage service quotas across accounts and regions | `NA` | — | `medikiosk-infra.ts:26-29` (single account/Region) | [`S22`](aws-well-architected-review-ledger/S22.md) |
| `REL01-BP03` | Accommodate fixed service quotas and constraints through architecture | `PI` | Medium | `api-gateway-stack.ts:67`, `waf-stack.ts:46-52`, `document.py:41,98-107` | [`S22`](aws-well-architected-review-ledger/S22.md) |
| `REL01-BP04` | Monitor and manage quotas | `NI` | Medium | `monitoring-stack.ts:123-175`, `database-stack.ts:47-50` | [`S23`](aws-well-architected-review-ledger/S23.md) |
| `REL01-BP05` | Automate quota management | `NI` | Low | `monitoring-stack.ts:26-263`, `medikiosk-infra.ts` | [`S23`](aws-well-architected-review-ledger/S23.md) |
| `REL01-BP06` | Verify that a sufficient gap exists between the current quotas and the maximum usage to accommodate failover | `NI` | Medium | `ecs-stack.ts:176-194`, `database-stack.ts:47-62` | [`S23`](aws-well-architected-review-ledger/S23.md) |
| `REL02-BP01` | Use highly available network connectivity for your workload public endpoints | `PI` | Low | `cdn-stack.ts:63-91`, `api-gateway-stack.ts:35-58`, `waf-stack.ts:78-102` | [`S24`](aws-well-architected-review-ledger/S24.md) |
| `REL02-BP02` | Provision redundant connectivity between private networks in the cloud and on-premises environments | `NA` | — | `vpc-stack.ts:29-49` (cloud-only) | [`S24`](aws-well-architected-review-ledger/S24.md) |
| `REL03-BP01` | Choose how to segment your workload | `PI` | Low | `cdn-stack.ts:67-90`, `ecs-stack.ts:173-194`, `AGENTS.md:69-88` | [`S24`](aws-well-architected-review-ledger/S24.md) |
| `REL03-BP02` | Build services focused on specific business domains and functionality | `I` | — | `AGENTS.md:69-88`, `container.py`, `ci.yml:55-56` | [`S24`](aws-well-architected-review-ledger/S24.md) |
| `REL03-BP03` | Provide service contracts per API | `I` | — | `docs/openapi.json`, `export_openapi.py`, `api/app.py:53-227` | [`S24`](aws-well-architected-review-ledger/S24.md) |
| `REL04-BP01` | Identify which kind of distributed system is required | `PI` | Low | `api/app.py`, `document.py`, `engine.py`, `gemini.py` | [`S25`](aws-well-architected-review-ledger/S25.md) |
| `REL04-BP02` | Implement loosely coupled dependencies | `PI` | Medium | `api-gateway-stack.ts`, `ecs-stack.ts`, `document.py` | [`S25`](aws-well-architected-review-ledger/S25.md) |
| `REL04-BP03` | Make all responses idempotent | `CD` | — | Route idempotency & constant-work control not audited per handler | [`S25`](aws-well-architected-review-ledger/S25.md) |
| `REL04-BP04` | Perform constant work | `CD` | — | No client idempotency-key store declared in `infra/` | [`S25`](aws-well-architected-review-ledger/S25.md) |
| `REL05-BP01` | Implement graceful degradation to transform applicable hard dependencies into soft dependencies | `PI` | Low | `database-stack.ts:62`, `gemini.py:139-195`, `ecs-stack.ts:123` | [`S20`](aws-well-architected-review-ledger/S20.md) |
| `REL05-BP02` | Throttle requests | `PI` | Low | `cdk.json:18`, `api-gateway-stack.ts:44-46`, `waf-stack.ts:78-102` | [`S20`](aws-well-architected-review-ledger/S20.md) |
| `REL05-BP03` | Control and limit retry calls | `PI` | Medium | `adapters/config.py:341`, `adapters/llm/gemini.py:151-190` | [`S20`](aws-well-architected-review-ledger/S20.md) |
| `REL05-BP04` | Fail fast and limit queues | `PI` | Low | `routes/health.py:44-57`, `ecs-stack.ts:216-222`, `document.py:54-93` | [`S20`](aws-well-architected-review-ledger/S20.md) |
| `REL05-BP05` | Set client timeouts | `PI` | Medium | `config.py:342-343`, `gemini.py:68-70,153-157`, `api-gateway-stack.ts:67` | [`S21`](aws-well-architected-review-ledger/S21.md) |
| `REL05-BP06` | Make systems stateless where possible | `PI` | Medium | `config.py:134-137`, `OPERATIONS.md:24-26`, `ecs-stack.ts:176-194` | [`S21`](aws-well-architected-review-ledger/S21.md) |
| `REL05-BP07` | Implement emergency levers | `PI` | Low | `ecs-stack.ts:123`, `adapters/config.py:98,122,210` | [`S21`](aws-well-architected-review-ledger/S21.md) |
| `REL06-BP01` | Monitor all components for the workload (Generation) | `PI` | Medium | `cdk.json:21`, `monitoring-stack.ts:32-254`, `vpc-stack.ts:95-107` | [`S15`](aws-well-architected-review-ledger/S15.md) |
| `REL06-BP02` | Define and calculate metrics (Aggregation) | `PI` | Medium | `monitoring-stack.ts:73-76,226-254`, `ecs-stack.ts:43-45,114` | [`S15`](aws-well-architected-review-ledger/S15.md) |
| `REL06-BP03` | Send notifications with real-time processing and alarming | `PI` | Low | `infra/cdk.json:21`, `monitoring-stack.ts:92-213` | [`S15`](aws-well-architected-review-ledger/S15.md) |
| `REL06-BP04` | Automate responses to alarms | `PI` | Medium | `ecs-stack.ts:186-194`, `monitoring-stack.ts:123-175` | [`S15`](aws-well-architected-review-ledger/S15.md) |
| `REL06-BP05` | Analyze logs | `PI` | Medium | `ecs-stack.ts:112-116`, `api-gateway-stack.ts:28-32`, `vpc-stack.ts:97-101` | [`S16`](aws-well-architected-review-ledger/S16.md) |
| `REL06-BP06` | Regularly review monitoring scope and metrics | `NI` | Medium | `monitoring-stack.ts:78-90,226-254`, `OPERATIONS.md:28-42` | [`S16`](aws-well-architected-review-ledger/S16.md) |
| `REL06-BP07` | Monitor end-to-end tracing of requests through your system | `NI` | Medium | `api-gateway-stack.ts:41-52`, `ecs-stack.ts:151-171`, `pyproject.toml` | [`S16`](aws-well-architected-review-ledger/S16.md) |
| `REL07-BP01` | Use automation when obtaining or scaling resources | `PI` | Medium | `medikiosk-infra.ts`, `ecs-stack.ts:176-194`, `OPERATIONS.md` | [`S26`](aws-well-architected-review-ledger/S26.md) |
| `REL07-BP02` | Obtain resources upon detection of impairment to a workload | `PI` | Low | `health.py:44-57`, `ecs-stack.ts:43-45,176-213`, `monitoring-stack.ts:92-213` | [`S26`](aws-well-architected-review-ledger/S26.md) |
| `REL07-BP03` | Obtain resources upon detection that more resources are needed for a workload | `PI` | Low | `ecs-stack.ts:43-45,176-194`, `database-stack.ts` | [`S26`](aws-well-architected-review-ledger/S26.md) |
| `REL07-BP04` | Load test your workload | `PI` | Medium | `api-gateway-stack.ts:44-46`, `ecs-stack.ts:176-194` | [`S26`](aws-well-architected-review-ledger/S26.md) |
| `REL08-BP01` | Use runbooks for standard activities such as deployment | `PI` | Low | `MediKiosk2.0/docs/OPERATIONS.md:1-66` | [`S27`](aws-well-architected-review-ledger/S27.md) |
| `REL08-BP02` | Integrate functional testing as part of your deployment | `PI` | Medium | `ecr-build-stack.ts`, `Dockerfile:5-17`, `infra/` | [`S27`](aws-well-architected-review-ledger/S27.md) |
| `REL08-BP03` | Integrate resiliency testing as part of your deployment | `NI` | Medium | `MediKiosk2.0/.github/workflows/ci.yml`, `infra/` | [`S27`](aws-well-architected-review-ledger/S27.md) |
| `REL08-BP04` | Deploy using immutable infrastructure | `PI` | Medium | `infra/`, `Dockerfile:5-17`, `ecr-build-stack.ts` | [`S27`](aws-well-architected-review-ledger/S27.md) |
| `REL08-BP05` | Deploy changes with automation | `PI` | Medium | `infra/`, `ecs-stack.ts` | [`S27`](aws-well-architected-review-ledger/S27.md) |
| `REL09-BP01` | Identify and back up all data that needs to be backed up, or reproduce the data from sources | `PI` | Medium | `database-stack.ts:66-68`, `storage-stack.ts:22-36` | [`S19`](aws-well-architected-review-ledger/S19.md) |
| `REL09-BP02` | Secure and encrypt backups | `PI` | Low | `ecs-stack.ts:57-86`, `database-stack.ts:61,67-68`, `storage-stack.ts:24-27` | [`S19`](aws-well-architected-review-ledger/S19.md) |
| `REL09-BP03` | Perform data backup automatically | `PI` | Medium | `database-stack.ts:67-68`, `storage-stack.ts:27-33` | [`S19`](aws-well-architected-review-ledger/S19.md) |
| `REL09-BP04` | Perform periodic recovery of the data to verify backup integrity and processes | `NI` | Medium | `database-stack.ts:68`, `OPERATIONS.md:33,41` | [`S19`](aws-well-architected-review-ledger/S19.md) |
| `REL09-BP05` | Implement cyber resilience for backup data | `NI` | **High** | `storage-stack.ts:27-36`, `database-stack.ts:65-68` | [`S19`](aws-well-architected-review-ledger/S19.md) |
| `REL10-BP01` | Deploy the workload to multiple locations | `PI` | Medium | `cdk.json:19`, `database-stack.ts:62`, `ecs-stack.ts:176-203`, `vpc-stack.ts:30-31` | [`S14`](aws-well-architected-review-ledger/S14.md) |
| `REL10-BP02` | Automate recovery for components constrained to a single location | `PI` | Medium | `vpc-stack.ts:31`, `database-stack.ts:62,67-68`, `ecs-stack.ts:173-194` | [`S14`](aws-well-architected-review-ledger/S14.md) |
| `REL10-BP03` | Use bulkhead architectures to limit scope of impact | `NI` | Medium | `ecs-stack.ts:173-194`, `database-stack.ts:45-69` | [`S14`](aws-well-architected-review-ledger/S14.md) |
| `REL11-BP01` | Monitor all components of the workload to detect failures | `PI` | Medium | `health.py:44-57`, `monitoring-stack.ts:92-213`, `vpc-stack.ts:95-107` | [`S17`](aws-well-architected-review-ledger/S17.md) |
| `REL11-BP02` | Fail over to healthy resources | `PI` | Medium | `cdk.json:19`, `database-stack.ts:62`, `ecs-stack.ts:176-203`, `vpc-stack.ts:31` | [`S17`](aws-well-architected-review-ledger/S17.md) |
| `REL11-BP03` | Automate healing on all layers | `PI` | Low | `ecs-stack.ts:173-194`, `database-stack.ts:62`, `health.py:44-57` | [`S17`](aws-well-architected-review-ledger/S17.md) |
| `REL11-BP04` | Rely on the data plane and not the control plane during recovery | `PI` | Low | `ecs-stack.ts:176-203`, `database-stack.ts:62`, `vpc-stack.ts:31` | [`S17`](aws-well-architected-review-ledger/S17.md) |
| `REL11-BP05` | Use static stability to prevent bimodal behavior | `PI` | Medium | `cdk.json:19`, `ecs-stack.ts:176,187-190`, `database-stack.ts:62`, `vpc-stack.ts:31` | [`S18`](aws-well-architected-review-ledger/S18.md) |
| `REL11-BP06` | Send notifications when events impact availability | `PI` | Low | `infra/cdk.json:21`, `monitoring-stack.ts:92-213` | [`S18`](aws-well-architected-review-ledger/S18.md) |
| `REL11-BP07` | Architect your product to meet availability targets and uptime service level agreements (SLAs) | `NI` | Medium | `OPERATIONS.md:43-66`, `vpc-stack.ts:31` | [`S18`](aws-well-architected-review-ledger/S18.md) |
| `REL12-BP01` | Use playbooks to investigate failures | `NI` | Medium | `OPERATIONS.md`, `monitoring-stack.ts` | [`S28`](aws-well-architected-review-ledger/S28.md) |
| `REL12-BP02` | Perform post-incident analysis | `PI` | Low | `CLINICAL_REGULATORY.md`, `OPERATIONS.md` | [`S28`](aws-well-architected-review-ledger/S28.md) |
| `REL12-BP03` | Test functional requirements | `PI` | Medium | `api-gateway-stack.ts:44-46`, `ecs-stack.ts:176-194` | [`S28`](aws-well-architected-review-ledger/S28.md) |
| `REL12-BP04` | Test scaling and performance requirements | `NI` | Medium | `database-stack.ts:35-63`, `ecs-stack.ts:43-45`, `health.py:44-57` | [`S28`](aws-well-architected-review-ledger/S28.md) |
| `REL12-BP05` | Conduct game days regularly | `CD` | — | Organizational cadence out of repo scope | [`S28`](aws-well-architected-review-ledger/S28.md) |
| `REL13-BP01` | Define recovery objectives for downtime and data loss | `NI` | **High** | `database-stack.ts:67-68`, `CLINICAL_REGULATORY.md`, `OPERATIONS.md` | [`S29`](aws-well-architected-review-ledger/S29.md) |
| `REL13-BP02` | Use defined recovery strategies to meet the recovery objectives | `PI` | Medium | `database-stack.ts:35-68`, `storage-stack.ts:27-33`, `ecs-stack.ts:43-45` | [`S29`](aws-well-architected-review-ledger/S29.md) |
| `REL13-BP03` | Test disaster recovery implementation to validate the implementation | `NI` | Medium | `database-stack.ts:68`, `OPERATIONS.md` | [`S29`](aws-well-architected-review-ledger/S29.md) |
| `REL13-BP04` | Manage configuration drift at the DR site or Region | `NA` | — | Single-Region `ap-southeast-2` constraint (`medikiosk-infra.ts`) | [`S29`](aws-well-architected-review-ledger/S29.md) |
| `REL13-BP05` | Automate recovery | `PI` | Medium | `database-stack.ts:35-63`, `ecs-stack.ts:43-45,176-194` | [`S29`](aws-well-architected-review-ledger/S29.md) |

---

## Critical & High Findings

*Critical Findings: **0** (None).*

### High Findings (`4` BPs -> `F-01`–`F-04`)

#### F-01: Single-Account Environment Mixing (`SEC01-BP01` — High)
- **Live Framework Reference**: [`SEC01-BP01`](https://docs.aws.amazon.com/wellarchitected/latest/framework/sec01-bp01.html)
- **Risk Rating**: **High** (`Impact: High, Likelihood: Medium`)
- **Framework Outcome Quote**: `"Your workloads run in separate accounts organized by environment and business criticality, so a failure or unauthorized access in one cannot reach another."`
- **Antipattern Hit**: `"Development, staging, and production share one account, so a change in one environment affects the others."`
- **Observed Evidence**: [`infra/bin/medikiosk-infra.ts:26-29`](infra/bin/medikiosk-infra.ts#L26-L29), [`infra/lib/types.ts`](infra/lib/types.ts), [`infra/lib/database-stack.ts:67`](infra/lib/database-stack.ts#L67)
- **Analysis**: All CDK stacks target single AWS project `368138022407` (`ap-southeast-2`), meaning deployment experiments, IAM changes, or resource limits affect the same account boundary as production clinical data. *(Platform Context: constrained under the single-project `FREE` tier of The new AWS experience.)*
- **Remediation**: Upgrade beyond the single-project `FREE` tier and isolate production clinical PHI workloads from dev/staging using separate AWS projects/accounts (with distinct KMS keys and SCPs) before onboarding live patient traffic.
- **Effort / Priority**: Medium (`P2 — Platform / Account Upgrade`)

#### F-02: Zero Automated Rotation & Credential Audits on Secrets Manager (`SEC02-BP05` — High)
- **Live Framework Reference**: [`SEC02-BP05`](https://docs.aws.amazon.com/wellarchitected/latest/framework/sec02-bp05.html)
- **Risk Rating**: **High** (`Impact: High, Likelihood: Medium`)
- **Framework Outcome Quote**: `"You audit your identities and credentials on a schedule and remediate anything that violates policy."`
- **Antipattern Hit**: `"Teams hold long-term credentials without rotating them on any schedule."`
- **Observed Evidence**: [`infra/lib/secrets-stack.ts:9-11,21-52`](infra/lib/secrets-stack.ts#L9-L11), [`infra/lib/monitoring-stack.ts:26-263`](infra/lib/monitoring-stack.ts#L26-L263)
- **Analysis**: While `secretsManagerEnabled: true` injects `DB_SECRET_JSON`, `API_KEY`, and `JWT_SECRET_KEY` at runtime (`ecs-stack.ts:126-149`), `SecretsStack` configures zero `addRotationSchedule` rotations for the RDS master secret or app API/JWT signing secrets, and lacks automated IAM Access Analyzer / GuardDuty credential audits.
- **Remediation**: Configure Secrets Manager automatic rotation (30–90 days) via managed RDS rotation / AWS Lambda for `dbSecret`, `apiKeySecret` (dual-key grace window), and `jwtSecret` (paired with Cognito RS256 JWKS migration), and enable IAM Access Analyzer + GuardDuty alerts.
- **Effort / Priority**: Medium (`P1 — Short-Term Security Hardening`)

#### F-03: Missing Immutable Backup Controls & Destructive Stack Removal Policies (`REL09-BP05` — High)
- **Live Framework Reference**: [`REL09-BP05`](https://docs.aws.amazon.com/wellarchitected/latest/framework/rel09-bp05.html)
- **Risk Rating**: **High** (`Impact: High, Likelihood: Medium`)
- **Framework Outcome Quote**: `"Every critical data source has at least one recovery path whose backup data is protected by service-enforced deletion controls."`
- **Observed Evidence**: [`infra/lib/storage-stack.ts:27-36`](infra/lib/storage-stack.ts#L27-L36), [`infra/lib/database-stack.ts:65-68`](infra/lib/database-stack.ts#L65-L68)
- **Analysis**: `DocBucket` enables S3 versioning (`versioned: true`) with 30-day noncurrent version expiration, and RDS enables Multi-AZ + 1-day snapshots, yet neither uses service-enforced deletion controls (AWS Backup Vault Lock in Compliance mode, S3 Object Lock, or GuardDuty Malware Protection). Additionally, `deletionProtection: false`, `RemovalPolicy.DESTROY`, and `autoDeleteObjects: true` allow accidental CDK destroy or privileged credential compromise to wipe clinical data and S3 version histories.
- **Remediation**: Set `deletionProtection: true` on RDS and `RemovalPolicy.RETAIN` (removing `autoDeleteObjects: true`) on `DocBucket` and RDS for production stacks; enable S3 Object Lock and an AWS Backup Vault protected by Vault Lock (Compliance mode) + GuardDuty Malware Protection.
- **Effort / Priority**: Low-to-Medium (`P0` for `RemovalPolicy.RETAIN`/`deletionProtection`, `P1` for Vault Lock/Object Lock)

#### F-04: Undefined Clinical RTO/RPO Objectives & 1-Day RDS Backup Cap (`REL13-BP01` — High)
- **Live Framework Reference**: [`REL13-BP01`](https://docs.aws.amazon.com/wellarchitected/latest/framework/rel13-bp01.html)
- **Risk Rating**: **High** (`Impact: High, Likelihood: Medium`)
- **Framework Outcome Quote**: `"Every workload has an assigned RTO and RPO derived from business impact and technical constraints."`
- **Antipattern Hit**: `"Teams set no recovery objectives, or pick arbitrary values with no link to business impact."`
- **Observed Evidence**: [`infra/lib/database-stack.ts:67-68`](infra/lib/database-stack.ts#L67-L68), [`MediKiosk2.0/docs/OPERATIONS.md:33,41`](MediKiosk2.0/docs/OPERATIONS.md#L33), [`MediKiosk2.0/docs/CLINICAL_REGULATORY.md`](MediKiosk2.0/docs/CLINICAL_REGULATORY.md)
- **Analysis**: Clinical and operational docs define no quantitative RTO/RPO targets tied to clinic disruption or PHI retention requirements. Technically, `database-stack.ts:67-68` caps automated RDS snapshots at `backupRetention: Duration.days(1)` (1-day `FREE` plan cap under The new AWS experience), exposing clinical records to irreversible loss if logical corruption or deletion goes undetected past 24 hours.
- **Remediation**: Document explicit clinical RTO (e.g., `<= 15m` Intra-Region Multi-AZ, `<= 4h` PITR restore) and RPO (`<= 5m` RDS PITR) in `CLINICAL_REGULATORY.md` and `OPERATIONS.md`, then upgrade to the Paid plan to raise RDS `backupRetention` to `14–35 days`.
- **Effort / Priority**: Low (documentation `P0`) + Account Upgrade (retention `P2`)

---

## Medium Findings (`68` BPs Grouped into `10` Actionable Clusters)

| Cluster | BPs Covered | Risk Rating (`Impact / Likelihood`) | Primary Evidence | Summary & Remediation |
|---|---|---|---|---|
| **M-01** Single-AZ Outbound Egress & Missing Workloads Bulkheads | `REL10-BP01`, `REL10-BP02`, `REL10-BP03`, `REL11-BP02`, `REL11-BP05` | **Medium** (`Impact: Moderate, Likelihood: Medium`) | [`vpc-stack.ts:30-31`](infra/lib/vpc-stack.ts#L30-L31), [`ecs-stack.ts:173-194`](infra/lib/ecs-stack.ts#L173-L194) | Multi-AZ RDS & 2 ECS tasks run across 2 AZs, yet `natGateways: 1` makes outbound Gemini/OpenAI/ABDM API calls a single-AZ failure domain, and heavy OCR/LLM endpoints share the main ECS service (`REL10-BP03`). **Fix**: Raise `natGateways` to `2` (1 per AZ) and isolate heavy OCR/LLM jobs into a dedicated worker service. |
| **M-02** Custom Per-App Auth Without Central IdP / API GW Authorizer | `SEC02-BP01`–`BP04`, `SEC03-BP02`, `SEC09-BP03` | **Medium** (`Impact: Moderate, Likelihood: Medium`) | [`auth.py:74-104`](MediKiosk2.0/src/medikiosk/api/routes/auth.py#L74-L104), [`dependencies/auth.py:31-250`](MediKiosk2.0/src/medikiosk/api/dependencies/auth.py#L31-L250), [`api-gateway-stack.ts:54-76`](infra/lib/api-gateway-stack.ts#L54-L76) | `/api/auth/token` now requires constant-time `X-API-Key` validation, yet auth uses app-minted HS256 JWTs and hardcoded FastAPI RBAC rather than a central IdP (`SEC02-BP04`: `"authenticate users against one identity provider"`). **Fix**: Adopt Amazon Cognito User Pools (OAuth PKCE for clinicians/patients, client credentials for kiosks), attach a Cognito Authorizer at API Gateway, and externalize policy checks (Verified Permissions). |
| **M-03** Absent Threat Detection, CSPM & Sensitive Data Discovery | `SEC01-BP02`, `SEC01-BP03`, `SEC01-BP06`, `SEC07-BP01`, `SEC07-BP03`, `SEC08-BP03` | **Medium** (`Impact: Moderate, Likelihood: Medium`) | [`monitoring-stack.ts:26-263`](infra/lib/monitoring-stack.ts#L26-L263), [`storage-stack.ts:22-47`](infra/lib/storage-stack.ts#L22-L47), [`CLINICAL_REGULATORY.md:60-120`](MediKiosk2.0/docs/CLINICAL_REGULATORY.md#L60-L120) | No GuardDuty, Security Hub CSPM, AWS Config conformance rules, Amazon Macie (`SEC07-BP03`), CloudWatch Logs data protection policies, CDK `Classification=PHI` tags, or Threat Composer STRIDE register exist. **Fix**: Enable GuardDuty, Security Hub (FSBP), Macie on `DocBucket`, CloudWatch log masking, and maintain a living Threat Composer model. |
| **M-04** AWS-Managed Keys on PHI Stores, Open SG Egress & Plaintext NLB->ECS | `SEC05-BP02`, `SEC07-BP02`, `SEC07-BP04`, `SEC08-BP01`, `SEC08-BP04`, `SEC09-BP02` | **Medium** (`Impact: Moderate, Likelihood: Medium`) | [`database-stack.ts:35-43,61-68`](infra/lib/database-stack.ts#L35-L43), [`vpc-stack.ts:52-93`](infra/lib/vpc-stack.ts#L52-L93), [`ecs-stack.ts:205-213`](infra/lib/ecs-stack.ts#L205-L213) | `rds.force_ssl: '1'` and SNS KMS CMK are active, yet `DocBucket`/RDS use default S3/AWS-managed keys without rotation audits (`SEC08-BP01`), NLB/ECS/CodeBuild SGs set `allowAllOutbound: true` (`SEC05-BP02`), and `NLB -> ECS` runs plaintext `TCP:80 -> 8000` (`SEC09-BP02`). **Fix**: Assign customer-managed KMS keys (`enableKeyRotation: true`) to `DocBucket`/RDS, scope SG egress + add Route 53 DNS Firewall, and terminate TLS at Fargate/ALB. |
| **M-05** Log Retention, Unsubscribed SNS Alerts, Tracing & Clinical SLIs/SLAs | `SEC04-BP01`, `SEC04-BP02`, `REL06-BP01`, `REL06-BP02`, `REL06-BP04`–`BP07`, `REL11-BP01`, `REL11-BP07` | **Medium** (`Impact: Moderate, Likelihood: Medium`) | [`monitoring-stack.ts:73-254`](infra/lib/monitoring-stack.ts#L73-L254), [`ecs-stack.ts:112-116`](infra/lib/ecs-stack.ts#L112-L116), [`api-gateway-stack.ts:28-52`](infra/lib/api-gateway-stack.ts#L28-L52), [`OPERATIONS.md:28-66`](MediKiosk2.0/docs/OPERATIONS.md#L28-L66) | VPC Flow Logs, Container Insights, API metrics, and 4 CloudWatch alarms are active, yet logs expire after 7 days (`ONE_WEEK`), `AlertTopic` has zero subscribers, RDS/S3/CloudFront/CloudTrail S3 data logs, X-Ray/ADOT tracing (`REL06-BP07`), Synthetics canaries, and formal clinical SLAs/KPIs (`REL11-BP07`) are absent. **Fix**: Add SNS alert endpoints, extend retention >= 30–90 days, enable X-Ray + ADOT + Synthetics, enable RDS/S3/CloudFront logs, and publish clinical EMF SLIs. |
| **M-06** Manual CDK Deploys, Mutable `:latest` Tags & Missing CI Security Gates | `SEC01-BP05`, `SEC05-BP04`, `SEC06-BP01`, `SEC06-BP02`, `SEC06-BP04`, `SEC11-BP02`, `SEC11-BP03`, `SEC11-BP06`–`BP08`, `REL07-BP01`, `REL08-BP02`, `REL08-BP04`, `REL08-BP05` | **Medium** (`Impact: Moderate, Likelihood: Medium`) | [`ecr-build-stack.ts:28-104`](infra/lib/ecr-build-stack.ts#L28-L104), [`ecs-stack.ts:153`](infra/lib/ecs-stack.ts#L153), [`ci.yml:43-95`](MediKiosk2.0/.github/workflows/ci.yml#L43-L95), [`Dockerfile:1-39`](MediKiosk2.0/Dockerfile#L1-L39) | Python CI runs Ruff Bandit & `mypy --strict` and `Dockerfile` pins `/usr/local/bin/python3` (`uv.lock`), yet CodeBuild pushes mutable `:latest` unsigned images (`privileged: true`), CDK deploys manually via CLI without `cfn-guard`/`cdk-nag` gates, and Inspector/CodeArtifact/AWS Signer/CodePipeline are missing. **Fix**: Automate CodePipeline with `pytest` + `cdk-nag`/`cfn-guard` gates, pin image digests + immutable ECR tags, sign via AWS Signer, and enable Inspector + CodeArtifact. |
| **M-07** Sync Document OCR/LLM Behind 29s Timeout & Retry/Timeout/Cache Gaps | `REL01-BP03`, `REL04-BP02`, `REL05-BP03`, `REL05-BP05`, `REL05-BP06` | **Medium** (`Impact: Moderate, Likelihood: Medium`) | [`document.py:41,54-107`](MediKiosk2.0/src/medikiosk/api/routes/document.py#L41), [`gemini.py:68-70,151-190`](MediKiosk2.0/src/medikiosk/adapters/llm/gemini.py#L68-L70), [`config.py:134-137`](MediKiosk2.0/src/medikiosk/adapters/config.py#L134-L137), [`api-gateway-stack.ts:67`](infra/lib/api-gateway-stack.ts#L67) | `/api/documents/upload` runs OCR/LLM synchronously behind API GW's fixed 29s limit (`REL01-BP03`); `GeminiAdapter` omits explicit per-call timeouts (`REL05-BP05`) and jittered exponential backoff (`REL05-BP03`, also retrying HTTP 400); active container uses in-memory cache across `2..4` ECS tasks (`REL05-BP06`). **Fix**: Move OCR/LLM upload to SQS + worker + 202 status polling, add explicit timeouts + full-jitter backoff (fail-fast 4xx) on LLM/DB calls, and back shared cache with ElastiCache if needed. |
| **M-08** Unmonitored Service Quotas & Failover Headroom | `REL01-BP04`, `REL01-BP06` | **Medium** (`Impact: Moderate, Likelihood: Medium`) | [`monitoring-stack.ts:123-175`](infra/lib/monitoring-stack.ts#L123-L175), [`database-stack.ts:47-50`](infra/lib/database-stack.ts#L47-L50), [`ecs-stack.ts:176-194`](infra/lib/ecs-stack.ts#L176-L194) | No CloudWatch alarms track Service Quotas or `DatabaseConnections` against `db.t4g.micro` `max_connections`, nor verify VPC ENI / Fargate task quotas for peak rolling deploy (`maxHealthyPercent: 200` on 4 tasks = 8 tasks). **Fix**: Add RDS connection-headroom alarms, deploy Quota Monitor alerts, and verify >= 15% quota margin in `ap-southeast-2`. |
| **M-09** Missing Backup Restore Verification & DR Drill Automation | `REL09-BP01`, `REL09-BP03`, `REL09-BP04`, `REL13-BP02`, `REL13-BP03`, `REL13-BP05` | **Medium** (`Impact: High/Moderate, Likelihood: Low/Medium`) | [`database-stack.ts:67-68`](infra/lib/database-stack.ts#L67-L68), [`storage-stack.ts:27-33`](infra/lib/storage-stack.ts#L27-L33), [`OPERATIONS.md:33,41`](MediKiosk2.0/docs/OPERATIONS.md#L33) | Multi-AZ RDS and S3 versioning exist, yet `DocBucket` lacks an AWS Backup scheduled plan + failure alerts, periodic RDS restore verification (`REL09-BP04`) and Multi-AZ forced-failover drills (`REL13-BP03`) are unimplemented, and SSM DR automation runbooks are missing (`REL13-BP05`). **Fix**: Create AWS Backup plan + restore testing + EventBridge alert, run Multi-AZ failover drills, and add SSM/CLI recovery scripts. |
| **M-10** Untested Load/Chaos Resilience & Missing Response Playbooks | `SEC10-BP01`–`BP03`, `REL07-BP04`, `REL08-BP03`, `REL12-BP01`, `REL12-BP03`, `REL12-BP04` | **Medium** (`Impact: High/Moderate, Likelihood: Low/Medium`) | [`OPERATIONS.md:55-66`](MediKiosk2.0/docs/OPERATIONS.md#L55-L66), [`monitoring-stack.ts:115-175`](infra/lib/monitoring-stack.ts#L115-L175) | Repo lacks dual-channel on-call RACI contacts (`SEC10-BP01`/`BP02`), security/failure investigation playbooks (`SEC10-BP03`, `REL12-BP01`), automated k6/Locust load tests (`REL07-BP04`, `REL12-BP03`), and AWS FIS chaos/pipeline resilience tests (`REL08-BP03`, `REL12-BP04`). **Fix**: Document RACI + failure playbooks with Logs Insights queries, wire k6/Locust load tests to CI, and run AWS FIS experiments in staging. |

---

## Low Findings Summary (`25` BPs)

| BP ID | Shard | Primary Evidence | Concise Gap / Action |
|---|---|---|---|
| `SEC03-BP03` | [`S02`](aws-well-architected-review-ledger/S02.md) | `storage-stack.ts:25,42,50-66` | Enable IAM Access Analyzer & AWS Config public-access drift alerts. |
| `SEC05-BP03` | [`S03`](aws-well-architected-review-ledger/S03.md) | `waf-stack.ts:27-102`, `cdn-stack.ts` | Optionally add CloudFront-edge WAFv2 in `us-east-1` & east-west inspection as complexity grows. |
| `SEC06-BP05` | [`S09`](aws-well-architected-review-ledger/S09.md) | `ecr-build-stack.ts:30,53-100` | Schedule periodic CodeBuild OS/dependency rebuilds & route Inspector findings to EventBridge. |
| `SEC09-BP01` | [`S05`](aws-well-architected-review-ledger/S05.md) | `cdn-stack.ts`, `api-gateway-stack.ts` | Configure ACM custom domain certs (and Private CA if internal TLS is adopted). |
| `SEC10-BP05` | [`S11`](aws-well-architected-review-ledger/S11.md) | `FAILURE_ANALYSIS.md:1-21`, `OPERATIONS.md` | Formalize Five-Whys blameless COE template with severity triggers & tracked owners. |
| `SEC11-BP01` | [`S12`](aws-well-architected-review-ledger/S12.md) | `AGENTS.md:47-50,90-105`, `CODEOWNERS` | Establish formal security champions role and recurring threat-modeling training. |
| `SEC11-BP05` | [`S13`](aws-well-architected-review-ledger/S13.md) | `pull_request_template.md`, `ci.yml` | Enforce branch protection independent approvals & security review checklist on `infra/`. |
| `REL01-BP01` | [`S22`](aws-well-architected-review-ledger/S22.md) | `database-stack.ts:47-50,67`, `config.py:191` | Document full Service Quotas & fixed constraints inventory (`ap-southeast-2`). |
| `REL01-BP05` | [`S23`](aws-well-architected-review-ledger/S23.md) | `monitoring-stack.ts`, `medikiosk-infra.ts` | Add automated Quota Monitor polling alerting at 75–80% thresholds. |
| `REL02-BP01` | [`S24`](aws-well-architected-review-ledger/S24.md) | `cdn-stack.ts`, `waf-stack.ts`, `api-gateway-stack.ts` | Add Route 53 custom-domain health checks and rehearse public connectivity loss. |
| `REL03-BP01` | [`S24`](aws-well-architected-review-ledger/S24.md) | `cdn-stack.ts:67-90`, `ecs-stack.ts:173-194` | Split heavy async OCR/LLM endpoints out of main API service when traffic scales. |
| `REL04-BP01` | [`S25`](aws-well-architected-review-ledger/S25.md) | `api/app.py`, `document.py`, `engine.py` | Document formal sync/async/batch classification matrix across RDS, S3, and LLMs. |
| `REL05-BP01` | [`S20`](aws-well-architected-review-ledger/S20.md) | `gemini.py:139-195`, `ecs-stack.ts:123` | Add formal stateful circuit breakers around external LLM/ABDM clients. |
| `REL05-BP02` | [`S20`](aws-well-architected-review-ledger/S20.md) | `api-gateway-stack.ts:44-46`, `waf-stack.ts:78-102` | Load-test `50 rps / 100 burst` + WAF `2000 req/5m` thresholds vs. `2..4` ECS task ceiling. |
| `REL05-BP04` | [`S20`](aws-well-architected-review-ledger/S20.md) | `health.py:44-57`, `document.py:54-93` | Complement HTTP 503 health fail-fast with SQS+DLQ buffering for long OCR jobs. |
| `REL05-BP07` | [`S21`](aws-well-architected-review-ledger/S21.md) | `ecs-stack.ts:123`, `config.py:98,122,210` | Add dynamic AWS AppConfig emergency load-shedding flags without ECS redeploy. |
| `REL06-BP03` | [`S15`](aws-well-architected-review-ledger/S15.md) | `monitoring-stack.ts:92-213` | Subscribe responder endpoints to `AlertTopic` and route AWS Health events via EventBridge. |
| `REL07-BP02` | [`S26`](aws-well-architected-review-ledger/S26.md) | `health.py:44-57`, `monitoring-stack.ts:92-213` | Add RDS `FreeStorageSpace` + NLB `UnHealthyHostCount` subscriber notifications. |
| `REL07-BP03` | [`S26`](aws-well-architected-review-ledger/S26.md) | `ecs-stack.ts:43-45,176-194` | Add MemoryUtilization / request-count target tracking alongside 70% CPU scaling. |
| `REL08-BP01` | [`S27`](aws-well-architected-review-ledger/S27.md) | `MediKiosk2.0/docs/OPERATIONS.md:1-66` | Add quantitative post-deploy validation gates (`/api/health`, 0 `5XX`) & rollback scripts. |
| `REL09-BP02` | [`S19`](aws-well-architected-review-ledger/S19.md) | `ecs-stack.ts:57-86`, `database-stack.ts:61` | Protect backup vaults with dedicated KMS CMKs and CloudTrail backup-delete alerts. |
| `REL11-BP03` | [`S17`](aws-well-architected-review-ledger/S17.md) | `ecs-stack.ts:173-194`, `database-stack.ts:62` | Add 2nd NAT GW and wire EventBridge alarms to SSM/Lambda healing actions. |
| `REL11-BP04` | [`S17`](aws-well-architected-review-ledger/S17.md) | `ecs-stack.ts:176-203`, `vpc-stack.ts:31` | Verify 2 pre-provisioned ECS tasks survive N-1 AZ loss without scaling control-plane lag. |
| `REL11-BP06` | [`S18`](aws-well-architected-review-ledger/S18.md) | `monitoring-stack.ts:92-213` | Subscribe responders to `AlertTopic` & add composite latency/error + AWS Health alerts. |
| `REL12-BP02` | [`S28`](aws-well-architected-review-ledger/S28.md) | `CLINICAL_REGULATORY.md`, `OPERATIONS.md` | Standardize blameless post-incident COE review template (`docs/COE_TEMPLATE.md`). |

---

## Cross-Pillar Trade-Offs & New AWS Experience Guardrails

1. **Cost / Free Tier vs. Reliability & Security Isolation (`F-01`, `F-04`, `M-01`)**: Under **The new AWS experience (`FREE` plan)**, `backupRetention` is capped at `1 day` (`database-stack.ts:67`), the project runs in a single AWS account `368138022407` and single Region `ap-southeast-2` (prohibiting multi-Region DB/S3 replication, Route 53 geolocation/failover routing, Lambda@Edge, and CloudFormation StackSets), and keeping `natGateways: 1` saves ~$32/mo at the cost of a single-AZ outbound egress SPOF. **Recommendation**: Retain single-Region `ap-southeast-2` compliance while upgrading to Paid tier before live PHI onboarding to unlock multi-day RDS retention (`14–35d`), multi-project isolation, and `natGateways: 2`.
2. **Synchronous Simplicity vs. Resilience & Fault Bulkheads (`M-07`)**: Inline OCR/LLM processing avoids SQS + worker state tracking in MVP, yet couples clinical screening availability to external LLM latency beneath API Gateway's hard `29s` timeout. Introducing SQS + async 202 polling trades minor client complexity for non-blocking fault isolation and `REL01-BP03`/`REL10-BP03` compliance.
3. **Rapid Dev Teardown vs. Cyber Resilience (`F-03`)**: `RemovalPolicy.DESTROY`, `autoDeleteObjects: true`, and `deletionProtection: false` speed sandbox iteration in dev, but expose production PHI and backups to irreversible wipe (`REL09-BP05`). Gate these flags strictly by `environment` context (`prod` => `RETAIN` + `deletionProtection: true` + Vault Lock / Object Lock).

---

## Eisenhower Prioritization Matrix & Remediation Roadmap

```
                  URGENT                                  NOT URGENT
          +-------------------------------------+-------------------------------------+
IMPORT-   | P0 (Immediate — Quick Wins)         | P2 (Strategic — Plan & Upgrade)     |
ANT       | • F-03 (Part): RETAIN +             | • F-01: Paid tier & Prod/Dev project|
          |   deletionProtection=true on prod   |   account separation (SEC01-BP01)   |
          | • F-04 (Part): Document RTO/RPO     | • F-04 (Part): Paid tier RDS >=14d  |
          |   & clinical SLAs (REL13-BP01,11-07)|   backupRetention + KMS CMKs (M-04) |
          | • M-05 (Part): Add AlertTopic SNS   | • M-02: Amazon Cognito + API GW JWT |
          |   subscribers + >=30d log retention |   authorizer + Verified Permissions |
          | • M-07 (Part): Gemini/asyncpg explicit| • M-07: Async SQS OCR/LLM worker +  |
          |   timeouts + full-jitter backoff    |   ElastiCache stateless cache       |
          |                                     | • M-06: CodePipeline + Signer +     |
          |                                     |   CodeArtifact + cfn-guard + Digest |
          +-------------------------------------+-------------------------------------+
          | P1 (Short-Term Engineering)         | P3 (Continuous Verification)        |
          | • F-02: Secrets Manager auto-       | • M-09: Periodic AWS Backup restore |
          |   rotation schedules (30-90d)       |   drills + Multi-AZ failover drills |
          | • F-03: AWS Backup Vault Lock +     | • M-10: Automated k6/Locust load    |
          |   S3 Object Lock + Malware Protect  |   tests + AWS FIS chaos + Game Days |
          | • M-01: natGateways: 2 (Multi-AZ)   | • L-*: Route 53 checks, AppConfig   |
          | • M-03: GuardDuty, Security Hub,    |   emergency levers, Access Analyzer,|
          |   Inspector, Macie, Threat Model    |   Security Champions & COE template |
          | • M-05: X-Ray + ADOT + Synthetics   |                                     |
          |   + RDS/S3/CloudFront logs + EMF    |                                     |
          | • M-08 / M-10: DB connection alarm, |                                     |
          |   Quota Monitor & incident playbooks|                                     |
          +-------------------------------------+-------------------------------------+
```

### Recommended Next Steps
1. **Immediate Hardening PR (`P0` / `P1`, no account upgrade needed)**: Make `RemovalPolicy.RETAIN` and `deletionProtection: true` conditional on production context (`database-stack.ts`, `storage-stack.ts`); add Secrets Manager rotation schedules (`secrets-stack.ts`); subscribe on-call responders to `AlertTopic` and raise CloudWatch log retention >= 30 days (`monitoring-stack.ts`); add explicit timeouts + jittered exponential backoff in `GeminiAdapter` / DB sessions (`gemini.py`); codify RTO/RPO + availability SLA + incident playbooks in `OPERATIONS.md` and `CLINICAL_REGULATORY.md`.
2. **Pre-Production Clinical Readiness (`P1` / `P2`)**: Increase `natGateways` to `2`; enable GuardDuty, Security Hub CSPM, Inspector, Macie, and CloudWatch Logs data protection; move `/api/documents/upload` OCR/LLM to async SQS worker; migrate `/api/auth/token` to Amazon Cognito + API Gateway JWT Authorizer; automate CI/CD via CodePipeline with `cfn-guard` / `cdk-nag`, immutable image digests, and AWS Signer.
3. **Paid Plan Transition Gate (`F-01`, `F-04`)**: Upgrade AWS project `368138022407` from the `FREE` tier before onboarding live patient PHI so RDS `backupRetention` can exceed 1 day (`14–35 days`), AWS Backup Vault Lock Compliance mode can be enforced, and production workloads can run in an isolated AWS project.
