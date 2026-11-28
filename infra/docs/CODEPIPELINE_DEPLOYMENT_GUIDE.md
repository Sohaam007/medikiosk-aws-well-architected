# MediKiosk 2.0 — CI/CD & Archival Deployment Guide

> **AWS Project:** `368138022407` · **Selected Region:** `ap-southeast-2` (Sydney) · **Plan:** `FREE` (New AWS Experience)  
> **Live CloudFront URL:** `https://d1v58tddqe8107.cloudfront.net` (`EW8J00DG3I69P`)  
> **Live API Gateway URL:** `https://r1idqeaape.execute-api.ap-southeast-2.amazonaws.com/prod/`  
> **Monthly Spend Cap:** AWS Budget `MediKiosk-Hackathon-20USD-Cap` (`$45.0 USD/mo` raised for V3 HA within `$160` Free-Tier credits; `$0` billed, `$157.99` remaining)

---

## 1. Strategy: GitHub Pages (`$0/mo` Archival) vs. CodePipeline V2 (Live AWS Production)

| Dimension | GitHub Pages Showcase (Recommended Post-Hackathon) | AWS CodePipeline V2 + ECS/S3 (Live Production) |
|---|---|---|
| **Monthly Cost** | **$0.00/mo** (zero AWS compute/network charges) | **~$125+/mo** ongoing (2× NAT GW HA ~$86/mo, Internal NLB ~$20/mo, 2× Fargate ~$22/mo, RDS Multi-AZ post-Free-Tier, WAF `$8/mo`, AWS Config, Secrets Manager/rotation, KMS `$2/mo`) |
| **Workload Scope** | Static React SPA + Guided `/demo` Remotion video, trilingual audio/VTT, 3D GLB heart models (subpath-aware via `VITE_BASE_PATH`) | Full FastAPI backend, PostgreSQL 16 RDS Multi-AZ (`rds.force_ssl=1`), S3 CMK document uploads, SQS OCR queue, Cognito UserPool, AWS WAFv2, CloudTrail, Config, AWS Backup, CloudWatch Alarms |
| **Deployment Trigger** | `gh-pages` branch publish (`404.html` + `.nojekyll`; workflow template in `scripts/deploy-pages.workflow.yml`) | CodePipeline **V2** (`QUEUED` execution mode) via AWS CodeConnections GitHub App |
| **When to Use** | Always-on portfolio/demo link after running `scripts/cleanup-aws.ps1 -ConfirmDestroy` | Active clinical/hackathon testing or full-stack production releases |

> [!TIP]
> **Cost Control Lifecycle:** Keep the live 11-stack AWS topology running during judging, pause ECS/RDS between sessions with `.\scripts\pause-aws.ps1` (add `-StopRds` if idle >1 hour), and run `.\scripts\cleanup-aws.ps1 -ConfirmDestroy` post-judging so the `$0/mo` GitHub Pages deployment serves the interactive demo while AWS spend drops cleanly under `MediKiosk-Hackathon-20USD-Cap`.

---

## 2. New AWS Experience Constraints (`ap-southeast-2`, Account `368138022407`)

All pipeline infrastructure must obey the project's managed New AWS Experience guardrails:
1. **Single-Region Enforcement (`ap-southeast-2`):** CodePipeline, CodeConnections, CodeBuild (`medikiosk-build`), ECR (`medikiosk-app`), ECS (`medikiosk`), API Gateway (`r1idqeaape`), and S3 artifact/source buckets MUST all reside in `ap-southeast-2`. Cross-region artifact stores, cross-region replication, CloudFormation StackSets, and Lambda@Edge are disallowed.
2. **Global CloudFront / `us-east-1` Boundary:** CloudFront (`EW8J00DG3I69P`) is global; any `CLOUDFRONT`-scope WAFv2 ACL or ACM certificate would live in `us-east-1`, while our API Gateway WAFv2 ACL (`medikiosk-api-waf`) uses `REGIONAL` scope in `ap-southeast-2`.
3. **Free Tier Account Cap (`FREE` Plan):** Automated RDS backup retention on `medikioskdatabasestack-medikioskdb98669317-hwa0bcaxtfkn` is capped at **1 day** under the `FREE` plan (verified during Phase 3 deployment; `7` days triggers HTTP 400 until upgraded to Paid).
4. **Managed IAM:** Human access is managed via AWS Settings (`settings.aws.com`); create IAM roles only for AWS services (CodePipeline, CodeBuild, CodeDeploy/ECS).

---

## 3. Production CodePipeline V2 Blueprint

