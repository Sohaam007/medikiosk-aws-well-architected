import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Award, Layers, ShieldCheck, Sparkles } from 'lucide-react';
import { ActContainer, CalloutBubble, SectionTag } from '../components/StudioChrome';
import { SPRING_SNAPPY, STUDIO_THEME } from '../theme';

export const Act0Welcome: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const heroEnter = spring({ frame, fps, config: SPRING_SNAPPY });
  const rightEnter = spring({ frame: Math.max(0, frame - 8), fps, config: SPRING_SNAPPY });
  const ringPulse = 1 + 0.04 * Math.sin((frame / fps) * 2.4);

  return (
    <ActContainer>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.04fr 0.96fr',
          gap: 26,
          flex: 1,
          minHeight: 0,
          alignItems: 'stretch',
        }}
      >
        {/* Left Column: Warm Welcome, Host Profile & 3-Part Agenda */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 14,
            opacity: heroEnter,
            transform: `translateY(${interpolate(heroEnter, [0, 1], [18, 0])}px)`,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <SectionTag label="Welcome · AWS Agent Review Showcase" tone="orange" />
              <SectionTag label="Heritage Institute of Technology · Sept 2026" tone="blue" />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 4 }}>
              <div
                style={{
                  position: 'relative',
                  width: 66,
                  height: 66,
                  borderRadius: 18,
                  background: STUDIO_THEME.awsNavy,
                  color: STUDIO_THEME.awsOrange,
                  fontWeight: 900,
                  fontSize: 28,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 12px 26px rgba(35, 47, 62, 0.25)',
                  transform: `scale(${ringPulse})`,
                  flexShrink: 0,
                }}
              >
                M+
              </div>
              <div>
                <h1
                  style={{
                    margin: 0,
                    fontSize: 48,
                    lineHeight: 1.04,
                    fontWeight: 900,
                    letterSpacing: -1.4,
                    color: STUDIO_THEME.textPrimary,
                  }}
                >
                  Welcome to{' '}
                  <span style={{ color: STUDIO_THEME.clinicalBlue }}>MediKiosk 2.0</span>
                </h1>
                <div
                  style={{
                    fontSize: 20,
                    fontWeight: 800,
                    color: STUDIO_THEME.awsOrangeDark,
                    marginTop: 4,
                    letterSpacing: -0.3,
                  }}
                >
                  Let the Agent Review You — Before Production Does.
                </div>
              </div>
            </div>
          </div>

          {/* Host Credential Card */}
          <div
            style={{
              background: '#FFFFFF',
              border: `1px solid ${STUDIO_THEME.borderStrong}`,
              borderLeft: `6px solid ${STUDIO_THEME.awsOrange}`,
              borderRadius: 16,
              padding: '14px 18px',
              boxShadow: '0 10px 26px rgba(15, 23, 42, 0.06)',
              display: 'flex',
              alignItems: 'center',
              gap: 16,
            }}
          >
            <Img
              src={staticFile('assets/aws_profile.png')}
              style={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                objectFit: 'cover',
                border: `3px solid ${STUDIO_THEME.awsOrange}`,
                flexShrink: 0,
              }}
            />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 20, fontWeight: 900, color: STUDIO_THEME.textPrimary }}>
                Soham Paul
              </div>
              <div style={{ fontSize: 14.5, fontWeight: 700, color: STUDIO_THEME.clinicalBlue }}>
                AWS Student Builder Group Leader · Heritage Institute of Technology (HITK)
              </div>
              <div style={{ fontSize: 13, fontWeight: 600, color: STUDIO_THEME.textMuted, marginTop: 2 }}>
                Onboarded September 2026 · AWS Project 368138022407 · Region ap-southeast-2 (Sydney)
              </div>
            </div>
          </div>

          {/* 3-Part Walkthrough Roadmap Filling Left Column Evenly */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1, minHeight: 0 }}>
            <CalloutBubble
              fillHeight
              tone="orange"
              delayFrames={12}
              icon={<Sparkles size={14} />}
              title="1 · Origin Crisis & Offline-First Clinical Triage"
              bullets={[
                {
                  lead: 'Origin:',
                  text: 'Vishwakarma Puja village-to-Kolkata referral crisis exposed triage & billing blind spots.',
                },
                {
                  lead: 'Product Architecture:',
                  text: 'React 19 PWA (sw.js offline cache) + FastAPI: 13-lang body map, NEWS2 veto & 8-WB-hub /community comparator.',
                },
              ]}
              pills={[
                { label: 'Offline PWA + 13 Langs', tone: 'orange' },
                { label: 'Local Mocks Labeled', tone: 'blue' },
                { label: 'Live RDS Handoff', tone: 'emerald' },
              ]}
            />
            <CalloutBubble
              fillHeight
              tone="blue"
              delayFrames={22}
              icon={<Layers size={14} />}
              title="2 · Live 115-BP Audit — Real AWS, Zero Emulator"
              bullets={[
                {
                  lead: 'Real Cloud (No Emulator):',
                  text: 'Audited 10 deployed CDK stacks directly on live AWS Sydney (ap-southeast-2) — NO LocalStack/AWS emulator.',
                },
                {
                  lead: 'Deep Diagnosis:',
                  text: 'Graphify (548 files, 5,343 nodes) + 115 BPs exposed 2.0/5 baseline: F-01 secrets, *FullAccess IAM, unbound WAF & 2 API bugs.',
                },
              ]}
              pills={[
                { label: 'Live AWS 368138022407 (No Emulator)', tone: 'blue' },
                { label: '115/115 BPs · 10/10 Checks', tone: 'emerald' },
                { label: '2 API Bugs Caught', tone: 'danger' },
              ]}
            />
            <CalloutBubble
              fillHeight
              tone="emerald"
              delayFrames={32}
              icon={<ShieldCheck size={14} />}
              title="3 · 11+1 Stack Hardening & Honest 3.3 / 5 Score"
              bullets={[
                {
                  lead: 'Production Fixes:',
                  text: 'Multi-AZ RDS (force_ssl=1), KMS CMKs, 30d DB rotation, Cognito /admin, active WAFv2 403s & 4 Config rules.',
                },
                {
                  lead: 'Honest Score Logic:',
                  text: '2.0 -> 3.3 / 5 (58.6%): 0 Criticals & 24 Implemented, deducting 9 honest Free-Tier Highs (no Orgs/GuardDuty, 1d backup).',
                },
              ]}
              progress={{
                label: 'Honest Maturity 2.0 -> 3.3 / 5 (58.6%)',
                pct: 66,
                valueText: '0 Critical · $157.99 Left',
                tone: 'emerald',
              }}
            />
          </div>
        </div>

        {/* Right Column: Official Full Un-Cropped HITK AWS Student Builder Group Program Assets */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            opacity: rightEnter,
            transform: `translateY(${interpolate(rightEnter, [0, 1], [20, 0])}px)`,
            minHeight: 0,
          }}
        >
          {/* Official Asset 1 — Exact 1200/627 Un-cropped Frame */}
          <div
            style={{
              background: '#FFFFFF',
              border: `1px solid ${STUDIO_THEME.borderStrong}`,
              borderRadius: 16,
              overflow: 'hidden',
              boxShadow: '0 14px 32px rgba(15, 23, 42, 0.09)',
              display: 'flex',
              flexDirection: 'column',
              flex: 1,
              minHeight: 0,
            }}
          >
            <div
              style={{
                padding: '8px 14px',
                background: STUDIO_THEME.bgSubtle,
                borderBottom: `1px solid ${STUDIO_THEME.borderLight}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexShrink: 0,
              }}
            >
              <span style={{ fontSize: 12.5, fontWeight: 800, color: STUDIO_THEME.textSecondary }}>
                HITK AWS STUDENT BUILDER GROUP · CUSTOM WELCOME
              </span>
              <SectionTag label="Learn · Build · Audit" tone="orange" />
            </div>
            <div
              style={{
                flex: 1,
                minHeight: 0,
                background: '#161D26',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Img
                src={staticFile('assets/aws_sbg_welcome_top.png')}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            </div>
          </div>

          {/* Official Asset 2 — Exact Un-cropped Frame + Live Status Footer */}
          <div
            style={{
              background: '#FFFFFF',
              border: `1px solid ${STUDIO_THEME.borderStrong}`,
              borderRadius: 16,
              overflow: 'hidden',
              boxShadow: '0 14px 32px rgba(15, 23, 42, 0.09)',
              display: 'flex',
              flexDirection: 'column',
              flex: 1,
              minHeight: 0,
            }}
          >
            <div
              style={{
                padding: '8px 14px',
                background: STUDIO_THEME.bgSubtle,
                borderBottom: `1px solid ${STUDIO_THEME.borderLight}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexShrink: 0,
              }}
            >
              <span style={{ fontSize: 12.5, fontWeight: 800, color: STUDIO_THEME.textSecondary }}>
                HITK SBG LEAD · 11+1 MULTI-AZ STACKS
              </span>
              <SectionTag label="Free Tier Verified" tone="emerald" />
            </div>
            <div
              style={{
                flex: 1,
                minHeight: 0,
                background: '#161D26',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Img
                src={staticFile('assets/aws_sbg_welcome_bottom.png')}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            </div>
            <div
              style={{
                background: '#FFFFFF',
                borderTop: `1px solid ${STUDIO_THEME.borderLight}`,
                padding: '9px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 13,
                fontWeight: 700,
                color: STUDIO_THEME.textSecondary,
                flexShrink: 0,
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Award size={15} color={STUDIO_THEME.awsOrangeDark} />
                d1v58tddqe8107.cloudfront.net · Live Multi-AZ AWS Deployment
              </span>
              <span style={{ fontFamily: STUDIO_THEME.fontMono, color: STUDIO_THEME.emerald }}>
                11 + 1 STACKS OK
              </span>
            </div>
          </div>
        </div>
      </div>
    </ActContainer>
  );
};
