import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Inbox,
  Sparkles,
  FileText,
  AlertCircle,
  Clock,
  ArrowRight,
  ShieldCheck,
  Plane,
  Eye,
  X,
  Lock,
} from 'lucide-react';
import { useProviderContext } from './ProviderContext';
import type { ProviderLead, LeadUrgency } from './providerMockData';

export function LeadInboxPage() {
  const navigate = useNavigate();
  const { leads, setSelectedLeadForQuote, updateLeadStatus } = useProviderContext();
  const [filter, setFilter] = useState<'all' | 'new' | 'urgent' | 'quoted'>('all');
  const [activeBriefModal, setActiveBriefModal] = useState<ProviderLead | null>(null);

  const filteredLeads = leads.filter((lead) => {
    if (filter === 'new') return lead.status === 'new_lead';
    if (filter === 'urgent') return lead.urgency === 'urgent' || lead.urgency === 'high';
    if (filter === 'quoted') return lead.status === 'quote_sent' || lead.status === 'quote_drafted';
    return true;
  });

  const handleStartQuote = (lead: ProviderLead) => {
    setSelectedLeadForQuote(lead);
    updateLeadStatus(lead.caseId, 'quote_drafted');
    navigate('/medivoyage/provider/quotes');
  };

  const getUrgencyBadge = (urgency: LeadUrgency) => {
    switch (urgency) {
      case 'urgent':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-300">
            <AlertCircle className="w-3.5 h-3.5 text-rose-500" /> Urgent Attention
          </span>
        );
      case 'high':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-300">
            High Priority
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-300">
            Standard Corridor
          </span>
        );
    }
  };

  const getStatusBadge = (status: ProviderLead['status']) => {
    switch (status) {
      case 'new_lead':
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-zinc-950 text-white">
            New Lead
          </span>
        );
      case 'brief_reviewed':
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-zinc-200 text-zinc-900">
            Brief Reviewed
          </span>
        );
      case 'quote_drafted':
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-100 text-amber-800">
            Quote In Progress
          </span>
        );
      case 'quote_sent':
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-100 text-emerald-800">
            Quote Submitted
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-zinc-100 text-zinc-700">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-zinc-950">
              Inbound Qualified Lead Inbox
            </h1>
            <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs px-2.5 py-0.5 rounded-full font-semibold">
              {filteredLeads.length} Available
            </span>
          </div>
          <p className="text-xs sm:text-sm text-zinc-500 mt-1">
            Cases screened, clinical records attached, and anonymized per MediVoyage Zero-PHI protocols.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 bg-zinc-100 border border-zinc-200 p-1 rounded-xl">
          {(['all', 'new', 'urgent', 'quoted'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors min-h-[38px] cursor-pointer ${
                filter === tab
                  ? 'bg-zinc-950 text-white shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              {tab === 'all' ? 'All Leads' : tab}
            </button>
          ))}
        </div>
      </div>

      {/* Leads List Cards */}
      <div className="space-y-4">
        {filteredLeads.map((lead) => (
          <div
            key={lead.caseId}
            className="bg-white rounded-2xl border border-zinc-200 shadow-2xs p-5 hover:border-zinc-950 transition-colors"
          >
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
              {/* Left Column: Patient & Clinical Intent */}
              <div className="flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-bold text-zinc-950 bg-zinc-100 px-2.5 py-0.5 rounded flex items-center gap-1">
                    <Lock className="w-3 h-3 text-zinc-500" />
                    {lead.patientOpaqueId}
                  </span>
                  <span className="text-xs text-zinc-500">
                    {lead.ageGender} · {lead.originCity}, {lead.originCountry}
                  </span>
                  <span className="text-zinc-300">•</span>
                  <span className="text-xs text-zinc-500 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Received {lead.receivedAt}
                  </span>
                  {getUrgencyBadge(lead.urgency)}
                  {getStatusBadge(lead.status)}
                </div>

                <h2 className="text-base sm:text-lg font-bold text-zinc-950">
                  {lead.targetTreatment}
                </h2>

                <p className="text-xs sm:text-sm text-zinc-600 line-clamp-2">
                  <strong className="text-zinc-800">Urgency Reason: </strong>
                  {lead.urgencyReason}
                </p>

                {/* AI Brief Highlights Banner */}
                <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-bold text-zinc-950">
                      AI Feasibility Score: {lead.aiBrief.aiFeasibilityScore}%
                    </span>
                    <span className="text-zinc-300 hidden sm:inline">|</span>
                    <span className="text-zinc-700 line-clamp-1">
                      {lead.aiBrief.clinicalSummary}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveBriefModal(lead);
                      updateLeadStatus(lead.caseId, 'brief_reviewed');
                    }}
                    className="inline-flex items-center gap-1 text-zinc-950 hover:text-zinc-700 font-bold underline shrink-0 cursor-pointer min-h-[36px]"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Inspect AI Case Brief</span>
                  </button>
                </div>
              </div>

              {/* Right Column: Records & Actions */}
              <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-3 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-zinc-100">
                <div className="text-xs text-zinc-500 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-zinc-400" />
                  <span>{lead.consentedRecords.length} Consented Records</span>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setActiveBriefModal(lead)}
                    className="px-3.5 py-2 rounded-xl border border-zinc-300 hover:bg-zinc-50 hover:border-zinc-950 text-zinc-800 text-xs font-semibold transition-colors min-h-[44px] cursor-pointer"
                  >
                    View Brief
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStartQuote(lead)}
                    className="px-4 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-bold transition-colors flex items-center gap-1.5 min-h-[44px] shadow-xs cursor-pointer"
                  >
                    <span>Create Quote</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}

        {filteredLeads.length === 0 && (
          <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center text-zinc-500 text-sm">
            <Inbox className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
            No leads matching the current filter.
          </div>
        )}
      </div>

      {/* AI Case Brief Modal */}
      {activeBriefModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl border border-zinc-200 my-8 space-y-5">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 border-b border-zinc-200">
              <div>
                <div className="flex items-center gap-2">
                  <span className="bg-zinc-950 text-white text-[10px] font-bold px-2.5 py-0.5 rounded uppercase">
                    AI Case Brief
                  </span>
                  <span className="font-mono text-xs font-bold text-zinc-800">
                    {activeBriefModal.patientOpaqueId}
                  </span>
                  <span className="text-zinc-300">•</span>
                  <span className="text-xs text-zinc-500">
                    Case #{activeBriefModal.caseId}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-zinc-950 mt-1">
                  {activeBriefModal.targetTreatment}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveBriefModal(null)}
                className="p-1 rounded-lg text-zinc-400 hover:text-zinc-950 hover:bg-zinc-100 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* AI Feasibility & Flight Readiness */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-900">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  <span>Clinical Feasibility Score</span>
                </div>
                <div className="text-2xl font-extrabold text-emerald-700 mt-1">
                  {activeBriefModal.aiBrief.aiFeasibilityScore}%
                </div>
                <div className="text-[11px] text-emerald-800 mt-1">
                  High corridor eligibility. Verified against hospital specialty protocols.
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200">
                <div className="flex items-center gap-2 text-xs font-semibold text-zinc-950">
                  <Plane className="w-4 h-4 text-zinc-900" />
                  <span>Travel & Flight Readiness</span>
                </div>
                <div className="text-xs font-medium text-zinc-700 mt-2">
                  {activeBriefModal.aiBrief.flightReadiness}
                </div>
              </div>
            </div>

            {/* Clinical Summary */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                AI Clinical Synthesis
              </h3>
              <div className="bg-zinc-50 rounded-xl p-3 text-xs text-zinc-700 border border-zinc-200">
                {activeBriefModal.aiBrief.clinicalSummary}
              </div>
            </div>

            {/* Key Clinical Biomarkers / Metrics */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                Key Extracted Biomarkers
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {activeBriefModal.aiBrief.keyMetrics.map((metric, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl bg-zinc-100 border border-zinc-200 text-xs text-zinc-900 font-semibold"
                  >
                    {metric}
                  </div>
                ))}
              </div>
            </div>

            {/* Contraindications Checked */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                Clinical Safety & Veto Checks
              </h3>
              <div className="space-y-1">
                {activeBriefModal.aiBrief.contraindicationsChecked.map((check, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs text-zinc-700">
                    <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>{check}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Consented Records Attached */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                Consented Medical Records ({activeBriefModal.consentedRecords.length})
              </h3>
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {activeBriefModal.consentedRecords.map((rec) => (
                  <div
                    key={rec.recordId}
                    className="flex items-center justify-between p-2 rounded-lg bg-zinc-50 border border-zinc-200 text-xs"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <FileText className="w-4 h-4 text-zinc-400 shrink-0" />
                      <span className="font-medium text-zinc-800 truncate">{rec.title}</span>
                      <span className="text-[10px] text-zinc-400">({rec.size})</span>
                    </div>
                    <span className="text-[11px] text-zinc-500 shrink-0">{rec.date}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-4 border-t border-zinc-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setActiveBriefModal(null)}
                className="px-4 py-2 rounded-xl border border-zinc-300 text-zinc-800 text-xs font-semibold hover:bg-zinc-50 min-h-[44px] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const lead = activeBriefModal;
                  setActiveBriefModal(null);
                  handleStartQuote(lead);
                }}
                className="px-5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-bold flex items-center gap-1.5 min-h-[44px] shadow-sm cursor-pointer"
              >
                <span>Draft Hospital Quote</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
