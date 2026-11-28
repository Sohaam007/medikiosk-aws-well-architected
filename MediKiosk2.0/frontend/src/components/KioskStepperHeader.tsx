import React from 'react';
import {
  Activity,
  Check,
  Clock,
  FileText,
  HeartPulse,
  HelpCircle,
  Languages,
  Mic,
  RotateCcw,
  Stethoscope,
  Ticket,
  UserCheck,
  ZoomIn,
} from 'lucide-react';
import { ModernTooltip } from './common';

export interface KioskStepperHeaderProps {
  currentStep: string;
  intakeProgress: number;
  sessionId?: string | null;
  elapsedTime?: number;
  onPurge: () => void;
  isElderMode?: boolean;
  onToggleElderMode?: () => void;
  onOpenHowToUse?: () => void;
  /** Optional concise 1-line status/context hint shown subtly inside the unified stepper bar */
  stepHint?: string;
  /** Optional compact right-aligned controls rendered inside the unified stepper bar */
  stepActions?: React.ReactNode;
  /** Optional compact density mode */
  compact?: boolean;
}

export const KioskStepperHeader: React.FC<KioskStepperHeaderProps> = ({
  currentStep,
  intakeProgress,
  sessionId,
  elapsedTime = 0,
  onPurge,
  isElderMode = false,
  onToggleElderMode,
  onOpenHowToUse,
  stepHint,
  stepActions,
  compact = false,
}) => {
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
      .toString()
      .padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const steps = [
    { id: 'language', label: '1. Language', Icon: Languages },
    { id: 'registration', label: '2. Identity', Icon: UserCheck },
    { id: 'vitals', label: '3. Vitals', Icon: HeartPulse },
    { id: 'conversation', label: '4. Voice Intake', Icon: Mic },
    { id: 'documents', label: '5. Documents', Icon: FileText },
    { id: 'services', label: '6. Services', Icon: Stethoscope },
    { id: 'completed', label: '7. Token', Icon: Ticket },
  ];

  const getProgressPercent = (): number => {
    switch (currentStep) {
      case 'language':
        return 14;
      case 'registration':
        return 28;
      case 'vitals':
        return 42;
      case 'conversation':
        return Math.max(42, Math.min(70, Math.round(intakeProgress * 100)));
      case 'documents':
        return 78;
      case 'services':
        return 90;
      case 'completed':
        return 100;
      default:
        return 14;
    }
  };

  const progressPercent = getProgressPercent();
  const rawIdx = steps.findIndex((step) => step.id === currentStep);
  const currentIdx = rawIdx >= 0 ? rawIdx : 0;
  const clampedIntakePct = Math.max(0, Math.min(100, Math.round(intakeProgress * 100)));

  return (
    <div className="w-full select-none sticky top-0 z-40 bg-white shadow-sm">
      {/* Compact Primary Top Bar - Crisp White-First + Obsidian-Black */}
      <header
        className={`bg-white text-[#0A0D14] px-4 md:px-8 flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 ${
          compact ? 'py-1' : 'py-1.5'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="bg-[#0A0D14] text-white p-2 rounded-xl shadow-sm ring-2 ring-blue-600/20 flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5 text-sky-400" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg md:text-xl font-black tracking-tight text-[#0A0D14] m-0 leading-none">
                MediKiosk™
              </h1>
              <span className="hidden md:inline-flex items-center px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider bg-sky-50 text-sky-800 rounded-full border border-sky-200 leading-tight">
                CardioVision + Intake
              </span>
            </div>
            <p className="text-[11px] text-slate-600 font-medium m-0 mt-0.5 leading-tight hidden sm:block truncate">
              Local screening and clinician handoff prototype · mock/offline boundaries visible
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 md:gap-2 flex-wrap">
          {/* How to Use Kiosk Quick Guide */}
          {onOpenHowToUse && (
            <ModernTooltip
              content="View Step-by-Step Guide on How to Use MediKiosk"
              badge="Guide"
              placement="bottom"
            >
              <button
                type="button"
                onClick={onOpenHowToUse}
                className="min-h-[42px] min-w-[42px] px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all inline-flex items-center justify-center gap-1.5 border border-sky-200 bg-sky-50/80 hover:bg-sky-100 hover:border-sky-400 text-sky-950 focus-visible:ring-2 focus-visible:ring-blue-600/30 cursor-pointer"
                aria-label="Open Kiosk Guide"
              >
                <HelpCircle className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="hidden sm:inline">How to Use (गाइड)</span>
              </button>
            </ModernTooltip>
          )}

          {/* Elder / Low-Vision Scaling Toggle (1.35x) */}
          {onToggleElderMode && (
            <ModernTooltip
              content="Toggle Elder / Low-Vision 1.35x High-Contrast Display Mode"
              badge="Accessibility"
              placement="bottom"
            >
              <button
                type="button"
                onClick={onToggleElderMode}
                aria-pressed={isElderMode}
                className={`min-h-[42px] min-w-[42px] px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all inline-flex items-center justify-center gap-1.5 border cursor-pointer ${
                  isElderMode
                    ? 'bg-amber-400 text-[#0A0D14] border-amber-600 shadow-sm ring-2 ring-amber-300'
                    : 'bg-amber-50 hover:bg-amber-100 text-[#0A0D14] border-amber-300'
                }`}
                aria-label="Toggle Elder Display Mode"
              >
                <ZoomIn className="w-4 h-4 text-[#0A0D14] shrink-0" />
                <span className="whitespace-nowrap">
                  {isElderMode ? '👴 Elder Mode (1.35x ON)' : '👴 Elder Mode (वरिष्ठ नागरिक)'}
                </span>
              </button>
            </ModernTooltip>
          )}

          {/* Live Timer connected via useTimer */}
          <div className="min-h-[42px] flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-xl border border-slate-200">
            <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <div className="text-right">
              <div className="text-[9px] text-slate-600 uppercase font-extrabold tracking-wider leading-none">
                Elapsed
              </div>
              <div className="font-mono text-xs md:text-sm font-black text-[#0A0D14] tracking-wide leading-tight">
                {formatTime(elapsedTime)}
              </div>
            </div>
          </div>

          {sessionId && (
            <span className="hidden lg:inline-flex items-center min-h-[42px] bg-emerald-50/80 border border-emerald-200 px-2.5 py-1 rounded-xl text-xs font-mono font-bold text-emerald-950">
              <span className="w-2 h-2 rounded-full bg-emerald-600 mr-1.5 shrink-0" />
              Sess: {sessionId.substring(0, 8)}
            </span>
          )}

          <ModernTooltip
            content="Reset session and purge data"
            badge="Privacy"
            placement="bottom"
          >
            <button
              type="button"
              onClick={onPurge}
              className="min-h-[42px] min-w-[42px] px-3.5 py-1.5 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white text-xs rounded-xl font-extrabold transition-all shadow-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
              aria-label="Reset session and purge data"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">Reset / Purge</span>
            </button>
          </ModernTooltip>
        </div>
      </header>

      {/* Connected Icon-to-Icon Glowing Stepper Bar */}
      <div
        className={`bg-[#F8FAFC] border-b border-slate-200 px-4 md:px-8 ${
          compact ? 'py-1.5' : 'py-2'
        }`}
      >
        <div
          role="progressbar"
          aria-label="Intake progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPercent}
          className="sr-only"
        />
        <div className="flex items-center justify-between gap-3 min-w-0">
          <nav aria-label="Kiosk intake steps" className="flex-1 min-w-0 overflow-x-auto">
            <ol
              role="list"
              className="flex items-center min-w-[600px] px-5 sm:px-7 pt-1 pb-4 m-0 list-none"
            >
              {steps.map((s, idx) => {
                const { Icon } = s;
                const isCompleted = idx < currentIdx;
                const isCurrent = idx === currentIdx;
                const isLast = idx === steps.length - 1;
                const isConversationOutgoing =
                  idx === currentIdx && currentStep === 'conversation';

                const connectorWidth = isCompleted
                  ? '100%'
                  : isConversationOutgoing
                  ? `${clampedIntakePct}%`
                  : '0%';

                const connectorFillClass = isCompleted
                  ? 'bg-gradient-to-r from-emerald-500 to-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.35)]'
                  : isConversationOutgoing
                  ? 'bg-gradient-to-r from-blue-600 to-sky-400'
                  : 'bg-slate-200';

                return (
                  <li
                    key={s.id}
                    className={`flex items-center ${isLast ? 'shrink-0' : 'flex-1'}`}
                  >
                    <div className="relative flex flex-col items-center shrink-0">
                      <div
                        aria-current={isCurrent ? 'step' : undefined}
                        className={`relative z-10 w-7 h-7 rounded-full border-2 flex items-center justify-center transition-colors duration-300 motion-reduce:transition-none ${
                          isCompleted
                            ? 'bg-emerald-500 text-white border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.5)] ring-4 ring-emerald-400/20'
                            : isCurrent
                            ? 'bg-blue-600 text-white border-blue-500 shadow-[0_0_14px_rgba(37,99,235,0.55)] ring-4 ring-blue-500/25'
                            : 'bg-white text-slate-400 border-slate-300'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        {isCompleted && (
                          <span
                            aria-hidden="true"
                            className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-white text-emerald-600 border border-emerald-400 flex items-center justify-center shadow-sm"
                          >
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                        )}
                      </div>

                      <span
                        className={`absolute top-full mt-1 left-1/2 -translate-x-1/2 text-[11px] font-bold whitespace-nowrap leading-none ${
                          isCompleted
                            ? 'text-emerald-700'
                            : isCurrent
                            ? 'text-blue-700 font-extrabold'
                            : 'text-slate-500'
                        }`}
                      >
                        {s.label}
                        <span className="sr-only">
                          {isCompleted
                            ? ' (completed)'
                            : isCurrent
                            ? ' (current step)'
                            : ' (upcoming)'}
                        </span>
                      </span>
                    </div>

                    {!isLast && (
                      <div
                        aria-hidden="true"
                        className="flex-1 h-[3px] rounded-full bg-slate-200 relative overflow-hidden -mx-[1px]"
                      >
                        <div
                          className={`h-full rounded-full transition-all duration-500 ease-out motion-reduce:transition-none ${connectorFillClass}`}
                          style={{ width: connectorWidth }}
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>

          {stepHint && (
            <span
              title={stepHint}
              className="hidden xl:inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100/90 border border-slate-200/80 text-[11px] font-semibold text-slate-700 truncate max-w-[240px] shrink-0"
            >
              {stepHint}
            </span>
          )}

          {stepActions && (
            <div className="flex items-center gap-1.5 shrink-0">{stepActions}</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default KioskStepperHeader;
