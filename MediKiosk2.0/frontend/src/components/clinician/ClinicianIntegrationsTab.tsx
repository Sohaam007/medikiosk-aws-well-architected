import React from 'react';
import { RefreshCw, ToggleLeft, ToggleRight } from 'lucide-react';
import type { IntegrationCard } from './clinicianTypes';

export interface ClinicianIntegrationsTabProps {
  integrationsData: IntegrationCard[];
  pingingIntegrationId: string | null;
  onToggleIntegration: (integrationId: string) => void;
  onPingIntegration: (integrationId: string) => void;
}

export const ClinicianIntegrationsTab: React.FC<ClinicianIntegrationsTabProps> = ({
  integrationsData,
  pingingIntegrationId,
  onToggleIntegration,
  onPingIntegration,
}) => {
  return (
    <div className="space-y-5">
      {/* Obsidian Boundary Summary Banner */}
      <div className="bg-[#09090B] text-white rounded-2xl p-5 shadow-sm border border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Local and simulated integration boundaries
            </span>
          </div>
          <h2 className="text-lg font-semibold tracking-tight text-white">
            Provider connectivity is not verified
          </h2>
          <p className="text-xs text-zinc-400 mt-1 max-w-2xl">
            ABDM, PM-JAY, hospital/EHR, and communications flows are local, mocked, planned, or provider-capable but unverified in this demo.
          </p>
        </div>

        <div className="flex items-center gap-4 bg-zinc-900 p-3 rounded-xl border border-zinc-800 shrink-0">
          <div>
            <p className="text-[10px] text-zinc-400 font-semibold uppercase tracking-wider">
              External traffic
            </p>
            <p className="text-base font-semibold text-white">None</p>
          </div>
          <div className="border-l border-zinc-800 pl-4">
            <p className="text-[10px] text-zinc-400 font-semibold uppercase tracking-wider">
              Live SLA
            </p>
            <p className="text-base font-semibold text-amber-300">Unavailable</p>
          </div>
        </div>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {integrationsData.map((integration) => {
          const isOperational = integration.status === 'operational';
          const isPinging = pingingIntegrationId === integration.id;

          return (
            <article
              key={integration.id}
              className="bg-white border border-zinc-200 border-t-4 border-t-violet-500 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col justify-between hover:border-zinc-300 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-semibold uppercase tracking-wider bg-[#09090B] text-white px-2 py-0.5 rounded">
                        {integration.id.replace('int_', '').toUpperCase()}
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded">
                        {integration.mode === 'mock'
                          ? 'Mock / Simulated'
                          : integration.mode === 'local'
                          ? 'Local'
                          : integration.mode === 'planned'
                          ? 'Planned'
                          : 'Provider-capable (unverified)'}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-zinc-950 mt-2">
                      {integration.title}
                    </h3>
                    <p className="text-[11px] text-zinc-500 mt-0.5">{integration.subtitle}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleIntegration(integration.id)}
                    title={isOperational ? 'Pause local demo flow' : 'Resume local demo flow'}
                    aria-label={isOperational ? 'Pause local demo flow' : 'Resume local demo flow'}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center p-1 rounded-xl text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 transition-colors cursor-pointer shrink-0"
                  >
                    {isOperational ? (
                      <ToggleRight className="w-7 h-7 text-emerald-600" aria-hidden="true" />
                    ) : (
                      <ToggleLeft className="w-7 h-7 text-zinc-400" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <p className="text-xs text-zinc-600 leading-relaxed mb-3.5">
                  {integration.description}
                </p>

                <div className="space-y-2 mb-4">
                  <div className="flex flex-wrap gap-1.5">
                    {integration.tags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] font-medium bg-zinc-100 text-zinc-700 border border-zinc-200 px-2 py-0.5 rounded-md"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <p className="text-[10px] font-mono text-zinc-400 truncate">
                    Boundary: {integration.gateway}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isOperational ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                  />
                  <span className="text-xs font-medium text-zinc-900">
                    {isOperational ? 'Local flow available' : 'Local flow paused'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onPingIntegration(integration.id)}
                  disabled={isPinging}
                  className="min-h-[34px] bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-800 px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3 h-3 text-zinc-500 ${isPinging ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{isPinging ? 'Checking...' : 'Check local health'}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
