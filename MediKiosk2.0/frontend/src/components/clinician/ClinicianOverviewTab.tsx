import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Check,
  ClipboardCheck,
  Clock,
  HeartPulse,
  MapPin,
  PhoneCall,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  User,
  X,
} from 'lucide-react';
import { InteractiveBodyMap2D } from '../anatomy-overlays/InteractiveBodyMap2D';
import type { OrganSeverityMap } from '../anatomy-overlays/InteractiveBodyMap2D';
import { ClinicianEcgMonitor } from './ClinicianEcgMonitor';
import type { EnrichedQueueItem } from './clinicianTypes';

export interface ClinicianOverviewTabProps {
  filteredQueue: EnrichedQueueItem[];
  selectedSession: EnrichedQueueItem | null;
  overviewSearchQuery: string;
  onSearchChange: (q: string) => void;
  densityMode: 'comfortable' | 'compact';
  pagingSessionId: string | null;
  acknowledgedVetoIds: Record<string, boolean>;
  onAcknowledgeVeto: (sessionId: string) => void;
  onSelectPatient: (patient: EnrichedQueueItem) => void;
  onManageQueue: () => void;
  onPagePatientWhatsApp: (patient: EnrichedQueueItem) => void;
  onCallIntoRoom: (patient: EnrichedQueueItem) => void;
  onMarkAttended: (patient: EnrichedQueueItem) => void;
}

type QueueQuickFilter = 'all' | 'critical' | 'urgent' | 'normal';

const ORGAN_CORRELATION_NOTES: Record<string, string> = {
  heart: 'Assess retrosternal radiation, Troponin-I baseline, and 12-lead ECG ST-segment changes.',
  lungs: 'Monitor respiratory rate, work of breathing, auscultate bilateral air entry, and track SpO2.',
  stomach: 'Evaluate rebound tenderness, guarding, bowel sounds, and hydration status.',
  liver: 'Screen RUQ tenderness, scleral icterus, and baseline LFT panel before hepatically cleared Rx.',
  kidneys: 'Check costovertebral angle tenderness, urine output, and serum creatinine clearance.',
  brain: 'Perform rapid neurological screen (GCS, focal deficits, orthostatic vitals).',
};

