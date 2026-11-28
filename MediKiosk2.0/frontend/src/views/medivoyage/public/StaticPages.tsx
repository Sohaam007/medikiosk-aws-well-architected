import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  HeartPulse,
  Lock,
  Phone,
  Mail,
  CheckCircle2,
} from 'lucide-react';
import { HowItWorksSteps } from '../../../components/medivoyage/public/HowItWorksSteps';

interface StaticPagesProps {
  view: 'about' | 'how-it-works' | 'contact' | 'help' | 'legal';
}

export function StaticPages({ view }: StaticPagesProps) {

  // Contact form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col font-sans pb-16 text-zinc-950">
      {/* ─── 1. ABOUT VIEW ────────────────────────────────────────────── */}
      {view === 'about' && (
        <>
          <div className="bg-white text-zinc-950 py-12 px-4 sm:px-6 lg:px-8 border-b border-zinc-200">
            <div className="mx-auto max-w-7xl">
              <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium mb-3">
                <Link to="/medivoyage" className="hover:text-zinc-950 transition">Home</Link>
                <span className="text-zinc-400">/</span>
                <span className="text-zinc-950 font-semibold">About MediVoyage</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-950">
                Care Without Borders: The MediVoyage Mission
              </h1>
              <p className="mt-2 text-sm sm:text-base text-zinc-600 max-w-3xl leading-relaxed">
                MediVoyage was founded on a simple, uncompromising clinical premise: high-quality surgical care should be transparent, accredited, and accessible to anyone regardless of geographical borders.
              </p>
            </div>
          </div>

          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-10 space-y-12">
            {/* Core Pillars */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="rounded-3xl bg-white p-6 shadow-2xs border border-zinc-200 space-y-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-950 text-white">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-zinc-950">Zero-Broker Commission</h3>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Unlike traditional medical tourism agencies that charge hidden 20%–40% referral kickbacks to hospitals, MediVoyage provides standardized direct hospital pricing with zero broker markup.
                </p>
              </div>

              <div className="rounded-3xl bg-white p-6 shadow-2xs border border-zinc-200 space-y-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <HeartPulse className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-zinc-950">Clinical Safety Supremacy</h3>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Integrated with the MediKiosk CardioVision & NEWS2 triage engine. If a case exhibits critical medical instability, commercial routing is halted immediately in favor of emergency guidance.
                </p>
              </div>

              <div className="rounded-3xl bg-white p-6 shadow-2xs border border-zinc-200 space-y-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-950 border border-zinc-200">
                  <Lock className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-zinc-950">Zero-PHI Cryptographic Vault</h3>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Every medical image, report, and prescription is encrypted at rest and in transit under strict DPDP Act 2023 & HIPAA compliance. You retain sovereign control over record consent.
                </p>
              </div>
            </div>

            {/* Founding Story Narrative */}
            <div className="rounded-3xl bg-white p-8 sm:p-10 shadow-2xs border border-zinc-200 space-y-6">
              <h2 className="text-2xl font-bold text-zinc-950">How MediVoyage Fits Into MediKiosk 2.0</h2>
              <div className="space-y-4 text-xs sm:text-sm text-zinc-600 leading-relaxed">
                <p>
                  MediKiosk 2.0 originated as an offline-first clinical intake terminal designed for tier-2/3 Indian clinics and primary health centers. While screening thousands of patients with CardioVision, our team observed a consistent reality: complex cardiac, orthopedic, and oncology patients frequently required tertiary interventions that were unaffordable in Western nations, yet readily available in accredited centers across India, Thailand, and Turkey.
                </p>
                <p>
                  MediVoyage extends the clinical intake journey to its full international continuum:
                  <strong className="block text-zinc-950 font-semibold my-2">
                    Screen → Intake → Explain → Route → Travel → Heal → Follow-up
                  </strong>
                  Patients can step up to any local MediKiosk terminal, complete their walk-in cardiovascular evaluation, and seamlessly bridge their structured clinical summary directly into the MediVoyage cross-border corridor.
                </p>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ─── 2. HOW IT WORKS VIEW ─────────────────────────────────────── */}
      {view === 'how-it-works' && (
        <>
          <div className="bg-white text-zinc-950 py-12 px-4 sm:px-6 lg:px-8 border-b border-zinc-200">
            <div className="mx-auto max-w-7xl">
              <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium mb-3">
                <Link to="/medivoyage" className="hover:text-zinc-950 transition">Home</Link>
                <span className="text-zinc-400">/</span>
                <span className="text-zinc-950 font-semibold">How It Works</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-950">
                The 6-Step Cross-Border Care Corridor
              </h1>
              <p className="mt-2 text-sm sm:text-base text-zinc-600 max-w-3xl leading-relaxed">
                Step-by-step transparency from clinical discovery to safe recovery back home. Learn how your medical records, visa coordination, and escrow payments are managed.
              </p>
            </div>
          </div>

          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-6">
            <HowItWorksSteps />

            {/* Comparison Table vs Traditional Brokers */}
            <div className="mt-16 rounded-3xl bg-white p-6 sm:p-8 shadow-2xs border border-zinc-200 space-y-6">
              <h2 className="text-xl sm:text-2xl font-bold text-zinc-950">
                MediVoyage vs. Traditional Medical Tourism Agencies
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-600 font-semibold">
                    <tr>
                      <th className="py-3 px-4">Feature / Standard</th>
                      <th className="py-3 px-4 text-zinc-950 font-bold">MediVoyage Care Corridor</th>
                      <th className="py-3 px-4 text-zinc-400">Traditional Brokers</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    <tr>
                      <td className="py-3 px-4 font-semibold text-zinc-950">Hospital Rate Markup</td>
                      <td className="py-3 px-4 text-emerald-700 font-bold">0% — Direct Hospital Rate Cards</td>
                      <td className="py-3 px-4 text-rose-600">20% to 40% Secret Commission</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-semibold text-zinc-950">Clinical Safety Veto</td>
                      <td className="py-3 px-4 text-emerald-700 font-bold">Yes — Integrated CardioVision & NEWS2</td>
                      <td className="py-3 px-4 text-zinc-500">None — Purely Sales Oriented</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-semibold text-zinc-950">Records Privacy</td>
                      <td className="py-3 px-4 text-emerald-700 font-bold">Encrypted Zero-PHI Consent Vault</td>
                      <td className="py-3 px-4 text-rose-600">Unencrypted WhatsApp / Email Sharing</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-semibold text-zinc-950">Payment Security</td>
                      <td className="py-3 px-4 text-emerald-700 font-bold">Dual-Currency Escrow Milestone Releases</td>
                      <td className="py-3 px-4 text-zinc-500">Direct wire transfers without dispute rights</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ─── 3. CONTACT VIEW ──────────────────────────────────────────── */}
      {view === 'contact' && (
        <>
          <div className="bg-white text-zinc-950 py-12 px-4 sm:px-6 lg:px-8 border-b border-zinc-200">
            <div className="mx-auto max-w-7xl">
              <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium mb-3">
                <Link to="/medivoyage" className="hover:text-zinc-950 transition">Home</Link>
                <span className="text-zinc-400">/</span>
                <span className="text-zinc-950 font-semibold">Contact & Support</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-950">
                Contact the International Concierge Desk
              </h1>
              <p className="mt-2 text-sm sm:text-base text-zinc-600 max-w-3xl leading-relaxed">
                Our care coordinators and international medical liaisons are available 24/7 across multiple time zones to answer procedural, visa, and pricing questions.
              </p>
            </div>
          </div>

          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Contact Form */}
              <div className="lg:col-span-2 rounded-3xl bg-white p-6 sm:p-8 shadow-lg border border-zinc-200 space-y-6">
                <h2 className="text-xl font-bold text-zinc-950">Send an Enquiry to Our Care Team</h2>

                {contactSubmitted ? (
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-3">
                    <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
                    <h3 className="text-base font-bold text-zinc-950">Message Delivered Successfully</h3>
                    <p className="text-xs text-zinc-600 max-w-md mx-auto">
                      Thank you <strong className="text-zinc-950">{contactName}</strong>. An International Care Liaison has been assigned to ticket <strong className="text-zinc-950">#CT-8921</strong> and will respond to <strong className="text-zinc-950">{contactEmail}</strong> within 2 hours.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-800 mb-1">Your Full Name *</label>
                        <input
                          type="text"
                          required
                          value={contactName}
                          onChange={(e) => setContactName(e.target.value)}
                          placeholder="e.g. Johnathan Miller"
                          className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-xs sm:text-sm text-zinc-950 shadow-2xs focus:border-zinc-950 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-zinc-800 mb-1">Your Email Address *</label>
                        <input
                          type="email"
                          required
                          value={contactEmail}
                          onChange={(e) => setContactEmail(e.target.value)}
                          placeholder="e.g. jmiller@example.com"
                          className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-xs sm:text-sm text-zinc-950 shadow-2xs focus:border-zinc-950 outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-800 mb-1">Subject / Medical Query *</label>
                      <input
                        type="text"
                        required
                        value={contactSubject}
                        onChange={(e) => setContactSubject(e.target.value)}
                        placeholder="e.g. CABG surgery in India with Dr. Sengottuvelu"
                        className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-xs sm:text-sm text-zinc-950 shadow-2xs focus:border-zinc-950 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-800 mb-1">Detailed Message *</label>
                      <textarea
                        required
                        rows={4}
                        value={contactMessage}
                        onChange={(e) => setContactMessage(e.target.value)}
                        placeholder="Describe your current diagnosis, travel preferences, or questions..."
                        className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-xs sm:text-sm text-zinc-950 shadow-2xs focus:border-zinc-950 outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      className="rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white font-bold px-6 py-3 text-xs sm:text-sm shadow-sm transition cursor-pointer min-h-[44px]"
                    >
                      Send Message
                    </button>
                  </form>
                )}
              </div>

              {/* Office Locations & Direct Contacts */}
              <div className="space-y-6">
                <div className="rounded-3xl bg-white p-6 shadow-2xs border border-zinc-200 space-y-4">
                  <h3 className="text-base font-bold text-zinc-950">Direct Contact Hotlines</h3>
                  <div className="space-y-3 text-xs text-zinc-600">
                    <div className="flex items-start gap-2.5">
                      <Phone className="h-4 w-4 text-zinc-900 mt-0.5 shrink-0" />
                      <div>
                        <span className="font-semibold text-zinc-900 block">USA / Canada Toll-Free:</span>
                        <span>+1 (800) MEDIVOYAGE</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <Phone className="h-4 w-4 text-zinc-900 mt-0.5 shrink-0" />
                      <div>
                        <span className="font-semibold text-zinc-900 block">UK / Europe Desk:</span>
                        <span>+44 20 7946 0912</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <Phone className="h-4 w-4 text-zinc-900 mt-0.5 shrink-0" />
                      <div>
                        <span className="font-semibold text-zinc-900 block">India & Asia-Pacific Corridor:</span>
                        <span>+91 44 2829 0200</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <Mail className="h-4 w-4 text-zinc-900 mt-0.5 shrink-0" />
                      <div>
                        <span className="font-semibold text-zinc-900 block">Emergency Coordination:</span>
                        <span className="break-all">clinicaldesk@medivoyage.org</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-3xl bg-white p-6 shadow-2xs border border-zinc-200 space-y-3">
                  <h3 className="text-base font-bold text-zinc-950">International Care Lounges</h3>
                  <div className="space-y-2 text-xs text-zinc-600">
                    <div>
                      <strong className="text-zinc-900">New Delhi:</strong> Terminal 3 Arrivals, Indira Gandhi International
                    </div>
                    <div>
                      <strong className="text-zinc-900">Bangkok:</strong> Level 2 Concierge, Suvarnabhumi Airport
                    </div>
                    <div>
                      <strong className="text-zinc-900">Istanbul:</strong> International Terminal B, Istanbul Airport
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ─── 4. HELP VIEW ─────────────────────────────────────────────── */}
      {view === 'help' && (
        <>
          <div className="bg-white text-zinc-950 py-12 px-4 sm:px-6 lg:px-8 border-b border-zinc-200">
            <div className="mx-auto max-w-7xl">
              <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium mb-3">
                <Link to="/medivoyage" className="hover:text-zinc-950 transition">Home</Link>
                <span className="text-zinc-400">/</span>
                <span className="text-zinc-950 font-semibold">Help Center</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-950">
                Help Center & Knowledge Base
              </h1>
              <p className="mt-2 text-sm sm:text-base text-zinc-600 max-w-3xl leading-relaxed">
                Frequently asked questions on medical visas, travel preparation, quote escrow protection, and post-operative flight clearances.
              </p>
            </div>
          </div>

          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-3xl bg-white p-6 shadow-2xs border border-zinc-200 space-y-3">
                <h3 className="text-base font-bold text-zinc-950">How do I obtain an e-Medical Visa?</h3>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  After you select a hospital and accept a quote, MediVoyage issues an official invitation letter stamped by the hospital's clinical director. You submit this along with your passport copy on the respective government e-Visa portal. Approvals typically take 72 to 96 hours.
                </p>
              </div>

              <div className="rounded-3xl bg-white p-6 shadow-2xs border border-zinc-200 space-y-3">
                <h3 className="text-base font-bold text-zinc-950">How does the payment escrow work?</h3>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  When you book a package, your deposit is held in a secure neutral escrow account. Funds are released to the hospital in verified stages: admission confirmation, surgery completion, and discharge clearance. If surgery is deemed medically inadvisable, unused funds are refunded.
                </p>
              </div>

              <div className="rounded-3xl bg-white p-6 shadow-2xs border border-zinc-200 space-y-3">
                <h3 className="text-base font-bold text-zinc-950">Can a family member travel with me?</h3>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Yes. All supported medical visa regimes (India, Thailand, Turkey, UAE, Malaysia) allow up to 2 companions to enter under Medical Attendant Visas. All hospital deluxe rooms include companion accommodation and sofa beds.
                </p>
              </div>

              <div className="rounded-3xl bg-white p-6 shadow-2xs border border-zinc-200 space-y-3">
                <h3 className="text-base font-bold text-zinc-950">What happens after I return home?</h3>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Your surgery discharge summary is permanently stored in your Zero-PHI records vault. MediVoyage schedules follow-up teleconsultations with your operating surgeon at 2 weeks, 6 weeks, and 3 months, and shares structured reports with your local primary doctor.
                </p>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ─── 5. LEGAL VIEW ────────────────────────────────────────────── */}
      {view === 'legal' && (
        <>
          <div className="bg-white text-zinc-950 py-12 px-4 sm:px-6 lg:px-8 border-b border-zinc-200">
            <div className="mx-auto max-w-7xl">
              <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium mb-3">
                <Link to="/medivoyage" className="hover:text-zinc-950 transition">Home</Link>
                <span className="text-zinc-400">/</span>
                <span className="text-zinc-950 font-semibold">Legal & Compliance</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-950">
                Privacy Policy, DPDP Compliance & Terms
              </h1>
              <p className="mt-2 text-sm sm:text-base text-zinc-600 max-w-3xl leading-relaxed">
                Zero-PHI architecture, India DPDP Act 2023, HIPAA principles, and clinical safety veto legal boundaries.
              </p>
            </div>
          </div>

          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-6">
            <div className="rounded-3xl bg-white p-8 sm:p-10 shadow-lg border border-zinc-200 space-y-8">
              <section className="space-y-3">
                <h2 className="text-lg font-bold text-zinc-950">1. Digital Personal Data Protection (DPDP) Act 2023 Compliance</h2>
                <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                  MediVoyage processes personal health records strictly under lawful digital consent. You retain sovereign rights to access, rectify, and withdraw consent for hospital records sharing at any moment through your Patient Portal Vault. Medical records are encrypted with AES-256 at rest and TLS 1.3 in transit.
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-lg font-bold text-zinc-950">2. Medical Coordination Disclaimer</h2>
                <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                  MediVoyage provides clinical intake coordination, hospital quote normalization, and travel logistics. MediVoyage is not a licensed hospital or physician and does not practice medicine. All surgical procedures, medical opinions, and diagnoses are delivered exclusively by independent, licensed clinicians at JCI and NABH accredited hospitals.
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-lg font-bold text-zinc-950">3. Clinical Veto Policy</h2>
                <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                  In accordance with MediKiosk 2.0 clinical safety governance, if our screening algorithms or attending physicians determine that a patient presents with an acute life-threatening condition (e.g. active acute myocardial infarction or stroke), commercial cross-border travel arrangements are immediately suspended in favor of local hospital emergency admission.
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-lg font-bold text-zinc-950">4. Escrow Deposit and Refund Policy</h2>
                <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                  Booking deposits held in escrow are 100% refundable up to 7 calendar days prior to scheduled hospital admission, or at any time if pre-travel medical review discovers unmanageable clinical contraindications.
                </p>
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
