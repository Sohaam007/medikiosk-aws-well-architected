# MediKiosk 2.0 — "Let the Agent Review You" Hackathon Submission Writeup

> **Published AWS Builder Center Submission:** https://builder.aws.com/project/3MpTu9nPa6KJKO7lLMYjiTv0saG/medikiosk-20-multilingual-triage-and-verified-hospital-hub-audited-live-on-aws  
> **Unlisted Showcase Video (`2m 51s`):** https://youtu.be/XDaI1eYgSxg  
> **Live AWS CloudFront Static Demo (`ap-southeast-2`, Option C `-c staticOnly=true`):** https://d1v58tddqe8107.cloudfront.net  
> **Public GitHub Repo:** https://github.com/Sohaam007/medikiosk-aws-well-architected · **Zero-Cost Static Demo (`$0/mo`):** https://sohaam007.github.io/medikiosk-aws-well-architected/  
> **Key Live Routes:** [`/kiosk`](https://d1v58tddqe8107.cloudfront.net/kiosk) · [`/community`](https://d1v58tddqe8107.cloudfront.net/community) · [`/heart-viewer`](https://d1v58tddqe8107.cloudfront.net/heart-viewer) · [`/demo`](https://d1v58tddqe8107.cloudfront.net/demo)  
> **Status & Architecture Decisions:** [`STATUS_AND_DECISIONS.md`](../STATUS_AND_DECISIONS.md)  
> **Well-Architected Audit Delta (115 / 115 Live BPs):** **`2.0 / 5 → 3.3 / 5`** (`1 → 0` Critical, `27 → 9` High, `6 → 24` (`+300%`) Implemented on real live AWS `ap-southeast-2`, zero AWS emulators)

---

## 1. Inspiration & Builder Story

My name is **Soham Paul**, and I serve as the **AWS Student Builder Group Leader** at **Heritage Institute of Technology (HITK)**, onboarded in September 2026. Just one day after my AWS Student Builder Group onboarding call—on **Vishwakarma Puja**—my father fell seriously ill in our home village. What followed was an exhausting cascade of town-to-town referrals toward Kolkata. As a student navigating emergency healthcare for the first time, our family had no reliable way to judge clinical severity early, no unified record to hand over between district clinics and city specialists, and no transparent way to compare hospital capabilities, Swasthya Sathi coverage, or actual treatment costs amidst conflicting informal opinions.

**MediKiosk 2.0** was built to solve both sides of that emergency:
- **Standardized Multilingual Triage & Portable Profiles (`/kiosk`):** Patients interact via 13 Indian languages and an interactive 2D anatomical body map (`Chest & Heart`, `Abdomen`, `Head & Brain`, `Back`). Deterministic NEWS2 scoring and red-flag safety vetoes immediately escalate chest pain or breathlessness (`ACUTE_CARDIORESPIRATORY_RED_FLAG`), backed by ML cardiovascular/multi-disease risk screening and a portable hospital handoff profile.
- **Verified Community Hospital Insights Hub (`/community`):** A new full-stack module seeded with 8 West Bengal hospitals where families can read and contribute verified, anti-bot moderated reviews and hospital comparisons with automatic PII scrubbing and AI/deterministic synthesis—turning painful trial-and-error into shared community intelligence.

---

## 2. Why We Audited Live AWS Infrastructure (And What the Agent Found)

Deploying clinical workflows quickly is only half the engineering challenge. Using **Agent Toolkit (`aws-well-architected-review`)**, **Graphify** (`548` files mapped into `5,343` knowledge-graph nodes across `12,415` edges), and **AWS MCP Tools**, we audited the running `ap-southeast-2` 10-stack live AWS deployment (never an AWS emulator / no LocalStack) before declaring victory.

### Phase 1 Baseline Audit (`2.0 / 5` Maturity · `30.5%`)
Reading all `115 / 115` Best Practices across live AWS documentation and deployed telemetry revealed severe gaps plus **two hidden application bugs** missed by static cloud templates alone:

| Finding | Pillar / Severity | Live Evidence in Baseline |
| --- | --- | --- |
| **F-01** | **Critical** (`SEC02-BP03`) | ECS container task definition passed plaintext `DATABASE_URL`, `API_KEY`, and `JWT_SECRET_KEY` environment variables. |
| **F-02** | **Hidden Code Bug** | `POST /api/auth/token` minted valid HS256 JWTs without verifying caller credentials (`HTTP 200` unauthenticated). |
| **F-03** | **High** (`SEC05-BP02` / `SEC09`) | AWS WAFv2 WebACL was deployed but **unassociated**; API Gateway ran without Cognito authorization and allowed SQLi probes (`HTTP 200`). |
| **F-04** | **High** (`SEC02-BP02` / `SEC03`) | ECS `TaskRole` attached overly broad `*FullAccess` AWS managed policies (`AmazonS3FullAccess`, `AmazonRDSFullAccess`). |
| **F-05** | **High** (`REL10-BP01` / `SEC08`) | Single-AZ RDS (`force_ssl` off) and single NAT Gateway created multi-tier single points of failure. |
| **F-06** | **Hidden Code Bug** | `GET /api/health` caught database connection exceptions and still returned `HTTP 200`, masking outages from NLB health checks. |

---

## 3. Phase 3 V3 Hardening & Architectural Transformation (`11 + 1` Stacks)

We remediated every Critical and application-level defect across infrastructure (`infra/`), Python FastAPI (`MediKiosk2.0/src/`), and React frontend (`MediKiosk2.0/frontend/`) without exceeding AWS Free-Tier credits:

1. **Identity, Secrets & Cryptography:**
   - Added `MediKioskSecretsStack` + nested `MediKioskDbRotation` for Secrets Manager storage (`api-key`, `jwt`, `gemini-api-key`) and automatic **30-day PostgreSQL secret rotation**.
   - Replaced all `*FullAccess` managed policies on `MediKioskTaskRole` (`attachedPolicies: []`) with tightly scoped inline IAM statements targeting specific S3 prefixes, Secrets Manager ARNs, KMS keys, and `medikiosk-ocr-queue`.
   - Provisioned rotating Customer-Managed KMS Keys (`MediKioskDataKey` and observability CMK).
2. **Zero-Trust Auth & Edge Defense:**
   - Added `MediKioskAuthStack` (Amazon Cognito User Pool + `CognitoAuthorizer` enforcing `401` on protected `/api/admin/*` routes).
   - Replaced client-embedded API keys with scoped kiosk session JWTs (`POST /api/auth/kiosk-session`, `1800s` TTL) while hardening `POST /api/auth/token` with constant-time `X-API-Key` enforcement (`401` unauthenticated).
   - Associated AWS WAFv2 WebACL (Common Rule Set + SQLi + `>8 KB` body payload blocking → confirmed `403` on live probes).
3. **Multi-AZ Reliability, Async Decoupling & Governance:**
   - Upgraded RDS PostgreSQL `16.13` (`db.t4g.micro`) to **Multi-AZ** with `rds.force_ssl = 1`, `deletionProtection: true`, Performance Insights (`7`-day retention), and CloudWatch log exports.
   - Deployed `2` NAT Gateways, `2..4` Fargate autoscaling across two AZs (`:build-4` via CodeBuild), SQS OCR queue (`medikiosk-ocr-queue`), and real `503` readiness checks on `/api/health`.
   - Added **CloudTrail**, **AWS Backup** (`medikiosk-backup-vault`), **4/4 COMPLIANT AWS Config Rules**, **CloudWatch Logs Data Protection** (masking raw IPs as `**********`), a synthetic probe Lambda (`medikiosk-synthetic-health-probe` → `{"ok": 1}`), and **8 Active CloudWatch Alarms (`OK`)**.

---

## 4. Honest Independent V3 Score & Verification Proof

Re-running the full 115-BP **AWS Well-Architected Review** (`Run 20261128T182145Z-v3wa`, `10/10` random spot-checks passed, `0` unverified reads) measured real progress—with zero synthetic score inflation:

| Metric | Phase 1 Baseline | Phase 3 V3 Hardened | Delta |
| --- | --- | --- | --- |
| **Overall Maturity Score** | `2.0 / 5` (`30.5%`) | **`3.3 / 5`** (`58.6%` of 99 determined BPs) | **+65% relative gain** |
| **Security / Reliability Pillar** | `45.7%` / `33.3%` | **`60.7% (3.4/5)` / `57.0% (3.3/5)`** | Both >55% |
| **Critical Risk BPs** | `1` (`F-01`) | **`0`** | **`-100%` (Eliminated)** |
| **High Risk BPs** | `27` | **`9`** (`5` grouped findings `H-01`..`H-05`) | **`-67%` Reduction** |
| **Implemented BPs** | `6` | **`24`** (+`68` Partial, `7` Not Impl, `4` NA, `12` CD) | **`+300%` Implemented** |

**Transparent Disclosure of All 9 Remaining High Findings:** Under AWS Free Plan constraints in a single account (`368138022407`), we intentionally report all `9` remaining High gaps honestly rather than marking them Implemented: single-account isolation (`SEC01-BP01`, no Organizations/GuardDuty on Free Plan), unlocked Backup Vault Lock (`REL09-BP03`), Free-Tier 1-day RDS backup retention cap (`REL09-BP04`), absence of a formal automated restore drill (`REL09-BP05`, `REL13-BP03`), VPC-internal `TCP:80->8000` hop behind API GW VPC Link (`SEC09-BP02`), lack of IAM Access Analyzer (`SEC04-BP02`), single-region `ap-southeast-2` edge posture (`REL06-BP03`), and single-region failover ceiling (`REL11-BP06`).

### Engineering & FinOps Verification
- **Tests & Static Analysis:** `732` Python tests pass (`pytest`), `mypy src/ --strict` (`0` errors across `216` files), `ruff` (`311` files clean), `oxlint` (`0` errors across `170` files), `vite build` (`tsc -b`), and `npx cdk synth --strict --quiet` (`0` `cdk-nag` errors across both full `11` stacks and `-c staticOnly=true`).
- **Live Free-Tier FinOps (`$147.72` Credits Remaining Post-Teardown):** Audited inside AWS Free Tier credits under project `368138022407` and Budget `MediKiosk-Hackathon-20USD-Cap` (`$45.0` USD limit); Option C executed cleanly post-submission (9 compute/RDS/NAT stacks deleted, keeping CloudFront `https://d1v58tddqe8107.cloudfront.net` + S3 alive under `$0.15/mo`).
- **Permanent `$0/mo` Mirror & CI/CD Blueprint:** Documented AWS CodePipeline V2 deployment in [`infra/docs/CODEPIPELINE_DEPLOYMENT_GUIDE.md`](../infra/docs/CODEPIPELINE_DEPLOYMENT_GUIDE.md), paired with `VITE_BASE_PATH` GitHub Pages support so the interactive UI and demo theater stay accessible after post-judging teardown.
