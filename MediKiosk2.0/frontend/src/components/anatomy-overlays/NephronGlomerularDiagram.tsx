import React, { useState, useMemo } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';
import type { PatientSex } from './PancreasLiverDiagram';
import {
  Activity,
  CheckCircle2,
  ChevronRight,
  Droplets,
  Filter,
  Gauge,
  Info,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Scale,
  ShieldAlert,
  Sparkles,
  Waves,
} from 'lucide-react';

export type NephronTarget =
  | 'GLOMERULUS'
  | 'BOWMANS_CAPSULE'
  | 'PCT'
  | 'LOOP_OF_HENLE'
  | 'DCT'
  | 'COLLECTING_DUCT'
  | 'JUXTAGLOMERULAR'
  | 'AFFERENT_EFFERENT';

export type AlbuminuriaGrade = 'A1' | 'A2' | 'A3';
export type CkdStage = 'G1' | 'G2' | 'G3a' | 'G3b' | 'G4' | 'G5';
export type KdigoRiskCategory = 'LOW' | 'MODERATE' | 'HIGH' | 'VERY_HIGH';
export type NephronViewMode = 'FULL_NEPHRON' | 'GLOMERULUS_ZOOM' | 'KDIGO_MATRIX';

export interface NephronGlomerularDiagramProps {
  highlightTargets?: string[];
  riskLevel?: 'LOW' | 'MODERATE' | 'ELEVATED' | 'CRITICAL';
  showPulsingGlow?: boolean;
  selectedStructureId?: NephronTarget | null;
  onSelectStructure?: (structure: NephronTarget) => void;
  eGfr?: number;
  uAcr?: number;
  serumCreatinine?: number;
  patientAge?: number;
  patientSex?: PatientSex;
  className?: string;
  compact?: boolean;
  initialViewMode?: NephronViewMode;
}

interface StructureDetail {
  id: NephronTarget;
  name: string;
  subheading: string;
  anatomicalLocation: string;
  physiologicalRole: string;
  clinicalSignificance: string;
  kdigoRelevance: string;
  normalStatus: string;
}

const STRUCTURE_DATA: Record<NephronTarget, StructureDetail> = {
  GLOMERULUS: {
    id: 'GLOMERULUS',
    name: 'Glomerular Capillary Tuft & Filtration Barrier',
    subheading: 'Fenestrated Endothelium, GBM & Podocyte Slit Diaphragms',
    anatomicalLocation: 'Renal Cortex — Core of Renal Corpuscle',
    physiologicalRole:
      'Ultrafiltration of ~180 L/day plasma (~125 mL/min) driven by high glomerular hydrostatic pressure (P_gc ~60 mmHg). Tri-laminar barrier selectively sieves by molecular size and negative electrostatic charge.',
    clinicalSignificance:
      'Diabetic glomerulosclerosis and hypertensive nephrosclerosis strip polyanionic heparan sulfates from the GBM and damage podocyte slit diaphragms (nephrin/podocin), triggering pathologic albumin leakage.',
    kdigoRelevance:
      'Primary determinant of eGFR. KDIGO 2024 mandates evaluating both eGFR (G-stage) and uACR (A-stage) together to quantify glomerular filtration injury.',
    normalStatus:
      'Intact podocyte pedicels with ~40 Å slit diaphragms; filtration fraction ~20%; minimal protein passage (uACR < 30 mg/g).',
  },
  BOWMANS_CAPSULE: {
    id: 'BOWMANS_CAPSULE',
    name: "Bowman's Capsule & Podocyte Visceral Layer",
    subheading: 'Parietal Epithelium, Visceral Podocytes & Urinary Space',
    anatomicalLocation: 'Renal Cortex — Enclosing Glomerular Capillaries',
    physiologicalRole:
      'Double-walled epithelial cup that captures primary ultrafiltrate in Bowman’s urinary space (~15 mmHg hydrostatic pressure) and channels fluid into the neck of the Proximal Convoluted Tubule.',
    clinicalSignificance:
      'Parietal epithelial proliferation forms fibrocellular crescents in rapidly progressive glomerulonephritis (RPGN). Podocyte foot process effacement causes nephrotic syndrome.',
    kdigoRelevance:
      'Urinary tract obstruction or increased Bowman space pressure opposes filtration, directly depressing net filtration pressure (NFP = P_gc - P_bs - π_gc) and precipitously lowering eGFR.',
    normalStatus:
      'Patent urinary space with single-cell squamous parietal lining and delicate visceral podocyte interdigitations.',
  },
  PCT: {
    id: 'PCT',
    name: 'Proximal Convoluted Tubule (PCT)',
    subheading: 'Microvillar Brush Border & SGLT2 Glucose/Na+ Cotransport',
    anatomicalLocation: 'Renal Cortex — Originating at Urinary Pole of Corpuscle',
    physiologicalRole:
      'Reabsorbs ~65% of filtered H2O, Na+, and Cl-, and 100% of filtered glucose and amino acids. Apical dense microvilli brush border vastly expands surface area with basolateral Na+/K+ ATPase pumps.',
    clinicalSignificance:
      'Primary site of SGLT2 cotransporters. Inhibiting SGLT2 reduces proximal Na+/glucose reabsorption, increasing distal delivery to the macula densa and restoring tubuloglomerular feedback.',
    kdigoRelevance:
      'KDIGO 2024 Level 1A recommendation: SGLT2 inhibitors (empagliflozin/dapagliflozin) slow CKD progression and reduce cardiovascular death across eGFR 20–90 mL/min/1.73m².',
    normalStatus:
      'Dense microvillar brush border, intact SGLT2/GLUT2 transporters, complete glucose reabsorption below plasma glucose threshold (~180 mg/dL).',
  },
  LOOP_OF_HENLE: {
    id: 'LOOP_OF_HENLE',
    name: 'Loop of Henle (Countercurrent Multiplier)',
    subheading: 'Descending Thin Limb (AQP1) & Ascending Thick Limb (NKCC2)',
    anatomicalLocation: 'Renal Medulla — Outer to Deep Medullary Axis',
    physiologicalRole:
      'Creates hyperosmolar medullary gradient (300 to 1,200 mOsm/kg). Descending limb is water-permeable (AQP1); Ascending Thick Limb (TAL) is impermeable to water and actively pumps Na+/K+/2Cl- via NKCC2.',
    clinicalSignificance:
      'Site of loop diuretic action (furosemide/torsemide). High metabolic demand and relative medullary hypoxia make the medullary thick ascending limb extremely vulnerable to ischemic acute tubular necrosis (ATN).',
    kdigoRelevance:
      'Impaired medullary concentrating ability is an early hallmark of tubulointerstitial CKD, presenting clinically as isosthenuria and nocturia.',
    normalStatus:
      'Robust countercurrent multiplication generating 1,200 mOsm/kg papillary hypertonicity; efficient vasa recta countercurrent exchange.',
  },
  DCT: {
    id: 'DCT',
    name: 'Distal Convoluted Tubule (DCT) & Macula Densa',
    subheading: 'NCC Cotransporter & Tubuloglomerular Feedback (TGF)',
    anatomicalLocation: 'Renal Cortex — Passing Adjacent to Vascular Pole',
    physiologicalRole:
      'Fine-tunes electrolyte reabsorption via thiazide-sensitive Na+-Cl- cotransporter (NCC). The specialized Macula Densa plaque senses tubular luminal NaCl concentration to modulate afferent arteriole tone.',
    clinicalSignificance:
      'Tubuloglomerular feedback (TGF) prevents hyperfiltration injury: decreased distal NaCl induces afferent vasodilation and renin release; increased distal NaCl prompts afferent constriction.',
    kdigoRelevance:
      'In diabetic kidney disease, proximal hyper-reabsorption starves the macula densa of NaCl, inappropriately dilating the afferent arteriole and inducing destructive glomerular hypertension.',
    normalStatus:
      'Dilute luminal fluid (~100–150 mOsm/kg); responsive macula densa TGF sensing; normal calcium/magnesium handling via TRPM6/NCX1.',
  },
  COLLECTING_DUCT: {
    id: 'COLLECTING_DUCT',
    name: 'Cortical & Medullary Collecting Duct',
    subheading: 'Aquaporin-2 (ADH), ENaC (Aldosterone) & Intercalated Cells',
    anatomicalLocation: 'Renal Cortex to Medullary Pyramid and Papilla',
    physiologicalRole:
      'Final site for water balance and urine concentration. Principal cells insert AQP2 water channels in response to Vasopressin/ADH; intercalated cells regulate systemic H+/HCO3- acid-base equilibrium.',
    clinicalSignificance:
      'Target of mineralocorticoid receptor antagonists (MRA). Overactivation drives interstitial fibrosis, inflammation, and glomerulosclerosis.',
    kdigoRelevance:
      'KDIGO 2024 recommends non-steroidal MRAs (Finerenone) for patients with T2D and CKD (eGFR ≥25, uACR ≥30 mg/g) to mitigate renal event risks without severe hyperkalemia.',
    normalStatus:
      'Dynamic AQP2 apical trafficking regulated by serum osmolality; urine osmolality flexible from 50 to 1,200 mOsm/kg.',
  },
  JUXTAGLOMERULAR: {
    id: 'JUXTAGLOMERULAR',
    name: 'Juxtaglomerular Apparatus (JGA)',
    subheading: 'Juxtaglomerular Granular Cells & Renin-Angiotensin Axis',
    anatomicalLocation: 'Vascular Pole — Tunica Media of Afferent Arteriole',
    physiologicalRole:
      'Modified vascular smooth muscle cells synthesize, store, and exocytose renin in response to decreased renal perfusion pressure, sympathetic β1 stimulation, or low macula densa NaCl signaling.',
    clinicalSignificance:
      'Drives systemic Renin-Angiotensin-Aldosterone System (RAAS). Angiotensin II preferentially constricts the efferent arteriole to maintain GFR during systemic hypotension.',
    kdigoRelevance:
      'Cornerstone of CKD therapy: ACE inhibitors / ARBs block Ang II-mediated efferent constriction, lowering intraglomerular capillary hypertension and retarding proteinuria.',
    normalStatus:
      'Balanced basal renin release maintaining normal renal autoregulation between mean arterial pressures of 80 to 180 mmHg.',
  },
  AFFERENT_EFFERENT: {
    id: 'AFFERENT_EFFERENT',
    name: 'Arteriolar Hemodynamics & Microvascular Tone',
    subheading: 'Afferent (Inflow) vs Efferent (Outflow) Caliber Regulation',
    anatomicalLocation: 'Vascular Pole of Renal Corpuscle',
    physiologicalRole:
      'The afferent arteriole delivers high renal blood flow (~1.2 L/min, 20% of cardiac output). The narrower efferent arteriole provides post-glomerular resistance, creating high capillary hydrostatic pressure (~60 mmHg).',
    clinicalSignificance:
      'NSAIDs inhibit vasodilatory prostaglandins, constricting the afferent arteriole. ACEi/ARBs dilate the efferent arteriole. Together with diuretics ("triple whammy"), they precipitate acute hemodynamic GFR collapse.',
    kdigoRelevance:
      'KDIGO warns against combining NSAIDs with RAS blockade. An initial eGFR dip of up to 30% upon starting ACEi/ARB or SGLT2i reflects hemodynamic pressure unloading, not toxic damage.',
    normalStatus:
      'Afferent caliber > Efferent caliber; normal glomerular filtration fraction of 0.20 (GFR / RPF).',
  },
};

