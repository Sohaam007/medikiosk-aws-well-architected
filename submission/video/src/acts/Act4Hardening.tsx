import React from 'react';
import { Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { TransitionSeries, linearTiming } from '@remotion/transitions';
import { slide } from '@remotion/transitions/slide';
import { wipe } from '@remotion/transitions/wipe';
import { ArrowRight, Database, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import manifest from '../audioManifest.json';
import { ActContainer, CodeWindow, MetricCard, ScreenFrame, SectionTag } from '../components/StudioChrome';
import { STUDIO_THEME } from '../theme';

const HardeningHeader: React.FC<{
  phase: number;
  badge: string;
  title: string;
  tone: 'blue' | 'orange' | 'emerald';
}> = ({ phase, badge, title, tone }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 14,
      flexShrink: 0,
    }}
  >
    <div>
      <SectionTag label={badge} tone={tone} />
      <h2
        style={{
          margin: '5px 0 0 0',
          fontSize: 28,
          fontWeight: 900,
          letterSpacing: -0.6,
          color: STUDIO_THEME.textPrimary,
        }}
      >
        {title}
      </h2>
    </div>
    <div style={{ display: 'flex', gap: 8 }}>
      {['4.1 IAM · KMS · Secrets · RDS', '4.2 Auth · Cognito · WAF', '4.3 CFN · ECS · Config'].map(
        (label, i) => (
          <div
            key={label}
            style={{
              padding: '6px 12px',
              borderRadius: 999,
              fontSize: 13,
              fontWeight: 800,
              background: i === phase ? STUDIO_THEME.awsNavy : '#FFFFFF',
              color: i === phase ? '#FFFFFF' : STUDIO_THEME.textMuted,
              border: `1px solid ${i === phase ? STUDIO_THEME.awsNavy : STUDIO_THEME.borderStrong}`,
            }}
          >
            {label}
          </div>
        ),
      )}
    </div>
  </div>
);

