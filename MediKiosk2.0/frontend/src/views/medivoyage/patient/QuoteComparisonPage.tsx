import { useNavigate, Link } from 'react-router-dom';
import {
  Scale,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  ArrowRight,
  MessageSquare,
} from 'lucide-react';
import { usePatient } from './PatientContext';
import { useCurrency } from '../../../context/CurrencyContext';

export function QuoteComparisonPage() {
  const navigate = useNavigate();
  const { quotes, selectedQuoteId, setSelectedQuoteId, updateCaseStatus, activeCaseId } = usePatient();
  const { formatPrice } = useCurrency();

  const handleSelectQuoteAndBook = (quoteId: string) => {
    setSelectedQuoteId(quoteId);
    updateCaseStatus(activeCaseId, 'provider_selected');
    navigate('/medivoyage/patient/bookings');
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <Scale className="h-5 w-5" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Corridor Decision Matrix
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 mt-1">
            Side-by-Side Hospital Quotes Comparison
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl mt-1 leading-relaxed">
            Review detailed clinical line-item packages, surgical accreditation standards, doctor
            credentials, and verified inclusions across JCI-accredited centers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/medivoyage/patient/messages"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold shadow-2xs transition"
          >
            <MessageSquare className="h-4 w-4 text-slate-500" />
            <span>Ask Coordinator</span>
          </Link>
        </div>
      </div>

      {/* Comparison Grid Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {quotes.map((q) => {
          const isSelected = selectedQuoteId === q.id;
          const savingsAmount = q.benchmarkUsCostUsd - q.totalCostUsd;
          const savingsPct = Math.round((savingsAmount / q.benchmarkUsCostUsd) * 100);

          return (
            <div
              key={q.id}
              className={`bg-white rounded-3xl border transition-all duration-300 flex flex-col justify-between overflow-hidden relative shadow-2xs ${
                isSelected
                  ? 'border-zinc-950 ring-2 ring-zinc-950/20 shadow-lg'
                  : 'border-zinc-200 hover:border-zinc-950 hover:shadow-md'
              }`}
            >
              {/* Highlight ribbon for top value */}
              {q.id === 'QUO-2026-APOLLO' && (
                <div className="bg-zinc-950 text-white text-[11px] font-bold text-center py-1.5 tracking-wide uppercase">
                  ★ Best Overall Value & Highest Volume
                </div>
              )}

              <div className="p-6 space-y-6">
                {/* Hospital Header */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-2xl">{q.flag}</span>
                    <span className="text-xs text-slate-500 font-medium">
                      {q.city}, {q.country}
                    </span>
                  </div>

                  <h3 className="font-extrabold text-base text-slate-900 leading-tight">
                    {q.hospitalName}
                  </h3>

                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {q.accreditations.map((acc) => (
                      <span
                        key={acc}
                        className="text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full"
                      >
                        {acc}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Price Display */}
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 text-center space-y-1">
                  <div className="text-xs text-slate-400 line-through">
                    US/UK Avg: {formatPrice(q.benchmarkUsCostUsd)}
                  </div>
                  <div className="text-3xl font-black text-slate-900">
                    {formatPrice(q.totalCostUsd)}
                  </div>
                  <div className="text-xs font-bold text-emerald-600">
                    Save {formatPrice(savingsAmount)} ({savingsPct}%)
                  </div>
                  <div className="text-[10px] text-slate-400 pt-1">
                    Transparent all-inclusive fixed package
                  </div>
                </div>

                {/* Lead Doctor Spotlight */}
                <div className="p-3.5 bg-slate-50/70 rounded-xl border border-slate-200/70 flex items-center gap-3">
                  <img
                    src={q.doctorImage}
                    alt={q.doctorName}
                    className="h-12 w-12 rounded-xl object-cover border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <h4 className="font-bold text-xs text-slate-900 truncate">{q.doctorName}</h4>
                    <p className="text-[10px] text-slate-500 line-clamp-1">{q.doctorCredentials}</p>
                    <p className="text-[10px] font-semibold text-zinc-700 mt-0.5">
                      {q.doctorExperienceYears} yrs experience · {q.doctorSurgeryCount}+ procedures
                    </p>
                  </div>
                </div>

                {/* Stay & Timeline Specs */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 bg-slate-50 rounded-lg text-center">
                    <span className="block text-[10px] text-slate-400 uppercase font-bold">Total Stay</span>
                    <strong className="text-slate-800 font-bold">{q.hospitalStayDays} Days</strong>
                  </div>
                  <div className="p-2.5 bg-slate-50 rounded-lg text-center">
                    <span className="block text-[10px] text-slate-400 uppercase font-bold">Cardiac ICU</span>
                    <strong className="text-slate-800 font-bold">{q.icuStayDays} Days</strong>
                  </div>
                </div>

                {/* Line-Item Inclusions */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Package Inclusions
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {q.inclusions.map((inc, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span className="text-[11px] leading-snug">{inc}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Exclusions */}
                <div className="space-y-1.5 pt-2 border-t border-slate-100">
                  <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Exclusions
                  </h4>
                  <ul className="space-y-1 text-[11px] text-slate-500">
                    {q.exclusions.map((exc, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <XCircle className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span>{exc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Action Footer */}
              <div className="p-4 bg-slate-50/80 border-t border-slate-100 space-y-2">
                <button
                  type="button"
                  onClick={() => handleSelectQuoteAndBook(q.id)}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-xs min-h-[48px] bg-zinc-950 hover:bg-zinc-800 text-white"
                >
                  <span>Select & Proceed to Escrow Booking</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <div className="text-center">
                  <span className="text-[10px] text-slate-400">
                    Quote valid until: {q.validUntil} · Zero commitment until deposit
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Escrow & Clinical Transparency Notice */}
      <div className="p-5 bg-zinc-950 text-white rounded-2xl border border-zinc-900 text-xs text-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-6 w-6 text-emerald-600 shrink-0" />
          <div>
            <span className="font-bold text-slate-900 block">
              MediVoyage Price Cap & Escrow Fiduciary Protection
            </span>
            <span className="text-slate-600 text-[11px]">
              Every quote is legally bound to our Fair Price charter. Funds are held in audited escrow accounts until clinical admission.
            </span>
          </div>
        </div>

        <Link
          to="/medivoyage/patient/bookings"
          className="text-xs font-bold text-white hover:underline shrink-0"
        >
          Explore Escrow Details & Concierge →
        </Link>
      </div>
    </div>
  );
}
