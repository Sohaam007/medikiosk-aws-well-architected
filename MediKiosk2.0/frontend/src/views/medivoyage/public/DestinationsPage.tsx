import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Award,
  Sparkles,
} from 'lucide-react';
import { SEED_DESTINATIONS } from '../../../data/medivoyage/seedData';
import { DestinationCard } from '../../../components/medivoyage/public/DestinationCard';
import { useCurrency } from '../../../context/CurrencyContext';

export function DestinationsPage() {
  const { openQuoteModal } = useCurrency();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredDestinations = SEED_DESTINATIONS.filter((d) =>
    d.countryName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.popularSpecialties.some((s) => s.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col font-sans pb-16 text-zinc-950">
      {/* Header */}
      <div className="bg-white text-zinc-950 py-12 px-4 sm:px-6 lg:px-8 border-b border-zinc-200">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium mb-3">
            <Link to="/medivoyage" className="hover:text-zinc-950 transition">Home</Link>
            <span className="text-zinc-400">/</span>
            <span className="text-zinc-950 font-semibold">Healthcare Destinations</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-950">
            Global Medical Tourism Corridors
          </h1>
          <p className="mt-2 text-sm sm:text-base text-zinc-600 max-w-3xl leading-relaxed">
            Explore world-leading medical destinations offering accredited quaternary care, fast-track electronic medical visas, English-speaking specialist surgeons, and 60%–80% savings.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-6">
        {/* Search bar */}
        <div className="rounded-3xl bg-white p-4 sm:p-5 shadow-lg border border-zinc-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:max-w-md">
            <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search destination country or medical specialty..."
              className="w-full rounded-2xl border border-zinc-300 bg-zinc-50 pl-10 pr-4 py-2.5 text-xs sm:text-sm text-zinc-950 focus:bg-white focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/15 shadow-2xs outline-none"
            />
          </div>

          <div className="text-xs text-zinc-500 font-medium">
            Showing <strong className="text-zinc-950">{filteredDestinations.length}</strong> accredited country corridors
          </div>
        </div>

        {/* Destination Cards Grid */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDestinations.map((dest) => (
            <DestinationCard key={dest.slug} destination={dest} />
          ))}
        </div>

        {/* Global Corridor Matrix Table */}
        <div className="mt-16 rounded-3xl bg-white p-6 sm:p-8 shadow-2xs border border-zinc-200 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                Corridor Matrix
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-zinc-950">
                Visa Regulations & Clinical Accreditation by Country
              </h2>
            </div>
            <button
              type="button"
              onClick={() => openQuoteModal()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white px-4 py-2.5 text-xs font-semibold shadow-xs transition cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
              <span>Get Destination Quote</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-600 font-semibold">
                <tr>
                  <th className="py-3 px-4">Country</th>
                  <th className="py-3 px-4">Medical Visa Type</th>
                  <th className="py-3 px-4">Processing Time</th>
                  <th className="py-3 px-4">JCI Hospitals</th>
                  <th className="py-3 px-4">Average Savings</th>
                  <th className="py-3 px-4 text-right">Explore</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {SEED_DESTINATIONS.map((dest) => (
                  <tr key={dest.countryCode} className="hover:bg-zinc-50 transition">
                    <td className="py-3 px-4 font-bold text-zinc-950">
                      <span className="mr-2 text-lg">{dest.flag}</span>
                      {dest.countryName}
                    </td>
                    <td className="py-3 px-4 text-zinc-600 line-clamp-1">
                      {dest.visaSummary.split('(')[0]}
                    </td>
                    <td className="py-3 px-4 text-zinc-800 font-semibold">
                      {dest.visaProcessingHours} hours
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-800 border border-emerald-200">
                        <Award className="h-3 w-3 text-emerald-600" />
                        {dest.jciCount} JCI Centers
                      </span>
                    </td>
                    <td className="py-3 px-4 text-emerald-700 font-extrabold">
                      ~{dest.savingsVsUs}% Savings
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        to={`/destinations/${dest.slug}`}
                        className="text-zinc-950 font-bold text-xs hover:underline"
                      >
                        Details →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
