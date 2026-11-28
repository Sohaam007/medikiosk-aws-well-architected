import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { SEED_PACKAGES, SEED_DESTINATIONS } from '../../../data/medivoyage/seedData';
import { PackageCard } from '../../../components/medivoyage/public/PackageCard';
import { useCurrency } from '../../../context/CurrencyContext';

export function PackageExplorerPage() {
  const { openQuoteModal, currency } = useCurrency();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedCountry, setSelectedCountry] = useState('all');

  const categories = [
    { id: 'all', label: 'All Packages' },
    { id: 'cardiac', label: 'Cardiac Packages' },
    { id: 'orthopedic', label: 'Orthopedic Packages' },
    { id: 'dental', label: 'Dental Full-Arch' },
    { id: 'fertility', label: 'IVF Guarantee' },
  ];

  const filteredPackages = useMemo(() => {
    return SEED_PACKAGES.filter((p) => {
      const matchesSearch =
        search === '' ||
        p.title.toLowerCase().includes(search.toLowerCase()) ||
        p.hospitalName.toLowerCase().includes(search.toLowerCase()) ||
        p.treatmentName.toLowerCase().includes(search.toLowerCase());

      const matchesCat =
        selectedCategory === 'all' || p.category.toLowerCase() === selectedCategory.toLowerCase();

      const matchesCountry =
        selectedCountry === 'all' || p.country.toLowerCase() === selectedCountry.toLowerCase();

      return matchesSearch && matchesCat && matchesCountry;
    });
  }, [search, selectedCategory, selectedCountry]);

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col font-sans pb-16 text-zinc-950">
      {/* Page Header */}
      <div className="bg-white text-zinc-950 py-12 px-4 sm:px-6 lg:px-8 border-b border-zinc-200">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium mb-3">
            <Link to="/medivoyage" className="hover:text-zinc-950 transition">Home</Link>
            <span className="text-zinc-400">/</span>
            <span className="text-zinc-950 font-semibold">Surgery Packages</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-950">
            All-Inclusive Surgical Care Packages
          </h1>
          <p className="mt-2 text-sm sm:text-base text-zinc-600 max-w-3xl leading-relaxed">
            Locked, upfront package rates covering surgeon fees, operating room, private suites, ICU days, pre-op tests, airport VIP transfers, and post-discharge medicines in ({currency}).
          </p>
        </div>
      </div>

      {/* Main Container */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-6">
        {/* Search & Filter Toolbar */}
        <div className="rounded-3xl bg-white p-4 sm:p-6 shadow-lg border border-zinc-200 space-y-4">
          <div className="flex flex-col md:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search packages by surgery or hospital name..."
                className="w-full rounded-2xl border border-zinc-300 bg-zinc-50 pl-10 pr-4 py-2.5 text-xs sm:text-sm text-zinc-950 focus:bg-white focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/15 shadow-2xs outline-none"
              />
            </div>

            <select
              value={selectedCountry}
              onChange={(e) => setSelectedCountry(e.target.value)}
              className="w-full md:w-auto rounded-2xl border border-zinc-300 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-zinc-800 shadow-2xs focus:border-zinc-950"
              aria-label="Filter packages by country"
            >
              <option value="all">All Destinations</option>
              {SEED_DESTINATIONS.map((d) => (
                <option key={d.slug} value={d.countryName}>
                  {d.flag} {d.countryName}
                </option>
              ))}
            </select>
          </div>

          {/* Category Tabs */}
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

        {/* Results Counter */}
        <div className="mt-8 flex items-center justify-between text-xs text-zinc-500 px-1">
          <span>
            Displaying <strong className="text-zinc-950">{filteredPackages.length}</strong> all-inclusive surgery bundles
          </span>
          <span className="text-emerald-700 font-semibold">
            ✓ Escrow Price Guarantee & Zero Surprise Fees
          </span>
        </div>

        {/* Package Grid */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredPackages.map((pkg) => (
            <PackageCard key={pkg.packageId} pkg={pkg} />
          ))}
        </div>

        {/* Custom Package CTA Banner */}
        <div className="mt-16 rounded-3xl bg-zinc-950 border border-zinc-900 p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-md">
          <div className="space-y-2 text-center md:text-left">
            <h3 className="text-xl sm:text-2xl font-bold text-white">Require a customized surgical bundle?</h3>
            <p className="text-xs sm:text-sm text-zinc-300 max-w-xl">
              We tailor multi-specialty care packages including companion suites, bilateral joint replacements, and extended rehabilitation stays.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openQuoteModal()}
            className="rounded-xl bg-white hover:bg-zinc-100 text-zinc-950 px-6 py-3 text-xs sm:text-sm font-bold shadow-sm transition shrink-0 cursor-pointer"
          >
            Request Custom Package
          </button>
        </div>
      </div>
    </div>
  );
}
