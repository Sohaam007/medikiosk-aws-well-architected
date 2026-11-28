import React, { useState, useRef, useCallback } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';
import {
  Eye,
  ZoomIn,
  Activity,
  Layers,
  ShieldAlert,
  Info,
  CheckCircle2,
  Filter,
  Target,
  Droplets,
  Zap,
} from 'lucide-react';

/* =========================================================================
   TYPES & INTERFACES
   ========================================================================= */

export type RetinopathyStage =
  | 'NORMAL'
  | 'MILD_NPDR'
  | 'MODERATE_NPDR'
  | 'SEVERE_NPDR'
  | 'PDR';

export type EyeLaterality = 'OD' | 'OS'; // OD = Right Eye (Oculus Dexter), OS = Left Eye (Oculus Sinister)

export type RetinalStructureId =
  | 'OPTIC_DISC'
  | 'OPTIC_CUP'
  | 'MACULA_LUTEA'
  | 'FOVEA_CENTRALIS'
  | 'FAZ'
  | 'SUPERIOR_TEMPORAL_ARCADE'
  | 'INFERIOR_TEMPORAL_ARCADE'
  | 'SUPERIOR_NASAL_ARCADE'
  | 'INFERIOR_NASAL_ARCADE'
  | 'MICROANEURYSM'
  | 'DOT_BLOT_HEMORRHAGE'
  | 'FLAME_HEMORRHAGE'
  | 'HARD_EXUDATE'
  | 'COTTON_WOOL_SPOT'
  | 'VENOUS_BEADING'
  | 'IRMA'
  | 'NEOVASCULARIZATION_DISC'
  | 'NEOVASCULARIZATION_ELSEWHERE'
  | 'PRERETINAL_HEMORRHAGE'
  | 'DME_MACULAR_EDEMA';

export interface RetinalFundusDiagramProps {
  stage?: RetinopathyStage;
  onStageChange?: (stage: RetinopathyStage) => void;
  eye?: EyeLaterality;
  onEyeChange?: (eye: EyeLaterality) => void;
  hasDme?: boolean;
  onToggleDme?: (hasDme: boolean) => void;
  selectedStructureId?: RetinalStructureId | null;
  onSelectStructure?: (structure: RetinalStructureId | null) => void;
  redFreeFilter?: boolean;
  onToggleRedFree?: () => void;
  showEtdrsGrid?: boolean;
  onToggleEtdrsGrid?: () => void;
  showAnatomyLabels?: boolean;
  onToggleAnatomyLabels?: () => void;
  magnifierActive?: boolean;
  onToggleMagnifier?: () => void;
  pulseVessels?: boolean;
  onTogglePulseVessels?: () => void;
  className?: string;
  compact?: boolean;
  interactive?: boolean;
}

interface StructureDetail {
  id: RetinalStructureId;
  name: string;
  vernacularHindi: string;
  layer: string;
  etdrsClassification: string;
  pathophysiology: string;
  clinicalSignificance: string;
  aiimsProtocol: string;
  urgency: 'ROUTINE' | 'MONITOR' | 'URGENT' | 'CRITICAL';
}

/* =========================================================================
   CLINICAL KNOWLEDGE BASE (ETDRS & AIIMS PROTOCOLS)
   ========================================================================= */

