import React, { useRef } from 'react';
import {
  Activity,
  Bell,
  Blocks,
  ClipboardList,
  Compass,
  FolderOpen,
  Globe,
  HeartPulse,
  LayoutDashboard,
  ShieldCheck,
  Sparkles,
  ToggleRight,
  TrendingUp,
  Users2,
  X,
} from 'lucide-react';
import { ModernTooltip } from '../common';
import type { ClinicianTabId } from './clinicianTypes';

export interface ClinicianHeaderBarProps {
  activeTab: ClinicianTabId;
  onSelectTab: (tab: ClinicianTabId) => void;
  waitingCount: number;
  documentsCount: number;
  profilesCount: number;
  queueTotalCount: number;
  criticalCount: number;
  densityMode: 'comfortable' | 'compact';
  onChangeDensityMode: (mode: 'comfortable' | 'compact') => void;
  clinicianLanguage: 'bilingual' | 'english' | 'hindi';
  onToggleLanguage: () => void;
  showNotificationPanel: boolean;
  onToggleNotificationPanel: () => void;
  onCloseNotificationPanel: () => void;
  onOpenSurgeRadar: () => void;
  onSwitchToKiosk?: () => void;
  onOpenAssistant?: () => void;
}

interface TabDef {
  id: ClinicianTabId;
  label: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  badge?: string | number;
  badgeTone?: 'amber' | 'indigo' | 'emerald' | 'teal' | 'zinc' | 'dot';
  iconColor: string;
  activeIconColor: string;
  accentBarColor: string;
  hoverBg: string;
}

