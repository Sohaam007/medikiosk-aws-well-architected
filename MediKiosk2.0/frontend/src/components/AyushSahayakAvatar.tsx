import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';

export type AvatarState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'alert';

export interface AyushSahayakAvatarProps {
  state: AvatarState;
  message?: string;
  suggestions?: string[];
  onSuggestionClick?: (suggestion: string) => void;
  onReadOutToggle?: () => void;
  isMuted?: boolean;
  /** Render only the animated clinical avatar emblem (for drawer & kiosk headers) */
  compact?: boolean;
  /** Visual dimension preset */
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AyushSahayakAvatarProps['size']>, string> = {
  xs: 'w-10 h-10',
  sm: 'w-12 h-12',
  md: 'w-20 h-20',
  lg: 'w-28 h-28',
};

const STATE_META: Record<
  AvatarState,
  {
    label: string;
    ringColor: string;
    accentColor: string;
    badgeCls: string;
  }
> = {
  idle: {
    label: 'Ready',
    ringColor: '#0EA5E9',
    accentColor: '#10B981',
    badgeCls: 'bg-slate-100 text-[#0A0D14] border-slate-300',
  },
  listening: {
    label: 'Listening',
    ringColor: '#0284C7',
    accentColor: '#38BDF8',
    badgeCls: 'bg-sky-50 text-sky-900 border-sky-300',
  },
  thinking: {
    label: 'Analyzing',
    ringColor: '#6366F1',
    accentColor: '#0EA5E9',
    badgeCls: 'bg-indigo-50 text-indigo-900 border-indigo-300',
  },
  speaking: {
    label: 'Speaking',
    ringColor: '#10B981',
    accentColor: '#059669',
    badgeCls: 'bg-emerald-50 text-emerald-900 border-emerald-300',
  },
  alert: {
    label: 'Priority Alert',
    ringColor: '#DC2626',
    accentColor: '#F59E0B',
    badgeCls: 'bg-red-50 text-red-900 border-red-300',
  },
};

export const AyushSahayakAvatar: React.FC<AyushSahayakAvatarProps> = ({
  state,
  message,
  suggestions = ['Tell about pain', 'Scan prescription', 'Check PM-JAY'],
  onSuggestionClick,
  onReadOutToggle,
  isMuted = false,
  compact = false,
  size,
  className = '',
}) => {
  const resolvedSize = size ?? (compact ? 'sm' : 'lg');
  const meta = STATE_META[state];

  const emblem = (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${SIZE_CLASSES[resolvedSize]} ${className}`}
      role="img"
      aria-label={`AyushSathi clinical companion avatar (${meta.label})`}
    >
      <style>{`
        @keyframes mkAvatarBreathe {
          0%, 100% { transform: scale(0.95); opacity: 0.35; }
          50% { transform: scale(1.06); opacity: 0.7; }
        }
        @keyframes mkAvatarWave {
          0% { transform: scale(0.75); opacity: 0.8; }
          100% { transform: scale(1.25); opacity: 0; }
        }
        @keyframes mkAvatarOrbit {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes mkAvatarEq {
          0%, 100% { transform: scaleY(0.35); }
          50% { transform: scaleY(1); }
        }
        @keyframes mkAvatarBlink {
          0%, 92%, 100% { transform: scaleY(1); }
          96% { transform: scaleY(0.15); }
        }
        @keyframes mkAvatarAlertPulse {
          0% { transform: scale(0.8); opacity: 0.9; }
          70% { transform: scale(1.22); opacity: 0; }
          100% { transform: scale(1.22); opacity: 0; }
        }
        .mk-av-breathe { animation: mkAvatarBreathe 3.2s ease-in-out infinite; transform-origin: 50px 50px; }
        .mk-av-wave-1 { animation: mkAvatarWave 1.6s cubic-bezier(0.16, 1, 0.3, 1) infinite; transform-origin: 50px 50px; }
        .mk-av-wave-2 { animation: mkAvatarWave 1.6s cubic-bezier(0.16, 1, 0.3, 1) 0.55s infinite; transform-origin: 50px 50px; }
        .mk-av-orbit { animation: mkAvatarOrbit 2.4s linear infinite; transform-origin: 50px 50px; }
        .mk-av-eq-1 { animation: mkAvatarEq 0.72s ease-in-out infinite; transform-origin: center bottom; }
        .mk-av-eq-2 { animation: mkAvatarEq 0.64s ease-in-out 0.14s infinite; transform-origin: center bottom; }
        .mk-av-eq-3 { animation: mkAvatarEq 0.58s ease-in-out 0.28s infinite; transform-origin: center bottom; }
        .mk-av-eq-4 { animation: mkAvatarEq 0.68s ease-in-out 0.4s infinite; transform-origin: center bottom; }
        .mk-av-eq-5 { animation: mkAvatarEq 0.74s ease-in-out 0.2s infinite; transform-origin: center bottom; }
        .mk-av-blink { animation: mkAvatarBlink 4.6s ease-in-out infinite; transform-origin: 50px 44px; }
        .mk-av-alert-1 { animation: mkAvatarAlertPulse 1.2s ease-out infinite; transform-origin: 50px 50px; }
        .mk-av-alert-2 { animation: mkAvatarAlertPulse 1.2s ease-out 0.45s infinite; transform-origin: 50px 50px; }
        @media (prefers-reduced-motion: reduce) {
          .mk-av-breathe, .mk-av-wave-1, .mk-av-wave-2, .mk-av-orbit,
          .mk-av-eq-1, .mk-av-eq-2, .mk-av-eq-3, .mk-av-eq-4, .mk-av-eq-5,
          .mk-av-blink, .mk-av-alert-1, .mk-av-alert-2 {
            animation: none !important;
          }
        }
      `}</style>

      <svg
        viewBox="0 0 100 100"
        className="w-full h-full overflow-visible select-none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="mkAvatarCoreGrad" cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="65%" stopColor="#0A0D14" />
            <stop offset="100%" stopColor="#020617" />
          </radialGradient>
          <linearGradient id="mkAvatarRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={meta.ringColor} />
            <stop offset="100%" stopColor={meta.accentColor} />
          </linearGradient>
        </defs>

        {/* Idle subtle breathing aura */}
        {state === 'idle' && (
          <circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke="#0EA5E9"
            strokeWidth="2"
            strokeOpacity="0.45"
            className="mk-av-breathe"
          />
        )}

        {/* Listening concentric expanding voice waves */}
        {state === 'listening' && (
          <>
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="#0284C7"
              strokeWidth="2.5"
              className="mk-av-wave-1"
            />
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2"
              className="mk-av-wave-2"
            />
          </>
        )}

        {/* Alert emergency pulse rings */}
        {state === 'alert' && (
          <>
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="#DC2626"
              strokeWidth="3"
              className="mk-av-alert-1"
            />
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="#F59E0B"
              strokeWidth="2"
              className="mk-av-alert-2"
            />
          </>
        )}

        {/* Crisp white clinical halo ring */}
        <circle
          cx="50"
          cy="50"
          r="39"
          fill="#FFFFFF"
          stroke="url(#mkAvatarRingGrad)"
          strokeWidth="3"
        />

        {/* Obsidian inner medallion */}
        <circle cx="50" cy="50" r="33" fill="url(#mkAvatarCoreGrad)" />

        {/* Thinking orbiting diagnostic nodes */}
        {state === 'thinking' && (
          <g className="mk-av-orbit">
            <circle
              cx="50"
              cy="50"
              r="43"
              fill="none"
              stroke="#6366F1"
              strokeWidth="1.5"
              strokeDasharray="6 8"
              strokeOpacity="0.65"
            />
            <circle cx="50" cy="7" r="4.2" fill="#0EA5E9" stroke="#FFFFFF" strokeWidth="1.5" />
            <circle cx="87" cy="71" r="3.6" fill="#10B981" stroke="#FFFFFF" strokeWidth="1.5" />
            <circle cx="13" cy="71" r="3.6" fill="#6366F1" stroke="#FFFFFF" strokeWidth="1.5" />
          </g>
        )}

        {/* Clinical companion face / waveform interior */}
        {state === 'speaking' ? (
          /* 5-bar animated voice equalizer */
          <g>
            <rect x="31" y="42" width="5" height="20" rx="2.5" fill="#38BDF8" className="mk-av-eq-1" />
            <rect x="39" y="34" width="5" height="28" rx="2.5" fill="#10B981" className="mk-av-eq-2" />
            <rect x="47.5" y="29" width="5" height="33" rx="2.5" fill="#FFFFFF" className="mk-av-eq-3" />
            <rect x="56" y="34" width="5" height="28" rx="2.5" fill="#10B981" className="mk-av-eq-4" />
            <rect x="64" y="42" width="5" height="20" rx="2.5" fill="#38BDF8" className="mk-av-eq-5" />
          </g>
        ) : state === 'alert' ? (
          /* Emergency beacon cross + pulse */
          <g>
            <path
              d="M50 31 L67 61 L33 61 Z"
              fill="none"
              stroke="#FCA5A5"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <line x1="50" y1="41" x2="50" y2="51" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="50" cy="56" r="2.1" fill="#FFFFFF" />
          </g>
        ) : (
          /* Calm clinical companion eyes + medical telemetry smile */
          <g>
            {/* Subtle top medical cross pip */}
            <path d="M50 23 V29 M47 26 H53" stroke={meta.accentColor} strokeWidth="2" strokeLinecap="round" />
            {/* Expressive companion eyes */}
            <g className="mk-av-blink">
              <circle
                cx="39"
                cy="45"
                r="3.8"
                fill={state === 'listening' ? '#38BDF8' : '#FFFFFF'}
              />
              <circle
                cx="61"
                cy="45"
                r="3.8"
                fill={state === 'listening' ? '#38BDF8' : '#FFFFFF'}
              />
            </g>
            {/* Smile / ECG wave mouth */}
            {state === 'listening' ? (
              <path
                d="M36 58 Q43 52 50 58 T64 58"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            ) : state === 'thinking' ? (
              <g>
                <circle cx="42" cy="58" r="2.2" fill="#A5B4FC" />
                <circle cx="50" cy="58" r="2.2" fill="#38BDF8" />
                <circle cx="58" cy="58" r="2.2" fill="#10B981" />
              </g>
            ) : (
              <path
                d="M38 56 Q50 64 62 56"
                fill="none"
                stroke="#10B981"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            )}
          </g>
        )}
      </svg>
    </div>
  );

  if (compact) {
    return emblem;
  }

  return (
    <div
      className={`flex flex-col items-center p-6 bg-white rounded-3xl border-2 border-slate-200 shadow-sm w-full max-w-md mx-auto text-[#0A0D14] ${className}`}
    >
      <div className="relative mb-4 flex flex-col items-center">
        {emblem}
        <span
          className={`mt-2.5 inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider border ${meta.badgeCls}`}
        >
          <span
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: meta.ringColor }}
          />
          <span>AyushSathi · {meta.label}</span>
        </span>
        {onReadOutToggle && (
          <button
            type="button"
            onClick={onReadOutToggle}
            className="absolute -bottom-1 -right-10 p-2.5 bg-white text-[#0A0D14] border-2 border-slate-200 rounded-full shadow-sm hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A0D14] min-w-[48px] min-h-[48px] flex items-center justify-center cursor-pointer transition"
            aria-label={isMuted ? 'Unmute voice readout' : 'Mute voice readout'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-slate-600" /> : <Volume2 className="w-4 h-4 text-[#0A0D14]" />}
          </button>
        )}
      </div>

      {message && (
        <div className="relative bg-slate-50 border border-slate-200 text-[#0A0D14] p-4 rounded-2xl mb-5 text-center text-sm sm:text-base font-semibold w-full">
          <p className="m-0 leading-relaxed">{message}</p>
        </div>
      )}

      {suggestions.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2.5 w-full">
          {suggestions.map((suggestion, index) => (
            <button
              key={`${suggestion}-${index}`}
              type="button"
              onClick={() => onSuggestionClick?.(suggestion)}
              className="px-4 py-2.5 bg-white hover:bg-[#0A0D14] hover:text-white text-[#0A0D14] border-2 border-slate-300 hover:border-[#0A0D14] rounded-full text-xs sm:text-sm font-bold transition-colors min-h-[48px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A0D14] cursor-pointer"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
