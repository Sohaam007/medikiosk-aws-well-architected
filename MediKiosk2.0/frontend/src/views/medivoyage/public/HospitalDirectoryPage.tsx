import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShieldCheck, Award, ArrowRight } from 'lucide-react';
import { SEED_HOSPITALS, SEED_DESTINATIONS } from '../../../data/medivoyage/seedData';
import { HospitalCard } from '../../../components/medivoyage/public/HospitalCard';
import { HospitalAccreditationModal } from '../../../components/medivoyage/public/HospitalAccreditationModal';

export function HospitalDirectoryPage() {
  const [search, setSearch] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('all');
  const [selectedAccreditation, setSelectedAccreditation] = useState('all');
  const [selectedSpecialty, setSelectedSpecialty] = useState('all');
  const [isAccreditationModalOpen, setIsAccreditationModalOpen] = useState(false);

  const specialtiesList = [
    'All Specialties',
    'Cardiology',
    'Orthopedics',
    'Oncology',
    'Robotic Surgery',
    'Spine',
    'Fertility',
  ];

  const filteredHospitals = useMemo(() => {
    return SEED_HOSPITALS.filter((h) => {
      const matchesSearch =
        search === '' ||
        h.name.toLowerCase().includes(search.toLowerCase()) ||
        h.city.toLowerCase().includes(search.toLowerCase()) ||
        h.description.toLowerCase().includes(search.toLowerCase());

      const matchesCountry =
        selectedCountry === 'all' || h.country.toLowerCase() === selectedCountry.toLowerCase();

      const matchesAccreditation =
        selectedAccreditation === 'all' ||
        h.accreditations.some((acc) => acc.toLowerCase().includes(selectedAccreditation.toLowerCase()));

      const matchesSpecialty =
        selectedSpecialty === 'all' ||
        selectedSpecialty === 'All Specialties' ||
        h.specialties.some((s) => s.toLowerCase().includes(selectedSpecialty.toLowerCase()));

      return matchesSearch && matchesCountry && matchesAccreditation && matchesSpecialty;
    });
  }, [search, selectedCountry, selectedAccreditation, selectedSpecialty]);

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col font-sans pb-16 text-zinc-950">
      {/* Page Header */}
      <div className="bg-white text-zinc-950 py-12 px-4 sm:px-6 lg:px-8 border-b border-zinc-200">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium mb-3">
            <Link to="/medivoyage" className="hover:text-zinc-950 transition">Home</Link>
            <span className="text-zinc-400">/</span>
            <span className="text-zinc-950 font-semibold">Accredited Hospitals</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-950">
            JCI & NABH Accredited Hospital Directory
          </h1>
          <p className="mt-2 text-sm sm:text-base text-zinc-600 max-w-3xl leading-relaxed">
            Discover verified international quaternary care hospitals with dedicated international patient wings, English-speaking clinical faculties, and certified infection control standards.
          </p>
        </div>
      </div>

      {/* Main Container */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-6">
        {/* Search & Filter Bar */}
        <div className="rounded-3xl bg-white p-4 sm:p-6 shadow-lg border border-zinc-200 space-y-4">
          <div className="flex flex-col md:flex-row items-center gap-3">
            {/* Search */}
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search hospital name, city, or medical center..."
                className="w-full rounded-2xl border border-zinc-300 bg-zinc-50 pl-10 pr-4 py-2.5 text-xs sm:text-sm text-zinc-950 focus:bg-white focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/15 shadow-2xs outline-none"
              />
            </div>

            {/* Country Filter */}
            <select
              value={selectedCountry}
              onChange={(e) => setSelectedCountry(e.target.value)}
              className="w-full md:w-auto rounded-2xl border border-zinc-300 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-zinc-800 shadow-2xs focus:border-zinc-950"
              aria-label="Filter by country"
            >
              <option value="all">All Countries</option>
              {SEED_DESTINATIONS.map((d) => (
                <option key={d.slug} value={d.countryName}>
                  {d.flag} {d.countryName}
                </option>
              ))}
            </select>

            {/* Accreditation Filter */}
            <select
              value={selectedAccreditation}
              onChange={(e) => setSelectedAccreditation(e.target.value)}
              className="w-full md:w-auto rounded-2xl border border-zinc-300 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-zinc-800 shadow-2xs focus:border-zinc-950"
              aria-label="Filter by accreditation"
            >
              <option value="all">All Accreditations</option>
              <option value="jci">JCI Gold Seal Only</option>
              <option value="nabh">NABH Certified Only</option>
            </select>
          </div>

          {/* Specialty Filters */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            {specialtiesList.map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSelectedSpecialty(sp)}
                className={`rounded-full px-3.5 py-1.5 font-semibold transition shrink-0 cursor-pointer ${
                  selectedSpecialty === sp
                    ? 'bg-zinc-950 text-white shadow-xs'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 hover:text-zinc-950'
                }`}
              >
                {sp}
              </button>
            ))}
          </div>
        </div>

        {/* Results Counter */}
        <div className="mt-8 flex items-center justify-between text-xs text-zinc-500 px-1">
          <span>
            Found <strong className="text-zinc-950">{filteredHospitals.length}</strong> accredited medical centers
          </span>
          <span className="text-emerald-700 font-semibold">
            ✓ 100% on-site verified & zero markup
          </span>
        </div>

        {/* Hospital Grid */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredHospitals.map((hosp) => (
            <HospitalCard key={hosp.providerId} hospital={hosp} />
          ))}
        </div>

        {/* Bottom Hospital Partnership Banner */}
        <div className="mt-16 rounded-3xl bg-zinc-950 border border-zinc-900 p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-md">
          <div className="space-y-2 text-center md:text-left">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-950 text-emerald-300 border border-emerald-800">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Accredited Provider Network</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-white">Are you an accredited hospital?</h3>
            <p className="text-xs sm:text-sm text-zinc-300 max-w-xl">
              Join the MediVoyage provider network. Receive qualified international cases, submit normalized quotes, and manage virtual patient consultations.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsAccreditationModalOpen(true)}
              className="rounded-xl bg-white hover:bg-zinc-100 text-zinc-950 px-5 py-3 text-xs sm:text-sm font-bold shadow-sm transition flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <Award className="w-4 h-4 text-emerald-600" />
              <span>Verify Accreditation & Join</span>
            </button>
            <Link
              to="/hospital-portal"
              className="rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-700 px-5 py-3 text-xs sm:text-sm font-semibold transition flex items-center gap-1.5"
            >
              <span>Open Hospital Portal</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/medivoyage/provider/dashboard"
              className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 text-xs sm:text-sm font-semibold transition flex items-center gap-1.5 shadow-sm"
            >
              <span>Direct Portal Sign-In</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Hospital Accreditation Verification & Provider Portal Modal */}
        <HospitalAccreditationModal
          isOpen={isAccreditationModalOpen}
          onClose={() => setIsAccreditationModalOpen(false)}
        />
      </div>
    </div>
  );
}
