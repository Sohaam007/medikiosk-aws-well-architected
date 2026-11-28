# MediKiosk 2.0 — AWS CDK Infrastructure Architecture

> **Hackathon:** "Let the Agent Review You" | **Deadline:** Nov 30 2026, 1:00 PM PT
> **Account:** `368138022407` | **Region:** `ap-southeast-2` (Sydney) | **Plan:** FREE ($100 credits)

---

## 1. Constraints & Non-Negotiables

### 1.1 "New AWS Experience" Rules (from AGENTS.md)
| Rule | Implication |
|------|-------------|
| Single region `ap-southeast-2` | ALL regional resources here. No cross-region anything. |
| CloudFront/WAF ACL (`CLOUDFRONT` scope) in `us-east-1` | CloudFront is global; its WAF WebACL + ACM cert must be `us-east-1`. |
| Regional WAF on API Gateway | Use `REGIONAL` scope WAF in `ap-southeast-2` attached to API Gateway stage. |
| **NO** Lambda@Edge | Use CloudFront Functions if edge compute is ever needed. |
| **NO** CloudFormation StackSets | Single-stack-per-purpose. |
| **NO** cross-region replication | No DynamoDB/S3/RDS cross-region. |
| Managed IAM for humans | Don't create IAM users for team members. Service roles only. |
| Free Tier service verification | All 12+ services used (`API Gateway`, `CloudFront`, `CloudWatch`, `ECR`, `ECS`, `RDS`, `S3`, `Secrets Manager`, `VPC`, `CodeBuild`, `WAF`, `ELB`) are confirmed in the Free Tier list of *Sign up for AWS (new)*. |

### 1.2 Budget Model (48-hour deployment window)

| Resource | Spec | $/hr (ap-southeast-2) | 48h Cost | Free Tier? |
|----------|------|-----------------------|----------|------------|
| **NAT Gateway** | 1× standard | $0.059 | **$2.83** | ❌ No |
| **NAT Data** | ~2 GB est. | $0.059/GB | **$0.12** | ❌ No |
| **Internal NLB** | 1× Network Load Balancer | ~$0.028 | **$1.34** | ❌ No |
| **RDS PostgreSQL** | `db.t4g.micro`, Single-AZ (After: Multi-AZ briefly) | $0.025 (2× in Multi-AZ) | **$1.20** | ✅ 750 hrs/mo (Single-AZ) |
| **RDS Storage** | 20 GB gp3 | $0.003 | **$0.14** | ✅ 20 GB |
| **ECS Fargate** | 0.25 vCPU / 0.5 GB (Linux x86_64) | ~$0.015 | **$0.73** | ❌ No |
| **ECR** | ~300 MB image | — | **$0.03** | ✅ 500 MB/mo |
| **S3** | 3 buckets, <1 GB | — | **~$0.01** | ✅ 5 GB |
| **CloudFront** | <10 GB transfer | — | **~$0.10** | ✅ 1 TB/mo |
| **API Gateway** | REST, <1M calls (VPC Link has no extra hourly fee) | — | **~$0.00** | ✅ 1M/mo |
| **Secrets Manager** | 3 secrets | $0.40/secret/mo | **$0.06** | ❌ No (30-day trial per secret on new accounts) |
| **CodeBuild** | 1–2 builds (5 min each) | — | **~$0.01** | ✅ 100 min/mo (`SMALL`) |
| **CloudWatch** | Logs + dashboard + 4 alarms | — | **~$0.00** | ✅ 10 alarms |
| **WAF** | 1 WebACL + 3 rules (Phase 3) | $5/mo + $1/rule/mo | **$0.53** | ❌ No |
| | | | **TOTAL ≈ $7.10** | |

> [!IMPORTANT]
> **~$7.10 estimated 48h cost is well within the $100 Free Tier credits.**
> Note: RDS Free Tier covers Single-AZ `db.t4g.micro`; Multi-AZ in Phase 3 adds
> ~$0.025/hr while active (~$0.60/day). After the hackathon, `cdk destroy --all`
> removes all resources.

### 1.3 No Local Docker