export const ClinicianHeaderBar: React.FC<ClinicianHeaderBarProps> = ({
  activeTab,
  onSelectTab,
  waitingCount,
  documentsCount,
  profilesCount,
  queueTotalCount,
  criticalCount,
  densityMode,
  onChangeDensityMode,
  clinicianLanguage,
  onToggleLanguage,
  showNotificationPanel,
  onToggleNotificationPanel,
  onCloseNotificationPanel,
  onOpenSurgeRadar,
  onSwitchToKiosk,
  onOpenAssistant,
}) => {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const tabs: TabDef[] = [
    {
      id: 'overview',
      label: 'Overview & Triage',
      icon: LayoutDashboard,
      iconColor: 'text-blue-600',
      activeIconColor: 'text-sky-400',
      accentBarColor: 'bg-blue-600',
      hoverBg: 'hover:bg-sky-50/80',
    },
    {
      id: 'live_intake',
      label: 'Live Intake Queue',
      icon: ClipboardList,
      badge: String(waitingCount).padStart(2, '0'),
      badgeTone: waitingCount > 0 ? 'amber' : 'zinc',
      iconColor: 'text-amber-600',
      activeIconColor: 'text-amber-400',
      accentBarColor: 'bg-amber-500',
      hoverBg: 'hover:bg-amber-50/70',
    },
    {
      id: 'documents',
      label: 'Documents & OCR',
      icon: FolderOpen,
      badge: documentsCount,
      badgeTone: 'indigo',
      iconColor: 'text-indigo-600',
      activeIconColor: 'text-indigo-400',
      accentBarColor: 'bg-indigo-500',
      hoverBg: 'hover:bg-indigo-50/70',
    },
    {
      id: 'patient_profiles',
      label: 'Patient Profiles & SOAP',
      icon: Users2,
      badge: profilesCount,
      badgeTone: 'emerald',
      iconColor: 'text-emerald-600',
      activeIconColor: 'text-emerald-400',
      accentBarColor: 'bg-emerald-500',
      hoverBg: 'hover:bg-emerald-50/70',
    },
    {
      id: 'care_navigator',
      label: 'Care Navigator',
      icon: Compass,
      badge: 'Track B',
      badgeTone: 'teal',
      iconColor: 'text-teal-600',
      activeIconColor: 'text-teal-400',
      accentBarColor: 'bg-teal-500',
      hoverBg: 'hover:bg-teal-50/70',
    },
    {
      id: 'integrations',
      label: 'Integrations',
      icon: Blocks,
      badgeTone: 'dot',
      iconColor: 'text-violet-600',
      activeIconColor: 'text-violet-400',
      accentBarColor: 'bg-violet-500',
      hoverBg: 'hover:bg-violet-50/70',
    },
  ];

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = (idx + 1) % tabs.length;
      onSelectTab(tabs[next].id);
      tabRefs.current[next]?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = (idx - 1 + tabs.length) % tabs.length;
      onSelectTab(tabs[prev].id);
      tabRefs.current[prev]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      onSelectTab(tabs[0].id);
      tabRefs.current[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      onSelectTab(tabs[tabs.length - 1].id);
      tabRefs.current[tabs.length - 1]?.focus();
    }
  };

  return (
    <div className="sticky top-0 z-30 shrink-0">
      {/* ─── Obsidian-Black Top Clinical Command Bar ─── */}
      <header className="bg-[#09090B] text-white border-b border-zinc-800 px-4 sm:px-6 py-2.5">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Left: Workstation Identity & Room 104 Telemetry Pill */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white text-blue-700 ring-2 ring-sky-400/30 flex items-center justify-center shrink-0 shadow-sm">
              <HeartPulse className="w-5 h-5" aria-hidden="true" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-sm sm:text-base font-semibold tracking-tight text-white leading-none">
                  MediKiosk Clinician Workstation
                </h1>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-700 text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Room 104 · Kayachikitsa OPD
                </span>
                <span className="hidden xl:inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-sky-950/60 border border-sky-800/70 text-sky-200">
                  <ShieldCheck className="w-3 h-3 text-sky-400" aria-hidden="true" />
                  Local Demo Mode
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-1 truncate">
                St. Ananya Hospital · Triage review &amp; clinical handoff console (Mock / Simulated boundaries)
              </p>
            </div>
          </div>

          {/* Right: Command Controls */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Switch to Kiosk Mode */}
            {onSwitchToKiosk && (
              <button
                type="button"
                onClick={onSwitchToKiosk}
                title="Switch to Patient Kiosk Terminal"
                className="min-h-[44px] px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 hover:border-sky-500/60 text-zinc-100 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ToggleRight className="w-4 h-4 text-sky-400" aria-hidden="true" />
                <span className="hidden sm:inline">Patient Kiosk</span>
              </button>
            )}

            {/* Density Toggle */}
            <div
              className="hidden md:inline-flex items-center bg-zinc-900 border border-zinc-800 rounded-xl p-1 min-h-[44px]"
              role="group"
              aria-label="Console density"
            >
              <button
                type="button"
                onClick={() => onChangeDensityMode('comfortable')}
                aria-pressed={densityMode === 'comfortable'}
                className={`min-h-[34px] px-2.5 py-1 text-[11px] font-medium rounded-lg transition-colors cursor-pointer ${
                  densityMode === 'comfortable'
                    ? 'bg-white text-[#09090B] font-semibold ring-1 ring-sky-400/50'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Normal
              </button>
              <button
                type="button"
                onClick={() => onChangeDensityMode('compact')}
                aria-pressed={densityMode === 'compact'}
                className={`min-h-[34px] px-2.5 py-1 text-[11px] font-medium rounded-lg transition-colors cursor-pointer ${
                  densityMode === 'compact'
                    ? 'bg-white text-[#09090B] font-semibold ring-1 ring-sky-400/50'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Compact
              </button>
            </div>

            {/* AI Assistant */}
            {onOpenAssistant && (
              <ModernTooltip content="Open Multilingual AI Intake & Explanation Assistant" badge="AI" placement="bottom">
                <button
                  type="button"
                  onClick={onOpenAssistant}
                  className="min-h-[44px] px-3 py-1.5 rounded-xl bg-sky-950/50 hover:bg-sky-900/60 border border-sky-700/70 text-sky-100 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  aria-label="Open AI Assistant"
                >
                  <Sparkles className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                  <span className="hidden sm:inline">AI Assistant</span>
                </button>
              </ModernTooltip>
            )}

            {/* Surge & Outbreak Radar */}
            <ModernTooltip content="Open Epidemiological Surge & Command Radar" badge="Surge" placement="bottom">
              <button
                type="button"
                onClick={onOpenSurgeRadar}
                className="min-h-[44px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-sky-50 text-[#09090B] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                aria-label="Open Surge & Outbreak Radar"
              >
                <TrendingUp className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                <span>Surge Radar</span>
              </button>
            </ModernTooltip>

            {/* Language Switcher */}
            <ModernTooltip content="Toggle Clinician Console Language Mode" badge="Language" placement="bottom">
              <button
                type="button"
                onClick={onToggleLanguage}
                className="min-h-[44px] px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 hover:border-sky-500/60 text-zinc-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                aria-label="Toggle Language Mode"
              >
                <Globe className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                <span>
                  {clinicianLanguage === 'bilingual'
                    ? 'EN / HI'
                    : clinicianLanguage === 'hindi'
                    ? 'हिन्दी'
                    : 'English'}
                </span>
              </button>
            </ModernTooltip>

            {/* Notifications Popover */}
            <div className="relative">
              <ModernTooltip content="View Active Clinical Triage Notifications" badge="Alerts" placement="bottom">
                <button
                  type="button"
                  onClick={onToggleNotificationPanel}
                  className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 hover:border-sky-500/60 text-zinc-200 transition-colors cursor-pointer"
                  aria-label="View Active Clinical Triage Notifications"
                  aria-expanded={showNotificationPanel}
                >
                  <Bell className="w-4 h-4" aria-hidden="true" />
                  {criticalCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-[#09090B] animate-pulse" />
                  )}
                </button>
              </ModernTooltip>

              {showNotificationPanel && (
                <div className="absolute right-0 mt-2 w-80 bg-white text-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 p-4 z-50">
                  <div className="flex items-center justify-between pb-2.5 border-b border-zinc-100">
                    <span className="font-semibold text-xs uppercase tracking-wider text-zinc-950 flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                      Clinical Alerts &amp; Paging
                    </span>
                    <button
                      type="button"
                      onClick={onCloseNotificationPanel}
                      aria-label="Close alerts popover"
                      className="text-zinc-400 hover:text-zinc-700 min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg hover:bg-zinc-100 cursor-pointer"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="mt-3 space-y-2.5 max-h-64 overflow-y-auto">
                    {criticalCount > 0 && (
                      <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-950">
                        <div className="font-semibold flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-ping" />
                          <span>Critical Veto Alert ({criticalCount})</span>
                        </div>
                        <p className="mt-1 text-red-800 text-[11px]">
                          Acute chest pain / dyspnea flagged at Kiosk #02 (Room 104 review pending).
                        </p>
                      </div>
                    )}
                    <div className="p-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-xs text-zinc-900">
                      <div className="font-semibold text-[11px]">Queue Notice</div>
                      <p className="mt-1 text-zinc-600 text-[11px] tabular-nums">
                        {queueTotalCount} patients currently registered in Kayachikitsa &amp; OPD queues.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Attending Clinician Badge */}
            <div className="hidden lg:flex items-center gap-2 border-l border-zinc-800 pl-3 ml-1">
              <div className="text-right">
                <p className="text-xs font-semibold text-white leading-tight">Clinician Desk</p>
                <p className="text-[10px] text-zinc-400">Attending · Room 104</p>
              </div>
              <div className="w-8 h-8 rounded-full bg-white text-[#09090B] flex items-center justify-center font-bold text-xs shrink-0">
                CR
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* ─── Pure-White Primary Tab Navigation Strip (Single-row Scrollable) ─── */}
      <nav
        aria-label="Clinician Workstation Sections"
        className="bg-white border-b border-zinc-200 px-4 sm:px-6"
      >
        <div
          role="tablist"
          aria-label="Clinician console views"
          className="max-w-[1600px] mx-auto flex items-center gap-1.5 overflow-x-auto py-1.5 no-scrollbar"
        >
          {tabs.map((tab, idx) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                id={`clinician-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => onSelectTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`relative flex-none min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-blue-600/30 ${
                  isSelected
                    ? 'bg-[#09090B] text-white font-semibold shadow-sm ring-1 ring-blue-500/25'
                    : `text-zinc-700 hover:text-zinc-950 ${tab.hoverBg}`
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 ${isSelected ? tab.activeIconColor : tab.iconColor}`}
                  aria-hidden={true}
                />
                <span>{tab.label}</span>

                {tab.badge !== undefined && (
                  <span
                    className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full tabular-nums ${
                      tab.badgeTone === 'amber'
                        ? isSelected
                          ? 'bg-amber-400 text-zinc-950'
                          : 'bg-amber-100 text-amber-800 border border-amber-200'
                        : tab.badgeTone === 'indigo'
                        ? isSelected
                          ? 'bg-indigo-400 text-zinc-950'
                          : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                        : tab.badgeTone === 'emerald'
                        ? isSelected
                          ? 'bg-emerald-400 text-zinc-950'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : tab.badgeTone === 'teal'
                        ? isSelected
                          ? 'bg-teal-400 text-zinc-950'
                          : 'bg-teal-50 text-teal-700 border border-teal-200'
                        : isSelected
                        ? 'bg-zinc-800 text-zinc-200'
                        : 'bg-zinc-100 text-zinc-700'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}

                {tab.badgeTone === 'dot' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-violet-500" aria-hidden="true" />
                )}

                {/* Non-color structural indicator for accessibility */}
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-3 -bottom-1.5 h-[2.5px] ${tab.accentBarColor} rounded-full`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