const RETINAL_STRUCTURE_DATA: Record<RetinalStructureId, StructureDetail> = {
  OPTIC_DISC: {
    id: 'OPTIC_DISC',
    name: 'Optic Disc & Neuroretinal Rim (ONH)',
    vernacularHindi: 'ऑप्टिक डिस्क (नेत्र तंत्रिका शीरा)',
    layer: 'Lamina Cribrosa & Ganglion Cell Axonal Convergence',
    etdrsClassification: 'Normal Landmark / High-Risk PDR Target Site',
    pathophysiology:
      'Axons of ~1.2 million retinal ganglion cells coalesce to form the optic nerve. The neuroretinal rim adheres to the ISNT rule (Inferior > Superior > Nasal > Temporal thickness). Pallor or cup enlargement reflects axonal depletion.',
    clinicalSignificance:
      'Optic nerve head integrity assessment, physiological excavation baseline, and primary screening target for Neovascularization of the Disc (NVD) in proliferative retinopathy.',
    aiimsProtocol:
      'Digital stereoscopic fundus evaluation. If NVD is identified (abnormal fronds occupying >1/4 disc area), prompt panretinal photocoagulation (PRP) is mandated within 48–72 hours.',
    urgency: 'ROUTINE',
  },
  OPTIC_CUP: {
    id: 'OPTIC_CUP',
    name: 'Physiological Optic Cup (CDR 0.3)',
    vernacularHindi: 'ऑप्टिक कप (केंद्रीय अवतलन)',
    layer: 'Central Funnel of Optic Nerve Head',
    etdrsClassification: 'Normal Baseline Anatomy',
    pathophysiology:
      'Central depression devoid of neuroretinal axons where the central retinal artery (CRA) and central retinal vein (CRV) emerge. A healthy cup-to-disc ratio (CDR) is ≤ 0.3–0.4.',
    clinicalSignificance:
      'Distinguishes physiological excavation from glaucomatous cupping (CDR > 0.6 or asymmetry > 0.2). Serves as origin point for vascular caliber tracking.',
    aiimsProtocol:
      'Document vertical and horizontal CDR. Screen for optic disc swelling (papilledema/diabetic papillopathy) or peripapillary collateral vessels.',
    urgency: 'ROUTINE',
  },
  MACULA_LUTEA: {
    id: 'MACULA_LUTEA',
    name: 'Macula Lutea (Central Visual Field)',
    vernacularHindi: 'मैक्युला ल्यूटिया (केंद्रीय दृष्टि केंद्र)',
    layer: 'Inner & Outer Retina enriched with Xanthophyll Carotenoids',
    etdrsClassification: 'Central Photopic Visual Acuity Landmark',
    pathophysiology:
      'Anatomical zone of ~5.5 mm diameter centered ~2.5 disc diameters temporal to optic nerve head. High lutein and zeaxanthin pigment concentration acts as a natural antioxidant and short-wavelength light filter.',
    clinicalSignificance:
      'Responsible for color perception, reading acuity, and central 15° visual field. Susceptible to lipid deposition (hard exudates) and vascular hyperpermeability (DME).',
    aiimsProtocol:
      'Perform slit-lamp biomicroscopy using +90D/+78D lens. Assess macular contour, presence of fluid, and proximity of exudative rings to the foveal boundary.',
    urgency: 'ROUTINE',
  },
  FOVEA_CENTRALIS: {
    id: 'FOVEA_CENTRALIS',
    name: 'Fovea Centralis & Foveolar Umbo',
    vernacularHindi: 'फोविया सेंट्रालिस (सूक्ष्म दृष्टि बिंदु)',
    layer: 'Densely Packed M- and L-Cone Photoreceptors',
    etdrsClassification: 'High Acuity Core (20/20 Vision Anchor)',
    pathophysiology:
      '1.5 mm central specialized pit with exclusion of inner retinal layers, maximizing photon delivery to cone photoreceptors (density up to 200,000 cones/mm²). The central umbo provides the ophthalmoscopic light reflex.',
    clinicalSignificance:
      'Any intraretinal fluid, microcyst, or hard exudate invading the foveal center immediately degrades visual acuity and warrants anti-VEGF therapy.',
    aiimsProtocol:
      'Optical Coherence Tomography (OCT) is indicated if central foveal reflex is blunted or if visual acuity drops below 6/9.',
    urgency: 'MONITOR',
  },
  FAZ: {
    id: 'FAZ',
    name: 'Foveal Avascular Zone (FAZ)',
    vernacularHindi: 'फोविया रक्तवाहिका-मुक्त क्षेत्र',
    layer: 'Capillary-Free Zone (~500 µm diameter)',
    etdrsClassification: 'Microvascular Perfusion Benchmark',
    pathophysiology:
      'Capillary-free zone of ~500 µm diameter ringed by terminal capillary anastomotic loops. Preserves optical clarity by eliminating capillary light refraction directly over the foveal cones.',
    clinicalSignificance:
      'Diabetic macular ischemia triggers terminal capillary dropout, causing FAZ enlargement, contour irregularity, and irreversible central vision loss.',
    aiimsProtocol:
      'OCT Angiography (OCT-A) deep and superficial capillary plexuses. Enlarged FAZ (>0.4 mm²) warns of diabetic macular ischemia; anti-VEGF has guarded visual prognosis.',
    urgency: 'MONITOR',
  },
  SUPERIOR_TEMPORAL_ARCADE: {
    id: 'SUPERIOR_TEMPORAL_ARCADE',
    name: 'Superior Temporal Retinal Vascular Arcade',
    vernacularHindi: 'ऊपरी टेम्पोरल रक्तवाहिका चाप',
    layer: 'Superficial Nerve Fiber Layer & Inner Plexiform Layer',
    etdrsClassification: 'Major Retinal Arcade (A:V Caliber Ratio 2:3)',
    pathophysiology:
      'Primary arteriole-venule pair perfusing the superior macula and superior temporal retinal quadrant. Normal arteriovenous (A:V) caliber ratio is 2:3. Arterioles feature bright reflection; venules are darker and wider.',
    clinicalSignificance:
      'Susceptible to arteriolar narrowing, copper-wiring, branch retinal vein occlusion (BRVO), and early neovascularization elsewhere (NVE).',
    aiimsProtocol:
      'Evaluate A:V crossings for nicking, venous dilation, and focal caliber changes reflecting systemic hypertensive or diabetic vasculopathy.',
    urgency: 'ROUTINE',
  },
  INFERIOR_TEMPORAL_ARCADE: {
    id: 'INFERIOR_TEMPORAL_ARCADE',
    name: 'Inferior Temporal Retinal Vascular Arcade',
    vernacularHindi: 'निचला टेम्पोरल रक्तवाहिका चाप',
    layer: 'Superficial Nerve Fiber Layer & Inner Plexiform Layer',
    etdrsClassification: 'Major Retinal Arcade (A:V Caliber Ratio 2:3)',
    pathophysiology:
      'Arteriole-venule pair traversing inferior to the macula. High blood flow velocity buffers gravitational pressure changes.',
    clinicalSignificance:
      'Frequent site of early microaneurysms, circinate lipid rings, and venous beading in progressive non-proliferative retinopathy.',
    aiimsProtocol:
      'Inspect for venous loop formation and focal dilations under red-free fundoscopy.',
    urgency: 'ROUTINE',
  },
  SUPERIOR_NASAL_ARCADE: {
    id: 'SUPERIOR_NASAL_ARCADE',
    name: 'Superior Nasal Vascular Arcade',
    vernacularHindi: 'ऊपरी नासिका रक्तवाहिका शाखा',
    layer: 'Superficial Inner Retina',
    etdrsClassification: 'Nasal Peripheral Perfusion Branch',
    pathophysiology:
      'Arterioles and venules distributing blood to the superior nasal retina towards the periphery.',
    clinicalSignificance:
      'Monitored in ETDRS 4-quadrant rule assessment for diffuse intraretinal hemorrhages.',
    aiimsProtocol:
      'Quadrant-by-quadrant peripheral sweep to establish severe NPDR criteria.',
    urgency: 'ROUTINE',
  },
  INFERIOR_NASAL_ARCADE: {
    id: 'INFERIOR_NASAL_ARCADE',
    name: 'Inferior Nasal Vascular Arcade',
    vernacularHindi: 'निचला नासिका रक्तवाहिका शाखा',
    layer: 'Superficial Inner Retina',
    etdrsClassification: 'Nasal Peripheral Perfusion Branch',
    pathophysiology:
      'Arterioles and venules feeding the inferior nasal quadrant.',
    clinicalSignificance:
      'Crucial for complete ETDRS 4-quadrant grading.',
    aiimsProtocol: 'Examine for nasal quadrant micro-infarcts and hemorrhages.',
    urgency: 'ROUTINE',
  },
  MICROANEURYSM: {
    id: 'MICROANEURYSM',
    name: 'Microaneurysm (ETDRS Mild NPDR Hallmark)',
    vernacularHindi: 'सूक्ष्म-धमनीविस्फार (माइक्रोएन्यूरिज्म)',
    layer: 'Capillary Wall in Inner Nuclear Layer (INL)',
    etdrsClassification: 'ETDRS Mild NPDR Defining Lesion (15–50 µm)',
    pathophysiology:
      'Earliest clinically visible sign of diabetic retinopathy. Hyperglycemia triggers aldose reductase sorbitol accumulation, leading to selective apoptosis of intramural pericytes (pericyte ghosting). Capillary basement membrane weakens, forming saccular or fusiform micro-outpouchings.',
    clinicalSignificance:
      'Indicates early breakdown of the inner blood-retinal barrier (BRB). Increased vessel wall permeability permits leakage of plasma constituents into surrounding retinal stroma.',
    aiimsProtocol:
      'Annual dilated fundus screening. If limited to microaneurysms (Mild NPDR), maintain strict glycemic control (target HbA1c < 7.0%), lipid management, and blood pressure control (<130/80 mmHg). Re-screen in 9–12 months.',
    urgency: 'MONITOR',
  },
  DOT_BLOT_HEMORRHAGE: {
    id: 'DOT_BLOT_HEMORRHAGE',
    name: 'Dot & Blot Intraretinal Hemorrhage',
    vernacularHindi: 'बिंदु एवं धब्बा दृष्टिपटल रक्तस्राव',
    layer: 'Inner Nuclear & Outer Plexiform Layers (INL / OPL)',
    etdrsClassification: 'ETDRS Moderate to Severe NPDR Lesion',
    pathophysiology:
      'Ruptured microaneurysms or congested deep capillary bed vessels. Because cells in the middle retinal layers (bipolar and photoreceptor nuclei) are oriented perpendicularly to the retinal surface, extravasated blood is mechanically constrained into compact, rounded, dark crimson dots and blots.',
    clinicalSignificance:
      'Reflects escalating microvascular decompensation and progressive retinal ischemia.',
    aiimsProtocol:
      'Count hemorrhages per quadrant. If ≥20 intraretinal hemorrhages in each of the 4 quadrants, patient qualifies for the ETDRS "4" rule of Severe NPDR, mandating close 2–4 month surveillance.',
    urgency: 'URGENT',
  },
  FLAME_HEMORRHAGE: {
    id: 'FLAME_HEMORRHAGE',
    name: 'Flame-Shaped Superficial Hemorrhage',
    vernacularHindi: 'ज्वाला-रूपी सतही रक्तस्राव',
    layer: 'Retinal Nerve Fiber Layer (RNFL)',
    etdrsClassification: 'Superficial Intraretinal Hemorrhage',
    pathophysiology:
      'Microvascular rupture in the superficial capillary plexus situated within the nerve fiber layer. Blood follows the longitudinal, parallel orientation of ganglion cell axonal bundles, producing linear, flame-like feathered margins.',
    clinicalSignificance:
      'Often co-exists with systemic arterial hypertension, sudden intraocular pressure shifts, or accelerated diabetic vasculopathy.',
    aiimsProtocol:
      'Measure systemic blood pressure immediately. Screen for concurrent hypertensive retinopathy (arteriolar spasm, silver wiring).',
    urgency: 'URGENT',
  },
  HARD_EXUDATE: {
    id: 'HARD_EXUDATE',
    name: 'Hard Exudate (Lipoprotein Circinate Ring)',
    vernacularHindi: 'कठोर स्राव (लिपिड का संचय)',
    layer: 'Outer Plexiform Layer (Henle Fiber Layer)',
    etdrsClassification: 'Vascular Leakage Marker (CSME Risk Factor)',
    pathophysiology:
      'Chronic breakdown of endothelial tight junctions (claudin-5 / occludin loss) allows high-molecular-weight plasma lipoproteins, cholesterol, and triglycerides to leak into the retina. As water is resorbed, lipid-laden macrophages aggregate, forming dense, waxy, yellow-white precipitates with sharp borders, often arranged in circinate rings surrounding leaking microaneurysms.',
    clinicalSignificance:
      'Hard exudates within 500 µm of the foveal center meet the ETDRS definition of Clinically Significant Macular Edema (CSME), carrying severe risk of permanent visual acuity loss.',
    aiimsProtocol:
      'Intravitreal Anti-VEGF (Ranibizumab 0.5mg / Aflibercept 2.0mg). If circinate ring surrounds a focal leaking microaneurysm >500 µm from fovea, consider focal argon laser photocoagulation to seal the feeder vessel.',
    urgency: 'URGENT',
  },
  COTTON_WOOL_SPOT: {
    id: 'COTTON_WOOL_SPOT',
    name: 'Cotton Wool Spot (Soft Exudate / Axoplasmic Stasis)',
    vernacularHindi: 'नरम स्राव (सूक्ष्म-इन्फार्कट)',
    layer: 'Retinal Nerve Fiber Layer (RNFL)',
    etdrsClassification: 'ETDRS Ischemia Indicator (Pre-Proliferative Sign)',
    pathophysiology:
      'NOT true exudate: represents localized acute focal ischemia resulting from occlusion of precapillary terminal retinal arterioles. Interruption of orthograde and retrograde axonal transport causes cellular swelling, organelle stasis, and accumulation of axoplasmic debris (cytoid bodies), appearing as fluffy, feathery, white-gray clouds with ill-defined borders.',
    clinicalSignificance:
      'Hallmark of localized tissue hypoxia and capillary non-perfusion. Multiple cotton wool spots warn of rapid impending transition to proliferative retinopathy.',
    aiimsProtocol:
      'Document as pre-proliferative marker. High risk of neovascular conversion within 6–12 months. Comprehensive medical review to optimize diabetes and cardiovascular risk factors.',
    urgency: 'URGENT',
  },
  VENOUS_BEADING: {
    id: 'VENOUS_BEADING',
    name: 'Venous Beading (ETDRS 4-2-1 Severe Ischemia Sign)',
    vernacularHindi: 'शिरा में मणिका-जैसी सूजन (वेनस बीडिंग)',
    layer: 'Major Retinal Venules',
    etdrsClassification: 'ETDRS Severe NPDR Benchmark ("2" of the 4-2-1 Rule)',
    pathophysiology:
      'Marked segmental caliber variation consisting of alternating focal constrictions and dilated, sausage-string bulges in retinal venules. Driven by profound, chronic full-thickness retinal hypoxia, severe endothelial wall degeneration, and sluggish microcirculation.',
    clinicalSignificance:
      'Presence of definite venous beading in ≥ 2 quadrants satisfies the ETDRS "2" criterion of the 4-2-1 rule, carrying a 50% probability of progressing to Proliferative Diabetic Retinopathy (PDR) within 12 months.',
    aiimsProtocol:
      'High-urgency ophthalmic referral within 2–4 weeks. Patient requires close quarterly monitoring or preemptive panretinal photocoagulation (PRP) if follow-up cannot be guaranteed.',
    urgency: 'URGENT',
  },
  IRMA: {
    id: 'IRMA',
    name: 'Intraretinal Microvascular Abnormalities (IRMA)',
    vernacularHindi: 'इंट्रारेटिनल माइक्रोवैस्कुलर असामान्यता',
    layer: 'Inner Retina (Confined within Internal Limiting Membrane)',
    etdrsClassification: 'ETDRS Severe NPDR Benchmark ("1" of the 4-2-1 Rule)',
    pathophysiology:
      'Tortuous, dilated, looping capillary collaterals bridging patent arterioles to venules across zones of capillary non-perfusion. Unlike true neovascularization, IRMA remains strictly flat within the retinal plane and does NOT leak profusely on fluorescein angiography.',
    clinicalSignificance:
      'Prominent IRMA in ≥ 1 quadrant satisfies the "1" of the 4-2-1 rule, designating the eye as Severe NPDR.',
    aiimsProtocol:
      'Differentiate from neovascularization (NVE) using fundus fluorescein angiography (FFA) or OCT-A. If true NVD/NVE is ruled out, close 3-month follow-up is scheduled.',
    urgency: 'URGENT',
  },
  NEOVASCULARIZATION_DISC: {
    id: 'NEOVASCULARIZATION_DISC',
    name: 'Neovascularization of the Disc (NVD - High-Risk PDR)',
    vernacularHindi: 'ऑप्टिक डिस्क पर नई असामान्य नसें (एनवीडी)',
    layer: 'Preretinal Space over Optic Nerve Head',
    etdrsClassification: 'ETDRS High-Risk Proliferative Diabetic Retinopathy',
    pathophysiology:
      'Massive, widespread retinal ischemia induces extreme upregulation of Vascular Endothelial Growth Factor (VEGF-A) and Angiopoietin-2. New endothelial vessels sprout from the optic disc vasculature, breaching the internal limiting membrane into the vitreous cortex. These neo-vessels are fragile, lack tight pericyte coverage, and leak protein and blood profusely.',
    clinicalSignificance:
      'Highest risk of sudden, catastrophic visual loss from vitreous hemorrhage or tractional retinal detachment. Defines High-Risk PDR when covering >1/4 to 1/3 disc area.',
    aiimsProtocol:
      'EMERGENCY RETINAL INTERVENTION: Immediate Panretinal Photocoagulation (PRP: 1200–1600 laser burns, 200–500 µm spot size) combined with intravitreal Anti-VEGF (Aflibercept / Ranibizumab) within 48–72 hours.',
    urgency: 'CRITICAL',
  },
  NEOVASCULARIZATION_ELSEWHERE: {
    id: 'NEOVASCULARIZATION_ELSEWHERE',
    name: 'Neovascularization Elsewhere (NVE - PDR)',
    vernacularHindi: 'दृष्टिपटल पर नई असामान्य नसें (एनवीई)',
    layer: 'Preretinal along Vascular Arcades',
    etdrsClassification: 'ETDRS Proliferative Diabetic Retinopathy',
    pathophysiology:
      'Fronds of delicate, arborizing abnormal new vessels arising from retinal arterioles/venules > 1 disc diameter away from the optic nerve head, usually along the temporal vascular arcades.',
    clinicalSignificance:
      'Carries high risk of recurrent vitreous hemorrhage, fibrovascular proliferation, and tractional tear.',
    aiimsProtocol:
      'Prompt panretinal photocoagulation (PRP) targeting peripheral non-perfused ischemic zones, sparing the central 30° posterior pole.',
    urgency: 'CRITICAL',
  },
  PRERETINAL_HEMORRHAGE: {
    id: 'PRERETINAL_HEMORRHAGE',
    name: 'Preretinal Hemorrhage (Boat-Shaped / Subhyaloid)',
    vernacularHindi: 'दृष्टिपटल के आगे रक्तस्राव (नाव-आकार)',
    layer: 'Retrohyaloid Space (Between Retina & Posterior Vitreous Face)',
    etdrsClassification: 'PDR Hemorrhagic Complication',
    pathophysiology:
      'Rupture of fragile, incompetent neovascular vessels (NVD or NVE) allows blood to escape into the potential retrohyaloid space. Because blood is trapped between the internal limiting membrane and the posterior hyaloid face, gravity creates a characteristic flat, horizontal upper fluid level with a rounded inferior border (boat-shaped or D-shaped appearance).',
    clinicalSignificance:
      'Obscures underlying retinal details and macula; precedes full vitreous hemorrhage.',
    aiimsProtocol:
      'Vitreoretinal consultation. In selected non-clearing cases or impending macular traction, Nd:YAG laser hyaloidotomy or pars plana vitrectomy (PPV) is indicated.',
    urgency: 'CRITICAL',
  },
  DME_MACULAR_EDEMA: {
    id: 'DME_MACULAR_EDEMA',
    name: 'Diabetic Macular Edema (DME / CSME)',
    vernacularHindi: 'डायबिटिक मैक्युलर एडिमा (मैक्युला की सूजन)',
    layer: 'Outer Plexiform & Inner Nuclear Layers at Macula',
    etdrsClassification: 'ETDRS Clinically Significant Macular Edema (CSME)',
    pathophysiology:
      'Disruption of the inner blood-retinal barrier mediated by VEGF, leukostasis, and tight junction downregulation. Extravasated fluid pools in the outer plexiform and inner nuclear layers, forming petaloid cystoid spaces (cystoid macular edema) and neurosensory retinal thickening.',
    clinicalSignificance:
      'Leading cause of moderate to severe vision impairment in diabetic working-age adults. Can occur at ANY stage of retinopathy (Mild, Moderate, Severe, or PDR).',
    aiimsProtocol:
      'First-line treatment: Intravitreal anti-VEGF injection (Ranibizumab 0.5mg, Aflibercept 2.0mg, or Faricimab 6.0mg) administered monthly for 3–5 initial loading doses, followed by treat-and-extend protocol.',
    urgency: 'CRITICAL',
  },
};