export const ClinicianOverviewTab: React.FC<ClinicianOverviewTabProps> = ({
  filteredQueue,
  selectedSession,
  overviewSearchQuery,
  onSearchChange,
  densityMode,
  pagingSessionId,
  acknowledgedVetoIds,
  onAcknowledgeVeto,
  onSelectPatient,
  onManageQueue,
  onPagePatientWhatsApp,
  onCallIntoRoom,
  onMarkAttended,
}) => {
  const [quickFilter, setQuickFilter] = useState<QueueQuickFilter>('all');
  const [inspectedOrganId, setInspectedOrganId] = useState<string | null>(null);
  const [stagedOrdersBySession, setStagedOrdersBySession] = useState<Record<string, string[]>>({});

  const queueCounts = useMemo(() => {
    let critical = 0;
    let urgent = 0;
    let normal = 0;
    let totalWaitMins = 0;
    for (const item of filteredQueue) {
      if (item.triage_priority === 'critical') critical += 1;
      else if (item.triage_priority === 'urgent') urgent += 1;
      else normal += 1;
      totalWaitMins += Math.floor((item.wait_time_seconds || 0) / 60);
    }
    const avgWaitMins = filteredQueue.length > 0 ? Math.round(totalWaitMins / filteredQueue.length) : 0;
    return { critical, urgent, normal, avgWaitMins };
  }, [filteredQueue]);

  const displayedQueue = useMemo(() => {
    if (quickFilter === 'all') return filteredQueue;
    return filteredQueue.filter((item) => item.triage_priority === quickFilter);
  }, [filteredQueue, quickFilter]);

  const getRiskScore = (item: EnrichedQueueItem) =>
    item.risk_score !== undefined
      ? item.risk_score
      : item.triage_priority === 'critical'
      ? 92
      : item.triage_priority === 'urgent'
      ? 68
      : 24;

  const getOrganMapping = (item: EnrichedQueueItem) => {
    const complaint = (item.chief_complaint || '').toLowerCase();
    const flaggedOrgans: string[] = [];
    const severityMap: OrganSeverityMap = {};

    if (
      complaint.includes('chest') ||
      complaint.includes('heart') ||
      complaint.includes('cardiac') ||
      complaint.includes('palpitation')
    ) {
      flaggedOrgans.push('heart');
      severityMap['heart'] = {
        severity: item.triage_priority === 'critical' ? 'critical' : 'out_of_range',
        badgeText: 'CARDIAC',
        valueSummary: 'Symptom & Vitals Flag',
      };
    }
    if (
      complaint.includes('breath') ||
      complaint.includes('cough') ||
      complaint.includes('asthma') ||
      complaint.includes('lung')
    ) {
      flaggedOrgans.push('lungs');
      severityMap['lungs'] = {
        severity: 'out_of_range',
        badgeText: 'PULMONARY',
        valueSummary: 'Airway / Dyspnea',
      };
    }
    if (
      complaint.includes('stomach') ||
      complaint.includes('abdomen') ||
      complaint.includes('nausea') ||
      complaint.includes('vomit') ||
      complaint.includes('digest')
    ) {
      flaggedOrgans.push('stomach', 'liver');
      severityMap['stomach'] = {
        severity: 'borderline',
        badgeText: 'GI',
        valueSummary: 'Abdominal pain',
      };
      severityMap['liver'] = {
        severity: 'borderline',
        badgeText: 'HEPATIC',
        valueSummary: 'RUQ Screen',
      };
    }
    if (
      complaint.includes('kidney') ||
      complaint.includes('flank') ||
      complaint.includes('urine') ||
      complaint.includes('renal')
    ) {
      flaggedOrgans.push('kidneys');
      severityMap['kidneys'] = {
        severity: 'out_of_range',
        badgeText: 'RENAL',
        valueSummary: 'Flank pain',
      };
    }
    if (
      complaint.includes('head') ||
      complaint.includes('dizz') ||
      complaint.includes('stroke') ||
      complaint.includes('neuro') ||
      complaint.includes('migraine')
    ) {
      flaggedOrgans.push('brain');
      severityMap['brain'] = {
        severity: 'out_of_range',
        badgeText: 'NEURO',
        valueSummary: 'Cephalic symptom',
      };
    }

    if (flaggedOrgans.length === 0) {
      flaggedOrgans.push('heart');
      severityMap['heart'] = {
        severity: item.triage_priority === 'critical' ? 'critical' : 'normal',
        badgeText: 'SYSTEMIC',
        valueSummary: 'Routine Screen',
      };
    }

    return { flaggedOrgans, severityMap };
  };

  const getStandingOrders = (item: EnrichedQueueItem, flaggedOrgans: string[]) => {
    if (item.triage_priority === 'critical' || flaggedOrgans.includes('heart')) {
      return [
        'Stat 12-Lead ECG',
        'Continuous SpO2 & NIBP',
        'Troponin-I / Cardiac Panel',
        'Senior Attending Review',
      ];
    }
    if (flaggedOrgans.includes('stomach') || flaggedOrgans.includes('liver')) {
      return [
        'Urgent USG Abdomen',
        'CBC / LFT / Lipase',
        'NPO & IV Access Check',
        'Shalya Tantra Consult',
      ];
    }
    if (flaggedOrgans.includes('lungs')) {
      return [
        'Pulse Oximetry Trend',
        'Chest X-Ray PA',
        'Nebulization Readiness',
        'Kayachikitsa Review',
      ];
    }
    return [
      'Baseline Vitals Verify',
      'Ayush Prakriti Screen',
      'Standard OPD Workup',
    ];
  };

  const toggleStandingOrder = (sessionId: string, order: string) => {
    setStagedOrdersBySession((prev) => {
      const current = prev[sessionId] || [];
      const exists = current.includes(order);
      return {
        ...prev,
        [sessionId]: exists ? current.filter((o) => o !== order) : [...current, order],
      };
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch lg:h-[calc(100vh-285px)] lg:min-h-[540px]">
      {/* ─── Left Column: Active Priority Queue (Equal Height + Internal Scroll) ─── */}
      <section
        aria-label="Active Priority Queue"
        className="lg:col-span-5 xl:col-span-4 h-full min-h-0 bg-white border border-zinc-200 rounded-2xl shadow-sm overflow-hidden flex flex-col"
      >
        <div className="shrink-0 p-3 border-b border-zinc-200 bg-sky-50/35 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold text-zinc-950 flex items-center gap-2 text-xs uppercase tracking-wider">
              <span className="w-6 h-6 rounded-lg bg-sky-100 border border-sky-200 flex items-center justify-center">
                <Activity className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
              </span>
              <span>Active Priority Queue</span>
              <span className="text-[11px] bg-[#09090B] text-white border border-blue-500/30 px-2 py-0.5 rounded-full font-semibold tabular-nums">
                {displayedQueue.length}
              </span>
            </h2>
            <button
              type="button"
              onClick={onManageQueue}
              className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold text-blue-700 hover:text-blue-900 hover:bg-sky-100/70 inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>Full table</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Quick filter priority queue"
              placeholder="Filter patient, token, complaint, room..."
              value={overviewSearchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full min-h-[44px] pl-9 pr-9 py-1.5 bg-white border border-zinc-200 rounded-xl text-xs text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors"
            />
            {overviewSearchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear queue filter"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[32px] min-w-[32px] flex items-center justify-center text-zinc-400 hover:text-zinc-700 rounded-md cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Quick Priority Filter Pills */}
          <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label="Filter queue by priority">
            {(
              [
                { id: 'all', label: 'All', count: filteredQueue.length, dot: 'bg-blue-600' },
                { id: 'critical', label: 'Critical', count: queueCounts.critical, dot: 'bg-rose-600' },
                { id: 'urgent', label: 'Urgent', count: queueCounts.urgent, dot: 'bg-amber-500' },
                { id: 'normal', label: 'Routine', count: queueCounts.normal, dot: 'bg-emerald-500' },
              ] as const
            ).map((f) => {
              const isActive = quickFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setQuickFilter(f.id)}
                  aria-pressed={isActive}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#09090B] text-white border-blue-500/50 ring-1 ring-blue-500/20'
                      : 'bg-white text-zinc-700 border-zinc-200 hover:bg-sky-50/70 hover:border-sky-300'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${isActive && f.id === 'all' ? 'bg-sky-400' : f.dot}`}
                    aria-hidden="true"
                  />
                  <span>{f.label}</span>
                  <span
                    className={`text-[10px] tabular-nums ${
                      isActive ? 'text-zinc-300' : 'text-zinc-500'
                    }`}
                  >
                    {f.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-y-auto overscroll-contain flex-1 min-h-0 p-2.5 space-y-2 [scrollbar-gutter:stable]">
          {displayedQueue.length === 0 ? (
            <div className="p-8 text-center text-zinc-500 text-xs">
              {overviewSearchQuery
                ? `No intake entries match “${overviewSearchQuery}”.`
                : 'No patients in this priority filter.'}
            </div>
          ) : (
            displayedQueue.map((item) => {
              const isSelected = selectedSession?.session_id === item.session_id;
              const priorityBorderClass =
                item.triage_priority === 'critical'
                  ? 'border-l-4 border-l-rose-600'
                  : item.triage_priority === 'urgent'
                  ? 'border-l-4 border-l-amber-500'
                  : 'border-l-4 border-l-emerald-500';

              const selectedSurfaceClass =
                item.triage_priority === 'critical'
                  ? 'border-zinc-300 bg-rose-50/60 ring-1 ring-[#09090B] shadow-sm'
                  : item.triage_priority === 'urgent'
                  ? 'border-zinc-300 bg-amber-50/60 ring-1 ring-[#09090B] shadow-sm'
                  : 'border-zinc-300 bg-emerald-50/50 ring-1 ring-[#09090B] shadow-sm';

              return (
                <button
                  key={item.session_id}
                  type="button"
                  onClick={() => {
                    setInspectedOrganId(null);
                    onSelectPatient(item);
                  }}
                  aria-pressed={isSelected}
                  className={`w-full text-left min-h-[52px] ${
                    densityMode === 'compact' ? 'p-2.5' : 'p-3'
                  } rounded-xl border transition-all cursor-pointer ${priorityBorderClass} ${
                    isSelected
                      ? selectedSurfaceClass
                      : 'border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50/80'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2 mb-1">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-xs text-zinc-950">
                          {item.patient_name || item.session_id}
                        </span>
                        {item.token_number && (
                          <span className="text-[10px] font-mono font-semibold bg-zinc-100 text-zinc-800 border border-zinc-200 px-1.5 py-0.5 rounded tabular-nums">
                            #{item.token_number}
                          </span>
                        )}
                        {item.pmjay_eligible && (
                          <span className="text-[9px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.5 rounded">
                            PM-JAY
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-600 line-clamp-1 mt-0.5">
                        {item.chief_complaint}
                      </p>
                    </div>

                    {item.triage_priority === 'critical' ? (
                      <span className="bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wide inline-flex items-center gap-1 shrink-0">
                        <span className="w-1.5 h-1.5 bg-rose-600 rounded-full animate-pulse" />
                        Critical Veto
                      </span>
                    ) : item.triage_priority === 'urgent' ? (
                      <span className="bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wide shrink-0">
                        Urgent
                      </span>
                    ) : (
                      <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wide shrink-0">
                        Routine
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-[10px] font-medium text-zinc-500 pt-1.5 border-t border-zinc-100 mt-1 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-zinc-400" aria-hidden="true" />
                      Wait: {Math.floor(item.wait_time_seconds / 60)}m
                    </span>
                    <span className="inline-flex items-center gap-1 text-zinc-700">
                      <User className="w-3 h-3 text-zinc-400" aria-hidden="true" />
                      {item.chamber_room || 'Room 104'}
                    </span>
                    <span
                      className={`font-semibold capitalize ${
                        item.status === 'paged'
                          ? 'text-sky-700'
                          : item.status === 'in_room'
                          ? 'text-amber-700'
                          : item.status === 'attended'
                          ? 'text-emerald-700'
                          : 'text-zinc-600'
                      }`}
                    >
                      {item.status.replace('_', ' ')}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Bottom Queue Summary Footer (Zero Dead Space) */}
        <footer className="shrink-0 border-t border-zinc-200 bg-zinc-50/90 px-3.5 py-2 flex items-center justify-between gap-2 text-[11px] tabular-nums">
          <div className="flex items-center gap-2 font-medium text-zinc-600">
            <span className="inline-flex items-center gap-1 text-rose-700 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
              {queueCounts.critical} Crit
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-amber-800 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              {queueCounts.urgent} Urg
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              {queueCounts.normal} Rout
            </span>
          </div>
          <span className="text-zinc-500 font-medium">
            Avg wait: <strong className="text-zinc-900">{queueCounts.avgWaitMins}m</strong>
          </span>
        </footer>
      </section>

      {/* ─── Right Column: Live Patient File Workspace (Matched Height + Scrollable Body) ─── */}
      <section aria-label="Selected Patient Workspace" className="lg:col-span-7 xl:col-span-8 h-full min-h-0 min-w-0 flex flex-col">
        {selectedSession ? (
          <div className="h-full bg-white border border-zinc-200 rounded-2xl shadow-sm overflow-hidden flex flex-col">
            {/* Pinned Patient Header + Primary Clinical Actions */}
            <div className="shrink-0 px-4 py-3 border-b border-zinc-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="text-[10px] font-semibold text-white bg-[#09090B] px-2 py-0.5 rounded uppercase tracking-wider">
                    Live Patient File
                  </span>
                  <span className="text-[11px] text-zinc-500 font-mono">
                    {selectedSession.session_id}
                  </span>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase ${
                      selectedSession.status === 'in_room'
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : selectedSession.status === 'paged'
                        ? 'bg-sky-50 text-sky-800 border border-sky-200'
                        : selectedSession.status === 'attended'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-zinc-100 text-zinc-700 border border-zinc-200'
                    }`}
                  >
                    {selectedSession.status.replace('_', ' ')}
                  </span>
                </div>

                <h2 className="text-lg font-semibold text-zinc-950 tracking-tight leading-snug">
                  {selectedSession.patient_name}
                </h2>
                <p className="text-xs text-zinc-600 mt-0.5 flex items-center gap-2 flex-wrap tabular-nums">
                  <span>{selectedSession.kiosk_id || 'Kiosk #02'}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {selectedSession.gender || 'Female'}, {selectedSession.age || 38} Yrs
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-zinc-900">
                    Token #{selectedSession.token_number || 'A-204'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-zinc-900 font-medium capitalize">
                    {selectedSession.department_id.replace('_', ' ')} ({selectedSession.chamber_room || 'Room 104'})
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onPagePatientWhatsApp(selectedSession)}
                  disabled={pagingSessionId === selectedSession.session_id}
                  className="min-h-[44px] bg-white hover:bg-sky-50 text-sky-950 border border-sky-200 hover:border-blue-500 px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                  <span>
                    {selectedSession.status === 'paged' ? 'Paged (Sim) ✓' : 'Page Patient'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onCallIntoRoom(selectedSession)}
                  className="min-h-[44px] bg-[#09090B] hover:bg-blue-950 text-white px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm ring-1 ring-blue-500/20 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <PhoneCall className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  <span>Call {selectedSession.chamber_room || 'Room 104'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onMarkAttended(selectedSession)}
                  className="min-h-[44px] bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Mark Attended</span>
                </button>
              </div>
            </div>

            {/* Scrollable Detail Workspace Body */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 sm:p-4 space-y-3.5 bg-zinc-50/40 [scrollbar-gutter:stable]">
              {/* 1. Critical Clinical Veto Banner (when critical) + Risk Score Meter */}
              {(() => {
                const calculatedScore = getRiskScore(selectedSession);
                const isCritical =
                  selectedSession.triage_priority === 'critical' || calculatedScore >= 80;
                const isUrgent =
                  !isCritical &&
                  (selectedSession.triage_priority === 'urgent' || calculatedScore >= 50);
                const isVetoAck = Boolean(acknowledgedVetoIds[selectedSession.session_id]);

                return (
                  <div className="space-y-2.5">
                    {isCritical && (
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 border-l-4 border-l-rose-600 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-2.5">
                          <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[10px] font-bold uppercase tracking-wider bg-rose-600 text-white px-2 py-0.5 rounded">
                                Critical Clinical Veto Active
                              </span>
                              <span className="text-xs font-semibold text-rose-950">
                                Routine queue &amp; package selection bypassed
                              </span>
                            </div>
                            <p className="text-xs text-rose-800 mt-0.5">
                              Screening signals require immediate attending clinician review in{' '}
                              <strong>{selectedSession.chamber_room || 'Room 104'}</strong>. Screening is not a formal diagnosis.
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onAcknowledgeVeto(selectedSession.session_id)}
                            disabled={isVetoAck}
                            className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                              isVetoAck
                                ? 'bg-white text-emerald-700 border-emerald-300 cursor-default'
                                : 'bg-white hover:bg-rose-100 text-rose-900 border-rose-300'
                            }`}
                          >
                            {isVetoAck ? 'Veto Reviewed ✓' : 'Acknowledge Veto'}
                          </button>
                        </div>
                      </div>
                    )}

                    <div
                      className={`p-3.5 rounded-xl border bg-white flex items-center justify-between gap-4 shadow-xs ${
                        isCritical
                          ? 'border-rose-200 border-l-4 border-l-rose-600'
                          : isUrgent
                          ? 'border-amber-200 border-l-4 border-l-amber-500'
                          : 'border-emerald-200 border-l-4 border-l-emerald-500'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-11 h-11 rounded-xl flex flex-col items-center justify-center font-semibold text-white shrink-0 tabular-nums ${
                            isCritical
                              ? 'bg-rose-600'
                              : isUrgent
                              ? 'bg-amber-600'
                              : 'bg-emerald-600'
                          }`}
                        >
                          <span className="text-sm leading-none">{calculatedScore}%</span>
                          <span className="text-[8px] uppercase tracking-wider opacity-90 mt-0.5">
                            Risk
                          </span>
                        </div>

                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-950">
                              Evaluated Triage Risk Score
                            </span>
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase ${
                                isCritical
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                  : isUrgent
                                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              }`}
                            >
                              {selectedSession.triage_priority}
                            </span>
                          </div>
                          <p className="text-xs mt-0.5 text-zinc-600">
                            {isCritical
                              ? 'Critical Priority — Immediate 12-lead ECG & Senior Clinician Review'
                              : isUrgent
                              ? 'Urgent Review — Fast-track OPD Chamber consultation'
                              : 'Routine / Stable — Standard consultation protocol'}
                          </p>
                        </div>
                      </div>

                      <HeartPulse
                        className={`w-5 h-5 shrink-0 ${
                          isCritical
                            ? 'text-rose-600 animate-pulse'
                            : isUrgent
                            ? 'text-amber-600'
                            : 'text-emerald-600'
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                );
              })()}

              {/* 2. Vitals & Lead II ECG Telemetry Section */}
              <div className="bg-white border border-zinc-200 rounded-2xl shadow-xs overflow-hidden">
                <div className="px-4 py-2.5 border-b border-sky-100 bg-sky-50/70 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-sky-600 text-white flex items-center justify-center">
                      <HeartPulse className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                    <span className="font-semibold text-xs uppercase tracking-wider text-zinc-950">
                      Vitals &amp; Lead II ECG
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full border ${
                      selectedSession.triage_priority === 'critical'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-sky-100 text-sky-800 border-sky-200'
                    }`}
                  >
                    {selectedSession.triage_priority === 'critical'
                      ? 'HIGH-ACUITY TELEMETRY'
                      : 'LIVE TELEMETRY · LEAD II'}
                  </span>
                </div>

                <div className="p-3 space-y-2.5">
                  <ClinicianEcgMonitor
                    compact
                    pulseStr={selectedSession.vitals?.pulse}
                    triagePriority={selectedSession.triage_priority}
                    chiefComplaint={selectedSession.chief_complaint}
                    riskScore={selectedSession.risk_score}
                    spo2={selectedSession.vitals?.spo2}
                    bp={selectedSession.vitals?.bp}
                    temp={selectedSession.vitals?.temp}
                    chamberRoom={selectedSession.chamber_room || 'Room 104'}
                    patientName={selectedSession.patient_name}
                  />

                  {selectedSession.vitals && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div className="bg-zinc-50/80 p-2.5 rounded-xl border border-zinc-200 border-l-4 border-l-sky-500">
                        <p className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider">
                          SpO2
                        </p>
                        <p className="text-sm font-semibold text-zinc-950 mt-0.5 tabular-nums font-mono">
                          {selectedSession.vitals.spo2}
                        </p>
                      </div>
                      <div className="bg-zinc-50/80 p-2.5 rounded-xl border border-zinc-200 border-l-4 border-l-rose-500">
                        <p className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider">
                          Blood Pressure
                        </p>
                        <p className="text-sm font-semibold text-zinc-950 mt-0.5 tabular-nums font-mono">
                          {selectedSession.vitals.bp}
                        </p>
                      </div>
                      <div className="bg-zinc-50/80 p-2.5 rounded-xl border border-zinc-200 border-l-4 border-l-amber-500">
                        <p className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider">
                          Pulse Rate
                        </p>
                        <p className="text-sm font-semibold text-zinc-950 mt-0.5 tabular-nums font-mono">
                          {selectedSession.vitals.pulse}
                        </p>
                      </div>
                      <div className="bg-zinc-50/80 p-2.5 rounded-xl border border-zinc-200 border-l-4 border-l-emerald-500">
                        <p className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider">
                          Temperature
                        </p>
                        <p className="text-sm font-semibold text-zinc-950 mt-0.5 tabular-nums font-mono">
                          {selectedSession.vitals.temp}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 3. Structured Clinical Intake Synthesis Card */}
              <div className="bg-white border border-zinc-200 rounded-2xl shadow-xs overflow-hidden">
                <div className="px-4 py-2.5 border-b border-indigo-100 bg-indigo-50/60 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                    <span className="font-semibold text-xs uppercase tracking-wider text-zinc-950">
                      Intake Synthesis &amp; Screening Dossier
                    </span>
                  </div>
                  <span className="text-[10px] font-mono font-semibold bg-indigo-100 text-indigo-800 border border-indigo-200 px-2 py-0.5 rounded-full">
                    SCREENING DOSSIER
                  </span>
                </div>

                <div className="p-3.5 text-xs text-zinc-700 leading-relaxed space-y-1 whitespace-pre-line">
                  {selectedSession.gemini_summary ? (
                    selectedSession.gemini_summary
                  ) : (
                    <>
                      <div className="font-semibold text-zinc-950 flex items-center gap-1.5 pb-1">
                        <Stethoscope className="w-3.5 h-3.5 text-indigo-600" aria-hidden="true" />
                        <span>Chief Clinical Assessment:</span>
                      </div>
                      <p>
                        • Patient: <strong>{selectedSession.patient_name}</strong> ({selectedSession.age}Y / {selectedSession.gender}) presented with:{' '}
                        <em>{selectedSession.chief_complaint}</em>.
                      </p>
                      <p>
                        • Triage Assessment:{' '}
                        <strong className="text-zinc-950">
                          {selectedSession.triage_priority.toUpperCase()}
                        </strong>{' '}
                        ({getRiskScore(selectedSession)}% Evaluated Risk).
                      </p>
                      <p>
                        • Vitals Screen: BP {selectedSession.vitals?.bp}, SpO2{' '}
                        {selectedSession.vitals?.spo2}, Pulse {selectedSession.vitals?.pulse}, Temp{' '}
                        {selectedSession.vitals?.temp}.
                      </p>
                      <p>
                        • Recommended Action: Dispatch to{' '}
                        {selectedSession.chamber_room || 'Room 104'} for clinician verification.
                      </p>
                    </>
                  )}
                </div>
              </div>

              {/* 4. Anatomical Triage & System Map (Balanced 2-Column Layout) */}
              {(() => {
                const { flaggedOrgans, severityMap } = getOrganMapping(selectedSession);
                const focusOrgan =
                  inspectedOrganId && severityMap[inspectedOrganId]
                    ? inspectedOrganId
                    : flaggedOrgans[0];
                const standingOrders = getStandingOrders(selectedSession, flaggedOrgans);
                const stagedOrders = stagedOrdersBySession[selectedSession.session_id] || [];

                return (
                  <div className="bg-white border border-zinc-200 rounded-2xl shadow-xs overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-teal-100 bg-teal-50/60 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-teal-600 text-white flex items-center justify-center">
                          <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                        <span className="font-semibold text-xs uppercase tracking-wider text-zinc-950">
                          Anatomical Triage &amp; System Map
                        </span>
                      </div>
                      <span className="text-[10px] font-mono font-semibold bg-teal-100 text-teal-800 border border-teal-200 px-2 py-0.5 rounded-full tabular-nums">
                        {flaggedOrgans.length} REGION{flaggedOrgans.length > 1 ? 'S' : ''} FLAGGED
                      </span>
                    </div>

                    <div className="p-3.5 grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                      {/* Left Body Map Column (Wide Enough for Crisp Horizontal Controls) */}
                      <div className="md:col-span-6 flex items-center justify-center bg-zinc-50/80 rounded-xl border border-zinc-200 p-2.5">
                        <div className="w-full max-w-[380px] mx-auto">
                          <InteractiveBodyMap2D
                            key={selectedSession.session_id}
                            compact
                            gender={
                              selectedSession.gender?.toLowerCase() === 'female'
                                ? 'female'
                                : 'male'
                            }
                            selectedOrganIds={flaggedOrgans}
                            severityMap={severityMap}
                            onSelectOrgan={(organId) => setInspectedOrganId(organId)}
                            className="border border-zinc-200 bg-white shadow-none rounded-xl p-2.5"
                          />
                        </div>
                      </div>

                      {/* Right Clinical Correlation & Actions Column (Balanced Height) */}
                      <div className="md:col-span-6 flex flex-col justify-between gap-3 text-xs">
                        {/* Flagged Organ Systems */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <p className="text-[11px] font-semibold text-zinc-600 uppercase tracking-wider">
                              Flagged Organ Systems
                            </p>
                            <span className="text-[10px] text-zinc-500">Tap system to inspect</span>
                          </div>

                          <div className="space-y-1.5">
                            {flaggedOrgans.map((organId) => {
                              const info = severityMap[organId];
                              const isFocused = focusOrgan === organId;
                              return (
                                <button
                                  key={organId}
                                  type="button"
                                  onClick={() => setInspectedOrganId(organId)}
                                  className={`w-full p-2.5 rounded-xl border flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                                    isFocused
                                      ? 'bg-teal-50/70 border-teal-300 ring-1 ring-teal-600/20'
                                      : 'bg-zinc-50 border-zinc-200 hover:bg-zinc-100/70'
                                  }`}
                                >
                                  <div>
                                    <span className="font-semibold text-zinc-950 capitalize block">
                                      {organId.replace('_', ' ')}
                                    </span>
                                    <span className="text-[11px] text-zinc-600">
                                      {info?.valueSummary || 'Symptom correlation'}
                                    </span>
                                  </div>
                                  <span
                                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase shrink-0 ${
                                      info?.severity === 'critical'
                                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                        : info?.severity === 'out_of_range'
                                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                        : 'bg-zinc-200 text-zinc-800'
                                    }`}
                                  >
                                    {info?.badgeText || 'FLAGGED'}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Organ System Clinical Correlation & Active Red Flags */}
                        <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-800">
                              Clinical Correlation ·{' '}
                              <span className="capitalize text-teal-700">
                                {focusOrgan.replace('_', ' ')}
                              </span>
                            </span>
                            {selectedSession.triage_priority === 'critical' ? (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                                Red Flag Active
                              </span>
                            ) : (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Screen Logged
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-zinc-600 leading-relaxed">
                            {ORGAN_CORRELATION_NOTES[focusOrgan] ||
                              'Correlated from reported intake symptoms and screening vitals. Requires attending clinician confirmation.'}
                          </p>
                          {selectedSession.vitals && (
                            <p className="text-[10px] font-mono text-zinc-500 pt-1 border-t border-zinc-200/80 tabular-nums">
                              Vitals Snapshot: SpO2 {selectedSession.vitals.spo2} · BP{' '}
                              {selectedSession.vitals.bp} · HR {selectedSession.vitals.pulse}
                            </p>
                          )}
                        </div>

                        {/* Quick Standing Orders & Room Routing */}
                        <div className="p-3 rounded-xl bg-white border border-zinc-200 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-800 flex items-center gap-1.5">
                              <ClipboardCheck className="w-3.5 h-3.5 text-teal-600" aria-hidden="true" />
                              Quick Standing Orders
                            </span>
                            <span className="text-[10px] text-zinc-500 tabular-nums">
                              {stagedOrders.length}/{standingOrders.length} staged
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {standingOrders.map((order) => {
                              const isStaged = stagedOrders.includes(order);
                              return (
                                <button
                                  key={order}
                                  type="button"
                                  onClick={() =>
                                    toggleStandingOrder(selectedSession.session_id, order)
                                  }
                                  aria-pressed={isStaged}
                                  className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-medium border inline-flex items-center gap-1 transition-colors cursor-pointer ${
                                    isStaged
                                      ? 'bg-[#09090B] text-white border-blue-500/40 ring-1 ring-blue-500/20'
                                      : 'bg-zinc-50 text-zinc-700 border-zinc-200 hover:bg-sky-50 hover:border-sky-300'
                                  }`}
                                >
                                  {isStaged && <Check className="w-3 h-3 text-emerald-400" />}
                                  <span>{order}</span>
                                </button>
                              );
                            })}
                          </div>
                          <div className="pt-1.5 border-t border-zinc-100 flex items-center justify-between gap-2">
                            <span className="text-[11px] text-zinc-500">
                              Target: <strong className="text-zinc-900">{selectedSession.chamber_room || 'Room 104'}</strong>
                            </span>
                            <button
                              type="button"
                              onClick={() => onCallIntoRoom(selectedSession)}
                              className="min-h-[38px] px-3 py-1 rounded-lg bg-[#09090B] hover:bg-blue-950 text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <PhoneCall className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                              <span>Route to {selectedSession.chamber_room || 'Room 104'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 5. Intake Progress + Protocol Checklist + Clinical Timeline */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
                {/* Checklist */}
                <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-xs">
                  <div className="px-4 py-2.5 border-b border-emerald-100 bg-emerald-50/60 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-900 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                      <span>Verified Protocol Checklist</span>
                    </span>
                    <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full tabular-nums">
                      72% Complete
                    </span>
                  </div>

                  <div className="p-3.5 space-y-2.5">
                    <div className="w-full bg-zinc-100 h-1.5 rounded-full overflow-hidden border border-zinc-200">
                      <div className="bg-emerald-600 h-full w-[72%] rounded-full transition-all duration-500" />
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-start gap-2.5">
                        <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="w-2.5 h-2.5 stroke-[3]" aria-hidden="true" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-zinc-900">Consent captured</p>
                          <p className="text-[11px] text-zinc-500">
                            DPDP 2023 local authorization preview
                          </p>
                        </div>
                        <span className="text-[10px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                          Verified
                        </span>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="w-2.5 h-2.5 stroke-[3]" aria-hidden="true" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-zinc-900">Chief complaint parsed</p>
                          <p className="text-[11px] text-zinc-500 line-clamp-1">
                            {selectedSession.chief_complaint}
                          </p>
                        </div>
                        <span className="text-[10px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                          Captured
                        </span>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <div className="w-4 h-4 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 mt-0.5">
                          <AlertTriangle className="w-2.5 h-2.5" aria-hidden="true" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-rose-700">Red-flag screen</p>
                          <p className="text-[11px] text-rose-600">
                            Evaluated against cardiac &amp; vitals thresholds
                          </p>
                        </div>
                        <span className="text-[10px] font-medium text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded">
                          {selectedSession.triage_priority === 'critical' ? 'Alert Active' : 'Checked'}
                        </span>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <div className="w-4 h-4 rounded-full bg-sky-100 text-blue-700 flex items-center justify-center shrink-0 mt-0.5">
                          <ShieldCheck className="w-2.5 h-2.5" aria-hidden="true" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-zinc-900">
                            ABHA Identity Flow (Simulated)
                          </p>
                          <p className="text-[11px] text-zinc-500 font-mono truncate">
                            {selectedSession.abha_id || 'SYN-ABHA-0204 (Simulated)'}
                          </p>
                        </div>
                        <span className="text-[10px] font-medium text-sky-800 bg-sky-50 border border-sky-200 px-1.5 py-0.5 rounded">
                          Mock M1
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Chronological Timeline */}
                <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-xs">
                  <div className="px-4 py-2.5 border-b border-amber-100 bg-amber-50/60 flex items-center justify-between gap-2">
                    <h3 className="text-[11px] font-semibold text-zinc-900 uppercase tracking-wider flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                      <span>Chronological Clinical Timeline</span>
                    </h3>
                    <span className="text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full tabular-nums">
                      {(selectedSession.timeline || []).length} Events
                    </span>
                  </div>

                  <div className="p-3.5">
                    <div className="relative border-l-2 border-zinc-200 ml-2 pl-4 space-y-3">
                      {(selectedSession.timeline || []).map((ev, idx) => (
                        <div key={idx} className="relative">
                          <div
                            className={`absolute -left-[22px] top-1 w-2.5 h-2.5 rounded-full border-2 border-white ${
                              ev.type === 'alert'
                                ? 'bg-rose-600 ring-2 ring-rose-100'
                                : ev.type === 'info'
                                ? 'bg-sky-600'
                                : ev.type === 'success'
                                ? 'bg-emerald-600'
                                : 'bg-zinc-400'
                            }`}
                          />
                          <p className="text-xs font-medium text-zinc-950 flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-zinc-500 text-[10px] tabular-nums">
                              {ev.time}
                            </span>
                            <span className="font-semibold">{ev.title}</span>
                          </p>
                          <p className="text-[11px] text-zinc-600 leading-relaxed mt-0.5">
                            {ev.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="h-full bg-white border border-dashed border-zinc-300 rounded-2xl min-h-[420px] flex flex-col items-center justify-center p-8 text-center">
            <User className="w-10 h-10 mb-2 text-zinc-300" aria-hidden="true" />
            <p className="text-sm font-semibold text-zinc-800">Select a patient entry</p>
            <p className="text-xs mt-1 max-w-[280px] text-zinc-500">
              Click any patient in the priority queue to inspect live ECG telemetry, vitals, checklist, and clinical timeline.
            </p>
          </div>
        )}
      </section>
    </div>
  );
};
