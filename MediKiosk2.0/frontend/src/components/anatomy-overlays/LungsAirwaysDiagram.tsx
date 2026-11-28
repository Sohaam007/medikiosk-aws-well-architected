import React, { useState } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';
import {
  Wind,
  Play,
  Pause,
  AlertCircle,
  Info,
  ShieldAlert,
  Flame,
  Activity,
  Layers,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

export type RespiratoryTarget = 'TRACHEA' | 'BRONCHI' | 'LUNGS' | 'ALVEOLI' | 'CARINA';
export type ObstructionSeverity = 'NONE' | 'MILD' | 'MODERATE' | 'SEVERE';
export type RespiratoryDiagramView = 'OVERVIEW' | 'LUMEN_CROSS_SECTION' | 'ALVEOLAR_DIFFUSION';

export interface LungsAirwaysDiagramProps {
  highlightTargets?: string[];
  riskLevel?: 'LOW' | 'MODERATE' | 'ELEVATED' | 'CRITICAL';
  obstructionSeverity?: ObstructionSeverity;
  onObstructionSeverityChange?: (severity: ObstructionSeverity) => void;
  airflowAnimation?: boolean;
  onToggleAirflow?: () => void;
  tidalBreathing?: boolean;
  onToggleTidalBreathing?: () => void;
  biomassExposure?: boolean;
  onToggleBiomassExposure?: () => void;
  spO2?: number;
  selectedStructureId?: RespiratoryTarget | null;
  onSelectStructure?: (structure: RespiratoryTarget) => void;
  className?: string;
  compact?: boolean;
}

interface StructureDetail {
  id: RespiratoryTarget;
  name: string;
  subheading: string;
  physiologicalRole: string;
  clinicalSignificance: string;
  spO2Impact: string;
  normalStatus: string;
}

const RESPIRATORY_STRUCTURES: Record<RespiratoryTarget, StructureDetail> = {
  TRACHEA: {
    id: 'TRACHEA',
    name: 'Trachea & Central Airways',
    subheading: 'Central Tracheobronchial Conduits',
    physiologicalRole: 'Cartilaginous conduit conducting humidified, filtered air with ciliated epithelium.',
    clinicalSignificance: 'Stridor, dynamic airway collapse, or foreign obstruction impeding inspiratory flow.',
    spO2Impact: 'Central airway obstruction causes acute hypoxemic desaturation.',
    normalStatus: 'Patent midline lumen with intact mucociliary clearance.',
  },
  BRONCHI: {
    id: 'BRONCHI',
    name: 'Bronchial Tree & Segmental Bronchioles',
    subheading: 'Bronchial Tree & Resistance Airways',
    physiologicalRole: 'Smooth muscle-lined conduits branching to modulate dynamic airway resistance.',
    clinicalSignificance: 'Bronchospasm, goblet cell hyperplasia, mucus plugging, and asthma/COPD airflow limitation.',
    spO2Impact: 'Elevated resistance worsens work of breathing and V/Q mismatch.',
    normalStatus: 'Compliant smooth muscle caliber with laminar airflow.',
  },
  LUNGS: {
    id: 'LUNGS',
    name: 'Lung Parenchyma (5 Anatomical Lobes)',
    subheading: 'Lung Parenchyma (5 Anatomical Lobes)',
    physiologicalRole: '5 anatomical lobes (3 right, 2 left); elastic recoil governs passive exhalation.',
    clinicalSignificance: 'Lobar consolidation, emphysematous bullae, alveolar destruction, and hyperinflation.',
    spO2Impact: 'Surface area loss degrades diffusing capacity (DLCO) and arterial saturation.',
    normalStatus: 'Symmetric chest excursion with clear vesicular breath sounds.',
  },
  ALVEOLI: {
    id: 'ALVEOLI',
    name: 'Alveolar-Capillary Gas Exchange Sacs',
    subheading: 'Alveolar-Capillary Gas Exchange Sacs',
    physiologicalRole: 'Alveolar-capillary units with Type I/II pneumocytes across 0.5 µm diffusion barrier.',
    clinicalSignificance: 'Pulmonary edema, exudates, and interstitial fibrosis impeding gas exchange.',
    spO2Impact: 'Alveolar flooding or septal thickening drops resting SpO2 < 92%.',
    normalStatus: 'Thin 0.5 µm barrier with rapid capillary erythrocyte oxygenation.',
  },
  CARINA: {
    id: 'CARINA',
    name: 'Carina Bifurcation & Irritant Reflex',
    subheading: 'Carina Bifurcation & Vagal Cough Reflex',
    physiologicalRole: 'Cartilaginous bifurcation at T4-T5 with dense sensory vagal cough receptors.',
    clinicalSignificance: 'Impaction site for biomass smoke soot and dust triggering reflex bronchospasm.',
    spO2Impact: 'Severe paroxysmal coughing triggers transient desaturation.',
    normalStatus: 'Sharp carina keel with responsive protective cough reflex.',
  },
};

export const LungsAirwaysDiagram: React.FC<LungsAirwaysDiagramProps> = ({
  highlightTargets = ['LUNGS', 'BRONCHI'],
  riskLevel = 'LOW',
  obstructionSeverity = 'NONE',
  onObstructionSeverityChange,
  airflowAnimation = true,
  onToggleAirflow,
  tidalBreathing = true,
  onToggleTidalBreathing,
  biomassExposure = false,
  onToggleBiomassExposure,
  spO2 = 96,
  selectedStructureId,
  onSelectStructure,
  className = '',
  compact = false,
}) => {
  const [internalView, setInternalView] = useState<RespiratoryDiagramView>('OVERVIEW');
  const [internalSelected, setInternalSelected] = useState<RespiratoryTarget>('LUNGS');
  const [internalAirflow, setInternalAirflow] = useState<boolean>(airflowAnimation);
  const [internalBreathing, setInternalBreathing] = useState<boolean>(tidalBreathing);
  const [internalBiomass, setInternalBiomass] = useState<boolean>(biomassExposure);
  const [internalObstruction, setInternalObstruction] = useState<ObstructionSeverity>(obstructionSeverity);
  const [internalSpO2, setInternalSpO2] = useState<number>(spO2);

  const activeId = selectedStructureId !== undefined ? selectedStructureId : internalSelected;
  const isAirflowActive = onToggleAirflow ? airflowAnimation : internalAirflow;
  const isBreathingActive = onToggleTidalBreathing ? tidalBreathing : internalBreathing;
  const isBiomassActive = onToggleBiomassExposure ? biomassExposure : internalBiomass;
  const currentObstruction = onObstructionSeverityChange ? obstructionSeverity : internalObstruction;
  const currentSpO2 = spO2 !== undefined ? spO2 : internalSpO2;

  const normalizedTargets = highlightTargets.map((t) => t.toUpperCase());
  const isHighlighted = (id: RespiratoryTarget) => normalizedTargets.includes(id);

  const handleStructureClick = (id: RespiratoryTarget) => {
    setInternalSelected(id);
    onSelectStructure?.(id);
  };

  const handleSeverityChange = (sev: ObstructionSeverity) => {
    setInternalObstruction(sev);
    onObstructionSeverityChange?.(sev);
  };

  const toggleAirflow = () => {
    if (onToggleAirflow) onToggleAirflow();
    else setInternalAirflow((prev) => !prev);
  };

  const toggleBreathing = () => {
    if (onToggleTidalBreathing) onToggleTidalBreathing();
    else setInternalBreathing((prev) => !prev);
  };

  const toggleBiomass = () => {
    if (onToggleBiomassExposure) onToggleBiomassExposure();
    else setInternalBiomass((prev) => !prev);
  };

  const getObstructionColor = (sev: ObstructionSeverity) => {
    switch (sev) {
      case 'SEVERE':
        return {
          bg: 'bg-rose-600 text-white',
          border: 'border-rose-400',
          text: 'text-rose-700',
          badge: 'border-rose-300 bg-rose-50 text-rose-800',
          desc: 'FEV1 < 50% · Severe air trapping & mucus plugging',
          resistance: '16x - 64x Normal Resistance',
          lumenPercent: '20%',
        };
      case 'MODERATE':
        return {
          bg: 'bg-amber-600 text-white',
          border: 'border-amber-400',
          text: 'text-amber-700',
          badge: 'border-amber-300 bg-amber-50 text-amber-800',
          desc: 'FEV1 50-79% · Hypertrophied muscle & mucosal edema',
          resistance: '4x Normal Resistance',
          lumenPercent: '45%',
        };
      case 'MILD':
        return {
          bg: 'bg-sky-600 text-white',
          border: 'border-sky-400',
          text: 'text-sky-700',
          badge: 'border-sky-300 bg-sky-50 text-sky-800',
          desc: 'FEV1 ≥ 80% · Early small airway bronchospasm',
          resistance: '1.8x Normal Resistance',
          lumenPercent: '70%',
        };
      case 'NONE':
      default:
        return {
          bg: 'bg-emerald-600 text-white',
          border: 'border-emerald-400',
          text: 'text-emerald-700',
          badge: 'border-emerald-300 bg-emerald-50 text-emerald-800',
          desc: 'FEV1/FVC Normal · Laminar patent airways',
          resistance: '1.0x Baseline Resistance',
          lumenPercent: '100%',
        };
    }
  };

  const obsTheme = getObstructionColor(currentObstruction);
  const selectedDetail = (activeId && RESPIRATORY_STRUCTURES[activeId]) || RESPIRATORY_STRUCTURES.LUNGS;
  const prefersReducedMotion = usePrefersReducedMotion();

  const isDiffusionImpaired = currentSpO2 < 92;

  return (
    <div
      className={`relative flex flex-col rounded-2xl border border-slate-200 bg-white ${compact ? 'p-3' : 'p-4'} text-slate-900 shadow-sm ${className}`}
    >
      {/* Dynamic Keyframe Injections */}
      <style>{`
        @keyframes lungTidalExpansion {
          0% {
            transform: scale(1) translateY(0);
          }
          40% {
            transform: scale(1.042) translateY(-2.5px);
          }
          50% {
            transform: scale(1.042) translateY(-2.5px);
          }
          90% {
            transform: scale(0.995) translateY(0.5px);
          }
          100% {
            transform: scale(1) translateY(0);
          }
        }
        .lung-breathing-motion {
          transform-origin: 270px 220px;
          animation: lungTidalExpansion 3.8s ease-in-out infinite;
        }
        @keyframes airwayPulse {
          0% { stroke-width: 9px; }
          40% { stroke-width: 11.5px; }
          100% { stroke-width: 9px; }
        }
        .airway-dynamic-pulse {
          animation: airwayPulse 3.8s ease-in-out infinite;
        }
        @keyframes flowDashAnim {
          to { stroke-dashoffset: -48; }
        }
        .airflow-dash {
          stroke-dasharray: 6 8;
          animation: flowDashAnim 1.1s linear infinite;
        }
        @keyframes rbcCapillaryFlow {
          0% { transform: translateX(0); }
          100% { transform: translateX(260px); }
        }
        .rbc-flow-motion {
          animation: rbcCapillaryFlow 3.4s linear infinite;
        }
        @keyframes o2DiffusionPulse {
          0% { opacity: 0.2; transform: translateY(0); }
          50% { opacity: 1; transform: translateY(22px); }
          100% { opacity: 0.1; transform: translateY(44px); }
        }
        .o2-diffuse {
          animation: o2DiffusionPulse 1.8s ease-in infinite;
        }
        @keyframes co2DiffusionPulse {
          0% { opacity: 0.2; transform: translateY(0); }
          50% { opacity: 1; transform: translateY(-22px); }
          100% { opacity: 0.1; transform: translateY(-44px); }
        }
        .co2-diffuse {
          animation: co2DiffusionPulse 1.8s ease-in infinite;
        }
        @keyframes sootDrift {
          0% { transform: translateY(0) scale(1); opacity: 0.6; }
          50% { transform: translateY(8px) scale(1.1); opacity: 0.9; }
          100% { transform: translateY(0) scale(1); opacity: 0.6; }
        }
        .soot-drift-motion {
          animation: sootDrift 2.5s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .lung-breathing-motion,
          .airway-dynamic-pulse,
          .airflow-dash,
          .rbc-flow-motion,
          .o2-diffuse,
          .co2-diffuse,
          .soot-drift-motion {
            animation: none !important;
            stroke-dashoffset: 0 !important;
          }
        }
      `}</style>

      {/* Header Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700 ring-1 ring-cyan-200">
            <Wind className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold tracking-tight text-slate-900">
                PulmoVision™ 2D Respiratory & Airway Dynamics
              </h3>
              <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${obsTheme.badge}`}>
                {currentObstruction} OBSTRUCTION
              </span>
              <span
                className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                  currentSpO2 < 92
                    ? `border-rose-300 bg-rose-50 text-rose-800 ${prefersReducedMotion ? '' : 'animate-pulse'}`
                    : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                }`}
              >
                SpO2 {currentSpO2}% {currentSpO2 < 92 ? '(Diffusion Impairment)' : '(Optimal)'}
              </span>
            </div>
          </div>
        </div>

        {/* View Switcher Tabs (Min 44px Touch Targets) */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setInternalView('OVERVIEW')}
            className={`flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-all cursor-pointer ${
              internalView === 'OVERVIEW'
                ? 'bg-cyan-600 text-white shadow-sm font-bold'
                : 'text-slate-700 hover:bg-white hover:text-slate-900'
            }`}
            aria-label="Switch to 2D Respiratory Overview"
          >
            <Wind className="h-4 w-4" />
            <span>Overview</span>
          </button>

          <button
            type="button"
            onClick={() => setInternalView('LUMEN_CROSS_SECTION')}
            className={`flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-all cursor-pointer ${
              internalView === 'LUMEN_CROSS_SECTION'
                ? 'bg-amber-500 text-slate-950 shadow-sm font-bold'
                : 'text-slate-700 hover:bg-white hover:text-slate-900'
            }`}
            aria-label="Switch to Airway Lumen Cross-Section Visualizer"
          >
            <Layers className="h-4 w-4" />
            <span>Airway Lumen</span>
          </button>

          <button
            type="button"
            onClick={() => setInternalView('ALVEOLAR_DIFFUSION')}
            className={`flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-all cursor-pointer ${
              internalView === 'ALVEOLAR_DIFFUSION'
                ? 'bg-sky-600 text-white shadow-sm font-bold'
                : 'text-slate-700 hover:bg-white hover:text-slate-900'
            }`}
            aria-label="Switch to Alveolar Gas Diffusion Micro-View"
          >
            <Sparkles className="h-4 w-4" />
            <span>Alveolar Diffusion</span>
          </button>
        </div>
      </div>

      {/* Secondary Controls Bar: Tidal Breathing, Airflow, Biomass Toggle */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {/* Tidal Breathing Toggle Button */}
          <button
            type="button"
            onClick={toggleBreathing}
            className={`flex min-h-[44px] items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-all cursor-pointer ${
              isBreathingActive
                ? 'border-cyan-300 bg-cyan-50 text-cyan-900 shadow-2xs'
                : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
            }`}
            aria-label={isBreathingActive ? 'Pause live tidal breathing' : 'Start live tidal breathing'}
          >
            <Activity className={`h-4 w-4 ${isBreathingActive && !prefersReducedMotion ? 'animate-pulse text-cyan-600' : isBreathingActive ? 'text-cyan-600' : ''}`} />
            <span>
              {isBreathingActive
                ? prefersReducedMotion
                  ? 'Tidal Breathing: ON (Static)'
                  : 'Tidal Breathing: ON'
                : 'Tidal Breathing: PAUSED'}
            </span>
          </button>

          {/* Airflow Particles Toggle */}
          <button
            type="button"
            onClick={toggleAirflow}
            className={`flex min-h-[44px] items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-all cursor-pointer ${
              isAirflowActive
                ? 'border-sky-300 bg-sky-50 text-sky-900 shadow-2xs'
                : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
            }`}
            aria-label={isAirflowActive ? 'Pause airflow particles' : 'Start airflow particles'}
          >
            {isAirflowActive ? (
              <>
                <Pause className="h-4 w-4 text-sky-600" />
                <span>Airflow: Active</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 text-slate-500" />
                <span>Airflow: Paused</span>
              </>
            )}
          </button>

          {/* Biomass / Chulha Smoke & Occupational Dust Toggle */}
          <button
            type="button"
            onClick={toggleBiomass}
            className={`flex min-h-[44px] items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-all cursor-pointer ${
              isBiomassActive
                ? 'border-amber-400 bg-amber-50 text-amber-900 ring-1 ring-amber-300 shadow-2xs'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
            }`}
            aria-label="Toggle Biomass / Chulha smoke & occupational dust accumulation"
          >
            <Flame className={`h-4 w-4 ${isBiomassActive && !prefersReducedMotion ? 'text-amber-600 animate-bounce' : isBiomassActive ? 'text-amber-600' : 'text-slate-500'}`} />
            <span>
              {isBiomassActive
                ? 'Biomass PM2.5 & Dust: ACTIVE'
                : 'Biomass PM2.5 & Occupational Dust Exposure'}
            </span>
          </button>
        </div>

        {/* Live Breathing Rhythm Badge */}
        {isBreathingActive && (
          <div className="flex items-center gap-2 rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 text-[11px] font-medium text-cyan-900">
            <span className="relative flex h-2 w-2">
              {!prefersReducedMotion && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-500 opacity-75" />
              )}
              <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-600" />
            </span>
            <span>Respiratory Rate (RR): ~14 bpm · Inhalation / Exhalation Cycle</span>
          </div>
        )}
      </div>

      {/* Main Grid: Stacked Full-Width SVG Canvas + Clinical Inspector Below */}
      <div className="grid grid-cols-1 gap-4">
        {/* VIEW 1: ANATOMY OVERVIEW (Tidal Breathing + Lobes + Biomass Dust Overlay) */}
        {internalView === 'OVERVIEW' && (
          <div className="flex flex-col gap-2.5">
            <div className="relative flex items-center justify-center rounded-xl border border-slate-200 bg-slate-900 p-3 min-h-[340px]">
            {/* Background Grid Accent */}
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#0284c70a_1px,transparent_1px),linear-gradient(to_bottom,#0284c70a_1px,transparent_1px)] bg-[size:16px_16px]" />

            <svg
              viewBox="0 0 540 420"
              className="h-full w-full select-none"
              style={{ filter: 'drop-shadow(0 10px 25px rgba(0,0,0,0.6))' }}
              aria-label="2D anatomical diagram of respiratory tract with Trachea, Bronchi, 5-lobed Lungs, and Alveoli"
            >
              <defs>
                <linearGradient id="lungRightGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#0284c7" stopOpacity="0.85" />
                  <stop offset="60%" stopColor="#0369a1" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#0c4a6e" stopOpacity="0.95" />
                </linearGradient>

                <linearGradient id="lungLeftGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#0284c7" stopOpacity="0.85" />
                  <stop offset="60%" stopColor="#0369a1" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#0c4a6e" stopOpacity="0.95" />
                </linearGradient>

                <linearGradient id="lungHighlightGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.9" />
                  <stop offset="60%" stopColor="#d97706" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#b45309" stopOpacity="0.95" />
                </linearGradient>

                <linearGradient id="tracheaGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="50%" stopColor="#bae6fd" />
                  <stop offset="100%" stopColor="#38bdf8" />
                </linearGradient>

                <filter id="airGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>

                <filter id="biomassSootGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="2.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Background Reference Lines */}
              <g opacity="0.08" stroke="#38bdf8" strokeWidth="0.5">
                <line x1="20" y1="210" x2="520" y2="210" strokeDasharray="4 4" />
                <line x1="270" y1="20" x2="270" y2="400" strokeDasharray="4 4" />
              </g>

              {/* Thoracic Diaphragmatic Base (moves synchronously with breathing) */}
              <path
                d="M 80 370 C 180 340, 270 355, 360 340 C 420 350, 460 370, 460 370"
                fill="none"
                stroke="#334155"
                strokeWidth="2.5"
                strokeDasharray="4 4"
                opacity="0.5"
              />

              {/* LUNGS PARENCHYMA GROUP (Wrapped in Live Breathing Animation) */}
              <g className={isBreathingActive && !prefersReducedMotion ? 'lung-breathing-motion' : ''}>
                {/* 1. RIGHT LUNG (3 Lobes: Superior, Middle, Inferior) */}
                <g
                  id="target-right-lung"
                  className="cursor-pointer transition-all duration-200"
                  onClick={() => handleStructureClick('LUNGS')}
                  tabIndex={0}
                  role="button"
                  aria-label="Right lung (Superior, Middle, Inferior lobes)"
                >
                  <path
                    d="M 230 110
                       C 215 80, 185 70, 160 85
                       C 130 100, 105 140, 95 190
                       C 85 240, 95 295, 110 330
                       C 130 355, 180 350, 220 335
                       C 235 320, 240 280, 238 230
                       C 235 180, 240 130, 230 110 Z"
                    fill={
                      isHighlighted('LUNGS') && (riskLevel === 'CRITICAL' || riskLevel === 'ELEVATED')
                        ? 'url(#lungHighlightGrad)'
                        : 'url(#lungRightGrad)'
                    }
                    stroke={activeId === 'LUNGS' ? '#38bdf8' : isHighlighted('LUNGS') ? '#f59e0b' : '#0369a1'}
                    strokeWidth={activeId === 'LUNGS' ? 3.5 : 1.5}
                  />

                  {/* Horizontal Fissure */}
                  <path
                    d="M 98 185 C 130 190, 175 195, 235 190"
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth="2"
                    strokeDasharray="3 2"
                    opacity="0.8"
                  />
                  {/* Oblique Fissure */}
                  <path
                    d="M 125 145 C 160 210, 190 270, 215 330"
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth="2"
                    strokeDasharray="3 2"
                    opacity="0.8"
                  />

                  <text x="145" y="140" fill="#bae6fd" fontSize="10" fontWeight="700" opacity="0.9">
                    R. Superior
                  </text>
                  <text x="110" y="235" fill="#bae6fd" fontSize="10" fontWeight="700" opacity="0.9">
                    R. Middle
                  </text>
                  <text x="145" y="315" fill="#bae6fd" fontSize="10" fontWeight="700" opacity="0.9">
                    R. Inferior
                  </text>
                </g>

                {/* 2. LEFT LUNG (2 Lobes: Superior, Inferior + Cardiac Notch) */}
                <g
                  id="target-left-lung"
                  className="cursor-pointer transition-all duration-200"
                  onClick={() => handleStructureClick('LUNGS')}
                  tabIndex={0}
                  role="button"
                  aria-label="Left lung (Superior, Inferior lobes with cardiac notch)"
                >
                  <path
                    d="M 310 110
                       C 325 80, 355 70, 380 85
                       C 410 100, 435 140, 445 190
                       C 455 240, 445 295, 430 330
                       C 410 355, 360 350, 320 335
                       C 305 320, 300 290, 290 260
                       C 275 220, 285 170, 305 130
                       C 308 120, 308 115, 310 110 Z"
                    fill={
                      isHighlighted('LUNGS') && (riskLevel === 'CRITICAL' || riskLevel === 'ELEVATED')
                        ? 'url(#lungHighlightGrad)'
                        : 'url(#lungLeftGrad)'
                    }
                    stroke={activeId === 'LUNGS' ? '#38bdf8' : isHighlighted('LUNGS') ? '#f59e0b' : '#0369a1'}
                    strokeWidth={activeId === 'LUNGS' ? 3.5 : 1.5}
                  />

                  {/* Left Oblique Fissure */}
                  <path
                    d="M 415 145 C 380 210, 350 270, 325 330"
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth="2"
                    strokeDasharray="3 2"
                    opacity="0.8"
                  />
                  {/* Cardiac Notch outline */}
                  <path
                    d="M 285 220 C 275 235, 275 250, 290 265"
                    fill="none"
                    stroke="#f43f5e"
                    strokeWidth="2"
                    strokeDasharray="3 3"
                    opacity="0.8"
                  />

                  <text x="350" y="140" fill="#bae6fd" fontSize="10" fontWeight="700" opacity="0.9">
                    L. Superior
                  </text>
                  <text x="350" y="300" fill="#bae6fd" fontSize="10" fontWeight="700" opacity="0.9">
                    L. Inferior
                  </text>
                  <text x="245" y="245" fill="#fda4af" fontSize="9" fontWeight="600" opacity="0.85">
                    Cardiac Notch
                  </text>
                </g>
              </g>

              {/* 3. CENTRAL TRACHEA with cartilaginous C-rings */}
              <g
                id="target-trachea"
                className="cursor-pointer transition-all duration-200"
                onClick={() => handleStructureClick('TRACHEA')}
                tabIndex={0}
                role="button"
                aria-label="Trachea central conduit"
              >
                {/* Main Trachea Tube */}
                <rect
                  x="256"
                  y="40"
                  width="28"
                  height="115"
                  rx="4"
                  fill="url(#tracheaGrad)"
                  stroke={activeId === 'TRACHEA' ? '#38bdf8' : isHighlighted('TRACHEA') ? '#f59e0b' : '#0284c7'}
                  strokeWidth={activeId === 'TRACHEA' ? 3 : 1.5}
                />
                {/* Cartilaginous C-rings */}
                {[50, 62, 74, 86, 98, 110, 122, 134, 146].map((y) => (
                  <line
                    key={y}
                    x1="258"
                    y1={y}
                    x2="282"
                    y2={y}
                    stroke="#0284c7"
                    strokeWidth="2"
                    strokeLinecap="round"
                    opacity="0.8"
                  />
                ))}
                {/* Larynx top crest */}
                <polygon points="252,40 288,40 278,25 262,25" fill="#38bdf8" opacity="0.9" />
                <text x="270" y="20" textAnchor="middle" fill="#bae6fd" fontSize="9" fontWeight="700">
                  Larynx / Carina
                </text>
              </g>

              {/* 4. CARINA & BRONCHIAL TREE */}
              <g
                id="target-bronchi"
                className="cursor-pointer transition-all duration-200"
                onClick={() => handleStructureClick('BRONCHI')}
                tabIndex={0}
                role="button"
                aria-label="Carina and Bronchial Tree"
              >
                {/* Carina bifurcation keel */}
                <path
                  d="M 256 155 L 270 170 L 284 155 Z"
                  fill="#0369a1"
                  stroke="#38bdf8"
                  strokeWidth="1.5"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleStructureClick('CARINA');
                  }}
                />

                {/* Right Mainstem Bronchus (dynamic diameter pulse) */}
                <path
                  d="M 260 160 C 240 180, 205 195, 170 205"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="10"
                  strokeLinecap="round"
                  className={isBreathingActive && !prefersReducedMotion ? 'airway-dynamic-pulse' : ''}
                />
                {/* Right arborization */}
                <path
                  d="M 195 190 C 180 170, 160 160, 145 155"
                  fill="none"
                  stroke="#67e8f9"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <path
                  d="M 180 200 C 160 220, 145 235, 130 250"
                  fill="none"
                  stroke="#67e8f9"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <path
                  d="M 170 205 C 160 230, 160 270, 155 300"
                  fill="none"
                  stroke="#67e8f9"
                  strokeWidth="4"
                  strokeLinecap="round"
                />

                {/* Left Mainstem Bronchus */}
                <path
                  d="M 280 160 C 305 180, 340 195, 375 205"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="9"
                  strokeLinecap="round"
                  className={isBreathingActive && !prefersReducedMotion ? 'airway-dynamic-pulse' : ''}
                />
                {/* Left arborization */}
                <path
                  d="M 345 190 C 360 170, 380 160, 395 155"
                  fill="none"
                  stroke="#67e8f9"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <path
                  d="M 360 200 C 380 220, 395 240, 410 260"
                  fill="none"
                  stroke="#67e8f9"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
                <path
                  d="M 370 205 C 380 230, 380 270, 385 300"
                  fill="none"
                  stroke="#67e8f9"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </g>

              {/* 5. AIRFLOW ANIMATION PARTICLES */}
              {isAirflowActive && (
                <g pointerEvents="none">
                  {/* Tracheal downward flow stream */}
                  <path
                    d="M 270 45 L 270 160"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="3"
                    strokeLinecap="round"
                    className={prefersReducedMotion ? 'opacity-80' : 'airflow-dash opacity-90'}
                    filter="url(#airGlow)"
                  />
                  {/* Right stream */}
                  <path
                    d="M 265 162 C 240 180, 205 195, 170 205 C 160 230, 155 270, 155 295"
                    fill="none"
                    stroke="#67e8f9"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    className={prefersReducedMotion ? 'opacity-70' : 'airflow-dash opacity-80'}
                  />
                  {/* Left stream */}
                  <path
                    d="M 275 162 C 305 180, 340 195, 375 205 C 380 230, 385 270, 385 295"
                    fill="none"
                    stroke="#67e8f9"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    className={prefersReducedMotion ? 'opacity-70' : 'airflow-dash opacity-80'}
                  />
                </g>
              )}

              {/* 6. BIOMASS / CHULHA SMOKE & DUST OVERLAY (Rural Indian Triage Etiology) */}
              {isBiomassActive && (
                <g pointerEvents="none" className={prefersReducedMotion ? '' : 'soot-drift-motion'} filter="url(#biomassSootGlow)">
                  {/* Carina soot deposit (highest velocity bifurcation impaction site) */}
                  <ellipse cx="270" cy="165" rx="14" ry="7" fill="#78350f" fillOpacity="0.85" />
                  <ellipse cx="270" cy="165" rx="9" ry="4" fill="#18181b" fillOpacity="0.95" />
                  <circle cx="266" cy="164" r="2.2" fill="#d97706" />
                  <circle cx="274" cy="166" r="2.5" fill="#451a03" />

                  {/* Tracheal settling dust particles */}
                  <circle cx="264" cy="80" r="2.2" fill="#d97706" opacity="0.9" />
                  <circle cx="275" cy="105" r="2.8" fill="#451a03" opacity="0.9" />
                  <circle cx="268" cy="130" r="2.5" fill="#b45309" opacity="0.8" />

                  {/* Right lobar dust deposits */}
                  <circle cx="190" cy="188" r="3.2" fill="#78350f" opacity="0.9" />
                  <circle cx="165" cy="208" r="3.5" fill="#18181b" opacity="0.85" />
                  <circle cx="150" cy="255" r="2.8" fill="#451a03" opacity="0.8" />
                  <circle cx="130" cy="240" r="2.5" fill="#78350f" opacity="0.75" />

                  {/* Left lobar dust deposits */}
                  <circle cx="340" cy="190" r="3" fill="#78350f" opacity="0.9" />
                  <circle cx="370" cy="210" r="3.5" fill="#18181b" opacity="0.85" />
                  <circle cx="380" cy="260" r="2.8" fill="#451a03" opacity="0.8" />

                  {/* Parenchymal anthracotic soot speckling */}
                  <ellipse cx="140" cy="300" rx="16" ry="10" fill="#18181b" fillOpacity="0.55" />
                  <ellipse cx="370" cy="295" rx="16" ry="10" fill="#18181b" fillOpacity="0.55" />

                  {/* Banner tag inside canvas */}
                  <g transform="translate(145, 385)">
                    <rect x="0" y="0" width="250" height="22" rx="4" fill="#451a03" fillOpacity="0.9" stroke="#f59e0b" strokeWidth="1" />
                    <text x="125" y="15" textAnchor="middle" fill="#fef3c7" fontSize="10" fontWeight="700">
                      ⚠️ Biomass PM2.5 / Quarry Dust Accretion
                    </text>
                  </g>
                </g>
              )}

              {/* 7. QUICK INSET: ALVEOLAR CLUSTER CALLOUT */}
              <g
                id="target-alveoli-callout"
                className="cursor-pointer transition-transform hover:scale-105"
                onClick={() => setInternalView('ALVEOLAR_DIFFUSION')}
                tabIndex={0}
                role="button"
                aria-label="Open Alveolar Diffusion Micro-View"
              >
                <circle
                  cx="460"
                  cy="70"
                  r="38"
                  fill="#020617"
                  stroke={activeId === 'ALVEOLI' ? '#38bdf8' : '#0369a1'}
                  strokeWidth={activeId === 'ALVEOLI' ? 3 : 1.5}
                />
                {/* Grape sacs */}
                <circle cx="452" cy="65" r="9" fill="#38bdf8" fillOpacity="0.75" stroke="#bae6fd" strokeWidth="1" />
                <circle cx="468" cy="62" r="8.5" fill="#38bdf8" fillOpacity="0.75" stroke="#bae6fd" strokeWidth="1" />
                <circle cx="474" cy="76" r="9" fill="#0284c7" fillOpacity="0.75" stroke="#bae6fd" strokeWidth="1" />
                <circle cx="456" cy="79" r="9" fill="#0284c7" fillOpacity="0.75" stroke="#bae6fd" strokeWidth="1" />
                {/* Capillary wrapping */}
                <path
                  d="M 436 60 C 450 55, 470 65, 482 72 C 488 80, 465 90, 446 85"
                  fill="none"
                  stroke="#f43f5e"
                  strokeWidth="1.5"
                  strokeDasharray="2 2"
                />
                <text x="460" y="122" textAnchor="middle" fill="#bae6fd" fontSize="8.5" fontWeight="700">
                  ALVEOLI (Gas Exchange)
                </text>
              </g>

              {/* Quick Pointer Labels */}
              <g pointerEvents="none" opacity="0.85">
                <line x1="270" y1="90" x2="330" y2="40" stroke="#38bdf8" strokeWidth="1" strokeDasharray="2 2" />
                <text x="335" y="42" fill="#38bdf8" fontSize="10" fontWeight="700">
                  TRACHEA
                </text>

                <line x1="200" y1="185" x2="80" y2="80" stroke="#38bdf8" strokeWidth="1" strokeDasharray="2 2" />
                <text x="25" y="80" fill="#38bdf8" fontSize="10" fontWeight="700">
                  BRONCHIAL TREE
                </text>
              </g>
            </svg>
            </div>

            {/* Quick Anatomical Selector Pills cleanly below SVG */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2">
              {(['TRACHEA', 'BRONCHI', 'LUNGS', 'ALVEOLI', 'CARINA'] as RespiratoryTarget[]).map((tgt) => (
                <button
                  key={tgt}
                  type="button"
                  onClick={() => handleStructureClick(tgt)}
                  className={`min-h-[36px] rounded-lg px-3 py-1 text-[11px] font-bold tracking-wider transition-colors cursor-pointer ${
                    activeId === tgt
                      ? 'bg-cyan-600 text-white shadow-xs'
                      : isHighlighted(tgt)
                        ? 'border border-amber-300 bg-amber-50 text-amber-900'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {tgt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* VIEW 2: DYNAMIC AIRWAY BRONCHOCONSTRICTION & LUMEN CROSS-SECTION */}
        {internalView === 'LUMEN_CROSS_SECTION' && (
          <div className="relative flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 min-h-[380px]">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Layers className="h-4 w-4 text-amber-600" />
                    Airway Lumen Cross-Section & Remodeling
                  </h4>
                  <p className="text-[11px] text-slate-600">
                    Mucosal edema, smooth muscle hypertrophy & mucus plugging
                  </p>
                </div>
                <span className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${obsTheme.badge}`}>
                  Lumen: {obsTheme.lumenPercent}
                </span>
              </div>

              {/* Severity Selector Tabs */}
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(['NONE', 'MILD', 'MODERATE', 'SEVERE'] as ObstructionSeverity[]).map((sev) => {
                  const isCur = currentObstruction === sev;
                  const label =
                    sev === 'NONE'
                      ? 'Normal Airway'
                      : sev === 'MILD'
                        ? 'Mild Bronchospasm'
                        : sev === 'MODERATE'
                          ? 'Moderate Obstruction'
                          : 'Severe Remodeling';
                  return (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => handleSeverityChange(sev)}
                      className={`flex min-h-[44px] flex-col items-center justify-center rounded-xl border p-2 text-center transition-all cursor-pointer ${
                        isCur
                          ? 'border-amber-500 bg-amber-50 text-amber-950 ring-2 ring-amber-400/50 shadow-xs font-bold'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      <span className="text-xs font-bold uppercase">{sev}</span>
                      <span className="text-[10px] text-slate-600">{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Dynamic SVG Lumen Cross Section */}
              <div className="mt-3 flex items-center justify-center rounded-xl border border-slate-200 bg-slate-900 p-3">
                <svg
                  viewBox="0 0 340 210"
                  className="h-[180px] w-auto select-none"
                  aria-label="Cross-sectional view of airway lumen showing mucosal thickness and mucus plugging"
                >
                  <defs>
                    <radialGradient id="lumenAirGrad" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#0c4a6e" />
                      <stop offset="100%" stopColor="#020617" />
                    </radialGradient>
                    <radialGradient id="mucusPlugGrad" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#fef08a" />
                      <stop offset="60%" stopColor="#ca8a04" />
                      <stop offset="100%" stopColor="#854d0e" />
                    </radialGradient>
                  </defs>

                  {/* Outer Cartilaginous Adventitia Ring */}
                  <circle cx="170" cy="105" r="92" fill="#0f172a" stroke="#0284c7" strokeWidth="5" />
                  <text x="170" y="24" textAnchor="middle" fill="#7dd3fc" fontSize="9" fontWeight="700">
                    Cartilaginous Adventitia
                  </text>

                  {/* Smooth Muscle Ring (hypertrophies with severity) */}
                  <circle
                    cx="170"
                    cy="105"
                    r={currentObstruction === 'SEVERE' ? 84 : currentObstruction === 'MODERATE' ? 80 : 76}
                    fill="none"
                    stroke={
                      currentObstruction === 'SEVERE'
                        ? '#be123c'
                        : currentObstruction === 'MODERATE'
                          ? '#d97706'
                          : '#db2777'
                    }
                    strokeWidth={
                      currentObstruction === 'SEVERE'
                        ? 20
                        : currentObstruction === 'MODERATE'
                          ? 14
                          : currentObstruction === 'MILD'
                            ? 10
                            : 6
                    }
                  />

                  {/* Lamina Propria / Mucosal Edema Swelling */}
                  <circle
                    cx="170"
                    cy="105"
                    r={
                      currentObstruction === 'SEVERE'
                        ? 60
                        : currentObstruction === 'MODERATE'
                          ? 68
                          : currentObstruction === 'MILD'
                            ? 72
                            : 72
                    }
                    fill={
                      currentObstruction === 'SEVERE'
                        ? '#881337'
                        : currentObstruction === 'MODERATE'
                          ? '#78350f'
                          : '#1e293b'
                    }
                    stroke="#f43f5e"
                    strokeWidth={currentObstruction === 'SEVERE' ? 4 : 1.5}
                  />

                  {/* Patent Airway Central Lumen */}
                  <circle
                    cx="170"
                    cy="105"
                    r={
                      currentObstruction === 'SEVERE'
                        ? 28
                        : currentObstruction === 'MODERATE'
                          ? 46
                          : currentObstruction === 'MILD'
                            ? 62
                            : 70
                    }
                    fill="url(#lumenAirGrad)"
                    stroke="#38bdf8"
                    strokeWidth="2"
                  />

                  {/* Intraluminal Tenacious Mucus Plug (Visible in Moderate & Severe) */}
                  {(currentObstruction === 'SEVERE' || currentObstruction === 'MODERATE') && (
                    <g filter="url(#airGlow)">
                      <circle
                        cx="170"
                        cy="105"
                        r={currentObstruction === 'SEVERE' ? 22 : 14}
                        fill="url(#mucusPlugGrad)"
                        fillOpacity="0.9"
                        stroke="#eab308"
                        strokeWidth="1.5"
                      />
                      {/* Mucus bubbles */}
                      <circle cx="164" cy="102" r="3" fill="#ffffff" opacity="0.7" />
                      <circle cx="175" cy="108" r="2.5" fill="#fef08a" opacity="0.6" />
                      <text x="170" y="108" textAnchor="middle" fill="#451a03" fontSize="8" fontWeight="800">
                        MUCUS
                      </text>
                    </g>
                  )}

                  {/* Flow Caliber Callout Text */}
                  <text x="170" y="145" textAnchor="middle" fill="#bae6fd" fontSize="9" fontWeight="700">
                    Effective Lumen: {obsTheme.lumenPercent}
                  </text>
                </svg>
              </div>
            </div>

            {/* Poiseuille Law Clinical Callout */}
            <div className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-1 font-mono">
                <span className="text-slate-600">Poiseuille Hydrodynamics (R ∝ 1/r⁴):</span>
                <span className="font-bold text-amber-800">{obsTheme.resistance}</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-700">
                {currentObstruction === 'SEVERE'
                  ? 'Severe luminal encroachment · Exponential resistance surge · Dynamic hyperinflation & wheeze'
                  : currentObstruction === 'MODERATE'
                    ? 'Hypertrophied smooth muscle & lamina propria edema · Expiratory prolongation'
                    : currentObstruction === 'MILD'
                      ? 'Early small-airway bronchospasm · Elevated work of breathing'
                      : 'Patent concentric caliber · Laminar airflow with minimal resistance'}
              </p>
            </div>
          </div>
        )}

        {/* VIEW 3: ALVEOLAR-CAPILLARY GAS DIFFUSION MICRO-VIEW */}
        {internalView === 'ALVEOLAR_DIFFUSION' && (
          <div className="relative flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 min-h-[380px]">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-cyan-600" />
                    Alveolar-Capillary Gas Diffusion Micro-View
                  </h4>
                  <p className="text-[11px] text-slate-600">
                    O2 uptake & CO2 clearance across 0.5 µm blood-gas barrier
                  </p>
                </div>
                <span
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                    isDiffusionImpaired
                      ? 'border-rose-300 bg-rose-50 text-rose-800 animate-pulse'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  }`}
                >
                  SpO2: {currentSpO2}% {isDiffusionImpaired ? 'IMPAIRED' : 'INTACT'}
                </span>
              </div>

              {/* Impaired Diffusion Warning Banner (When SpO2 < 92%) */}
              {isDiffusionImpaired && (
                <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-rose-300 bg-rose-50 p-2 text-xs text-rose-900">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600" />
                  <div>
                    <span className="font-bold">Diffusion Impairment (&gt; 2.5 µm):</span>
                    <span className="ml-1 text-[11px] text-rose-800">
                      Resting SpO2 &lt; 92% · Alveolar exudate or interstitial edema
                    </span>
                  </div>
                </div>
              )}

              {/* Micro-View SVG Diffusion Animation */}
              <div className="mt-2.5 flex items-center justify-center rounded-xl border border-slate-200 bg-slate-900 p-3">
                <svg
                  viewBox="0 0 360 190"
                  className="h-auto w-full max-w-[420px] select-none"
                  aria-label="High magnification diagram of alveolar epithelial basement membrane and capillary blood flow"
                >
                  <defs>
                    <linearGradient id="alveolarSpaceGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#082f49" />
                      <stop offset="100%" stopColor="#0284c7" />
                    </linearGradient>
                    <linearGradient id="capillaryLumenGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#1e1b4b" />
                      <stop offset="50%" stopColor="#312e81" />
                      <stop offset="100%" stopColor="#881337" />
                    </linearGradient>
                  </defs>

                  {/* 1. Alveolar Air Sac Space (Top) */}
                  <rect x="10" y="10" width="340" height="65" rx="6" fill="url(#alveolarSpaceGrad)" opacity="0.4" />
                  <text x="25" y="30" fill="#7dd3fc" fontSize="10" fontWeight="700">
                    Alveolus Air Pocket (PO₂ ≈ 104 mmHg, PCO₂ ≈ 40 mmHg)
                  </text>

                  {/* Animated O2 molecules (falling into capillary) */}
                  <g className={prefersReducedMotion ? 'opacity-80' : 'o2-diffuse'}>
                    <circle cx="90" cy="40" r="3.5" fill="#67e8f9" />
                    <circle cx="180" cy="35" r="3.5" fill="#67e8f9" />
                    <circle cx="270" cy="42" r="3.5" fill="#67e8f9" />
                  </g>
                  {/* Animated CO2 molecules (rising from capillary into alveolus) */}
                  <g className={prefersReducedMotion ? 'opacity-80' : 'co2-diffuse'}>
                    <circle cx="130" cy="65" r="3" fill="#f59e0b" />
                    <circle cx="220" cy="60" r="3" fill="#f59e0b" />
                  </g>

                  {/* 2. Blood-Gas Diffusion Barrier (Membrane) */}
                  {/* Type I Pneumocyte Layer */}
                  <line x1="10" y1="78" x2="350" y2="78" stroke="#38bdf8" strokeWidth="2" strokeDasharray="4 2" />
                  <text x="25" y="74" fill="#38bdf8" fontSize="8" fontWeight="600">
                    Type I Pneumocyte Epithelium
                  </text>

                  {/* Interstitial Space (widens dramatically when SpO2 < 92%) */}
                  <rect
                    x="10"
                    y="80"
                    width="340"
                    height={isDiffusionImpaired ? 20 : 6}
                    fill={isDiffusionImpaired ? '#881337' : '#0369a1'}
                    opacity={isDiffusionImpaired ? 0.75 : 0.4}
                  />
                  {isDiffusionImpaired && (
                    <text x="180" y="94" textAnchor="middle" fill="#fecdd3" fontSize="8" fontWeight="700">
                      ⚠️ Edema Fluid / Exudate Barrier (&gt; 2.5 µm)
                    </text>
                  )}

                  {/* Capillary Endothelium Line */}
                  <line
                    x1="10"
                    y1={isDiffusionImpaired ? 102 : 88}
                    x2="350"
                    y2={isDiffusionImpaired ? 102 : 88}
                    stroke="#f43f5e"
                    strokeWidth="2"
                  />

                  {/* 3. Pulmonary Capillary Bed (Bottom) */}
                  <rect
                    x="10"
                    y={isDiffusionImpaired ? 104 : 90}
                    width="340"
                    height="75"
                    rx="6"
                    fill="url(#capillaryLumenGrad)"
                    opacity="0.6"
                  />
                  <text x="25" y={isDiffusionImpaired ? 122 : 108} fill="#fda4af" fontSize="9" fontWeight="700">
                    Pulmonary Capillary Perfusion Stream (Laminar RBC Flow)
                  </text>

                  {/* Deoxygenated venous blood entering (Left: Blue/Purple) */}
                  <g transform={`translate(20, ${isDiffusionImpaired ? 135 : 125})`}>
                    <ellipse cx="25" cy="15" rx="14" ry="9" fill="#4338ca" stroke="#818cf8" strokeWidth="1.5" />
                    <text x="25" y="18" textAnchor="middle" fill="#e0e7ff" fontSize="7" fontWeight="700">
                      SpO₂ 75%
                    </text>
                  </g>

                  {/* Oxygenating transition RBC (Center) */}
                  <g transform={`translate(150, ${isDiffusionImpaired ? 135 : 125})`}>
                    <ellipse
                      cx="25"
                      cy="15"
                      rx="14"
                      ry="9"
                      fill={isDiffusionImpaired ? '#991b1b' : '#b91c1c'}
                      stroke="#f87171"
                      strokeWidth="1.5"
                    />
                    <text x="25" y="18" textAnchor="middle" fill="#fee2e2" fontSize="7" fontWeight="700">
                      O₂ Uptake
                    </text>
                  </g>

                  {/* Oxygenated arterial blood exiting (Right: Bright Red) */}
                  <g transform={`translate(275, ${isDiffusionImpaired ? 135 : 125})`}>
                    <ellipse
                      cx="25"
                      cy="15"
                      rx="14"
                      ry="9"
                      fill={isDiffusionImpaired ? '#b91c1c' : '#ef4444'}
                      stroke="#fca5a5"
                      strokeWidth="1.5"
                    />
                    <text x="25" y="18" textAnchor="middle" fill="#ffffff" fontSize="7" fontWeight="700">
                      SpO₂ {currentSpO2}%
                    </text>
                  </g>
                </svg>
              </div>
            </div>

            {/* Micro-View Interactive SpO2 Quick Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-2.5">
              <span className="text-xs font-medium text-slate-600">Interactive Diffusion Distance Simulation:</span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInternalSpO2(97)}
                  className={`min-h-[40px] rounded-lg px-3 text-xs font-bold transition cursor-pointer ${
                    currentSpO2 >= 92
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Intact (97% SpO2)
                </button>
                <button
                  type="button"
                  onClick={() => setInternalSpO2(88)}
                  className={`min-h-[40px] rounded-lg px-3 text-xs font-bold transition cursor-pointer ${
                    currentSpO2 < 92
                      ? `bg-rose-600 text-white shadow-xs ${prefersReducedMotion ? '' : 'animate-pulse'}`
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Impaired (88% SpO2)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* CLINICAL INSPECTOR CARD (Stacked cleanly below SVG) */}
        <div className="flex flex-col justify-between">
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            {/* Header: Structure & Hindi Name */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-700">
                  Target: {selectedDetail.id}
                </span>
                <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                  PulmoVision Inspection
                </span>
              </div>
              <h4 className="mt-0.5 text-base font-bold text-slate-900">{selectedDetail.name}</h4>
              <p className="text-xs font-semibold text-cyan-800">{selectedDetail.subheading}</p>
            </div>

            {/* Dynamic Obstruction Status Badge */}
            <div className="rounded-lg border border-slate-200 bg-white p-2.5">
              <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                <span className="text-slate-600 font-medium">Airway Resistance Status:</span>
                <span className={`font-mono font-bold ${obsTheme.text}`}>{obsTheme.resistance}</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-500 to-rose-500 transition-all duration-500"
                  style={{
                    width:
                      currentObstruction === 'SEVERE'
                        ? '95%'
                        : currentObstruction === 'MODERATE'
                          ? '65%'
                          : currentObstruction === 'MILD'
                            ? '35%'
                            : '10%',
                  }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-slate-600">{obsTheme.desc}</p>
            </div>

            {/* Physiological Role */}
            <div className="space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1">
                <Info className="h-3.5 w-3.5 text-cyan-600" />
                Airway Anatomy & Ventilation Mechanics
              </span>
              <p className="text-xs text-slate-700 leading-relaxed">{selectedDetail.physiologicalRole}</p>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {/* Clinical Significance & SpO2 Impact */}
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span>Screening & Desaturation Impact</span>
                </div>
                <p className="mt-1 text-[11px] text-amber-900/90 leading-relaxed">
                  {selectedDetail.clinicalSignificance} {selectedDetail.spO2Impact}
                </p>
              </div>

              {/* Rural Indian Triage Insights (Chulha / Dust / Bidi) */}
              <div className="rounded-lg border border-orange-200 bg-orange-50 p-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-orange-900">
                  <Flame className="h-3.5 w-3.5 shrink-0 text-orange-600" />
                  <span>Biomass & Exposure Triage</span>
                </div>
                <p className="mt-1 text-[11px] text-orange-900/90 leading-relaxed">
                  Biomass smoke & quarry dust trigger small-airway disease. SpO2 &lt; 90% or stridor triggers emergency clinical veto.
                </p>
              </div>
            </div>

            {/* Normal Baseline */}
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span>Normal baseline: {selectedDetail.normalStatus}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LungsAirwaysDiagram;
