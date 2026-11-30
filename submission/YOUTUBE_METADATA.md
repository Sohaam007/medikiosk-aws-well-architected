# MediKiosk 2.0 — YouTube Upload Pack

> **Video File:** `submission/MediKiosk2.0_AWS_WellArchitected_Hackathon.mp4` (`1920x1080` @ `30fps`, `2m 50s` / `170.00s`, `5,100` frames, `28.55 MB`)  
> **Thumbnail File:** `submission/youtube_thumbnail_v2.jpg` (`1280x720` 16:9)  
> **Channel / Visibility Recommendation:** `Unlisted` or `Public` (so AWS Builder Center embeds & hackathon judges can watch without sign-in) · **Category:** `Science & Technology` · **Made for Kids:** `No`

---

## 1. Recommended YouTube Title (`<= 100` chars)

**Primary Recommended Title (`85 / 100` chars):**
```text
MediKiosk 2.0: Let the Agent Review You | 115 Live AWS Well-Architected Checks (HITK)
```

**Alternative Title A (`85 / 100` chars — Problem-Solution / Audit Hook):**
```text
How an AI Agent Audited Our Live AWS Healthcare App (2.0 -> 3.3 / 5 Well-Architected)
```

**Alternative Title B (`90 / 100` chars — Builder Story + Architecture Focus):**
```text
MediKiosk 2.0 on AWS Sydney: Village Crisis to 11+1 Hardened Stacks | AWS Well-Architected
```

---

## 2. Ready-to-Paste YouTube Description (`<= 5,000` chars)

```text
What happens when you deploy a healthcare app fast—and let an AI agent audit all 115 Security & Reliability checks on live AWS?

I'm Soham Paul, AWS Student Builder Group Leader at Heritage Institute of Technology (HITK, Sept 2026). One day after my onboarding call—on Vishwakarma Puja—my father fell seriously ill in our village. Referring him town-to-town toward Kolkata exposed painful gaps: hidden hospital costs, conflicting advice, and scattered paper records. MediKiosk 2.0 turns that crisis into offline-first multilingual clinical triage and verified community hospital comparisons.

Instead of stopping at localhost or AWS emulators, we deployed to live AWS Sydney (ap-southeast-2, Project 368138022407), mapped 548 files (5,343 nodes / 12,415 edges) in Graphify, and ran an independent 115-BP AWS Well-Architected review—catching critical cloud gaps AND two hidden app bugs before hardening 11+1 CDK stacks.

⏱️ Video Chapters
00:00 Welcome & HITK Builder Intro
00:19 Vishwakarma Puja Origin Story (Village-to-Kolkata Referral Crisis)
00:38 Live Kiosk, Community Hospital Hub & CardioVision Demo
01:07 Phase 1 Baseline Audit on Live AWS Sydney (2.0 / 5 & 2 Hidden Bugs)
01:31 3-Layer V3 AWS Console Hardening (11+1 Stacks in ap-southeast-2)
02:11 Independent 115-BP Re-Review (2.0 -> 3.3 / 5) & Free-Tier FinOps
02:36 Live CloudFront Proof & Vision ("Let the agent review you before production does")

🔗 Project Links & Demos
• GitHub Repo: https://github.com/Sohaam007/medikiosk-aws-well-architected
• Zero-Cost Static Demo ($0/mo GitHub Pages): https://sohaam007.github.io/medikiosk-aws-well-architected/
• Live AWS CloudFront Showcase (<$0.15/mo Static S3+CDN after Backend Teardown): https://d1v58tddqe8107.cloudfront.net
  (Note: All 9 compute/RDS/NAT/WAF backend stacks were torn down cleanly post-submission to save Free-Tier credits; both CloudFront and GitHub Pages stay live in Static Demo fallback mode with fixed 3D CardioVision & 8-hospital community data.)

📊 Independent AWS Well-Architected Proof (115 / 115 Live BPs · Zero Emulators)
• Scope: Security (11 caps / 52 BPs) + Reliability (13 caps / 63 BPs) = 115 / 115 live BPs (10/10 spot-checks passed, 0 unreadable, 0 unverified — Run 20261128T182145Z-v3wa).
• Maturity: 2.0 / 5 (30.5%) -> 3.3 / 5 (58.6% across 99 determined BPs; Sec 3.4/5 60.7%, Rel 3.3/5 57.0%).
• Findings Delta: Critical 1 -> 0 (-100%, F-01 plaintext secrets gone); High 27 -> 9 (-67%, H-01..H-05 disclosed); Implemented 6 -> 24 (+300%; 68 Partial, 7 Not Impl, 4 N/A, 12 Cannot Determine).

🏗️ V3 Console-Verified Controls (11 + 1 CDK Stacks)
• Identity & Secrets: 0 *FullAccess IAM policies on MediKioskTaskRole (attachedPolicies: []), rotating CMKs (MediKioskDataKey, AlertTopicKey), 30-day RDS secret rotation, 1800s kiosk-session JWTs + hmac.compare_digest.
• Zero-Trust & Edge: Amazon Cognito (ESSENTIALS) + API Gateway CognitoAuthorizer (401 on /api/admin/*) + Regional WAFv2 (Common, SQLi, >8 KB block, 2000/5m rate limit -> 403).
• Multi-AZ & Governance: Multi-AZ RDS PostgreSQL 16.13 (db.t4g.micro, rds.force_ssl=1, 7d Perf Insights, deletionProtection), 2x NAT GWs, 2..4 Fargate tasks, SQS OCR queue + DLQ, fail-loud 503 /api/health, CloudTrail, AWS Backup, 4/4 COMPLIANT Config rules, CW PII/IP masking (**********), 5-min health probe ({"ok": 1}), 8/8 CW Alarms OK.
• Engineering Gates: 732 pytest pass, mypy --strict (216 files, 0 errors), ruff (311 clean), oxlint (168, 0 errors), vite build, strict cdk synth (0 cdk-nag errors, 11 stacks).

⚠️ Honest Clinical, Mock & Free-Tier Disclosures
• Non-Diagnostic Prototype: Screening & triage only—not autonomous diagnosis. Live ECS runs CARDIOVISION_MODE=mock (cad_prob 0.7099, lad 0.6671); optional local XGBoost weights live in models/cardiovision/.
• Resilient Fallback & Mocks: POST /api/community/hospitals/{id}/synthesize loads medikiosk/gemini-api-key via Secrets Manager (15s timeout) and degrades to HTTP 200 generated_by: "deterministic-fallback". ABDM, PM-JAY, WhatsApp, and /api/speech are labeled LOCAL DEMO mocks (docs/INTEGRATIONS.md); 3D heart uses local 0.32 MB GLB + 2D fallback (zero PHI egress).
• 9 Disclosed Free-Tier High Gaps: Single-account boundary (no Orgs/GuardDuty on Free Plan), unlocked Backup Vault, 1-day RDS backup cap, unexecuted restore/DR drills, internal NLB TCP:80->8000 hop, missing IAM Access Analyzer, and single-Region ap-southeast-2 posture.

#AWS #AWSWellArchitected #AWSBuilderCenter #AWSStudentBuilderGroup #HITK #HealthcareAI #CloudSecurity #FinOps #AWSCDK #MediKiosk
```

