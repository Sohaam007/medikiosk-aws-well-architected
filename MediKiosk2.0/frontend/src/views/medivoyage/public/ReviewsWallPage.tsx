import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Star,
  Search,
} from 'lucide-react';
import { SEED_REVIEWS, SEED_DESTINATIONS } from '../../../data/medivoyage/seedData';
import { ReviewCard } from '../../../components/medivoyage/public/ReviewCard';
import { useCurrency } from '../../../context/CurrencyContext';

export function ReviewsWallPage() {
  const { openQuoteModal } = useCurrency();
  const [selectedCountry, setSelectedCountry] = useState('all');
  const [search, setSearch] = useState('');

  const filteredReviews = useMemo(() => {
    return SEED_REVIEWS.filter((r) => {
      const matchesCountry =
        selectedCountry === 'all' ||
        r.destinationCountry.toLowerCase() === selectedCountry.toLowerCase();

      const matchesSearch =
        search === '' ||
        r.patientName.toLowerCase().includes(search.toLowerCase()) ||
        r.treatmentTitle.toLowerCase().includes(search.toLowerCase()) ||
        r.hospitalName.toLowerCase().includes(search.toLowerCase()) ||
        r.content.toLowerCase().includes(search.toLowerCase());

      return matchesCountry && matchesSearch;
    });
  }, [selectedCountry, search]);

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col font-sans pb-16 text-zinc-950">
      {/* Header */}
      <div className="bg-white text-zinc-950 py-12 px-4 sm:px-6 lg:px-8 border-b border-zinc-200">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium mb-3">
            <Link to="/medivoyage" className="hover:text-zinc-950 transition">Home</Link>
            <span className="text-zinc-400">/</span>
            <span className="text-zinc-950 font-semibold">Patient Reviews Wall</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-950">
            Verified Patient Reviews & Clinical Outcomes
          </h1>
          <p className="mt-2 text-sm sm:text-base text-zinc-600 max-w-3xl leading-relaxed">
            Read authentic, unfiltered post-discharge reviews from verified international patients evaluated across treatment excellence, hospital facilities, clinical communication, and value.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-6">
        {/* 4-Axis Rating Summary Dashboard Card */}
        <div className="rounded-3xl bg-white p-6 sm:p-8 shadow-lg border border-zinc-200">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-center">
            {/* Overall Score */}
            <div className="text-center lg:text-left lg:border-r border-zinc-100 lg:pr-6">
              <div className="flex items-center justify-center lg:justify-start gap-2">
                <span className="text-5xl font-black text-zinc-950">4.9</span>
                <div className="text-left">
                  <div className="flex items-center text-amber-400">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className="h-4 w-4 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <span className="text-xs text-zinc-500 font-semibold">1,420+ Verified Reviews</span>
                </div>
              </div>
              <p className="mt-2 text-xs text-zinc-500">
                100% verified cross-border travelers treated at accredited centers.
              </p>
            </div>

            {/* 4 Axis Bars */}
            <div className="lg:col-span-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200 text-center">
                <span className="text-[11px] font-semibold text-zinc-500 uppercase block">Treatment Quality</span>
                <span className="text-xl font-black text-zinc-950 mt-0.5 block">4.95 / 5.0</span>
                <div className="mt-1.5 h-1.5 w-full bg-zinc-200 rounded-full overflow-hidden">
                  <div className="h-full bg-zinc-950 rounded-full" style={{ width: '99%' }} />
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200 text-center">
                <span className="text-[11px] font-semibold text-zinc-500 uppercase block">Hospital Facilities</span>
                <span className="text-xl font-black text-emerald-700 mt-0.5 block">4.88 / 5.0</span>
                <div className="mt-1.5 h-1.5 w-full bg-zinc-200 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-600 rounded-full" style={{ width: '97%' }} />
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200 text-center">
                <span className="text-[11px] font-semibold text-zinc-500 uppercase block">Communication</span>
                <span className="text-xl font-black text-zinc-950 mt-0.5 block">4.90 / 5.0</span>
                <div className="mt-1.5 h-1.5 w-full bg-zinc-200 rounded-full overflow-hidden">
                  <div className="h-full bg-zinc-950 rounded-full" style={{ width: '98%' }} />
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200 text-center">
                <span className="text-[11px] font-semibold text-zinc-500 uppercase block">Value for Money</span>
                <span className="text-xl font-black text-zinc-950 mt-0.5 block">4.96 / 5.0</span>
                <div className="mt-1.5 h-1.5 w-full bg-zinc-200 rounded-full overflow-hidden">
                  <div className="h-full bg-zinc-950 rounded-full" style={{ width: '99%' }} />
                </div>
              </div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="mt-6 pt-6 border-t border-zinc-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:max-w-md">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search reviews by procedure, patient, or hospital..."
                className="w-full rounded-2xl border border-zinc-300 bg-zinc-50 pl-10 pr-4 py-2 text-xs sm:text-sm text-zinc-950 focus:bg-white focus:border-zinc-950 shadow-2xs outline-none"
              />
            </div>

            <select
              value={selectedCountry}
              onChange={(e) => setSelectedCountry(e.target.value)}
              className="w-full sm:w-auto rounded-2xl border border-zinc-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-zinc-800 shadow-2xs focus:border-zinc-950"
              aria-label="Filter reviews by country"
            >
              <option value="all">All Destination Corridors</option>
              {SEED_DESTINATIONS.map((d) => (
                <option key={d.slug} value={d.countryName}>
                  {d.flag} {d.countryName}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Reviews Grid */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredReviews.map((rev) => (
            <ReviewCard key={rev.reviewId} review={rev} />
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="mt-16 rounded-3xl bg-zinc-950 border border-zinc-900 p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-md">
          <div className="space-y-2 text-center md:text-left">
            <h3 className="text-xl sm:text-2xl font-bold text-white">Have your case evaluated by verified surgeons</h3>
            <p className="text-xs sm:text-sm text-zinc-300 max-w-xl">
              Experience the same standard of world-class care, personalized attention, and dramatic savings as our reviewed patients.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openQuoteModal()}
            className="rounded-xl bg-white hover:bg-zinc-100 text-zinc-950 px-6 py-3 text-xs sm:text-sm font-bold shadow-sm transition shrink-0 cursor-pointer"
          >
            Get Free Guaranteed Quote
          </button>
        </div>
      </div>
    </div>
  );
}