Docker Desktop is **not installed** on the development machine. All container image
builds use **AWS CodeBuild** → **ECR**, triggered via CLI after deploying `MediKioskEcrBuildStack`.

---

## 2. Stack Architecture

### 2.1 Stack Dependency Graph

```
MediKioskVpcStack
    ├──→ MediKioskSecretsStack
    ├──→ MediKioskDatabaseStack (depends: Vpc, Secrets)
    ├──→ MediKioskStorageStack
    ├──→ MediKioskEcrBuildStack (depends: Vpc)
    └──→ MediKioskEcsStack (depends: Vpc, Secrets, Database, Storage, EcrBuild)
              [creates FargateService + internal NetworkLoadBalancer]
              └──→ MediKioskApiGatewayStack (depends: Vpc, Ecs)
                        [REST API + VpcLink → internal NLB]
                        ├──→ MediKioskWafStack (Before: unassociated / After: associated)
                        └──→ MediKioskCdnStack (depends: ApiGateway, Storage)
                                  └──→ MediKioskMonitoringStack (depends: Ecs, Database, ApiGateway)
```

Why **Internal NLB** instead of ALB behind API Gateway REST API (`apigateway.RestApi`)?
- `apigateway.VpcLink` (REST API v1) **only accepts `elbv2.INetworkLoadBalancer[]`** — it rejects `ApplicationLoadBalancer` at TypeScript compile time and in CloudFormation.
- Regional WAFv2 (`CfnWebACLAssociation`) supports REST API v1 stages (`AWS::ApiGateway::Stage`), whereas HTTP API v2 does not support WAFv2 directly.
- An **internal (`internetFacing: false`) NLB** keeps the ECS Fargate service completely private with zero public LB endpoint, and routes REST API `VpcLink` traffic directly to Fargate tasks on port 8000 with HTTP `/api/health` checks.

### 2.2 Stack Ownership

| Stack File | Owner | Key Resources |
|------------|-------|---------------|
| `vpc-stack.ts` | `@infra-core` | VPC, 2 public + 2 private + 2 isolated subnets, 1 NAT Gateway, SGs (NLB, ECS, DB, CodeBuild) |
| `secrets-stack.ts` | `@infra-core` | Secrets Manager: `medikiosk/database`, `medikiosk/api-key`, `medikiosk/jwt-secret` |
| `database-stack.ts` | `@infra-core` | RDS PostgreSQL `db.t4g.micro` (Before: Single-AZ, no `force_ssl`; After: Multi-AZ + `rds.force_ssl=1`) |
| `storage-stack.ts` | `@infra-core` | S3 document bucket + S3 frontend bucket (with CloudFront OAC policy to prevent cyclic dependency) |
| `ecr-build-stack.ts` | `@infra-core` | ECR repo + CodeBuild project + S3 source bucket + inline buildspec |
| `ecs-stack.ts` | `@infra-core` | ECS Cluster, Fargate Service, Task Def, internal NLB + listener + target group |
| `api-gateway-stack.ts` | `@infra-edge` | REST API Gateway (`/api/{proxy+}`), `VpcLink` → internal NLB, stage throttling |
| `waf-stack.ts` | `@infra-edge` | Regional WAFv2 WebACL (Before: unassociated; After: associated with API Gateway stage) |
| `cdn-stack.ts` | `@infra-edge` | CloudFront distribution, S3 OAC (`fromBucketAttributes` ref), `/api/*` → API Gateway |
| `monitoring-stack.ts` | `@infra-edge` | CloudWatch Dashboard + (After: SNS topic + 4 alarms) |

---

## 3. "Before" vs "After" Design — Intentional Well-Architected Gaps

> [!TIP]
> The "Before" state is **genuinely deployable and working end-to-end**, while
> intentionally containing realistic security and reliability gaps that
> `aws-well-architected-review` will flag with exact `file:line` evidence.

### 3.1 Gap Matrix

