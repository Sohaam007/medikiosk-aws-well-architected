import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Sparkles,
  ArrowRight,
  Globe,
  Activity,
} from 'lucide-react';
import { useCurrency } from '../../../context/CurrencyContext';
import {
  SEED_DESTINATIONS,
  SEED_TREATMENTS,
  SEED_REVIEWS,
  SEED_ARTICLES,
} from '../../../data/medivoyage/seedData';
import { TrustBadges } from '../../../components/medivoyage/public/TrustBadges';
import { HowItWorksSteps } from '../../../components/medivoyage/public/HowItWorksSteps';
import { CostComparisonTable } from '../../../components/medivoyage/public/CostComparisonTable';
import { TreatmentCard } from '../../../components/medivoyage/public/TreatmentCard';
import { DestinationCard } from '../../../components/medivoyage/public/DestinationCard';
import { ReviewCard } from '../../../components/medivoyage/public/ReviewCard';

export function HomePage() {
  const navigate = useNavigate();
  const { openQuoteModal } = useCurrency();
  const [heroSearch, setHeroSearch] = useState('');
  const [heroCategory, setHeroCategory] = useState('All');

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (heroSearch.trim()) params.set('q', heroSearch.trim());
    if (heroCategory !== 'All') params.set('category', heroCategory);
    const qs = params.toString();
    navigate(qs ? `/search?${qs}` : '/treatments');
  };

  const popularTreatments = SEED_TREATMENTS.slice(0, 4);
  const featuredDestinations = SEED_DESTINATIONS.slice(0, 6);
  const featuredReviews = SEED_REVIEWS.slice(0, 3);
  const featuredArticles = SEED_ARTICLES.slice(0, 3);

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans text-zinc-950">
      {/* ─── Hero Section ─────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-white text-zinc-950 pt-12 pb-20 px-4 sm:px-6 lg:px-8 border-b border-zinc-200">
        <div className="relative mx-auto max-w-7xl">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-4 py-1.5 text-xs font-semibold text-zinc-900 shadow-2xs">
              <Globe className="h-3.5 w-3.5 text-emerald-600" />
              <span>International Medical Tourism Portal · Care Corridor</span>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-zinc-950 leading-tight">
              World-Class Surgery.{' '}
              <span className="text-zinc-600">
                Up to 80% Lower Cost.
              </span>
            </h1>

            <p className="text-sm sm:text-base lg:text-lg text-zinc-600 leading-relaxed max-w-2xl mx-auto">
              Connect directly with verified JCI and NABH accredited hospitals in India, Thailand, Turkey, the UAE, Malaysia, and Mexico. Transparent dual-currency quotes, Zero-PHI encryption, and guaranteed clinical aftercare.
            </p>

            {/* Faceted Hero Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="mt-6 mx-auto max-w-2xl bg-white p-2 sm:p-2.5 rounded-2xl sm:rounded-full shadow-md border border-zinc-300 flex flex-col sm:flex-row items-center gap-2"
            >
              <div className="flex items-center gap-2 px-3 w-full sm:w-auto flex-1">
                <Search className="h-4 w-4 text-zinc-400 shrink-0" />
                <input
                  type="text"
                  placeholder="Procedure (e.g. CABG, Knee Replacement, IVF, Dental)..."
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  className="w-full bg-transparent text-xs sm:text-sm text-zinc-950 placeholder-zinc-400 focus:outline-hidden py-1.5"
                  aria-label="Search medical procedure"
                />
              </div>

              <div className="h-6 w-px bg-zinc-200 hidden sm:block" />

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <select
                  value={heroCategory}
                  onChange={(e) => setHeroCategory(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-zinc-700 focus:outline-hidden py-1.5 px-2"
                  aria-label="Filter by department"
                >
                  <option value="All">All Specialties</option>
                  <option value="cardiac">Cardiac Surgery</option>
                  <option value="orthopedic">Orthopedics</option>
                  <option value="dental">Dental Restoration</option>
                  <option value="fertility">IVF & Fertility</option>
                  <option value="oncology">Oncology & BMT</option>
                </select>

                <button
                  type="submit"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl sm:rounded-full bg-zinc-950 hover:bg-zinc-800 text-white px-6 py-3 text-xs sm:text-sm font-bold shadow-sm transition transform active:scale-98 shrink-0 cursor-pointer"
                >
                  <span>Search</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>

            {/* Popular quick tags */}
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2 text-xs text-zinc-600">
              <span className="text-zinc-500 font-medium">Popular:</span>
              {[
                { label: 'CABG Bypass', to: '/treatments/coronary-artery-bypass-graft-cabg' },
                { label: 'Robotic Knee', to: '/treatments/total-knee-replacement-tkr' },
                { label: 'All-on-4 Implants', to: '/treatments/all-on-4-full-mouth-dental-implants' },
                { label: 'IVF ICSI', to: '/treatments/ivf-icsi-fertility-treatment' },
                { label: 'India Medical Visa', to: '/destinations/india' },
              ].map((tag) => (
                <Link
                  key={tag.label}
                  to={tag.to}
                  className="rounded-full bg-zinc-50 hover:bg-zinc-950 hover:text-white px-3 py-1 text-[11px] font-medium text-zinc-700 border border-zinc-200 transition"
                >
                  {tag.label}
                </Link>
              ))}
            </div>

            {/* 4 Stats Highlights Counter */}
            <div className="pt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-4xl mx-auto">
              <div className="rounded-2xl border border-zinc-900 bg-zinc-950 text-white p-3.5 shadow-sm">
                <div className="text-2xl sm:text-3xl font-black text-white">50+</div>
                <div className="text-[11px] text-zinc-300 font-medium">JCI / NABH Hospitals</div>
              </div>
              <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-2xs">
                <div className="text-2xl sm:text-3xl font-black text-emerald-700">80%</div>
                <div className="text-[11px] text-zinc-600 font-medium">Average Patient Savings</div>
              </div>
              <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-2xs">
                <div className="text-2xl sm:text-3xl font-black text-zinc-950">1,200+</div>
                <div className="text-[11px] text-zinc-600 font-medium">Surgical Procedures</div>
              </div>
              <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-2xs">
                <div className="text-2xl sm:text-3xl font-black text-zinc-950">99.2%</div>
                <div className="text-[11px] text-zinc-600 font-medium">Clinical Satisfaction</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Trust & Accreditation Badges ─────────────────────────────────── */}
      <TrustBadges />

      {/* ─── 6-Step Visual How It Works Corridor ──────────────────────────── */}
      <HowItWorksSteps />

      {/* ─── Interactive Cost Comparison Table ────────────────────────────── */}
      <section className="py-16 bg-white border-b border-zinc-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <span className="inline-block rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 px-3.5 py-1 text-xs font-bold uppercase tracking-wider mb-2">
              Transparent Global Pricing
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-zinc-950 tracking-tight">
              Compare Surgery Costs by Country
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              See the exact price differences between Western domestic pricing and accredited international centers with all inclusions clearly outlined.
            </p>
          </div>

          <CostComparisonTable />
        </div>
      </section>

      {/* ─── Top Destinations Showcase ────────────────────────────────────── */}
      <section className="py-16 bg-zinc-50 border-b border-zinc-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="inline-block rounded-full bg-zinc-950 text-white px-3 py-1 text-xs font-bold uppercase tracking-wider mb-1.5">
                Accredited Healthcare Hubs
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 tracking-tight">
                Top Medical Tourism Destinations
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-zinc-600">
                Explore leading global corridors with dedicated e-Medical visas and concierge support.
              </p>
            </div>
            <Link
              to="/destinations"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-zinc-950 hover:underline"
            >
              <span>View All 8 Corridors</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredDestinations.map((dest) => (
              <DestinationCard key={dest.slug} destination={dest} />
            ))}
          </div>
        </div>
      </section>

      {/* ─── Popular Treatments Showcase ──────────────────────────────────── */}
      <section className="py-16 bg-white border-b border-zinc-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="inline-block rounded-full bg-zinc-100 text-zinc-900 border border-zinc-200 px-3 py-1 text-xs font-bold uppercase tracking-wider mb-1.5">
                Specialized Surgical Care
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 tracking-tight">
                Popular Medical Procedures
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-zinc-600">
                High-volume tertiary procedures with verified success rates and transparent package bundles.
              </p>
            </div>
            <Link
              to="/treatments"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-zinc-950 hover:underline"
            >
              <span>View All Procedures</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {popularTreatments.map((treatment) => (
              <TreatmentCard key={treatment.treatmentId} treatment={treatment} />
            ))}
          </div>
        </div>
      </section>

      {/* ─── Verified Patient Reviews Wall Highlight ──────────────────────── */}
      <section className="py-16 bg-zinc-50 border-b border-zinc-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="inline-block rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 text-xs font-bold uppercase tracking-wider mb-1.5">
                Authentic Patient Testimonials
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 tracking-tight">
                Verified Patient Experiences
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-zinc-600">
                Read authenticated reviews with 4-axis rating breakdowns from real patients who traveled abroad.
              </p>
            </div>
            <Link
              to="/reviews"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-zinc-950 hover:underline"
            >
              <span>View All Reviews Wall</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredReviews.map((rev) => (
              <ReviewCard key={rev.reviewId} review={rev} />
            ))}
          </div>
        </div>
      </section>

      {/* ─── Travel & Flight Safety Guides Highlight ───────────────────────── */}
      <section className="py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="inline-block rounded-full bg-zinc-100 text-zinc-900 border border-zinc-200 px-3 py-1 text-xs font-bold uppercase tracking-wider mb-1.5">
                Clinical Safety & Travel Intelligence
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 tracking-tight">
                Preparation & Recovery Guides
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-zinc-600">
                Evidence-based medical travel articles written by board-certified physicians and travel specialists.
              </p>
            </div>
            <Link
              to="/blog"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-zinc-950 hover:underline"
            >
              <span>Browse All Guides</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredArticles.map((art) => (
              <div
                key={art.articleId}
                className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xs hover:shadow-md hover:border-zinc-950 transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-zinc-500 mb-2">
                    <span className="font-semibold text-zinc-900">{art.category}</span>
                    <span>{art.readTimeMinutes} min read</span>
                  </div>
                  <h3 className="text-base font-bold text-zinc-950 group-hover:text-zinc-700 transition leading-snug">
                    <Link to={`/blog/${art.slug}`}>{art.title}</Link>
                  </h3>
                  <p className="mt-2 text-xs text-zinc-600 line-clamp-3 leading-relaxed">
                    {art.summary}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-zinc-100 flex items-center justify-between text-xs">
                  <span className="text-zinc-500">{art.author}</span>
                  <Link
                    to={`/blog/${art.slug}`}
                    className="font-bold text-zinc-950 inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform"
                  >
                    <span>Read Article</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Bottom CTA Banner ────────────────────────────────────────────── */}
      <section className="bg-zinc-950 border-t border-zinc-800 py-16 px-4 sm:px-6 lg:px-8 text-white">
        <div className="mx-auto max-w-5xl text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-zinc-900 px-4 py-1.5 text-xs font-semibold text-zinc-200 border border-zinc-800">
            <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
            <span>Guaranteed Free Quote in 4 Hours</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-tight">
            Take the First Step Toward Affordable, Accredited Care.
          </h2>

          <p className="text-sm sm:text-base text-zinc-300 max-w-2xl mx-auto leading-relaxed">
            Speak with an International Care Coordinator today. Compare itemized hospital rate cards, review surgeon case volumes, and receive guaranteed package quotes.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => openQuoteModal()}
              className="w-full sm:w-auto rounded-xl bg-white hover:bg-zinc-100 text-zinc-950 px-8 py-3.5 text-sm font-extrabold shadow-md transition transform active:scale-98 cursor-pointer"
            >
              Get Free Guaranteed Quote
            </button>
            <Link
              to="/kiosk"
              className="w-full sm:w-auto rounded-xl border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 px-8 py-3.5 text-sm font-semibold text-white shadow-xs transition flex items-center justify-center gap-2"
            >
              <Activity className="h-4 w-4 text-rose-400" />
              <span>Start Walk-in Kiosk Mode</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
