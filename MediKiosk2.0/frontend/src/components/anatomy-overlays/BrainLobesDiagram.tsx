import React, { useState } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';
import {
  Brain,
  Sparkles,
  Info,
  ShieldAlert,
  Award,
  Clock,
  Activity,
  Layers,
  CheckCircle2,
  HelpCircle,
} from 'lucide-react';

export type BrainTarget =
  | 'FRONTAL_LOBE'
  | 'TEMPORAL_LOBE'
  | 'PARIETAL_LOBE'
  | 'OCCIPITAL_LOBE'
  | 'CEREBELLUM'
  | 'HIPPOCAMPUS'
  | 'BRAINSTEM'
  | 'WHITE_MATTER';

export type CognitiveDiagramView = 'CORTEX_MAP' | 'CLOCK_DRAWING_TEST' | 'VASCULAR_WHITE_MATTER';

export interface DomainScores {
  executiveFunction?: number; // 0 - 100
  memory?: number; // 0 - 100
  orientation?: number; // 0 - 100
  language?: number; // 0 - 100
}

export interface BrainLobesDiagramProps {
  highlightTargets?: string[];
  riskLevel?: 'LOW' | 'MODERATE' | 'ELEVATED' | 'CRITICAL';
  domainBreakdown?: DomainScores;
  selectedStructureId?: BrainTarget | null;
  onSelectStructure?: (structure: BrainTarget) => void;
  clockDrawingScore?: 0 | 1 | 2;
  onClockDrawingScoreChange?: (score: 0 | 1 | 2) => void;
  synapticPulses?: boolean;
  onToggleSynapticPulses?: () => void;
  fazekasGrade?: 0 | 1 | 2 | 3;
  onFazekasGradeChange?: (grade: 0 | 1 | 2 | 3) => void;
  hippocampalVolumePct?: number;
  className?: string;
  compact?: boolean;
}

interface StructureDetail {
  id: BrainTarget;
  name: string;
  subheading: string;
  associatedDomain: string;
  neuroanatomy: string;
  screeningSignificance: string;
  testRelevance: string;
  informantQuery: string;
  normalStatus: string;
}

const BRAIN_STRUCTURES: Record<BrainTarget, StructureDetail> = {
  FRONTAL_LOBE: {
    id: 'FRONTAL_LOBE',
    name: 'Frontal Cortex & Prefrontal Circuits',
    subheading: 'Prefrontal Executive & Abstract Reasoning',
    associatedDomain: 'Executive Function & Working Memory',
    neuroanatomy: 'Dorsolateral prefrontal cortex (DLPFC), orbitofrontal circuits, and Broca area.',
    screeningSignificance: 'Executive dysfunction, planning deficits, perseveration, and abnormal clock hand placement.',
    testRelevance: 'Clock Drawing Test (CDT) execution and multi-step executive commands.',
    informantQuery: 'Difficulty with complex decisions, planning, or organizing daily tasks?',
    normalStatus: 'Intact abstract reasoning, flexible set-shifting, symmetric clock construction.',
  },
  TEMPORAL_LOBE: {
    id: 'TEMPORAL_LOBE',
    name: 'Temporal Lobe & Auditory Association',
    subheading: 'Semantic Memory & Receptive Language',
    associatedDomain: 'Semantic Memory & Receptive Language',
    neuroanatomy: 'Superior temporal gyrus (Wernicke area) and lateral temporal association neocortex.',
    screeningSignificance: 'Anomia, semantic paraphasias, impaired comprehension, auditory processing delay.',
    testRelevance: 'Categorical word fluency and confrontation naming.',
    informantQuery: 'Struggling to find words or naming familiar objects during conversation?',
    normalStatus: 'Fluent verbal output with intact naming (>15 words/min) and comprehension.',
  },
  HIPPOCAMPUS: {
    id: 'HIPPOCAMPUS',
    name: 'Hippocampal Formation & Entorhinal Cortex',
    subheading: 'Short-Term Episodic Encoding & Consolidation',
    associatedDomain: 'Episodic Memory & Delayed Recall',
    neuroanatomy: 'Medial temporal structure critical for consolidating short-term memory into neocortex.',
    screeningSignificance: 'Early Alzheimer vulnerability; rapid word decay on Mini-Cog delayed recall.',
    testRelevance: 'Mini-Cog 3-word delayed recall after distractor task.',
    informantQuery: 'Repeating questions within minutes or forgetting recent conversations?',
    normalStatus: 'Registration and 3/3 word delayed recall after distraction.',
  },
  PARIETAL_LOBE: {
    id: 'PARIETAL_LOBE',
    name: 'Parietal Lobe (Visuospatial Association)',
    subheading: 'Visuospatial Construction & Praxis',
    associatedDomain: 'Visuospatial Construction & Spatial Orientation',
    neuroanatomy: 'Dorsal visual stream integration with somatosensory environmental mapping.',
    screeningSignificance: 'Visuospatial construction deficits, quadrant crowding, hemispatial neglect, apraxia.',
    testRelevance: 'Clock drawing symmetry, intersecting pentagons, spatial orientation.',
    informantQuery: 'Disorientation in familiar surroundings or trouble drawing clock quadrants?',
    normalStatus: 'Symmetric spatial construction without neglect or quadrant crowding.',
  },
  OCCIPITAL_LOBE: {
    id: 'OCCIPITAL_LOBE',
    name: 'Occipital Lobe (Visual Cortex)',
    subheading: 'Visual Cortex & Pattern Recognition',
    associatedDomain: 'Visual Perception & Pattern Recognition',
    neuroanatomy: 'Primary visual cortex (V1) and surrounding peristriate association areas.',
    screeningSignificance: 'Visual agnosia, object recognition deficits, and visual hallucinations.',
    testRelevance: 'Visual field symmetry and complex figure recognition.',
    informantQuery: 'Reporting visual distortions, shadow misperceptions, or hallucinations?',
    normalStatus: 'Intact visual field discrimination and object recognition.',
  },
  CEREBELLUM: {
    id: 'CEREBELLUM',
    name: 'Cerebellum (Motor Fine-tuning & Timing)',
    subheading: 'Motor Rhythmicity & Tandem Gait',
    associatedDomain: 'Motor Coordination & Cerebellar Timing',
    neuroanatomy: 'Folia coordinating motor rhythmicity, equilibrium, and cognitive processing speed.',
    screeningSignificance: 'Ataxia, dysdiadochokinesia, kinetic tremor, postural instability, fall risk.',
    testRelevance: 'Tandem gait, rapid alternating movements, finger-to-nose coordination.',
    informantQuery: 'Gait unsteadiness, tandem instability, or kinetic hand tremors?',
    normalStatus: 'Steady narrow-base tandem gait without ataxia or tremor.',
  },
  BRAINSTEM: {
    id: 'BRAINSTEM',
    name: 'Brainstem & Reticular Activating System',
    subheading: 'Ascending Arousal & Cardiorespiratory Centers',
    associatedDomain: 'Arousal, Alertness & Autonomic Tone',
    neuroanatomy: 'Midbrain, pons, medulla regulating vital cardiorespiratory tone and arousal.',
    screeningSignificance: 'Acute fluctuating delirium, lethargy, or unresponsiveness trigger emergency veto.',
    testRelevance: 'Immediate clinical veto trigger on acute delirium or altered consciousness.',
    informantQuery: '🚨 Acute fluctuation in alertness or sudden disorientation within 24–48h? (Delirium Veto)',
    normalStatus: 'Alert, attentive, oriented to person, place, time, and situation.',
  },
  WHITE_MATTER: {
    id: 'WHITE_MATTER',
    name: 'Subcortical White Matter Tracts',
    subheading: 'Subcortical Projections & Microvascular Integrity',
    associatedDomain: 'Processing Speed & Executive Networks',
    neuroanatomy: 'Dense myelinated projection axons linking cortex to basal ganglia and thalamus.',
    screeningSignificance: 'Microvascular leukoaraiosis (Fazekas 1–3) from HTN/diabetes; slows processing.',
    testRelevance: 'Cardiovascular risk correlation, reaction latency, psychomotor slowing.',
    informantQuery: 'Psychomotor slowing or delayed response times following vascular disease?',
    normalStatus: 'Preserved subcortical myelination without confluent ischemic lesions.',
  },
};

