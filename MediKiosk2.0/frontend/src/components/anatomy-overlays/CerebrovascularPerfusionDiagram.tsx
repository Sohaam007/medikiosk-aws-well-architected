import React, { useState } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';
import {
  Activity,
  Clock,
  ShieldAlert,
  CheckCircle2,
  Zap,
  Layers,
  Brain,
  Crosshair,
  Stethoscope,
} from 'lucide-react';

export type VascularVesselId =
  | 'ICA_LEFT'
  | 'ICA_RIGHT'
  | 'MCA_LEFT'
  | 'MCA_RIGHT'
  | 'LENTICULOSTRIATE_LEFT'
  | 'LENTICULOSTRIATE_RIGHT'
  | 'ACA_LEFT'
  | 'ACA_RIGHT'
  | 'ACOM'
  | 'PCOM_LEFT'
  | 'PCOM_RIGHT'
  | 'PCA_LEFT'
  | 'PCA_RIGHT'
  | 'BASILAR'
  | 'VERTEBRAL_LEFT'
  | 'VERTEBRAL_RIGHT';

export type OcclusionSite = 'NORMAL' | 'LEFT_MCA' | 'RIGHT_MCA' | 'BASILAR' | 'ICA_BIFURCATION';

export type DiagramView = 'CIRCLE_OF_WILLIS' | 'PERFUSION_MAP' | 'CPSS_TRIAGE';

export interface CpssDeficits {
  facialDroop: boolean;
  armDrift: boolean;
  speechAbnormal: boolean;
}

export interface CerebrovascularPerfusionDiagramProps {
  selectedVesselId?: VascularVesselId | null;
  onSelectVessel?: (vessel: VascularVesselId) => void;
  occlusionSite?: OcclusionSite;
  onOcclusionChange?: (site: OcclusionSite) => void;
  cpssDeficits?: Partial<CpssDeficits>;
  onCpssChange?: (deficits: CpssDeficits) => void;
  lastKnownWellHours?: number;
  onLastKnownWellHoursChange?: (hours: number) => void;
  riskLevel?: 'LOW' | 'MODERATE' | 'ELEVATED' | 'CRITICAL';
  systolicBp?: number;
  diastolicBp?: number;
  bloodGlucose?: number;
  viewMode?: DiagramView;
  onViewModeChange?: (mode: DiagramView) => void;
  className?: string;
  compact?: boolean;
}

interface VesselDetail {
  id: VascularVesselId;
  name: string;
  anatomicalSegment: string;
  caliber: string;
  perfusedTerritory: string;
  strokeSyndrome: string;
  collateralSupply: string;
  normalHemodynamics: string;
  revascularizationGuideline: string;
}

const VESSEL_DATA: Record<VascularVesselId, VesselDetail> = {
  ICA_LEFT: {
    id: 'ICA_LEFT',
    name: 'Left Internal Carotid Artery (ICA)',
    anatomicalSegment: 'Supraclinoid C4-C7 Segment (Carotid Siphon Termination)',
    caliber: '4.2 - 5.0 mm diameter',
    perfusedTerritory: 'Anterior 70% of left hemisphere (MCA and ACA vascular territories).',
    strokeSyndrome:
      'Carotid T-Occlusion: Global aphasia, dense right hemiplegia, hemisensory loss, right homonymous hemianopia, amaurosis fugax via ophthalmic branch.',
    collateralSupply: 'Cross-filling via Anterior Communicating Artery (ACom) and Left Posterior Communicating Artery (PCom).',
    normalHemodynamics: 'Low-resistance laminar flow, Peak Systolic Velocity 60-100 cm/s, Pulsatility Index 0.8-1.0.',
    revascularizationGuideline:
      'AHA/ASA 2024: Emergent Endovascular Thrombectomy (EVT) candidate if Large Vessel Occlusion (LVO) present within 24h window.',
  },
  ICA_RIGHT: {
    id: 'ICA_RIGHT',
    name: 'Right Internal Carotid Artery (ICA)',
    anatomicalSegment: 'Supraclinoid C4-C7 Segment (Carotid Siphon Termination)',
    caliber: '4.2 - 5.0 mm diameter',
    perfusedTerritory: 'Anterior 70% of right hemisphere (Right MCA and ACA territories).',
    strokeSyndrome:
      'Right Carotid T-Occlusion: Profound left hemispatial neglect (anosognosia), left hemiplegia, left homonymous hemianopia, rightward conjugate gaze deviation.',
    collateralSupply: 'Retrograde ophthalmic artery collateral recruitment and cross-filling from Left ICA via ACom.',
    normalHemodynamics: 'Low-resistance laminar flow, PSV 60-100 cm/s, End Diastolic Velocity 25-40 cm/s.',
    revascularizationGuideline:
      'Emergent EVT aspiration/stent-retriever indication. IV rtPA within 4.5h if no hemorrhage or contraindications.',
  },
  MCA_LEFT: {
    id: 'MCA_LEFT',
    name: 'Left Middle Cerebral Artery (MCA) - M1 Stem',
    anatomicalSegment: 'M1 Sphenoidal Main Trunk & M2 Insular Bifurcation',
    caliber: '2.8 - 3.2 mm diameter',
    perfusedTerritory:
      'Motor and primary sensory strip (face & arm > leg), Broca motor speech area, Wernicke receptive speech area, optic radiation.',
    strokeSyndrome:
      'Dominant M1 Occlusion: Global/expressive aphasia, dense right faciobrachial hemiplegia, right hemianesthesia, right homonymous hemianopia.',
    collateralSupply: 'Leptomeningeal anastomoses from ACA and PCA pial network.',
    normalHemodynamics: 'Mean Flow Velocity 55-70 cm/s on Transcranial Doppler (TCD), Pulsatility Index 0.7-1.1.',
    revascularizationGuideline:
      'Highest class of evidence (Class I, Level A) for Mechanical Thrombectomy (EVT) up to 24h based on DEFUSE-3 and DAWN mismatch criteria.',
  },
  MCA_RIGHT: {
    id: 'MCA_RIGHT',
    name: 'Right Middle Cerebral Artery (MCA) - M1 Stem',
    anatomicalSegment: 'M1 Sphenoidal Main Trunk & M2 Cortical Divisions',
    caliber: '2.8 - 3.2 mm diameter',
    perfusedTerritory:
      'Non-dominant frontoparietal cortex, secondary somatosensory cortex, insular cortex, and parietal spatial attention network.',
    strokeSyndrome:
      'Non-dominant M1 Occlusion: Dense left hemiplegia (face & arm), severe left hemispatial neglect, visual extinction, constructional apraxia.',
    collateralSupply: 'Pial leptomeningeal collaterals from right ACA and right PCA cortical branches.',
    normalHemodynamics: 'Mean Flow Velocity 55-70 cm/s, symmetric to contralateral MCA (asymmetry > 30% indicates stenosis/occlusion).',
    revascularizationGuideline:
      'Direct aspiration thrombectomy or stent retriever (Solitaire/Trevo) under 24 hours when penumbra mismatch is documented.',
  },
  LENTICULOSTRIATE_LEFT: {
    id: 'LENTICULOSTRIATE_LEFT',
    name: 'Left Lenticulostriate Penetrating Arteries',
    anatomicalSegment: 'Lateral & Medial Anterolateral Central Perforators',
    caliber: '0.2 - 0.8 mm end-arterioles',
    perfusedTerritory: 'Posterior limb of internal capsule, putamen, globus pallidus, and head of caudate nucleus.',
    strokeSyndrome:
      'Classic Pure Motor Lacunar Stroke: Contralateral dense right hemiparesis affecting face, arm, and leg equally without cortical signs (no aphasia, intact visual fields).',
    collateralSupply: 'True anatomical end-arteries with NO collateral anastomosis; highly vulnerable to lipohyalinosis.',
    normalHemodynamics: 'Microvascular high-resistance perforator bed directly exposed to systemic pulsatile pressure.',
    revascularizationGuideline:
      'Not accessible for mechanical thrombectomy due to microscopic caliber. Managed with IV rtPA (if <4.5h), BP stabilization, and secondary prevention.',
  },
  LENTICULOSTRIATE_RIGHT: {
    id: 'LENTICULOSTRIATE_RIGHT',
    name: 'Right Lenticulostriate Penetrating Arteries',
    anatomicalSegment: 'Right Anterolateral Central Perforating Branches',
    caliber: '0.2 - 0.8 mm end-arterioles',
    perfusedTerritory: 'Right internal capsule (posterior limb) and basal ganglia motor relay pathways.',
    strokeSyndrome:
      'Pure Motor Stroke or Sensorimotor Lacune: Pure left hemiparesis without hemineglect or visual loss; dysarthria-clumsy hand syndrome variant.',
    collateralSupply: 'End-artery terminal bed; zero functional collateral salvage.',
    normalHemodynamics: 'End-arteriole high sheer stress; locus of Charcot-Bouchard microaneurysms and hypertensive lacunar cavitation.',
    revascularizationGuideline:
      'IV thrombolysis (Alteplase/Tenecteplase) within 4.5h if eligible; strict antiplatelet and blood pressure control.',
  },
  ACA_LEFT: {
    id: 'ACA_LEFT',
    name: 'Left Anterior Cerebral Artery (ACA)',
    anatomicalSegment: 'A1 Pre-communicating & A2 Pericallosal Trunk',
    caliber: '2.2 - 2.8 mm diameter',
    perfusedTerritory: 'Medial surface of left frontal and parietal lobes (motor and sensory homunculus for the right leg and foot), supplementary motor area.',
    strokeSyndrome:
      'Contralateral right lower extremity weakness and sensory deficit (leg > arm), abulia, motor apathy, transcortical motor aphasia, urinary incontinence.',
    collateralSupply: 'Cross-filling from Right ACA via Anterior Communicating Artery (ACom).',
    normalHemodynamics: 'Mean Flow Velocity 45-60 cm/s, directed forward and medial toward longitudinal fissure.',
    revascularizationGuideline:
      'EVT considered for A1 or proximal A2 occlusions with severe clinical deficit; IV thrombolysis within 4.5 hours.',
  },
  ACA_RIGHT: {
    id: 'ACA_RIGHT',
    name: 'Right Anterior Cerebral Artery (ACA)',
    anatomicalSegment: 'A1 Pre-communicating & A2 Callosomarginal Segment',
    caliber: '2.2 - 2.8 mm diameter',
    perfusedTerritory: 'Medial aspect of right cerebral hemisphere, paracentral lobule, anterior corpus callosum.',
    strokeSyndrome:
      'Contralateral left lower extremity paralysis (leg-dominant hemiparesis), akinetic mutism in bilateral involvement, gait apraxia, grasp reflex.',
    collateralSupply: 'Robust contralateral cross-flow through patent ACom.',
    normalHemodynamics: 'Mean Flow Velocity 45-60 cm/s; TCD depth 60-70 mm via transtemporal window.',
    revascularizationGuideline:
      'Standard AHA/ASA 2024 IV rtPA protocol within 4.5 hours; specialized microcatheter EVT for proximal A1 occlusions.',
  },
  ACOM: {
    id: 'ACOM',
    name: 'Anterior Communicating Artery (ACom)',
    anatomicalSegment: 'Midline Anastomotic Bridge between Bilateral A1 ACA',
    caliber: '1.2 - 1.8 mm diameter',
    perfusedTerritory: 'Vital collateral channel balancing anterior hemispheric perfusion pressure.',
    strokeSyndrome:
      'Most frequent site for saccular (berry) intracranial aneurysms (30-35%). Rupture triggers catastrophic Subarachnoid Hemorrhage (SAH) with sudden thunderclap headache.',
    collateralSupply: 'Permits complete hemisphere rescue if ipsilateral ICA is occluded.',
    normalHemodynamics: 'Bidirectional physiological shunting depending on inter-hemispheric pressure gradients.',
    revascularizationGuideline:
      'Endovascular coiling or surgical clipping for aneurysm rupture; protect flow during anterior circulation thrombectomy.',
  },
  PCOM_LEFT: {
    id: 'PCOM_LEFT',
    name: 'Left Posterior Communicating Artery (PCom)',
    anatomicalSegment: 'Carotid-Vertebrobasilar Anastomotic Collateral',
    caliber: '1.2 - 1.6 mm diameter',
    perfusedTerritory: 'Anastomotic bridge between Left ICA supraclinoid segment and Left PCA P1/P2 junction.',
    strokeSyndrome:
      'PCom Aneurysm can compress Cranial Nerve III (Oculomotor Nerve) causing ipsilateral ptosis, mydriasis (blown pupil), and "down-and-out" ophthalmoplegia.',
    collateralSupply: 'Channels basilar blood to anterior circulation or vice versa in fetal PCA variants.',
    normalHemodynamics: 'Flow direction depends on anterior vs posterior pressure differentials.',
    revascularizationGuideline:
      'Critical collateral pathway to preserve during carotid stenting and skull base neurovascular procedures.',
  },
  PCOM_RIGHT: {
    id: 'PCOM_RIGHT',
    name: 'Right Posterior Communicating Artery (PCom)',
    anatomicalSegment: 'Carotid-Vertebrobasilar Anastomotic Collateral',
    caliber: '1.2 - 1.6 mm diameter',
    perfusedTerritory: 'Connects Right ICA to Right PCA; crucial backup during internal carotid stenosis.',
    strokeSyndrome:
      'Oculomotor nerve palsy with uncal herniation or expanding aneurysm; vital conduit preventing watershed ischemia.',
    collateralSupply: 'Connects carotid and vertebrobasilar arterial trees bilaterally.',
    normalHemodynamics: 'Flow increases 300% when ipsilateral carotid artery is stenosed.',
    revascularizationGuideline:
      'Vascular anatomy assessed on CTA/MRA to verify Circle of Willis completeness before intervention.',
  },
  PCA_LEFT: {
    id: 'PCA_LEFT',
    name: 'Left Posterior Cerebral Artery (PCA)',
    anatomicalSegment: 'P1 Pre-communicating & P2 Ambient/Quadrigeminal Segment',
    caliber: '2.2 - 2.7 mm diameter',
    perfusedTerritory: 'Left occipital visual cortex (striate area 17), medial temporal lobe, splenium of corpus callosum, thalamus.',
    strokeSyndrome:
      'Right Homonymous Hemianopia with macular sparing; Alexia without agraphia (involvement of splenium and left visual cortex); Dejerine-Roussy thalamic pain.',
    collateralSupply: 'Retrograde leptomeningeal anastomoses from Left MCA posterior branches.',
    normalHemodynamics: 'Mean Flow Velocity 35-45 cm/s, low-resistance posterior circulation pattern.',
    revascularizationGuideline:
      'EVT considered for proximal P1 occlusions with severe visual/cognitive deficit within 24h window; IV rtPA within 4.5h.',
  },
  PCA_RIGHT: {
    id: 'PCA_RIGHT',
    name: 'Right Posterior Cerebral Artery (PCA)',
    anatomicalSegment: 'P1 Pre-communicating & P2 Cortical Calcarine Branches',
    caliber: '2.2 - 2.7 mm diameter',
    perfusedTerritory: 'Right primary visual cortex, inferomedial temporal lobe, right posterior thalamus.',
    strokeSyndrome:
      'Left Homonymous Hemianopia, visual agnosia, prosopagnosia (inability to recognize familiar faces), environmental disorientation.',
    collateralSupply: 'PCom cross-flow from Right ICA and cortical MCA collaterals.',
    normalHemodynamics: 'Mean Flow Velocity 35-45 cm/s, identified at 60-70 mm depth via transtemporal ultrasound.',
    revascularizationGuideline:
      'AHA/ASA 2024 IV rtPA within 4.5 hours; catheter EVT for selected disabling deficits.',
  },
  BASILAR: {
    id: 'BASILAR',
    name: 'Basilar Artery (Vertebrobasilar Conduit)',
    anatomicalSegment: 'Midline Clival Trunk from Vertebral Confluence to PCA Bifurcation',
    caliber: '3.0 - 3.8 mm diameter',
    perfusedTerritory: 'Brainstem (pons, midbrain), corticospinal tracts, cerebellar hemispheres via AICA and SCA, thalamus.',
    strokeSyndrome:
      'Basilar Artery Thrombosis (BAT): Locked-in Syndrome (complete quadriplegia and aphonia with preserved vertical eye gaze), coma, bilateral decerebrate posturing. >80% mortality if untreated.',
    collateralSupply: 'Retrograde flow through bilateral PCom arteries from anterior circulation if patent.',
    normalHemodynamics: 'Mean Flow Velocity 40-55 cm/s, continuous forward cranial flow through clival bed.',
    revascularizationGuideline:
      'EMERGENCY EVT INDICATION UP TO 24 HOURS (ATTENTION & BAOCHE trials prove profound mortality reduction and functional independence).',
  },
  VERTEBRAL_LEFT: {
    id: 'VERTEBRAL_LEFT',
    name: 'Left Vertebral Artery (V4 Intracranial Segment)',
    anatomicalSegment: 'V4 Intracranial Segment Piercing Dura at Foramen Magnum',
    caliber: '2.6 - 3.5 mm diameter',
    perfusedTerritory: 'Lateral medulla oblongata, posterior inferior cerebellum via PICA, anterior spinal artery.',
    strokeSyndrome:
      'Lateral Medullary (Wallenberg) Syndrome via PICA branch occlusion: Vertigo, ataxia, nystagmus, ipsilateral Horner syndrome, loss of pain/temp on ipsilateral face and contralateral body, dysphagia.',
    collateralSupply: 'Opposite Vertebral Artery and ascending cervical arterial collaterals.',
    normalHemodynamics: 'Mean Flow Velocity 35-45 cm/s, evaluated suboccipitally via foramen magnum window.',
    revascularizationGuideline:
      'Subclavian steal syndrome assessment; IV rtPA within 4.5h; EVT for intracranial V4 occlusions extending to basilar origin.',
  },
  VERTEBRAL_RIGHT: {
    id: 'VERTEBRAL_RIGHT',
    name: 'Right Vertebral Artery (V4 Intracranial Segment)',
    anatomicalSegment: 'V4 Intracranial Segment Merging into Basilar Artery',
    caliber: '2.6 - 3.5 mm diameter',
    perfusedTerritory: 'Right dorsolateral medulla, inferior cerebellar vermis, choroid plexus of 4th ventricle.',
    strokeSyndrome:
      'Wallenberg syndrome, cerebellar ataxia, intractable vertigo, singultus (hiccups), ipsilateral facial numbness.',
    collateralSupply: 'Joined at clivus with Left Vertebral to form single Basilar Artery.',
    normalHemodynamics: 'PSV 40-70 cm/s; diameter asymmetry is common (hypoplastic in up to 15% of patients).',
    revascularizationGuideline:
      'IV thrombolysis within 4.5 hours; endovascular stent reconstruction for refractory vertebrobasilar insufficiency.',
  },
};

