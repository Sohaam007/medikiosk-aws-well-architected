import { Link } from 'react-router-dom';
import { ArrowRight, Award, Plane, Sparkles } from 'lucide-react';
import type { DestinationItem } from '../../../data/medivoyage/seedData';
import { useCurrency } from '../../../context/CurrencyContext';

interface DestinationCardProps {
  destination: DestinationItem;
}

export function DestinationCard({ destination }: DestinationCardProps) {
  const { openQuoteModal } = useCurrency();

  return (
    <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xs hover:shadow-lg hover:border-zinc-950 transition-all duration-300 flex flex-col justify-between group">
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <span className="text-3xl">{destination.flag}</span>
            <div>
              <h3 className="text-xl font-bold text-zinc-950 group-hover:text-zinc-700 transition">
                <Link to={`/destinations/${destination.slug}`}>
                  {destination.countryName}
                </Link>
              </h3>
              <span className="text-xs text-zinc-500">Capital: {destination.capital}</span>
            </div>
          </div>
          <span className="rounded-full bg-emerald-50 text-emerald-800 text-xs font-extrabold px-2.5 py-1 border border-emerald-200">
            Save ~{destination.savingsVsUs}%
          </span>
        </div>

        <p className="mt-2 text-xs text-zinc-600 line-clamp-2 leading-relaxed">
          {destination.description}
        </p>

        {/* Accreditations & Visa summary */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between text-xs py-1.5 px-3 rounded-xl bg-zinc-50 border border-zinc-200">
            <span className="text-zinc-500 flex items-center gap-1.5">
              <Award className="h-3.5 w-3.5 text-emerald-600" /> JCI Hospitals:
            </span>
            <span className="font-bold text-zinc-950">{destination.jciCount} Accredited</span>
          </div>

          <div className="flex items-center justify-between text-xs py-1.5 px-3 rounded-xl bg-zinc-50 border border-zinc-200">
            <span className="text-zinc-500 flex items-center gap-1.5">
              <Plane className="h-3.5 w-3.5 text-zinc-900" /> Visa Speed:
            </span>
            <span className="font-bold text-zinc-950">{destination.visaProcessingHours}h Fast-Track</span>
          </div>
        </div>

        {/* Top Specialties */}
        <div className="mt-3">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 block mb-1">
            Core Specialties:
          </span>
          <div className="flex flex-wrap gap-1">
            {destination.popularSpecialties.slice(0, 3).map((sp) => (
              <span
                key={sp}
                className="rounded-md bg-zinc-100 text-zinc-800 text-[10px] font-semibold px-2 py-0.5 border border-zinc-200"
              >
                {sp}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-zinc-100 flex items-center justify-between gap-2">
        <Link
          to={`/destinations/${destination.slug}`}
          className="text-xs font-bold text-zinc-950 hover:underline inline-flex items-center gap-1"
        >
          <span>Explore Corridor</span>
          <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
        </Link>

        <button
          type="button"
          onClick={() =>
            openQuoteModal({
              destination: destination.countryName,
            })
          }
          className="rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white px-3.5 py-2 text-xs font-semibold transition inline-flex items-center gap-1 cursor-pointer"
        >
          <Sparkles className="h-3 w-3 text-emerald-400" />
          <span>Hospitals Quote</span>
        </button>
      </div>
    </div>
  );
}
