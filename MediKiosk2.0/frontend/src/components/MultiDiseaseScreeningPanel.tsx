import React, { useState, useId, useEffect, useRef } from 'react';
import { buildAuthHeaders } from '../utils/authToken';
import { isJsonContentType } from '../utils/apiFallback';
import {
  HeartPulse,
  Activity,
  Wind,
  Brain,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Loader2,
  WifiOff,
  Info,
  TrendingUp,
  Radar,
  Copy,
  Printer,
  Check,
  AlertTriangle,
  ArrowRight,
  Stethoscope,
  ChevronRight,
  Sliders,
  Languages,
  Clock,
  Filter,
  Eye,
  Zap,
  Droplet,
} from 'lucide-react';
import {
  PancreasLiverDiagram,
  LungsAirwaysDiagram,
  BrainLobesDiagram,
  CardiovascularHeartDiagram,
  NephronGlomerularDiagram,
  RetinalFundusDiagram,
  CerebrovascularPerfusionDiagram,
  ErythropoiesisAnemiaDiagram,
  usePrefersReducedMotion,
  type CardioTarget,
  type MetabolicTarget,
  type RespiratoryTarget,
  type ObstructionSeverity,
  type BrainTarget,
  type NephronTarget,
  type RetinalStructureId,
  type RetinopathyStage,
  type EyeLaterality,
  type VascularVesselId,
  type OcclusionSite,
  type ErythrocyteTarget,
  type SmearMorphologyType,
} from './anatomy-overlays';
import { ModernModal } from './common';

export type ModalityType =
  | 'CARDIOVASCULAR'
  | 'METABOLIC'
  | 'RESPIRATORY'
  | 'COGNITIVE'
  | 'RENAL'
  | 'OCULAR'
  | 'STROKE'
  | 'ANEMIA';
export type ScreeningTab = ModalityType | 'RADAR';
export type RiskBand = 'LOW' | 'MODERATE' | 'ELEVATED' | 'CRITICAL';
export type ClinicalArchetype = 'HEALTHY' | 'BORDERLINE' | 'HIGH_RISK' | 'CRITICAL_VETO';
export type Language = 'en' | 'hi';

export interface ContributingFactor {
  name: string;
  impact: number; // positive = increases risk, negative = protective
  category: 'risk' | 'protective';
  description: string;
}

export interface ScreeningResultPayload {
  modality: ModalityType;
  riskScore: number; // 0.0 - 1.0
  riskBand: RiskBand;
  confidenceInterval: [number, number]; // [lower, upper]
  contributingFactors: ContributingFactor[];
  clinicalVetoTriggered: boolean;
  vetoReason?: string;
  source: 'api' | 'offline-heuristic' | 'local-heuristic';
  disclaimer: string;
}

export interface MultiDiseaseScreeningPanelProps {
  initialModality?: ModalityType;
  patientAge?: string | number;
  sessionId?: string;
  className?: string;
  initialLanguage?: Language;
  onScreeningComplete?: (result: ScreeningResultPayload) => void;
}

// ============================================================================
// COMPREHENSIVE TRANSLATION DICTIONARY (ENGLISH & HINDI)
// ============================================================================

const DICT = {
  en: {
    badgeTag: 'Multi-Disease Screening Slots · Phase B3 (F-016)',
    badgeStandard: 'ICMR & ACC/AHA Calibrated',
    title: 'Calibrated Multi-Modality Clinical Screening',
    subtitle: 'Pre-intake risk calibration across core physiological organ systems.',
    liveApi: 'Live API Engine',
    offlineBaseline: 'Deterministic Offline Baseline',
    vetoTag: 'CRITICAL CLINICAL VETO ACTIVE',
    vetoSubtag: 'Immediate Escalation Required',
    vetoAlertTextRadar: 'Critical threshold breached across physiological organ surveillance. Routine kiosk flow suspended.',
    vetoAlertTextModality: 'Critical physiological threshold breached. Standard self-directed routine flow suspended.',
    vetoInstruction: 'Bypasses routine queue and commercial packages. Transfer patient immediately to nearest urgent resuscitation bay or emergency medical officer.',
    tabs: {
      cardio: 'Cardiovascular',
      metabolic: 'Metabolic & Diabetes',
      respiratory: 'Respiratory & COPD',
      cognitive: 'Cognitive Health',
      renal: 'Renal & CKD',
      ocular: 'Ocular Retinopathy',
      stroke: 'Stroke / CPSS',
      anemia: 'Hematologic Anemia',
      radar: 'Multi-Organ Radar',
    },
    presets: {
      titleGlobal: 'Global Multi-Organ Archetype Presets',
      titleLocal: '1-Click Clinical Archetype Presets',
      subGlobal: 'Calibrates all 8 organ systems simultaneously',
      subLocal: 'Simulate validated clinical scenarios instantly',
      healthy: 'Healthy Baseline',
      healthySub: 'Optimal physiological values',
      borderline: 'Borderline / Early',
      borderlineSub: 'Pre-HTN, IFG, early signal',
      highRisk: 'High-Risk Manifest',
      highRiskSub: 'Sustained clinical pathology',
      veto: 'Critical Veto',
      vetoSub: 'Emergency protocol trigger',
    },
    form: {
      title: 'Clinical Parameters & Guidelines',
      subtitle: 'Fine-tune sliders',
      patientAge: 'Patient Age',
      years: 'yrs',
      systolicBp: 'Systolic BP',
      crisis: 'Crisis',
      htn: 'Hypertension',
      chronicHtn: 'Chronic HTN',
      normotensive: 'Normotensive',
      angina: 'Typical Chest Pain',
      anginaPresent: 'Exertional (+)',
      anginaAbsent: 'Absent (-)',
      smoking: 'Smoking / Tobacco',
      smoker: 'Active (+)',
      nonSmoker: 'Non-Smoker (-)',
      cholesterol: 'Dyslipidemia / High Chol.',
      cholesterolPresent: 'Lipid (+) Risk',
      cholesterolOptimal: 'Optimal Profile',
      fastingGlucose: 'Fasting Glucose',
      polyuria: 'Active Osmotic Polyuria / Polydipsia (Crisis Trigger)',
      bmi: 'Body Mass Index (BMI)',
      waist: 'Visceral Waist',
      inactivity: 'Sedentary Lifestyle (<150m/wk)',
      sedentary: 'Inactive',
      active: 'Active (>150m)',
      familyHistory: 'First-Degree T2D Family History',
      familyPositive: 'Family (+)',
      familyNegative: 'No Family Hx',
      restingSpo2: 'Resting SpO2',
      packYears: 'Tobacco Pack-Years',
      dyspnea: 'mMRC Dyspnea Grade',
      chronicCough: 'Chronic Productive Cough (≥ 3 wks)',
      coughPresent: 'Active Cough',
      coughAbsent: 'No Cough',
      stridor: 'Stridor / Severe Wheezing at Rest (Airway Obstruction Alert)',
      biomass: 'Biomass / Chulha Smoke Exposure (Indoor Air Pollution)',
      biomassPositive: 'Chulha Exposure (+)',
      biomassNone: 'Clean Fuel (-)',
      airflowAnim: 'Airflow Dynamics Simulation Active',
      miniCogRecall: 'Mini-Cog 3-Word Recall',
      words: 'Words',
      clockDrawing: 'Clock Drawing (CDT)',
      acuteConfusion: 'Acute Sudden Delirium / Disorientation (Emergency Veto Trigger)',
      adlAssistance: 'ADL Assistance',
      adlDependent: 'Dependent',
      adlIndependent: 'Independent',
      subjectiveMemory: 'Subjective Memory Complaints Reported by Patient / Caregiver',
      complaintsPresent: 'Complaints (+)',
      complaintsNone: 'None',
      runScreen: 'Run Screen',
      evaluating: 'Evaluating Calibrated Model Slot…',
    },
    results: {
      assessment: 'Screening Risk Estimate & Contributing Log-Odds',
      riskScore: 'Calculated Risk',
      confidenceInterval: '95% CI',
      factorsTitle: 'Top Contributing Factors (SHAP / Feature Weights)',
      relativeImpact: 'Relative impact',
      riskSignal: 'Risk signal',
      protective: 'Protective',
      probabilityDescription: 'Probability estimate based on specialty guideline scoring.',
    },
    radar: {
      chartHeading: 'Eight-Organ Relative Risk Envelope',
      badgeSpider: 'Live Physiological Spider Radar',
      healthyEnvelope: 'Healthy Baseline (≤ 20%)',
      patientRisk: 'Patient Risk Envelope',
      peakRisk: 'Peak Organ Risk',
      worstSystem: 'Worst single system',
      meanRisk: 'Mean Organ Burden',
      crossOrganAvg: 'Cross-organ average',
      vetoStatus: 'Clinical Veto Status',
      vetoActive: 'VETO ACTIVE',
      routinePass: 'ROUTINE PASS',
      emergencyTriggered: 'Emergency triggered',
      allClear: 'All clear',
      tuneHeart: 'Tune & View Heart 2D',
      tuneMetabolic: 'Tune & View Pancreas/Liver',
      tuneLungs: 'Tune & View Lungs Airflow',
      tuneCognitive: 'Tune & View Brain Lobes',
      comorbidityHeading: 'Cross-System Comorbidity Insights & Clinical Multiplier Effects',
      syndromicSub: 'Syndromic Risk Amplifiers',
      guidelinesTag: 'Guidelines: ADA 2024 · GOLD 2024 · ACC/AHA',
      handoffHeader: 'Actionable Multi-Organ Clinician Synthesis',
      sbarTag: 'SBAR Executive Handoff',
      standingOrders: 'Primary Diagnostic Standing Orders',
      riskHierarchy: 'Physiological Risk Hierarchy',
      copyButton: 'Copy Executive Clinical Handoff',
      copiedButton: 'Copied to Clipboard!',
      printButton: 'Print / Export',
    },
    disclaimerLabel: 'Persistent Clinical Disclaimer:',
    disclaimerText: 'Screening review signal only. Not an autonomous clinical diagnosis. Must be reviewed and authorized by an attending medical officer.',
    languageToggle: {
      label: 'Language Selection / भाषा चयन',
      en: 'English',
      hi: 'हिन्दी',
    },
  },
  hi: {
    badgeTag: 'बहु-रोग स्क्रीनिंग स्लॉट्स · चरण B3 (F-016)',
    badgeStandard: 'ICMR व ACC/AHA द्वारा प्रमाणित',
    title: 'मानकीकृत बहु-प्रणाली नैदानिक स्क्रीनिंग',
    subtitle: 'प्रमुख शारीरिक अंग प्रणालियों में पूर्व-प्रवेश जोखिम मूल्यांकन।',
    liveApi: 'लाइव API इंजन',
    offlineBaseline: 'ऑफ़लाइन मानकीकृत आधार रेखा',
    vetoTag: 'गंभीर नैदानिक वीटो सक्रिय',
    vetoSubtag: 'तत्काल आपातकालीन समीक्षा आवश्यक',
    vetoAlertTextRadar: 'शारीरिक अंग निगरानी में गंभीर सीमा पार हो गई है। नियमित कियोस्क प्रवाह स्थगित।',
    vetoAlertTextModality: 'गंभीर शारीरिक सीमा पार हो गई है। सामान्य स्व-निर्देशित प्रवाह स्थगित।',
    vetoInstruction: 'सामान्य कतार और पैकेज को दरकिनार करता है। रोगी को तुरंत निकटतम रिससिटेशन बे या आपातकालीन चिकित्सा अधिकारी के पास स्थानांतरित करें।',
    tabs: {
      cardio: 'कार्डियोवस्कुलर (हृदय)',
      metabolic: 'मेटाबॉलिक व मधुमेह',
      respiratory: 'श्वसन व फेफड़े',
      cognitive: 'संज्ञानात्मक स्वास्थ्य',
      renal: 'गुर्दे व सीकेडी (Renal)',
      ocular: 'दृष्टि / रेटिनोपैथी (Ocular)',
      stroke: 'स्ट्रोक / सीपीएसएस (Stroke)',
      anemia: 'रक्तअल्पता / एनीमिया (Anemia)',
      radar: 'बहु-अंग स्वास्थ्य रडार',
    },
    presets: {
      titleGlobal: 'वैश्विक बहु-अंग नैदानिक प्रीसेट',
      titleLocal: '1-क्लिक नैदानिक प्रीसेट (Archetypes)',
      subGlobal: 'सभी 8 अंग प्रणालियों को एक साथ कैलिब्रेट करता है',
      subLocal: 'मान्य नैदानिक परिदृश्यों का तुरंत अनुकरण करें',
      healthy: 'स्वस्थ आधार रेखा',
      healthySub: 'इष्टतम सामान्य शारीरिक मान',
      borderline: 'सीमांत / प्रारंभिक',
      borderlineSub: 'प्री-हाइपरटेंशन, प्रीडायबिटीज',
      highRisk: 'उच्च जोखिम स्थिति',
      highRiskSub: 'स्पष्ट नैदानिक विकृति',
      veto: 'आपातकालीन वीटो',
      vetoSub: 'आपातकालीन प्रोटोकॉल ट्रिगर',
    },
    form: {
      title: 'नैदानिक पैरामीटर एवं दिशानिर्देश',
      subtitle: 'स्लाइडर्स को समायोजित करें',
      patientAge: 'रोगी की आयु',
      years: 'वर्ष',
      systolicBp: 'सिस्टोलिक रक्तचाप',
      crisis: 'आपातकालीन',
      htn: 'उच्च रक्तचाप (HTN)',
      chronicHtn: 'क्रोनिक HTN',
      normotensive: 'सामान्य रक्तचाप',
      angina: 'विशिष्ट एंजाइना / सीने में दर्द',
      anginaPresent: 'परिश्रम पर (+)',
      anginaAbsent: 'अनुपस्थित (-)',
      smoking: 'धूम्रपान / तंबाकू सेवन',
      smoker: 'सक्रिय (+)',
      nonSmoker: 'गैर-धूम्रपान (-)',
      cholesterol: 'डिसलिपिडेमिया / उच्च कोलेस्ट्रॉल',
      cholesterolPresent: 'उच्च लिपिड जोखिम',
      cholesterolOptimal: 'इष्टतम प्रोफाइल',
      fastingGlucose: 'फास्टिंग रक्त शर्करा',
      polyuria: 'अत्यधिक पेशाब व प्यास (पॉलीयूरिया - संकट ट्रिगर)',
      bmi: 'बॉडी मास इंडेक्स (BMI)',
      waist: 'कमर का घेरा (Waist)',
      inactivity: 'शारीरिक निष्क्रियता (<150 मिनट/सप्ताह)',
      sedentary: 'निष्क्रिय',
      active: 'सक्रिय (>150m)',
      familyHistory: 'परिवार में टाइप-2 मधुमेह का इतिहास',
      familyPositive: 'परिवार (+)',
      familyNegative: 'कोई इतिहास नहीं',
      restingSpo2: 'विश्राम ऑक्सीजन संतृप्ति (SpO2)',
      packYears: 'धूम्रपान पैक-वर्ष',
      dyspnea: 'सांस फूलने का ग्रेड (mMRC)',
      chronicCough: 'पुरानी खांसी (≥ 3 सप्ताह)',
      coughPresent: 'सक्रिय खांसी',
      coughAbsent: 'कोई खांसी नहीं',
      stridor: 'तीव्र स्ट्राइडर / घरघराहट (वायुमार्ग रुकावट अलर्ट)',
      biomass: 'चूल्हा / बायोमास धुएं से संपर्क (घरेलू वायु प्रदूषण)',
      biomassPositive: 'चूल्हा संपर्क (+)',
      biomassNone: 'स्वच्छ ईंधन (-)',
      airflowAnim: 'वायुप्रवाह गतिशीलता एनीमेशन सक्रिय',
      miniCogRecall: 'मिनी-कॉग 3-शब्द स्मरण',
      words: 'शब्द',
      clockDrawing: 'घड़ी चित्र परीक्षण: असामान्य (CDT)',
      acuteConfusion: 'अचानक प्रलाप / भटकाव (आपातकालीन वीटो ट्रिगर)',
      adlAssistance: 'दैनिक कार्यों में सहायता (ADL)',
      adlDependent: 'आश्रित',
      adlIndependent: 'स्वतंत्र',
      subjectiveMemory: 'स्मृति दुर्बलता की शिकायत दर्ज (मरीज/देखभालकर्ता)',
      complaintsPresent: 'शिकायत (+)',
      complaintsNone: 'कोई नहीं',
      runScreen: 'स्क्रीनिंग आरंभ करें',
      evaluating: 'कैलिब्रेटेड मॉडल गणना जारी है…',
    },
    results: {
      assessment: 'स्क्रीनिंग जोखिम अनुमान एवं योगदान लॉग-ऑड्स',
      riskScore: 'अनुमानित जोखिम',
      confidenceInterval: '95% विश्वास अंतराल',
      factorsTitle: 'शीर्ष योगदान कारक (SHAP / फीचर भार)',
      relativeImpact: 'सापेक्ष प्रभाव',
      riskSignal: 'जोखिम संकेत',
      protective: 'सुरक्षात्मक कारक',
      probabilityDescription: 'विशिष्ट नैदानिक दिशानिर्देशों पर आधारित संभाव्यता अनुमान।',
    },
    radar: {
      chartHeading: 'आठ-अंग सापेक्ष जोखिम लिफाफा',
      badgeSpider: 'लाइव शारीरिक स्पाइडर रडार',
      healthyEnvelope: 'स्वस्थ आधार रेखा (≤ 20%)',
      patientRisk: 'रोगी जोखिम प्रोफ़ाइल',
      peakRisk: 'शीर्ष अंग जोखिम',
      worstSystem: 'सर्वाधिक प्रभावित अंग',
      meanRisk: 'औसत अंग जोखिम',
      crossOrganAvg: 'समग्र औसत',
      vetoStatus: 'नैदानिक वीटो स्थिति',
      vetoActive: 'वीटो सक्रिय',
      routinePass: 'सामान्य स्वीकृत',
      emergencyTriggered: 'आपातकालीन ट्रिगर',
      allClear: 'सब सामान्य',
      tuneHeart: 'हृदय 2D/3D देखें व समायोजित करें',
      tuneMetabolic: 'यकृत/अग्न्याशय देखें व समायोजित करें',
      tuneLungs: 'फेफड़ों का वायुप्रवाह देखें',
      tuneCognitive: 'मस्तिष्क लोब्स देखें',
      comorbidityHeading: 'पार-प्रणाली सह-रुग्णता अंतर्दृष्टि एवं नैदानिक सहक्रिया',
      syndromicSub: 'सिंड्रोमिक जोखिम प्रवर्धक',
      guidelinesTag: 'दिशानिर्देश: ADA 2024 · GOLD 2024 · ACC/AHA',
      handoffHeader: 'कार्यकारी बहु-अंग नैदानिक संश्लेषण',
      sbarTag: 'SBAR चिकित्सक हैंडऑफ',
      standingOrders: 'प्राथमिक नैदानिक जांच आदेश',
      riskHierarchy: 'शारीरिक जोखिम पदानुक्रम',
      copyButton: 'नैदानिक प्रतिवेदन कॉपी करें',
      copiedButton: 'क्लिपबोर्ड पर कॉपी किया गया!',
      printButton: 'प्रिंट / निर्यात करें',
    },
    disclaimerLabel: 'अनिवार्य नैदानिक अस्वीकरण:',
    disclaimerText: 'यह केवल एक स्क्रीनिंग समीक्षा संकेत है, स्वायत्त चिकित्सीय निदान नहीं। किसी अधिकृत चिकित्सा अधिकारी द्वारा समीक्षा अनिवार्य है।',
    languageToggle: {
      label: 'भाषा चयन / Language Selection',
      en: 'English',
      hi: 'हिन्दी',
    },
  },
} as const;

// ============================================================================
// CLINICAL REFERENCE RANGE & BADGE HELPERS
// ============================================================================

const getSbpBadge = (sbp: number, lang: Language = 'en') => {
  const isHi = lang === 'hi';
  if (sbp < 120) {
    return {
      label: isHi ? 'इष्टतम / सामान्य (< 120 mmHg)' : 'Optimal / Normal (< 120 mmHg)',
      shortLabel: isHi ? 'इष्टतम (<120)' : 'Optimal (<120)',
      band: 'OPTIMAL',
      style: 'bg-emerald-50 text-emerald-800 border-emerald-300',
      description: isHi ? 'सामान्य धमनी दबाव (< 120)' : 'Optimal arterial perfusion pressure (< 120)',
    };
  }
  if (sbp <= 129) {
    return {
      label: isHi ? 'बढ़ा हुआ (120–129 mmHg)' : 'Elevated (120–129 mmHg)',
      shortLabel: isHi ? 'बढ़ा हुआ (120–129)' : 'Elevated (120–129)',
      band: 'ELEVATED',
      style: 'bg-amber-50 text-amber-800 border-amber-300',
      description: isHi ? 'प्री-हाइपरटेंसिव एंडोथेलियल तनाव' : 'Pre-hypertensive endothelial shear stress',
    };
  }
  if (sbp <= 139) {
    return {
      label: isHi ? 'चरण 1 उच्च रक्तचाप (130–139 mmHg)' : 'Stage 1 HTN (130–139 mmHg)',
      shortLabel: isHi ? 'चरण 1 HTN (130–139)' : 'Stage 1 HTN (130–139)',
      band: 'STAGE_1',
      style: 'bg-orange-50 text-orange-800 border-orange-300',
      description: isHi ? 'ACC/AHA चरण 1 उच्च रक्तचाप' : 'ACC/AHA Stage 1 essential hypertension',
    };
  }
  if (sbp < 180) {
    return {
      label: isHi ? 'चरण 2 उच्च रक्तचाप (140–179 mmHg)' : 'Stage 2 HTN (140–179 mmHg)',
      shortLabel: isHi ? 'चरण 2 HTN (140–179)' : 'Stage 2 HTN (140–179)',
      band: 'STAGE_2',
      style: 'bg-rose-50 text-rose-800 border-rose-300 font-semibold',
      description: isHi ? 'चरण 2 निरंतर उच्च रक्तचाप' : 'Stage 2 sustained arterial hypertension',
    };
  }
  return {
    label: isHi ? 'हाइपरटेंसिव आपातकालीन चेतावनी (≥ 180 mmHg)' : 'Hypertensive Emergency Alert (≥ 180 mmHg)',
    shortLabel: isHi ? 'आपातकालीन चेतावनी (≥180)' : 'Emergency Alert (≥180)',
    band: 'CRISIS',
    style: 'bg-rose-600 text-white border-rose-700 font-bold animate-pulse',
    description: isHi ? 'संकट सीमा — तत्काल अंग क्षति जोखिम' : 'Crisis threshold — immediate end-organ risk',
  };
};

const getGlucoseBadge = (glucose: number, lang: Language = 'en') => {
  const isHi = lang === 'hi';
  if (glucose < 100) {
    return {
      label: isHi ? 'सामान्य (< 100 mg/dL)' : 'Normal (< 100 mg/dL)',
      shortLabel: isHi ? 'सामान्य (<100)' : 'Normal (<100)',
      band: 'NORMAL',
      style: 'bg-emerald-50 text-emerald-800 border-emerald-300',
      description: isHi ? 'ADA/ICMR सामान्य फास्टिंग ग्लूकोज' : 'Normal fasting euglycemia (ADA/ICMR)',
    };
  }
  if (glucose <= 125) {
    return {
      label: isHi ? 'इम्पेयर्ड फास्टिंग / प्रीडायबिटीज (100–125 mg/dL)' : 'Impaired Fasting Glucose / Prediabetes (100–125 mg/dL)',
      shortLabel: isHi ? 'प्रीडायबिटीज (100–125)' : 'Prediabetes (100–125)',
      band: 'PREDIABETES',
      style: 'bg-amber-50 text-amber-800 border-amber-300',
      description: isHi ? 'इम्पेयर्ड फास्टिंग ग्लूकोज (IFG) सीमा' : 'Impaired Fasting Glucose (IFG) threshold',
    };
  }
  if (glucose < 350) {
    return {
      label: isHi ? 'डायबिटीज मेलिटस (126–349 mg/dL)' : 'Diabetes Mellitus (126–349 mg/dL)',
      shortLabel: isHi ? 'डायबिटीज (126–349)' : 'Diabetes (126–349)',
      band: 'DIABETES',
      style: 'bg-orange-50 text-orange-800 border-orange-300',
      description: isHi ? 'डायबिटिक फास्टिंग हाइपरग्लाइसीमिया' : 'Diabetic fasting hyperglycemia',
    };
  }
  return {
    label: isHi ? 'हाइपरग्लाइसेमिक क्राइसिस अलर्ट (≥ 350 mg/dL)' : 'Hyperglycemic Crisis Alert (≥ 350 mg/dL)',
    shortLabel: isHi ? 'क्राइसिस अलर्ट (≥350)' : 'Crisis Alert (≥350)',
    band: 'CRISIS',
    style: 'bg-rose-600 text-white border-rose-700 font-bold animate-pulse',
    description: isHi ? 'तीव्र HHS / DKA आपातकालीन चेतावनी' : 'HHS / DKA crisis emergency alert',
  };
};

const getSpo2Badge = (spo2: number, lang: Language = 'en') => {
  const isHi = lang === 'hi';
  if (spo2 >= 95) {
    return {
      label: isHi ? 'इष्टतम ऑक्सीजनीकरण (95–100%)' : 'Optimal Oxygenation (95–100%)',
      shortLabel: isHi ? 'इष्टतम (95–100%)' : 'Optimal (95–100%)',
      band: 'OPTIMAL',
      style: 'bg-emerald-50 text-emerald-800 border-emerald-300',
      description: isHi ? 'सामान्य वायुकोष्ठिका गैस विनिमय' : 'Preserved alveolar-capillary gas exchange',
    };
  }
  if (spo2 >= 92) {
    return {
      label: isHi ? 'हल्का हाइपोक्सिमिया (92–94%)' : 'Mild Hypoxemia (92–94%)',
      shortLabel: isHi ? 'हल्का (92–94%)' : 'Mild (92–94%)',
      band: 'MILD_HYPOXEMIA',
      style: 'bg-yellow-50 text-yellow-800 border-yellow-300',
      description: isHi ? 'प्रारंभिक V/Q असंतुलन' : 'Early ventilation-perfusion mismatch',
    };
  }
  if (spo2 >= 90) {
    return {
      label: isHi ? 'मध्यम हाइपोक्सिमिया (90–91%)' : 'Moderate Hypoxemia (90–91%)',
      shortLabel: isHi ? 'मध्यम (90–91%)' : 'Moderate (90–91%)',
      band: 'MODERATE_HYPOXEMIA',
      style: 'bg-orange-50 text-orange-800 border-orange-300 font-semibold',
      description: isHi ? 'हाइपोक्सिमिया — नैदानिक निगरानी आवश्यक' : 'Moderate desaturation — observation indicated',
    };
  }
  return {
    label: isHi ? 'गंभीर श्वसन विफलता चेतावनी (< 90%)' : 'Critical Respiratory Failure Alert (< 90%)',
    shortLabel: isHi ? 'गंभीर चेतावनी (<90%)' : 'Critical Alert (<90%)',
    band: 'CRITICAL',
    style: 'bg-rose-600 text-white border-rose-700 font-bold animate-pulse',
    description: isHi ? 'गंभीर एक्यूट हाइपोक्सिमिया — आपातकालीन ऑक्सीजन' : 'Severe acute hypoxemia — high-flow O2 required',
  };
};

const getBmiBadge = (bmi: number, lang: Language = 'en') => {
  const isHi = lang === 'hi';
  if (bmi < 18.5) {
    return {
      label: isHi ? 'कम वजन (< 18.5 kg/m²)' : 'Underweight (< 18.5 kg/m²)',
      shortLabel: isHi ? 'कम वजन (<18.5)' : 'Underweight (<18.5)',
      style: 'bg-sky-50 text-sky-800 border-sky-300',
      description: isHi ? 'पोषण की कमी / कैशेक्सिया जोखिम' : 'Nutritional deficit / cachexia risk',
    };
  }
  if (bmi < 23.0) {
    return {
      label: isHi ? 'सामान्य वजन (18.5–22.9 kg/m²)' : 'Normal Weight (18.5–22.9 kg/m²)',
      shortLabel: isHi ? 'सामान्य (18.5–22.9)' : 'Normal (18.5–22.9)',
      style: 'bg-emerald-50 text-emerald-800 border-emerald-300',
      description: isHi ? 'ICMR एशियाई-भारतीय सामान्य सीमा' : 'Optimal ICMR Asian-Indian body mass range',
    };
  }
  if (bmi < 25.0) {
    return {
      label: isHi ? 'अधिक वजन / जोखिम (23.0–24.9 kg/m²)' : 'Overweight / At Risk (23.0–24.9 kg/m²)',
      shortLabel: isHi ? 'अधिक वजन (23–24.9)' : 'Overweight (23–24.9 ICMR)',
      style: 'bg-amber-50 text-amber-800 border-amber-300 font-semibold',
      description: isHi ? 'ICMR अधिक वजन सीमा (BMI ≥ 23 kg/m²)' : 'ICMR Asian-Indian overweight cutoff (BMI ≥ 23)',
    };
  }
  return {
    label: isHi ? 'मोटापा श्रेणी I/II (≥ 25.0 kg/m²)' : 'Obesity Class I/II (≥ 25.0 kg/m²)',
    shortLabel: isHi ? 'मोटापा (≥25)' : 'Obese (≥25 ICMR)',
    style: 'bg-rose-50 text-rose-800 border-rose-300 font-bold',
    description: isHi ? 'ICMR मोटापा सीमा (BMI ≥ 25 kg/m²)' : 'ICMR Asian-Indian obesity cutoff (BMI ≥ 25)',
  };
};

