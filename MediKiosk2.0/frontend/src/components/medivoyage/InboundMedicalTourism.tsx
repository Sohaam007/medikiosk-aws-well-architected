import React, { useState, useEffect } from 'react';
import {
  Globe,
  DollarSign,
  ShieldCheck,
  Plane,
  FileText,
  Clock,
  CheckCircle,
  Building2,
  HeartHandshake,
} from 'lucide-react';
import { safeFetchJson } from '../../utils/apiFallback';

export interface InboundPackage {
  package_id: string;
  provider_id?: string;
  provider_name?: string;
  featured_hospital_name?: string;
  city: string;
  treatment_category?: string;
  category?: string;
  procedure_name?: string;
  title?: string;
  description?: string;
  inclusions?: string[];
  includes_airport_pickup?: boolean;
  includes_accommodation?: boolean;
  includes_interpreter?: boolean;
  includes_visa_assistance?: boolean;
  includes_post_discharge_teleconsult?: boolean;
  cost_inr?: number;
  cost_usd?: number;
  price_usd?: number;
  discounted_price_usd?: number;
  duration_days: number;
  accreditation_required?: string[];
  savings_vs_us_percent?: number;
  savings_percentage?: number;
}

export interface InboundMedicalTourismProps {
  className?: string;
}

type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'AED' | 'INR';

const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  AED: 'AED ',
  INR: '₹',
};

// Fixed conversion rates against USD for instant responsive calculation
const CURRENCY_RATES: Record<CurrencyCode, number> = {
  USD: 1.0,
  EUR: 0.92,
  GBP: 0.79,
  AED: 3.67,
  INR: 83.5,
};

const FALLBACK_INBOUND_PACKAGES: InboundPackage[] = [
  {
    package_id: 'inbound-cardiac-bypass-apollo',
    provider_id: '91ea4398-0a45-5c49-9106-fc2f82fe54b9',
    provider_name: 'Apollo Hospitals, Greams Road',
    city: 'Chennai',
    treatment_category: 'Cardiac Surgery',
    procedure_name: 'Coronary Artery Bypass Graft (CABG) All-Inclusive',
    includes_airport_pickup: true,
    includes_accommodation: true,
    includes_interpreter: true,
    includes_visa_assistance: true,
    includes_post_discharge_teleconsult: true,
    cost_inr: 320000.0,
    cost_usd: 3850.0,
    duration_days: 8,
    accreditation_required: ['jci', 'nabh'],
    savings_vs_us_percent: 82,
  },
  {
    package_id: 'inbound-liver-transplant-aig',
    provider_id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
    provider_name: 'AIG Hospitals (Asian Institute of Gastroenterology)',
    city: 'Hyderabad',
    treatment_category: 'Organ Transplant',
    procedure_name: 'Living Donor Liver Transplant Comprehensive Package',
    includes_airport_pickup: true,
    includes_accommodation: true,
    includes_interpreter: true,
    includes_visa_assistance: true,
    includes_post_discharge_teleconsult: true,
    cost_inr: 2100000.0,
    cost_usd: 25200.0,
    duration_days: 21,
    accreditation_required: ['jci', 'nabh'],
    savings_vs_us_percent: 78,
  },
  {
    package_id: 'inbound-knee-replacement-narayana',
    provider_id: '91ea4398-0a45-5c49-9106-fc2f82fe54b9',
    provider_name: 'Narayana Health City',
    city: 'Bengaluru',
    treatment_category: 'Orthopedics',
    procedure_name: 'Bilateral Total Knee Replacement (Robotic Assisted)',
    includes_airport_pickup: true,
    includes_accommodation: true,
    includes_interpreter: true,
    includes_visa_assistance: true,
    includes_post_discharge_teleconsult: true,
    cost_inr: 450000.0,
    cost_usd: 5400.0,
    duration_days: 7,
    accreditation_required: ['nabh', 'jci'],
    savings_vs_us_percent: 75,
  },
];

function buildFallbackVisaGuide(nationality: string) {
  return {
    nationality: nationality.toUpperCase(),
    recommended_visa: 'e-Medical Visa',
    processing_time_days: 3,
    validity: '60 days, triple entry',
    attendants_allowed: 2,
    required_documents: [
      'Valid passport with at least 6 months validity and 2 blank pages',
      'Letter from accredited Indian hospital confirming consultation/treatment',
      "Recent medical records and doctor's referral letter from home country",
      'Return flight itinerary confirmation',
    ],
    concierge_support:
      'MediVoyage provides official hospital invitation visa support letters within 24 hours.',
  };
}

