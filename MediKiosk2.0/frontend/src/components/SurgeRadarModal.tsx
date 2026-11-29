import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  TrendingUp,
  Clock,
  ShieldCheck,
  RefreshCw,
  Users,
  Flame,
} from 'lucide-react';
import { getSurgeRadarApiAnalyticsSurgeRadarGet } from '../client/sdk.gen';
import type { SurgeRadarResponse } from '../client/types.gen';
import { ModernModal, ModernTooltip } from './common';
import { hasJsonData, isBackendUnavailable } from '../utils/apiFallback';

function buildOfflineSurgeRadarData(): SurgeRadarResponse {
  return {
    timestamp: new Date().toISOString(),
    total_active_intakes: 14,
    vitals_escalation_rate: 18.2,
    overall_surge_alert: false,
    department_loads: [
      {
        department: 'general',
        display_name: 'General Medicine OPD',
        active_queue_count: 6,
        predicted_wait_minutes: 45,
      },
      {
        department: 'cardiology',
        display_name: 'Cardiology & Chest Clinic',
        active_queue_count: 4,
        predicted_wait_minutes: 32,
      },
      {
        department: 'pediatrics',
        display_name: 'Paediatrics & Neonatology',
        active_queue_count: 2,
        predicted_wait_minutes: 15,
      },
      {
        department: 'emergency',
        display_name: 'Emergency & Resuscitation',
        active_queue_count: 2,
        predicted_wait_minutes: 8,
      },
    ],
    syndromic_clusters: [
      {
        cluster_name: 'acute_respiratory',
        display_title: 'Acute Respiratory / ILI (Influenza-like Illness)',
        count_last_24h: 9,
        threshold: 12,
        surge_alert: false,
      },
      {
        cluster_name: 'febrile_vector_dengue',
        display_title: 'Febrile Vector-Borne (Dengue / Malaria)',
        count_last_24h: 6,
        threshold: 10,
        surge_alert: false,
      },
      {
        cluster_name: 'cardiac_chest_pain',
        display_title: 'Acute Coronary / Severe Cardiac Chest Pain',
        count_last_24h: 4,
        threshold: 8,
        surge_alert: false,
      },
      {
        cluster_name: 'gastrointestinal',
        display_title: 'Acute Gastrointestinal / Diarrheal Enteric',
        count_last_24h: 3,
        threshold: 15,
        surge_alert: false,
      },
    ],
  };
}

