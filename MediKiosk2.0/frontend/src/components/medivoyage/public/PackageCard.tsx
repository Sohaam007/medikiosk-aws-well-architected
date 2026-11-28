import { Link } from 'react-router-dom';
import { ArrowRight, Check, Building2, MapPin, Sparkles, TrendingDown } from 'lucide-react';
import type { PackageItem } from '../../../data/medivoyage/seedData';
import { useCurrency } from '../../../context/CurrencyContext';

interface PackageCardProps {
  pkg: PackageItem;
}

export function PackageCard({ pkg }: PackageCardProps) {
  const { formatPrice, openQuoteModal } = useCurrency();

  return (
    <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xs hover:shadow-lg hover:border-zinc-950 transition-all duration-300 flex flex-col justify-between group">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="rounded-full bg-zinc-100 text-zinc-900 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 border border-zinc-200">
            {pkg.category}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-800 text-[11px] font-extrabold px-2 py-0.5 border border-emerald-200">
            <TrendingDown className="h-3 w-3 text-emerald-600" />
            <span>Save {pkg.savingsPct}%</span>
          </span>
        </div>

        <h3 className="text-lg font-bold text-zinc-950 group-hover:text-zinc-700 transition leading-snug">
          {pkg.title}
        </h3>

        <div className="mt-2 flex items-center gap-2 text-xs text-zinc-500">
          <span className="flex items-center gap-1">
            <Building2 className="h-3.5 w-3.5 text-zinc-400" />
            <span className="font-semibold text-zinc-800">{pkg.hospitalName}</span>
          </span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <MapPin className="h-3 w-3 text-zinc-700" />
            <span>{pkg.city}, {pkg.country}</span>
          </span>
        </div>

        {/* Pricing Box */}
        <div className="mt-4 rounded-2xl bg-zinc-50 border border-zinc-200 text-zinc-950 p-4">
          <div className="flex items-baseline justify-between">
            <div>
              <span className="text-[10px] text-zinc-600 block uppercase font-bold">
                Guaranteed Package Price
              </span>
              <span className="text-2xl font-black text-zinc-950">{formatPrice(pkg.priceUsd)}</span>
            </div>
            <div className="text-right">
              <span className="text-[11px] text-zinc-500 line-through">
                US: {formatPrice(pkg.originalUsPriceUsd)}
              </span>
              <span className="block text-xs font-bold text-emerald-700">
                Save ~{formatPrice(pkg.originalUsPriceUsd - pkg.priceUsd)}
              </span>
            </div>
          </div>
          <div className="mt-2 pt-2 border-t border-zinc-200 flex items-center justify-between text-[11px] text-zinc-600 font-medium">
            <span>Duration: {pkg.durationDays} Days</span>
            <span>Room: {pkg.roomType}</span>
          </div>
        </div>

        {/* Inclusions summary */}
        <div className="mt-4 space-y-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
            What's Included:
          </span>
          {pkg.inclusions.slice(0, 3).map((inc) => (
            <div key={inc} className="flex items-start gap-2 text-xs text-zinc-600">
              <Check className="h-3.5 w-3.5 text-emerald-600 mt-0.5 shrink-0" />
              <span className="line-clamp-1">{inc}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-zinc-100 flex items-center justify-between gap-2">
        <Link
          to={`/hospitals/${pkg.hospitalSlug}`}
          className="text-xs font-bold text-zinc-950 hover:underline inline-flex items-center gap-1"
        >
          <span>Hospital Info</span>
          <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
        </Link>

        <button
          type="button"
          onClick={() =>
            openQuoteModal({
              treatment: pkg.treatmentName,
              hospital: pkg.hospitalName,
              destination: pkg.country,
            })
          }
          className="rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white px-4 py-2 text-xs font-semibold transition inline-flex items-center gap-1 shadow-xs cursor-pointer"
        >
          <Sparkles className="h-3 w-3 text-emerald-400" />
          <span>Book This Package</span>
        </button>
      </div>
    </div>
  );
}
