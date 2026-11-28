import { Link } from 'react-router-dom';
import { ArrowRight, Star, MapPin, Stethoscope, Sparkles } from 'lucide-react';
import type { HospitalItem } from '../../../data/medivoyage/seedData';
import { useCurrency } from '../../../context/CurrencyContext';

interface HospitalCardProps {
  hospital: HospitalItem;
}

export function HospitalCard({ hospital }: HospitalCardProps) {
  const { openQuoteModal } = useCurrency();

  return (
    <div className="rounded-3xl border border-zinc-200 bg-white overflow-hidden shadow-2xs hover:shadow-lg hover:border-zinc-950 transition-all duration-300 flex flex-col justify-between group">
      <div>
        {/* Hospital Header Image with Rating overlay */}
        <div className="relative h-44 w-full overflow-hidden bg-zinc-900">
          <img
            src={hospital.image}
            alt={hospital.name}
            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 via-transparent to-transparent" />
          <div className="absolute top-3 left-3 flex flex-wrap gap-1">
            {hospital.accreditations.map((acc) => (
              <span
                key={acc}
                className="rounded-full bg-emerald-600/95 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs"
              >
                {acc}
              </span>
            ))}
          </div>
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
            <span className="inline-flex items-center gap-1 text-xs font-bold bg-zinc-950/70 backdrop-blur-md px-2 py-0.5 rounded-lg border border-white/20">
              <Star className="h-3.5 w-3.5 text-amber-300 fill-amber-300" />
              <span>{hospital.rating}</span>
              <span className="text-zinc-300 font-normal">({hospital.reviewCount})</span>
            </span>
            <span className="text-[11px] text-zinc-200 bg-zinc-950/70 px-2 py-0.5 rounded-md">
              {hospital.bedCount} Beds
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="p-5">
          <h3 className="text-base font-bold text-zinc-950 group-hover:text-zinc-700 transition leading-snug">
            <Link to={`/hospitals/${hospital.slug}`}>
              {hospital.name}
            </Link>
          </h3>

          <div className="mt-1.5 flex items-center gap-1.5 text-xs text-zinc-500">
            <MapPin className="h-3.5 w-3.5 text-zinc-900 shrink-0" />
            <span>{hospital.city}, {hospital.country}</span>
          </div>

          <p className="mt-2 text-xs text-zinc-600 line-clamp-2 leading-relaxed">
            {hospital.description}
          </p>

          <div className="mt-4 pt-3 border-t border-zinc-100 flex items-center justify-between text-xs text-zinc-600">
            <span className="flex items-center gap-1">
              <Stethoscope className="h-3.5 w-3.5 text-zinc-900" />
              <span>{hospital.doctorCount} Specialists</span>
            </span>
            <span className="text-emerald-700 font-semibold text-[11px]">
              {hospital.internationalDesk ? '✓ International Desk' : ''}
            </span>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1">
            {hospital.specialties.slice(0, 3).map((sp) => (
              <span
                key={sp}
                className="rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-700"
              >
                {sp}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="p-5 pt-0 flex items-center justify-between gap-2">
        <Link
          to={`/hospitals/${hospital.slug}`}
          className="text-xs font-bold text-zinc-950 hover:underline inline-flex items-center gap-1"
        >
          <span>Hospital Profile</span>
          <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
        </Link>

        <button
          type="button"
          onClick={() =>
            openQuoteModal({
              hospital: hospital.name,
              destination: hospital.country,
            })
          }
          className="rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white px-3.5 py-2 text-xs font-semibold transition inline-flex items-center gap-1 cursor-pointer"
        >
          <Sparkles className="h-3 w-3 text-emerald-400" />
          <span>Request Quote</span>
        </button>
      </div>
    </div>
  );
}
