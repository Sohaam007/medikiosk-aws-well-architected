import { useState, useMemo } from 'react';
import {
  Building2,
  Train,
  Plane,
  Languages,
  Home,
  CheckCircle2,
  Sparkles,
  Search,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { useCurrency } from '../../../context/CurrencyContext';
import { IndiaMapSVG } from '../../../components/medivoyage/IndiaMapSVG';
import domesticData from '../../../../../data/demo/domestic_hubs.json';

export interface DomesticHub {
  hub_id: string;
  city: string;
  state: string;
  slug: string;
  regional_languages: string[];
  airport_code: string;
  popular_specialties: string[];
  average_cost_index: number;
  pmjay_empanelled_count: number;
  description: string;
  top_hospitals: string[];
  is_active: boolean;
}

export interface TravelCorridor {
  corridor_id: string;
  source_state: string;
  source_label: string;
  destination_hub_id: string;
  destination_label: string;
  popular_treatments: string[];
  typical_travel_modes: string[];
  estimated_travel_hours: number;
  language_barrier_level: string;
  language_support_notes: string;
  pmjay_portability: boolean;
  cost_comparison_note: string;
  recommended_lodging_area: string;
  companion_support_available: boolean;
}

export function DomesticHubExplorer() {
  const { openQuoteModal } = useCurrency();
  const hubs: DomesticHub[] = domesticData.hubs as DomesticHub[];
  const corridors: TravelCorridor[] = domesticData.corridors as TravelCorridor[];

  const [selectedSource, setSelectedSource] = useState<string>('WB');
  const [selectedHubId, setSelectedHubId] = useState<string>('hyderabad');
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Find active corridor
  const activeCorridor = useMemo(() => {
    return (
      corridors.find(
        (c) => c.source_state === selectedSource && c.destination_hub_id === selectedHubId
      ) || corridors[0]
    );
  }, [corridors, selectedSource, selectedHubId]);

  const activeHub = useMemo(() => {
    return hubs.find((h) => h.hub_id === selectedHubId) || hubs[0];
  }, [hubs, selectedHubId]);

  // Filter hubs
  const filteredHubs = useMemo(() => {
    return hubs.filter((hub) => {
      const matchSearch =
        !searchQuery ||
        hub.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
        hub.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        hub.top_hospitals.some((h) => h.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchSpec =
        selectedSpecialty === 'All' ||
        hub.popular_specialties.some((s) => s.toLowerCase().includes(selectedSpecialty.toLowerCase()));
      return matchSearch && matchSpec;
    });
  }, [hubs, searchQuery, selectedSpecialty]);

  return (
    <div className="min-h-screen bg-white text-zinc-950 font-sans pb-24">
      {/* ─── Hero Banner ─────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-white pt-12 pb-16 px-4 sm:px-6 lg:px-8 border-b border-zinc-200">
        <div className="relative mx-auto max-w-7xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-4 py-1.5 text-xs font-semibold text-zinc-900 mb-4">
            <span>🇮🇳</span>
            <span>All-India Inter-State Medical Travel & Portability Network</span>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-950 leading-tight max-w-4xl">
            State-to-State Medical Care Corridors.{' '}
            <span className="text-zinc-600">
              India's Premier 14 Quaternary Hubs.
            </span>
          </h1>

          <p className="mt-4 text-base sm:text-lg text-zinc-600 max-w-3xl leading-relaxed">
            Need specialized surgery not available in your home district? Whether traveling from{' '}
            <strong className="text-zinc-950 font-bold">West Bengal to Hyderabad</strong> for advanced GI/liver care,{' '}
            <strong className="text-zinc-950 font-bold">Assam to Chennai</strong> for cardiac surgery, or{' '}
            <strong className="text-zinc-950 font-bold">Odisha to Vellore</strong> for hematology, MediKiosk connects you with verified hospitals, PM-JAY 100% cashless portability, regional language desks, and budget companion guest houses.
          </p>

          {/* Quick Metrics */}
          <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-4xl">
            <div className="p-4 rounded-2xl bg-zinc-950 text-white border border-zinc-900 shadow-xs">
              <div className="text-2xl font-black text-white">14 Hubs</div>
              <div className="text-xs text-zinc-300 font-medium">Metropolitan Centers</div>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-zinc-200 shadow-2xs">
              <div className="text-2xl font-black text-emerald-700">100% Cashless</div>
              <div className="text-xs text-zinc-600 font-medium">PM-JAY Inter-State Portability</div>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-zinc-200 shadow-2xs">
              <div className="text-2xl font-black text-zinc-950">Bengali / Odia</div>
              <div className="text-xs text-zinc-600 font-medium">Regional Language Liaison</div>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-zinc-200 shadow-2xs">
              <div className="text-2xl font-black text-zinc-950">₹400 / day</div>
              <div className="text-xs text-zinc-600 font-medium">Verified Patient Lodging</div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Interactive Route Selector & Travel Corridor Planner ─────────── */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-8 relative z-20">
        <div className="rounded-3xl bg-white border border-zinc-200 p-6 sm:p-8 shadow-lg">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 pb-6 border-b border-zinc-200">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-600">
                Custom Corridor Navigator
              </span>
              <h2 className="text-2xl font-black text-zinc-950 mt-1">
                Plan Your Treatment Journey Across India
              </h2>
            </div>

            {/* Source & Destination Selectors */}
            <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
              <div className="flex-1 sm:flex-initial">
                <label className="block text-[11px] font-bold text-zinc-600 mb-1">
                  Starting State / Region
                </label>
                <select
                  value={selectedSource}
                  onChange={(e) => setSelectedSource(e.target.value)}
                  className="w-full sm:w-56 rounded-xl bg-zinc-50 border border-zinc-300 px-3.5 py-2.5 text-xs font-bold text-zinc-950 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-950/15 focus:border-zinc-950 cursor-pointer min-h-[46px]"
                >
                  <option value="WB">West Bengal (Kolkata / Siliguri)</option>
                  <option value="AS">Assam & North-East</option>
                  <option value="OD">Odisha (Bhubaneswar / Cuttack)</option>
                  <option value="BR">Bihar (Patna / Gaya)</option>
                  <option value="JH">Jharkhand (Ranchi / Jamshedpur)</option>
                  <option value="UP">Uttar Pradesh</option>
                </select>
              </div>

              <div className="text-zinc-400 hidden sm:block mt-5">➔</div>

              <div className="flex-1 sm:flex-initial">
                <label className="block text-[11px] font-bold text-zinc-600 mb-1">
                  Destination Medical Hub
                </label>
                <select
                  value={selectedHubId}
                  onChange={(e) => setSelectedHubId(e.target.value)}
                  className="w-full sm:w-56 rounded-xl bg-zinc-50 border border-zinc-300 px-3.5 py-2.5 text-xs font-bold text-zinc-950 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-950/15 focus:border-zinc-950 cursor-pointer min-h-[46px]"
                >
                  <option value="hyderabad">Hyderabad, Telangana (AIG / Apollo)</option>
                  <option value="chennai">Chennai, Tamil Nadu (Apollo / MGM)</option>
                  <option value="vellore">Vellore, Tamil Nadu (CMC Vellore)</option>
                  <option value="bengaluru">Bengaluru, Karnataka (Narayana / Manipal)</option>
                  <option value="delhi-ncr">Delhi-NCR (AIIMS / Medanta / Max)</option>
                  <option value="mumbai">Mumbai, Maharashtra (Tata Memorial)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Active Corridor Logistics & Support Dossier + Calibrated India Map */}
          {activeCorridor && (
            <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Official Survey of India Map (5 cols) */}
              <div className="lg:col-span-5 space-y-3">
                <IndiaMapSVG
                  selectedHubId={selectedHubId}
                  onSelectHub={(id) => setSelectedHubId(id)}
                  selectedSourceState={selectedSource}
                  onSelectSource={(st) => setSelectedSource(st)}
                  activeCorridorId={activeCorridor?.corridor_id}
                />
              </div>

              {/* Right Column: Active Corridor Logistics & Scheme Dossier (7 cols) */}
              <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Card 1: Travel Logistics & Trains */}
                <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-5 space-y-4">
                  <div className="flex items-center gap-2.5 text-zinc-950">
                    <div className="p-2 rounded-xl bg-zinc-950 text-white">
                      <Train className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-zinc-950 text-sm">Travel Logistics</h3>
                      <p className="text-[11px] text-zinc-500">Trains & Flight Connections</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {activeCorridor.typical_travel_modes.map((mode, i) => (
                      <div
                        key={i}
                        className="p-2.5 rounded-xl bg-white border border-zinc-200 text-xs text-zinc-800 flex items-center gap-2"
                      >
                        {mode.toLowerCase().includes('flight') ? (
                          <Plane className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Train className="w-4 h-4 text-zinc-900 shrink-0" />
                        )}
                        <span>{mode}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-zinc-200 text-xs text-zinc-500 flex items-center justify-between">
                    <span>Fastest Flight Time:</span>
                    <span className="font-bold text-zinc-950">~{activeCorridor.estimated_travel_hours} Hours</span>
                  </div>
                </div>

                {/* Card 2: Language & Coordinator Support */}
                <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-5 space-y-4">
                  <div className="flex items-center gap-2.5 text-zinc-950">
                    <div className="p-2 rounded-xl bg-zinc-950 text-white">
                      <Languages className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-zinc-950 text-sm">Language & Patient Desk</h3>
                      <p className="text-[11px] text-zinc-500">Bengali / Hindi / Regional Liaison</p>
                    </div>
                  </div>

                  <p className="text-xs text-zinc-700 leading-relaxed bg-white p-3 rounded-xl border border-zinc-200">
                    {activeCorridor.language_support_notes}
                  </p>

                  <div className="space-y-1.5 text-xs text-zinc-700">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Dedicated regional language coordinator</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Doctor prescription & report translation</span>
                    </div>
                  </div>
                </div>

                {/* Card 3: PM-JAY & Budget Lodging */}
                <div className="md:col-span-2 rounded-2xl bg-zinc-50 border border-zinc-200 p-5 space-y-4">
                  <div className="flex items-center gap-2.5 text-zinc-950">
                    <div className="p-2 rounded-xl bg-zinc-950 text-white">
                      <Home className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-zinc-950 text-sm">PM-JAY & Patient Lodging</h3>
                      <p className="text-[11px] text-zinc-500">Cashless Scheme + Guest Houses</p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="text-xs text-emerald-900">
                      <span className="font-bold">PM-JAY Inter-State Portability: </span>
                      100% Cashless hospitalization across state borders under Ayushman Bharat.
                    </div>
                  </div>

                  <div className="space-y-1 text-xs text-zinc-600">
                    <div className="text-[11px] font-bold uppercase text-zinc-500">
                      Recommended Family Lodging Area in {activeHub.city}:
                    </div>
                    <p className="text-zinc-800 bg-white p-2.5 rounded-xl border border-zinc-200">
                      {activeCorridor.recommended_lodging_area}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Quick CTA inside Corridor Banner */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 p-5 rounded-2xl bg-zinc-950 text-white border border-zinc-900">
            <div className="flex items-center gap-3">
              <Sparkles className="w-6 h-6 text-emerald-400 shrink-0" />
              <div>
                <h4 className="font-bold text-white text-sm">
                  Need a tailored travel estimate or hospital appointment in {activeHub.city}?
                </h4>
                <p className="text-xs text-zinc-300">
                  Our hospital coordinators help arrange doctor bookings, guest house stays, and train escorts.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                openQuoteModal({
                  destination: activeHub.city,
                  hospital: activeHub.top_hospitals[0],
                })
              }
              className="w-full sm:w-auto min-h-[44px] px-6 py-3 rounded-xl bg-white hover:bg-zinc-100 text-zinc-950 font-bold text-xs uppercase tracking-wider shadow-sm transition active:scale-95 cursor-pointer whitespace-nowrap"
            >
              Request Free Care Plan
            </button>
          </div>
        </div>
      </section>

      {/* ─── 14 Medical Hubs Grid ─────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-600">
              National Quaternary Directory
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-zinc-950 mt-1">
              Explore All 14 Quaternary Medical Hubs
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 mt-1 max-w-2xl">
              India's top super-specialty clusters with JCI / NABH accreditations, international patient lounges, and full inter-state scheme support.
            </p>
          </div>

          {/* Search & Specialty Filter */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search city, hospital, specialty..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="rounded-xl bg-white border border-zinc-300 pl-9 pr-3 py-2 text-xs text-zinc-950 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-950/15 focus:border-zinc-950 min-h-[44px] w-64 shadow-2xs"
              />
            </div>

            <select
              value={selectedSpecialty}
              onChange={(e) => setSelectedSpecialty(e.target.value)}
              className="rounded-xl bg-white border border-zinc-300 px-3 py-2 text-xs font-semibold text-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-950/15 focus:border-zinc-950 min-h-[44px] cursor-pointer shadow-2xs"
            >
              <option value="All">All Specialties</option>
              <option value="Gastroenterology">Gastroenterology / Liver</option>
              <option value="Cardiology">Cardiology / Cardiac</option>
              <option value="Oncology">Oncology / Cancer</option>
              <option value="Orthopedics">Orthopedics / Spine</option>
              <option value="Hematology">Hematology / BMT</option>
            </select>
          </div>
        </div>

        {/* Hubs Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredHubs.map((hub) => (
            <div
              key={hub.hub_id}
              className={`rounded-2xl bg-white border p-6 flex flex-col justify-between transition-all duration-200 hover:border-zinc-950 hover:shadow-md ${
                hub.hub_id === selectedHubId
                  ? 'border-zinc-950 ring-2 ring-zinc-950/15 shadow-sm'
                  : 'border-zinc-200 shadow-2xs'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-xl font-black text-zinc-950">{hub.city}</h3>
                      <span className="rounded-md bg-zinc-100 border border-zinc-200 px-1.5 py-0.5 text-[10px] font-bold text-zinc-700">
                        {hub.airport_code}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-600 font-semibold">{hub.state}, India</p>
                  </div>

                  <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    {hub.pmjay_empanelled_count} PM-JAY Hosps
                  </span>
                </div>

                <p className="text-xs text-zinc-600 leading-relaxed line-clamp-3">
                  {hub.description}
                </p>

                {/* Top Hospitals */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    Leading Centers:
                  </div>
                  <ul className="space-y-1 text-xs text-zinc-700">
                    {hub.top_hospitals.slice(0, 3).map((hosp, idx) => (
                      <li key={idx} className="flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-zinc-900 shrink-0" />
                        <span className="truncate">{hosp}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Specialties tags */}
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {hub.popular_specialties.map((spec, sIdx) => (
                    <span
                      key={sIdx}
                      className="rounded-lg bg-zinc-100 border border-zinc-200 px-2 py-0.5 text-[10px] font-medium text-zinc-700"
                    >
                      {spec}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-5 mt-5 border-t border-zinc-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedHubId(hub.hub_id);
                    window.scrollTo({ top: 320, behavior: 'smooth' });
                  }}
                  className="text-xs font-bold text-zinc-950 hover:text-zinc-600 transition flex items-center gap-1 cursor-pointer min-h-[36px]"
                >
                  <span>Select in Corridor</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    openQuoteModal({
                      destination: hub.city,
                      hospital: hub.top_hospitals[0],
                    })
                  }
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white font-bold text-xs transition cursor-pointer"
                >
                  Book Consult
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