| # | Pillar | Before (Phase 1) | After (Phase 3) | Expected Finding Severity |
|---|--------|-------------------|------------------|---------------------------|
| **G1** | Security | ECS task role uses `AmazonS3FullAccess`, `AmazonRDSFullAccess`, `SecretsManagerReadWrite` — **overly broad IAM** | Scoped inline policy: `s3:GetObject`/`PutObject`/`DeleteObject` on doc bucket objects + `s3:ListBucket` on doc bucket + `secretsmanager:GetSecretValue` on specific secret ARNs | 🔴 HIGH |
| **G2** | Security | DB password unwrapped into plaintext `DATABASE_URL` env var (`unsafeUnwrap()`), and hardcoded `API_KEY` / `JWT_SECRET_KEY` env vars in TaskDef | `ecs.Secret.fromSecretsManager(...)` for `DB_SECRET_JSON`, `API_KEY`, `JWT_SECRET_KEY`; no plaintext credentials in TaskDef `environment` | 🔴 HIGH |
| **G3** | Security | **No WAF** associated with API Gateway + generous throttling (`1000` rps / `2000` burst) | WAFv2 WebACL associated with API GW stage (`AWSManagedRulesCommonRuleSet`, `AWSManagedRulesSQLiRuleSet`, rate-based rule `2000` req/5min) + tighter throttling (`50` rps / `100` burst) | 🔴 HIGH |
| **G4** | Security | RDS `rds.force_ssl` **not enabled** (default parameter group) | Custom `ParameterGroup` with `rds.force_ssl = '1'`, app connects with `?ssl=require` | 🟡 MEDIUM |
| **G5** | Reliability | RDS **single-AZ** (`multiAz: false`) | `multiAz: true` for automated failover | 🟡 MEDIUM |
| **G6** | Reliability | **No CloudWatch alarms** (`monitoringAlarmsEnabled: false`) and Container Insights disabled | Container Insights enabled + SNS topic + 4 alarms: NLB `UnHealthyHostCount > 0`, RDS `CPUUtilization > 80%`, API GW `5XXError > 10`, ECS `RunningTaskCount < 1` | 🟡 MEDIUM |
| **G7** | Security | Secrets Manager secrets have **no rotation** configured (documented gap) | Documented/scheduled rotation readiness (note: custom rotation Lambda optional if within budget) | 🟡 MEDIUM |

### 3.2 Implementation Details for Context-Flagged Gaps

All feature flags use the boolean context helper:
```typescript
function readBooleanContext(scope: Construct, key: string): boolean {
  const raw: unknown = scope.node.tryGetContext(key);
  return raw === true || raw === 'true';
}
```

#### G1 & G2: IAM & Secrets in `ecs-stack.ts`
- **Before (`secretsManagerEnabled === false`):**
  - `taskDef.taskRole.addManagedPolicy(...)` attaches `AmazonS3FullAccess`, `AmazonRDSFullAccess`, `SecretsManagerReadWrite`.
  - Container `environment` sets:
    - `DATABASE_URL`: `` `postgresql+asyncpg://medikiosk:${props.dbSecret.secretValueFromJson('password').unsafeUnwrap()}@${props.dbEndpoint}:${props.dbPort}/medikiosk` `` (real RDS password — works at runtime while demonstrating `unsafeUnwrap()` plaintext env-var anti-pattern!).
    - `API_KEY`: `'mk-phase1-baseline-kiosk-api-key-2026-48chars-min-001'` (>= 32 chars so `Settings._validate_secrets` passes in production!).
    - `JWT_SECRET_KEY`: `'mk-phase1-baseline-jwt-signing-secret-2026-48chars-01'` (>= 32 chars).
- **After (`secretsManagerEnabled === true`):**
  - `taskDef.taskRole` receives ONLY scoped inline `PolicyStatement`s:
    - `s3:GetObject`, `s3:PutObject`, `s3:DeleteObject` on `props.documentBucket.arnForObjects('*')`
    - `s3:ListBucket` on `props.documentBucket.bucketArn`
    - `secretsmanager:GetSecretValue` on `[props.dbSecret.secretArn, props.apiKeySecret.secretArn, props.jwtSecret.secretArn]`
  - Container removes `DATABASE_URL`, `API_KEY`, `JWT_SECRET_KEY` from `environment` and instead sets:
    - `secrets`:
      - `DB_SECRET_JSON: ecs.Secret.fromSecretsManager(props.dbSecret)`
      - `API_KEY: ecs.Secret.fromSecretsManager(props.apiKeySecret)`
      - `JWT_SECRET_KEY: ecs.Secret.fromSecretsManager(props.jwtSecret)`
    - Non-secret `environment`:
      - `DATABASE_HOST: props.dbEndpoint`
      - `DATABASE_PORT: props.dbPort`
      - `DATABASE_NAME: 'medikiosk'`
      - `DB_SSL_REQUIRED: enforceSslEnabled ? 'true' : 'false'`
