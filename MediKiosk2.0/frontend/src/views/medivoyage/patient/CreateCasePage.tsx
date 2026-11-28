import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  DollarSign,
  FolderHeart,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { usePatient } from './PatientContext';

export function CreateCasePage() {
  const navigate = useNavigate();
  const { vaultDocuments, createNewCase } = usePatient();

  const [currentStep, setCurrentStep] = useState(1);

  // Step 1: Condition & Specialty
  const [conditionTitle, setConditionTitle] = useState('');
  const [specialty, setSpecialty] = useState('Cardiology & Cardiac Surgery');
  const [symptoms, setSymptoms] = useState('');
  const [severity, setSeverity] = useState('moderate');

  // Step 2: Destination & Travel Timeframe
  const [preferredDestination, setPreferredDestination] = useState('India');
  const [travelTimeframe, setTravelTimeframe] = useState('within_1_month');
  const [passportReady, setPassportReady] = useState(true);

  // Step 3: Budget & Hospitality Preferences
  const [budgetTier, setBudgetTier] = useState('standard');
  const [accommodationPreference, setAccommodationPreference] = useState('deluxe_inpatient');
  const [companionCount, setCompanionCount] = useState('1');

  // Step 4: Vaulted Records Selection
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>(
    vaultDocuments.map((d) => d.id)
  );

  // Step 5: Submission & Quote Trigger
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedCaseId, setSubmittedCaseId] = useState<string | null>(null);

  const toggleDocSelection = (id: string) => {
    setSelectedDocIds((prev) =>
      prev.includes(id) ? prev.filter((dId) => dId !== id) : [...prev, id]
    );
  };

  const handleCaseSubmit = () => {
    setIsSubmitting(true);

    setTimeout(() => {
      const newCaseId = createNewCase({
        conditionTitle: conditionTitle || 'Minimally Invasive Cardiac Evaluation',
        specialty,
        targetDestination: `${preferredDestination} Preferred`,
        recordsCount: selectedDocIds.length,
        targetTravelDate: '2026-12-15',
      });

      setIsSubmitting(false);
      setSubmittedCaseId(newCaseId);
    }, 1200);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Wizard Progress Indicator */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              5-Step Clinical Intake Wizard
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
              Create New Medical Tourism Case
            </h1>
          </div>
          <span className="text-xs font-bold bg-zinc-950 text-white px-3 py-1 rounded-full">
            Step {currentStep} of 5
          </span>
        </div>

        {/* 5 Step Pills */}
        <div className="grid grid-cols-5 gap-2">
          {[
            { step: 1, label: 'Condition' },
            { step: 2, label: 'Destination' },
            { step: 3, label: 'Budget' },
            { step: 4, label: 'Records' },
            { step: 5, label: 'Review' },
          ].map((s) => {
            const isCompleted = s.step < currentStep;
            const isCurrent = s.step === currentStep;
            return (
              <div key={s.step} className="text-center">
                <div
                  className={`h-2 rounded-full transition-all duration-300 ${
                    isCurrent
                      ? 'bg-zinc-950'
                      : isCompleted
                      ? 'bg-emerald-500'
                      : 'bg-slate-200'
                  }`}
                />
                <span className="block text-[10px] font-bold text-slate-600 mt-1 truncate">
                  {s.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Step Content Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 sm:p-8">
        {/* STEP 1: Condition & Specialty */}
        {currentStep === 1 && (
          <div className="space-y-5 animate-fade-in">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Stethoscope className="h-5 w-5 text-zinc-950" />
                <span>Step 1: Clinical Condition & Primary Symptoms</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Describe the diagnosed condition or elective procedure you are seeking abroad.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="cond-title" className="block text-xs font-bold text-slate-700 mb-1">
                  Procedure or Clinical Diagnosis Title
                </label>
                <input
                  id="cond-title"
                  type="text"
                  placeholder="e.g. Minimally Invasive Direct Coronary Artery Bypass (MIDCAB)"
                  value={conditionTitle}
                  onChange={(e) => setConditionTitle(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-xs text-zinc-900 focus:bg-white focus:border-zinc-950"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="specialty-sel" className="block text-xs font-bold text-slate-700 mb-1">
                    Medical Specialty
                  </label>
                  <select
                    id="specialty-sel"
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:bg-white"
                  >
                    <option value="Cardiology & Cardiac Surgery">Cardiology & Cardiac Surgery</option>
                    <option value="Orthopedic & Joint Replacement">Orthopedic & Joint Replacement</option>
                    <option value="Oncology & Proton Therapy">Oncology & Proton Therapy</option>
                    <option value="Neuro & Spine Surgery">Neuro & Spine Surgery</option>
                    <option value="Fertility & IVF">Fertility & IVF</option>
                    <option value="Bariatric & Metabolic Surgery">Bariatric & Metabolic Surgery</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="severity-sel" className="block text-xs font-bold text-slate-700 mb-1">
                    Current Symptom Severity
                  </label>
                  <select
                    id="severity-sel"
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:bg-white"
                  >
                    <option value="mild">Mild (Stable exertion symptoms)</option>
                    <option value="moderate">Moderate (Daily activity limitation)</option>
                    <option value="significant">Significant (Urgent elective scheduling required)</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="symptoms-desc" className="block text-xs font-bold text-slate-700 mb-1">
                  Clinical Symptoms & Prior Diagnostic Findings
                </label>
                <textarea
                  id="symptoms-desc"
                  rows={3}
                  placeholder="e.g. Angina on moderate exertion (walking uphill). Recent 128-slice CT scan revealed 85% proximal LAD stenosis. Echocardiogram shows preserved LVEF 52%."
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-xs text-zinc-900 focus:bg-white focus:border-zinc-950"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Destination & Travel Timeframe */}
        {currentStep === 2 && (
          <div className="space-y-5 animate-fade-in">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <MapPin className="h-5 w-5 text-zinc-950" />
                <span>Step 2: Destination Preferences & Travel Window</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Select your preferred destination country for treatment and target travel timeframe.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { name: 'India', flag: '🇮🇳', hub: 'Chennai / Delhi / Mumbai', savings: '~90% vs US', jci: '42+ JCI Hospitals' },
                { name: 'Thailand', flag: '🇹🇭', hub: 'Bangkok (Bumrungrad / BDMS)', savings: '~85% vs US', jci: '60+ JCI Hospitals' },
                { name: 'Turkey', flag: '🇹🇷', hub: 'Istanbul (Memorial / Acıbadem)', savings: '~80% vs US', jci: '35+ JCI Hospitals' },
              ].map((dest) => (
                <div
                  key={dest.name}
                  onClick={() => setPreferredDestination(dest.name)}
                  className={`p-4 rounded-xl border cursor-pointer transition text-left ${
                    preferredDestination === dest.name
                      ? 'border-zinc-950 bg-zinc-50 ring-2 ring-zinc-950/20'
                      : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
                  }`}
                >
                  <div className="text-2xl mb-1">{dest.flag}</div>
                  <div className="font-bold text-sm text-slate-900">{dest.name}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{dest.hub}</div>
                  <div className="mt-2 text-[10px] font-bold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-md inline-block">
                    {dest.savings}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label htmlFor="timeframe-sel" className="block text-xs font-bold text-slate-700 mb-1">
                  Target Travel Timeframe
                </label>
                <select
                  id="timeframe-sel"
                  value={travelTimeframe}
                  onChange={(e) => setTravelTimeframe(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:bg-white"
                >
                  <option value="within_2_weeks">Urgent: Within 2 Weeks</option>
                  <option value="within_1_month">Standard: Within 1 Month</option>
                  <option value="within_3_months">Elective: Within 2 to 3 Months</option>
                  <option value="flexible">Flexible / Exploring Quotes</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Passport & Travel Readiness
                </label>
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={passportReady}
                    onChange={(e) => setPassportReady(e.target.checked)}
                    className="rounded text-zinc-950 focus:ring-zinc-950"
                  />
                  <span className="text-xs text-slate-700 font-medium">
                    Passport valid for at least 6 months
                  </span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Budget & Hospitality */}
        {currentStep === 3 && (
          <div className="space-y-5 animate-fade-in">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-zinc-950" />
                <span>Step 3: Budget Tier & Accommodation Preferences</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Customize your stay preference from hospital private rooms to recovery resorts.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'standard', title: 'Standard Care Tier', desc: 'Single private inpatient room, essential nursing, standard airport transfer.', cost: '$6,500 – $8,000' },
                { id: 'executive', title: 'Executive Deluxe', desc: 'Hospital deluxe suite, companion sofa-bed, dedicated English translator.', cost: '$8,000 – $10,500' },
                { id: 'vip', title: 'VIP Royal Convalescence', desc: 'Presidential suite, private chef, 5-star seaside recovery resort after discharge.', cost: '$11,000+' },
              ].map((tier) => (
                <div
                  key={tier.id}
                  onClick={() => setBudgetTier(tier.id)}
                  className={`p-4 rounded-xl border cursor-pointer transition text-left ${
                    budgetTier === tier.id
                      ? 'border-zinc-950 bg-zinc-50 ring-2 ring-zinc-950/20'
                      : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
                  }`}
                >
                  <div className="font-bold text-sm text-slate-900">{tier.title}</div>
                  <div className="text-[11px] text-slate-500 mt-1">{tier.desc}</div>
                  <div className="text-xs font-bold text-zinc-950 mt-2">{tier.cost}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label htmlFor="accom-sel" className="block text-xs font-bold text-slate-700 mb-1">
                  Accommodation Preference
                </label>
                <select
                  id="accom-sel"
                  value={accommodationPreference}
                  onChange={(e) => setAccommodationPreference(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:bg-white"
                >
                  <option value="deluxe_inpatient">Hospital Private Deluxe Room</option>
                  <option value="suite_companion">Hospital Suite with Companion Room</option>
                  <option value="resort_partner">JCI-Partnered Post-Op Recovery Resort</option>
                </select>
              </div>

              <div>
                <label htmlFor="companion-sel" className="block text-xs font-bold text-slate-700 mb-1">
                  Traveling Companions (Caregiver / Family)
                </label>
                <select
                  id="companion-sel"
                  value={companionCount}
                  onChange={(e) => setCompanionCount(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:bg-white"
                >
                  <option value="0">Solo Traveler (Hospital Escort Needed)</option>
                  <option value="1">1 Companion (Spouse / Family Caregiver)</option>
                  <option value="2">2+ Companions</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Medical Records Attachment */}
        {currentStep === 4 && (
          <div className="space-y-5 animate-fade-in">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <FolderHeart className="h-5 w-5 text-zinc-950" />
                <span>Step 4: Attach Vaulted Diagnostics to Case</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Select which verified diagnostic records from your Zero-PHI Vault should be evaluated by hospital medical boards.
              </p>
            </div>

            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {vaultDocuments.map((doc) => {
                const isSelected = selectedDocIds.includes(doc.id);
                return (
                  <div
                    key={doc.id}
                    onClick={() => toggleDocSelection(doc.id)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'border-zinc-950 bg-zinc-50'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-slate-900">{doc.title}</span>
                        <span className="text-[10px] text-slate-400 font-mono">({doc.fileName})</span>
                      </div>
                      <p className="text-[11px] text-slate-600 line-clamp-1">{doc.summary}</p>
                    </div>

                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => {}} // handled by parent container click
                      className="h-4 w-4 rounded border-zinc-300 text-zinc-950 focus:ring-zinc-950"
                    />
                  </div>
                );
              })}
            </div>

            <p className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-1">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>
                {selectedDocIds.length} records selected. Consented hospitals will review these under strict NDA & ISO 27001 safeguards.
              </span>
            </p>
          </div>
        )}

        {/* STEP 5: Review & Submit */}
        {currentStep === 5 && (
          <div className="space-y-5 animate-fade-in">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                <span>Step 5: Review & Trigger Instant Quote Generation</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Confirm your case details. Submitting triggers real-time matching with accredited international surgical centers.
              </p>
            </div>

            {submittedCaseId ? (
              <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-300 text-center space-y-4">
                <div className="h-12 w-12 rounded-full bg-emerald-600 text-white mx-auto flex items-center justify-center">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-emerald-900">
                    Case Successfully Created & Dispatched!
                  </h3>
                  <p className="text-xs text-emerald-800 mt-1">
                    Assigned Case ID: <strong>{submittedCaseId}</strong>. Hospitals in {preferredDestination} have been notified.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => navigate('/medivoyage/patient/quotes')}
                    className="px-4 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white font-bold text-xs shadow-xs transition min-h-[44px]"
                  >
                    View & Compare Quotes
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/medivoyage/patient/dashboard')}
                    className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold text-xs transition"
                  >
                    Return to Dashboard
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Condition:</span>
                    <strong className="text-slate-900">{conditionTitle || 'MIDCAB Cardiac Evaluation'}</strong>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Specialty:</span>
                    <span className="text-slate-900 font-medium">{specialty}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Preferred Destination:</span>
                    <span className="text-slate-900 font-medium">{preferredDestination}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Target Timeframe:</span>
                    <span className="text-slate-900 font-medium">{travelTimeframe.replace(/_/g, ' ')}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Budget Tier:</span>
                    <span className="text-slate-900 font-medium capitalize">{budgetTier}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Vaulted Records Attached:</span>
                    <span className="text-slate-900 font-bold">{selectedDocIds.length} Documents</span>
                  </div>
                </div>

                <div className="p-3 bg-zinc-950 rounded-xl border border-zinc-900 text-[11px] text-zinc-200 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-white shrink-0" />
                  <span>
                    MediVoyage AI matching will immediately score hospital surgical success rates and deliver personalized line-item quotes within 15 minutes.
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Wizard Navigation Footer */}
        {!submittedCaseId && (
          <div className="mt-8 pt-4 border-t border-slate-100 flex items-center justify-between">
            {currentStep > 1 ? (
              <button
                type="button"
                onClick={() => setCurrentStep((prev) => prev - 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition min-h-[38px]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
            ) : (
              <div />
            )}

            {currentStep < 5 ? (
              <button
                type="button"
                onClick={() => setCurrentStep((prev) => prev + 1)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-bold shadow-xs transition min-h-[48px]"
              >
                <span>Continue to Step {currentStep + 1}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleCaseSubmit}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-bold shadow-md transition min-h-[48px]"
              >
                {isSubmitting ? (
                  <span>Dispatching to Hospital Boards...</span>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Submit Case & Trigger Quotes</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
