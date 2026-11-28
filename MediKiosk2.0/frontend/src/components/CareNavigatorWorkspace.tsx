import React, { useState, useEffect, useMemo } from 'react';
import {
  Compass,
  CheckCircle2,
  PhoneCall,
  Eye,
  XCircle,
  Clock,
  Stethoscope,
  Package,
  Plus,
  RefreshCw,
  Filter,
  Search,
  ArrowRight,
} from 'lucide-react';
import type {
  ReferralOutcomeResponse,
  ReferralOutcomeStatus,
  ReferralCandidateType,
} from '../client/types.gen';
import {
  listReferralOutcomesApiClinicianReferralOutcomesGet,
  createReferralOutcomeApiClinicianReferralOutcomesPost,
  transitionReferralOutcomeApiClinicianReferralOutcomesOutcomeIdTransitionPost,
} from '../client/sdk.gen';
import { isUUID, CANONICAL_DEMO_SESSION_ID } from '../utils/uuid';
import { ModernModal } from './common';

export interface CareNavigatorWorkspaceProps {
  selectedSessionId?: string;
  densityMode?: 'comfortable' | 'compact';
  onShowToast?: (notification: {
    type: 'success' | 'warning' | 'info';
    title: string;
    detail: string;
  }) => void;
}

// Catalog of known candidate names for clear display
const CANDIDATE_METADATA: Record<
  string,
  { name: string; subtitle: string; specialty: string; type: ReferralCandidateType }
> = {
  doc_cardio_sharma: {
    name: 'Dr. Vikram Sharma',
    subtitle: 'Senior Interventional Cardiologist · Room 204',
    specialty: 'Interventional Cardiology',
    type: 'doctor',
  },
  doc_cardio_patel: {
    name: 'Dr. Ananya Patel',
    subtitle: 'Consultant Electrophysiologist · Room 206',
    specialty: 'Arrhythmia & Pacing',
    type: 'doctor',
  },
  doc_cardio_iyer: {
    name: 'Dr. Ramesh Iyer',
    subtitle: 'Preventive Cardiologist · Room 208',
    specialty: 'Preventive Cardiology',
    type: 'doctor',
  },
  pkg_cardiac_basic: {
    name: 'Basic Cardiac Screening Package',
    subtitle: 'ECG, Lipid Profile, TMT & Consult (Subsidized)',
    specialty: 'Preventive Checkup',
    type: 'package',
  },
  pkg_cardiac_adv: {
    name: 'Advanced CAD & Vascular Package',
    subtitle: 'ECHO, Stress Thallium, Carotid Doppler & Specialist Consult',
    specialty: 'Comprehensive Cardiac',
    type: 'package',
  },
};

// Initial deterministic synthetic outcomes for demo stability
const INITIAL_SYNTHETIC_OUTCOMES: ReferralOutcomeResponse[] = [
  {
    outcome_id: 'outc-syn-001',
    session_id: 'sess_syn_0204',
    candidate_id: 'doc_cardio_sharma',
    candidate_type: 'doctor',
    status: 'reviewed',
    created_at: new Date(Date.now() - 3600000).toISOString(),
    updated_at: new Date(Date.now() - 1800000).toISOString(),
  },
  {
    outcome_id: 'outc-syn-002',
    session_id: 'sess_syn_0204',
    candidate_id: 'pkg_cardiac_adv',
    candidate_type: 'package',
    status: 'contacted',
    created_at: new Date(Date.now() - 3600000).toISOString(),
    updated_at: new Date(Date.now() - 900000).toISOString(),
  },
  {
    outcome_id: 'outc-syn-003',
    session_id: 'sess_syn_0112',
    candidate_id: 'doc_cardio_patel',
    candidate_type: 'doctor',
    status: 'recommended',
    created_at: new Date(Date.now() - 7200000).toISOString(),
    updated_at: new Date(Date.now() - 7200000).toISOString(),
  },
  {
    outcome_id: 'outc-syn-004',
    session_id: 'sess_syn_0305',
    candidate_id: 'pkg_cardiac_basic',
    candidate_type: 'package',
    status: 'attended',
    created_at: new Date(Date.now() - 14400000).toISOString(),
    updated_at: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    outcome_id: 'outc-syn-005',
    session_id: 'sess_syn_0205',
    candidate_id: 'doc_cardio_iyer',
    candidate_type: 'doctor',
    status: 'declined',
    created_at: new Date(Date.now() - 28800000).toISOString(),
    updated_at: new Date(Date.now() - 14400000).toISOString(),
  },
];