- **CORS (`CORS_ORIGINS`):**
  - Set `CORS_ORIGINS: 'http://localhost:3000,http://localhost:5173'` (never `'https://*.cloudfront.net'`, because FastAPI `CORSMiddleware` does exact origin matching, and `CdnStack` depends on `EcsStack` so passing the CloudFront domain back into `EcsStack` would create a cycle; browser requests through CloudFront `/*` → `/api/*` are same-origin!).

#### G3: WAF & API Gateway Throttling
- **Before (`wafEnabled === false`):** `WafStack` creates `CfnWebACL` (`REGIONAL` scope) without `CfnWebACLAssociation`; `ApiGatewayStack` uses permissive throttling (`1000` rps / `2000` burst).
- **After (`wafEnabled === true`):** `WafStack` creates `CfnWebACLAssociation` targeting `props.restApiStageArn`; `ApiGatewayStack` tightens throttling (`50` rps / `100` burst, `metricsEnabled: true`).

#### G4 & G5: RDS TLS & Multi-AZ (`database-stack.ts`)
- **Before (`enforceSslEnabled === false`, `multiAzEnabled === false`):** Default parameter group, `multiAz: false`.
- **After (`enforceSslEnabled === true`, `multiAzEnabled === true`):** `ParameterGroup` with `'rds.force_ssl': '1'`, `multiAz: true`.

#### G6: Monitoring (`ecs-stack.ts` & `monitoring-stack.ts`)
- **Before (`monitoringAlarmsEnabled === false`):** `containerInsights: false` (or `ContainerInsights.DISABLED`), dashboard only, no alarms.
- **After (`monitoringAlarmsEnabled === true`):** `containerInsights: true` (`ContainerInsights.ENABLED`), SNS alert topic, 4 CloudWatch Alarms.

---

## 4. Zero-Local-Docker Build Strategy

### 4.1 Flow
1. `cdk deploy MediKioskEcrBuildStack` — provisions ECR repo `medikiosk-app`, S3 bucket `medikiosk-build-source-368138022407`, and CodeBuild project `medikiosk-build`.
2. Package `MediKiosk2.0` (respecting `.dockerignore` and excluding `.venv/`, `node_modules/`, `.git/`, `*.db`) into `source.zip`, upload to `s3://medikiosk-build-source-368138022407/source.zip`, and run `aws codebuild start-build --project-name medikiosk-build --region ap-southeast-2`.
3. CodeBuild (`STANDARD_7_0`, `privileged: true`, `SMALL`) builds `MediKiosk2.0/Dockerfile` (which runs `uv sync --frozen --no-dev`) and pushes `$REPOSITORY_URI:latest` + `$REPOSITORY_URI:build-$CODEBUILD_BUILD_NUMBER` to ECR.
4. `EcsStack` references `ecs.ContainerImage.fromEcrRepository(props.ecrRepository, 'latest')` so `cdk synth --strict` works without Docker installed locally.

---

## 5. MediKiosk 2.0 Adapter Contracts (for `@app-prep`)

### 5.1 S3 Storage Adapter (`MediKiosk2.0/src/medikiosk/adapters/storage/s3.py`)
- Implements `StoragePort` (`save`, `get`, `delete`, `exists`) using `boto3.client("s3")` wrapped via `asyncio.get_running_loop().run_in_executor(...)` (preserving non-blocking async FastAPI).
- Must wrap `ClientError`/`BotoCoreError` into `StorageError` (`medikiosk.domain.errors`); `get()` returns `None` when S3 returns `404`/`NoSuchKey`; `exists()` returns `False` on `404`.
- Add `boto3>=1.34` (and `boto3-stubs[s3]` or typed wrapper / `types-boto3` if needed for `mypy --strict`) to `MediKiosk2.0/pyproject.toml` **and regenerate `MediKiosk2.0/uv.lock`** so `uv sync --frozen --no-dev` in `Dockerfile` succeeds!