/**
 * CKD-EPI 2021 Race-Free Equation
 * Recommended by the NKF-ASN Task Force & KDIGO 2024 guidelines.
 * eGFR = 142 * min(Scr/κ, 1)^α * max(Scr/κ, 1)^(-1.200) * 0.9938^Age * (1.012 if female)
 */
function calculateCkdEpi2021(
  serumCreatinine: number,
  age: number,
  sex: PatientSex
): number {
  const kappa = sex === 'female' ? 0.7 : 0.9;
  const alpha = sex === 'female' ? -0.241 : -0.302;
  const minVal = Math.min(serumCreatinine / kappa, 1);
  const maxVal = Math.max(serumCreatinine / kappa, 1);
  const sexFactor = sex === 'female' ? 1.012 : 1.0;

  const egfr =
    142 *
    Math.pow(minVal, alpha) *
    Math.pow(maxVal, -1.2) *
    Math.pow(0.9938, age) *
    sexFactor;

  return Math.round(egfr * 10) / 10;
}

function getCkdGStage(egfr: number): {
  stage: CkdStage;
  label: string;
  description: string;
  color: string;
  badgeBg: string;
} {
  if (egfr >= 90) {
    return {
      stage: 'G1',
      label: 'Stage G1',
      description: 'Normal or High (≥90 mL/min/1.73m²)',
      color: 'text-emerald-700',
      badgeBg: 'bg-emerald-50 border-emerald-300 text-emerald-800',
    };
  }
  if (egfr >= 60) {
    return {
      stage: 'G2',
      label: 'Stage G2',
      description: 'Mildly Decreased (60–89 mL/min/1.73m²)',
      color: 'text-emerald-700',
      badgeBg: 'bg-emerald-50 border-emerald-300 text-emerald-800',
    };
  }
  if (egfr >= 45) {
    return {
      stage: 'G3a',
      label: 'Stage G3a',
      description: 'Mild-to-Moderately Decreased (45–59 mL/min/1.73m²)',
      color: 'text-amber-700',
      badgeBg: 'bg-amber-50 border-amber-300 text-amber-800',
    };
  }
  if (egfr >= 30) {
    return {
      stage: 'G3b',
      label: 'Stage G3b',
      description: 'Moderately-to-Severely Decreased (30–44 mL/min/1.73m²)',
      color: 'text-orange-700',
      badgeBg: 'bg-orange-50 border-orange-300 text-orange-800',
    };
  }
  if (egfr >= 15) {
    return {
      stage: 'G4',
      label: 'Stage G4',
      description: 'Severely Decreased (15–29 mL/min/1.73m²)',
      color: 'text-rose-700',
      badgeBg: 'bg-rose-50 border-rose-300 text-rose-800',
    };
  }
  return {
    stage: 'G5',
    label: 'Stage G5',
    description: 'Kidney Failure (<15 mL/min/1.73m²)',
    color: 'text-rose-700',
    badgeBg: 'bg-rose-100 border-rose-500 text-rose-900 animate-pulse',
  };
}

function getAlbuminuriaStage(uacr: number): {
  stage: AlbuminuriaGrade;
  label: string;
  description: string;
  slitDiaphragmStatus: string;
  color: string;
  badgeBg: string;
} {
  if (uacr < 30) {
    return {
      stage: 'A1',
      label: 'A1: Normal to Mildly Increased',
      description: '<30 mg/g (<3 mg/mmol)',
      slitDiaphragmStatus:
        'Slit diaphragms (~40 Å) and negative charge barrier intact. Albumin (~36 Å) repelled from urinary space.',
      color: 'text-emerald-700',
      badgeBg: 'bg-emerald-50 border-emerald-300 text-emerald-800',
    };
  }
  if (uacr <= 300) {
    return {
      stage: 'A2',
      label: 'A2: Microalbuminuria (Moderately Increased)',
      description: '30–300 mg/g (3–30 mg/mmol)',
      slitDiaphragmStatus:
        'Podocyte foot process effacement and loss of negative GBM charge. Progressive leakage of albumin into tubular filtrate.',
      color: 'text-amber-700',
      badgeBg: 'bg-amber-50 border-amber-300 text-amber-800',
    };
  }
  return {
    stage: 'A3',
    label: 'A3: Macroalbuminuria (Severely Increased)',
    description: '>300 mg/g (>30 mg/mmol)',
    slitDiaphragmStatus:
      'Severe podocyte detachment, ruptured slit diaphragms, and glomerulosclerosis. Heavy protein filtration; foamy urine alert.',
    color: 'text-rose-700',
    badgeBg: 'bg-rose-50 border-rose-300 text-rose-800',
  };
}

function getKdigoCompositeRisk(
  gStage: CkdStage,
  aStage: AlbuminuriaGrade
): {
  risk: KdigoRiskCategory;
  label: string;
  colorClass: string;
  bgBadge: string;
  borderBadge: string;
  monitoringInterval: string;
  interventions: string[];
} {
  // KDIGO 2024 Heatmap Grid: Low (Green), Moderately Increased (Yellow), High (Orange), Very High (Red)
  if (
    (gStage === 'G1' || gStage === 'G2') &&
    aStage === 'A1'
  ) {
    return {
      risk: 'LOW',
      label: 'Low Risk (Green)',
      colorClass: 'text-emerald-800',
      bgBadge: 'bg-emerald-50',
      borderBadge: 'border-emerald-300',
      monitoringInterval: 'Annual eGFR & uACR surveillance',
      interventions: [
        'Optimal BP control (<120 mmHg systolic standard per KDIGO 2024)',
        'Healthy sodium restriction (<2g/day) & physical activity',
        'Annual screening in diabetes / hypertensive patients',
      ],
    };
  }

  if (
    ((gStage === 'G1' || gStage === 'G2') && aStage === 'A2') ||
    (gStage === 'G3a' && aStage === 'A1')
  ) {
    return {
      risk: 'MODERATE',
      label: 'Moderately Increased Risk (Yellow)',
      colorClass: 'text-amber-800',
      bgBadge: 'bg-amber-50',
      borderBadge: 'border-amber-300',
      monitoringInterval: 'Every 6 to 12 months',
      interventions: [
        'Initiate SGLT2 inhibitor (Dapagliflozin 10mg / Empagliflozin 10mg)',
        'First-line RAS inhibition (ACEi or ARB) titrated to maximum tolerated dose',
        'Statin therapy for primary cardiovascular prevention',
      ],
    };
  }

  if (
    ((gStage === 'G1' || gStage === 'G2') && aStage === 'A3') ||
    (gStage === 'G3a' && aStage === 'A2') ||
    (gStage === 'G3b' && aStage === 'A1')
  ) {
    return {
      risk: 'HIGH',
      label: 'High Risk (Orange)',
      colorClass: 'text-orange-800',
      bgBadge: 'bg-orange-50',
      borderBadge: 'border-orange-300',
      monitoringInterval: 'Every 3 to 6 months',
      interventions: [
        'Combine SGLT2i + maximally tolerated ACEi/ARB',
        'Consider Non-Steroidal MRA (Finerenone) if T2D & persistent albuminuria',
        'Strict glycemic target (HbA1c 6.5–7.0%) without hypoglycemia',
        'Avoid all nephrotoxic NSAIDs and iodinated radiocontrast without hydration',
      ],
    };
  }

  // All other combinations are Very High Risk:
  // G3a-A3, G3b-A2, G3b-A3, G4 (A1-A3), G5 (A1-A3)
  return {
    risk: 'VERY_HIGH',
    label: 'Very High Risk (Red / Nephrology Trigger)',
    colorClass: 'text-rose-800',
    bgBadge: 'bg-rose-50',
    borderBadge: 'border-rose-300',
    monitoringInterval: 'Every 1 to 3 months (Urgent Nephrology Referral)',
    interventions: [
      'Urgent multidisciplinary nephrology team referral',
      'Management of CKD-MBD (phosphate binders, calcitriol/vitamin D)',
      'Anemia surveillance (iron saturation, oral/IV iron, HIF-PHI / ESAs)',
      'Metabolic acidosis correction (oral sodium bicarbonate if serum HCO3 <22 mmol/L)',
      'Pre-dialysis education and arteriovenous fistula (AVF) vascular access planning (if eGFR <20)',
    ],
  };
}

