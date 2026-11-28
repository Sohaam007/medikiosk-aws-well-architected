import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Pill,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  Users2,
  X,
} from 'lucide-react';
import type {
  AuditChainVerificationResponse,
  VerifyRxSafetyResponse,
} from '../../client/types.gen';
import { ModernTooltip } from '../common';
import type { HistoricalPatientProfile } from './clinicianTypes';

export interface ClinicianProfilesTabProps {
  filteredProfiles: HistoricalPatientProfile[];
  activeSelectedProfile: HistoricalPatientProfile;
  profileSearchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectProfile: (id: string) => void;
  newClinicalNote: string;
  onNewClinicalNoteChange: (note: string) => void;
  onSaveClinicalNote: (profileName: string) => void;
  onUpdateSoapNotes: (
    profileId: string,
    updatedNotes: HistoricalPatientProfile['soap_ayush_notes']
  ) => void;
  auditChainVerification: AuditChainVerificationResponse | null;
  isVerifyingChain: boolean;
  onVerifyAuditChain: (sessionId?: string) => void;
  rxSafetyReport: VerifyRxSafetyResponse | null;
  isVerifyingSafety: boolean;
  onVerifyRxSafety: () => void;
  clinicianOverrideReason: string;
  onOverrideReasonChange: (reason: string) => void;
  overrideError: string | null;
  isPushingERx: boolean;
  onPushERx: () => void;
  erxBadge: { pharmacy_token: string; linked_at: string } | null;
}

