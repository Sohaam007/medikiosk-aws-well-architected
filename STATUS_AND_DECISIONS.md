# Project Status, Architecture Decisions & Agent Handoff

> **Last Verified:** 2026-11-29 (IST) · **AWS Project:** `368138022407` (`FREE` Plan, New AWS Experience) · **Selected Region:** `ap-southeast-2` (Sydney)  
> **Primary Live CloudFront App (Full Backend + Multi-AZ RDS + WAF):** https://d1v58tddqe8107.cloudfront.net  
> **Public Source Repository:** https://github.com/Sohaam007/medikiosk-aws-well-architected  
> **Zero-Cost Static Demo Mirror (GitHub Pages `$0/mo`):** https://sohaam007.github.io/medikiosk-aws-well-architected/

---

## 1. Current Operational Status (For Judges & Future Agents)

| Surface / Resource | Status | Location / Reference | Notes |
| --- | --- | --- | --- |
| **Live AWS Deployment (`Option C Static Mode`)** | **STATIC LIVE (`<$0.15/mo`)** | `ap-southeast-2` · `MediKioskCdnStack` + `MediKioskStorageStack` | All `9` backend/RDS/NAT/WAF/Auth/Secrets/Monitoring stacks torn down cleanly post-submission (`$147.72` credits preserved; KMS keys `PendingDeletion`, `0` RDS/ECS/NAT/WAF). CloudFront `https://d1v58tddqe8107.cloudfront.net` serves live static React SPA + `503` JSON fallback via `-c staticOnly=true`. |
| **Frontend & Live Routes** | **LIVE HTTP 200** | `/` · `/kiosk` · `/community` · `/queue` · `/demo` | Built cleanly with React 19 + Vite + `sw.js` PWA cache; synced to S3 `medikiosk-frontend-368138022407`. |
| **Zero-Cost Static Mirror** | **ACTIVE (`$0/mo` · Default Demo)** | `gh-pages` branch (`scripts/deploy-pages.workflow.yml` template) | Built cleanly from `MediKiosk2.0/frontend` with `VITE_BASE_PATH=/medikiosk-aws-well-architected/`; full WebGPU/WebGL2 3D Heart (`realistic_human_heart.glb`) + static fallbacks stay live even when AWS stacks are paused or torn down. |
| **Well-Architected Audit (`115/115` BPs)** | **VERIFIED (`3.3 / 5`)** | `aws-well-architected-review-report.md` | `Run 20261128T182145Z-v3wa`; `10/10` spot-checks passed, `0` unverified reads (`evidence/after-v3/wa-review/`). |
| **Showcase Video, Cover & YouTube Pack** | **RENDERED & VERIFIED** | `submission/MediKiosk2.0_AWS_WellArchitected_Hackathon.mp4` | `1920x1080` @ `30fps`, `170.00s`, `28.55 MB`; matched Amazon-template `cover_medikiosk_v2.jpg` (`1200x675`), `youtube_thumbnail_v2.jpg` (`1280x720`), and `YOUTUBE_METADATA.md`. |
| **Free-Tier FinOps & Alerts** | **PROTECTED** | `$157.99` Credits Left · `$45.0` Budget Cap | Note: `pause-aws.ps1 -StopRds` saves ~$2.07/day while NAT GWs/NLB/WAF/Config/KMS continue (~$4.35/day) and RDS auto-restarts after 7d; under `environment=prod` (`infra/cdk.json`), `cleanup-aws.ps1 -ConfirmDestroy` preserves `RemovalPolicy.RETAIN` RDS/Secrets/KMS/Auth/Vault unless manually removed. |

---

## 2. Key Technical & Audit Decisions (Do Not Break Without Reason)

- **DEC-01 — 100% Real Live AWS Cloud (Zero AWS Emulators):**  
  Neither LocalStack nor Moto is used (`MediKiosk2.0/pyproject.toml`). All telemetry, WAF blocks (`HTTP 403`), Cognito rejections (`HTTP 401`), RDS Multi-AZ encryption (`rds.force_ssl = 1`), 30-day secret rotation (`MediKioskDbRotation`), CloudTrail, AWS Config (`4/4 COMPLIANT`), and CloudWatch PII masking (`**********`) run against real provisioned AWS resources in `ap-southeast-2`.
