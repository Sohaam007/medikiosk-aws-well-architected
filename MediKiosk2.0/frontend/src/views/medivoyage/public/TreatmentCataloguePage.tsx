import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Sparkles,
  HelpCircle,
} from 'lucide-react';
import { useCurrency } from '../../../context/CurrencyContext';
import { SEED_TREATMENTS, SEED_DESTINATIONS } from '../../../data/medivoyage/seedData';
import { TreatmentCard } from '../../../components/medivoyage/public/TreatmentCard';

export function TreatmentCataloguePage() {
  const { openQuoteModal } = useCurrency();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedDestination, setSelectedDestination] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'recommended' | 'price_asc' | 'price_desc' | 'success'>('recommended');

  const categories = [
    { id: 'all', label: 'All Specialties' },
    { id: 'cardiac', label: 'Cardiac Surgery' },
    { id: 'orthopedic', label: 'Orthopedics & Spine' },
    { id: 'dental', label: 'Dental Implants' },
    { id: 'fertility', label: 'IVF & Fertility' },
    { id: 'oncology', label: 'Oncology & BMT' },
    { id: 'neuro', label: 'Neuro & Spine' },
  ];

  const filteredTreatments = useMemo(() => {
    return SEED_TREATMENTS.filter((t) => {
      const matchesSearch =
        search === '' ||
        t.title.toLowerCase().includes(search.toLowerCase()) ||
        t.description.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        selectedCategory === 'all' || t.category.toLowerCase() === selectedCategory.toLowerCase();

      const matchesDest =
        selectedDestination === 'all' ||
        t.popularDestinations.some(
          (d) => d.toLowerCase() === selectedDestination.toLowerCase()
        );

      return matchesSearch && matchesCategory && matchesDest;
    }).sort((a, b) => {
      if (sortBy === 'price_asc') return a.costRangeUsdMin - b.costRangeUsdMin;
      if (sortBy === 'price_desc') return b.costRangeUsdMin - a.costRangeUsdMin;
      if (sortBy === 'success') return b.successRatePercentage - a.successRatePercentage;
      return 0;
    });
  }, [search, selectedCategory, selectedDestination, sortBy]);

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans pb-16 text-zinc-950">
      {/* Page Header */}
      <div className="bg-white text-zinc-950 py-12 px-4 sm:px-6 lg:px-8 border-b border-zinc-200">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium mb-3">
            <Link to="/medivoyage" className="hover:text-zinc-950 transition">Home</Link>
            <span className="text-zinc-400">/</span>
            <span className="text-zinc-950 font-semibold">Treatments Catalogue</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-950">
            Medical Treatment & Surgery Catalogue
          </h1>
          <p className="mt-2 text-sm sm:text-base text-zinc-600 max-w-3xl leading-relaxed">
            Explore verified cross-border procedures across cardiac surgery, robotic joint replacement, dental restoration, oncology, and assisted fertility with itemized cost benchmarks.
          </p>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-6">
        {/* Search & Filter Toolbar */}
        <div className="rounded-3xl bg-white p-4 sm:p-6 shadow-lg border border-zinc-200 space-y-4">
          <div className="flex flex-col md:flex-row items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search procedures by name or keywords (e.g. CABG, Mako Knee, IVF, Implants)..."
                className="w-full rounded-2xl border border-zinc-300 bg-zinc-50 pl-10 pr-4 py-2.5 text-xs sm:text-sm text-zinc-950 focus:bg-white focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/15 shadow-2xs outline-none"
              />
            </div>

            {/* Destination filter */}
            <div className="w-full md:w-auto flex items-center gap-2">
              <select
                value={selectedDestination}
                onChange={(e) => setSelectedDestination(e.target.value)}
                className="w-full md:w-auto rounded-2xl border border-zinc-300 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-zinc-800 shadow-2xs focus:border-zinc-950"
                aria-label="Filter by destination country"
              >
                <option value="all">All Destination Corridors</option>
                {SEED_DESTINATIONS.map((d) => (
                  <option key={d.slug} value={d.countryName}>
                    {d.flag} {d.countryName}
                  </option>
                ))}
              </select>

              {/* Sort By */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="w-full md:w-auto rounded-2xl border border-zinc-300 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-zinc-800 shadow-2xs focus:border-zinc-950"
                aria-label="Sort treatments"
              >
                <option value="recommended">Sort: Recommended</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="success">Highest Success Rate</option>
              </select>
            </div>
          </div>

          {/* Specialty Category Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCategory(c.id)}
                className={`rounded-full px-3.5 py-1.5 font-semibold transition shrink-0 cursor-pointer ${
                  selectedCategory === c.id
                    ? 'bg-zinc-950 text-white shadow-xs'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 hover:text-zinc-950'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Results Header */}
        <div className="mt-8 flex items-center justify-between text-xs text-zinc-500 px-1">
          <span>
            Showing <strong className="text-zinc-950">{filteredTreatments.length}</strong> medical procedures
          </span>
          <span className="text-emerald-700 font-semibold">
            ✓ Fixed package pricing guaranteed
          </span>
        </div>

        {/* Treatment Cards Grid */}
        {filteredTreatments.length > 0 ? (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTreatments.map((t) => (
              <TreatmentCard key={t.treatmentId} treatment={t} />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-3xl border border-zinc-200 bg-white p-12 text-center space-y-4">
            <HelpCircle className="h-10 w-10 text-zinc-400 mx-auto" />
            <h3 className="text-lg font-bold text-zinc-950">No matching medical procedures found</h3>
            <p className="text-xs text-zinc-500 max-w-md mx-auto">
              We cover hundreds of specialized surgeries that may not be displayed in the standard showcase. Request a custom clinical quote.
            </p>
            <button
              type="button"
              onClick={() => openQuoteModal()}
              className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 text-white px-5 py-2.5 text-xs font-semibold hover:bg-zinc-800 transition shadow-sm cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
              <span>Request Custom Surgery Quote</span>
            </button>
          </div>
        )}

        {/* Bottom Procedure Assistance Banner */}
        <div className="mt-16 rounded-3xl bg-zinc-950 border border-zinc-900 p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-md">
          <div className="space-y-2 text-center md:text-left">
            <h3 className="text-xl sm:text-2xl font-bold text-white">Need assistance choosing the right procedure?</h3>
            <p className="text-xs sm:text-sm text-zinc-300 max-w-xl">
              Our clinical coordination desk reviews your diagnosis and pairs you with the appropriate surgical sub-specialist and accredited hospital rate card.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openQuoteModal()}
            className="rounded-xl bg-white hover:bg-zinc-100 text-zinc-950 px-6 py-3 text-xs sm:text-sm font-bold shadow-sm transition shrink-0 cursor-pointer"
          >
            Request Free Medical Review
          </button>
        </div>
      </div>
    </div>
  );
}
