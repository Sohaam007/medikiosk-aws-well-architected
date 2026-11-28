import { useParams, Link } from 'react-router-dom';
import {
  Stethoscope,
  Star,
  Building2,
  MapPin,
  Calendar,
  Clock,
  CheckCircle2,
  Video,
} from 'lucide-react';
import { useCurrency } from '../../../context/CurrencyContext';
import {
  SEED_DOCTORS,
  SEED_HOSPITALS,
  SEED_REVIEWS,
  type DoctorItem,
} from '../../../data/medivoyage/seedData';
import { ReviewCard } from '../../../components/medivoyage/public/ReviewCard';

export function DoctorProfilePage() {
  const { slug } = useParams<{ slug: string }>();
  const { formatPrice, currency, openQuoteModal } = useCurrency();

  const doctor: DoctorItem =
    SEED_DOCTORS.find((d) => d.slug === slug) ?? SEED_DOCTORS[0];

  const affiliatedHospital = SEED_HOSPITALS.find(
    (h) => h.slug === doctor.hospitalSlug
  );

  const doctorReviews = SEED_REVIEWS.filter(
    (r) => r.hospitalName.toLowerCase().includes(doctor.hospitalAffiliation.slice(0, 8).toLowerCase())
  );

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col font-sans pb-16 text-zinc-950">
      {/* Hero Header */}
      <div className="bg-white text-zinc-950 py-12 px-4 sm:px-6 lg:px-8 border-b border-zinc-200">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium mb-4">
            <Link to="/medivoyage" className="hover:text-zinc-950 transition">Home</Link>
            <span className="text-zinc-400">/</span>
            <Link to="/doctors" className="hover:text-zinc-950 transition">Doctors</Link>
            <span className="text-zinc-400">/</span>
            <span className="text-zinc-950 font-semibold truncate">{doctor.fullName}</span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
              <img
                src={doctor.image}
                alt={doctor.fullName}
                className="h-28 w-28 sm:h-36 sm:w-36 rounded-3xl object-cover border-2 border-zinc-200 shadow-sm"
              />
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-zinc-950 text-white text-xs font-bold uppercase tracking-wider px-3 py-0.5">
                    {doctor.department}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 text-zinc-900 text-xs font-bold px-2.5 py-0.5 border border-zinc-200">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                    <span>{doctor.rating} ({doctor.reviewCount} reviews)</span>
                  </span>
                </div>

                <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-zinc-950">
                  {doctor.fullName}
                </h1>

                <p className="text-xs sm:text-sm font-semibold text-zinc-700">
                  {doctor.seniorityTier} · {doctor.subSpecialty}
                </p>

                <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-600 pt-1">
                  <span className="flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5 text-zinc-900" />
                    <span>{doctor.hospitalAffiliation}</span>
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-zinc-900" />
                    <span>{doctor.city}, {doctor.country}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Action Box */}
            <div className="rounded-3xl border border-zinc-900 bg-zinc-950 p-6 text-white min-w-[280px] shadow-lg flex flex-col justify-between shrink-0">
              <div>
                <span className="text-[11px] font-semibold uppercase text-zinc-400 block">
                  Teleconsultation Fee ({currency})
                </span>
                <div className="text-3xl font-black mt-1 text-white">
                  {formatPrice(doctor.consultationFeeUsd)}
                </div>
                <div className="text-xs text-zinc-400 mt-1 flex items-center gap-1">
                  <Clock className="h-3 w-3 text-emerald-400" />
                  <span>OPD Schedule: {doctor.opdSchedule}</span>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-zinc-800 space-y-2">
                <button
                  type="button"
                  onClick={() =>
                    openQuoteModal({
                      doctor: doctor.fullName,
                      hospital: doctor.hospitalAffiliation,
                      destination: doctor.country,
                    })
                  }
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-white hover:bg-zinc-100 text-zinc-950 px-5 py-3 text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer"
                >
                  <Calendar className="h-4 w-4" />
                  <span>Book Consultation</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Column */}
          <div className="lg:col-span-2 space-y-10">
            {/* Surgery Volume & Experience Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-white p-5 shadow-2xs border border-zinc-200 text-center">
                <span className="text-xs font-semibold text-zinc-400 uppercase block">Years of Practice</span>
                <span className="text-2xl font-black text-zinc-950 mt-1 block">{doctor.experienceYears}+ Years</span>
              </div>
              <div className="rounded-2xl bg-white p-5 shadow-2xs border border-zinc-200 text-center">
                <span className="text-xs font-semibold text-zinc-400 uppercase block">Surgeries Performed</span>
                <span className="text-2xl font-black text-emerald-700 mt-1 block">
                  {doctor.surgeryCount.toLocaleString()}+
                </span>
              </div>
              <div className="rounded-2xl bg-white p-5 shadow-2xs border border-zinc-200 text-center col-span-2 sm:col-span-1">
                <span className="text-xs font-semibold text-zinc-400 uppercase block">Languages</span>
                <span className="text-sm font-bold text-zinc-950 mt-1 block">
                  {doctor.languages.join(', ')}
                </span>
              </div>
            </div>

            {/* Academic Degrees & Board Certifications */}
            <section className="rounded-3xl bg-white p-6 sm:p-8 shadow-2xs border border-zinc-200 space-y-4">
              <h2 className="text-xl font-bold text-zinc-950">Education & Board Certifications</h2>
              <div className="space-y-2">
                {doctor.degrees.map((deg) => (
                  <div key={deg} className="flex items-center gap-2.5 text-xs text-zinc-800 font-semibold">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>{deg}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Clinical Interests & Procedural Expertise */}
            <section className="rounded-3xl bg-white p-6 sm:p-8 shadow-2xs border border-zinc-200 space-y-4">
              <h2 className="text-xl font-bold text-zinc-950">Clinical Interests & Procedural Expertise</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {doctor.clinicalInterests.map((item) => (
                  <div
                    key={item}
                    className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-900 flex items-center gap-2"
                  >
                    <Stethoscope className="h-3.5 w-3.5 text-zinc-900 shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Patient Reviews for this Doctor's Department */}
            {doctorReviews.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-xl font-bold text-zinc-950">
                  Patient Reviews & Outcomes
                </h2>
                <div className="space-y-4">
                  {doctorReviews.map((rev) => (
                    <ReviewCard key={rev.reviewId} review={rev} />
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Affiliated Hospital Box */}
            {affiliatedHospital && (
              <div className="rounded-3xl bg-white p-6 shadow-2xs border border-zinc-200 space-y-4">
                <h3 className="text-base font-bold text-zinc-950">Primary Hospital Affiliation</h3>
                <div className="space-y-2 text-xs">
                  <div className="font-bold text-zinc-950 text-sm">
                    <Link to={`/hospitals/${affiliatedHospital.slug}`} className="hover:underline">
                      {affiliatedHospital.name}
                    </Link>
                  </div>
                  <div className="text-zinc-500">
                    {affiliatedHospital.city}, {affiliatedHospital.country}
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {affiliatedHospital.accreditations.map((acc) => (
                      <span key={acc} className="rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold px-2 py-0.5 text-[10px]">
                        {acc}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Video Consultation Box */}
            <div className="rounded-3xl bg-zinc-950 border border-zinc-900 p-6 text-white space-y-4 shadow-sm">
              <Video className="h-7 w-7 text-emerald-400" />
              <h3 className="text-lg font-bold text-white">Schedule Video Consultation</h3>
              <p className="text-xs text-zinc-300 leading-relaxed">
                Review your reports directly with {doctor.fullName} over a secure, HD clinical teleconsultation before traveling.
              </p>
              <button
                type="button"
                onClick={() =>
                  openQuoteModal({
                    doctor: doctor.fullName,
                    hospital: doctor.hospitalAffiliation,
                    destination: doctor.country,
                  })
                }
                className="w-full rounded-xl bg-white hover:bg-zinc-100 text-zinc-950 font-bold py-3 text-xs transition shadow-sm cursor-pointer"
              >
                Request Teleconsultation Slot
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