### 5.2 `config.py` (`Settings`) & `container.py`
Add optional AWS fields to `Settings` (defaults keep offline local dev untouched):
- `s3_bucket_name: str = Field(default="", description="S3 bucket for document storage. Empty = local filesystem.")`
- `db_secret_arn: str = Field(default="", description="Secrets Manager ARN for DB credentials (optional runtime lookup).")`
- `db_secret_json: SecretStr = Field(default=SecretStr(""), description="Secrets Manager JSON payload injected by ECS.")`
- `database_host: str = Field(default="", description="Optional RDS host override when assembling URL from DB secret.")`
- `database_port: int = Field(default=5432, description="Optional RDS port when assembling URL from DB secret.")`
- `database_name: str = Field(default="medikiosk", description="Optional RDS database name when assembling URL from DB secret.")`
- `db_ssl_required: bool = Field(default=False, description="Append ?ssl=require for asyncpg TLS connections to RDS.")`

**Important `asyncpg` TLS note:**
SQLAlchemy's `asyncpg` dialect passes URL query parameters straight to `asyncpg.connect(**opts)` (`opts.update(url.query)`). **`asyncpg` expects `?ssl=require`** (NOT `?sslmode=require`, which raises `TypeError` in `asyncpg`).
When `db_secret_json` (or `db_secret_arn`) is provided, construct:
```text
postgresql+asyncpg://{username}:{password}@{host}:{port}/{dbname}
```
and append `?ssl=require` when `db_ssl_required` is `True` (unless `ssl=` is already present in `database_url`).

In `container.py`:
- `get_storage_dep(settings)` checks `if settings.s3_bucket_name:` and returns `S3StorageAdapter(settings.s3_bucket_name)`; otherwise returns `LocalStorageAdapter(settings.storage_base_path)`.
- `get_engine_dep(settings)` passes the resolved database URL (`settings.effective_database_url` or helper) to `get_engine(...)`.

---

## 6. Detailed Stack Specifications

### 6.1 VPC Stack (`vpc-stack.ts`)
Exports `VpcStackOutputs` (`vpc`, `ecsSecurityGroup`, `nlbSecurityGroup`, `dbSecurityGroup`, `codeBuildSecurityGroup`):
- `nlbSecurityGroup`: allows TCP `80` from `ec2.Peer.ipv4(vpc.vpcCidrBlock)` (no `0.0.0.0/0` ingress rules).
- `ecsSecurityGroup`: allows TCP `8000` from `nlbSecurityGroup` (`ecsSg.addIngressRule(nlbSg, ec2.Port.tcp(8000), ...)`).
- `dbSecurityGroup`: allows TCP `5432` from `ecsSecurityGroup`.

### 6.2 Secrets Stack (`secrets-stack.ts`)
Exports `SecretsStackOutputs` (`dbSecret`, `apiKeySecret`, `jwtSecret`):
- `dbSecret`: `secretName: 'medikiosk/database'`, JSON `{ "username": "medikiosk" }` + generated alphanumeric `password` (`excludePunctuation: true`, `passwordLength: 30`).
- `apiKeySecret`: `secretName: 'medikiosk/api-key'`, generated alphanumeric (`excludePunctuation: true`, `passwordLength: 48`).
- `jwtSecret`: `secretName: 'medikiosk/jwt-secret'`, generated alphanumeric (`excludePunctuation: true`, `passwordLength: 64`).

