import React, { useState, useEffect } from 'react';
import { PlaneTakeoff, Globe, ArrowRight } from 'lucide-react';

export interface CostRange {
  min_usd: number;
  max_usd: number;
  currency?: string;
}

export interface OutboundTherapy {
  therapy_id: string;
  therapy_name: string;
  category: string;
  destination_countries: string[];
  estimated_cost_range_usd: CostRange;
  not_available_in_india?: boolean;
  typical_wait_weeks: number;
  visa_requirement?: string;
  description: string;
  leading_centers: string[];
}

export interface OutboundTherapyViewProps {
  className?: string;
}

export const OutboundTherapyView: React.FC<OutboundTherapyViewProps> = ({
  className = '',
}) => {
  const [therapies, setTherapies] = useState<OutboundTherapy[]>([]);

  useEffect(() => {
    const fetchTherapies = async () => {
      try {
        const res = await fetch('/api/v1/medivoyage/public/outbound/therapies');
        if (res.ok) {
          const data: OutboundTherapy[] = await res.json();
          setTherapies(data);
        }
      } catch (err) {
        console.error('Failed to load outbound therapies:', err);
      }
    };
    fetchTherapies();
  }, []);

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Hero */}
      <div className="rounded-3xl bg-white border border-zinc-200 p-5 sm:p-7 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-zinc-950 px-3 py-1 text-xs font-bold text-white flex items-center gap-1.5">
            <PlaneTakeoff className="w-3.5 h-3.5" />
            Specialized Care Abroad
          </span>
          <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-semibold text-zinc-800 border border-zinc-200">
            Next-Gen Oncology & Rare Disease
          </span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-zinc-950 mt-3 tracking-tight">
          Advanced Global Therapies & Clinical Trials
        </h2>
        <p className="text-sm text-zinc-600 mt-1.5 max-w-2xl leading-relaxed">
          Access cutting-edge treatments with limited domestic availability, including specialized pediatric proton beam therapy, dual-targeted CAR-T clinical trials, and rare genomic disorder therapies in USA, Germany, and Singapore.
        </p>
      </div>

      {/* Therapy Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {therapies.map((therapy) => (
          <div
            key={therapy.therapy_id}
            className="p-5 rounded-2xl bg-white border border-zinc-200 hover:border-zinc-950 hover:shadow-md transition shadow-2xs space-y-4 flex flex-col justify-between"
          >
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-zinc-600 uppercase tracking-wide">
                    {therapy.category.replace('_', ' ').toUpperCase()}
                  </span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-900 border border-zinc-200 font-semibold">
                    Est. Wait: {therapy.typical_wait_weeks} Weeks
                  </span>
                </div>
                <h3 className="text-lg font-bold text-zinc-950 mt-1">
                  {therapy.therapy_name}
                </h3>
                <p className="text-xs text-zinc-600 mt-2 leading-relaxed">
                  {therapy.description}
                </p>
              </div>

              <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-200 flex items-center justify-between text-xs">
                <div>
                  <span className="text-zinc-500 block text-[10px]">Estimated Global Cost:</span>
                  <span className="text-sm font-bold text-zinc-950">
                    ${therapy.estimated_cost_range_usd.min_usd.toLocaleString()} - ${therapy.estimated_cost_range_usd.max_usd.toLocaleString()} USD
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-zinc-500 block text-[10px]">Destinations:</span>
                  <span className="text-xs font-bold text-zinc-950">
                    {(therapy.destination_countries ?? []).join(' · ')}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-[11px] font-semibold text-zinc-500 block mb-1">
                  Leading International Centers:
                </span>
                <ul className="space-y-1 text-xs text-zinc-700">
                  {(therapy.leading_centers ?? []).map((center: string, idx: number) => (
                    <li key={idx} className="flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-zinc-900 shrink-0" />
                      <span>{center}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                alert(`Requested specialized referral evaluation for ${therapy.therapy_name}. A medical case officer will review your records.`);
              }}
              className="w-full min-h-[44px] py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
            >
              <span>Explore Eligibility & Clinical Review</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
