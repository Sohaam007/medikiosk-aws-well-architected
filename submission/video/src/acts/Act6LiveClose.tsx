import React from 'react';
import { Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { ShieldCheck } from 'lucide-react';
import manifest from '../audioManifest.json';
import { AwsTopologyDiagram } from '../components/AwsTopologyDiagram';
import {
  ActContainer,
  CodeWindow,
  MetricCard,
  ScreenFrame,
  SectionTag,
} from '../components/StudioChrome';
import { SPRING_SNAPPY, STUDIO_THEME } from '../theme';

export const Act6LiveClose: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: SPRING_SNAPPY });

  return (
    <ActContainer>
      {/* Top Row: Final Hardened 11+1 Stack Topology + Crisp Un-Cropped Live CloudFront UI */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.28fr 0.72fr',
          gap: 16,
          marginBottom: 14,
          opacity: enter,
          alignItems: 'stretch',
        }}
      >
        <AwsTopologyDiagram mode="after" fillHeight />

        <ScreenFrame
          aspectRatio="1024 / 640"
          src="assets/v3_live_landing.png"
          url="https://d1v58tddqe8107.cloudfront.net"
          caption="Live CloudFront Production Endpoint"
          badge="Live CDN"
          badgeTone="emerald"
          delayFrames={6}
        />
      </div>

      {/* Bottom Row: Keynote Close + Host Card + 4 Proof KPIs vs Live Smoke CLI & Shield Delta */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.14fr 0.86fr',
          gap: 16,
          flex: 1,
          minHeight: 0,
          alignItems: 'stretch',
        }}
      >
        {/* Left: Keynote Close & Metrics Stack */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 12,
            minHeight: 0,
          }}
        >
          <div
            style={{
              background: '#FFFFFF',
              border: `1px solid ${STUDIO_THEME.borderStrong}`,
              borderRadius: 16,
              padding: '16px 20px',
              boxShadow: '0 12px 28px rgba(15, 23, 42, 0.06)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              flex: 1,
              minHeight: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <SectionTag label="Act 6 · Live CloudFront Proof & Vision" tone="blue" />
              <SectionTag label="Let the Agent Review You" tone="orange" />
            </div>

            <div>
              <h1
                style={{
                  margin: 0,
                  fontSize: 38,
                  lineHeight: 1.08,
                  fontWeight: 900,
                  letterSpacing: -1,
                  color: STUDIO_THEME.textPrimary,
                }}
              >
                Let the Agent Review You{' '}
                <span style={{ color: STUDIO_THEME.clinicalBlue }}>Before Production Does.</span>
              </h1>
              <p
                style={{
                  margin: '8px 0 0 0',
                  fontSize: 15,
                  lineHeight: 1.48,
                  color: STUDIO_THEME.textSecondary,
                  fontWeight: 500,
                }}
              >
                From a Vishwakarma Puja family referral crisis to an auditable 11+1 stack Multi-AZ
                healthcare platform — deployed directly on live AWS Sydney (zero emulator) under Free
                Tier credits.
              </p>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                background: STUDIO_THEME.bgSubtle,
                border: `1px solid ${STUDIO_THEME.borderLight}`,
                borderRadius: 12,
                padding: '9px 14px',
              }}
            >
              <Img
                src={staticFile('assets/aws_profile.png')}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: `2px solid ${STUDIO_THEME.awsOrange}`,
                }}
              />
              <div>
                <div style={{ fontSize: 15, fontWeight: 800, color: STUDIO_THEME.textPrimary }}>
                  Soham Paul · AWS Student Builder Group Leader (Heritage Institute of Technology)
                </div>
                <div style={{ fontSize: 13, color: STUDIO_THEME.textMuted, fontWeight: 600 }}>
                  Onboarded September 2026 · AWS Project 368138022407 · Region ap-southeast-2 (Sydney)
                </div>
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 10,
              flexShrink: 0,
            }}
          >
            <MetricCard
              label="CDK Stacks"
              value="11 + 1"
              sub="12/12 CREATE/UPDATE"
              tone="blue"
              delayFrames={4}
              valueSize={33}
            />
            <MetricCard
              label="Live WA Review"
              value="3.3 / 5"
              sub="115/115 BPs · 10/10 Checks"
              tone="emerald"
              delayFrames={10}
              valueSize={33}
            />
            <MetricCard
              label="Critical Risks"
              value="0 Critical"
              sub="9 Honest High · 4 Config OK"
              tone="emerald"
              delayFrames={16}
              valueSize={33}
            />
            <MetricCard
              label="Verification"
              value="732 Pass"
              sub="mypy 216 · ruff · cdk-nag"
              tone="orange"
              delayFrames={22}
              valueSize={33}
            />
          </div>
        </div>

        {/* Right: Equal-Height Live Verification Terminal + Visual Before/After Shield Card */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}>
          <CodeWindow
            fillHeight
            title="evidence/after-v3/live-smoke-after-v3.txt (Verified Live AWS)"
            badge="200 / 206 / 401 / 403"
            compact
            startDelay={4}
            lineStagger={3}
            lines={[
              { text: 'GET  /community        -> HTTP 200 OK (8 WB Hospitals SPA)', tone: 'ok' },
              { text: 'GET  /demo/*.mp4       -> HTTP 206 Partial Content (Range)', tone: 'accent' },
              { text: 'GET  /api/health       -> HTTP 200 {"database":"ok"}', tone: 'ok' },
              { text: 'POST /api/auth/token   -> HTTP 401 (No X-API-Key Blocked)', tone: 'warn' },
              { text: 'GET  /api/admin/audit  -> HTTP 401 (CognitoAuthorizer Active)', tone: 'warn' },
              { text: "GET  /api/doctors?sqli -> HTTP 403 WAF Blocked | >9KB -> 403", tone: 'warn' },
              { text: 'POST /api/screening/cv -> HTTP 200 (cad_prob: 0.7099, SHAP)', tone: 'ok' },
              { text: 'POST /synthesize       -> HTTP 200 (Gemini w/ 15s deterministic-fallback)', tone: 'accent' },
              { text: 'AWS ap-southeast-2     -> 8/8 CW Alarms OK · $0.00 Billed · No Emulator', tone: 'ok' },
            ]}
          />

          <div
            style={{
              background: '#FFFFFF',
              border: `1px solid ${STUDIO_THEME.borderStrong}`,
              borderRadius: 14,
              padding: '10px 14px',
              boxShadow: '0 8px 20px rgba(15, 23, 42, 0.05)',
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              flexShrink: 0,
              opacity: interpolate(frame, [10, 26], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
            }}
          >
            <div
              style={{
                width: 148,
                aspectRatio: '1376 / 768',
                borderRadius: 10,
                overflow: 'hidden',
                border: `1px solid ${STUDIO_THEME.borderLight}`,
                flexShrink: 0,
              }}
            >
              <Img
                src={staticFile('assets/nano_before_after_shield.jpg')}
                style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
              />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 16, fontWeight: 900, color: STUDIO_THEME.emerald }}>
                <ShieldCheck size={18} />
                Posture Hardened: 2.0 → 3.3 / 5
              </div>
              <div style={{ fontSize: 14.5, color: STUDIO_THEME.textSecondary, marginTop: 3, lineHeight: 1.4 }}>
                Every Critical finding resolved across Multi-AZ RDS, Cognito, WAFv2, KMS CMKs, and CloudWatch PII masking.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Success chime on final live proof reveal */}
      <Sequence from={18} durationInFrames={24}>
        <Audio src={staticFile(manifest.sfx.success)} volume={0.25} />
      </Sequence>
    </ActContainer>
  );
};