### 6.3 Database Stack (`database-stack.ts`)
Exports `DatabaseStackOutputs` (`dbInstance`, `dbEndpoint`, `dbPort`):
- RDS PostgreSQL 16, `db.t4g.micro`, `PRIVATE_ISOLATED` subnets, `20` GB `GP3`, `storageEncrypted: true`, `publiclyAccessible: false`, `RemovalPolicy.DESTROY`.
- `credentials: rds.Credentials.fromPassword('medikiosk', props.dbSecret.secretValueFromJson('password'))` (avoids `SecretTargetAttachment` creating a `SecretsStack <-> DatabaseStack` cyclic dependency).
- `multiAz`: `readBooleanContext(this, 'multiAzEnabled')`.
- `parameterGroup`: when `readBooleanContext(this, 'enforceSslEnabled')` is true, creates `rds.ParameterGroup` with `'rds.force_ssl': '1'`.

### 6.4 Storage Stack (`storage-stack.ts`)
Exports `StorageStackOutputs` (`documentBucket`, `frontendBucket`):
- Both buckets: `S3_MANAGED` encryption, `BLOCK_ALL` public access, `enforceSSL: true`, `RemovalPolicy.DESTROY`, `autoDeleteObjects: true`.
- **OAC Circular Dependency Prevention (Option A):** `frontendBucket` adds a resource policy statement allowing `cloudfront.amazonaws.com` `s3:GetObject` on `frontendBucket.arnForObjects('*')` conditioned on `StringEquals: { 'AWS:SourceAccount': AWS_ACCOUNT }` and `ArnLike: { 'AWS:SourceArn': 'arn:aws:cloudfront::368138022407:distribution/*' }`. This avoids `StorageStack <-> CdnStack` cyclic references when `CdnStack` configures CloudFront OAC.

### 6.5 ECR Build Stack (`ecr-build-stack.ts`)
Exports `EcrBuildStackOutputs` (`ecrRepository`, `codeBuildProject`, `sourceBucket`):
- ECR `medikiosk-app` (`imageScanOnPush: true`, `RemovalPolicy.DESTROY`, `emptyOnDelete: true`, lifecycle rule max 5 images).
- CodeBuild `medikiosk-build` in `PRIVATE_WITH_EGRESS` subnets building from `s3://medikiosk-build-source-368138022407/source.zip`.

### 6.6 ECS Stack (`ecs-stack.ts`)
Exports `EcsStackOutputs` (`service`, `nlb`, `nlbListener`, `nlbTargetGroup`):
- `ecs.Cluster`: `containerInsights: monitoringAlarmsEnabled`.
- `ecs.FargateTaskDefinition`: `256` CPU / `512` MiB, `X86_64` Linux.
- `ecs.FargateService`: `desiredCount: 1`, `assignPublicIp: false`, `PRIVATE_WITH_EGRESS`, `securityGroups: [props.ecsSecurityGroup]`, `healthCheckGracePeriod: cdk.Duration.seconds(120)`.
- Internal NLB:
  ```typescript
  const nlb = new elbv2.NetworkLoadBalancer(this, 'MediKioskNlb', {
    vpc: props.vpc,
    internetFacing: false,
    vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
    securityGroups: [props.nlbSecurityGroup],
    crossZoneEnabled: true, // Required with desiredCount=1 across 2 AZs
    enforceSecurityGroupInboundRulesOnPrivateLinkTraffic: false, // Allow API GW VPC Link PrivateLink traffic
  });
  const nlbListener = nlb.addListener('HttpListener', {
    port: 80,
    protocol: elbv2.Protocol.TCP,
  });
  const nlbTargetGroup = nlbListener.addTargets('EcsTarget', {
    port: 8000,
    protocol: elbv2.Protocol.TCP,
    targets: [service],
    preserveClientIp: false, // Ensure NLB-to-ECS traffic uses nlbSecurityGroup
    deregistrationDelay: cdk.Duration.seconds(30),
    healthCheck: {
      protocol: elbv2.Protocol.HTTP,
      path: '/api/health',
      interval: cdk.Duration.seconds(30),
      healthyThresholdCount: 2,
      unhealthyThresholdCount: 3,
    },
  });
  ```

### 6.7 API Gateway Stack (`api-gateway-stack.ts`)
Exports `ApiGatewayStackOutputs` (`restApi`, `restApiStageArn`):
- `apigateway.VpcLink` with `targets: [props.nlb]`.
- `apigateway.RestApi` (`stageName: 'prod'`, `loggingLevel: MethodLoggingLevel.INFO`):
  - Before (`!wafEnabled`): `throttlingRateLimit: 1000`, `throttlingBurstLimit: 2000`.
  - After (`wafEnabled`): `throttlingRateLimit: 50`, `throttlingBurstLimit: 100`, `metricsEnabled: true`.
