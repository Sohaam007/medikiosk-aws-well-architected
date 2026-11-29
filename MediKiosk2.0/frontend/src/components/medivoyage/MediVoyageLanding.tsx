import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Compass,
  Globe,
  PlaneTakeoff,
} from 'lucide-react';
import { DomesticHubExplorer } from './DomesticHubExplorer';
import { InboundMedicalTourism } from './InboundMedicalTourism';
import { OutboundTherapyView } from './OutboundTherapyView';

export type MediVoyageGateway = 'domestic' | 'inbound' | 'outbound';

export const MediVoyageLanding: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const initialGateway: MediVoyageGateway =
    tabParam === 'inbound' || tabParam === 'outbound' || tabParam === 'domestic'
      ? tabParam
      : 'domestic';

  const [activeGateway, setActiveGateway] = useState<MediVoyageGateway>(initialGateway);

  useEffect(() => {
    if (tabParam === 'inbound' || tabParam === 'outbound' || tabParam === 'domestic') {
      setActiveGateway(tabParam);
    }
  }, [tabParam]);

  const handleSelectGateway = (gw: MediVoyageGateway) => {
    setActiveGateway(gw);
    setSearchParams({ tab: gw });
  };

  return (
    <div className="min-h-full bg-white text-zinc-950 flex flex-col justify-between selection:bg-blue-600 selection:text-white">
      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full space-y-6">
        {/* Gateway Navigation Pill Bar */}
        <div
          role="tablist"
          aria-label="MediVoyage care corridors"
          className="flex flex-wrap items-center justify-center gap-1.5 p-1.5 bg-sky-50/60 border border-sky-200/80 rounded-2xl max-w-4xl mx-auto shadow-2xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeGateway === 'domestic'}
            onClick={() => handleSelectGateway('domestic')}
            className={`min-h-[48px] flex-1 min-w-[210px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition flex items-center justify-center gap-2 cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-600/30 ${
              activeGateway === 'domestic'
                ? 'bg-[#0A0D14] text-white shadow-sm ring-2 ring-blue-600/25'
                : 'text-slate-700 hover:text-[#0A0D14] hover:bg-white'
            }`}
          >
            <Compass
              className={`w-4 h-4 shrink-0 ${activeGateway === 'domestic' ? 'text-sky-400' : 'text-blue-600'}`}
              aria-hidden="true"
            />
            <span>🇮🇳 Within India (Inter-State)</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeGateway === 'inbound'}
            onClick={() => handleSelectGateway('inbound')}
            className={`min-h-[48px] flex-1 min-w-[210px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition flex items-center justify-center gap-2 cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-600/30 ${
              activeGateway === 'inbound'
                ? 'bg-[#0A0D14] text-white shadow-sm ring-2 ring-emerald-500/25'
                : 'text-slate-700 hover:text-[#0A0D14] hover:bg-white'
            }`}
          >
            <Globe
              className={`w-4 h-4 shrink-0 ${activeGateway === 'inbound' ? 'text-emerald-400' : 'text-emerald-600'}`}
              aria-hidden="true"
            />
            <span>🌍 Care in India (Inbound)</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeGateway === 'outbound'}
            onClick={() => handleSelectGateway('outbound')}
            className={`min-h-[48px] flex-1 min-w-[210px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition flex items-center justify-center gap-2 cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-600/30 ${
              activeGateway === 'outbound'
                ? 'bg-[#0A0D14] text-white shadow-sm ring-2 ring-indigo-500/25'
                : 'text-slate-700 hover:text-[#0A0D14] hover:bg-white'
            }`}
          >
            <PlaneTakeoff
              className={`w-4 h-4 shrink-0 ${activeGateway === 'outbound' ? 'text-indigo-400' : 'text-indigo-600'}`}
              aria-hidden="true"
            />
            <span>✈️ Advanced Care Abroad</span>
          </button>
        </div>

        {/* Verified Bengal Care Corridor & Community Insights Link */}
        <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-emerald-900">
              Verified Bengal Care Corridor · Community Hospital Insights
            </p>
            <p className="text-xs text-slate-700 mt-0.5">
              Compare District vs. Kolkata hospitals (OPD waits, Swasthya Sathi &amp; PM-JAY honor rates, and AI-synthesized family briefs).
            </p>
          </div>
          <Link
            to="/community"
            className="min-h-[44px] shrink-0 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center justify-center transition"
          >
            Open /community Hub
          </Link>
        </div>

        {/* Gateway Dynamic Views */}
        {activeGateway === 'domestic' && <DomesticHubExplorer />}
        {activeGateway === 'inbound' && <InboundMedicalTourism />}
        {activeGateway === 'outbound' && <OutboundTherapyView />}
      </main>
    </div>
  );
};
