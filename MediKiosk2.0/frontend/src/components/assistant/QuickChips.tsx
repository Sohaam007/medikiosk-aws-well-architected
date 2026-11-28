import React from 'react';
import {
  HeartPulse,
  UserCheck,
  Sparkles,
  Activity,
  ArrowRight,
  Compass,
  Stethoscope,
  MessageSquare,
} from 'lucide-react';

export interface QuickChipsProps {
  /** Array of suggested chips / action labels */
  chips?: string[];
  /** Callback fired when user clicks/taps a chip */
  onSelectChip: (chipText: string) => void;
  /** Whether the chips are disabled (e.g. during pending API calls) */
  disabled?: boolean;
  /** Additional container styling */
  className?: string;
  /** Optional active chip for toggle state */
  activeChip?: string | null;
}

const DEFAULT_CHIPS: string[] = [
  'Start Symptom Check',
  'Inspect 3D Heart',
  'Multi-Disease Screen',
  'PM-JAY Hospitals',
  'Review Vitals',
  'Urgent Care Help',
];

function getChipIcon(label: string) {
  const lower = label.toLowerCase();
  if (lower.includes('heart') || lower.includes('cardio') || lower.includes('ecg')) {
    return <HeartPulse className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />;
  }
  if (
    lower.includes('urgent') ||
    lower.includes('nurse') ||
    lower.includes('doctor') ||
    lower.includes('triage') ||
    lower.includes('room 104')
  ) {
    return <UserCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />;
  }
  if (lower.includes('multi') || lower.includes('diabetes') || lower.includes('anemia') || lower.includes('stroke')) {
    return <Stethoscope className="w-4 h-4 text-violet-700 shrink-0" aria-hidden="true" />;
  }
  if (lower.includes('hub') || lower.includes('pm-jay') || lower.includes('hospital') || lower.includes('corridor')) {
    return <Compass className="w-4 h-4 text-sky-700 shrink-0" aria-hidden="true" />;
  }
  if (lower.includes('factor') || lower.includes('explain') || lower.includes('signal')) {
    return <Sparkles className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />;
  }
  if (lower.includes('vital') || lower.includes('bp') || lower.includes('pressure')) {
    return <Activity className="w-4 h-4 text-sky-700 shrink-0" aria-hidden="true" />;
  }
  if (lower.includes('start') || lower.includes('kiosk') || lower.includes('symptom') || lower.includes('next')) {
    return <ArrowRight className="w-4 h-4 text-[#0A0D14] shrink-0" aria-hidden="true" />;
  }
  return <MessageSquare className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />;
}

/**
 * QuickChips Component
 *
 * Renders high-contrast, touch-friendly (>= 44px) quick action pills
 * in the white-first + obsidian clinical design system.
 */
export const QuickChips: React.FC<QuickChipsProps> = ({
  chips = DEFAULT_CHIPS,
  onSelectChip,
  disabled = false,
  className = '',
  activeChip = null,
}) => {
  const displayChips = chips.length > 0 ? chips : DEFAULT_CHIPS;

  return (
    <div
      role="region"
      aria-label="Quick Action Suggestions"
      className={`w-full overflow-x-auto py-1 scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden flex items-center gap-2 ${className}`}
    >
      {displayChips.map((chip) => {
        const isActive = activeChip === chip;

        return (
          <button
            key={chip}
            type="button"
            disabled={disabled}
            onClick={() => onSelectChip(chip)}
            aria-label={`Ask: ${chip}`}
            className={`min-h-[44px] px-3.5 py-1.5 rounded-full flex items-center gap-1.5 text-xs font-bold tracking-wide border-2 whitespace-nowrap transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A0D14] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shrink-0 cursor-pointer ${
              isActive
                ? 'bg-[#0A0D14] text-white border-[#0A0D14] shadow-xs'
                : 'bg-white text-[#0A0D14] border-slate-300 hover:border-[#0A0D14] hover:bg-slate-50 shadow-2xs'
            }`}
          >
            {getChipIcon(chip)}
            <span>{chip}</span>
          </button>
        );
      })}
    </div>
  );
};