- Route `/api/{proxy+}` via `api.root.addResource('api').addProxy(...)` with `autoConfigurePathParameter: true` and `IntegrationType.HTTP_PROXY` → `http://${props.nlb.loadBalancerDnsName}/api/{proxy}` using `ConnectionType.VPC_LINK`.
- `restApiStageArn = restApi.deploymentStage.stageArn`.

### 6.8 WAF Stack (`waf-stack.ts`)
Exports `WafStackOutputs` (`webAcl`):
- `wafv2.CfnWebACL` (`scope: 'REGIONAL'`) with:
  1. `AWSManagedRulesCommonRuleSet` (priority 10, `ruleActionOverrides` setting `SizeRestrictions_BODY` to `count` so >8KB document/audio uploads pass)
  2. `AWSManagedRulesSQLiRuleSet` (priority 20)
  3. Rate-based rule (`limit: 2000`, priority 30)
- Only creates `wafv2.CfnWebACLAssociation` (`resourceArn: props.restApiStageArn`, `webAclArn: webAcl.attrArn`) when `readBooleanContext(this, 'wafEnabled')` is `true`.

### 6.9 CDN Stack (`cdn-stack.ts`)
Exports `CdnStackOutputs` (`distribution`):
- Imports `frontendBucket` via `s3.Bucket.fromBucketAttributes(this, 'FrontendBucketRef', { bucketName: props.frontendBucket.bucketName, bucketRegionalDomainName: props.frontendBucket.bucketRegionalDomainName })` and calls `cdk.Annotations.of(this).acknowledgeWarning('@aws-cdk/aws-cloudfront-origins:updateImportedBucketPolicyOac', 'CloudFront OAC bucket policy is configured in StorageStack to avoid cross-stack dependency cycle.')`.
- Default behavior (`/*`): `origins.S3BucketOrigin.withOriginAccessControl(importedFrontendBucket)`, `REDIRECT_TO_HTTPS`, `CACHING_OPTIMIZED`, plus a `cloudfront.Function` (`VIEWER_REQUEST`) rewriting extensionless SPA routes to `/index.html`.
- Additional behavior (`/api/*`): `origins.HttpOrigin(\`${props.restApi.restApiId}.execute-api.${AWS_REGION}.amazonaws.com\`, { originPath: '/prod' })`, `REDIRECT_TO_HTTPS`, `CACHING_DISABLED`, `ALLOW_ALL`, `OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER`.
- Do NOT set distribution-wide `errorResponses` (`403`/`404` → `/index.html`), because CloudFront applies `customErrorResponses` to `/api/*` as well and would mask API `404`/`403` JSON responses and Phase 3 WAF blocks.

### 6.10 Monitoring Stack (`monitoring-stack.ts`)
Exports `MonitoringStackOutputs` (`dashboard`):
- CloudWatch Dashboard always created (metrics for ECS CPU/Memory, RDS CPU/Connections, API GW Count/4XX/5XX/Latency, NLB `UnHealthyHostCount`).
- When `readBooleanContext(this, 'monitoringAlarmsEnabled')` is `true`: creates a customer-managed KMS key (with key rotation enabled and `cloudwatch.amazonaws.com` `kms:Decrypt`/`kms:GenerateDataKey*` permissions), an SSL-enforced encrypted SNS Topic, and 4 CloudWatch Alarms (`UnHealthyHostCount > 0`, RDS `CPUUtilization > 80%`, API GW `5XXError > 10`, ECS `RunningTaskCount < 1`).

---

## 7. CDK Context Flags (`infra/cdk.json`)

```json
{
  "app": "npx tsx bin/medikiosk-infra.ts",
  "context": {
    "wafEnabled": false,
    "multiAzEnabled": false,
    "secretsManagerEnabled": false,
    "monitoringAlarmsEnabled": false,
    "enforceSslEnabled": false
  }
}
```
