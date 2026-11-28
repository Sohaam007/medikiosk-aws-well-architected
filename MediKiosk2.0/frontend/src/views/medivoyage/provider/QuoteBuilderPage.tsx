import { useState } from 'react';
import {
  Plus,
  Trash2,
  DollarSign,
  Send,
  CheckCircle2,
  Sparkles,
  Lock,
} from 'lucide-react';
import { useProviderContext } from './ProviderContext';
import type { LineItem, ProviderQuote } from './providerMockData';

const USD_TO_INR = 83.0;
const USD_TO_EUR = 0.92;

export function QuoteBuilderPage() {
  const {
    leads,
    quotes,
    addQuote,
    selectedLeadForQuote,
    setSelectedLeadForQuote,
  } = useProviderContext();

  const [activeTab, setActiveTab] = useState<'create' | 'history'>('create');
  const [selectedCaseId, setSelectedCaseId] = useState<string>(
    selectedLeadForQuote?.caseId || leads[0]?.caseId || ''
  );

  const activeLead =
    leads.find((l) => l.caseId === selectedCaseId) || selectedLeadForQuote || leads[0];

  const [procedureTitle, setProcedureTitle] = useState(
    activeLead?.targetTreatment || 'Surgical Procedure & Hospital Package'
  );
  const [hospitalStayDays, setHospitalStayDays] = useState(7);
  const [icuStayDays, setIcuStayDays] = useState(2);
  const [validityDays, setValidityDays] = useState(30);
  const [notesForPatient, setNotesForPatient] = useState(
    'Includes dedicated international patient lounge reception, translation support, and 30-day post-discharge medication pack.'
  );

  const [lineItems, setLineItems] = useState<LineItem[]>([
    {
      id: 'li-1',
      category: 'Stay & Nursing',
      description: 'Private Deluxe Inpatient Room (7 Days)',
      amountUSD: 2400,
      isOptional: false,
    },
    {
      id: 'li-2',
      category: 'Surgeon & OT',
      description: 'Chief Surgical Team, Anesthesiologist & OT Facility Fee',
      amountUSD: 3600,
      isOptional: false,
    },
    {
      id: 'li-3',
      category: 'Diagnostics & Labs',
      description: 'Pre-op Imaging, Cardiac Biomarkers & Post-op Monitoring',
      amountUSD: 850,
      isOptional: false,
    },
    {
      id: 'li-4',
      category: 'Medications & Consumables',
      description: 'Surgical Consumables & Hospital Inpatient Medications',
      amountUSD: 950,
      isOptional: false,
    },
  ]);

  const [inclusions, setInclusions] = useState<string[]>([
    'All surgeon, anesthetist, and clinical care fees',
    'Standard pre-operative diagnostics and lab workup',
    'Nursing charges and dietary meals for patient & 1 attendant',
    'Complimentary airport pickup & drop via private medical cab',
    'Dedicated international coordinator for FRRO visa extension',
  ]);

  const [exclusions, setExclusions] = useState<string[]>([
    'Extended ICU stay exceeding 2 allocated days ($450/day)',
    'Management of unrelated acute pre-existing comorbidities',
    'Personal telephone calls, guest room service, and extra attendant meals',
  ]);

  const [newInclusion, setNewInclusion] = useState('');
  const [newExclusion, setNewExclusion] = useState('');
  const [quoteSuccessMsg, setQuoteSuccessMsg] = useState(false);

  // Line item modifiers
  const handleAddLineItem = () => {
    const newItem: LineItem = {
      id: `li-${Date.now()}`,
      category: 'Diagnostics & Labs',
      description: 'Additional clinical service',
      amountUSD: 300,
      isOptional: false,
    };
    setLineItems([...lineItems, newItem]);
  };

  const handleRemoveLineItem = (id: string) => {
    setLineItems(lineItems.filter((item) => item.id !== id));
  };

  const handleUpdateLineItem = (id: string, field: keyof LineItem, value: any) => {
    setLineItems(
      lineItems.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  // Inclusions / Exclusions
  const handleAddInclusion = () => {
    if (!newInclusion.trim()) return;
    setInclusions([...inclusions, newInclusion.trim()]);
    setNewInclusion('');
  };

  const handleRemoveInclusion = (index: number) => {
    setInclusions(inclusions.filter((_, i) => i !== index));
  };

  const handleAddExclusion = () => {
    if (!newExclusion.trim()) return;
    setExclusions([...exclusions, newExclusion.trim()]);
    setNewExclusion('');
  };

  const handleRemoveExclusion = (index: number) => {
    setExclusions(exclusions.filter((_, i) => i !== index));
  };

  // Calculations
  const totalUSD = lineItems.reduce((acc, curr) => acc + (Number(curr.amountUSD) || 0), 0);
  const totalINR = Math.round(totalUSD * USD_TO_INR);
  const totalEUR = Math.round(totalUSD * USD_TO_EUR);

  // Submit quote
  const handleSubmitQuote = () => {
    if (!activeLead) return;

    const newQuote: ProviderQuote = {
      quoteId: `QUO-2026-HOSP-${Math.floor(100 + Math.random() * 900)}`,
      caseId: activeLead.caseId,
      patientOpaqueId: activeLead.patientOpaqueId,
      procedureTitle,
      hospitalStayDays,
      icuStayDays,
      lineItems,
      inclusions,
      exclusions,
      validityDays,
      status: 'submitted',
      notesForPatient,
      createdAt: new Date().toISOString().split('T')[0],
    };

    addQuote(newQuote);
    setQuoteSuccessMsg(true);
    setTimeout(() => {
      setQuoteSuccessMsg(false);
      setActiveTab('history');
    }, 1800);
  };

  return (
    <div className="space-y-6">
      {/* Header & Mode Switcher */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-zinc-950">
              Hospital Line-Item Quote Builder
            </h1>
            <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs px-2.5 py-0.5 rounded-full font-semibold">
              Dual-Currency Engine
            </span>
          </div>
          <p className="text-xs sm:text-sm text-zinc-500 mt-1">
            Construct itemized hospital quotes with real-time multi-currency conversions (USD / INR / EUR).
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-zinc-100 border border-zinc-200 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors min-h-[38px] cursor-pointer ${
              activeTab === 'create'
                ? 'bg-zinc-950 text-white shadow-xs'
                : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            Create New Quote
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors min-h-[38px] cursor-pointer ${
              activeTab === 'history'
                ? 'bg-zinc-950 text-white shadow-xs'
                : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            Quote History ({quotes.length})
          </button>
        </div>
      </div>

      {quoteSuccessMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-center gap-3 animate-fade-in shadow-2xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <div>
            <strong>Quote Successfully Submitted to Patient Portal!</strong>
            <p className="text-xs text-emerald-800">
              The quote has been transmitted to patient {activeLead?.patientOpaqueId} with itemized dual-currency breakdown.
            </p>
          </div>
        </div>
      )}

      {activeTab === 'create' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main 2 Cols: Quote Editor */}
          <div className="lg:col-span-2 space-y-5">
            {/* Lead Selector Card */}
            <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-600">
                  Select Target Case / Inbound Lead
                </label>
                <div className="flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-zinc-400" />
                  <span className="text-xs text-zinc-500">Zero PHI Compliant</span>
                </div>
              </div>

              <select
                value={selectedCaseId}
                onChange={(e) => {
                  setSelectedCaseId(e.target.value);
                  const l = leads.find((item) => item.caseId === e.target.value);
                  if (l) {
                    setSelectedLeadForQuote(l);
                    setProcedureTitle(l.targetTreatment);
                  }
                }}
                className="w-full text-xs sm:text-sm border border-zinc-300 rounded-xl p-2.5 min-h-[44px] bg-zinc-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-950/15 focus:border-zinc-950 font-medium"
              >
                {leads.map((l) => (
                  <option key={l.caseId} value={l.caseId}>
                    {l.patientOpaqueId} — {l.targetTreatment} ({l.originCity}, {l.originCountry})
                  </option>
                ))}
              </select>

              {activeLead && (
                <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-zinc-900 font-medium">
                    <Sparkles className="w-4 h-4 text-emerald-600" />
                    <span>AI Feasibility: {activeLead.aiBrief.aiFeasibilityScore}%</span>
                    <span>·</span>
                    <span>Urgency: {activeLead.urgency.toUpperCase()}</span>
                  </div>
                  <span className="text-zinc-500">
                    {activeLead.consentedRecords.length} diagnostic records available
                  </span>
                </div>
              )}
            </div>

            {/* General Procedure Details */}
            <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-2xs space-y-4">
              <h2 className="text-sm font-bold text-zinc-950">Procedure & Stay Parameters</h2>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Procedure & Clinical Package Title
                </label>
                <input
                  type="text"
                  value={procedureTitle}
                  onChange={(e) => setProcedureTitle(e.target.value)}
                  className="w-full text-xs sm:text-sm border border-zinc-300 rounded-xl p-2.5 min-h-[44px] focus:outline-none focus:ring-2 focus:ring-zinc-950/15 focus:border-zinc-950"
                  placeholder="e.g. Off-Pump CABG (Coronary Artery Bypass)"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Total Inpatient Stay (Days)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={hospitalStayDays}
                    onChange={(e) => setHospitalStayDays(Number(e.target.value))}
                    className="w-full text-xs sm:text-sm border border-zinc-300 rounded-xl p-2.5 min-h-[44px] focus:outline-none focus:ring-2 focus:ring-zinc-950/15 focus:border-zinc-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    ICU Stay Included (Days)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="14"
                    value={icuStayDays}
                    onChange={(e) => setIcuStayDays(Number(e.target.value))}
                    className="w-full text-xs sm:text-sm border border-zinc-300 rounded-xl p-2.5 min-h-[44px] focus:outline-none focus:ring-2 focus:ring-zinc-950/15 focus:border-zinc-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Quote Validity (Days)
                  </label>
                  <input
                    type="number"
                    min="7"
                    max="90"
                    value={validityDays}
                    onChange={(e) => setValidityDays(Number(e.target.value))}
                    className="w-full text-xs sm:text-sm border border-zinc-300 rounded-xl p-2.5 min-h-[44px] focus:outline-none focus:ring-2 focus:ring-zinc-950/15 focus:border-zinc-950"
                  />
                </div>
              </div>
            </div>

            {/* Interactive Line-Item Editor */}
            <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-zinc-950">Itemized Cost Breakdown</h2>
                  <p className="text-xs text-zinc-500">
                    Specify departmental line items transparently for international patient review.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddLineItem}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-zinc-950 text-white hover:bg-zinc-800 text-xs font-semibold min-h-[40px] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Line Item</span>
                </button>
              </div>

              <div className="space-y-3">
                {lineItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl border border-zinc-200 bg-zinc-50 flex flex-col sm:flex-row items-start sm:items-center gap-3"
                  >
                    <div className="w-full sm:w-44 shrink-0">
                      <select
                        value={item.category}
                        onChange={(e) =>
                          handleUpdateLineItem(item.id, 'category', e.target.value)
                        }
                        className="w-full text-xs border border-zinc-300 rounded-lg p-2 bg-white"
                      >
                        <option value="Stay & Nursing">Stay & Nursing</option>
                        <option value="Surgeon & OT">Surgeon & OT</option>
                        <option value="Diagnostics & Labs">Diagnostics & Labs</option>
                        <option value="Medications & Consumables">
                          Medications & Consumables
                        </option>
                        <option value="Concierge & Logistics">Concierge & Logistics</option>
                      </select>
                    </div>

                    <div className="flex-1 w-full">
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) =>
                          handleUpdateLineItem(item.id, 'description', e.target.value)
                        }
                        className="w-full text-xs border border-zinc-300 rounded-lg p-2 bg-white"
                        placeholder="Description of item"
                      />
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
                      <div className="relative w-28">
                        <span className="absolute left-2.5 top-2 text-xs text-zinc-400 font-semibold">
                          $
                        </span>
                        <input
                          type="number"
                          min="0"
                          value={item.amountUSD}
                          onChange={(e) =>
                            handleUpdateLineItem(item.id, 'amountUSD', Number(e.target.value))
                          }
                          className="w-full pl-6 text-xs border border-zinc-300 rounded-lg p-2 bg-white font-mono font-semibold"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveLineItem(item.id)}
                        className="p-1.5 text-zinc-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 cursor-pointer"
                        title="Delete item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Inclusions & Exclusions */}
            <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-2xs space-y-4">
              <h2 className="text-sm font-bold text-zinc-950">Inclusions & Exclusions</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Inclusions */}
                <div>
                  <label className="block text-xs font-semibold text-emerald-800 mb-1.5">
                    Package Inclusions
                  </label>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto mb-2">
                    {inclusions.map((inc, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-1.5 rounded-lg bg-emerald-50 text-emerald-900 text-xs border border-emerald-100"
                      >
                        <span className="truncate">✓ {inc}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveInclusion(i)}
                          className="text-emerald-600 hover:text-rose-600 px-1 cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newInclusion}
                      onChange={(e) => setNewInclusion(e.target.value)}
                      placeholder="Add inclusion..."
                      className="flex-1 text-xs border border-zinc-300 rounded-lg p-2"
                      onKeyDown={(e) => e.key === 'Enter' && handleAddInclusion()}
                    />
                    <button
                      type="button"
                      onClick={handleAddInclusion}
                      className="px-3 py-1.5 bg-zinc-950 text-white text-xs font-semibold rounded-lg hover:bg-zinc-800 cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </div>

                {/* Exclusions */}
                <div>
                  <label className="block text-xs font-semibold text-rose-800 mb-1.5">
                    Package Exclusions
                  </label>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto mb-2">
                    {exclusions.map((exc, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-1.5 rounded-lg bg-rose-50 text-rose-900 text-xs border border-rose-100"
                      >
                        <span className="truncate">✗ {exc}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveExclusion(i)}
                          className="text-rose-500 hover:text-rose-800 px-1 cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newExclusion}
                      onChange={(e) => setNewExclusion(e.target.value)}
                      placeholder="Add exclusion..."
                      className="flex-1 text-xs border border-zinc-300 rounded-lg p-2"
                      onKeyDown={(e) => e.key === 'Enter' && handleAddExclusion()}
                    />
                    <button
                      type="button"
                      onClick={handleAddExclusion}
                      className="px-3 py-1.5 bg-zinc-950 text-white text-xs font-semibold rounded-lg hover:bg-zinc-800 cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>

              {/* Notes for Patient */}
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Surgeon / Coordinator Clinical Notes for Patient
                </label>
                <textarea
                  rows={3}
                  value={notesForPatient}
                  onChange={(e) => setNotesForPatient(e.target.value)}
                  className="w-full text-xs sm:text-sm border border-zinc-300 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-zinc-950/15 focus:border-zinc-950"
                  placeholder="Personalized clinical notes regarding technique and recovery..."
                />
              </div>
            </div>
          </div>

          {/* Right Col: Dual-Currency Cost Calculator & Submit Panel */}
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-2xs space-y-5 sticky top-4">
              <div className="flex items-center gap-2 pb-3 border-b border-zinc-200">
                <DollarSign className="w-5 h-5 text-emerald-600" />
                <h2 className="text-sm font-bold text-zinc-950">
                  Dual-Currency Cost Calculator
                </h2>
              </div>

              {/* Currency Display Cards */}
              <div className="space-y-3">
                {/* USD Base */}
                <div className="p-4 rounded-xl bg-zinc-950 text-white shadow-sm">
                  <div className="text-[10px] uppercase font-bold tracking-wider text-zinc-400">
                    Primary Currency (USD)
                  </div>
                  <div className="text-2xl sm:text-3xl font-extrabold font-mono text-emerald-400 mt-0.5">
                    ${totalUSD.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-1">
                    Standard international billing baseline
                  </div>
                </div>

                {/* INR Conversion */}
                <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-950">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Indian Rupee (INR)</span>
                    <span className="text-[10px] text-zinc-500">@ ₹{USD_TO_INR} / USD</span>
                  </div>
                  <div className="text-lg font-bold font-mono text-zinc-950 mt-1">
                    ₹{totalINR.toLocaleString()}
                  </div>
                </div>

                {/* EUR Conversion */}
                <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-950">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Euro (EUR)</span>
                    <span className="text-[10px] text-zinc-500">@ €{USD_TO_EUR} / USD</span>
                  </div>
                  <div className="text-lg font-bold font-mono text-zinc-950 mt-1">
                    €{totalEUR.toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Summary Stats */}
              <div className="pt-3 border-t border-zinc-200 text-xs space-y-1.5 text-zinc-600">
                <div className="flex justify-between">
                  <span>Inpatient Stay:</span>
                  <strong className="text-zinc-950">{hospitalStayDays} Days</strong>
                </div>
                <div className="flex justify-between">
                  <span>ICU Coverage:</span>
                  <strong className="text-zinc-950">{icuStayDays} Days</strong>
                </div>
                <div className="flex justify-between">
                  <span>Line Items Count:</span>
                  <strong className="text-zinc-950">{lineItems.length} items</strong>
                </div>
                <div className="flex justify-between">
                  <span>Quote Validity:</span>
                  <strong className="text-zinc-950">{validityDays} Days</strong>
                </div>
              </div>

              {/* Submit Quote CTA */}
              <button
                type="button"
                onClick={handleSubmitQuote}
                className="w-full py-3 px-4 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white font-bold text-xs sm:text-sm shadow-sm transition-all flex items-center justify-center gap-2 min-h-[48px] cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Submit Quote to Patient</span>
              </button>

              <p className="text-[11px] text-zinc-400 text-center">
                Quote is transmitted to patient inbox & synchronized with MediVoyage Quote Comparison matrix.
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* History Tab */
        <div className="space-y-4">
          {quotes.map((q) => {
            const qTotal = q.lineItems.reduce((acc, curr) => acc + curr.amountUSD, 0);
            return (
              <div
                key={q.quoteId}
                className="bg-white rounded-2xl border border-zinc-200 shadow-2xs p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-zinc-100">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-zinc-950 bg-zinc-100 px-2 py-0.5 rounded">
                      {q.quoteId}
                    </span>
                    <span className="text-xs text-zinc-500 font-mono">
                      Target: {q.patientOpaqueId}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-emerald-100 text-emerald-800">
                      {q.status}
                    </span>
                  </div>
                  <span className="text-xs text-zinc-400">Issued: {q.createdAt}</span>
                </div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-zinc-950">{q.procedureTitle}</h3>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {q.hospitalStayDays} Days Hospital ({q.icuStayDays} Days ICU) · Valid for {q.validityDays} days
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-black font-mono text-zinc-950">
                      ${qTotal.toLocaleString()} USD
                    </div>
                    <div className="text-xs text-zinc-500">
                      ~ ₹{Math.round(qTotal * USD_TO_INR).toLocaleString()} / €{Math.round(qTotal * USD_TO_EUR).toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap gap-2 text-xs text-zinc-600">
                  {q.lineItems.map((item) => (
                    <span
                      key={item.id}
                      className="px-2.5 py-1 bg-zinc-50 border border-zinc-200 rounded text-[11px]"
                    >
                      {item.category}: ${item.amountUSD}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