```text
GitHub (Sohaam007/medikiosk-aws-well-architected @ main)
   │  CodeConnections (GitHub App OAuth — MUST activate PENDING -> AVAILABLE in Console)
   ▼
CodePipeline V2 (executionMode: QUEUED)
   ├── Stage 1: Source (CodeStarSourceConnection -> SourceOutput)
   ├── Stage 2: BuildBackend & BuildFrontend (CodeBuild in PRIVATE_WITH_EGRESS + NAT GW)
   │      ├── Backend: MediKiosk2.0/buildspec.yml -> ECR medikiosk-app -> imagedefinitions.json
   │      └── Frontend: Vite build (`npm ci && npm run lint && npm run build`) -> FrontendDist
   ├── Stage 3: ManualApproval (optional gate -> KMS-encrypted SNS medikiosk-operational-alerts)
   └── Stage 4: Deploy
          ├── ECS Rolling Deploy (cluster: medikiosk, service: MediKioskEcsStack-MediKioskService73B60233-WvmsLdLaynKo)
          └── S3 Deploy + CloudFront Invalidation (medikiosk-frontend-368138022407 + EW8J00DG3I69P)
```

### 3.1 Pipeline Type & Execution Mode (`QUEUED`)
- **Always use `pipelineType: "V2"` with `executionMode: "QUEUED"`**:
  - `QUEUED` executes revisions in strict FIFO order (up to 50 queued executions), preventing concurrent schema/image races between `MediKioskDatabaseStack` and `MediKioskEcsStack`.
  - Avoid `PARALLEL` mode for production deploys because it drops rollback tracking and source revision ordering.
- **Git Push Trigger & 100-File Limit**:
  - Filter `push` triggers on `branches.includes: ["main"]` and `filePaths` (`MediKiosk2.0/**`).
  - **Caveat:** CodePipeline skips path filtering completely if a commit modifies more than **100 files**; keep `branches.includes: ["main"]` as the primary gate.

### 3.2 Source Connection (`CodeConnections`) & The `PENDING` Trap

1. **Create connection in `ap-southeast-2`:**
   ```powershell
   aws codeconnections create-connection `
     --provider-type GitHub `
     --connection-name medikiosk-github `
     --region ap-southeast-2
   ```
2. **CRITICAL — `PENDING` State Trap:** Connections created via CLI, CloudFormation, or CDK always start in `PENDING` state. **No CLI/API path can complete OAuth authorization.** If left `PENDING`, pipelines pass validation and then silently fail during Source fetch.
3. **Mandatory Console Activation (Organization Owner required):**
   - Open **AWS Console (`ap-southeast-2`) -> Developer Tools > Settings > Connections**.
   - Select `medikiosk-github` (`PENDING`) -> **Update pending connection**.
   - Install/select the GitHub App as the **GitHub organization/repo owner**, grant access strictly to `Sohaam007/Medikiosk-2.0`, and click **Connect**.
   - Confirm `AVAILABLE`:
     ```powershell
     aws codeconnections get-connection --connection-arn <CONNECTION_ARN> --region ap-southeast-2 --query "Connection.ConnectionStatus" --output text
     ```

### 3.3 Least-Privilege IAM for `CodeConnections` (Dual Prefix + Conditions)

- Use `codeconnections:UseConnection` in IAM policy `Action`s (or include `codestar-connections:UseConnection` only if interacting with legacy actions).
- **Dual ARN Prefix Rule:** New connections use `arn:aws:codeconnections:...` while legacy connections use `arn:aws:codestar-connections:...` — list both prefixes in `Resource` if mixed-age connections exist.
- **Condition Scoping Mandatory:** Without condition keys, `codeconnections:UseConnection` grants read access to **every repository** authorized on the GitHub App. Always scope with `codeconnections:FullRepositoryId`, `codeconnections:ProviderAction`, and `codeconnections:BranchName`:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ScopedGitHubConnectionRead",
      "Effect": "Allow",
      "Action": ["codeconnections:UseConnection"],
      "Resource": [
        "arn:aws:codeconnections:ap-southeast-2:368138022407:connection/<CONNECTION_UUID>",
        "arn:aws:codestar-connections:ap-southeast-2:368138022407:connection/<CONNECTION_UUID>"
      ],
      "Condition": {
        "StringEquals": {
          "codeconnections:FullRepositoryId": "Sohaam007/Medikiosk-2.0",
          "codeconnections:BranchName": "main"
        },
        "StringLike": {
          "codeconnections:ProviderAction": "*Read*"
        }
      }
    }
  ]
}
```

### 3.4 CodeBuild Configuration, VPC/NAT Requirement & Secrets Handling

Our existing CodeBuild project `medikiosk-build` (defined in `infra/lib/ecr-build-stack.ts`) runs inside `MediKioskVpc` (`vpc-0f5246f538de9900a`) private subnets (`PRIVATE_WITH_EGRESS`).

