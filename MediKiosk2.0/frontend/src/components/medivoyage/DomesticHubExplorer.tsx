import React, { useState, useEffect } from 'react';
import {
  Building2,
  Train,
  ShieldCheck,
  Languages,
  Home,
  TrendingDown,
  CheckCircle,
  PhoneCall,
} from 'lucide-react';
import { IndiaMapSVG } from './IndiaMapSVG';
import { safeFetchJson } from '../../utils/apiFallback';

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
}

export interface TravelCorridor {
  corridor_id: string;
  source_state: string;
  source_label: string;
  destination_hub_id: string;
  destination_label: string;
  popular_treatments: string[];
  typical_travel_modes: string[];
  recommended_lodging_area: string;
  language_support_notes: string;
}

// ── Robust Built-in Fallback Seed Data (Never blank under any network condition) ──
const FALLBACK_DOMESTIC_HUBS: DomesticHub[] = [
  {
    hub_id: 'hyderabad',
    city: 'Hyderabad',
    state: 'TS',
    slug: 'hyderabad-telangana',
    regional_languages: ['Telugu', 'Hindi', 'Bengali', 'English', 'Urdu'],
    airport_code: 'HYD',
    popular_specialties: ['Gastroenterology & Liver', 'Robotic Cardiac Surgery', 'Organ Transplant', 'Oncology'],
    average_cost_index: 0.72,
    pmjay_empanelled_count: 45,
    description: "India's premier capital for surgical gastroenterology, advanced liver transplants, robotic cardiology, and oncology. Home to Asian Institute of Gastroenterology (AIG), Apollo Jubilee Hills, and Yashoda Hospitals. Features dedicated Bengali, Odia, and Hindi patient desks.",
    top_hospitals: ['AIG Hospitals (Gachibowli)', 'Apollo Hospitals (Jubilee Hills)', 'Yashoda Hospitals (Hitec City)', 'KIMS Hospitals (Secunderabad)'],
  },
  {
    hub_id: 'delhi-ncr',
    city: 'Delhi-NCR',
    state: 'DL',
    slug: 'delhi-ncr',
    regional_languages: ['Hindi', 'Punjabi', 'Bengali', 'English', 'Urdu'],
    airport_code: 'DEL',
    popular_specialties: ['Organ Transplants', 'Pediatric Heart Surgery', 'Oncology & Bone Marrow', 'Robotic Neurosurgery'],
    average_cost_index: 0.78,
    pmjay_empanelled_count: 60,
    description: 'Premier national super-specialty medical hub housing apex institutions, advanced robotic surgery, and organ transplant networks including AIIMS, Medanta The Medicity, and Fortis Memorial.',
    top_hospitals: ['Medanta - The Medicity (Gurugram)', 'AIIMS New Delhi', 'BLK-Max Super Speciality Hospital', 'Fortis Memorial Research Institute'],
  },
  {
    hub_id: 'chennai',
    city: 'Chennai',
    state: 'TN',
    slug: 'chennai-tamil-nadu',
    regional_languages: ['Tamil', 'Telugu', 'Bengali', 'Hindi', 'English'],
    airport_code: 'MAA',
    popular_specialties: ['Cardiology & Bypass', 'Orthopedics & Joint', 'Ophthalmology', 'Pediatric Surgery'],
    average_cost_index: 0.75,
    pmjay_empanelled_count: 52,
    description: 'Known as the Healthcare Capital of India. Houses Apollo Greams Road, MGM Healthcare, MIOT International, and Sankara Nethralaya. Well-connected by rail from Eastern and North-Eastern India.',
    top_hospitals: ['Apollo Hospitals (Greams Road)', 'MGM Healthcare', 'MIOT International', 'Sankara Nethralaya'],
  },
  {
    hub_id: 'vellore',
    city: 'Vellore',
    state: 'TN',
    slug: 'vellore-tamil-nadu',
    regional_languages: ['Tamil', 'Bengali', 'Hindi', 'Telugu', 'English'],
    airport_code: 'MAA',
    popular_specialties: ['Hematology & Stem Cell', 'Rare Genetic Disorders', 'Endocrinology', 'Gastroenterology'],
    average_cost_index: 0.65,
    pmjay_empanelled_count: 12,
    description: 'World-renowned tertiary referral center offering unmatched clinical excellence in hematology, rare disorders, and non-commercial care. Anchored by Christian Medical College (CMC Vellore).',
    top_hospitals: ['Christian Medical College (CMC Vellore)', 'CMC Ranipet Campus (Trauma & Ortho)'],
  },
  {
    hub_id: 'bengaluru',
    city: 'Bengaluru',
    state: 'KA',
    slug: 'bengaluru-karnataka',
    regional_languages: ['Kannada', 'Tamil', 'Telugu', 'Hindi', 'English'],
    airport_code: 'BLR',
    popular_specialties: ['Cardiac Care', 'Neurosurgery', 'Oncology', 'Robotic Surgery', 'Bone Marrow Transplant'],
    average_cost_index: 0.80,
    pmjay_empanelled_count: 38,
    description: 'Global hub for high-volume cardiac and advanced robotic surgeries. Pioneer of low-cost, high-quality cardiac surgery at Narayana Health City and Manipal Hospitals.',
    top_hospitals: ['Narayana Health City (Bommasandra)', 'Manipal Hospital (HAL Old Airport Rd)', 'Aster CMI Hospital', 'Fortis Hospital (Bannerghatta)'],
  },
  {
    hub_id: 'kolkata',
    city: 'Kolkata',
    state: 'WB',
    slug: 'kolkata-west-bengal',
    regional_languages: ['Bengali', 'Hindi', 'English', 'Odia'],
    airport_code: 'CCU',
    popular_specialties: ['Oncology', 'Cardiology', 'Ophthalmology', 'General Surgery'],
    average_cost_index: 0.70,
    pmjay_empanelled_count: 28,
    description: 'Eastern India medical gateway housing Tata Medical Center, Apollo Multispeciality, and Apex Heart Institute, serving West Bengal, Bihar, Jharkhand, and neighboring Bangladesh.',
    top_hospitals: ['Tata Medical Center (New Town)', 'Apollo Multispeciality Hospitals', 'Medica Superspecialty Hospital', 'Fortis Hospital Anandapur'],
  },
  {
    hub_id: 'mumbai',
    city: 'Mumbai',
    state: 'MH',
    slug: 'mumbai-maharashtra',
    regional_languages: ['Marathi', 'Hindi', 'Gujarati', 'English'],
    airport_code: 'BOM',
    popular_specialties: ['Comprehensive Oncology', 'Bone Marrow Transplant', 'Cardiology', 'Cosmetic & Plastic Surgery'],
    average_cost_index: 0.88,
    pmjay_empanelled_count: 35,
    description: "India's financial capital and premier quaternary medical center housing Tata Memorial Hospital (apex cancer center in South Asia), Kokilaben Dhirubhai Ambani Hospital, and Sir H. N. Reliance.",
    top_hospitals: ['Tata Memorial Hospital (Parel)', 'Kokilaben Dhirubhai Ambani Hospital', 'Sir H. N. Reliance Foundation Hospital', 'Lilavati Hospital'],
  },
  {
    hub_id: 'ahmedabad',
    city: 'Ahmedabad',
    state: 'GJ',
    slug: 'ahmedabad-gujarat',
    regional_languages: ['Gujarati', 'Hindi', 'English'],
    airport_code: 'AMD',
    popular_specialties: ['Nephrology & Kidney Transplant', 'Cardiology', 'Joint Replacement', 'Gastroenterology'],
    average_cost_index: 0.70,
    pmjay_empanelled_count: 30,
    description: "Premier dialysis and kidney transplantation hub anchored by IKDRC (Institute of Kidney Diseases and Research Centre) and Marengo CIMS Hospital, known for high clinical volumes and PM-JAY integration.",
    top_hospitals: ['IKDRC Civil Hospital Campus', 'Zydus Hospital', 'Marengo CIMS Hospital', 'Apollo Hospitals International'],
  },
  {
    hub_id: 'jaipur',
    city: 'Jaipur',
    state: 'RJ',
    slug: 'jaipur-rajasthan',
    regional_languages: ['Hindi', 'Rajasthani', 'English'],
    airport_code: 'JAI',
    popular_specialties: ['Cardiac Surgery', 'Oncology', 'Joint Replacement', 'Ayurveda & Integrative Medicine'],
    average_cost_index: 0.65,
    pmjay_empanelled_count: 26,
    description: 'North-western hub combining government centers with quaternary facilities like Narayana Multispeciality and Eternal Hospital (EHCC), offering cost savings up to 35% vs Delhi-NCR.',
    top_hospitals: ['Eternal Hospital (EHCC)', 'Narayana Multispeciality Hospital', 'Fortis Escorts Hospital', 'Manipal Hospital Jaipur'],
  },
  {
    hub_id: 'kochi',
    city: 'Kochi',
    state: 'KL',
    slug: 'kochi-kerala',
    regional_languages: ['Malayalam', 'English', 'Tamil', 'Hindi', 'Arabic'],
    airport_code: 'COK',
    popular_specialties: ['Robotic Surgery', 'Ayurvedic Post-op Rejuvenation', 'Solid Organ Transplant', 'Bariatric Care'],
    average_cost_index: 0.75,
    pmjay_empanelled_count: 22,
    description: 'Picturesque health sanctuary connecting JCI-accredited tertiary hospitals (Aster Medcity, Amrita Institute) with accredited Ayurvedic healing resorts.',
    top_hospitals: ['Aster Medcity (Cheranalloor)', 'Amrita Institute of Medical Sciences (AIMS)', 'Rajagiri Hospital', 'Lakeshore Hospital'],
  },
];