interface SurgeRadarModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SurgeRadarModal: React.FC<SurgeRadarModalProps> = ({ isOpen, onClose }) => {
  const [data, setData] = useState<SurgeRadarResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isStaticDemo, setIsStaticDemo] = useState<boolean>(false);

  const fetchRadarData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getSurgeRadarApiAnalyticsSurgeRadarGet();
      if (hasJsonData(res)) {
        setData(res.data);
        setIsStaticDemo(false);
        return;
      }
      if (isBackendUnavailable(res.response, res.error, res.data)) {
        setData(buildOfflineSurgeRadarData());
        setIsStaticDemo(true);
        return;
      }
      setData(buildOfflineSurgeRadarData());
      setIsStaticDemo(true);
    } catch {
      setData(buildOfflineSurgeRadarData());
      setIsStaticDemo(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      void fetchRadarData();
    }
  }, [isOpen]);

  const modalFooter = (
    <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-3">
      <span className="text-[11px] text-zinc-500 font-medium tabular-nums">
        {isStaticDemo ? 'Static Demo · Cached Telemetry' : 'k-Anonymous Zero-PHI Telemetry'} · Refreshed: {data?.timestamp?.slice(11, 19) || '--:--:--'} UTC
      </span>
      <div className="flex items-center gap-2">
        <ModernTooltip content="Fetch real-time cluster telemetry" placement="top">
          <button
            type="button"
            onClick={fetchRadarData}
            disabled={loading}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white hover:bg-zinc-100 text-zinc-900 border border-zinc-300 flex items-center justify-center transition active:scale-[0.98] cursor-pointer disabled:opacity-50"
            aria-label="Refresh Telemetry"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 mr-1.5 text-sky-600 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span className="text-xs font-semibold">Refresh</span>
          </button>
        </ModernTooltip>

        <button
          type="button"
          onClick={onClose}
          className="min-h-[40px] px-5 py-2 rounded-xl bg-[#09090B] hover:bg-zinc-800 text-white font-semibold text-xs transition active:scale-[0.98] shadow-xs cursor-pointer"
        >
          Close Radar / बंद करें
        </button>
      </div>
    </div>
  );

  return (
    <ModernModal
      isOpen={isOpen}
      onClose={onClose}
      variant="neutral"
      maxWidth="3xl"
      closedBy="any"
      title="Surge & Outbreak Intelligence"
      subtitle="Epidemiological Command Radar / महामारी निगरानी"
      icon={<TrendingUp className="w-5 h-5 text-sky-400" />}
      footer={modalFooter}
      className="!bg-white !text-zinc-900 !border !border-zinc-200 !shadow-2xl [&>header]:!bg-[#09090B] [&>header]:!text-white [&>header]:!border-b [&>header]:!border-zinc-800 [&>header_p]:!text-zinc-400 [&>header>button]:!text-zinc-300 [&>header>button:hover]:!bg-zinc-800 [&>header>button:hover]:!text-white [&>header>div>div:first-child]:!bg-zinc-900 [&>header>div>div:first-child]:!border-zinc-700 [&>footer]:!bg-zinc-50 [&>footer]:!border-t [&>footer]:!border-zinc-200"
      bodyClassName="bg-white"
    >
      <div className="space-y-5 text-left">
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 text-xs font-semibold">
            {error}
          </div>
        )}

        {/* Top Key Metrics Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="p-4 bg-zinc-50/80 rounded-2xl border border-zinc-200">
            <div className="flex items-center justify-between text-zinc-600 mb-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider">Active Intakes</span>
              <span className="w-7 h-7 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center">
                <Users className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
              </span>
            </div>
            <div className="text-3xl font-bold text-zinc-950 tabular-nums">
              {data?.total_active_intakes ?? 0}
            </div>
            <div className="text-[11px] text-zinc-500 mt-1">Across all hospital wards</div>
          </div>

          <div className="p-4 bg-zinc-50/80 rounded-2xl border border-zinc-200">
            <div className="flex items-center justify-between text-zinc-600 mb-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider">NEWS2 Veto Rate</span>
              <span className="w-7 h-7 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-center">
                <Flame className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />
              </span>
            </div>
            <div className="text-3xl font-bold text-zinc-950 tabular-nums">
              {data?.vitals_escalation_rate ?? 0}%
            </div>
            <div className="text-[11px] text-zinc-500 mt-1">Physiological emergencies</div>
          </div>

          <div className="p-4 bg-zinc-50/80 rounded-2xl border border-zinc-200">
            <div className="flex items-center justify-between text-zinc-600 mb-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider">Outbreak Status</span>
              <span
                className={`w-7 h-7 rounded-lg border flex items-center justify-center ${
                  data?.overall_surge_alert
                    ? 'bg-rose-50 border-rose-200'
                    : 'bg-emerald-50 border-emerald-200'
                }`}
              >
                {data?.overall_surge_alert ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                )}
              </span>
            </div>
            <div
              className={`text-2xl font-bold tracking-tight ${
                data?.overall_surge_alert ? 'text-rose-700' : 'text-emerald-700'
              }`}
            >
              {data?.overall_surge_alert ? 'SURGE WARNING' : 'NOMINAL'}
            </div>
            <div className="text-[11px] text-zinc-500 mt-1">k-Anonymous surveillance</div>
          </div>
        </div>

        {/* Section 1: Real-time Department Congestion Bars */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-bold text-zinc-900 uppercase tracking-wider flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#09090B] text-white flex items-center justify-center">
                <Clock className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
              </span>
              <span>Real-Time Department Congestion &amp; Wait Times</span>
            </h4>
            <div className="flex items-center gap-2 text-[10px] font-semibold text-zinc-500">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> &lt;50%
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-500" /> 50–80%
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-rose-600" /> &gt;80%
              </span>
            </div>
          </div>

          <div className="space-y-2">
            {data?.department_loads.map((dept, i) => {
              const maxScale = 10;
              const fillPercent = Math.min(
                100,
                Math.round((dept.active_queue_count / maxScale) * 100)
              );
              const isHigh = fillPercent > 80;
              const isModerate = fillPercent >= 50 && fillPercent <= 80;

              const barColorClass = isHigh
                ? 'bg-rose-600'
                : isModerate
                ? 'bg-amber-500'
                : 'bg-emerald-500';

              const badgeClass = isHigh
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : isModerate
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200';

              return (
                <div
                  key={dept.department || i}
                  className="p-3 bg-white rounded-xl border border-zinc-200 space-y-2 shadow-2xs"
                >
                  <div className="flex flex-wrap justify-between items-center gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-zinc-900">{dept.display_name}</span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border tabular-nums ${badgeClass}`}
                      >
                        {fillPercent}% load
                      </span>
                    </div>
                    <span className="text-zinc-700 font-semibold tabular-nums">
                      {dept.active_queue_count} in queue · ~{dept.predicted_wait_minutes}m wait
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-zinc-100 rounded-full overflow-hidden border border-zinc-200/70">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${barColorClass}`}
                      style={{ width: `${Math.max(8, fillPercent)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Section 2: Syndromic Outbreak Surveillance Clusters */}
        <div className="space-y-2.5">
          <h4 className="text-xs font-bold text-zinc-900 uppercase tracking-wider flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
            </span>
            <span>Syndromic Outbreak Surveillance Clusters (24h Window)</span>
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {data?.syndromic_clusters.map((cluster, i) => {
              const ratioPercent = Math.min(
                100,
                Math.round((cluster.count_last_24h / Math.max(1, cluster.threshold)) * 100)
              );
              return (
                <div
                  key={cluster.cluster_name || i}
                  className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 ${
                    cluster.surge_alert
                      ? 'bg-rose-50 border-rose-300 text-rose-950'
                      : 'bg-zinc-50/70 border-zinc-200 text-zinc-900'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-zinc-950 leading-snug">
                        {cluster.display_title}
                      </div>
                      <div className="text-[11px] text-zinc-600 font-medium mt-1 tabular-nums">
                        24h Count: <strong className="text-zinc-900">{cluster.count_last_24h}</strong> / Threshold:{' '}
                        {cluster.threshold}
                      </div>
                    </div>
                    {cluster.surge_alert ? (
                      <span className="px-2 py-0.5 bg-rose-600 text-white text-[10px] font-bold rounded-full uppercase shrink-0">
                        SURGE
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold rounded-full uppercase shrink-0">
                        SAFE
                      </span>
                    )}
                  </div>
                  <div className="w-full h-1.5 bg-zinc-200/80 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        cluster.surge_alert
                          ? 'bg-rose-600'
                          : ratioPercent >= 75
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.max(8, ratioPercent)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </ModernModal>
  );
};
