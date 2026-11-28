import { Link } from 'react-router-dom';
import { Star, Building2, MapPin, Calendar } from 'lucide-react';
import type { DoctorItem } from '../../../data/medivoyage/seedData';
import { useCurrency } from '../../../context/CurrencyContext';

interface DoctorCardProps {
  doctor: DoctorItem;
}

export function DoctorCard({ doctor }: DoctorCardProps) {
  const { formatPrice, openQuoteModal } = useCurrency();

  return (
    <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-2xs hover:shadow-lg hover:border-zinc-950 transition-all duration-300 flex flex-col justify-between group">
      <div>
        {/* Doctor Header */}
        <div className="flex items-start gap-4 mb-4">
          <img
            src={doctor.image}
            alt={doctor.fullName}
            className="h-20 w-20 rounded-2xl object-cover border border-zinc-200 shadow-2xs shrink-0"
            loading="lazy"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-amber-600 font-bold mb-1">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
              <span>{doctor.rating}</span>
              <span className="text-zinc-400 font-normal">({doctor.reviewCount} reviews)</span>
            </div>
            <h3 className="text-base font-bold text-zinc-950 group-hover:text-zinc-700 transition leading-snug truncate">
              <Link to={`/doctors/${doctor.slug}`}>
                {doctor.fullName}
              </Link>
            </h3>
            <p className="text-xs font-semibold text-zinc-700 truncate">
              {doctor.subSpecialty}
            </p>
            <p className="text-[11px] text-zinc-500 truncate">
              {doctor.degrees.join(' · ')}
            </p>
          </div>
        </div>

        {/* Hospital affiliation & Location */}
        <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-2.5 text-xs space-y-1 text-zinc-600">
          <div className="flex items-center gap-1.5 truncate">
            <Building2 className="h-3.5 w-3.5 text-zinc-900 shrink-0" />
            <span className="font-medium text-zinc-900 truncate">{doctor.hospitalAffiliation}</span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
            <MapPin className="h-3 w-3 text-zinc-700 shrink-0" />
            <span>{doctor.city}, {doctor.country}</span>
          </div>
        </div>

        {/* Experience & Volume Metrics */}
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-zinc-600">
          <div className="p-2 rounded-lg bg-zinc-50 border border-zinc-200">
            <span className="text-[10px] text-zinc-400 block">Experience</span>
            <span className="font-extrabold text-zinc-950">{doctor.experienceYears}+ Years</span>
          </div>
          <div className="p-2 rounded-lg bg-emerald-50/60 border border-emerald-200">
            <span className="text-[10px] text-zinc-500 block">Surgeries</span>
            <span className="font-extrabold text-emerald-800">{doctor.surgeryCount.toLocaleString()}+</span>
          </div>
        </div>

        {/* Clinical Interests */}
        <div className="mt-3 flex flex-wrap gap-1">
          {doctor.clinicalInterests.slice(0, 2).map((item) => (
            <span
              key={item}
              className="rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-700"
            >
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Footer & Consultation CTA */}
      <div className="mt-5 pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
        <div>
          <span className="text-[10px] text-zinc-400 block">Consultation</span>
          <span className="text-xs font-extrabold text-zinc-950">
            {formatPrice(doctor.consultationFeeUsd)}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <Link
            to={`/doctors/${doctor.slug}`}
            className="rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 transition"
          >
            Profile
          </Link>

          <button
            type="button"
            onClick={() =>
              openQuoteModal({
                doctor: doctor.fullName,
                hospital: doctor.hospitalAffiliation,
                destination: doctor.country,
              })
            }
            className="rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white px-3 py-1.5 text-xs font-semibold transition inline-flex items-center gap-1 shadow-2xs cursor-pointer"
          >
            <Calendar className="h-3 w-3" />
            <span>Consult</span>
          </button>
        </div>
      </div>
    </div>
  );
}
