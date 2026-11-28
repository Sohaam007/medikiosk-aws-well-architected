import { useState, useRef, useEffect } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  Compass,
  Search,
  Menu,
  X,
  Sparkles,
  Activity,
  User,
  ShieldCheck,
  ChevronDown,
  Stethoscope,
  HeartHandshake,
  BookOpen,
  HelpCircle,
  Phone,
  Building2,
} from 'lucide-react';
import {
  useCurrency,
  SUPPORTED_CURRENCIES,
  SUPPORTED_LANGUAGES,
  type CurrencyCode,
  type LanguageCode,
} from '../../../context/CurrencyContext';

export function GlobalHeader() {
  const navigate = useNavigate();
  const { currency, setCurrency, language, setLanguage, openQuoteModal } = useCurrency();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [currencyDropdownOpen, setCurrencyDropdownOpen] = useState(false);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [moreDropdownOpen, setMoreDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const moreDropdownRef = useRef<HTMLDivElement>(null);
  const currencyDropdownRef = useRef<HTMLDivElement>(null);
  const langDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (moreDropdownRef.current && !moreDropdownRef.current.contains(e.target as Node)) {
        setMoreDropdownOpen(false);
      }
      if (currencyDropdownRef.current && !currencyDropdownRef.current.contains(e.target as Node)) {
        setCurrencyDropdownOpen(false);
      }
      if (langDropdownRef.current && !langDropdownRef.current.contains(e.target as Node)) {
        setLangDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setMobileMenuOpen(false);
      setMobileSearchOpen(false);
    }
  };

  const primaryNavLinks = [
    { label: '🇮🇳 Within India', to: '/medivoyage' },
    { label: 'Treatments', to: '/treatments' },
    { label: 'Destinations', to: '/destinations' },
    { label: 'Hospitals', to: '/hospitals' },
    { label: 'Packages', to: '/packages' },
  ];

  const secondaryNavLinks = [
    { label: 'Hospital Provider Portal', to: '/medivoyage/provider', icon: Building2 },
    { label: 'Specialist Doctors', to: '/doctors', icon: Stethoscope },
    { label: 'How It Works (6-Step Corridor)', to: '/how-it-works', icon: Activity },
    { label: 'Patient Reviews & Outcomes', to: '/reviews', icon: HeartHandshake },
    { label: 'Medical Guides & Blog', to: '/blog', icon: BookOpen },
    { label: 'Help Center & FAQs', to: '/help', icon: HelpCircle },
    { label: '24/7 International Desk', to: '/contact', icon: Phone },
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-zinc-200 text-zinc-950 shadow-2xs">
      {/* Top micro-bar for international and domestic travelers */}
      <div className="bg-zinc-950 text-zinc-300 px-3 sm:px-5 lg:px-6 py-1.5 text-[11px] hidden md:block border-b border-zinc-800">
        <div className="mx-auto max-w-[1440px] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
              <ShieldCheck className="h-3.5 w-3.5" /> JCI & NABH Accredited Network
            </span>
            <span className="text-zinc-700">|</span>
            <span className="text-zinc-300">Zero-PHI Encrypted Records Vault</span>
            <span className="text-zinc-700">|</span>
            <span className="text-white font-medium">Fair Price Escrow Protection</span>
          </div>
          <div className="flex items-center gap-3 text-zinc-400">
            <Link to="/hospital-portal" className="hover:text-white transition text-white font-semibold">
              For Hospitals
            </Link>
            <span className="text-zinc-700">|</span>
            <Link to="/how-it-works" className="hover:text-white transition">
              6-Step Patient Corridor
            </Link>
            <span className="text-zinc-700">|</span>
            <Link to="/help" className="hover:text-white transition">
              Help Center & FAQs
            </Link>
            <span className="text-zinc-700">|</span>
            <Link to="/contact" className="hover:text-white transition text-zinc-200 font-medium">
              24/7 International Desk
            </Link>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="mx-auto max-w-[1440px] px-3 sm:px-5 lg:px-6">
        <div className="flex h-16 items-center justify-between gap-2 2xl:gap-3">
          {/* Brand Logo */}
          <Link
            to="/medivoyage"
            className="flex items-center gap-2 shrink-0 group focus:outline-none"
            aria-label="MediVoyage Home"
          >
            <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-zinc-950 text-white shadow-xs group-hover:scale-105 transition-transform">
              <Compass className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base sm:text-lg font-black tracking-tight text-zinc-950 leading-tight">
                  Medi<span className="text-zinc-600">Voyage</span>
                </span>
                <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700 border border-emerald-200">
                  Global
                </span>
              </div>
              <span className="block text-[9px] font-bold tracking-widest uppercase text-zinc-500 -mt-0.5">
                Care Without Borders
              </span>
            </div>
          </Link>

          {/* Desktop Primary Nav Links */}
          <nav className="hidden lg:flex items-center gap-0.5 text-[11px] xl:text-xs font-semibold shrink-0" aria-label="Main Navigation">
            {primaryNavLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `px-1.5 2xl:px-2.5 py-1.5 rounded-xl transition flex items-center min-h-[38px] whitespace-nowrap text-[11px] xl:text-xs ${
                    isActive
                      ? 'bg-zinc-950 text-white font-bold shadow-xs'
                      : 'text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}

            {/* "More" Dropdown for Secondary Links */}
            <div ref={moreDropdownRef} className="relative inline-block shrink-0">
              <button
                type="button"
                onClick={() => setMoreDropdownOpen((prev) => !prev)}
                className={`px-1.5 2xl:px-2.5 py-1.5 rounded-xl transition flex items-center gap-1 min-h-[38px] cursor-pointer whitespace-nowrap text-[11px] xl:text-xs ${
                  moreDropdownOpen
                    ? 'bg-zinc-950 text-white font-bold'
                    : 'text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950'
                }`}
                aria-expanded={moreDropdownOpen}
                aria-haspopup="true"
              >
                <span>More</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${moreDropdownOpen ? 'rotate-180 text-white' : 'text-zinc-500'}`} />
              </button>

              {moreDropdownOpen && (
                <div className="absolute left-0 top-full mt-2 w-64 rounded-2xl bg-white border border-zinc-200 p-2.5 shadow-xl z-[100] animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500 border-b border-zinc-100 mb-1.5">
                    Platform Navigation
                  </div>
                  {secondaryNavLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => setMoreDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 rounded-xl transition group"
                      >
                        <Icon className="w-4 h-4 text-zinc-900 group-hover:scale-110 transition-transform" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          {/* Search Input (Desktop) - Spacious, responsive without overflowing header */}
          <form
            onSubmit={handleSearchSubmit}
            role="search"
            className="hidden md:flex items-center relative flex-1 min-w-[120px] 2xl:min-w-[180px] max-w-[320px] xl:max-w-[360px] 2xl:max-w-[460px] focus-within:max-w-[380px] 2xl:focus-within:max-w-[520px] transition-all duration-300"
          >
            <button
              type="submit"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-950 transition cursor-pointer"
              title="Search"
              aria-label="Submit search"
            >
              <Search className="h-4 w-4" />
            </button>
            <input
              type="search"
              placeholder="Search surgery, doctor, hospital, country..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 rounded-xl border border-zinc-300 bg-zinc-50 pl-9 pr-9 text-xs sm:text-sm text-zinc-950 placeholder-zinc-400 focus:bg-white focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/15 shadow-2xs transition outline-none"
              aria-label="Search treatments and providers"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-950 transition cursor-pointer rounded-md"
                title="Clear search"
                aria-label="Clear search input"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </form>

          {/* Right Action Cluster: Currency, Language, Portal, Quote CTA */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Mobile / Tablet Quick Search Button (< md) */}
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen(!mobileSearchOpen);
                if (mobileMenuOpen) setMobileMenuOpen(false);
              }}
              className="md:hidden p-2 rounded-xl text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 transition cursor-pointer"
              aria-label="Toggle search bar"
            >
              <Search className="h-5 w-5 text-zinc-900" />
            </button>

            {/* Currency Switcher Dropdown */}
            <div ref={currencyDropdownRef} className="relative hidden xl:block">
              <button
                type="button"
                onClick={() => {
                  setCurrencyDropdownOpen(!currencyDropdownOpen);
                  setLangDropdownOpen(false);
                  setMoreDropdownOpen(false);
                }}
                className="flex items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 hover:text-zinc-950 transition min-h-[38px] cursor-pointer"
                aria-label="Currency Selector"
                aria-expanded={currencyDropdownOpen}
              >
                <span>{SUPPORTED_CURRENCIES[currency].flag}</span>
                <span className="text-[11px]">{currency}</span>
                <ChevronDown className="h-3 w-3 text-zinc-400" />
              </button>

              {currencyDropdownOpen && (
                <div className="absolute right-0 top-full mt-2 w-44 rounded-2xl bg-white p-1.5 shadow-xl border border-zinc-200 z-[100] animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500 border-b border-zinc-100 mb-1">
                    Select Currency
                  </div>
                  {Object.values(SUPPORTED_CURRENCIES).map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => {
                        setCurrency(c.code as CurrencyCode);
                        setCurrencyDropdownOpen(false);
                      }}
                      className={`w-full flex items-center justify-between rounded-xl px-2.5 py-1.5 text-xs transition text-left cursor-pointer ${
                        currency === c.code
                          ? 'bg-zinc-950 text-white font-bold'
                          : 'text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span>{c.flag}</span>
                        <span>{c.code}</span>
                      </span>
                      <span className={`text-[11px] ${currency === c.code ? 'text-zinc-300' : 'text-zinc-400'}`}>
                        {c.symbol}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Language Selector Dropdown */}
            <div ref={langDropdownRef} className="relative hidden xl:block">
              <button
                type="button"
                onClick={() => {
                  setLangDropdownOpen(!langDropdownOpen);
                  setCurrencyDropdownOpen(false);
                  setMoreDropdownOpen(false);
                }}
                className="flex items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 hover:text-zinc-950 transition min-h-[38px] cursor-pointer"
                aria-label="Language Selector"
                aria-expanded={langDropdownOpen}
              >
                <span>{SUPPORTED_LANGUAGES[language].flag}</span>
                <span className="text-[11px] uppercase">{language}</span>
                <ChevronDown className="h-3 w-3 text-zinc-400" />
              </button>

              {langDropdownOpen && (
                <div className="absolute right-0 top-full mt-2 w-48 rounded-2xl bg-white p-1.5 shadow-xl border border-zinc-200 z-[100] animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500 border-b border-zinc-100 mb-1">
                    Select Language
                  </div>
                  {Object.values(SUPPORTED_LANGUAGES).map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => {
                        setLanguage(l.code as LanguageCode);
                        setLangDropdownOpen(false);
                      }}
                      className={`w-full flex items-center justify-between rounded-xl px-2.5 py-1.5 text-xs transition text-left cursor-pointer ${
                        language === l.code
                          ? 'bg-zinc-950 text-white font-bold'
                          : 'text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span>{l.flag}</span>
                        <span>{l.name}</span>
                      </span>
                      <span className={`text-[10px] ${language === l.code ? 'text-zinc-300' : 'text-zinc-400'}`}>
                        {l.nativeName}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Patient Portal Link */}
            <Link
              to="/medivoyage/patient/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-50 px-2.5 py-1.5 text-xs font-semibold text-zinc-800 hover:text-zinc-950 transition min-h-[38px] shadow-2xs cursor-pointer whitespace-nowrap"
            >
              <User className="h-3.5 w-3.5 text-zinc-900" />
              <span className="hidden sm:inline lg:hidden 2xl:inline">Patient Portal</span>
              <span className="hidden lg:inline 2xl:hidden">Portal</span>
            </Link>

            {/* Primary Action: Get Free Quote */}
            <button
              type="button"
              onClick={() => openQuoteModal()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 px-3 xl:px-3.5 py-2 text-xs font-bold text-white shadow-xs transition min-h-[38px] shrink-0 cursor-pointer active:scale-95 whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
              <span className="whitespace-nowrap">Get Free Quote</span>
            </button>

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(!mobileMenuOpen);
                if (mobileSearchOpen) setMobileSearchOpen(false);
              }}
              className="lg:hidden p-2 rounded-xl text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 transition cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile / Tablet Quick Search Drawer (< md) */}
      {mobileSearchOpen && (
        <div className="md:hidden border-t border-zinc-200 bg-white px-4 py-3 shadow-md animate-in fade-in slide-in-from-top-1 duration-150">
          <form onSubmit={handleSearchSubmit} role="search" className="relative w-full flex items-center">
            <button
              type="submit"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-950 transition cursor-pointer p-0.5"
              title="Submit search"
            >
              <Search className="h-4 w-4" />
            </button>
            <input
              type="search"
              autoFocus
              placeholder="Search surgery, doctor, hospital..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 rounded-xl border border-zinc-300 bg-zinc-50 pl-9 pr-9 text-xs text-zinc-950 placeholder-zinc-400 shadow-2xs focus:bg-white focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/15 outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-950 transition p-0.5"
                title="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </form>
        </div>
      )}

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-zinc-200 bg-white px-4 py-4 space-y-3 shadow-lg">
          <form onSubmit={handleSearchSubmit} role="search" className="relative w-full flex items-center">
            <button
              type="submit"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-950 transition p-0.5"
              title="Submit search"
            >
              <Search className="h-4 w-4" />
            </button>
            <input
              type="search"
              placeholder="Search treatments, doctors, hospitals..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 rounded-xl border border-zinc-300 bg-zinc-50 pl-9 pr-9 text-xs text-zinc-950 placeholder-zinc-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-950 transition p-0.5"
                title="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </form>

          <nav className="flex flex-col space-y-1">
            {[...primaryNavLinks, ...secondaryNavLinks].map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 rounded-xl transition"
              >
                {link.label}
              </Link>
            ))}
            <Link
              to="/medivoyage/patient/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 text-sm font-bold text-zinc-950 hover:bg-zinc-100 rounded-xl transition"
            >
              Sign In / Patient Portal
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
