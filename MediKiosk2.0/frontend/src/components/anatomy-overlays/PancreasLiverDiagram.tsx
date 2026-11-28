import React, { useState } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';
import {
  Info,
  Sparkles,
  Activity,
  ShieldAlert,
  CheckCircle2,
  Dna,
  AlertTriangle,
  Scale,
  Flame,
} from 'lucide-react';

export type MetabolicTarget = 'PANCREAS' | 'LIVER' | 'VASCULAR_BED' | 'DUODENUM' | 'GALLBLADDER';
export type SteatosisGrade = 'NORMAL' | 'GRADE_1' | 'GRADE_2_3';
export type PatientSex = 'male' | 'female';

export interface PancreasLiverDiagramProps {
  highlightTargets?: string[];
  riskLevel?: 'LOW' | 'MODERATE' | 'ELEVATED' | 'CRITICAL';
  showPulsingGlow?: boolean;
  selectedStructureId?: MetabolicTarget | null;
  onSelectStructure?: (structure: MetabolicTarget) => void;
  waistCircumference?: number;
  patientBmi?: number;
  patientSex?: PatientSex;
  fastingGlucose?: number;
  className?: string;
  compact?: boolean;
}

interface StructureDetail {
  id: MetabolicTarget;
  name: string;
  subheading: string;
  physiologicalRole: string;
  clinicalSignificance: string;
  screeningSignal: string;
  normalStatus: string;
}

const STRUCTURE_DATA: Record<MetabolicTarget, StructureDetail> = {
  PANCREAS: {
    id: 'PANCREAS',
    name: 'Pancreas (Islets of Langerhans)',
    subheading: 'Endocrine Islets & Insulin Secretion',
    physiologicalRole: 'Biphasic insulin exocytosis from endocrine beta-cells to maintain systemic euglycemia.',
    clinicalSignificance: 'First-phase blunting, beta-cell secretory exhaustion, and islet amyloid deposition in T2D.',
    screeningSignal: 'Elevated fasting glucose & HbA1c proxy signaling progressive beta-cell functional decline.',
    normalStatus: 'Pulsatile insulin release with robust postprandial clearance.',
  },
  LIVER: {
    id: 'LIVER',
    name: 'Liver (Hepatic Parenchyma & Sinusoids)',
    subheading: 'Hepatic Glycogen Storage & Gluconeogenesis',
    physiologicalRole: 'Glycogen storage, gluconeogenesis, and regulated hepatic glucose output (HGO).',
    clinicalSignificance: 'Hepatic insulin resistance driving unsuppressed nocturnal HGO and MASLD steatosis.',
    screeningSignal: 'Visceral adiposity and fasting hyperglycemic surges with hepatic fat accumulation.',
    normalStatus: 'Suppressed HGO on portal insulin surge; intrahepatic lipid fraction < 5%.',
  },
  VASCULAR_BED: {
    id: 'VASCULAR_BED',
    name: 'Portal Vein & Hepatic Sinusoidal Bed',
    subheading: 'Hepatic Portal Flow & Sinusoidal Hemodynamics',
    physiologicalRole: 'First-pass portal delivery (~1,100 mL/min) of enteric nutrients and pancreatic hormones.',
    clinicalSignificance: 'Chronic hyperinsulinemia and free fatty acid overflow inducing endothelial stiffness.',
    screeningSignal: 'Combined metabolic dyslipidemia with macrovascular atherogenic risk.',
    normalStatus: 'Laminar portal flow with preserved sinusoidal fenestration.',
  },
  DUODENUM: {
    id: 'DUODENUM',
    name: 'Duodenum & Incretin Axis',
    subheading: 'Enteric Incretin Axis & GLP-1 Priming',
    physiologicalRole: 'Enteric nutrient sensing and incretin secretion (GLP-1/GIP) priming beta-cells.',
    clinicalSignificance: 'Blunted incretin effect causing postprandial glycemic excursions.',
    screeningSignal: 'Postprandial glycemic spikes from attenuated incretin priming.',
    normalStatus: 'Rapid post-meal GLP-1 amplification and glucagon suppression.',
  },
  GALLBLADDER: {
    id: 'GALLBLADDER',
    name: 'Gallbladder & Biliary Tract',
    subheading: 'Biliary Tract & Cholesterol Homeostasis',
    physiologicalRole: 'Bile acid concentration and storage for enteric lipid emulsification.',
    clinicalSignificance: 'Metabolic syndrome and insulin resistance increasing biliary lithogenicity.',
    screeningSignal: 'Dyslipidemic profile (high TG, low HDL) elevating biliary sludge risk.',
    normalStatus: 'Intact CCK-mediated postprandial gallbladder emptying.',
  },
};

