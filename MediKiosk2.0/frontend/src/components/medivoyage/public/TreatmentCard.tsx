import { Link } from 'react-router-dom';
import { ArrowRight, Clock, ShieldCheck, TrendingDown, Sparkles } from 'lucide-react';
import { useCurrency } from '../../../context/CurrencyContext';
import type { TreatmentItem } from '../../../data/medivoyage/seedData';

interface TreatmentCardProps {
  treatment: TreatmentItem;
}

export function TreatmentCard({ treatment }: TreatmentCardProps) {
  const { formatPrice, openQuoteModal } = useCurrency();
  const usCost = treatment.costComparison.find((c) => c.country === 'United States')?.costUsd ?? 50000;
  const bestSavings = Math.round(((usCost - treatment.costRangeUsdMin) / usCost) * 100);

  return (
    <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xs hover:shadow-lg hover:border-zinc-950 transition-all duration-300 flex flex-col justify-between group">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="rounded-full bg-zinc-100 text-zinc-900 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 border border-zinc-200">
            {treatment.category}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-800 text-[11px] font-extrabold px-2 py-0.5 border border-emerald-200">
            <TrendingDown className="h-3 w-3 text-emerald-600" />
            <span>Up to {bestSavings}% Savings</span>
          </span>
        </div>

        <h3 className="text-lg font-bold text-zinc-950 group-hover:text-zinc-700 transition leading-snug">
          <Link to={`/treatments/${treatment.slug}`}>
            {treatment.title}
          </Link>
        </h3>

        <p className="mt-2 text-xs text-zinc-600 line-clamp-2 leading-relaxed">
          {treatment.description}
        </p>

        {/* Pricing Matrix Pill */}
        <div className="mt-4 rounded-2xl bg-zinc-50 border border-zinc-200 p-3.5">
          <div className="text-[11px] font-medium text-zinc-500">Cross-Border Package Range:</div>
          <div className="text-base font-extrabold text-zinc-950">
            {formatPrice(treatment.costRangeUsdMin)} – {formatPrice(treatment.costRangeUsdMax)}
          </div>
          <div className="text-[10px] text-zinc-500 mt-0.5 flex items-center justify-between">
            <span>US Cost: {formatPrice(usCost)}</span>
            <span className="text-emerald-700 font-semibold">{treatment.successRatePercentage}% success rate</span>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-zinc-600">
          <div className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-zinc-400" />
            <span>Stay: {treatment.typicalDurationDays} days</span>
          </div>
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>Recovery: {treatment.recoveryTimeWeeks} weeks</span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1">
          {treatment.popularDestinations.map((dest) => (
            <span
              key={dest}
              className="rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-700"
            >
              {dest}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-zinc-100 flex items-center justify-between gap-2">
        <Link
          to={`/treatments/${treatment.slug}`}
          className="text-xs font-bold text-zinc-950 hover:underline inline-flex items-center gap-1"
        >
          <span>View Details</span>
          <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
        </Link>

        <button
          type="button"
          onClick={() =>
            openQuoteModal({
              treatment: treatment.title,
            })
          }
          className="rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white px-3.5 py-2 text-xs font-semibold transition inline-flex items-center gap-1 cursor-pointer"
        >
          <Sparkles className="h-3 w-3 text-emerald-400" />
          <span>Get Quote</span>
        </button>
      </div>
    </div>
  );
}
