# MediKiosk 2.0 — AWS Well-Architected Clinical Navigation & Community Hub

> **Published AWS Builder Center Project:** https://builder.aws.com/project/3MpTu9nPa6KJKO7lLMYjiTv0saG/medikiosk-20-multilingual-triage-and-verified-hospital-hub-audited-live-on-aws  
> **Unlisted Showcase Video (`2m 51s`):** https://youtu.be/XDaI1eYgSxg  
> **Live AWS CloudFront Static Demo (Option C `-c staticOnly=true`, `<$0.15/mo`):** https://d1v58tddqe8107.cloudfront.net *(full 11+1 stack V3 topology audited live first; 9 backend/RDS/NAT stacks torn down cleanly post-submission)*  
> **Public GitHub Repo:** https://github.com/Sohaam007/medikiosk-aws-well-architected · **Zero-Cost Static Pages Demo (`$0/mo`):** https://sohaam007.github.io/medikiosk-aws-well-architected/  
> **Patient Kiosk (`/kiosk`), Community Hub (`/community`) & 3D Heart (`/heart-viewer`):** [`/kiosk`](https://d1v58tddqe8107.cloudfront.net/kiosk) · [`/community`](https://d1v58tddqe8107.cloudfront.net/community) · [`/heart-viewer`](https://d1v58tddqe8107.cloudfront.net/heart-viewer) · [`/demo`](https://d1v58tddqe8107.cloudfront.net/demo)  
> **Project Status & Decisions:** [`STATUS_AND_DECISIONS.md`](STATUS_AND_DECISIONS.md)  
> **Before → After Well-Architected Score:** **`2.0 / 5 → 3.3 / 5`** (`1 → 0` Critical BPs, `27 → 9` High BPs, `6 → 24` (`+300%`) Implemented across **115 / 115** live Security + Reliability Best Practices on real AWS `ap-southeast-2`, zero AWS emulators)

---

## Why This Exists (The Vishwakarma Puja Origin)

One day after my **AWS Student Builder Group Leader** onboarding call at **Heritage Institute of Technology (HITK)** in September 2026, my father fell seriously ill in our home village. Over the following days, our family had to navigate town-to-town referrals into Kolkata with conflicting informal advice, inconsistent private-hospital practices, hidden costs, and scattered paper prescriptions—with no single reliable tool to assess clinical urgency, track portable records, or compare hospitals transparently.

**MediKiosk 2.0** addresses both halves of that crisis:
1. **Multilingual Clinical Kiosk & Screening (`MediKiosk2.0/`):** 13-language guided intake, interactive 2D anatomical body map (`Head & Brain`, `Chest & Heart`, `Upper/Lower Abdomen`, `Back`), deterministic NEWS2 + clinical red-flag safety vetoes, ML cardiovascular/multi-disease risk screening, and portable handoff summaries.
2. **Verified Community Hospital Insights Hub (`/community`):** Anti-bot verified patient and caregiver experiences paired with PII-scrubbed hospital insights, Swasthya Sathi & cost comparison context, and automated/deterministic synthesis so families aren't left guessing in emergencies.

---

## Repository Structure

| Path | Purpose |
| --- | --- |
| [`STATUS_AND_DECISIONS.md`](STATUS_AND_DECISIONS.md) | Single-source operational status, architectural decisions (`DEC-01..DEC-05`), live/static URLs, and integration boundaries for future agents & judges |
| [`infra/`](infra/) | 11-stack AWS CDK TypeScript architecture (`Vpc`, `Secrets`, `Auth`, `Database` + nested `MediKioskDbRotation`, `Storage`, `EcrBuild`, `Ecs`, `ApiGateway`, `Waf`, `Cdn`, `Monitoring`) + [`CODEPIPELINE_DEPLOYMENT_GUIDE.md`](infra/docs/CODEPIPELINE_DEPLOYMENT_GUIDE.md) |
| [`MediKiosk2.0/`](MediKiosk2.0/) | FastAPI backend (`src/medikiosk/`) + React 19 / Vite frontend (`frontend/`) including hardened auth/readiness (`kiosk-session`, `CognitoAuthorizer`, `503` readiness), `/community` hub, and `732` passing tests (`mypy --strict` across `216` files, `ruff`, `oxlint`) |
| [`evidence/`](evidence/) | Immutable Phase 1 (`before/`) and Phase 3 (`after-v3/`) live AWS receipts (`cfn-stacks`, `iam`, `ecs`, `rds`, `waf`, `security-governance`, live curl smoke checks, 14 desktop UI & AWS Console screenshots, and 115-BP WA review exports) |
| [`aws-well-architected-review-report.md`](aws-well-architected-review-report.md) | Latest V3 115-BP AWS Well-Architected Review report (`Run 20261128T182145Z-v3wa`, backed by [`aws-well-architected-review-ledger/`](aws-well-architected-review-ledger/index.md)) |
| [`scripts/`](scripts/) | FinOps lifecycle controls: [`pause-aws.ps1`](scripts/pause-aws.ps1) (safe pause) and [`cleanup-aws.ps1`](scripts/cleanup-aws.ps1) (11-stack teardown with RDS `DeletionProtection` handling) |
| [`submission/`](submission/) | 1080p showcase MP4 ([`MediKiosk2.0_AWS_WellArchitected_Hackathon.mp4`](submission/MediKiosk2.0_AWS_WellArchitected_Hackathon.mp4)), [`cover_medikiosk_v2.jpg`](submission/cover_medikiosk_v2.jpg), [`youtube_thumbnail_v2.jpg`](submission/youtube_thumbnail_v2.jpg), [`YOUTUBE_METADATA.md`](submission/YOUTUBE_METADATA.md), [`HACKATHON_WRITEUP.md`](submission/HACKATHON_WRITEUP.md), and [`VIDEO_SCRIPT_3MIN.md`](submission/VIDEO_SCRIPT_3MIN.md) |

---

## Phase 1 → Phase 3 V3 Hardening Highlights (`ap-southeast-2`)

- **Critical Risks Eliminated (`1 → 0`, `-100%`):** Removed plaintext DB/API/JWT container environment variables in ECS (`F-01`); migrated all secrets (`database`, `api-key`, `jwt`, `gemini-api-key`) into AWS Secrets Manager with automatic 30-day PostgreSQL credential rotation (`MediKioskDbRotation`).
- **Least-Privilege IAM & KMS Encryption:** Stripped all `*FullAccess` managed policies from `MediKioskTaskRole` (`attachedPolicies: []`) in favor of tightly scoped inline IAM statements, encrypted by customer-managed KMS keys (`MediKioskDataKey` and observability CMK).
- **Zero-Trust Auth & Edge Defense:**
  - `POST /api/auth/token` requires `X-API-Key` (`401` when missing); browser kiosks use scoped short-lived JWTs (`1800s` TTL via `/api/auth/kiosk-session`) with zero API keys shipped in frontend bundles.
  - Admin endpoints enforce Amazon Cognito JWT validation (`CognitoAuthorizer` → `401` without token).
  - Associated AWS WAFv2 WebACL actively blocks SQLi and `>8 KB` payloads (`403` confirmed live).
- **Multi-AZ Resilience & Governance:** Upgraded RDS PostgreSQL `16.13` (`db.t4g.micro`) to Multi-AZ with `rds.force_ssl = 1`, `deletionProtection: true`, Performance Insights, 2x NAT Gateways, 2..4 AZ Fargate autoscaling, `503` DB health-probe readiness, SQS OCR queue (`medikiosk-ocr-queue`), CloudTrail, AWS Backup Vault (`medikiosk-backup-vault`), `4/4 COMPLIANT` AWS Config rules, CloudWatch Logs IP PII masking, and `8` OK CloudWatch alarms.
- **Honest Free-Tier Reporting (`3.3 / 5` Maturity):** High findings dropped **`27 → 9`** (`-67%`). All remaining `9` High findings are transparently documented (single `FREE` project without Organizations/GuardDuty, Free-Tier 1-day RDS backup cap, unlocked Backup Vault Lock, no formal DR restore drill executed yet, and internal VPC Link `TCP:80->8000`).

---

## Verification & FinOps Lifecycle

```powershell
# Backend & Frontend Quality Gates (inside MediKiosk2.0/)
uv run --extra dev pytest tests/ -q          # 732 passed
uv run --extra dev mypy src/ --strict        # 0 errors across 216 files
uv run --extra dev ruff check src/ tests/    # all checks passed
cd frontend; npm run lint; npm run build     # oxlint + vite build clean

# Infrastructure Synthesis (inside infra/)
npx cdk synth --strict --quiet               # 0 cdk-nag errors across 11 stacks

# AWS Free-Tier Cost Protection ($147.72 credits remaining; $45.0 USD budget cap; Option C active: only Storage + CDN kept)
.\scripts\pause-aws.ps1                      # Suspend non-essential compute & stop RDS safely
.\scripts\cleanup-aws.ps1 -ConfirmDestroy    # Full stack teardown (dry-run safe without flag)
```
