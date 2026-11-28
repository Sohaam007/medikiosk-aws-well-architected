import { useState } from 'react';
import { Outlet, NavLink, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderHeart,
  FileText,
  Scale,
  CreditCard,
  Video,
  MessageSquare,
  HeartHandshake,
  User,
  ShieldAlert,
  Bell,
  Menu,
  X,
  Compass,
  ArrowRight,
  ShieldCheck,
  Activity,
} from 'lucide-react';
import { usePatient } from './PatientContext';
import { useCurrency, SUPPORTED_CURRENCIES, type CurrencyCode } from '../../../context/CurrencyContext';
import { CASE_20_STAGES } from './patientMockData';

export function PatientLayout() {
  const navigate = useNavigate();
  const {
    profile,
    activeCase,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    clinicalVeto,
    clearClinicalVeto,
  } = usePatient();

  const { currency, setCurrency } = useCurrency();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [currencyDropdownOpen, setCurrencyDropdownOpen] = useState(false);

  const unreadNotifsCount = notifications.filter((n) => !n.read).length;

  const currentStageInfo = CASE_20_STAGES.find((s) => s.status === activeCase.status) ?? CASE_20_STAGES[7];

  const navItems = [
    {
      to: '/medivoyage/patient/dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      to: '/medivoyage/patient/cases/new',
      label: 'New Case Wizard',
      icon: FileText,
      badge: '5-Step',
    },
    {
      to: '/medivoyage/patient/records',
      label: 'Records Vault',
      icon: FolderHeart,
      badge: '5 Files',
    },
    {
      to: '/medivoyage/patient/quotes',
      label: 'Quote Comparison',
      icon: Scale,
      badge: '3 Ready',
    },
    {
      to: '/medivoyage/patient/bookings',
      label: 'Escrow Booking',
      icon: CreditCard,
      badge: 'Protected',
    },
    {
      to: '/medivoyage/patient/consultations',
      label: 'Virtual Consult',
      icon: Video,
      badge: 'Live',
    },
    {
      to: '/medivoyage/patient/messages',
      label: 'Coordinator Messages',
      icon: MessageSquare,
      badge: 'Elena',
    },
    {
      to: '/medivoyage/patient/aftercare',
      label: 'Aftercare & Recovery',
      icon: HeartHandshake,
      badge: 'Daily',
    },
    {
      to: '/medivoyage/patient/profile',
      label: 'Profile & Passport',
      icon: User,
      badge: null,
    },
    {
      to: '/medivoyage/kiosk-bridge',
      label: 'Walk-in Kiosk Bridge',
      icon: Activity,
      badge: 'SEVA',
      special: true,
    },
  ];

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col font-sans text-zinc-900">
      {/* Critical Clinical Veto Banner (Overrides everything if active) */}
      {clinicalVeto?.active && (
        <aside
          role="alert"
          aria-live="assertive"
          className="sticky top-0 z-50 bg-gradient-to-r from-red-700 via-rose-700 to-amber-700 text-white px-4 py-3 shadow-lg"
        >
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-full animate-bounce">
                <ShieldAlert className="h-6 w-6 text-white" />
              </div>
              <div>
                <div className="font-extrabold text-sm sm:text-base flex items-center gap-2">
                  <span>CRITICAL CLINICAL VETO ACTIVE</span>
                  <span className="text-xs bg-white text-red-700 px-2 py-0.5 rounded-full font-bold">
                    EMERGENCY OVERRIDE
                  </span>
                </div>
                <p className="text-xs text-red-100 max-w-3xl mt-0.5">
                  {clinicalVeto.reason} — Elective international travel is halted. Proceed immediately to nearest emergency facility.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to="/medivoyage/kiosk-bridge"
                className="bg-white text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm transition"
              >
                View Triage Protocols
              </Link>
              <button
                type="button"
                onClick={clearClinicalVeto}
                className="text-xs bg-red-900/50 hover:bg-red-900 text-white px-2 py-1.5 rounded-lg transition cursor-pointer"
                title="Dismiss Veto Simulation"
              >
                Reset Veto
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Top Patient Header Bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-zinc-200 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand & Mobile Toggle */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 rounded-lg text-zinc-700 hover:bg-zinc-100 min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link
              to="/medivoyage"
              className="flex items-center gap-2 text-zinc-950 group"
              title="Return to MediVoyage Public Site"
            >
              <div className="h-9 w-9 rounded-xl bg-zinc-950 text-white flex items-center justify-center shadow-2xs">
                <Compass className="h-5 w-5 text-white" />
              </div>
              <div className="hidden sm:block">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-base tracking-tight text-zinc-950">
                    Medi<span className="text-zinc-600">Voyage</span>
                  </span>
                  <span className="bg-zinc-100 text-zinc-900 border border-zinc-200 rounded-full px-2 py-0.5 text-[10px] font-bold">
                    Patient Portal
                  </span>
                </div>
              </div>
            </Link>
          </div>

          {/* Active Case Banner Pill */}
          <div className="hidden md:flex items-center gap-2 bg-zinc-50 border border-zinc-200 rounded-full py-1.5 px-3 max-w-md">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-semibold text-zinc-900 truncate">
              {activeCase.id}: {activeCase.conditionTitle}
            </span>
            <span className="text-[10px] bg-zinc-950 text-white font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
              Stage {currentStageInfo.stepNumber}/20: {currentStageInfo.label}
            </span>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-2">
            {/* Currency Selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setCurrencyDropdownOpen(!currencyDropdownOpen);
                  setNotifDropdownOpen(false);
                }}
                className="flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 min-h-[38px] cursor-pointer"
                aria-label="Currency"
              >
                <span>{SUPPORTED_CURRENCIES[currency].flag}</span>
                <span className="hidden sm:inline">{currency}</span>
              </button>

              {currencyDropdownOpen && (
                <div className="absolute right-0 mt-1.5 w-40 rounded-xl bg-white p-1 shadow-xl border border-zinc-200 z-50">
                  {Object.values(SUPPORTED_CURRENCIES).map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => {
                        setCurrency(c.code as CurrencyCode);
                        setCurrencyDropdownOpen(false);
                      }}
                      className={`w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs cursor-pointer ${
                        currency === c.code
                          ? 'bg-zinc-950 text-white font-bold'
                          : 'text-zinc-700 hover:bg-zinc-100'
                      }`}
                    >
                      <span>{c.flag} {c.code}</span>
                      <span className={`text-[11px] ${currency === c.code ? 'text-zinc-300' : 'text-zinc-400'}`}>{c.symbol}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifDropdownOpen(!notifDropdownOpen);
                  setCurrencyDropdownOpen(false);
                }}
                className="relative p-2 rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-800 hover:bg-zinc-100 min-h-[38px] min-w-[38px] flex items-center justify-center cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifsCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white shadow-xs">
                    {unreadNotifsCount}
                  </span>
                )}
              </button>

              {notifDropdownOpen && (
                <div className="absolute right-0 mt-1.5 w-80 sm:w-96 rounded-2xl bg-white shadow-2xl border border-zinc-200 z-50 p-3">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-zinc-100">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-zinc-950">Case Notifications</span>
                      <span className="text-xs bg-zinc-100 text-zinc-600 rounded-full px-2 py-0.5">
                        {unreadNotifsCount} unread
                      </span>
                    </div>
                    {unreadNotifsCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-xs text-zinc-950 hover:underline font-semibold cursor-pointer"
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>

                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => {
                          markNotificationRead(n.id);
                          if (n.actionUrl) {
                            navigate(n.actionUrl);
                            setNotifDropdownOpen(false);
                          }
                        }}
                        className={`p-2.5 rounded-xl cursor-pointer transition text-left ${
                          n.read ? 'bg-zinc-50 hover:bg-zinc-100' : 'bg-zinc-100 border border-zinc-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className={`text-xs font-bold ${n.read ? 'text-zinc-800' : 'text-zinc-950'}`}>
                            {n.title}
                          </span>
                          <span className="text-[10px] text-zinc-400 whitespace-nowrap">{n.time}</span>
                        </div>
                        <p className="text-xs text-zinc-600 mt-0.5 line-clamp-2">{n.message}</p>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 mt-2 border-t border-zinc-100 text-center">
                    <button
                      type="button"
                      onClick={() => setNotifDropdownOpen(false)}
                      className="text-xs text-zinc-500 hover:text-zinc-900 cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Profile Avatar Badge */}
            <Link
              to="/medivoyage/patient/profile"
              className="flex items-center gap-2 pl-2 border-l border-zinc-200 group"
              title="View & Edit Patient Profile"
            >
              <div className="h-8 w-8 rounded-full bg-zinc-950 text-white font-bold text-xs flex items-center justify-center ring-2 ring-zinc-100 group-hover:ring-zinc-950 transition">
                JV
              </div>
              <div className="hidden lg:block text-left">
                <span className="block text-xs font-bold text-zinc-900 group-hover:text-zinc-950 transition leading-tight">
                  {profile.name}
                </span>
                <span className="block text-[10px] text-zinc-500">
                  {profile.country} · Verified
                </span>
              </div>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container with Sidebar & Content */}
      <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 flex gap-6">
        {/* Desktop Sidebar Navigation */}
        <aside className="hidden lg:block w-64 shrink-0">
          <div className="sticky top-24 bg-white rounded-2xl border border-zinc-200 shadow-2xs p-3 space-y-1">
            <div className="px-3 py-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                Patient Corridor
              </span>
            </div>

            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                      isActive
                        ? item.special
                          ? 'bg-rose-50 text-rose-800 font-bold border border-rose-200 shadow-2xs'
                          : 'bg-zinc-950 text-white font-bold shadow-2xs'
                        : item.special
                        ? 'text-rose-700 hover:bg-rose-50/60'
                        : 'text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className="flex items-center gap-2.5">
                        <Icon className={`h-4 w-4 ${item.special ? 'text-rose-600' : isActive ? 'text-white' : 'text-zinc-500'}`} />
                        <span>{item.label}</span>
                      </div>
                      {item.badge && (
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                            item.special
                              ? 'bg-rose-100 text-rose-700'
                              : isActive
                              ? 'bg-white text-zinc-950'
                              : 'bg-zinc-100 text-zinc-600'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}

            {/* Quick Support Card */}
            <div className="pt-3 mt-3 border-t border-zinc-100">
              <div className="p-3 bg-zinc-950 text-white rounded-xl border border-zinc-900 text-left">
                <div className="flex items-center gap-1.5 text-white font-bold text-xs mb-1">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  <span>JCI Hospital Guarantee</span>
                </div>
                <p className="text-[11px] text-zinc-300 leading-relaxed">
                  All clinical quotes adhere to strict no-surprise-bill price caps and escrow release milestones.
                </p>
                <Link
                  to="/medivoyage/patient/messages"
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-white hover:underline"
                >
                  Message Desk Coordinator <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>
        </aside>

        {/* Mobile Navigation Drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-zinc-950/50 backdrop-blur-xs animate-fade-in"
              onClick={() => setSidebarOpen(false)}
            />
            <div className="relative w-72 max-w-full bg-white h-full shadow-2xl p-4 flex flex-col justify-between z-10 animate-fade-in">
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
                  <div className="flex items-center gap-2">
                    <Compass className="h-5 w-5 text-zinc-950" />
                    <span className="font-extrabold text-zinc-950">Patient Portal</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSidebarOpen(false)}
                    className="p-1 rounded-lg text-zinc-400 hover:bg-zinc-100"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                            isActive
                              ? 'bg-zinc-950 text-white font-bold'
                              : 'text-zinc-700 hover:bg-zinc-100'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <div className="flex items-center gap-2.5">
                              <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-zinc-500'}`} />
                              <span>{item.label}</span>
                            </div>
                            {item.badge && (
                              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${isActive ? 'bg-white text-zinc-950' : 'bg-zinc-100 text-zinc-600'}`}>
                                {item.badge}
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-zinc-100">
                <Link
                  to="/medivoyage"
                  className="flex items-center justify-center gap-2 text-xs font-bold text-zinc-600 hover:text-zinc-950 py-2"
                >
                  Exit to Public Website
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Content Outlet */}
        <main className="flex-1 min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
