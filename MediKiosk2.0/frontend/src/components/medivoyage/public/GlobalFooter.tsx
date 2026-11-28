import { Link } from 'react-router-dom';
import {
  Compass,
  ShieldCheck,
  AlertTriangle,
  Globe,
  Award,
  Phone,
  Mail,
  Lock,
} from 'lucide-react';
import { useCurrency } from '../../../context/CurrencyContext';

export function GlobalFooter() {
  const { currency, language } = useCurrency();

  return (
    <footer className="border-t border-zinc-200 bg-white text-zinc-600 text-xs">
      {/* Upper emergency & clinical disclaimer banner */}
      <div className="bg-zinc-950 border-b border-zinc-800 px-4 py-3 text-zinc-200 text-xs">
        <div className="mx-auto max-w-7xl flex items-start sm:items-center gap-3">
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
          <p className="leading-relaxed">
            <strong className="text-white">Emergency Clinical Disclaimer:</strong> MediVoyage is an international healthcare coordination portal and elective medical travel concierge. We do not provide acute emergency services. If you are experiencing chest pain, acute shortness of breath, loss of consciousness, or severe trauma, please dial your local emergency telephone number (911 in US, 999 in UK, 112 in EU, 108 in India) immediately.
          </p>
        </div>
      </div>

      {/* Main 4-column footer */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-12">
          {/* Col 1: Brand & Accreditation */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/medivoyage" className="flex items-center gap-2.5 group">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-950 text-white shadow-xs">
                <Compass className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-black tracking-tight text-zinc-950">
                Medi<span className="text-zinc-600">Voyage</span>
              </span>
            </Link>

            <p className="text-zinc-600 leading-relaxed pr-4 text-xs">
              MediVoyage is the cross-border clinical corridor extension of MediKiosk 2.0. We empower international patients to discover world-class surgical care across verified JCI and NABH accredited hospitals in India, Thailand, Turkey, the UAE, Malaysia, and Mexico with upfront transparent quotes, Zero-PHI encryption, and clinical veto protections.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                <Award className="h-3.5 w-3.5 text-emerald-600" /> JCI Gold Seal Network
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-semibold text-zinc-800">
                <ShieldCheck className="h-3.5 w-3.5 text-zinc-900" /> NABH International
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-semibold text-zinc-800">
                <Lock className="h-3.5 w-3.5 text-zinc-900" /> Zero-PHI Encrypted
              </span>
            </div>

            <div className="pt-2 space-y-1.5 text-zinc-600 text-xs">
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-zinc-400" />
                <span>Global Concierge Desk: +1 (800) MEDIVOYAGE / +91 44 2829 0200</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-zinc-400" />
                <span>Patient Care: coordinator@medivoyage.org</span>
              </div>
            </div>
          </div>

          {/* Col 2: Popular Treatments */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-950">
              Popular Treatments
            </h3>
            <ul className="space-y-2 text-zinc-600">
              <li>
                <Link to="/treatments/coronary-artery-bypass-graft-cabg" className="hover:text-zinc-950 transition">
                  Cardiac Bypass (CABG)
                </Link>
              </li>
              <li>
                <Link to="/treatments/total-knee-replacement-tkr" className="hover:text-zinc-950 transition">
                  Total Knee Replacement
                </Link>
              </li>
              <li>
                <Link to="/treatments/all-on-4-full-mouth-dental-implants" className="hover:text-zinc-950 transition">
                  All-on-4 Dental Implants
                </Link>
              </li>
              <li>
                <Link to="/treatments/ivf-icsi-fertility-treatment" className="hover:text-zinc-950 transition">
                  IVF & Fertility (ICSI)
                </Link>
              </li>
              <li>
                <Link to="/treatments/bone-marrow-transplant-allogeneic-autologous" className="hover:text-zinc-950 transition">
                  Bone Marrow Transplant
                </Link>
              </li>
              <li>
                <Link to="/treatments/minimally-invasive-spine-fusion-mis-tlif" className="hover:text-zinc-950 transition">
                  Minimally Invasive Spine
                </Link>
              </li>
              <li>
                <Link to="/treatments" className="text-zinc-950 font-bold hover:underline">
                  Browse All 30+ Procedures →
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Medical Corridors */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-950">
              Medical Corridors
            </h3>
            <ul className="space-y-2 text-zinc-600">
              <li>
                <Link to="/destinations/india" className="hover:text-zinc-950 transition">
                  🇮🇳 India Care & e-Medical Visa
                </Link>
              </li>
              <li>
                <Link to="/destinations/thailand" className="hover:text-zinc-950 transition">
                  🇹🇭 Thailand Quaternary Care
                </Link>
              </li>
              <li>
                <Link to="/destinations/turkey" className="hover:text-zinc-950 transition">
                  🇹🇷 Turkey Euro-Asian Corridor
                </Link>
              </li>
              <li>
                <Link to="/destinations/uae" className="hover:text-zinc-950 transition">
                  🇦🇪 UAE Medical Cities
                </Link>
              </li>
              <li>
                <Link to="/destinations/malaysia" className="hover:text-zinc-950 transition">
                  🇲🇾 Malaysia Health Tourism
                </Link>
              </li>
              <li>
                <Link to="/destinations/mexico" className="hover:text-zinc-950 transition">
                  🇲🇽 Mexico Nearshore Arthroplasty
                </Link>
              </li>
              <li>
                <Link to="/destinations" className="text-zinc-950 font-bold hover:underline">
                  World Destinations Map →
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Platform & Legal */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-950">
              Trust & Resources
            </h3>
            <ul className="space-y-2 text-zinc-600">
              <li>
                <Link to="/how-it-works" className="hover:text-zinc-950 transition">
                  How It Works (6-Step Guide)
                </Link>
              </li>
              <li>
                <Link to="/hospitals" className="hover:text-zinc-950 transition">
                  Accredited Hospital Directory
                </Link>
              </li>
              <li>
                <Link to="/doctors" className="hover:text-zinc-950 transition">
                  Surgeon & Specialist Roster
                </Link>
              </li>
              <li>
                <Link to="/packages" className="hover:text-zinc-950 transition">
                  All-Inclusive Surgery Packages
                </Link>
              </li>
              <li>
                <Link to="/reviews" className="hover:text-zinc-950 transition">
                  Verified Patient Reviews Wall
                </Link>
              </li>
              <li>
                <Link to="/blog" className="hover:text-zinc-950 transition">
                  Flight Safety & Travel Guides
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-zinc-950 transition">
                  About MediVoyage
                </Link>
              </li>
              <li>
                <Link to="/legal" className="hover:text-zinc-950 transition">
                  Privacy Policy & DPDP Rules
                </Link>
              </li>
              <li>
                <Link to="/hospital-portal" className="text-zinc-950 font-bold hover:underline">
                  Are you a hospital? Hospital Portal →
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar: Copyright, currency indicator, language */}
        <div className="mt-12 pt-6 border-t border-zinc-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-zinc-500 text-[11px]">
          <div className="flex items-center gap-3">
            <span>© 2026 MediVoyage & MediKiosk 2.0. All rights reserved.</span>
            <span>•</span>
            <span className="text-zinc-600">Local demo build · offline-first architecture</span>
          </div>

          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1 text-zinc-600">
              <Globe className="h-3.5 w-3.5 text-zinc-400" />
              <span>Active Currency: <strong className="text-zinc-950">{currency}</strong></span>
            </span>
            <span>•</span>
            <span className="text-zinc-600">
              Language: <strong className="text-zinc-950 uppercase">{language}</strong>
            </span>
            <span>•</span>
            <Link to="/hospital-portal" className="text-zinc-950 hover:underline font-semibold">
              Hospital Portal
            </Link>
            <span>•</span>
            <Link to="/kiosk" className="text-rose-700 hover:text-rose-800 font-semibold">
              Kiosk Walk-in Mode
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
