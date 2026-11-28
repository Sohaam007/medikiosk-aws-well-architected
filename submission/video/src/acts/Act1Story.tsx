import React from 'react';
import { Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { ArrowRight, Building2, HeartPulse, ShieldAlert } from 'lucide-react';
import manifest from '../audioManifest.json';
import {
  ActContainer,
  MetricCard,
  ProgressStat,
  ScreenFrame,
  SectionTag,
} from '../components/StudioChrome';
import { SPRING_SNAPPY, STUDIO_THEME } from '../theme';

const TIMELINE_STEPS = [
  {
    step: '01',
    title: 'Sept 2026 · Day After HITK SBG Onboarding Call',
    bullets: [
      {
        lead: 'Vishwakarma Puja:',
        text: 'Father fell seriously ill in our village the morning after SBG onboarding.',
      },
      {
        lead: 'Urgent Pivot:',
        text: 'Turned a proud AWS Student Builder milestone into a real emergency transit test.',
      },
    ],
    tone: 'orange' as const,
  },
  {
    step: '02',
    title: 'Town-to-Town Referrals Exposed Critical Care Gaps',
    bullets: [
      {
        lead: 'Blind Decisions:',
        text: 'No trusted place to score severity or check Swasthya Sathi ICU readiness.',
      },
      {
        lead: 'Scattered Records:',
        text: 'Paper slips forced families to repeat clinical history at every hospital desk.',
      },
    ],
    tone: 'blue' as const,
  },
  {
    step: '03',
    title: 'MediKiosk 2.0 + Community Hub + Live AWS Audit',
    bullets: [
      {
        lead: 'Live CloudFront PWA:',
        text: '13-language NEWS2 triage & anti-bot hospital hub with offline sw.js support.',
      },
      {
        lead: 'Real AWS Sydney:',
        text: '11+1 stacks hardened cleanly (0 Critical, honest 3.3 / 5, zero emulator).',
      },
    ],
    tone: 'emerald' as const,
  },
];

export const Act1Story: React.FC<{ actFrames: number }> = ({ actFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: SPRING_SNAPPY });
  const spineProgress = interpolate(frame, [6, 75], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Switch cleanly from Concept Hero to Live CloudFront Landing at 48% mark
  const mid = Math.floor(actFrames * 0.48);
  const liveOpacity = interpolate(frame, [mid - 8, mid + 8], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const showLiveLanding = liveOpacity > 0.5;

  return (
    <ActContainer>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 14,
          opacity: enter,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <SectionTag label="Act 1 · True Origin Story" tone="orange" />
            <SectionTag label="September 2026 · Vishwakarma Puja" tone="blue" />
          </div>
          <h1
            style={{
              margin: '6px 0 0 0',
              fontSize: 38,
              lineHeight: 1.08,
              fontWeight: 900,
              letterSpacing: -1,
              color: STUDIO_THEME.textPrimary,
            }}
          >
            From a Village-to-Kolkata{' '}
            <span style={{ color: STUDIO_THEME.clinicalBlue }}>Referral Crisis</span> to Resilient Cloud Care
          </h1>
        </div>
      </div>

      {/* Balanced 2-Column Body (Exact Height Match, Zero Dead White Space) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.02fr 0.98fr',
          gap: 24,
          flex: 1,
          minHeight: 0,
          alignItems: 'stretch',
        }}
      >
        {/* Left: Connected 3-Stage Animated Timeline + Bottom Metrics */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 14,
            minHeight: 0,
          }}
        >
          {/* Timeline Panel Filling Top Area Evenly */}
          <div
            style={{
              position: 'relative',
              background: '#FFFFFF',
              border: `1px solid ${STUDIO_THEME.borderStrong}`,
              borderRadius: 16,
              padding: '18px 20px',
              boxShadow: '0 10px 26px rgba(15, 23, 42, 0.05)',
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            {/* Vertical Connecting Spine */}
            <div
              style={{
                position: 'absolute',
                left: 39,
                top: 42,
                bottom: 42,
                width: 3,
                background: STUDIO_THEME.borderLight,
                borderRadius: 99,
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: `${spineProgress * 100}%`,
                  background: `linear-gradient(180deg, ${STUDIO_THEME.awsOrange}, ${STUDIO_THEME.clinicalBlue}, ${STUDIO_THEME.emerald})`,
                  borderRadius: 99,
                }}
              />
            </div>

            {TIMELINE_STEPS.map((item, idx) => {
              const s = spring({
                frame: Math.max(0, frame - idx * 14),
                fps,
                config: SPRING_SNAPPY,
              });
              const toneColor =
                item.tone === 'orange'
                  ? STUDIO_THEME.awsOrangeDark
                  : item.tone === 'blue'
                    ? STUDIO_THEME.clinicalBlue
                    : STUDIO_THEME.emerald;
              const softBg =
                item.tone === 'orange'
                  ? STUDIO_THEME.awsOrangeSoft
                  : item.tone === 'blue'
                    ? STUDIO_THEME.clinicalBlueSoft
                    : STUDIO_THEME.emeraldSoft;

              return (
                <div
                  key={item.step}
                  style={{
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 16,
                    opacity: s,
                    transform: `translateX(${interpolate(s, [0, 1], [16, 0])}px)`,
                    flex: 1,
                  }}
                >
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: '50%',
                      background: softBg,
                      border: `2.5px solid ${toneColor}`,
                      color: toneColor,
                      fontWeight: 900,
                      fontSize: 13.5,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      zIndex: 2,
                    }}
                  >
                    {item.step}
                  </div>
                  <div
                    style={{
                      background: STUDIO_THEME.bgCanvas,
                      border: `1px solid ${STUDIO_THEME.borderLight}`,
                      borderRadius: 12,
                      padding: '13px 16px',
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'flex-start',
                      gap: 7,
                    }}
                  >
                    <div style={{ fontSize: 18, fontWeight: 800, color: STUDIO_THEME.textPrimary, lineHeight: 1.2 }}>
                      {item.title}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      {item.bullets.map((b, bi) => (
                        <div
                          key={bi}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 8,
                            fontSize: 15,
                            color: STUDIO_THEME.textSecondary,
                            lineHeight: 1.4,
                            fontWeight: 500,
                          }}
                        >
                          <span
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              background: toneColor,
                              marginTop: 7,
                              flexShrink: 0,
                            }}
                          />
                          <span>
                            <strong style={{ color: STUDIO_THEME.textPrimary, fontWeight: 800 }}>
                              {b.lead}
                            </strong>{' '}
                            {b.text}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}

            <div
              style={{
                paddingTop: 6,
                borderTop: `1px solid ${STUDIO_THEME.borderLight}`,
                flexShrink: 0,
              }}
            >
              <ProgressStat
                label="Platform Delivery Milestones"
                pct={100}
                valueText="3 / 3 Milestones Shipped"
                tone="emerald"
                delayFrames={28}
              />
            </div>
          </div>

          {/* Bottom 3 Balanced KPI Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, flexShrink: 0 }}>
            <MetricCard
              label="Builder Identity"
              value="HITK SBG"
              sub="Soham Paul · Onboarded Sept 2026"
              tone="orange"
              delayFrames={12}
            />
            <MetricCard
              label="Specialist Access Gap"
              value="1 : 50,000"
              sub="Cardiologists · Rural Triage Need"
              tone="blue"
              delayFrames={20}
            />
            <MetricCard
              label="AWS Workload"
              value="11 + 1 Stacks"
              sub="Live CloudFront + Multi-AZ RDS"
              tone="emerald"
              delayFrames={28}
            />
          </div>
        </div>

        {/* Right: Concept Hero Morphing Smoothly Into Live CloudFront Landing Page + Bridge Diagram */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            minHeight: 0,
          }}
        >
          <div style={{ flex: 1, minHeight: 0 }}>
            {!showLiveLanding ? (
              <ScreenFrame
                fillHeight
                imgScale={1.12}
                src="assets/nano_clinical_kiosk_hero.jpg"
                url="Architecture Vision · District Kiosk -> Encrypted Cloud Care"
                caption="Offline-first triage bridged cleanly into encrypted AWS healthcare APIs"
                badge="Cloud + Offline First"
                badgeTone="blue"
              />
            ) : (
              <ScreenFrame
                fillHeight
                src="assets/v3_live_landing.png"
                url="https://d1v58tddqe8107.cloudfront.net"
                caption="Live CloudFront UI · Real Lead II ECG + Live Cloud API Healthy Badge"
                badge="Live on AWS"
                badgeTone="emerald"
              />
            )}
          </div>

          {/* Care-Bridge Architectural Strip Filling Bottom Symmetry */}
          <div
            style={{
              background: '#FFFFFF',
              border: `1px solid ${STUDIO_THEME.borderStrong}`,
              borderRadius: 14,
              padding: '12px 16px',
              boxShadow: '0 8px 20px rgba(15, 23, 42, 0.05)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
              <HeartPulse size={20} color={STUDIO_THEME.clinicalBlue} />
              <div>
                <div style={{ fontSize: 14.5, fontWeight: 800, color: STUDIO_THEME.textPrimary }}>
                  13-Lang Triage
                </div>
                <div style={{ fontSize: 13, color: STUDIO_THEME.textMuted }}>Body Map + Veto</div>
              </div>
            </div>
            <ArrowRight size={16} color={STUDIO_THEME.borderStrong} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
              <Building2 size={20} color={STUDIO_THEME.emerald} />
              <div>
                <div style={{ fontSize: 14.5, fontWeight: 800, color: STUDIO_THEME.textPrimary }}>
                  Community Hub
                </div>
                <div style={{ fontSize: 13, color: STUDIO_THEME.textMuted }}>Swasthya Sathi + Costs</div>
              </div>
            </div>
            <ArrowRight size={16} color={STUDIO_THEME.borderStrong} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
              <ShieldAlert size={20} color={STUDIO_THEME.awsOrangeDark} />
              <div>
                <div style={{ fontSize: 14.5, fontWeight: 800, color: STUDIO_THEME.textPrimary }}>
                  115-BP Audited
                </div>
                <div style={{ fontSize: 13, color: STUDIO_THEME.textMuted }}>0 Critical · Live AWS</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Subtle UI ticks synced to timeline step pops */}
      {[2, 16, 30].map((fromFrame, idx) => (
        <Sequence key={`tick-${idx}`} from={fromFrame} durationInFrames={8}>
          <Audio src={staticFile(manifest.sfx.tick)} volume={0.14} />
        </Sequence>
      ))}
    </ActContainer>
  );
};
