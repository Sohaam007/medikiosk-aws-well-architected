import React from 'react';
import {
  Clock,
  MapPin,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  FlaskConical,
  ArrowRight,
} from 'lucide-react';
import type { StandingOrderResponse } from '../client/types.gen';

export interface StandingOrdersCardProps {
  standingOrders: StandingOrderResponse | null;
  isLoading?: boolean;
  onAcknowledge?: () => void;
  patientLanguage?: string;
}

export const StandingOrdersCard: React.FC<StandingOrdersCardProps> = ({
  standingOrders,
  isLoading = false,
  onAcknowledge,
  patientLanguage = 'hi',
}) => {
  if (isLoading) {
    return (
      <div className="w-full bg-white rounded-3xl border-2 border-slate-200 p-6 shadow-sm space-y-4 animate-pulse text-left">
        <div className="h-6 bg-slate-200 rounded w-1/3" />
        <div className="h-4 bg-slate-200 rounded w-1/2" />
        <div className="space-y-3 pt-3">
          <div className="h-16 bg-slate-100 rounded-2xl" />
          <div className="h-16 bg-slate-100 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!standingOrders || !standingOrders.orders || standingOrders.orders.length === 0) {
    return (
      <div className="w-full bg-white rounded-3xl border-2 border-slate-200 p-5 sm:p-6 shadow-xs text-left flex items-start gap-3">
        <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
        <div>
          <h4 className="font-black text-base text-[#0A0D14]">
            No Pre-Consultation Labs Required / पूर्व-परामर्श जांच आवश्यक नहीं
          </h4>
          <p className="text-xs text-slate-600 font-medium mt-1">
            Standard presentation. Proceed directly to OPD consultation without diagnostic routing delay.
          </p>
        </div>
      </div>
    );
  }

  const { orders, clinical_rationale, estimated_time_saved_minutes, requires_fasting } =
    standingOrders;

  return (
    <div className="w-full bg-white rounded-3xl border-2 border-slate-200 shadow-sm p-5 md:p-6 space-y-5 text-left text-[#0A0D14]">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#0A0D14] text-white flex items-center justify-center shadow-xs shrink-0">
            <FlaskConical className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg md:text-xl font-black text-[#0A0D14] m-0">
                Clinical Standing Orders (CSO)
              </h3>
              <span className="text-[10px] font-extrabold uppercase tracking-wider bg-slate-100 text-[#0A0D14] px-2.5 py-0.5 rounded-full border border-slate-300">
                Pre-Consult Labs
              </span>
            </div>
            <p className="text-xs text-slate-600 font-semibold mt-0.5">
              प्री-कंसल्टेशन लैब जांच और डायग्नोस्टिक रूटिंग
            </p>
          </div>
        </div>

        {/* Time Saved & Fasting Badges */}
        <div className="flex flex-wrap items-center gap-2">
          {estimated_time_saved_minutes > 0 && (
            <div className="bg-emerald-50 text-emerald-950 border border-emerald-300 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-emerald-700" />
              <span>Est. {estimated_time_saved_minutes} min saved</span>
            </div>
          )}

          {requires_fasting ? (
            <span className="bg-amber-50 text-amber-950 border border-amber-300 px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-amber-700" />
              <span>Fasting Sample Required (खाली पेट)</span>
            </span>
          ) : (
            <span className="bg-slate-100 text-slate-800 border border-slate-300 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-slate-600" />
              <span>No Fasting Required</span>
            </span>
          )}
        </div>
      </div>

      {/* Clinical Rationale Box */}
      {clinical_rationale && (
        <div className="p-4 bg-slate-50 border border-slate-200 border-l-4 border-l-[#0A0D14] rounded-2xl flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-[#0A0D14] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700">
              Clinical Rationale / नैदानिक तर्क:
            </span>
            <p className="text-xs md:text-sm font-semibold text-[#0A0D14] leading-relaxed m-0">
              {clinical_rationale}
            </p>
          </div>
        </div>
      )}

      {/* Orders List Grid */}
      <div className="space-y-3">
        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600 block">
          Recommended Pre-Consultation Diagnostic Tests ({orders.length})
        </span>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {orders.map((item) => {
            const isStat = item.urgency.toUpperCase() === 'STAT';

            return (
              <div
                key={item.code}
                className={`p-4 rounded-2xl border-2 flex flex-col justify-between gap-3 transition-all ${
                  isStat
                    ? 'bg-red-50/70 border-red-300'
                    : 'bg-slate-50/70 border-slate-200'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[11px] font-bold bg-white px-2 py-0.5 rounded border border-slate-300 text-[#0A0D14]">
                      {item.code}
                    </span>
                    <span
                      className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                        isStat
                          ? 'bg-red-700 text-white'
                          : 'bg-[#0A0D14] text-white'
                      }`}
                    >
                      {item.urgency}
                    </span>
                  </div>

                  <h4 className="text-sm font-black text-[#0A0D14]">{item.name_en}</h4>
                  <p className="text-xs font-semibold text-slate-600">{item.name_hi}</p>
                </div>

                {/* Bay / Room Location Tag */}
                <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 font-bold text-slate-700">
                    <MapPin className="w-4 h-4 text-[#0A0D14] shrink-0" />
                    <span>Location:</span>
                    <strong className="text-[#0A0D14] font-black">{item.bay_room}</strong>
                  </div>
                  <span className="text-[10px] text-slate-600 font-semibold">
                    {patientLanguage === 'hi' ? 'पहले यहां जाएं' : 'Visit Prior to OPD'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Acknowledge Button with >=48x48px Touch Target */}
      {onAcknowledge && (
        <div className="pt-2">
          <button
            type="button"
            onClick={onAcknowledge}
            className="w-full min-h-[52px] min-w-[48px] px-6 py-3 bg-[#0A0D14] hover:bg-slate-800 text-white font-extrabold text-sm rounded-2xl flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.98] cursor-pointer"
          >
            <span>Proceed with Standing Orders / आदेश स्वीकार करें</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
};

export default StandingOrdersCard;