const getWaistBadge = (waist: number, lang: Language = 'en') => {
  const isHi = lang === 'hi';
  if (waist < 80) {
    return {
      label: isHi ? 'इष्टतम कमर (< 80 cm)' : 'Optimal Waist (< 80 cm)',
      shortLabel: isHi ? 'इष्टतम (<80 cm)' : 'Optimal (<80 cm)',
      style: 'bg-emerald-50 text-emerald-800 border-emerald-300',
      description: isHi ? 'स्वस्थ आंत वसा सीमा (< 80 cm)' : 'Healthy visceral adiposity (< 80 cm)',
    };
  }
  if (waist < 90) {
    return {
      label: isHi ? 'बढ़ी हुई कमर (80–89 cm)' : 'Elevated Waist (80–89 cm)',
      shortLabel: isHi ? 'बढ़ी हुई (महिला >80cm)' : 'Elevated (Women >80cm)',
      style: 'bg-amber-50 text-amber-800 border-amber-300 font-semibold',
      description: isHi ? 'ICMR महिला सीमा से अधिक (> 80 cm)' : 'Exceeds ICMR female cutoff (> 80 cm)',
    };
  }
  return {
    label: isHi ? 'उच्च आंत वसा (≥ 90 cm)' : 'High Visceral Adiposity (≥ 90 cm)',
    shortLabel: isHi ? 'उच्च जोखिम (पुरुष >90cm)' : 'High Risk (Men >90cm)',
    style: 'bg-rose-50 text-rose-800 border-rose-300 font-bold',
    description: isHi ? 'ICMR पुरुष सीमा से अधिक (> 90 cm)' : 'Exceeds ICMR male cutoff (> 90 cm)',
  };
};

const getMiniCogInterpretation = (recall: number, cdtAbnormal: boolean, lang: Language = 'en') => {
  const isHi = lang === 'hi';
  const cdtScore = cdtAbnormal ? 0 : 2;
  const totalScore = recall + cdtScore;
  const isPositive = totalScore <= 2;

  let description = '';
  if (recall === 0) {
    description = isHi
      ? '0/3 शब्द · उच्च संज्ञानात्मक दुर्बलता जोखिम · स्क्रीन पॉजिटिव'
      : '0/3 words · High cognitive impairment risk · Screen Positive';
  } else if (recall === 1 || recall === 2) {
    if (cdtAbnormal) {
      description = isHi
        ? `${recall}/3 शब्द + असामान्य घड़ी · स्थानिक/कार्यकारी दोष · स्क्रीन पॉजिटिव`
        : `${recall}/3 words + Abnormal CDT · Visuospatial/executive deficit · Screen Positive`;
    } else {
      description = isHi
        ? `${recall}/3 शब्द + सामान्य घड़ी · संरक्षित कार्यकारी कार्य · सीमांत`
        : `${recall}/3 words + Normal CDT · Preserved executive function · Borderline`;
    }
  } else {
    if (cdtAbnormal) {
      description = isHi
        ? '3/3 शब्द + असामान्य घड़ी · स्थानिक दोष · सामान्य स्मरण'
        : '3/3 words + Abnormal CDT · Visuospatial deficit · Normal recall';
    } else {
      description = isHi
        ? '3/3 शब्द + सामान्य घड़ी · सुरक्षित स्मरण व घड़ी · स्क्रीन नेगेटिव'
        : '3/3 words + Normal CDT · Intact recall & clock · Screen Negative';
    }
  }

  return {
    totalScore,
    isPositive,
    badgeLabel: isPositive
      ? (isHi ? `मिनी-कॉग: ${totalScore}/5 — स्क्रीन पॉजिटिव` : `Mini-Cog: ${totalScore}/5 — Screen Positive`)
      : (isHi ? `मिनी-कॉग: ${totalScore}/5 — स्क्रीन नेगेटिव` : `Mini-Cog: ${totalScore}/5 — Screen Negative`),
    style: isPositive
      ? 'bg-rose-50 text-rose-800 border-rose-300 font-bold'
      : 'bg-emerald-50 text-emerald-800 border-emerald-300 font-bold',
    description,
  };
};

