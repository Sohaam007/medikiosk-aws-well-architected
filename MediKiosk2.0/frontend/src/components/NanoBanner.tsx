import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ChevronRight, PhoneCall, ShieldCheck, Sparkles, X } from 'lucide-react';
import { ModernTooltip } from './common';

interface TickerItem {
  id: string;
  badge: string;
  badgeColor: string;
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  actionText?: string;
  actionHref?: string;
}

const TICKER_ITEMS: TickerItem[] = [
  {
    id: 'emergency',
    badge: 'EMERGENCY GUIDANCE',
    badgeColor: 'bg-red-500/20 text-red-300 border-red-500/30',
    title: 'For immediate danger, follow local emergency protocol or call 108 / 112',
    subtitle: 'MediKiosk does not dispatch emergency services',
    icon: <PhoneCall className="h-3.5 w-3.5 text-red-400 animate-pulse" />,
    actionText: 'Emergency services',
    actionHref: 'tel:112',
  },
  {
    id: 'boundary',
    badge: 'DEMO BOUNDARY',
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    title: 'Local prototype with visible mock and offline states',
    subtitle: 'No live provider delivery or capacity confirmation',
    icon: <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />,
    actionText: 'About this demo',
    actionHref: '/',
  },
  {
    id: 'intake',
    badge: 'MULTILINGUAL INTAKE',
    badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
    title: 'Touch, voice, and document paths are available locally',
    subtitle: 'Speech and OCR boundaries remain clearly labeled',
    icon: <Sparkles className="h-3.5 w-3.5 text-sky-400 animate-spin-slow" />,
    actionText: 'Start kiosk',
    actionHref: '/',
  },
  {
    id: 'screening',
    badge: 'CARDIOVISION SCREEN',
    badgeColor: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    title: 'Screening support only; clinician review remains required',
    subtitle: 'A screening signal is not a diagnosis',
    icon: <Activity className="h-3.5 w-3.5 text-cyan-400" />,
    actionText: 'Open kiosk',
    actionHref: '/',
  },
];

export function NanoBanner() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused || !isVisible) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % TICKER_ITEMS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [isPaused, isVisible]);

  if (!isVisible) return null;

  const current = TICKER_ITEMS[currentIndex];

  return (
    <aside
      aria-label="MediKiosk local demo and emergency guidance ticker"
      className="relative z-40 border-b border-white/10 bg-[#061423]/85 backdrop-blur-xl text-white shadow-inner transition-all duration-300 select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-1.5 text-xs sm:px-4">
        <div className="flex shrink-0 items-center gap-2">
          <span className="flex min-h-[32px] items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
            <span
              className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400"
              aria-hidden="true"
            />
            Local demo
          </span>
          <span className="hidden text-slate-500 md:inline-block">|</span>
        </div>

        <div className="flex min-w-0 flex-1 items-center justify-center overflow-hidden">
          <div
            key={current.id}
            className="flex animate-fadeIn items-center gap-2 truncate transition-opacity duration-300"
          >
            <span className="shrink-0">{current.icon}</span>
            <span
              className={`shrink-0 rounded border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${current.badgeColor}`}
            >
              {current.badge}
            </span>
            <span className="truncate text-[11px] font-semibold text-slate-100 sm:text-xs">
              {current.title}
            </span>
            <span className="hidden truncate text-[11px] text-slate-300 lg:inline">
              — {current.subtitle}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {current.actionHref ? (
            current.actionHref.startsWith('/') ? (
              <Link
                to={current.actionHref}
                className="hidden min-h-[48px] items-center gap-1.5 rounded-xl bg-red-600 px-4 text-xs font-bold text-white shadow-sm transition hover:bg-red-700 active:bg-red-800 sm:inline-flex"
              >
                {current.actionText}
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : (
              <a
                href={current.actionHref}
                className="hidden min-h-[48px] items-center gap-1.5 rounded-xl bg-red-600 px-4 text-xs font-bold text-white shadow-sm transition hover:bg-red-700 active:bg-red-800 sm:inline-flex"
              >
                {current.actionText}
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )
          ) : (
            <div className="hidden items-center sm:flex">
              {TICKER_ITEMS.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCurrentIndex(index)}
                  aria-label={`Go to announcement ${index + 1}`}
                  className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-400"
                >
                  <span
                    className={`block h-2 rounded-full transition-all ${index === currentIndex ? 'w-5 bg-sky-400' : 'w-2 bg-slate-500 hover:bg-slate-300'}`}
                  />
                </button>
              ))}
            </div>
          )}

          <ModernTooltip content="Next public announcement" placement="bottom">
            <button
              type="button"
              onClick={() => setCurrentIndex((prev) => (prev + 1) % TICKER_ITEMS.length)}
              aria-label="Next announcement"
              className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl text-slate-300 transition hover:bg-white/10 hover:text-white active:bg-white/20 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </ModernTooltip>

          <ModernTooltip content="Dismiss announcement banner" shortcut="Esc" placement="bottom">
            <button
              type="button"
              onClick={() => setIsVisible(false)}
              aria-label="Dismiss announcement"
              className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl text-slate-300 transition hover:bg-white/10 hover:text-white active:bg-white/20 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </ModernTooltip>
        </div>
      </div>
    </aside>
  );
}