export const NephronGlomerularDiagram: React.FC<NephronGlomerularDiagramProps> = ({
  highlightTargets = ['GLOMERULUS', 'BOWMANS_CAPSULE'],
  riskLevel = 'LOW',
  showPulsingGlow = false,
  selectedStructureId,
  onSelectStructure,
  eGfr: propEgfr,
  uAcr: propUacr,
  serumCreatinine = 1.0,
  patientAge = 54,
  patientSex = 'male',
  className = '',
  compact = false,
  initialViewMode = 'FULL_NEPHRON',
}) => {
  const [internalSelected, setInternalSelected] = useState<NephronTarget | null>('GLOMERULUS');
  const [viewMode, setViewMode] = useState<NephronViewMode>(initialViewMode);
  const [flowAnimationActive, setFlowAnimationActive] = useState<boolean>(true);

  // Clinical Parameter States (interactive sliders & toggles)
  const [currentScr, setCurrentScr] = useState<number>(serumCreatinine);
  const [currentAge, setCurrentAge] = useState<number>(patientAge);
  const [currentSex, setCurrentSex] = useState<PatientSex>(patientSex);
  const [currentUacr, setCurrentUacr] = useState<number>(propUacr ?? 22);

  const activeId = selectedStructureId !== undefined ? selectedStructureId : internalSelected;
  const normalizedTargets = highlightTargets.map((t) => t.toUpperCase());
  const prefersReducedMotion = usePrefersReducedMotion();

  const isHighlighted = (id: NephronTarget) => normalizedTargets.includes(id);
  const isPulsing = showPulsingGlow || riskLevel === 'CRITICAL' || riskLevel === 'ELEVATED';

  // Derived real-time CKD-EPI 2021 race-free eGFR
  const derivedEgfr = useMemo(() => {
    if (propEgfr !== undefined && currentScr === serumCreatinine && currentAge === patientAge && currentSex === patientSex) {
      return propEgfr;
    }
    return calculateCkdEpi2021(currentScr, currentAge, currentSex);
  }, [propEgfr, currentScr, serumCreatinine, currentAge, patientAge, currentSex, patientSex]);

  const ckdGStageInfo = useMemo(() => getCkdGStage(derivedEgfr), [derivedEgfr]);
  const albuminuriaStageInfo = useMemo(() => getAlbuminuriaStage(currentUacr), [currentUacr]);
  const compositeRisk = useMemo(
    () => getKdigoCompositeRisk(ckdGStageInfo.stage, albuminuriaStageInfo.stage),
    [ckdGStageInfo.stage, albuminuriaStageInfo.stage]
  );

  const selectedDetail = activeId ? STRUCTURE_DATA[activeId] : null;

  const handleStructureClick = (id: NephronTarget) => {
    setInternalSelected(id);
    onSelectStructure?.(id);
  };

  return (
    <div
      className={`flex flex-col rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-sm ${className}`}
      data-testid="nephron-glomerular-diagram"
    >
      {/* 1. Header Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700 ring-1 ring-cyan-200">
            <Filter className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold tracking-tight text-slate-900">
                Nephron & Glomerular Ultrafiltration Architecture
              </h3>
              <span className="rounded bg-cyan-50 px-2 py-0.5 text-[10px] font-bold text-cyan-800 border border-cyan-200">
                CKD-EPI 2021 · KDIGO 2024
              </span>
            </div>
            <p className="text-xs text-slate-600">
              Corticomedullary functional anatomy, podocyte slit dynamics & microalbuminuria surveillance
            </p>
          </div>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setViewMode('FULL_NEPHRON')}
            className={`min-h-[44px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              viewMode === 'FULL_NEPHRON'
                ? 'bg-cyan-600 text-white shadow-sm font-bold'
                : 'text-slate-700 hover:text-slate-900 hover:bg-white'
            }`}
            aria-label="Switch to Full Nephron Corticomedullary Anatomy view"
          >
            <span className="flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5" />
              Full Nephron System
            </span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('GLOMERULUS_ZOOM')}
            className={`min-h-[44px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              viewMode === 'GLOMERULUS_ZOOM'
                ? 'bg-cyan-600 text-white shadow-sm font-bold'
                : 'text-slate-700 hover:text-slate-900 hover:bg-white'
            }`}
            aria-label="Switch to Renal Corpuscle and Glomerular Filtration Slit zoom"
          >
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              Renal Corpuscle & Podocyte Zoom
            </span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('KDIGO_MATRIX')}
            className={`min-h-[44px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              viewMode === 'KDIGO_MATRIX'
                ? 'bg-cyan-600 text-white shadow-sm font-bold'
                : 'text-slate-700 hover:text-slate-900 hover:bg-white'
            }`}
            aria-label="Switch to KDIGO 2024 & CKD-EPI Risk Matrix Calculator"
          >
            <span className="flex items-center gap-1.5">
              <Gauge className="h-3.5 w-3.5" />
              KDIGO 2024 Heatmap Matrix
            </span>
          </button>
        </div>
      </div>

      {/* 2. Quick Clinical Vitals & KDIGO Status Strip */}
      <div className="my-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {/* eGFR Value & Stage */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
            <span>Race-Free eGFR (CKD-EPI)</span>
            <Activity className="h-3.5 w-3.5 text-cyan-600" />
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-black text-slate-900 font-mono">{derivedEgfr}</span>
            <span className="text-[10px] text-slate-600">mL/min/1.73m²</span>
          </div>
          <div className="mt-1">
            <span
              className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-bold ${ckdGStageInfo.badgeBg}`}
            >
              {ckdGStageInfo.label} · {ckdGStageInfo.description.split(' ')[0]}
            </span>
          </div>
        </div>

        {/* Albuminuria Stage (uACR) */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
            <span>Albuminuria (uACR)</span>
            <Droplets className="h-3.5 w-3.5 text-amber-600" />
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-black text-slate-900 font-mono">{currentUacr}</span>
            <span className="text-[10px] text-slate-600">mg/g</span>
          </div>
          <div className="mt-1">
            <span
              className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-bold ${albuminuriaStageInfo.badgeBg}`}
            >
              Stage {albuminuriaStageInfo.stage} ({albuminuriaStageInfo.label.split(':')[1]?.trim() || ''})
            </span>
          </div>
        </div>

        {/* KDIGO Composite Risk Category */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
            <span>KDIGO 2024 Prognosis</span>
            <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className={`text-base font-bold ${compositeRisk.colorClass}`}>
              {compositeRisk.risk.replace('_', ' ')}
            </span>
          </div>
          <div className="mt-1">
            <span
              className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-bold ${compositeRisk.bgBadge} ${compositeRisk.borderBadge} ${compositeRisk.colorClass}`}
            >
              {compositeRisk.monitoringInterval}
            </span>
          </div>
        </div>

        {/* Interactive Flow Dynamics Toggle */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
            <span>Filtration Flow</span>
            <Waves className="h-3.5 w-3.5 text-sky-600" />
          </div>
          <button
            type="button"
            onClick={() => setFlowAnimationActive((prev) => !prev)}
            className={`mt-1.5 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold transition cursor-pointer ${
              flowAnimationActive
                ? 'border-cyan-300 bg-cyan-50 text-cyan-900'
                : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
            }`}
            aria-label={
              flowAnimationActive
                ? 'Pause animated filtration fluid dynamics'
                : 'Start animated filtration fluid dynamics'
            }
          >
            {flowAnimationActive ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {flowAnimationActive
              ? prefersReducedMotion
                ? 'Particles Active (Static)'
                : 'Filtration: Streaming'
              : 'Filtration: Paused'}
          </button>
        </div>
      </div>

      {/* 3. Albuminuria Micro-Leakage & Podocyte Slit Control Drawer */}
      <div className="mb-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
          <div className="flex flex-wrap items-center gap-2">
            <Droplets className="h-4 w-4 text-cyan-600" />
            <span className="text-xs font-bold text-slate-900">
              Podocyte Slit Diaphragm Integrity & Albuminuria Simulation
            </span>
            <span className="rounded bg-cyan-50 px-2 py-0.5 text-[10px] font-semibold text-cyan-800 border border-cyan-200">
              uACR Albumin-to-Creatinine Ratio
            </span>
          </div>

          {/* Quick Albuminuria Stage Selector Buttons */}
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setCurrentUacr(15)}
              className={`min-h-[38px] rounded px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                currentUacr < 30
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              A1 (&lt;30 Normal)
            </button>
            <button
              type="button"
              onClick={() => setCurrentUacr(140)}
              className={`min-h-[38px] rounded px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                currentUacr >= 30 && currentUacr <= 300
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              A2 (30–300 Micro)
            </button>
            <button
              type="button"
              onClick={() => setCurrentUacr(450)}
              className={`min-h-[38px] rounded px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                currentUacr > 300
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              A3 (&gt;300 Macro)
            </button>
          </div>
        </div>

        {/* Dynamic Continuous Slider & Physiological Response Callout */}
        <div className="mt-2.5 grid gap-3 sm:grid-cols-12 items-center">
          <div className="sm:col-span-7 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-slate-700">
              <span className="text-slate-600 font-medium">Continuous uACR Titration:</span>
              <span className="font-mono font-bold text-cyan-800">{currentUacr} mg/g</span>
            </div>
            <input
              type="range"
              min="5"
              max="1000"
              step="5"
              value={currentUacr}
              onChange={(e) => setCurrentUacr(Number(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-cyan-600"
              aria-label="Urine Albumin-to-Creatinine Ratio continuous slider"
            />
            <div className="flex flex-wrap justify-between gap-1 text-[10px] text-slate-600 font-mono">
              <span>5 mg/g (Pristine)</span>
              <span>30 (Micro)</span>
              <span>300 (Macro)</span>
              <span>1000+ (Nephrotic)</span>
            </div>
          </div>

          <div className="sm:col-span-5 rounded-lg bg-white p-2.5 border border-slate-200 text-[11px] leading-relaxed">
            <span className="font-semibold text-slate-900 flex items-center gap-1 mb-0.5">
              <Info className="h-3 w-3 text-cyan-600" />
              Filtration Barrier Status:
            </span>
            <p className="text-slate-700">{albuminuriaStageInfo.slitDiaphragmStatus}</p>
          </div>
        </div>
      </div>

      {/* 4. MAIN INTERACTIVE SVG VISUALIZER */}
      <div className="relative flex items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-900 p-3">
        {/* ======================================================== */}
        {/* VIEW 1: FULL NEPHRON CORTICOMEDULLARY ARCHITECTURE SVG */}
        {/* ======================================================== */}
        {viewMode === 'FULL_NEPHRON' && (
          <svg
            viewBox="0 0 760 520"
            className="h-auto w-full max-h-[520px] select-none"
            role="img"
            aria-label="Interactive 2D anatomical diagram of complete Nephron corticomedullary architecture"
          >
            <defs>
              {/* Gradients */}
              <linearGradient id="cortexGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#0f172a" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#1e293b" stopOpacity="0.6" />
              </linearGradient>

              <linearGradient id="medullaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#0b1329" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#020617" stopOpacity="0.98" />
              </linearGradient>

              {/* Blood Vessel Gradients */}
              <linearGradient id="afferentGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#ef4444" />
                <stop offset="100%" stopColor="#dc2626" />
              </linearGradient>
              <linearGradient id="efferentGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#f87171" />
                <stop offset="100%" stopColor="#e11d48" />
              </linearGradient>

              {/* Tubular Gradients */}
              <linearGradient id="bowmansGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0284c7" />
                <stop offset="100%" stopColor="#0369a1" />
              </linearGradient>
              <linearGradient id="pctGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#d97706" />
              </linearGradient>
              <linearGradient id="loopThinGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#06b6d4" />
              </linearGradient>
              <linearGradient id="loopThickGrad" x1="0%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#4f46e5" />
              </linearGradient>
              <linearGradient id="dctGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#a855f7" />
                <stop offset="100%" stopColor="#7e22ce" />
              </linearGradient>
              <linearGradient id="cdGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#10b981" />
                <stop offset="100%" stopColor="#047857" />
              </linearGradient>

              {/* Microvillar Brush Border Hatching for PCT */}
              <pattern id="brushBorderHatch" width="8" height="8" patternUnits="userSpaceOnUse">
                <line x1="0" y1="4" x2="8" y2="4" stroke="#fbbf24" strokeWidth="1" strokeDasharray="1 2" />
              </pattern>

              {/* CSS Animations */}
              <style>{`
                @keyframes filtrateFlowStream {
                  to { stroke-dashoffset: -40; }
                }
                .flow-anim-active {
                  stroke-dasharray: 6 8;
                  animation: filtrateFlowStream 1.2s linear infinite;
                }
                .blood-flow-active {
                  stroke-dasharray: 4 6;
                  animation: filtrateFlowStream 0.8s linear infinite;
                }
                .water-efflux-anim {
                  stroke-dasharray: 3 5;
                  animation: filtrateFlowStream 1.5s linear infinite;
                }
                @keyframes albuminLeakPulse {
                  0%, 100% { opacity: 0.3; transform: scale(0.9); }
                  50% { opacity: 0.95; transform: scale(1.15); }
                }
                .albumin-particle-pulse {
                  animation: albuminLeakPulse 1.8s ease-in-out infinite;
                }
                @media (prefers-reduced-motion: reduce) {
                  .flow-anim-active,
                  .blood-flow-active,
                  .water-efflux-anim,
                  .albumin-particle-pulse {
                    animation: none !important;
                    stroke-dashoffset: 0 !important;
                  }
                }
              `}</style>
            </defs>

            {/* Corticomedullary Zones Background */}
            {/* 1. Cortex Area (Top: y=0 to y=220) */}
            <rect x="10" y="10" width="740" height="210" fill="url(#cortexGradient)" rx="10" />
            <text x="30" y="38" fill="#94a3b8" fontSize="12" fontWeight="700" letterSpacing="0.8">
              RENAL CORTEX (Iso-osmotic: 300 mOsm/kg)
            </text>

            {/* Corticomedullary Boundary Line */}
            <line
              x1="20"
              y1="220"
              x2="740"
              y2="220"
              stroke="#38bdf8"
              strokeWidth="1.5"
              strokeDasharray="6 4"
              opacity="0.5"
            />
            <text x="540" y="215" fill="#38bdf8" fontSize="10" fontWeight="600" opacity="0.8">
              CORTICOMEDULLARY JUNCTION
            </text>

            {/* 2. Medulla Area (Bottom: y=220 to y=500) */}
            <rect x="10" y="222" width="740" height="288" fill="url(#medullaGradient)" rx="10" />
            <text x="30" y="245" fill="#64748b" fontSize="12" fontWeight="700" letterSpacing="0.8">
              RENAL MEDULLA (Countercurrent Hyperosmotic Gradient: 400 → 1,200 mOsm/kg)
            </text>

            {/* Depth Osmolarity Markers on Left Margin */}
            <g opacity="0.65" fontSize="10" fontWeight="600" fill="#94a3b8">
              <text x="30" y="290">Outer Medulla · 400–600 mOsm/kg</text>
              <line x1="25" y1="310" x2="200" y2="310" stroke="#334155" strokeWidth="1" strokeDasharray="2 4" />
              <text x="30" y="380">Inner Medulla · 800–1,000 mOsm/kg</text>
              <line x1="25" y1="410" x2="200" y2="410" stroke="#334155" strokeWidth="1" strokeDasharray="2 4" />
              <text x="30" y="475" fill="#38bdf8">Papillary Tip · 1,200 mOsm/kg</text>
            </g>

            {/* ============================================== */}
            {/* ANATOMICAL STRUCTURES: CLICKABLE SVG ELEMENTS */}
            {/* ============================================== */}

            {/* A. AFFERENT & EFFERENT ARTERIOLES & JGA */}
            <g
              id="target-afferent-efferent"
              className="cursor-pointer transition-all"
              onClick={() => handleStructureClick('AFFERENT_EFFERENT')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') handleStructureClick('AFFERENT_EFFERENT');
              }}
              tabIndex={0}
              role="button"
              aria-label="Afferent and Efferent Arterioles"
            >
              {/* Afferent Arteriole (Inflow: wide caliber) */}
              <path
                d="M 100 135 C 135 135, 160 135, 185 135"
                fill="none"
                stroke="url(#afferentGrad)"
                strokeWidth="14"
                strokeLinecap="round"
              />
              {/* Juxtaglomerular (JG) Granular Cells (Renin secreting cuff) */}
              <rect x="150" y="125" width="22" height="20" rx="3" fill="#06b6d4" opacity="0.8" />
              <text x="135" y="120" fill="#06b6d4" fontSize="9" fontWeight="bold">
                JG Cells (Renin)
              </text>

              {/* Efferent Arteriole (Outflow: narrower caliber) */}
              <path
                d="M 215 110 C 235 90, 260 80, 290 80"
                fill="none"
                stroke="url(#efferentGrad)"
                strokeWidth="9"
                strokeLinecap="round"
              />

              {flowAnimationActive && (
                <>
                  <path
                    d="M 100 135 L 185 135"
                    fill="none"
                    stroke="#fef08a"
                    strokeWidth="3"
                    strokeLinecap="round"
                    className={prefersReducedMotion ? 'opacity-70' : 'blood-flow-active'}
                  />
                  <path
                    d="M 215 110 C 235 90, 260 80, 290 80"
                    fill="none"
                    stroke="#fef08a"
                    strokeWidth="2"
                    strokeLinecap="round"
                    className={prefersReducedMotion ? 'opacity-70' : 'blood-flow-active'}
                  />
                </>
              )}
            </g>

            {/* B. RENAL CORPUSCLE: BOWMAN'S CAPSULE & GLOMERULUS */}
            <g
              id="target-corpuscle"
              className="cursor-pointer transition-all"
              onClick={() => handleStructureClick('GLOMERULUS')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') handleStructureClick('GLOMERULUS');
              }}
              tabIndex={0}
              role="button"
              aria-label="Renal Corpuscle, Glomerulus and Bowman's capsule"
            >
              {/* Bowman's Capsule Outer Parietal Shell */}
              <circle
                cx="200"
                cy="135"
                r="36"
                fill="#0f172a"
                stroke={activeId === 'BOWMANS_CAPSULE' || activeId === 'GLOMERULUS' ? '#38bdf8' : '#0284c7'}
                strokeWidth={activeId === 'GLOMERULUS' ? 3.5 : 2}
              />
              {/* Urinary Space cavity */}
              <circle cx="200" cy="135" r="33" fill="#0369a1" fillOpacity="0.25" />

              {/* Glomerular Capillary Loops (Tuft) */}
              <path
                d="M 188 135
                   C 185 120, 195 115, 202 120
                   C 210 115, 218 122, 215 135
                   C 218 145, 205 152, 198 145
                   C 190 150, 185 142, 188 135 Z"
                fill="#e11d48"
                fillOpacity="0.8"
                stroke="#fda4af"
                strokeWidth="2"
                className={isHighlighted('GLOMERULUS') && isPulsing && !prefersReducedMotion ? 'animate-pulse' : ''}
              />

              {/* Albuminuria Protein Particles Leaking into Bowman's space */}
              {currentUacr >= 30 && (
                <g className={prefersReducedMotion ? 'opacity-80' : 'albumin-particle-pulse'}>
                  <circle cx="178" cy="125" r="2.5" fill="#fde047" />
                  <circle cx="218" cy="142" r="2.5" fill="#fde047" />
                  {currentUacr > 300 && (
                    <>
                      <circle cx="182" cy="145" r="3" fill="#facc15" />
                      <circle cx="212" cy="120" r="3" fill="#facc15" />
                      <circle cx="200" cy="158" r="3.5" fill="#eab308" />
                    </>
                  )}
                </g>
              )}
            </g>

            {/* C. PROXIMAL CONVOLUTED TUBULE (PCT) */}
            <g
              id="target-pct"
              className="cursor-pointer transition-all"
              onClick={() => handleStructureClick('PCT')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') handleStructureClick('PCT');
              }}
              tabIndex={0}
              role="button"
              aria-label="Proximal Convoluted Tubule with brush border"
            >
              {/* PCT Convoluted Loop Path */}
              <path
                d="M 234 145
                   C 260 160, 275 125, 295 145
                   C 315 165, 335 120, 355 140
                   C 370 160, 365 190, 345 205
                   C 330 215, 305 205, 290 220"
                fill="none"
                stroke="url(#pctGrad)"
                strokeWidth={activeId === 'PCT' ? 15 : 12}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Brush Border Inner Texture */}
              <path
                d="M 234 145 C 260 160, 275 125, 295 145 C 315 165, 335 120, 355 140 C 370 160, 365 190, 345 205 C 330 215, 305 205, 290 220"
                fill="none"
                stroke="url(#brushBorderHatch)"
                strokeWidth="8"
                strokeLinecap="round"
                opacity="0.75"
              />

              {/* SGLT2 Glucose/Na+ Reabsorption indicator arrow */}
              <g opacity="0.85">
                <path d="M 365 130 L 395 115" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="3 2" />
                <text x="398" y="118" fill="#fbbf24" fontSize="9" fontWeight="bold">
                  SGLT2: Na⁺ & Glucose
                </text>
              </g>

              {/* Streaming Primary Filtrate through PCT */}
              {flowAnimationActive && (
                <path
                  d="M 234 145 C 260 160, 275 125, 295 145 C 315 165, 335 120, 355 140 C 370 160, 365 190, 345 205 C 330 215, 305 205, 290 220"
                  fill="none"
                  stroke="#fef3c7"
                  strokeWidth="3"
                  className={prefersReducedMotion ? 'opacity-80' : 'flow-anim-active'}
                />
              )}
            </g>

            {/* D. LOOP OF HENLE (Descending Thin Limb, Hairpin, Ascending Thick Limb) */}
            <g
              id="target-loop"
              className="cursor-pointer transition-all"
              onClick={() => handleStructureClick('LOOP_OF_HENLE')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') handleStructureClick('LOOP_OF_HENLE');
              }}
              tabIndex={0}
              role="button"
              aria-label="Loop of Henle countercurrent multiplier system"
            >
              {/* Descending Thin Limb (Water-permeable via AQP1) */}
              <path
                d="M 290 220
                   L 290 450
                   C 290 475, 330 475, 330 450"
                fill="none"
                stroke="url(#loopThinGrad)"
                strokeWidth={activeId === 'LOOP_OF_HENLE' ? 8 : 6}
                strokeLinecap="round"
              />

              {/* Water Reabsorption Arrows out of Descending Limb */}
              <g opacity="0.85" className={flowAnimationActive && !prefersReducedMotion ? 'water-efflux-anim' : ''}>
                <path d="M 285 280 L 255 280" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="2 2" />
                <text x="220" y="283" fill="#38bdf8" fontSize="8" fontWeight="bold">
                  H₂O (AQP1)
                </text>
                <path d="M 285 360 L 255 360" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="2 2" />
                <text x="220" y="363" fill="#38bdf8" fontSize="8" fontWeight="bold">
                  H₂O (Osmosis)
                </text>
              </g>

              {/* Ascending Thick Limb (Water-impermeable, Active NKCC2 transport) */}
              <path
                d="M 330 450
                   L 330 220
                   L 330 150"
                fill="none"
                stroke="url(#loopThickGrad)"
                strokeWidth={activeId === 'LOOP_OF_HENLE' ? 14 : 11}
                strokeLinecap="round"
              />

              {/* Active NKCC2 Solute Efflux Arrows out of TAL */}
              <g opacity="0.85">
                <path d="M 340 330 L 375 330" stroke="#818cf8" strokeWidth="1.5" strokeDasharray="2 2" />
                <text x="380" y="333" fill="#818cf8" fontSize="8" fontWeight="bold">
                  NKCC2 (Na⁺/K⁺/2Cl⁻)
                </text>
                <path d="M 340 400 L 375 400" stroke="#818cf8" strokeWidth="1.5" strokeDasharray="2 2" />
                <text x="380" y="403" fill="#818cf8" fontSize="8" fontWeight="bold">
                  Diluting Segment
                </text>
              </g>

              {/* Hairpin Bend Tip (1,200 mOsm/kg maximum concentration) */}
              <circle cx="310" cy="465" r="4" fill="#38bdf8" />
              <text x="285" y="492" fill="#38bdf8" fontSize="9" fontWeight="bold">
                1,200 mOsm/kg
              </text>

              {/* Streaming particles along entire Loop of Henle */}
              {flowAnimationActive && (
                <path
                  d="M 290 220 L 290 450 C 290 475, 330 475, 330 450 L 330 150"
                  fill="none"
                  stroke="#c7d2fe"
                  strokeWidth="2.5"
                  className={prefersReducedMotion ? 'opacity-80' : 'flow-anim-active'}
                />
              )}
            </g>

            {/* E. DISTAL CONVOLUTED TUBULE (DCT) & MACULA DENSA */}
            <g
              id="target-dct"
              className="cursor-pointer transition-all"
              onClick={() => handleStructureClick('DCT')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') handleStructureClick('DCT');
              }}
              tabIndex={0}
              role="button"
              aria-label="Distal Convoluted Tubule and Macula Densa"
            >
              {/* DCT Convolutions passing by Vascular Pole of Glomerulus */}
              <path
                d="M 330 150
                   C 320 120, 250 100, 215 105
                   C 195 108, 175 110, 165 95
                   C 155 80, 170 55, 205 60
                   C 260 65, 380 60, 440 90
                   C 480 110, 500 130, 520 150"
                fill="none"
                stroke="url(#dctGrad)"
                strokeWidth={activeId === 'DCT' ? 14 : 10}
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Macula Densa Plaque nestled between Afferent & Efferent arterioles */}
              <circle cx="190" cy="107" r="6" fill="#c084fc" stroke="#f3e8ff" strokeWidth="1.5" />
              <text x="135" y="85" fill="#c084fc" fontSize="9" fontWeight="bold">
                Macula Densa (TGF Sensor)
              </text>

              {flowAnimationActive && (
                <path
                  d="M 330 150 C 320 120, 250 100, 215 105 C 195 108, 175 110, 165 95 C 155 80, 170 55, 205 60 C 260 65, 380 60, 440 90 C 480 110, 500 130, 520 150"
                  fill="none"
                  stroke="#f5d0fe"
                  strokeWidth="2.5"
                  className={prefersReducedMotion ? 'opacity-80' : 'flow-anim-active'}
                />
              )}
            </g>

            {/* F. COLLECTING DUCT (Cortical -> Medullary -> Papillary Outflow) */}
            <g
              id="target-collecting-duct"
              className="cursor-pointer transition-all"
              onClick={() => handleStructureClick('COLLECTING_DUCT')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') handleStructureClick('COLLECTING_DUCT');
              }}
              tabIndex={0}
              role="button"
              aria-label="Collecting Duct and Aquaporin-2 Water Channels"
            >
              {/* Main Collecting Duct Trunk */}
              <path
                d="M 520 130
                   L 520 480"
                fill="none"
                stroke="url(#cdGrad)"
                strokeWidth={activeId === 'COLLECTING_DUCT' ? 18 : 14}
                strokeLinecap="round"
              />

              {/* Converging tributaries from other nephrons */}
              <path d="M 470 120 L 520 150" fill="none" stroke="#10b981" strokeWidth="8" strokeLinecap="round" />
              <path d="M 560 170 L 520 190" fill="none" stroke="#10b981" strokeWidth="8" strokeLinecap="round" />

              {/* ADH / AQP2 Water Reabsorption Callouts */}
              <g opacity="0.85">
                <path d="M 530 260 L 570 260" stroke="#34d399" strokeWidth="1.5" strokeDasharray="2 2" />
                <text x="575" y="263" fill="#34d399" fontSize="8" fontWeight="bold">
                  AQP2 (ADH / Vasopressin)
                </text>
                <path d="M 530 380 L 570 380" stroke="#34d399" strokeWidth="1.5" strokeDasharray="2 2" />
                <text x="575" y="383" fill="#34d399" fontSize="8" fontWeight="bold">
                  Urea Recycling & Osmosis
                </text>
              </g>

              {/* Streaming Concentrated Urine into Renal Papilla */}
              {flowAnimationActive && (
                <path
                  d="M 520 130 L 520 480"
                  fill="none"
                  stroke="#a7f3d0"
                  strokeWidth="3.5"
                  className={prefersReducedMotion ? 'opacity-80' : 'flow-anim-active'}
                />
              )}

              {/* Papillary Outflow Exit */}
              <polygon points="520,490 514,475 526,475" fill="#34d399" />
              <text x="475" y="508" fill="#34d399" fontSize="9" fontWeight="bold">
                To Renal Calyx & Ureter
              </text>
            </g>

            {/* Anatomical Labels & Pointer Annotations */}
            <g pointerEvents="none" opacity="0.9">
              <circle cx="200" cy="135" r="3" fill="#38bdf8" />
              <line x1="200" y1="135" x2="200" y2="185" stroke="#38bdf8" strokeWidth="1" strokeDasharray="2 2" />
              <text x="145" y="198" fill="#38bdf8" fontSize="10" fontWeight="bold">
                Renal Corpuscle
              </text>

              <circle cx="345" cy="160" r="3" fill="#f59e0b" />
              <line x1="345" y1="160" x2="385" y2="185" stroke="#f59e0b" strokeWidth="1" strokeDasharray="2 2" />
              <text x="390" y="190" fill="#f59e0b" fontSize="10" fontWeight="bold">
                PCT (Brush Border)
              </text>

              <circle cx="330" cy="280" r="3" fill="#6366f1" />
              <line x1="330" y1="280" x2="390" y2="280" stroke="#6366f1" strokeWidth="1" strokeDasharray="2 2" />
              <text x="395" y="284" fill="#818cf8" fontSize="10" fontWeight="bold">
                Thick Ascending Limb (TAL)
              </text>

              <circle cx="520" cy="320" r="3" fill="#10b981" />
              <line x1="520" y1="320" x2="610" y2="320" stroke="#10b981" strokeWidth="1" strokeDasharray="2 2" />
              <text x="615" y="324" fill="#34d399" fontSize="10" fontWeight="bold">
                Collecting Duct
              </text>
            </g>
          </svg>
        )}

        {/* ======================================================== */}
        {/* VIEW 2: HIGH-MAGNIFICATION RENAL CORPUSCLE & PODOCYTE ZOOM */}
        {/* ======================================================== */}
        {viewMode === 'GLOMERULUS_ZOOM' && (
          <svg
            viewBox="0 0 760 520"
            className="h-auto w-full max-h-[520px] select-none"
            role="img"
            aria-label="High magnification diagram of the Renal Corpuscle, Podocyte slit diaphragms and Glomerular Filtration Barrier"
          >
            <defs>
              <linearGradient id="zoomCapillaryGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f43f5e" />
                <stop offset="60%" stopColor="#e11d48" />
                <stop offset="100%" stopColor="#be123c" />
              </linearGradient>

              <linearGradient id="gbmGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#0284c7" />
              </linearGradient>

              {/* Endothelial Fenestration Pattern */}
              <pattern id="fenestraPattern" width="16" height="16" patternUnits="userSpaceOnUse">
                <circle cx="8" cy="8" r="3" fill="#0f172a" fillOpacity="0.8" />
              </pattern>
            </defs>

            {/* Background Canvas */}
            <rect x="10" y="10" width="740" height="500" fill="#0b1120" rx="12" />

            {/* Title & Zoom Indicator */}
            <text x="30" y="40" fill="#38bdf8" fontSize="13" fontWeight="bold">
              RENAL CORPUSCLE ULTRASTRUCTURE: GLOMERULAR FILTRATION BARRIER
            </text>
            <text x="30" y="58" fill="#94a3b8" fontSize="10">
              Fenestrated Capillary Endothelium (70–100 nm) · Glomerular Basement Membrane (GBM) · Podocyte Foot Processes & Slit Diaphragms (~40 Å)
            </text>

            {/* Vascular Pole: Afferent & Efferent Arterioles Entering Corpuscle */}
            <g id="zoom-vascular-pole">
              {/* Afferent Arteriole (left) */}
              <path
                d="M 40 180 C 100 180, 160 190, 220 220"
                fill="none"
                stroke="#ef4444"
                strokeWidth="28"
                strokeLinecap="round"
              />
              <text x="60" y="160" fill="#fca5a5" fontSize="11" fontWeight="bold">
                Afferent Arteriole (Inflow)
              </text>
              {/* JG Granular Cells */}
              <rect x="140" y="165" width="45" height="30" rx="4" fill="#06b6d4" stroke="#22d3ee" strokeWidth="1" />
              <text x="145" y="184" fill="#083344" fontSize="9" fontWeight="900">
                JG CELLS
              </text>
              <text x="143" y="208" fill="#67e8f9" fontSize="8">
                Renin Storage
              </text>

              {/* Efferent Arteriole (right) */}
              <path
                d="M 220 160 C 180 120, 120 90, 40 90"
                fill="none"
                stroke="#f43f5e"
                strokeWidth="18"
                strokeLinecap="round"
              />
              <text x="60" y="75" fill="#fda4af" fontSize="11" fontWeight="bold">
                Efferent Arteriole (Narrower Outflow)
              </text>

              {/* Macula Densa Plaque nestled in Vascular Angle */}
              <rect x="180" y="90" width="55" height="40" rx="6" fill="#8b5cf6" stroke="#c084fc" strokeWidth="1.5" />
              <text x="186" y="112" fill="#ffffff" fontSize="9" fontWeight="bold">
                MACULA
              </text>
              <text x="187" y="123" fill="#ffffff" fontSize="9" fontWeight="bold">
                DENSA
              </text>
              <text x="182" y="142" fill="#d8b4fe" fontSize="8">
                Tubuloglomerular
              </text>
            </g>

            {/* Bowman's Capsule Outer Parietal Lining */}
            <path
              d="M 240 160
                 C 260 70, 520 60, 620 160
                 C 720 260, 700 420, 600 470
                 C 500 520, 300 500, 230 400
                 C 200 350, 210 240, 240 160"
              fill="#075985"
              fillOpacity="0.15"
              stroke="#0284c7"
              strokeWidth="3.5"
            />
            {/* Parietal Layer Epithelial Nuclei */}
            <g fill="#38bdf8" opacity="0.8">
              <circle cx="340" cy="85" r="4" />
              <circle cx="480" cy="85" r="4" />
              <circle cx="610" cy="140" r="4" />
              <circle cx="680" cy="270" r="4" />
              <circle cx="640" cy="410" r="4" />
              <circle cx="510" cy="485" r="4" />
              <circle cx="320" cy="470" r="4" />
            </g>
            <text x="590" y="100" fill="#38bdf8" fontSize="11" fontWeight="bold">
              Bowman’s Parietal Layer
            </text>

            {/* Bowman’s Urinary Space Label */}
            <text x="550" y="440" fill="#38bdf8" fontSize="12" fontWeight="700">
              Urinary Space (Primary Filtrate)
            </text>

            {/* Glomerular Capillary Loops (Tuft) with Fenestrated Endothelium */}
            <g id="capillary-loops">
              {/* Capillary Loop 1 */}
              <path
                d="M 270 230
                   C 320 180, 420 170, 450 240
                   C 470 290, 400 350, 330 320
                   C 280 300, 260 260, 270 230 Z"
                fill="url(#zoomCapillaryGrad)"
                stroke="#fda4af"
                strokeWidth="2"
              />
              {/* Capillary Loop 2 */}
              <path
                d="M 430 220
                   C 490 160, 580 180, 590 260
                   C 600 340, 520 380, 460 340
                   C 410 300, 400 250, 430 220 Z"
                fill="url(#zoomCapillaryGrad)"
                stroke="#fda4af"
                strokeWidth="2"
              />
              {/* Capillary Loop 3 */}
              <path
                d="M 330 310
                   C 360 370, 430 420, 500 390
                   C 540 370, 520 330, 470 330
                   C 420 330, 370 340, 330 310 Z"
                fill="url(#zoomCapillaryGrad)"
                stroke="#fda4af"
                strokeWidth="2"
              />

              {/* Endothelial Fenestrations Pattern Overlay */}
              <path
                d="M 270 230 C 320 180, 420 170, 450 240 C 470 290, 400 350, 330 320 C 280 300, 260 260, 270 230 Z"
                fill="url(#fenestraPattern)"
                opacity="0.4"
              />
              <path
                d="M 430 220 C 490 160, 580 180, 590 260 C 600 340, 520 380, 460 340 C 410 300, 400 250, 430 220 Z"
                fill="url(#fenestraPattern)"
                opacity="0.4"
              />
            </g>

            {/* Glomerular Basement Membrane (GBM: Blue Line Surrounding Capillary Loops) */}
            <path
              d="M 266 226 C 318 174, 422 164, 454 236 C 474 288, 404 354, 332 324 C 278 302, 256 258, 266 226"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="4"
              strokeDasharray="5 2"
            />
            <path
              d="M 426 216 C 488 154, 584 174, 594 256 C 604 338, 524 384, 462 344 C 408 302, 396 248, 426 216"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="4"
              strokeDasharray="5 2"
            />

            {/* Podocytes (Visceral Layer): Cell Body, Major Trabeculae & Interdigitating Pedicels */}
            <g id="podocytes">
              {/* Podocyte Cell Body 1 */}
              <circle cx="390" cy="130" r="14" fill="#0d9488" stroke="#2dd4bf" strokeWidth="2" />
              <circle cx="390" cy="130" r="6" fill="#042f2e" />
              <text x="375" y="102" fill="#2dd4bf" fontSize="10" fontWeight="bold">
                Podocyte Nucleus
              </text>
              {/* Primary Trabecular Processes radiating to Capillary */}
              <path d="M 386 144 C 380 170, 360 185, 340 195" fill="none" stroke="#14b8a6" strokeWidth="6" strokeLinecap="round" />
              <path d="M 395 144 C 405 170, 420 180, 440 190" fill="none" stroke="#14b8a6" strokeWidth="6" strokeLinecap="round" />

              {/* Interdigitating Pedicels (Foot Processes) */}
              <g stroke="#2dd4bf" strokeWidth="3" strokeLinecap="round">
                <line x1="315" y1="185" x2="310" y2="195" />
                <line x1="325" y1="180" x2="322" y2="192" />
                <line x1="335" y1="178" x2="334" y2="190" />
                <line x1="345" y1="178" x2="346" y2="190" />
                <line x1="355" y1="182" x2="358" y2="194" />
                <line x1="420" y1="180" x2="418" y2="192" />
                <line x1="430" y1="182" x2="430" y2="195" />
                <line x1="440" y1="186" x2="442" y2="200" />
                <line x1="450" y1="192" x2="455" y2="206" />
              </g>

              {/* Podocyte Cell Body 2 */}
              <circle cx="530" cy="390" r="15" fill="#0d9488" stroke="#2dd4bf" strokeWidth="2" />
              <circle cx="530" cy="390" r="7" fill="#042f2e" />
              <path d="M 520 380 C 490 360, 470 340, 460 320" fill="none" stroke="#14b8a6" strokeWidth="6" strokeLinecap="round" />
            </g>

            {/* ALBUMINURIA DYNAMICS: Protein Molecule Behavior */}
            {currentUacr < 30 ? (
              /* A1 NORMAL: Albumin (Gold spheres) stays trapped in capillary lumen, repelled by negative charge */
              <g id="normal-repulsion">
                <circle cx="340" cy="250" r="5" fill="#fde047" stroke="#ca8a04" strokeWidth="1" />
                <circle cx="370" cy="240" r="5" fill="#fde047" stroke="#ca8a04" strokeWidth="1" />
                <circle cx="500" cy="240" r="5" fill="#fde047" stroke="#ca8a04" strokeWidth="1" />
                <circle cx="520" cy="280" r="5" fill="#fde047" stroke="#ca8a04" strokeWidth="1" />

                {/* Repulsion sparks */}
                <text x="320" y="275" fill="#4ade80" fontSize="9" fontWeight="bold">
                  ✓ Repelled (Intact Charge & Slit ~40 Å)
                </text>
                {/* Permeating Water and Creatinine molecules (Blue/Cyan dots passing to urinary space) */}
                <circle cx="410" cy="165" r="2" fill="#38bdf8" />
                <circle cx="430" cy="160" r="2" fill="#38bdf8" />
                <circle cx="450" cy="168" r="2" fill="#67e8f9" />
                <circle cx="360" cy="160" r="2" fill="#67e8f9" />
              </g>
            ) : currentUacr <= 300 ? (
              /* A2 MICROALBUMINURIA: Slit widening allows partial protein leak into urinary space */
              <g id="microalbuminuria-leak" className={prefersReducedMotion ? '' : 'albumin-particle-pulse'}>
                {/* Inside capillary */}
                <circle cx="340" cy="250" r="5" fill="#fde047" />
                <circle cx="500" cy="240" r="5" fill="#fde047" />
                {/* Escaped into Urinary Space through widened slits */}
                <circle cx="395" cy="175" r="4.5" fill="#facc15" stroke="#eab308" strokeWidth="1" />
                <circle cx="420" cy="160" r="4" fill="#facc15" stroke="#eab308" strokeWidth="1" />
                <circle cx="485" cy="155" r="4" fill="#facc15" stroke="#eab308" strokeWidth="1" />
                <text x="515" y="128" fill="#fbbf24" fontSize="10" fontWeight="bold">
                  ⚠ A2 Microalbuminuria Leak (Slit Widening)
                </text>
              </g>
            ) : (
              /* A3 MACROALBUMINURIA: Severe slit disruption & podocyte effacement, heavy protein flood */
              <g id="macroalbuminuria-flood" className={prefersReducedMotion ? '' : 'albumin-particle-pulse'}>
                {/* Mass protein leakage into Bowman's urinary space */}
                <circle cx="380" cy="175" r="5.5" fill="#e11d48" stroke="#f43f5e" strokeWidth="1" />
                <circle cx="410" cy="160" r="6" fill="#e11d48" stroke="#f43f5e" strokeWidth="1" />
                <circle cx="440" cy="150" r="5.5" fill="#e11d48" stroke="#f43f5e" strokeWidth="1" />
                <circle cx="475" cy="155" r="6" fill="#e11d48" stroke="#f43f5e" strokeWidth="1" />
                <circle cx="530" cy="180" r="5.5" fill="#e11d48" stroke="#f43f5e" strokeWidth="1" />
                <circle cx="580" cy="230" r="6" fill="#e11d48" stroke="#f43f5e" strokeWidth="1" />
                <circle cx="620" cy="320" r="5.5" fill="#e11d48" stroke="#f43f5e" strokeWidth="1" />

                <text x="480" y="130" fill="#fb7185" fontSize="10.5" fontWeight="bold">
                  🚨 A3 Macroalbuminuria (Podocyte Effacement)
                </text>
              </g>
            )}

            {/* Urinary Pole Funneling into PCT */}
            <g id="urinary-pole">
              <path
                d="M 600 470
                   C 640 480, 680 475, 720 460"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="24"
                strokeLinecap="round"
              />
              <text x="640" y="440" fill="#fbbf24" fontSize="11" fontWeight="bold">
                Urinary Pole → PCT
              </text>
            </g>
          </svg>
        )}

        {/* ======================================================== */}
        {/* VIEW 3: KDIGO 2024 RISK MATRIX & CKD-EPI 2021 CALCULATOR */}
        {/* ======================================================== */}
        {viewMode === 'KDIGO_MATRIX' && (
          <div className="w-full space-y-4 rounded-lg bg-slate-50 p-3 text-slate-900">
            {/* Dynamic CKD-EPI 2021 Clinical Calculator Controls */}
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                <div className="flex items-center gap-2">
                  <Scale className="h-4 w-4 text-cyan-600" />
                  <h4 className="text-sm font-bold text-slate-900">
                    CKD-EPI 2021 Race-Free Clinical Calculator Parameters
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCurrentScr(1.0);
                    setCurrentAge(54);
                    setCurrentSex('male');
                    setCurrentUacr(22);
                  }}
                  className="flex min-h-[40px] items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Baseline
                </button>
              </div>

              <div className="mt-3 grid gap-4 sm:grid-cols-3">
                {/* 1. Serum Creatinine Slider */}
                <div className="space-y-1">
                  <div className="flex flex-wrap justify-between gap-1 text-xs">
                    <span className="text-slate-600 font-medium">Serum Creatinine (Scr):</span>
                    <span className="font-mono font-bold text-cyan-800">{currentScr.toFixed(2)} mg/dL</span>
                  </div>
                  <input
                    type="range"
                    min="0.4"
                    max="8.0"
                    step="0.05"
                    value={currentScr}
                    onChange={(e) => setCurrentScr(Number(e.target.value))}
                    className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-cyan-600"
                    aria-label="Serum Creatinine in mg/dL"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                    <span>0.4</span>
                    <span>1.2 (Norm)</span>
                    <span>3.0 (Sev)</span>
                    <span>8.0</span>
                  </div>
                </div>

                {/* 2. Patient Age Slider */}
                <div className="space-y-1">
                  <div className="flex flex-wrap justify-between gap-1 text-xs">
                    <span className="text-slate-600 font-medium">Patient Age:</span>
                    <span className="font-mono font-bold text-cyan-800">{currentAge} years</span>
                  </div>
                  <input
                    type="range"
                    min="18"
                    max="90"
                    step="1"
                    value={currentAge}
                    onChange={(e) => setCurrentAge(Number(e.target.value))}
                    className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-cyan-600"
                    aria-label="Patient Age in years"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                    <span>18 yr</span>
                    <span>45 yr</span>
                    <span>65 yr</span>
                    <span>90 yr</span>
                  </div>
                </div>

                {/* 3. Biological Sex Selector */}
                <div className="space-y-1">
                  <div className="text-xs font-medium text-slate-600">Biological Sex (κ & α constant):</div>
                  <div className="grid grid-cols-2 gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => setCurrentSex('male')}
                      className={`min-h-[44px] rounded-lg border px-2 text-xs font-bold transition cursor-pointer ${
                        currentSex === 'male'
                          ? 'border-cyan-500 bg-cyan-50 text-cyan-900 ring-1 ring-cyan-400'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      Male (κ=0.9)
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrentSex('female')}
                      className={`min-h-[44px] rounded-lg border px-2 text-xs font-bold transition cursor-pointer ${
                        currentSex === 'female'
                          ? 'border-pink-500 bg-pink-50 text-pink-900 ring-1 ring-pink-400'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      Female (κ=0.7)
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* KDIGO 2024 2D Risk Grid Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900">
                  KDIGO 2024 Prognosis Heatmap Matrix (G-Stage × A-Stage)
                </span>
                <span className="text-[11px] text-slate-600">
                  Current: <strong className={ckdGStageInfo.color}>{ckdGStageInfo.stage}</strong> ·{' '}
                  <strong className={albuminuriaStageInfo.color}>Stage {albuminuriaStageInfo.stage}</strong>
                </span>
              </div>

              <table className="w-full text-center text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] text-slate-700">
                    <th className="p-2 text-left">eGFR Stage (mL/min/1.73m²)</th>
                    <th className="p-2 bg-emerald-50 text-emerald-900 border-x border-slate-200">
                      A1: Normal (&lt;30 mg/g)
                    </th>
                    <th className="p-2 bg-amber-50 text-amber-900 border-r border-slate-200">
                      A2: Micro (30–300 mg/g)
                    </th>
                    <th className="p-2 bg-rose-50 text-rose-900">A3: Macro (&gt;300 mg/g)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-medium">
                  {/* G1 */}
                  <tr className={ckdGStageInfo.stage === 'G1' ? 'ring-2 ring-cyan-500' : ''}>
                    <td className="p-2 text-left font-bold text-slate-800">G1: Normal / High (≥90)</td>
                    <td
                      className={`p-2 ${albuminuriaStageInfo.stage === 'A1' && ckdGStageInfo.stage === 'G1' ? 'bg-emerald-600 font-bold text-white' : 'bg-emerald-50 text-emerald-900'}`}
                    >
                      Low Risk
                    </td>
                    <td
                      className={`p-2 ${albuminuriaStageInfo.stage === 'A2' && ckdGStageInfo.stage === 'G1' ? 'bg-amber-500 font-bold text-slate-950' : 'bg-amber-50 text-amber-900'}`}
                    >
                      Moderate
                    </td>
                    <td
                      className={`p-2 ${albuminuriaStageInfo.stage === 'A3' && ckdGStageInfo.stage === 'G1' ? 'bg-orange-600 font-bold text-white' : 'bg-orange-50 text-orange-900'}`}
                    >
                      High Risk
                    </td>
                  </tr>

                  {/* G2 */}
                  <tr className={ckdGStageInfo.stage === 'G2' ? 'ring-2 ring-cyan-500' : ''}>
                    <td className="p-2 text-left font-bold text-slate-800">G2: Mildly Decreased (60–89)</td>
                    <td
                      className={`p-2 ${albuminuriaStageInfo.stage === 'A1' && ckdGStageInfo.stage === 'G2' ? 'bg-emerald-600 font-bold text-white' : 'bg-emerald-50 text-emerald-900'}`}
                    >
                      Low Risk
                    </td>
                    <td
                      className={`p-2 ${albuminuriaStageInfo.stage === 'A2' && ckdGStageInfo.stage === 'G2' ? 'bg-amber-500 font-bold text-slate-950' : 'bg-amber-50 text-amber-900'}`}
                    >
                      Moderate
                    </td>
                    <td
                      className={`p-2 ${albuminuriaStageInfo.stage === 'A3' && ckdGStageInfo.stage === 'G2' ? 'bg-orange-600 font-bold text-white' : 'bg-orange-50 text-orange-900'}`}
                    >
                      High Risk
                    </td>
                  </tr>

                  {/* G3a */}
                  <tr className={ckdGStageInfo.stage === 'G3a' ? 'ring-2 ring-cyan-500' : ''}>
                    <td className="p-2 text-left font-bold text-slate-800">G3a: Mild-to-Mod (45–59)</td>
                    <td
                      className={`p-2 ${albuminuriaStageInfo.stage === 'A1' && ckdGStageInfo.stage === 'G3a' ? 'bg-amber-500 font-bold text-slate-950' : 'bg-amber-50 text-amber-900'}`}
                    >
                      Moderate
                    </td>
                    <td
                      className={`p-2 ${albuminuriaStageInfo.stage === 'A2' && ckdGStageInfo.stage === 'G3a' ? 'bg-orange-600 font-bold text-white' : 'bg-orange-50 text-orange-900'}`}
                    >
                      High Risk
                    </td>
                    <td
                      className={`p-2 ${albuminuriaStageInfo.stage === 'A3' && ckdGStageInfo.stage === 'G3a' ? 'bg-rose-600 font-bold text-white' : 'bg-rose-50 text-rose-900'}`}
                    >
                      Very High
                    </td>
                  </tr>

                  {/* G3b */}
                  <tr className={ckdGStageInfo.stage === 'G3b' ? 'ring-2 ring-cyan-500' : ''}>
                    <td className="p-2 text-left font-bold text-slate-800">G3b: Mod-to-Severe (30–44)</td>
                    <td
                      className={`p-2 ${albuminuriaStageInfo.stage === 'A1' && ckdGStageInfo.stage === 'G3b' ? 'bg-orange-600 font-bold text-white' : 'bg-orange-50 text-orange-900'}`}
                    >
                      High Risk
                    </td>
                    <td
                      className={`p-2 ${albuminuriaStageInfo.stage === 'A2' && ckdGStageInfo.stage === 'G3b' ? 'bg-rose-600 font-bold text-white' : 'bg-rose-50 text-rose-900'}`}
                    >
                      Very High
                    </td>
                    <td
                      className={`p-2 ${albuminuriaStageInfo.stage === 'A3' && ckdGStageInfo.stage === 'G3b' ? 'bg-rose-600 font-bold text-white' : 'bg-rose-50 text-rose-900'}`}
                    >
                      Very High
                    </td>
                  </tr>

                  {/* G4 */}
                  <tr className={ckdGStageInfo.stage === 'G4' ? 'ring-2 ring-cyan-500' : ''}>
                    <td className="p-2 text-left font-bold text-slate-800">G4: Severely Decreased (15–29)</td>
                    <td
                      className={`p-2 ${albuminuriaStageInfo.stage === 'A1' && ckdGStageInfo.stage === 'G4' ? 'bg-rose-600 font-bold text-white' : 'bg-rose-50 text-rose-900'}`}
                    >
                      Very High
                    </td>
                    <td
                      className={`p-2 ${albuminuriaStageInfo.stage === 'A2' && ckdGStageInfo.stage === 'G4' ? 'bg-rose-600 font-bold text-white' : 'bg-rose-50 text-rose-900'}`}
                    >
                      Very High
                    </td>
                    <td
                      className={`p-2 ${albuminuriaStageInfo.stage === 'A3' && ckdGStageInfo.stage === 'G4' ? 'bg-rose-600 font-bold text-white' : 'bg-rose-50 text-rose-900'}`}
                    >
                      Very High
                    </td>
                  </tr>

                  {/* G5 */}
                  <tr className={ckdGStageInfo.stage === 'G5' ? 'ring-2 ring-cyan-500' : ''}>
                    <td className="p-2 text-left font-bold text-rose-800">G5: Kidney Failure (&lt;15)</td>
                    <td
                      className={`p-2 ${albuminuriaStageInfo.stage === 'A1' && ckdGStageInfo.stage === 'G5' ? 'bg-rose-600 font-bold text-white' : 'bg-rose-100 text-rose-950'}`}
                    >
                      Very High
                    </td>
                    <td
                      className={`p-2 ${albuminuriaStageInfo.stage === 'A2' && ckdGStageInfo.stage === 'G5' ? 'bg-rose-600 font-bold text-white' : 'bg-rose-100 text-rose-950'}`}
                    >
                      Very High
                    </td>
                    <td
                      className={`p-2 ${albuminuriaStageInfo.stage === 'A3' && ckdGStageInfo.stage === 'G5' ? 'bg-rose-600 font-bold text-white' : 'bg-rose-100 text-rose-950'}`}
                    >
                      Very High
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Evidence-Based Interventions Card */}
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 className="h-4 w-4 text-cyan-600" />
                <h5 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  KDIGO 2024 Clinical Action Plan for this Patient
                </h5>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-700">
                {compositeRisk.interventions.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-cyan-600 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* 5. Anatomical Region Quick Selector Bar */}
      <div className="mt-3 flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-2">
        {(
          [
            'GLOMERULUS',
            'BOWMANS_CAPSULE',
            'PCT',
            'LOOP_OF_HENLE',
            'DCT',
            'COLLECTING_DUCT',
            'JUXTAGLOMERULAR',
            'AFFERENT_EFFERENT',
          ] as NephronTarget[]
        ).map((id) => {
          const isSel = activeId === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleStructureClick(id)}
              className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold tracking-tight transition cursor-pointer ${
                isSel
                  ? 'bg-cyan-600 text-white font-bold shadow-xs'
                  : isHighlighted(id)
                    ? 'border border-cyan-300 bg-cyan-50 text-cyan-900'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
              aria-label={`Inspect anatomical details for ${id.replace('_', ' ')}`}
            >
              {id === 'GLOMERULUS'
                ? 'Glomerulus'
                : id === 'BOWMANS_CAPSULE'
                  ? "Bowman's Capsule"
                  : id === 'PCT'
                    ? 'PCT & Brush Border'
                    : id === 'LOOP_OF_HENLE'
                      ? 'Loop of Henle'
                      : id === 'DCT'
                        ? 'DCT & Macula Densa'
                        : id === 'COLLECTING_DUCT'
                          ? 'Collecting Duct'
                          : id === 'JUXTAGLOMERULAR'
                            ? 'Juxtaglomerular Apparatus'
                            : 'Afferent / Efferent Tone'}
            </button>
          );
        })}
      </div>

      {/* 6. Clinical Tooltip / Structural Deep-Dive Drawer */}
      {!compact && selectedDetail && (
        <div className="mt-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 transition-all">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-2.5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-700">
                  Target: {selectedDetail.id}
                </span>
                <span className="text-xs text-slate-400">·</span>
                <span className="text-xs font-semibold text-amber-800">{selectedDetail.subheading}</span>
              </div>
              <h4 className="mt-0.5 text-sm font-bold text-slate-900">{selectedDetail.name}</h4>
              <p className="text-[11px] text-slate-600">{selectedDetail.anatomicalLocation}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">
              {isHighlighted(selectedDetail.id) ? 'Clinical Focus' : 'Baseline Structural Zone'}
            </div>
          </div>

          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 text-xs">
            {/* Physiological Ultrafiltration Mechanism */}
            <div className="rounded-lg border border-slate-200 bg-white p-2.5">
              <span className="flex items-center gap-1 font-semibold text-slate-900">
                <Info className="h-3.5 w-3.5 text-cyan-600" />
                Physiological Mechanism
              </span>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                {selectedDetail.physiologicalRole}
              </p>
            </div>

            {/* Pathophysiology & Screening Significance */}
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5">
              <span className="flex items-center gap-1 font-semibold text-amber-900">
                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                Pathophysiology & Screening Signal
              </span>
              <p className="mt-1 text-[11px] leading-relaxed text-amber-900/90">
                {selectedDetail.clinicalSignificance}
              </p>
            </div>

            {/* KDIGO 2024 Clinical Relevance */}
            <div className="rounded-lg border border-cyan-200 bg-cyan-50 p-2.5">
              <span className="flex items-center gap-1 font-semibold text-cyan-900">
                <ShieldAlert className="h-3.5 w-3.5 text-cyan-700" />
                KDIGO 2024 Guideline Relevance
              </span>
              <p className="mt-1 text-[11px] leading-relaxed text-cyan-900/90">
                {selectedDetail.kdigoRelevance}
              </p>
            </div>

            {/* Normal Status Baseline */}
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5">
              <span className="flex items-center gap-1 font-semibold text-emerald-900">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Normal Physiological Status
              </span>
              <p className="mt-1 text-[11px] leading-relaxed text-emerald-900/90">
                {selectedDetail.normalStatus}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NephronGlomerularDiagram;