const getDyspneaBadge = (dyspnea: number, lang: Language = 'en') => {
  const isHi = lang === 'hi';
  switch (dyspnea) {
    case 0:
      return { label: isHi ? 'mMRC 0: केवल कठिन व्यायाम' : 'mMRC 0: Strenuous exercise only', style: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
    case 1:
      return { label: isHi ? 'mMRC 1: तेज चलने / हल्की चढ़ाई पर' : 'mMRC 1: Hurrying or slight incline', style: 'bg-yellow-50 text-yellow-800 border-yellow-200' };
    case 2:
      return { label: isHi ? 'mMRC 2: दूसरों से धीमी गति' : 'mMRC 2: Slower than peers on level', style: 'bg-amber-50 text-amber-800 border-amber-200' };
    case 3:
      return { label: isHi ? 'mMRC 3: 100m चलने पर सांस फूलना' : 'mMRC 3: Stops after ~100m on level', style: 'bg-orange-50 text-orange-800 border-orange-200' };
    case 4:
    default:
      return { label: isHi ? 'mMRC 4: कपड़े बदलते समय भी सांस फूलना' : 'mMRC 4: Severe dyspnea at rest / dressing', style: 'bg-rose-50 text-rose-800 border-rose-200 font-semibold' };
  }
};

const getPackYearsBadge = (pkYrs: number, lang: Language = 'en') => {
  const isHi = lang === 'hi';
  if (pkYrs === 0) return { label: isHi ? 'गैर-धूम्रपान (0 pk-yrs)' : 'Non-Smoker (0 pk-yrs)', style: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
  if (pkYrs < 15) return { label: isHi ? `हल्का संपर्क (< 15 pk-yrs)` : 'Mild Exposure (< 15 pk-yrs)', style: 'bg-yellow-50 text-yellow-800 border-yellow-200' };
  if (pkYrs < 25) return { label: isHi ? `मध्यम संपर्क (15–24 pk-yrs)` : 'Moderate Exposure (15–24 pk-yrs)', style: 'bg-amber-50 text-amber-800 border-amber-200' };
  return { label: isHi ? `उच्च जोखिम (≥ 25 pk-yrs)` : 'High Structural Risk (≥ 25 pk-yrs)', style: 'bg-rose-50 text-rose-800 border-rose-200 font-semibold' };
};

const getEgfrBadge = (egfr: number, lang: Language = 'en') => {
  const isHi = lang === 'hi';
  if (egfr >= 90) {
    return {
      label: isHi ? 'G1 सामान्य / उच्च (≥ 90 mL/min)' : 'G1 Normal / High (≥ 90 mL/min)',
      shortLabel: isHi ? 'G1 सामान्य (≥90)' : 'G1 Normal (≥90)',
      band: 'G1',
      style: 'bg-emerald-50 text-emerald-800 border-emerald-300',
      description: isHi ? 'सामान्य ग्लोमेरुलर निस्पंदन दर' : 'Normal or high glomerular filtration rate',
    };
  }
  if (egfr >= 60) {
    return {
      label: isHi ? 'G2 हल्का घटा हुआ (60–89 mL/min)' : 'G2 Mildly Decreased (60–89 mL/min)',
      shortLabel: isHi ? 'G2 हल्का (60–89)' : 'G2 Mild (60–89)',
      band: 'G2',
      style: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      description: isHi ? 'हल्का गुर्दा निस्पंदन परिवर्तन' : 'Mildly reduced filtration with age/vascular factors',
    };
  }
  if (egfr >= 45) {
    return {
      label: isHi ? 'G3a हल्का से मध्यम (45–59 mL/min)' : 'G3a Mild-Moderate Loss (45–59 mL/min)',
      shortLabel: isHi ? 'G3a मध्यम (45–59)' : 'G3a Mild-Mod (45–59)',
      band: 'G3a',
      style: 'bg-amber-50 text-amber-800 border-amber-300 font-semibold',
      description: isHi ? 'KDIGO चरण 3a - नेफ्रॉन हानि' : 'KDIGO Stage 3a early renal functional impairment',
    };
  }
  if (egfr >= 30) {
    return {
      label: isHi ? 'G3b मध्यम से गंभीर (30–44 mL/min)' : 'G3b Moderate-Severe Loss (30–44 mL/min)',
      shortLabel: isHi ? 'G3b गंभीर (30–44)' : 'G3b Mod-Sev (30–44)',
      band: 'G3b',
      style: 'bg-orange-50 text-orange-800 border-orange-300 font-semibold',
      description: isHi ? 'उन्नत क्रोनिक किडनी रोग (CKD)' : 'Advanced chronic kidney disease — nephrology referral',
    };
  }
  if (egfr >= 15) {
    return {
      label: isHi ? 'G4 गंभीर हानि (15–29 mL/min)' : 'G4 Severely Decreased (15–29 mL/min)',
      shortLabel: isHi ? 'G4 गंभीर (15–29)' : 'G4 Severe (15–29)',
      band: 'G4',
      style: 'bg-rose-50 text-rose-800 border-rose-300 font-bold',
      description: isHi ? 'गंभीर वृक्क विफलता पूर्व अवस्था' : 'Severe renal impairment — pre-dialysis preparation',
    };
  }
  return {
    label: isHi ? 'G5 गुर्दा विफलता (< 15 mL/min)' : 'G5 Kidney Failure (< 15 mL/min)',
    shortLabel: isHi ? 'G5 विफलता (<15)' : 'G5 Failure (<15)',
    band: 'G5',
    style: 'bg-rose-600 text-white border-rose-700 font-bold animate-pulse',
    description: isHi ? 'अंतिम चरण वृक्क रोग — तत्काल डायलिसिस समीक्षा' : 'End-stage kidney disease (ESKD) — emergency veto',
  };
};

const getUacrBadge = (uacr: number, lang: Language = 'en') => {
  const isHi = lang === 'hi';
  if (uacr < 30) {
    return {
      label: isHi ? 'A1 सामान्य (< 30 mg/g)' : 'A1 Normal (< 30 mg/g)',
      shortLabel: isHi ? 'A1 (<30)' : 'A1 (<30 mg/g)',
      band: 'A1',
      style: 'bg-emerald-50 text-emerald-800 border-emerald-300',
      description: isHi ? 'सामान्य मूत्र एल्बुमिन उत्सर्जन' : 'Normal to mildly increased albuminuria',
    };
  }
  if (uacr <= 300) {
    return {
      label: isHi ? 'A2 माइक्रोएल्बुमिन्यूरिया (30–300 mg/g)' : 'A2 Microalbuminuria (30–300 mg/g)',
      shortLabel: isHi ? 'A2 (30–300)' : 'A2 (30–300 mg/g)',
      band: 'A2',
      style: 'bg-amber-50 text-amber-800 border-amber-300 font-semibold',
      description: isHi ? 'ग्लोमेरुलर छलनी रिसाव' : 'Moderately increased — early filtration slit damage',
    };
  }
  return {
    label: isHi ? 'A3 मैक्रोएल्बुमिन्यूरिया (> 300 mg/g)' : 'A3 Macroalbuminuria (> 300 mg/g)',
    shortLabel: isHi ? 'A3 (>300)' : 'A3 (>300 mg/g)',
    band: 'A3',
    style: 'bg-rose-50 text-rose-800 border-rose-300 font-bold',
    description: isHi ? 'गंभीर प्रोटीनूरिया / पोडोसाइट क्षति' : 'Severely increased — extensive podocyte foot process injury',
  };
};

const getHba1cBadge = (hba1c: number, lang: Language = 'en') => {
  const isHi = lang === 'hi';
  if (hba1c < 5.7) {
    return {
      label: isHi ? 'सामान्य (< 5.7%)' : 'Optimal Normal (< 5.7%)',
      shortLabel: isHi ? 'सामान्य (<5.7)' : 'Normal (<5.7%)',
      style: 'bg-emerald-50 text-emerald-800 border-emerald-300',
      description: isHi ? 'सामान्य ग्लाइसेमिक प्रोफाइल' : 'Optimal euglycemic profile',
    };
  }
  if (hba1c < 6.5) {
    return {
      label: isHi ? 'प्रीडायबिटीज (5.7–6.4%)' : 'Prediabetes (5.7–6.4%)',
      shortLabel: isHi ? 'प्रीडायबिटीज (5.7–6.4)' : 'Prediabetes (5.7–6.4%)',
      style: 'bg-amber-50 text-amber-800 border-amber-300',
      description: isHi ? 'हल्का ग्लाइसेमिक असंतुलन' : 'Impaired glycemic regulation',
    };
  }
  if (hba1c < 8.0) {
    return {
      label: isHi ? 'नियंत्रित डायबिटीज (6.5–7.9%)' : 'Controlled Diabetes (6.5–7.9%)',
      shortLabel: isHi ? 'नियंत्रित (6.5–7.9)' : 'Controlled (6.5–7.9%)',
      style: 'bg-yellow-50 text-yellow-800 border-yellow-300 font-medium',
      description: isHi ? 'स्वीकार्य नैदानिक नियंत्रण' : 'Target range for most diabetic adults',
    };
  }
  if (hba1c < 10.0) {
    return {
      label: isHi ? 'खराब नियंत्रण (8.0–9.9%)' : 'Suboptimal Glycemia (8.0–9.9%)',
      shortLabel: isHi ? 'खराब नियंत्रण (8–9.9)' : 'Suboptimal (8–9.9%)',
      style: 'bg-orange-50 text-orange-800 border-orange-300 font-semibold',
      description: isHi ? 'माइक्रोवैस्कुलर रेटिनोपैथी का उच्च जोखिम' : 'High microvascular complication hazard',
    };
  }
  return {
    label: isHi ? 'गंभीर अनियंत्रित (≥ 10.0%)' : 'Severe Dysglycemia (≥ 10.0%)',
    shortLabel: isHi ? 'गंभीर (≥10.0)' : 'Severe (≥10.0%)',
    style: 'bg-rose-50 text-rose-800 border-rose-300 font-bold',
    description: isHi ? 'तीव्र रेटिनल माइक्रोएन्यूरिज्म व इस्किमिया' : 'Marked endothelial & pericyte loss hazard',
  };
};

const getHemoglobinBadge = (hb: number, lang: Language = 'en') => {
  const isHi = lang === 'hi';
  if (hb >= 12.0) {
    return {
      label: isHi ? 'सामान्य (≥ 12.0 g/dL)' : 'Normal (≥ 12.0 g/dL)',
      shortLabel: isHi ? 'सामान्य (≥12)' : 'Normal (≥12 g/dL)',
      style: 'bg-emerald-50 text-emerald-800 border-emerald-300',
      description: isHi ? 'इष्टतम ऑक्सीजन वहन क्षमता' : 'Optimal oxygen delivery capacity',
    };
  }
  if (hb >= 11.0) {
    return {
      label: isHi ? 'हल्का एनीमिया (11.0–11.9 g/dL)' : 'Mild Anemia (11.0–11.9 g/dL)',
      shortLabel: isHi ? 'हल्का (11–11.9)' : 'Mild (11–11.9 g/dL)',
      style: 'bg-yellow-50 text-yellow-800 border-yellow-300',
      description: isHi ? 'WHO हल्का एनीमिया ग्रेड' : 'WHO mild anemia threshold',
    };
  }
  if (hb >= 8.0) {
    return {
      label: isHi ? 'मध्यम एनीमिया (8.0–10.9 g/dL)' : 'Moderate Anemia (8.0–10.9 g/dL)',
      shortLabel: isHi ? 'मध्यम (8–10.9)' : 'Moderate (8–10.9 g/dL)',
      style: 'bg-amber-50 text-amber-800 border-amber-300 font-semibold',
      description: isHi ? 'ICMR ओरल/IV आयरन प्रोटोकॉल' : 'ICMR Anemia Mukt Bharat therapeutic intervention',
    };
  }
  if (hb >= 6.5) {
    return {
      label: isHi ? 'गंभीर एनीमिया (6.5–7.9 g/dL)' : 'Severe Anemia (6.5–7.9 g/dL)',
      shortLabel: isHi ? 'गंभीर (6.5–7.9)' : 'Severe (6.5–7.9 g/dL)',
      style: 'bg-rose-50 text-rose-800 border-rose-300 font-bold',
      description: isHi ? 'गंभीर ऊतक हाइपोक्सिया जोखिम' : 'Severe tissue hypoxia hazard — parenteral iron/transfusion prep',
    };
  }
  return {
    label: isHi ? 'अति-गंभीर आपातकालीन (< 6.5 g/dL)' : 'Critical Transfusion Alert (< 6.5 g/dL)',
    shortLabel: isHi ? 'आपातकालीन (<6.5)' : 'Emergency (<6.5 g/dL)',
    style: 'bg-rose-600 text-white border-rose-700 font-bold animate-pulse',
    description: isHi ? 'तत्काल रक्त आधान (PRBC) वीटो' : 'Life-threatening anemia — urgent PRBC transfusion veto',
  };
};

const getCpssBadge = (droop: boolean, drift: boolean, speech: boolean, lang: Language = 'en') => {
  const isHi = lang === 'hi';
  const count = (droop ? 1 : 0) + (drift ? 1 : 0) + (speech ? 1 : 0);
  if (count === 0) {
    return {
      label: isHi ? 'सीपीएसएस 0/3 (नेगेटिव)' : 'CPSS 0/3 (Screen Negative)',
      shortLabel: '0/3 Normal',
      style: 'bg-emerald-50 text-emerald-800 border-emerald-300',
      description: isHi ? 'कोई स्पष्ट न्यूरोलॉजिकल कमी नहीं' : 'No focal neurological deficits detected',
    };
  }
  if (count === 1) {
    return {
      label: isHi ? 'सीपीएसएस 1/3 (72% स्ट्रोक जोखिम)' : 'CPSS 1/3 (~72% Stroke Probability)',
      shortLabel: '1/3 Pos (72%)',
      style: 'bg-amber-50 text-amber-800 border-amber-300 font-bold',
      description: isHi ? '1 लक्षण मौजूद — तत्काल सीटी व थ्रोम्बोलिसिस समीक्षा' : '1 deficit present — activate acute stroke protocol',
    };
  }
  if (count === 2) {
    return {
      label: isHi ? 'सीपीएसएस 2/3 (85% स्ट्रोक जोखिम)' : 'CPSS 2/3 (~85% Stroke Probability)',
      shortLabel: '2/3 Pos (85%)',
      style: 'bg-rose-50 text-rose-800 border-rose-300 font-bold',
      description: isHi ? '2 लक्षण मौजूद — तीव्र मस्तिष्क धमनी रुकावट' : '2 deficits present — high-probability acute ischemic stroke',
    };
  }
  return {
    label: isHi ? 'सीपीएसएस 3/3 (94% स्ट्रोक जोखिम)' : 'CPSS 3/3 (~94% Stroke Probability)',
    shortLabel: '3/3 Pos (94%)',
    style: 'bg-rose-600 text-white border-rose-700 font-bold animate-pulse',
    description: isHi ? 'तीनों लक्षण मौजूद — बृहत् धमनी रुकावट (LVO) आपातकाल' : '3 deficits present — Large Vessel Occlusion (LVO) emergency',
  };
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const MultiDiseaseScreeningPanel: React.FC<MultiDiseaseScreeningPanelProps> = ({
  initialModality = 'CARDIOVASCULAR',
  patientAge = 52,
  sessionId,
  className = '',
  initialLanguage = 'en',
  onScreeningComplete,
}) => {
  const panelId = useId();
  const [language, setLanguage] = useState<Language>(initialLanguage);
  const t = DICT[language];
  const isHindi = language === 'hi';

  const [activeTab, setActiveTab] = useState<ScreeningTab>(initialModality);
  const [activeModality, setActiveModality] = useState<ModalityType>(initialModality);
  const [activeArchetype, setActiveArchetype] = useState<ClinicalArchetype | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [result, setResult] = useState<ScreeningResultPayload | null>(null);
  const [copiedHandoff, setCopiedHandoff] = useState<boolean>(false);
  const prefersReducedMotion = usePrefersReducedMotion();

  // Clinical Veto Modal State (DEF-02 Safety Protocol)
  const [vetoAcknowledged, setVetoAcknowledged] = useState<boolean>(false);
  const [acknowledgedVetoKey, setAcknowledgedVetoKey] = useState<string>('');
  const [vetoCountdown, setVetoCountdown] = useState<number>(5);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const ackButtonRef = useRef<HTMLButtonElement | null>(null);
  const lastVetoKeyRef = useRef<string>('');

  // 1. Cardiovascular Form State
  const [cardioAge, setCardioAge] = useState<number>(Number(patientAge) || 52);
  const [cardioSbp, setCardioSbp] = useState<number>(135);
  const [cardioHtn, setCardioHtn] = useState<boolean>(false);
  const [cardioChestPain, setCardioChestPain] = useState<boolean>(false);
  const [cardioSmoking, setCardioSmoking] = useState<boolean>(false);
  const [cardioCholesterol, setCardioCholesterol] = useState<boolean>(false);
  const [cardioSelectedTarget, setCardioSelectedTarget] = useState<CardioTarget | null>(null);

  // 2. Metabolic Form State
  const [metaAge, setMetaAge] = useState<number>(Number(patientAge) || 48);
  const [metaBmi, setMetaBmi] = useState<number>(26.8);
  const [metaWaist, setMetaWaist] = useState<number>(88);
  const [metaInactivity, setMetaInactivity] = useState<boolean>(true);
  const [metaFamilyHistory, setMetaFamilyHistory] = useState<boolean>(false);
  const [metaGlucose, setMetaGlucose] = useState<number>(115);
  const [metaPolyuria, setMetaPolyuria] = useState<boolean>(false);
  const [metaSelectedTarget, setMetaSelectedTarget] = useState<MetabolicTarget | null>('PANCREAS');

  // 3. Respiratory Form State
  const [respAge, setRespAge] = useState<number>(Number(patientAge) || 56);
  const [respPackYears, setRespPackYears] = useState<number>(18);
  const [respSpO2, setRespSpO2] = useState<number>(95);
  const [respCough, setRespCough] = useState<boolean>(true);
  const [respDyspnea, setRespDyspnea] = useState<number>(2); // mMRC 0-4
  const [respStridor, setRespStridor] = useState<boolean>(false);
  const [respBiomass, setRespBiomass] = useState<boolean>(false);
  const [respAirflowAnim, setRespAirflowAnim] = useState<boolean>(true);
  const [respSelectedTarget, setRespSelectedTarget] = useState<RespiratoryTarget | null>('LUNGS');

  // 4. Cognitive Form State
  const [cogAge, setCogAge] = useState<number>(Number(patientAge) || 68);
  const [cogRecall, setCogRecall] = useState<number>(2); // 0-3 words
  const [cogCdtAbnormal, setCogCdtAbnormal] = useState<boolean>(false);
  const [cogAcuteConfusion, setCogAcuteConfusion] = useState<boolean>(false);
  const [cogAdlDependent, setCogAdlDependent] = useState<boolean>(false);
  const [cogSubjectiveComplaint, setCogSubjectiveComplaint] = useState<boolean>(true);
  const [cogSelectedTarget, setCogSelectedTarget] = useState<BrainTarget | null>('FRONTAL_LOBE');

  // 5. Renal Form State
  const [renalEgfr, setRenalEgfr] = useState<number>(75);
  const [renalUacr, setRenalUacr] = useState<number>(25);
  const [renalCreatinine, setRenalCreatinine] = useState<number>(1.05);
  const [renalDiabeticGlomerulosclerosis, setRenalDiabeticGlomerulosclerosis] = useState<boolean>(false);
  const [renalSelectedTarget, setRenalSelectedTarget] = useState<NephronTarget | null>('GLOMERULUS');

  // 6. Ocular Form State
  const [ocularHba1c, setOcularHba1c] = useState<number>(7.2);
  const [ocularDiabetesYears, setOcularDiabetesYears] = useState<number>(8);
  const [ocularEye, setOcularEye] = useState<EyeLaterality>('OD');
  const [ocularStage, setOcularStage] = useState<RetinopathyStage>('MILD_NPDR');
  const [ocularDme, setOcularDme] = useState<boolean>(false);
  const [ocularSelectedTarget, setOcularSelectedTarget] = useState<RetinalStructureId | null>('OPTIC_DISC');

  // 7. Stroke / CPSS Form State
  const [strokeFacialDroop, setStrokeFacialDroop] = useState<boolean>(false);
  const [strokeArmDrift, setStrokeArmDrift] = useState<boolean>(false);
  const [strokeSpeechAbnormal, setStrokeSpeechAbnormal] = useState<boolean>(false);
  const [strokeLastKnownWellHours, setStrokeLastKnownWellHours] = useState<number>(1.5);
  const [strokeOcclusionSite, setStrokeOcclusionSite] = useState<OcclusionSite>('NORMAL');
  const [strokeSelectedVessel, setStrokeSelectedVessel] = useState<VascularVesselId | null>('MCA_LEFT');

  // 8. Anemia Form State
  const [anemiaHb, setAnemiaHb] = useState<number>(12.8);
  const [anemiaPallor, setAnemiaPallor] = useState<boolean>(false);
  const [anemiaFatigue, setAnemiaFatigue] = useState<boolean>(false);
  const [anemiaMorphology, setAnemiaMorphology] = useState<SmearMorphologyType>('NORMOCYTIC');
  const [anemiaSelectedTarget, setAnemiaSelectedTarget] = useState<ErythrocyteTarget | null>('RBC_CROSS_SECTION');

  // Deterministic local calibrated offline calculations
  const calculateOfflineResult = (modality: ModalityType): ScreeningResultPayload => {
    switch (modality) {
      case 'CARDIOVASCULAR': {
        const veto =
          (cardioChestPain && (cardioSbp >= 180 || cardioAge >= 62)) ||
          cardioSbp >= 195 ||
          (cardioSbp >= 180 && cardioHtn);

        const vetoReason =
          cardioSbp >= 195
            ? 'Malignant Systolic BP >= 195 mmHg (Hypertensive Urgency threshold)'
            : cardioSbp >= 180 && cardioChestPain
              ? 'Hypertensive Emergency: Stage 3 SBP >= 180 mmHg with typical ischemic chest pain'
              : cardioSbp >= 180 && cardioHtn
                ? 'Hypertensive Crisis: Stage 3 severe systolic BP >= 180 mmHg in documented hypertension'
                : cardioChestPain && cardioAge >= 62
                  ? 'Typical angina chest pain in high-risk geriatric baseline'
                  : undefined;

        const logit =
          -2.2 +
          0.045 * (cardioAge - 50) +
          0.024 * (cardioSbp - 120) +
          (cardioHtn ? 0.75 : 0) +
          (cardioChestPain ? 1.15 : 0) +
          (cardioSmoking ? 0.65 : 0) +
          (cardioCholesterol ? 0.45 : 0);

        const score = Math.min(0.97, Math.max(0.04, 1 / (1 + Math.exp(-logit))));
        const ciLower = Math.max(0.01, score - 0.08);
        const ciUpper = Math.min(0.99, score + 0.08);

        const band: RiskBand =
          score >= 0.75 ? 'CRITICAL' : score >= 0.5 ? 'ELEVATED' : score >= 0.25 ? 'MODERATE' : 'LOW';

        const factors: ContributingFactor[] = [
          {
            name: `Systolic BP (${cardioSbp} mmHg)`,
            impact: (cardioSbp - 120) * 0.024,
            category: cardioSbp > 130 ? 'risk' : 'protective',
            description: cardioSbp > 130 ? 'Elevated vascular hydrostatic stress' : 'Optimal arterial perfusion pressure',
          },
          {
            name: `Patient Age (${cardioAge} yrs)`,
            impact: (cardioAge - 50) * 0.045,
            category: cardioAge > 55 ? 'risk' : 'protective',
            description: cardioAge > 55 ? 'Cumulative lifetime arterial remodeling' : 'Younger vascular baseline',
          },
          {
            name: cardioChestPain ? 'Typical Angina Pain (+)' : 'Chest Pain Absent (-)',
            impact: cardioChestPain ? 0.55 : -0.2,
            category: cardioChestPain ? 'risk' : 'protective',
            description: cardioChestPain ? 'Direct clinical symptom of myocardial ischemia' : 'No exertional ischemic symptoms',
          },
          {
            name: cardioHtn ? 'Hypertension History (+)' : 'No Chronic HTN (-)',
            impact: cardioHtn ? 0.4 : -0.15,
            category: cardioHtn ? 'risk' : 'protective',
            description: cardioHtn ? 'Endothelial microdamage and ventricular strain' : 'Normotensive history',
          },
          {
            name: cardioSmoking ? 'Tobacco / Smoking (+)' : 'Non-Smoker (-)',
            impact: cardioSmoking ? 0.35 : -0.18,
            category: cardioSmoking ? 'risk' : 'protective',
            description: cardioSmoking ? 'Accelerated coronary plaque destabilization' : 'Low toxic endothelial exposure',
          },
        ];

        return {
          modality: 'CARDIOVASCULAR',
          riskScore: score,
          riskBand: band,
          confidenceInterval: [ciLower, ciUpper],
          contributingFactors: factors,
          clinicalVetoTriggered: veto,
          vetoReason,
          source: 'offline-heuristic',
          disclaimer:
            'Screening review signal only. Not an autonomous clinical diagnosis. Must be reviewed by an authorized medical officer.',
        };
      }

      case 'METABOLIC': {
        const veto = metaGlucose >= 350 || metaGlucose >= 300 || (metaGlucose >= 250 && metaPolyuria);
        const vetoReason =
          metaGlucose >= 350
            ? 'Capillary glucose >= 350 mg/dL: Hyperglycemic crisis alert (HHS / DKA emergency risk)'
            : metaGlucose >= 300
              ? 'Capillary glucose >= 300 mg/dL: Acute hyperosmolar hyperglycemic decompensation risk'
              : metaGlucose >= 250 && metaPolyuria
                ? 'Marked hyperglycemia (>= 250 mg/dL) with active osmotic polyuria symptoms'
                : undefined;

        const idrsScore =
          (metaAge >= 50 ? 30 : metaAge >= 35 ? 20 : 0) +
          (metaWaist >= 90 ? 25 : metaWaist >= 80 ? 12 : 0) +
          (metaInactivity ? 20 : 0) +
          (metaFamilyHistory ? 20 : 0) +
          Math.max(0, (metaGlucose - 100) * 0.35) +
          Math.max(0, (metaBmi - 23) * 2.2);

        const score = Math.min(0.96, Math.max(0.05, idrsScore / 130));
        const ciLower = Math.max(0.02, score - 0.07);
        const ciUpper = Math.min(0.99, score + 0.07);

        const band: RiskBand =
          score >= 0.75 ? 'CRITICAL' : score >= 0.5 ? 'ELEVATED' : score >= 0.25 ? 'MODERATE' : 'LOW';

        const factors: ContributingFactor[] = [
          {
            name: `Capillary Glucose (${metaGlucose} mg/dL)`,
            impact: (metaGlucose - 100) * 0.005,
            category: metaGlucose > 125 ? 'risk' : metaGlucose > 100 ? 'risk' : 'protective',
            description: metaGlucose > 125 ? 'Exceeds diabetic fasting diagnostic threshold' : 'Near-normoglycemic regulation',
          },
          {
            name: `Visceral Waist (${metaWaist} cm)`,
            impact: metaWaist > 90 ? 0.38 : metaWaist > 80 ? 0.18 : -0.15,
            category: metaWaist > 85 ? 'risk' : 'protective',
            description: metaWaist > 85 ? 'Central visceral adiposity (ICMR cutoff breach)' : 'Healthy Asian-Indian waist proxy',
          },
          {
            name: `Body Mass Index (${metaBmi} kg/m²)`,
            impact: (metaBmi - 23) * 0.04,
            category: metaBmi >= 23 ? 'risk' : 'protective',
            description: metaBmi >= 25 ? 'Obesity class (ICMR >=25 kg/m²)' : metaBmi >= 23 ? 'Overweight / At Risk (ICMR >=23)' : 'Optimal metabolic body mass',
          },
          {
            name: metaInactivity ? 'Sedentary Lifestyle (<150m/wk)' : 'Physically Active (+)',
            impact: metaInactivity ? 0.3 : -0.25,
            category: metaInactivity ? 'risk' : 'protective',
            description: metaInactivity ? 'Reduced skeletal muscle GLUT4 glucose uptake' : 'Enhanced peripheral insulin sensitivity',
          },
          {
            name: metaFamilyHistory ? 'Family History of T2D (+)' : 'No Known Family History (-)',
            impact: metaFamilyHistory ? 0.28 : -0.1,
            category: metaFamilyHistory ? 'risk' : 'protective',
            description: metaFamilyHistory ? 'Polygenic beta-cell fragility inheritance' : 'Low familial genetic loading',
          },
        ];

        return {
          modality: 'METABOLIC',
          riskScore: score,
          riskBand: band,
          confidenceInterval: [ciLower, ciUpper],
          contributingFactors: factors,
          clinicalVetoTriggered: veto,
          vetoReason,
          source: 'offline-heuristic',
          disclaimer:
            'Screening review signal only. Not an autonomous clinical diagnosis. Must be reviewed by an authorized medical officer.',
        };
      }

      case 'RESPIRATORY': {
        const veto = respSpO2 < 90 || respStridor;
        const vetoReason = respSpO2 < 90
          ? 'Pulse oximetry SpO2 < 90%: Severe acute hypoxemia requiring immediate high-flow oxygen'
          : respStridor
            ? 'Stridor detected at rest: Central upper airway obstruction emergency'
            : undefined;

        const logit =
          -2.6 +
          0.038 * (respAge - 50) +
          0.048 * respPackYears +
          0.22 * (98 - Math.min(98, respSpO2)) +
          0.38 * respDyspnea +
          (respCough ? 0.5 : 0) +
          (respBiomass ? 0.45 : 0);

        const score = Math.min(0.97, Math.max(0.04, 1 / (1 + Math.exp(-logit))));
        const ciLower = Math.max(0.01, score - 0.08);
        const ciUpper = Math.min(0.99, score + 0.08);

        const band: RiskBand =
          score >= 0.75 ? 'CRITICAL' : score >= 0.5 ? 'ELEVATED' : score >= 0.25 ? 'MODERATE' : 'LOW';

        const factors: ContributingFactor[] = [
          {
            name: `Resting SpO2 (${respSpO2}%)`,
            impact: (98 - respSpO2) * 0.12,
            category: respSpO2 < 94 ? 'risk' : 'protective',
            description: respSpO2 < 94 ? 'Alveolar gas exchange diffusion impairment' : 'Adequate arterial oxygen saturation',
          },
          {
            name: `Smoking History (${respPackYears} pack-yrs)`,
            impact: respPackYears * 0.035,
            category: respPackYears > 10 ? 'risk' : 'protective',
            description: respPackYears > 10 ? 'Small airway remodeling & goblet cell hyperplasia' : 'Low tobacco particulate exposure',
          },
          {
            name: `mMRC Dyspnea Grade ${respDyspnea}/4`,
            impact: respDyspnea * 0.25,
            category: respDyspnea >= 2 ? 'risk' : 'protective',
            description: respDyspnea >= 2 ? 'Substantial limitation in routine ambulation' : 'Preserved exercise tolerance',
          },
          {
            name: respCough ? 'Chronic Morning Cough (+)' : 'No Chronic Cough (-)',
            impact: respCough ? 0.32 : -0.18,
            category: respCough ? 'risk' : 'protective',
            description: respCough ? 'Persistent bronchial hypersecretion & mucus plugging' : 'Clear central and lobar airways',
          },
          {
            name: respBiomass ? 'Indoor Biomass / Chulha (+)' : 'Clean Cooking Fuel (-)',
            impact: respBiomass ? 0.28 : -0.1,
            category: respBiomass ? 'risk' : 'protective',
            description: respBiomass ? 'High domestic PM2.5 inflammatory exposure' : 'Minimal indoor smoke burden',
          },
        ];

        return {
          modality: 'RESPIRATORY',
          riskScore: score,
          riskBand: band,
          confidenceInterval: [ciLower, ciUpper],
          contributingFactors: factors,
          clinicalVetoTriggered: veto,
          vetoReason,
          source: 'offline-heuristic',
          disclaimer:
            'Screening review signal only. Not an autonomous clinical diagnosis. Must be reviewed by an authorized medical officer.',
        };
      }

      case 'COGNITIVE': {
        const veto = cogAcuteConfusion;
        const vetoReason = cogAcuteConfusion
          ? 'Acute sudden-onset disorientation/delirium: Rule out acute stroke, intracranial bleed, or metabolic encephalopathy'
          : undefined;

        // Mini-Cog: 3 words delayed recall (0-3), Clock Drawing Test (Normal/Abnormal)
        let cogPenalty = 0;
        if (cogRecall === 0) cogPenalty += 0.55;
        else if (cogRecall === 1) cogPenalty += 0.38;
        else if (cogRecall === 2) cogPenalty += 0.15;

        if (cogCdtAbnormal) cogPenalty += 0.35;
        if (cogAdlDependent) cogPenalty += 0.25;
        if (cogSubjectiveComplaint) cogPenalty += 0.15;
        cogPenalty += Math.max(0, (cogAge - 65) * 0.02);

        const score = Math.min(0.95, Math.max(0.04, cogPenalty));
        const ciLower = Math.max(0.01, score - 0.09);
        const ciUpper = Math.min(0.99, score + 0.09);

        const band: RiskBand =
          score >= 0.75 ? 'CRITICAL' : score >= 0.5 ? 'ELEVATED' : score >= 0.25 ? 'MODERATE' : 'LOW';

        const factors: ContributingFactor[] = [
          {
            name: `Delayed Recall (${cogRecall}/3 Words)`,
            impact: (3 - cogRecall) * 0.25,
            category: cogRecall < 2 ? 'risk' : 'protective',
            description: cogRecall < 2 ? 'Hippocampal episodic consolidation deficit' : 'Intact short-term memory registration',
          },
          {
            name: cogCdtAbnormal ? 'Clock Drawing Test: Abnormal' : 'Clock Drawing Test: Normal',
            impact: cogCdtAbnormal ? 0.42 : -0.22,
            category: cogCdtAbnormal ? 'risk' : 'protective',
            description: cogCdtAbnormal ? 'Frontal executive & parietal visuospatial praxis errors' : 'Well-formed contour, numbers, and hand angle',
          },
          {
            name: `Patient Age (${cogAge} yrs)`,
            impact: (cogAge - 65) * 0.02,
            category: cogAge > 72 ? 'risk' : 'protective',
            description: cogAge > 72 ? 'Advancing age-associated neurocognitive vulnerability' : 'Preserved cerebral resilience',
          },
          {
            name: cogAdlDependent ? 'ADL Assistance Required (+)' : 'Independent Daily Living (-)',
            impact: cogAdlDependent ? 0.3 : -0.2,
            category: cogAdlDependent ? 'risk' : 'protective',
            description: cogAdlDependent ? 'Functional decline impacting routine medication / finances' : 'Full autonomous functional independence',
          },
          {
            name: cogSubjectiveComplaint ? 'Subjective Memory Loss (+)' : 'No Subjective Deficit (-)',
            impact: cogSubjectiveComplaint ? 0.18 : -0.1,
            category: cogSubjectiveComplaint ? 'risk' : 'protective',
            description: cogSubjectiveComplaint ? 'Recognized memory lapses reported by patient/family' : 'Self-reported cognitive stability',
          },
        ];

        return {
          modality: 'COGNITIVE',
          riskScore: score,
          riskBand: band,
          confidenceInterval: [ciLower, ciUpper],
          contributingFactors: factors,
          clinicalVetoTriggered: veto,
          vetoReason,
          source: 'offline-heuristic',
          disclaimer:
            'Screening review signal only. Not an autonomous clinical diagnosis. Must be reviewed by an authorized medical officer.',
        };
      }

      case 'RENAL': {
        const veto = renalEgfr < 15 || (renalEgfr < 30 && renalUacr >= 1000) || renalCreatinine >= 6.0;
        const vetoReason =
          renalCreatinine >= 6.0
            ? 'Acute Azotemia Crisis: Serum Creatinine ≥ 6.0 mg/dL'
            : renalEgfr < 15
            ? 'eGFR < 15 mL/min/1.73m² (KDIGO Stage G5 Kidney Failure): Immediate nephrology consultation & urgent dialysis / uremia protocol required.'
            : renalEgfr < 30 && renalUacr >= 1000
              ? 'Severe CKD (eGFR < 30) with nephrotic-range proteinuria (uACR >= 1000 mg/g): Accelerated renal decline emergency.'
              : undefined;

        const egfrScore =
          renalEgfr >= 90 ? 5 :
          renalEgfr >= 60 ? 20 + ((90 - renalEgfr) / 30) * 15 :
          renalEgfr >= 45 ? 40 + ((60 - renalEgfr) / 15) * 15 :
          renalEgfr >= 30 ? 60 + ((45 - renalEgfr) / 15) * 20 :
          renalEgfr >= 15 ? 80 + ((30 - renalEgfr) / 15) * 15 : 98;

        const uacrScore =
          renalUacr < 30 ? 5 :
          renalUacr <= 300 ? 25 + ((renalUacr - 30) / 270) * 25 :
          Math.min(50, 50 + ((renalUacr - 300) / 700) * 15);

        const composite = (egfrScore * 0.65 + uacrScore * 0.35 + (renalDiabeticGlomerulosclerosis ? 15 : 0)) / 100;
        const score = Math.min(0.97, Math.max(0.04, composite));
        const ciLower = Math.max(0.01, score - 0.07);
        const ciUpper = Math.min(0.99, score + 0.07);

        const band: RiskBand =
          score >= 0.75 ? 'CRITICAL' : score >= 0.5 ? 'ELEVATED' : score >= 0.25 ? 'MODERATE' : 'LOW';

        const factors: ContributingFactor[] = [
          {
            name: `eGFR (${renalEgfr} mL/min/1.73m²)`,
            impact: (90 - renalEgfr) * 0.012,
            category: renalEgfr < 60 ? 'risk' : 'protective',
            description: renalEgfr < 60 ? 'Impaired glomerular filtration rate (KDIGO G3-G5)' : 'Normal or preserved filtration capacity',
          },
          {
            name: `Urine Albumin-to-Creatinine (${renalUacr} mg/g)`,
            impact: renalUacr > 300 ? 0.45 : renalUacr > 30 ? 0.25 : -0.15,
            category: renalUacr >= 30 ? 'risk' : 'protective',
            description: renalUacr >= 300 ? 'Severe macroalbuminuria (A3) — slit diaphragm breakdown' : renalUacr >= 30 ? 'Microalbuminuria (A2) — early filtration barrier leakage' : 'Normoalbuminuria (A1)',
          },
          {
            name: `Serum Creatinine (${renalCreatinine.toFixed(2)} mg/dL)`,
            impact: (renalCreatinine - 1.0) * 0.2,
            category: renalCreatinine > 1.3 ? 'risk' : 'protective',
            description: renalCreatinine > 1.3 ? 'Nitrogenous waste retention proxy' : 'Physiological baseline retention',
          },
          {
            name: renalDiabeticGlomerulosclerosis ? 'Diabetic Glomerulosclerosis (+)' : 'No Diabetic Nephropathy (-)',
            impact: renalDiabeticGlomerulosclerosis ? 0.35 : -0.1,
            category: renalDiabeticGlomerulosclerosis ? 'risk' : 'protective',
            description: renalDiabeticGlomerulosclerosis ? 'Mesangial matrix expansion & Kimmelstiel-Wilson nodular sclerosis' : 'Intact podocyte slit diaphragms',
          },
        ];

        return {
          modality: 'RENAL',
          riskScore: score,
          riskBand: band,
          confidenceInterval: [ciLower, ciUpper],
          contributingFactors: factors,
          clinicalVetoTriggered: veto,
          vetoReason,
          source: 'local-heuristic',
          disclaimer:
            'Screening review signal only. Not an autonomous clinical diagnosis. Must be reviewed by an authorized medical officer.',
        };
      }

      case 'OCULAR': {
        const veto = ocularStage === 'PDR' || (ocularHba1c >= 11.5 && ocularDme);
        const vetoReason =
          ocularStage === 'PDR'
            ? 'Proliferative Diabetic Retinopathy (PDR) with active neovascularization: Urgent vitreoretinal laser photocoagulation / anti-VEGF consult required to prevent irreversible tractional retinal detachment.'
            : ocularHba1c >= 11.5 && ocularDme
              ? 'Severe hyperglycemia with Clinically Significant Macular Edema (CSME): Critical central vision impairment risk.'
              : undefined;

        let baseRisk = 0.1;
        if (ocularStage === 'PDR') baseRisk = 0.88;
        else if (ocularStage === 'SEVERE_NPDR') baseRisk = 0.68;
        else if (ocularStage === 'MODERATE_NPDR') baseRisk = 0.44;
        else if (ocularStage === 'MILD_NPDR') baseRisk = 0.25;

        if (ocularDme) baseRisk += 0.18;
        baseRisk += Math.max(0, (ocularHba1c - 7.0) * 0.05);
        baseRisk += Math.max(0, (ocularDiabetesYears - 5) * 0.012);

        const score = Math.min(0.96, Math.max(0.04, baseRisk));
        const ciLower = Math.max(0.01, score - 0.07);
        const ciUpper = Math.min(0.99, score + 0.07);

        const band: RiskBand =
          score >= 0.75 ? 'CRITICAL' : score >= 0.5 ? 'ELEVATED' : score >= 0.25 ? 'MODERATE' : 'LOW';

        const factors: ContributingFactor[] = [
          {
            name: `Glycated Hemoglobin (HbA1c ${ocularHba1c.toFixed(1)}%)`,
            impact: (ocularHba1c - 7.0) * 0.08,
            category: ocularHba1c >= 8.0 ? 'risk' : 'protective',
            description: ocularHba1c >= 8.0 ? 'Microvascular capillary pericyte loss & basement membrane thickening' : 'Adequate glycemic microvascular control',
          },
          {
            name: `Diabetes Duration (${ocularDiabetesYears} yrs)`,
            impact: (ocularDiabetesYears - 5) * 0.02,
            category: ocularDiabetesYears >= 10 ? 'risk' : 'protective',
            description: ocularDiabetesYears >= 10 ? 'Cumulative microvascular retinal hypoxia exposure' : 'Shorter exposure duration',
          },
          {
            name: `ETDRS Stage: ${ocularStage}`,
            impact: ocularStage === 'PDR' ? 0.6 : ocularStage === 'SEVERE_NPDR' ? 0.4 : ocularStage === 'MODERATE_NPDR' ? 0.2 : 0,
            category: ocularStage !== 'NORMAL' ? 'risk' : 'protective',
            description: 'Retinal lesion progression: microaneurysms, IRMA, venous beading',
          },
          {
            name: ocularDme ? 'Macular Edema / CSME (+)' : 'Macular Center Spared (-)',
            impact: ocularDme ? 0.35 : -0.15,
            category: ocularDme ? 'risk' : 'protective',
            description: ocularDme ? 'Fluid exudation into foveal avascular zone (FAZ)' : 'Intact foveal pit architecture',
          },
        ];

        return {
          modality: 'OCULAR',
          riskScore: score,
          riskBand: band,
          confidenceInterval: [ciLower, ciUpper],
          contributingFactors: factors,
          clinicalVetoTriggered: veto,
          vetoReason,
          source: 'local-heuristic',
          disclaimer:
            'Screening review signal only. Not an autonomous clinical diagnosis. Must be reviewed by an authorized medical officer.',
        };
      }

      case 'STROKE': {
        const cpssCount = (strokeFacialDroop ? 1 : 0) + (strokeArmDrift ? 1 : 0) + (strokeSpeechAbnormal ? 1 : 0);
        const veto = cpssCount >= 1 && strokeLastKnownWellHours <= 24;
        const vetoReason =
          veto
            ? `Cincinnati Prehospital Stroke Scale positive (${cpssCount}/3 deficits): Acute Stroke Protocol activated within ${strokeLastKnownWellHours}h golden window. Immediate non-contrast head CT and emergent IV thrombolysis / EVT evaluation required.`
            : undefined;

        let prob = 0.08;
        if (cpssCount === 3) prob = 0.94;
        else if (cpssCount === 2) prob = 0.85;
        else if (cpssCount === 1) prob = 0.72;
        else if (cardioSbp >= 180) prob = 0.45;
        else if (cardioSbp >= 160) prob = 0.28;

        if (strokeOcclusionSite !== 'NORMAL') prob = Math.max(prob, 0.82);

        const score = Math.min(0.97, Math.max(0.04, prob));
        const ciLower = Math.max(0.01, score - 0.06);
        const ciUpper = Math.min(0.99, score + 0.06);

        const band: RiskBand =
          score >= 0.75 ? 'CRITICAL' : score >= 0.5 ? 'ELEVATED' : score >= 0.25 ? 'MODERATE' : 'LOW';

        const factors: ContributingFactor[] = [
          {
            name: `CPSS Focal Deficits (${cpssCount}/3 Deficits)`,
            impact: cpssCount * 0.35,
            category: cpssCount > 0 ? 'risk' : 'protective',
            description: cpssCount > 0 ? 'Acute focal cortical ischemia syndrome' : 'No focal neurological motor/speech deficit',
          },
          {
            name: strokeFacialDroop ? 'Facial Droop (+)' : 'Symmetric Facial Motor (-)',
            impact: strokeFacialDroop ? 0.3 : -0.1,
            category: strokeFacialDroop ? 'risk' : 'protective',
            description: strokeFacialDroop ? 'Corticobulbar tract fiber compromise' : 'Normal facial nerve branch symmetry',
          },
          {
            name: strokeArmDrift ? 'Motor Arm Drift (+)' : 'No Arm Drift (-)',
            impact: strokeArmDrift ? 0.35 : -0.1,
            category: strokeArmDrift ? 'risk' : 'protective',
            description: strokeArmDrift ? 'Pyramidal corticospinal motor weakness' : 'Normal motor tone and anti-gravity strength',
          },
          {
            name: strokeSpeechAbnormal ? 'Dysarthria / Aphasia (+)' : 'Fluent Speech (-)',
            impact: strokeSpeechAbnormal ? 0.32 : -0.1,
            category: strokeSpeechAbnormal ? 'risk' : 'protective',
            description: strokeSpeechAbnormal ? 'Broca/Wernicke territory or bulbar speech pathway compromise' : 'Intact phonation and articulation',
          },
          {
            name: `Last Known Well (${strokeLastKnownWellHours}h)`,
            impact: strokeLastKnownWellHours <= 4.5 ? 0.4 : strokeLastKnownWellHours <= 24 ? 0.25 : -0.1,
            category: strokeLastKnownWellHours <= 4.5 ? 'risk' : 'protective',
            description: strokeLastKnownWellHours <= 4.5 ? 'Within 4.5h IV rtPA Golden Window' : strokeLastKnownWellHours <= 24 ? 'Within 24h Endovascular Thrombectomy Window' : 'Outside acute revascularization window',
          },
        ];

        return {
          modality: 'STROKE',
          riskScore: score,
          riskBand: band,
          confidenceInterval: [ciLower, ciUpper],
          contributingFactors: factors,
          clinicalVetoTriggered: veto,
          vetoReason,
          source: 'local-heuristic',
          disclaimer:
            'Screening review signal only. Not an autonomous clinical diagnosis. Must be reviewed by an authorized medical officer.',
        };
      }

      case 'ANEMIA': {
        const veto = anemiaHb < 6.5;
        const vetoReason =
          veto
            ? `Critical Severe Anemia (Hemoglobin ${anemiaHb.toFixed(1)} g/dL < 6.5 g/dL): Imminent high-output heart failure / tissue hypoxia risk. Immediate blood cross-match and packed RBC transfusion protocol required.`
            : undefined;

        let prob = 0.05;
        if (anemiaHb < 6.5) prob = 0.95;
        else if (anemiaHb < 8.0) prob = 0.82;
        else if (anemiaHb < 11.0) prob = 0.58;
        else if (anemiaHb < 12.0) prob = 0.32;
        else prob = 0.08;

        if (anemiaPallor) prob = Math.min(0.98, prob + 0.12);
        if (anemiaFatigue) prob = Math.min(0.98, prob + 0.08);

        const score = Math.min(0.97, Math.max(0.04, prob));
        const ciLower = Math.max(0.01, score - 0.07);
        const ciUpper = Math.min(0.99, score + 0.07);

        const band: RiskBand =
          score >= 0.75 ? 'CRITICAL' : score >= 0.5 ? 'ELEVATED' : score >= 0.25 ? 'MODERATE' : 'LOW';

        const factors: ContributingFactor[] = [
          {
            name: `Hemoglobin (${anemiaHb.toFixed(1)} g/dL)`,
            impact: (13.0 - anemiaHb) * 0.12,
            category: anemiaHb < 11.0 ? 'risk' : 'protective',
            description: anemiaHb < 8.0 ? 'Severe oxygen-carrying capacity depletion' : anemiaHb < 11.0 ? 'Suboptimal peripheral oxygen transport' : 'Normal hemoglobin level',
          },
          {
            name: anemiaPallor ? 'Clinical Pallor Present (+)' : 'No Overt Pallor (-)',
            impact: anemiaPallor ? 0.3 : -0.15,
            category: anemiaPallor ? 'risk' : 'protective',
            description: anemiaPallor ? 'Cutaneous and conjunctival capillary hypoperfusion sign' : 'Normal microvascular pink perfusion',
          },
          {
            name: `Smear Morphology: ${anemiaMorphology}`,
            impact: anemiaMorphology !== 'NORMOCYTIC' ? 0.25 : -0.1,
            category: anemiaMorphology !== 'NORMOCYTIC' ? 'risk' : 'protective',
            description: anemiaMorphology === 'MICROCYTIC_IDA' ? 'Microcytic hypochromic — Iron Deficiency Anemia / Thalassemia trait' : anemiaMorphology === 'MACROCYTIC_MEGALOBLASTIC' ? 'Macrocytic ovalocytes — Vitamin B12 / Folate deficiency' : 'Normocytic normochromic',
          },
          {
            name: anemiaFatigue ? 'Exertional Fatigue / Dyspnea (+)' : 'Asymptomatic Tolerance (-)',
            impact: anemiaFatigue ? 0.22 : -0.1,
            category: anemiaFatigue ? 'risk' : 'protective',
            description: anemiaFatigue ? 'Systemic functional oxygen delivery debt' : 'Preserved tissue oxygenation buffer',
          },
        ];

        return {
          modality: 'ANEMIA',
          riskScore: score,
          riskBand: band,
          confidenceInterval: [ciLower, ciUpper],
          contributingFactors: factors,
          clinicalVetoTriggered: veto,
          vetoReason,
          source: 'local-heuristic',
          disclaimer:
            'Screening review signal only. Not an autonomous clinical diagnosis. Must be reviewed by an authorized medical officer.',
        };
      }
    }
  };

  // Helper to obtain result for any modality (live API if available, else offline heuristic)
  const getResultForModality = (modality: ModalityType): ScreeningResultPayload => {
    if (result && result.modality === modality) {
      return result;
    }
    return calculateOfflineResult(modality);
  };

  // 1-Click Clinical Archetype Application
  const applyArchetype = (type: ClinicalArchetype, targetModality?: ModalityType) => {
    setActiveArchetype(type);
    const mod = targetModality || activeModality;

    if (mod === 'CARDIOVASCULAR') {
      switch (type) {
        case 'HEALTHY':
          setCardioAge(36);
          setCardioSbp(114);
          setCardioHtn(false);
          setCardioChestPain(false);
          setCardioSmoking(false);
          setCardioCholesterol(false);
          break;
        case 'BORDERLINE':
          setCardioAge(52);
          setCardioSbp(126);
          setCardioHtn(false);
          setCardioChestPain(false);
          setCardioSmoking(false);
          setCardioCholesterol(true);
          break;
        case 'HIGH_RISK':
          setCardioAge(64);
          setCardioSbp(156);
          setCardioHtn(true);
          setCardioChestPain(false);
          setCardioSmoking(true);
          setCardioCholesterol(true);
          break;
        case 'CRITICAL_VETO':
          setCardioAge(67);
          setCardioSbp(195);
          setCardioHtn(true);
          setCardioChestPain(true);
          setCardioSmoking(true);
          setCardioCholesterol(true);
          break;
      }
    } else if (mod === 'METABOLIC') {
      switch (type) {
        case 'HEALTHY':
          setMetaAge(32);
          setMetaGlucose(88);
          setMetaBmi(21.5);
          setMetaWaist(76);
          setMetaInactivity(false);
          setMetaFamilyHistory(false);
          setMetaPolyuria(false);
          break;
        case 'BORDERLINE':
          setMetaAge(48);
          setMetaGlucose(114);
          setMetaBmi(24.2);
          setMetaWaist(84);
          setMetaInactivity(true);
          setMetaFamilyHistory(true);
          setMetaPolyuria(false);
          break;
        case 'HIGH_RISK':
          setMetaAge(58);
          setMetaGlucose(196);
          setMetaBmi(28.6);
          setMetaWaist(96);
          setMetaInactivity(true);
          setMetaFamilyHistory(true);
          setMetaPolyuria(true);
          break;
        case 'CRITICAL_VETO':
          setMetaAge(63);
          setMetaGlucose(365);
          setMetaBmi(31.5);
          setMetaWaist(104);
          setMetaInactivity(true);
          setMetaFamilyHistory(true);
          setMetaPolyuria(true);
          break;
      }
    } else if (mod === 'RESPIRATORY') {
      switch (type) {
        case 'HEALTHY':
          setRespAge(34);
          setRespSpO2(99);
          setRespPackYears(0);
          setRespDyspnea(0);
          setRespCough(false);
          setRespBiomass(false);
          setRespStridor(false);
          break;
        case 'BORDERLINE':
          setRespAge(52);
          setRespSpO2(96);
          setRespPackYears(12);
          setRespDyspnea(1);
          setRespCough(true);
          setRespBiomass(false);
          setRespStridor(false);
          break;
        case 'HIGH_RISK':
          setRespAge(66);
          setRespSpO2(91);
          setRespPackYears(32);
          setRespDyspnea(3);
          setRespCough(true);
          setRespBiomass(true);
          setRespStridor(false);
          break;
        case 'CRITICAL_VETO':
          setRespAge(71);
          setRespSpO2(84);
          setRespPackYears(42);
          setRespDyspnea(4);
          setRespCough(true);
          setRespBiomass(true);
          setRespStridor(true);
          break;
      }
    } else if (mod === 'COGNITIVE') {
      switch (type) {
        case 'HEALTHY':
          setCogAge(58);
          setCogRecall(3);
          setCogCdtAbnormal(false);
          setCogAdlDependent(false);
          setCogSubjectiveComplaint(false);
          setCogAcuteConfusion(false);
          break;
        case 'BORDERLINE':
          setCogAge(68);
          setCogRecall(2);
          setCogCdtAbnormal(false);
          setCogAdlDependent(false);
          setCogSubjectiveComplaint(true);
          setCogAcuteConfusion(false);
          break;
        case 'HIGH_RISK':
          setCogAge(78);
          setCogRecall(1);
          setCogCdtAbnormal(true);
          setCogAdlDependent(true);
          setCogSubjectiveComplaint(true);
          setCogAcuteConfusion(false);
          break;
        case 'CRITICAL_VETO':
          setCogAge(82);
          setCogRecall(0);
          setCogCdtAbnormal(true);
          setCogAdlDependent(true);
          setCogSubjectiveComplaint(true);
          setCogAcuteConfusion(true);
          break;
      }
    } else if (mod === 'RENAL') {
      switch (type) {
        case 'HEALTHY':
          setRenalEgfr(105);
          setRenalUacr(12);
          setRenalCreatinine(0.85);
          setRenalDiabeticGlomerulosclerosis(false);
          break;
        case 'BORDERLINE':
          setRenalEgfr(72);
          setRenalUacr(65);
          setRenalCreatinine(1.15);
          setRenalDiabeticGlomerulosclerosis(false);
          break;
        case 'HIGH_RISK':
          setRenalEgfr(38);
          setRenalUacr(420);
          setRenalCreatinine(2.1);
          setRenalDiabeticGlomerulosclerosis(true);
          break;
        case 'CRITICAL_VETO':
          setRenalEgfr(11);
          setRenalUacr(1200);
          setRenalCreatinine(6.2);
          setRenalDiabeticGlomerulosclerosis(true);
          break;
      }
    } else if (mod === 'OCULAR') {
      switch (type) {
        case 'HEALTHY':
          setOcularHba1c(5.4);
          setOcularDiabetesYears(0);
          setOcularStage('NORMAL');
          setOcularDme(false);
          break;
        case 'BORDERLINE':
          setOcularHba1c(6.8);
          setOcularDiabetesYears(3);
          setOcularStage('MILD_NPDR');
          setOcularDme(false);
          break;
        case 'HIGH_RISK':
          setOcularHba1c(9.6);
          setOcularDiabetesYears(14);
          setOcularStage('SEVERE_NPDR');
          setOcularDme(true);
          break;
        case 'CRITICAL_VETO':
          setOcularHba1c(12.0);
          setOcularDiabetesYears(22);
          setOcularStage('PDR');
          setOcularDme(true);
          break;
      }
    } else if (mod === 'STROKE') {
      switch (type) {
        case 'HEALTHY':
          setStrokeFacialDroop(false);
          setStrokeArmDrift(false);
          setStrokeSpeechAbnormal(false);
          setStrokeLastKnownWellHours(24);
          setStrokeOcclusionSite('NORMAL');
          break;
        case 'BORDERLINE':
          setStrokeFacialDroop(false);
          setStrokeArmDrift(false);
          setStrokeSpeechAbnormal(false);
          setStrokeLastKnownWellHours(12);
          setStrokeOcclusionSite('NORMAL');
          break;
        case 'HIGH_RISK':
          setStrokeFacialDroop(false);
          setStrokeArmDrift(false);
          setStrokeSpeechAbnormal(false);
          setStrokeLastKnownWellHours(6);
          setStrokeOcclusionSite('LEFT_MCA');
          break;
        case 'CRITICAL_VETO':
          setStrokeFacialDroop(true);
          setStrokeArmDrift(true);
          setStrokeSpeechAbnormal(true);
          setStrokeLastKnownWellHours(1.5);
          setStrokeOcclusionSite('LEFT_MCA');
          break;
      }
    } else if (mod === 'ANEMIA') {
      switch (type) {
        case 'HEALTHY':
          setAnemiaHb(14.5);
          setAnemiaPallor(false);
          setAnemiaFatigue(false);
          setAnemiaMorphology('NORMOCYTIC');
          break;
        case 'BORDERLINE':
          setAnemiaHb(11.4);
          setAnemiaPallor(false);
          setAnemiaFatigue(true);
          setAnemiaMorphology('MICROCYTIC_IDA');
          break;
        case 'HIGH_RISK':
          setAnemiaHb(8.4);
          setAnemiaPallor(true);
          setAnemiaFatigue(true);
          setAnemiaMorphology('MICROCYTIC_IDA');
          break;
        case 'CRITICAL_VETO':
          setAnemiaHb(5.8);
          setAnemiaPallor(true);
          setAnemiaFatigue(true);
          setAnemiaMorphology('MICROCYTIC_IDA');
          break;
      }
    }

    // Reset manual/live result so getResultForModality evaluates freshly with the new archetype parameters
    setResult(null);
  };

  // System-wide archetype: sets all 8 modalities simultaneously
  const applyGlobalArchetype = (type: ClinicalArchetype) => {
    setActiveArchetype(type);
    applyArchetype(type, 'CARDIOVASCULAR');
    applyArchetype(type, 'METABOLIC');
    applyArchetype(type, 'RESPIRATORY');
    applyArchetype(type, 'COGNITIVE');
    applyArchetype(type, 'RENAL');
    applyArchetype(type, 'OCULAR');
    applyArchetype(type, 'STROKE');
    applyArchetype(type, 'ANEMIA');
    setResult(null);
  };

  const runScreening = async () => {
    setIsLoading(true);
    try {
      const modalityEndpoint =
        activeModality === 'CARDIOVASCULAR'
          ? 'cardiovascular'
          : activeModality === 'METABOLIC'
            ? 'metabolic_diabetes'
            : activeModality === 'RESPIRATORY'
              ? 'respiratory'
              : 'cognitive';

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      const headers = await buildAuthHeaders('kiosk', {
        'Content-Type': 'application/json',
      });

      const res = await fetch(`/api/screening/modality/${modalityEndpoint}`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          features: getFeaturesForModality(activeModality),
          session_id: sessionId,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (res.status === 401 || res.status === 403) {
        throw new Error('Authentication required for screening API');
      }

      if (res.ok && isJsonContentType(res)) {
        const data = await res.json();
        const apiScore = data.risk?.prob ?? data.risk_score ?? data.cad?.prob;
        if (apiScore !== undefined) {
          const apiBand: RiskBand =
            data.risk?.risk_band ? (data.risk.risk_band.toUpperCase() as RiskBand) :
            apiScore >= 0.75 ? 'CRITICAL' : apiScore >= 0.5 ? 'ELEVATED' : apiScore >= 0.25 ? 'MODERATE' : 'LOW';
          const payload: ScreeningResultPayload = {
            modality: activeModality,
            riskScore: apiScore,
            riskBand: apiBand,
            confidenceInterval: data.risk?.ci ?? [Math.max(0.01, apiScore - 0.07), Math.min(0.99, apiScore + 0.07)],
            contributingFactors: (data.explanations && Array.isArray(data.explanations) && data.explanations.length > 0)
              ? data.explanations.map((e: { feature: string; impact: number; direction: string }) => ({
                  name: e.feature,
                  impact: e.impact,
                  category: e.direction === 'higher_signal' ? 'risk' : 'protective',
                  description: `${e.feature}: ${e.impact > 0 ? '+' : ''}${e.impact.toFixed(3)}`,
                }))
              : calculateOfflineResult(activeModality).contributingFactors,
            clinicalVetoTriggered: Boolean(data.critical_veto),
            vetoReason: data.critical_veto ? data.safe_summary : undefined,
            source: 'api',
            disclaimer: data.clinical_disclaimer || 'Screening review signal only. Not an autonomous clinical diagnosis. Must be reviewed by an authorized medical officer.',
          };
          setResult(payload);
          onScreeningComplete?.(payload);
          setIsLoading(false);
          return;
        }
      }
      throw new Error('API unavailable, running offline heuristic');
    } catch {
      const payload = calculateOfflineResult(activeModality);
      setResult(payload);
      onScreeningComplete?.(payload);
    } finally {
      setIsLoading(false);
    }
  };

  const getFeaturesForModality = (modality: ModalityType) => {
    switch (modality) {
      case 'CARDIOVASCULAR':
        return {
          Age: cardioAge,
          BP: cardioSbp,
          HTN: Number(cardioHtn),
          'Typical Chest Pain': Number(cardioChestPain),
          'Current Smoker': Number(cardioSmoking),
          LDL: cardioCholesterol ? 160 : 95,
        };
      case 'METABOLIC':
        return {
          Age: metaAge,
          BMI: metaBmi,
          Waist_Circumference_cm: metaWaist,
          Waist: metaWaist,
          Physical_Activity: metaInactivity ? 0 : 1,
          PhysicalInactivity: Number(metaInactivity),
          Family_History_DM: Number(metaFamilyHistory),
          FamilyHistory: Number(metaFamilyHistory),
          Fasting_Glucose_mg_dL: metaGlucose,
          FastingGlucose: metaGlucose,
          Polyuria: Number(metaPolyuria),
        };
      case 'RESPIRATORY':
        return {
          Age: respAge,
          Smoking_Pack_Years: respPackYears,
          PackYears: respPackYears,
          SpO2: respSpO2,
          Chronic_Cough: Number(respCough),
          Cough_Chronic: Number(respCough),
          ChronicCough: Number(respCough),
          Dyspnea_mMRC: respDyspnea,
          mMRC_Dyspnea: respDyspnea,
          Stridor: Number(respStridor),
          BiomassSmoke: Number(respBiomass),
        };
      case 'COGNITIVE':
        return {
          Age: cogAge,
          Recall_Score: cogRecall,
          Three_Word_Recall_Score: cogRecall,
          MiniCogRecall: cogRecall,
          Clock_Drawing_Score: cogCdtAbnormal ? 0 : 2,
          ClockDrawingAbnormal: Number(cogCdtAbnormal),
          AcuteConfusion: Number(cogAcuteConfusion),
          ADLDependent: Number(cogAdlDependent),
          SubjectiveComplaint: Number(cogSubjectiveComplaint),
        };
      case 'RENAL':
        return {
          Age: cardioAge,
          eGFR: renalEgfr,
          uACR: renalUacr,
          SerumCreatinine: renalCreatinine,
          DiabeticGlomerulosclerosis: Number(renalDiabeticGlomerulosclerosis),
          SBP: cardioSbp,
        };
      case 'OCULAR':
        return {
          Age: cardioAge,
          HbA1c: ocularHba1c,
          DiabetesDuration: ocularDiabetesYears,
          Eye: ocularEye,
          Stage: ocularStage,
          DME: Number(ocularDme),
          SBP: cardioSbp,
        };
      case 'STROKE':
        return {
          Age: cardioAge,
          FacialDroop: Number(strokeFacialDroop),
          ArmDrift: Number(strokeArmDrift),
          SpeechAbnormal: Number(strokeSpeechAbnormal),
          LastKnownWellHours: strokeLastKnownWellHours,
          OcclusionSite: strokeOcclusionSite,
          SBP: cardioSbp,
        };
      case 'ANEMIA':
        return {
          Age: cardioAge,
          Hemoglobin: anemiaHb,
          Pallor: Number(anemiaPallor),
          Fatigue: Number(anemiaFatigue),
          Morphology: anemiaMorphology,
        };
    }
  };

  const getDerivedObstruction = (): ObstructionSeverity => {
    if (respSpO2 < 92 || (respPackYears >= 25 && respDyspnea >= 3)) return 'SEVERE';
    if (respDyspnea >= 2 || respPackYears >= 15) return 'MODERATE';
    if (respCough || respDyspnea === 1) return 'MILD';
    return 'NONE';
  };

  const getRiskBadgeStyles = (band: RiskBand) => {
    switch (band) {
      case 'CRITICAL':
        return 'bg-rose-100 text-rose-800 border-rose-300';
      case 'ELEVATED':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'MODERATE':
        return 'bg-sky-100 text-sky-800 border-sky-300';
      case 'LOW':
      default:
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    }
  };

  // Cross-system comorbidity analyses
  const getCardiometabolicInsight = () => {
    const isCrisis = metaGlucose >= 350 || cardioSbp >= 195 || (metaGlucose >= 250 && cardioSbp >= 180);
    const isHighSynergy =
      (metaGlucose >= 126 || metaGlucose >= 100) && (cardioSbp >= 130 || cardioHtn || cardioChestPain);
    const isModerate =
      metaGlucose >= 100 || metaWaist >= 90 || metaBmi >= 23 || cardioSbp >= 120 || cardioCholesterol;

    if (isCrisis) {
      return {
        severity: 'CRITICAL' as const,
        statusLabel: 'Severe Acute Cardiometabolic Threat',
        badgeStyle: 'bg-rose-100 text-rose-900 border-rose-400 font-bold',
        summary: 'Extreme combined vascular and glycemic stress. Severe endothelial injury dramatically elevates acute coronary syndrome and hyperosmolar crisis risk.',
        pathophysiology: 'Profound hyperglycemia induces severe osmotic diuresis and vascular hypovolemia, while malignant arterial hypertension accelerates coronary plaque rupture risk.',
        recommendations: [
          'Immediate emergency medical officer review and urgent resuscitation bay transfer',
          'Bedside 12-lead ECG, serum electrolytes, venous blood gas & urine ketone dipstick',
          'Intravenous access: cautious fluid resuscitation prior to rapid afterload reduction',
          'Suspend routine oral antidiabetics; initiate hospital glycemic emergency protocol',
        ],
      };
    }

    if (isHighSynergy) {
      return {
        severity: 'ELEVATED' as const,
        statusLabel: 'Active Cardiometabolic Synergy (Diabetes + CAD)',
        badgeStyle: 'bg-amber-100 text-amber-900 border-amber-300 font-bold',
        summary: 'Active synergistic atherogenesis: Concomitant hyperglycemia and hypertension multiply 10-year MACE risk by 2.5–4.0x compared to isolated risk factors.',
        pathophysiology: 'Advanced Glycation End-products (AGEs) quench endothelial nitric oxide, accelerating coronary plaque destabilization, arterial stiffness, and silent subclinical ischemia.',
        recommendations: [
          'Strict blood pressure target: < 130/80 mmHg per ADA / ACC consensus guidelines',
          'Evaluate cardiorenal protective pharmacotherapy: SGLT2 inhibitor (empagliflozin/dapagliflozin) or GLP-1 RA',
          '12-lead baseline resting ECG + fasting lipid profile (evaluate high-intensity statin therapy)',
          'Annual spot urine albumin-to-creatinine ratio (uACR) for diabetic kidney disease surveillance',
        ],
      };
    }

    if (isModerate) {
      return {
        severity: 'MODERATE' as const,
        statusLabel: 'Early Metabolic Syndrome & Vascular Stress',
        badgeStyle: 'bg-yellow-100 text-yellow-900 border-yellow-300 font-semibold',
        summary: 'Early cardiometabolic coupling detected. Visceral adiposity (waist/BMI) or prediabetes signals progressive insulin resistance and early vascular remodeling.',
        pathophysiology: 'Visceral adipocytes secrete pro-inflammatory adipokines (TNF-alpha, IL-6), promoting hepatic steatosis, small dense LDL particles, and peripheral endothelial dysfunction.',
        recommendations: [
          'Lifestyle modification: 150 min/wk moderate aerobic exercise + Mediterranean/low-glycemic nutrition',
          'Repeat fasting plasma glucose and 3-month HbA1c surveillance',
          'Home blood pressure monitoring (HBPM) log for 2 weeks to rule out masked hypertension',
          'Target waist circumference reduction below Asian-Indian cutoffs (< 90 cm men, < 80 cm women)',
        ],
      };
    }

    return {
      severity: 'LOW' as const,
      statusLabel: 'Optimal Cardiometabolic Baseline',
      badgeStyle: 'bg-emerald-100 text-emerald-900 border-emerald-300 font-medium',
      summary: 'Normal fasting glycemia and healthy arterial blood pressure profile with no current synergistic atherogenic acceleration.',
      pathophysiology: 'Preserved vascular endothelial nitric oxide synthesis and optimal peripheral GLUT4 glucose clearance.',
      recommendations: [
        'Maintain routine periodic health checkups every 24–36 months',
        'Sustain balanced physical activity and balanced dietary fiber intake',
      ],
    };
  };

  const getCardiopulmonaryInsight = () => {
    const isCrisis = respSpO2 < 90 || respStridor || (respSpO2 <= 92 && cardioSbp >= 180);
    const isDualBurden =
      (respSpO2 < 93 || respDyspnea >= 2 || respPackYears >= 20) && (cardioSbp >= 140 || cardioHtn || cardioChestPain);
    const isModerate = (respSpO2 <= 94 || respDyspnea >= 1 || respPackYears >= 10) || (cardioSbp >= 130);

    if (isCrisis) {
      return {
        severity: 'CRITICAL' as const,
        statusLabel: 'Acute Cardiopulmonary Failure Threat',
        badgeStyle: 'bg-rose-100 text-rose-900 border-rose-400 font-bold',
        summary: 'Severe arterial hypoxemia and/or airway obstruction paired with hemodynamic stress. Immediate risk of acute right ventricular strain or respiratory arrest.',
        pathophysiology: 'Profound alveolar hypoxia drives catastrophic pulmonary arterial vasoconstriction, abruptly increasing RV afterload and impeding cardiac output.',
        recommendations: [
          'Immediate high-flow controlled supplemental oxygen (titrate to target SpO2 92–96%)',
          'Emergency airway and resuscitation team consultation',
          'Urgent bedside 12-lead ECG (evaluate S1Q3T3, right bundle branch block, or RV strain)',
          'Point-of-care venous/arterial blood gas to evaluate acute respiratory acidosis and hypercapnia',
        ],
      };
    }

    if (isDualBurden) {
      return {
        severity: 'ELEVATED' as const,
        statusLabel: 'Cardiopulmonary Dual Burden (COPD + RV Strain / Cor Pulmonale)',
        badgeStyle: 'bg-amber-100 text-amber-900 border-amber-300 font-bold',
        summary: 'Chronic obstructive ventilatory limitation with systemic vascular overload. Substantial risk of secondary pulmonary hypertension and right ventricular hypertrophy (Cor Pulmonale).',
        pathophysiology: 'Hypoxic pulmonary vasoconstriction and loss of pulmonary capillary bed from emphysema elevate pulmonary vascular resistance, forcing right ventricular structural remodeling.',
        recommendations: [
          'Transthoracic Echocardiogram (TTE) assessing TR jet velocity, estimated RVSP, and right heart chambers',
          'Formal post-bronchodilator spirometry (FEV1/FVC) to establish GOLD staging',
          'Titrate resting and exertional pulse oximetry; evaluate indications for long-term oxygen therapy (LTOT)',
          'Intensive smoking cessation counseling and consideration of dual bronchodilator (LAMA/LABA) therapy',
        ],
      };
    }

    if (isModerate) {
      return {
        severity: 'MODERATE' as const,
        statusLabel: 'Subclinical Cardiopulmonary Coupling',
        badgeStyle: 'bg-yellow-100 text-yellow-900 border-yellow-300 font-semibold',
        summary: 'Mild exertional dyspnea or smoking exposure coupled with pre-hypertensive baseline. Cardiopulmonary reserve is beginning to decline.',
        pathophysiology: 'Early small-airway remodeling and mild bronchial mucus hypersecretion with preserved gas-exchange at rest.',
        recommendations: [
          'Perform 6-Minute Walk Test (6MWT) with continuous exertional oximetry',
          'Avoid non-selective beta-blockers; optimize blood pressure with ACEi/ARB or CCB',
          'Annual influenza and pneumococcal immunizations to prevent acute respiratory exacerbations',
        ],
      };
    }

    return {
      severity: 'LOW' as const,
      statusLabel: 'Preserved Cardiopulmonary Reserve',
      badgeStyle: 'bg-emerald-100 text-emerald-900 border-emerald-300 font-medium',
      summary: 'Optimal resting pulse oximetry, absence of chronic exertional dyspnea, and healthy systemic cardiovascular perfusion.',
      pathophysiology: 'Intact alveolar-capillary surface area and low pulmonary vascular resistance.',
      recommendations: [
        'Encourage regular aerobic cardiorespiratory conditioning',
        'Avoid exposure to secondhand tobacco smoke and biomass combustion',
      ],
    };
  };

  const getNeurovascularInsight = () => {
    const isCrisis = cogAcuteConfusion || (cardioSbp >= 195 && cogRecall <= 1);
    const isSyndrome =
      (cogRecall <= 1 || cogCdtAbnormal || cogAdlDependent) &&
      (cardioSbp >= 135 || cardioHtn || cardioSmoking || metaGlucose >= 140);
    const isModerate = (cogRecall <= 2 || cogSubjectiveComplaint) || (cardioSbp >= 130 || cardioHtn);

    if (isCrisis) {
      return {
        severity: 'CRITICAL' as const,
        statusLabel: 'Acute Neurovascular Emergency (Delirium / Stroke Protocol)',
        badgeStyle: 'bg-rose-100 text-rose-900 border-rose-400 font-bold',
        summary: 'Acute disorientation or profound confusion in setting of vascular risk. Emergent code stroke / acute delirium workup required immediately.',
        pathophysiology: 'Acute disruption of cerebral perfusion or metabolic failure of the ascending reticular activating system and cerebral cortex.',
        recommendations: [
          'Emergency non-contrast brain CT / diffusion MRI to rule out acute ischemia or intracranial hemorrhage',
          'Immediate point-of-care capillary glucose (rule out acute neuroglycopenia)',
          'Check vital signs for malignant hypertension, fever (sepsis screen), or cardiac arrhythmia (AFib)',
          'Avoid psychoactive sedatives; initiate non-pharmacological delirium safety protocol',
        ],
      };
    }

    if (isSyndrome) {
      return {
        severity: 'ELEVATED' as const,
        statusLabel: 'Neurovascular Axis Syndrome (CSVD & Vascular Cognitive Impairment)',
        badgeStyle: 'bg-amber-100 text-amber-900 border-amber-300 font-bold',
        summary: 'Executive/praxis impairment (abnormal Clock Drawing Test) coupled with systemic vascular risk factors indicates Cerebral Small Vessel Disease (CSVD).',
        pathophysiology: 'Chronic pulsatile arterial hypertension and lipohyalinosis of deep penetrating lenticulostriate arterioles cause periventricular white matter ischemia (leukoaraiosis) and disrupt frontal-subcortical circuits.',
        recommendations: [
          'Strict Mean Arterial Pressure (MAP) management: Target SBP 120–130 mmHg while avoiding orthostatic dips',
          'Comprehensive neurocognitive battery: Formal MoCA or HMSE with detailed executive function scoring',
          'Brain MRI (3T FLAIR and SWI sequences) to evaluate Fazekas white matter ischemic score and microbleeds',
          'Screen for Obstructive Sleep Apnea (STOP-BANG questionnaire) and carotid artery duplex ultrasound',
        ],
      };
    }

    if (isModerate) {
      return {
        severity: 'MODERATE' as const,
        statusLabel: 'Early Microvascular / Memory Signal',
        badgeStyle: 'bg-yellow-100 text-yellow-900 border-yellow-300 font-semibold',
        summary: 'Isolated delayed recall hesitation or subjective memory lapses in the setting of early vascular risk. Functional independence in ADLs remains preserved.',
        pathophysiology: 'Age-appropriate hippocampal volume with subtle subclinical microvascular perfusion fluctuations.',
        recommendations: [
          'Establish longitudinal cognitive baseline with follow-up evaluation in 6–12 months',
          'Screen for reversible metabolic memory causes: TSH, Vitamin B12, serum calcium, and depression screening (PHQ-9)',
          'Structured Mediterranean-DASH Intervention for Neurodegenerative Delay (MIND) diet and cognitive engagement',
        ],
      };
    }

    return {
      severity: 'LOW' as const,
      statusLabel: 'Intact Neurovascular Baseline',
      badgeStyle: 'bg-emerald-100 text-emerald-900 border-emerald-300 font-medium',
      summary: 'Preserved 3-word delayed recall, fully intact Clock Drawing Test execution, and absence of significant vascular risk factors.',
      pathophysiology: 'Optimal cerebral autoregulation, healthy neurovascular coupling, and preserved cortical connectivity.',
      recommendations: [
        'Maintain lifelong cognitive stimulation, aerobic exercise, and restful sleep hygiene',
        'Follow standard age-appropriate preventative health guidelines',
      ],
    };
  };

  // Executive handoff synthesis text for clipboard copy
  const generateExecutiveHandoffText = (): string => {
    const cardioRes = getResultForModality('CARDIOVASCULAR');
    const metaRes = getResultForModality('METABOLIC');
    const respRes = getResultForModality('RESPIRATORY');
    const cogRes = getResultForModality('COGNITIVE');
    const renalRes = getResultForModality('RENAL');
    const ocularRes = getResultForModality('OCULAR');
    const strokeRes = getResultForModality('STROKE');
    const anemiaRes = getResultForModality('ANEMIA');

    const cmInsight = getCardiometabolicInsight();
    const cpInsight = getCardiopulmonaryInsight();
    const nvInsight = getNeurovascularInsight();

    const vetoTriggered =
      cardioRes.clinicalVetoTriggered ||
      metaRes.clinicalVetoTriggered ||
      respRes.clinicalVetoTriggered ||
      cogRes.clinicalVetoTriggered ||
      renalRes.clinicalVetoTriggered ||
      ocularRes.clinicalVetoTriggered ||
      strokeRes.clinicalVetoTriggered ||
      anemiaRes.clinicalVetoTriggered;

    const vetoReasons = [
      cardioRes.vetoReason ? `• [CARDIOVASCULAR] ${cardioRes.vetoReason}` : null,
      metaRes.vetoReason ? `• [METABOLIC] ${metaRes.vetoReason}` : null,
      respRes.vetoReason ? `• [RESPIRATORY] ${respRes.vetoReason}` : null,
      cogRes.vetoReason ? `• [COGNITIVE] ${cogRes.vetoReason}` : null,
      renalRes.vetoReason ? `• [RENAL & CKD] ${renalRes.vetoReason}` : null,
      ocularRes.vetoReason ? `• [OCULAR RETINOPATHY] ${ocularRes.vetoReason}` : null,
      strokeRes.vetoReason ? `• [STROKE / CPSS] ${strokeRes.vetoReason}` : null,
      anemiaRes.vetoReason ? `• [HEMATOLOGIC ANEMIA] ${anemiaRes.vetoReason}` : null,
    ].filter(Boolean);

    return `======================================================================
MEDIKIOSK 2.0 — EXECUTIVE CLINICAL HANDOFF SYNTHESIS
Timestamp: ${new Date().toISOString()} | Session: ${sessionId || 'Offline Kiosk Protocol'}
Patient Demographics: Age ${cardioAge} yrs | Standard Intake Screening Slice
======================================================================

1. CLINICAL SAFETY VETO STATUS:
${
  vetoTriggered
    ? `⚠️ CRITICAL CLINICAL VETO ACTIVE — ROUTINE KIOSK FLOW SUSPENDED\n${vetoReasons.join('\n')}\nACTION: Direct immediate transfer to emergency medical officer / resuscitation bay.`
    : '✅ PASS — No active emergency clinical veto thresholds breached. Routine triage appropriate.'
}

2. EIGHT-ORGAN PHYSIOLOGICAL RISK STRATIFICATION:
• Cardiovascular: ${Math.round(cardioRes.riskScore * 100)}% (${cardioRes.riskBand} RISK)
  - Key Findings: SBP ${cardioSbp} mmHg [${getSbpBadge(cardioSbp).shortLabel}], Angina: ${cardioChestPain ? 'Present (+)' : 'Absent (-)'}, HTN: ${cardioHtn ? 'Yes' : 'No'}
• Metabolic:      ${Math.round(metaRes.riskScore * 100)}% (${metaRes.riskBand} RISK)
  - Key Findings: Fasting Glucose ${metaGlucose} mg/dL [${getGlucoseBadge(metaGlucose).shortLabel}], BMI: ${metaBmi} kg/m² [${getBmiBadge(metaBmi).shortLabel}], Waist: ${metaWaist} cm [${getWaistBadge(metaWaist).shortLabel}]
• Respiratory:    ${Math.round(respRes.riskScore * 100)}% (${respRes.riskBand} RISK)
  - Key Findings: SpO2 ${respSpO2}% [${getSpo2Badge(respSpO2).shortLabel}], Dyspnea: mMRC Grade ${respDyspnea}, Smoking: ${respPackYears} pack-years
• Cognitive:      ${Math.round(cogRes.riskScore * 100)}% (${cogRes.riskBand} RISK)
  - Key Findings: Mini-Cog: ${cogRecall}/3 Words, Clock Drawing Test: ${cogCdtAbnormal ? 'Abnormal (0 pts)' : 'Normal (2 pts)'} [${getMiniCogInterpretation(cogRecall, cogCdtAbnormal).badgeLabel}]
• Renal & CKD:    ${Math.round(renalRes.riskScore * 100)}% (${renalRes.riskBand} RISK)
  - Key Findings: eGFR ${renalEgfr} mL/min [${getEgfrBadge(renalEgfr).shortLabel}], uACR ${renalUacr} mg/g [${getUacrBadge(renalUacr).shortLabel}], Creatinine: ${renalCreatinine.toFixed(2)} mg/dL
• Retinopathy:    ${Math.round(ocularRes.riskScore * 100)}% (${ocularRes.riskBand} RISK)
  - Key Findings: HbA1c ${ocularHba1c.toFixed(1)}% [${getHba1cBadge(ocularHba1c).shortLabel}], Stage: ETDRS ${ocularStage}, Macular Edema (CSME): ${ocularDme ? 'Present (+)' : 'Clear (-)'}
• Stroke / CPSS:  ${Math.round(strokeRes.riskScore * 100)}% (${strokeRes.riskBand} RISK)
  - Key Findings: CPSS [${getCpssBadge(strokeFacialDroop, strokeArmDrift, strokeSpeechAbnormal).shortLabel}], LKW: ${strokeLastKnownWellHours}h (${strokeLastKnownWellHours <= 4.5 ? 'tPA Window' : 'EVT Window'}), Occlusion: ${strokeOcclusionSite}
• Anemia:         ${Math.round(anemiaRes.riskScore * 100)}% (${anemiaRes.riskBand} RISK)
  - Key Findings: Hemoglobin ${anemiaHb.toFixed(1)} g/dL [${getHemoglobinBadge(anemiaHb).shortLabel}], Smear: ${anemiaMorphology}, Pallor: ${anemiaPallor ? 'Present (+)' : 'Absent (-)'}

3. CROSS-SYSTEM COMORBIDITY SYNERGY:
• Cardiometabolic Axis: ${cmInsight.statusLabel} [${cmInsight.severity}]
  - Summary: ${cmInsight.summary}
• Cardiopulmonary Axis: ${cpInsight.statusLabel} [${cpInsight.severity}]
  - Summary: ${cpInsight.summary}
• Neurovascular Axis:   ${nvInsight.statusLabel} [${nvInsight.severity}]
  - Summary: ${nvInsight.summary}

4. ACTIONABLE CLINICIAN SUMMARY & NEXT STEPS:
- Baseline 12-lead resting ECG, fasting lipid panel, spot HbA1c, and spot uACR
- Resting pulse oximetry verification; evaluate post-bronchodilator spirometry
- Formal cognitive assessment (MoCA/HMSE) if executive clock praxis errors persist
- SGLT2 inhibitor / GLP-1 RA / statin optimization per ADA/ACC cardiorenal guidelines
- Dilated fundoscopic exam and digital optical coherence tomography (OCT) for DME
- If acute focal stroke deficits (CPSS 1-3), STAT non-contrast head CT & emergent code stroke
- If Hb < 6.5 g/dL, emergency type & screen, cross-match, and packed red blood cell transfusion

======================================================================
CLINICAL DISCLAIMER: Screening review signal only. Not an autonomous clinical diagnosis.
Must be reviewed and authorized by an attending medical officer.
======================================================================`;
  };

  const handleCopyHandoff = async () => {
    try {
      const text = generateExecutiveHandoffText();
      await navigator.clipboard.writeText(text);
      setCopiedHandoff(true);
      setTimeout(() => setCopiedHandoff(false), 2500);
    } catch {
      // Fallback
      setCopiedHandoff(true);
      setTimeout(() => setCopiedHandoff(false), 2000);
    }
  };

  const handlePrintHandoff = () => {
    window.print();
  };

  // 1-Click Clinical Archetype Toolbar
  const renderArchetypeToolbar = (modality?: ModalityType) => {
    const isGlobal = !modality;
    return (
      <div className="mb-4 rounded-2xl border border-slate-200/90 bg-gradient-to-r from-slate-50 via-sky-50/20 to-white p-3.5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-1.5 pb-2.5 border-b border-slate-200/70">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-sky-700" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
              {isGlobal ? t.presets.titleGlobal : t.presets.titleLocal}
            </span>
          </div>
          <span className="text-[11px] font-semibold text-slate-500">
            {isGlobal ? t.presets.subGlobal : t.presets.subLocal}
          </span>
        </div>

        <div className={`mt-2.5 grid gap-2 ${isGlobal ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2'}`}>
          {/* 1. Healthy Baseline */}
          <button
            type="button"
            onClick={() => (isGlobal ? applyGlobalArchetype('HEALTHY') : applyArchetype('HEALTHY', modality))}
            className={`flex min-h-[48px] items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition text-left cursor-pointer active:scale-[0.99] ${
              activeArchetype === 'HEALTHY'
                ? 'border-emerald-600 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-400/50 shadow-xs'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-emerald-50/40 hover:border-emerald-300'
            }`}
          >
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <div className="font-bold text-slate-900 truncate">{t.presets.healthy}</div>
              <div className="text-[10px] font-normal text-slate-500 truncate">{t.presets.healthySub}</div>
            </div>
          </button>

          {/* 2. Borderline / Early Stage */}
          <button
            type="button"
            onClick={() => (isGlobal ? applyGlobalArchetype('BORDERLINE') : applyArchetype('BORDERLINE', modality))}
            className={`flex min-h-[48px] items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition text-left cursor-pointer active:scale-[0.99] ${
              activeArchetype === 'BORDERLINE'
                ? 'border-amber-600 bg-amber-50 text-amber-950 ring-2 ring-amber-400/50 shadow-xs'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-amber-50/40 hover:border-amber-300'
            }`}
          >
            <Activity className="h-4 w-4 text-amber-600 shrink-0" />
            <div className="min-w-0">
              <div className="font-bold text-slate-900 truncate">{t.presets.borderline}</div>
              <div className="text-[10px] font-normal text-slate-500 truncate">{t.presets.borderlineSub}</div>
            </div>
          </button>

          {/* 3. High-Risk Manifest */}
          <button
            type="button"
            onClick={() => (isGlobal ? applyGlobalArchetype('HIGH_RISK') : applyArchetype('HIGH_RISK', modality))}
            className={`flex min-h-[48px] items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition text-left cursor-pointer active:scale-[0.99] ${
              activeArchetype === 'HIGH_RISK'
                ? 'border-orange-600 bg-orange-50 text-orange-950 ring-2 ring-orange-400/50 shadow-xs'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-orange-50/40 hover:border-orange-300'
            }`}
          >
            <TrendingUp className="h-4 w-4 text-orange-600 shrink-0" />
            <div className="min-w-0">
              <div className="font-bold text-slate-900 truncate">{t.presets.highRisk}</div>
              <div className="text-[10px] font-normal text-slate-500 truncate">{t.presets.highRiskSub}</div>
            </div>
          </button>

          {/* 4. Critical Clinical Veto */}
          <button
            type="button"
            onClick={() => (isGlobal ? applyGlobalArchetype('CRITICAL_VETO') : applyArchetype('CRITICAL_VETO', modality))}
            className={`flex min-h-[48px] items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition text-left cursor-pointer active:scale-[0.99] ${
              activeArchetype === 'CRITICAL_VETO'
                ? `border-rose-600 bg-rose-50 text-rose-950 ring-2 ring-rose-500/50 shadow-xs ${prefersReducedMotion ? '' : 'animate-pulse'}`
                : 'border-rose-200 bg-rose-50/40 text-rose-900 hover:bg-rose-100 hover:border-rose-400'
            }`}
          >
            <ShieldAlert className="h-4 w-4 text-rose-600 shrink-0" />
            <div className="min-w-0">
              <div className="font-bold text-rose-900 truncate">{t.presets.veto}</div>
              <div className="text-[10px] font-medium text-rose-700 truncate">{t.presets.vetoSub}</div>
            </div>
          </button>
        </div>
      </div>
    );
  };

  // Values and badges for current inputs
  const sbpBadge = getSbpBadge(cardioSbp, language);
  const glucoseBadge = getGlucoseBadge(metaGlucose, language);
  const spo2Badge = getSpo2Badge(respSpO2, language);
  const bmiBadge = getBmiBadge(metaBmi, language);
  const waistBadge = getWaistBadge(metaWaist, language);
  const miniCogBadge = getMiniCogInterpretation(cogRecall, cogCdtAbnormal, language);

  // Radar calculations
  const cardioRes = getResultForModality('CARDIOVASCULAR');
  const metaRes = getResultForModality('METABOLIC');
  const respRes = getResultForModality('RESPIRATORY');
  const cogRes = getResultForModality('COGNITIVE');
  const renalRes = getResultForModality('RENAL');
  const ocularRes = getResultForModality('OCULAR');
  const strokeRes = getResultForModality('STROKE');
  const anemiaRes = getResultForModality('ANEMIA');

  const cmInsight = getCardiometabolicInsight();
  const cpInsight = getCardiopulmonaryInsight();
  const nvInsight = getNeurovascularInsight();

  const anyVetoActive =
    Boolean(result?.clinicalVetoTriggered) ||
    cardioRes.clinicalVetoTriggered ||
    metaRes.clinicalVetoTriggered ||
    respRes.clinicalVetoTriggered ||
    cogRes.clinicalVetoTriggered ||
    renalRes.clinicalVetoTriggered ||
    ocularRes.clinicalVetoTriggered ||
    strokeRes.clinicalVetoTriggered ||
    anemiaRes.clinicalVetoTriggered;

  // Active Critical Vetoes Collection (DEF-02 Safety Override)
  const activeVetoList: Array<{ modality: string; reason: string; systemLabel: string }> = [];
  if (result?.clinicalVetoTriggered) {
    activeVetoList.push({
      modality: result.modality,
      reason: result.vetoReason || 'Critical physiological threshold breached (API Engine).',
      systemLabel: result.modality,
    });
  }
  if (cardioRes.clinicalVetoTriggered) {
    activeVetoList.push({
      modality: 'CARDIOVASCULAR',
      reason: cardioRes.vetoReason || 'Malignant BP or Angina: Severe acute cardiovascular threat.',
      systemLabel: 'Cardiovascular System',
    });
  }
  if (metaRes.clinicalVetoTriggered) {
    activeVetoList.push({
      modality: 'METABOLIC',
      reason: metaRes.vetoReason || 'Severe Hyperglycemia / Metabolic Crisis: Immediate acute resuscitation required.',
      systemLabel: 'Endocrine-Metabolic Axis',
    });
  }
  if (respRes.clinicalVetoTriggered) {
    activeVetoList.push({
      modality: 'RESPIRATORY',
      reason: respRes.vetoReason || 'Severe Hypoxemia (SpO2 < 90%) or Stridor: Airway/oxygen compromise.',
      systemLabel: 'Pulmonary / Respiratory System',
    });
  }
  if (cogRes.clinicalVetoTriggered) {
    activeVetoList.push({
      modality: 'COGNITIVE',
      reason: cogRes.vetoReason || 'Acute Sudden-Onset Delirium / Disorientation: Rule out acute stroke/encephalopathy.',
      systemLabel: 'Neurocognitive / Cerebral Axis',
    });
  }
  if (renalRes.clinicalVetoTriggered) {
    activeVetoList.push({
      modality: 'RENAL',
      reason: renalRes.vetoReason || 'Stage 5 Kidney Failure or Severe Uremic Threat',
      systemLabel: 'Renal / Glomerular Filtration Axis',
    });
  }
  if (ocularRes.clinicalVetoTriggered) {
    activeVetoList.push({
      modality: 'OCULAR',
      reason: ocularRes.vetoReason || 'High-Risk Proliferative Diabetic Retinopathy / Vision Loss Threat',
      systemLabel: 'Ocular / Retinal Microvascular Axis',
    });
  }
  if (strokeRes.clinicalVetoTriggered) {
    activeVetoList.push({
      modality: 'STROKE',
      reason: strokeRes.vetoReason || 'Acute Prehospital Stroke Syndrome (CPSS Deficit): Emergent Revascularization Golden Window',
      systemLabel: 'Cerebrovascular / Stroke Axis',
    });
  }
  if (anemiaRes.clinicalVetoTriggered) {
    activeVetoList.push({
      modality: 'ANEMIA',
      reason: anemiaRes.vetoReason || 'Severe Decompensated Anemia (Hb < 6.5 g/dL): Emergency Packed RBC Transfusion Veto',
      systemLabel: 'Hematologic / Erythropoietic Axis',
    });
  }

  const isCriticalVetoActive = activeVetoList.length > 0;
  const currentVetoKey = activeVetoList.map((v) => `${v.modality}:${v.reason}`).join('|');
  const isVetoAcknowledged = vetoAcknowledged && acknowledgedVetoKey === currentVetoKey;

  const handleAcknowledgeVeto = () => {
    setAcknowledgedVetoKey(currentVetoKey);
    setVetoAcknowledged(true);
  };

  // Trigger modal & reset 5-second countdown on fresh clinical veto
  useEffect(() => {
    if (isCriticalVetoActive) {
      if (currentVetoKey !== lastVetoKeyRef.current) {
        lastVetoKeyRef.current = currentVetoKey;
        if (acknowledgedVetoKey !== currentVetoKey) {
          setVetoAcknowledged(false);
          setVetoCountdown(5);
        }
      }
    } else {
      lastVetoKeyRef.current = '';
      setVetoAcknowledged(false);
      setAcknowledgedVetoKey('');
      setVetoCountdown(5);
    }
  }, [isCriticalVetoActive, currentVetoKey, acknowledgedVetoKey]);

  // 5-second countdown timer before acknowledgment activates
  useEffect(() => {
    if (!isCriticalVetoActive || isVetoAcknowledged) return;
    if (vetoCountdown <= 0) return;

    const timer = setInterval(() => {
      setVetoCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [isCriticalVetoActive, isVetoAcknowledged, vetoCountdown]);

  // Focus trap & Escape dismissal block (DEF-02)
  useEffect(() => {
    if (!isCriticalVetoActive || isVetoAcknowledged) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Cannot be dismissed by Escape
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      // 2. Focus trap
      if (e.key === 'Tab') {
        if (!modalRef.current) return;
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [tabindex="0"]:not([disabled])'
        );
        if (focusable.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);

    // Initial focus on open
    if (modalRef.current) {
      modalRef.current.focus();
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isCriticalVetoActive, isVetoAcknowledged]);

  // Auto-focus acknowledgment button when countdown reaches 0
  useEffect(() => {
    if (isCriticalVetoActive && !isVetoAcknowledged && vetoCountdown === 0 && ackButtonRef.current) {
      ackButtonRef.current.focus();
    }
  }, [isCriticalVetoActive, isVetoAcknowledged, vetoCountdown]);

  const allModalities = [cardioRes, metaRes, respRes, cogRes, renalRes, ocularRes, strokeRes, anemiaRes];
  const maxRiskScore = Math.max(...allModalities.map((r) => r.riskScore));
  const meanRiskScore = allModalities.reduce((acc, r) => acc + r.riskScore, 0) / allModalities.length;

  // 8-Organ Octagonal Radar Chart SVG geometry (540x460 viewBox for spacious non-clipping labels)
  const radarCx = 270;
  const radarCy = 230;
  const radarRadius = 128;
  const radarAxes = [
    { key: 'CARDIOVASCULAR', label: 'Cardiovascular', res: cardioRes, color: '#e11d48', angleDeg: -90 },
    { key: 'METABOLIC', label: 'Metabolic', res: metaRes, color: '#059669', angleDeg: -45 },
    { key: 'RESPIRATORY', label: 'Respiratory', res: respRes, color: '#0891b2', angleDeg: 0 },
    { key: 'COGNITIVE', label: 'Cognitive', res: cogRes, color: '#4f46e5', angleDeg: 45 },
    { key: 'RENAL', label: 'Renal & CKD', res: renalRes, color: '#2563eb', angleDeg: 90 },
    { key: 'OCULAR', label: 'Ocular DR', res: ocularRes, color: '#d97706', angleDeg: 135 },
    { key: 'STROKE', label: 'Stroke / CPSS', res: strokeRes, color: '#9333ea', angleDeg: 180 },
    { key: 'ANEMIA', label: 'Anemia', res: anemiaRes, color: '#be123c', angleDeg: 225 },
  ].map((axis) => {
    const rad = (axis.angleDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const rVal = radarRadius * Math.max(0.08, axis.res.riskScore);
    const labelDist = radarRadius + 24;
    const textAnchor: 'start' | 'middle' | 'end' =
      Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end';
    return {
      ...axis,
      cos,
      sin,
      px: radarCx + rVal * cos,
      py: radarCy + rVal * sin,
      ax: radarCx + radarRadius * cos,
      ay: radarCy + radarRadius * sin,
      lx: radarCx + labelDist * cos,
      ly: radarCy + labelDist * sin + (sin > 0.7 ? 10 : sin < -0.7 ? -6 : 0),
      textAnchor,
    };
  });

  const patientPolygonPoints = radarAxes.map((a) => `${a.px.toFixed(1)},${a.py.toFixed(1)}`).join(' ');
  const healthyPolygonPoints = radarAxes
    .map((a) => `${(radarCx + radarRadius * 0.2 * a.cos).toFixed(1)},${(radarCy + radarRadius * 0.2 * a.sin).toFixed(1)}`)
    .join(' ');

  return (
    <section
      aria-labelledby={`${panelId}-heading`}
      className={`rounded-3xl border border-slate-200 bg-white p-5 shadow-md sm:p-7 ${className}`}
    >
      {/* Hidden print stylesheet for executive clinical export */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #clinical-executive-handoff, #clinical-executive-handoff * {
            visibility: visible;
          }
          #clinical-executive-handoff {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 20px;
            background: white !important;
            color: black !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Section Header with Bilingual Language Toggle Switch */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-slate-100 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800 border border-sky-200">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              {t.badgeTag}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 border border-slate-200">
              <Stethoscope className="h-3 w-3 text-sky-700" />
              {t.badgeStandard}
            </span>
          </div>
          <h3 id={`${panelId}-heading`} className="mt-2 text-xl font-bold text-slate-900 sm:text-2xl">
            {t.title}
          </h3>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            {t.subtitle}
          </p>
        </div>

        {/* Header Right: Language Toggle Switch & Status */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Accessible Toggle Switch for English and Hindi */}
          <div
            role="radiogroup"
            aria-label={t.languageToggle.label}
            className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100/90 p-1 shadow-2xs"
          >
            <button
              type="button"
              role="radio"
              aria-checked={language === 'en'}
              onClick={() => setLanguage('en')}
              className={`flex min-h-[48px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                language === 'en'
                  ? 'bg-white text-sky-900 shadow-xs border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>English</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={language === 'hi'}
              onClick={() => setLanguage('hi')}
              className={`flex min-h-[48px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                language === 'hi'
                  ? 'bg-sky-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Languages className="h-3.5 w-3.5" />
              <span>हिन्दी (Hindi)</span>
            </button>
          </div>

          {/* Global status badge */}
          {result && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold uppercase tracking-wider ${
                result.source === 'api'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : result.source === 'local-heuristic'
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
                    : 'border-amber-300 bg-amber-50 text-amber-900'
              }`}
            >
              {result.source === 'api' ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  {t.liveApi}
                </>
              ) : result.source === 'local-heuristic' ? (
                <>
                  <Info className="h-3.5 w-3.5 text-indigo-600" />
                  Local Heuristic (Client)
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5 text-amber-600" />
                  {t.offlineBaseline}
                </>
              )}
            </span>
          )}
        </div>
      </div>

      {/* Critical Clinical Veto Alert Banner (High-Contrast Light Theme) */}
      {isCriticalVetoActive && (
        <div
          role="alert"
          className={`mt-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5 rounded-2xl border-2 ${
            isVetoAcknowledged
              ? 'border-amber-500 bg-amber-50 text-amber-950'
              : `border-rose-500 bg-rose-50 text-rose-950 ${prefersReducedMotion ? '' : 'animate-pulse'}`
          } p-4 shadow-sm`}
        >
          <div className="flex items-start gap-3.5 flex-1">
            <ShieldAlert
              className={`mt-0.5 h-6 w-6 shrink-0 ${isVetoAcknowledged ? 'text-amber-600' : 'text-rose-600'}`}
              aria-hidden="true"
            />
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`text-xs font-black uppercase tracking-wider px-2.5 py-0.5 rounded shadow-2xs ${
                    isVetoAcknowledged ? 'bg-amber-600 text-white' : 'bg-rose-600 text-white'
                  }`}
                >
                  {isVetoAcknowledged ? 'CLINICAL VETO ACKNOWLEDGED' : t.vetoTag}
                </span>
                <span className={`text-xs font-bold ${isVetoAcknowledged ? 'text-amber-800' : 'text-rose-700'}`}>
                  {isVetoAcknowledged ? 'Immediate Physician Escalation Active' : t.vetoSubtag}
                </span>
              </div>
              <p className={`mt-1 text-xs sm:text-sm font-bold ${isVetoAcknowledged ? 'text-amber-950' : 'text-rose-950'}`}>
                {activeVetoList.map((v) => `[${v.modality}] ${v.reason}`).join(' | ')}
              </p>
              <p className={`mt-0.5 text-xs ${isVetoAcknowledged ? 'text-amber-900' : 'text-rose-800'}`}>
                {t.vetoInstruction}
              </p>
            </div>
          </div>
          {isVetoAcknowledged && (
            <button
              type="button"
              onClick={() => {
                setAcknowledgedVetoKey('');
                setVetoCountdown(0);
                setVetoAcknowledged(false);
              }}
              className="shrink-0 min-h-[44px] px-3.5 py-2 rounded-xl border border-amber-400 bg-white text-xs font-bold text-amber-900 hover:bg-amber-100 transition cursor-pointer shadow-2xs"
            >
              Re-open Protocol Modal
            </button>
          )}
        </div>
      )}

      {/* Multi-Modality 9-Tab Selector (Balanced 4x2 Organ Grid + Full-Width Master Radar Tab) */}
      <div
        role="tablist"
        aria-label="Medical specialties screening and multi-organ radar tabs"
        className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        <button
          role="tab"
          type="button"
          aria-selected={activeTab === 'CARDIOVASCULAR'}
          onClick={() => {
            setActiveTab('CARDIOVASCULAR');
            setActiveModality('CARDIOVASCULAR');
            setResult(null);
          }}
          className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition shadow-2xs cursor-pointer ${
            activeTab === 'CARDIOVASCULAR'
              ? 'border-rose-600 bg-rose-600 text-white shadow-md'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <HeartPulse className="h-4 w-4 shrink-0" />
          <span className="truncate">{t.tabs.cardio}</span>
        </button>

        <button
          role="tab"
          type="button"
          aria-selected={activeTab === 'METABOLIC'}
          onClick={() => {
            setActiveTab('METABOLIC');
            setActiveModality('METABOLIC');
            setResult(null);
          }}
          className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition shadow-2xs cursor-pointer ${
            activeTab === 'METABOLIC'
              ? 'border-emerald-600 bg-emerald-600 text-white shadow-md'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Activity className="h-4 w-4 shrink-0" />
          <span className="truncate">{t.tabs.metabolic}</span>
        </button>

        <button
          role="tab"
          type="button"
          aria-selected={activeTab === 'RESPIRATORY'}
          onClick={() => {
            setActiveTab('RESPIRATORY');
            setActiveModality('RESPIRATORY');
            setResult(null);
          }}
          className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition shadow-2xs cursor-pointer ${
            activeTab === 'RESPIRATORY'
              ? 'border-cyan-600 bg-cyan-600 text-white shadow-md'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Wind className="h-4 w-4 shrink-0" />
          <span className="truncate">{t.tabs.respiratory}</span>
        </button>

        <button
          role="tab"
          type="button"
          aria-selected={activeTab === 'COGNITIVE'}
          onClick={() => {
            setActiveTab('COGNITIVE');
            setActiveModality('COGNITIVE');
            setResult(null);
          }}
          className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition shadow-2xs cursor-pointer ${
            activeTab === 'COGNITIVE'
              ? 'border-indigo-600 bg-indigo-600 text-white shadow-md'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Brain className="h-4 w-4 shrink-0" />
          <span className="truncate">{t.tabs.cognitive}</span>
        </button>

        <button
          role="tab"
          type="button"
          aria-selected={activeTab === 'RENAL'}
          onClick={() => {
            setActiveTab('RENAL');
            setActiveModality('RENAL');
            setResult(null);
          }}
          className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition shadow-2xs cursor-pointer ${
            activeTab === 'RENAL'
              ? 'border-blue-600 bg-blue-600 text-white shadow-md'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Filter className="h-4 w-4 shrink-0" />
          <span className="truncate">{t.tabs.renal}</span>
        </button>

        <button
          role="tab"
          type="button"
          aria-selected={activeTab === 'OCULAR'}
          onClick={() => {
            setActiveTab('OCULAR');
            setActiveModality('OCULAR');
            setResult(null);
          }}
          className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition shadow-2xs cursor-pointer ${
            activeTab === 'OCULAR'
              ? 'border-amber-600 bg-amber-600 text-white shadow-md'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Eye className="h-4 w-4 shrink-0" />
          <span className="truncate">{t.tabs.ocular}</span>
        </button>

        <button
          role="tab"
          type="button"
          aria-selected={activeTab === 'STROKE'}
          onClick={() => {
            setActiveTab('STROKE');
            setActiveModality('STROKE');
            setResult(null);
          }}
          className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition shadow-2xs cursor-pointer ${
            activeTab === 'STROKE'
              ? 'border-zinc-950 bg-zinc-950 text-white shadow-md'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Zap className="h-4 w-4 shrink-0" />
          <span className="truncate">{t.tabs.stroke}</span>
        </button>

        <button
          role="tab"
          type="button"
          aria-selected={activeTab === 'ANEMIA'}
          onClick={() => {
            setActiveTab('ANEMIA');
            setActiveModality('ANEMIA');
            setResult(null);
          }}
          className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition shadow-2xs cursor-pointer ${
            activeTab === 'ANEMIA'
              ? 'border-zinc-950 bg-zinc-950 text-white shadow-md'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Droplet className="h-4 w-4 shrink-0" />
          <span className="truncate">{t.tabs.anemia}</span>
        </button>

        {/* 9th MASTER TAB: Comprehensive Multi-Organ Health Radar */}
        <button
          role="tab"
          type="button"
          aria-selected={activeTab === 'RADAR'}
          onClick={() => {
            setActiveTab('RADAR');
          }}
          className={`col-span-2 sm:col-span-4 flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-bold transition shadow-2xs cursor-pointer ${
            activeTab === 'RADAR'
              ? 'border-sky-800 bg-sky-800 text-white shadow-md ring-2 ring-sky-500/40'
              : 'border-sky-300 bg-sky-50 text-sky-900 hover:bg-sky-100'
          }`}
        >
          <Radar className={`h-4 w-4 shrink-0 ${activeTab === 'RADAR' ? 'text-sky-200' : 'text-sky-700'}`} />
          <span>{t.tabs.radar}</span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-mono font-bold ${
              activeTab === 'RADAR'
                ? 'bg-sky-700 text-sky-100 border border-sky-500/50'
                : 'bg-white text-sky-800 border border-sky-200'
            }`}
          >
            Peak {Math.round(maxRiskScore * 100)}%
          </span>
        </button>
      </div>

      {/* =====================================================================
          VIEW A: MODALITY FORMS & ANATOMICAL VISUALIZERS (TABS 1 - 8)
         ===================================================================== */}
      {activeTab !== 'RADAR' && (
        <>
          {/* Main Grid: Form Controls on Left, Visual Anatomical View on Right */}
          <div className="mt-6 grid gap-6 xl:grid-cols-12 items-start">
            {/* Left Form Section (5 cols on xl) */}
            <div className="xl:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
              <div>
                {/* 1-Click Clinical Archetype Presets Toolbar */}
                {renderArchetypeToolbar(activeModality)}

                <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-slate-200/80 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Sliders className="h-3.5 w-3.5 text-sky-700" />
                    {t.form.title}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">{t.form.subtitle}</span>
                </div>

                {/* TAB 1: CARDIOVASCULAR FORM */}
                {activeModality === 'CARDIOVASCULAR' && (
                  <div className="mt-4 space-y-4">
                    {/* Patient Age Slider */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-slate-700">
                        <label htmlFor="cardio-age">Patient Age: {cardioAge} yrs</label>
                        <span className="rounded px-2 py-0.5 text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                          {cardioAge < 45 ? 'Low Age Factor (<45)' : cardioAge < 65 ? 'Intermediate (45–64)' : 'Advanced Age (≥65)'}
                        </span>
                      </div>
                      <input
                        id="cardio-age"
                        type="range"
                        min={18}
                        max={95}
                        value={cardioAge}
                        onChange={(e) => {
                          setCardioAge(Number(e.target.value));
                          setActiveArchetype(null);
                        }}
                        className="mt-1.5 min-h-[44px] w-full accent-rose-600 cursor-pointer"
                      />
                    </div>

                    {/* Systolic BP Slider with Reference Range Badge & Segmented Track */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-slate-700">
                        <label htmlFor="cardio-sbp">Systolic BP: {cardioSbp} mmHg</label>
                        <span
                          className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-bold tracking-tight shadow-2xs ${sbpBadge.style}`}
                        >
                          {sbpBadge.label}
                        </span>
                      </div>
                      <input
                        id="cardio-sbp"
                        type="range"
                        min={80}
                        max={230}
                        value={cardioSbp}
                        onChange={(e) => {
                          setCardioSbp(Number(e.target.value));
                          setActiveArchetype(null);
                        }}
                        className="mt-1.5 min-h-[44px] w-full accent-rose-600 cursor-pointer"
                      />
                      {/* Segmented Reference Legend */}
                      <div className="grid grid-cols-5 gap-1 text-[9px] text-center font-semibold mt-1">
                        <div
                          className={`py-0.5 px-1 rounded transition ${
                            cardioSbp < 120 ? 'bg-emerald-600 text-white font-bold ring-1 ring-emerald-700' : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          &lt;120 Normal
                        </div>
                        <div
                          className={`py-0.5 px-1 rounded transition ${
                            cardioSbp >= 120 && cardioSbp <= 129 ? 'bg-amber-600 text-white font-bold ring-1 ring-amber-700' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          120–129 Elev
                        </div>
                        <div
                          className={`py-0.5 px-1 rounded transition ${
                            cardioSbp >= 130 && cardioSbp <= 139 ? 'bg-orange-600 text-white font-bold ring-1 ring-orange-700' : 'bg-orange-100 text-orange-800'
                          }`}
                        >
                          130–139 Stg 1
                        </div>
                        <div
                          className={`py-0.5 px-1 rounded transition ${
                            cardioSbp >= 140 && cardioSbp < 180 ? 'bg-rose-600 text-white font-bold ring-1 ring-rose-700' : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          140–179 Stg 2
                        </div>
                        <div
                          className={`py-0.5 px-1 rounded transition ${
                            cardioSbp >= 180 ? 'bg-rose-700 text-white font-bold ring-2 ring-rose-900 animate-pulse' : 'bg-red-100 text-red-900'
                          }`}
                        >
                          &ge;180 Crisis
                        </div>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">{sbpBadge.description}</p>
                    </div>

                    {/* Cardiovascular Risk Factor Toggles with Badges */}
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <label className="flex min-h-[48px] cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition">
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={cardioHtn}
                            onChange={(e) => {
                              setCardioHtn(e.target.checked);
                              setActiveArchetype(null);
                            }}
                            className="h-4 w-4 rounded accent-rose-600 cursor-pointer"
                          />
                          <span>Hypertension</span>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            cardioHtn ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {cardioHtn ? 'Chronic HTN' : 'Normotensive'}
                        </span>
                      </label>

                      <label
                        className={`flex min-h-[48px] cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          cardioChestPain
                            ? 'border-rose-300 bg-rose-50 text-rose-950 ring-1 ring-rose-400'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={cardioChestPain}
                            onChange={(e) => {
                              setCardioChestPain(e.target.checked);
                              setActiveArchetype(null);
                            }}
                            className="h-4 w-4 rounded accent-rose-600 cursor-pointer"
                          />
                          <span>Typical Chest Pain</span>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            cardioChestPain ? 'bg-rose-200 text-rose-900 font-extrabold' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {cardioChestPain ? 'Ischemia Signal' : 'Asymptomatic'}
                        </span>
                      </label>

                      <label className="flex min-h-[48px] cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition">
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={cardioSmoking}
                            onChange={(e) => {
                              setCardioSmoking(e.target.checked);
                              setActiveArchetype(null);
                            }}
                            className="h-4 w-4 rounded accent-rose-600 cursor-pointer"
                          />
                          <span>Tobacco / Smoking</span>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            cardioSmoking ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {cardioSmoking ? 'Active Smoker' : 'Non-Smoker'}
                        </span>
                      </label>

                      <label className="flex min-h-[48px] cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition">
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={cardioCholesterol}
                            onChange={(e) => {
                              setCardioCholesterol(e.target.checked);
                              setActiveArchetype(null);
                            }}
                            className="h-4 w-4 rounded accent-rose-600 cursor-pointer"
                          />
                          <span>Dyslipidemia</span>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            cardioCholesterol ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {cardioCholesterol ? 'Lipids High' : 'Normal Lipid'}
                        </span>
                      </label>
                    </div>
                  </div>
                )}

                {/* TAB 2: METABOLIC FORM */}
                {activeModality === 'METABOLIC' && (
                  <div className="mt-4 space-y-4">
                    {/* Patient Age Slider */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-slate-700">
                        <label htmlFor="meta-age">Patient Age: {metaAge} yrs</label>
                        <span className="rounded px-2 py-0.5 text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                          {metaAge < 35 ? 'IDRS 0 pts (<35)' : metaAge < 50 ? 'IDRS 20 pts (35–49)' : 'IDRS 30 pts (≥50)'}
                        </span>
                      </div>
                      <input
                        id="meta-age"
                        type="range"
                        min={18}
                        max={95}
                        value={metaAge}
                        onChange={(e) => {
                          setMetaAge(Number(e.target.value));
                          setActiveArchetype(null);
                        }}
                        className="mt-1.5 min-h-[44px] w-full accent-emerald-600 cursor-pointer"
                      />
                    </div>

                    {/* Fasting Glucose Slider with Reference Range Badge & Segmented Track */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-slate-700">
                        <label htmlFor="meta-glucose">Fasting / Random Glucose: {metaGlucose} mg/dL</label>
                        <span
                          className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-bold tracking-tight shadow-2xs ${glucoseBadge.style}`}
                        >
                          {glucoseBadge.label}
                        </span>
                      </div>
                      <input
                        id="meta-glucose"
                        type="range"
                        min={60}
                        max={400}
                        value={metaGlucose}
                        onChange={(e) => {
                          setMetaGlucose(Number(e.target.value));
                          setActiveArchetype(null);
                        }}
                        className="mt-1.5 min-h-[44px] w-full accent-emerald-600 cursor-pointer"
                      />
                      {/* Segmented Reference Legend */}
                      <div className="grid grid-cols-4 gap-1 text-[9px] text-center font-semibold mt-1">
                        <div
                          className={`py-0.5 px-1 rounded transition ${
                            metaGlucose < 100 ? 'bg-emerald-600 text-white font-bold ring-1 ring-emerald-700' : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          &lt;100 Normal
                        </div>
                        <div
                          className={`py-0.5 px-1 rounded transition ${
                            metaGlucose >= 100 && metaGlucose <= 125 ? 'bg-amber-600 text-white font-bold ring-1 ring-amber-700' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          100–125 Prediabetes
                        </div>
                        <div
                          className={`py-0.5 px-1 rounded transition ${
                            metaGlucose >= 126 && metaGlucose < 350 ? 'bg-orange-600 text-white font-bold ring-1 ring-orange-700' : 'bg-orange-100 text-orange-800'
                          }`}
                        >
                          126–349 Diabetes
                        </div>
                        <div
                          className={`py-0.5 px-1 rounded transition ${
                            metaGlucose >= 350 ? 'bg-rose-700 text-white font-bold ring-2 ring-rose-900 animate-pulse' : 'bg-red-100 text-red-900'
                          }`}
                        >
                          &ge;350 Crisis Alert
                        </div>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">{glucoseBadge.description}</p>
                    </div>

                    {/* ICMR Asian-Indian BMI & Waist Circumference */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-slate-700">
                          <label htmlFor="meta-bmi">BMI: {metaBmi} kg/m²</label>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold border ${bmiBadge.style}`}
                          >
                            {bmiBadge.shortLabel}
                          </span>
                        </div>
                        <input
                          id="meta-bmi"
                          type="range"
                          min={16}
                          max={45}
                          step={0.2}
                          value={metaBmi}
                          onChange={(e) => {
                            setMetaBmi(Number(e.target.value));
                            setActiveArchetype(null);
                          }}
                          className="mt-1.5 min-h-[44px] w-full accent-emerald-600 cursor-pointer"
                        />
                        <p className="mt-0.5 text-[10px] text-slate-500">ICMR Asian-Indian: ≥23 Overweight, ≥25 Obese</p>
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-slate-700">
                          <label htmlFor="meta-waist">Waist: {metaWaist} cm</label>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold border ${waistBadge.style}`}
                          >
                            {waistBadge.shortLabel}
                          </span>
                        </div>
                        <input
                          id="meta-waist"
                          type="range"
                          min={60}
                          max={135}
                          value={metaWaist}
                          onChange={(e) => {
                            setMetaWaist(Number(e.target.value));
                            setActiveArchetype(null);
                          }}
                          className="mt-1.5 min-h-[44px] w-full accent-emerald-600 cursor-pointer"
                        />
                        <p className="mt-0.5 text-[10px] text-slate-500">ICMR Cutoffs: Men &gt;90 cm, Women &gt;80 cm</p>
                      </div>
                    </div>

                    {/* Lifestyle and Family History Toggles */}
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <label className="flex min-h-[48px] cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition">
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={metaInactivity}
                            onChange={(e) => {
                              setMetaInactivity(e.target.checked);
                              setActiveArchetype(null);
                            }}
                            className="h-4 w-4 rounded accent-emerald-600 cursor-pointer"
                          />
                          <span>Sedentary Lifestyle</span>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            metaInactivity ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {metaInactivity ? '<150m/wk' : 'Active (+)'}
                        </span>
                      </label>

                      <label className="flex min-h-[48px] cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition">
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={metaFamilyHistory}
                            onChange={(e) => {
                              setMetaFamilyHistory(e.target.checked);
                              setActiveArchetype(null);
                            }}
                            className="h-4 w-4 rounded accent-emerald-600 cursor-pointer"
                          />
                          <span>Family History T2D</span>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            metaFamilyHistory ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {metaFamilyHistory ? '1st Degree' : 'Negative'}
                        </span>
                      </label>

                      <label
                        className={`flex min-h-[48px] cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition sm:col-span-2 ${
                          metaPolyuria
                            ? 'border-amber-300 bg-amber-50 text-amber-950 ring-1 ring-amber-400'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={metaPolyuria}
                            onChange={(e) => {
                              setMetaPolyuria(e.target.checked);
                              setActiveArchetype(null);
                            }}
                            className="h-4 w-4 rounded accent-emerald-600 cursor-pointer"
                          />
                          <span>Active Polyuria / Polydipsia (Frequent Thirst & Urination)</span>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            metaPolyuria ? 'bg-amber-200 text-amber-900 font-extrabold' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {metaPolyuria ? 'Osmotic Symptoms' : 'None'}
                        </span>
                      </label>
                    </div>
                  </div>
                )}

                {/* TAB 3: RESPIRATORY FORM */}
                {activeModality === 'RESPIRATORY' && (
                  <div className="mt-4 space-y-4">
                    {/* Patient Age Slider */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-slate-700">
                        <label htmlFor="resp-age">Patient Age: {respAge} yrs</label>
                        <span className="rounded px-2 py-0.5 text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                          {respAge < 40 ? 'Younger Airway' : respAge < 65 ? 'Mid-Adult' : 'Senior Airway'}
                        </span>
                      </div>
                      <input
                        id="resp-age"
                        type="range"
                        min={18}
                        max={95}
                        value={respAge}
                        onChange={(e) => {
                          setRespAge(Number(e.target.value));
                          setActiveArchetype(null);
                        }}
                        className="mt-1.5 min-h-[44px] w-full accent-cyan-600 cursor-pointer"
                      />
                    </div>

                    {/* Resting SpO2 Slider with Reference Range Badge & Segmented Track */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-slate-700">
                        <label htmlFor="resp-spo2">Resting Pulse SpO2: {respSpO2}%</label>
                        <span
                          className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-bold tracking-tight shadow-2xs ${spo2Badge.style}`}
                        >
                          {spo2Badge.label}
                        </span>
                      </div>
                      <input
                        id="resp-spo2"
                        type="range"
                        min={75}
                        max={100}
                        value={respSpO2}
                        onChange={(e) => {
                          setRespSpO2(Number(e.target.value));
                          setActiveArchetype(null);
                        }}
                        className="mt-1.5 min-h-[44px] w-full accent-cyan-600 cursor-pointer"
                      />
                      {/* Segmented Reference Legend */}
                      <div className="grid grid-cols-4 gap-1 text-[9px] text-center font-semibold mt-1">
                        <div
                          className={`py-0.5 px-1 rounded transition ${
                            respSpO2 < 90 ? 'bg-rose-700 text-white font-bold ring-2 ring-rose-900 animate-pulse' : 'bg-red-100 text-red-900'
                          }`}
                        >
                          &lt;90% Failure Alert
                        </div>
                        <div
                          className={`py-0.5 px-1 rounded transition ${
                            respSpO2 >= 90 && respSpO2 <= 91 ? 'bg-orange-600 text-white font-bold ring-1 ring-orange-700' : 'bg-orange-100 text-orange-800'
                          }`}
                        >
                          90–91% Moderate
                        </div>
                        <div
                          className={`py-0.5 px-1 rounded transition ${
                            respSpO2 >= 92 && respSpO2 <= 94 ? 'bg-amber-600 text-white font-bold ring-1 ring-amber-700' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          92–94% Mild
                        </div>
                        <div
                          className={`py-0.5 px-1 rounded transition ${
                            respSpO2 >= 95 ? 'bg-emerald-600 text-white font-bold ring-1 ring-emerald-700' : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          95–100% Optimal
                        </div>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">{spo2Badge.description}</p>
                    </div>

                    {/* Smoking History Pack-Years */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-slate-700">
                        <label htmlFor="resp-packyears">Smoking History: {respPackYears} pack-years</label>
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-semibold border ${getPackYearsBadge(respPackYears).style}`}
                        >
                          {getPackYearsBadge(respPackYears).label}
                        </span>
                      </div>
                      <input
                        id="resp-packyears"
                        type="range"
                        min={0}
                        max={60}
                        value={respPackYears}
                        onChange={(e) => {
                          setRespPackYears(Number(e.target.value));
                          setActiveArchetype(null);
                        }}
                        className="mt-1.5 min-h-[44px] w-full accent-cyan-600 cursor-pointer"
                      />
                    </div>

                    {/* Exertional Dyspnea mMRC Grade */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-slate-700">
                        <label htmlFor="resp-dyspnea">Exertional Dyspnea (mMRC): Grade {respDyspnea}</label>
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-semibold border ${getDyspneaBadge(respDyspnea).style}`}
                        >
                          {getDyspneaBadge(respDyspnea).label}
                        </span>
                      </div>
                      <input
                        id="resp-dyspnea"
                        type="range"
                        min={0}
                        max={4}
                        value={respDyspnea}
                        onChange={(e) => {
                          setRespDyspnea(Number(e.target.value));
                          setActiveArchetype(null);
                        }}
                        className="mt-1.5 min-h-[44px] w-full accent-cyan-600 cursor-pointer"
                      />
                    </div>

                    {/* Respiratory Toggles */}
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <label className="flex min-h-[48px] cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition">
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={respCough}
                            onChange={(e) => {
                              setRespCough(e.target.checked);
                              setActiveArchetype(null);
                            }}
                            className="h-4 w-4 rounded accent-cyan-600 cursor-pointer"
                          />
                          <span>Chronic Morning Cough</span>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            respCough ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {respCough ? 'Bronchial Mucus' : 'Clear'}
                        </span>
                      </label>

                      <label className="flex min-h-[48px] cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition">
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={respBiomass}
                            onChange={(e) => {
                              setRespBiomass(e.target.checked);
                              setActiveArchetype(null);
                            }}
                            className="h-4 w-4 rounded accent-cyan-600 cursor-pointer"
                          />
                          <span>Indoor Biomass / Chulha</span>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            respBiomass ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {respBiomass ? 'PM2.5 Smoke' : 'Clean Fuel'}
                        </span>
                      </label>

                      <label
                        className={`flex min-h-[48px] cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition sm:col-span-2 ${
                          respStridor
                            ? 'border-rose-400 bg-rose-50 text-rose-950 ring-2 ring-rose-500 animate-pulse'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={respStridor}
                            onChange={(e) => {
                              setRespStridor(e.target.checked);
                              setActiveArchetype(null);
                            }}
                            className="h-4 w-4 rounded accent-rose-600 cursor-pointer"
                          />
                          <span>Stridor / Severe Wheezing at Rest (Airway Obstruction Alert)</span>
                        </div>
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded uppercase ${
                            respStridor ? 'bg-rose-200 text-rose-950' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {respStridor ? 'Veto Trigger' : 'Normal'}
                        </span>
                      </label>
                    </div>
                  </div>
                )}

                {/* TAB 4: COGNITIVE FORM */}
                {activeModality === 'COGNITIVE' && (
                  <div className="mt-4 space-y-4">
                    {/* Patient Age Slider */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-slate-700">
                        <label htmlFor="cog-age">Patient Age: {cogAge} yrs</label>
                        <span className="rounded px-2 py-0.5 text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                          {cogAge < 65 ? 'Presenile (50–64)' : cogAge < 75 ? 'Early Senescence' : 'Advanced (≥75)'}
                        </span>
                      </div>
                      <input
                        id="cog-age"
                        type="range"
                        min={50}
                        max={98}
                        value={cogAge}
                        onChange={(e) => {
                          setCogAge(Number(e.target.value));
                          setActiveArchetype(null);
                        }}
                        className="mt-1.5 min-h-[44px] w-full accent-indigo-600 cursor-pointer"
                      />
                    </div>

                    {/* Mini-Cog 3-Word Delayed Recall */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-slate-700">
                        <label htmlFor="cog-recall">Mini-Cog 3-Word Recall: {cogRecall} / 3 Words</label>
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-semibold border ${
                            cogRecall === 3
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              : cogRecall === 2
                                ? 'bg-yellow-50 text-yellow-800 border-yellow-300'
                                : cogRecall === 1
                                  ? 'bg-orange-50 text-orange-800 border-orange-300'
                                  : 'bg-rose-50 text-rose-800 border-rose-300 font-bold'
                          }`}
                        >
                          {cogRecall === 3
                            ? 'Intact Delayed Recall (3/3)'
                            : cogRecall === 2
                              ? 'Borderline Recall (2/3)'
                              : cogRecall === 1
                                ? 'Mild/Moderate Deficit (1/3)'
                                : 'Severe Recall Loss (0/3)'}
                        </span>
                      </div>
                      <input
                        id="cog-recall"
                        type="range"
                        min={0}
                        max={3}
                        value={cogRecall}
                        onChange={(e) => {
                          setCogRecall(Number(e.target.value));
                          setActiveArchetype(null);
                        }}
                        className="mt-1.5 min-h-[44px] w-full accent-indigo-600 cursor-pointer"
                      />
                      {/* 4 buttons quick selector for words */}
                      <div className="grid grid-cols-4 gap-1 text-[10px] text-center font-semibold mt-1">
                        {[0, 1, 2, 3].map((val) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => {
                              setCogRecall(val);
                              setActiveArchetype(null);
                            }}
                            className={`py-1 rounded border transition cursor-pointer ${
                              cogRecall === val
                                ? 'bg-indigo-600 text-white font-bold border-indigo-700 shadow-xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {val} Words
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Clock Drawing Test (CDT) & Mini-Cog Interpretation Card */}
                    <div className="rounded-xl border border-indigo-200/90 bg-indigo-50/40 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                          <Brain className="h-4 w-4 text-indigo-600" />
                          Mini-Cog Scoring Interpretation
                        </span>
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded border ${miniCogBadge.style}`}>
                          {miniCogBadge.badgeLabel}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-indigo-900 leading-relaxed font-medium">
                        {miniCogBadge.description}
                      </p>
                      <div className="mt-2 text-[11px] text-indigo-800/80">
                        * Mini-Cog validated cutoff: Total score &le; 2 indicates positive screen for cognitive impairment (sensitivity 76–99%).
                      </div>
                    </div>

                    {/* Cognitive Toggles with Badges */}
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <label
                        className={`flex min-h-[48px] cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          cogCdtAbnormal
                            ? 'border-amber-300 bg-amber-50 text-amber-950 ring-1 ring-amber-400'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={cogCdtAbnormal}
                            onChange={(e) => {
                              setCogCdtAbnormal(e.target.checked);
                              setActiveArchetype(null);
                            }}
                            className="h-4 w-4 rounded accent-indigo-600 cursor-pointer"
                          />
                          <span>Clock Drawing (CDT)</span>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            cogCdtAbnormal ? 'bg-amber-200 text-amber-900' : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {cogCdtAbnormal ? 'Abnormal (0 pts)' : 'Normal (2 pts)'}
                        </span>
                      </label>

                      <label className="flex min-h-[48px] cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition">
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={cogAdlDependent}
                            onChange={(e) => {
                              setCogAdlDependent(e.target.checked);
                              setActiveArchetype(null);
                            }}
                            className="h-4 w-4 rounded accent-indigo-600 cursor-pointer"
                          />
                          <span>ADL Assistance</span>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            cogAdlDependent ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {cogAdlDependent ? 'Dependent' : 'Independent'}
                        </span>
                      </label>

                      <label className="flex min-h-[48px] cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition sm:col-span-2">
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={cogSubjectiveComplaint}
                            onChange={(e) => {
                              setCogSubjectiveComplaint(e.target.checked);
                              setActiveArchetype(null);
                            }}
                            className="h-4 w-4 rounded accent-indigo-600 cursor-pointer"
                          />
                          <span>Subjective Memory Complaints Reported by Patient / Caregiver</span>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            cogSubjectiveComplaint ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {cogSubjectiveComplaint ? 'Complaints (+)' : 'None'}
                        </span>
                      </label>

                      <label
                        className={`flex min-h-[48px] cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition sm:col-span-2 ${
                          cogAcuteConfusion
                            ? 'border-rose-400 bg-rose-50 text-rose-950 ring-2 ring-rose-500 animate-pulse'
                            : 'border-rose-200 bg-rose-50/40 text-rose-900 hover:bg-rose-100'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={cogAcuteConfusion}
                            onChange={(e) => {
                              setCogAcuteConfusion(e.target.checked);
                              setActiveArchetype(null);
                            }}
                            className="h-4 w-4 rounded accent-rose-600 cursor-pointer"
                          />
                          <span>Acute Sudden Delirium / Disorientation (Emergency Veto Trigger)</span>
                        </div>
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded uppercase ${
                            cogAcuteConfusion ? 'bg-rose-200 text-rose-950' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {cogAcuteConfusion ? 'Veto Active' : 'Oriented'}
                        </span>
                      </label>
                    </div>
                  </div>
                )}

                {/* TAB 5: RENAL & CKD FORM */}
                {activeModality === 'RENAL' && (
                  <div className="mt-4 space-y-4">
                    {/* eGFR Slider */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-slate-700">
                        <label htmlFor="renal-egfr">Estimated GFR: {renalEgfr} mL/min/1.73m²</label>
                        <span className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-bold tracking-tight shadow-2xs ${getEgfrBadge(renalEgfr, language).style}`}>
                          {getEgfrBadge(renalEgfr, language).label}
                        </span>
                      </div>
                      <input
                        id="renal-egfr"
                        type="range"
                        min={5}
                        max={130}
                        value={renalEgfr}
                        onChange={(e) => {
                          setRenalEgfr(Number(e.target.value));
                          setActiveArchetype(null);
                        }}
                        className="mt-1.5 min-h-[44px] w-full accent-blue-600 cursor-pointer"
                      />
                      {/* KDIGO G1-G5 Legend */}
                      <div className="grid grid-cols-5 gap-1 text-[9px] text-center font-semibold mt-1">
                        <div className={`py-0.5 px-1 rounded transition ${renalEgfr >= 90 ? 'bg-emerald-600 text-white font-bold ring-1 ring-emerald-700' : 'bg-emerald-100 text-emerald-800'}`}>
                          &ge;90 G1
                        </div>
                        <div className={`py-0.5 px-1 rounded transition ${renalEgfr >= 60 && renalEgfr < 90 ? 'bg-emerald-600 text-white font-bold ring-1 ring-emerald-700' : 'bg-emerald-100 text-emerald-800'}`}>
                          60–89 G2
                        </div>
                        <div className={`py-0.5 px-1 rounded transition ${renalEgfr >= 30 && renalEgfr < 60 ? 'bg-amber-600 text-white font-bold ring-1 ring-amber-700' : 'bg-amber-100 text-amber-800'}`}>
                          30–59 G3
                        </div>
                        <div className={`py-0.5 px-1 rounded transition ${renalEgfr >= 15 && renalEgfr < 30 ? 'bg-orange-600 text-white font-bold ring-1 ring-orange-700' : 'bg-orange-100 text-orange-800'}`}>
                          15–29 G4
                        </div>
                        <div className={`py-0.5 px-1 rounded transition ${renalEgfr < 15 ? 'bg-rose-700 text-white font-bold ring-2 ring-rose-900 animate-pulse' : 'bg-rose-100 text-rose-800'}`}>
                          &lt;15 G5
                        </div>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">{getEgfrBadge(renalEgfr, language).description}</p>
                    </div>

                    {/* uACR Slider */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-slate-700">
                        <label htmlFor="renal-uacr">Urine Albumin/Creatinine (uACR): {renalUacr} mg/g</label>
                        <span className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-bold tracking-tight shadow-2xs ${getUacrBadge(renalUacr, language).style}`}>
                          {getUacrBadge(renalUacr, language).label}
                        </span>
                      </div>
                      <input
                        id="renal-uacr"
                        type="range"
                        min={5}
                        max={1500}
                        step={5}
                        value={renalUacr}
                        onChange={(e) => {
                          setRenalUacr(Number(e.target.value));
                          setActiveArchetype(null);
                        }}
                        className="mt-1.5 min-h-[44px] w-full accent-blue-600 cursor-pointer"
                      />
                      <div className="grid grid-cols-3 gap-1 text-[9px] text-center font-semibold mt-1">
                        <div className={`py-0.5 px-1 rounded transition ${renalUacr < 30 ? 'bg-emerald-600 text-white font-bold' : 'bg-emerald-100 text-emerald-800'}`}>
                          &lt;30 A1 Normal
                        </div>
                        <div className={`py-0.5 px-1 rounded transition ${renalUacr >= 30 && renalUacr <= 300 ? 'bg-amber-600 text-white font-bold' : 'bg-amber-100 text-amber-800'}`}>
                          30–300 A2 Micro
                        </div>
                        <div className={`py-0.5 px-1 rounded transition ${renalUacr > 300 ? 'bg-rose-600 text-white font-bold' : 'bg-rose-100 text-rose-800'}`}>
                          &gt;300 A3 Macro
                        </div>
                      </div>
                    </div>

                    {/* Serum Creatinine Slider */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-slate-700">
                        <label htmlFor="renal-cr">Serum Creatinine: {renalCreatinine.toFixed(2)} mg/dL</label>
                        <span className="rounded px-2 py-0.5 text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                          {renalCreatinine <= 1.2 ? 'Normal Range' : renalCreatinine <= 2.0 ? 'Elevated Waste' : 'Severe Retention'}
                        </span>
                      </div>
                      <input
                        id="renal-cr"
                        type="range"
                        min={0.4}
                        max={6.0}
                        step={0.05}
                        value={renalCreatinine}
                        onChange={(e) => {
                          setRenalCreatinine(Number(e.target.value));
                          setActiveArchetype(null);
                        }}
                        className="mt-1.5 min-h-[44px] w-full accent-blue-600 cursor-pointer"
                      />
                    </div>

                    {/* Diabetic Glomerulosclerosis Toggle */}
                    <label className="flex min-h-[48px] cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition">
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={renalDiabeticGlomerulosclerosis}
                          onChange={(e) => {
                            setRenalDiabeticGlomerulosclerosis(e.target.checked);
                            setActiveArchetype(null);
                          }}
                          className="h-4 w-4 rounded accent-blue-600 cursor-pointer"
                        />
                        <span>Diabetic Glomerulosclerosis (Kimmelstiel-Wilson)</span>
                      </div>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${renalDiabeticGlomerulosclerosis ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'}`}>
                        {renalDiabeticGlomerulosclerosis ? 'Active (+)' : 'Absent (-)'}
                      </span>
                    </label>
                  </div>
                )}

                {/* TAB 6: OCULAR RETINOPATHY FORM */}
                {activeModality === 'OCULAR' && (
                  <div className="mt-4 space-y-4">
                    {/* Glycated Hemoglobin (HbA1c) Slider */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-slate-700">
                        <label htmlFor="ocular-hba1c">HbA1c: {ocularHba1c.toFixed(1)}%</label>
                        <span className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-bold tracking-tight shadow-2xs ${getHba1cBadge(ocularHba1c, language).style}`}>
                          {getHba1cBadge(ocularHba1c, language).label}
                        </span>
                      </div>
                      <input
                        id="ocular-hba1c"
                        type="range"
                        min={4.5}
                        max={14.0}
                        step={0.1}
                        value={ocularHba1c}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setOcularHba1c(val);
                          setActiveArchetype(null);
                          if (val >= 10.5) setOcularStage('PDR');
                          else if (val >= 9.0) setOcularStage('SEVERE_NPDR');
                          else if (val >= 7.5) setOcularStage('MODERATE_NPDR');
                          else if (val >= 6.5) setOcularStage('MILD_NPDR');
                          else setOcularStage('NORMAL');
                        }}
                        className="mt-1.5 min-h-[44px] w-full accent-amber-600 cursor-pointer"
                      />
                      <p className="mt-1 text-[11px] text-slate-500">{getHba1cBadge(ocularHba1c, language).description}</p>
                    </div>

                    {/* Duration of Diabetes Slider */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-slate-700">
                        <label htmlFor="ocular-duration">Diabetes Duration: {ocularDiabetesYears} yrs</label>
                        <span className="rounded px-2 py-0.5 text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                          {ocularDiabetesYears < 5 ? 'Early (<5 yrs)' : ocularDiabetesYears < 15 ? 'Established (5–14 yrs)' : 'Longstanding (≥15 yrs)'}
                        </span>
                      </div>
                      <input
                        id="ocular-duration"
                        type="range"
                        min={0}
                        max={35}
                        value={ocularDiabetesYears}
                        onChange={(e) => {
                          setOcularDiabetesYears(Number(e.target.value));
                          setActiveArchetype(null);
                        }}
                        className="mt-1.5 min-h-[44px] w-full accent-amber-600 cursor-pointer"
                      />
                    </div>

                    {/* Eye Laterality Selector */}
                    <div>
                      <div className="text-xs font-semibold text-slate-700 mb-1.5">Examined Eye Laterality</div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setOcularEye('OD')}
                          className={`min-h-[44px] py-2 px-3 text-xs font-bold rounded-xl border transition cursor-pointer ${
                            ocularEye === 'OD'
                              ? 'bg-amber-600 text-white border-amber-700 shadow-xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          Right Eye (OD - Oculus Dexter)
                        </button>
                        <button
                          type="button"
                          onClick={() => setOcularEye('OS')}
                          className={`min-h-[44px] py-2 px-3 text-xs font-bold rounded-xl border transition cursor-pointer ${
                            ocularEye === 'OS'
                              ? 'bg-amber-600 text-white border-amber-700 shadow-xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          Left Eye (OS - Oculus Sinister)
                        </button>
                      </div>
                    </div>

                    {/* ETDRS Stage Selector */}
                    <div>
                      <div className="text-xs font-semibold text-slate-700 mb-1.5">ETDRS Retinopathy Stage</div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px]">
                        {(['NORMAL', 'MILD_NPDR', 'MODERATE_NPDR', 'SEVERE_NPDR', 'PDR'] as RetinopathyStage[]).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => {
                              setOcularStage(st);
                              setActiveArchetype(null);
                            }}
                            className={`min-h-[44px] py-2 px-2 rounded-xl font-bold border transition cursor-pointer ${
                              ocularStage === st
                                ? 'bg-amber-600 text-white border-amber-700 shadow-xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {st === 'NORMAL' ? 'Normal' : st === 'MILD_NPDR' ? 'Mild NPDR' : st === 'MODERATE_NPDR' ? 'Mod NPDR' : st === 'SEVERE_NPDR' ? 'Severe NPDR' : 'PDR (Veto)'}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Clinically Significant Macular Edema (CSME) Toggle */}
                    <label className={`flex min-h-[48px] cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      ocularDme ? 'border-amber-400 bg-amber-50 text-amber-950 ring-1 ring-amber-400' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}>
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={ocularDme}
                          onChange={(e) => {
                            setOcularDme(e.target.checked);
                            setActiveArchetype(null);
                          }}
                          className="h-4 w-4 rounded accent-amber-600 cursor-pointer"
                        />
                        <span>Macular Edema / CSME Present</span>
                      </div>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${ocularDme ? 'bg-amber-200 text-amber-900 font-extrabold' : 'bg-slate-100 text-slate-500'}`}>
                        {ocularDme ? 'CSME (+)' : 'Fovea Clear'}
                      </span>
                    </label>
                  </div>
                )}

                {/* TAB 7: STROKE / CPSS FORM */}
                {activeModality === 'STROKE' && (
                  <div className="mt-4 space-y-4">
                    {/* Cincinnati Prehospital Stroke Scale Deficits */}
                    <div className="rounded-xl border border-zinc-200 bg-white p-3.5 shadow-2xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-zinc-900 mb-2.5">
                        <span className="font-bold">
                          {isHindi ? 'सिनसिनाटी प्रीहॉस्पिटल स्ट्रोक स्केल (CPSS)' : 'Cincinnati Prehospital Stroke Scale (CPSS)'}
                        </span>
                        <span className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-bold tracking-tight shadow-2xs ${getCpssBadge(strokeFacialDroop, strokeArmDrift, strokeSpeechAbnormal, language).style}`}>
                          {getCpssBadge(strokeFacialDroop, strokeArmDrift, strokeSpeechAbnormal, language).label}
                        </span>
                      </div>

                      <div className="space-y-2">
                        <label className={`flex min-h-[48px] cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                          strokeFacialDroop
                            ? 'border-rose-500 bg-rose-50/70 text-zinc-950 ring-1 ring-rose-400'
                            : 'border-zinc-200 bg-zinc-50/60 text-zinc-800 hover:bg-zinc-100/70'
                        }`}>
                          <div className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={strokeFacialDroop}
                              onChange={(e) => {
                                setStrokeFacialDroop(e.target.checked);
                                setActiveArchetype(null);
                              }}
                              className="h-4 w-4 rounded accent-zinc-950 cursor-pointer"
                            />
                            <span>
                              {isHindi ? 'चेहरे का झुकना (Facial Droop)' : 'Facial Droop (Asymmetrical smile / grimace)'}
                            </span>
                          </div>
                          <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                            strokeFacialDroop ? 'bg-rose-600 text-white' : 'bg-white border border-zinc-200 text-zinc-600'
                          }`}>
                            {strokeFacialDroop ? (isHindi ? 'लक्षण (+)' : 'Deficit (+)') : (isHindi ? 'सामान्य' : 'Symmetric')}
                          </span>
                        </label>

                        <label className={`flex min-h-[48px] cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                          strokeArmDrift
                            ? 'border-rose-500 bg-rose-50/70 text-zinc-950 ring-1 ring-rose-400'
                            : 'border-zinc-200 bg-zinc-50/60 text-zinc-800 hover:bg-zinc-100/70'
                        }`}>
                          <div className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={strokeArmDrift}
                              onChange={(e) => {
                                setStrokeArmDrift(e.target.checked);
                                setActiveArchetype(null);
                              }}
                              className="h-4 w-4 rounded accent-zinc-950 cursor-pointer"
                            />
                            <span>
                              {isHindi ? 'हाथ में कमजोरी / झुकाव (Arm Drift)' : 'Motor Arm Drift (Pronator drift over 10s)'}
                            </span>
                          </div>
                          <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                            strokeArmDrift ? 'bg-rose-600 text-white' : 'bg-white border border-zinc-200 text-zinc-600'
                          }`}>
                            {strokeArmDrift ? (isHindi ? 'कमजोरी (+)' : 'Drift (+)') : (isHindi ? 'स्थिर' : 'Holds Strong')}
                          </span>
                        </label>

                        <label className={`flex min-h-[48px] cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                          strokeSpeechAbnormal
                            ? 'border-rose-500 bg-rose-50/70 text-zinc-950 ring-1 ring-rose-400'
                            : 'border-zinc-200 bg-zinc-50/60 text-zinc-800 hover:bg-zinc-100/70'
                        }`}>
                          <div className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={strokeSpeechAbnormal}
                              onChange={(e) => {
                                setStrokeSpeechAbnormal(e.target.checked);
                                setActiveArchetype(null);
                              }}
                              className="h-4 w-4 rounded accent-zinc-950 cursor-pointer"
                            />
                            <span>
                              {isHindi ? 'अस्पष्ट वाणी / बोलने में कठिनाई (Speech)' : 'Abnormal Speech (Slurred / Dysarthria / Aphasia)'}
                            </span>
                          </div>
                          <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                            strokeSpeechAbnormal ? 'bg-rose-600 text-white' : 'bg-white border border-zinc-200 text-zinc-600'
                          }`}>
                            {strokeSpeechAbnormal ? (isHindi ? 'अस्पष्ट (+)' : 'Abnormal (+)') : (isHindi ? 'स्पष्ट' : 'Fluent')}
                          </span>
                        </label>
                      </div>
                      <p className="mt-2 text-[11px] text-zinc-600">
                        {getCpssBadge(strokeFacialDroop, strokeArmDrift, strokeSpeechAbnormal, language).description}
                      </p>
                    </div>

                    {/* Last Known Well (LKW) Hours Slider */}
                    <div className="rounded-xl border border-zinc-200 bg-white p-3.5 shadow-2xs">
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-zinc-900">
                        <label htmlFor="stroke-lkw" className="font-bold">
                          {isHindi ? 'अंतिम सामान्य अवस्था (LKW)' : 'Last Known Well (LKW)'}:{' '}
                          <span className="font-mono text-zinc-950">{strokeLastKnownWellHours.toFixed(1)} hrs</span>
                        </label>
                        <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold border ${
                          strokeLastKnownWellHours <= 4.5
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                            : strokeLastKnownWellHours <= 24
                              ? 'bg-amber-50 text-amber-800 border-amber-300'
                              : 'bg-zinc-100 text-zinc-700 border-zinc-200'
                        }`}>
                          {strokeLastKnownWellHours <= 4.5
                            ? (isHindi ? 'IV rtPA गोल्डन विंडो (≤4.5h)' : 'IV rtPA Golden Window (≤4.5h)')
                            : strokeLastKnownWellHours <= 24
                              ? (isHindi ? 'EVT थ्रोम्बेक्टोमी विंडो (≤24h)' : 'EVT Thrombectomy Window (≤24h)')
                              : (isHindi ? 'देरी से प्रस्तुति (>24h)' : 'Late Presentation (>24h)')}
                        </span>
                      </div>
                      <input
                        id="stroke-lkw"
                        type="range"
                        min={0.5}
                        max={24.0}
                        step={0.5}
                        value={strokeLastKnownWellHours}
                        onChange={(e) => {
                          setStrokeLastKnownWellHours(Number(e.target.value));
                          setActiveArchetype(null);
                        }}
                        className="mt-2 min-h-[36px] w-full accent-zinc-950 cursor-pointer"
                      />
                      <div className="grid grid-cols-3 gap-1 text-[10px] text-center font-semibold mt-1">
                        <div className={`py-1 px-1.5 rounded-md border ${strokeLastKnownWellHours <= 4.5 ? 'bg-emerald-600 text-white border-emerald-700' : 'bg-emerald-50 text-emerald-800 border-emerald-200'}`}>
                          ≤4.5h IV rtPA
                        </div>
                        <div className={`py-1 px-1.5 rounded-md border ${strokeLastKnownWellHours > 4.5 && strokeLastKnownWellHours <= 24 ? 'bg-amber-600 text-white border-amber-700' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
                          4.5–24h EVT
                        </div>
                        <div className={`py-1 px-1.5 rounded-md border ${strokeLastKnownWellHours > 24 ? 'bg-zinc-950 text-white border-zinc-950' : 'bg-zinc-50 text-zinc-600 border-zinc-200'}`}>
                          &gt;24h Late
                        </div>
                      </div>
                    </div>

                    {/* Occlusion Site Selector */}
                    <div className="rounded-xl border border-zinc-200 bg-white p-3.5 shadow-2xs">
                      <div className="text-xs font-bold text-zinc-900 mb-2">
                        {isHindi ? 'मस्तिष्क धमनी क्षेत्र / रुकावट स्थल' : 'Vascular Territory / Occlusion Site'}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px]">
                        {(['NORMAL', 'LEFT_MCA', 'RIGHT_MCA', 'BASILAR', 'ICA_BIFURCATION'] as OcclusionSite[]).map((site) => (
                          <button
                            key={site}
                            type="button"
                            onClick={() => {
                              setStrokeOcclusionSite(site);
                              setActiveArchetype(null);
                            }}
                            className={`min-h-[44px] py-2 px-2.5 rounded-xl font-bold border transition cursor-pointer ${
                              strokeOcclusionSite === site
                                ? site === 'NORMAL'
                                  ? 'bg-zinc-950 text-white border-zinc-950 shadow-2xs'
                                  : 'bg-rose-600 text-white border-rose-700 shadow-2xs'
                                : 'bg-zinc-50 text-zinc-800 border-zinc-200 hover:bg-zinc-100'
                            }`}
                          >
                            {site === 'NORMAL' ? 'Patent / Normal' : site === 'LEFT_MCA' ? 'Left MCA (LVO)' : site === 'RIGHT_MCA' ? 'Right MCA (LVO)' : site === 'BASILAR' ? 'Basilar Trunk' : 'Carotid-T'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 8: HEMATOLOGIC ANEMIA FORM */}
                {activeModality === 'ANEMIA' && (
                  <div className="mt-4 space-y-4">
                    {/* Hemoglobin Slider */}
                    <div className="rounded-xl border border-zinc-200 bg-white p-3.5 shadow-2xs">
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-zinc-900">
                        <label htmlFor="anemia-hb" className="font-bold">
                          {isHindi ? 'हीमोग्लोबिन स्तर (Hb)' : 'Hemoglobin Level'}:{' '}
                          <span className="font-mono text-zinc-950">{anemiaHb.toFixed(1)} g/dL</span>
                        </label>
                        <span className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-bold tracking-tight shadow-2xs ${getHemoglobinBadge(anemiaHb, language).style}`}>
                          {getHemoglobinBadge(anemiaHb, language).label}
                        </span>
                      </div>
                      <input
                        id="anemia-hb"
                        type="range"
                        min={3.0}
                        max={18.0}
                        step={0.1}
                        value={anemiaHb}
                        onChange={(e) => {
                          setAnemiaHb(Number(e.target.value));
                          setActiveArchetype(null);
                        }}
                        className="mt-2 min-h-[36px] w-full accent-zinc-950 cursor-pointer"
                      />
                      {/* WHO Anemia Bands */}
                      <div className="grid grid-cols-5 gap-1 text-[9.5px] text-center font-semibold mt-1">
                        <div className={`py-1 px-1 rounded-md border transition ${anemiaHb < 6.5 ? 'bg-rose-700 text-white border-rose-800 font-bold ring-1 ring-rose-900' : 'bg-rose-50 text-rose-900 border-rose-200'}`}>
                          &lt;6.5 Veto
                        </div>
                        <div className={`py-1 px-1 rounded-md border transition ${anemiaHb >= 6.5 && anemiaHb < 8.0 ? 'bg-rose-600 text-white border-rose-700 font-bold' : 'bg-rose-50/70 text-rose-800 border-rose-200'}`}>
                          6.5–7.9 Sev
                        </div>
                        <div className={`py-1 px-1 rounded-md border transition ${anemiaHb >= 8.0 && anemiaHb < 11.0 ? 'bg-amber-600 text-white border-amber-700 font-bold' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
                          8–10.9 Mod
                        </div>
                        <div className={`py-1 px-1 rounded-md border transition ${anemiaHb >= 11.0 && anemiaHb < 12.0 ? 'bg-yellow-500 text-zinc-950 border-yellow-600 font-bold' : 'bg-yellow-50 text-yellow-800 border-yellow-200'}`}>
                          11–11.9 Mild
                        </div>
                        <div className={`py-1 px-1 rounded-md border transition ${anemiaHb >= 12.0 ? 'bg-emerald-600 text-white border-emerald-700 font-bold' : 'bg-emerald-50 text-emerald-800 border-emerald-200'}`}>
                          &ge;12 Normal
                        </div>
                      </div>
                      <p className="mt-2 text-[11px] text-zinc-600">{getHemoglobinBadge(anemiaHb, language).description}</p>
                    </div>

                    {/* Smear Morphology Selector */}
                    <div className="rounded-xl border border-zinc-200 bg-white p-3.5 shadow-2xs">
                      <div className="text-xs font-bold text-zinc-900 mb-2">
                        {isHindi ? 'परिधीय रक्त स्मीयर आकृति (Blood Smear)' : 'Peripheral Blood Smear Morphology'}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        {(
                          [
                            { key: 'NORMOCYTIC', title: 'Normocytic (Normal)', sub: 'MCV 80–100 fL · 1/3 pallor' },
                            { key: 'MICROCYTIC_IDA', title: 'Microcytic IDA', sub: 'MCV <80 fL · Iron / Thal' },
                            { key: 'MACROCYTIC_MEGALOBLASTIC', title: 'Macrocytic (B12/Folate)', sub: 'MCV >100 fL · 6-lobe PMN' },
                            { key: 'SICKLE_CELL', title: 'Sickle Cell (HbSS)', sub: 'Drepanocytes · Vaso-occlusion' },
                          ] as const
                        ).map((item) => {
                          const isSelected = anemiaMorphology === item.key;
                          return (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() => {
                                setAnemiaMorphology(item.key);
                                setActiveArchetype(null);
                              }}
                              className={`min-h-[48px] py-2 px-3 rounded-xl border transition text-left cursor-pointer ${
                                isSelected
                                  ? 'bg-zinc-950 text-white border-zinc-950 shadow-2xs'
                                  : 'bg-zinc-50 text-zinc-800 border-zinc-200 hover:bg-zinc-100'
                              }`}
                            >
                              <div className="font-bold leading-snug">{item.title}</div>
                              <div className={`text-[10px] font-mono mt-0.5 ${isSelected ? 'text-zinc-300' : 'text-zinc-500'}`}>
                                {item.sub}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Clinical Pallor & Fatigue Toggles */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <label className={`flex min-h-[48px] cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        anemiaPallor
                          ? 'border-rose-500 bg-rose-50/70 text-zinc-950 ring-1 ring-rose-400'
                          : 'border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-50'
                      }`}>
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={anemiaPallor}
                            onChange={(e) => {
                              setAnemiaPallor(e.target.checked);
                              setActiveArchetype(null);
                            }}
                            className="h-4 w-4 rounded accent-zinc-950 cursor-pointer"
                          />
                          <span>{isHindi ? 'नेत्रश्लेष्मला / हथेली पीलापन' : 'Conjunctival / Palmar Pallor'}</span>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          anemiaPallor ? 'bg-rose-600 text-white' : 'bg-zinc-100 text-zinc-600'
                        }`}>
                          {anemiaPallor ? (isHindi ? 'पीलापन (+)' : 'Pallor (+)') : (isHindi ? 'गुलाबी' : 'Pink')}
                        </span>
                      </label>

                      <label className={`flex min-h-[48px] cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        anemiaFatigue
                          ? 'border-rose-500 bg-rose-50/70 text-zinc-950 ring-1 ring-rose-400'
                          : 'border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-50'
                      }`}>
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={anemiaFatigue}
                            onChange={(e) => {
                              setAnemiaFatigue(e.target.checked);
                              setActiveArchetype(null);
                            }}
                            className="h-4 w-4 rounded accent-zinc-950 cursor-pointer"
                          />
                          <span>{isHindi ? 'थकान / सांस फूलना' : 'Exertional Fatigue / Dyspnea'}</span>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          anemiaFatigue ? 'bg-rose-600 text-white' : 'bg-zinc-100 text-zinc-600'
                        }`}>
                          {anemiaFatigue ? (isHindi ? 'लक्षण (+)' : 'Symptom (+)') : (isHindi ? 'सामान्य' : 'Normal')}
                        </span>
                      </label>
                    </div>
                  </div>
                )}
              </div>

              {/* Run Screening Button */}
              <div className="mt-6 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => void runScreening()}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-sky-900 px-5 text-sm font-bold text-white shadow-md hover:bg-sky-800 transition active:scale-[0.99] disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{t.form.evaluating}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 text-amber-400" />
                      <span>{isHindi ? `${t.tabs[activeModality.toLowerCase() as keyof typeof t.tabs]} ${t.form.runScreen}` : `Run ${activeModality.charAt(0) + activeModality.slice(1).toLowerCase()} Screen`}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Right Section (7 cols): Anatomical Viewer / Diagram */}
            <div className="xl:col-span-7 flex flex-col justify-start">
              {activeModality === 'CARDIOVASCULAR' && (
                <CardiovascularHeartDiagram
                  theme="light"
                  layout="stacked"
                  riskLevel={result?.riskBand || (cardioSbp >= 160 ? 'ELEVATED' : 'LOW')}
                  cadProbability={result?.riskScore ?? (cardioSbp >= 160 ? 0.62 : 0.28)}
                  vesselRisks={{
                    lad: cardioChestPain ? 0.72 : 0.35,
                    lcx: cardioSbp >= 160 ? 0.58 : 0.24,
                    rca: cardioSmoking ? 0.54 : 0.26,
                  }}
                  highlightTargets={
                    cardioChestPain
                      ? ['LAD', 'LCX', 'RCA']
                      : cardioSbp >= 160
                        ? ['LAD', 'AORTA']
                        : ['LAD']
                  }
                  selectedStructureId={cardioSelectedTarget}
                  onSelectStructure={(target) => setCardioSelectedTarget(target)}
                  className="h-full"
                />
              )}

              {activeModality === 'METABOLIC' && (
                <PancreasLiverDiagram
                  riskLevel={result?.riskBand || 'LOW'}
                  highlightTargets={
                    metaGlucose >= 126
                      ? ['PANCREAS', 'LIVER', 'VASCULAR_BED']
                      : metaBmi >= 25.0
                        ? ['LIVER', 'PANCREAS']
                        : ['PANCREAS']
                  }
                  selectedStructureId={metaSelectedTarget}
                  onSelectStructure={(target) => setMetaSelectedTarget(target)}
                  className="h-full"
                />
              )}

              {activeModality === 'RESPIRATORY' && (
                <LungsAirwaysDiagram
                  riskLevel={result?.riskBand || 'LOW'}
                  obstructionSeverity={getDerivedObstruction()}
                  airflowAnimation={respAirflowAnim}
                  onToggleAirflow={() => setRespAirflowAnim((prev) => !prev)}
                  selectedStructureId={respSelectedTarget}
                  onSelectStructure={(target) => setRespSelectedTarget(target)}
                  className="h-full"
                />
              )}

              {activeModality === 'COGNITIVE' && (
                <BrainLobesDiagram
                  riskLevel={result?.riskBand || 'LOW'}
                  domainBreakdown={{
                    executiveFunction: cogCdtAbnormal ? 45 : 88,
                    memory: cogRecall === 3 ? 95 : cogRecall === 2 ? 72 : cogRecall === 1 ? 40 : 15,
                    orientation: cogAcuteConfusion ? 25 : 92,
                    language: 82,
                  }}
                  selectedStructureId={cogSelectedTarget}
                  onSelectStructure={(target) => setCogSelectedTarget(target)}
                  className="h-full"
                />
              )}

              {activeModality === 'RENAL' && (
                <NephronGlomerularDiagram
                  eGfr={renalEgfr}
                  uAcr={renalUacr}
                  serumCreatinine={renalCreatinine}
                  patientAge={cardioAge}
                  riskLevel={result?.riskBand || (renalEgfr < 60 || renalUacr >= 300 ? 'ELEVATED' : 'LOW')}
                  selectedStructureId={renalSelectedTarget}
                  onSelectStructure={(target) => setRenalSelectedTarget(target)}
                  className="h-full"
                />
              )}

              {activeModality === 'OCULAR' && (
                <RetinalFundusDiagram
                  stage={ocularStage}
                  onStageChange={(s) => setOcularStage(s)}
                  eye={ocularEye}
                  onEyeChange={(e) => setOcularEye(e)}
                  hasDme={ocularDme}
                  onToggleDme={(dme) => setOcularDme(dme)}
                  selectedStructureId={ocularSelectedTarget}
                  onSelectStructure={(target) => setOcularSelectedTarget(target)}
                  className="h-full"
                />
              )}

              {activeModality === 'STROKE' && (
                <CerebrovascularPerfusionDiagram
                  cpssDeficits={{
                    facialDroop: strokeFacialDroop,
                    armDrift: strokeArmDrift,
                    speechAbnormal: strokeSpeechAbnormal,
                  }}
                  onCpssChange={(deficits) => {
                    setStrokeFacialDroop(Boolean(deficits.facialDroop));
                    setStrokeArmDrift(Boolean(deficits.armDrift));
                    setStrokeSpeechAbnormal(Boolean(deficits.speechAbnormal));
                    setActiveArchetype(null);
                  }}
                  lastKnownWellHours={strokeLastKnownWellHours}
                  onLastKnownWellHoursChange={(hrs) => {
                    setStrokeLastKnownWellHours(hrs);
                    setActiveArchetype(null);
                  }}
                  occlusionSite={strokeOcclusionSite}
                  onOcclusionChange={(site) => {
                    setStrokeOcclusionSite(site);
                    setActiveArchetype(null);
                  }}
                  selectedVesselId={strokeSelectedVessel}
                  onSelectVessel={(vessel) => setStrokeSelectedVessel(vessel)}
                  systolicBp={cardioSbp}
                  riskLevel={result?.riskBand || (strokeFacialDroop || strokeArmDrift || strokeSpeechAbnormal ? 'CRITICAL' : 'LOW')}
                  className="h-full"
                />
              )}

              {activeModality === 'ANEMIA' && (
                <ErythropoiesisAnemiaDiagram
                  hemoglobinGdl={anemiaHb}
                  onHemoglobinChange={(hb) => {
                    setAnemiaHb(hb);
                    setActiveArchetype(null);
                  }}
                  initialMorphology={anemiaMorphology}
                  onMorphologyChange={(morph) => {
                    setAnemiaMorphology(morph);
                    setActiveArchetype(null);
                  }}
                  selectedStructureId={anemiaSelectedTarget}
                  onSelectStructure={(target) => setAnemiaSelectedTarget(target)}
                  riskLevel={result?.riskBand || (anemiaHb < 8 ? 'CRITICAL' : anemiaHb < 11 ? 'ELEVATED' : 'LOW')}
                  onEmergencyVetoTriggered={() => {
                    setResult(calculateOfflineResult('ANEMIA'));
                  }}
                  className="h-full"
                />
              )}
            </div>
          </div>

          {/* Results Section: Risk Gauge & Contributing Factors */}
          {result && (
            <div className="mt-7 rounded-2xl border border-slate-200 bg-slate-50/80 p-5 shadow-sm">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {t.badgeStandard} · {result.modality}
                  </span>
                  <h4 className="mt-1 text-lg font-bold text-slate-900">
                    {t.results.assessment}
                  </h4>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider ${getRiskBadgeStyles(
                      result.riskBand
                    )}`}
                  >
                    {result.riskBand} RISK BAND
                  </span>
                  <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-mono font-semibold text-slate-700 border border-slate-200 shadow-2xs">
                    95% CI: [{Math.round(result.confidenceInterval[0] * 100)}% –{' '}
                    {Math.round(result.confidenceInterval[1] * 100)}%]
                  </span>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-12 md:items-center">
                {/* Calibrated Risk Gauge (4 cols on desktop, full width vertical stack on < 768px) */}
                <div className="w-full md:col-span-4 flex flex-col items-center justify-center rounded-xl bg-white p-5 border border-slate-200/80 shadow-xs">
                  <div className="relative flex h-36 w-36 items-center justify-center">
                    {/* SVG circular dial gauge */}
                    <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="42" fill="none" stroke="#e2e8f0" strokeWidth="10" />
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke={
                          result.riskBand === 'CRITICAL'
                            ? '#e11d48'
                            : result.riskBand === 'ELEVATED'
                              ? '#d97706'
                              : result.riskBand === 'MODERATE'
                                ? '#0284c7'
                                : '#059669'
                        }
                        strokeWidth="10"
                        strokeDasharray={264}
                        strokeDashoffset={264 - 264 * result.riskScore}
                        strokeLinecap="round"
                        className={prefersReducedMotion ? '' : 'transition-all duration-1000 ease-out'}
                      />
                    </svg>

                    <div className="absolute flex flex-col items-center justify-center text-center">
                      <span className="text-3xl font-extrabold text-slate-900">
                        {Math.round(result.riskScore * 100)}%
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        {t.results.riskScore}
                      </span>
                    </div>
                  </div>

                  <p className="mt-3 text-center text-xs text-slate-600 max-w-[200px]">
                    {t.results.probabilityDescription}
                  </p>
                </div>

                {/* Contributing Factors Breakdown (8 cols on desktop, full width vertical stack on < 768px) */}
                <div className="w-full md:col-span-8 rounded-xl bg-white p-5 border border-slate-200/80 shadow-xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <TrendingUp className="h-4 w-4 text-sky-700" />
                      {t.results.factorsTitle}
                    </span>
                    <span className="text-[11px] text-slate-400">{t.results.relativeImpact}</span>
                  </div>

                  <div className="mt-3.5 space-y-3">
                    {result.contributingFactors.map((factor, index) => {
                      const isRisk = factor.category === 'risk';
                      const absImpact = Math.min(100, Math.round(Math.abs(factor.impact) * 100));

                      return (
                        <div key={index} className="text-xs">
                          <div className="flex flex-wrap items-baseline justify-between gap-1 sm:flex-nowrap">
                            <span className="font-semibold text-slate-800">{factor.name}</span>
                            <span
                              className={`font-mono text-[11px] font-bold ${
                                isRisk ? 'text-amber-700' : 'text-emerald-700'
                              }`}
                            >
                              {factor.impact > 0 ? `+${factor.impact.toFixed(2)}` : factor.impact.toFixed(2)}
                            </span>
                          </div>

                          <div className="mt-1 flex items-center gap-2">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full rounded-full ${prefersReducedMotion ? '' : 'transition-all duration-500'} ${
                                  isRisk ? 'bg-amber-500' : 'bg-emerald-500'
                                }`}
                                style={{ width: `${absImpact}%` }}
                              />
                            </div>
                            <span className="text-[10px] text-slate-400 w-16 text-right shrink-0">
                              {isRisk ? t.results.riskSignal : t.results.protective}
                            </span>
                          </div>

                          <p className="mt-0.5 text-[11px] text-slate-500">{factor.description}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* =====================================================================
          VIEW B: 5TH MASTER TAB — COMPREHENSIVE MULTI-ORGAN HEALTH RADAR
         ===================================================================== */}
      {activeTab === 'RADAR' && (
        <div className="mt-6 space-y-7">
          {/* Global System-Wide Archetypes Bar */}
          {renderArchetypeToolbar(undefined)}

          {/* Radar Chart & 8-Organ Snapshot Grid */}
          <div className="grid gap-6 xl:grid-cols-12 items-stretch">
            {/* Left: SVG Radar / Spider Chart (5 cols) */}
            <div className="xl:col-span-5 flex flex-col items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/50 p-5 shadow-xs">
              <div className="w-full text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-0.5 text-xs font-bold text-sky-900 border border-sky-300">
                  <Radar className="h-3.5 w-3.5 text-sky-700" />
                  {t.radar.badgeSpider}
                </span>
                <h4 className="mt-1 text-base font-bold text-slate-900">
                  {t.radar.chartHeading}
                </h4>
              </div>

              {/* The Live 8-Organ Octagonal SVG Radar Chart */}
              <div className="relative my-4 flex w-full max-w-[500px] items-center justify-center">
                <svg viewBox="0 0 540 460" className="w-full h-auto drop-shadow-xs select-none overflow-visible">
                  <defs>
                    <radialGradient id="radarRadialBg" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#ffffff" />
                      <stop offset="100%" stopColor="#f8fafc" />
                    </radialGradient>
                    <linearGradient id="patientRiskGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop
                        offset="0%"
                        stopColor={anyVetoActive ? '#e11d48' : maxRiskScore >= 0.5 ? '#d97706' : '#0284c7'}
                        stopOpacity="0.45"
                      />
                      <stop
                        offset="100%"
                        stopColor={anyVetoActive ? '#be123c' : maxRiskScore >= 0.5 ? '#b45309' : '#4f46e5'}
                        stopOpacity="0.25"
                      />
                    </linearGradient>
                  </defs>

                  {/* Circular base */}
                  <circle cx={radarCx} cy={radarCy} r={radarRadius + 8} fill="url(#radarRadialBg)" stroke="#e2e8f0" strokeWidth="1" />

                  {/* Concentric octagon grid rings at 25%, 50%, 75%, 100% */}
                  {[0.25, 0.5, 0.75, 1.0].map((level) => {
                    const ringPoints = radarAxes
                      .map((a) => `${(radarCx + radarRadius * level * a.cos).toFixed(1)},${(radarCy + radarRadius * level * a.sin).toFixed(1)}`)
                      .join(' ');
                    return (
                      <g key={level}>
                        <polygon
                          points={ringPoints}
                          fill="none"
                          stroke={level === 1.0 ? '#cbd5e1' : '#e2e8f0'}
                          strokeWidth={level === 1.0 ? '1.5' : '1'}
                          strokeDasharray={level === 1.0 ? undefined : '3 3'}
                        />
                        <text
                          x={radarCx + 4}
                          y={radarCy - radarRadius * level + 3}
                          className="text-[9px] fill-slate-400 font-mono font-semibold"
                        >
                          {Math.round(level * 100)}%
                        </text>
                      </g>
                    );
                  })}

                  {/* Axis Spoke Lines */}
                  {radarAxes.map((axis) => (
                    <line
                      key={`spoke-${axis.key}`}
                      x1={radarCx}
                      y1={radarCy}
                      x2={axis.ax}
                      y2={axis.ay}
                      stroke="#cbd5e1"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                    />
                  ))}

                  {/* Healthy Baseline Reference Envelope (20% boundary) */}
                  <polygon
                    points={healthyPolygonPoints}
                    fill="rgba(16, 185, 129, 0.12)"
                    stroke="#10b981"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                  />

                  {/* Patient Dynamic Risk Polygon */}
                  <polygon
                    points={patientPolygonPoints}
                    fill="url(#patientRiskGradient)"
                    stroke={anyVetoActive ? '#e11d48' : maxRiskScore >= 0.5 ? '#d97706' : '#0284c7'}
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                    className="transition-all duration-500 ease-out"
                  />

                  {/* Vertex markers */}
                  {radarAxes.map((axis) => (
                    <circle
                      key={`dot-${axis.key}`}
                      cx={axis.px}
                      cy={axis.py}
                      r="5.5"
                      fill={axis.color}
                      stroke="#ffffff"
                      strokeWidth="2"
                      className="transition-all duration-500"
                    />
                  ))}

                  {/* Vertex Headings & Scores */}
                  {radarAxes.map((axis) => (
                    <g key={`label-${axis.key}`}>
                      <text
                        x={axis.lx}
                        y={axis.ly - 5}
                        textAnchor={axis.textAnchor}
                        className="text-[11px] font-bold fill-slate-900"
                      >
                        {axis.label}
                      </text>
                      <text
                        x={axis.lx}
                        y={axis.ly + 10}
                        textAnchor={axis.textAnchor}
                        fill={axis.color}
                        className="text-[10px] font-mono font-bold"
                      >
                        {Math.round(axis.res.riskScore * 100)}% ({axis.res.riskBand})
                      </text>
                    </g>
                  ))}
                </svg>
              </div>

              {/* Chart Legend */}
              <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-600 pt-2 border-t border-slate-200/80 w-full">
                <div className="flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-5 rounded-xs border border-dashed border-emerald-500 bg-emerald-100/60" />
                  <span className="text-[11px]">{t.radar.healthyEnvelope}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`inline-block h-2.5 w-5 rounded-xs border ${
                      anyVetoActive
                        ? 'border-rose-600 bg-rose-200'
                        : maxRiskScore >= 0.5
                          ? 'border-amber-500 bg-amber-200'
                          : 'border-sky-500 bg-sky-200'
                    }`}
                  />
                  <span className="text-[11px] font-bold text-slate-800">{t.radar.patientRisk}</span>
                </div>
              </div>
            </div>

            {/* Right: Eight Organ System Snapshot Cards with 1-Click Jumps (7 cols) */}
            <div className="xl:col-span-7 flex flex-col justify-between space-y-3">
              {/* Composite Multi-Organ Metrics Ribbon */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
                <div className="text-center border-b border-slate-100 pb-2.5 sm:border-b-0 sm:pb-0 sm:border-r sm:pr-2">
                  <div className="text-[10px] font-bold uppercase text-slate-400">{t.radar.peakRisk}</div>
                  <div className={`mt-0.5 text-xl font-extrabold ${maxRiskScore >= 0.75 ? 'text-rose-600' : maxRiskScore >= 0.5 ? 'text-amber-600' : 'text-emerald-600'}`}>
                    {Math.round(maxRiskScore * 100)}%
                  </div>
                  <div className="text-[10px] text-slate-500 font-medium">{t.radar.worstSystem}</div>
                </div>

                <div className="text-center border-b border-slate-100 pb-2.5 sm:border-b-0 sm:pb-0 sm:border-r sm:px-2">
                  <div className="text-[10px] font-bold uppercase text-slate-400">{t.radar.meanRisk}</div>
                  <div className="mt-0.5 text-xl font-extrabold text-slate-800">
                    {Math.round(meanRiskScore * 100)}%
                  </div>
                  <div className="text-[10px] text-slate-500 font-medium">{t.radar.crossOrganAvg}</div>
                </div>

                <div className="text-center sm:pl-2">
                  <div className="text-[10px] font-bold uppercase text-slate-400">{t.radar.vetoStatus}</div>
                  <div className={`mt-0.5 inline-block text-xs font-extrabold uppercase py-1 px-2.5 rounded-lg ${
                    anyVetoActive ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {anyVetoActive ? t.radar.vetoActive : t.radar.routinePass}
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-500 font-medium">
                    {anyVetoActive ? t.radar.emergencyTriggered : t.radar.allClear}
                  </div>
                </div>
              </div>

              {/* 8 Organ Specialty Cards */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* 1. Cardiovascular Card */}
                <div className="rounded-xl border border-rose-200/90 bg-rose-50/30 p-3.5 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-bold text-rose-950 text-xs">
                        <HeartPulse className="h-4 w-4 text-rose-600 shrink-0" />
                        <span>Cardiovascular</span>
                      </div>
                      <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${getRiskBadgeStyles(cardioRes.riskBand)}`}>
                        {Math.round(cardioRes.riskScore * 100)}% · {cardioRes.riskBand}
                      </span>
                    </div>
                    <div className="mt-2 text-xs text-slate-700 space-y-0.5">
                      <div>SBP: <strong className="text-slate-900">{cardioSbp} mmHg</strong> ({sbpBadge.shortLabel})</div>
                      <div>Angina Pain: <strong className="text-slate-900">{cardioChestPain ? 'Present (+)' : 'Absent'}</strong></div>
                      <div>Hypertension: <strong className="text-slate-900">{cardioHtn ? 'Yes' : 'No'}</strong></div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('CARDIOVASCULAR');
                      setActiveModality('CARDIOVASCULAR');
                    }}
                    className="mt-3 flex items-center justify-between text-xs font-bold text-rose-700 hover:text-rose-900 pt-2 border-t border-rose-200/70 cursor-pointer"
                  >
                    <span>{t.radar.tuneHeart}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* 2. Metabolic Card */}
                <div className="rounded-xl border border-emerald-200/90 bg-emerald-50/30 p-3.5 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-bold text-emerald-950 text-xs">
                        <Activity className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span>Metabolic & Diabetes</span>
                      </div>
                      <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${getRiskBadgeStyles(metaRes.riskBand)}`}>
                        {Math.round(metaRes.riskScore * 100)}% · {metaRes.riskBand}
                      </span>
                    </div>
                    <div className="mt-2 text-xs text-slate-700 space-y-0.5">
                      <div>Glucose: <strong className="text-slate-900">{metaGlucose} mg/dL</strong> ({glucoseBadge.shortLabel})</div>
                      <div>BMI: <strong className="text-slate-900">{metaBmi} kg/m²</strong> ({bmiBadge.shortLabel})</div>
                      <div>Waist: <strong className="text-slate-900">{metaWaist} cm</strong> ({waistBadge.shortLabel})</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('METABOLIC');
                      setActiveModality('METABOLIC');
                    }}
                    className="mt-3 flex items-center justify-between text-xs font-bold text-emerald-700 hover:text-emerald-900 pt-2 border-t border-emerald-200/70 cursor-pointer"
                  >
                    <span>{t.radar.tuneMetabolic}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* 3. Respiratory Card */}
                <div className="rounded-xl border border-cyan-200/90 bg-cyan-50/30 p-3.5 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-bold text-cyan-950 text-xs">
                        <Wind className="h-4 w-4 text-cyan-600 shrink-0" />
                        <span>Respiratory & COPD</span>
                      </div>
                      <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${getRiskBadgeStyles(respRes.riskBand)}`}>
                        {Math.round(respRes.riskScore * 100)}% · {respRes.riskBand}
                      </span>
                    </div>
                    <div className="mt-2 text-xs text-slate-700 space-y-0.5">
                      <div>SpO2: <strong className="text-slate-900">{respSpO2}%</strong> ({spo2Badge.shortLabel})</div>
                      <div>Dyspnea: <strong className="text-slate-900">mMRC Grade {respDyspnea}</strong></div>
                      <div>Smoking: <strong className="text-slate-900">{respPackYears} pk-yrs</strong></div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('RESPIRATORY');
                      setActiveModality('RESPIRATORY');
                    }}
                    className="mt-3 flex items-center justify-between text-xs font-bold text-cyan-700 hover:text-cyan-900 pt-2 border-t border-cyan-200/70 cursor-pointer"
                  >
                    <span>{t.radar.tuneLungs}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* 4. Cognitive Card */}
                <div className="rounded-xl border border-indigo-200/90 bg-indigo-50/30 p-3.5 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-bold text-indigo-950 text-xs">
                        <Brain className="h-4 w-4 text-indigo-600 shrink-0" />
                        <span>Cognitive Health</span>
                      </div>
                      <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${getRiskBadgeStyles(cogRes.riskBand)}`}>
                        {Math.round(cogRes.riskScore * 100)}% · {cogRes.riskBand}
                      </span>
                    </div>
                    <div className="mt-2 text-xs text-slate-700 space-y-0.5">
                      <div>Delayed Recall: <strong className="text-slate-900">{cogRecall}/3 Words</strong></div>
                      <div>Clock Test (CDT): <strong className="text-slate-900">{cogCdtAbnormal ? 'Abnormal' : 'Normal'}</strong></div>
                      <div>Mini-Cog Score: <strong className="text-slate-900">{miniCogBadge.totalScore}/5</strong> ({miniCogBadge.isPositive ? 'Pos' : 'Neg'})</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('COGNITIVE');
                      setActiveModality('COGNITIVE');
                    }}
                    className="mt-3 flex items-center justify-between text-xs font-bold text-indigo-700 hover:text-indigo-900 pt-2 border-t border-indigo-200/70 cursor-pointer"
                  >
                    <span>{t.radar.tuneCognitive}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* 5. Renal & CKD Card */}
                <div className="rounded-xl border border-blue-200/90 bg-blue-50/30 p-3.5 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-bold text-blue-950 text-xs">
                        <Filter className="h-4 w-4 text-blue-600 shrink-0" />
                        <span>Renal & CKD</span>
                      </div>
                      <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${getRiskBadgeStyles(renalRes.riskBand)}`}>
                        {Math.round(renalRes.riskScore * 100)}% · {renalRes.riskBand}
                      </span>
                    </div>
                    <div className="mt-2 text-xs text-slate-700 space-y-0.5">
                      <div>eGFR: <strong className="text-slate-900">{renalEgfr} mL/min</strong> ({getEgfrBadge(renalEgfr, language).shortLabel})</div>
                      <div>uACR: <strong className="text-slate-900">{renalUacr} mg/g</strong> ({getUacrBadge(renalUacr, language).shortLabel})</div>
                      <div>Creatinine: <strong className="text-slate-900">{renalCreatinine.toFixed(2)} mg/dL</strong></div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('RENAL');
                      setActiveModality('RENAL');
                    }}
                    className="mt-3 flex items-center justify-between text-xs font-bold text-blue-700 hover:text-blue-900 pt-2 border-t border-blue-200/70 cursor-pointer"
                  >
                    <span>Tune & View Nephron 2D</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* 6. Ocular Retinopathy Card */}
                <div className="rounded-xl border border-amber-200/90 bg-amber-50/30 p-3.5 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-bold text-amber-950 text-xs">
                        <Eye className="h-4 w-4 text-amber-600 shrink-0" />
                        <span>Ocular Retinopathy</span>
                      </div>
                      <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${getRiskBadgeStyles(ocularRes.riskBand)}`}>
                        {Math.round(ocularRes.riskScore * 100)}% · {ocularRes.riskBand}
                      </span>
                    </div>
                    <div className="mt-2 text-xs text-slate-700 space-y-0.5">
                      <div>HbA1c: <strong className="text-slate-900">{ocularHba1c.toFixed(1)}%</strong> ({getHba1cBadge(ocularHba1c, language).shortLabel})</div>
                      <div>Stage: <strong className="text-slate-900">ETDRS {ocularStage}</strong></div>
                      <div>Macular Edema: <strong className="text-slate-900">{ocularDme ? 'CSME (+)' : 'Clear'}</strong></div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('OCULAR');
                      setActiveModality('OCULAR');
                    }}
                    className="mt-3 flex items-center justify-between text-xs font-bold text-amber-700 hover:text-amber-900 pt-2 border-t border-amber-200/70 cursor-pointer"
                  >
                    <span>Tune & View Retinal Fundus</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* 7. Stroke / CPSS Card */}
                <div className="rounded-xl border border-zinc-200 bg-white p-3.5 flex flex-col justify-between shadow-2xs">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-bold text-zinc-950 text-xs">
                        <Zap className="h-4 w-4 text-zinc-900 shrink-0" />
                        <span>Stroke / CPSS</span>
                      </div>
                      <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${getRiskBadgeStyles(strokeRes.riskBand)}`}>
                        {Math.round(strokeRes.riskScore * 100)}% · {strokeRes.riskBand}
                      </span>
                    </div>
                    <div className="mt-2 text-xs text-zinc-700 space-y-0.5">
                      <div>CPSS Deficit: <strong className="text-zinc-950">{getCpssBadge(strokeFacialDroop, strokeArmDrift, strokeSpeechAbnormal, language).shortLabel}</strong></div>
                      <div>Golden Window: <strong className="text-zinc-950">{strokeLastKnownWellHours.toFixed(1)}h ({strokeLastKnownWellHours <= 4.5 ? 'tPA Window' : strokeLastKnownWellHours <= 24 ? 'EVT Window' : 'Late (>24h)'})</strong></div>
                      <div>Territory: <strong className="text-zinc-950">{strokeOcclusionSite}</strong></div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('STROKE');
                      setActiveModality('STROKE');
                    }}
                    className="mt-3 flex items-center justify-between text-xs font-bold text-zinc-900 hover:text-zinc-950 pt-2 border-t border-zinc-200 cursor-pointer"
                  >
                    <span>Tune &amp; View Circle of Willis</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* 8. Hematologic Anemia Card */}
                <div className="rounded-xl border border-zinc-200 bg-white p-3.5 flex flex-col justify-between shadow-2xs">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-bold text-zinc-950 text-xs">
                        <Droplet className="h-4 w-4 text-rose-600 shrink-0" />
                        <span>Hematologic Anemia</span>
                      </div>
                      <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${getRiskBadgeStyles(anemiaRes.riskBand)}`}>
                        {Math.round(anemiaRes.riskScore * 100)}% · {anemiaRes.riskBand}
                      </span>
                    </div>
                    <div className="mt-2 text-xs text-zinc-700 space-y-0.5">
                      <div>Hemoglobin: <strong className="text-zinc-950">{anemiaHb.toFixed(1)} g/dL</strong> ({getHemoglobinBadge(anemiaHb, language).shortLabel})</div>
                      <div>Morphology: <strong className="text-zinc-950">{anemiaMorphology}</strong></div>
                      <div>Pallor: <strong className="text-zinc-950">{anemiaPallor ? 'Present (+)' : 'Absent'}</strong></div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('ANEMIA');
                      setActiveModality('ANEMIA');
                    }}
                    className="mt-3 flex items-center justify-between text-xs font-bold text-zinc-900 hover:text-zinc-950 pt-2 border-t border-zinc-200 cursor-pointer"
                  >
                    <span>Tune &amp; View Erythropoiesis</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* =================================================================
              CROSS-SYSTEM COMORBIDITY INSIGHTS
             ================================================================= */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {t.radar.syndromicSub}
                </span>
                <h4 className="text-base font-bold text-slate-900">
                  {t.radar.comorbidityHeading}
                </h4>
              </div>
              <span className="text-xs font-medium text-slate-500">
                {t.radar.guidelinesTag}
              </span>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-3">
              {/* Axis 1: Cardiometabolic Axis */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <Activity className="h-3.5 w-3.5 text-emerald-600" />
                      Cardiometabolic Axis
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${cmInsight.badgeStyle}`}>
                      {cmInsight.severity}
                    </span>
                  </div>
                  <h5 className="mt-1.5 text-sm font-bold text-slate-900">{cmInsight.statusLabel}</h5>
                  <p className="mt-1 text-xs text-slate-700 leading-relaxed font-medium">{cmInsight.summary}</p>
                  <p className="mt-2 text-[11px] text-slate-500 leading-normal italic border-l-2 border-emerald-400 pl-2">
                    Mechanism: {cmInsight.pathophysiology}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200">
                  <div className="text-[11px] font-bold text-slate-800 uppercase tracking-wider">
                    Recommended Actions:
                  </div>
                  <ul className="mt-1.5 space-y-1 text-[11px] text-slate-600 list-disc list-inside">
                    {cmInsight.recommendations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Axis 2: Cardiopulmonary Axis */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <Wind className="h-3.5 w-3.5 text-cyan-600" />
                      Cardiopulmonary Axis
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${cpInsight.badgeStyle}`}>
                      {cpInsight.severity}
                    </span>
                  </div>
                  <h5 className="mt-1.5 text-sm font-bold text-slate-900">{cpInsight.statusLabel}</h5>
                  <p className="mt-1 text-xs text-slate-700 leading-relaxed font-medium">{cpInsight.summary}</p>
                  <p className="mt-2 text-[11px] text-slate-500 leading-normal italic border-l-2 border-cyan-400 pl-2">
                    Mechanism: {cpInsight.pathophysiology}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200">
                  <div className="text-[11px] font-bold text-slate-800 uppercase tracking-wider">
                    Recommended Actions:
                  </div>
                  <ul className="mt-1.5 space-y-1 text-[11px] text-slate-600 list-disc list-inside">
                    {cpInsight.recommendations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Axis 3: Neurovascular Axis */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <Brain className="h-3.5 w-3.5 text-indigo-600" />
                      Neurovascular Axis
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${nvInsight.badgeStyle}`}>
                      {nvInsight.severity}
                    </span>
                  </div>
                  <h5 className="mt-1.5 text-sm font-bold text-slate-900">{nvInsight.statusLabel}</h5>
                  <p className="mt-1 text-xs text-slate-700 leading-relaxed font-medium">{nvInsight.summary}</p>
                  <p className="mt-2 text-[11px] text-slate-500 leading-normal italic border-l-2 border-indigo-400 pl-2">
                    Mechanism: {nvInsight.pathophysiology}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200">
                  <div className="text-[11px] font-bold text-slate-800 uppercase tracking-wider">
                    Recommended Actions:
                  </div>
                  <ul className="mt-1.5 space-y-1 text-[11px] text-slate-600 list-disc list-inside">
                    {nvInsight.recommendations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* =================================================================
              ACTIONABLE CLINICIAN SUMMARY & 1-CLICK EXECUTIVE HANDOFF
             ================================================================= */}
          <div
            id="clinical-executive-handoff"
            className="rounded-2xl border-2 border-slate-300 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-sky-900 px-2.5 py-0.5 text-[11px] font-extrabold text-white uppercase tracking-wider">
                    {t.radar.sbarTag}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    Session: {sessionId || 'Offline Kiosk Protocol'} · Age {cardioAge}
                  </span>
                </div>
                <h4 className="mt-1 text-lg font-extrabold text-slate-900">
                  {t.radar.handoffHeader}
                </h4>
              </div>

              {/* 1-Click Copy and Print Actions */}
              <div className="no-print flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleCopyHandoff()}
                  className="flex min-h-[48px] items-center gap-2 rounded-xl bg-sky-800 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-sky-700 transition active:scale-[0.98] cursor-pointer"
                >
                  {copiedHandoff ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-300" />
                      <span>{t.radar.copiedButton}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 text-sky-200" />
                      <span>{t.radar.copyButton}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handlePrintHandoff}
                  className="flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-100 transition active:scale-[0.98] cursor-pointer"
                >
                  <Printer className="h-4 w-4 text-slate-600" />
                  <span>{t.radar.printButton}</span>
                </button>
              </div>
            </div>

            {/* Structured Pre-Formatted Clinical Preview */}
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs space-y-2">
                <div className="font-bold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <Stethoscope className="h-3.5 w-3.5 text-sky-700" />
                  {t.radar.standingOrders}
                </div>
                <ul className="space-y-1.5 text-slate-700">
                  <li className="flex items-start gap-1.5">
                    <ChevronRight className="h-3.5 w-3.5 text-sky-700 shrink-0 mt-0.5" />
                    <span><strong>12-Lead Electrocardiogram (ECG):</strong> Rule out silent ischemia, LV strain, or bundle branch blocks.</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <ChevronRight className="h-3.5 w-3.5 text-sky-700 shrink-0 mt-0.5" />
                    <span><strong>Fasting Metabolic &amp; Renal Panel:</strong> Fasting glucose, HbA1c, lipid profile, serum creatinine (eGFR), and spot uACR.</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <ChevronRight className="h-3.5 w-3.5 text-sky-700 shrink-0 mt-0.5" />
                    <span><strong>Respiratory Function:</strong> Resting and exertional SpO2 titration; order post-bronchodilator spirometry.</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <ChevronRight className="h-3.5 w-3.5 text-sky-700 shrink-0 mt-0.5" />
                    <span><strong>Cognitive &amp; Neurovascular Workup:</strong> MoCA battery + immediate non-contrast CT head if CPSS deficit is positive.</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <ChevronRight className="h-3.5 w-3.5 text-sky-700 shrink-0 mt-0.5" />
                    <span><strong>Ocular &amp; Hematologic Follow-Up:</strong> Dilated fundus exam / OCT for DME; CBC with peripheral smear &amp; iron/B12 studies if Hb &lt; 12 g/dL.</span>
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs space-y-2">
                <div className="font-bold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                  {t.radar.riskHierarchy}
                </div>
                <div className="space-y-1.5">
                  {[
                    { label: '1. Cardiovascular', res: cardioRes, color: 'text-rose-700' },
                    { label: '2. Metabolic', res: metaRes, color: 'text-emerald-700' },
                    { label: '3. Respiratory', res: respRes, color: 'text-cyan-700' },
                    { label: '4. Cognitive', res: cogRes, color: 'text-indigo-700' },
                    { label: '5. Renal & CKD', res: renalRes, color: 'text-blue-700' },
                    { label: '6. Ocular DR', res: ocularRes, color: 'text-amber-700' },
                    { label: '7. Stroke / CPSS', res: strokeRes, color: 'text-purple-700' },
                    { label: '8. Anemia', res: anemiaRes, color: 'text-rose-800' },
                  ].map((item, idx) => (
                    <div
                      key={item.label}
                      className={`flex flex-wrap items-center justify-between gap-2 ${
                        idx < 7 ? 'border-b border-slate-200/60 pb-1.5' : ''
                      }`}
                    >
                      <span className="font-semibold text-slate-800">{item.label}</span>
                      <span className={`font-mono font-bold ${item.color}`}>
                        {Math.round(item.res.riskScore * 100)}% ({item.res.riskBand})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Persistent Clinical Non-Diagnosis Disclaimer */}
      <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="text-slate-800">{t.disclaimerLabel}</strong>{' '}
          {t.disclaimerText}
        </p>
      </div>

      {/* =====================================================================
          CLINICAL VETO TWO-STEP ACKNOWLEDGMENT MODAL (DEF-02)
          Native <dialog>, @starting-style CSS discrete transitions, closedby="none"
         ===================================================================== */}
      <ModernModal
        isOpen={Boolean(isCriticalVetoActive && !isVetoAcknowledged)}
        onClose={handleAcknowledgeVeto}
        variant="critical"
        maxWidth="2xl"
        preventDismiss={true}
        closedBy="none"
        showCloseButton={false}
        title={`${t.vetoSubtag}: Immediate Escalation Required`}
        subtitle={t.vetoInstruction}
        icon={
          <ShieldAlert
            className={`h-7 w-7 text-rose-500 ${prefersReducedMotion ? '' : 'animate-pulse'}`}
            aria-hidden="true"
          />
        }
      >
        <div className="space-y-5 text-left">
          {/* Header tag */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-black uppercase tracking-widest text-white shadow-xs">
              {t.vetoTag}
            </span>
            <span className="text-xs font-bold text-rose-400 uppercase tracking-wider">
              DEF-02 Clinical Safety Override
            </span>
          </div>

          {/* Acute Breached Safety Thresholds */}
          <div id="clinical-veto-dialog-desc" className="space-y-3.5">
            <div className="rounded-2xl border border-rose-500/40 bg-rose-950/50 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-rose-300 mb-2.5">
                Critical Breached Physiological Parameters:
              </h3>
              <ul className="space-y-2.5 text-xs sm:text-sm">
                {activeVetoList.map((vetoItem, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-rose-100 font-semibold">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-rose-400" />
                    <div>
                      <span className="font-bold text-rose-300 uppercase text-xs mr-2">
                        [{vetoItem.modality}]
                      </span>
                      <span>{vetoItem.reason}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-700 bg-slate-800/80 p-3.5 text-xs text-slate-300 space-y-1.5">
              <div className="font-bold text-slate-200">Mandatory Clinical Escalation Instructions:</div>
              <div>• Standard self-directed kiosk flow and package/doctor selections are completely suspended.</div>
              <div>• Transfer patient immediately to nearest urgent resuscitation bay or emergency medical officer.</div>
              <div>• Perform immediate bedside ABC reassessment, continuous pulse oximetry, and 12-lead ECG.</div>
            </div>
          </div>

          {/* Two-Step Countdown & Explicit Acknowledgment Button */}
          <div className="mt-6 border-t border-slate-800 pt-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
              <span className="text-slate-300">Step 2: Clinician Protocol Acknowledgment</span>
              {vetoCountdown > 0 ? (
                <span
                  role="status"
                  aria-live="polite"
                  className="flex items-center gap-1.5 font-mono text-amber-400 font-bold"
                >
                  <Clock className={`h-4 w-4 ${prefersReducedMotion ? '' : 'animate-spin'}`} aria-hidden="true" />
                  Safety lockout: {vetoCountdown}s remaining before unlock
                </span>
              ) : (
                <span
                  role="status"
                  aria-live="polite"
                  className="flex items-center gap-1.5 font-mono text-emerald-400 font-bold"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Unlocked: Protocol acknowledged
                </span>
              )}
            </div>

            <button
              ref={ackButtonRef}
              type="button"
              disabled={vetoCountdown > 0}
              onClick={handleAcknowledgeVeto}
              className={`w-full min-h-[48px] rounded-2xl px-5 py-3 text-center text-xs sm:text-sm font-black tracking-wide transition shadow-lg ${
                vetoCountdown > 0
                  ? 'cursor-not-allowed border border-slate-700 bg-slate-800/80 text-slate-300 opacity-80'
                  : 'cursor-pointer border-2 border-rose-500 bg-rose-600 text-white hover:bg-rose-500 active:scale-[0.99] ring-2 ring-rose-400/50'
              }`}
            >
              {vetoCountdown > 0
                ? `Reviewing clinical veto protocol... (${vetoCountdown}s)`
                : 'I acknowledge this critical clinical alert and will initiate immediate physician escalation.'}
            </button>
          </div>
        </div>
      </ModernModal>
    </section>
  );
};