const SubScene4AIdentity: React.FC<{ subFrames: number }> = ({ subFrames }) => {
  const frame = useCurrentFrame();
  const showRds = frame >= Math.floor(subFrames * 0.45);

  return (
    <ActContainer>
      <HardeningHeader
        phase={0}
        badge="Fix 1 of 3 · Least-Privilege IAM, CMKs & 30d DB Rotation"
        title="Scoped Inline IAM + KMS Keys + Secrets Rotation + Multi-AZ RDS"
        tone="blue"
      />
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.08fr 0.92fr',
          gap: 18,
          flex: 1,
          minHeight: 0,
          alignItems: 'stretch',
        }}
      >
        {/* Left: Full Height Stack (Zero Empty Black Voids) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
          <CodeWindow
            fillHeight
            title="evidence/after-v3/iam-v3.json (Live AWS IAM Role)"
            badge="attachedPolicies: []"
            compact
            startDelay={4}
            lineStagger={3}
            lines={[
              { text: '"roleName": "MediKioskEcsStack-MediKioskTaskTaskRole056B5A79"', tone: 'accent' },
              { text: '"attachedPolicies": [],  // ZERO *FullAccess managed policies', tone: 'ok' },
              { text: '+ s3:Get/Put/Delete   -> arn:aws:s3:::medikiosk-docs-368138022407/*', tone: 'add' },
              { text: '+ secrets:GetSecret   -> medikiosk/{database,api-key,jwt,gemini}', tone: 'add' },
              { text: '+ kms:Decrypt/DataKey -> MediKioskDataKey CMK (annual rotate)', tone: 'add' },
              { text: '+ kms:GenerateDataKey -> AlertTopicKey CMK (SNS topic encrypted)', tone: 'add' },
              { text: '+ sqs:Send/Receive    -> medikiosk-ocr-queue + medikiosk-ocr-dlq', tone: 'add' },
              { text: '+ logs:CreateStream   -> /ecs/medikiosk (PII masked via DPP)', tone: 'add' },
              { text: '+ Live ap-southeast-2 -> Verified via aws iam list-attached-role-policies', tone: 'ok' },
            ]}
          />

          {/* Visual Encryption & Rotation Chain Strip */}
          <div
            style={{
              background: '#FFFFFF',
              border: `1px solid ${STUDIO_THEME.borderStrong}`,
              borderRadius: 14,
              padding: '10px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              boxShadow: '0 8px 20px rgba(15, 23, 42, 0.05)',
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <ShieldCheck size={18} color={STUDIO_THEME.emerald} />
              <span style={{ fontSize: 13.5, fontWeight: 800 }}>Inline TaskRole</span>
            </div>
            <ArrowRight size={15} color={STUDIO_THEME.textMuted} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <KeyRound size={18} color={STUDIO_THEME.awsOrangeDark} />
              <span style={{ fontSize: 13.5, fontWeight: 800 }}>KMS CMK Rotation</span>
            </div>
            <ArrowRight size={15} color={STUDIO_THEME.textMuted} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <Lock size={18} color={STUDIO_THEME.clinicalBlue} />
              <span style={{ fontSize: 13.5, fontWeight: 800 }}>30d DB Rotation</span>
            </div>
            <ArrowRight size={15} color={STUDIO_THEME.textMuted} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <Database size={18} color={STUDIO_THEME.emerald} />
              <span style={{ fontSize: 13.5, fontWeight: 800 }}>Multi-AZ SSL=1</span>
            </div>
          </div>

          <CodeWindow
            fillHeight
            title="infra/lib/database-stack.ts + evidence/after-v3/rds-v3.json"
            badge="30-Day Rotation + TLS"
            compact
            startDelay={12}
            lineStagger={3}
            lines={[
              { text: '+ parameters: { "rds.force_ssl": "1" },  // Rejects plaintext DB', tone: 'add' },
              { text: '+ MultiAZ: true (ap-southeast-2a <-> ap-southeast-2b standby)', tone: 'add' },
              { text: '+ StorageEncrypted: true · DeletionProtection: true · 20 GiB gp3', tone: 'add' },
              { text: '+ PerformanceInsights: 7d · CW Log Exports (postgresql, upgrade)', tone: 'add' },
              { text: '+ DbSecretAttachment + PostgreSQLRotation (Next: Dec 28, 2026)', tone: 'add' },
              { text: '+ ecs-v3.json: GEMINI_API_KEY, DB_SECRET_JSON -> Secrets Mgr (0 env)', tone: 'ok' },
              { text: '+ Live RDS PG 16.13 verified on AWS Project 368138022407 (No Emulator)', tone: 'accent' },
            ]}
          />

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, flexShrink: 0 }}>
            <MetricCard
              label="Managed IAM"
              value="0 FullAccess"
              sub="attachedPolicies: []"
              tone="emerald"
              delayFrames={6}
              valueSize={32}
            />
            <MetricCard
              label="RDS PG 16.13"
              value="Multi-AZ"
              sub="2a/2b · force_ssl=1"
              tone="blue"
              delayFrames={12}
              valueSize={32}
            />
            <MetricCard
              label="DB Rotation"
              value="30 Days"
              sub="Auto Dec 28 · CMK"
              tone="orange"
              delayFrames={18}
              valueSize={32}
            />
          </div>
        </div>

        {/* Right: Clean Toggle From Secrets Manager (1440x820) -> Un-Cropped RDS Console (1024x885) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
          <ScreenFrame
            fillHeight
            src={showRds ? 'assets/v3_console_rds.png' : 'assets/v3_console_secrets_clean.png'}
            url={
              showRds
                ? 'AWS RDS Console (ap-southeast-2) · medikioskdatabasestack'
                : 'AWS Secrets Manager Console (ap-southeast-2) · 4 Managed Secrets'
            }
            caption={
              showRds
                ? 'Multi-AZ: Yes · Encryption Enabled · Performance Insights 7d · CW Logs Exports'
                : 'All 4 MediKiosk secrets stored securely; DB secret auto-rotation scheduled Dec 28'
            }
            badge={showRds ? 'Live RDS Console' : 'Secrets Manager'}
            badgeTone="emerald"
          />
        </div>
      </div>
    </ActContainer>
  );
};

const SubScene4BZeroTrust: React.FC = () => {
  return (
    <ActContainer>
      <HardeningHeader
        phase={1}
        badge="Fix 2 of 3 · Zero-Trust Auth, Cognito & Live WAFv2"
        title="Hmac Key Validation + Cognito Authorizer + Active WAFv2 SQLi/8KB Blocks"
        tone="orange"
      />
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.08fr 0.92fr',
          gap: 18,
          flex: 1,
          minHeight: 0,
          alignItems: 'stretch',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
          <CodeWindow
            fillHeight
            title="MediKiosk2.0/src/medikiosk/api/routes/auth.py + api-gateway-stack.ts"
            badge="Zero-Trust Verified"
            compact
            startDelay={4}
            lineStagger={3}
            lines={[
              { text: 'if not hmac.compare_digest(x_api_key, expected):', tone: 'add' },
              { text: '    raise HTTPException(status_code=401, detail="Valid X-API-Key...")', tone: 'add' },
              { text: 'POST /api/auth/kiosk-session -> Kiosk_Device JWT (1800s TTL)', tone: 'accent' },
              { text: 'API GW CognitoAuthorizer -> Pool ap-southeast-2_31q5lHZUM (/admin)', tone: 'add' },
              { text: 'ApiRequestValidator (validateBody: true, validateParams: true)', tone: 'add' },
              { text: 'Stage /prod: tracingEnabled=true (X-Ray) · 90d Access Logs JSON', tone: 'accent' },
              { text: 'POST /api/auth/token (NO key)         -> HTTP 401 Unauthorized', tone: 'ok' },
              { text: 'GET  /api/admin/audit (NO Cognito)    -> HTTP 401 Unauthorized', tone: 'ok' },
              { text: "GET  /api/doctors?id=1' OR '1'='1     -> HTTP 403 WAF Blocked", tone: 'ok' },
              { text: 'POST /api/intake/start (>9KB payload) -> HTTP 403 Body Blocked', tone: 'ok' },
            ]}
          />

          <CodeWindow
            fillHeight
            title="infra/lib/waf-stack.ts + evidence/after-v3/waf-v3.json"
            badge="aws-waf-logs-medikiosk"
            compact
            startDelay={14}
            lineStagger={3}
            lines={[
              { text: 'WebACL: medikiosk-api-waf (REGIONAL -> API GW /prod stage)', tone: 'accent' },
              { text: '1. AWSManagedRulesCommonRuleSet (700 WCU, SizeRestrictions -> Count)', tone: 'normal' },
              { text: '2. EnforceApiMaxBodySize8KB     (19 WCU, exempt /upload & /transcribe)', tone: 'add' },
              { text: '3. AWSManagedRulesSQLiRuleSet   (200 WCU, SQLi -> Block 403)', tone: 'normal' },
              { text: '4. RateLimitPerIp               (2,000 req / 5m IP rate limit)', tone: 'normal' },
              { text: '+ CfnLoggingConfiguration: 90d CW Logs (auth/cookie/x-api-key redacted)', tone: 'add' },
              { text: '+ Live WAFv2 Dashboard Verified: Total 43 · Allowed 41 · Blocked 2', tone: 'ok' },
            ]}
          />

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, flexShrink: 0 }}>
            <MetricCard
              label="Cognito Pool"
              value="ESSENTIALS"
              sub="12+ char · /admin gated"
              tone="blue"
              delayFrames={6}
              valueSize={32}
            />
            <MetricCard
              label="WAFv2 Live"
              value="43 / 2 Blk"
              sub="SQLi + >8KB 403 proven"
              tone="orange"
              delayFrames={12}
              valueSize={32}
            />
            <MetricCard
              label="API GW Stage"
              value="50 / 100 rps"
              sub="X-Ray + RequestValidator"
              tone="emerald"
              delayFrames={18}
              valueSize={32}
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
          <ScreenFrame
            fillHeight
            src="assets/v3_console_waf.png"
            url="AWS WAFv2 Console (ap-southeast-2) · medikiosk-api-waf Dashboard"
            caption="Live AWS WAFv2 Metrics: Total 43 · Allowed 41 · Blocked 2 (SQLi + Oversize Verified)"
            badge="Live WAF Console"
            badgeTone="orange"
          />
        </div>
      </div>
    </ActContainer>
  );
};

const SubScene4CGovernance: React.FC = () => {
  return (
    <ActContainer>
      <HardeningHeader
        phase={2}
        badge="Fix 3 of 3 · 11-Stack Multi-AZ, SQS, Config & Data Protection"
        title="2-AZ ECS (:build-4), CW Logs PII Masking, CloudTrail, AWS Backup & 4 Config Rules"
        tone="emerald"
      />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1, minHeight: 0 }}>
        {/* Top 3-Up Balanced Console Gallery (objectFit: 'contain', Zero Cut Heads) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 14,
            flex: 1.85,
            minHeight: 0,
            alignItems: 'stretch',
          }}
        >
          <ScreenFrame
            fillHeight
            src="assets/v3_console_cfn.png"
            url="AWS CloudFormation · 11 Stacks + Rotation"
            caption="All 12 active stacks CREATE_COMPLETE / UPDATE_COMPLETE"
            badge="12 Stacks OK"
            badgeTone="blue"
            delayFrames={0}
          />
          <ScreenFrame
            fillHeight
            src="assets/v3_console_ecs.png"
            url="Amazon ECS · medikiosk Cluster"
            caption="2/2 Tasks Running (:build-4) · Container Insights · SQS OCR"
            badge="2-AZ Fargate"
            badgeTone="emerald"
            delayFrames={6}
          />
          <ScreenFrame
            fillHeight
            src="assets/v3_console_config.png"
            url="AWS Config · 4 Managed Compliance Rules"
            caption="4 / 4 Compliant (RDS Public/Encrypted · S3 Public/SSL)"
            badge="4 / 4 Compliant"
            badgeTone="emerald"
            delayFrames={12}
          />
        </div>

        {/* Bottom Governance & Observability Proof Panel Filling Remainder Cleanly */}
        <CodeWindow
          fillHeight
          title="Live CloudWatch Data Protection Policy, Synthetic Canary & Fail-Loud /api/health"
          badge="Verified Live ap-southeast-2"
          compact
          startDelay={10}
          lineStagger={4}
          lines={[
            {
              text: 'CW Logs DataProtectionPolicy (live): INFO: **********:38392 - "POST /api/auth/kiosk-session" 200 OK',
              tone: 'ok',
            },
            {
              text: 'health.py: SELECT 1 failure -> HTTP 503 {"status":"degraded"} | 5m Synthetic Probe Fn -> {"ok": 1}',
              tone: 'add',
            },
            {
              text: 'MediKioskTrail (CloudTrail -> CMK AuditBucket, FileValidation=true) + MediKioskBackupVault (Daily 7d plan)',
              tone: 'accent',
            },
            {
              text: 'MediKioskVpcStack: 2x NAT Gateways (2 AZs) + 90d Flow Logs + S3 Gateway Endpoint + SQS OcrQueue & OcrDlq',
              tone: 'normal',
            },
            {
              text: 'AWS Config (4/4 COMPLIANT): rds-instance-public-access, rds-storage-encrypted, s3-public-read, s3-ssl-requests',
              tone: 'add',
            },
            {
              text: 'Live AWS Console (368138022407 · Zero Emulator): 12/12 CFN Stacks · 8/8 CW Alarms OK · Immutable ECR :build-4',
              tone: 'ok',
            },
          ]}
        />
      </div>
    </ActContainer>
  );
};

export const Act4Hardening: React.FC<{ actFrames: number }> = ({ actFrames }) => {
  const t = 14;
  const s0 = Math.round(actFrames * 0.34) + 10;
  const s1 = Math.round(actFrames * 0.34) + 10;
  const s2 = actFrames - s0 - s1 + 2 * t;
  const timing = linearTiming({ durationInFrames: t });

  return (
    <>
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={s0}>
          <SubScene4AIdentity subFrames={s0} />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: 'from-right' })}
          timing={timing}
        />

        <TransitionSeries.Sequence durationInFrames={s1}>
          <SubScene4BZeroTrust />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={wipe({ direction: 'from-bottom' })}
          timing={timing}
        />

        <TransitionSeries.Sequence durationInFrames={s2}>
          <SubScene4CGovernance />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      <Sequence from={Math.max(0, s0 - 6)} durationInFrames={20}>
        <Audio src={staticFile(manifest.sfx.popup)} volume={0.22} />
      </Sequence>
      <Sequence from={Math.max(0, s0 + s1 - t - 6)} durationInFrames={20}>
        <Audio src={staticFile(manifest.sfx.popup)} volume={0.22} />
      </Sequence>
    </>
  );
};
