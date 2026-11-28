import { useState, useEffect } from 'react';
import {
  X,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { useCurrency } from '../../../context/CurrencyContext';
import { SEED_TREATMENTS, SEED_DESTINATIONS } from '../../../data/medivoyage/seedData';

export function QuickQuoteModal() {
  const { isQuoteModalOpen, closeQuoteModal, quotePrefill, formatPrice, currency } = useCurrency();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedTreatment, setSelectedTreatment] = useState(SEED_TREATMENTS[0].title);
  const [selectedDestination, setSelectedDestination] = useState('Any Recommended');
  const [patientName, setPatientName] = useState('');
  const [patientEmail, setPatientEmail] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientCountry, setPatientCountry] = useState('United States');
  const [urgency, setUrgency] = useState<'immediate' | '1-3_months' | 'exploring'>('1-3_months');
  const [hasRecords, setHasRecords] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [quoteReference, setQuoteReference] = useState('');

  useEffect(() => {
    if (quotePrefill) {
      if (quotePrefill.treatment) setSelectedTreatment(quotePrefill.treatment);
      if (quotePrefill.destination) setSelectedDestination(quotePrefill.destination);
    }
    if (isQuoteModalOpen) {
      setStep(1);
      setIsSubmitting(false);
    }
  }, [quotePrefill, isQuoteModalOpen]);

  if (!isQuoteModalOpen) return null;

  const currentTx = SEED_TREATMENTS.find((t) => t.title === selectedTreatment) ?? SEED_TREATMENTS[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setTimeout(() => {
      const ref = `MV-${Math.floor(100000 + Math.random() * 900000)}`;
      setQuoteReference(ref);
      setIsSubmitting(false);
      setStep(3);
    }, 700);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quote-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-sm animate-fade-in"
    >
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-zinc-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-zinc-950 border-b border-zinc-800 text-white px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-zinc-950">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 id="quote-modal-title" className="text-lg font-bold text-white">
                Get a Free Guaranteed Medical Quote
              </h2>
              <p className="text-xs text-zinc-400">
                Itemized pricing from JCI/NABH accredited hospitals · No hidden fees
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeQuoteModal}
            className="rounded-full p-2 text-zinc-400 hover:text-white hover:bg-zinc-800 transition cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="bg-zinc-50 border-b border-zinc-200 px-6 py-3 flex items-center justify-between text-xs text-zinc-600 font-medium">
          <span className={`flex items-center gap-1.5 ${step === 1 ? 'text-zinc-950 font-bold' : ''}`}>
            <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${step === 1 ? 'bg-zinc-950 text-white' : 'bg-zinc-200 text-zinc-700'}`}>
              1
            </span>
            <span>Procedure & Destination</span>
          </span>
          <span className="text-zinc-300">→</span>
          <span className={`flex items-center gap-1.5 ${step === 2 ? 'text-zinc-950 font-bold' : ''}`}>
            <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${step === 2 ? 'bg-zinc-950 text-white' : 'bg-zinc-200 text-zinc-700'}`}>
              2
            </span>
            <span>Patient Contact</span>
          </span>
          <span className="text-zinc-300">→</span>
          <span className={`flex items-center gap-1.5 ${step === 3 ? 'text-emerald-700 font-bold' : ''}`}>
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-800 text-[11px]">
              3
            </span>
            <span>Instant Quote Estimate</span>
          </span>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto flex-1">
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <label htmlFor="quote-treatment" className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 mb-1.5">
                  Select Medical Procedure / Treatment
                </label>
                <div className="relative">
                  <select
                    id="quote-treatment"
                    value={selectedTreatment}
                    onChange={(e) => setSelectedTreatment(e.target.value)}
                    className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-3 text-sm text-zinc-950 shadow-2xs focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/15 outline-none"
                  >
                    {SEED_TREATMENTS.map((t) => (
                      <option key={t.treatmentId} value={t.title}>
                        {t.title} ({formatPrice(t.costRangeUsdMin)} – {formatPrice(t.costRangeUsdMax)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="quote-destination" className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 mb-1.5">
                  Preferred Healthcare Destination
                </label>
                <select
                  id="quote-destination"
                  value={selectedDestination}
                  onChange={(e) => setSelectedDestination(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-3 text-sm text-zinc-950 shadow-2xs focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/15 outline-none"
                >
                  <option value="Any Recommended">Any Recommended (We compare all eligible accredited hospitals)</option>
                  {SEED_DESTINATIONS.map((d) => (
                    <option key={d.slug} value={d.countryName}>
                      {d.flag} {d.countryName} (Save up to {d.savingsVsUs}%)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 mb-1.5">
                  Expected Travel Timeframe
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'immediate', label: 'Within 2 weeks', sub: 'Urgent care' },
                    { id: '1-3_months', label: '1 - 3 months', sub: 'Planned surgery' },
                    { id: 'exploring', label: 'Exploring options', sub: 'Information gathering' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setUrgency(item.id as typeof urgency)}
                      className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                        urgency === item.id
                          ? 'border-zinc-950 bg-zinc-950 text-white'
                          : 'border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800'
                      }`}
                    >
                      <div className="text-xs font-semibold">{item.label}</div>
                      <div className={`text-[10px] ${urgency === item.id ? 'text-zinc-300' : 'text-zinc-500'}`}>{item.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Estimate Preview Callout */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-emerald-900">
                    Typical Cross-Border Cost Range ({currency}):
                  </span>
                  <span className="text-base font-extrabold text-emerald-950">
                    {formatPrice(currentTx.costRangeUsdMin)} – {formatPrice(currentTx.costRangeUsdMax)}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-emerald-800">
                  <span>US Comparable: {formatPrice(currentTx.costComparison[0]?.costUsd ?? 50000)}</span>
                  <span className="font-semibold text-emerald-900">Average Savings: ~75% to 85%</span>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-zinc-800 transition min-h-[44px] cursor-pointer"
                >
                  <span>Continue to Patient Details</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="patient-name" className="block text-xs font-semibold text-zinc-700 mb-1">
                    Full Legal Name *
                  </label>
                  <input
                    id="patient-name"
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="e.g. Eleanor Vance"
                    className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-950 shadow-2xs focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/15 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="patient-email" className="block text-xs font-semibold text-zinc-700 mb-1">
                    Email Address *
                  </label>
                  <input
                    id="patient-email"
                    type="email"
                    required
                    value={patientEmail}
                    onChange={(e) => setPatientEmail(e.target.value)}
                    placeholder="e.g. eleanor@example.com"
                    className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-950 shadow-2xs focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/15 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="patient-phone" className="block text-xs font-semibold text-zinc-700 mb-1">
                    Phone / WhatsApp Number *
                  </label>
                  <input
                    id="patient-phone"
                    type="tel"
                    required
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                    placeholder="+1 (555) 000-0000"
                    className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-950 shadow-2xs focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/15 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="patient-country" className="block text-xs font-semibold text-zinc-700 mb-1">
                    Country of Residence *
                  </label>
                  <select
                    id="patient-country"
                    value={patientCountry}
                    onChange={(e) => setPatientCountry(e.target.value)}
                    className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-950 shadow-2xs focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/15 outline-none"
                  >
                    <option value="United States">🇺🇸 United States</option>
                    <option value="United Kingdom">🇬🇧 United Kingdom</option>
                    <option value="Canada">🇨🇦 Canada</option>
                    <option value="Australia">🇦🇺 Australia</option>
                    <option value="UAE">🇦🇪 United Arab Emirates</option>
                    <option value="Saudi Arabia">🇸🇦 Saudi Arabia</option>
                    <option value="Nigeria">🇳🇬 Nigeria</option>
                    <option value="Kenya">🇰🇪 Kenya</option>
                    <option value="Other">🌐 Other Country</option>
                  </select>
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasRecords}
                    onChange={(e) => setHasRecords(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-zinc-950 accent-zinc-950"
                  />
                  <span className="text-xs text-zinc-700 leading-relaxed">
                    I have recent medical records / imaging scans (e.g. MRI, CT, Angiogram, Biopsy).
                    <span className="block text-[11px] text-zinc-500">
                      You will receive a secure encrypted link to upload reports into our Zero-PHI records vault.
                    </span>
                  </span>
                </label>
              </div>

              <div className="flex items-center gap-2 text-xs text-zinc-500 pt-1">
                <Lock className="h-3.5 w-3.5 text-emerald-600" />
                <span>Your contact data is encrypted under DPDP & HIPAA rules. Zero marketing spam.</span>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-xl border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-zinc-800 transition disabled:opacity-50 min-h-[44px] cursor-pointer"
                >
                  {isSubmitting ? (
                    <span>Generating Official Quote...</span>
                  ) : (
                    <>
                      <span>Submit Quote Request</span>
                      <Sparkles className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <div className="space-y-5 text-center py-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 ring-8 ring-emerald-50">
                <CheckCircle2 className="h-8 w-8" />
              </div>

              <div>
                <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 mb-2">
                  Quote Case #{quoteReference}
                </span>
                <h3 className="text-xl font-bold text-zinc-950">
                  Your Free Medical Travel Quote is Generated!
                </h3>
                <p className="mt-1 text-xs text-zinc-600 max-w-md mx-auto">
                  A personalized quote brief has been prepared for <strong className="text-zinc-950">{patientName || 'you'}</strong> and dispatched to <strong className="text-zinc-950">{patientEmail || 'your email'}</strong>.
                </p>
              </div>

              {/* Summary Card */}
              <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-left space-y-2 max-w-lg mx-auto">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-500">Requested Treatment:</span>
                  <span className="font-semibold text-zinc-900">{selectedTreatment}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-500">Destination Preference:</span>
                  <span className="font-semibold text-zinc-900">{selectedDestination}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-500">Estimated Cost ({currency}):</span>
                  <span className="font-bold text-emerald-700 text-sm">
                    {formatPrice(currentTx.costRangeUsdMin)} – {formatPrice(currentTx.costRangeUsdMax)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-500">Hospitals Matched:</span>
                  <span className="font-semibold text-zinc-950">3 JCI / NABH Quaternary Centers</span>
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-800 text-left flex items-start gap-2.5 max-w-lg mx-auto">
                <ShieldCheck className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                <span>
                  Our International Care Coordinator will connect with you via WhatsApp/Email within <strong>4 hours</strong> with normalized line-item hospital comparisons.
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeQuoteModal}
                  className="w-full sm:w-auto rounded-xl bg-zinc-950 px-6 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 transition min-h-[44px] cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