export const PancreasLiverDiagram: React.FC<PancreasLiverDiagramProps> = ({
  highlightTargets = ['PANCREAS', 'LIVER'],
  riskLevel = 'LOW',
  showPulsingGlow = false,
  selectedStructureId,
  onSelectStructure,
  waistCircumference = 88,
  patientBmi = 26.8,
  patientSex = 'male',
  fastingGlucose = 115,
  className = '',
  compact = false,
}) => {
  const [internalSelected, setInternalSelected] = useState<MetabolicTarget | null>('PANCREAS');
  const [livePortalFlow, setLivePortalFlow] = useState<boolean>(true);
  const [steatosisManual, setSteatosisManual] = useState<SteatosisGrade | null>(null);
  const [betaCellExhaustedState, setBetaCellExhaustedState] = useState<boolean | null>(null);
  const [selectedSex, setSelectedSex] = useState<PatientSex>(patientSex);
  const [currentWaist, setCurrentWaist] = useState<number>(waistCircumference);

  const activeId = selectedStructureId !== undefined ? selectedStructureId : internalSelected;
  const normalizedTargets = highlightTargets.map((t) => t.toUpperCase());
  const prefersReducedMotion = usePrefersReducedMotion();

  const isHighlighted = (id: MetabolicTarget) => normalizedTargets.includes(id);
  const isPulsing = showPulsingGlow || riskLevel === 'CRITICAL' || riskLevel === 'ELEVATED';

  // ICMR-INDIAB waist threshold: Men > 90cm, Women > 80cm
  const icmrWaistCutoff = selectedSex === 'male' ? 90 : 80;
  const isVisceralAdiposityHigh = currentWaist > icmrWaistCutoff;
  const waistDelta = currentWaist - icmrWaistCutoff;

  // Derive Steatosis Grade
  const derivedSteatosisGrade: SteatosisGrade =
    steatosisManual !== null
      ? steatosisManual
      : isVisceralAdiposityHigh || patientBmi >= 27.5 || riskLevel === 'CRITICAL'
        ? 'GRADE_2_3'
        : patientBmi >= 23.0 || riskLevel === 'ELEVATED'
          ? 'GRADE_1'
          : 'NORMAL';

  // Derive Beta-Cell Exhaustion state
  const isBetaExhausted =
    betaCellExhaustedState !== null
      ? betaCellExhaustedState
      : fastingGlucose >= 126 || riskLevel === 'CRITICAL' || riskLevel === 'ELEVATED';

  const handleStructureClick = (id: MetabolicTarget) => {
    setInternalSelected(id);
    onSelectStructure?.(id);
  };

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'CRITICAL':
        return {
          stroke: '#e11d48',
          fill: '#ffe4e6',
          badge: 'bg-rose-100 text-rose-800 border-rose-300',
          glow: 'rgba(225, 29, 72, 0.45)',
        };
      case 'ELEVATED':
        return {
          stroke: '#d97706',
          fill: '#fef3c7',
          badge: 'bg-amber-100 text-amber-800 border-amber-300',
          glow: 'rgba(217, 119, 6, 0.4)',
        };
      case 'MODERATE':
        return {
          stroke: '#0284c7',
          fill: '#e0f2fe',
          badge: 'bg-sky-100 text-sky-800 border-sky-300',
          glow: 'rgba(2, 132, 199, 0.3)',
        };
      case 'LOW':
      default:
        return {
          stroke: '#059669',
          fill: '#d1fae5',
          badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
          glow: 'rgba(5, 150, 105, 0.25)',
        };
    }
  };

  const riskTheme = getRiskColor(riskLevel);
  const selectedDetail = activeId ? STRUCTURE_DATA[activeId] : null;

  return (
    <div
      className={`flex flex-col rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-sm ${className}`}
    >
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-200">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-sm font-semibold tracking-tight text-slate-900">
                Endocrine-Hepatic Metabolic Axis & Portal Perfusion
              </h4>
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                  riskLevel === 'CRITICAL'
                    ? 'border-rose-300 bg-rose-50 text-rose-800'
                    : riskLevel === 'ELEVATED'
                      ? 'border-amber-300 bg-amber-50 text-amber-800'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                }`}
              >
                {riskLevel === 'CRITICAL' && <ShieldAlert className="h-3 w-3" />}
                {riskLevel === 'LOW' && <CheckCircle2 className="h-3 w-3" />}
                {riskLevel} RISK
              </span>
            </div>
          </div>
        </div>

        {/* Live Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setLivePortalFlow((prev) => !prev)}
            aria-label={livePortalFlow ? 'Pause portal vein blood flow' : 'Start portal vein blood flow'}
            className={`flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              livePortalFlow
                ? 'border-sky-300 bg-sky-50 text-sky-800 shadow-2xs'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {livePortalFlow
              ? prefersReducedMotion
                ? 'Portal Inflow: Active (Static)'
                : 'Portal Inflow: Active'
              : 'Portal Inflow: Paused'}
          </button>

          {/* Steatosis Simulation Mode Picker */}
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
            {(['NORMAL', 'GRADE_1', 'GRADE_2_3'] as SteatosisGrade[]).map((grade) => (
              <button
                key={grade}
                type="button"
                onClick={() => setSteatosisManual(grade)}
                className={`min-h-[40px] rounded-md px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer ${
                  derivedSteatosisGrade === grade
                    ? grade === 'GRADE_2_3'
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : grade === 'GRADE_1'
                        ? 'bg-amber-400 text-slate-950 shadow-sm'
                        : 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900'
                }`}
              >
                {grade === 'NORMAL' ? 'Normal Liver' : grade === 'GRADE_1' ? 'Steatosis G1' : 'MASLD G2-3'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Asian-Indian Specific Visceral Adiposity Gauge (ICMR-INDIAB) */}
      <div className="my-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
          <div className="flex flex-wrap items-center gap-2">
            <Scale className="h-4 w-4 text-amber-600" />
            <span className="text-xs font-bold text-slate-900">
              ICMR-INDIAB Visceral Adiposity & Waist Threshold
            </span>
            <span className="rounded bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 border border-amber-200">
              South Asian Cutoffs
            </span>
          </div>

          {/* Gender Selector for Cutoff Reference */}
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[11px] font-medium text-slate-600">Sex:</span>
            <button
              type="button"
              onClick={() => setSelectedSex('male')}
              className={`min-h-[36px] min-w-[44px] rounded px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                selectedSex === 'male'
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              Male (&gt;90cm)
            </button>
            <button
              type="button"
              onClick={() => setSelectedSex('female')}
              className={`min-h-[36px] min-w-[44px] rounded px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                selectedSex === 'female'
                  ? 'bg-pink-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              Female (&gt;80cm)
            </button>
          </div>
        </div>

        {/* Waist Slider & Real-Time Alert */}
        <div className="mt-2.5 grid gap-3 sm:grid-cols-12 items-center">
          <div className="sm:col-span-8 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
              <span className="text-slate-700 font-medium">
                Waist Circumference:{' '}
                <strong className={isVisceralAdiposityHigh ? 'text-amber-700' : 'text-emerald-700'}>
                  {currentWaist} cm
                </strong>
              </span>
              <span className="text-[11px] font-mono text-slate-600">
                ICMR Threshold: &le;{icmrWaistCutoff} cm
              </span>
            </div>

            {/* Slider with Min 44px Touch Zone */}
            <div className="relative flex items-center py-2">
              <input
                type="range"
                min="65"
                max="125"
                value={currentWaist}
                onChange={(e) => setCurrentWaist(Number(e.target.value))}
                className="w-full accent-amber-600 cursor-pointer h-2 bg-slate-200 rounded-lg"
                aria-label="Waist circumference slider for ICMR-INDIAB threshold analysis"
              />
            </div>

            {/* Visual Gauge Bar */}
            <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full transition-all duration-300 ${
                  isVisceralAdiposityHigh
                    ? 'bg-gradient-to-r from-emerald-500 via-amber-500 to-rose-500'
                    : 'bg-emerald-500'
                }`}
                style={{
                  width: `${Math.min(100, Math.max(10, ((currentWaist - 65) / 60) * 100))}%`,
                }}
              />
            </div>
          </div>

          {/* Indicator Status Badge Right */}
          <div className="sm:col-span-4 rounded-lg bg-white p-2.5 border border-slate-200">
            {isVisceralAdiposityHigh ? (
              <div className="space-y-0.5">
                <span className="flex items-center gap-1 text-[11px] font-bold text-amber-800">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                  Central Obesity Alert (+{waistDelta} cm)
                </span>
                <p className="text-[10px] text-slate-600 leading-tight">
                  &gt;{icmrWaistCutoff} cm ICMR cutoff · Hepatic TG overload & insulin resistance risk
                </p>
              </div>
            ) : (
              <div className="space-y-0.5">
                <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Preserved Visceral Reserve
                </span>
                <p className="text-[10px] text-slate-600 leading-tight">
                  &le;{icmrWaistCutoff} cm ICMR limit · Preserved hepatic lipid balance
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main SVG Diagram Section */}
      <div className="relative flex items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-900 p-3">
        <svg
          viewBox="0 0 520 380"
          className="h-auto w-full max-h-[380px] select-none"
          role="img"
          aria-label="Interactive 2D anatomical diagram of Liver, Pancreas, Duodenum, Gallbladder, and Portal Vein"
        >
          <defs>
            {/* Healthy Normal Liver Gradient */}
            <linearGradient id="liverGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#b45309" />
              <stop offset="60%" stopColor="#92400e" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>

            {/* Grade 1 Steatosis Liver Gradient */}
            <linearGradient id="liverSteatosisGrade1Grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#d97706" />
              <stop offset="60%" stopColor="#b45309" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>

            {/* Grade 2-3 Steatosis (MASLD) Yellow-Ochre Greasy Liver Gradient */}
            <linearGradient id="liverSteatosisGrade2Grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#eab308" />
              <stop offset="45%" stopColor="#ca8a04" />
              <stop offset="100%" stopColor="#854d0e" />
            </linearGradient>

            {/* Pancreas Healthy Gradient */}
            <linearGradient id="pancreasGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fbbf24" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>

            {/* Pancreas Exhausted / Depleted Gradient */}
            <linearGradient id="pancreasExhaustedGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#e2e8f0" />
              <stop offset="40%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#94a3b8" />
            </linearGradient>

            <linearGradient id="duodenumGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fdba74" />
              <stop offset="100%" stopColor="#fb923c" />
            </linearGradient>

            <linearGradient id="gallbladderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>

            <linearGradient id="portalVeinGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="60%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#0369a1" />
            </linearGradient>

            {/* Microvesicular Lipid Droplet Pattern for Steatosis */}
            <pattern id="lipidDropletPattern" width="20" height="20" patternUnits="userSpaceOnUse">
              <circle cx="6" cy="6" r="2.5" fill="#fef08a" fillOpacity="0.75" />
              <circle cx="15" cy="14" r="3.2" fill="#fde047" fillOpacity="0.8" />
              <circle cx="16" cy="5" r="1.8" fill="#ffffff" fillOpacity="0.6" />
              <circle cx="5" cy="15" r="1.5" fill="#fef08a" fillOpacity="0.7" />
            </pattern>

            {/* Portal Flow Keyframe Animation */}
            <style>{`
              @keyframes portalStreamFlow {
                to { stroke-dashoffset: -32; }
              }
              .portal-flow-anim {
                stroke-dasharray: 6 8;
                animation: portalStreamFlow 1.1s linear infinite;
              }
              .portal-hormone-anim {
                stroke-dasharray: 4 6;
                animation: portalStreamFlow 0.85s linear infinite;
              }
              @keyframes lipidPulsing {
                0%, 100% { opacity: 0.75; transform: scale(1); }
                50% { opacity: 0.95; transform: scale(1.05); }
              }
              .lipid-droplet-glow {
                animation: lipidPulsing 2.5s ease-in-out infinite;
              }
              @media (prefers-reduced-motion: reduce) {
                .portal-flow-anim,
                .portal-hormone-anim,
                .lipid-droplet-glow {
                  animation: none !important;
                  stroke-dashoffset: 0 !important;
                }
              }
            `}</style>
          </defs>

          {/* Background grid markings */}
          <g opacity="0.1" stroke="#38bdf8" strokeWidth="0.5">
            <line x1="20" y1="190" x2="500" y2="190" strokeDasharray="4 4" />
            <line x1="260" y1="20" x2="260" y2="360" strokeDasharray="4 4" />
          </g>

          {/* 1. LIVER (Right & Left Lobes with Steatosis Mode & Hepatomegaly) */}
          <g
            id="target-liver"
            className="cursor-pointer transition-all duration-200"
            onClick={() => handleStructureClick('LIVER')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleStructureClick('LIVER');
            }}
            tabIndex={0}
            role="button"
            aria-label="Liver: Click to inspect hepatic glucose output and steatosis"
          >
            {/* Liver Contour: Expands when Grade 2-3 Steatosis (Hepatomegaly) */}
            <path
              d={
                derivedSteatosisGrade === 'GRADE_2_3'
                  ? /* Swollen hepatomegaly contour with rounded inferior borders */
                    `M 115 125
                     C 85 145, 50 170, 68 202
                     C 92 226, 150 216, 195 200
                     C 230 188, 275 204, 320 216
                     C 375 228, 442 195, 448 145
                     C 452 95, 385 62, 300 58
                     C 210 52, 140 86, 115 125 Z`
                  : /* Standard anatomical contour */
                    `M 120 130
                     C 90 145, 60 170, 75 195
                     C 95 215, 150 205, 195 190
                     C 230 180, 275 195, 320 205
                     C 370 215, 430 185, 435 145
                     C 440 95, 380 65, 300 60
                     C 210 55, 145 90, 120 130 Z`
              }
              fill={
                derivedSteatosisGrade === 'GRADE_2_3'
                  ? 'url(#liverSteatosisGrade2Grad)'
                  : derivedSteatosisGrade === 'GRADE_1'
                    ? 'url(#liverSteatosisGrade1Grad)'
                    : 'url(#liverGrad)'
              }
              stroke={
                activeId === 'LIVER'
                  ? '#38bdf8'
                  : derivedSteatosisGrade === 'GRADE_2_3'
                    ? '#facc15'
                    : isHighlighted('LIVER')
                      ? riskTheme.stroke
                      : '#78350f'
              }
              strokeWidth={activeId === 'LIVER' ? 3.5 : 2}
              className={isHighlighted('LIVER') && isPulsing && !prefersReducedMotion ? 'animate-pulse' : ''}
            />

            {/* Steatosis Micro/Macrovesicular Lipid Droplet Infiltration Overlay */}
            {derivedSteatosisGrade !== 'NORMAL' && (
              <g className="pointer-events-none">
                <path
                  d={
                    derivedSteatosisGrade === 'GRADE_2_3'
                      ? `M 115 125 C 85 145, 50 170, 68 202 C 92 226, 150 216, 195 200 C 230 188, 275 204, 320 216 C 375 228, 442 195, 448 145 C 452 95, 385 62, 300 58 C 210 52, 140 86, 115 125 Z`
                      : `M 120 130 C 90 145, 60 170, 75 195 C 95 215, 150 205, 195 190 C 230 180, 275 195, 320 205 C 370 215, 430 185, 435 145 C 440 95, 380 65, 300 60 C 210 55, 145 90, 120 130 Z`
                  }
                  fill="url(#lipidDropletPattern)"
                  opacity={derivedSteatosisGrade === 'GRADE_2_3' ? 0.95 : 0.55}
                />
                {/* Specific macrovesicular lipid vacuoles */}
                {derivedSteatosisGrade === 'GRADE_2_3' && (
                  <g className={prefersReducedMotion ? 'opacity-85' : 'lipid-droplet-glow'}>
                    <circle cx="340" cy="140" r="6" fill="#fef08a" stroke="#eab308" strokeWidth="1" />
                    <circle cx="365" cy="160" r="5" fill="#fef08a" stroke="#eab308" strokeWidth="1" />
                    <circle cx="300" cy="165" r="7" fill="#fef08a" stroke="#eab308" strokeWidth="1" />
                    <circle cx="150" cy="160" r="5.5" fill="#fef08a" stroke="#eab308" strokeWidth="1" />
                    <circle cx="175" cy="145" r="4.5" fill="#fef08a" stroke="#eab308" strokeWidth="1" />
                  </g>
                )}
              </g>
            )}

            {/* Falciform Ligament dividing line */}
            <path
              d="M 235 68 C 228 100, 215 140, 208 178"
              fill="none"
              stroke="#fde68a"
              strokeWidth="2"
              strokeDasharray="3 2"
              opacity="0.6"
            />
            <text x="320" y="110" fill="#fef3c7" fontSize="12" fontWeight="700" letterSpacing="0.5">
              Right Lobe
            </text>
            <text x="135" y="145" fill="#fef3c7" fontSize="11" fontWeight="600" opacity="0.9">
              Left Lobe
            </text>
            {derivedSteatosisGrade === 'GRADE_2_3' && (
              <text x="320" y="126" fill="#713f12" fontSize="10" fontWeight="bold">
                [MASLD: Hepatomegaly]
              </text>
            )}
          </g>

          {/* 2. GALLBLADDER & BILIARY DUCTS */}
          <g
            id="target-gallbladder"
            className="cursor-pointer transition-all duration-200"
            onClick={() => handleStructureClick('GALLBLADDER')}
            tabIndex={0}
            role="button"
            aria-label="Gallbladder and biliary tract"
          >
            <path
              d="M 265 185 C 262 205, 258 225, 255 245"
              fill="none"
              stroke="#10b981"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M 270 175
                 C 285 175, 298 190, 295 210
                 C 290 225, 275 230, 265 215
                 C 255 200, 260 178, 270 175 Z"
              fill="url(#gallbladderGrad)"
              stroke={activeId === 'GALLBLADDER' ? '#38bdf8' : '#059669'}
              strokeWidth={activeId === 'GALLBLADDER' ? 3 : 1.5}
            />
            <circle cx="280" cy="200" r="3" fill="#6ee7b7" opacity="0.8" />
          </g>

          {/* 3. PORTAL VEIN & VASCULAR BED WITH LIVE PARTICLE ANIMATION */}
          <g
            id="target-vascular"
            className="cursor-pointer transition-all duration-200"
            onClick={() => handleStructureClick('VASCULAR_BED')}
            tabIndex={0}
            role="button"
            aria-label="Portal vein and sinusoidal vascular bed"
          >
            {/* Main Portal Trunk */}
            <path
              d="M 225 320
                 C 228 290, 230 260, 232 230
                 C 234 200, 238 180, 242 160"
              fill="none"
              stroke="url(#portalVeinGrad)"
              strokeWidth="12"
              strokeLinecap="round"
            />
            {/* Splenic/Pancreatic Vein Confluence */}
            <path
              d="M 120 280 C 160 285, 200 290, 226 295"
              fill="none"
              stroke="#0284c7"
              strokeWidth="6"
              strokeLinecap="round"
              opacity="0.85"
            />
            {/* Right Hepatic Sinusoid Branch */}
            <path
              d="M 242 160 C 255 140, 275 130, 310 130"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            {/* Left Hepatic Sinusoid Branch */}
            <path
              d="M 242 160 C 230 145, 210 135, 185 138"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="4"
              strokeLinecap="round"
            />

            {/* LIVE PORTAL BLOOD FLOW PARTICLE ANIMATIONS */}
            {livePortalFlow && (
              <g className="pointer-events-none">
                {/* 1. Nutrient Stream along Main Portal Trunk */}
                <path
                  d="M 225 320 C 228 290, 230 260, 232 230 C 234 200, 238 180, 242 160"
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  className={prefersReducedMotion ? 'opacity-80' : 'portal-flow-anim opacity-90'}
                />
                {/* 2. Pancreatic Insulin Granule Stream entering from splenic vein */}
                <path
                  d="M 130 280 C 165 285, 200 290, 226 295 C 230 260, 236 200, 242 160"
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  className={prefersReducedMotion ? 'opacity-80' : 'portal-hormone-anim opacity-95'}
                />
                {/* 3. Dispersal into Right Sinusoids */}
                <path
                  d="M 242 160 C 255 140, 275 130, 310 130"
                  fill="none"
                  stroke="#e0f2fe"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  className={prefersReducedMotion ? 'opacity-80' : 'portal-flow-anim'}
                />
                {/* 4. Dispersal into Left Sinusoids */}
                <path
                  d="M 242 160 C 230 145, 210 135, 185 138"
                  fill="none"
                  stroke="#e0f2fe"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="portal-flow-anim"
                />
              </g>
            )}
          </g>

          {/* 4. DUODENUM (C-Loop) */}
          <g
            id="target-duodenum"
            className="cursor-pointer transition-all duration-200"
            onClick={() => handleStructureClick('DUODENUM')}
            tabIndex={0}
            role="button"
            aria-label="Duodenum C-loop"
          >
            <path
              d="M 210 215
                 C 260 210, 305 220, 315 255
                 C 325 295, 305 335, 255 340
                 C 215 345, 175 330, 165 315"
              fill="none"
              stroke="url(#duodenumGrad)"
              strokeWidth="24"
              strokeLinecap="round"
            />
            <path
              d="M 215 215 C 260 212, 300 222, 308 255 C 316 290, 298 330, 255 334 C 220 338, 180 326, 170 315"
              fill="none"
              stroke="#ea580c"
              strokeWidth="2"
              strokeDasharray="4 6"
              opacity="0.75"
            />
          </g>

          {/* 5. PANCREAS (Head, Body, Tail, Duct & Islet Clusters) */}
          <g
            id="target-pancreas"
            className="cursor-pointer transition-all duration-200"
            onClick={() => handleStructureClick('PANCREAS')}
            tabIndex={0}
            role="button"
            aria-label="Pancreas: Click to inspect beta-cell insulin secretion"
          >
            {/* Pancreatic Parenchyma */}
            <path
              d="M 270 245
                 C 285 260, 280 290, 255 300
                 C 240 305, 220 300, 210 285
                 C 195 275, 170 270, 140 265
                 C 105 260, 75 255, 60 248
                 C 55 240, 65 235, 80 238
                 C 115 245, 160 250, 195 255
                 C 215 252, 245 235, 270 245 Z"
              fill={isBetaExhausted ? 'url(#pancreasExhaustedGrad)' : 'url(#pancreasGrad)'}
              stroke={
                activeId === 'PANCREAS'
                  ? '#38bdf8'
                  : isBetaExhausted
                    ? '#94a3b8'
                    : isHighlighted('PANCREAS')
                      ? riskTheme.stroke
                      : '#b45309'
              }
              strokeWidth={activeId === 'PANCREAS' ? 3.5 : 2}
              className={isHighlighted('PANCREAS') && isPulsing && !prefersReducedMotion ? 'animate-pulse' : ''}
            />

            {/* Islet of Langerhans Beta-Cell Clusters */}
            {isBetaExhausted ? (
              /* Exhausted Beta-Cells: sparse degranulated islets with amyloid fibrils */
              <g className="pointer-events-none opacity-50">
                <circle cx="95" cy="245" r="1.5" fill="#94a3b8" />
                <circle cx="165" cy="258" r="1.5" fill="#94a3b8" />
                <circle cx="245" cy="275" r="2" fill="#94a3b8" />
                {/* Amyloid deposit lines */}
                <path d="M 125 252 L 135 256" stroke="#e11d48" strokeWidth="1" strokeDasharray="1 1" />
                <path d="M 195 262 L 205 266" stroke="#e11d48" strokeWidth="1" strokeDasharray="1 1" />
              </g>
            ) : (
              /* Healthy Beta-Cells: dense active secretory clusters */
              <g className="pointer-events-none">
                <circle cx="95" cy="245" r="2" fill="#ffffff" opacity="0.9" />
                <circle cx="130" cy="254" r="2.5" fill="#ffffff" opacity="0.9" />
                <circle cx="165" cy="258" r="2" fill="#ffffff" opacity="0.9" />
                <circle cx="205" cy="265" r="2.5" fill="#ffffff" opacity="0.9" />
                <circle cx="245" cy="275" r="3" fill="#ffffff" opacity="0.95" />
                <circle cx="258" cy="285" r="2" fill="#ffffff" opacity="0.8" />
              </g>
            )}

            {/* Main Pancreatic Duct */}
            <path
              d="M 68 244 C 110 249, 165 256, 215 262 C 235 265, 250 275, 256 285"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path d="M 120 250 L 125 245" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M 155 255 L 160 250" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M 185 258 L 190 252" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
          </g>

          {/* Callout Pins on SVG */}
          <g pointerEvents="none">
            <circle cx="350" cy="95" r="4" fill="#38bdf8" />
            <line x1="350" y1="95" x2="420" y2="70" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="2 2" />
            <text x="425" y="74" fill="#38bdf8" fontSize="11" fontWeight="700">
              LIVER
            </text>

            <circle cx="150" cy="256" r="4" fill="#fbbf24" />
            <line x1="150" y1="256" x2="110" y2="330" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="2 2" />
            <text x="45" y="345" fill="#fbbf24" fontSize="11" fontWeight="700">
              PANCREAS (Beta Cells)
            </text>

            <circle cx="235" cy="220" r="4" fill="#0284c7" />
            <line x1="235" y1="220" x2="360" y2="280" stroke="#0284c7" strokeWidth="1.5" strokeDasharray="2 2" />
            <text x="365" y="284" fill="#0284c7" fontSize="11" fontWeight="700">
              PORTAL VEIN
            </text>
          </g>
        </svg>
      </div>

      {/* Anatomical Structure Selector Bar (Placed cleanly below SVG to avoid covering pancreas/duodenum) */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-2">
        {(['LIVER', 'PANCREAS', 'VASCULAR_BED', 'DUODENUM', 'GALLBLADDER'] as MetabolicTarget[]).map((id) => {
          const isSel = activeId === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleStructureClick(id)}
              className={`min-h-[40px] rounded-lg px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider transition cursor-pointer ${
                isSel
                  ? 'bg-sky-700 text-white shadow-xs'
                  : isHighlighted(id)
                    ? 'bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {id.replace('_', ' ')}
            </button>
          );
        })}
      </div>

      {/* Beta-Cell Secretion Micro-View & Secretory Kinetics Card */}
      <div className="mt-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
          <div className="flex items-center gap-2">
            <Dna className="h-4 w-4 text-amber-600" />
            <h5 className="text-sm font-bold text-slate-900">
              Beta-Cell Secretory Dynamics: Biphasic Exocytosis vs Exhaustion
            </h5>
          </div>

          <button
            type="button"
            onClick={() => setBetaCellExhaustedState((prev) => (prev === null ? !isBetaExhausted : !prev))}
            className={`flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold transition-all cursor-pointer ${
              isBetaExhausted
                ? 'bg-rose-50 text-rose-800 border border-rose-300 hover:bg-rose-100'
                : 'bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100'
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            {isBetaExhausted ? 'State: Secretory Exhaustion (T2D)' : 'State: Healthy Biphasic Pool'}
          </button>
        </div>

        {/* Micro-view details: Biphasic Curve SVG + Secretory Reservoirs */}
        <div className="mt-3 grid gap-3 sm:grid-cols-12 items-center">
          {/* Biphasic Secretory Curve Graphic */}
          <div className="sm:col-span-6 rounded-lg bg-slate-900 p-2.5 border border-slate-200">
            <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
              <span>Insulin Secretion Rate (pmol/min)</span>
              <span className="font-mono text-[10px]">Oral Glucose Challenge</span>
            </div>

            <svg viewBox="0 0 240 70" className="h-16 w-full">
              <defs>
                <linearGradient id="curveFillGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                </linearGradient>
              </defs>
              {/* Axes */}
              <line x1="20" y1="60" x2="230" y2="60" stroke="#334155" strokeWidth="1" />
              <line x1="20" y1="10" x2="20" y2="60" stroke="#334155" strokeWidth="1" />

              {/* Healthy Biphasic Curve: Sharp Phase 1 Peak (5-10 min) + Phase 2 Plateau */}
              {!isBetaExhausted ? (
                <g>
                  <path
                    d="M 20 58
                       C 28 55, 34 14, 42 14
                       C 48 14, 55 42, 65 42
                       C 90 40, 150 42, 220 56"
                    fill="url(#curveFillGrad)"
                    stroke="#38bdf8"
                    strokeWidth="2.5"
                  />
                  <circle cx="42" cy="14" r="3" fill="#38bdf8" />
                  <text x="44" y="26" fill="#38bdf8" fontSize="8" fontWeight="bold">
                    Phase 1 (RRP)
                  </text>
                  <text x="120" y="38" fill="#94a3b8" fontSize="8">
                    Phase 2 (Reserve)
                  </text>
                </g>
              ) : (
                /* Blunted Exhausted Curve: Flat low output */
                <g>
                  <path
                    d="M 20 58
                       C 40 54, 70 50, 120 50
                       C 170 50, 200 54, 220 57"
                    fill="none"
                    stroke="#f43f5e"
                    strokeWidth="2"
                    strokeDasharray="3 2"
                  />
                  <text x="45" y="44" fill="#f43f5e" fontSize="8" fontWeight="bold">
                    Blunted 1st Phase (&lt;15%)
                  </text>
                </g>
              )}
              <text x="210" y="68" fill="#94a3b8" fontSize="7">
                120m
              </text>
              <text x="20" y="68" fill="#94a3b8" fontSize="7">
                0m
              </text>
            </svg>
          </div>

          {/* Secretory Reservoir Metrics */}
          <div className="sm:col-span-6 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="text-slate-600 font-medium">Beta-Cell Functional Capacity (HOMA-B):</span>
              <span className={`font-mono font-bold ${isBetaExhausted ? 'text-rose-700' : 'text-emerald-700'}`}>
                {isBetaExhausted ? '28% (Severe Depletion)' : '96% (Intact Reserve)'}
              </span>
            </div>

            <div className={`rounded-lg p-2.5 border text-[11px] leading-relaxed ${
              isBetaExhausted ? 'bg-rose-50 border-rose-200' : 'bg-emerald-50 border-emerald-200'
            }`}>
              {isBetaExhausted ? (
                <p className="text-rose-900">
                  <strong className="text-rose-950 font-semibold">Exhausted State: </strong>
                  RRP granule depletion · ER stress & IAPP fibril precipitation · Impaired postprandial glucose disposal.
                </p>
              ) : (
                <p className="text-emerald-900">
                  <strong className="text-emerald-950 font-semibold">Healthy Biphasic Secretion: </strong>
                  Pre-docked first-phase exocytosis (5–10 min) via K_ATP/GLUT-2 · Immediate hepatic gluconeogenesis (HGO) suppression.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Detail Explanation Card for Selected Structure */}
      {!compact && selectedDetail && (
        <div className="mt-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 transition-all">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono font-bold text-sky-700 uppercase tracking-wider">
                  Target: {selectedDetail.id}
                </span>
                <span className="text-xs text-slate-400">·</span>
                <span className="text-xs font-semibold text-amber-800">{selectedDetail.subheading}</span>
              </div>
              <h5 className="mt-0.5 text-sm font-semibold text-slate-900">{selectedDetail.name}</h5>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">
              {isHighlighted(selectedDetail.id) ? 'Risk Trigger' : 'Baseline'}
            </div>
          </div>

          <div className="mt-2.5 grid gap-2 sm:grid-cols-2 text-xs">
            <div className="rounded-lg bg-white p-2.5 border border-slate-200">
              <span className="font-semibold text-slate-900 flex items-center gap-1">
                <Info className="h-3.5 w-3.5 text-sky-600" />
                Physiological Mechanism
              </span>
              <p className="mt-1 text-slate-600 leading-relaxed text-[11px]">
                {selectedDetail.physiologicalRole}
              </p>
            </div>

            <div className="rounded-lg bg-amber-50 p-2.5 border border-amber-200">
              <span className="font-semibold text-amber-900 flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                Insulin Resistance & Screening Signal
              </span>
              <p className="mt-1 text-amber-900/90 leading-relaxed text-[11px]">
                {selectedDetail.clinicalSignificance}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PancreasLiverDiagram;
