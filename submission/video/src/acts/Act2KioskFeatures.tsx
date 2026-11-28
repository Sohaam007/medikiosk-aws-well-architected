import React from 'react';
import { Audio, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { TransitionSeries, linearTiming } from '@remotion/transitions';
import { slide } from '@remotion/transitions/slide';
import { wipe } from '@remotion/transitions/wipe';
import {
  Activity,
  Building2,
  HeartPulse,
  Languages,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import manifest from '../audioManifest.json';
import {
  ActContainer,
  CalloutBubble,
  ProgressStat,
  ScreenFrame,
  SectionTag,
} from '../components/StudioChrome';
import { SPRING_SNAPPY, STUDIO_THEME } from '../theme';

const SubHeader: React.FC<{
  sub: number;
  tag: string;
  title: string;
  tone: 'blue' | 'emerald' | 'orange';
}> = ({ sub, tag, title, tone }) => (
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
      <SectionTag label={tag} tone={tone} />
      <h2
        style={{
          margin: '5px 0 0 0',
          fontSize: 31,
          fontWeight: 900,
          letterSpacing: -0.7,
          color: STUDIO_THEME.textPrimary,
        }}
      >
        {title}
      </h2>
    </div>

    <div style={{ display: 'flex', gap: 8 }}>
      {['2A · Kiosk & Veto', '2B · Community Hub', '2C · CardioVision & Queue'].map((pill, i) => (
        <div
          key={pill}
          style={{
            padding: '6px 13px',
            borderRadius: 999,
            fontSize: 13,
            fontWeight: 800,
            background: i === sub ? STUDIO_THEME.awsNavy : '#FFFFFF',
            color: i === sub ? '#FFFFFF' : STUDIO_THEME.textMuted,
            border: `1px solid ${i === sub ? STUDIO_THEME.awsNavy : STUDIO_THEME.borderStrong}`,
          }}
        >
          {pill}
        </div>
      ))}
    </div>
  </div>
);

const SubScene2AKiosk: React.FC<{ subFrames: number }> = ({ subFrames }) => {
  const frame = useCurrentFrame();
  const vetoFrame = Math.floor(subFrames * 0.48);
  const showVeto = frame >= vetoFrame;

  return (
    <ActContainer>
      <SubHeader
        sub={0}
        tag="Sub-Scene 2A · Interactive Patient Kiosk (/kiosk)"
        title="Anatomical Body Map, AyushSathi AI & Clinical Safety Vetoes"
        tone="blue"
      />
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.42fr 0.82fr',
          gap: 18,
          flex: 1,
          minHeight: 0,
          alignItems: 'stretch',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
          <ScreenFrame
            fillHeight
            src={showVeto ? 'assets/live_kiosk_veto_modal.png' : 'assets/live_kiosk_bodymap_ai.png'}
            url={
              showVeto
                ? 'https://d1v58tddqe8107.cloudfront.net/kiosk · ACUTE_CARDIORESPIRATORY_RED_FLAG'
                : 'https://d1v58tddqe8107.cloudfront.net/kiosk · Step 4 Anatomical Body Map & AyushSahayak AI'
            }
            caption={
              showVeto
                ? 'Deterministic NEWS2 + Red-Flag Clinical Veto pauses forms & alerts emergency response immediately'
                : 'Full widescreen 2D/3D anatomy selector paired with bilingual AyushSahayak AI intake guidance'
            }
            badge={showVeto ? 'Safety Veto' : 'Live Kiosk'}
            badgeTone={showVeto ? 'danger' : 'emerald'}
          />
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 10,
              flexShrink: 0,
            }}
          >
            {[
              { k: 'LANGUAGES', v: '13 Indian' },
              { k: 'RED-FLAG RULE', v: 'Deterministic' },
              { k: 'KIOSK TOKEN', v: '1800s JWT' },
              { k: 'HANDOFF DB', v: 'PostgreSQL 16' },
            ].map((m) => (
              <div
                key={m.k}
                style={{
                  background: '#FFFFFF',
                  border: `1px solid ${STUDIO_THEME.borderLight}`,
                  borderRadius: 10,
                  padding: '8px 12px',
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 800, color: STUDIO_THEME.textMuted }}>
                  {m.k}
                </div>
                <div style={{ fontSize: 16.5, fontWeight: 900, color: STUDIO_THEME.textPrimary }}>
                  {m.v}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
          <CalloutBubble
            fillHeight
            tone="blue"
            delayFrames={4}
            icon={<Languages size={14} />}
            title="1-Tap Regional Anatomy"
            bullets={[
              {
                lead: 'Body Zones:',
                text: 'Patients tap Head, Chest, Abdomen, or Back without medical jargon.',
              },
              {
                lead: '13 Languages:',
                text: 'Full bilingual guidance paired with AyushSathi AI voice intake.',
              },
            ]}
            progress={{
              label: 'Multilingual UI + Offline PWA (sw.js)',
              pct: 100,
              valueText: '13 / 13 Languages',
              tone: 'blue',
            }}
          />
          <CalloutBubble
            fillHeight
            tone="danger"
            delayFrames={10}
            icon={<ShieldAlert size={14} />}
            title="Deterministic Safety Veto"
            bullets={[
              {
                lead: 'NEWS2 Gate:',
                text: 'Chest pain & breathlessness bypass queues via instant escalation.',
              },
              {
                lead: 'Zero Delay:',
                text: 'Bilingual EN/HI Emergency Alert pauses routine intake immediately.',
              },
            ]}
            progress={{
              label: 'ACUTE_CARDIORESPIRATORY_RED_FLAG',
              pct: 100,
              valueText: '100% Instant Block',
              tone: 'danger',
            }}
          />
          <CalloutBubble
            fillHeight
            tone="emerald"
            delayFrames={16}
            icon={<HeartPulse size={14} />}
            title="Portable Handoff Profile"
            bullets={[
              {
                lead: 'Live RDS Sync:',
                text: 'Structured IntakeSession records persist in Multi-AZ PostgreSQL 16.13.',
              },
              {
                lead: 'Zero Re-Entry:',
                text: 'Destination clinicians see ECG + symptom history upfront.',
              },
            ]}
            pills={[
              { label: 'Live AWS Sydney RDS', tone: 'emerald' },
              { label: 'rds.force_ssl = 1', tone: 'blue' },
            ]}
          />
          <CalloutBubble
            fillHeight
            tone="indigo"
            delayFrames={22}
            icon={<Lock size={14} />}
            title="Zero Browser API Keys"
            bullets={[
              {
                lead: 'Scoped JWTs:',
                text: '1800s kiosk tokens minted via POST /api/auth/kiosk-session.',
              },
              {
                lead: 'Secrets Mgr:',
                text: 'Keys stay server-side with rotating KMS CMKs in ap-southeast-2.',
              },
            ]}
            pills={[
              { label: 'Zero Frontend Keys', tone: 'indigo' },
              { label: '1800s Session TTL', tone: 'blue' },
            ]}
          />
        </div>
      </div>

      {/* Alert SFX synced to Emergency Alert safety veto reveal */}
      <Sequence from={vetoFrame} durationInFrames={20}>
        <Audio src={staticFile(manifest.sfx.alert)} volume={0.26} />
      </Sequence>
    </ActContainer>
  );
};

const SubScene2BCommunity: React.FC<{ subFrames: number }> = ({ subFrames }) => {
  const frame = useCurrentFrame();
  const showBrief = frame >= Math.floor(subFrames * 0.48);

  return (
    <ActContainer>
      <SubHeader
        sub={1}
        tag="Sub-Scene 2B · Origin Feature · /community"
        title="Verified Community Hospital Insights Hub (Anti-Bot · Swasthya Sathi)"
        tone="emerald"
      />
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.38fr 0.86fr',
          gap: 18,
          flex: 1,
          minHeight: 0,
          alignItems: 'stretch',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
          <ScreenFrame
            fillHeight
            src={showBrief ? 'assets/v3_community_brief_clean.png' : 'assets/v3_community_top_clean.png'}
            url="https://d1v58tddqe8107.cloudfront.net/community"
            caption={
              showBrief
                ? 'Verified Strengths, Family Watchouts & Peer-Vetted Reports (Caregiver-Bishnupur · 5/5 · Swasthya Sathi Honored)'
                : 'District-to-Kolkata Referral Comparator: Bankura Sammilani vs. Medical College Kolkata (+36m delta)'
            }
            badge="Live CloudFront"
            badgeTone="emerald"
          />
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 10,
              flexShrink: 0,
            }}
          >
            {[
              { k: 'HOSPITALS SEEDED', v: '8 WB Hubs' },
              { k: 'ANTI-BOT GUARD', v: 'Honeypot + Cooldown' },
              { k: 'PRIVACY SCRUB', v: 'Auto PII Redaction' },
              { k: 'AI BRIEF ROUTE', v: 'Gemini + Fallback' },
            ].map((m) => (
              <div
                key={m.k}
                style={{
                  background: '#FFFFFF',
                  border: `1px solid ${STUDIO_THEME.borderLight}`,
                  borderRadius: 10,
                  padding: '8px 12px',
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 800, color: STUDIO_THEME.textMuted }}>
                  {m.k}
                </div>
                <div style={{ fontSize: 16, fontWeight: 900, color: STUDIO_THEME.emerald }}>
                  {m.v}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
          <CalloutBubble
            fillHeight
            tone="emerald"
            delayFrames={4}
            icon={<Building2 size={14} />}
            title="District <-> Kolkata Comparator"
            bullets={[
              {
                lead: 'Corridor Delta:',
                text: 'Compares ICU & OPD wait delta (+36m) across 8 West Bengal hubs.',
              },
              {
                lead: 'Stabilize First:',
                text: 'Guides Bankura or Burdwan triage before Kolkata emergency transit.',
              },
            ]}
            progress={{
              label: 'Verified Hospital Trust Score',
              pct: 100,
              valueText: '5.0 / 5 (100%)',
              tone: 'emerald',
            }}
          />
          <CalloutBubble
            fillHeight
            tone="orange"
            delayFrames={10}
            icon={<ShieldCheck size={14} />}
            title="Anti-Bot & PII Moderation"
            bullets={[
              {
                lead: 'Honeypot Gate:',
                text: 'Prioritizes kiosk-verified visits while blocking automated bots.',
              },
              {
                lead: 'Privacy Scrub:',
                text: '24h cooldowns + phone, email, Aadhaar, PAN & ABHA redaction.',
              },
            ]}
            progress={{
              label: 'Anti-PII & Honeypot Guard · 24h Cooldown',
              pct: 100,
              valueText: '100% Active',
              tone: 'orange',
            }}
            pills={[
              { label: 'Honeypot Active', tone: 'orange' },
              { label: 'PII Scrubbed', tone: 'blue' },
            ]}
          />
          <CalloutBubble
            fillHeight
            tone="blue"
            delayFrames={16}
            icon={<Sparkles size={14} />}
            title="Live Gemini + Deterministic Fallback"
            bullets={[
              {
                lead: 'Secrets Injection:',
                text: 'POST /synthesize loads medikiosk/gemini-api-key via AWS Secrets Manager under a strict 15s timeout ceiling.',
              },
              {
                lead: 'Resilient Failover:',
                text: 'Returns HTTP 200 generated_by: "deterministic-fallback" on quota/timeout so families always see structured hospital pros/cons.',
              },
            ]}
            progress={{
              label: 'Synthesis Availability (Gemini -> Fallback)',
              pct: 100,
              valueText: '200 OK Resilient',
              tone: 'blue',
            }}
          />
          <CalloutBubble
            fillHeight
            tone="indigo"
            delayFrames={22}
            icon={<Activity size={14} />}
            title="Cashless Honesty Scores"
            bullets={[
              {
                lead: 'Pre-Auth Proof:',
                text: 'Surfaces whether Swasthya Sathi & PM-JAY desks honored cashless care.',
              },
              {
                lead: 'Billing Clarity:',
                text: 'Peer-vetted transparency prevents surprise out-of-pocket deposits.',
              },
            ]}
            progress={{
              label: 'Swasthya Sathi Cashless Honored',
              pct: 100,
              valueText: '100% Verified',
              tone: 'indigo',
            }}
          />
        </div>
      </div>
    </ActContainer>
  );
};

const SubScene2CScreening: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cards = [
    {
      src: 'assets/live_multidisease_radar.png',
      url: '/multidisease · POST /api/screening/cardiovascular',
      badge: 'Live API (Mock) + Local ML',
      title: 'Eight-Organ Risk Envelope & CardioVision™',
      kpis: [
        { k: 'Peak Organ', v: '58%' },
        { k: 'CAD Prob', v: '0.7099' },
      ],
      meter: { label: 'LAD Territory Risk: 0.6671', pct: 67, valueText: '67%', tone: 'indigo' as const },
      bullets: [
        {
          lead: 'Live ECS Mode:',
          text: 'AWS ECS runs CARDIOVISION_MODE=mock (cad_prob 0.7099, lad 0.6671).',
        },
        {
          lead: 'Optional XGBoost:',
          text: 'xgboost>=3.0 local assets (models/cardiovision/) power CAD mode=real.',
        },
        {
          lead: '8-Organ Envelope:',
          text: 'Calibrated organ adapters score 8 axes (non-diagnostic screening only).',
        },
      ],
      truthPill: 'ECS CARDIOVISION_MODE=mock + Optional XGBoost · Non-Diagnostic',
      pillTone: 'blue' as const,
    },
    {
      src: 'assets/live_heart_3d.png',
      url: '/heart-viewer · cardio_heart_lod1.glb (0.32 MB)',
      badge: 'WebGPU 3D + 2D',
      title: 'Real-Time Beating 3D Heart Telemetry',
      kpis: [
        { k: 'Default Asset', v: '0.32 MB' },
        { k: 'Vessels', v: '4 Nodes' },
      ],
      meter: {
        label: 'LOD1 GLB District Budget',
        pct: 100,
        valueText: '100% Optimal',
        tone: 'orange' as const,
      },
      bullets: [
        {
          lead: 'Fast Asset + 2D:',
          text: 'cardio_heart_lod1.glb (334 KB) paired with procedural 2D fallback.',
        },
        {
          lead: 'Coronary Focus:',
          text: 'Interactive LAD, LCX & RCA risk inspection + 72 BPM Lead II ECG.',
        },
        {
          lead: 'Zero PHI Egress:',
          text: 'Default offline rendering & zero-PHI-egress optional embeds.',
        },
      ],
      truthPill: 'Offline Procedural + 0.32 MB GLB · Zero Egress',
      pillTone: 'orange' as const,
    },
    {
      src: 'assets/live_queue.png',
      url: '/queue · GET /api/clinician/queue (PostgreSQL)',
      badge: 'Live Postgres',
      title: 'Clinician Priority Queue & Red-Flag Escalation',
      kpis: [
        { k: 'Live Session', v: '#2A619B' },
        { k: 'Triage SLA', v: 'Priority 1' },
      ],
      meter: {
        label: 'Red-Flag Queue Routing',
        pct: 84,
        valueText: '32 Intakes · 5 Alerts',
        tone: 'emerald' as const,
      },
      bullets: [
        {
          lead: 'Multi-AZ RDS:',
          text: 'Live PostgreSQL 16.13 persists IntakeSession #2A619B across AZs.',
        },
        {
          lead: 'Honest Mocks:',
          text: 'Labeled LOCAL DEMO synthetic fixtures & mock ABDM/PM-JAY seams.',
        },
        {
          lead: 'Zero Re-Entry:',
          text: 'Auto-prioritizes chest-pain red flags with zero paper repeat.',
        },
      ],
      truthPill: 'Live RDS (#2A619B) + Labeled Mock Seams',
      pillTone: 'emerald' as const,
    },
  ];

  const pillStyles = {
    blue: { bg: STUDIO_THEME.clinicalBlueSoft, fg: STUDIO_THEME.clinicalBlue, bd: '#BAE6FD' },
    orange: { bg: STUDIO_THEME.awsOrangeSoft, fg: STUDIO_THEME.awsOrangeDark, bd: '#FED7AA' },
    emerald: { bg: STUDIO_THEME.emeraldSoft, fg: STUDIO_THEME.emerald, bd: '#A7F3D0' },
  } as const;

  return (
    <ActContainer>
      <SubHeader
        sub={2}
        tag="Sub-Scene 2C · Screening, 3D Heart & Triage Queue"
        title="CardioVision™ SHAP Ensemble, 3D WebGPU Heart & Live PostgreSQL Queue"
        tone="orange"
      />
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 16,
          flex: 1,
          minHeight: 0,
          alignItems: 'stretch',
        }}
      >
        {cards.map((c, idx) => {
          const s = spring({
            frame: Math.max(0, frame - idx * 8),
            fps,
            config: SPRING_SNAPPY,
          });
          const accentColor =
            idx === 0
              ? STUDIO_THEME.clinicalBlue
              : idx === 1
                ? STUDIO_THEME.awsOrangeDark
                : STUDIO_THEME.emerald;
          const pStyle = pillStyles[c.pillTone];

          return (
            <div
              key={c.url}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                opacity: s,
                minHeight: 0,
              }}
            >
              <div style={{ flex: 0.94, minHeight: 0 }}>
                <ScreenFrame
                  fillHeight
                  src={c.src}
                  url={c.url}
                  badge={c.badge}
                  badgeTone={idx === 0 ? 'blue' : idx === 1 ? 'orange' : 'emerald'}
                />
              </div>
              <div
                style={{
                  background: '#FFFFFF',
                  border: `1px solid ${STUDIO_THEME.borderStrong}`,
                  borderTop: `4px solid ${accentColor}`,
                  borderRadius: 14,
                  padding: '13px 16px',
                  boxShadow: '0 8px 20px rgba(15, 23, 42, 0.05)',
                  flex: 1.14,
                  minHeight: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-start',
                  gap: 10,
                }}
              >
                <div style={{ fontSize: 19, fontWeight: 900, color: STUDIO_THEME.textPrimary, lineHeight: 1.18 }}>
                  {c.title}
                </div>

                {/* 2-Column Mini-KPI Strip */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {c.kpis.map((kpi) => (
                    <div
                      key={kpi.k}
                      style={{
                        background: STUDIO_THEME.bgSubtle,
                        border: `1px solid ${STUDIO_THEME.borderLight}`,
                        borderRadius: 10,
                        padding: '6px 11px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'baseline',
                        gap: 6,
                      }}
                    >
                      <span style={{ fontSize: 12.5, fontWeight: 800, color: STUDIO_THEME.textMuted }}>
                        {kpi.k}
                      </span>
                      <span style={{ fontSize: 17, fontWeight: 900, color: accentColor }}>
                        {kpi.v}
                      </span>
                    </div>
                  ))}
                </div>

                <ProgressStat
                  label={c.meter.label}
                  pct={c.meter.pct}
                  valueText={c.meter.valueText}
                  tone={c.meter.tone}
                  delayFrames={idx * 6 + 4}
                />

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {c.bullets.map((b, bi) => (
                    <div
                      key={bi}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 8,
                        fontSize: 15.2,
                        color: STUDIO_THEME.textSecondary,
                        lineHeight: 1.38,
                        fontWeight: 500,
                      }}
                    >
                      <span
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: '50%',
                          background: accentColor,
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

                <div style={{ marginTop: 'auto', paddingTop: 4 }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      fontSize: 13,
                      fontWeight: 800,
                      padding: '5px 12px',
                      borderRadius: 999,
                      background: pStyle.bg,
                      color: pStyle.fg,
                      border: `1px solid ${pStyle.bd}`,
                    }}
                  >
                    {c.truthPill}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </ActContainer>
  );
};

export const Act2KioskFeatures: React.FC<{ actFrames: number }> = ({ actFrames }) => {
  const t = 14;
  const s0 = Math.round(actFrames * 0.34) + 10;
  const s1 = Math.round(actFrames * 0.34) + 10;
  const s2 = actFrames - s0 - s1 + 2 * t;
  const timing = linearTiming({ durationInFrames: t });

  return (
    <>
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={s0}>
          <SubScene2AKiosk subFrames={s0} />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: 'from-right' })}
          timing={timing}
        />

        <TransitionSeries.Sequence durationInFrames={s1}>
          <SubScene2BCommunity subFrames={s1} />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={wipe({ direction: 'from-left' })}
          timing={timing}
        />

        <TransitionSeries.Sequence durationInFrames={s2}>
          <SubScene2CScreening />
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
