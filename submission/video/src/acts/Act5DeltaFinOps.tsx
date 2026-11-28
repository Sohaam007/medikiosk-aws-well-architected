import React from 'react';
import { Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { CheckCircle2, Coins, FileCheck2, ShieldAlert, Workflow } from 'lucide-react';
import manifest from '../audioManifest.json';
import {
  ActContainer,
  CalloutBubble,
  MetricCard,
  ScreenFrame,
  SectionTag,
} from '../components/StudioChrome';
import { SPRING_SNAPPY, STUDIO_THEME } from '../theme';

export const Act5DeltaFinOps: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: SPRING_SNAPPY });

  const scoreBar = interpolate(frame, [8, 48], [30.5, 58.6], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const animatedScore = interpolate(frame, [8, 48], [2.0, 3.3], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  }).toFixed(1);

  return (
    <ActContainer>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 12,
          flexShrink: 0,
        }}
      >
        <div>
          <SectionTag label="Act 5 · Independent 115-BP V3 Re-Review & FinOps" tone="emerald" />
          <h2
            style={{
              margin: '5px 0 0 0',
              fontSize: 31,
              fontWeight: 900,
              letterSpacing: -0.7,
              color: STUDIO_THEME.textPrimary,
            }}
          >
            Honest Re-Review:{' '}
            <span style={{ color: STUDIO_THEME.danger }}>2.0</span> →{' '}
            <span style={{ color: STUDIO_THEME.emerald }}>{animatedScore} / 5</span> &amp;{' '}
            <span style={{ color: STUDIO_THEME.clinicalBlue }}>24</span> Implemented BPs
          </h2>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <SectionTag label="Run 20261128T182145Z-v3wa" tone="navy" />
          <SectionTag label="10 / 10 Spot Checks Passed" tone="emerald" />
        </div>
      </div>

      {/* Top KPI Row + Live Animated Maturity Meter */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.25fr 0.9fr 0.9fr 0.95fr',
          gap: 12,
          marginBottom: 14,
          flexShrink: 0,
        }}
      >
        <div
          style={{
            background: '#FFFFFF',
            border: `1px solid ${STUDIO_THEME.borderLight}`,
            borderTop: `4px solid ${STUDIO_THEME.emerald}`,
            borderRadius: 14,
            padding: '12px 15px',
            boxShadow: '0 8px 22px rgba(15, 23, 42, 0.05)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ fontSize: 13, fontWeight: 800, color: STUDIO_THEME.textMuted }}>
              WELL-ARCHITECTED MATURITY
            </span>
            <span style={{ fontFamily: STUDIO_THEME.fontMono, fontSize: 13.5, fontWeight: 800, color: STUDIO_THEME.emerald }}>
              {scoreBar.toFixed(1)}%
            </span>
          </div>
          <div style={{ fontSize: 32, fontWeight: 900, color: STUDIO_THEME.emerald, letterSpacing: -0.6, lineHeight: 1.12 }}>
            2.0 → {animatedScore} / 5
          </div>
          <div style={{ height: 9, borderRadius: 99, background: STUDIO_THEME.bgSubtle, overflow: 'hidden', marginTop: 4 }}>
            <div
              style={{
                height: '100%',
                width: `${scoreBar}%`,
                background: `linear-gradient(90deg, ${STUDIO_THEME.awsOrange}, ${STUDIO_THEME.emerald})`,
                borderRadius: 99,
              }}
            />
          </div>
        </div>

        <MetricCard
          label="Critical Risks"
          value="1 -> 0 (-100%)"
          sub="Plaintext secrets & IAM eliminated"
          tone="emerald"
          delayFrames={8}
        />
        <MetricCard
          label="Implemented BPs"
          value="6 -> 24 (+300%)"
          sub="Sec 60.7% · Rel 57.0% · 0 unverified"
          tone="blue"
          delayFrames={14}
        />
        <MetricCard
          label="Free-Tier FinOps"
          value="$0.00 Billed"
          sub="$157.99 credits left · $45 Cap"
          tone="orange"
          delayFrames={20}
        />
      </div>

      {/* Main Split: Un-Cropped 1440x820 CloudWatch Dashboard + Balanced Right Disclosure Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.14fr 0.86fr',
          gap: 18,
          flex: 1,
          minHeight: 0,
          alignItems: 'stretch',
          opacity: enter,
        }}
      >
        {/* Left: Crisp Clean 1440x820 CloudWatch Screenshot + Bottom Telemetry Chips */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
          <ScreenFrame
            fillHeight
            src="assets/v3_console_cw_clean.png"
            url="Amazon CloudWatch (ap-southeast-2) · MediKiosk-Overview Dashboard"
            caption="Live Observability: Operational Alarms OK · NLB Unhealthy 0 · ECS Tasks = 2"
            badge="Live CloudWatch"
            badgeTone="emerald"
          />

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 10,
              flexShrink: 0,
            }}
          >
            {[
              { label: 'CLOUDWATCH ALARMS', val: '8 / 8 State: OK' },
              { label: 'SYNTHETIC CANARY', val: 'Probe {"ok": 1}' },
              { label: 'HIGH BP REDUCTION', val: '27 -> 9 (-67%)' },
            ].map((chip) => (
              <div
                key={chip.label}
                style={{
                  background: '#FFFFFF',
                  border: `1px solid ${STUDIO_THEME.borderLight}`,
                  borderRadius: 10,
                  padding: '8px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <CheckCircle2 size={17} color={STUDIO_THEME.emerald} />
                <div>
                  <div style={{ fontSize: 12.5, fontWeight: 800, color: STUDIO_THEME.textMuted }}>
                    {chip.label}
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 900, color: STUDIO_THEME.textPrimary }}>
                    {chip.val}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: 4 Equal Stretched Callouts (Zero Empty Tail Space) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
          <CalloutBubble
            fillHeight
            tone="orange"
            delayFrames={6}
            icon={<ShieldAlert size={14} />}
            title="Honest Disclosure: 9 Remaining Highs"
            bullets={[
              {
                lead: 'Free-Tier Bounds:',
                text: 'Single FREE project 368138022407 (no Orgs/GuardDuty) & 1d RDS backup cap.',
              },
              {
                lead: 'Open Items:',
                text: 'Unlocked Backup Vault, pending SNS click & internal VPC Link TCP:80->8000.',
              },
            ]}
            pills={[
              { label: '0 Criticals Verified', tone: 'emerald' },
              { label: '9 Free-Tier Highs Disclosed', tone: 'orange' },
            ]}
          />
          <CalloutBubble
            fillHeight
            tone="blue"
            delayFrames={12}
            icon={<Coins size={14} />}
            title="Student Credit Guard ($45 Cap)"
            bullets={[
              {
                lead: 'Zero-Waste Pause:',
                text: 'pause-aws.ps1 scales ECS tasks to 0 & stops Multi-AZ RDS between demos.',
              },
              {
                lead: 'Clean Teardown:',
                text: 'cleanup-aws.ps1 disables DeletionProtection & removes all 11 stacks.',
              },
            ]}
            pills={[
              { label: '$0.00 Billed · $157.99 Left', tone: 'blue' },
              { label: '$45 Budget Guard', tone: 'emerald' },
            ]}
          />
          <CalloutBubble
            fillHeight
            tone="emerald"
            delayFrames={18}
            icon={<Workflow size={14} />}
            title="CodePipeline V2 + $0/mo Mirror"
            bullets={[
              {
                lead: 'Live AWS (No Emulator):',
                text: 'Built on live Sydney stacks + CODEPIPELINE_DEPLOYMENT_GUIDE.md.',
              },
              {
                lead: 'Permanent Archive:',
                text: 'VITE_BASE_PATH GitHub Pages mirror keeps the UI live post-judging.',
              },
            ]}
            pills={[
              { label: 'Live AWS Sydney', tone: 'emerald' },
              { label: '$0/mo Pages Mirror', tone: 'blue' },
            ]}
          />
          <CalloutBubble
            fillHeight
            tone="indigo"
            delayFrames={24}
            icon={<FileCheck2 size={14} />}
            title="Full Verification + Track A Freeze"
            bullets={[
              {
                lead: 'Quality Gates:',
                text: '732 tests, mypy --strict (216), ruff, oxlint, vite & 11-stack cdk synth pass.',
              },
              {
                lead: 'Scope Guard:',
                text: 'SEVA_2026_MediKiosk2.0 preserved completely untouched; 0 secret leaks.',
              },
            ]}
            pills={[
              { label: '732 / 732 Pytest Pass', tone: 'indigo' },
              { label: 'Track A Untouched', tone: 'emerald' },
            ]}
          />
        </div>
      </div>

      {/* Success chime synced to 3.3 / 5 score jump & 8/8 alarms OK */}
      <Sequence from={46} durationInFrames={24}>
        <Audio src={staticFile(manifest.sfx.success)} volume={0.26} />
      </Sequence>
    </ActContainer>
  );
};