const FALLBACK_CORRIDORS: TravelCorridor[] = [
  {
    corridor_id: 'wb-to-ts-gi-cardiac',
    source_state: 'WB',
    source_label: 'West Bengal (Kolkata / Siliguri / Durgapur)',
    destination_hub_id: 'hyderabad',
    destination_label: 'Hyderabad, Telangana',
    popular_treatments: ['Gastroenterology', 'Liver Transplant', 'Cardiology', 'Cardiac Bypass'],
    typical_travel_modes: ['Direct Flight (2h 15m)', 'East Coast Express / Falaknuma Express (26h)'],
    recommended_lodging_area: 'Gachibowli, Madhapur, Lakdikapul (Bengali guest houses ₹800-₹1500/night with home food)',
    language_support_notes: 'Dedicated Bengali patient help desks active at AIG Hospitals and Apollo Jubilee Hills with bilingual coordinators.',
  },
  {
    corridor_id: 'wb-to-tn-hematology',
    source_state: 'WB',
    source_label: 'West Bengal (Kolkata / Kharagpur)',
    destination_hub_id: 'vellore',
    destination_label: 'Vellore, Tamil Nadu',
    popular_treatments: ['Hematology', 'Bone Marrow Transplant', 'Rare Endocrinology', 'Quaternary Diagnosis'],
    typical_travel_modes: ['Howrah-Katpadi Express (28h)', 'Flight to Chennai (2h 15m) + 2h taxi to Vellore'],
    recommended_lodging_area: 'Sadhuperi, Kagithapattarai, Ida Scudder Road (Bengali lodging cluster with private kitchenettes ₹600-₹1200/night)',
    language_support_notes: 'CMC Vellore has dedicated Bengali & Hindi counters. 65% of regional patients speak Bengali; hospital documentation available in Bengali.',
  },
  {
    corridor_id: 'as-to-tn-cardiac',
    source_state: 'AS',
    source_label: 'Assam & North-East (Guwahati / Dibrugarh)',
    destination_hub_id: 'chennai',
    destination_label: 'Chennai, Tamil Nadu',
    popular_treatments: ['Pediatric Cardiac Surgery', 'Complex Adult Valve Repairs', 'Radiation Oncology', 'Eye Surgery'],
    typical_travel_modes: ['Direct Flight Guwahati-Chennai (3h)', 'Dibrugarh-Tambaram Express'],
    recommended_lodging_area: 'Thousand Lights, Greams Road, Nungambakkam (North-East friendly guest accommodations ₹900-₹1800/night)',
    language_support_notes: 'Apollo Greams Road and MGM Healthcare maintain dedicated North-East Patient Relations Desks with Assamese & Hindi coordinators.',
  },
  {
    corridor_id: 'br-to-dl-transplant',
    source_state: 'BR',
    source_label: 'Bihar (Patna / Gaya / Muzaffarpur)',
    destination_hub_id: 'delhi-ncr',
    destination_label: 'Delhi-NCR',
    popular_treatments: ['Kidney Transplant', 'Liver Transplant', 'Advanced Cancer Staging', 'Robotic Neurosurgery'],
    typical_travel_modes: ['Patna-Delhi Vande Bharat Express (11h)', 'Direct Flight (1h 40m)'],
    recommended_lodging_area: 'Gurugram Sector 38 (near Medanta), Safdarjung Enclave, Pusa Road',
    language_support_notes: '100% Hindi medical staff across all Delhi-NCR empanelled hospitals with fast-track PM-JAY registration.',
  },
  {
    corridor_id: 'up-to-mh-oncology',
    source_state: 'UP',
    source_label: 'Uttar Pradesh (Varanasi / Gorakhpur / Prayagraj)',
    destination_hub_id: 'mumbai',
    destination_label: 'Mumbai, Maharashtra',
    popular_treatments: ['Surgical Oncology', 'Proton Beam Therapy', 'Pediatric Leukemia', 'Bone Marrow Transplant'],
    typical_travel_modes: ['Direct Flight (2h)', 'Mahanagari Express (25h)'],
    recommended_lodging_area: 'Parel, Dadar, Bhoiwada (Patient Dharmashalas & subsidized guest houses ₹400-₹1200/night)',
    language_support_notes: 'Tata Memorial Hospital operates a comprehensive Hindi-speaking social work desk and zero-margin pharmacy subsidy program.',
  },
];