---

## 3. Recommended YouTube Tags (`377 / 500` chars)

Paste directly into YouTube Studio -> **Show more -> Tags**:

```text
AWS, AWS Well-Architected, AWS Builder Center, AWS Student Builder Group, HITK, Heritage Institute of Technology, MediKiosk, Healthcare AI, Clinical Triage, AWS CDK, ECS Fargate, Amazon RDS, Multi-AZ, AWS WAF, Amazon CloudFront, Amazon Cognito, FastAPI, React PWA, CardioVision, Swasthya Sathi, West Bengal Healthcare, FinOps, Cloud Security, DevSecOps, Graphify, AWS Free Tier
```

---

## 4. Thumbnail & Upload Notes (`submission/youtube_thumbnail_v2.jpg`)

- **Asset Path:** `submission/youtube_thumbnail_v2.jpg` (`1280x720`, exact `16:9` aspect ratio, `<= 2 MB`), visually matched to the AWS Builder Center cover (`submission/cover_medikiosk_v2.jpg`, `1200x675`).
- **Design Checks Before Publishing:**
  - Verify `submission/youtube_thumbnail_v2.jpg` uses the dark-navy (`#0D1520`) AWS Student Builder grid aesthetic + AWS orange (`#FF9900`) accent alongside the glowing dark-framed CardioVision 3D Heart / clinical hero composite (zero jarring white-box paste-ins).
  - Keep bottom-right corner clear of critical badges/numbers so YouTube's `02:50` video duration pill never overlaps text.
  - Ensure key headline text (`MediKiosk 2.0`, `2.0 -> 3.3 / 5`, `115 Live AWS Checks`) remains legible at mobile thumbnail scale (`~320x180`).
- **Subtitles / Chapters:** Because the description begins chapters at `00:00` with 7 sections each `>= 14s` long (aligned to `submission/video/src/audioManifest.json`), YouTube automatically activates timeline chapter scrubbing on upload.