/* =========================================================================
   STAGE METADATA & DESCRIPTIONS
   ========================================================================= */

interface StageInfo {
  stage: RetinopathyStage;
  label: string;
  shortLabel: string;
  badgeClass: string;
  badgeText: string;
  followUp: string;
  description: string;
  aiimsAction: string;
}

const STAGE_CONFIG: Record<RetinopathyStage, StageInfo> = {
  NORMAL: {
    stage: 'NORMAL',
    label: 'Normal Fundus',
    shortLabel: 'Normal',
    badgeClass: 'border-emerald-300 bg-emerald-50 text-emerald-800',
    badgeText: 'Stage 0 • Normal Fundus',
    followUp: 'Annual dilated fundus screening (12 months)',
    description: 'Crisp optic disc margins, healthy A:V ratio 2:3, intact FAZ, zero microvascular lesions.',
    aiimsAction: 'Continue baseline lifestyle, annual AIIMS/tele-ophthalmology fundus screening, HbA1c < 7.0%.',
  },
  MILD_NPDR: {
    stage: 'MILD_NPDR',
    label: 'Mild NPDR',
    shortLabel: 'Mild',
    badgeClass: 'border-sky-300 bg-sky-50 text-sky-800',
    badgeText: 'Stage 1 • Mild NPDR',
    followUp: 'Dilated fundus exam in 9–12 months',
    description: 'Microaneurysms only. Isolated pinpoint outpouchings in temporal capillaries; no exudates or hemorrhages.',
    aiimsAction: 'Reinforce diabetes self-management; target BP < 130/80 mmHg; tele-screening follow-up in 9 months.',
  },
  MODERATE_NPDR: {
    stage: 'MODERATE_NPDR',
    label: 'Moderate NPDR',
    shortLabel: 'Moderate',
    badgeClass: 'border-amber-300 bg-amber-50 text-amber-800',
    badgeText: 'Stage 2 • Moderate NPDR',
    followUp: 'Comprehensive ophthalmic exam in 4–6 months',
    description: 'Microaneurysms, dot-and-blot hemorrhages, flame hemorrhages, and waxy circinate hard exudates.',
    aiimsAction: 'OCT macular scan to rule out subclinical DME; strict lipid lowering (statin) and glycemic control.',
  },
  SEVERE_NPDR: {
    stage: 'SEVERE_NPDR',
    label: 'Severe NPDR (4-2-1)',
    shortLabel: 'Severe',
    badgeClass: 'border-orange-300 bg-orange-50 text-orange-800',
    badgeText: 'Stage 3 • Severe NPDR (4-2-1 Rule)',
    followUp: 'Urgent retinal specialist review within 2–4 weeks',
    description: 'ETDRS 4-2-1 Rule: ≥20 hemorrhages in 4 quadrants, venous beading in ≥2 quadrants, or IRMA in ≥1 quadrant.',
    aiimsAction: '50% 1-year risk of PDR conversion. Consider early panretinal laser (PRP) if high risk or poor follow-up.',
  },
  PDR: {
    stage: 'PDR',
    label: 'Proliferative DR (PDR)',
    shortLabel: 'PDR',
    badgeClass: 'border-rose-400 bg-rose-50 text-rose-900 animate-pulse',
    badgeText: 'Stage 4 • Proliferative DR (PDR)',
    followUp: 'EMERGENCY Vitreoretinal consult within 24–72 hours',
    description: 'Neovascularization of the disc (NVD) / elsewhere (NVE), preretinal hemorrhage, high blindness risk.',
    aiimsAction: 'Immediate Panretinal Photocoagulation (PRP) and/or intravitreal Anti-VEGF; urgent referral.',
  },
};

/* =========================================================================
   COMPONENT DEFINITION
   ========================================================================= */