export const ClinicianProfilesTab: React.FC<ClinicianProfilesTabProps> = ({
  filteredProfiles,
  activeSelectedProfile,
  profileSearchQuery,
  onSearchChange,
  onSelectProfile,
  newClinicalNote,
  onNewClinicalNoteChange,
  onSaveClinicalNote,
  onUpdateSoapNotes,
  auditChainVerification,
  isVerifyingChain,
  onVerifyAuditChain,
  rxSafetyReport,
  isVerifyingSafety,
  onVerifyRxSafety,
  clinicianOverrideReason,
  onOverrideReasonChange,
  overrideError,
  isPushingERx,
  onPushERx,
  erxBadge,
}) => {
  const [isEditingSoap, setIsEditingSoap] = useState(false);
  const [draftSoap, setDraftSoap] = useState(activeSelectedProfile.soap_ayush_notes);

  const handleStartEditSoap = () => {
    setDraftSoap(activeSelectedProfile.soap_ayush_notes);
    setIsEditingSoap(true);
  };

  const handleSaveEditSoap = () => {
    onUpdateSoapNotes(activeSelectedProfile.id, draftSoap);
    setIsEditingSoap(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch lg:h-[calc(100vh-285px)] lg:min-h-[540px]">
      {/* Left Column: Patient Directory */}
      <section
        aria-label="Patient Directory"
        className="lg:col-span-4 h-full min-h-0 bg-white border border-zinc-200 rounded-2xl shadow-sm overflow-hidden flex flex-col"
      >
        <div className="shrink-0 p-3.5 border-b border-emerald-100 bg-emerald-50/50 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-zinc-950 flex items-center gap-2 text-xs uppercase tracking-wider">
              <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                <Users2 className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <span>Patient Directory</span>
            </h2>
            <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-full tabular-nums">
              {filteredProfiles.length} Records
            </span>
          </div>

          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Search patient directory"
              placeholder="Search name, ABHA, phone..."
              value={profileSearchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full min-h-[38px] pl-9 pr-8 py-1.5 bg-white border border-zinc-200 rounded-xl text-xs text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900/15 focus:border-zinc-900"
            />
            {profileSearchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear directory search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[28px] min-w-[28px] flex items-center justify-center text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="overflow-y-auto flex-1 p-3 space-y-2">
          {filteredProfiles.map((prof) => {
            const isSelected = activeSelectedProfile.id === prof.id;
            return (
              <button
                key={prof.id}
                type="button"
                onClick={() => {
                  setIsEditingSoap(false);
                  onSelectProfile(prof.id);
                }}
                aria-pressed={isSelected}
                className={`w-full text-left min-h-[52px] p-3 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#09090B] bg-zinc-50 ring-1 ring-[#09090B] shadow-xs'
                    : 'border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50/70'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-xs text-zinc-950">{prof.name}</p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      {prof.gender}, {prof.age} Yrs · {prof.blood_group}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full border shrink-0 ${
                      prof.risk_profile === 'High'
                        ? 'bg-red-50 text-red-700 border-red-200'
                        : prof.risk_profile === 'Moderate'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    {prof.risk_profile} Risk
                  </span>
                </div>
                <p className="text-[10px] font-mono text-zinc-400 mt-1.5 truncate">
                  {prof.abha_id}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Right Column: Historical Profile Deep Dive */}
      <section
        aria-label="Longitudinal Patient Profile"
        className="lg:col-span-8 h-full min-h-0 bg-white border border-zinc-200 rounded-2xl shadow-sm overflow-hidden flex flex-col"
      >
        {/* Profile Header */}
        <div className="shrink-0 p-4 border-b border-zinc-200 bg-white flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="text-[10px] font-semibold uppercase tracking-wider bg-[#09090B] text-white px-2 py-0.5 rounded">
                Longitudinal Profile
              </span>
              <span className="text-[11px] text-zinc-500 font-mono">
                {activeSelectedProfile.pmjay_id}
              </span>
            </div>
            <h2 className="text-xl font-semibold text-zinc-950 tracking-tight">
              {activeSelectedProfile.name}
            </h2>
            <p className="text-xs text-zinc-600 mt-1 flex items-center gap-2 flex-wrap">
              <span>
                {activeSelectedProfile.gender}, {activeSelectedProfile.age} Yrs
              </span>
              <span aria-hidden="true">·</span>
              <span>Blood Group: {activeSelectedProfile.blood_group}</span>
              <span aria-hidden="true">·</span>
              <span>Phone: {activeSelectedProfile.phone}</span>
              <span aria-hidden="true">·</span>
              <span className="text-zinc-900 font-medium">
                Primary: {activeSelectedProfile.primary_doctor}
              </span>
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-2 shrink-0">
            <span className="bg-emerald-50 text-emerald-700 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border border-emerald-200 w-fit">
              ABHA Simulated ✓
            </span>

            {/* Merkle Hash Chain Audit Verification Badge */}
            <div className="flex items-center gap-2 flex-wrap">
              {auditChainVerification && (
                <div
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10px] font-medium tabular-nums ${
                    auditChainVerification.is_valid
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                      : 'bg-red-50 text-red-900 border-red-200'
                  }`}
                  title={`Genesis: ${auditChainVerification.genesis_hash.slice(0, 16)}... | Head: ${auditChainVerification.head_hash.slice(0, 16)}...`}
                >
                  {auditChainVerification.is_valid ? (
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                  ) : (
                    <ShieldAlert className="w-3.5 h-3.5 text-red-600 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {auditChainVerification.is_valid
                      ? `Merkle Chain Intact (${auditChainVerification.checked_events} events)`
                      : `Merkle Chain Broken @ Seq #${auditChainVerification.broken_at_seq}`}
                  </span>
                  <span className="text-[9px] font-mono text-zinc-500">
                    [{auditChainVerification.head_hash.slice(0, 8)}...]
                  </span>
                </div>
              )}

              <ModernTooltip content="Re-verify SHA-256 Merkle chain integrity" badge="Crypto" placement="left">
                <button
                  type="button"
                  onClick={() => onVerifyAuditChain(activeSelectedProfile.id)}
                  disabled={isVerifyingChain}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 text-xs font-medium transition-colors inline-flex items-center justify-center gap-1 shadow-xs cursor-pointer"
                  aria-label="Verify Merkle Hash Chain"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${isVerifyingChain ? 'animate-spin text-zinc-900' : 'text-zinc-500'}`}
                    aria-hidden="true"
                  />
                  <span>{isVerifyingChain ? 'Verifying...' : 'Verify Chain'}</span>
                </button>
              </ModernTooltip>
            </div>
          </div>
        </div>

        {/* Profile Content */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-4 bg-zinc-50/40 [scrollbar-gutter:stable]">
          {/* Chief Complaint Breakdown */}
          <div className="bg-white p-4 rounded-2xl border border-zinc-200 space-y-3">
            <h3 className="text-xs font-semibold text-zinc-950 uppercase tracking-wider flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-zinc-900" aria-hidden="true" />
              <span>Chief Complaint Breakdown</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-zinc-500 font-medium text-[11px]">Primary Presentation</p>
                <p className="font-semibold text-zinc-950 mt-0.5">
                  {activeSelectedProfile.chief_complaint_breakdown.primary}
                </p>
              </div>
              <div>
                <p className="text-zinc-500 font-medium text-[11px]">Duration &amp; Severity</p>
                <p className="font-semibold text-zinc-950 mt-0.5">
                  {activeSelectedProfile.chief_complaint_breakdown.duration} (
                  {activeSelectedProfile.chief_complaint_breakdown.severity})
                </p>
              </div>
              <div className="md:col-span-2">
                <p className="text-zinc-500 font-medium text-[11px] mb-1.5">Associated Symptoms</p>
                <div className="flex flex-wrap gap-1.5">
                  {activeSelectedProfile.chief_complaint_breakdown.associated_symptoms.map(
                    (sym, idx) => (
                      <span
                        key={idx}
                        className="bg-zinc-50 border border-zinc-200 text-zinc-800 px-2.5 py-0.5 rounded-full text-[11px] font-medium"
                      >
                        {sym}
                      </span>
                    )
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Visit History */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-zinc-950 uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-zinc-900" aria-hidden="true" />
              <span>Hospital Visit History (Local Synthetic Records)</span>
            </h3>

            <div className="space-y-2.5">
              {activeSelectedProfile.visit_history.map((v, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl border border-zinc-200 bg-white hover:border-zinc-300 transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1">
                    <span className="font-semibold text-zinc-950 tabular-nums">{v.date}</span>
                    <span className="bg-zinc-100 text-zinc-700 border border-zinc-200 px-2 py-0.5 rounded-full font-medium text-[10px]">
                      {v.department} · {v.doctor}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-zinc-900">{v.diagnosis}</p>
                  <p className="text-xs text-zinc-600 mt-0.5">Rx: {v.rx_summary}</p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Plan: {v.follow_up}</p>
                </div>
              ))}
            </div>
          </div>

          {/* SOAP & Ayush Clinical Notes */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-zinc-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
              <h3 className="text-xs font-semibold text-zinc-950 uppercase tracking-wider flex items-center gap-1.5">
                <Stethoscope className="w-4 h-4 text-zinc-900" aria-hidden="true" />
                <span>Attending SOAP &amp; Ayush Rogi Pariksha Notes</span>
              </h3>

              {!isEditingSoap ? (
                <button
                  type="button"
                  onClick={handleStartEditSoap}
                  className="min-h-[34px] px-3 py-1 rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-zinc-800 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Edit SOAP / AYUSH</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingSoap(false)}
                    className="min-h-[34px] px-3 py-1 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEditSoap}
                    className="min-h-[34px] px-3 py-1 rounded-xl bg-[#09090B] hover:bg-zinc-800 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Save SOAP Changes</span>
                  </button>
                </div>
              )}
            </div>

            {isEditingSoap ? (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-zinc-900 mb-1">S (Subjective)</label>
                  <textarea
                    rows={3}
                    value={draftSoap.subjective}
                    onChange={(e) => setDraftSoap({ ...draftSoap, subjective: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-zinc-300 bg-white text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/15 focus:border-zinc-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-zinc-900 mb-1">
                    O (Objective &amp; Vitals)
                  </label>
                  <textarea
                    rows={3}
                    value={draftSoap.objective}
                    onChange={(e) => setDraftSoap({ ...draftSoap, objective: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-zinc-300 bg-white text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/15 focus:border-zinc-900"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-amber-800 mb-1">
                      Prakriti Assessment
                    </label>
                    <textarea
                      rows={2}
                      value={draftSoap.prakriti_assessment}
                      onChange={(e) =>
                        setDraftSoap({ ...draftSoap, prakriti_assessment: e.target.value })
                      }
                      className="w-full p-2.5 rounded-xl border border-zinc-300 bg-white text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/15 focus:border-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-amber-800 mb-1">
                      Nadi Pariksha
                    </label>
                    <textarea
                      rows={2}
                      value={draftSoap.nadi_pariksha}
                      onChange={(e) =>
                        setDraftSoap({ ...draftSoap, nadi_pariksha: e.target.value })
                      }
                      className="w-full p-2.5 rounded-xl border border-zinc-300 bg-white text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/15 focus:border-zinc-900"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-zinc-900 mb-1">
                    A (Clinical Assessment)
                  </label>
                  <textarea
                    rows={3}
                    value={draftSoap.assessment}
                    onChange={(e) => setDraftSoap({ ...draftSoap, assessment: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-zinc-300 bg-white text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/15 focus:border-zinc-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-zinc-900 mb-1">
                    P (Treatment Plan)
                  </label>
                  <textarea
                    rows={4}
                    value={draftSoap.plan}
                    onChange={(e) => setDraftSoap({ ...draftSoap, plan: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-zinc-300 bg-white text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/15 focus:border-zinc-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-emerald-800 mb-1">
                    Dietary / Lifestyle (Pathya-Apathya)
                  </label>
                  <textarea
                    rows={2}
                    value={draftSoap.pathya_apathya}
                    onChange={(e) =>
                      setDraftSoap({ ...draftSoap, pathya_apathya: e.target.value })
                    }
                    className="w-full p-2.5 rounded-xl border border-zinc-300 bg-white text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/15 focus:border-zinc-900"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div>
                  <strong className="text-zinc-950 font-semibold block mb-1">S (Subjective):</strong>
                  <p className="text-zinc-700 leading-relaxed bg-zinc-50 p-3 rounded-xl border border-zinc-200">
                    {activeSelectedProfile.soap_ayush_notes.subjective}
                  </p>
                </div>

                <div>
                  <strong className="text-zinc-950 font-semibold block mb-1">
                    O (Objective &amp; Vitals):
                  </strong>
                  <p className="text-zinc-700 leading-relaxed bg-zinc-50 p-3 rounded-xl border border-zinc-200">
                    {activeSelectedProfile.soap_ayush_notes.objective}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-200">
                    <strong className="text-amber-800 font-semibold block mb-1">
                      Prakriti Assessment:
                    </strong>
                    <p className="text-zinc-700">
                      {activeSelectedProfile.soap_ayush_notes.prakriti_assessment}
                    </p>
                  </div>
                  <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-200">
                    <strong className="text-amber-800 font-semibold block mb-1">
                      Nadi Pariksha:
                    </strong>
                    <p className="text-zinc-700">
                      {activeSelectedProfile.soap_ayush_notes.nadi_pariksha}
                    </p>
                  </div>
                </div>

                <div>
                  <strong className="text-zinc-950 font-semibold block mb-1">
                    A (Clinical Assessment &amp; Coding):
                  </strong>
                  <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-200 space-y-2">
                    <p className="text-zinc-700 whitespace-pre-line">
                      {activeSelectedProfile.soap_ayush_notes.assessment}
                    </p>
                    <div className="pt-2 border-t border-zinc-200 flex flex-wrap gap-2 text-[10px] font-mono">
                      <span className="bg-white text-zinc-900 px-2 py-0.5 rounded font-medium border border-zinc-300">
                        {activeSelectedProfile.soap_ayush_notes.icd10_code}
                      </span>
                      <span className="bg-amber-50 text-amber-800 px-2 py-0.5 rounded font-medium border border-amber-200">
                        {activeSelectedProfile.soap_ayush_notes.namaste_code}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <strong className="text-zinc-950 font-semibold block mb-1">
                    P (Treatment Plan &amp; Pathya):
                  </strong>
                  <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-200 space-y-2">
                    <p className="text-zinc-700 whitespace-pre-line">
                      {activeSelectedProfile.soap_ayush_notes.plan}
                    </p>
                    <p className="text-emerald-800 text-[11px] font-medium pt-2 border-t border-zinc-200">
                      Dietary / Lifestyle (Pathya-Apathya):{' '}
                      {activeSelectedProfile.soap_ayush_notes.pathya_apathya}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Append Quick Doctor Note Input */}
            <div className="pt-3 border-t border-zinc-200">
              <label
                htmlFor="append-impression-note"
                className="text-xs font-semibold text-zinc-900 block mb-1.5"
              >
                Append Physician Impression Note:
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="append-impression-note"
                  type="text"
                  placeholder="e.g. ECG normal sinus rhythm. Commenced sublingual nitrate; vitals stable..."
                  value={newClinicalNote}
                  onChange={(e) => onNewClinicalNoteChange(e.target.value)}
                  className="flex-1 min-h-[40px] bg-white border border-zinc-300 rounded-xl px-3 py-1.5 text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/15 focus:border-zinc-900"
                />
                <button
                  type="button"
                  onClick={() => onSaveClinicalNote(activeSelectedProfile.name)}
                  className="min-h-[40px] bg-[#09090B] hover:bg-zinc-800 text-white px-4 py-1.5 rounded-xl text-xs font-semibold transition-colors shrink-0 inline-flex items-center justify-center cursor-pointer"
                >
                  Append Note
                </button>
              </div>
            </div>

            {/* CDS Pharmacovigilance & Drug Interaction Firewall */}
            <div className="pt-4 border-t border-zinc-200 space-y-3">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
                <div>
                  <h4 className="text-xs font-semibold text-zinc-950 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-zinc-900" aria-hidden="true" />
                    <span>Clinical Decision Support (CDS) Pharmacovigilance</span>
                  </h4>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    Screen cross-system prescriptions against allergies, AYUSH formulations, and adverse interactions.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onVerifyRxSafety}
                  disabled={isVerifyingSafety}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 border border-zinc-300 text-zinc-900 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${isVerifyingSafety ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>
                    {isVerifyingSafety
                      ? 'Checking Interactions...'
                      : 'Run CDS Safety Check / सुरक्षा जांच'}
                  </span>
                </button>
              </div>

              {rxSafetyReport && (
                <div
                  className={`p-3.5 rounded-xl border text-xs ${
                    rxSafetyReport.severity === 'SAFE'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : rxSafetyReport.severity === 'WARNING'
                      ? 'bg-amber-50 border-amber-200 text-amber-950'
                      : 'bg-red-50 border-red-200 text-red-950'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold mb-1">
                    {rxSafetyReport.severity === 'SAFE' && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                    )}
                    {rxSafetyReport.severity === 'WARNING' && (
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                    )}
                    {(rxSafetyReport.severity === 'CRITICAL_CONTRAINDICATION' ||
                      rxSafetyReport.severity === 'EVALUATION_UNAVAILABLE') && (
                      <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {rxSafetyReport.severity === 'SAFE' &&
                        'Prescription Cleared: No Contraindications Detected'}
                      {rxSafetyReport.severity === 'WARNING' &&
                        'Advisory: Drug Interaction Warnings Detected'}
                      {rxSafetyReport.severity === 'CRITICAL_CONTRAINDICATION' &&
                        'CRITICAL CONTRAINDICATION: High Risk Adverse Interaction'}
                      {rxSafetyReport.severity === 'EVALUATION_UNAVAILABLE' &&
                        'CDS Evaluation Unavailable Offline — Manual Verification Required'}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-700">{rxSafetyReport.message}</p>

                  {rxSafetyReport.alerts && rxSafetyReport.alerts.length > 0 && (
                    <ul className="mt-2 space-y-1 pl-4 list-disc text-[11px]">
                      {rxSafetyReport.alerts.map((alert, idx) => (
                        <li key={idx} className="text-zinc-800">
                          <strong className="font-semibold">{alert.title}:</strong>{' '}
                          {alert.clinical_detail} (<em>Severity: {alert.severity}</em>)
                        </li>
                      ))}
                    </ul>
                  )}

                  {rxSafetyReport.severity === 'CRITICAL_CONTRAINDICATION' && (
                    <div className="mt-3 pt-3 border-t border-red-200">
                      <label className="block text-xs font-semibold text-red-900 mb-1">
                        Mandatory Clinician Override Justification (e-Rx Preview Locked):
                      </label>
                      <input
                        type="text"
                        placeholder="Provide clinical rationale (e.g. ICU continuous monitoring; drug benefit outweighs risk)..."
                        value={clinicianOverrideReason}
                        onChange={(e) => onOverrideReasonChange(e.target.value)}
                        className="w-full min-h-[38px] bg-white border border-red-300 rounded-xl px-3 py-1.5 text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                      />
                      {overrideError && (
                        <p className="text-xs text-red-700 font-semibold mt-1">{overrideError}</p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Local e-Rx Preview CTA */}
            <div className="pt-3 border-t border-zinc-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={onPushERx}
                disabled={isPushingERx}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs inline-flex items-center gap-1.5 shadow-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <Pill className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isPushingERx
                    ? 'Preparing local e-Rx preview...'
                    : 'Create local e-Rx preview / स्थानीय प्रिस्क्रिप्शन पूर्वावलोकन'}
                </span>
              </button>

              {erxBadge && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-xs font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>
                    Token:{' '}
                    <strong className="font-mono text-emerald-950 font-semibold">
                      {erxBadge.pharmacy_token}
                    </strong>{' '}
                    · Linked {erxBadge.linked_at}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
