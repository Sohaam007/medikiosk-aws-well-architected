import { useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  HeartPulse,
  Info,
  Loader2,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import CardiovascularHeartDiagram from './anatomy-overlays/CardiovascularHeartDiagram';
import { AnatomicalHeartViewer } from './heart-viewer/AnatomicalHeartViewer';
import { isJsonContentType } from '../utils/apiFallback';

type VesselKey = 'LAD' | 'LCX' | 'RCA';

interface ScreeningResult {
  cad: { prob: number; label: number; ci?: [number, number] };
  vessels: Record<VesselKey, { prob: number; label: number }>;
  meta: { mode?: string; disclaimer?: string };
}

interface ReferralRecommendation {
  doctor_ids: string[];
  package_ids: string[];
  matched_signals: string[];
  reason_code: string;
  priority: string;
  requires_clinician_review: boolean;
  screening_disclaimer: string;
}

interface CardioVisionPanelProps {
  patientAge: string;
  sessionId?: string;
  onInspect3d?: (vesselKey?: 'LAD' | 'LCX' | 'RCA') => void;
  onOpenAssistant?: (screeningResult?: unknown) => void;
}

function probability(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function offlinePreview(age: number, hypertension: boolean, chestPain: boolean): ScreeningResult {
  const logit = -1.4 + 0.045 * (age - 55) + (hypertension ? 0.7 : 0) + (chestPain ? 0.65 : 0);
  const sigmoid = (value: number) => 1 / (1 + Math.exp(-value));
  const cad = sigmoid(logit);
  const vessels: Record<VesselKey, { prob: number; label: number }> = {
    LAD: { prob: sigmoid(logit - 0.2), label: Number(sigmoid(logit - 0.2) >= 0.5) },
    LCX: { prob: sigmoid(logit - 0.7), label: Number(sigmoid(logit - 0.7) >= 0.5) },
    RCA: { prob: sigmoid(logit - 0.6), label: Number(sigmoid(logit - 0.6) >= 0.5) },
  };
  return {
    cad: {
      prob: Math.max(cad, ...Object.values(vessels).map((vessel) => vessel.prob)),
      label: Number(cad >= 0.5),
    },
    vessels,
    meta: {
      mode: 'offline-preview',
      disclaimer: 'Screening support only — not a diagnostic device. Retains clinician review.',
    },
  };
}

export function CardioVisionPanel({
  patientAge,
  sessionId,
  onInspect3d,
  onOpenAssistant,
}: CardioVisionPanelProps) {
  const [age, setAge] = useState(patientAge || '42');
  const [hypertension, setHypertension] = useState(false);
  const [chestPain, setChestPain] = useState(false);
  const [result, setResult] = useState<ScreeningResult | null>(null);
  const [referral, setReferral] = useState<ReferralRecommendation | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'offline'>('idle');
  const [activeVisualizer, setActiveVisualizer] = useState<'2d' | '3d'>('2d');

  const numericAge = Number(age);
  const isAgeValid = !isNaN(numericAge) && numericAge >= 18 && numericAge <= 110;

  async function runScreening() {
    if (!isAgeValid) return;

    setStatus('loading');
    try {
      const token = import.meta.env.VITE_API_TOKEN as string | undefined;
      const features = {
        Age: numericAge,
        HTN: Number(hypertension),
        'Typical Chest Pain': Number(chestPain),
      };
      const response = await fetch('/api/screening/cardiovascular', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          features,
          session_id: sessionId || undefined,
        }),
      });
      if (!response.ok || !isJsonContentType(response)) {
        throw new Error('screening service unavailable');
      }
      const data = (await response.json()) as ScreeningResult;
      setResult(data);
      setStatus('ready');

      try {
        const referralResponse = await fetch('/api/screening/cardiovascular/referral', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ features, session_id: sessionId || undefined }),
        });
        if (referralResponse.ok && isJsonContentType(referralResponse)) {
          const referralBody = (await referralResponse.json()) as {
            recommendation: ReferralRecommendation;
          };
          setReferral(referralBody.recommendation);
        }
      } catch {
        setReferral(null);
      }
    } catch {
      setResult(offlinePreview(numericAge, hypertension, chestPain));
      setReferral(null);
      setStatus('offline');
    }
  }

  return (
    <section
      className="lg:col-span-12 mk-glass-card p-6 shadow-[0_8px_32px_rgba(15,23,42,0.06)]"
      aria-labelledby="cardiovision-heading"
    >
      {/* Permanent screening disclaimer banner */}
      <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-sky-200/70 bg-sky-50/70 px-4 py-2.5 text-xs text-sky-950 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <Info className="h-4 w-4 shrink-0 text-sky-700" aria-hidden="true" />
          <span className="font-bold">
            Screening support only — not a diagnostic device. Retains mandatory clinician review.
          </span>
        </div>
        <span className="shrink-0 rounded-full border border-sky-300 bg-white px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-sky-800">
          Local / Offline-Ready
        </span>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-rose-100 text-rose-700">
              <HeartPulse className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose-700">
              CardioVision · Screen
            </p>
          </div>
          <h3 id="cardiovision-heading" className="mt-1.5 text-xl font-semibold text-slate-900">
            Cardiovascular Risk Screening Before Intake
          </h3>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
            A fast, explainable pre-intake screening signal to help the care team prioritize the next
            step. Does not diagnose disease or replace ECG / clinical workup.
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 md:grid-cols-4 md:items-end">
        <div>
          <label htmlFor="cv-age-input" className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
            Patient Age (Years)
          </label>
          <input
            id="cv-age-input"
            value={age}
            onChange={(event) => setAge(event.target.value)}
            inputMode="numeric"
            className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900 shadow-sm transition focus-visible:ring-2 focus-visible:ring-amber-500"
            aria-label="Screening age"
            aria-invalid={!isAgeValid}
          />
          {!isAgeValid && (
            <p className="mt-1 text-xs font-bold text-rose-600" role="alert">
              Enter age between 18 and 110
            </p>
          )}
        </div>

        <label className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus-within:ring-2 focus-within:ring-amber-500">
          <input
            type="checkbox"
            checked={hypertension}
            onChange={(event) => setHypertension(event.target.checked)}
            className="h-5 w-5 rounded border-slate-300 text-sky-700 focus:ring-amber-500"
          />
          <span>History of Hypertension</span>
        </label>

        <label className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus-within:ring-2 focus-within:ring-amber-500">
          <input
            type="checkbox"
            checked={chestPain}
            onChange={(event) => setChestPain(event.target.checked)}
            className="h-5 w-5 rounded border-slate-300 text-sky-700 focus:ring-amber-500"
          />
          <span>Typical Chest Pain</span>
        </label>

        <button
          type="button"
          onClick={() => void runScreening()}
          disabled={status === 'loading' || !isAgeValid}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-sky-800 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-900 focus-visible:ring-2 focus-visible:ring-amber-500 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
        >
          {status === 'loading' ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Screening…</span>
            </>
          ) : (
            <>
              <HeartPulse className="h-4 w-4" aria-hidden="true" />
              <span>Run Heart Screen</span>
            </>
          )}
        </button>
      </div>

      {/* Loading state skeleton */}
      {status === 'loading' && (
        <div
          className="mt-5 flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-8 text-slate-700 shadow-sm"
          role="status"
          aria-live="polite"
        >
          <Loader2 className="h-6 w-6 animate-spin text-sky-700" aria-hidden="true" />
          <span className="text-sm font-bold text-slate-800">
            Evaluating multi-vessel cardiovascular risk factors…
          </span>
        </div>
      )}

      {/* Offline failure / fallback banner */}
      {status === 'offline' && (
        <div
          className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs font-semibold text-amber-950 shadow-sm"
          role="alert"
        >
          <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
          <div>
            <p className="font-semibold uppercase tracking-wider text-amber-900">
              Offline Simulation Active · Local Heuristic Preview
            </p>
            <p className="mt-1 text-slate-700">
              Backend screening API unreachable. Calculations shown are deterministic local approximations
              for offline continuity and must be re-evaluated when the service connects.
            </p>
          </div>
        </div>
      )}

      {/* Results presentation: explicit text + icon severity, never color alone */}
      {result && status !== 'loading' && (
        <div className="mt-5 grid gap-4 md:grid-cols-[1.2fr_1fr]" role="status" aria-live="polite">
          <div
            className={`rounded-2xl border p-5 shadow-sm ${
              result.cad.prob >= 0.5
                ? 'border-amber-300 bg-amber-50/70 text-amber-950'
                : 'border-emerald-300 bg-emerald-50/70 text-emerald-950'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                CAD Screening Probability
              </p>
              {result.cad.prob >= 0.5 ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400 bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900">
                  <AlertTriangle className="h-4 w-4 text-amber-700" aria-hidden="true" />
                  Elevated Risk Priority
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400 bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  Standard Risk Priority
                </span>
              )}
            </div>

            <p className="mt-2 text-4xl font-semibold text-slate-900">{probability(result.cad.prob)}</p>

            <p className="mt-2 text-sm font-semibold text-slate-800">
              {result.cad.prob >= 0.5
                ? 'Elevated risk signal: prioritize immediate clinician review and follow up with 12-lead ECG protocol.'
                : 'Standard risk signal: continue structured intake, vital signs review, and preventive guidance.'}
            </p>

            <div className="mt-3 border-t border-slate-200/80 pt-3 text-xs text-slate-600">
              <span className="font-bold">Model inputs:</span> Age {age}, {hypertension ? 'HTN reported' : 'No HTN'}, {chestPain ? 'Typical angina reported' : 'No typical chest pain'}.
            </div>
          </div>

          <div className="rounded-2xl border border-white/80 bg-white/70 p-5 shadow-sm backdrop-blur-md">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Whole-Vessel Screening View
              </p>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Multi-target
              </span>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2.5 text-center">
              {(Object.keys(result.vessels) as VesselKey[]).map((vessel) => {
                const vProb = result.vessels[vessel].prob;
                const isElevated = vProb >= 0.5;
                return (
                  <div
                    key={vessel}
                    className={`rounded-xl border p-2.5 ${
                      isElevated
                        ? 'border-amber-300 bg-amber-50/60'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <span className="text-xs font-semibold text-slate-800">{vessel}</span>
                    <p className="mt-1 text-base font-semibold text-sky-900">{probability(vProb)}</p>
                    <span
                      className={`mt-1 inline-block text-[10px] font-bold uppercase tracking-wider ${
                        isElevated ? 'text-amber-800' : 'text-slate-500'
                      }`}
                    >
                      {isElevated ? 'Elevated' : 'Normal'}
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-[11px] leading-4 text-slate-500">
              Screening probability indicates anatomical regions for clinician review; not an angiographic diagnosis.
            </p>
            <div className="mt-3.5 rounded-xl border border-sky-200/80 bg-sky-50/70 p-3 text-xs backdrop-blur-sm">
              <div className="flex items-center gap-1.5 font-semibold text-sky-950">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                <span>Doctor-Patient Visual Explanation (Graphic Medicine)</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                Think of these 3 vessels as the heart muscle&apos;s irrigation pipes. When screening shows elevated resistance, looking at the 3D model together helps clarify where healthy habits and care keep flow smooth.
              </p>
            </div>

            {onInspect3d && (
              <button
                type="button"
                onClick={() => onInspect3d()}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-sky-300/80 bg-gradient-to-r from-sky-50 to-indigo-50 py-2.5 px-3 text-xs font-semibold text-sky-950 hover:bg-sky-100 transition shadow-sm min-h-[44px]"
              >
                <HeartPulse className="h-4 w-4 text-rose-600" aria-hidden="true" />
                Open 3D Visual Consultation Aid
              </button>
            )}

            {onOpenAssistant && (
              <button
                type="button"
                onClick={() => onOpenAssistant(result)}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-300/80 bg-gradient-to-r from-indigo-50 to-purple-50 py-2.5 px-3 text-xs font-semibold text-indigo-950 hover:bg-indigo-100 transition shadow-sm min-h-[44px]"
              >
                <Bot className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                Explain with Multilingual AI Assistant
              </button>
            )}
          </div>
        </div>
      )}

      {/* Embedded Interactive 2D / 3D Heart Visualizer Section */}
      <div className="mt-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-slate-900 rounded-2xl border border-slate-800 text-white shadow-md">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center">
              <HeartPulse className="h-5 w-5 text-rose-400 animate-pulse" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-rose-400">
                CardioVision Hemodynamic Visualization
              </p>
              <p className="text-[11px] text-slate-300">
                Interactive circulation, coronary arteries & 3D anatomical viewer
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setActiveVisualizer('2d')}
              className={`min-h-[48px] px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                activeVisualizer === '2d'
                  ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-md ring-1 ring-amber-400'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
              aria-label="Switch to 2D Interactive Circulation & Valves diagram"
            >
              <span>📊</span>
              <span>2D Interactive Circulation & Valves</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveVisualizer('3d')}
              className={`min-h-[48px] px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                activeVisualizer === '3d'
                  ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md ring-1 ring-cyan-400'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
              aria-label="Switch to 3D Anatomical Heart Viewer"
            >
              <span>🧊</span>
              <span>3D Anatomical Heart Viewer</span>
            </button>
          </div>
        </div>

        {activeVisualizer === '2d' ? (
          <div className="rounded-2xl overflow-hidden border border-slate-800 shadow-xl bg-slate-950">
            <CardiovascularHeartDiagram
              compact={false}
              pulseBpm={result && result.cad.prob >= 0.5 ? 88 : 72}
              cadProbability={result ? result.cad.prob : 0.28}
              riskLevel={
                result
                  ? result.cad.prob >= 0.7
                    ? 'CRITICAL'
                    : result.cad.prob >= 0.5
                    ? 'ELEVATED'
                    : 'LOW'
                  : 'LOW'
              }
              vesselRisks={
                result
                  ? {
                      lad: result.vessels.LAD.prob,
                      lcx: result.vessels.LCX.prob,
                      rca: result.vessels.RCA.prob,
                    }
                  : undefined
              }
              highlightTargets={
                result
                  ? (Object.keys(result.vessels) as VesselKey[]).filter(
                      (k) => result.vessels[k].prob >= 0.5
                    )
                  : ['LAD']
              }
            />
          </div>
        ) : (
          <div className="rounded-2xl overflow-hidden border border-slate-800 shadow-xl bg-slate-950">
            <AnatomicalHeartViewer
              className="h-[620px] sm:h-[660px] lg:h-[680px] w-full"
              initialModelMode="realistic-heart-glb"
              initialBpm={result && result.cad.prob >= 0.5 ? 88 : 72}
              initialRhythm={result && result.cad.prob >= 0.7 ? 'stemi' : 'normal'}
              highlightedStructureId={
                result && result.vessels.LAD.prob >= 0.5
                  ? 'lad'
                  : result && result.vessels.LCX.prob >= 0.5
                  ? 'lcx'
                  : result && result.vessels.RCA.prob >= 0.5
                  ? 'rca'
                  : 'lv'
              }
            />
          </div>
        )}
      </div>

      {/* Model metadata, version, and disclaimer footer */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3 text-xs text-slate-500">
        <span className="font-mono text-[11px]">
          Model: CardioVision-RF v1.0 (local) · Mode: {result?.meta?.mode || (status === 'offline' ? 'offline-preview' : 'idle')}
        </span>
        <span className="text-[11px] font-semibold text-slate-600">
          {result?.meta?.disclaimer || 'Screening support only — not a diagnostic device. Retains clinician review.'}
        </span>
      </div>

      {/* Referral recommendations banner with non-binding disclaimer */}
      {referral && (
        <div className="mt-4 rounded-2xl border border-sky-200 bg-sky-50/60 p-4 text-sm text-sky-950 shadow-sm">
          <div className="flex items-center gap-2 font-semibold text-sky-900">
            <HeartPulse className="h-4 w-4 text-sky-700" aria-hidden="true" />
            <span>Next Step: Clinician-Reviewed Cardiology Candidate Referral</span>
          </div>
          <p className="mt-1.5 text-xs leading-5 text-sky-900">
            {referral.doctor_ids.length} specialist candidate(s) and {referral.package_ids.length}{' '}
            cardiac package candidate(s) matched for local referral.
          </p>
          <div className="mt-2 rounded-lg border border-sky-300/60 bg-white/90 p-2 text-[11px] font-semibold text-slate-700">
            Non-binding suggestion only. No appointment was booked, bed was reserved, or package was purchased.
          </div>
        </div>
      )}
    </section>
  );
}
