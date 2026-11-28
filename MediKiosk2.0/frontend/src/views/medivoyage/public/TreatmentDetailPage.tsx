import { useParams, Link } from 'react-router-dom';
import { useState } from 'react';
import {
  Check,
  TrendingDown,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useCurrency } from '../../../context/CurrencyContext';
import {
  SEED_TREATMENTS,
  SEED_HOSPITALS,
  SEED_DOCTORS,
  type TreatmentItem,
} from '../../../data/medivoyage/seedData';

export function TreatmentDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { formatPrice, currency, openQuoteModal } = useCurrency();
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const treatment: TreatmentItem =
    SEED_TREATMENTS.find((t) => t.slug === slug) ?? SEED_TREATMENTS[0];

  const usCost =
    treatment.costComparison.find((c) => c.country === 'United States')?.costUsd ?? 50000;
  const bestSavings = Math.round(((usCost - treatment.costRangeUsdMin) / usCost) * 100);

  // Filter hospitals matching category or country
  const matchedHospitals = SEED_HOSPITALS.filter((h) =>
    h.specialties.some(
      (sp) =>
        sp.toLowerCase().includes(treatment.category.toLowerCase()) ||
        treatment.title.toLowerCase().includes(sp.toLowerCase())
    )
  ).slice(0, 3);

  // Filter doctors matching department
  const matchedDoctors = SEED_DOCTORS.filter(
    (d) =>
      d.department.toLowerCase().includes(treatment.category.toLowerCase()) ||
      d.subSpecialty.toLowerCase().includes(treatment.category.toLowerCase())
  ).slice(0, 3);

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col font-sans pb-16 text-zinc-950">
      {/* Top Breadcrumb & Hero */}
      <div className="bg-white text-zinc-950 py-12 px-4 sm:px-6 lg:px-8 border-b border-zinc-200">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium mb-4">
            <Link to="/medivoyage" className="hover:text-zinc-950 transition">Home</Link>
            <span className="text-zinc-400">/</span>
            <Link to="/treatments" className="hover:text-zinc-950 transition">Treatments</Link>
            <span className="text-zinc-400">/</span>
            <span className="text-zinc-950 font-semibold truncate">{treatment.title}</span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-zinc-950 text-white text-xs font-bold uppercase tracking-wider px-3 py-1">
                  {treatment.category} Surgery
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold px-3 py-1 border border-emerald-200">
                  <TrendingDown className="h-3 w-3 text-emerald-600" /> Save up to {bestSavings}% vs US
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-zinc-950 leading-tight">
                {treatment.title}
              </h1>

              <p className="text-sm sm:text-base text-zinc-600 leading-relaxed">
                {treatment.description}
              </p>
            </div>

            {/* Quick Price Card */}
            <div className="rounded-3xl border border-zinc-900 bg-zinc-950 p-6 text-white min-w-[280px] shadow-lg flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-semibold uppercase text-zinc-400 block">
                  International Package Estimate ({currency})
                </span>
                <div className="text-3xl font-black mt-1 text-white">
                  {formatPrice(treatment.costRangeUsdMin)} – {formatPrice(treatment.costRangeUsdMax)}
                </div>
                <div className="text-xs text-zinc-400 mt-1">
                  US Domestic Comparable: <span className="line-through">{formatPrice(usCost)}</span>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-zinc-800 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => openQuoteModal({ treatment: treatment.title })}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-white hover:bg-zinc-100 text-zinc-950 px-5 py-3 text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer"
                >
                  <Sparkles className="h-4 w-4 text-emerald-600" />
                  <span>Get Free Procedure Quote</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-6">
        {/* Quick Highlights Bar */}
        <div className="rounded-2xl bg-white p-4 sm:p-5 shadow-md border border-zinc-200 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div>
            <div className="text-[11px] font-semibold text-zinc-400 uppercase">Hospital Stay</div>
            <div className="text-lg font-extrabold text-zinc-950 mt-0.5">{treatment.typicalDurationDays} Days</div>
          </div>
          <div>
            <div className="text-[11px] font-semibold text-zinc-400 uppercase">Recovery Period</div>
            <div className="text-lg font-extrabold text-zinc-950 mt-0.5">{treatment.recoveryTimeWeeks} Weeks</div>
          </div>
          <div>
            <div className="text-[11px] font-semibold text-zinc-400 uppercase">Success Rate</div>
            <div className="text-lg font-extrabold text-emerald-700 mt-0.5">{treatment.successRatePercentage}%</div>
          </div>
          <div>
            <div className="text-[11px] font-semibold text-zinc-400 uppercase">Accredited Corridors</div>
            <div className="text-lg font-extrabold text-zinc-950 mt-0.5">
              {treatment.popularDestinations.join(', ')}
            </div>
          </div>
        </div>

        {/* 2-Column Content Layout */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Column */}
          <div className="lg:col-span-2 space-y-10">
            {/* Overview */}
            <section className="rounded-3xl bg-white p-6 sm:p-8 shadow-2xs border border-zinc-200 space-y-4">
              <h2 className="text-xl font-bold text-zinc-950">Clinical Overview & Indications</h2>
              <p className="text-sm text-zinc-600 leading-relaxed whitespace-pre-line">
                {treatment.fullOverview}
              </p>

              {/* Inclusions */}
              <div className="mt-6 pt-6 border-t border-zinc-100">
                <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-900 mb-3">
                  Standard Medical Package Inclusions:
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {treatment.keyInclusions.map((inc) => (
                    <div key={inc} className="flex items-start gap-2 text-xs text-zinc-700">
                      <Check className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                      <span>{inc}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Country Cost Comparison Table */}
            <section className="rounded-3xl bg-white p-6 sm:p-8 shadow-2xs border border-zinc-200 space-y-4">
              <h2 className="text-xl font-bold text-zinc-950">
                Cost Benchmarks Across Global Corridors ({currency})
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-600 font-semibold">
                    <tr>
                      <th className="py-3 px-4">Country</th>
                      <th className="py-3 px-4">Cost ({currency})</th>
                      <th className="py-3 px-4">Savings vs US</th>
                      <th className="py-3 px-4">Waiting Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {treatment.costComparison.map((row) => (
                      <tr key={row.country} className="hover:bg-zinc-50 transition">
                        <td className="py-3 px-4 font-semibold text-zinc-950">
                          <span className="mr-2 text-base">{row.flag}</span>
                          {row.country}
                        </td>
                        <td className="py-3 px-4 font-bold text-zinc-900">
                          {formatPrice(row.costUsd)}
                        </td>
                        <td className="py-3 px-4 text-emerald-700 font-bold">
                          {row.country === 'United States' ? '—' : `Save ${row.savingsVsUsPct}%`}
                        </td>
                        <td className="py-3 px-4 text-zinc-600">
                          {row.waitingDays} days
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* FAQ Accordion */}
            <section className="rounded-3xl bg-white p-6 sm:p-8 shadow-2xs border border-zinc-200 space-y-4">
              <h2 className="text-xl font-bold text-zinc-950">Frequently Asked Clinical Questions</h2>
              <div className="divide-y divide-zinc-100">
                {treatment.faqs.map((faq, idx) => {
                  const isOpen = openFaqIndex === idx;
                  return (
                    <div key={faq.question} className="py-3.5">
                      <button
                        type="button"
                        onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                        className="flex items-center justify-between w-full text-left text-sm font-semibold text-zinc-950 hover:text-zinc-700 transition cursor-pointer"
                      >
                        <span>{faq.question}</span>
                        {isOpen ? (
                          <ChevronUp className="h-4 w-4 text-zinc-400 shrink-0" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-zinc-400 shrink-0" />
                        )}
                      </button>
                      {isOpen && (
                        <p className="mt-2 text-xs text-zinc-600 leading-relaxed pl-1">
                          {faq.answer}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Sidebar / Recommended Providers */}
          <div className="space-y-6">
            {/* Top Hospitals for this procedure */}
            <div className="rounded-3xl bg-white p-6 shadow-2xs border border-zinc-200 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-zinc-950">Top Accredited Hospitals</h3>
                <Link to="/hospitals" className="text-xs font-semibold text-zinc-950 hover:underline">
                  View All
                </Link>
              </div>

              <div className="space-y-4">
                {matchedHospitals.map((hosp) => (
                  <div key={hosp.providerId} className="border-b border-zinc-100 pb-3 last:border-0 last:pb-0">
                    <div className="flex items-center justify-between text-xs">
                      <Link
                        to={`/hospitals/${hosp.slug}`}
                        className="font-bold text-zinc-950 hover:underline"
                      >
                        {hosp.name}
                      </Link>
                      <span className="text-amber-600 font-bold">★ {hosp.rating}</span>
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      {hosp.city}, {hosp.country} · {hosp.accreditations.join(', ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Specialist Doctors */}
            <div className="rounded-3xl bg-white p-6 shadow-2xs border border-zinc-200 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-zinc-950">Specialist Surgeons</h3>
                <Link to="/doctors" className="text-xs font-semibold text-zinc-950 hover:underline">
                  View All
                </Link>
              </div>

              <div className="space-y-4">
                {matchedDoctors.map((doc) => (
                  <div key={doc.doctorId} className="flex items-center gap-3 border-b border-zinc-100 pb-3 last:border-0 last:pb-0">
                    <img
                      src={doc.image}
                      alt={doc.fullName}
                      className="h-11 w-11 rounded-xl object-cover border border-zinc-200"
                    />
                    <div className="flex-1 min-w-0">
                      <Link
                        to={`/doctors/${doc.slug}`}
                        className="font-bold text-xs text-zinc-950 hover:underline block truncate"
                      >
                        {doc.fullName}
                      </Link>
                      <div className="text-[11px] text-zinc-500 truncate">
                        {doc.experienceYears} yrs exp · {doc.hospitalAffiliation}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Consultation CTA */}
            <div className="rounded-3xl bg-zinc-950 border border-zinc-900 p-6 text-white space-y-3 shadow-sm">
              <Sparkles className="h-6 w-6 text-emerald-400" />
              <h3 className="text-lg font-bold text-white">Have your medical reports reviewed</h3>
              <p className="text-xs text-zinc-300 leading-relaxed">
                Upload your scans securely. Our medical advisory board coordinates with hospital chiefs to confirm procedure suitability.
              </p>
              <button
                type="button"
                onClick={() => openQuoteModal({ treatment: treatment.title })}
                className="w-full rounded-xl bg-white text-zinc-950 font-bold py-2.5 text-xs hover:bg-zinc-100 transition cursor-pointer"
              >
                Upload Scans for Review
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
