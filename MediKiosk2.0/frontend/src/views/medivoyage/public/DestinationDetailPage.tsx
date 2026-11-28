import { useParams, Link } from 'react-router-dom';
import {
  Plane,
  Sparkles,
  Sun,
  CheckCircle2,
} from 'lucide-react';
import { useCurrency } from '../../../context/CurrencyContext';
import {
  SEED_DESTINATIONS,
  SEED_HOSPITALS,
  SEED_REVIEWS,
  type DestinationItem,
} from '../../../data/medivoyage/seedData';
import { HospitalCard } from '../../../components/medivoyage/public/HospitalCard';
import { ReviewCard } from '../../../components/medivoyage/public/ReviewCard';

export function DestinationDetailPage() {
  const { country } = useParams<{ country: string }>();
  const { openQuoteModal } = useCurrency();

  const destination: DestinationItem =
    SEED_DESTINATIONS.find((d) => d.slug.toLowerCase() === country?.toLowerCase()) ??
    SEED_DESTINATIONS[0];

  const corridorHospitals = SEED_HOSPITALS.filter(
    (h) => h.country.toLowerCase() === destination.countryName.toLowerCase()
  );

  const corridorReviews = SEED_REVIEWS.filter(
    (r) => r.destinationCountry.toLowerCase() === destination.countryName.toLowerCase()
  );

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col font-sans pb-16 text-zinc-950">
      {/* Top Breadcrumb & Hero */}
      <div className="bg-white text-zinc-950 py-12 px-4 sm:px-6 lg:px-8 border-b border-zinc-200">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium mb-4">
            <Link to="/medivoyage" className="hover:text-zinc-950 transition">Home</Link>
            <span className="text-zinc-400">/</span>
            <Link to="/destinations" className="hover:text-zinc-950 transition">Destinations</Link>
            <span className="text-zinc-400">/</span>
            <span className="text-zinc-950 font-semibold">{destination.countryName}</span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="flex items-center gap-3">
                <span className="text-4xl sm:text-5xl">{destination.flag}</span>
                <div>
                  <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-950">
                    {destination.countryName} Care Corridor
                  </h1>
                  <span className="text-xs sm:text-sm text-zinc-600 font-medium">
                    Capital: {destination.capital} · Primary Currency: {destination.currency}
                  </span>
                </div>
              </div>

              <p className="text-sm sm:text-base text-zinc-600 leading-relaxed pt-2">
                {destination.description}
              </p>
            </div>

            {/* Quick Action Card */}
            <div className="rounded-3xl border border-zinc-900 bg-zinc-950 p-6 text-white min-w-[280px] shadow-lg flex flex-col justify-between">
              <div>
                <span className="inline-block rounded-full bg-emerald-950 text-emerald-300 text-xs font-bold px-3 py-1 border border-emerald-800 mb-2">
                  Up to {destination.savingsVsUs}% Average Savings
                </span>
                <div className="text-xl font-bold mt-1 text-white">
                  {destination.jciCount} JCI Accredited Hospitals
                </div>
                <div className="text-xs text-zinc-400 mt-1">
                  Fast-Track Medical Visa in {destination.visaProcessingHours} hours
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => openQuoteModal({ destination: destination.countryName })}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-white hover:bg-zinc-100 text-zinc-950 px-5 py-3 text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer"
                >
                  <Sparkles className="h-4 w-4 text-emerald-600" />
                  <span>Request Quote for {destination.countryName}</span>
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
            <div className="text-[11px] font-semibold text-zinc-400 uppercase">Top Int'l Airport</div>
            <div className="text-sm sm:text-base font-extrabold text-zinc-950 mt-0.5">{destination.topAirport}</div>
          </div>
          <div>
            <div className="text-[11px] font-semibold text-zinc-400 uppercase">Flight From London</div>
            <div className="text-sm sm:text-base font-extrabold text-zinc-950 mt-0.5">{destination.flightTimeFromLondon}</div>
          </div>
          <div>
            <div className="text-[11px] font-semibold text-zinc-400 uppercase">Flight From New York</div>
            <div className="text-sm sm:text-base font-extrabold text-zinc-950 mt-0.5">{destination.flightTimeFromNy}</div>
          </div>
          <div>
            <div className="text-[11px] font-semibold text-zinc-400 uppercase">JCI / NABH Quality</div>
            <div className="text-sm sm:text-base font-extrabold text-emerald-700 mt-0.5">100% Certified</div>
          </div>
        </div>

        {/* 2-Column Content Layout */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Column */}
          <div className="lg:col-span-2 space-y-10">
            {/* Step-by-Step e-Medical Visa Guide */}
            <section className="rounded-3xl bg-white p-6 sm:p-8 shadow-2xs border border-zinc-200 space-y-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-950 text-white">
                  <Plane className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-zinc-950">
                    Step-by-Step e-Medical Visa Guide for {destination.countryName}
                  </h2>
                  <span className="text-xs text-zinc-500">Official Government Visa Protocol</span>
                </div>
              </div>

              <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-4 text-xs text-zinc-800 leading-relaxed">
                <strong>Visa Summary:</strong> {destination.visaSummary}
              </div>

              <div className="space-y-4 pt-2">
                <div className="flex items-start gap-3">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-950 text-white font-bold text-xs shrink-0">
                    1
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-zinc-950">Hospital Medical Invitation Letter</h3>
                    <p className="text-xs text-zinc-600 mt-0.5">
                      Upon confirming your treatment plan, MediVoyage secures an official stamped clinical invitation letter from the accredited hospital specifying patient details and expected stay duration.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-950 text-white font-bold text-xs shrink-0">
                    2
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-zinc-950">Online Electronic Application</h3>
                    <p className="text-xs text-zinc-600 mt-0.5">
                      Submit passport copy, recent photograph, and the medical letter through the official government portal. Most applications are approved within {destination.visaProcessingHours} hours.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-950 text-white font-bold text-xs shrink-0">
                    3
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-zinc-950">Caregiver / Attendant Visa Privileges</h3>
                    <p className="text-xs text-zinc-600 mt-0.5">
                      Up to 2 family members or companions can travel under corresponding Medical Attendant Visas, co-terminous with the patient’s clinical permit.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-950 text-white font-bold text-xs shrink-0">
                    4
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-zinc-950">Arrival & Airport Green Lane</h3>
                    <p className="text-xs text-zinc-600 mt-0.5">
                      Arrive at {destination.topAirport} where hospital concierge staff meet you at the immigration lounge for priority clearance and private transfer.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Recovery Climate & Weather Guide */}
            <section className="rounded-3xl bg-white p-6 sm:p-8 shadow-2xs border border-zinc-200 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100 text-zinc-950 border border-zinc-200">
                  <Sun className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-zinc-950">
                    Recovery Climate & Best Travel Seasons
                  </h2>
                  <span className="text-xs text-zinc-500">Post-operative Comfort Information</span>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                {destination.climateInfo}
              </p>
              <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-4 text-xs text-zinc-800 flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                <span>
                  All partner hospital rooms and affiliated recovery hotels feature medical-grade HEPA-filtered air conditioning and continuous humidity control.
                </span>
              </div>
            </section>

            {/* Accredited Hospital Roster */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-zinc-950">
                  Accredited Hospitals in {destination.countryName}
                </h2>
                <span className="text-xs text-zinc-500 font-medium">
                  {corridorHospitals.length} Quaternary Centers
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {corridorHospitals.map((hosp) => (
                  <HospitalCard key={hosp.providerId} hospital={hosp} />
                ))}
              </div>
            </section>

            {/* Verified Patient Reviews from this Destination */}
            {corridorReviews.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-xl font-bold text-zinc-950">
                  Patient Reviews from {destination.countryName}
                </h2>
                <div className="space-y-4">
                  {corridorReviews.map((rev) => (
                    <ReviewCard key={rev.reviewId} review={rev} />
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Top Specialties in this Corridor */}
            <div className="rounded-3xl bg-white p-6 shadow-2xs border border-zinc-200 space-y-4">
              <h3 className="text-base font-bold text-zinc-950">Popular Surgical Specialties</h3>
              <div className="flex flex-wrap gap-1.5">
                {destination.popularSpecialties.map((sp) => (
                  <span
                    key={sp}
                    className="rounded-xl bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-800"
                  >
                    {sp}
                  </span>
                ))}
              </div>
            </div>

            {/* Dedicated Concierge Desk Box */}
            <div className="rounded-3xl bg-zinc-950 border border-zinc-900 p-6 text-white space-y-4 shadow-sm">
              <Sparkles className="h-7 w-7 text-emerald-400" />
              <h3 className="text-lg font-bold text-white">Plan Your Trip to {destination.countryName}</h3>
              <p className="text-xs text-zinc-300 leading-relaxed">
                Connect with our dedicated {destination.countryName} country desk. We arrange free doctor teleconsultations, visa invitations, and airport transfers.
              </p>
              <button
                type="button"
                onClick={() => openQuoteModal({ destination: destination.countryName })}
                className="w-full rounded-xl bg-white hover:bg-zinc-100 text-zinc-950 font-bold py-3 text-xs transition shadow-sm cursor-pointer"
              >
                Request Free {destination.countryName} Quote
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
