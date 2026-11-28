import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Building2,
  ShieldCheck,
  Award,
  ArrowRight,
  Lock,
  Inbox,
  FileSpreadsheet,
  CalendarCheck,
  LayoutDashboard,
  CheckCircle2,
  Sparkles,
  Stethoscope,
  Globe,
  Clock,
  AlertCircle,
} from 'lucide-react';
import {
  loginProviderApiProviderLoginPost,
  registerProviderApiProviderRegisterPost,
} from '../../../client';
import { PROVIDER_HOSPITALS, PROVIDER_STATS } from './providerMockData';

export interface HospitalPortalPageProps {
  initialTab?: 'signin' | 'register';
}

type ProviderRole = 'provider_coordinator' | 'provider_doctor' | 'provider_admin';

interface PortalSession {
  hospitalId: string;
  organizationName: string;
  fullName: string;
  email: string;
  role: ProviderRole;
  mode: 'live-api' | 'offline-demo';
}

const PARTNER_NETWORK = [
  ...PROVIDER_HOSPITALS.map((h, index) => ({
    id: h.id,
    name: h.name,
    city: h.city,
    country: h.country,
    accreditations: h.accreditations,
    department: h.department,
    coordinatorName: h.coordinatorName,
    activeLeads: [12, 8, 15][index] ?? 6,
    sla: '3.2 hrs avg',
  })),
  {
    id: 'aig-hyderabad',
    name: 'AIG Hospitals, Gachibowli',
    city: 'Hyderabad',
    country: 'India',
    accreditations: ['NABH Certified', 'JCI Accredited', 'PM-JAY Empanelled'],
    department: 'Surgical Gastroenterology & Liver Transplant Desk',
    coordinatorName: 'Dr. Ananya Rao, Inter-State Corridor Lead',
    activeLeads: 14,
    sla: '2.8 hrs avg',
  },
  {
    id: 'cmc-vellore',
    name: 'Christian Medical College (CMC)',
    city: 'Vellore',
    country: 'India',
    accreditations: ['NABH Certified', 'NABL Labs', 'PM-JAY Empanelled'],
    department: 'Hematology, BMT & Quaternary Referral Desk',
    coordinatorName: 'S. Thomas, Regional Liaison Officer',
    activeLeads: 11,
    sla: '3.5 hrs avg',
  },
  {
    id: 'narayana-bengaluru',
    name: 'Narayana Health City',
    city: 'Bengaluru',
    country: 'India',
    accreditations: ['JCI Accredited', 'NABH Certified', 'PM-JAY Empanelled'],
    department: 'Adult & Pediatric Cardiac Surgery Network',
    coordinatorName: 'Karthik Hegde, Surgical Quote Coordinator',
    activeLeads: 16,
    sla: '2.4 hrs avg',
  },
];

const ACCREDITATION_OPTIONS = [
  { id: 'JCI', label: 'JCI (Joint Commission International)' },
  { id: 'NABH', label: 'NABH (National Accreditation Board)' },
  { id: 'NABL', label: 'NABL (Accredited Diagnostics)' },
  { id: 'PM-JAY', label: 'PM-JAY Inter-State Portability' },
  { id: 'GHA', label: 'GHA (Medical Travel Standards)' },
];

