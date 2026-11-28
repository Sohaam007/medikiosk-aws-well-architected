import React from 'react';
import { Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import manifest from '../audioManifest.json';
import { AwsTopologyDiagram } from '../components/AwsTopologyDiagram';
import {
  ActContainer,
  CodeWindow,
  MetricCard,
  SectionTag,
} from '../components/StudioChrome';
import { SPRING_SNAPPY, STUDIO_THEME } from '../theme';

export const Act3AwsBaseline: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: SPRING_SNAPPY });

  const secWidth = interpolate(frame, [10, 44], [0, 45.7], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const relWidth = interpolate(frame, [14, 48], [0, 33.3], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <ActContainer>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 10,
          flexShrink: 0,
        }}
      >
        <div>
          <SectionTag label="Act 3 · Baseline Topology & 115-BP Audit" tone="danger" />
          <h2
            style={{
              margin: '5px 0 0 0',
              fontSize: 31,
              fontWeight: 900,
              letterSpacing: -0.7,
              color: STUDIO_THEME.textPrimary,
            }}
          >
            Phase 1 Baseline Scored{' '}
            <span style={{ color: STUDIO_THEME.danger }}>2.0 / 5</span> — Plus Two Hidden FastAPI Bugs
          </h2>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <SectionTag label="115 / 115 Live BPs Read" tone="blue" />
          <SectionTag label="Graphify · 5,343 Nodes" tone="indigo" />
        </div>
      </div>

      {/* Interactive Rebuilt Baseline Topology */}
      <div style={{ marginBottom: 12, flexShrink: 0 }}>
        <AwsTopologyDiagram mode="before" />
      </div>

      {/* Equal-Height Bottom Split: Both Columns Stretch cleanly */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 16,
          flex: 1,
          minHeight: 0,
          alignItems: 'stretch',
          opacity: enter,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, flexShrink: 0 }}>
            <MetricCard
              label="Baseline Score"
              value="2.0 / 5"
              sub="30.5% Maturity"
              tone="danger"
              delayFrames={6}
            />
            <MetricCard
              label="Critical Risks"
              value="1 Critical"
              sub="Plaintext Secrets Env"
              tone="danger"
              delayFrames={12}
            />
            <MetricCard
              label="High BP Risks"
              value="27 High"
              sub="57 Medium · 13 Low"
              tone="orange"
              delayFrames={18}
            />
          </div>

          <CodeWindow
            fillHeight
            title="Agent Audit · Baseline Violations Across Live CDK + FastAPI"
            badge="aws-well-architected-review"
            compact
            startDelay={10}
            lineStagger={4}
            lines={[
              { text: '[F-01 Critical · SEC02-BP03] infra/lib/ecs-stack.ts', tone: 'del' },
              { text: '  Plaintext DATABASE_URL + API_KEY + JWT_SECRET_KEY in container env', tone: 'normal' },
              { text: '[F-02 High · SURPRISE BUG] MediKiosk2.0/routes/auth.py', tone: 'warn' },
              { text: '  POST /api/auth/token minted HS256 JWTs with zero credential check!', tone: 'normal' },
              { text: '[F-06 High · SURPRISE BUG] MediKiosk2.0/routes/health.py', tone: 'warn' },
              { text: '  GET /api/health returned HTTP 200 even when Postgres SELECT 1 failed!', tone: 'normal' },
              { text: '[F-03/04/05 High] *FullAccess IAM, Unbound WAF, 1-AZ DB & 1 NAT', tone: 'del' },
              { text: '[F-07 High] 0 CW Alarms · 0 Backup Plan · 0 Config Compliance Rules', tone: 'del' },
              { text: 'Live AWS Sydney (368138022407) — Real CDK stacks, zero emulator', tone: 'accent' },
              { text: 'Baseline Scorecard: 6 Implemented · 1 Critical · 27 High · 57 Medium · 13 Low', tone: 'warn' },
            ]}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
          {/* Animated Pillar Breakdown Strip Balancing Top KPI Row */}
          <div
            style={{
              background: '#FFFFFF',
              border: `1px solid ${STUDIO_THEME.borderStrong}`,
              borderRadius: 14,
              padding: '12px 16px',
              boxShadow: '0 8px 20px rgba(15, 23, 42, 0.05)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 13.5, fontWeight: 800, color: STUDIO_THEME.textSecondary }}>
                Security Pillar Baseline · 45.7%
              </span>
              <span style={{ fontFamily: STUDIO_THEME.fontMono, fontSize: 13, color: STUDIO_THEME.danger, fontWeight: 700 }}>
                45.7% (Critical Open)
              </span>
            </div>
            <div style={{ height: 9, borderRadius: 99, background: STUDIO_THEME.bgSubtle, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${secWidth}%`, background: STUDIO_THEME.danger, borderRadius: 99 }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
              <span style={{ fontSize: 13.5, fontWeight: 800, color: STUDIO_THEME.textSecondary }}>
                Reliability Pillar Baseline · 33.3%
              </span>
              <span style={{ fontFamily: STUDIO_THEME.fontMono, fontSize: 13, color: STUDIO_THEME.awsOrangeDark, fontWeight: 700 }}>
                33.3% (Single-AZ / 1 NAT)
              </span>
            </div>
            <div style={{ height: 9, borderRadius: 99, background: STUDIO_THEME.bgSubtle, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${relWidth}%`, background: STUDIO_THEME.awsOrange, borderRadius: 99 }} />
            </div>
          </div>

          <CodeWindow
            fillHeight
            title="Agent Toolkit MCP Audit + Graphify Structural Graph"
            badge="115 / 115 Verified"
            compact
            startDelay={14}
            lineStagger={4}
            lines={[
              { text: '$ graphify scan MediKiosk2.0/ infra/', tone: 'accent' },
              { text: 'Mapped 548 files -> 5,343 nodes, 12,415 edges, 283 communities', tone: 'ok' },
              { text: '$ aws___read_documentation (Security + Reliability)', tone: 'accent' },
              { text: '-> Read 115 / 115 live Best Practices · Spot-check: 10 / 10 passed', tone: 'ok' },
              { text: '--- Live ap-southeast-2 Probe Confirmed Baseline Exposures ---', tone: 'warn' },
              { text: 'POST /api/auth/token (no key)       -> HTTP 200 (EXPOSED)', tone: 'del' },
              { text: "GET  /api/doctors?id=1' OR '1'='1   -> HTTP 200 (WAF BYPASSED)", tone: 'del' },
              { text: 'GET  /api/health (DB down)          -> HTTP 200 (FALSE HEALTHY!)', tone: 'del' },
              { text: 'TaskRole managed policies           -> S3FullAccess, RDSFullAccess', tone: 'del' },
              { text: 'RDS MultiAZ: false · force_ssl: 0   -> Single-AZ + Unencrypted DB', tone: 'del' },
            ]}
          />
        </div>
      </div>

      {/* Alert chime on Critical Baseline 2.0 / 5 exposure */}
      <Sequence from={12} durationInFrames={20}>
        <Audio src={staticFile(manifest.sfx.alert)} volume={0.24} />
      </Sequence>
    </ActContainer>
  );
};