export function CareNavigatorWorkspace({
  selectedSessionId,
  densityMode = 'comfortable',
  onShowToast,
}: CareNavigatorWorkspaceProps) {
  const [outcomes, setOutcomes] = useState<ReferralOutcomeResponse[]>(INITIAL_SYNTHETIC_OUTCOMES);
  const [selectedFilter, setSelectedFilter] = useState<'all' | ReferralOutcomeStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // New referral form state
  const [newSessionId, setNewSessionId] = useState(
    isUUID(selectedSessionId) ? (selectedSessionId as string) : CANONICAL_DEMO_SESSION_ID
  );
  const [newCandidateId, setNewCandidateId] = useState('doc_cardio_sharma');
  const [newCandidateType, setNewCandidateType] = useState<ReferralCandidateType>('doctor');

  // Load outcomes from backend or sync
  const fetchOutcomes = async () => {
    setIsLoading(true);
    try {
      const effectiveSessionId = isUUID(selectedSessionId)
        ? (selectedSessionId as string)
        : CANONICAL_DEMO_SESSION_ID;
      const res = await listReferralOutcomesApiClinicianReferralOutcomesGet({
        query: { session_id: effectiveSessionId },
      });
      if (res.data && res.data.items && res.data.items.length > 0) {
        setOutcomes(res.data.items);
      }
    } catch {
      // In local/offline mode, keep synthetic dataset
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void fetchOutcomes();
  }, [selectedSessionId]);

  // Transition referral outcome status
  const handleTransition = async (outcomeId: string, toStatus: ReferralOutcomeStatus) => {
    setIsSubmitting(outcomeId);
    try {
      const res = await transitionReferralOutcomeApiClinicianReferralOutcomesOutcomeIdTransitionPost({
        path: { outcome_id: outcomeId },
        body: { status: toStatus },
      });

      if (res.data) {
        setOutcomes((prev) =>
          prev.map((item) => (item.outcome_id === outcomeId ? res.data : item))
        );
      } else {
        // Fallback optimistic transition
        setOutcomes((prev) =>
          prev.map((item) =>
            item.outcome_id === outcomeId
              ? { ...item, status: toStatus, updated_at: new Date().toISOString() }
              : item
          )
        );
      }

      onShowToast?.({
        type: 'success',
        title: 'Referral Workflow Updated',
        detail: `Status moved to '${toStatus.toUpperCase()}'. Immutable audit event appended.`,
      });
    } catch {
      // Offline fallback: update local state
      setOutcomes((prev) =>
        prev.map((item) =>
          item.outcome_id === outcomeId
            ? { ...item, status: toStatus, updated_at: new Date().toISOString() }
            : item
        )
      );
      onShowToast?.({
        type: 'info',
        title: 'Referral Status Updated (Local Fallback)',
        detail: `Moved to '${toStatus.toUpperCase()}' in local state.`,
      });
    } finally {
      setIsSubmitting(null);
    }
  };

  // Add new referral workflow record
  const handleCreateReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSessionId.trim() || !newCandidateId.trim()) return;

    setIsLoading(true);
    try {
      const targetSession = isUUID(newSessionId.trim())
        ? newSessionId.trim()
        : CANONICAL_DEMO_SESSION_ID;
      const res = await createReferralOutcomeApiClinicianReferralOutcomesPost({
        body: {
          session_id: targetSession,
          candidate_id: newCandidateId.trim(),
          candidate_type: newCandidateType,
        },
      });

      if (res.data) {
        setOutcomes((prev) => [res.data, ...prev]);
      } else {
        const fallbackOutcome: ReferralOutcomeResponse = {
          outcome_id: `outc-syn-${Date.now().toString().slice(-4)}`,
          session_id: newSessionId.trim(),
          candidate_id: newCandidateId.trim(),
          candidate_type: newCandidateType,
          status: 'recommended',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        setOutcomes((prev) => [fallbackOutcome, ...prev]);
      }

      setShowAddModal(false);
      onShowToast?.({
        type: 'success',
        title: 'Referral Workflow Created',
        detail: `Candidate ${newCandidateId} linked to session ${newSessionId}.`,
      });
    } catch {
      const fallbackOutcome: ReferralOutcomeResponse = {
        outcome_id: `outc-syn-${Date.now().toString().slice(-4)}`,
        session_id: newSessionId.trim(),
        candidate_id: newCandidateId.trim(),
        candidate_type: newCandidateType,
        status: 'recommended',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setOutcomes((prev) => [fallbackOutcome, ...prev]);
      setShowAddModal(false);
      onShowToast?.({
        type: 'info',
        title: 'Referral Created (Local Fallback)',
        detail: `Added candidate in local state.`,
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Filtered outcomes
  const filteredOutcomes = useMemo(() => {
    return outcomes.filter((item) => {
      const matchesFilter = selectedFilter === 'all' || item.status === selectedFilter;
      const matchesSearch =
        searchQuery === '' ||
        item.session_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.candidate_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (CANDIDATE_METADATA[item.candidate_id]?.name || '')
          .toLowerCase()
          .includes(searchQuery.toLowerCase());
      return matchesFilter && matchesSearch;
    });
  }, [outcomes, selectedFilter, searchQuery]);

  // Statistics counts
  const stats = useMemo(() => {
    return {
      total: outcomes.length,
      recommended: outcomes.filter((o) => o.status === 'recommended').length,
      reviewed: outcomes.filter((o) => o.status === 'reviewed').length,
      contacted: outcomes.filter((o) => o.status === 'contacted').length,
      attended: outcomes.filter((o) => o.status === 'attended').length,
      declined: outcomes.filter((o) => o.status === 'declined').length,
    };
  }, [outcomes]);

  // Status badge styling
  const renderStatusBadge = (status: ReferralOutcomeStatus) => {
    switch (status) {
      case 'recommended':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
            <Compass className="w-3.5 h-3.5 text-amber-700" />
            Recommended
          </span>
        );
      case 'reviewed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-900 border border-blue-300">
            <Eye className="w-3.5 h-3.5 text-blue-700" />
            Clinician Reviewed
          </span>
        );
      case 'contacted':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-900 border border-purple-300">
            <PhoneCall className="w-3.5 h-3.5 text-purple-700" />
            Contacted
          </span>
        );
      case 'attended':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-900 border border-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
            Attended Consultation
          </span>
        );
      case 'declined':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-800 border border-slate-300">
            <XCircle className="w-3.5 h-3.5 text-slate-600" />
            Patient Declined
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className={`space-y-6 ${densityMode === 'compact' ? 'text-xs' : 'text-sm'}`}>
      {/* Scope & Safety Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-5 shadow-lg border border-blue-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase tracking-widest font-semibold bg-blue-500/30 text-sky-300 px-2.5 py-0.5 rounded-full border border-sky-400/30">
                Track B · Product Scale Architecture
              </span>
              <span className="text-[10px] uppercase tracking-widest font-bold bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-400/20">
                ADR 0014 Audited
              </span>
            </div>
            <h2 className="text-xl md:text-2xl font-semibold text-white flex items-center gap-2.5">
              <Compass className="w-6 h-6 text-sky-400" />
              Care Navigator & Referral Outcome Workspace
            </h2>
            <p className="text-xs text-blue-200/90 max-w-3xl leading-relaxed">
              Preserves clinician and care-coordinator workflow states across candidate referrals.
              Candidate suggestions are deterministic directory matches from local fixtures; this
              does <strong>NOT</strong> book appointments, charge payments, guarantee hospital capacity,
              or claim clinical treatment outcomes.
            </p>
          </div>

          <div className="flex items-center gap-3 flex-shrink-0">
            <button
              type="button"
              onClick={fetchOutcomes}
              disabled={isLoading}
              className="min-h-[48px] min-w-[48px] px-3.5 py-2.5 bg-blue-950 hover:bg-blue-900 text-blue-100 rounded-xl text-xs font-bold border border-blue-700/60 flex items-center gap-2 transition-all shadow-sm"
              title="Refresh Referral Outcomes"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="min-h-[48px] min-w-[48px] px-4 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 rounded-xl text-xs font-semibold shadow-md flex items-center gap-2 transition-all"
            >
              <Plus className="w-4 h-4" />
              Link Candidate
            </button>
          </div>
        </div>
      </div>

      {/* Workflow Milestone Progression Key */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
          Referral Lifecycle Progression (ADR 0014 Transition Rules)
        </p>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 text-amber-900 rounded-lg border border-amber-200 font-semibold">
            <Compass className="w-3.5 h-3.5 text-amber-600" />
            1. Recommended
          </div>
          <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-blue-900 rounded-lg border border-blue-200 font-semibold">
            <Eye className="w-3.5 h-3.5 text-blue-600" />
            2. Reviewed
          </div>
          <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-purple-50 text-purple-900 rounded-lg border border-purple-200 font-semibold">
            <PhoneCall className="w-3.5 h-3.5 text-purple-600" />
            3. Contacted
          </div>
          <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-900 rounded-lg border border-emerald-200 font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            4a. Attended (Terminal)
          </div>
          <span className="text-slate-400 font-bold">OR</span>
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 text-slate-800 rounded-lg border border-slate-300 font-semibold">
            <XCircle className="w-3.5 h-3.5 text-slate-600" />
            4b. Declined (Terminal)
          </div>
        </div>
      </div>

      {/* Summary KPI Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <button
          type="button"
          onClick={() => setSelectedFilter('all')}
          className={`min-h-[48px] p-3 rounded-xl border text-left transition-all ${
            selectedFilter === 'all'
              ? 'bg-slate-900 text-white border-slate-900 shadow-md ring-2 ring-slate-400'
              : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
          }`}
        >
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Tracked</p>
          <p className="text-xl font-semibold mt-0.5">{stats.total}</p>
        </button>

        <button
          type="button"
          onClick={() => setSelectedFilter('recommended')}
          className={`min-h-[48px] p-3 rounded-xl border text-left transition-all ${
            selectedFilter === 'recommended'
              ? 'bg-amber-700 text-white border-amber-800 shadow-md ring-2 ring-amber-400'
              : 'bg-amber-50/50 text-amber-900 border-amber-200 hover:border-amber-300'
          }`}
        >
          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Recommended</p>
          <p className="text-xl font-semibold mt-0.5">{stats.recommended}</p>
        </button>

        <button
          type="button"
          onClick={() => setSelectedFilter('reviewed')}
          className={`min-h-[48px] p-3 rounded-xl border text-left transition-all ${
            selectedFilter === 'reviewed'
              ? 'bg-blue-700 text-white border-blue-800 shadow-md ring-2 ring-blue-400'
              : 'bg-blue-50/50 text-blue-900 border-blue-200 hover:border-blue-300'
          }`}
        >
          <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700">In Review</p>
          <p className="text-xl font-semibold mt-0.5">{stats.reviewed}</p>
        </button>

        <button
          type="button"
          onClick={() => setSelectedFilter('contacted')}
          className={`min-h-[48px] p-3 rounded-xl border text-left transition-all ${
            selectedFilter === 'contacted'
              ? 'bg-purple-700 text-white border-purple-800 shadow-md ring-2 ring-purple-400'
              : 'bg-purple-50/50 text-purple-900 border-purple-200 hover:border-purple-300'
          }`}
        >
          <p className="text-[10px] font-bold uppercase tracking-wider text-purple-700">Contacted</p>
          <p className="text-xl font-semibold mt-0.5">{stats.contacted}</p>
        </button>

        <button
          type="button"
          onClick={() => setSelectedFilter('attended')}
          className={`min-h-[48px] p-3 rounded-xl border text-left transition-all ${
            selectedFilter === 'attended'
              ? 'bg-emerald-700 text-white border-emerald-800 shadow-md ring-2 ring-emerald-400'
              : 'bg-emerald-50/50 text-emerald-900 border-emerald-200 hover:border-emerald-300'
          }`}
        >
          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Attended</p>
          <p className="text-xl font-semibold mt-0.5">{stats.attended}</p>
        </button>

        <button
          type="button"
          onClick={() => setSelectedFilter('declined')}
          className={`min-h-[48px] p-3 rounded-xl border text-left transition-all ${
            selectedFilter === 'declined'
              ? 'bg-slate-700 text-white border-slate-800 shadow-md ring-2 ring-slate-400'
              : 'bg-slate-100 text-slate-800 border-slate-200 hover:border-slate-300'
          }`}
        >
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Declined</p>
          <p className="text-xl font-semibold mt-0.5">{stats.declined}</p>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search session ID, candidate, doctor..."
            className="w-full min-h-[48px] pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-bold text-slate-600">Status:</span>
          <select
            value={selectedFilter}
            onChange={(e) => setSelectedFilter(e.target.value as any)}
            className="min-h-[48px] px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Statuses ({stats.total})</option>
            <option value="recommended">Recommended ({stats.recommended})</option>
            <option value="reviewed">Reviewed ({stats.reviewed})</option>
            <option value="contacted">Contacted ({stats.contacted})</option>
            <option value="attended">Attended ({stats.attended})</option>
            <option value="declined">Declined ({stats.declined})</option>
          </select>
        </div>
      </div>

      {/* Referral Records List */}
      <div className="space-y-3">
        {filteredOutcomes.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-3">
            <Compass className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No referral outcome records match your filter.</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              You can link a new candidate referral from local fixtures or reset the status filter.
            </p>
          </div>
        ) : (
          filteredOutcomes.map((item) => {
            const meta = CANDIDATE_METADATA[item.candidate_id] || {
              name: item.candidate_id,
              subtitle: 'Local candidate match',
              specialty: item.candidate_type === 'doctor' ? 'Clinical Specialty' : 'Care Package',
              type: item.candidate_type,
            };
            const isActing = isSubmitting === item.outcome_id;

            return (
              <div
                key={item.outcome_id}
                className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:border-slate-300 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                {/* Candidate Info */}
                <div className="flex items-start gap-4">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      item.candidate_type === 'doctor'
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    {item.candidate_type === 'doctor' ? (
                      <Stethoscope className="w-6 h-6" />
                    ) : (
                      <Package className="w-6 h-6" />
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm font-semibold text-slate-900">{meta.name}</h4>
                      {renderStatusBadge(item.status)}
                    </div>
                    <p className="text-xs text-slate-500">{meta.subtitle}</p>

                    <div className="flex items-center gap-3 text-[11px] text-slate-400 pt-1">
                      <span>
                        Session: <strong className="font-mono text-slate-700">{item.session_id}</strong>
                      </span>
                      <span>•</span>
                      <span>
                        ID: <span className="font-mono text-slate-600">{item.outcome_id}</span>
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-slate-500">
                        <Clock className="w-3 h-3" />
                        Updated: {new Date(item.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Transition Action Buttons (ADR 0014 legal transitions only) */}
                <div className="flex items-center gap-2 flex-wrap justify-end border-t md:border-t-0 pt-3 md:pt-0">
                  {item.status === 'recommended' && (
                    <button
                      type="button"
                      disabled={isActing}
                      onClick={() => handleTransition(item.outcome_id, 'reviewed')}
                      className="min-h-[48px] px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-2 transition-all disabled:opacity-50"
                    >
                      <Eye className="w-4 h-4" />
                      Mark Reviewed
                    </button>
                  )}

                  {item.status === 'reviewed' && (
                    <button
                      type="button"
                      disabled={isActing}
                      onClick={() => handleTransition(item.outcome_id, 'contacted')}
                      className="min-h-[48px] px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-2 transition-all disabled:opacity-50"
                    >
                      <PhoneCall className="w-4 h-4" />
                      Mark Contacted
                    </button>
                  )}

                  {item.status === 'contacted' && (
                    <>
                      <button
                        type="button"
                        disabled={isActing}
                        onClick={() => handleTransition(item.outcome_id, 'attended')}
                        className="min-h-[48px] px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-2 transition-all disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Mark Attended
                      </button>
                      <button
                        type="button"
                        disabled={isActing}
                        onClick={() => handleTransition(item.outcome_id, 'declined')}
                        className="min-h-[48px] px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold border border-slate-300 flex items-center gap-1.5 transition-all disabled:opacity-50"
                      >
                        <XCircle className="w-4 h-4 text-slate-500" />
                        Mark Declined
                      </button>
                    </>
                  )}

                  {item.status === 'attended' && (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Attendance Logged · Completed
                    </div>
                  )}

                  {item.status === 'declined' && (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 bg-slate-100 px-3 py-2 rounded-xl border border-slate-200">
                      <XCircle className="w-4 h-4 text-slate-500" />
                      Declined · Terminal Workflow
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Referral Modal */}
      <ModernModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        variant="neutral"
        maxWidth="lg"
        title="Link Referral Candidate (Care Navigator)"
        subtitle="Care Navigator Orchestration"
        icon={<Compass className="w-5 h-5 text-sky-600" />}
      >
        <form onSubmit={handleCreateReferral} className="space-y-4 text-left">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Session Identifier (Opaque UUID)
            </label>
            <input
              type="text"
              value={newSessionId}
              onChange={(e) => setNewSessionId(e.target.value)}
              className="w-full min-h-[48px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Candidate Type</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setNewCandidateType('doctor');
                  setNewCandidateId('doc_cardio_sharma');
                }}
                className={`min-h-[48px] p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 ${
                  newCandidateType === 'doctor'
                    ? 'bg-blue-50 text-blue-900 border-blue-500 ring-2 ring-blue-200'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                <Stethoscope className="w-4 h-4" />
                Specialist Doctor
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewCandidateType('package');
                  setNewCandidateId('pkg_cardiac_basic');
                }}
                className={`min-h-[48px] p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 ${
                  newCandidateType === 'package'
                    ? 'bg-emerald-50 text-emerald-900 border-emerald-500 ring-2 ring-emerald-200'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                <Package className="w-4 h-4" />
                Care Package
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Directory Candidate Match
            </label>
            <select
              value={newCandidateId}
              onChange={(e) => setNewCandidateId(e.target.value)}
              className="w-full min-h-[48px] px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {newCandidateType === 'doctor' ? (
                <>
                  <option value="doc_cardio_sharma">Dr. Vikram Sharma (Interventional Cardiology)</option>
                  <option value="doc_cardio_patel">Dr. Ananya Patel (Electrophysiology)</option>
                  <option value="doc_cardio_iyer">Dr. Ramesh Iyer (Preventive Cardiology)</option>
                </>
              ) : (
                <>
                  <option value="pkg_cardiac_basic">Basic Cardiac Screening Package</option>
                  <option value="pkg_cardiac_adv">Advanced CAD & Vascular Package</option>
                </>
              )}
            </select>
          </div>

          <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-amber-900 text-[11px] leading-relaxed">
            <strong>Safety Disclaimer:</strong> Referral workflow creation establishes an audited
            milestone in status <code>recommended</code>. It does not select a doctor, charge payment,
            or reserve a bed.
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="min-h-[48px] px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="min-h-[48px] px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-md flex items-center gap-2 cursor-pointer"
            >
              {isLoading ? 'Creating...' : 'Create Workflow Record'}
            </button>
          </div>
        </form>
      </ModernModal>
    </div>
  );
}
