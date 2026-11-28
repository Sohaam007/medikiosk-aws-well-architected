import { useNavigate } from 'react-router-dom';
import {
  Inbox,
  FileSpreadsheet,
  CalendarCheck,
  TrendingUp,
  Clock,
  ArrowRight,
  Sparkles,
  Video,
  CheckCircle2,
  AlertCircle,
  FileText,
} from 'lucide-react';
import { useProviderContext } from './ProviderContext';

export function ProviderDashboard() {
  const navigate = useNavigate();
  const {
    activeHospital,
    leads,
    quotes,
    appointments,
    stats,
    setSelectedLeadForQuote,
  } = useProviderContext();

  const handleReviewLead = (lead: typeof leads[0]) => {
    setSelectedLeadForQuote(lead);
    navigate('/medivoyage/provider/quotes');
  };

  const getUrgencyBadge = (urgency: string) => {
    switch (urgency) {
      case 'urgent':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <AlertCircle className="w-3 h-3 text-rose-500" /> Urgent
          </span>
        );
      case 'high':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            High Priority
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
            Standard
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-zinc-950 text-white text-[10px] font-bold px-2.5 py-0.5 rounded uppercase tracking-wider">
              Hospital Operations Console
            </span>
            <span className="text-zinc-400">·</span>
            <span className="text-xs text-emerald-700 font-semibold">Live Desk</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-zinc-950 mt-1.5">
            {activeHospital.name}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 mt-0.5">
            {activeHospital.department} · Managed by {activeHospital.coordinatorName}
          </p>
        </div>

        {/* Quick Action CTA Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/medivoyage/provider/leads')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-zinc-300 hover:border-zinc-950 text-zinc-950 text-xs font-bold shadow-2xs transition-colors min-h-[48px] cursor-pointer"
          >
            <Inbox className="w-4 h-4" />
            <span>Lead Inbox ({leads.length})</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/medivoyage/provider/quotes')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-bold shadow-sm transition-colors min-h-[48px] cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Create Line-Item Quote</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Inbound Leads */}
        <div className="bg-zinc-950 text-white rounded-2xl border border-zinc-900 p-4 shadow-sm">
          <div className="flex items-center justify-between text-zinc-400 text-xs font-medium">
            <span>Inbound Qualified Leads</span>
            <Inbox className="w-4 h-4 text-zinc-300" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-white">
              {leads.length}
            </span>
            <span className="text-xs text-emerald-400 font-medium">
              +{leads.filter((l) => l.status === 'new_lead').length} new
            </span>
          </div>
          <div className="mt-2 text-[11px] text-zinc-400">
            Validated by MediVoyage Clinical AI
          </div>
        </div>

        {/* Card 2: Pending Quotes */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between text-zinc-500 text-xs font-medium">
            <span>Hospital Quotes</span>
            <FileSpreadsheet className="w-4 h-4 text-zinc-900" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-zinc-950">
              {quotes.length}
            </span>
            <span className="text-xs text-amber-700 font-medium">
              {quotes.filter((q) => q.status === 'draft').length} draft
            </span>
          </div>
          <div className="mt-2 text-[11px] text-zinc-400">
            Total Pipeline: {stats.acceptedVolumeUSD}
          </div>
        </div>

        {/* Card 3: Scheduled Consults */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between text-zinc-500 text-xs font-medium">
            <span>Upcoming Teleconsults</span>
            <CalendarCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-zinc-950">
              {appointments.length}
            </span>
            <span className="text-xs text-emerald-700 font-medium">Today: 1 active</span>
          </div>
          <div className="mt-2 text-[11px] text-zinc-400">
            Pre-travel surgical evaluations
          </div>
        </div>

        {/* Card 4: Conversion & SLA */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between text-zinc-500 text-xs font-medium">
            <span>Lead Conversion</span>
            <TrendingUp className="w-4 h-4 text-zinc-900" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-zinc-950">
              {stats.conversionRate}
            </span>
            <span className="text-xs text-zinc-500 flex items-center gap-0.5">
              <Clock className="w-3 h-3" /> {stats.avgResponseTimeHours} SLA
            </span>
          </div>
          <div className="mt-2 text-[11px] text-zinc-400">
            Above corridor benchmark (32%)
          </div>
        </div>
      </div>

      {/* Main Grid: Recent Inbound Leads + Upcoming Consultations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Inbound Leads Table */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-zinc-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="p-4 border-b border-zinc-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-zinc-950">
                Inbound Qualified Leads
              </h2>
              <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs px-2 py-0.5 rounded-full font-semibold">
                AI Verified
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/medivoyage/provider/leads')}
              className="text-xs text-zinc-950 hover:underline font-bold flex items-center gap-1 cursor-pointer"
            >
              View All ({leads.length}) <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 text-zinc-500 uppercase tracking-wider text-[10px] border-b border-zinc-200">
                <tr>
                  <th className="px-4 py-3">Patient / Origin</th>
                  <th className="px-4 py-3">Target Procedure</th>
                  <th className="px-4 py-3">Urgency</th>
                  <th className="px-4 py-3">AI Match</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {leads.slice(0, 4).map((lead) => (
                  <tr key={lead.caseId} className="hover:bg-zinc-50/80 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-zinc-950 font-mono">
                        {lead.patientOpaqueId}
                      </div>
                      <div className="text-[11px] text-zinc-500">
                        {lead.ageGender} · {lead.originCity}, {lead.originCountry}
                      </div>
                      <div className="text-[10px] text-zinc-400 mt-0.5">
                        Received {lead.receivedAt}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-zinc-900 line-clamp-1">
                        {lead.targetTreatment}
                      </div>
                      <div className="text-[11px] text-zinc-500 flex items-center gap-1 mt-0.5">
                        <FileText className="w-3 h-3 text-zinc-400" />
                        {lead.consentedRecords.length} records attached
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {getUrgencyBadge(lead.urgency)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 font-semibold text-emerald-700">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                        <span>{lead.aiBrief.aiFeasibilityScore}%</span>
                      </div>
                      <div className="text-[10px] text-zinc-400">Feasibility</div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleReviewLead(lead)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-950 text-white hover:bg-zinc-800 font-semibold text-xs transition-colors min-h-[38px] cursor-pointer"
                      >
                        <span>Build Quote</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Col: Upcoming Virtual Consultations */}
        <div className="bg-white rounded-2xl border border-zinc-200 shadow-2xs p-4 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
            <h2 className="text-sm sm:text-base font-bold text-zinc-950">
              Virtual Consultations
            </h2>
            <button
              type="button"
              onClick={() => navigate('/medivoyage/provider/appointments')}
              className="text-xs text-zinc-950 hover:underline font-bold cursor-pointer"
            >
              Calendar
            </button>
          </div>

          <div className="mt-3 space-y-3 flex-1">
            {appointments.map((apt) => (
              <div
                key={apt.appointmentId}
                className="p-3 rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-white transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-bold text-zinc-800">
                    {apt.patientOpaqueId}
                  </span>
                  {apt.status === 'patient_checked_in' ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                      Patient Checked-In
                    </span>
                  ) : (
                    <span className="text-[10px] text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded-full">
                      Scheduled
                    </span>
                  )}
                </div>

                <div className="mt-1.5 font-semibold text-zinc-950 text-xs">
                  {apt.doctorName}
                </div>
                <div className="text-[11px] text-zinc-500 line-clamp-1">
                  {apt.procedureTarget}
                </div>

                <div className="mt-2 flex items-center justify-between pt-2 border-t border-zinc-200/70 text-[11px]">
                  <span className="text-zinc-600 font-medium">{apt.scheduledTime}</span>
                  <a
                    href={apt.meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-zinc-950 hover:underline font-bold"
                  >
                    <Video className="w-3 h-3" />
                    <span>Join Room</span>
                  </a>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-zinc-200 text-center">
            <button
              type="button"
              onClick={() => navigate('/medivoyage/provider/appointments')}
              className="w-full py-2 px-3 text-xs font-bold text-zinc-950 bg-zinc-100 hover:bg-zinc-200 rounded-xl transition-colors min-h-[44px] cursor-pointer"
            >
              Manage Consultation Slots
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