export const CerebrovascularPerfusionDiagram: React.FC<CerebrovascularPerfusionDiagramProps> = ({
  selectedVesselId,
  onSelectVessel,
  occlusionSite = 'LEFT_MCA',
  onOcclusionChange,
  cpssDeficits,
  onCpssChange,
  lastKnownWellHours = 2.5,
  onLastKnownWellHoursChange,
  riskLevel = 'CRITICAL',
  systolicBp = 168,
  diastolicBp = 96,
  bloodGlucose = 118,
  viewMode = 'CIRCLE_OF_WILLIS',
  onViewModeChange,
  className = '',
  compact: _compact = false,
}) => {
  const [internalView, setInternalView] = useState<DiagramView>(viewMode);
  const [internalSelected, setInternalSelected] = useState<VascularVesselId>(selectedVesselId ?? 'MCA_LEFT');
  const [internalOcclusion, setInternalOcclusion] = useState<OcclusionSite>(occlusionSite);
  const [internalLkwHours, setInternalLkwHours] = useState<number>(lastKnownWellHours);
  const [internalCpss, setInternalCpss] = useState<CpssDeficits>({
    facialDroop: cpssDeficits?.facialDroop ?? true,
    armDrift: cpssDeficits?.armDrift ?? true,
    speechAbnormal: cpssDeficits?.speechAbnormal ?? false,
  });

  const activeView = onViewModeChange ? viewMode : internalView;
  const activeSelected = selectedVesselId !== undefined ? selectedVesselId : internalSelected;
  const activeOcclusion = onOcclusionChange ? occlusionSite : internalOcclusion;
  const activeLkwHours = onLastKnownWellHoursChange ? lastKnownWellHours : internalLkwHours;
  const activeCpss = {
    facialDroop: cpssDeficits?.facialDroop !== undefined ? cpssDeficits.facialDroop : internalCpss.facialDroop,
    armDrift: cpssDeficits?.armDrift !== undefined ? cpssDeficits.armDrift : internalCpss.armDrift,
    speechAbnormal:
      cpssDeficits?.speechAbnormal !== undefined ? cpssDeficits.speechAbnormal : internalCpss.speechAbnormal,
  };

  const prefersReducedMotion = usePrefersReducedMotion();

  const handleSelectVessel = (id: VascularVesselId) => {
    setInternalSelected(id);
    onSelectVessel?.(id);
  };

  const handleOcclusionChange = (site: OcclusionSite) => {
    setInternalOcclusion(site);
    onOcclusionChange?.(site);
    if (site === 'LEFT_MCA') {
      handleSelectVessel('MCA_LEFT');
    } else if (site === 'RIGHT_MCA') {
      handleSelectVessel('MCA_RIGHT');
    } else if (site === 'BASILAR') {
      handleSelectVessel('BASILAR');
    } else if (site === 'ICA_BIFURCATION') {
      handleSelectVessel('ICA_LEFT');
    }
  };

  const handleCpssToggle = (key: keyof CpssDeficits) => {
    const updated = {
      ...activeCpss,
      [key]: !activeCpss[key],
    };
    setInternalCpss(updated);
    onCpssChange?.(updated);
  };

  const handleHoursChange = (hours: number) => {
    setInternalLkwHours(hours);
    onLastKnownWellHoursChange?.(hours);
  };

  const cpssScore =
    (activeCpss.facialDroop ? 1 : 0) + (activeCpss.armDrift ? 1 : 0) + (activeCpss.speechAbnormal ? 1 : 0);

  // AHA/ASA 2024 Prehospital Stroke Probability:
  // 1 deficit -> ~72% probability of acute stroke
  // 2-3 deficits -> >85% probability of acute stroke (Clinical Veto Active)
  const isStrokeVetoActive = cpssScore >= 1 || activeOcclusion !== 'NORMAL';
  const strokeProbabilityPct = cpssScore === 0 ? 12 : cpssScore === 1 ? 72 : cpssScore === 2 ? 86 : 94;

  // Thrombolysis & Thrombectomy Eligibility Windows
  const isRtPaWindowOpen = activeLkwHours <= 4.5;
  const isEvtWindowOpen = activeLkwHours <= 24.0;

  // Perfusion Core & Penumbra Mismatch Simulation
  const perfusionMetrics = (() => {
    switch (activeOcclusion) {
      case 'LEFT_MCA':
        return {
          coreVolumeMl: 22,
          penumbraVolumeMl: 86,
          mismatchRatio: 3.9,
          salvageableBrainMl: 86,
          cbfIschemiaScore: 'Critical Hypoperfusion (CBF < 30%)',
          targetVessel: 'Left M1 MCA',
          lvoCandidate: true,
        };
      case 'RIGHT_MCA':
        return {
          coreVolumeMl: 19,
          penumbraVolumeMl: 82,
          mismatchRatio: 4.3,
          salvageableBrainMl: 82,
          cbfIschemiaScore: 'Critical Hypoperfusion (CBF < 30%)',
          targetVessel: 'Right M1 MCA',
          lvoCandidate: true,
        };
      case 'BASILAR':
        return {
          coreVolumeMl: 14,
          penumbraVolumeMl: 64,
          mismatchRatio: 4.6,
          salvageableBrainMl: 64,
          cbfIschemiaScore: 'Vertebrobasilar Brainstem Ischemia',
          targetVessel: 'Basilar Artery Trunk',
          lvoCandidate: true,
        };
      case 'ICA_BIFURCATION':
        return {
          coreVolumeMl: 46,
          penumbraVolumeMl: 138,
          mismatchRatio: 3.0,
          salvageableBrainMl: 138,
          cbfIschemiaScore: 'Massive Carotid-T Occlusion',
          targetVessel: 'Supraclinoid ICA Bifurcation',
          lvoCandidate: true,
        };
      case 'NORMAL':
      default:
        return {
          coreVolumeMl: 0,
          penumbraVolumeMl: 0,
          mismatchRatio: 1.0,
          salvageableBrainMl: 0,
          cbfIschemiaScore: 'Homogeneous Baseline Perfusion (CBF > 50 mL/100g/min)',
          targetVessel: 'None (Patent Circle of Willis)',
          lvoCandidate: false,
        };
    }
  })();

  const selectedVessel = (activeSelected && VESSEL_DATA[activeSelected]) || VESSEL_DATA.MCA_LEFT;

  const isVesselOccluded = (id: VascularVesselId) => {
    if (activeOcclusion === 'NORMAL') return false;
    if (activeOcclusion === 'LEFT_MCA') {
      return id === 'MCA_LEFT' || id === 'LENTICULOSTRIATE_LEFT';
    }
    if (activeOcclusion === 'RIGHT_MCA') {
      return id === 'MCA_RIGHT' || id === 'LENTICULOSTRIATE_RIGHT';
    }
    if (activeOcclusion === 'BASILAR') {
      return id === 'BASILAR' || id === 'PCA_LEFT' || id === 'PCA_RIGHT';
    }
    if (activeOcclusion === 'ICA_BIFURCATION') {
      return id === 'ICA_LEFT' || id === 'MCA_LEFT' || id === 'ACA_LEFT' || id === 'LENTICULOSTRIATE_LEFT';
    }
    return false;
  };

  return (
    <div
      className={`relative flex flex-col rounded-2xl border border-zinc-200 bg-white p-4 text-zinc-950 shadow-sm ${className}`}
      role="region"
      aria-label="Cerebrovascular Perfusion & Stroke Protocol Interactive Diagram"
    >
      {/* Dynamic Keyframes Injections */}
      <style>{`
        @keyframes arterialPulseWave {
          0% { stroke-dashoffset: 48; opacity: 0.65; }
          50% { opacity: 1; filter: drop-shadow(0 0 5px #ef4444); }
          100% { stroke-dashoffset: -48; opacity: 0.65; }
        }
        .arterial-pulse-motion {
          stroke-dasharray: 8 12;
          animation: arterialPulseWave 1.4s linear infinite;
        }
        @keyframes clotWarningFlash {
          0%, 100% { transform: scale(1); opacity: 0.9; filter: drop-shadow(0 0 4px #dc2626); }
          50% { transform: scale(1.18); opacity: 1; filter: drop-shadow(0 0 10px #ef4444); }
        }
        .thrombus-pulse-alert {
          animation: clotWarningFlash 1.6s ease-in-out infinite;
          transform-box: fill-box;
          transform-origin: center;
        }
        @keyframes penumbraAura {
          0%, 100% { opacity: 0.48; }
          50% { opacity: 0.85; filter: drop-shadow(0 0 8px #f59e0b); }
        }
        .penumbra-pulsing-aura {
          animation: penumbraAura 2.2s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .arterial-pulse-motion,
          .thrombus-pulse-alert,
          .penumbra-pulsing-aura {
            animation: none !important;
            stroke-dashoffset: 0 !important;
          }
        }
      `}</style>

      {/* Header Bar */}
      <div className="mb-3.5 flex flex-col gap-3 border-b border-zinc-200 pb-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-950 text-white shadow-xs">
              <Brain className="h-5 w-5 text-rose-400" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold tracking-tight text-zinc-950">
                  Cerebrovascular Perfusion &amp; Stroke Protocol
                </h3>
                <span
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                    riskLevel === 'CRITICAL' || isStrokeVetoActive
                      ? 'border-rose-300 bg-rose-50 text-rose-800'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  }`}
                >
                  {isStrokeVetoActive ? (
                    <>
                      <ShieldAlert className="inline h-3 w-3 mr-1" />
                      EMERGENCY VETO ACTIVE
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="inline h-3 w-3 mr-1" />
                      CIRCULATION INTACT
                    </>
                  )}
                </span>
                <span
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                    cpssScore > 0
                      ? 'border-amber-300 bg-amber-50 text-amber-900'
                      : 'border-zinc-200 bg-zinc-100 text-zinc-800'
                  }`}
                >
                  CPSS {cpssScore}/3 Deficits ({strokeProbabilityPct}% Prob)
                </span>
              </div>
              <p className="text-[11px] text-zinc-600 mt-0.5">
                AHA/ASA 2024 Guidelines · Circle of Willis Arterial Tree · CT Perfusion Mismatch · Cincinnati Scale
              </p>
            </div>
          </div>

          {/* View Switcher Tabs */}
          <div
            role="tablist"
            aria-label="Cerebrovascular views"
            className="flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-100 p-1"
          >
            <button
              role="tab"
              aria-selected={activeView === 'CIRCLE_OF_WILLIS'}
              type="button"
              onClick={() => {
                setInternalView('CIRCLE_OF_WILLIS');
                onViewModeChange?.('CIRCLE_OF_WILLIS');
              }}
              className={`flex min-h-[42px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-all cursor-pointer ${
                activeView === 'CIRCLE_OF_WILLIS'
                  ? 'bg-zinc-950 text-white shadow-xs'
                  : 'text-zinc-700 hover:bg-white hover:text-zinc-950'
              }`}
              aria-label="Switch to Arterial Circle of Willis Anatomy"
            >
              <Activity className="h-3.5 w-3.5 shrink-0" />
              <span>Circle of Willis</span>
            </button>

            <button
              role="tab"
              aria-selected={activeView === 'PERFUSION_MAP'}
              type="button"
              onClick={() => {
                setInternalView('PERFUSION_MAP');
                onViewModeChange?.('PERFUSION_MAP');
              }}
              className={`flex min-h-[42px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-all cursor-pointer ${
                activeView === 'PERFUSION_MAP'
                  ? 'bg-zinc-950 text-white shadow-xs'
                  : 'text-zinc-700 hover:bg-white hover:text-zinc-950'
              }`}
              aria-label="Switch to Brain Perfusion Core versus Penumbra Overlays"
            >
              <Layers className="h-3.5 w-3.5 shrink-0" />
              <span>Perfusion Mismatch</span>
            </button>

            <button
              role="tab"
              aria-selected={activeView === 'CPSS_TRIAGE'}
              type="button"
              onClick={() => {
                setInternalView('CPSS_TRIAGE');
                onViewModeChange?.('CPSS_TRIAGE');
              }}
              className={`flex min-h-[42px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-all cursor-pointer ${
                activeView === 'CPSS_TRIAGE'
                  ? 'bg-zinc-950 text-white shadow-xs'
                  : 'text-zinc-700 hover:bg-white hover:text-zinc-950'
              }`}
              aria-label="Switch to Cincinnati Prehospital Stroke Scale Bedside Examination"
            >
              <Stethoscope className="h-3.5 w-3.5 shrink-0" />
              <span>Cincinnati Scale (CPSS)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Emergency Stroke Protocol Banner (When Active) */}
      {isStrokeVetoActive && (
        <div
          role="alert"
          className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-950"
        >
          <div className="flex items-start sm:items-center gap-2.5">
            <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0 mt-0.5 sm:mt-0" />
            <div className="leading-relaxed">
              <span className="font-extrabold text-rose-950 uppercase tracking-wide">
                Acute Code Stroke Protocol Triggered:
              </span>{' '}
              {cpssScore >= 1
                ? `CPSS Score ${cpssScore}/3 with acute neurological deficit. ${strokeProbabilityPct}% prehospital stroke probability.`
                : `Active arterial occlusion detected (${perfusionMetrics.targetVessel}).`}{' '}
              <span className="text-rose-800 font-semibold">
                Direct route to Comprehensive Stroke Center (CSC) / Cath Lab.
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-white px-2.5 py-1 font-mono text-[11px] font-bold text-rose-900 border border-rose-200">
              SBP {systolicBp}/{diastolicBp} mmHg
            </span>
            <span className="rounded-md bg-white px-2.5 py-1 font-mono text-[11px] font-bold text-rose-900 border border-rose-200">
              Glucose {bloodGlucose} mg/dL
            </span>
          </div>
        </div>
      )}

      {/* Golden Time Window Interactive Banner */}
      <div className="mb-3.5 rounded-xl border border-zinc-200 bg-zinc-50/90 p-3.5 text-xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-zinc-950">
            <Clock className="h-4 w-4 text-zinc-800" />
            <span>Time from Last Known Well (LKW):</span>
            <span className="rounded-md bg-zinc-950 px-2 py-0.5 font-mono text-white font-bold text-xs">
              {activeLkwHours.toFixed(1)} hrs
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider">Quick Presets:</span>
            {[1.5, 3.5, 7.0, 16.0, 26.0].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleHoursChange(preset)}
                className={`min-h-[34px] rounded-lg px-2.5 text-[11px] font-semibold transition-all cursor-pointer border ${
                  Math.abs(activeLkwHours - preset) < 0.25
                    ? 'bg-zinc-950 border-zinc-950 text-white shadow-2xs'
                    : 'border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-100'
                }`}
                aria-label={`Set last known well time to ${preset} hours`}
              >
                {preset}h
              </button>
            ))}
          </div>
        </div>

        {/* Non-truncating Time Window Track + LKW Needle */}
        <div className="relative pt-1 pb-1">
          <div className="relative h-3.5 w-full overflow-hidden rounded-full bg-zinc-200 border border-zinc-300 flex">
            <div
              style={{ width: `${(4.5 / 28) * 100}%` }}
              className="h-full bg-emerald-500 border-r border-white"
              title="Golden 4.5-Hour IV rtPA Window"
            />
            <div
              style={{ width: `${((24.0 - 4.5) / 28) * 100}%` }}
              className="h-full bg-amber-400 border-r border-white"
              title="Extended 24-Hour EVT Mechanical Thrombectomy Window"
            />
            <div
              style={{ width: `${((28 - 24.0) / 28) * 100}%` }}
              className="h-full bg-zinc-400"
              title="Subacute > 24h"
            />
          </div>
          {/* Needle Marker */}
          <div
            className="absolute top-0 bottom-0 w-2.5 -ml-1.25 rounded-sm bg-zinc-950 shadow-md ring-2 ring-white transition-all duration-150"
            style={{ left: `${Math.min(99, Math.max(1, (activeLkwHours / 28) * 100))}%` }}
            aria-hidden="true"
          />
        </div>

        {/* Smooth LKW Range Slider */}
        <input
          type="range"
          min={0.5}
          max={28.0}
          step={0.5}
          value={activeLkwHours}
          onChange={(e) => handleHoursChange(parseFloat(e.target.value))}
          className="w-full h-1.5 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-zinc-950"
          aria-label="Adjust time from last known well in hours"
        />

        {/* Crisp Legend Labels (No truncation) */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-zinc-600">
          <span className="text-emerald-800 font-bold">0–4.5h: IV rtPA Golden Window</span>
          <span className="text-amber-800 font-bold">4.5–24h: EVT Window (DAWN / DEFUSE-3)</span>
          <span className="text-zinc-600 font-semibold">&gt;24h: Late Presentation</span>
        </div>

        {/* Actionable Time-Triage Status */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-zinc-200 text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-md px-2.5 py-0.5 font-bold border ${
                isRtPaWindowOpen
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : 'bg-white text-zinc-500 border-zinc-200'
              }`}
            >
              IV rtPA: {isRtPaWindowOpen ? 'ELIGIBLE (≤ 4.5h)' : 'CLOSED (> 4.5h)'}
            </span>
            <span
              className={`rounded-md px-2.5 py-0.5 font-bold border ${
                isEvtWindowOpen
                  ? 'bg-amber-50 text-amber-900 border-amber-300'
                  : 'bg-white text-zinc-500 border-zinc-200'
              }`}
            >
              EVT Thrombectomy: {isEvtWindowOpen ? 'ELIGIBLE (≤ 24h Mismatch)' : 'WINDOW CLOSED (> 24h)'}
            </span>
          </div>
          <span className="text-zinc-500 font-mono text-[10px]">
            DTN Target &lt; 60m · DTP Target &lt; 90m
          </span>
        </div>
      </div>

      {/* Main Interactive Stage Grid */}
      <div className="grid grid-cols-1 gap-4">
        {/* Top: Visual Anatomical / Perfusion Canvas */}
        <div className="flex flex-col rounded-xl border border-zinc-200 bg-zinc-50/70 p-3">
          {/* Canvas Subheader / Mode Specific Controls */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-2.5">
            <span className="text-xs font-bold text-zinc-950">
              {activeView === 'CIRCLE_OF_WILLIS' && 'Arterial Circle of Willis Topology'}
              {activeView === 'PERFUSION_MAP' && 'CT Perfusion: Core vs Salvageable Penumbra'}
              {activeView === 'CPSS_TRIAGE' && 'Cincinnati Prehospital Stroke Assessment'}
            </span>

            {/* Occlusion Site Selector */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] text-zinc-600 font-bold uppercase tracking-wider mr-0.5">Occlusion:</span>
              {(['NORMAL', 'LEFT_MCA', 'RIGHT_MCA', 'BASILAR', 'ICA_BIFURCATION'] as OcclusionSite[]).map((site) => {
                const isSelected = activeOcclusion === site;
                return (
                  <button
                    key={site}
                    type="button"
                    onClick={() => handleOcclusionChange(site)}
                    className={`min-h-[36px] rounded-lg px-2.5 text-[11px] font-semibold transition-all cursor-pointer border ${
                      isSelected
                        ? site === 'NORMAL'
                          ? 'bg-zinc-950 border-zinc-950 text-white shadow-2xs'
                          : 'bg-rose-600 border-rose-700 text-white shadow-2xs'
                        : 'border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-100'
                    }`}
                    aria-label={`Select occlusion site: ${site}`}
                  >
                    {site === 'NORMAL' && 'Normal (Patent)'}
                    {site === 'LEFT_MCA' && 'Left MCA M1'}
                    {site === 'RIGHT_MCA' && 'Right MCA M1'}
                    {site === 'BASILAR' && 'Basilar Trunk'}
                    {site === 'ICA_BIFURCATION' && 'ICA Carotid-T'}
                  </button>
                );
              })}
            </div>
          </div>

          {/* VIEW 1: ARTERIAL CIRCLE OF WILLIS SVG */}
          {activeView === 'CIRCLE_OF_WILLIS' && (
            <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-xl border border-zinc-800 bg-[#09090b] p-3">
              <svg
                viewBox="0 0 760 580"
                className="h-auto w-full max-w-[660px] select-none"
                aria-label="Circle of Willis Anatomical Arterial Tree"
              >
                <defs>
                  <linearGradient id="arterialRedGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#f87171" />
                    <stop offset="50%" stopColor="#ef4444" />
                    <stop offset="100%" stopColor="#b91c1c" />
                  </linearGradient>

                  <linearGradient id="ischemicBlueGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#71717a" />
                    <stop offset="100%" stopColor="#3f3f46" />
                  </linearGradient>

                  <filter id="vesselCyanGlow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="0" stdDeviation="5" floodColor="#38bdf8" />
                  </filter>

                  <radialGradient id="clotCrimsonRadial" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#ef4444" />
                    <stop offset="60%" stopColor="#991b1b" />
                    <stop offset="100%" stopColor="#450a0a" />
                  </radialGradient>
                </defs>

                {/* Subtle Brain Parenchyma Axial Outline Silhouette */}
                <g opacity="0.45">
                  <path
                    d="M 380 46
                       C 470 46, 560 76, 620 136
                       C 680 196, 705 274, 685 352
                       C 665 422, 616 480, 528 518
                       C 460 546, 420 538, 380 538
                       C 340 538, 300 546, 232 518
                       C 144 480, 95 422, 75 352
                       C 55 274, 80 196, 140 136
                       C 200 76, 290 46, 380 46 Z"
                    fill="#18181b"
                    stroke="#3f3f46"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />
                  <line x1="380" y1="50" x2="380" y2="534" stroke="#27272a" strokeWidth="1.5" strokeDasharray="3 3" />
                  <path d="M 380 205 Q 480 180 620 170" fill="none" stroke="#27272a" strokeWidth="1.5" />
                  <path d="M 380 205 Q 280 180 140 170" fill="none" stroke="#27272a" strokeWidth="1.5" />
                </g>

                {/* ============================================================== */}
                {/* POSTERIOR CIRCULATION (VERTEBROBASILAR SYSTEM) */}
                {/* ============================================================== */}

                {/* Left Vertebral Artery */}
                <g
                  onClick={() => handleSelectVessel('VERTEBRAL_LEFT')}
                  className="cursor-pointer transition-all"
                  role="button"
                  tabIndex={0}
                  aria-label="Left Vertebral Artery"
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelectVessel('VERTEBRAL_LEFT')}
                >
                  <path
                    d="M 425 515 C 420 475, 400 445, 380 415"
                    fill="none"
                    stroke={isVesselOccluded('VERTEBRAL_LEFT') ? 'url(#ischemicBlueGrad)' : 'url(#arterialRedGrad)'}
                    strokeWidth="6"
                    strokeLinecap="round"
                    filter={activeSelected === 'VERTEBRAL_LEFT' ? 'url(#vesselCyanGlow)' : undefined}
                  />
                  <path
                    d="M 425 515 C 420 475, 400 445, 380 415"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2"
                    className={!prefersReducedMotion ? 'arterial-pulse-motion' : undefined}
                    opacity="0.4"
                  />
                </g>

                {/* Right Vertebral Artery */}
                <g
                  onClick={() => handleSelectVessel('VERTEBRAL_RIGHT')}
                  className="cursor-pointer transition-all"
                  role="button"
                  tabIndex={0}
                  aria-label="Right Vertebral Artery"
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelectVessel('VERTEBRAL_RIGHT')}
                >
                  <path
                    d="M 335 515 C 340 475, 360 445, 380 415"
                    fill="none"
                    stroke={isVesselOccluded('VERTEBRAL_RIGHT') ? 'url(#ischemicBlueGrad)' : 'url(#arterialRedGrad)'}
                    strokeWidth="6"
                    strokeLinecap="round"
                    filter={activeSelected === 'VERTEBRAL_RIGHT' ? 'url(#vesselCyanGlow)' : undefined}
                  />
                  <path
                    d="M 335 515 C 340 475, 360 445, 380 415"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2"
                    className={!prefersReducedMotion ? 'arterial-pulse-motion' : undefined}
                    opacity="0.4"
                  />
                </g>

                {/* Basilar Artery Trunk */}
                <g
                  onClick={() => handleSelectVessel('BASILAR')}
                  className="cursor-pointer transition-all"
                  role="button"
                  tabIndex={0}
                  aria-label="Basilar Artery Trunk"
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelectVessel('BASILAR')}
                >
                  <path
                    d="M 380 415 L 380 300"
                    fill="none"
                    stroke={isVesselOccluded('BASILAR') ? 'url(#ischemicBlueGrad)' : 'url(#arterialRedGrad)'}
                    strokeWidth="8"
                    strokeLinecap="round"
                    filter={activeSelected === 'BASILAR' ? 'url(#vesselCyanGlow)' : undefined}
                  />
                  <path
                    d="M 380 415 L 380 300"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2.5"
                    className={!prefersReducedMotion ? 'arterial-pulse-motion' : undefined}
                    opacity="0.5"
                  />

                  {/* Transverse Pontine Perforators */}
                  {[-18, -10, 0, 10, 18].map((offset, i) => (
                    <g key={i} opacity="0.6">
                      <line x1="380" y1={360 + offset * 3} x2="355" y2={360 + offset * 3 - 3} stroke="#ef4444" strokeWidth="1.5" />
                      <line x1="380" y1={360 + offset * 3} x2="405" y2={360 + offset * 3 - 3} stroke="#ef4444" strokeWidth="1.5" />
                    </g>
                  ))}
                </g>

                {/* Left Posterior Cerebral Artery (PCA P1 & P2) */}
                <g
                  onClick={() => handleSelectVessel('PCA_LEFT')}
                  className="cursor-pointer transition-all"
                  role="button"
                  tabIndex={0}
                  aria-label="Left Posterior Cerebral Artery"
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelectVessel('PCA_LEFT')}
                >
                  <path
                    d="M 380 300 C 420 300, 445 290, 465 290 C 510 290, 560 315, 620 360"
                    fill="none"
                    stroke={isVesselOccluded('PCA_LEFT') ? 'url(#ischemicBlueGrad)' : 'url(#arterialRedGrad)'}
                    strokeWidth="5"
                    strokeLinecap="round"
                    filter={activeSelected === 'PCA_LEFT' ? 'url(#vesselCyanGlow)' : undefined}
                  />
                  <path
                    d="M 380 300 C 420 300, 445 290, 465 290 C 510 290, 560 315, 620 360"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                    className={!prefersReducedMotion ? 'arterial-pulse-motion' : undefined}
                    opacity="0.4"
                  />
                </g>

                {/* Right Posterior Cerebral Artery (PCA P1 & P2) */}
                <g
                  onClick={() => handleSelectVessel('PCA_RIGHT')}
                  className="cursor-pointer transition-all"
                  role="button"
                  tabIndex={0}
                  aria-label="Right Posterior Cerebral Artery"
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelectVessel('PCA_RIGHT')}
                >
                  <path
                    d="M 380 300 C 340 300, 315 290, 295 290 C 250 290, 200 315, 140 360"
                    fill="none"
                    stroke={isVesselOccluded('PCA_RIGHT') ? 'url(#ischemicBlueGrad)' : 'url(#arterialRedGrad)'}
                    strokeWidth="5"
                    strokeLinecap="round"
                    filter={activeSelected === 'PCA_RIGHT' ? 'url(#vesselCyanGlow)' : undefined}
                  />
                  <path
                    d="M 380 300 C 340 300, 315 290, 295 290 C 250 290, 200 315, 140 360"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                    className={!prefersReducedMotion ? 'arterial-pulse-motion' : undefined}
                    opacity="0.4"
                  />
                </g>

                {/* ============================================================== */}
                {/* ANTERIOR CIRCULATION & COMMUNICATING ARTERIES */}
                {/* ============================================================== */}

                {/* Left Posterior Communicating Artery (PCom) */}
                <g
                  onClick={() => handleSelectVessel('PCOM_LEFT')}
                  className="cursor-pointer transition-all"
                  role="button"
                  tabIndex={0}
                  aria-label="Left Posterior Communicating Artery"
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelectVessel('PCOM_LEFT')}
                >
                  <path
                    d="M 465 290 C 475 260, 475 235, 470 205"
                    fill="none"
                    stroke={isVesselOccluded('PCOM_LEFT') ? 'url(#ischemicBlueGrad)' : 'url(#arterialRedGrad)'}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    filter={activeSelected === 'PCOM_LEFT' ? 'url(#vesselCyanGlow)' : undefined}
                  />
                </g>

                {/* Right Posterior Communicating Artery (PCom) */}
                <g
                  onClick={() => handleSelectVessel('PCOM_RIGHT')}
                  className="cursor-pointer transition-all"
                  role="button"
                  tabIndex={0}
                  aria-label="Right Posterior Communicating Artery"
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelectVessel('PCOM_RIGHT')}
                >
                  <path
                    d="M 295 290 C 285 260, 285 235, 290 205"
                    fill="none"
                    stroke={isVesselOccluded('PCOM_RIGHT') ? 'url(#ischemicBlueGrad)' : 'url(#arterialRedGrad)'}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    filter={activeSelected === 'PCOM_RIGHT' ? 'url(#vesselCyanGlow)' : undefined}
                  />
                </g>

                {/* Left Internal Carotid Artery (ICA Supraclinoid) */}
                <g
                  onClick={() => handleSelectVessel('ICA_LEFT')}
                  className="cursor-pointer transition-all"
                  role="button"
                  tabIndex={0}
                  aria-label="Left Internal Carotid Artery"
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelectVessel('ICA_LEFT')}
                >
                  <path
                    d="M 490 260 C 485 230, 480 215, 470 205"
                    fill="none"
                    stroke={isVesselOccluded('ICA_LEFT') ? 'url(#ischemicBlueGrad)' : 'url(#arterialRedGrad)'}
                    strokeWidth="8"
                    strokeLinecap="round"
                    filter={activeSelected === 'ICA_LEFT' ? 'url(#vesselCyanGlow)' : undefined}
                  />
                  <circle cx="490" cy="260" r="6" fill="#b91c1c" stroke="#fca5a5" strokeWidth="1.5" />
                </g>

                {/* Right Internal Carotid Artery (ICA Supraclinoid) */}
                <g
                  onClick={() => handleSelectVessel('ICA_RIGHT')}
                  className="cursor-pointer transition-all"
                  role="button"
                  tabIndex={0}
                  aria-label="Right Internal Carotid Artery"
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelectVessel('ICA_RIGHT')}
                >
                  <path
                    d="M 270 260 C 275 230, 280 215, 290 205"
                    fill="none"
                    stroke={isVesselOccluded('ICA_RIGHT') ? 'url(#ischemicBlueGrad)' : 'url(#arterialRedGrad)'}
                    strokeWidth="8"
                    strokeLinecap="round"
                    filter={activeSelected === 'ICA_RIGHT' ? 'url(#vesselCyanGlow)' : undefined}
                  />
                  <circle cx="270" cy="260" r="6" fill="#b91c1c" stroke="#fca5a5" strokeWidth="1.5" />
                </g>

                {/* Left Middle Cerebral Artery (MCA M1 Main Trunk & M2 Insular Divisions) */}
                <g
                  onClick={() => handleSelectVessel('MCA_LEFT')}
                  className="cursor-pointer transition-all"
                  role="button"
                  tabIndex={0}
                  aria-label="Left Middle Cerebral Artery"
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelectVessel('MCA_LEFT')}
                >
                  {/* M1 Main Horizontal Stem */}
                  <path
                    d="M 470 205 L 575 200"
                    fill="none"
                    stroke={isVesselOccluded('MCA_LEFT') ? 'url(#ischemicBlueGrad)' : 'url(#arterialRedGrad)'}
                    strokeWidth="7"
                    strokeLinecap="round"
                    filter={activeSelected === 'MCA_LEFT' ? 'url(#vesselCyanGlow)' : undefined}
                  />
                  <path
                    d="M 470 205 L 575 200"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2"
                    className={!prefersReducedMotion ? 'arterial-pulse-motion' : undefined}
                    opacity="0.5"
                  />

                  {/* M2 Insular Divisions */}
                  <path
                    d="M 575 200 C 610 180, 640 160, 680 145"
                    fill="none"
                    stroke={isVesselOccluded('MCA_LEFT') ? 'url(#ischemicBlueGrad)' : 'url(#arterialRedGrad)'}
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 575 200 C 615 220, 645 250, 685 275"
                    fill="none"
                    stroke={isVesselOccluded('MCA_LEFT') ? 'url(#ischemicBlueGrad)' : 'url(#arterialRedGrad)'}
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </g>

                {/* Left Lenticulostriate Penetrating Arteries */}
                <g
                  onClick={() => handleSelectVessel('LENTICULOSTRIATE_LEFT')}
                  className="cursor-pointer transition-all"
                  role="button"
                  tabIndex={0}
                  aria-label="Left Lenticulostriate Arteries"
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelectVessel('LENTICULOSTRIATE_LEFT')}
                >
                  {[500, 520, 540, 560].map((x, i) => (
                    <path
                      key={i}
                      d={`M ${x} 202 C ${x + 2} 185, ${x - 5} 165, ${x} 145`}
                      fill="none"
                      stroke={isVesselOccluded('LENTICULOSTRIATE_LEFT') ? '#64748b' : '#f87171'}
                      strokeWidth="2"
                      strokeLinecap="round"
                      filter={activeSelected === 'LENTICULOSTRIATE_LEFT' ? 'url(#vesselCyanGlow)' : undefined}
                    />
                  ))}
                  {/* Basal Ganglia Microvascular Shading Box */}
                  <rect
                    x="490"
                    y="135"
                    width="80"
                    height="45"
                    rx="6"
                    fill="rgba(56, 189, 248, 0.08)"
                    stroke="rgba(56, 189, 248, 0.3)"
                    strokeWidth="1"
                    strokeDasharray="2 2"
                  />
                  <text x="530" y="130" fill="#94a3b8" fontSize="8" textAnchor="middle" fontWeight="bold">
                    Basal Ganglia Bed
                  </text>
                </g>

                {/* Right Middle Cerebral Artery (MCA M1 Main Trunk & M2 Divisions) */}
                <g
                  onClick={() => handleSelectVessel('MCA_RIGHT')}
                  className="cursor-pointer transition-all"
                  role="button"
                  tabIndex={0}
                  aria-label="Right Middle Cerebral Artery"
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelectVessel('MCA_RIGHT')}
                >
                  {/* M1 Main Horizontal Stem */}
                  <path
                    d="M 290 205 L 185 200"
                    fill="none"
                    stroke={isVesselOccluded('MCA_RIGHT') ? 'url(#ischemicBlueGrad)' : 'url(#arterialRedGrad)'}
                    strokeWidth="7"
                    strokeLinecap="round"
                    filter={activeSelected === 'MCA_RIGHT' ? 'url(#vesselCyanGlow)' : undefined}
                  />
                  <path
                    d="M 290 205 L 185 200"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2"
                    className={!prefersReducedMotion ? 'arterial-pulse-motion' : undefined}
                    opacity="0.5"
                  />

                  {/* M2 Divisions */}
                  <path
                    d="M 185 200 C 150 180, 120 160, 80 145"
                    fill="none"
                    stroke={isVesselOccluded('MCA_RIGHT') ? 'url(#ischemicBlueGrad)' : 'url(#arterialRedGrad)'}
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 185 200 C 145 220, 115 250, 75 275"
                    fill="none"
                    stroke={isVesselOccluded('MCA_RIGHT') ? 'url(#ischemicBlueGrad)' : 'url(#arterialRedGrad)'}
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </g>

                {/* Right Lenticulostriate Penetrating Arteries */}
                <g
                  onClick={() => handleSelectVessel('LENTICULOSTRIATE_RIGHT')}
                  className="cursor-pointer transition-all"
                  role="button"
                  tabIndex={0}
                  aria-label="Right Lenticulostriate Arteries"
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelectVessel('LENTICULOSTRIATE_RIGHT')}
                >
                  {[260, 240, 220, 200].map((x, i) => (
                    <path
                      key={i}
                      d={`M ${x} 202 C ${x - 2} 185, ${x + 5} 165, ${x} 145`}
                      fill="none"
                      stroke={isVesselOccluded('LENTICULOSTRIATE_RIGHT') ? '#64748b' : '#f87171'}
                      strokeWidth="2"
                      strokeLinecap="round"
                      filter={activeSelected === 'LENTICULOSTRIATE_RIGHT' ? 'url(#vesselCyanGlow)' : undefined}
                    />
                  ))}
                  <rect
                    x="190"
                    y="135"
                    width="80"
                    height="45"
                    rx="6"
                    fill="rgba(56, 189, 248, 0.08)"
                    stroke="rgba(56, 189, 248, 0.3)"
                    strokeWidth="1"
                    strokeDasharray="2 2"
                  />
                  <text x="230" y="130" fill="#94a3b8" fontSize="8" textAnchor="middle" fontWeight="bold">
                    Internal Capsule
                  </text>
                </g>

                {/* Left Anterior Cerebral Artery (ACA A1 & A2) */}
                <g
                  onClick={() => handleSelectVessel('ACA_LEFT')}
                  className="cursor-pointer transition-all"
                  role="button"
                  tabIndex={0}
                  aria-label="Left Anterior Cerebral Artery"
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelectVessel('ACA_LEFT')}
                >
                  {/* A1 Pre-communicating */}
                  <path
                    d="M 470 205 C 440 185, 415 155, 400 145"
                    fill="none"
                    stroke={isVesselOccluded('ACA_LEFT') ? 'url(#ischemicBlueGrad)' : 'url(#arterialRedGrad)'}
                    strokeWidth="5"
                    strokeLinecap="round"
                    filter={activeSelected === 'ACA_LEFT' ? 'url(#vesselCyanGlow)' : undefined}
                  />
                  {/* A2 Pericallosal Post-communicating */}
                  <path
                    d="M 400 145 C 395 110, 395 80, 405 55"
                    fill="none"
                    stroke={isVesselOccluded('ACA_LEFT') ? 'url(#ischemicBlueGrad)' : 'url(#arterialRedGrad)'}
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 400 145 C 395 110, 395 80, 405 55"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                    className={!prefersReducedMotion ? 'arterial-pulse-motion' : undefined}
                    opacity="0.4"
                  />
                </g>

                {/* Right Anterior Cerebral Artery (ACA A1 & A2) */}
                <g
                  onClick={() => handleSelectVessel('ACA_RIGHT')}
                  className="cursor-pointer transition-all"
                  role="button"
                  tabIndex={0}
                  aria-label="Right Anterior Cerebral Artery"
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelectVessel('ACA_RIGHT')}
                >
                  {/* A1 Pre-communicating */}
                  <path
                    d="M 290 205 C 320 185, 345 155, 360 145"
                    fill="none"
                    stroke={isVesselOccluded('ACA_RIGHT') ? 'url(#ischemicBlueGrad)' : 'url(#arterialRedGrad)'}
                    strokeWidth="5"
                    strokeLinecap="round"
                    filter={activeSelected === 'ACA_RIGHT' ? 'url(#vesselCyanGlow)' : undefined}
                  />
                  {/* A2 Pericallosal Post-communicating */}
                  <path
                    d="M 360 145 C 365 110, 365 80, 355 55"
                    fill="none"
                    stroke={isVesselOccluded('ACA_RIGHT') ? 'url(#ischemicBlueGrad)' : 'url(#arterialRedGrad)'}
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 360 145 C 365 110, 365 80, 355 55"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                    className={!prefersReducedMotion ? 'arterial-pulse-motion' : undefined}
                    opacity="0.4"
                  />
                </g>

                {/* Anterior Communicating Artery (ACom Bridge) */}
                <g
                  onClick={() => handleSelectVessel('ACOM')}
                  className="cursor-pointer transition-all"
                  role="button"
                  tabIndex={0}
                  aria-label="Anterior Communicating Artery"
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelectVessel('ACOM')}
                >
                  <line
                    x1="360"
                    y1="145"
                    x2="400"
                    y2="145"
                    stroke="url(#arterialRedGrad)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    filter={activeSelected === 'ACOM' ? 'url(#vesselCyanGlow)' : undefined}
                  />
                </g>

                {/* ============================================================== */}
                {/* ACTIVE OCCLUSION THROMBUS / CLOT MARKERS */}
                {/* ============================================================== */}
                {activeOcclusion === 'LEFT_MCA' && (
                  <g>
                    <g className={!prefersReducedMotion ? 'thrombus-pulse-alert' : undefined}>
                      <circle cx="515" cy="202" r="11" fill="url(#clotCrimsonRadial)" stroke="#fca5a5" strokeWidth="2" />
                      <line x1="510" y1="197" x2="520" y2="207" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
                      <line x1="520" y1="197" x2="510" y2="207" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
                    </g>
                    <rect x="468" y="218" width="94" height="18" rx="5" fill="#7f1d1d" stroke="#fca5a5" strokeWidth="1" />
                    <text x="515" y="230" fill="#ffffff" fontSize="9.5" fontWeight="bold" textAnchor="middle">
                      Left M1 Clot
                    </text>
                  </g>
                )}

                {activeOcclusion === 'RIGHT_MCA' && (
                  <g>
                    <g className={!prefersReducedMotion ? 'thrombus-pulse-alert' : undefined}>
                      <circle cx="245" cy="202" r="11" fill="url(#clotCrimsonRadial)" stroke="#fca5a5" strokeWidth="2" />
                      <line x1="240" y1="197" x2="250" y2="207" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
                      <line x1="250" y1="197" x2="240" y2="207" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
                    </g>
                    <rect x="195" y="218" width="100" height="18" rx="5" fill="#7f1d1d" stroke="#fca5a5" strokeWidth="1" />
                    <text x="245" y="230" fill="#ffffff" fontSize="9.5" fontWeight="bold" textAnchor="middle">
                      Right M1 Clot
                    </text>
                  </g>
                )}

                {activeOcclusion === 'BASILAR' && (
                  <g>
                    <g className={!prefersReducedMotion ? 'thrombus-pulse-alert' : undefined}>
                      <circle cx="380" cy="350" r="11" fill="url(#clotCrimsonRadial)" stroke="#fca5a5" strokeWidth="2" />
                      <line x1="375" y1="345" x2="385" y2="355" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
                      <line x1="385" y1="345" x2="375" y2="355" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
                    </g>
                    <rect x="315" y="366" width="130" height="18" rx="5" fill="#7f1d1d" stroke="#fca5a5" strokeWidth="1" />
                    <text x="380" y="378" fill="#ffffff" fontSize="9.5" fontWeight="bold" textAnchor="middle">
                      Basilar Thrombosis
                    </text>
                  </g>
                )}

                {activeOcclusion === 'ICA_BIFURCATION' && (
                  <g>
                    <g className={!prefersReducedMotion ? 'thrombus-pulse-alert' : undefined}>
                      <circle cx="470" cy="205" r="11" fill="url(#clotCrimsonRadial)" stroke="#fca5a5" strokeWidth="2" />
                      <line x1="465" y1="200" x2="475" y2="210" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
                      <line x1="475" y1="200" x2="465" y2="210" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
                    </g>
                    <rect x="415" y="220" width="110" height="18" rx="5" fill="#7f1d1d" stroke="#fca5a5" strokeWidth="1" />
                    <text x="470" y="232" fill="#ffffff" fontSize="9.5" fontWeight="bold" textAnchor="middle">
                      Carotid-T Clot
                    </text>
                  </g>
                )}

                {/* Crisp Vessel Landmark Annotations (Non-overlapping) */}
                <g fontSize="9" fontWeight="bold" fontFamily="monospace" pointerEvents="none">
                  <text x="418" y="96" fill="#e4e4e7">ACA (L)</text>
                  <text x="342" y="96" fill="#e4e4e7" textAnchor="end">ACA (R)</text>
                  <text x="380" y="136" fill="#fde047" textAnchor="middle">ACom</text>
                  <text x="615" y="190" fill="#e4e4e7">L. MCA</text>
                  <text x="145" y="190" fill="#e4e4e7" textAnchor="end">R. MCA</text>
                  <text x="498" y="268" fill="#fca5a5">L. ICA</text>
                  <text x="262" y="268" fill="#fca5a5" textAnchor="end">R. ICA</text>
                  <text x="448" y="252" fill="#7dd3fc" textAnchor="end">PCom</text>
                  <text x="312" y="252" fill="#7dd3fc">PCom</text>
                  <text x="580" y="330" fill="#e4e4e7">L. PCA</text>
                  <text x="180" y="330" fill="#e4e4e7" textAnchor="end">R. PCA</text>
                  <text x="394" y="395" fill="#fda4af">Basilar</text>
                  <text x="434" y="485" fill="#d4d4d8">L. Vert</text>
                  <text x="326" y="485" fill="#d4d4d8" textAnchor="end">R. Vert</text>
                </g>

                {/* SVG Orientation & Hemisphere Corner Badges (Zero edge clipping) */}
                <g fontSize="10" fontWeight="bold">
                  <rect x="305" y="10" width="150" height="22" rx="6" fill="#18181b" stroke="#3f3f46" />
                  <text x="380" y="25" textAnchor="middle" fill="#38bdf8">
                    Anterior (Rostral)
                  </text>

                  <rect x="305" y="548" width="150" height="22" rx="6" fill="#18181b" stroke="#3f3f46" />
                  <text x="380" y="563" textAnchor="middle" fill="#a1a1aa">
                    Posterior (Caudal)
                  </text>

                  <rect x="16" y="14" width="136" height="22" rx="6" fill="#18181b" stroke="#3f3f46" />
                  <text x="84" y="29" textAnchor="middle" fill="#e4e4e7">
                    Right Hemisphere (R)
                  </text>

                  <rect x="608" y="14" width="136" height="22" rx="6" fill="#18181b" stroke="#3f3f46" />
                  <text x="676" y="29" textAnchor="middle" fill="#e4e4e7">
                    Left Hemisphere (L)
                  </text>
                </g>
              </svg>
            </div>
          )}

          {/* VIEW 2: CT PERFUSION MISMATCH OVERLAYS */}
          {activeView === 'PERFUSION_MAP' && (
            <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-white p-3">
              <div className="w-full flex justify-center rounded-xl bg-[#09090b] border border-zinc-800 p-2">
                <svg
                  viewBox="0 0 720 480"
                  className="h-auto w-full max-w-[620px] select-none"
                  aria-label="Brain CT Perfusion Core versus Penumbra Overlays"
                >
                  <defs>
                    <pattern id="penumbraGrid" width="8" height="8" patternUnits="userSpaceOnUse">
                      <path d="M 0 0 L 8 8 M 8 0 L 0 8" stroke="#f59e0b" strokeWidth="0.8" opacity="0.35" />
                    </pattern>
                    <pattern id="coreHatch" width="6" height="6" patternUnits="userSpaceOnUse">
                      <line x1="0" y1="0" x2="6" y2="6" stroke="#ef4444" strokeWidth="1.2" />
                    </pattern>
                  </defs>

                  {/* Orientation Corner Tags */}
                  <text x="30" y="30" fill="#a1a1aa" fontSize="10.5" fontWeight="bold">R (Right)</text>
                  <text x="690" y="30" fill="#a1a1aa" fontSize="10.5" fontWeight="bold" textAnchor="end">L (Left)</text>

                  {/* Axial Brain Hemispheric Cross Section (centered at x=360) */}
                  <g transform="translate(20, 0)">
                    {/* Left Cerebral Hemisphere */}
                    <path
                      d="M 345 50
                         C 430 50, 520 80, 580 150
                         C 640 220, 645 320, 580 400
                         C 510 460, 420 470, 345 470 Z"
                      fill={activeOcclusion === 'LEFT_MCA' || activeOcclusion === 'ICA_BIFURCATION' ? '#18181b' : 'rgba(6, 182, 212, 0.14)'}
                      stroke="#38bdf8"
                      strokeWidth="2.5"
                    />

                    {/* Right Cerebral Hemisphere */}
                    <path
                      d="M 335 50
                         C 250 50, 160 80, 100 150
                         C 40 220, 35 320, 100 400
                         C 170 460, 260 470, 335 470 Z"
                      fill={activeOcclusion === 'RIGHT_MCA' ? '#18181b' : 'rgba(6, 182, 212, 0.14)'}
                      stroke="#38bdf8"
                      strokeWidth="2.5"
                    />

                    {/* Longitudinal Fissure */}
                    <line x1="340" y1="45" x2="340" y2="475" stroke="#3f3f46" strokeWidth="3" />

                    {/* Lateral Ventricles */}
                    <path
                      d="M 325 180 C 310 210, 305 260, 325 290 C 330 250, 330 220, 325 180 Z"
                      fill="#09090b"
                      stroke="#52525b"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M 355 180 C 370 210, 375 260, 355 290 C 350 250, 350 220, 355 180 Z"
                      fill="#09090b"
                      stroke="#52525b"
                      strokeWidth="1.5"
                    />

                    {/* Perfusion Pathology Overlays: LEFT MCA / CAROTID-T */}
                    {(activeOcclusion === 'LEFT_MCA' || activeOcclusion === 'ICA_BIFURCATION') && (
                      <g>
                        <path
                          d="M 355 120
                             C 460 110, 570 140, 600 220
                             C 620 280, 590 350, 510 380
                             C 430 400, 370 340, 355 300 Z"
                          fill="rgba(245, 158, 11, 0.35)"
                          stroke="#f59e0b"
                          strokeWidth="2.5"
                          strokeDasharray="4 4"
                          className={!prefersReducedMotion ? 'penumbra-pulsing-aura' : undefined}
                        />
                        <path
                          d="M 355 120
                             C 460 110, 570 140, 600 220
                             C 620 280, 590 350, 510 380
                             C 430 400, 370 340, 355 300 Z"
                          fill="url(#penumbraGrid)"
                        />

                        <path
                          d="M 390 200
                             C 460 190, 490 220, 480 270
                             C 460 300, 410 300, 385 270 Z"
                          fill="rgba(225, 29, 72, 0.78)"
                          stroke="#ef4444"
                          strokeWidth="2.5"
                        />
                        <path
                          d="M 390 200
                             C 460 190, 490 220, 480 270
                             C 460 300, 410 300, 385 270 Z"
                          fill="url(#coreHatch)"
                        />

                        {/* Clean Leader-Line Callout Badges (Zero overflow) */}
                        <line x1="435" y1="220" x2="505" y2="82" stroke="#fca5a5" strokeWidth="1.5" strokeDasharray="3 2" />
                        <circle cx="435" cy="220" r="3.5" fill="#ffffff" />
                        <rect x="445" y="56" width="185" height="26" rx="7" fill="#9f1239" stroke="#fda4af" />
                        <text x="537" y="73" fill="#ffffff" fontSize="10.5" fontWeight="bold" textAnchor="middle">
                          INFARCT CORE: {perfusionMetrics.coreVolumeMl} mL
                        </text>

                        <line x1="510" y1="340" x2="535" y2="412" stroke="#fde68a" strokeWidth="1.5" strokeDasharray="3 2" />
                        <circle cx="510" cy="340" r="3.5" fill="#ffffff" />
                        <rect x="435" y="412" width="215" height="26" rx="7" fill="#78350f" stroke="#fbbf24" />
                        <text x="542" y="429" fill="#fef3c7" fontSize="10.5" fontWeight="bold" textAnchor="middle">
                          SALVAGEABLE PENUMBRA: {perfusionMetrics.penumbraVolumeMl} mL
                        </text>
                      </g>
                    )}

                    {/* Perfusion Pathology Overlays: RIGHT MCA OCCLUSION */}
                    {activeOcclusion === 'RIGHT_MCA' && (
                      <g>
                        <path
                          d="M 325 120
                             C 220 110, 110 140, 80 220
                             C 60 280, 90 350, 170 380
                             C 250 400, 310 340, 325 300 Z"
                          fill="rgba(245, 158, 11, 0.35)"
                          stroke="#f59e0b"
                          strokeWidth="2.5"
                          strokeDasharray="4 4"
                          className={!prefersReducedMotion ? 'penumbra-pulsing-aura' : undefined}
                        />
                        <path
                          d="M 325 120
                             C 220 110, 110 140, 80 220
                             C 60 280, 90 350, 170 380
                             C 250 400, 310 340, 325 300 Z"
                          fill="url(#penumbraGrid)"
                        />

                        <path
                          d="M 290 200
                             C 220 190, 190 220, 200 270
                             C 220 300, 270 300, 295 270 Z"
                          fill="rgba(225, 29, 72, 0.78)"
                          stroke="#ef4444"
                          strokeWidth="2.5"
                        />
                        <path
                          d="M 290 200
                             C 220 190, 190 220, 200 270
                             C 220 300, 270 300, 295 270 Z"
                          fill="url(#coreHatch)"
                        />

                        <line x1="245" y1="220" x2="175" y2="82" stroke="#fca5a5" strokeWidth="1.5" strokeDasharray="3 2" />
                        <circle cx="245" cy="220" r="3.5" fill="#ffffff" />
                        <rect x="50" y="56" width="185" height="26" rx="7" fill="#9f1239" stroke="#fda4af" />
                        <text x="142" y="73" fill="#ffffff" fontSize="10.5" fontWeight="bold" textAnchor="middle">
                          INFARCT CORE: {perfusionMetrics.coreVolumeMl} mL
                        </text>

                        <line x1="170" y1="340" x2="145" y2="412" stroke="#fde68a" strokeWidth="1.5" strokeDasharray="3 2" />
                        <circle cx="170" cy="340" r="3.5" fill="#ffffff" />
                        <rect x="30" y="412" width="215" height="26" rx="7" fill="#78350f" stroke="#fbbf24" />
                        <text x="137" y="429" fill="#fef3c7" fontSize="10.5" fontWeight="bold" textAnchor="middle">
                          SALVAGEABLE PENUMBRA: {perfusionMetrics.penumbraVolumeMl} mL
                        </text>
                      </g>
                    )}

                    {/* Perfusion Pathology Overlays: BASILAR OCCLUSION */}
                    {activeOcclusion === 'BASILAR' && (
                      <g>
                        <circle
                          cx="340"
                          cy="370"
                          r="78"
                          fill="rgba(245, 158, 11, 0.35)"
                          stroke="#f59e0b"
                          strokeWidth="2"
                          strokeDasharray="4 4"
                          className={!prefersReducedMotion ? 'penumbra-pulsing-aura' : undefined}
                        />
                        <circle cx="340" cy="370" r="28" fill="rgba(225, 29, 72, 0.8)" stroke="#ef4444" strokeWidth="2" />

                        <line x1="360" y1="370" x2="475" y2="392" stroke="#fca5a5" strokeWidth="1.5" strokeDasharray="3 2" />
                        <circle cx="360" cy="370" r="3.5" fill="#ffffff" />
                        <rect x="475" y="378" width="180" height="26" rx="7" fill="#9f1239" stroke="#fda4af" />
                        <text x="565" y="395" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">
                          PONTINE CORE: {perfusionMetrics.coreVolumeMl} mL
                        </text>

                        <line x1="278" y1="370" x2="215" y2="392" stroke="#fde68a" strokeWidth="1.5" strokeDasharray="3 2" />
                        <circle cx="278" cy="370" r="3.5" fill="#ffffff" />
                        <rect x="25" y="378" width="190" height="26" rx="7" fill="#78350f" stroke="#fbbf24" />
                        <text x="120" y="395" fill="#fef3c7" fontSize="10" fontWeight="bold" textAnchor="middle">
                          PENUMBRA: {perfusionMetrics.penumbraVolumeMl} mL
                        </text>
                      </g>
                    )}

                    {/* Normal Symmetric Perfusion State */}
                    {activeOcclusion === 'NORMAL' && (
                      <g>
                        <rect x="175" y="232" width="330" height="58" rx="10" fill="#09090b" opacity="0.88" stroke="#38bdf8" />
                        <text x="340" y="257" fill="#38bdf8" fontSize="13.5" fontWeight="bold" textAnchor="middle">
                          100% Homogeneous Perfusion Intact
                        </text>
                        <text x="340" y="276" fill="#d4d4d8" fontSize="10.5" textAnchor="middle">
                          Mean CBF: 58 mL / 100g / min · No Ischemic Core Detected
                        </text>
                      </g>
                    )}
                  </g>
                </svg>
              </div>

              {/* Perfusion Quantitative Metrics Bar */}
              <div className="mt-3 grid w-full grid-cols-2 gap-2.5 sm:grid-cols-4 text-xs">
                <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-2.5 text-center">
                  <span className="text-[10px] uppercase font-bold text-rose-800 block">Infarct Core</span>
                  <div className="font-mono text-base font-bold text-rose-950 mt-0.5">
                    {perfusionMetrics.coreVolumeMl} <span className="text-xs">mL</span>
                  </div>
                  <span className="text-[10px] text-rose-700">CBF &lt; 10 mL/100g/min</span>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 text-center">
                  <span className="text-[10px] uppercase font-bold text-amber-800 block">Salvageable Penumbra</span>
                  <div className="font-mono text-base font-bold text-amber-950 mt-0.5">
                    {perfusionMetrics.penumbraVolumeMl} <span className="text-xs">mL</span>
                  </div>
                  <span className="text-[10px] text-amber-700">CBF 10–20 mL/100g/min</span>
                </div>

                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 text-center">
                  <span className="text-[10px] uppercase font-bold text-zinc-700 block">Mismatch Ratio</span>
                  <div className="font-mono text-base font-bold text-zinc-950 mt-0.5">
                    {perfusionMetrics.mismatchRatio.toFixed(1)}x
                  </div>
                  <span className="text-[10px] text-zinc-600">DEFUSE-3 Target &ge; 1.8x</span>
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5 text-center">
                  <span className="text-[10px] uppercase font-bold text-emerald-800 block">EVT Candidacy</span>
                  <div className="font-bold text-emerald-950 mt-0.5 text-sm">
                    {perfusionMetrics.lvoCandidate && isEvtWindowOpen ? 'QUALIFIES (LVO)' : 'NOT INDICATED'}
                  </div>
                  <span className="text-[10px] text-emerald-700">DAWN Trial Criteria</span>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 3: CINCINNATI PREHOSPITAL STROKE SCALE (CPSS) MATRIX */}
          {activeView === 'CPSS_TRIAGE' && (
            <div className="flex flex-col gap-3 rounded-xl bg-white p-3.5 border border-zinc-200">
              <div className="text-xs text-zinc-700 leading-relaxed">
                <span className="font-bold text-zinc-950">Cincinnati Prehospital Stroke Scale (CPSS):</span> Evaluate 3
                physical findings. The presence of ANY 1 abnormality yields a 72% probability of acute ischemic stroke;
                2 or 3 abnormalities yields &gt;85% probability.
              </div>

              {/* 3 Bedside Tests Cards */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {/* 1. Facial Droop */}
                <div
                  className={`flex flex-col justify-between rounded-xl border p-3.5 transition-all ${
                    activeCpss.facialDroop
                      ? 'border-rose-500 bg-rose-50/70 ring-1 ring-rose-300'
                      : 'border-zinc-200 bg-zinc-50/70'
                  }`}
                >
                  <div>
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-zinc-950">1. Facial Droop</span>
                      {activeCpss.facialDroop ? (
                        <span className="rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          DEFICIT (+1)
                        </span>
                      ) : (
                        <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          NORMAL (0)
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-600 mb-3 leading-relaxed">
                      Ask patient to smile or show teeth. Check for asymmetric grimace or unilateral nasolabial flattening.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCpssToggle('facialDroop')}
                    className={`flex min-h-[44px] w-full items-center justify-center rounded-lg px-2.5 text-xs font-bold transition-all cursor-pointer ${
                      activeCpss.facialDroop
                        ? 'bg-rose-600 text-white hover:bg-rose-700'
                        : 'bg-zinc-950 text-white hover:bg-zinc-800'
                    }`}
                    aria-label={`Toggle facial droop deficit. Currently ${activeCpss.facialDroop ? 'Abnormal' : 'Normal'}`}
                  >
                    {activeCpss.facialDroop ? 'Abnormal (Unilateral Droop)' : 'Normal (Symmetric Smile)'}
                  </button>
                </div>

                {/* 2. Arm Drift */}
                <div
                  className={`flex flex-col justify-between rounded-xl border p-3.5 transition-all ${
                    activeCpss.armDrift
                      ? 'border-rose-500 bg-rose-50/70 ring-1 ring-rose-300'
                      : 'border-zinc-200 bg-zinc-50/70'
                  }`}
                >
                  <div>
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-zinc-950">2. Arm Drift</span>
                      {activeCpss.armDrift ? (
                        <span className="rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          DEFICIT (+1)
                        </span>
                      ) : (
                        <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          NORMAL (0)
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-600 mb-3 leading-relaxed">
                      Patient extends both arms palms up for 10s with eyes closed. Look for downward pronation/drift.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCpssToggle('armDrift')}
                    className={`flex min-h-[44px] w-full items-center justify-center rounded-lg px-2.5 text-xs font-bold transition-all cursor-pointer ${
                      activeCpss.armDrift
                        ? 'bg-rose-600 text-white hover:bg-rose-700'
                        : 'bg-zinc-950 text-white hover:bg-zinc-800'
                    }`}
                    aria-label={`Toggle arm drift deficit. Currently ${activeCpss.armDrift ? 'Abnormal' : 'Normal'}`}
                  >
                    {activeCpss.armDrift ? 'Abnormal (Arm Pronation/Drop)' : 'Normal (Both Arms Hold)'}
                  </button>
                </div>

                {/* 3. Abnormal Speech */}
                <div
                  className={`flex flex-col justify-between rounded-xl border p-3.5 transition-all ${
                    activeCpss.speechAbnormal
                      ? 'border-rose-500 bg-rose-50/70 ring-1 ring-rose-300'
                      : 'border-zinc-200 bg-zinc-50/70'
                  }`}
                >
                  <div>
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-zinc-950">3. Abnormal Speech</span>
                      {activeCpss.speechAbnormal ? (
                        <span className="rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          DEFICIT (+1)
                        </span>
                      ) : (
                        <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          NORMAL (0)
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-600 mb-3 leading-relaxed">
                      Repeat phrase: &quot;You can&apos;t teach an old dog new tricks.&quot; Check for dysarthric slurring or aphasia.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCpssToggle('speechAbnormal')}
                    className={`flex min-h-[44px] w-full items-center justify-center rounded-lg px-2.5 text-xs font-bold transition-all cursor-pointer ${
                      activeCpss.speechAbnormal
                        ? 'bg-rose-600 text-white hover:bg-rose-700'
                        : 'bg-zinc-950 text-white hover:bg-zinc-800'
                    }`}
                    aria-label={`Toggle speech slur deficit. Currently ${activeCpss.speechAbnormal ? 'Abnormal' : 'Normal'}`}
                  >
                    {activeCpss.speechAbnormal ? 'Abnormal (Slurred / Mute)' : 'Normal (Fluent & Clear)'}
                  </button>
                </div>
              </div>

              {/* Immediate Prehospital Checklist */}
              <div className="mt-1 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs">
                <div className="mb-2 font-bold text-zinc-950 flex items-center gap-1.5">
                  <Zap className="h-4 w-4 text-amber-600" />
                  <span>Immediate Code Stroke Bedside Checklist (AHA/ASA 2024):</span>
                </div>
                <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 text-zinc-700 text-[11px]">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Fingerstick Glucose: rule out hypoglycemia mimic (&lt; 60 mg/dL).</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Non-contrast Head CT / CTA: rule out intracranial hemorrhage.</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Blood Pressure control: ensure SBP &lt; 185 and DBP &lt; 110 for rtPA.</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Strict NPO (nothing by mouth) to prevent aspiration pneumonia.</span>
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Bottom: Vessel Clickable Inspector & Clinical Decision Support */}
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12">
          {/* Selected Vessel Inspector Card (7 cols) */}
          <div className="md:col-span-7 rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-2.5">
              <div className="flex items-center gap-2">
                <Crosshair className="h-4 w-4 text-rose-600" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-950">
                  Arterial Vessel Inspector
                </h4>
              </div>
              <span className="rounded-md bg-zinc-950 px-2.5 py-0.5 text-[10px] font-mono font-bold text-white">
                {selectedVessel.caliber}
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="bg-zinc-50 rounded-xl border border-zinc-200 p-2.5">
                <span className="text-[10px] font-bold uppercase text-zinc-500 block">Anatomical Segment</span>
                <p className="font-bold text-zinc-950 mt-0.5">{selectedVessel.name}</p>
                <p className="text-[11px] text-zinc-600">{selectedVessel.anatomicalSegment}</p>
              </div>

              <div className="bg-zinc-50 rounded-xl border border-zinc-200 p-2.5">
                <span className="text-[10px] font-bold uppercase text-zinc-500 block">Territory Perfused</span>
                <p className="text-[11px] text-zinc-800 mt-0.5 leading-relaxed">{selectedVessel.perfusedTerritory}</p>
              </div>

              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-2.5">
                <span className="text-[10px] font-bold uppercase text-rose-800 block">Clinical Stroke Syndrome</span>
                <p className="text-[11px] text-rose-950 font-medium mt-0.5 leading-relaxed">
                  {selectedVessel.strokeSyndrome}
                </p>
              </div>

              <div className="bg-zinc-50 rounded-xl border border-zinc-200 p-2.5">
                <span className="text-[10px] font-bold uppercase text-zinc-500 block">Collateral Pathways</span>
                <p className="text-[11px] text-zinc-800 mt-0.5 leading-relaxed">{selectedVessel.collateralSupply}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-950 px-3 py-2 text-[11px] text-white">
                <span className="text-zinc-400 font-semibold">Transcranial Doppler (TCD):</span>
                <span className="font-mono text-sky-300 font-bold">{selectedVessel.normalHemodynamics}</span>
              </div>

              <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-2.5">
                <span className="text-[10px] font-bold uppercase text-sky-900 block">
                  AHA/ASA 2024 Revascularization
                </span>
                <p className="text-[11px] text-sky-950 mt-0.5 leading-relaxed">
                  {selectedVessel.revascularizationGuideline}
                </p>
              </div>
            </div>
          </div>

          {/* Rapid Vessel Selection Quick Picker (5 cols) */}
          <div className="md:col-span-5 rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs">
            <div className="mb-3 flex items-center justify-between border-b border-zinc-200 pb-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-950">
                Select Arterial Branch
              </span>
              <span className="text-[10px] font-mono text-zinc-500">16 Segments</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(VESSEL_DATA) as VascularVesselId[]).map((vId) => {
                const shortLabelMap: Record<VascularVesselId, string> = {
                  ICA_LEFT: 'Left ICA',
                  ICA_RIGHT: 'Right ICA',
                  MCA_LEFT: 'Left MCA (M1)',
                  MCA_RIGHT: 'Right MCA (M1)',
                  LENTICULOSTRIATE_LEFT: 'L. Lenticulostriate',
                  LENTICULOSTRIATE_RIGHT: 'R. Lenticulostriate',
                  ACA_LEFT: 'Left ACA',
                  ACA_RIGHT: 'Right ACA',
                  ACOM: 'ACom Bridge',
                  PCOM_LEFT: 'Left PCom',
                  PCOM_RIGHT: 'Right PCom',
                  PCA_LEFT: 'Left PCA',
                  PCA_RIGHT: 'Right PCA',
                  BASILAR: 'Basilar Trunk',
                  VERTEBRAL_LEFT: 'Left Vertebral',
                  VERTEBRAL_RIGHT: 'Right Vertebral',
                };
                const isSelected = activeSelected === vId;
                const isOccluded = isVesselOccluded(vId);
                return (
                  <button
                    key={vId}
                    type="button"
                    onClick={() => handleSelectVessel(vId)}
                    className={`min-h-[42px] rounded-xl px-2.5 py-1.5 text-left text-[11px] font-semibold transition-all cursor-pointer border flex items-center justify-between gap-1 ${
                      isSelected
                        ? 'bg-zinc-950 border-zinc-950 text-white font-bold shadow-2xs'
                        : isOccluded
                          ? 'border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100'
                          : 'border-zinc-200 bg-zinc-50 text-zinc-800 hover:bg-zinc-100'
                    }`}
                    aria-label={`Inspect ${VESSEL_DATA[vId].name}`}
                  >
                    <span className="leading-tight">{shortLabelMap[vId]}</span>
                    {isOccluded && (
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${isSelected ? 'bg-rose-400' : 'bg-rose-600'}`}
                        title="Occluded"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CerebrovascularPerfusionDiagram;
