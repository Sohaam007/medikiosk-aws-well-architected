import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { CheckCircle2, Globe } from 'lucide-react';
import { SPRING_SNAPPY, STUDIO_THEME } from '../theme';

export const ACT_NAV_ITEMS = [
  { id: 'act0_welcome', short: 'Welcome' },
  { id: 'act1_story', short: '1. Origin' },
  { id: 'act2_kiosk', short: '2. Kiosk & Hub' },
  { id: 'act3_aws_baseline', short: '3. Audit 2.0' },
  { id: 'act4_hardening', short: '4. Hardening' },
  { id: 'act5_delta_finops', short: '5. Score & FinOps' },
  { id: 'act6_live_close', short: '6. Live Proof' },
] as const;

export const ActContainer: React.FC<{
  children: React.ReactNode;
  background?: string;
}> = ({ children, background = STUDIO_THEME.bgCanvas }) => {
  return (
    <AbsoluteFill
      style={{
        background,
        color: STUDIO_THEME.textPrimary,
        fontFamily: STUDIO_THEME.fontSans,
        // Bottom 74px stays unobstructed above HTML5/YouTube control bars; zero clipped text
        padding: '66px 38px 74px 38px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        overflow: 'hidden',
      }}
    >
      {/* Clean Subtle Studio Dot Matrix */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'radial-gradient(#CBD5E1 1px, transparent 1px), radial-gradient(#E2E8F0 1px, transparent 1px)',
          backgroundSize: '36px 36px',
          backgroundPosition: '0 0, 18px 18px',
          opacity: 0.42,
          pointerEvents: 'none',
        }}
      />
      {/* Top-Right Warm Accent Wash & Bottom-Left Cool Clinical Wash */}
      <div
        style={{
          position: 'absolute',
          top: -160,
          right: -120,
          width: 560,
          height: 560,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255,153,0,0.08) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: -180,
          left: -140,
          width: 620,
          height: 620,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(2,132,199,0.08) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};

export const ChromeOverlay: React.FC<{
  activeIndex: number;
  totalDurationSec: number;
  actSubtitle: string;
}> = ({ activeIndex, totalDurationSec, actSubtitle }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const currentSec = frame / fps;
  const pct = Math.min(100, Math.max(0, (frame / Math.max(1, durationInFrames - 1)) * 100));

  const formatSec = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = Math.floor(s % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 50 }}>
      {/* Top Daylight Glass Navigation & Progress Header (No bottom text colliding with players) */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 56,
          background: 'rgba(255, 255, 255, 0.96)',
          borderBottom: `1px solid ${STUDIO_THEME.borderLight}`,
          boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)',
          padding: '0 32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontFamily: STUDIO_THEME.fontSans,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              background: STUDIO_THEME.awsNavy,
              color: STUDIO_THEME.awsOrange,
              fontWeight: 900,
              fontSize: 15,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              letterSpacing: -0.5,
            }}
          >
            M+
          </div>
          <div>
            <div
              style={{
                fontSize: 13.5,
                fontWeight: 800,
                color: STUDIO_THEME.textPrimary,
                letterSpacing: -0.3,
              }}
            >
              MediKiosk 2.0{' '}
              <span style={{ color: STUDIO_THEME.awsOrangeDark, marginLeft: 4 }}>
                · {actSubtitle}
              </span>
            </div>
            <div
              style={{
                fontSize: 10.5,
                fontWeight: 600,
                color: STUDIO_THEME.textMuted,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Globe size={11} color={STUDIO_THEME.clinicalBlue} />
              <span style={{ fontFamily: STUDIO_THEME.fontMono, color: STUDIO_THEME.clinicalBlue }}>
                d1v58tddqe8107.cloudfront.net
              </span>
              <span>· ap-southeast-2</span>
            </div>
          </div>
        </div>

        {/* 7-Act Stepper */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          {ACT_NAV_ITEMS.map((item, idx) => {
            const isActive = idx === activeIndex;
            const isPast = idx < activeIndex;
            return (
              <div
                key={item.id}
                style={{
                  padding: '4px 10px',
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: isActive ? 800 : 600,
                  background: isActive
                    ? STUDIO_THEME.awsNavy
                    : isPast
                      ? STUDIO_THEME.emeraldSoft
                      : STUDIO_THEME.bgSubtle,
                  color: isActive
                    ? '#FFFFFF'
                    : isPast
                      ? STUDIO_THEME.emerald
                      : STUDIO_THEME.textMuted,
                  border: `1px solid ${
                    isActive
                      ? STUDIO_THEME.awsNavy
                      : isPast
                        ? '#A7F3D0'
                        : STUDIO_THEME.borderLight
                  }`,
                }}
              >
                {item.short}
              </div>
            );
          })}
        </div>

        {/* Runtime Pill */}
        <div
          style={{
            fontFamily: STUDIO_THEME.fontMono,
            fontSize: 12,
            fontWeight: 800,
            color: STUDIO_THEME.textPrimary,
            background: STUDIO_THEME.bgSubtle,
            border: `1px solid ${STUDIO_THEME.borderLight}`,
            padding: '5px 11px',
            borderRadius: 8,
          }}
        >
          {formatSec(currentSec)} / {formatSec(totalDurationSec)}
        </div>
      </div>

      {/* Slim top-edge progress line */}
      <div
        style={{
          position: 'absolute',
          top: 54,
          left: 0,
          right: 0,
          height: 3,
          background: STUDIO_THEME.borderLight,
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${pct}%`,
            background: `linear-gradient(90deg, ${STUDIO_THEME.clinicalBlue}, ${STUDIO_THEME.awsOrange})`,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

export const SectionTag: React.FC<{
  label: string;
  tone?: 'orange' | 'blue' | 'emerald' | 'danger' | 'indigo' | 'navy';
}> = ({ label, tone = 'blue' }) => {
  const palette: Record<string, { bg: string; fg: string; bd: string }> = {
    orange: { bg: STUDIO_THEME.awsOrangeSoft, fg: STUDIO_THEME.awsOrangeDark, bd: '#FED7AA' },
    blue: { bg: STUDIO_THEME.clinicalBlueSoft, fg: STUDIO_THEME.clinicalBlue, bd: '#BAE6FD' },
    emerald: { bg: STUDIO_THEME.emeraldSoft, fg: STUDIO_THEME.emerald, bd: '#A7F3D0' },
    danger: { bg: STUDIO_THEME.dangerSoft, fg: STUDIO_THEME.danger, bd: '#FECACA' },
    indigo: { bg: STUDIO_THEME.indigoSoft, fg: STUDIO_THEME.indigo, bd: '#C7D2FE' },
    navy: { bg: '#E2E8F0', fg: STUDIO_THEME.awsNavy, bd: '#CBD5E1' },
  };
  const c = palette[tone] || palette.blue;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '4px 11px',
        borderRadius: 999,
        background: c.bg,
        color: c.fg,
        border: `1px solid ${c.bd}`,
        fontSize: 11.5,
        fontWeight: 800,
        letterSpacing: 0.45,
        textTransform: 'uppercase',
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </span>
  );
};

export const Badge = SectionTag;

export const MetricCard: React.FC<{
  label: string;
  value: string;
  sub?: string;
  tone?: 'orange' | 'blue' | 'emerald' | 'danger' | 'navy' | 'indigo';
  delayFrames?: number;
  valueSize?: number;
}> = ({ label, value, sub, tone = 'blue', delayFrames = 0, valueSize = 33 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: Math.max(0, frame - delayFrames), fps, config: SPRING_SNAPPY });
  const acc: Record<string, string> = {
    orange: STUDIO_THEME.awsOrangeDark,
    blue: STUDIO_THEME.clinicalBlue,
    emerald: STUDIO_THEME.emerald,
    danger: STUDIO_THEME.danger,
    navy: STUDIO_THEME.awsNavy,
    indigo: STUDIO_THEME.indigo,
  };

  return (
    <div
      style={{
        background: STUDIO_THEME.bgSurface,
        border: `1px solid ${STUDIO_THEME.borderLight}`,
        borderTop: `4px solid ${acc[tone]}`,
        borderRadius: 14,
        padding: '12px 15px',
        boxShadow: '0 8px 22px rgba(15, 23, 42, 0.05)',
        opacity: enter,
        transform: `translateY(${interpolate(enter, [0, 1], [14, 0])}px) scale(${interpolate(enter, [0, 1], [0.97, 1])})`,
      }}
    >
      <div
        style={{
          fontSize: 13,
          fontWeight: 800,
          color: STUDIO_THEME.textMuted,
          textTransform: 'uppercase',
          letterSpacing: 0.45,
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: valueSize,
          fontWeight: 900,
          color: acc[tone],
          letterSpacing: -0.6,
          marginTop: 2,
          lineHeight: 1.12,
        }}
      >
        {value}
      </div>
      {sub && (
        <div
          style={{
            fontSize: 13.5,
            fontWeight: 600,
            color: STUDIO_THEME.textSecondary,
            marginTop: 3,
          }}
        >
          {sub}
        </div>
      )}
    </div>
  );
};

export const CodeWindow: React.FC<{
  title: string;
  lines: ReadonlyArray<{ text: string; tone?: 'normal' | 'add' | 'del' | 'warn' | 'accent' | 'ok' }>;
  badge?: string;
  compact?: boolean;
  startDelay?: number;
  lineStagger?: number;
  fillHeight?: boolean;
}> = ({
  title,
  lines,
  badge,
  compact = false,
  startDelay = 0,
  lineStagger = 3,
  fillHeight = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const colors: Record<string, string> = {
    normal: '#E2E8F0',
    add: '#34D399',
    del: '#FB7185',
    warn: '#FBBF24',
    accent: '#38BDF8',
    ok: '#4ADE80',
  };

  return (
    <div
      style={{
        background: STUDIO_THEME.obsidian,
        border: `1px solid ${STUDIO_THEME.obsidianBorder}`,
        borderRadius: 14,
        overflow: 'hidden',
        boxShadow: '0 14px 34px rgba(15, 23, 42, 0.16)',
        display: 'flex',
        flexDirection: 'column',
        ...(fillHeight ? { flex: 1, minHeight: 0 } : {}),
      }}
    >
      <div
        style={{
          background: STUDIO_THEME.obsidianPanel,
          borderBottom: `1px solid ${STUDIO_THEME.obsidianBorder}`,
          padding: '8px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
          <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#EF4444' }} />
          <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#F59E0B' }} />
          <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#10B981' }} />
          <span
            style={{
              marginLeft: 6,
              fontFamily: STUDIO_THEME.fontMono,
              fontSize: 12,
              fontWeight: 700,
              color: '#CBD5E1',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {title}
          </span>
        </div>
        {badge && (
          <span
            style={{
              fontFamily: STUDIO_THEME.fontMono,
              fontSize: 11,
              fontWeight: 700,
              color: STUDIO_THEME.awsOrange,
              background: 'rgba(255, 153, 0, 0.14)',
              border: '1px solid rgba(255, 153, 0, 0.35)',
              padding: '2px 9px',
              borderRadius: 999,
              flexShrink: 0,
            }}
          >
            {badge}
          </span>
        )}
      </div>
      <div
        style={{
          padding: compact ? '12px 15px' : '14px 18px',
          fontFamily: STUDIO_THEME.fontMono,
          fontSize: compact ? 13.8 : 14.4,
          lineHeight: compact ? 1.44 : 1.52,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-start',
          gap: 7,
        }}
      >
        {lines.map((line, i) => {
          const lineSpring = spring({
            frame: Math.max(0, frame - (startDelay + i * lineStagger)),
            fps,
            config: { damping: 20, stiffness: 180 },
          });
          return (
            <div
              key={i}
              style={{
                color: colors[line.tone || 'normal'],
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                opacity: lineSpring,
                transform: `translateX(${interpolate(lineSpring, [0, 1], [8, 0])}px)`,
              }}
            >
              {line.text}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ScreenFrame: React.FC<{
  src: string;
  caption?: string;
  url?: string;
  badge?: string;
  badgeTone?: 'orange' | 'blue' | 'emerald' | 'danger' | 'indigo' | 'navy';
  aspectRatio?: string;
  kenBurns?: boolean;
  imgScale?: number;
  delayFrames?: number;
  fillHeight?: boolean;
  children?: React.ReactNode;
}> = ({
  src,
  caption,
  url,
  badge,
  badgeTone = 'emerald',
  aspectRatio = '1440 / 820',
  kenBurns = true,
  imgScale = 1.0,
  delayFrames = 0,
  fillHeight = false,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const enter = spring({ frame: Math.max(0, frame - delayFrames), fps, config: SPRING_SNAPPY });
  const zoom = kenBurns
    ? interpolate(frame, [0, Math.max(30, durationInFrames)], [1.0, 1.028], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 1.0;

  return (
    <div
      style={{
        background: STUDIO_THEME.bgSurface,
        border: `1px solid ${STUDIO_THEME.borderStrong}`,
        borderRadius: 16,
        overflow: 'hidden',
        boxShadow: '0 14px 36px rgba(15, 23, 42, 0.10)',
        display: 'flex',
        flexDirection: 'column',
        opacity: enter,
        transform: `translateY(${interpolate(enter, [0, 1], [14, 0])}px) scale(${interpolate(enter, [0, 1], [0.985, 1])})`,
        ...(fillHeight ? { height: '100%' } : {}),
      }}
    >
      {/* Clean Chrome Top Bar */}
      <div
        style={{
          background: STUDIO_THEME.bgSubtle,
          borderBottom: `1px solid ${STUDIO_THEME.borderLight}`,
          padding: '7px 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#EF4444' }} />
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#F59E0B' }} />
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10B981' }} />
          <span
            style={{
              marginLeft: 4,
              fontFamily: STUDIO_THEME.fontMono,
              fontSize: 12,
              fontWeight: 700,
              color: STUDIO_THEME.textSecondary,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {url || caption}
          </span>
        </div>
        {badge && <SectionTag label={badge} tone={badgeTone} />}
      </div>

      {/* Exact Aspect-Matched Un-Cropped Container (objectFit: 'contain' = ZERO sliced letters) */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          background: '#F8FAFC',
          overflow: 'hidden',
          ...(fillHeight ? { flex: 1, minHeight: 0 } : { aspectRatio }),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Img
          src={staticFile(src)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            objectPosition: 'center center',
            transform: `scale(${zoom * imgScale})`,
            transformOrigin: 'center center',
            display: 'block',
          }}
        />
        {children}
      </div>

      {caption && url && (
        <div
          style={{
            background: '#FFFFFF',
            borderTop: `1px solid ${STUDIO_THEME.borderLight}`,
            padding: '8px 14px',
            fontSize: 13.5,
            fontWeight: 700,
            color: STUDIO_THEME.textSecondary,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flexShrink: 0,
          }}
        >
          <CheckCircle2 size={15} color={STUDIO_THEME.emerald} />
          <span>{caption}</span>
        </div>
      )}
    </div>
  );
};

export type ProgressTone = 'orange' | 'blue' | 'emerald' | 'danger' | 'indigo';

const TONE_BG: Record<ProgressTone, string> = {
  orange: STUDIO_THEME.awsOrangeSoft,
  blue: STUDIO_THEME.clinicalBlueSoft,
  emerald: STUDIO_THEME.emeraldSoft,
  danger: STUDIO_THEME.dangerSoft,
  indigo: STUDIO_THEME.indigoSoft,
};

const TONE_FG: Record<ProgressTone, string> = {
  orange: STUDIO_THEME.awsOrangeDark,
  blue: STUDIO_THEME.clinicalBlue,
  emerald: STUDIO_THEME.emerald,
  danger: STUDIO_THEME.danger,
  indigo: STUDIO_THEME.indigo,
};

export type CalloutBullet = { lead: string; text: string } | string;

export const ProgressStat: React.FC<{
  label: string;
  pct: number;
  valueText?: string;
  tone?: ProgressTone;
  delayFrames?: number;
}> = ({ label, pct, valueText, tone = 'emerald', delayFrames = 4 }) => {
  const frame = useCurrentFrame();
  const clamped = Math.max(0, Math.min(100, pct));
  const widthPct = interpolate(frame, [delayFrames, delayFrames + 28], [0, clamped], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fg = TONE_FG[tone];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 13.5, fontWeight: 800, color: STUDIO_THEME.textSecondary }}>
          {label}
        </span>
        <span
          style={{
            fontFamily: STUDIO_THEME.fontMono,
            fontSize: 13.5,
            fontWeight: 800,
            color: fg,
          }}
        >
          {valueText ?? `${Math.round(clamped)}%`}
        </span>
      </div>
      <div
        style={{
          height: 9,
          borderRadius: 999,
          background: STUDIO_THEME.bgSubtle,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${widthPct}%`,
            background: fg,
            borderRadius: 999,
          }}
        />
      </div>
    </div>
  );
};

export const CalloutBubble: React.FC<{
  title: string;
  body?: string;
  bullets?: ReadonlyArray<CalloutBullet>;
  pills?: ReadonlyArray<{ label: string; tone?: ProgressTone }>;
  progress?: {
    label: string;
    pct: number;
    valueText?: string;
    tone?: ProgressTone;
  };
  tone?: ProgressTone;
  delayFrames?: number;
  icon?: React.ReactNode;
  fillHeight?: boolean;
}> = ({
  title,
  body,
  bullets,
  pills,
  progress,
  tone = 'blue',
  delayFrames = 0,
  icon,
  fillHeight = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: Math.max(0, frame - delayFrames), fps, config: SPRING_SNAPPY });
  const fg = TONE_FG[tone];
  const bg = TONE_BG[tone];

  return (
    <div
      style={{
        background: '#FFFFFF',
        border: `1px solid ${STUDIO_THEME.borderLight}`,
        borderLeft: `5px solid ${fg}`,
        borderRadius: 14,
        padding: '12px 16px',
        boxShadow: '0 6px 18px rgba(15, 23, 42, 0.05)',
        opacity: enter,
        transform: `translateX(${interpolate(enter, [0, 1], [14, 0])}px)`,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-start',
        gap: 9,
        ...(fillHeight ? { flex: 1, minHeight: 0 } : {}),
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            background: bg,
            color: fg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {icon || (
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: fg,
              }}
            />
          )}
        </div>
        <span style={{ fontSize: 17.5, fontWeight: 800, color: STUDIO_THEME.textPrimary, lineHeight: 1.2 }}>
          {title}
        </span>
      </div>

      {body && (
        <div
          style={{
            fontSize: 15,
            color: STUDIO_THEME.textSecondary,
            lineHeight: 1.44,
            fontWeight: 500,
          }}
        >
          {body}
        </div>
      )}

      {bullets && bullets.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {bullets.map((item, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 8,
                fontSize: 15,
                lineHeight: 1.4,
                fontWeight: 500,
                color: STUDIO_THEME.textSecondary,
              }}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: fg,
                  marginTop: 7,
                  flexShrink: 0,
                }}
              />
              <span>
                {typeof item === 'string' ? (
                  item
                ) : (
                  <>
                    <strong style={{ color: STUDIO_THEME.textPrimary, fontWeight: 800 }}>
                      {item.lead}
                    </strong>{' '}
                    {item.text}
                  </>
                )}
              </span>
            </div>
          ))}
        </div>
      )}

      {(progress || (pills && pills.length > 0)) && (
        <div
          style={{
            marginTop: 'auto',
            paddingTop: 6,
            display: 'flex',
            flexDirection: 'column',
            gap: 7,
          }}
        >
          {progress && (
            <ProgressStat
              label={progress.label}
              pct={progress.pct}
              valueText={progress.valueText}
              tone={progress.tone ?? tone}
              delayFrames={delayFrames + 4}
            />
          )}

          {pills && pills.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
              {pills.map((p, idx) => {
                const pt = p.tone ?? tone;
                return (
                  <span
                    key={idx}
                    style={{
                      fontSize: 12.5,
                      fontWeight: 800,
                      padding: '4px 10px',
                      borderRadius: 999,
                      background: TONE_BG[pt],
                      color: TONE_FG[pt],
                    }}
                  >
                    {p.label}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
