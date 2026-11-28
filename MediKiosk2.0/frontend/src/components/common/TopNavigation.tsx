import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Building2,
  ChevronDown,
  Globe,
  Heart,
  Menu,
  Sparkles,
  Stethoscope,
  User,
  Users,
  X,
} from 'lucide-react';

export interface TopNavigationProps {
  onOpenAssistant: () => void;
}

export const TopNavigation: React.FC<TopNavigationProps> = ({ onOpenAssistant }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isMediVoyageOpen, setIsMediVoyageOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsMediVoyageOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsMediVoyageOpen(false);
  }, [location.pathname, location.search]);

  const isMediVoyageActive =
    location.pathname.startsWith('/medivoyage') ||
    location.pathname.startsWith('/patient') ||
    location.pathname.startsWith('/provider') ||
    location.pathname.startsWith('/treatments') ||
    location.pathname.startsWith('/destinations') ||
    location.pathname.startsWith('/hospitals');

  return (
    <header className="sticky top-0 z-50 w-full bg-[#07192b]/95 backdrop-blur-md border-b border-sky-900/40 shadow-lg">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-18 gap-3">
          {/* Brand Logo */}
          <Link
            to="/"
            className="flex items-center gap-2.5 shrink-0 group focus:outline-none"
            aria-label="MediKiosk & MediVoyage Home"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-sky-600 to-cyan-400 p-0.5 shadow-md shadow-sky-500/20 group-hover:scale-105 transition">
              <div className="w-full h-full bg-[#07192b] rounded-[10px] flex items-center justify-center">
                <span className="w-3.5 h-3.5 rounded-full bg-cyan-400 animate-pulse" />
              </div>
            </div>
            <div>
              <span className="block text-base sm:text-lg font-black tracking-tight text-white leading-tight">
                MediKiosk<span className="text-cyan-400">™</span>
              </span>
              <span className="block text-[9px] font-bold uppercase tracking-widest text-sky-300/80 -mt-0.5">
                Digital Health Navigator
              </span>
            </div>
          </Link>

          {/* Desktop & Tablet Navigation Groups */}
          <nav className="hidden md:flex items-center gap-2 text-xs font-semibold" aria-label="Desktop Navigation">
            {/* GROUP 1: CLINICAL KIOSK & TRIAGE */}
            <div className="flex items-center bg-slate-900/80 border border-slate-700/60 rounded-2xl p-1 gap-1 shadow-inner">
              <NavLink
                to="/kiosk"
                className={({ isActive }) =>
                  `min-h-[38px] px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-sky-600 text-white font-bold shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                  }`
                }
              >
                <User className="w-3.5 h-3.5 text-sky-400" />
                <span>Patient Kiosk</span>
              </NavLink>

              <NavLink
                to="/queue"
                className={({ isActive }) =>
                  `min-h-[38px] px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${
                    isActive || location.pathname === '/clinician'
                      ? 'bg-sky-600 text-white font-bold shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                  }`
                }
              >
                <Stethoscope className="w-3.5 h-3.5 text-emerald-400" />
                <span>Clinician Console</span>
              </NavLink>

              <NavLink
                to="/community"
                className={({ isActive }) =>
                  `min-h-[38px] px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-teal-600 text-white font-bold shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                  }`
                }
              >
                <Building2 className="w-3.5 h-3.5 text-teal-400" />
                <span>Hospital Insights</span>
              </NavLink>

              <NavLink
                to="/campaign"
                className={({ isActive }) =>
                  `min-h-[38px] px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-sky-600 text-white font-bold shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                  }`
                }
              >
                <Users className="w-3.5 h-3.5 text-amber-400" />
                <span>Campaigns</span>
                <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1.5 py-0.2 rounded-full border border-amber-500/30">
                  अभियान
                </span>
              </NavLink>

              <NavLink
                to="/community"
                className={({ isActive }) =>
                  `min-h-[38px] px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-emerald-600 text-white font-bold shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                  }`
                }
              >
                <Building2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Community Hub</span>
              </NavLink>
            </div>

            {/* GROUP 2: MEDIVOYAGE SURGICAL & TRAVEL CORRIDORS */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setIsMediVoyageOpen((prev) => !prev)}
                className={`min-h-[42px] px-3.5 py-1.5 rounded-2xl border transition flex items-center gap-2 cursor-pointer shadow-sm ${
                  isMediVoyageActive
                    ? 'bg-emerald-950/80 border-emerald-500 text-emerald-200 font-bold ring-1 ring-emerald-500/50'
                    : 'bg-slate-900/80 border-slate-700/60 text-slate-200 hover:text-white hover:bg-slate-800/80'
                }`}
                aria-expanded={isMediVoyageOpen}
                aria-haspopup="true"
              >
                <Globe className="w-4 h-4 text-emerald-400" />
                <span>MediVoyage Corridors</span>
                <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.2 rounded-full border border-emerald-500/30">
                  Global & Domestic
                </span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isMediVoyageOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* MediVoyage Grouped Dropdown Popover */}
              {isMediVoyageOpen && (
                <div className="absolute left-0 mt-2 w-72 bg-[#0c1f33] border border-slate-700/80 rounded-2xl shadow-2xl p-2.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-800 mb-1">
                    Select Medical Travel Gateway
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      navigate('/medivoyage?tab=domestic');
                      setIsMediVoyageOpen(false);
                    }}
                    className="w-full p-2.5 rounded-xl hover:bg-slate-800/90 text-left transition flex items-start gap-2.5 cursor-pointer group"
                  >
                    <span className="text-base p-1.5 bg-sky-950 text-sky-400 rounded-lg border border-sky-800 group-hover:scale-105 transition">
                      🇮🇳
                    </span>
                    <div>
                      <div className="text-xs font-bold text-white group-hover:text-sky-300">
                        Within India (Inter-State)
                      </div>
                      <div className="text-[10px] text-slate-400 leading-tight mt-0.5">
                        WB/Assam to Hyderabad, Vellore, Chennai, Delhi hubs
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      navigate('/medivoyage?tab=inbound');
                      setIsMediVoyageOpen(false);
                    }}
                    className="w-full p-2.5 rounded-xl hover:bg-slate-800/90 text-left transition flex items-start gap-2.5 cursor-pointer group"
                  >
                    <span className="text-base p-1.5 bg-emerald-950 text-emerald-400 rounded-lg border border-emerald-800 group-hover:scale-105 transition">
                      🌍
                    </span>
                    <div>
                      <div className="text-xs font-bold text-white group-hover:text-emerald-300">
                        Care in India (Inbound)
                      </div>
                      <div className="text-[10px] text-slate-400 leading-tight mt-0.5">
                        Foreign medical tourism, 70-80% savings & e-Visa
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      navigate('/medivoyage?tab=outbound');
                      setIsMediVoyageOpen(false);
                    }}
                    className="w-full p-2.5 rounded-xl hover:bg-slate-800/90 text-left transition flex items-start gap-2.5 cursor-pointer group"
                  >
                    <span className="text-base p-1.5 bg-purple-950 text-purple-400 rounded-lg border border-purple-800 group-hover:scale-105 transition">
                      ✈️
                    </span>
                    <div>
                      <div className="text-xs font-bold text-white group-hover:text-purple-300">
                        Advanced Care Abroad
                      </div>
                      <div className="text-[10px] text-slate-400 leading-tight mt-0.5">
                        Proton therapy, CAR-T, rare clinical trials
                      </div>
                    </div>
                  </button>

                  <div className="border-t border-slate-800/80 my-1" />

                  <button
                    type="button"
                    onClick={() => {
                      navigate('/medivoyage/provider');
                      setIsMediVoyageOpen(false);
                    }}
                    className="w-full p-2 rounded-xl hover:bg-slate-800/90 text-left transition flex items-center justify-between text-xs text-sky-300 font-semibold cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Building2 className="w-3.5 h-3.5 text-sky-400" />
                      Hospital / Provider Desk
                    </span>
                    <span className="text-[10px] bg-sky-950 px-2 py-0.5 rounded text-sky-400 border border-sky-800">
                      Portal
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* GROUP 3: DIAGNOSTICS & SIMULATORS */}
            <div className="flex items-center bg-slate-900/80 border border-slate-700/60 rounded-2xl p-1 gap-1 shadow-inner">
              <NavLink
                to="/multidisease"
                className={({ isActive }) =>
                  `min-h-[38px] px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-sky-600 text-white font-bold shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                  }`
                }
              >
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
                <span>Multi-Disease</span>
              </NavLink>

              <NavLink
                to="/heart-viewer"
                className={({ isActive }) =>
                  `min-h-[38px] px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-sky-600 text-white font-bold shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                  }`
                }
              >
                <Heart className="w-3.5 h-3.5 text-rose-400" />
                <span>3D Heart</span>
              </NavLink>
            </div>
          </nav>

          {/* Right Action Cluster: Status Badge & AI Assistant */}
          <div className="flex items-center gap-2">
            {/* Status Pill (Compact) */}
            <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/80 border border-slate-700/80 text-[10px] font-bold text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Offline-Ready</span>
            </div>

            {/* AyushSathi AI Assistant Button */}
            <button
              type="button"
              onClick={onOpenAssistant}
              className="min-h-[42px] px-3.5 py-1.5 rounded-2xl bg-gradient-to-r from-blue-700 to-indigo-600 hover:from-blue-600 hover:to-indigo-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-md shadow-blue-900/30 cursor-pointer active:scale-95"
              aria-label="Open AyushSathi AI Assistant"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-spin" style={{ animationDuration: '6s' }} />
              <span className="hidden sm:inline">AyushSathi AI</span>
              <span className="sm:hidden">AI</span>
            </button>

            {/* Mobile Hamburger Toggle Button */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              className="md:hidden min-h-[42px] min-w-[42px] p-2 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-200 hover:text-white hover:bg-slate-800 transition flex items-center justify-center cursor-pointer"
              aria-label={isMobileMenuOpen ? 'Close Navigation Menu' : 'Open Navigation Menu'}
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? <X className="w-5 h-5 text-rose-400" /> : <Menu className="w-5 h-5 text-sky-400" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer / Panel */}
        {isMobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-slate-800 space-y-4 animate-in fade-in duration-150">
            {/* Section: Clinical Hub */}
            <div className="space-y-1">
              <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-2">
                🏥 Clinical Portals
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/kiosk"
                  className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-white flex items-center gap-2"
                >
                  <User className="w-4 h-4 text-sky-400" />
                  <span>Patient Kiosk</span>
                </Link>
                <Link
                  to="/queue"
                  className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-white flex items-center gap-2"
                >
                  <Stethoscope className="w-4 h-4 text-emerald-400" />
                  <span>Clinician Console</span>
                </Link>
                <Link
                  to="/campaign"
                  className="col-span-2 p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-white flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-amber-400" />
                    <span>Community Campaigns</span>
                  </span>
                  <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-500/30">
                    अभियान
                  </span>
                </Link>
                <Link
                  to="/community"
                  className="col-span-2 p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-white flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-emerald-400" />
                    <span>Community Hospital Hub</span>
                  </span>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30">
                    Bengal Corridor
                  </span>
                </Link>
              </div>
            </div>

            {/* Section: MediVoyage Travel */}
            <div className="space-y-1">
              <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-2">
                🌐 MediVoyage Care Corridors
              </div>
              <div className="space-y-1.5">
                <Link
                  to="/medivoyage?tab=domestic"
                  className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-white flex items-center gap-2.5"
                >
                  <span className="text-base">🇮🇳</span>
                  <div>
                    <div>Within India (Inter-State)</div>
                    <div className="text-[10px] font-normal text-slate-400">WB/Assam to South/North Medical Hubs</div>
                  </div>
                </Link>
                <Link
                  to="/medivoyage?tab=inbound"
                  className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-white flex items-center gap-2.5"
                >
                  <span className="text-base">🌍</span>
                  <div>
                    <div>Care in India (Inbound)</div>
                    <div className="text-[10px] font-normal text-slate-400">Foreign surgery & 70-80% cost savings</div>
                  </div>
                </Link>
                <Link
                  to="/medivoyage?tab=outbound"
                  className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-white flex items-center gap-2.5"
                >
                  <span className="text-base">✈️</span>
                  <div>
                    <div>Specialized Care Abroad</div>
                    <div className="text-[10px] font-normal text-slate-400">Advanced Proton, CAR-T trials</div>
                  </div>
                </Link>
                <Link
                  to="/medivoyage/provider"
                  className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-bold text-sky-400 flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Hospital Provider Desk</span>
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-950 border border-sky-800">Login</span>
                </Link>
              </div>
            </div>

            {/* Section: Diagnostics & 3D */}
            <div className="space-y-1">
              <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-2">
                🔬 Diagnostics & 3D Tools
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/multidisease"
                  className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-white flex items-center gap-2"
                >
                  <Activity className="w-4 h-4 text-cyan-400" />
                  <span>Multi-Disease</span>
                </Link>
                <Link
                  to="/heart-viewer"
                  className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-white flex items-center gap-2"
                >
                  <Heart className="w-4 h-4 text-rose-400" />
                  <span>3D Heart</span>
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
