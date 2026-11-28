import { useState } from 'react';
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import {
  Building2,
  LayoutDashboard,
  Inbox,
  FileSpreadsheet,
  CalendarCheck,
  ShieldCheck,
  ChevronDown,
  Menu,
  X,
  ExternalLink,
  Lock,
} from 'lucide-react';
import { ProviderContextProvider, useProviderContext } from './ProviderContext';

function ProviderLayoutInner() {
  const {
    activeHospital,
    hospitals,
    setActiveHospital,
    unreadLeadsCount,
  } = useProviderContext();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hospitalDropdownOpen, setHospitalDropdownOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    {
      to: '/medivoyage/provider/dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      to: '/medivoyage/provider/leads',
      label: 'Lead Inbox',
      icon: Inbox,
      badge: unreadLeadsCount > 0 ? unreadLeadsCount : null,
      badgeColor: 'bg-emerald-500 text-white',
    },
    {
      to: '/medivoyage/provider/quotes',
      label: 'Quote Builder',
      icon: FileSpreadsheet,
      badge: null,
    },
    {
      to: '/medivoyage/provider/appointments',
      label: 'Appointments',
      icon: CalendarCheck,
      badge: 'Live',
      badgeColor: 'bg-emerald-600 text-white',
    },
  ];

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col text-zinc-900">
      {/* Top Banner: Clinical Compliance & Zero-PHI Guardrail */}
      <div className="bg-zinc-950 text-zinc-200 text-xs px-4 py-2.5 flex flex-wrap items-center justify-between border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span className="font-semibold text-white">MediVoyage Provider Portal</span>
          <span className="text-zinc-600">|</span>
          <span className="text-zinc-300 hidden sm:inline">
            JCI / NABH Accredited Hospital Gateway
          </span>
          <span className="bg-emerald-950 text-emerald-300 border border-emerald-800/80 rounded px-1.5 py-0.5 text-[10px] font-mono flex items-center gap-1">
            <Lock className="w-2.5 h-2.5" /> OPAQUE ID COMPLIANT · ZERO PHI
          </span>
        </div>
        <div className="flex items-center gap-3 text-zinc-400">
          <span className="hidden md:inline text-[11px]">
            Active Liaison: <strong className="text-white">{activeHospital.coordinatorName}</strong>
          </span>
          <Link
            to="/medivoyage"
            className="text-white hover:text-zinc-300 flex items-center gap-1 transition-colors text-[11px] font-semibold"
          >
            Public Portal <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {/* Main Container */}
      <div className="flex-1 flex flex-col md:flex-row">
        {/* Left Sidebar */}
        <aside className="w-full md:w-64 lg:w-72 bg-white border-r border-zinc-200 flex flex-col shrink-0">
          {/* Hospital Switcher Section */}
          <div className="p-4 border-b border-zinc-200 relative">
            <label className="block text-[11px] font-semibold text-zinc-500 uppercase tracking-wider mb-1.5">
              Active Hospital
            </label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setHospitalDropdownOpen(!hospitalDropdownOpen)}
                className="w-full min-h-[48px] bg-zinc-50 hover:bg-zinc-100 border border-zinc-300 rounded-xl p-2.5 flex items-center justify-between text-left transition-colors focus:outline-none focus:ring-2 focus:ring-zinc-950"
                aria-expanded={hospitalDropdownOpen}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <div className="w-8 h-8 rounded-lg bg-zinc-950 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div className="truncate">
                    <div className="font-semibold text-zinc-950 text-xs sm:text-sm truncate">
                      {activeHospital.name}
                    </div>
                    <div className="text-[11px] text-zinc-500 truncate">
                      {activeHospital.city}, {activeHospital.country}
                    </div>
                  </div>
                </div>
                <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0 ml-1" />
              </button>

              {/* Hospital Switcher Dropdown */}
              {hospitalDropdownOpen && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-zinc-200 rounded-xl shadow-xl z-50 py-1 max-h-60 overflow-y-auto">
                  {hospitals.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => {
                        setActiveHospital(h);
                        setHospitalDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-xs flex flex-col gap-0.5 hover:bg-zinc-50 transition-colors ${
                        h.id === activeHospital.id ? 'bg-zinc-100 border-l-4 border-zinc-950 font-semibold' : ''
                      }`}
                    >
                      <span className="text-zinc-950 font-medium">{h.name}</span>
                      <span className="text-[11px] text-zinc-500">{h.city}, {h.country}</span>
                      <div className="flex gap-1 flex-wrap mt-0.5">
                        {h.accreditations.map((acc, idx) => (
                          <span
                            key={idx}
                            className="bg-zinc-100 text-zinc-700 text-[9px] px-1.5 py-0.2 rounded"
                          >
                            {acc}
                          </span>
                        ))}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Accreditations tags */}
            <div className="mt-2.5 flex flex-wrap gap-1">
              {activeHospital.accreditations.map((acc, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200"
                >
                  ✓ {acc}
                </span>
              ))}
            </div>
          </div>

          {/* Mobile menu toggle button */}
          <div className="md:hidden p-3 border-b border-zinc-200 flex justify-between items-center bg-zinc-50">
            <span className="text-xs font-semibold text-zinc-700">Provider Console Menu</span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-zinc-700 hover:bg-zinc-200 min-h-[48px] min-w-[48px] flex items-center justify-center"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          {/* Navigation Links */}
          <nav
            className={`${
              mobileMenuOpen ? 'block' : 'hidden'
            } md:block flex-1 p-3 space-y-1 overflow-y-auto`}
            aria-label="Provider portal navigation"
          >
            <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider px-3 py-1">
              Hospital Operations
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                location.pathname === item.to ||
                (item.to === '/medivoyage/provider/dashboard' &&
                  (location.pathname === '/medivoyage/provider' ||
                    location.pathname === '/medivoyage/provider/'));

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium min-h-[48px] transition-colors ${
                    isActive
                      ? 'bg-zinc-950 text-white font-semibold shadow-xs'
                      : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-zinc-500'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                        isActive
                          ? 'bg-white text-zinc-950'
                          : item.badgeColor || 'bg-zinc-200 text-zinc-700'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}

            <div className="pt-4 mt-4 border-t border-zinc-200">
              <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider px-3 py-1">
                Kiosk & Patient Systems
              </div>
              <Link
                to="/hospital-portal"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 min-h-[48px]"
              >
                <Building2 className="w-4 h-4 text-zinc-400" />
                <span>Provider Desk Gateway</span>
              </Link>
              <Link
                to="/patient/dashboard"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 min-h-[48px]"
              >
                <ExternalLink className="w-4 h-4 text-zinc-400" />
                <span>Patient Portal View</span>
              </Link>
              <Link
                to="/kiosk"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 min-h-[48px]"
              >
                <ExternalLink className="w-4 h-4 text-zinc-400" />
                <span>Local Intake Kiosk</span>
              </Link>
            </div>
          </nav>

          {/* Coordinator Footer Card */}
          <div className="p-3.5 border-t border-zinc-200 bg-zinc-50 text-xs">
            <div className="text-[11px] font-semibold text-zinc-800">Coordinator On Duty</div>
            <div className="text-zinc-500 text-[11px] truncate">{activeHospital.coordinatorEmail}</div>
            <div className="mt-1 text-[10px] text-zinc-400">Response SLA: &lt; 4 hours</div>
          </div>
        </aside>

        {/* Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function ProviderLayout() {
  return (
    <ProviderContextProvider>
      <ProviderLayoutInner />
    </ProviderContextProvider>
  );
}
