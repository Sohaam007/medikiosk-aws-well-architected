import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  ArrowRight,
  Video,
  Scale,
  FolderHeart,
  FileText,
  CheckCircle2,
  ChevronRight,
  Sparkles,
  Stethoscope,
  BadgeAlert,
  Activity,
} from 'lucide-react';
import { usePatient } from './PatientContext';
import { useCurrency } from '../../../context/CurrencyContext';
import { CASE_20_STAGES } from './patientMockData';

export function PatientDashboard() {
  const { activeCase, quotes, vaultDocuments, booking, triggerClinicalVeto } = usePatient();
  const { formatPrice } = useCurrency();

  const [expandedPipeline, setExpandedPipeline] = useState(false);

  // Find active stage info
  const currentStageIndex = CASE_20_STAGES.findIndex((s) => s.status === activeCase.status);
  const currentStage = CASE_20_STAGES[currentStageIndex] ?? CASE_20_STAGES[7];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-white border border-zinc-200 rounded-3xl p-6 sm:p-8 text-zinc-950 shadow-sm relative overflow-hidden">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-zinc-950 px-3 py-1 text-xs font-semibold text-white mb-3">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
            <span>Active International Medical Corridor</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
            Welcome back, Johnathan
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
            Your medical file for{' '}
            <strong className="text-slate-900 font-bold">{activeCase.conditionTitle}</strong> has
            received <strong className="text-emerald-700 font-bold">{quotes.length} JCI-accredited hospital quotes</strong>.
            Review side-by-side cost breakdowns and confirm your pre-travel surgical consultation.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to="/medivoyage/patient/quotes"
              className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition min-h-[48px]"
            >
              <Scale className="h-4 w-4" />
              <span>Compare {quotes.length} Hospital Quotes</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              to="/medivoyage/patient/consultations"
              className="inline-flex items-center gap-2 rounded-xl bg-white hover:bg-zinc-50 px-4 py-2.5 text-xs sm:text-sm font-semibold text-zinc-950 border border-zinc-200 shadow-2xs transition min-h-[48px]"
            >
              <Video className="h-4 w-4 text-zinc-950" />
              <span>Pre-Travel Teleconsultation</span>
            </Link>
          </div>
        </div>

        {/* Ambient background decoration */}
        <div className="absolute right-0 bottom-0 translate-x-12 translate-y-12 w-80 h-80 rounded-full bg-emerald-200/30 blur-3xl pointer-events-none" />
      </div>

      {/* 20-Stage Medical Case Pipeline Tracker */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6" aria-labelledby="pipeline-heading">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider bg-zinc-950 text-white px-2.5 py-0.5 rounded-full">
                Stage {currentStage.stepNumber} of 20
              </span>
              <span className="text-xs text-slate-400 font-mono">Case ID: {activeCase.id}</span>
            </div>
            <h2 id="pipeline-heading" className="text-lg font-bold text-slate-900 mt-1">
              Active Case Progression: {currentStage.label}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{currentStage.description}</p>
          </div>

          <button
            type="button"
            onClick={() => setExpandedPipeline(!expandedPipeline)}
            className="text-xs font-semibold text-zinc-950 hover:text-zinc-700 self-start sm:self-auto py-1 px-2 rounded-lg hover:bg-zinc-100 transition"
          >
            {expandedPipeline ? 'Collapse Full 20 Stages ▲' : 'View Full 20-Stage Pipeline ▼'}
          </button>
        </div>

        {/* Summary Visual Progress Bar */}
        <div className="pt-4">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2 font-medium">
            <span>Intake & Evaluation</span>
            <span className="font-bold text-zinc-950">Quotes & Selection (Active)</span>
            <span>Travel & Treatment</span>
            <span>Discharge & Aftercare</span>
          </div>

          <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden flex" role="progressbar" aria-valuenow={currentStage.stepNumber} aria-valuemin={1} aria-valuemax={20}>
            <div
              className="bg-zinc-950 h-full rounded-full transition-all duration-500"
              style={{ width: `${(currentStage.stepNumber / 20) * 100}%` }}
            />
          </div>
        </div>

        {/* Expanded 20-Stage Detailed Stepper */}
        {expandedPipeline && (
          <div className="mt-6 pt-4 border-t border-slate-100 animate-fade-in">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2.5">
              {CASE_20_STAGES.map((stg) => {
                const isPassed = stg.stepNumber < currentStage.stepNumber;
                const isCurrent = stg.stepNumber === currentStage.stepNumber;
                return (
                  <div
                    key={stg.status}
                    className={`p-2.5 rounded-xl border text-left transition ${
                      isCurrent
                        ? 'border-emerald-500 bg-emerald-50/60 shadow-2xs'
                        : isPassed
                        ? 'border-slate-200 bg-slate-50/70 text-slate-600'
                        : 'border-slate-100 bg-white opacity-60 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md ${
                          isCurrent
                            ? 'bg-emerald-600 text-white'
                            : isPassed
                            ? 'bg-slate-200 text-slate-700'
                            : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        #{stg.stepNumber}
                      </span>
                      {isPassed && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                      {isCurrent && <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />}
                    </div>
                    <div className="text-xs font-bold text-slate-800 truncate">{stg.label}</div>
                    <div className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">{stg.description}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Main 2-Column Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Pending Quotes & Upcoming Teleconsult */}
        <div className="lg:col-span-2 space-y-6">
          {/* Received Hospital Quotes Card */}
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6" aria-labelledby="quotes-preview-heading">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                  <Scale className="h-5 w-5" />
                </div>
                <div>
                  <h2 id="quotes-preview-heading" className="text-base font-bold text-slate-900">
                    Hospital Quotes Received
                  </h2>
                  <p className="text-xs text-slate-500">
                    3 accredited international medical centers submitted line-item estimates
                  </p>
                </div>
              </div>
              <Link
                to="/medivoyage/patient/quotes"
                className="text-xs font-bold text-zinc-950 hover:text-zinc-700 flex items-center gap-1"
              >
                Full Matrix <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            <div className="space-y-3">
              {quotes.map((q) => (
                <div
                  key={q.id}
                  className="p-4 rounded-xl border border-zinc-200 hover:border-zinc-950 hover:shadow-xs transition bg-zinc-50/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-base">{q.flag}</span>
                      <h4 className="font-bold text-sm text-slate-900">{q.hospitalName}</h4>
                      <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                        {q.accreditations[0]}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 flex items-center gap-2">
                      <Stethoscope className="h-3.5 w-3.5 text-slate-400" />
                      <span>{q.doctorName} · {q.doctorExperienceYears} yrs experience</span>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Stay: {q.hospitalStayDays} Days ({q.icuStayDays} Days ICU) · Pre-op tests & VIP transfer included
                    </p>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200">
                    <div className="text-left sm:text-right">
                      <span className="text-xs text-slate-400 block line-through">
                        US Benchmark: {formatPrice(q.benchmarkUsCostUsd)}
                      </span>
                      <span className="text-lg font-black text-slate-900">
                        {formatPrice(q.totalCostUsd)}
                      </span>
                      <span className="text-[10px] font-bold text-emerald-600 block">
                        Save ~94% vs US
                      </span>
                    </div>

                    <Link
                      to="/medivoyage/patient/quotes"
                      className="mt-2 text-xs font-bold bg-zinc-950 hover:bg-zinc-800 text-white px-3 py-1.5 rounded-lg transition"
                    >
                      Inspect Quote
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Upcoming Teleconsultation Spotlight Card */}
          <section className="bg-white rounded-2xl border border-zinc-200 shadow-2xs p-5 sm:p-6" aria-labelledby="teleconsult-heading">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="p-3 rounded-2xl bg-zinc-950 text-white">
                  <Video className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="bg-rose-100 text-rose-700 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-600 animate-pulse" />
                      Tomorrow · 14:00 UTC
                    </span>
                    <span className="text-xs text-slate-500">(19:30 IST / 15:00 BST)</span>
                  </div>
                  <h2 id="teleconsult-heading" className="text-base font-bold text-slate-900 mt-1">
                    Pre-Travel Clinical Evaluation Call
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Lead Surgeon: <strong>Dr. Rajesh Sharma (Apollo Chennai)</strong>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Topic: Angiogram stenosis review, MIDCAB surgical feasibility, pre-flight antiplatelet guidance.
                  </p>
                </div>
              </div>

              <div className="flex sm:flex-col gap-2 w-full sm:w-auto justify-end">
                <Link
                  to="/medivoyage/patient/consultations"
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white px-4 py-2.5 text-xs font-bold shadow-xs transition min-h-[48px]"
                >
                  <Video className="h-4 w-4 text-white" />
                  <span>Join Video Room</span>
                </Link>
                <Link
                  to="/medivoyage/patient/messages"
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 px-3 py-2 text-xs font-semibold transition"
                >
                  Send Pre-Op Note
                </Link>
              </div>
            </div>
          </section>

          {/* Medical Recovery & Travel Timeline */}
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6" aria-labelledby="timeline-heading">
            <h2 id="timeline-heading" className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Calendar className="h-4 w-4 text-zinc-950" />
              <span>Medical Tourism Key Milestones</span>
            </h2>

            <div className="relative pl-6 space-y-5 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              <div className="relative">
                <span className="absolute -left-6 top-1 h-3.5 w-3.5 rounded-full bg-emerald-600 ring-4 ring-white" />
                <div className="text-xs font-bold text-slate-800">Nov 12, 2026 · Diagnostic Scans Vaulted</div>
                <p className="text-[11px] text-slate-500">128-slice CT Angio and Echo Doppler loaded into Zero-PHI Vault.</p>
              </div>

              <div className="relative">
                <span className="absolute -left-6 top-1 h-3.5 w-3.5 rounded-full bg-emerald-600 ring-4 ring-white" />
                <div className="text-xs font-bold text-slate-800">Nov 15, 2026 · Hospital Quotations Delivered</div>
                <p className="text-[11px] text-slate-500">Quotes received from Apollo Chennai, Bumrungrad Bangkok, and Memorial Istanbul.</p>
              </div>

              <div className="relative">
                <span className="absolute -left-6 top-1 h-3.5 w-3.5 rounded-full bg-zinc-950 ring-4 ring-white animate-pulse" />
                <div className="text-xs font-bold text-zinc-950">Nov 18, 2026 (Tomorrow) · Pre-Travel Teleconsult</div>
                <p className="text-[11px] text-slate-600">Video consultation with Dr. Rajesh Sharma for final surgical clearance.</p>
              </div>

              <div className="relative">
                <span className="absolute -left-6 top-1 h-3.5 w-3.5 rounded-full bg-slate-300 ring-4 ring-white" />
                <div className="text-xs font-bold text-slate-600">Dec 04, 2026 · Departure & VIP Arrival</div>
                <p className="text-[11px] text-slate-400">London Heathrow to Chennai International Airport. VIP ambulance pickup.</p>
              </div>

              <div className="relative">
                <span className="absolute -left-6 top-1 h-3.5 w-3.5 rounded-full bg-slate-300 ring-4 ring-white" />
                <div className="text-xs font-bold text-slate-600">Dec 06, 2026 · Scheduled Procedure</div>
                <p className="text-[11px] text-slate-400">Minimally Invasive CABG Revascularization in hybrid operating theater.</p>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Quick Action Cards & Kiosk Bridge */}
        <div className="space-y-6">
          {/* Quick Actions Panel */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
              Quick Actions
            </h3>

            <Link
              to="/medivoyage/patient/cases/new"
              className="w-full flex items-center justify-between p-3 rounded-xl border border-zinc-200 hover:border-zinc-950 hover:bg-zinc-50 transition group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-zinc-100 text-zinc-950 group-hover:bg-zinc-950 group-hover:text-white transition">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="text-left">
                  <span className="block text-xs font-bold text-slate-800">Create New Case</span>
                  <span className="block text-[10px] text-slate-500">5-step intake wizard</span>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-zinc-400 group-hover:text-zinc-950" />
            </Link>

            <Link
              to="/medivoyage/patient/records"
              className="w-full flex items-center justify-between p-3 rounded-xl border border-zinc-200 hover:border-zinc-950 hover:bg-zinc-50 transition group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700 group-hover:bg-emerald-100 transition">
                  <FolderHeart className="h-4 w-4" />
                </div>
                <div className="text-left">
                  <span className="block text-xs font-bold text-slate-800">Upload to Records Vault</span>
                  <span className="block text-[10px] text-slate-500">{vaultDocuments.length} files encrypted</span>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-emerald-700" />
            </Link>

            <Link
              to="/medivoyage/patient/aftercare"
              className="w-full flex items-center justify-between p-3 rounded-xl border border-zinc-200 hover:border-zinc-950 hover:bg-zinc-50 transition group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-zinc-100 text-zinc-950 group-hover:bg-zinc-950 group-hover:text-white transition">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
                <div className="text-left">
                  <span className="block text-xs font-bold text-zinc-900">Medication & Recovery</span>
                  <span className="block text-[10px] text-zinc-500">Daily adherence checklist</span>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-zinc-400 group-hover:text-zinc-950" />
            </Link>
          </div>

          {/* Kiosk Intake Bridge Card (Walk-in mode & Clinical Veto Supremacy) */}
          <div className="bg-gradient-to-br from-rose-50 to-orange-50/50 rounded-2xl border border-rose-200 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-rose-600" />
              <h3 className="font-bold text-sm text-rose-950">
                Walk-in Kiosk Bridge (SEVA)
              </h3>
            </div>
            <p className="text-xs text-rose-900/80 leading-relaxed">
              Transfer your verified demographics to the physical kiosk intake console or simulate walk-in screening.
            </p>

            <div className="p-3 bg-white/80 rounded-xl border border-rose-200/70 text-[11px] text-rose-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5 text-rose-800">
                <BadgeAlert className="h-3.5 w-3.5" />
                <span>Clinical Veto Supremacy Notice</span>
              </div>
              <p className="text-[10px] text-rose-700">
                Any detected acute instability (e.g. NEWS2 &ge; 7 or malignant arrhythmia) immediately bypasses elective tourism and triggers local emergency triage.
              </p>
            </div>

            <div className="pt-1 flex flex-col gap-2">
              <Link
                to="/medivoyage/kiosk-bridge"
                className="w-full py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold text-center shadow-xs transition"
              >
                Launch Kiosk Intake Bridge
              </Link>

              <button
                type="button"
                onClick={() =>
                  triggerClinicalVeto(
                    'Simulated Acute Coronary Syndrome (STEMI Warning): NEWS2 Score 8 with unstable hemodynamics. Clinical safety protocol override activated.'
                  )
                }
                className="w-full py-2 px-3 rounded-xl bg-white border border-rose-300 text-rose-700 hover:bg-rose-50 text-[11px] font-semibold transition"
              >
                Simulate Acute Clinical Veto
              </button>
            </div>
          </div>

          {/* Escrow Deposit Summary Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900">Escrow Account Status</span>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                Protected
              </span>
            </div>

            <div className="text-2xl font-black text-slate-900">
              {formatPrice(booking.escrowDepositUsd)}
              <span className="text-xs font-normal text-slate-500 ml-1.5">held in escrow</span>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Deposit held by licensed trust fiduciary. Funds released only upon verified clinical admission in Chennai.
            </p>

            <Link
              to="/medivoyage/patient/bookings"
              className="inline-flex items-center gap-1 text-xs font-bold text-zinc-950 hover:underline pt-1"
            >
              View Escrow Guarantee & Receipt <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