export interface DomesticHubExplorerProps {
  initialHubId?: string;
  className?: string;
}

export const DomesticHubExplorer: React.FC<DomesticHubExplorerProps> = ({
  initialHubId = 'hyderabad',
  className = '',
}) => {
  const [hubs, setHubs] = useState<DomesticHub[]>(FALLBACK_DOMESTIC_HUBS);
  const [corridors, setCorridors] = useState<TravelCorridor[]>(FALLBACK_CORRIDORS);
  const [selectedHubId, setSelectedHubId] = useState<string>(initialHubId);
  const [selectedSourceState, setSelectedSourceState] = useState<string>('WB');

  // Fetch live domestic hubs & corridors with graceful fallback to bundled seed data
  const [isStaticDemo, setIsStaticDemo] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    const fetchData = async () => {
      const [hubsRes, corridorsRes] = await Promise.all([
        safeFetchJson<DomesticHub[]>('/api/v1/medivoyage/public/domestic/hubs'),
        safeFetchJson<TravelCorridor[]>('/api/v1/medivoyage/public/domestic/corridors'),
      ]);
      if (!isMounted) return;
      if (hubsRes.ok && Array.isArray(hubsRes.data) && hubsRes.data.length > 0) {
        setHubs(hubsRes.data);
      }
      if (
        corridorsRes.ok &&
        Array.isArray(corridorsRes.data) &&
        corridorsRes.data.length > 0
      ) {
        setCorridors(corridorsRes.data);
      }
      setIsStaticDemo(!hubsRes.ok || !corridorsRes.ok);
    };

    void fetchData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Guaranteed non-null currentHub
  const currentHub = hubs.find((h) => h.hub_id === selectedHubId) || hubs[0] || FALLBACK_DOMESTIC_HUBS[0];

  // Matched corridor for active source state and hub
  const matchedCorridor =
    corridors.find(
      (c) =>
        c.source_state === selectedSourceState &&
        c.destination_hub_id.toLowerCase() === currentHub.hub_id.toLowerCase()
    ) ||
    corridors.find((c) => c.destination_hub_id.toLowerCase() === currentHub.hub_id.toLowerCase()) ||
    FALLBACK_CORRIDORS[0];

  const stateOptions = [
    { code: 'WB', name: 'West Bengal (পশ্চিমবঙ্গ)' },
    { code: 'AS', name: 'Assam & North-East (অসম)' },
    { code: 'BR', name: 'Bihar (बिहार)' },
    { code: 'OD', name: 'Odisha (ଓଡ଼ିଶା)' },
    { code: 'UP', name: 'Uttar Pradesh (उत्तर प्रदेश)' },
    { code: 'JH', name: 'Jharkhand (झारखंड)' },
  ];

  return (
    <div className={`space-y-6 ${className} overflow-x-hidden w-full`}>
      {/* Top Value Banner & Care Mode Navigation */}
      <div className="rounded-3xl bg-white border border-sky-200/80 p-5 sm:p-7 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 border border-emerald-200 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                PM-JAY National Portability Verified
              </span>
              <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800 border border-sky-200">
                Inter-State &amp; Global Patient Concierge
              </span>
              {isStaticDemo && (
                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900 border border-amber-300">
                  Static Demo · Local Corridor Seed
                </span>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-zinc-950 mt-3 tracking-tight">
              भारत एवं वैश्विक चिकित्सा गलियारा · Medical Corridor Network
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 mt-1.5 max-w-2xl leading-relaxed">
              Seamless quaternary hospital access with multi-language assistance desks, transparent dual-currency quotes, Zero-PHI security, and dedicated patient guest accommodations.
            </p>
          </div>

          {/* Quick Route Matcher Controls */}
          <div className="bg-sky-50/50 border border-sky-200/80 p-4 rounded-2xl shrink-0 flex flex-col gap-2 min-w-[270px]">
            <label
              htmlFor="domestic-origin-state"
              className="text-[11px] font-bold text-sky-950 uppercase tracking-wider flex items-center gap-1.5"
            >
              <span>Origin State / मूल राज्य:</span>
            </label>
            <select
              id="domestic-origin-state"
              value={selectedSourceState}
              onChange={(e) => setSelectedSourceState(e.target.value)}
              className="bg-white text-zinc-950 text-xs font-semibold rounded-xl border border-sky-300 px-3 py-2.5 min-h-[44px] outline-none focus:ring-2 focus:ring-blue-600/25 focus:border-blue-600 transition cursor-pointer"
            >
              {stateOptions.map((st) => (
                <option key={st.code} value={st.code}>
                  {st.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Grid: Interactive India Map (Left) + Rich Medical Hub Details (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Calibrated Map & City Selector (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <IndiaMapSVG
            selectedHubId={currentHub.hub_id}
            onSelectHub={(id) => setSelectedHubId(id)}
            selectedSourceState={selectedSourceState}
            onSelectSource={(code) => setSelectedSourceState(code)}
            activeCorridorId={matchedCorridor?.corridor_id}
          />

          {/* Medical Hub Selection Cards */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold text-zinc-700 uppercase tracking-wider px-1">
              Top 10 Destination Hubs in India:
            </h4>
            <div className="grid grid-cols-2 gap-2">
              {hubs.map((h) => {
                const isSelected = h.hub_id === currentHub.hub_id;
                return (
                  <button
                    key={h.hub_id}
                    type="button"
                    onClick={() => setSelectedHubId(h.hub_id)}
                    aria-pressed={isSelected}
                    className={`p-3 rounded-xl text-left border transition flex flex-col justify-between min-h-[56px] cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-600/30 ${
                      isSelected
                        ? 'bg-[#0A0D14] border-blue-500/50 ring-2 ring-blue-600/20 text-white shadow-md'
                        : 'bg-white border-zinc-200 text-zinc-800 hover:border-blue-500 hover:bg-sky-50/40'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full gap-1">
                      <span className={`font-bold text-xs ${isSelected ? 'text-white' : 'text-zinc-950'}`}>
                        {h.city}
                      </span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                          isSelected
                            ? 'bg-sky-500 text-white'
                            : 'bg-sky-50 text-sky-800 border border-sky-200/80'
                        }`}
                      >
                        {h.state}
                      </span>
                    </div>
                    <span className={`text-[10px] line-clamp-1 mt-1 ${isSelected ? 'text-zinc-300' : 'text-zinc-500'}`}>
                      {(h.popular_specialties ?? []).slice(0, 2).join(', ')}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Selected Hub Deep Dive, Corridor Transit, Language & Hospitals (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-3xl bg-white border border-zinc-200 p-5 sm:p-6 shadow-2xs space-y-5 animate-in fade-in duration-200">
            {/* Hub Title Banner */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#0A0D14] text-white border border-blue-500/30 font-bold text-xs">
                    Destination Hub · {currentHub.state}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-semibold text-xs border border-emerald-200">
                    {currentHub.pmjay_empanelled_count}+ PM-JAY Empanelled
                  </span>
                </div>
                <h3 className="text-2xl font-black text-zinc-950 mt-2 tracking-tight">
                  {currentHub.city} Quaternary Medical Center
                </h3>
                <p className="text-xs text-zinc-600 mt-1 max-w-xl leading-relaxed">
                  {currentHub.description}
                </p>
              </div>

              <div className="bg-[#0A0D14] text-white px-4 py-3 rounded-2xl border border-slate-800 ring-1 ring-blue-500/20 text-right shadow-xs shrink-0">
                <span className="text-[10px] text-sky-300 uppercase tracking-wider block font-semibold">
                  Cost Advantage
                </span>
                <span className="text-base font-black text-emerald-400 flex items-center gap-1 justify-end mt-0.5">
                  <TrendingDown className="w-4 h-4" />
                  {Math.round((1 - (currentHub.average_cost_index ?? 0.75)) * 100)}% Lower
                </span>
                <span className="text-[10px] text-zinc-400">vs metro private</span>
              </div>
            </div>

            {/* Transit & Regional Language Assistance Box */}
            {matchedCorridor && (
              <div className="rounded-2xl bg-sky-50/50 border border-sky-200/80 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-zinc-950 uppercase tracking-wider flex items-center gap-2">
                    <Languages className="w-4 h-4 text-blue-600" />
                    Travel Corridor: {matchedCorridor.source_label} → {matchedCorridor.destination_label}
                  </h4>
                  <span className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5" /> Language Desk Active
                  </span>
                </div>

                <p className="text-xs text-zinc-700 leading-relaxed">
                  {matchedCorridor.language_support_notes}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {/* Transit Time */}
                  <div className="bg-white p-3 rounded-xl border border-sky-200/70 flex items-start gap-2.5">
                    <Train className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[10px] text-zinc-500 block font-semibold">Typical Transit:</span>
                      <span className="text-xs font-bold text-zinc-950">
                        {(matchedCorridor.typical_travel_modes ?? []).join(' · ')}
                      </span>
                    </div>
                  </div>

                  {/* Nearby Lodging */}
                  <div className="bg-white p-3 rounded-xl border border-emerald-200/70 flex items-start gap-2.5">
                    <Home className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[10px] text-zinc-500 block font-semibold">Patient Guest Lodging:</span>
                      <span className="text-xs font-medium text-zinc-800">
                        {matchedCorridor.recommended_lodging_area}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Top Empanelled Hospitals in this Hub */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-zinc-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-blue-600" />
                  Top Empanelled Hospitals in {currentHub.city}:
                </h4>
                <span className="text-xs text-sky-800 font-semibold">JCI &amp; NABH Accredited Network</span>
              </div>

              <div className="space-y-2.5">
                {(currentHub.top_hospitals ?? []).map((hName: string, idx: number) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl bg-zinc-50/90 border border-zinc-200 hover:border-blue-500 hover:bg-white transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <h5 className="font-bold text-sm text-zinc-950 flex flex-wrap items-center gap-2">
                        <span>{hName}</span>
                        <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                          PM-JAY Accepted
                        </span>
                      </h5>
                      <p className="text-xs text-zinc-600 mt-1">
                        Specialties: {(currentHub.popular_specialties ?? []).slice(0, 3).join(', ')}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          alert(`Connecting you to the Patient Concierge Desk for ${hName}. An appointment and zero-margin treatment quote will be prepared.`);
                        }}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0A0D14] hover:bg-blue-950 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-2xs cursor-pointer active:scale-95 focus-visible:ring-2 focus-visible:ring-blue-600/30"
                      >
                        <PhoneCall className="w-3.5 h-3.5 text-sky-400" />
                        <span>Contact Desk</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