export const HospitalPortalPage: React.FC<HospitalPortalPageProps> = ({
  initialTab = 'signin',
}) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialHospitalParam = searchParams.get('hospital');

  const [tabOverride, setTabOverride] = useState<{
    forInitial: 'signin' | 'register';
    tab: 'signin' | 'register';
  } | null>(null);
  const activeTab = tabOverride?.forInitial === initialTab ? tabOverride.tab : initialTab;
  const setActiveTab = (tab: 'signin' | 'register') => {
    setTabOverride({ forInitial: initialTab, tab });
  };
  const [selectedHospitalId, setSelectedHospitalId] = useState<string>(
    PARTNER_NETWORK.some((h) => h.id === initialHospitalParam) && initialHospitalParam
      ? initialHospitalParam
      : PARTNER_NETWORK[0].id
  );

  // Sign-In Form State
  const [loginEmail, setLoginEmail] = useState('coordinator@apollo-delhi.org');
  const [loginPassword, setLoginPassword] = useState('medivoyage-demo-desk');
  const [loginRole, setLoginRole] = useState<ProviderRole>('provider_coordinator');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [session, setSession] = useState<PortalSession | null>(null);

  // Onboarding / Accreditation Verification Form State
  const [hospitalName, setHospitalName] = useState('');
  const [cityCountry, setCityCountry] = useState('');
  const [liaisonName, setLiaisonName] = useState('');
  const [liaisonEmail, setLiaisonEmail] = useState('');
  const [liaisonPassword, setLiaisonPassword] = useState('partner-desk-2026');
  const [primarySpecialty, setPrimarySpecialty] = useState('Cardiac Sciences & CTVS');
  const [selectedAccreditations, setSelectedAccreditations] = useState<string[]>([
    'NABH',
    'PM-JAY',
  ]);
  const [agreedCompliance, setAgreedCompliance] = useState(false);

  const selectedHospital =
    PARTNER_NETWORK.find((h) => h.id === selectedHospitalId) ?? PARTNER_NETWORK[0];

  const toggleAccreditation = (tag: string) => {
    setSelectedAccreditations((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const launchConsole = (
    target: 'dashboard' | 'leads' | 'quotes' | 'appointments' = 'dashboard',
    hospitalId = selectedHospital.id
  ) => {
    navigate(`/medivoyage/provider/${target}?hospital=${encodeURIComponent(hospitalId)}`);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setIsSubmitting(true);

    try {
      const response = await loginProviderApiProviderLoginPost({
        body: {
          email: loginEmail.trim(),
          password: loginPassword,
          role: loginRole,
        },
      });

      if (response.data) {
        setSession({
          hospitalId: selectedHospital.id,
          organizationName: selectedHospital.name,
          fullName: response.data.full_name || selectedHospital.coordinatorName,
          email: response.data.email,
          role: loginRole,
          mode: 'live-api',
        });
      } else {
        // Explicit invalid-credential test vector returns 401; surface clear error
        const status = response.response?.status;
        if (status === 401 || status === 400 || status === 422) {
          setAuthError('Invalid provider credentials or email format. Please check and retry.');
        } else {
          // Offline / demo fallback when backend is unreachable
          setSession({
            hospitalId: selectedHospital.id,
            organizationName: selectedHospital.name,
            fullName: selectedHospital.coordinatorName,
            email: loginEmail.trim(),
            role: loginRole,
            mode: 'offline-demo',
          });
        }
      }
    } catch {
      setSession({
        hospitalId: selectedHospital.id,
        organizationName: selectedHospital.name,
        fullName: selectedHospital.coordinatorName,
        email: loginEmail.trim(),
        role: loginRole,
        mode: 'offline-demo',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterHospital = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreedCompliance) return;
    setAuthError(null);
    setIsSubmitting(true);

    const orgName = hospitalName.trim() || 'Partner Medical Center';
    const contactName = liaisonName.trim() || 'Hospital Liaison Officer';
    const contactEmail = liaisonEmail.trim();

    try {
      const response = await registerProviderApiProviderRegisterPost({
        body: {
          email: contactEmail,
          password: liaisonPassword,
          full_name: contactName,
          organization_name: orgName,
          role: 'provider_admin',
          specialty: primarySpecialty,
        },
      });

      if (response.data) {
        setSession({
          hospitalId: selectedHospital.id,
          organizationName: response.data.organization_name,
          fullName: response.data.full_name,
          email: response.data.email,
          role: 'provider_admin',
          mode: 'live-api',
        });
      } else {
        const status = response.response?.status;
        if (status === 400 || status === 422) {
          setAuthError('Please check hospital name, liaison email, and password (min 6 chars).');
        } else {
          setSession({
            hospitalId: selectedHospital.id,
            organizationName: orgName,
            fullName: contactName,
            email: contactEmail,
            role: 'provider_admin',
            mode: 'offline-demo',
          });
        }
      }
    } catch {
      setSession({
        hospitalId: selectedHospital.id,
        organizationName: orgName,
        fullName: contactName,
        email: contactEmail,
        role: 'provider_admin',
        mode: 'offline-demo',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-zinc-950 font-sans pb-16">
      {/* White-First + Clinical Blue Accent Hero Header */}
      <section className="border-b border-slate-200 bg-gradient-to-br from-sky-50/70 via-white to-blue-50/40 pt-10 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl space-y-6">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs font-medium text-zinc-500"
          >
            <Link to="/medivoyage" className="hover:text-blue-700 transition">
              MediVoyage Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link to="/hospitals" className="hover:text-blue-700 transition">
              Hospital Directory
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-zinc-950 font-semibold">Hospital &amp; Provider Portal</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-3xl space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0A0D14] text-white ring-1 ring-blue-500/25 px-3 py-1 text-xs font-bold">
                  <Building2 className="w-3.5 h-3.5 text-sky-400" />
                  Hospital &amp; Provider Desk
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 text-xs font-semibold">
                  <Lock className="w-3.5 h-3.5 text-emerald-700" />
                  Zero-PHI Opaque ID Gateway
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-zinc-950 leading-tight">
                Accredited Hospital &amp; Provider Operations Portal
              </h1>

              <p className="text-sm sm:text-base text-zinc-600 leading-relaxed">
                Are you an accredited hospital or surgical center? Review AI-triaged inter-state
                and international patient leads, issue normalized dual-currency quotes, and manage
                pre-travel telehealth consultations under MediKiosk clinical safety guardrails.
              </p>
            </div>

            {/* Direct Operations Console Launch Card (Obsidian Contrast Block) */}
            <div className="rounded-2xl bg-[#0A0D14] text-white border border-slate-800 ring-1 ring-blue-500/20 shadow-lg p-5 min-w-[290px] lg:max-w-sm space-y-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-sky-300 uppercase tracking-wider">
                  Live Provider Desk
                </span>
                <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  {session?.mode === 'live-api' ? 'Live API Verified' : 'Ready (Demo)'}
                </span>
              </div>
              <div className="text-base font-bold text-white truncate">
                {selectedHospital.name}
              </div>
              <div className="text-xs text-zinc-400">
                {selectedHospital.city}, {selectedHospital.country} · {selectedHospital.activeLeads}{' '}
                active leads · SLA {selectedHospital.sla}
              </div>
              <button
                type="button"
                onClick={() => launchConsole('dashboard')}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-white hover:bg-sky-50 text-[#0A0D14] px-5 py-3 text-sm font-bold shadow-sm transition cursor-pointer"
              >
                <LayoutDashboard className="w-4 h-4 text-blue-600" />
                <span>Open Operations Console</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 4 Quick Operational Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            <button
              type="button"
              onClick={() => launchConsole('leads')}
              className="text-left rounded-2xl bg-white border border-zinc-200 border-l-4 border-l-blue-600 p-4 shadow-2xs hover:border-blue-500 hover:shadow-md transition cursor-pointer min-h-[48px]"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
                <span>Inbound Leads</span>
                <Inbox className="w-4 h-4 text-blue-600" />
              </div>
              <div className="mt-1.5 text-2xl font-black text-zinc-950">
                {PROVIDER_STATS.inboundLeadsCount}
              </div>
              <div className="mt-1 text-xs text-blue-700 font-semibold inline-flex items-center gap-1">
                <span>Open Lead Inbox</span>
                <ArrowRight className="w-3 h-3" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => launchConsole('quotes')}
              className="text-left rounded-2xl bg-white border border-zinc-200 border-l-4 border-l-indigo-600 p-4 shadow-2xs hover:border-indigo-500 hover:shadow-md transition cursor-pointer min-h-[48px]"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
                <span>Dual-Currency Quotes</span>
                <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="mt-1.5 text-2xl font-black text-zinc-950">
                {PROVIDER_STATS.pendingQuotesCount} Active
              </div>
              <div className="mt-1 text-xs text-indigo-700 font-semibold inline-flex items-center gap-1">
                <span>Launch Quote Builder</span>
                <ArrowRight className="w-3 h-3" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => launchConsole('appointments')}
              className="text-left rounded-2xl bg-white border border-zinc-200 border-l-4 border-l-emerald-600 p-4 shadow-2xs hover:border-emerald-500 hover:shadow-md transition cursor-pointer min-h-[48px]"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
                <span>Teleconsult Slots</span>
                <CalendarCheck className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="mt-1.5 text-2xl font-black text-zinc-950">
                {PROVIDER_STATS.scheduledConsultationsCount}
              </div>
              <div className="mt-1 text-xs text-emerald-700 font-semibold inline-flex items-center gap-1">
                <span>View Consult Calendar</span>
                <ArrowRight className="w-3 h-3" />
              </div>
            </button>

            <div className="rounded-2xl bg-white border border-zinc-200 border-l-4 border-l-amber-500 p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
                <span>Response SLA</span>
                <Clock className="w-4 h-4 text-amber-600" />
              </div>
              <div className="mt-1.5 text-2xl font-black text-zinc-950">
                {PROVIDER_STATS.avgResponseTimeHours}
              </div>
              <div className="mt-1 text-xs text-zinc-500">
                Conversion: <strong className="text-zinc-950">{PROVIDER_STATS.conversionRate}</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Grid */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 7 Cols: Partner Hospital Selector & Desk Capabilities */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl bg-white border border-zinc-200 shadow-2xs p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-zinc-950">
                  Select Accredited Partner Hospital Desk
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Choose an empanelled domestic or international quaternary center to inspect its
                  queue.
                </p>
              </div>
              <Link
                to="/hospitals"
                className="text-xs font-bold text-blue-700 hover:text-blue-900 hover:underline"
              >
                View Public Directory →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PARTNER_NETWORK.map((hosp) => {
                const isSelected = hosp.id === selectedHospital.id;
                return (
                  <button
                    key={hosp.id}
                    type="button"
                    onClick={() => setSelectedHospitalId(hosp.id)}
                    aria-pressed={isSelected}
                    className={`text-left p-4 rounded-2xl border transition cursor-pointer min-h-[48px] flex flex-col justify-between gap-2.5 focus-visible:ring-2 focus-visible:ring-blue-600/30 ${
                      isSelected
                        ? 'bg-[#0A0D14] border-blue-500/50 ring-2 ring-blue-600/20 text-white shadow-md'
                        : 'bg-zinc-50 border-zinc-200 text-zinc-900 hover:bg-white hover:border-blue-500'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`text-sm font-bold leading-snug ${
                            isSelected ? 'text-white' : 'text-zinc-950'
                          }`}
                        >
                          {hosp.name}
                        </span>
                        {isSelected && (
                          <span className="shrink-0 rounded-full bg-sky-500 text-white px-2 py-0.5 text-[10px] font-bold">
                            Selected
                          </span>
                        )}
                      </div>
                      <p className={`text-xs mt-0.5 ${isSelected ? 'text-zinc-400' : 'text-zinc-500'}`}>
                        {hosp.city}, {hosp.country}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {hosp.accreditations.slice(0, 3).map((acc) => (
                        <span
                          key={acc}
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold border ${
                            isSelected
                              ? 'bg-zinc-900 text-zinc-200 border-zinc-700'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          }`}
                        >
                          ✓ {acc}
                        </span>
                      ))}
                    </div>

                    <div
                      className={`pt-2 border-t flex items-center justify-between text-[11px] ${
                        isSelected
                          ? 'border-zinc-800 text-zinc-300'
                          : 'border-zinc-200/80 text-zinc-600'
                      }`}
                    >
                      <span className={`font-semibold ${isSelected ? 'text-emerald-400' : 'text-emerald-700'}`}>
                        {hosp.activeLeads} Active Leads
                      </span>
                      <span>SLA {hosp.sla}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clinical Governance & Safety Boundaries */}
          <div className="rounded-3xl bg-white border border-zinc-200 shadow-2xs p-6 space-y-4">
            <h3 className="text-base font-bold text-zinc-950 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <span>MediVoyage Provider Governance &amp; Clinical Boundaries</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-2xl bg-sky-50/50 border border-sky-200/80 p-3.5 space-y-1">
                <div className="font-bold text-zinc-950 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-blue-600" />
                  <span>Zero-PHI Opaque IDs</span>
                </div>
                <p className="text-zinc-600 leading-relaxed">
                  Patient names, ABHA IDs, and phone numbers stay masked until explicit consent.
                </p>
              </div>
              <div className="rounded-2xl bg-rose-50/40 border border-rose-200/70 p-3.5 space-y-1">
                <div className="font-bold text-zinc-950 flex items-center gap-1.5">
                  <Stethoscope className="w-3.5 h-3.5 text-rose-600" />
                  <span>Clinical Veto Supremacy</span>
                </div>
                <p className="text-zinc-600 leading-relaxed">
                  Acute NEWS2/CardioVision vetoes automatically halt elective travel quotes.
                </p>
              </div>
              <div className="rounded-2xl bg-emerald-50/45 border border-emerald-200/70 p-3.5 space-y-1">
                <div className="font-bold text-zinc-950 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Transparent Rate Cards</span>
                </div>
                <p className="text-zinc-600 leading-relaxed">
                  Itemized dual-currency INR / USD / EUR quotes with zero broker commission markup.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Partner Sign-In & Accreditation Verification Portal */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-3xl bg-white border border-sky-200/80 shadow-lg overflow-hidden">
            {/* Sleek Obsidian Trust / SLA Summary Strip */}
            <div className="bg-[#0A0D14] text-white px-6 py-4 flex items-center justify-between gap-3 border-b border-slate-800">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                  Partner Desk Authentication
                </div>
                <div className="text-sm font-bold text-white mt-0.5">
                  {selectedHospital.name}
                </div>
              </div>
              <span className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-zinc-900 border border-zinc-700 px-2.5 py-1 text-[11px] font-semibold text-zinc-200">
                <span
                  className={`h-2 w-2 rounded-full ${
                    session?.mode === 'live-api' ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                {session
                  ? session.mode === 'live-api'
                    ? 'Live API'
                    : 'Offline Demo'
                  : 'API + Demo Ready'}
              </span>
            </div>

            <div className="p-6 space-y-5">
              {/* Mode Switcher Tabs */}
              <div
                role="tablist"
                aria-label="Hospital portal access mode"
                className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-sky-50/70 border border-sky-200/80"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'signin'}
                  onClick={() => {
                    setActiveTab('signin');
                    setAuthError(null);
                  }}
                  className={`min-h-[48px] rounded-xl px-3 py-2 text-xs sm:text-sm font-bold transition cursor-pointer ${
                    activeTab === 'signin'
                      ? 'bg-[#0A0D14] text-white shadow-sm ring-1 ring-blue-500/30'
                      : 'text-slate-700 hover:text-[#0A0D14] hover:bg-white'
                  }`}
                >
                  Partner Sign-In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'register'}
                  onClick={() => {
                    setActiveTab('register');
                    setAuthError(null);
                  }}
                  className={`min-h-[48px] rounded-xl px-3 py-2 text-xs sm:text-sm font-bold transition cursor-pointer ${
                    activeTab === 'register'
                      ? 'bg-[#0A0D14] text-white shadow-sm ring-1 ring-blue-500/30'
                      : 'text-slate-700 hover:text-[#0A0D14] hover:bg-white'
                  }`}
                >
                  Verify &amp; Join Network
                </button>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              {session ? (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-2">
                    <div className="flex items-center gap-2 text-emerald-950 font-bold text-sm">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      <span>Provider Desk Session Ready</span>
                    </div>
                    <p className="text-xs text-emerald-900 leading-relaxed">
                      Signed in for <strong>{session.organizationName}</strong> ({session.role}) ·{' '}
                      {session.mode === 'live-api'
                        ? 'Verified via /api/provider'
                        : 'Local offline demo mode'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5">
                    <button
                      type="button"
                      onClick={() => launchConsole('dashboard', session.hospitalId)}
                      className="w-full min-h-[48px] rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-bold px-4 py-2.5 flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                      <span>Enter Hospital Operations Console</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => launchConsole('leads', session.hospitalId)}
                        className="min-h-[48px] rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-white hover:border-zinc-950 text-zinc-900 text-xs font-semibold px-2 py-2 transition cursor-pointer"
                      >
                        Lead Inbox
                      </button>
                      <button
                        type="button"
                        onClick={() => launchConsole('quotes', session.hospitalId)}
                        className="min-h-[48px] rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-white hover:border-zinc-950 text-zinc-900 text-xs font-semibold px-2 py-2 transition cursor-pointer"
                      >
                        Quote Builder
                      </button>
                      <button
                        type="button"
                        onClick={() => launchConsole('appointments', session.hospitalId)}
                        className="min-h-[48px] rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-white hover:border-zinc-950 text-zinc-900 text-xs font-semibold px-2 py-2 transition cursor-pointer"
                      >
                        Consults
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSession(null)}
                    className="w-full min-h-[48px] text-xs font-semibold text-zinc-500 hover:text-zinc-950 transition cursor-pointer"
                  >
                    Switch hospital account
                  </button>
                </div>
              ) : activeTab === 'signin' ? (
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div>
                    <label
                      htmlFor="provider-email"
                      className="block text-xs font-semibold text-zinc-800 mb-1"
                    >
                      Hospital Coordinator Email
                    </label>
                    <input
                      id="provider-email"
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="w-full min-h-[48px] rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-950 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 outline-none"
                      placeholder="coordinator@hospital.org"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="provider-password"
                      className="block text-xs font-semibold text-zinc-800 mb-1"
                    >
                      Access Passcode (Demo)
                    </label>
                    <input
                      id="provider-password"
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="w-full min-h-[48px] rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-950 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="provider-role"
                      className="block text-xs font-semibold text-zinc-800 mb-1"
                    >
                      Operational Role
                    </label>
                    <select
                      id="provider-role"
                      value={loginRole}
                      onChange={(e) => setLoginRole(e.target.value as ProviderRole)}
                      className="w-full min-h-[48px] rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm font-medium text-zinc-950 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 outline-none"
                    >
                      <option value="provider_coordinator">International / Inter-State Coordinator</option>
                      <option value="provider_doctor">Attending Specialist / Surgeon</option>
                      <option value="provider_admin">Hospital Medical Director / Admin</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full min-h-[48px] rounded-xl bg-[#0A0D14] hover:bg-blue-950 disabled:opacity-60 text-white text-sm font-bold px-5 py-3 flex items-center justify-center gap-2 shadow-sm ring-1 ring-blue-500/20 transition cursor-pointer"
                  >
                    <span>{isSubmitting ? 'Signing In...' : 'Sign In & Open Desk'}</span>
                    <ArrowRight className="w-4 h-4 text-sky-300" />
                  </button>

                  <p className="text-[11px] text-zinc-500 text-center">
                    Synthetic demo environment · Pre-filled credentials allow immediate evaluation.
                  </p>
                </form>
              ) : (
                <form onSubmit={handleRegisterHospital} className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="reg-hospital-name"
                      className="block text-xs font-semibold text-zinc-800 mb-1"
                    >
                      Hospital / Institution Name *
                    </label>
                    <input
                      id="reg-hospital-name"
                      type="text"
                      required
                      value={hospitalName}
                      onChange={(e) => setHospitalName(e.target.value)}
                      placeholder="e.g. AIG Hospitals Gachibowli"
                      className="w-full min-h-[48px] rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-950 focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/15 outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="reg-city-country"
                        className="block text-xs font-semibold text-zinc-800 mb-1"
                      >
                        City &amp; State / Country *
                      </label>
                      <input
                        id="reg-city-country"
                        type="text"
                        required
                        value={cityCountry}
                        onChange={(e) => setCityCountry(e.target.value)}
                        placeholder="Hyderabad, India"
                        className="w-full min-h-[48px] rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-950 focus:border-zinc-950 outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="reg-liaison-name"
                        className="block text-xs font-semibold text-zinc-800 mb-1"
                      >
                        Liaison Officer *
                      </label>
                      <input
                        id="reg-liaison-name"
                        type="text"
                        required
                        value={liaisonName}
                        onChange={(e) => setLiaisonName(e.target.value)}
                        placeholder="Dr. Ananya Rao"
                        className="w-full min-h-[48px] rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-950 focus:border-zinc-950 outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="reg-email"
                        className="block text-xs font-semibold text-zinc-800 mb-1"
                      >
                        Official Desk Email *
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        required
                        value={liaisonEmail}
                        onChange={(e) => setLiaisonEmail(e.target.value)}
                        placeholder="desk@hospital.org"
                        className="w-full min-h-[48px] rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-950 focus:border-zinc-950 outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="reg-password"
                        className="block text-xs font-semibold text-zinc-800 mb-1"
                      >
                        Desk Password *
                      </label>
                      <input
                        id="reg-password"
                        type="password"
                        required
                        minLength={6}
                        value={liaisonPassword}
                        onChange={(e) => setLiaisonPassword(e.target.value)}
                        className="w-full min-h-[48px] rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-950 focus:border-zinc-950 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-specialty"
                      className="block text-xs font-semibold text-zinc-800 mb-1"
                    >
                      Primary Clinical Specialty *
                    </label>
                    <select
                      id="reg-specialty"
                      value={primarySpecialty}
                      onChange={(e) => setPrimarySpecialty(e.target.value)}
                      className="w-full min-h-[48px] rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-950 focus:border-zinc-950 outline-none"
                    >
                      <option value="Cardiac Sciences & CTVS">Cardiac Sciences &amp; CTVS</option>
                      <option value="Surgical Gastroenterology & Liver">
                        Surgical Gastroenterology &amp; Liver
                      </option>
                      <option value="Oncology & Bone Marrow Transplant">
                        Oncology &amp; Bone Marrow Transplant
                      </option>
                      <option value="Robotic Orthopedics & Spine">
                        Robotic Orthopedics &amp; Spine
                      </option>
                    </select>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-zinc-800 mb-1.5">
                      Active Accreditations
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {ACCREDITATION_OPTIONS.map((item) => {
                        const active = selectedAccreditations.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => toggleAccreditation(item.id)}
                            aria-pressed={active}
                            className={`min-h-[44px] rounded-lg border px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                              active
                                ? 'bg-[#0A0D14] border-blue-500/50 text-white'
                                : 'bg-white border-zinc-200 text-zinc-700 hover:border-blue-400 hover:bg-sky-50/50'
                            }`}
                          >
                            {active ? '✓ ' : '+ '}
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      required
                      checked={agreedCompliance}
                      onChange={(e) => setAgreedCompliance(e.target.checked)}
                      className="mt-1 h-4 w-4 rounded border-zinc-300 text-blue-600 accent-blue-600"
                    />
                    <span className="text-[11px] text-zinc-600 leading-snug">
                      I certify compliance with MediVoyage Zero-PHI protocols, transparent itemized
                      rate cards, and clinical veto safety overrides.
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={!agreedCompliance || isSubmitting}
                    className="w-full min-h-[48px] rounded-xl bg-[#0A0D14] hover:bg-blue-950 disabled:opacity-50 text-white text-sm font-bold px-5 py-3 flex items-center justify-center gap-2 shadow-sm ring-1 ring-blue-500/20 transition cursor-pointer"
                  >
                    <Award className="w-4 h-4 text-sky-300" />
                    <span>
                      {isSubmitting ? 'Verifying...' : 'Verify Accreditation & Open Portal'}
                    </span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