1. **VPC Private Subnet + NAT Gateway Rule:**
   - CodeBuild tasks in VPC subnets **cannot receive public IPs**. Without an active NAT Gateway (`MediKioskVpcStack` provisions 1 NAT GW) or Interface/Gateway VPC Endpoints (`.s3`, `.ecr.api`, `.ecr.dkr`, `.logs`, `.secretsmanager`), builds **hang silently at `DOWNLOAD_SOURCE` with no error**.
   - Keep `buildspec.yml` (`MediKiosk2.0/buildspec.yml`) with `privilegedMode: true`, `dockerd` health-wait loop, ECR login (`${REPOSITORY_URI%%/*}`), asset verification (`models/cardiovision/manifest.json`, `data/organ-registry.json`), `CODEBUILD_BUILD_SUCCEEDING` gate in `post_build`, and `imagedefinitions.json` artifact output (`[{"name":"medikiosk","imageUri":"..."}]`).
2. **Secrets in CodeBuild (`SECRETS_MANAGER`, NEVER `PLAINTEXT`):**
   - Never embed API keys, tokens, or database credentials as `PLAINTEXT` environment variables in `buildspec.yml` or CodeBuild project settings.
   - If future build/migration steps (e.g., Alembic migrations or integration tests) need database or API secrets, inject them via `SECRETS_MANAGER` (`env.secrets-manager` in `buildspec.yml` or CodeBuild `type: SECRETS_MANAGER`) backed by our existing Secrets Manager entries:
     ```yaml
     env:
       secrets-manager:
         DB_PASSWORD: "medikiosk/database:password"
         MEDIKIOSK_API_KEY: "medikiosk/api-key"
         MEDIKIOSK_JWT_SECRET: "medikiosk/jwt-secret"
     ```
   - Scope the CodeBuild service role strictly to `secretsmanager:GetSecretValue` on those three specific secret ARNs, `s3:GetObject`/`PutObject` on the pipeline artifact bucket, and ECR push permissions on `arn:aws:ecr:ap-southeast-2:368138022407:repository/medikiosk-app` (only `ecr:GetAuthorizationToken` uses `Resource: "*"`).
3. **Encrypted Pipeline Artifacts & Build Logs:**
   - Encrypt the CodePipeline S3 artifact bucket and `/aws/codebuild/medikiosk-build` CloudWatch Log Group with a rotation-enabled customer-managed KMS key (`enableKeyRotation: true`), and enforce TLS (`aws:SecureTransport: false` Deny bucket policy).

### 3.5 Deploy Stages (ECS Rolling Circuit Breaker + S3/CloudFront)

1. **Backend ECS Deploy Provider (`ECS`):**
   - Point the pipeline Deploy action (`category: Deploy`, `provider: ECS`) at cluster `medikiosk` and service `MediKioskEcsStack-MediKioskService73B60233-WvmsLdLaynKo`, passing `BuildOutput::imagedefinitions.json`.
   - `MediKioskEcsStack` enforces `minHealthyPercent: 100`, `maxHealthyPercent: 200`, and `circuitBreaker: { enable: true, rollback: true }`, plus NLB `/api/health` checks (`HTTP 503` if PostgreSQL fails per Phase 3 `health.py`), so bad container revisions automatically roll back without dropping live traffic.
2. **Frontend Static Deploy (`S3` + CloudFront Invalidation):**
   - Sync `MediKiosk2.0/frontend/dist/` to `s3://medikiosk-frontend-368138022407/ --delete` (setting `Content-Type: model/gltf-binary` on `*.glb` and `text/vtt; charset=utf-8` on `*.vtt`), then invalidate distribution `EW8J00DG3I69P` (`/*`):
     ```powershell
     aws cloudfront create-invalidation --distribution-id EW8J00DG3I69P --paths "/*"
     ```
3. **Optional Manual Approval Gate:**
   - If adding a manual approval stage before production deploy, target our KMS-encrypted SNS topic `arn:aws:sns:ap-southeast-2:368138022407:medikiosk-operational-alerts` (`alertKey` CMK with rotation enabled) and never place secrets or PHI in `CustomData`.

---

## 4. Day-2 Operations Quick Reference

| Action | Command |
|--------|---------|
| **Pause Fargate compute** | `.\scripts\pause-aws.ps1` |
| **Pause Fargate + RDS** (note: AWS restarts stopped RDS after 7 days) | `.\scripts\pause-aws.ps1 -StopRds` |
| **Resume & health-check** (`-DesiredCount 2` for full Multi-AZ HA) | `.\scripts\pause-aws.ps1 -Resume` |
| **Dry-run teardown inventory** (both `ap-southeast-2` and `us-east-1`) | `.\scripts\cleanup-aws.ps1` |
| **Full CDK teardown** (all 10 stacks, reverse order) | `.\scripts\cleanup-aws.ps1 -ConfirmDestroy` |
| **Check budget & credits** | AWS Settings (`settings.aws.com`) -> Billing · Budget: `MediKiosk-Hackathon-20USD-Cap` |