- **DEC-02 — Honest `3.3 / 5` Well-Architected Score Calibration (Zero Inflation):**  
  - **Before (`evidence/before/wa-review/`):** `2.0 / 5` (`30.5%`, Security `45.7%`, Reliability `33.3%`) — `6 Implemented`, `1 Critical` (`F-01` plaintext ECS secrets), `27 High`, `57 Medium`, `13 Low`.  
  - **After V3 (`aws-well-architected-review-report.md`):** **`3.3 / 5`** (`58.6%` of `99` determined BPs; Security `3.4 / 5` `60.7%`, Reliability `3.3 / 5` `57.0%`) — **`24 Implemented` (`+300%`)**, **`0 Critical` (`-100%`)**, **`9 High` (`-67%`)**.  
  - All `9` remaining High BPs (`SEC01-BP01`, `SEC04-BP02`, `REL06-BP03`, `REL11-BP06`, `SEC09-BP02`, `REL09-BP03..05`, `REL13-BP03`) are **intentionally retained & disclosed** due to Free-Tier single-project bounds (no Organizations/GuardDuty, 1-day RDS backup limit, unlocked Vault Lock, internal `TCP:80->8000` VPC Link hop). Do not mark these `Implemented` without upgrading AWS plan tier and re-deploying.
- **DEC-03 — Explicit Runtime Integration Truth (`MediKiosk2.0/docs/INTEGRATIONS.md`):**  
  - **Live Database & API:** `/api/health` (`503` fail-loud on DB drop), `/api/intake/start`, `/api/clinician/queue`, and `/api/community/hospitals` (`8` WB hospitals) persist live in Multi-AZ PostgreSQL `16.13`.  
  - **Gemini & Fallback:** `POST /api/community/.../synthesize` injects `medikiosk/gemini-api-key` from Secrets Manager under a `15s` timeout ceiling and degrades gracefully to `generated_by: "deterministic-fallback"` (`HTTP 200`).  
  - **CardioVision & Labeled Mock Seams:** Live ECS runs `CARDIOVISION_MODE=mock` (`cad_prob: 0.7099`, `lad: 0.6671`); optional local `xgboost>=3.0` weights live in `MediKiosk2.0/models/cardiovision/`. 3D heart uses `cardio_heart_lod1.glb` (`334 KB`) with 2D fallback. ABDM, PM-JAY, WhatsApp, and `/speech` remain labeled mock/offline-safe seams (`LOCAL DEMO`).
- **DEC-04 — Zero Browser API Keys & Constant-Time Auth (`MediKiosk2.0/src/medikiosk/api/routes/auth.py`):**  
  Frontend never holds an internal `API_KEY`; browser kiosks bootstrap scoped short-lived JWTs (`1800s` TTL) via `POST /api/auth/kiosk-session`. Service token calls enforce `hmac.compare_digest(x_api_key, expected)` (`401` on invalid), and admin endpoints enforce API Gateway `CognitoAuthorizer`.
- **DEC-05 — Track A Freeze & FinOps Guardrails:**  
  Sibling folder `../SEVA_2026_MediKiosk2.0` must stay **completely untouched** (verified unmodified). Stay inside `FREE` tier AWS limits (`$45.0` USD budget cap). Archive of intermediate V2 WA review artifacts is preserved in `evidence/archive-prev-v2/`.

---

## 3. Repository Map & Verification Commands

| Path | Role |
| --- | --- |
| `MediKiosk2.0/` | FastAPI backend (`732` pytest pass, `mypy src/ --strict` 216 files, `ruff` 311) + React 19 PWA (`oxlint` 168 files, `vite build`) |
| `infra/` | `11` AWS CDK TypeScript stacks + `CODEPIPELINE_DEPLOYMENT_GUIDE.md` (`npx cdk synth --strict --quiet` -> 0 errors) |
| `evidence/` | `before/`, `after-v3/` (live CLI outputs + 18 desktop UI/Console screenshots), and `archive-prev-v2/` |
| `scripts/` | `pause-aws.ps1` (safe compute pause + RDS stop) & `cleanup-aws.ps1 -ConfirmDestroy` (full 11-stack teardown) |
| `submission/` | Remotion V6 studio workspace (`submission/video/`), final MP4 (`170.00s`), `cover_medikiosk_v2.jpg`, `youtube_thumbnail_v2.jpg`, `YOUTUBE_METADATA.md`, `HACKATHON_WRITEUP.md`, `VIDEO_SCRIPT_3MIN.md` |
| `scripts/deploy-pages.workflow.yml` | Reference GitHub Actions workflow template for rebuilding the `$0/mo` `gh-pages` static mirror (`404.html` + `.nojekyll`) |

```powershell
# Re-verify everything cleanly
cd MediKiosk2.0; uv run --extra dev pytest tests/ -q; uv run --extra dev mypy src/ --strict; uv run --extra dev ruff check src/ tests/
cd MediKiosk2.0\frontend; npm run lint; npm run build
cd ..\..\infra; npx cdk synth --strict --quiet
```