export const InboundMedicalTourism: React.FC<InboundMedicalTourismProps> = ({
  className = '',
}) => {
  const [packages, setPackages] = useState<InboundPackage[]>(FALLBACK_INBOUND_PACKAGES);
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>('USD');
  const [nationality, setNationality] = useState<string>('US');
  const [visaGuide, setVisaGuide] = useState<ReturnType<typeof buildFallbackVisaGuide>>(() =>
    buildFallbackVisaGuide('US'),
  );
  const [isStaticDemo, setIsStaticDemo] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    const fetchInbound = async () => {
      const [pkgRes, visaRes] = await Promise.all([
        safeFetchJson<InboundPackage[]>('/api/v1/medivoyage/public/inbound/packages'),
        safeFetchJson<ReturnType<typeof buildFallbackVisaGuide>>(
          `/api/v1/medivoyage/public/inbound/visa-guide/${nationality}`,
        ),
      ]);
      if (!active) return;
      if (pkgRes.ok && Array.isArray(pkgRes.data) && pkgRes.data.length > 0) {
        setPackages(pkgRes.data);
      } else {
        setPackages(FALLBACK_INBOUND_PACKAGES);
        setIsStaticDemo(true);
      }
      if (visaRes.ok && visaRes.data && typeof visaRes.data === 'object') {
        setVisaGuide(visaRes.data);
      } else {
        setVisaGuide(buildFallbackVisaGuide(nationality));
        setIsStaticDemo(true);
      }
      if (pkgRes.ok && visaRes.ok) {
        setIsStaticDemo(false);
      }
    };
    void fetchInbound();
    return () => {
      active = false;
    };
  }, [nationality]);

  const convertCost = (costUsd: number): string => {
    const rate = CURRENCY_RATES[selectedCurrency];
    const converted = Math.round(costUsd * rate);
    return `${CURRENCY_SYMBOLS[selectedCurrency]}${converted.toLocaleString()}`;
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Hero Inbound Welcome */}
      <div className="rounded-3xl bg-white border border-zinc-200 p-5 sm:p-7 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 border border-emerald-200 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-emerald-600" />
                Global Inbound Patient Gateway
              </span>
              <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-semibold text-zinc-800 border border-zinc-200">
                JCI & NABH Accredited Centers
              </span>
              {isStaticDemo && (
                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900 border border-amber-300">
                  Static Demo · Local Accredited Catalog
                </span>
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-zinc-950 mt-3 tracking-tight">
              World-Class Healthcare in India at 70-80% Lower Cost
            </h2>
            <p className="text-sm text-zinc-600 mt-1.5 max-w-2xl leading-relaxed">
              Transparent, all-inclusive medical packages including personal airport concierge, English & multilingual medical interpreters, luxury hotel accommodation, and e-Medical Visa support.
            </p>
          </div>

          {/* Live Currency Selector */}
          <div className="bg-zinc-50 border border-zinc-200 p-3.5 rounded-2xl shrink-0 flex flex-col gap-2">
            <span className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider flex items-center gap-1">
              <DollarSign className="w-3.5 h-3.5 text-zinc-950" /> Choose Currency:
            </span>
            <div className="grid grid-cols-5 gap-1.5 bg-zinc-200/70 p-1 rounded-xl border border-zinc-200">
              {(['USD', 'EUR', 'GBP', 'AED', 'INR'] as CurrencyCode[]).map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => setSelectedCurrency(curr)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer min-h-[36px] ${
                    selectedCurrency === curr
                      ? 'bg-zinc-950 text-white shadow-xs'
                      : 'text-zinc-700 hover:text-zinc-950 hover:bg-white'
                  }`}
                >
                  {curr}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Grid: All-Inclusive Packages (Left 7 cols) + Visa & Concierge Guide (Right 5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Accredited All-Inclusive Packages */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-zinc-800 uppercase tracking-wider flex items-center gap-2">
              <Building2 className="w-4 h-4 text-zinc-950" />
              All-Inclusive Treatment Packages:
            </h3>
            <span className="text-xs text-zinc-500">Zero hidden fees</span>
          </div>

          <div className="space-y-3.5">
            {packages.map((pkg) => (
              <div
                key={pkg.package_id}
                className="p-5 rounded-2xl bg-white border border-zinc-200 hover:border-zinc-950 hover:shadow-md transition shadow-2xs space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold text-zinc-600 uppercase tracking-wide">
                      {pkg.category || pkg.treatment_category} · {pkg.city}, India
                    </span>
                    <h4 className="text-base font-bold text-zinc-950 mt-0.5">
                      {pkg.title || pkg.procedure_name}
                    </h4>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {pkg.featured_hospital_name || pkg.provider_name}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-xs text-zinc-500 block">All-Inclusive Cost:</span>
                    <span className="text-xl font-black text-zinc-950">
                      {convertCost(pkg.price_usd ?? pkg.cost_usd ?? 0)}
                    </span>
                    <span className="text-[10px] text-emerald-700 block font-semibold">
                      Save ~{pkg.savings_percentage ?? pkg.savings_vs_us_percent ?? 70}% vs US/UK
                    </span>
                  </div>
                </div>

                {/* Inclusions Chips */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-zinc-100">
                  <span className="text-xs text-zinc-700 flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    Airport Pick & Drop
                  </span>
                  <span className="text-xs text-zinc-700 flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    {pkg.duration_days} Days Stay Included
                  </span>
                  <span className="text-xs text-zinc-700 flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    Medical Interpreter
                  </span>
                  <span className="text-xs text-zinc-700 flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    e-Medical Visa Letter
                  </span>
                  <span className="text-xs text-zinc-700 flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    Post-Discharge Teleconsult
                  </span>
                  <span className="text-xs text-zinc-700 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-zinc-900 shrink-0" />
                    JCI / NABH Care
                  </span>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      alert(`Initiated complimentary package inquiry for ${pkg.title || pkg.procedure_name}. An international patient coordinator will contact you via WhatsApp/Email.`);
                    }}
                    className="min-h-[44px] px-4 py-2.5 bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-bold rounded-xl transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Request Full Quote & Medical Opinion</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: e-Medical Visa & Concierge Wizard (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-3xl bg-white border border-zinc-200 p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h4 className="text-sm font-bold text-zinc-950 flex items-center gap-2">
                <FileText className="w-4 h-4 text-zinc-900" />
                Indian e-Medical Visa Assistance
              </h4>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                Fast 72-Hour Visa
              </span>
            </div>

            {/* Nationality Selector */}
            <div className="space-y-1.5">
              <label className="text-xs text-zinc-600 font-medium">Your Country of Citizenship:</label>
              <select
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                className="w-full bg-zinc-50 text-zinc-950 text-xs font-medium rounded-xl border border-zinc-300 px-3 py-2.5 min-h-[44px] outline-none focus:bg-white focus:ring-2 focus:ring-zinc-950/15 focus:border-zinc-950"
              >
                <option value="US">United States of America (USA)</option>
                <option value="GB">United Kingdom (UK)</option>
                <option value="AE">United Arab Emirates (UAE)</option>
                <option value="BD">Bangladesh (বাংলাদেশ)</option>
                <option value="OM">Oman</option>
                <option value="KE">Kenya</option>
                <option value="NG">Nigeria</option>
              </select>
            </div>

            {visaGuide && (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-zinc-50 p-2.5 rounded-xl border border-zinc-200">
                    <span className="text-[10px] text-zinc-500 block font-semibold">Visa Validity:</span>
                    <span className="text-xs font-bold text-zinc-950">{visaGuide.validity}</span>
                  </div>
                  <div className="bg-zinc-50 p-2.5 rounded-xl border border-zinc-200">
                    <span className="text-[10px] text-zinc-500 block font-semibold">Attendants Allowed:</span>
                    <span className="text-xs font-bold text-zinc-950">Up to {visaGuide.attendants_allowed} Attendants</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-zinc-600 uppercase tracking-wide">
                    Required Checklist:
                  </span>
                  <ul className="space-y-1 text-xs text-zinc-700">
                    {visaGuide.required_documents.map((doc: string, idx: number) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{doc}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-200 text-xs text-zinc-800">
                  {visaGuide.concierge_support}
                </div>
              </div>
            )}
          </div>

          {/* International Concierge Services Box */}
          <div className="rounded-3xl bg-zinc-950 text-white border border-zinc-900 p-5 shadow-sm space-y-3">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <HeartHandshake className="w-4 h-4 text-emerald-400" />
              Full VIP Concierge Journey
            </h4>
            <ul className="space-y-2 text-xs text-zinc-300">
              <li className="flex items-center gap-2">
                <Plane className="w-3.5 h-3.5 text-white shrink-0" />
                <span>Direct airport tarmac reception & private transfer</span>
              </li>
              <li className="flex items-center gap-2">
                <Building2 className="w-3.5 h-3.5 text-white shrink-0" />
                <span>Direct admission to private executive patient suites</span>
              </li>
              <li className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-white shrink-0" />
                <span>Priority specialist consultation within 24 hours of landing</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
