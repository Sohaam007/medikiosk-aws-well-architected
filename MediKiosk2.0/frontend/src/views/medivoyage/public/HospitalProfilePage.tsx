import { useParams, Link } from 'react-router-dom';
import {
  MapPin,
  Star,
  Phone,
  Mail,
  Check,
  Sparkles,
  HeartPulse,
} from 'lucide-react';
import { useCurrency } from '../../../context/CurrencyContext';
import {
  SEED_HOSPITALS,
  SEED_DOCTORS,
  SEED_PACKAGES,
  SEED_REVIEWS,
  type HospitalItem,
} from '../../../data/medivoyage/seedData';
import { DoctorCard } from '../../../components/medivoyage/public/DoctorCard';
import { PackageCard } from '../../../components/medivoyage/public/PackageCard';
import { ReviewCard } from '../../../components/medivoyage/public/ReviewCard';

export function HospitalProfilePage() {
  const { slug } = useParams<{ slug: string }>();
  const { openQuoteModal } = useCurrency();

  const hospital: HospitalItem =
    SEED_HOSPITALS.find((h) => h.slug === slug) ?? SEED_HOSPITALS[0];

  const affiliatedDoctors = SEED_DOCTORS.filter(
    (d) =>
      d.hospitalSlug === hospital.slug ||
      d.hospitalAffiliation.toLowerCase().includes(hospital.name.slice(0, 8).toLowerCase())
  );

  const affiliatedPackages = SEED_PACKAGES.filter(
    (p) =>
      p.hospitalSlug === hospital.slug ||
      p.hospitalName.toLowerCase().includes(hospital.name.slice(0, 8).toLowerCase())
  );

  const hospitalReviews = SEED_REVIEWS.filter(
    (r) => r.hospitalName.toLowerCase().includes(hospital.name.slice(0, 8).toLowerCase())
  );

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col font-sans pb-16 text-zinc-950">
      {/* Hero Header with Image Backdrop */}
      <div className="relative bg-white text-zinc-950 overflow-hidden border-b border-zinc-200">
        <div className="absolute inset-0 opacity-10">
          <img
            src={hospital.image}
            alt={hospital.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-white via-white/80 to-transparent" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium mb-4">
            <Link to="/medivoyage" className="hover:text-zinc-950 transition">Home</Link>
            <span className="text-zinc-400">/</span>
            <Link to="/hospitals" className="hover:text-zinc-950 transition">Hospitals</Link>
            <span className="text-zinc-400">/</span>
            <span className="text-zinc-950 font-semibold truncate">{hospital.name}</span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                {hospital.accreditations.map((acc) => (
                  <span
                    key={acc}
                    className="rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold uppercase tracking-wider px-3 py-0.5 border border-emerald-200"
                  >
                    {acc}
                  </span>
                ))}
                <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 text-zinc-900 text-xs font-bold px-2.5 py-0.5 border border-zinc-200">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                  <span>{hospital.rating} ({hospital.reviewCount} reviews)</span>
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-zinc-950 leading-tight">
                {hospital.name}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-600">
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-zinc-900" />
                  <span>{hospital.address}</span>
                </span>
                <span>•</span>
                <span>Est. {hospital.establishedYear}</span>
                <span>•</span>
                <span>{hospital.bedCount} Inpatient Beds</span>
              </div>

              <p className="text-sm text-zinc-600 leading-relaxed pt-1">
                {hospital.description}
              </p>
            </div>

            {/* Quick Action Box */}
            <div className="rounded-3xl border border-zinc-900 bg-zinc-950 p-6 text-white min-w-[280px] shadow-lg flex flex-col justify-between shrink-0">
              <div>
                <span className="text-[11px] font-bold text-emerald-400 uppercase block mb-1">
                  ✓ International Patient Desk Active
                </span>
                <div className="text-sm text-zinc-300">
                  Direct Line: <strong className="text-white">{hospital.phone}</strong>
                </div>
                <div className="text-xs text-zinc-400 mt-1">
                  Fast-track clinical invitation letter issued in 24 hours.
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-zinc-800 space-y-2">
                <button
                  type="button"
                  onClick={() =>
                    openQuoteModal({
                      hospital: hospital.name,
                      destination: hospital.country,
                    })
                  }
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-white hover:bg-zinc-100 text-zinc-950 px-5 py-3 text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer"
                >
                  <Sparkles className="h-4 w-4 text-emerald-600" />
                  <span>Request Hospital Quote</span>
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
            {/* International Concierge Services */}
            <section className="rounded-3xl bg-white p-6 sm:p-8 shadow-2xs border border-zinc-200 space-y-4">
              <h2 className="text-xl font-bold text-zinc-950">
                International Patient Services & Amenities
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  'Official government e-Medical Visa invitation letter',
                  'Complimentary airport VIP transfer in sanitized vehicle',
                  'Dedicated English, Arabic, Russian & French interpreters',
                  'Foreign currency exchange and international credit card desk',
                  'Private deluxe single suites with companion sofa bed',
                  'Customized international cuisine (Halal, Vegetarian, Western)',
                  'Remote video teleconsultation follow-up post-discharge',
                  'Local 4G/5G traveler SIM card assistance',
                ].map((amenity) => (
                  <div key={amenity} className="flex items-start gap-2.5 text-xs text-zinc-700">
                    <Check className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>{amenity}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Departments & Specialties */}
            <section className="rounded-3xl bg-white p-6 sm:p-8 shadow-2xs border border-zinc-200 space-y-4">
              <h2 className="text-xl font-bold text-zinc-950">Clinical Departments & Institutes</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {hospital.departments.map((dept) => (
                  <div
                    key={dept}
                    className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-900 flex items-center gap-2"
                  >
                    <HeartPulse className="h-3.5 w-3.5 text-zinc-900 shrink-0" />
                    <span className="truncate">{dept}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Doctor Team */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-zinc-950">
                  Surgeons & Department Chiefs ({affiliatedDoctors.length})
                </h2>
                <Link to="/doctors" className="text-xs font-semibold text-zinc-950 hover:underline">
                  View Full Doctor Roster
                </Link>
              </div>

              {affiliatedDoctors.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {affiliatedDoctors.map((doc) => (
                    <DoctorCard key={doc.doctorId} doctor={doc} />
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-500 italic">
                  Additional specialist profiles available through clinical coordinator enquiry.
                </p>
              )}
            </section>

            {/* Surgery Packages */}
            {affiliatedPackages.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-xl font-bold text-zinc-950">
                  Fixed Surgery Packages at {hospital.name}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {affiliatedPackages.map((pkg) => (
                    <PackageCard key={pkg.packageId} pkg={pkg} />
                  ))}
                </div>
              </section>
            )}

            {/* Verified Patient Reviews */}
            {hospitalReviews.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-xl font-bold text-zinc-950">
                  Patient Reviews for {hospital.name}
                </h2>
                <div className="space-y-4">
                  {hospitalReviews.map((rev) => (
                    <ReviewCard key={rev.reviewId} review={rev} />
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Contact Details */}
            <div className="rounded-3xl bg-white p-6 shadow-2xs border border-zinc-200 space-y-4">
              <h3 className="text-base font-bold text-zinc-950">International Patient Contact</h3>
              <div className="space-y-3 text-xs text-zinc-600">
                <div className="flex items-start gap-2.5">
                  <Phone className="h-4 w-4 text-zinc-900 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-semibold block text-zinc-900">Direct Telephone</span>
                    <span>{hospital.phone}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Mail className="h-4 w-4 text-zinc-900 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-semibold block text-zinc-900">Patient Desk Email</span>
                    <span className="break-all">{hospital.email}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin className="h-4 w-4 text-zinc-900 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-semibold block text-zinc-900">Physical Address</span>
                    <span>{hospital.address}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Languages Spoken */}
            <div className="rounded-3xl bg-white p-6 shadow-2xs border border-zinc-200 space-y-3">
              <h3 className="text-base font-bold text-zinc-950">Languages Spoken on Campus</h3>
              <div className="flex flex-wrap gap-1.5">
                {hospital.languages.map((lang) => (
                  <span
                    key={lang}
                    className="rounded-xl bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-800"
                  >
                    {lang}
                  </span>
                ))}
              </div>
            </div>

            {/* Quote Request Box */}
            <div className="rounded-3xl bg-zinc-950 border border-zinc-900 p-6 text-white space-y-4 shadow-sm">
              <Sparkles className="h-7 w-7 text-emerald-400" />
              <h3 className="text-lg font-bold text-white">Receive an Official Rate Card</h3>
              <p className="text-xs text-zinc-300 leading-relaxed">
                Connect directly with {hospital.name}’s clinical admission desk. Upload reports for surgeon evaluation within 24 hours.
              </p>
              <button
                type="button"
                onClick={() =>
                  openQuoteModal({
                    hospital: hospital.name,
                    destination: hospital.country,
                  })
                }
                className="w-full rounded-xl bg-white hover:bg-zinc-100 text-zinc-950 font-bold py-3 text-xs transition shadow-sm cursor-pointer"
              >
                Request Free Quote
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
