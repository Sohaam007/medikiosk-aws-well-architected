import {
  Compass,
  FileEdit,
  Lock,
  Sparkles,
  Receipt,
  PlaneTakeoff,
  ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCurrency } from '../../../context/CurrencyContext';

export function HowItWorksSteps() {
  const { openQuoteModal } = useCurrency();

  const steps = [
    {
      step: '01',
      title: 'Discover & Compare',
      description: 'Explore verified medical procedures, international cost benchmarks, accredited hospitals, and specialist surgeons across 6 global corridors.',
      icon: Compass,
      tag: 'Step 1',
      accent: 'text-zinc-950 bg-zinc-100 border-zinc-200',
    },
    {
      step: '02',
      title: 'Clinical Case Intake',
      description: 'Submit your symptoms, diagnosis, and medical history online or bridge your walk-in summary directly from any local MediKiosk terminal.',
      icon: FileEdit,
      tag: 'Step 2',
      accent: 'text-zinc-950 bg-zinc-100 border-zinc-200',
    },
    {
      step: '03',
      title: 'Encrypted Records Vault',
      description: 'Upload MRI, CT, angiograms, or pathology reports into your cryptographic Zero-PHI vault. Grant and revoke hospital review consent at will.',
      icon: Lock,
      tag: 'Step 3',
      accent: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    },
    {
      step: '04',
      title: 'Objective AI Match',
      description: 'Our clinical engine reviews medical eligibility, detects potential CardioVision risks, and pairs you with the top 3 best-suited surgical departments.',
      icon: Sparkles,
      tag: 'Step 4',
      accent: 'text-zinc-950 bg-zinc-100 border-zinc-200',
    },
    {
      step: '05',
      title: 'Guaranteed Transparent Quote',
      description: 'Receive itemized, dual-currency quotes from rival accredited hospitals. All inclusions, ICU nights, implants, and transfers are locked with escrow protection.',
      icon: Receipt,
      tag: 'Step 5',
      accent: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    },
    {
      step: '06',
      title: 'Travel, Heal & Aftercare',
      description: 'Fast-track e-Medical Visa, airport VIP meet-and-greet, private hospital suite, world-class surgery, and continuous teleconsultation follow-up once home.',
      icon: PlaneTakeoff,
      tag: 'Step 6',
      accent: 'text-zinc-950 bg-zinc-100 border-zinc-200',
    },
  ];

  return (
    <section className="py-16 bg-zinc-50 border-b border-zinc-200">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="inline-block rounded-full bg-zinc-950 text-white px-3.5 py-1 text-xs font-bold tracking-wider uppercase mb-2">
            The Cross-Border Patient Corridor
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-zinc-950 tracking-tight">
            How MediVoyage Works in 6 Clear Steps
          </h2>
          <p className="mt-3 text-sm sm:text-base text-zinc-600 leading-relaxed">
            From your very first search to safe recovery back home, our structured clinical corridor eliminates middlemen, surprise billing, and travel anxiety.
          </p>
        </div>

        {/* 6-Step Visual Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.step}
                className="relative rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xs hover:shadow-md hover:border-zinc-950 transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-2xl font-black font-mono text-zinc-300 group-hover:text-zinc-950 transition">
                      {s.step}
                    </span>
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl border ${s.accent}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                  <h3 className="text-base font-bold text-zinc-950 mb-2">{s.title}</h3>
                  <p className="text-xs text-zinc-600 leading-relaxed">{s.description}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-zinc-100 flex items-center justify-between text-[11px] font-semibold text-zinc-400">
                  <span>{s.tag}</span>
                  <span className="text-zinc-950 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                    Learn more <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom CTA Banner */}
        <div className="mt-12 rounded-3xl bg-zinc-950 border border-zinc-900 p-6 sm:p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-md">
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="text-xl font-bold text-white">Ready to take control of your healthcare journey?</h3>
            <p className="text-xs sm:text-sm text-zinc-300">
              Get an itemized quote from JCI/NABH accredited hospital chiefs within 4 hours.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openQuoteModal()}
              className="rounded-xl bg-white text-zinc-950 px-5 py-3 text-xs sm:text-sm font-bold shadow-sm hover:bg-zinc-100 transition cursor-pointer"
            >
              Get Free Quote
            </button>
            <Link
              to="/how-it-works"
              className="rounded-xl border border-zinc-700 bg-zinc-900 px-5 py-3 text-xs sm:text-sm font-semibold text-white hover:bg-zinc-800 transition"
            >
              Read Full Guide
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