export const BrainLobesDiagram: React.FC<BrainLobesDiagramProps> = ({
  highlightTargets = ['FRONTAL_LOBE', 'TEMPORAL_LOBE', 'HIPPOCAMPUS'],
  riskLevel = 'LOW',
  domainBreakdown = {
    executiveFunction: 85,
    memory: 70,
    orientation: 90,
    language: 80,
  },
  selectedStructureId,
  onSelectStructure,
  clockDrawingScore = 2,
  onClockDrawingScoreChange,
  synapticPulses = true,
  onToggleSynapticPulses,
  fazekasGrade = 1,
  onFazekasGradeChange,
  hippocampalVolumePct = 82,
  className = '',
  compact = false,
}) => {
  const [internalView, setInternalView] = useState<CognitiveDiagramView>('CORTEX_MAP');
  const [internalSelected, setInternalSelected] = useState<BrainTarget>('FRONTAL_LOBE');
  const [internalCdtScore, setInternalCdtScore] = useState<0 | 1 | 2>(clockDrawingScore);
  const [internalSynaptic, setInternalSynaptic] = useState<boolean>(synapticPulses);
  const [internalFazekas, setInternalFazekas] = useState<0 | 1 | 2 | 3>(fazekasGrade);

  const activeId = selectedStructureId !== undefined ? selectedStructureId : internalSelected;
  const currentCdtScore = onClockDrawingScoreChange ? clockDrawingScore : internalCdtScore;
  const isSynapticActive = onToggleSynapticPulses ? synapticPulses : internalSynaptic;
  const currentFazekas = onFazekasGradeChange ? fazekasGrade : internalFazekas;
  const prefersReducedMotion = usePrefersReducedMotion();

  const normalizedTargets = highlightTargets.map((t) => t.toUpperCase());
  const isHighlighted = (id: BrainTarget) => normalizedTargets.includes(id);

  const handleStructureClick = (id: BrainTarget) => {
    setInternalSelected(id);
    onSelectStructure?.(id);
  };

  const handleCdtScoreChange = (score: 0 | 1 | 2) => {
    setInternalCdtScore(score);
    onClockDrawingScoreChange?.(score);
  };

  const toggleSynaptic = () => {
    if (onToggleSynapticPulses) onToggleSynapticPulses();
    else setInternalSynaptic((prev) => !prev);
  };

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'CRITICAL':
        return {
          stroke: '#e11d48',
          badge: 'border-rose-300 bg-rose-50 text-rose-800',
          desc: 'High cognitive vulnerability / Possible acute delirium or advanced syndrome',
        };
      case 'ELEVATED':
        return {
          stroke: '#d97706',
          badge: 'border-amber-300 bg-amber-50 text-amber-800',
          desc: 'Mild Cognitive Impairment (MCI) risk / Multi-domain deficit signal',
        };
      case 'MODERATE':
        return {
          stroke: '#0284c7',
          badge: 'border-sky-300 bg-sky-50 text-sky-800',
          desc: 'Borderline delayed recall / Preserved functional independence',
        };
      case 'LOW':
      default:
        return {
          stroke: '#059669',
          badge: 'border-emerald-300 bg-emerald-50 text-emerald-800',
          desc: 'Cognitive resilience preserved / Intact executive and recall functions',
        };
    }
  };

  const riskTheme = getRiskColor(riskLevel);
  const selectedDetail = (activeId && BRAIN_STRUCTURES[activeId]) || BRAIN_STRUCTURES.FRONTAL_LOBE;

  return (
    <div
      className={`relative flex flex-col rounded-2xl border border-slate-200 bg-white ${compact ? 'p-3' : 'p-4'} text-slate-900 shadow-sm ${className}`}
    >
      {/* Dynamic Keyframes Injections */}
      <style>{`
        @keyframes neuralPulseAnim {
          0% { stroke-dashoffset: 40; opacity: 0.3; }
          50% { opacity: 1; filter: drop-shadow(0 0 6px #38bdf8); }
          100% { stroke-dashoffset: -40; opacity: 0.3; }
        }
        .axonal-wave-motion {
          stroke-dasharray: 6 10;
          animation: neuralPulseAnim 1.6s linear infinite;
        }
        @keyframes synNodeFlash {
          0%, 100% { transform: scale(1); opacity: 0.5; }
          50% { transform: scale(1.35); opacity: 1; filter: drop-shadow(0 0 8px #67e8f9); }
        }
        .synaptic-node-pulse {
          animation: synNodeFlash 2.2s ease-in-out infinite;
        }
        @keyframes hippoPulseAnim {
          0%, 100% { transform: scale(1); opacity: 0.85; }
          50% { transform: scale(1.05); opacity: 1; filter: drop-shadow(0 0 10px #f59e0b); }
        }
        .hippocampus-live-glow {
          transform-origin: 255px 215px;
          animation: hippoPulseAnim 2.8s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .axonal-wave-motion,
          .synaptic-node-pulse,
          .hippocampus-live-glow {
            animation: none !important;
            stroke-dashoffset: 0 !important;
          }
        }
      `}</style>

      {/* Header Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200">
            <Brain className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold tracking-tight text-slate-900">
                CogniVision™ 2D Cerebral Cortex & Limbic Map
              </h3>
              <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${riskTheme.badge}`}>
                {riskLevel === 'CRITICAL' && <ShieldAlert className="inline h-3 w-3 mr-1" />}
                {riskLevel} RISK PROFILE
              </span>
              <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                CDT Score {currentCdtScore}/2
              </span>
            </div>
          </div>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setInternalView('CORTEX_MAP')}
            className={`flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-all cursor-pointer ${
              internalView === 'CORTEX_MAP'
                ? 'bg-indigo-600 text-white shadow-sm font-bold'
                : 'text-slate-700 hover:bg-white hover:text-slate-900'
            }`}
            aria-label="Switch to Cerebral Cortex & Synaptic Map"
          >
            <Brain className="h-4 w-4" />
            <span>Cortex & Synapses</span>
          </button>

          <button
            type="button"
            onClick={() => setInternalView('CLOCK_DRAWING_TEST')}
            className={`flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-all cursor-pointer ${
              internalView === 'CLOCK_DRAWING_TEST'
                ? 'bg-amber-500 text-slate-950 shadow-sm font-bold'
                : 'text-slate-700 hover:bg-white hover:text-slate-900'
            }`}
            aria-label="Switch to Interactive Clock Drawing Test Visualizer"
          >
            <Clock className="h-4 w-4" />
            <span>Clock Drawing (CDT)</span>
          </button>

          <button
            type="button"
            onClick={() => setInternalView('VASCULAR_WHITE_MATTER')}
            className={`flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-all cursor-pointer ${
              internalView === 'VASCULAR_WHITE_MATTER'
                ? 'bg-sky-600 text-white shadow-sm font-bold'
                : 'text-slate-700 hover:bg-white hover:text-slate-900'
            }`}
            aria-label="Switch to Microvascular White Matter & Hippocampus Volume"
          >
            <Layers className="h-4 w-4" />
            <span>Vascular WM & Hippo</span>
          </button>
        </div>
      </div>

      {/* Secondary Controls Bar: Synaptic Impulse Wave Toggle */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {/* Synaptic Impulse Waves Toggle */}
          <button
            type="button"
            onClick={toggleSynaptic}
            className={`flex min-h-[44px] items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-all cursor-pointer ${
              isSynapticActive
                ? 'border-cyan-300 bg-cyan-50 text-cyan-900 shadow-2xs'
                : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
            }`}
            aria-label={isSynapticActive ? 'Pause synaptic neural impulse waves' : 'Start synaptic neural impulse waves'}
          >
            <Activity className={`h-4 w-4 ${isSynapticActive && !prefersReducedMotion ? 'animate-pulse text-cyan-600' : isSynapticActive ? 'text-cyan-600' : ''}`} />
            <span>
              {isSynapticActive
                ? prefersReducedMotion
                  ? 'Synaptic Axonal Waves: ACTIVE (Static)'
                  : 'Synaptic Axonal Waves: ACTIVE'
                : 'Synaptic Axonal Waves: PAUSED'}
            </span>
          </button>
        </div>

        {/* Active Neurocognitive Status Pill */}
        <div className="flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-medium text-indigo-900">
          <span className="relative flex h-2 w-2">
            {!prefersReducedMotion && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-500 opacity-75" />
            )}
            <span className="relative inline-flex h-2 w-2 rounded-full bg-indigo-600" />
          </span>
          <span>Mini-Cog Screening Battery: 3-Word Recall + Clock Drawing Test (CDT)</span>
        </div>
      </div>

      {/* Main Grid: Full-Width Canvas Top + Clinical Inspector Below */}
      <div className="grid grid-cols-1 gap-4">
        {/* VIEW 1: CEREBRAL CORTEX & SYNAPTIC NEURAL IMPULSE WAVES */}
        {internalView === 'CORTEX_MAP' && (
          <div className="flex flex-col gap-2.5">
            <div className="relative flex items-center justify-center rounded-xl border border-slate-200 bg-slate-900 p-3 min-h-[340px]">
            {/* Background Accent Grid */}
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#4f46e50a_1px,transparent_1px),linear-gradient(to_bottom,#4f46e50a_1px,transparent_1px)] bg-[size:16px_16px]" />

            <svg
              viewBox="0 0 540 380"
              className="h-full w-full select-none"
              style={{ filter: 'drop-shadow(0 10px 25px rgba(0,0,0,0.6))' }}
              aria-label="Lateral view of human brain lobes, hippocampus, and animated synaptic axonal pathways"
            >
              <defs>
                <linearGradient id="frontalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#0284c7" />
                </linearGradient>

                <linearGradient id="parietalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#818cf8" />
                  <stop offset="100%" stopColor="#4f46e5" />
                </linearGradient>

                <linearGradient id="occipitalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#a855f7" />
                  <stop offset="100%" stopColor="#7e22ce" />
                </linearGradient>

                <linearGradient id="temporalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#34d399" />
                  <stop offset="100%" stopColor="#059669" />
                </linearGradient>

                <linearGradient id="cerebellumGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fb923c" />
                  <stop offset="100%" stopColor="#c2410c" />
                </linearGradient>

                <linearGradient id="brainstemGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#94a3b8" />
                  <stop offset="100%" stopColor="#475569" />
                </linearGradient>

                <linearGradient id="hippoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fbbf24" />
                  <stop offset="100%" stopColor="#d97706" />
                </linearGradient>

                <filter id="brainGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="4.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Background Coordinate Arc */}
              <g opacity="0.08" stroke="#818cf8" strokeWidth="0.5">
                <circle cx="270" cy="190" r="160" fill="none" strokeDasharray="4 4" />
              </g>

              {/* 1. BRAINSTEM (Pons & Medulla) */}
              <g
                id="target-brainstem"
                className="cursor-pointer transition-all duration-200"
                onClick={() => handleStructureClick('BRAINSTEM')}
                tabIndex={0}
                role="button"
                aria-label="Brainstem & Arousal"
              >
                <path
                  d="M 285 240
                     C 295 245, 305 275, 300 315
                     C 298 335, 275 345, 265 345
                     C 255 345, 250 330, 255 310
                     C 260 280, 255 255, 260 240 Z"
                  fill="url(#brainstemGrad)"
                  stroke={activeId === 'BRAINSTEM' ? '#38bdf8' : '#334155'}
                  strokeWidth={activeId === 'BRAINSTEM' ? 3 : 1.5}
                />
                <text x="250" y="360" fill="#94a3b8" fontSize="10" fontWeight="600">
                  Brainstem
                </text>
              </g>

              {/* 2. CEREBELLUM (Balance & Sequencing) */}
              <g
                id="target-cerebellum"
                className="cursor-pointer transition-all duration-200"
                onClick={() => handleStructureClick('CEREBELLUM')}
                tabIndex={0}
                role="button"
                aria-label="Cerebellum"
              >
                <path
                  d="M 310 240
                     C 340 230, 395 235, 415 265
                     C 425 285, 415 315, 385 325
                     C 355 330, 320 320, 298 300
                     C 300 275, 305 255, 310 240 Z"
                  fill="url(#cerebellumGrad)"
                  stroke={activeId === 'CEREBELLUM' ? '#38bdf8' : '#7c2d12'}
                  strokeWidth={activeId === 'CEREBELLUM' ? 3 : 1.5}
                />
                {/* Folia lines */}
                <path d="M 325 255 C 355 255, 395 270, 405 285" fill="none" stroke="#fed7aa" strokeWidth="1" opacity="0.6" />
                <path d="M 318 275 C 345 280, 380 290, 395 305" fill="none" stroke="#fed7aa" strokeWidth="1" opacity="0.6" />
                <text x="345" y="295" fill="#ffedd5" fontSize="10" fontWeight="700">
                  Cerebellum
                </text>
              </g>

              {/* 3. FRONTAL LOBE (Anterior Cortex) */}
              <g
                id="target-frontal"
                className="cursor-pointer transition-all duration-200"
                onClick={() => handleStructureClick('FRONTAL_LOBE')}
                tabIndex={0}
                role="button"
                aria-label="Frontal lobe"
                filter={isHighlighted('FRONTAL_LOBE') ? 'url(#brainGlow)' : undefined}
              >
                <path
                  d="M 270 55
                     C 210 55, 140 85, 100 130
                     C 70 170, 75 210, 115 235
                     C 145 250, 195 245, 235 225
                     C 255 215, 275 190, 278 160
                     C 280 120, 275 80, 270 55 Z"
                  fill="url(#frontalGrad)"
                  stroke={activeId === 'FRONTAL_LOBE' ? '#ffffff' : isHighlighted('FRONTAL_LOBE') ? '#fde047' : '#0369a1'}
                  strokeWidth={activeId === 'FRONTAL_LOBE' ? 3.5 : isHighlighted('FRONTAL_LOBE') ? 2.5 : 1.5}
                />
                {/* Sulcal indents */}
                <path d="M 130 110 C 150 125, 190 115, 230 135" fill="none" stroke="#082f49" strokeWidth="1.5" opacity="0.5" />
                <path d="M 105 160 C 145 170, 180 155, 215 175" fill="none" stroke="#082f49" strokeWidth="1.5" opacity="0.5" />
                <text x="135" y="150" fill="#f0f9ff" fontSize="12" fontWeight="700">
                  FRONTAL
                </text>
                <text x="120" y="166" fill="#e0f2fe" fontSize="9" fontWeight="600">
                  Executive / CDT
                </text>
              </g>

              {/* 4. PARIETAL LOBE (Superior Posterior) */}
              <g
                id="target-parietal"
                className="cursor-pointer transition-all duration-200"
                onClick={() => handleStructureClick('PARIETAL_LOBE')}
                tabIndex={0}
                role="button"
                aria-label="Parietal lobe"
              >
                <path
                  d="M 270 55
                     C 325 58, 385 75, 415 110
                     C 425 125, 415 165, 385 185
                     C 350 200, 310 190, 278 160
                     C 280 120, 275 80, 270 55 Z"
                  fill="url(#parietalGrad)"
                  stroke={activeId === 'PARIETAL_LOBE' ? '#ffffff' : isHighlighted('PARIETAL_LOBE') ? '#fde047' : '#312e81'}
                  strokeWidth={activeId === 'PARIETAL_LOBE' ? 3.5 : 1.5}
                />
                <path d="M 305 90 C 335 110, 365 120, 395 130" fill="none" stroke="#1e1b4b" strokeWidth="1.5" opacity="0.5" />
                <text x="320" y="125" fill="#e0e7ff" fontSize="11" fontWeight="700">
                  PARIETAL
                </text>
                <text x="315" y="140" fill="#c7d2fe" fontSize="9" fontWeight="600">
                  Spatial / Praxis
                </text>
              </g>

              {/* 5. OCCIPITAL LOBE (Posterior pole) */}
              <g
                id="target-occipital"
                className="cursor-pointer transition-all duration-200"
                onClick={() => handleStructureClick('OCCIPITAL_LOBE')}
                tabIndex={0}
                role="button"
                aria-label="Occipital lobe"
              >
                <path
                  d="M 415 110
                     C 445 130, 465 165, 465 195
                     C 460 220, 435 240, 405 240
                     C 390 225, 380 205, 385 185
                     C 415 165, 425 125, 415 110 Z"
                  fill="url(#occipitalGrad)"
                  stroke={activeId === 'OCCIPITAL_LOBE' ? '#ffffff' : '#581c87'}
                  strokeWidth={activeId === 'OCCIPITAL_LOBE' ? 3 : 1.5}
                />
                <text x="408" y="190" fill="#f3e8ff" fontSize="10" fontWeight="700">
                  OCCIPITAL
                </text>
                <text x="415" y="204" fill="#e9d5ff" fontSize="8" fontWeight="600">
                  Vision
                </text>
              </g>

              {/* 6. TEMPORAL LOBE (Inferior Lateral) */}
              <g
                id="target-temporal"
                className="cursor-pointer transition-all duration-200"
                onClick={() => handleStructureClick('TEMPORAL_LOBE')}
                tabIndex={0}
                role="button"
                aria-label="Temporal lobe"
                filter={isHighlighted('TEMPORAL_LOBE') ? 'url(#brainGlow)' : undefined}
              >
                <path
                  d="M 235 225
                     C 195 245, 145 250, 160 270
                     C 175 290, 225 295, 275 280
                     C 325 265, 375 260, 405 240
                     C 390 225, 380 205, 385 185
                     C 350 200, 310 190, 278 160
                     C 275 190, 255 215, 235 225 Z"
                  fill="url(#temporalGrad)"
                  stroke={activeId === 'TEMPORAL_LOBE' ? '#ffffff' : isHighlighted('TEMPORAL_LOBE') ? '#fde047' : '#047857'}
                  strokeWidth={activeId === 'TEMPORAL_LOBE' ? 3.5 : isHighlighted('TEMPORAL_LOBE') ? 2.5 : 1.5}
                />
                <path d="M 190 260 C 230 250, 280 245, 335 235" fill="none" stroke="#064e3b" strokeWidth="1.5" opacity="0.5" />
                <text x="275" y="254" fill="#ecfdf5" fontSize="11" fontWeight="700">
                  TEMPORAL
                </text>
                <text x="265" y="268" fill="#a7f3d0" fontSize="9" fontWeight="600">
                  Language & Naming
                </text>
              </g>

              {/* 7. HIPPOCAMPUS (Medial Temporal Inset / Projection) */}
              <g
                id="target-hippocampus"
                className="cursor-pointer transition-all duration-200"
                onClick={() => handleStructureClick('HIPPOCAMPUS')}
                tabIndex={0}
                role="button"
                aria-label="Hippocampus (Memory consolidation)"
                filter="url(#brainGlow)"
              >
                <path
                  d="M 235 200
                     C 245 195, 270 195, 280 205
                     C 290 215, 285 230, 270 235
                     C 255 240, 240 230, 235 215
                     C 230 205, 225 205, 235 200 Z"
                  fill="url(#hippoGrad)"
                  stroke={activeId === 'HIPPOCAMPUS' ? '#ffffff' : '#f59e0b'}
                  strokeWidth={activeId === 'HIPPOCAMPUS' ? 3.5 : 2}
                  className={
                    isHighlighted('HIPPOCAMPUS')
                      ? prefersReducedMotion
                        ? 'opacity-95'
                        : 'hippocampus-live-glow'
                      : ''
                  }
                />
                <circle cx="260" cy="215" r="3" fill="#ffffff" />
                <text x="255" y="182" textAnchor="middle" fill="#fef08a" fontSize="9.5" fontWeight="800">
                  ★ HIPPOCAMPUS
                </text>
                <text x="255" y="193" textAnchor="middle" fill="#fef9c3" fontSize="8" fontWeight="600">
                  (Delayed Recall)
                </text>
              </g>

              {/* 8. SYNAPTIC NEURAL IMPULSE WAVES (Frontal <-> Parietal <-> Temporal Networks) */}
              {isSynapticActive && (
                <g pointerEvents="none">
                  {/* Frontal-to-Parietal Working Memory Axonal Tract (Superior Longitudinal Fasciculus) */}
                  <path
                    d="M 180 135 C 220 95, 280 85, 330 115"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    className={prefersReducedMotion ? 'opacity-70' : 'axonal-wave-motion'}
                  />
                  {/* Parietal-to-Temporal Visuospatial Arc */}
                  <path
                    d="M 350 140 C 370 170, 355 210, 310 240"
                    fill="none"
                    stroke="#818cf8"
                    strokeWidth="2"
                    strokeLinecap="round"
                    className={prefersReducedMotion ? 'opacity-70' : 'axonal-wave-motion'}
                  />
                  {/* Frontal-to-Temporal Uncinate Fasciculus (Executive-Semantic Arc) */}
                  <path
                    d="M 170 180 C 190 210, 215 225, 255 245"
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="2"
                    strokeLinecap="round"
                    className={prefersReducedMotion ? 'opacity-70' : 'axonal-wave-motion'}
                  />
                  {/* Temporal-to-Hippocampus Perforant Path */}
                  <path
                    d="M 270 250 C 275 240, 270 230, 260 220"
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    className={prefersReducedMotion ? 'opacity-70' : 'axonal-wave-motion'}
                  />

                  {/* Synaptic Bioluminescent Nodes (Flash dynamically when motion allowed) */}
                  <circle cx="180" cy="135" r="4" fill="#38bdf8" className={prefersReducedMotion ? 'opacity-80' : 'synaptic-node-pulse'} />
                  <circle cx="330" cy="115" r="4" fill="#818cf8" className={prefersReducedMotion ? 'opacity-80' : 'synaptic-node-pulse'} />
                  <circle cx="310" cy="240" r="4" fill="#34d399" className={prefersReducedMotion ? 'opacity-80' : 'synaptic-node-pulse'} />
                  <circle cx="260" cy="220" r="4" fill="#fbbf24" className={prefersReducedMotion ? 'opacity-80' : 'synaptic-node-pulse'} />
                </g>
              )}
            </svg>
            </div>

            {/* Quick Anatomical Selector Pills cleanly below SVG */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2">
              {(['FRONTAL_LOBE', 'TEMPORAL_LOBE', 'HIPPOCAMPUS', 'PARIETAL_LOBE', 'OCCIPITAL_LOBE', 'CEREBELLUM'] as BrainTarget[]).map(
                (id) => {
                  const isSel = activeId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleStructureClick(id)}
                      className={`min-h-[36px] rounded-lg px-2.5 py-1 text-[10px] font-bold tracking-wider transition-colors cursor-pointer ${
                        isSel
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : isHighlighted(id)
                            ? 'border border-amber-300 bg-amber-50 text-amber-900'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {id.replace('_', ' ')}
                    </button>
                  );
                }
              )}
            </div>
          </div>
        )}

        {/* VIEW 2: INTERACTIVE CLOCK DRAWING TEST (CDT) VISUALIZER */}
        {internalView === 'CLOCK_DRAWING_TEST' && (
          <div className="relative flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 min-h-[360px]">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Clock className="h-4 w-4 text-amber-600" />
                    Clock Drawing Test (CDT 11:10 Visualizer)
                  </h4>
                  <p className="text-[11px] text-slate-600">
                    Standard Mini-Cog CDT target: 11:10
                  </p>
                </div>
                <span
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                    currentCdtScore === 2
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      : currentCdtScore === 1
                        ? 'border-amber-300 bg-amber-50 text-amber-800'
                        : `border-rose-300 bg-rose-50 text-rose-800 ${prefersReducedMotion ? '' : 'animate-pulse'}`
                  }`}
                >
                  Score {currentCdtScore}/2 · {currentCdtScore === 2 ? 'Normal' : currentCdtScore === 1 ? 'Mild Deficit' : 'Abnormal'}
                </span>
              </div>

              {/* CDT Score Selector Buttons */}
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {[
                  {
                    score: 2 as const,
                    title: 'Score 2: Normal',
                    subtitle: 'Normal Contour & Hands',
                    desc: 'Perfect contour, 12 numbers placed correctly, hands at 11:10',
                  },
                  {
                    score: 1 as const,
                    title: 'Score 1: Mild Deficit',
                    subtitle: 'Mild Spatial Deficit',
                    desc: 'Mild spatial distortion or number clustering',
                  },
                  {
                    score: 0 as const,
                    title: 'Score 0: Abnormal',
                    subtitle: 'Severe Visuospatial Failure',
                    desc: 'Severe visuospatial failure, numbers outside contour',
                  },
                ].map((item) => {
                  const isCur = currentCdtScore === item.score;
                  return (
                    <button
                      key={item.score}
                      type="button"
                      onClick={() => handleCdtScoreChange(item.score)}
                      className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl border p-2 text-center transition-all cursor-pointer ${
                        isCur
                          ? 'border-amber-500 bg-amber-50 text-amber-950 ring-2 ring-amber-400/50 shadow-xs font-bold'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      <span className="text-xs font-bold">{item.title}</span>
                      <span className="text-[10px] text-slate-600">{item.subtitle}</span>
                    </button>
                  );
                })}
              </div>

              {/* Dynamic SVG Clock Rendering Based on Score */}
              <div className="mt-3 flex items-center justify-center rounded-xl border border-slate-200 bg-slate-900 p-3">
                <svg
                  viewBox="0 0 260 170"
                  className="h-[150px] w-auto select-none"
                  aria-label="Clock Drawing Test actual visual rendering based on cognitive score"
                >
                  <defs>
                    <radialGradient id="clockDialGrad" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#0f172a" />
                      <stop offset="100%" stopColor="#020617" />
                    </radialGradient>
                  </defs>

                  {/* SCORE 2: PERFECT CIRCLE & ACCURATE QUADRANTS */}
                  {currentCdtScore === 2 && (
                    <g transform="translate(130, 85)">
                      {/* Perfect Circular Contour */}
                      <circle cx="0" cy="0" r="68" fill="url(#clockDialGrad)" stroke="#10b981" strokeWidth="3" />
                      <circle cx="0" cy="0" r="3" fill="#38bdf8" />

                      {/* 12 numbers evenly distributed */}
                      {[
                        { num: '12', x: 0, y: -52 },
                        { num: '1', x: 26, y: -45 },
                        { num: '2', x: 46, y: -26 },
                        { num: '3', x: 53, y: 4 },
                        { num: '4', x: 46, y: 34 },
                        { num: '5', x: 26, y: 53 },
                        { num: '6', x: 0, y: 58 },
                        { num: '7', x: -26, y: 53 },
                        { num: '8', x: -46, y: 34 },
                        { num: '9', x: -53, y: 4 },
                        { num: '10', x: -46, y: -26 },
                        { num: '11', x: -26, y: -45 },
                      ].map((pos) => (
                        <text
                          key={pos.num}
                          x={pos.x}
                          y={pos.y}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill="#f8fafc"
                          fontSize="9"
                          fontWeight="700"
                        >
                          {pos.num}
                        </text>
                      ))}

                      {/* Hour hand pointing accurately to 11 (short) */}
                      <line x1="0" y1="0" x2="-20" y2="-34" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
                      {/* Minute hand pointing accurately to 2 (10 past 11, long) */}
                      <line x1="0" y1="0" x2="35" y2="-20" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
                      <text x="0" y="24" textAnchor="middle" fill="#6ee7b7" fontSize="8" fontWeight="700">
                        11:10 (10 past 11)
                      </text>
                    </g>
                  )}

                  {/* SCORE 1: MILD SPATIAL DISTORTION / RIGHT-HEMISPHERE CLUSTERING */}
                  {currentCdtScore === 1 && (
                    <g transform="translate(130, 85)">
                      {/* Slightly egg-shaped / flattened contour */}
                      <ellipse cx="2" cy="0" rx="70" ry="62" fill="url(#clockDialGrad)" stroke="#f59e0b" strokeWidth="2.5" />
                      <circle cx="2" cy="0" r="3" fill="#f59e0b" />

                      {/* Numbers clustered on the right side */}
                      {[
                        { num: '12', x: 10, y: -48 },
                        { num: '1', x: 30, y: -44 },
                        { num: '2', x: 48, y: -30 },
                        { num: '3', x: 55, y: -12 },
                        { num: '4', x: 54, y: 8 },
                        { num: '5', x: 48, y: 28 },
                        { num: '6', x: 36, y: 44 },
                        { num: '7', x: 18, y: 52 },
                        { num: '8', x: -2, y: 50 },
                        { num: '9', x: -30, y: 40 },
                        { num: '10', x: -50, y: 15 },
                        { num: '11', x: -42, y: -25 },
                      ].map((pos) => (
                        <text
                          key={pos.num}
                          x={pos.x}
                          y={pos.y}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill="#fde68a"
                          fontSize="9"
                          fontWeight="700"
                        >
                          {pos.num}
                        </text>
                      ))}

                      {/* Hands slightly misplaced (e.g. pointing to 10:10 or equal lengths) */}
                      <line x1="2" y1="0" x2="-28" y2="-20" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
                      <line x1="2" y1="0" x2="35" y2="-12" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
                      <text x="2" y="24" textAnchor="middle" fill="#fcd34d" fontSize="8" fontWeight="700">
                        Spatial Crowding / Slight Error
                      </text>
                    </g>
                  )}

                  {/* SCORE 0: SEVERE VISUOSPATIAL FAILURE / PERSEVERATION */}
                  {currentCdtScore === 0 && (
                    <g transform="translate(130, 85)">
                      {/* Irregular polygon contour unclosed */}
                      <path
                        d="M -60 -40 C -30 -65, 40 -55, 65 -20 C 75 25, 40 60, -10 65 C -55 55, -75 10, -60 -40"
                        fill="url(#clockDialGrad)"
                        stroke="#f43f5e"
                        strokeWidth="2.5"
                        strokeDasharray="4 2"
                      />

                      {/* Repetitive numbers or numbers wandering outside circle */}
                      <text x="-40" y="-30" fill="#fda4af" fontSize="9" fontWeight="700">
                        1
                      </text>
                      <text x="-15" y="-40" fill="#fda4af" fontSize="9" fontWeight="700">
                        2
                      </text>
                      <text x="15" y="-40" fill="#fda4af" fontSize="9" fontWeight="700">
                        3
                      </text>
                      <text x="45" y="-20" fill="#fda4af" fontSize="9" fontWeight="700">
                        4
                      </text>
                      <text x="50" y="5" fill="#fda4af" fontSize="9" fontWeight="700">
                        1
                      </text>
                      <text x="35" y="35" fill="#fda4af" fontSize="9" fontWeight="700">
                        2
                      </text>
                      <text x="5" y="45" fill="#fda4af" fontSize="9" fontWeight="700">
                        3
                      </text>
                      {/* Numbers drawn outside border */}
                      <text x="80" y="20" fill="#fb7185" fontSize="9" fontWeight="800">
                        12
                      </text>
                      <text x="-75" y="30" fill="#fb7185" fontSize="9" fontWeight="800">
                        11
                      </text>

                      {/* Disconnected or straight lines */}
                      <line x1="-30" y1="10" x2="45" y2="10" stroke="#f43f5e" strokeWidth="2.5" strokeLinecap="round" />
                      <line x1="0" y1="-25" x2="0" y2="40" stroke="#f43f5e" strokeWidth="2" strokeDasharray="3 3" />
                      <text x="0" y="-10" textAnchor="middle" fill="#fecdd3" fontSize="8" fontWeight="800">
                        🚨 Perseveration & Praxis Loss
                      </text>
                    </g>
                  )}
                </svg>
              </div>
            </div>

            {/* CDT Neurocognitive Rationale Card */}
            <div className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-1 font-mono">
                <span className="text-slate-600">Frontal Executive + Parietal Praxis:</span>
                <span className="font-bold text-amber-800">
                  {currentCdtScore === 2 ? 'Fully Intact' : currentCdtScore === 1 ? 'Mild Impairment' : 'Executive Collapse'}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-700 leading-relaxed">
                {currentCdtScore === 2
                  ? 'Symmetric contour & accurate 11:10 angles · Preserved frontoparietal networks'
                  : currentCdtScore === 1
                    ? 'Spatial quadrant crowding or angle error · Subtle executive strain'
                    : 'Perseveration or contour distortion · Frontoparietal network disruption'}
              </p>
            </div>
          </div>
        )}

        {/* VIEW 3: MICROVASCULAR WHITE MATTER & HIPPOCAMPAL VOLUME */}
        {internalView === 'VASCULAR_WHITE_MATTER' && (
          <div className="relative flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 min-h-[360px]">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Layers className="h-4 w-4 text-sky-600" />
                    Subcortical White Matter Leukoaraiosis & Hippocampal Volumetry
                  </h4>
                  <p className="text-[11px] text-slate-600">
                    Fazekas WMH grading & MTA volumetry
                  </p>
                </div>
                <span className="rounded-md border border-sky-300 bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-800">
                  Fazekas Grade {currentFazekas}/3
                </span>
              </div>

              {/* Fazekas Grade Selector Tabs */}
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { grade: 0 as const, label: 'Grade 0: None', desc: 'No ischemia' },
                  { grade: 1 as const, label: 'Grade 1: Punctate', desc: 'Focal lesions' },
                  { grade: 2 as const, label: 'Grade 2: Confluent', desc: 'Bridges formed' },
                  { grade: 3 as const, label: 'Grade 3: Diffuse', desc: 'Severe WMH' },
                ].map((item) => {
                  const isCur = currentFazekas === item.grade;
                  return (
                    <button
                      key={item.grade}
                      type="button"
                      onClick={() => {
                        setInternalFazekas(item.grade);
                        onFazekasGradeChange?.(item.grade);
                      }}
                      className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl border p-2 text-center transition-all cursor-pointer ${
                        isCur
                          ? 'border-sky-500 bg-sky-50 text-sky-950 ring-2 ring-sky-400/50 shadow-xs font-bold'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      <span className="text-xs font-bold uppercase">{item.label}</span>
                      <span className="text-[10px] text-slate-600">{item.desc}</span>
                    </button>
                  );
                })}
              </div>

              {/* Axial Brain Ventricles & White Matter Hyperintensity SVG */}
              <div className="mt-3 flex items-center justify-center rounded-xl border border-slate-200 bg-slate-900 p-3">
                <svg
                  viewBox="0 0 280 140"
                  className="h-[125px] w-auto select-none"
                  aria-label="Axial cross-section showing lateral ventricles and subcortical white matter hyperintensities"
                >
                  {/* Axial Brain Oval */}
                  <ellipse cx="140" cy="70" rx="125" ry="65" fill="#0f172a" stroke="#334155" strokeWidth="2" />

                  {/* Lateral Ventricles (Butterfly shape) */}
                  {/* Left Ventricle */}
                  <path
                    d="M 125 50 C 115 60, 115 80, 125 90 C 130 80, 130 60, 125 50 Z"
                    fill="#020617"
                    stroke="#38bdf8"
                    strokeWidth="1.5"
                  />
                  {/* Right Ventricle */}
                  <path
                    d="M 155 50 C 165 60, 165 80, 155 90 C 150 80, 150 60, 155 50 Z"
                    fill="#020617"
                    stroke="#38bdf8"
                    strokeWidth="1.5"
                  />
                  <line x1="140" y1="35" x2="140" y2="105" stroke="#334155" strokeWidth="1" strokeDasharray="3 3" />

                  {/* Periventricular Caps & Deep White Matter Lesions based on Fazekas Grade */}
                  {currentFazekas >= 1 && (
                    <g filter="url(#brainGlow)">
                      {/* Punctate lesions (Grade 1) */}
                      <circle cx="105" cy="55" r="3" fill="#fde047" opacity="0.9" />
                      <circle cx="175" cy="55" r="3" fill="#fde047" opacity="0.9" />
                      <circle cx="95" cy="75" r="2.5" fill="#fde047" opacity="0.9" />
                      <circle cx="185" cy="75" r="2.5" fill="#fde047" opacity="0.9" />
                    </g>
                  )}

                  {currentFazekas >= 2 && (
                    <g filter="url(#brainGlow)">
                      {/* Confluent periventricular halos (Grade 2) */}
                      <path d="M 120 45 C 105 45, 105 95, 120 95" fill="none" stroke="#f59e0b" strokeWidth="4" opacity="0.8" />
                      <path d="M 160 45 C 175 45, 175 95, 160 95" fill="none" stroke="#f59e0b" strokeWidth="4" opacity="0.8" />
                      <circle cx="90" cy="65" r="4" fill="#f59e0b" opacity="0.9" />
                      <circle cx="190" cy="65" r="4" fill="#f59e0b" opacity="0.9" />
                    </g>
                  )}

                  {currentFazekas >= 3 && (
                    <g filter="url(#brainGlow)">
                      {/* Diffuse large confluent leukoaraiosis (Grade 3) */}
                      <ellipse cx="90" cy="70" rx="20" ry="15" fill="#e11d48" fillOpacity="0.7" stroke="#fb7185" strokeWidth="1.5" />
                      <ellipse cx="190" cy="70" rx="20" ry="15" fill="#e11d48" fillOpacity="0.7" stroke="#fb7185" strokeWidth="1.5" />
                      <path d="M 115 40 C 90 35, 90 105, 115 100" fill="none" stroke="#e11d48" strokeWidth="6" opacity="0.85" />
                      <path d="M 165 40 C 190 35, 190 105, 165 100" fill="none" stroke="#e11d48" strokeWidth="6" opacity="0.85" />
                    </g>
                  )}

                  <text x="140" y="128" textAnchor="middle" fill="#bae6fd" fontSize="8" fontWeight="700">
                    Axial CT/MRI: Periventricular & Deep White Matter Leukoaraiosis
                  </text>
                </svg>
              </div>
            </div>

            {/* Hippocampal Volume & Atrophy Index Bar */}
            <div className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-2.5">
              <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                <span className="text-slate-700 font-medium flex items-center gap-1">
                  <Brain className="h-3.5 w-3.5 text-amber-600" />
                  Hippocampal Volume %:
                </span>
                <span className="font-mono font-bold text-amber-800">
                  {hippocampalVolumePct}% ({hippocampalVolumePct < 70 ? 'Significant Atrophy' : hippocampalVolumePct < 85 ? 'Borderline' : 'Preserved'})
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    hippocampalVolumePct < 70
                      ? 'bg-rose-500'
                      : hippocampalVolumePct < 85
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  }`}
                  style={{ width: `${hippocampalVolumePct}%` }}
                />
              </div>
              <p className="text-[10px] text-slate-600">
                Subcortical ischemia & MTA correlate with vascular cognitive impairment.
              </p>
            </div>
          </div>
        )}

        {/* CLINICAL INSPECTOR CARD (Stacked cleanly below SVG) */}
        <div className="flex flex-col justify-between">
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            {/* Header: Structure & Hindi Name */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-700">
                  Target: {selectedDetail.id}
                </span>
                <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                  CogniVision Inspection
                </span>
              </div>
              <h4 className="mt-0.5 text-base font-bold text-slate-900">{selectedDetail.name}</h4>
              <p className="text-xs font-semibold text-indigo-800">{selectedDetail.subheading}</p>
            </div>

            {/* Associated Domain Badge */}
            <div className="flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-900">
              <Award className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
              <span>{selectedDetail.associatedDomain}</span>
            </div>

            {/* Neuroanatomy Details */}
            <div className="space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1">
                <Info className="h-3.5 w-3.5 text-indigo-600" />
                Neurofunctional Anatomy & Connections
              </span>
              <p className="text-xs text-slate-700 leading-relaxed">{selectedDetail.neuroanatomy}</p>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {/* Cognitive Screening Relevance */}
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span>Screening & Mini-Cog Significance</span>
                </div>
                <p className="mt-1 text-[11px] text-amber-900/90 leading-relaxed">
                  {selectedDetail.screeningSignificance} {selectedDetail.testRelevance}
                </p>
              </div>

              {/* Kiosk Informant Guidance */}
              <div className="rounded-lg border border-cyan-200 bg-cyan-50 p-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-cyan-900">
                  <HelpCircle className="h-3.5 w-3.5 shrink-0 text-cyan-700" />
                  <span>Caregiver & Informant Query</span>
                </div>
                <p className="mt-1 text-xs text-cyan-900 font-medium leading-relaxed italic">
                  "{selectedDetail.informantQuery}"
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

      {/* Domain Breakdown Progress Cards Bottom */}
      <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-2.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-800">
            Executive (Frontal)
          </span>
          <div className="mt-1 flex items-baseline justify-between gap-1">
            <span className="text-base font-bold text-slate-900">
              {domainBreakdown.executiveFunction ?? 85}%
            </span>
            <span className="text-[10px] font-semibold text-sky-800">Clock Draw</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-sky-200/70">
            <div
              className="h-full rounded-full bg-sky-600 transition-all duration-500"
              style={{ width: `${domainBreakdown.executiveFunction ?? 85}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-2.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
            Memory (Hippocampus)
          </span>
          <div className="mt-1 flex items-baseline justify-between gap-1">
            <span className="text-base font-bold text-slate-900">
              {domainBreakdown.memory ?? 70}%
            </span>
            <span className="text-[10px] font-semibold text-amber-800">3-Word Recall</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-amber-200/70">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                (domainBreakdown.memory ?? 70) < 60 ? 'bg-rose-600' : 'bg-amber-600'
              }`}
              style={{ width: `${domainBreakdown.memory ?? 70}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-2.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-800">
            Spatial (Parietal)
          </span>
          <div className="mt-1 flex items-baseline justify-between gap-1">
            <span className="text-base font-bold text-slate-900">
              {domainBreakdown.orientation ?? 90}%
            </span>
            <span className="text-[10px] font-semibold text-indigo-800">Orientation</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-indigo-200/70">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-500"
              style={{ width: `${domainBreakdown.orientation ?? 90}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
            Language (Temporal)
          </span>
          <div className="mt-1 flex items-baseline justify-between gap-1">
            <span className="text-base font-bold text-slate-900">
              {domainBreakdown.language ?? 80}%
            </span>
            <span className="text-[10px] font-semibold text-emerald-800">Fluency</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-emerald-200/70">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-500"
              style={{ width: `${domainBreakdown.language ?? 80}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default BrainLobesDiagram;
