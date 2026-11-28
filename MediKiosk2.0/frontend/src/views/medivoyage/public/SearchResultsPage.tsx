import { useState, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Search,
  ArrowRight,
  Building2,
  Stethoscope,
  HeartPulse,
  BookOpen,
} from 'lucide-react';
import {
  SEED_TREATMENTS,
  SEED_HOSPITALS,
  SEED_DOCTORS,
  SEED_ARTICLES,
} from '../../../data/medivoyage/seedData';
import { TreatmentCard } from '../../../components/medivoyage/public/TreatmentCard';
import { HospitalCard } from '../../../components/medivoyage/public/HospitalCard';
import { DoctorCard } from '../../../components/medivoyage/public/DoctorCard';
import { useCurrency } from '../../../context/CurrencyContext';

export function SearchResultsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') ?? '';
  const [activeTab, setActiveTab] = useState<'all' | 'treatments' | 'hospitals' | 'doctors' | 'guides'>('all');
  const [searchInput, setSearchInput] = useState(query);
  const { openQuoteModal } = useCurrency();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams(searchInput.trim() ? { q: searchInput.trim() } : {});
  };

  const results = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) {
      return {
        treatments: SEED_TREATMENTS.slice(0, 4),
        hospitals: SEED_HOSPITALS.slice(0, 4),
        doctors: SEED_DOCTORS.slice(0, 4),
        guides: SEED_ARTICLES.slice(0, 3),
        total: 15,
      };
    }

    const matchedTreatments = SEED_TREATMENTS.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
    );

    const matchedHospitals = SEED_HOSPITALS.filter(
      (h) =>
        h.name.toLowerCase().includes(q) ||
        h.city.toLowerCase().includes(q) ||
        h.country.toLowerCase().includes(q) ||
        h.specialties.some((s) => s.toLowerCase().includes(q))
    );

    const matchedDoctors = SEED_DOCTORS.filter(
      (d) =>
        d.fullName.toLowerCase().includes(q) ||
        d.department.toLowerCase().includes(q) ||
        d.subSpecialty.toLowerCase().includes(q) ||
        d.hospitalAffiliation.toLowerCase().includes(q)
    );

    const matchedGuides = SEED_ARTICLES.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.summary.toLowerCase().includes(q) ||
        g.tags.some((tag) => tag.toLowerCase().includes(q))
    );

    return {
      treatments: matchedTreatments,
      hospitals: matchedHospitals,
      doctors: matchedDoctors,
      guides: matchedGuides,
      total:
        matchedTreatments.length +
        matchedHospitals.length +
        matchedDoctors.length +
        matchedGuides.length,
    };
  }, [query]);

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col font-sans pb-16 text-zinc-950">
      {/* Header */}
      <div className="bg-white text-zinc-950 py-12 px-4 sm:px-6 lg:px-8 border-b border-zinc-200">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium mb-3">
            <Link to="/medivoyage" className="hover:text-zinc-950 transition">Home</Link>
            <span className="text-zinc-400">/</span>
            <span className="text-zinc-950 font-semibold">Unified Search</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-950">
            Search Results for "{query || 'All Resources'}"
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            Found <strong className="text-zinc-950">{results.total}</strong> matches across treatments, accredited hospitals, specialist doctors, and travel guides.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-6">
        {/* Search input bar */}
        <div className="rounded-3xl bg-white p-4 sm:p-5 shadow-lg border border-zinc-200 space-y-4">
          <form onSubmit={handleSearchSubmit} className="relative w-full">
            <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search treatments, surgery bundles, hospital names, doctor qualifications..."
              className="w-full rounded-2xl border border-zinc-300 bg-zinc-50 pl-10 pr-28 py-2.5 text-xs sm:text-sm text-zinc-950 focus:bg-white focus:border-zinc-950 shadow-2xs outline-none"
            />
            <button
              type="submit"
              className="absolute right-2 top-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white px-4 py-1.5 text-xs font-semibold shadow-xs cursor-pointer"
            >
              Search
            </button>
          </form>

          {/* Faceted Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-semibold">
            {[
              { id: 'all', label: `All Matches (${results.total})` },
              { id: 'treatments', label: `Treatments (${results.treatments.length})` },
              { id: 'hospitals', label: `Hospitals (${results.hospitals.length})` },
              { id: 'doctors', label: `Doctors (${results.doctors.length})` },
              { id: 'guides', label: `Guides (${results.guides.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`rounded-full px-4 py-1.5 transition shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-zinc-950 text-white shadow-xs'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Results Sections */}
        <div className="mt-10 space-y-12">
          {/* Treatments Section */}
          {(activeTab === 'all' || activeTab === 'treatments') && results.treatments.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <HeartPulse className="h-5 w-5 text-zinc-950" />
                  <h2 className="text-xl font-bold text-zinc-950">
                    Treatments & Procedures ({results.treatments.length})
                  </h2>
                </div>
                <Link to="/treatments" className="text-xs font-semibold text-zinc-950 hover:underline">
                  View Full Catalogue →
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {results.treatments.map((t) => (
                  <TreatmentCard key={t.treatmentId} treatment={t} />
                ))}
              </div>
            </section>
          )}

          {/* Hospitals Section */}
          {(activeTab === 'all' || activeTab === 'hospitals') && results.hospitals.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-zinc-950" />
                  <h2 className="text-xl font-bold text-zinc-950">
                    Accredited Hospitals ({results.hospitals.length})
                  </h2>
                </div>
                <Link to="/hospitals" className="text-xs font-semibold text-zinc-950 hover:underline">
                  View All Hospitals →
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {results.hospitals.map((h) => (
                  <HospitalCard key={h.providerId} hospital={h} />
                ))}
              </div>
            </section>
          )}

          {/* Doctors Section */}
          {(activeTab === 'all' || activeTab === 'doctors') && results.doctors.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Stethoscope className="h-5 w-5 text-zinc-950" />
                  <h2 className="text-xl font-bold text-zinc-950">
                    Specialist Doctors ({results.doctors.length})
                  </h2>
                </div>
                <Link to="/doctors" className="text-xs font-semibold text-zinc-950 hover:underline">
                  View All Doctors →
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {results.doctors.map((d) => (
                  <DoctorCard key={d.doctorId} doctor={d} />
                ))}
              </div>
            </section>
          )}

          {/* Guides Section */}
          {(activeTab === 'all' || activeTab === 'guides') && results.guides.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-zinc-950" />
                  <h2 className="text-xl font-bold text-zinc-950">
                    Preparation & Recovery Guides ({results.guides.length})
                  </h2>
                </div>
                <Link to="/blog" className="text-xs font-semibold text-zinc-950 hover:underline">
                  View All Articles →
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {results.guides.map((art) => (
                  <div
                    key={art.articleId}
                    className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xs hover:shadow-md hover:border-zinc-950 transition flex flex-col justify-between"
                  >
                    <div>
                      <span className="text-xs font-semibold text-zinc-600">{art.category}</span>
                      <h3 className="text-base font-bold text-zinc-950 mt-1 leading-snug">
                        <Link to={`/blog/${art.slug}`}>{art.title}</Link>
                      </h3>
                      <p className="mt-2 text-xs text-zinc-600 line-clamp-2 leading-relaxed">
                        {art.summary}
                      </p>
                    </div>
                    <Link
                      to={`/blog/${art.slug}`}
                      className="mt-4 pt-3 border-t border-zinc-100 text-xs font-bold text-zinc-950 inline-flex items-center gap-1"
                    >
                      <span>Read Guide</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Can't find banner */}
        <div className="mt-16 rounded-3xl bg-zinc-950 border border-zinc-900 p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-md">
          <div className="space-y-2 text-center md:text-left">
            <h3 className="text-xl sm:text-2xl font-bold text-white">Didn't find what you are looking for?</h3>
            <p className="text-xs sm:text-sm text-zinc-300 max-w-xl">
              Our clinical desk handles complex, non-standard medical cases with over 200 partner quaternary centers worldwide.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openQuoteModal()}
            className="rounded-xl bg-white hover:bg-zinc-100 text-zinc-950 px-6 py-3 text-xs sm:text-sm font-bold shadow-sm transition shrink-0 cursor-pointer"
          >
            Request Custom Consultation
          </button>
        </div>
      </div>
    </div>
  );
}