export const RetinalFundusDiagram: React.FC<RetinalFundusDiagramProps> = ({
  stage: propStage,
  onStageChange,
  eye: propEye = 'OD',
  onEyeChange,
  hasDme: propHasDme,
  onToggleDme,
  selectedStructureId: propSelectedStructureId,
  onSelectStructure,
  redFreeFilter: propRedFree = false,
  onToggleRedFree,
  showEtdrsGrid: propShowGrid = false,
  onToggleEtdrsGrid,
  showAnatomyLabels: propShowLabels = true,
  onToggleAnatomyLabels,
  magnifierActive: propMagnifier = false,
  onToggleMagnifier,
  pulseVessels: propPulseVessels = true,
  onTogglePulseVessels,
  className = '',
  compact = false,
  interactive = true,
}) => {
  const prefersReducedMotion = usePrefersReducedMotion();

  // Internal uncontrolled fallbacks
  const [internalStage, setInternalStage] = useState<RetinopathyStage>('MODERATE_NPDR');
  const [internalEye, setInternalEye] = useState<EyeLaterality>('OD');
  const [internalDme, setInternalDme] = useState<boolean>(true);
  const [internalSelected, setInternalSelected] = useState<RetinalStructureId | null>('MICROANEURYSM');
  const [internalRedFree, setInternalRedFree] = useState<boolean>(false);
  const [internalGrid, setInternalGrid] = useState<boolean>(false);
  const [internalLabels, setInternalLabels] = useState<boolean>(true);
  const [internalMagnifier, setInternalMagnifier] = useState<boolean>(false);
  const [internalPulse, setInternalPulse] = useState<boolean>(true);

  // Loupe Coordinates
  const [loupePos, setLoupePos] = useState<{ x: number; y: number }>({ x: 340, y: 310 });
  const [isPointerInside, setIsPointerInside] = useState<boolean>(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Active state resolution
  const activeStage = propStage !== undefined ? propStage : internalStage;
  const activeEye = propEye !== undefined ? propEye : internalEye;
  const activeDme = propHasDme !== undefined ? propHasDme : internalDme;
  const activeSelected = propSelectedStructureId !== undefined ? propSelectedStructureId : internalSelected;
  const activeRedFree = propRedFree !== undefined ? propRedFree : internalRedFree;
  const activeGrid = propShowGrid !== undefined ? propShowGrid : internalGrid;
  const activeLabels = propShowLabels !== undefined ? propShowLabels : internalLabels;
  const activeMagnifier = propMagnifier !== undefined ? propMagnifier : internalMagnifier;
  const activePulse = prefersReducedMotion ? false : (propPulseVessels !== undefined ? propPulseVessels : internalPulse);

  const isInteractive = interactive !== false;

  const setStage = useCallback((s: RetinopathyStage) => {
    if (!isInteractive) return;
    if (onStageChange) onStageChange(s);
    else setInternalStage(s);
  }, [isInteractive, onStageChange]);

  const setEye = useCallback((e: EyeLaterality) => {
    if (!isInteractive) return;
    if (onEyeChange) onEyeChange(e);
    else setInternalEye(e);
  }, [isInteractive, onEyeChange]);

  const toggleDme = useCallback(() => {
    if (!isInteractive) return;
    const next = !activeDme;
    if (onToggleDme) onToggleDme(next);
    else setInternalDme(next);
  }, [isInteractive, activeDme, onToggleDme]);

  const handleSelectStructure = useCallback((id: RetinalStructureId | null) => {
    if (!isInteractive) return;
    if (onSelectStructure) onSelectStructure(id);
    else setInternalSelected(id);
  }, [isInteractive, onSelectStructure]);

  const toggleRedFree = useCallback(() => {
    if (onToggleRedFree) onToggleRedFree();
    else setInternalRedFree((prev) => !prev);
  }, [onToggleRedFree]);

  const toggleGrid = useCallback(() => {
    if (onToggleEtdrsGrid) onToggleEtdrsGrid();
    else setInternalGrid((prev) => !prev);
  }, [onToggleEtdrsGrid]);

  const toggleLabels = useCallback(() => {
    if (onToggleAnatomyLabels) onToggleAnatomyLabels();
    else setInternalLabels((prev) => !prev);
  }, [onToggleAnatomyLabels]);

  const toggleMagnifier = useCallback(() => {
    if (onToggleMagnifier) onToggleMagnifier();
    else setInternalMagnifier((prev) => !prev);
  }, [onToggleMagnifier]);

  const togglePulse = useCallback(() => {
    if (onTogglePulseVessels) onTogglePulseVessels();
    else setInternalPulse((prev) => !prev);
  }, [onTogglePulseVessels]);

  // Handle pointer tracking for the loupe magnifier
  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = 680 / rect.width;
    const scaleY = 620 / rect.height;
    const rawX = (e.clientX - rect.left) * scaleX;
    const rawY = (e.clientY - rect.top) * scaleY;
    // Clamp inside fundus circle (radius 255 from center 340, 310)
    const dx = rawX - 340;
    const dy = rawY - 310;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist <= 255) {
      setLoupePos({ x: rawX, y: rawY });
      setIsPointerInside(true);
    } else {
      setIsPointerInside(false);
    }
  };

  // Quick jump helper for magnifier presets
  const jumpLoupeTo = (x: number, y: number, structureId?: RetinalStructureId) => {
    setLoupePos({ x, y });
    setIsPointerInside(true);
    if (structureId) handleSelectStructure(structureId);
  };

  /* =========================================================================
     ANATOMICAL COORDINATE MAPPING (OD vs OS)
     In OD (Right Eye):
       - Optic Disc is Nasal (LEFT side, x=220)
       - Macula is Temporal (RIGHT side, x=430)
     In OS (Left Eye):
       - Optic Disc is Nasal (RIGHT side, x=460)
       - Macula is Temporal (LEFT side, x=250)
     Symmetric reflection across x = 340!
     ========================================================================= */

  const isOD = activeEye === 'OD';
  const rx = (x: number) => (isOD ? x : 680 - x);

  const discCenter = { x: rx(220), y: 310 };
  const maculaCenter = { x: rx(430), y: 312 };

  // Current stage info
  const stageInfo = STAGE_CONFIG[activeStage];
  const selectedDetail = activeSelected ? RETINAL_STRUCTURE_DATA[activeSelected] : null;

  /* =========================================================================
     COLOR PALETTES (Standard Ophthalmoscopy vs Red-Free Green 540nm)
     ========================================================================= */

  const colors = activeRedFree
    ? {
        fundusBg1: '#042f2e', // Deep emerald
        fundusBg2: '#022c22', // Darker forest
        fundusRim: '#064e3b',
        arteriole: '#020617', // Jet black for max contrast in red-free
        arterioleHighlight: '#1e293b',
        venule: '#09090b',
        opticDiscRim: '#14532d',
        opticCup: '#047857',
        maculaHalo: '#064e3b',
        foveaPit: '#022c22',
        fazBorder: '#10b981',
        microaneurysm: '#000000',
        dotBlot: '#020617',
        flame: '#0f172a',
        hardExudate: '#fef08a', // Sharp yellow-white
        hardExudateGlow: '#fef9c3',
        cottonWool: '#f1f5f9', // Ghostly white
        neovascularization: '#020617',
        preretinalHemorrhage: '#09090b',
        dmeFluid: 'rgba(16, 185, 129, 0.25)',
      }
    : {
        fundusBg1: '#b43a1a', // Terracotta orange-red
        fundusBg2: '#7f1d1d', // Deep wine choroidal melanin
        fundusRim: '#450a0a',
        arteriole: '#ef4444', // Bright vermilion
        arterioleHighlight: '#fca5a5',
        venule: '#991b1b', // Deeper crimson venule (A:V ratio 2:3)
        opticDiscRim: '#f97316', // Salmon-pink neuroretinal rim
        opticCup: '#fef08a', // Pale physiological cup
        maculaHalo: '#7c2d12', // Luteal carotenoid ring
        foveaPit: '#450a0a', // Dark foveal pit
        fazBorder: '#f59e0b',
        microaneurysm: '#dc2626', // Distinct ruby red
        dotBlot: '#881337', // Deep intraretinal crimson
        flame: '#b91c1c',
        hardExudate: '#fef08a', // Waxy lipoprotein yellow
        hardExudateGlow: '#ca8a04',
        cottonWool: '#f8fafc', // Fluffy axoplasmic white
        neovascularization: '#e11d48', // Bright fragile new vessels
        preretinalHemorrhage: '#7f1d1d',
        dmeFluid: 'rgba(254, 240, 138, 0.22)',
      };

  /* =========================================================================
     LESIONS DEFINITION BY STAGE
     ========================================================================= */

  // Microaneurysms: present in Mild, Moderate, Severe, PDR
  const hasMAs = activeStage !== 'NORMAL';
  // Dot-blot hemorrhages & hard exudates: Moderate, Severe, PDR
  const hasModLesions = activeStage === 'MODERATE_NPDR' || activeStage === 'SEVERE_NPDR' || activeStage === 'PDR';
  // Severe lesions (Cotton wool spots, Venous beading, IRMA): Severe, PDR
  const hasSevereLesions = activeStage === 'SEVERE_NPDR' || activeStage === 'PDR';
  // Proliferative lesions (NVD, NVE, Preretinal hemorrhage): PDR only
  const hasPDRLesions = activeStage === 'PDR';

  return (
    <div
      className={`relative flex flex-col rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm ${
        compact ? 'p-2 text-xs' : 'p-4'
      } ${className}`}
    >
      {/* Keyframe Styles for Vascular Pulse & Glows */}
      <style>{`
        @keyframes retinalPulseAnim {
          0% { stroke-dashoffset: 40; opacity: 0.85; }
          50% { opacity: 1; filter: drop-shadow(0 0 3px ${colors.arteriole}); }
          100% { stroke-dashoffset: -40; opacity: 0.85; }
        }
        .retinal-vessel-pulse {
          stroke-dasharray: 6 12;
          animation: retinalPulseAnim 2s linear infinite;
        }
        @keyframes dmeGlowAnim {
          0%, 100% { transform: scale(1); opacity: 0.45; }
          50% { transform: scale(1.06); opacity: 0.85; filter: drop-shadow(0 0 8px rgba(245, 158, 11, 0.7)); }
        }
        .dme-ring-glow {
          transform-origin: ${maculaCenter.x}px ${maculaCenter.y}px;
          animation: dmeGlowAnim 3.2s ease-in-out infinite;
        }
        @keyframes nvdWiggleAnim {
          0%, 100% { opacity: 0.8; transform: rotate(0deg); }
          50% { opacity: 1; transform: rotate(1.5deg); filter: drop-shadow(0 0 4px #f43f5e); }
        }
        .nvd-sprout-pulse {
          transform-origin: ${discCenter.x}px ${discCenter.y}px;
          animation: nvdWiggleAnim 2.5s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .retinal-vessel-pulse,
          .dme-ring-glow,
          .nvd-sprout-pulse {
            animation: none !important;
            stroke-dashoffset: 0 !important;
          }
        }
      `}</style>

      {/* HEADER SECTION */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200">
            <Eye className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold tracking-tight text-slate-900 sm:text-base">
                OculoVision™ Retinal Fundus & Microvasculature
              </h3>
              <span className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${stageInfo.badgeClass}`}>
                {activeStage === 'PDR' && <ShieldAlert className="mr-1 inline h-3 w-3" />}
                {stageInfo.badgeText}
              </span>
              <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                {activeEye === 'OD' ? 'OD (Right Eye)' : 'OS (Left Eye)'}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              ETDRS / AIIMS Protocol • A:V Caliber Ratio 2:3 • Foveal Avascular Zone (FAZ) Preservation
            </p>
          </div>
        </div>

        {/* Eye Laterality Switcher (OD / OS) */}
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setEye('OD')}
            className={`flex min-h-[44px] min-w-[56px] items-center justify-center rounded-lg px-3 text-xs font-bold transition-all cursor-pointer ${
              activeEye === 'OD'
                ? 'bg-amber-500 text-slate-950 shadow-xs'
                : 'text-slate-700 hover:bg-white hover:text-slate-900'
            }`}
            aria-label="Select Right Eye (OD - Oculus Dexter)"
          >
            OD (Right)
          </button>
          <button
            type="button"
            onClick={() => setEye('OS')}
            className={`flex min-h-[44px] min-w-[56px] items-center justify-center rounded-lg px-3 text-xs font-bold transition-all cursor-pointer ${
              activeEye === 'OS'
                ? 'bg-amber-500 text-slate-950 shadow-xs'
                : 'text-slate-700 hover:bg-white hover:text-slate-900'
            }`}
            aria-label="Select Left Eye (OS - Oculus Sinister)"
          >
            OS (Left)
          </button>
        </div>
      </div>

      {/* STAGE SELECTOR TABS (ETDRS Clinical Scale) */}
      <div className="mb-3">
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
          {(['NORMAL', 'MILD_NPDR', 'MODERATE_NPDR', 'SEVERE_NPDR', 'PDR'] as RetinopathyStage[]).map((stg) => {
            const isSelected = activeStage === stg;
            const config = STAGE_CONFIG[stg];
            return (
              <button
                key={stg}
                type="button"
                onClick={() => setStage(stg)}
                className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl border p-2 text-center transition-all cursor-pointer ${
                  isSelected
                    ? 'border-amber-500 bg-amber-50 text-amber-950 shadow-xs ring-1 ring-amber-400/50'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white hover:text-slate-900'
                }`}
                aria-pressed={isSelected}
                aria-label={`Select ${config.label}`}
              >
                <span className="text-xs font-bold">{config.shortLabel}</span>
                <span className="text-[10px] text-slate-600">{stg === 'NORMAL' ? 'Stage 0' : stg === 'PDR' ? 'Stage 4' : `Stage ${stg.charAt(0)}`}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* CLINICAL TOOLS & OVERLAY CONTROLS BAR */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Red-Free 540nm Filter Toggle */}
          <button
            type="button"
            onClick={toggleRedFree}
            className={`flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-all cursor-pointer ${
              activeRedFree
                ? 'border-emerald-400 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-300'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
            aria-pressed={activeRedFree}
            aria-label="Toggle Red-Free 540nm Green Filter for microaneurysm contrast"
          >
            <Filter className="h-4 w-4 text-emerald-600" />
            <span>Red-Free (540nm)</span>
          </button>

          {/* ETDRS 9-Zone Macular Grid */}
          <button
            type="button"
            onClick={toggleGrid}
            className={`flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-all cursor-pointer ${
              activeGrid
                ? 'border-cyan-400 bg-cyan-50 text-cyan-900 ring-1 ring-cyan-300'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
            aria-pressed={activeGrid}
            aria-label="Toggle ETDRS 9-Zone Macular Grid"
          >
            <Target className="h-4 w-4 text-cyan-700" />
            <span>ETDRS Grid</span>
          </button>

          {/* Diabetic Macular Edema (DME) Overlay Toggle */}
          <button
            type="button"
            onClick={toggleDme}
            className={`flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-all cursor-pointer ${
              activeDme
                ? 'border-amber-400 bg-amber-50 text-amber-900 ring-1 ring-amber-300'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
            aria-pressed={activeDme}
            aria-label="Toggle Diabetic Macular Edema (DME) Risk Zone"
          >
            <Droplets className="h-4 w-4 text-amber-600" />
            <span>DME 1500µm Circle</span>
          </button>

          {/* Interactive Magnifier / Loupe Mode */}
          <button
            type="button"
            onClick={toggleMagnifier}
            className={`flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-all cursor-pointer ${
              activeMagnifier
                ? 'border-purple-400 bg-purple-50 text-purple-900 ring-1 ring-purple-300'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
            aria-pressed={activeMagnifier}
            aria-label="Toggle High-Magnification Loupe Tool"
          >
            <ZoomIn className="h-4 w-4 text-purple-600" />
            <span>2.5× Loupe Lens</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Vascular Blood Flow Pulse */}
          <button
            type="button"
            onClick={togglePulse}
            disabled={prefersReducedMotion}
            className={`flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-all cursor-pointer ${
              activePulse
                ? 'border-rose-300 bg-rose-50 text-rose-900'
                : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
            }`}
            aria-pressed={activePulse}
            aria-label="Toggle Vascular Arcade Flow Animation"
          >
            <Zap className="h-4 w-4 text-rose-600" />
            <span>Pulse Wave</span>
          </button>

          {/* Toggle Labels */}
          <button
            type="button"
            onClick={toggleLabels}
            className={`flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-all cursor-pointer ${
              activeLabels
                ? 'border-slate-300 bg-white text-slate-900 shadow-2xs'
                : 'border-slate-200 bg-slate-100 text-slate-600'
            }`}
            aria-pressed={activeLabels}
            aria-label="Toggle Anatomical Landmarks Labels"
          >
            <Layers className="h-4 w-4 text-slate-700" />
            <span>Labels</span>
          </button>
        </div>
      </div>

      {/* QUICK ZOOM / JUMP TARGETS FOR KIOSK TOUCH ACCESSIBILITY */}
      {activeMagnifier && (
        <div className="mb-2.5 flex flex-wrap items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 p-2 text-xs">
          <span className="font-semibold text-purple-900">Quick Loupe Jump:</span>
          <button
            type="button"
            onClick={() => jumpLoupeTo(discCenter.x, discCenter.y, 'OPTIC_DISC')}
            className="min-h-[40px] rounded-lg border border-purple-200 bg-white px-2.5 py-1 text-slate-800 hover:bg-purple-600 hover:text-white cursor-pointer"
          >
            Optic Disc
          </button>
          <button
            type="button"
            onClick={() => jumpLoupeTo(maculaCenter.x, maculaCenter.y, 'FOVEA_CENTRALIS')}
            className="min-h-[40px] rounded-lg border border-purple-200 bg-white px-2.5 py-1 text-slate-800 hover:bg-purple-600 hover:text-white cursor-pointer"
          >
            Fovea & FAZ
          </button>
          <button
            type="button"
            onClick={() => jumpLoupeTo(rx(340), 180, 'SUPERIOR_TEMPORAL_ARCADE')}
            className="min-h-[40px] rounded-lg border border-purple-200 bg-white px-2.5 py-1 text-slate-800 hover:bg-purple-600 hover:text-white cursor-pointer"
          >
            Temporal Arcade
          </button>
          {hasModLesions && (
            <button
              type="button"
              onClick={() => jumpLoupeTo(rx(470), 300, 'HARD_EXUDATE')}
              className="min-h-[40px] rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-amber-900 hover:bg-amber-600 hover:text-white cursor-pointer"
            >
              Hard Exudates
            </button>
          )}
          {hasPDRLesions && (
            <button
              type="button"
              onClick={() => jumpLoupeTo(discCenter.x + 10, discCenter.y - 15, 'NEOVASCULARIZATION_DISC')}
              className="min-h-[40px] rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 text-rose-900 hover:bg-rose-600 hover:text-white cursor-pointer"
            >
              NVD Sprouts
            </button>
          )}
        </div>
      )}

      {/* SVG RETINAL FUNDUS VIEWPORT */}
      <div className="relative mx-auto flex w-full max-w-3xl items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 p-2 shadow-inner">
        <svg
          ref={svgRef}
          viewBox="0 0 680 620"
          className="h-auto w-full select-none"
          role="img"
          aria-label={`Retinal Fundus Diagram of ${activeEye} showing ${stageInfo.label}`}
          onPointerMove={activeMagnifier ? handlePointerMove : undefined}
          onPointerLeave={activeMagnifier ? () => setIsPointerInside(false) : undefined}
        >
          <defs>
            {/* Fundus Globe Radial Gradient */}
            <radialGradient id="fundusGradient" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={colors.fundusBg1} />
              <stop offset="70%" stopColor={colors.fundusBg2} />
              <stop offset="100%" stopColor={colors.fundusRim} />
            </radialGradient>

            {/* Optic Disc Gradient */}
            <radialGradient id="opticDiscGradient" cx="45%" cy="45%" r="55%">
              <stop offset="0%" stopColor={colors.opticCup} />
              <stop offset="40%" stopColor={colors.opticCup} stopOpacity="0.9" />
              <stop offset="80%" stopColor={colors.opticDiscRim} />
              <stop offset="100%" stopColor="#c2410c" />
            </radialGradient>

            {/* Macula Lutea Gradient */}
            <radialGradient id="maculaGradient" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={colors.foveaPit} />
              <stop offset="45%" stopColor={colors.maculaHalo} stopOpacity="0.85" />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>

            {/* DME Edema Gradient */}
            <radialGradient id="dmeGradient" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={colors.dmeFluid} />
              <stop offset="70%" stopColor="rgba(254, 240, 138, 0.12)" />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>

            {/* Cotton Wool Spot Feather Blur */}
            <filter id="cwsBlur" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="2.5" />
            </filter>

            {/* Soft Shadow for Retinal Elevation */}
            <filter id="lesionShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0.5" dy="1" stdDeviation="1.5" floodColor="#000" floodOpacity="0.6" />
            </filter>

            {/* Loupe Clip Path */}
            <clipPath id="loupeClip">
              <circle cx={loupePos.x} cy={loupePos.y} r="65" />
            </clipPath>
          </defs>

          {/* 1. FUNDUS OCULI BASE GLOBE (Ophthalmoscopic Aperture) */}
          <circle
            cx="340"
            cy="310"
            r="260"
            fill="url(#fundusGradient)"
            stroke="#1e293b"
            strokeWidth="4"
          />

          {/* Choroidal Texture & Pigment Pattern */}
          <g opacity="0.15">
            <circle cx="340" cy="310" r="240" fill="none" stroke="#fff" strokeWidth="0.5" strokeDasharray="3 9" />
            <circle cx="340" cy="310" r="200" fill="none" stroke="#000" strokeWidth="0.5" strokeDasharray="4 8" />
            <circle cx="340" cy="310" r="150" fill="none" stroke="#fff" strokeWidth="0.5" strokeDasharray="2 6" />
          </g>

          {/* 2. OPTIC DISC (Optic Nerve Head - ONH) */}
          <g
            id="optic-disc-group"
            className="cursor-pointer transition-transform hover:scale-[1.02]"
            onClick={() => handleSelectStructure('OPTIC_DISC')}
            tabIndex={0}
            role="button"
            aria-label="Optic Disc and Neuroretinal Rim"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleSelectStructure('OPTIC_DISC');
            }}
          >
            {/* Peripapillary Halo */}
            <ellipse
              cx={discCenter.x}
              cy={discCenter.y}
              rx="37"
              ry="42"
              fill="none"
              stroke="#fb923c"
              strokeWidth="1.5"
              strokeDasharray="2 2"
              opacity="0.4"
            />
            {/* Scleral Ring & Neuroretinal Rim */}
            <ellipse
              cx={discCenter.x}
              cy={discCenter.y}
              rx="33"
              ry="38"
              fill="url(#opticDiscGradient)"
              stroke="#ea580c"
              strokeWidth="2.5"
              filter="url(#lesionShadow)"
            />
            {/* Physiological Optic Cup (CDR ~0.3) */}
            <ellipse
              cx={discCenter.x}
              cy={discCenter.y}
              rx="12"
              ry="14"
              fill={colors.opticCup}
              stroke="#facc15"
              strokeWidth="1.2"
              opacity="0.9"
            />
            {/* Lamina Cribrosa Pores stippling */}
            <circle cx={discCenter.x - 3} cy={discCenter.y - 2} r="0.9" fill="#78350f" opacity="0.6" />
            <circle cx={discCenter.x + 2} cy={discCenter.y + 3} r="0.8" fill="#78350f" opacity="0.6" />
            <circle cx={discCenter.x - 1} cy={discCenter.y + 4} r="0.7" fill="#78350f" opacity="0.6" />
          </g>

          {/* 3. MACULA LUTEA & FOVEA CENTRALIS */}
          <g
            id="macula-group"
            className="cursor-pointer transition-transform hover:scale-[1.03]"
            onClick={() => handleSelectStructure('FOVEA_CENTRALIS')}
            tabIndex={0}
            role="button"
            aria-label="Macula Lutea and Fovea Centralis"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleSelectStructure('FOVEA_CENTRALIS');
            }}
          >
            {/* Macula Lutea Carotenoid Halo */}
            <ellipse
              cx={maculaCenter.x}
              cy={maculaCenter.y}
              rx="54"
              ry="48"
              fill="url(#maculaGradient)"
            />
            {/* Fovea Centralis Pit */}
            <circle
              cx={maculaCenter.x}
              cy={maculaCenter.y}
              r="17"
              fill={colors.foveaPit}
              stroke={colors.fazBorder}
              strokeWidth="1.2"
              strokeDasharray="2 2"
              opacity="0.85"
            />
            {/* Foveal Avascular Zone (FAZ ~500 µm boundary) */}
            <circle
              cx={maculaCenter.x}
              cy={maculaCenter.y}
              r="10"
              fill="none"
              stroke={colors.fazBorder}
              strokeWidth="1.5"
            />
            {/* Foveolar Umbo Light Reflex */}
            <circle
              cx={maculaCenter.x}
              cy={maculaCenter.y}
              r="2.2"
              fill="#ffffff"
              filter="drop-shadow(0 0 2px #fff)"
            />
          </g>

          {/* 4. DIABETIC MACULAR EDEMA (DME) 1500µm CSME BOUNDARY */}
          {activeDme && (
            <g
              id="dme-overlay"
              className="cursor-pointer"
              onClick={() => handleSelectStructure('DME_MACULAR_EDEMA')}
            >
              {/* Diffuse Edematous Cloud */}
              <circle
                cx={maculaCenter.x}
                cy={maculaCenter.y}
                r="68"
                fill="url(#dmeGradient)"
                className="dme-ring-glow"
              />
              {/* ETDRS 1 Disc Diameter (1500 µm) CSME Perimeter */}
              <circle
                cx={maculaCenter.x}
                cy={maculaCenter.y}
                r="64"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="1.8"
                strokeDasharray="5 4"
                opacity="0.8"
              />
              {/* Inner 500µm Foveal Threat Perimeter */}
              <circle
                cx={maculaCenter.x}
                cy={maculaCenter.y}
                r="28"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="1.4"
                strokeDasharray="3 3"
                opacity="0.9"
              />
              {/* Microcystic Edema Spaces */}
              <circle cx={maculaCenter.x - 14} cy={maculaCenter.y - 10} r="3" fill="rgba(254, 240, 138, 0.45)" />
              <circle cx={maculaCenter.x + 12} cy={maculaCenter.y - 8} r="3.5" fill="rgba(254, 240, 138, 0.45)" />
              <circle cx={maculaCenter.x - 8} cy={maculaCenter.y + 14} r="2.8" fill="rgba(254, 240, 138, 0.45)" />
              <circle cx={maculaCenter.x + 16} cy={maculaCenter.y + 11} r="3.2" fill="rgba(254, 240, 138, 0.45)" />
            </g>
          )}

          {/* 5. ETDRS 9-ZONE MACULAR GRID */}
          {activeGrid && (
            <g id="etdrs-grid" opacity="0.75" pointerEvents="none">
              {/* Center Zone: 1mm (r=22) */}
              <circle cx={maculaCenter.x} cy={maculaCenter.y} r="22" fill="none" stroke="#22d3ee" strokeWidth="1.2" />
              {/* Inner Ring: 3mm (r=50) */}
              <circle cx={maculaCenter.x} cy={maculaCenter.y} r="50" fill="none" stroke="#22d3ee" strokeWidth="1.2" />
              {/* Outer Ring: 6mm (r=95) */}
              <circle cx={maculaCenter.x} cy={maculaCenter.y} r="95" fill="none" stroke="#22d3ee" strokeWidth="1.2" />
              {/* Diagonal Crosshairs dividing quadrants */}
              <line
                x1={maculaCenter.x - 67}
                y1={maculaCenter.y - 67}
                x2={maculaCenter.x + 67}
                y2={maculaCenter.y + 67}
                stroke="#22d3ee"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <line
                x1={maculaCenter.x - 67}
                y1={maculaCenter.y + 67}
                x2={maculaCenter.x + 67}
                y2={maculaCenter.y - 67}
                stroke="#22d3ee"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <text x={maculaCenter.x} y={maculaCenter.y - 75} fill="#67e8f9" fontSize="9" textAnchor="middle" fontWeight="bold">
                SUP
              </text>
              <text x={maculaCenter.x} y={maculaCenter.y + 85} fill="#67e8f9" fontSize="9" textAnchor="middle" fontWeight="bold">
                INF
              </text>
              <text x={rx(maculaCenter.x > 340 ? 510 : 170)} y={maculaCenter.y + 3} fill="#67e8f9" fontSize="9" textAnchor="middle" fontWeight="bold">
                TEMP
              </text>
              <text x={rx(maculaCenter.x > 340 ? 355 : 325)} y={maculaCenter.y + 3} fill="#67e8f9" fontSize="9" textAnchor="middle" fontWeight="bold">
                NASAL
              </text>
            </g>
          )}

          {/* 6. RETINAL VASCULAR ARCADES */}
          <g id="vascular-arcades">
            {/* SUPERIOR TEMPORAL ARCADE */}
            {/* Venule (Deeper, wider caliber ~4.8) */}
            <path
              d={`M ${discCenter.x} ${discCenter.y - 10} C ${rx(235)} 240, ${rx(280)} 185, ${rx(355)} 160 C ${rx(430)} 140, ${rx(510)} 180, ${rx(550)} 235`}
              fill="none"
              stroke={colors.venule}
              strokeWidth={hasSevereLesions ? '5.6' : '4.6'}
              strokeLinecap="round"
              className={hasSevereLesions ? 'cursor-pointer hover:stroke-rose-600' : ''}
              onClick={() => hasSevereLesions && handleSelectStructure('VENOUS_BEADING')}
            />
            {/* Venous Beading (ETDRS 4-2-1 Rule) sausage constrictions */}
            {hasSevereLesions && (
              <g
                id="venous-beading"
                className="cursor-pointer"
                onClick={() => handleSelectStructure('VENOUS_BEADING')}
              >
                <circle cx={rx(340)} cy="165" r="5" fill={colors.venule} stroke="#fda4af" strokeWidth="1" />
                <circle cx={rx(365)} cy="158" r="3.2" fill={colors.venule} />
                <circle cx={rx(390)} cy="152" r="5.2" fill={colors.venule} stroke="#fda4af" strokeWidth="1" />
                <circle cx={rx(415)} cy="150" r="3" fill={colors.venule} />
                <circle cx={rx(440)} cy="152" r="5.4" fill={colors.venule} stroke="#fda4af" strokeWidth="1" />
              </g>
            )}

            {/* Arteriole (Bright vermilion, caliber ~3.2, A:V ratio 2:3) */}
            <path
              d={`M ${discCenter.x + rx(4) - rx(0)} ${discCenter.y - 6} C ${rx(240)} 245, ${rx(285)} 190, ${rx(350)} 168 C ${rx(420)} 150, ${rx(495)} 185, ${rx(540)} 245`}
              fill="none"
              stroke={colors.arteriole}
              strokeWidth="3.2"
              strokeLinecap="round"
              className="cursor-pointer"
              onClick={() => handleSelectStructure('SUPERIOR_TEMPORAL_ARCADE')}
            />
            {/* Arterial Central Light Reflex */}
            <path
              d={`M ${discCenter.x + rx(4) - rx(0)} ${discCenter.y - 6} C ${rx(240)} 245, ${rx(285)} 190, ${rx(350)} 168 C ${rx(420)} 150, ${rx(495)} 185, ${rx(540)} 245`}
              fill="none"
              stroke={colors.arterioleHighlight}
              strokeWidth="1.1"
              strokeLinecap="round"
              opacity="0.8"
            />
            {/* Animated Pulse Wave */}
            {activePulse && (
              <path
                d={`M ${discCenter.x + rx(4) - rx(0)} ${discCenter.y - 6} C ${rx(240)} 245, ${rx(285)} 190, ${rx(350)} 168 C ${rx(420)} 150, ${rx(495)} 185, ${rx(540)} 245`}
                fill="none"
                stroke="#fff"
                strokeWidth="2.5"
                className="retinal-vessel-pulse"
                pointerEvents="none"
              />
            )}

            {/* INFERIOR TEMPORAL ARCADE */}
            {/* Venule */}
            <path
              d={`M ${discCenter.x} ${discCenter.y + 10} C ${rx(235)} 380, ${rx(280)} 435, ${rx(355)} 460 C ${rx(430)} 480, ${rx(510)} 440, ${rx(550)} 385`}
              fill="none"
              stroke={colors.venule}
              strokeWidth="4.6"
              strokeLinecap="round"
            />
            {/* Arteriole */}
            <path
              d={`M ${discCenter.x + rx(4) - rx(0)} ${discCenter.y + 6} C ${rx(240)} 375, ${rx(285)} 430, ${rx(350)} 452 C ${rx(420)} 470, ${rx(495)} 435, ${rx(540)} 375`}
              fill="none"
              stroke={colors.arteriole}
              strokeWidth="3.2"
              strokeLinecap="round"
              className="cursor-pointer"
              onClick={() => handleSelectStructure('INFERIOR_TEMPORAL_ARCADE')}
            />
            <path
              d={`M ${discCenter.x + rx(4) - rx(0)} ${discCenter.y + 6} C ${rx(240)} 375, ${rx(285)} 430, ${rx(350)} 452 C ${rx(420)} 470, ${rx(495)} 435, ${rx(540)} 375`}
              fill="none"
              stroke={colors.arterioleHighlight}
              strokeWidth="1.1"
              strokeLinecap="round"
              opacity="0.8"
            />
            {activePulse && (
              <path
                d={`M ${discCenter.x + rx(4) - rx(0)} ${discCenter.y + 6} C ${rx(240)} 375, ${rx(285)} 430, ${rx(350)} 452 C ${rx(420)} 470, ${rx(495)} 435, ${rx(540)} 375`}
                fill="none"
                stroke="#fff"
                strokeWidth="2.5"
                className="retinal-vessel-pulse"
                pointerEvents="none"
              />
            )}

            {/* SUPERIOR NASAL ARCADE */}
            <path
              d={`M ${discCenter.x - rx(5) + rx(0)} ${discCenter.y - 8} C ${rx(195)} 240, ${rx(165)} 185, ${rx(115)} 140`}
              fill="none"
              stroke={colors.venule}
              strokeWidth="3.8"
              strokeLinecap="round"
            />
            <path
              d={`M ${discCenter.x - rx(2) + rx(0)} ${discCenter.y - 6} C ${rx(200)} 245, ${rx(170)} 190, ${rx(120)} 145`}
              fill="none"
              stroke={colors.arteriole}
              strokeWidth="2.6"
              strokeLinecap="round"
              className="cursor-pointer"
              onClick={() => handleSelectStructure('SUPERIOR_NASAL_ARCADE')}
            />

            {/* INFERIOR NASAL ARCADE */}
            <path
              d={`M ${discCenter.x - rx(5) + rx(0)} ${discCenter.y + 8} C ${rx(195)} 380, ${rx(165)} 435, ${rx(115)} 480`}
              fill="none"
              stroke={colors.venule}
              strokeWidth="3.8"
              strokeLinecap="round"
            />
            <path
              d={`M ${discCenter.x - rx(2) + rx(0)} ${discCenter.y + 6} C ${rx(200)} 375, ${rx(170)} 430, ${rx(120)} 475`}
              fill="none"
              stroke={colors.arteriole}
              strokeWidth="2.6"
              strokeLinecap="round"
              className="cursor-pointer"
              onClick={() => handleSelectStructure('INFERIOR_NASAL_ARCADE')}
            />

            {/* MACULAR TWIGS (Capillaries reaching toward FAZ border without penetrating) */}
            <path
              d={`M ${rx(360)} 175 C ${rx(385)} 210, ${rx(405)} 250, ${rx(415)} 290`}
              fill="none"
              stroke={colors.arteriole}
              strokeWidth="1.4"
              opacity="0.8"
            />
            <path
              d={`M ${rx(450)} 185 C ${rx(445)} 220, ${rx(438)} 260, ${rx(435)} 292`}
              fill="none"
              stroke={colors.arteriole}
              strokeWidth="1.3"
              opacity="0.8"
            />
            <path
              d={`M ${rx(360)} 445 C ${rx(385)} 410, ${rx(405)} 370, ${rx(415)} 330`}
              fill="none"
              stroke={colors.arteriole}
              strokeWidth="1.4"
              opacity="0.8"
            />
            <path
              d={`M ${rx(450)} 435 C ${rx(445)} 400, ${rx(438)} 360, ${rx(435)} 332`}
              fill="none"
              stroke={colors.arteriole}
              strokeWidth="1.3"
              opacity="0.8"
            />
          </g>

          {/* 7. ETDRS PATHOLOGY OVERLAYS */}

          {/* A. MICROANEURYSMS (MILD, MODERATE, SEVERE, PDR) */}
          {hasMAs && (
            <g id="microaneurysms-layer">
              {[
                { x: rx(475), y: 280, r: 3 },
                { x: rx(490), y: 310, r: 3.5 },
                { x: rx(465), y: 345, r: 2.8 },
                { x: rx(420), y: 375, r: 3.2 },
                { x: rx(385), y: 235, r: 2.7 },
                { x: rx(360), y: 275, r: 3.1 },
                { x: rx(510), y: 350, r: 3.4 },
                { x: rx(390), y: 400, r: 2.9 },
                { x: rx(280), y: 230, r: 3.2 },
              ].map((ma, idx) => (
                <circle
                  key={`ma-${idx}`}
                  cx={ma.x}
                  cy={ma.y}
                  r={ma.r}
                  fill={colors.microaneurysm}
                  stroke="#fecaca"
                  strokeWidth="0.8"
                  className="cursor-pointer transition-transform hover:scale-150"
                  filter="url(#lesionShadow)"
                  onClick={() => handleSelectStructure('MICROANEURYSM')}
                  tabIndex={0}
                  role="button"
                  aria-label="Microaneurysm lesion"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') handleSelectStructure('MICROANEURYSM');
                  }}
                />
              ))}
            </g>
          )}

          {/* B. DOT-AND-BLOT HEMORRHAGES & FLAME HEMORRHAGES (MODERATE, SEVERE, PDR) */}
          {hasModLesions && (
            <g id="hemorrhages-layer">
              {/* Dot & Blot Hemorrhages (Deep rounded lesions) */}
              {[
                { x: rx(495), y: 250, r: 5.5 },
                { x: rx(525), y: 320, r: 6.2 },
                { x: rx(470), y: 385, r: 5.8 },
                { x: rx(320), y: 230, r: 6.5 },
                { x: rx(315), y: 405, r: 5 },
                { x: rx(245), y: 200, r: 5.2 },
                { x: rx(160), y: 260, r: 6.8 },
                { x: rx(180), y: 390, r: 5.4 },
              ].map((dbh, idx) => (
                <circle
                  key={`dbh-${idx}`}
                  cx={dbh.x}
                  cy={dbh.y}
                  r={dbh.r}
                  fill={colors.dotBlot}
                  stroke="#4c0519"
                  strokeWidth="0.9"
                  className="cursor-pointer transition-transform hover:scale-125"
                  filter="url(#lesionShadow)"
                  onClick={() => handleSelectStructure('DOT_BLOT_HEMORRHAGE')}
                  tabIndex={0}
                  role="button"
                  aria-label="Dot and Blot Hemorrhage"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') handleSelectStructure('DOT_BLOT_HEMORRHAGE');
                  }}
                />
              ))}

              {/* Flame-Shaped Hemorrhages (Superficial striated lesions) */}
              {[
                { x: rx(285), y: 260, angle: isOD ? -30 : 30 },
                { x: rx(290), y: 360, angle: isOD ? 30 : -30 },
                { x: rx(410), y: 205, angle: isOD ? 15 : -15 },
              ].map((flame, idx) => (
                <ellipse
                  key={`flame-${idx}`}
                  cx={flame.x}
                  cy={flame.y}
                  rx="11"
                  ry="3.8"
                  transform={`rotate(${flame.angle} ${flame.x} ${flame.y})`}
                  fill={colors.flame}
                  opacity="0.9"
                  className="cursor-pointer transition-transform hover:scale-125"
                  onClick={() => handleSelectStructure('FLAME_HEMORRHAGE')}
                  tabIndex={0}
                  role="button"
                  aria-label="Flame-shaped intraretinal hemorrhage"
                />
              ))}
            </g>
          )}

          {/* C. HARD EXUDATES (CIRCINATE LIPID RINGS) (MODERATE, SEVERE, PDR) */}
          {hasModLesions && (
            <g
              id="hard-exudates-layer"
              className="cursor-pointer"
              onClick={() => handleSelectStructure('HARD_EXUDATE')}
              tabIndex={0}
              role="button"
              aria-label="Circinate Hard Exudates"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') handleSelectStructure('HARD_EXUDATE');
              }}
            >
              {/* Circinate lipid cluster surrounding leaking microaneurysm at (490, 310) */}
              {[
                { dx: 18, dy: -14, r: 2.8 },
                { dx: 22, dy: -5, r: 3.2 },
                { dx: 24, dy: 8, r: 3.5 },
                { dx: 16, dy: 20, r: 3 },
                { dx: 5, dy: 25, r: 2.7 },
                { dx: -12, dy: 23, r: 3.2 },
                { dx: -20, dy: 14, r: 3.4 },
                { dx: -22, dy: -6, r: 2.9 },
                { dx: -15, dy: -18, r: 3.1 },
                { dx: 0, dy: -24, r: 3.3 },
                // Secondary cluster near superior macula
                { dx: -55, dy: -50, r: 3.2 },
                { dx: -45, dy: -55, r: 3.6 },
                { dx: -35, dy: -58, r: 3 },
                { dx: -25, dy: -54, r: 3.4 },
              ].map((pt, idx) => {
                const exX = rx(490) + (isOD ? pt.dx : -pt.dx);
                const exY = 310 + pt.dy;
                return (
                  <circle
                    key={`he-${idx}`}
                    cx={exX}
                    cy={exY}
                    r={pt.r}
                    fill={colors.hardExudate}
                    stroke={colors.hardExudateGlow}
                    strokeWidth="0.8"
                    filter="url(#lesionShadow)"
                  />
                );
              })}
            </g>
          )}

          {/* D. COTTON WOOL SPOTS & IRMA (SEVERE, PDR) */}
          {hasSevereLesions && (
            <g id="severe-lesions-layer">
              {/* Soft Exudates / Cotton Wool Spots (RNFL Micro-infarctions) */}
              {[
                { x: rx(320), y: 195, rx: 16, ry: 10, rot: isOD ? -20 : 20 },
                { x: rx(460), y: 220, rx: 18, ry: 12, rot: isOD ? 25 : -25 },
                { x: rx(370), y: 415, rx: 15, ry: 9, rot: isOD ? 30 : -30 },
                { x: rx(200), y: 225, rx: 14, ry: 8, rot: isOD ? -40 : 40 },
              ].map((cws, idx) => (
                <ellipse
                  key={`cws-${idx}`}
                  cx={cws.x}
                  cy={cws.y}
                  rx={cws.rx}
                  ry={cws.ry}
                  transform={`rotate(${cws.rot} ${cws.x} ${cws.y})`}
                  fill={colors.cottonWool}
                  opacity="0.85"
                  filter="url(#cwsBlur)"
                  className="cursor-pointer transition-opacity hover:opacity-100"
                  onClick={() => handleSelectStructure('COTTON_WOOL_SPOT')}
                  tabIndex={0}
                  role="button"
                  aria-label="Cotton Wool Spot (Micro-infarct)"
                />
              ))}

              {/* IRMA (Intraretinal Microvascular Abnormalities) tortuous shunts */}
              <path
                d={`M ${rx(330)} 178 Q ${rx(336)} 190, ${rx(344)} 182 T ${rx(355)} 192`}
                fill="none"
                stroke={colors.arteriole}
                strokeWidth="1.8"
                strokeLinecap="round"
                className="cursor-pointer hover:stroke-amber-400"
                onClick={() => handleSelectStructure('IRMA')}
              />
              <path
                d={`M ${rx(485)} 390 Q ${rx(492)} 378, ${rx(500)} 388 T ${rx(510)} 376`}
                fill="none"
                stroke={colors.arteriole}
                strokeWidth="1.8"
                strokeLinecap="round"
                className="cursor-pointer hover:stroke-amber-400"
                onClick={() => handleSelectStructure('IRMA')}
              />
            </g>
          )}

          {/* E. PROLIFERATIVE LESIONS (NVD, NVE, PRERETINAL HEMORRHAGE) (PDR ONLY) */}
          {hasPDRLesions && (
            <g id="proliferative-layer">
              {/* Neovascularization of the Disc (NVD) fragile capillary sprouts */}
              <g
                id="nvd-group"
                className="nvd-sprout-pulse cursor-pointer"
                onClick={() => handleSelectStructure('NEOVASCULARIZATION_DISC')}
                tabIndex={0}
                role="button"
                aria-label="Neovascularization of the Disc (NVD)"
              >
                <path
                  d={`M ${discCenter.x} ${discCenter.y - 15} Q ${discCenter.x + rx(15)} ${discCenter.y - 30}, ${discCenter.x + rx(6)} ${discCenter.y - 38} T ${discCenter.x + rx(22)} ${discCenter.y - 45}`}
                  fill="none"
                  stroke={colors.neovascularization}
                  strokeWidth="1.6"
                />
                <path
                  d={`M ${discCenter.x - rx(10)} ${discCenter.y - 12} Q ${discCenter.x - rx(20)} ${discCenter.y - 28}, ${discCenter.x - rx(12)} ${discCenter.y - 35}`}
                  fill="none"
                  stroke={colors.neovascularization}
                  strokeWidth="1.4"
                />
                <path
                  d={`M ${discCenter.x + rx(12)} ${discCenter.y} Q ${discCenter.x + rx(28)} ${discCenter.y - 10}, ${discCenter.x + rx(32)} ${discCenter.y - 20}`}
                  fill="none"
                  stroke={colors.neovascularization}
                  strokeWidth="1.5"
                />
              </g>

              {/* Neovascularization Elsewhere (NVE) along temporal arcade */}
              <g
                id="nve-group"
                className="cursor-pointer"
                onClick={() => handleSelectStructure('NEOVASCULARIZATION_ELSEWHERE')}
                tabIndex={0}
                role="button"
                aria-label="Neovascularization Elsewhere (NVE)"
              >
                <path
                  d={`M ${rx(480)} 170 Q ${rx(490)} 150, ${rx(510)} 162 T ${rx(525)} 145`}
                  fill="none"
                  stroke={colors.neovascularization}
                  strokeWidth="1.5"
                />
                <circle cx={rx(512)} cy="155" r="2.2" fill={colors.neovascularization} />
                <circle cx={rx(495)} cy="162" r="1.8" fill={colors.neovascularization} />
              </g>

              {/* Preretinal Hemorrhage (Boat-shaped / D-shaped meniscus) */}
              <path
                d={`M ${rx(380)} 350 L ${rx(440)} 350 C ${rx(440)} 380, ${rx(380)} 380, ${rx(380)} 350 Z`}
                fill={colors.preretinalHemorrhage}
                stroke="#581c87"
                strokeWidth="1.2"
                filter="url(#lesionShadow)"
                className="cursor-pointer transition-transform hover:scale-110"
                onClick={() => handleSelectStructure('PRERETINAL_HEMORRHAGE')}
                tabIndex={0}
                role="button"
                aria-label="Boat-shaped Preretinal Hemorrhage"
              />
            </g>
          )}

          {/* 8. ANATOMICAL LABELS & LEADER LINES */}
          {activeLabels && (
            <g id="anatomy-labels" pointerEvents="none" className="transition-opacity">
              {/* Optic Disc Label */}
              <line
                x1={discCenter.x}
                y1={discCenter.y + 44}
                x2={discCenter.x}
                y2={discCenter.y + 70}
                stroke="#94a3b8"
                strokeWidth="1"
                strokeDasharray="2 2"
              />
              <rect
                x={discCenter.x - 48}
                y={discCenter.y + 72}
                width="96"
                height="18"
                rx="4"
                fill="#0f172a"
                stroke="#334155"
                strokeWidth="1"
              />
              <text
                x={discCenter.x}
                y={discCenter.y + 84}
                fill="#f1f5f9"
                fontSize="9"
                fontWeight="bold"
                textAnchor="middle"
              >
                Optic Disc (CDR 0.3)
              </text>

              {/* Fovea Centralis Label */}
              <line
                x1={maculaCenter.x}
                y1={maculaCenter.y - 20}
                x2={maculaCenter.x}
                y2={maculaCenter.y - 48}
                stroke="#94a3b8"
                strokeWidth="1"
                strokeDasharray="2 2"
              />
              <rect
                x={maculaCenter.x - 52}
                y={maculaCenter.y - 68}
                width="104"
                height="18"
                rx="4"
                fill="#0f172a"
                stroke="#334155"
                strokeWidth="1"
              />
              <text
                x={maculaCenter.x}
                y={maculaCenter.y - 56}
                fill="#fef08a"
                fontSize="9"
                fontWeight="bold"
                textAnchor="middle"
              >
                Fovea Centralis (FAZ)
              </text>

              {/* Temporal Arcade Label */}
              <rect
                x={rx(isOD ? 460 : 120)}
                y="110"
                width="100"
                height="18"
                rx="4"
                fill="#0f172a"
                stroke="#334155"
                strokeWidth="1"
              />
              <text
                x={rx(isOD ? 510 : 170)}
                y="122"
                fill="#f87171"
                fontSize="8.5"
                fontWeight="bold"
                textAnchor="middle"
              >
                Sup. Temporal Arcade
              </text>
            </g>
          )}

          {/* 9. INTERACTIVE 2.5× LOUPE LENS (HIGH MAGNIFICATION INSPECTOR) */}
          {activeMagnifier && isPointerInside && (
            <g id="loupe-tool" pointerEvents="none">
              {/* Outer Loupe Rim */}
              <circle
                cx={loupePos.x}
                cy={loupePos.y}
                r="65"
                fill="none"
                stroke="#a855f7"
                strokeWidth="3.5"
                filter="drop-shadow(0 0 10px rgba(168, 85, 247, 0.7))"
              />
              {/* Reticle Crosshair */}
              <line
                x1={loupePos.x - 15}
                y1={loupePos.y}
                x2={loupePos.x - 4}
                y2={loupePos.y}
                stroke="#c084fc"
                strokeWidth="1.5"
              />
              <line
                x1={loupePos.x + 4}
                y1={loupePos.y}
                x2={loupePos.x + 15}
                y2={loupePos.y}
                stroke="#c084fc"
                strokeWidth="1.5"
              />
              <line
                x1={loupePos.x}
                y1={loupePos.y - 15}
                x2={loupePos.x}
                y2={loupePos.y - 4}
                stroke="#c084fc"
                strokeWidth="1.5"
              />
              <line
                x1={loupePos.x}
                y1={loupePos.y + 4}
                x2={loupePos.x}
                y2={loupePos.y + 15}
                stroke="#c084fc"
                strokeWidth="1.5"
              />
              <circle cx={loupePos.x} cy={loupePos.y} r="2" fill="#c084fc" />

              {/* Magnifier Badge */}
              <rect
                x={loupePos.x - 28}
                y={loupePos.y + 42}
                width="56"
                height="16"
                rx="4"
                fill="#581c87"
                stroke="#9333ea"
                strokeWidth="1"
              />
              <text
                x={loupePos.x}
                y={loupePos.y + 53}
                fill="#f3e8ff"
                fontSize="9"
                fontWeight="bold"
                textAnchor="middle"
              >
                2.5× LOUPE
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* ANATOMICAL & CLINICAL LESION INSPECTION DRAWER */}
      {selectedDetail ? (
        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-2.5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-slate-900 sm:text-base">{selectedDetail.name}</span>
                <span className="rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-medium text-amber-900">
                  {selectedDetail.vernacularHindi}
                </span>
                <span
                  className={`rounded border px-2 py-0.5 text-[10px] font-bold ${
                    selectedDetail.urgency === 'CRITICAL'
                      ? 'border-rose-300 bg-rose-50 text-rose-800'
                      : selectedDetail.urgency === 'URGENT'
                      ? 'border-orange-300 bg-orange-50 text-orange-800'
                      : selectedDetail.urgency === 'MONITOR'
                      ? 'border-sky-300 bg-sky-50 text-sky-800'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  }`}
                >
                  {selectedDetail.urgency} URGENCY
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Histological Layer:</span> {selectedDetail.layer} •{' '}
                <span className="font-semibold text-slate-800">Classification:</span> {selectedDetail.etdrsClassification}
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleSelectStructure(null)}
              className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              aria-label="Dismiss Inspection Drawer"
            >
              Close
            </button>
          </div>

          <div className="mt-2.5 grid grid-cols-1 gap-2.5 text-xs text-slate-700 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-white p-2.5">
              <span className="flex items-center gap-1.5 font-bold text-amber-800">
                <Activity className="h-3.5 w-3.5 text-amber-600" />
                Pathophysiological Mechanism
              </span>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{selectedDetail.pathophysiology}</p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-2.5">
              <span className="flex items-center gap-1.5 font-bold text-sky-800">
                <Target className="h-3.5 w-3.5 text-sky-600" />
                ETDRS Diagnostic Significance
              </span>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{selectedDetail.clinicalSignificance}</p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-2.5">
              <span className="flex items-center gap-1.5 font-bold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                AIIMS / ICMR Management Protocol
              </span>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{selectedDetail.aiimsProtocol}</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-amber-600 shrink-0" />
            <span>Click any anatomical landmark or lesion on the fundus to view ETDRS/AIIMS clinical protocols.</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => handleSelectStructure('MICROANEURYSM')}
              className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              Inspect Microaneurysm
            </button>
            <button
              type="button"
              onClick={() => handleSelectStructure('HARD_EXUDATE')}
              className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              Inspect Exudates
            </button>
          </div>
        </div>
      )}

      {/* FOOTER CLINICAL SUMMARY BAR */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-[11px] text-slate-600">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
            <span>Arterioles (A:V 2:3)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-900" />
            <span>Venules</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-yellow-400 border border-yellow-600" />
            <span>Hard Exudates (Lipid)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300 border border-slate-400" />
            <span>Cotton Wool (Infarcts)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-600 animate-pulse" />
            <span>Neovascular Fronds</span>
          </div>
        </div>

        <div className="flex items-center gap-1 text-slate-500">
          <span>AIIMS Ophthalmic Protocol • ICMR Guidelines 2024</span>
        </div>
      </div>
    </div>
  );
};

export default RetinalFundusDiagram;
