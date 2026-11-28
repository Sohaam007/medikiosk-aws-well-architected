import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { SEED_DOCTORS, SEED_DESTINATIONS } from '../../../data/medivoyage/seedData';
import { DoctorCard } from '../../../components/medivoyage/public/DoctorCard';
import { useCurrency } from '../../../context/CurrencyContext';

export function DoctorDirectoryPage() {
  const { openQuoteModal } = useCurrency();
  const [search, setSearch] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [selectedCountry, setSelectedCountry] = useState('all');

  const departments = [
    'All Departments',
    'Cardiology',
    'Orthopedics',
    'Fertility',
    'Oncology',
  ];

  const filteredDoctors = useMemo(() => {
    return SEED_DOCTORS.filter((d) => {
      const matchesSearch =
        search === '' ||
        d.fullName.toLowerCase().includes(search.toLowerCase()) ||
        d.subSpecialty.toLowerCase().includes(search.toLowerCase()) ||
        d.hospitalAffiliation.toLowerCase().includes(search.toLowerCase()) ||
        d.clinicalInterests.some((ci) => ci.toLowerCase().includes(search.toLowerCase()));

      const matchesDept =
        selectedDepartment === 'all' ||
        selectedDepartment === 'All Departments' ||
        d.department.toLowerCase() === selectedDepartment.toLowerCase();

      const matchesCountry =
        selectedCountry === 'all' || d.country.toLowerCase() === selectedCountry.toLowerCase();

      return matchesSearch && matchesDept && matchesCountry;
    });
  }, [search, selectedDepartment, selectedCountry]);

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col font-sans pb-16 text-zinc-950">
      {/* Page Header */}
      <div className="bg-white text-zinc-950 py-12 px-4 sm:px-6 lg:px-8 border-b border-zinc-200">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium mb-3">
            <Link to="/medivoyage" className="hover:text-zinc-950 transition">Home</Link>
            <span className="text-zinc-400">/</span>
            <span className="text-zinc-950 font-semibold">Specialist Doctors</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-950">
            Specialist Surgeons & Physician Directory
          </h1>
          <p className="mt-2 text-sm sm:text-base text-zinc-600 max-w-3xl leading-relaxed">
            Consult with internationally trained chiefs of surgery, fellowship directors, and board-certified specialists with audited high-volume surgery track records.
          </p>
        </div>
      </div>

      {/* Main Container */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-6">
        {/* Search & Filter Toolbar */}
        <div className="rounded-3xl bg-white p-4 sm:p-6 shadow-lg border border-zinc-200 space-y-4">
          <div className="flex flex-col md:flex-row items-center gap-3">
            {/* Search */}
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search surgeon by name, specialty, or hospital affiliation..."
                className="w-full rounded-2xl border border-zinc-300 bg-zinc-50 pl-10 pr-4 py-2.5 text-xs sm:text-sm text-zinc-950 focus:bg-white focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/15 shadow-2xs outline-none"
              />
            </div>

            {/* Department */}
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="w-full md:w-auto rounded-2xl border border-zinc-300 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-zinc-800 shadow-2xs focus:border-zinc-950"
              aria-label="Filter by department"
            >
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            {/* Country */}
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
          </div>
        </div>

        {/* Results Counter */}
        <div className="mt-8 flex items-center justify-between text-xs text-zinc-500 px-1">
          <span>
            Showing <strong className="text-zinc-950">{filteredDoctors.length}</strong> verified medical specialists
          </span>
          <span className="text-emerald-700 font-semibold">
            ✓ Board Certified & High-Volume Specialists
          </span>
        </div>

        {/* Doctor Grid */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDoctors.map((doc) => (
            <DoctorCard key={doc.doctorId} doctor={doc} />
          ))}
        </div>

        {/* Bottom Banner */}
        <div className="mt-16 rounded-3xl bg-zinc-950 border border-zinc-900 p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-md">
          <div className="space-y-2 text-center md:text-left">
            <h3 className="text-xl sm:text-2xl font-bold text-white">Unsure which specialist you need?</h3>
            <p className="text-xs sm:text-sm text-zinc-300 max-w-xl">
              Our clinical triage board reviews your diagnostic summary and matches you with the ideal department chief for a second opinion.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openQuoteModal()}
            className="rounded-xl bg-white hover:bg-zinc-100 text-zinc-950 px-6 py-3 text-xs sm:text-sm font-bold shadow-sm transition shrink-0 cursor-pointer"
          >
            Get Second Opinion
          </button>
        </div>
      </div>
    </div>
  );
}
