import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  RefreshCw,
  X,
} from 'lucide-react';
import type {
  QueueEntry,
  ResourceStatusResponse,
  VerifyRxSafetyResponse,
  AuditChainVerificationResponse,
} from '../client/types.gen';
import {
  linkCareContextApiAbdmLinkCareContextPost,
  getResourcesStatusApiResourcesStatusGet,
  verifyRxSafetyApiClinicianVerifyRxSafetyPost,
  verifyChainApiAuditVerifyChainSessionIdGet,
} from '../client/sdk.gen';
import { SurgeRadarModal } from '../components/SurgeRadarModal';
import { CareNavigatorWorkspace } from '../components/CareNavigatorWorkspace';
import { isUUID, CANONICAL_DEMO_SESSION_ID } from '../utils/uuid';
import { buildAuthHeaders } from '../utils/authToken';
import {
  clearAuthEndpointOffline,
  hasJsonData,
  safeFetchJson,
} from '../utils/apiFallback';
import {
  ClinicianDocumentsTab,
  ClinicianHeaderBar,
  ClinicianIntegrationsTab,
  ClinicianOverviewTab,
  ClinicianProfilesTab,
  ClinicianQueueTableTab,
} from '../components/clinician';
import type {
  ClinicianTabId,
  EnrichedQueueItem,
  HistoricalPatientProfile,
  IntegrationCard,
  OverviewMetrics,
  ProcessedDocument,
  ToastNotification,
} from '../components/clinician';

export type {
  EnrichedQueueItem,
  OverviewMetrics,
  ProcessedDocument,
  HistoricalPatientProfile,
  IntegrationCard,
  ToastNotification,
};

// ─── Initial Mock Datasets ──────────────────────────────────────────────────

const INITIAL_QUEUE_DATA: EnrichedQueueItem[] = [
  {
    session_id: 'sess_syn_0204',
    department_id: 'kayachikitsa',
    chamber_room: 'Room 104',
    triage_priority: 'critical',
    wait_time_seconds: 120,
    status: 'waiting',
    patient_name: 'Synthetic Case SYN-0204',
    age: 38,
    gender: 'Female',
    token_number: 'A-204',
    kiosk_id: 'Kiosk #02',
    abha_id: 'SYN-ABHA-0204 (Simulated)',
    chief_complaint: 'Chest tightness with acute breathlessness and fever',
    language: 'English & Hindi',
    phone_number: 'Unavailable (Synthetic)',
    pmjay_eligible: true,
    risk_score: 92,
    gemini_summary: `## CLINICAL INTAKE ANALYSIS (Local Screening Review)
- **Subject**: Synthetic Intake Record SYN-0204 · Token #A-204 · Simulated ABHA
- **Triage Level**: CRITICAL (Evaluated Risk Score: 92%)
- **Chief Complaint**: Acute chest tightness with breathlessness and fever (onset 2 hrs ago)
- **Clinical Presentation (SOCRATES)**:
  * Site: Retrosternal chest radiating to left upper shoulder
  * Severity: Acute (8/10 pain scale)
  * Associated Symptoms: Breathlessness, diaphoresis, borderline tachycardia (108 bpm)
  * Medications Detected: Tab. Amlodipine 5mg OD, Sudarshan Vati 2 tabs BD
- **Vitals Assessment**: SpO2 94% (borderline low), BP 142/92 mmHg, Pulse 108 bpm
- **Urgent Action Plan**: Stat 12-lead ECG protocol, immediate Senior Cardiologist review in Room 104.`,
    vitals: {
      spo2: '94%',
      bp: '142/92 mmHg',
      pulse: '108 bpm',
      temp: '101.4°F',
    },
    checklist: {
      consent: true,
      complaint: true,
      red_flag: true,
      abha_auth: true,
      vitals: true,
    },
    timeline: [
      {
        time: '09:42',
        title: 'Intake started',
        description:
          'Synthetic intake initialized at Kiosk #02 with local simulated consent. Selected English & Hindi bilingual mode. Baseline demographic consent logged.',
        type: 'neutral',
      },
      {
        time: '09:45',
        title: 'Medication detected (Amlodipine 5mg & Sudarshan Vati)',
        description:
          'Prescription scan completed via OCR camera. System resolved Tab. Amlodipine 5mg OD (chronic hypertension) and herbal formulation Sudarshan Vati.',
        type: 'info',
      },
      {
        time: '09:47',
        title: 'Triage alert surfaced',
        description:
          'Cardiac red-flag alert logged in immutable audit repository. Prioritized for immediate clinician review.',
        type: 'alert',
      },
      {
        time: '09:50',
        title: 'Vitals captured',
        description:
          'SpO2 94%, BP 142/92 mmHg, Pulse 108 bpm - borderline tachycardia flagged for attending physician review.',
        type: 'alert',
      },
      {
        time: '09:53',
        title: 'Routing to OPD Room 104',
        description:
          'Kayachikitsa / Internal Medicine priority queue updated to P1 Critical.',
        type: 'success',
      },
    ],
  },
  {
    session_id: 'sess_syn_0112',
    department_id: 'shalya_tantra',
    chamber_room: 'Room 106',
    triage_priority: 'urgent',
    wait_time_seconds: 840,
    status: 'waiting',
    patient_name: 'Synthetic Case SYN-0112',
    age: 45,
    gender: 'Male',
    token_number: 'B-112',
    kiosk_id: 'Kiosk #01',
    abha_id: 'SYN-ABHA-0112 (Simulated)',
    chief_complaint: 'Acute right lower quadrant abdominal pain with nausea',
    language: 'Gujarati & Hindi',
    phone_number: 'Unavailable (Synthetic)',
    pmjay_eligible: true,
    risk_score: 74,
    gemini_summary: `## CLINICAL INTAKE ANALYSIS (Local Screening Review)
- **Subject**: Synthetic Intake Record SYN-0112 · Token #B-112 · Simulated PM-JAY
- **Triage Level**: URGENT (Evaluated Risk Score: 74%)
- **Chief Complaint**: Acute right lower quadrant abdominal pain with persistent nausea
- **Clinical Presentation (SOCRATES)**:
  * Site: Right Iliac Fossa (RIF) with McBurney's point tenderness
  * Severity: 7/10 constant dull ache worsening on walking
  * Associated Symptoms: Nausea, low-grade pyrexia (99.8°F)
  * Document Scan: Ultrasound report indicates 7.8mm inflamed appendiceal lumen
- **Vitals Assessment**: SpO2 98%, BP 130/84 mmHg, Pulse 92 bpm
- **Urgent Action Plan**: Fast-track surgical consult with Shalya Tantra team in Room 106.`,
    vitals: {
      spo2: '98%',
      bp: '130/84 mmHg',
      pulse: '92 bpm',
      temp: '99.8°F',
    },
    checklist: {
      consent: true,
      complaint: true,
      red_flag: false,
      abha_auth: true,
      vitals: true,
    },
    timeline: [
      {
        time: '09:30',
        title: 'Intake initiated',
        description:
          'Local simulated authentication completed at Kiosk #01. Gujarati audio prompt selected.',
        type: 'neutral',
      },
      {
        time: '09:32',
        title: 'Complaint localized',
        description:
          'Patient pointed to McBurney point on visual body avatar. Pain scale rated 8/10.',
        type: 'info',
      },
      {
        time: '09:35',
        title: 'Triage priority marked Urgent',
        description:
          'Surgical evaluation requested for suspected acute appendicitis. Fast-track ultrasound requisition queued.',
        type: 'alert',
      },
    ],
  },
  {
    session_id: 'sess_syn_0305',
    department_id: 'prasuti_stri_roga',
    chamber_room: 'Room 108',
    triage_priority: 'normal',
    wait_time_seconds: 1320,
    status: 'waiting',
    patient_name: 'Synthetic Case SYN-0305',
    age: 52,
    gender: 'Female',
    token_number: 'C-305',
    kiosk_id: 'Kiosk #03',
    abha_id: 'SYN-ABHA-0305 (Simulated)',
    chief_complaint: 'Post-menopausal joint stiffness and recurrent hot flashes',
    language: 'Hindi',
    phone_number: 'Unavailable (Synthetic)',
    pmjay_eligible: false,
    vitals: {
      spo2: '99%',
      bp: '124/80 mmHg',
      pulse: '76 bpm',
      temp: '98.6°F',
    },
    checklist: {
      consent: true,
      complaint: true,
      red_flag: false,
      abha_auth: true,
      vitals: true,
    },
    timeline: [
      {
        time: '09:20',
        title: 'Intake started',
        description:
          'Registered via local simulated QR scan. Hindi voice conversational mode enabled.',
        type: 'neutral',
      },
      {
        time: '09:24',
        title: 'Symptom survey logged',
        description:
          'Joint stiffness in morning lasting 20 mins. Asthi-Majja Dhatu assessment requested.',
        type: 'info',
      },
    ],
  },
  {
    session_id: 'sess_syn_0205',
    department_id: 'kayachikitsa',
    chamber_room: 'Room 104',
    triage_priority: 'urgent',
    wait_time_seconds: 1680,
    status: 'waiting',
    patient_name: 'Synthetic Case SYN-0205',
    age: 61,
    gender: 'Male',
    token_number: 'A-205',
    kiosk_id: 'Kiosk #02',
    abha_id: 'SYN-ABHA-0205 (Simulated)',
    chief_complaint: 'Persistent dry cough and fasting blood sugar 240 mg/dL',
    language: 'English',
    phone_number: 'Unavailable (Synthetic)',
    pmjay_eligible: true,
    vitals: {
      spo2: '96%',
      bp: '150/96 mmHg',
      pulse: '88 bpm',
      temp: '99.0°F',
    },
    checklist: {
      consent: true,
      complaint: true,
      red_flag: false,
      abha_auth: true,
      vitals: true,
    },
    timeline: [
      {
        time: '09:10',
        title: 'Intake started',
        description:
          'Local simulated health records loaded for review (mock handoff preview).',
        type: 'neutral',
      },
      {
        time: '09:14',
        title: 'Medication conflict checked',
        description:
          'Metformin 500mg SR verified alongside Ayurvedic Nisha Amalaki Churna.',
        type: 'info',
      },
    ],
  },
  {
    session_id: 'sess_syn_0401',
    department_id: 'panchakarma',
    chamber_room: 'Room 102',
    triage_priority: 'normal',
    wait_time_seconds: 2100,
    status: 'waiting',
    patient_name: 'Synthetic Case SYN-0401',
    age: 29,
    gender: 'Female',
    token_number: 'D-401',
    kiosk_id: 'Kiosk #01',
    abha_id: 'SYN-ABHA-0401 (Simulated)',
    chief_complaint: 'Chronic unilateral migraine and insomnia for 3 weeks',
    language: 'Marathi & English',
    phone_number: 'Unavailable (Synthetic)',
    pmjay_eligible: false,
    vitals: {
      spo2: '99%',
      bp: '118/76 mmHg',
      pulse: '72 bpm',
      temp: '98.4°F',
    },
    checklist: {
      consent: true,
      complaint: true,
      red_flag: false,
      abha_auth: true,
      vitals: true,
    },
    timeline: [
      {
        time: '09:02',
        title: 'Intake started',
        description:
          'Self-checkin at Kiosk #01 (synthetic demo case). Selected Shirodhara consultation request.',
        type: 'neutral',
      },
      {
        time: '09:05',
        title: 'Prakriti intake logged',
        description:
          'Vata-Pitta constitution noted with high sensory stress triggers.',
        type: 'info',
      },
    ],
  },
];

const INITIAL_DOCUMENTS: ProcessedDocument[] = [
  {
    id: 'doc_syn_01',
    patient_name: 'Synthetic Case SYN-0204',
    session_id: 'sess_syn_0204',
    token_number: 'A-204',
    document_type: 'OPD Handwritten Prescription Scan',
    scanned_timestamp: 'Today, 09:45 AM (Local Synthetic File)',
    confidence_score: 98.4,
    status: 'verified',
    extracted_entities: [
      { name: 'Tab. Amlodipine 5mg OD', category: 'medication', confidence: 99.2, code: 'RxNorm: 17767' },
      { name: 'Sudarshan Vati 2 tabs BD', category: 'ayush', confidence: 98.1, code: 'NAMASTE: AYU-MED-884' },
      { name: 'Syp. Vasaka 10ml TDS', category: 'ayush', confidence: 97.9, code: 'NAMASTE: AYU-MED-310' },
      { name: 'Essential Hypertension', category: 'diagnosis', confidence: 98.8, code: 'ICD-10: I10' },
    ],
    summary:
      'High-confidence OCR parsing of simulated prescription fixture. Detected chronic hypertensive therapy co-managed with classical Ayush formulations.',
    raw_ocr_snippet:
      'Rx / Synthetic Prescriber / Tab Amlodipine 5mg 1 tab OD after food / Sudarshan Vati 2 tabs BD with warm water / Syp Vasaka 10ml thrice daily / Advise BP monitoring.',
  },
  {
    id: 'doc_syn_02',
    patient_name: 'Synthetic Case SYN-0112',
    session_id: 'sess_syn_0112',
    token_number: 'B-112',
    document_type: 'Ultrasound Abdomen & Pelvis Report',
    scanned_timestamp: 'Today, 09:30 AM (Local Synthetic File)',
    confidence_score: 99.1,
    status: 'flagged',
    extracted_entities: [
      { name: 'Appendix outer diameter 7.8mm', category: 'diagnosis', confidence: 99.4, code: 'SNOMED: 74400008' },
      { name: 'Mild mesenteric lymphadenopathy', category: 'diagnosis', confidence: 98.7, code: 'ICD-10: I88.0' },
      { name: 'No free peritoneal fluid', category: 'lab_value', confidence: 99.3, code: 'LOINC: 79069-1' },
    ],
    summary:
      'Sonographic features consistent with acute uncomplicated appendicitis. Surgical consult recommended.',
    raw_ocr_snippet:
      'ULTRASOUND REPORT: Non-compressible blind-ended tubular structure in RIF measuring 7.8 mm in outer diameter. Surrounding probe tenderness noted. Impression: Acute appendicitis.',
  },
  {
    id: 'doc_syn_03',
    patient_name: 'Synthetic Case SYN-0305',
    session_id: 'sess_syn_0305',
    token_number: 'C-305',
    document_type: 'CBC & Joint Marker Lab Panel',
    scanned_timestamp: 'Today, 09:12 AM (Local Synthetic File)',
    confidence_score: 97.8,
    status: 'verified',
    extracted_entities: [
      { name: 'Hemoglobin: 11.2 g/dL', category: 'lab_value', confidence: 99.0, code: 'LOINC: 718-7' },
      { name: 'Platelets: 210,000 /mcL', category: 'lab_value', confidence: 98.5, code: 'LOINC: 777-3' },
      { name: 'ESR: 28 mm/hr (Mild elevation)', category: 'lab_value', confidence: 96.8, code: 'LOINC: 30341-2' },
      { name: 'Yogaraj Guggulu 1 tab BD', category: 'ayush', confidence: 97.2, code: 'NAMASTE: AYU-MED-441' },
    ],
    summary:
      'Mild inflammatory marker elevation with normal platelet count. Post-menopausal arthralgia profile.',
    raw_ocr_snippet:
      'LABORATORY INVESTIGATION REPORT: Hb: 11.2 g/dL | TLC: 6,800 /uL | Platelet Count: 2.10 Lakhs | ESR (Westergren): 28 mm in 1st hr. Previous Rx: Yogaraj Guggulu.',
  },
  {
    id: 'doc_syn_04',
    patient_name: 'Synthetic Case SYN-0205',
    session_id: 'sess_syn_0205',
    token_number: 'A-205',
    document_type: 'HbA1c & Fasting Lipid Profile',
    scanned_timestamp: 'Today, 08:50 AM (Local Synthetic File)',
    confidence_score: 99.4,
    status: 'verified',
    extracted_entities: [
      { name: 'HbA1c: 8.4% (Uncontrolled DM-2)', category: 'lab_value', confidence: 99.6, code: 'LOINC: 4548-4' },
      { name: 'Fasting Plasma Glucose: 214 mg/dL', category: 'lab_value', confidence: 99.5, code: 'LOINC: 1558-6' },
      { name: 'Tab. Metformin 500mg SR BD', category: 'medication', confidence: 99.1, code: 'RxNorm: 6809' },
      { name: 'Nisha Amalaki Churna 3g BD', category: 'ayush', confidence: 98.8, code: 'NAMASTE: AYU-MED-912' },
    ],
    summary:
      'Elevated glycemic indices over past 90 days. Dual allopathic and Ayurvedic anti-diabetic regimen verified.',
    raw_ocr_snippet:
      'DIABETES MONITORING PANEL: Glycosylated Hemoglobin (HbA1c): 8.4% | Fasting Blood Sugar: 214 mg/dL | Serum Creatinine: 1.0 mg/dL. Concomitant Rx: Metformin SR 500mg, Nisha Amalaki Churna.',
  },
];

const INITIAL_PROFILES: HistoricalPatientProfile[] = [
  {
    id: 'prof_syn_0204',
    name: 'Synthetic Case SYN-0204',
    age: 38,
    gender: 'Female',
    blood_group: 'B+ (Positive)',
    abha_id: 'SYN-ABHA-0204 (Simulated)',
    pmjay_id: 'PMJAY-SYN-88912 (Simulated)',
    phone: 'Unavailable (Synthetic)',
    primary_doctor: 'Dr. Ananya Shah (Kayachikitsa / OPD 104)',
    preferred_language: 'English & Hindi (Bilingual)',
    risk_profile: 'High',
    chief_complaint_breakdown: {
      primary: 'Chest tightness with exertional breathlessness and recurrent febrile episodes',
      duration: '4 days acute onset, worsened over last 12 hours',
      severity: '8 / 10 on visual analog scale',
      triggers: 'Stair climbing, cold exposure, evening dry cough',
      associated_symptoms: ['Diaphoresis', 'Borderline tachycardia', 'Dry cough', 'Mild epigastric heaviness'],
      triage_category: 'P1 - Critical Red Flag (Immediate Physician Review)',
    },
    visit_history: [
      {
        date: 'Oct 03, 2026',
        department: 'Kayachikitsa OPD',
        doctor: 'Dr. Ananya Shah',
        diagnosis: 'Acute exertional dyspnea, hypertensive crisis review, Sannipata Jwara',
        rx_summary: 'Tab. Amlodipine 5mg OD, Sudarshan Vati 2 BD, Syp. Vasaka 10ml TDS',
        follow_up: 'Immediate Room 104 triage & stat ECG',
      },
      {
        date: 'Aug 18, 2026',
        department: 'Internal Medicine',
        doctor: 'Dr. Priya Iyer',
        diagnosis: 'Stage 1 Essential Hypertension with nocturnal cough',
        rx_summary: 'Tab. Amlodipine 5mg OD, low sodium diet',
        follow_up: '6 weeks review with home BP log',
      },
      {
        date: 'Mar 10, 2026',
        department: 'Ayush Kayachikitsa',
        doctor: 'Dr. Ramesh Vaidya',
        diagnosis: 'Kaphaja Kasa with seasonal aggravation',
        rx_summary: 'Sitopaladi Churna with honey, Kantakari Avaleha',
        follow_up: 'Resolved, PRN follow-up',
      },
    ],
    soap_ayush_notes: {
      subjective:
        'Patient reports progressive retrosternal heaviness and acute breathlessness starting 4 days ago. Describes a "tight band sensation" exacerbated by exertion. Denies radiating pain to left arm or jaw, but reports chills and fatigue.',
      objective:
        'General: Alert, mildly anxious, tachypneic. Vitals: SpO2 94% on room air, BP 142/92 mmHg, Pulse 108/min regular, Temp 101.4°F. Chest: Bilateral vesicular breath sounds with scattered fine basal rhonchi.',
      prakriti_assessment:
        'Pitta-Vata dominant deha-prakriti. Currently presenting with Kapha-Vata avrodha (obstruction in Pranavaha Srotas).',
      nadi_pariksha:
        'Vega: Druta (tachycardia). Gati: Manduka-gati tendencies with Pitta-Kapha teekshnata.',
      assessment:
        '1. Hypertensive urgency with acute respiratory distress; rule out early cardiac decompensation / atypical ACS.\n2. Sannipata Jwara with Uras Shoola (Ayush ICD code aligned).',
      icd10_code: 'I10 (Essential Hypertension) / R07.89 (Other chest pain)',
      namaste_code: 'NAMASTE: AYU-KAYA-204 (Uras Shoola & Pranavaha Sroto-dushti)',
      plan:
        '1. Immediate 12-lead ECG in Room 104.\n2. Stat Troponin-T and portable Chest X-ray requisition.\n3. Titrate Tab. Amlodipine to 10mg if SBP > 150 persistent.\n4. Administer Sudarshan Vati 2 tabs with warm water.\n5. Continuous SpO2 pulse oximetry monitoring.',
      pathya_apathya:
        'Pathya: Lukewarm boiled water (Ushnodaka), light Moong Dal soup, garlic-infused warm water. Apathya: Cold water bath, heavy dairy, fried/sour foods, strenuous exertion.',
    },
  },
  {
    id: 'prof_syn_0112',
    name: 'Synthetic Case SYN-0112',
    age: 45,
    gender: 'Male',
    blood_group: 'O+ (Positive)',
    abha_id: 'SYN-ABHA-0112 (Simulated)',
    pmjay_id: 'PMJAY-SYN-44109 (Simulated)',
    phone: 'Unavailable (Synthetic)',
    primary_doctor: 'Dr. Rajesh Varma (Shalya Tantra / OPD 106)',
    preferred_language: 'Gujarati & Hindi',
    risk_profile: 'Moderate',
    chief_complaint_breakdown: {
      primary: 'Severe localized pain in right lower abdomen with low grade fever and anorexia',
      duration: '18 hours acute duration',
      severity: '8 / 10 continuous throbbing',
      triggers: 'Movement, deep inhalation, abdominal palpation',
      associated_symptoms: ['Nausea without vomiting', 'Constipation for 2 days', 'Mild guarding'],
      triage_category: 'P2 - Urgent Surgical Assessment',
    },
    visit_history: [
      {
        date: 'Oct 03, 2026',
        department: 'Shalya Tantra OPD',
        doctor: 'Dr. Rajesh Varma',
        diagnosis: 'Acute appendicitis vs Vidradhi (Antar-Vidradhi suspect)',
        rx_summary: 'NPO advised, IV fluids normal saline, pre-op panel',
        follow_up: 'Urgent ultrasound scan & surgical bed reserve',
      },
    ],
    soap_ayush_notes: {
      subjective:
        '45-year-old male with sharp persistent periumbilical pain shifting to right iliac fossa over last 18 hours. Accompanied by marked loss of appetite and nausea.',
      objective:
        'Abdomen: Localized tenderness and rebound tenderness at McBurney point. Mild involuntary guarding. Rovsing sign positive. Vitals: SpO2 98%, BP 130/84 mmHg, PR 92/min, Temp 99.8°F.',
      prakriti_assessment:
        'Pitta-Kapha dominant. Srotodushti in Annavaha and Pureeshvaha Srotas with Pittaja Shoola.',
      nadi_pariksha:
        'Pitta pradhana, Kathina (tense arterial wall pulse), Manduka gati.',
      assessment:
        'Acute appendicitis (Alvarado score 8/10). Antar-Vidradhi in Pakvashaya kshetra.',
      icd10_code: 'K35.80 (Unspecified acute appendicitis)',
      namaste_code: 'NAMASTE: AYU-SHAL-102 (Antar-Vidradhi Shoola)',
      plan:
        '1. Keep patient strictly NPO (Nil per os).\n2. IV cannula 18G and start IV Ringer Lactate @ 100 ml/hr.\n3. Surgical consult Room 106.\n4. Complete blood count, C-reactive protein, and ultrasound abdomen.',
      pathya_apathya:
        'Strict fasting until surgical clearance. Avoid any oral analgesics or purgatives.',
    },
  },
  {
    id: 'prof_syn_0305',
    name: 'Synthetic Case SYN-0305',
    age: 52,
    gender: 'Female',
    blood_group: 'A+ (Positive)',
    abha_id: 'SYN-ABHA-0305 (Simulated)',
    pmjay_id: 'Unregistered (Simulated)',
    phone: 'Unavailable (Synthetic)',
    primary_doctor: 'Dr. Malini Sen (Prasuti & Stri Roga / OPD 108)',
    preferred_language: 'Hindi',
    risk_profile: 'Low',
    chief_complaint_breakdown: {
      primary: 'Bilateral knee stiffness, lumbar ache, and post-menopausal vasomotor symptoms',
      duration: 'Chronic 6 months, insidious worsening',
      severity: '4 / 10 morning stiffness',
      triggers: 'Sitting on floor, cold weather, poor sleep',
      associated_symptoms: ['Night sweats', 'Mild mood swings', 'Dry skin'],
      triage_category: 'P3 - Standard OPD Routine Review',
    },
    visit_history: [
      {
        date: 'Oct 03, 2026',
        department: 'Prasuti & Stri Roga',
        doctor: 'Dr. Malini Sen',
        diagnosis: 'Rajonivritti Janya Lakshana (Post-menopausal syndrome) with Sandhigata Vata',
        rx_summary: 'Yogaraj Guggulu 1 BD, Ashwagandha Churna 3g BD with warm milk, Janu Pichu',
        follow_up: '4 weeks follow-up with DEXA bone scan',
      },
    ],
    soap_ayush_notes: {
      subjective:
        '52-year-old post-menopausal female complaining of morning joint stiffness lasting 20-30 minutes, accompanied by episodic hot flashes and sleep disturbance.',
      objective:
        'Joints: Mild crepitus in bilateral patellofemoral joints, no active effusion. Spine: Normal range of motion with mild paraspinous tenderness. Vitals: SpO2 99%, BP 124/80 mmHg, PR 76/min, Temp 98.6°F.',
      prakriti_assessment:
        'Vata-Pitta dominant prakriti with Vata vriddhi in Asthi-Sandhi.',
      nadi_pariksha:
        'Vata pradhana, Sarpa gati with mild rukshata.',
      assessment:
        'Sandhigata Vata (early primary osteoarthritis knees) with Rajonivritti Janya Lakshana.',
      icd10_code: 'M17.0 (Bilateral primary osteoarthritis of knee)',
      namaste_code: 'NAMASTE: AYU-STR-305 (Rajonivritti Avashtha)',
      plan:
        '1. Yogaraj Guggulu 1 tablet twice daily after meals with lukewarm water.\n2. Ksheerabala Taila external abhyanga for knees.\n3. Calcium + Vit D3 60,000 IU weekly.\n4. Recommend Janu Basti series in Panchakarma wing.',
      pathya_apathya:
        'Pathya: Warm sesame oil massage, cow milk, almonds, cooked leafy greens. Apathya: Cold curd, fermented foods, dry legumes, air conditioned direct draft.',
    },
  },
];

const INITIAL_INTEGRATIONS: IntegrationCard[] = [
  {
    id: 'int_abdm_m1',
    title: 'ABDM identity flow (local simulation)',
    subtitle: 'ABHA identity and consent-shaped kiosk flow',
    description:
      'In-process demo flow only. No NHA, Aadhaar, biometric, or ABHA provider request is made.',
    mode: 'mock',
    status: 'operational',
    gateway: 'Local mock adapter',
    endpoints: ['/api/abdm/* local routes'],
    tags: ['Mock / Simulated', 'No external egress', 'Consent-shaped'],
  },
  {
    id: 'int_abdm_m2',
    title: 'ABDM health-record flow (local simulation)',
    subtitle: 'FHIR-shaped handoff preview',
    description:
      'Creates a local preview of a structured handoff. No health record, prescription, or FHIR bundle is sent to a PHR or ABDM gateway.',
    mode: 'mock',
    status: 'operational',
    gateway: 'Local mock adapter',
    endpoints: ['/api/abdm/* local routes'],
    tags: ['Mock / Simulated', 'FHIR-shaped only', 'No delivery claim'],
  },
  {
    id: 'int_abdm_m3',
    title: 'Longitudinal record exchange (planned)',
    subtitle: 'Consent and historical-record boundary',
    description:
      'The product boundary is documented, but multi-hospital retrieval and external consent exchange are not connected in this prototype.',
    mode: 'planned',
    status: 'operational',
    gateway: 'Planned / not connected',
    endpoints: ['Not connected in local demo'],
    tags: ['Planned', 'No external egress'],
  },
  {
    id: 'int_pmjay',
    title: 'PM-JAY eligibility (mock)',
    subtitle: 'Beneficiary workflow preview',
    description:
      'Deterministic local eligibility behavior for development and demo flows. No NHA eligibility, pre-authorization, or claims request is made.',
    mode: 'mock',
    status: 'operational',
    gateway: 'Local mock adapter',
    endpoints: ['/api/pmjay/* local routes'],
    tags: ['Mock / Simulated', 'No claims delivery', 'No live eligibility'],
  },
  {
    id: 'int_ehr_bridge',
    title: 'Hospital/EHR handoff (local)',
    subtitle: 'FHIR-shaped export boundary',
    description:
      'The prototype can prepare a local structured handoff, but no hospital repository, HL7 MLLP channel, or live FHIR destination is configured.',
    mode: 'local',
    status: 'operational',
    gateway: 'Local structured-output path',
    endpoints: ['Local export only'],
    tags: ['Local', 'FHIR-shaped', 'No live destination'],
  },
  {
    id: 'int_whatsapp',
    title: 'Patient paging & notification (mock)',
    subtitle: 'Local notification simulation',
    description:
      'Deterministic local notification queue for kiosk and clinician demo flows. No Meta API or live messaging gateway is contacted.',
    mode: 'mock',
    status: 'operational',
    gateway: 'Local mock adapter',
    endpoints: ['/api/clinician/queue/page-patient'],
    tags: ['Mock / Simulated', 'No external SMS/WhatsApp egress'],
  },
];

let toastIdCounter = 0;
const getNextToastId = () => `toast-${++toastIdCounter}`;

// ─── Component ───────────────────────────────────────────────────────────────

export interface ClinicianQueueViewProps {
  onSwitchToKiosk?: () => void;
  onOpenAssistant?: () => void;
}

export function ClinicianQueueView({
  onSwitchToKiosk,
  onOpenAssistant,
}: ClinicianQueueViewProps = {}) {
  const [activeTab, setActiveTab] = useState<ClinicianTabId>('overview');

  const [metrics, setMetrics] = useState<OverviewMetrics>({
    intakes_completed: 32,
    avg_intake_time: '06:42',
    documents_processed: 84,
    red_flags_caught: 5,
  });

  // Master Queue State
  const [queueData, setQueueData] = useState<EnrichedQueueItem[]>(INITIAL_QUEUE_DATA);
  const [selectedSession, setSelectedSession] = useState<EnrichedQueueItem | null>(
    INITIAL_QUEUE_DATA[0]
  );
  const [acknowledgedVetoIds, setAcknowledgedVetoIds] = useState<Record<string, boolean>>({});

  // Overview Queue Search
  const [overviewSearchQuery, setOverviewSearchQuery] = useState('');

  // Toast Notification State
  const [toastMessage, setToastMessage] = useState<ToastNotification | null>(null);
  const [pagingSessionId, setPagingSessionId] = useState<string | null>(null);

  // Live Intake Tab states
  const [intakeSearchQuery, setIntakeSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'critical' | 'urgent' | 'normal'>('all');
  const [densityMode, setDensityMode] = useState<'comfortable' | 'compact'>('comfortable');

  // Documents Tab states
  const [documentsData] = useState<ProcessedDocument[]>(INITIAL_DOCUMENTS);
  const [docSearchQuery, setDocSearchQuery] = useState('');
  const [activePreviewDoc, setActivePreviewDoc] = useState<ProcessedDocument | null>(null);

  // Patient Profiles Tab states
  const [profilesData, setProfilesData] = useState<HistoricalPatientProfile[]>(INITIAL_PROFILES);
  const [profileSearchQuery, setProfileSearchQuery] = useState('');
  const [selectedProfileId, setSelectedProfileId] = useState<string>(INITIAL_PROFILES[0].id);
  const [newClinicalNote, setNewClinicalNote] = useState('');
  const activeSelectedProfile =
    profilesData.find((p) => p.id === selectedProfileId) || profilesData[0];

  // Header language & notification popover states
  const [clinicianLanguage, setClinicianLanguage] = useState<'bilingual' | 'english' | 'hindi'>('bilingual');
  const [showNotificationPanel, setShowNotificationPanel] = useState<boolean>(false);

  // Surge Radar & e-Rx states
  const [showSurgeRadar, setShowSurgeRadar] = useState<boolean>(false);
  const [isPushingERx, setIsPushingERx] = useState<boolean>(false);
  const [erxBadge, setErxBadge] = useState<{ pharmacy_token: string; linked_at: string } | null>(null);

  // Facility Occupancy & Porter Telemetry
  const [resourceStatus, setResourceStatus] = useState<ResourceStatusResponse | null>(null);
  const [isLoadingResources, setIsLoadingResources] = useState<boolean>(false);

  // CDS Pharmacovigilance Safety Firewall
  const [rxSafetyReport, setRxSafetyReport] = useState<VerifyRxSafetyResponse | null>(null);
  const [isVerifyingSafety, setIsVerifyingSafety] = useState<boolean>(false);
  const [clinicianOverrideReason, setClinicianOverrideReason] = useState<string>('');
  const [overrideError, setOverrideError] = useState<string | null>(null);

  // Merkle Hash Chain Audit Verification
  const [auditChainVerification, setAuditChainVerification] = useState<AuditChainVerificationResponse | null>(null);
  const [isVerifyingChain, setIsVerifyingChain] = useState<boolean>(false);

  // Integrations Tab states
  const [integrationsData, setIntegrationsData] = useState<IntegrationCard[]>(INITIAL_INTEGRATIONS);
  const [pingingIntegrationId, setPingingIntegrationId] = useState<string | null>(null);
  const [isStaticDemo, setIsStaticDemo] = useState<boolean>(false);

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Auto-dismiss toast after 4.5 seconds
  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => {
      setToastMessage(null);
    }, 4500);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  // Background fetch from API to sync with backend if running
  useEffect(() => {
    let ignore = false;
    async function fetchData() {
      const authHeaders = await buildAuthHeaders('clinician');
      const overviewRes = await safeFetchJson<{
        intakes_completed?: number;
        documents_processed?: number;
        red_flags_caught?: number;
      }>('/api/clinician/overview', { headers: authHeaders });

      if (!ignore && overviewRes.ok && overviewRes.data) {
        clearAuthEndpointOffline();
        const data = overviewRes.data;
        setMetrics((prev) => ({
          ...prev,
          intakes_completed:
            data.intakes_completed && data.intakes_completed > 0
              ? data.intakes_completed
              : prev.intakes_completed,
          documents_processed:
            typeof data.documents_processed === 'number'
              ? data.documents_processed
              : prev.documents_processed,
          red_flags_caught:
            typeof data.red_flags_caught === 'number' && data.red_flags_caught > 0
              ? data.red_flags_caught
              : prev.red_flags_caught,
        }));
      }

      const queueRes = await safeFetchJson<{ entries?: QueueEntry[] }>('/api/clinician/queue', {
        headers: authHeaders,
      });

      if (!ignore) {
        if (queueRes.ok && Array.isArray(queueRes.data.entries)) {
          setIsStaticDemo(false);
          const entries = queueRes.data.entries;
          if (entries.length > 0) {
            setQueueData((prev) => {
              const prevById = new Map(prev.map((item) => [item.session_id, item]));
              const newApiRows: EnrichedQueueItem[] = entries
                .filter((e: QueueEntry) => !prevById.has(e.session_id))
                .map((e: QueueEntry) => ({
                  ...e,
                  patient_name: `Kiosk Session ${e.session_id.slice(0, 6).toUpperCase()}`,
                  chief_complaint: 'Live PostgreSQL triage session (privacy-scoped)',
                  token_number: e.session_id.slice(0, 6).toUpperCase(),
                  chamber_room: 'OPD Triage',
                }));
              const mergedPrev = prev.map((item) => {
                const apiMatch = entries.find((e: QueueEntry) => e.session_id === item.session_id);
                return apiMatch ? { ...item, ...apiMatch } : item;
              });
              return [...newApiRows, ...mergedPrev];
            });
          }
        } else {
          setIsStaticDemo(true);
        }
      }
    }
    void fetchData();
    return () => {
      ignore = true;
    };
  }, []);

  // Synchronize newly intaken kiosk patients from localStorage & custom events
  useEffect(() => {
    const syncLocalQueue = () => {
      try {
        if (typeof window === 'undefined' || !window.localStorage) return;
        const stored = localStorage.getItem('medikiosk_live_patient_queue');
        if (stored) {
          let localPatients: EnrichedQueueItem[] = [];
          try {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed)) {
              localPatients = parsed.filter((p) => p && typeof p === 'object' && p.session_id);
            }
          } catch {
            localPatients = [];
          }

          if (localPatients.length > 0 && isMountedRef.current) {
            setQueueData((prev) => {
              const localIds = new Set(localPatients.map((p) => p.session_id));
              const remainingPrev = prev.filter((p) => !localIds.has(p.session_id));
              return [...localPatients, ...remainingPrev];
            });

            setSelectedSession((prev) => {
              if (!prev || localPatients[0].triage_priority === 'critical') {
                return localPatients[0];
              }
              const match = localPatients.find((p) => p.session_id === prev.session_id);
              return match || prev;
            });

            setMetrics((prev) => ({
              ...prev,
              intakes_completed: Math.max(prev.intakes_completed, 32 + localPatients.length),
            }));
          }
        }
      } catch {
        // Fallback gracefully
      }
    };

    syncLocalQueue();
    window.addEventListener('storage', syncLocalQueue);
    window.addEventListener('medikiosk_queue_updated', syncLocalQueue);
    return () => {
      window.removeEventListener('storage', syncLocalQueue);
      window.removeEventListener('medikiosk_queue_updated', syncLocalQueue);
    };
  }, []);

  const handleSelectPatient = async (patient: EnrichedQueueItem) => {
    setSelectedSession(patient);
    if (isStaticDemo) return;
    const authHeaders = await buildAuthHeaders('clinician');
    await safeFetchJson(`/api/clinician/session/${patient.session_id}`, {
      headers: authHeaders,
    });
  };

  const handleAcknowledgeVeto = (sessionId: string) => {
    setAcknowledgedVetoIds((prev) => ({ ...prev, [sessionId]: true }));
    setToastMessage({
      id: getNextToastId(),
      type: 'info',
      title: 'Critical Veto Review Logged (Local)',
      detail: `Attending clinician acknowledged critical triage veto for ${sessionId}. Routine bypass remains enforced.`,
    });
  };

  const handlePagePatientWhatsApp = async (patient: EnrichedQueueItem) => {
    setPagingSessionId(patient.session_id);

    const headers = await buildAuthHeaders('clinician', {
      'Content-Type': 'application/json',
    });
    const res = await safeFetchJson('/api/clinician/queue/page-patient', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        session_id: patient.session_id,
        phone_number: patient.phone_number || 'Unavailable (Synthetic)',
        turns_ahead: 0,
      }),
    });
    const isApiSuccess = res.ok;

    if (!isMountedRef.current) return;
    setPagingSessionId(null);

    setQueueData((prev) =>
      prev.map((item) =>
        item.session_id === patient.session_id ? { ...item, status: 'paged' } : item
      )
    );

    if (selectedSession?.session_id === patient.session_id) {
      setSelectedSession((prev) => (prev ? { ...prev, status: 'paged' } : null));
    }

    if (isApiSuccess) {
      setToastMessage({
        id: getNextToastId(),
        type: 'success',
        title: 'Patient Paged (Local Simulation)',
        detail: `Simulated page recorded for ${patient.patient_name || 'Synthetic Case'} (Token ${patient.token_number || 'N/A'}). No external SMS or WhatsApp broadcast sent.`,
      });
    } else {
      setToastMessage({
        id: getNextToastId(),
        type: 'warning',
        title: 'Patient Paged (Offline Mode)',
        detail: `Backend dispatch unavailable. Local mock queue updated for ${patient.patient_name || 'Synthetic Case'} (offline state).`,
      });
    }
  };

  const handleCallIntoRoom = (patient: EnrichedQueueItem) => {
    setQueueData((prev) =>
      prev.map((item) =>
        item.session_id === patient.session_id ? { ...item, status: 'in_room' } : item
      )
    );
    if (selectedSession?.session_id === patient.session_id) {
      setSelectedSession((prev) => (prev ? { ...prev, status: 'in_room' } : null));
    }
    setToastMessage({
      id: getNextToastId(),
      type: 'info',
      title: 'Patient Called into Chamber',
      detail: `${patient.patient_name || 'Synthetic Case'} (Token ${patient.token_number}) called into ${patient.chamber_room || 'Room 104'}. Local waiting display updated.`,
    });
  };

  const handleMarkAttended = (patient: EnrichedQueueItem) => {
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setQueueData((prev) =>
      prev.map((item) =>
        item.session_id === patient.session_id
          ? { ...item, status: 'attended', attended_at: timestamp }
          : item
      )
    );
    if (selectedSession?.session_id === patient.session_id) {
      setSelectedSession((prev) =>
        prev ? { ...prev, status: 'attended', attended_at: timestamp } : null
      );
    }
    setMetrics((prev) => ({
      ...prev,
      intakes_completed: prev.intakes_completed + 1,
    }));
    setToastMessage({
      id: getNextToastId(),
      type: 'success',
      title: 'Intake Completed & Attended (Local)',
      detail: `${patient.patient_name || 'Synthetic Case'} marked as Attended. Structured clinical summary archived locally (no external ABDM M2 health locker push).`,
    });
  };

  const handleDownloadFHIRJSON = (doc: ProcessedDocument) => {
    const fhirBundle = {
      resourceType: 'Bundle',
      id: `bundle-doc-${doc.id}`,
      type: 'document',
      timestamp: new Date().toISOString(),
      entry: [
        {
          resource: {
            resourceType: 'DiagnosticReport',
            id: `dr-${doc.id}`,
            status: 'final',
            code: {
              coding: [
                {
                  system: 'http://loinc.org',
                  code: '11502-2',
                  display: doc.document_type,
                },
              ],
              text: doc.document_type,
            },
            subject: {
              display: doc.patient_name,
              reference: `Patient/${doc.session_id}`,
            },
            effectiveDateTime: new Date().toISOString(),
            conclusion: doc.summary,
          },
        },
        ...doc.extracted_entities.map((entity, idx) => ({
          resource: {
            resourceType:
              entity.category === 'medication' || entity.category === 'ayush'
                ? 'MedicationStatement'
                : 'Observation',
            id: `entity-${doc.id}-${idx}`,
            status: 'recorded',
            code: {
              text: entity.name,
              coding: entity.code ? [{ code: entity.code }] : [],
            },
            note: [{ text: `OCR Confidence: ${entity.confidence}%` }],
          },
        })),
      ],
    };

    const jsonBlob = new Blob([JSON.stringify(fhirBundle, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(jsonBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `FHIR-Bundle-${(doc.patient_name || 'Synthetic').replace(/\s+/g, '_')}-${doc.id}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setToastMessage({
      id: getNextToastId(),
      type: 'success',
      title: 'FHIR JSON Downloaded (Local preview)',
      detail: `Locally generated FHIR R4-shaped bundle downloaded for ${doc.patient_name}. Not externally validated or pushed to EHR.`,
    });
  };

  const handleToggleIntegration = (integrationId: string) => {
    const target = integrationsData.find((i) => i.id === integrationId);
    if (!target) return;
    const nextStatus = target.status === 'operational' ? 'paused' : 'operational';

    setIntegrationsData((prev) =>
      prev.map((item) => (item.id === integrationId ? { ...item, status: nextStatus } : item))
    );

    setToastMessage({
      id: `toast-${integrationId}-${nextStatus}`,
      type: nextStatus === 'operational' ? 'success' : 'warning',
      title: `${target.title} Updated`,
      detail: `Local demo state changed to ${nextStatus.toUpperCase()}. No external traffic was sent.`,
    });
  };

  const handlePingIntegration = async (integrationId: string) => {
    setPingingIntegrationId(integrationId);
    const start = performance.now();
    const res = await safeFetchJson<{ status?: string }>('/api/health');
    const isOk = res.ok && res.data?.status === 'ok';
    if (isOk) clearAuthEndpointOffline();
    const realLatency = Math.max(8, Math.round(performance.now() - start));
    if (!isMountedRef.current) return;

    setIntegrationsData((prev) =>
      prev.map((item) =>
        item.id === integrationId
          ? { ...item, status: isOk ? 'operational' : 'degraded' }
          : item
      )
    );
    setPingingIntegrationId(null);

    const target = integrationsData.find((i) => i.id === integrationId);
    setToastMessage({
      id: getNextToastId(),
      type: isOk ? 'success' : 'warning',
      title: isOk ? 'Local boundary check successful' : 'Local backend unavailable (Static Demo)',
      detail: `${target?.title || 'Local flow'} checked the backend: ${
        isOk ? 'HTTP 200 OK' : 'Offline / Paused'
      } (${realLatency}ms). No external provider was contacted.`,
    });
  };

  const handleSaveClinicalNote = (profileName: string) => {
    if (!newClinicalNote.trim()) return;
    const noteContent = newClinicalNote.trim();

    setProfilesData((prev) =>
      prev.map((p) => {
        if (p.id === selectedProfileId) {
          const newVisit = {
            date: new Date().toISOString().split('T')[0],
            department: 'Kayachikitsa OPD',
            doctor: 'Dr. Ananya Shah',
            diagnosis: 'Clinical Addendum',
            rx_summary: noteContent,
            follow_up: 'Next scheduled review or SOS',
          };
          return {
            ...p,
            visit_history: [newVisit, ...p.visit_history],
            soap_ayush_notes: {
              ...p.soap_ayush_notes,
              plan: `${p.soap_ayush_notes.plan}\n\n[Addendum ${new Date().toLocaleTimeString()}]: ${noteContent}`,
            },
          };
        }
        return p;
      })
    );

    setToastMessage({
      id: getNextToastId(),
      type: 'success',
      title: 'Clinical Impression Appended',
      detail: `Physician note logged into ${profileName}'s record and SOAP assessment.`,
    });
    setNewClinicalNote('');
  };

  const handleUpdateSoapNotes = (
    profileId: string,
    updatedNotes: HistoricalPatientProfile['soap_ayush_notes']
  ) => {
    setProfilesData((prev) =>
      prev.map((p) => (p.id === profileId ? { ...p, soap_ayush_notes: updatedNotes } : p))
    );
    setToastMessage({
      id: getNextToastId(),
      type: 'success',
      title: 'SOAP & AYUSH Notes Updated (Local)',
      detail: 'Structured clinical note edits saved to local clinician session state.',
    });
  };

  const fetchResourceStatus = useCallback(async () => {
    setIsLoadingResources(true);
    const applyOfflineResources = () => {
      if (!isMountedRef.current) return;
      setIsStaticDemo(true);
      setResourceStatus({
        resus_bays: [
          {
            bay_id: 'RESUS-BAY-01',
            is_occupied: true,
            assigned_session_id: '00000000-0000-0000-0000-000000000001',
          },
          { bay_id: 'RESUS-BAY-02', is_occupied: false, assigned_session_id: null },
          { bay_id: 'RESUS-BAY-03', is_occupied: false, assigned_session_id: null },
          { bay_id: 'RESUS-BAY-04', is_occupied: false, assigned_session_id: null },
        ],
        isolation_rooms: [
          {
            room_id: 'ISO-ROOM-01',
            is_occupied: false,
            precaution: 'AIRBORNE_CONTACT',
            assigned_session_id: null,
          },
          {
            room_id: 'ISO-ROOM-02',
            is_occupied: false,
            precaution: 'AIRBORNE_CONTACT',
            assigned_session_id: null,
          },
        ],
        active_porters: [
          {
            ticket_id: 'PORTER-1042',
            session_id: '00000000-0000-0000-0000-000000000001',
            status: 'DISPATCHED',
            created_at: new Date().toISOString(),
          },
        ],
        total_resus_occupied: 1,
        total_isolation_occupied: 0,
        total_active_porters: 1,
      });
    };

    try {
      const res = await getResourcesStatusApiResourcesStatusGet();
      if (hasJsonData(res) && isMountedRef.current) {
        setResourceStatus(res.data);
      } else {
        applyOfflineResources();
      }
    } catch {
      applyOfflineResources();
    } finally {
      if (isMountedRef.current) {
        setIsLoadingResources(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchResourceStatus();
  }, [fetchResourceStatus]);

  const handleVerifyRxSafety = async () => {
    setIsVerifyingSafety(true);
    setOverrideError(null);
    const applyOfflineRxReport = () => {
      if (!isMountedRef.current) return;
      setRxSafetyReport({
        session_id: activeSelectedProfile.id,
        is_safe: false,
        severity: 'EVALUATION_UNAVAILABLE',
        alerts: [
          {
            rule_id: 'RULE-OFFLINE-001',
            severity: 'CAUTION',
            title: 'CDS Service Unavailable Offline',
            clinical_detail:
              'CDS service unavailable offline. Automated interaction check could not run; manual clinician verification required.',
            offending_agents: [],
          },
        ],
        requires_override: true,
        evaluated_at: new Date().toISOString(),
        message: 'CDS service unavailable offline. Manual clinical verification required.',
      });
    };

    try {
      const sessId =
        activeSelectedProfile.id && isUUID(activeSelectedProfile.id)
          ? activeSelectedProfile.id
          : CANONICAL_DEMO_SESSION_ID;
      const meds = [
        'Tab. Amlodipine 5mg OD',
        'Tab. Metformin 500mg BD',
        'Ayush formulation Sudarshan Vati 2 tabs BD',
      ];
      const res = await verifyRxSafetyApiClinicianVerifyRxSafetyPost({
        body: {
          session_id: sessId,
          prescribed_medications: meds,
          existing_medications: ['Tab. Atenolol 50mg OD', 'Cap. Omeprazole 20mg'],
          allergies: ['Penicillin', 'Sulfa'],
          symptoms_text: activeSelectedProfile.chief_complaint_breakdown.primary,
        },
      });
      if (hasJsonData(res) && isMountedRef.current) {
        setRxSafetyReport(res.data);
      } else {
        applyOfflineRxReport();
      }
    } catch {
      applyOfflineRxReport();
    } finally {
      if (isMountedRef.current) {
        setIsVerifyingSafety(false);
      }
    }
  };

  const handleVerifyAuditChain = useCallback(async (sessionIdToVerify?: string) => {
    setIsVerifyingChain(true);
    const targetSessionId =
      sessionIdToVerify && isUUID(sessionIdToVerify)
        ? sessionIdToVerify
        : activeSelectedProfile.id && isUUID(activeSelectedProfile.id)
        ? activeSelectedProfile.id
        : CANONICAL_DEMO_SESSION_ID;
    const applyOfflineAudit = () => {
      if (!isMountedRef.current) return;
      setAuditChainVerification({
        session_id: targetSessionId,
        is_valid: false,
        checked_events: 0,
        genesis_hash: 'Unavailable (Offline)',
        head_hash: 'Unavailable (Offline)',
        broken_at_seq: null,
        message: 'Audit chain verification service offline; integrity check unavailable.',
      });
    };
    try {
      const res = await verifyChainApiAuditVerifyChainSessionIdGet({
        path: { session_id: targetSessionId },
      });
      if (hasJsonData(res) && isMountedRef.current) {
        setAuditChainVerification(res.data);
      } else {
        applyOfflineAudit();
      }
    } catch {
      applyOfflineAudit();
    } finally {
      if (isMountedRef.current) {
        setIsVerifyingChain(false);
      }
    }
  }, [activeSelectedProfile.id]);

  useEffect(() => {
    if (activeSelectedProfile.id) {
      void handleVerifyAuditChain(activeSelectedProfile.id);
    }
  }, [activeSelectedProfile.id, handleVerifyAuditChain]);

  const handlePushERx = async () => {
    if (rxSafetyReport?.severity === 'CRITICAL_CONTRAINDICATION' && !clinicianOverrideReason.trim()) {
      setOverrideError(
        'Mandatory: Please provide a clinical override justification before creating the local e-Rx preview with critical contraindication.'
      );
      return;
    }

    setIsPushingERx(true);
    setOverrideError(null);
    const applyOfflineERx = () => {
      if (!isMountedRef.current) return;
      const fallbackToken = `RX-MOCK-${Math.floor(1000 + Math.random() * 9000)}`;
      setErxBadge({
        pharmacy_token: fallbackToken,
        linked_at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
      setToastMessage({
        id: getNextToastId(),
        type: 'warning',
        title: 'Local e-Prescription preview (Offline fallback)',
        detail: `Backend unavailable. Mock token ${fallbackToken} created in offline fallback mode. No external pharmacy was contacted.`,
      });
    };

    try {
      const sessId =
        activeSelectedProfile.id && isUUID(activeSelectedProfile.id)
          ? activeSelectedProfile.id
          : CANONICAL_DEMO_SESSION_ID;
      const abha = activeSelectedProfile.abha_id || 'SYN-ABHA-MOCK';
      const soap = `S: ${activeSelectedProfile.soap_ayush_notes.subjective}\nO: ${activeSelectedProfile.soap_ayush_notes.objective}\nA: ${activeSelectedProfile.soap_ayush_notes.assessment}\nP: ${activeSelectedProfile.soap_ayush_notes.plan}`;
      const meds = [
        'Tab. Amlodipine 5mg OD',
        'Tab. Metformin 500mg BD',
        'Ayush formulation Sudarshan Vati 2 tabs BD',
      ];

      const res = await linkCareContextApiAbdmLinkCareContextPost({
        body: {
          session_id: sessId,
          abha_id: abha,
          soap_note: soap,
          prescribed_medications: meds,
          clinician_override_reason: clinicianOverrideReason.trim() || undefined,
        },
      });

      if (hasJsonData(res) && isMountedRef.current) {
        setErxBadge({
          pharmacy_token: res.data.pharmacy_token,
          linked_at: new Date(res.data.linked_at).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        });
        setToastMessage({
          id: getNextToastId(),
          type: 'info',
          title: 'Local e-Prescription preview created',
          detail: `Local mock token ${res.data.pharmacy_token} created. No ABHA, pharmacy, or external delivery request was made.`,
        });
      } else {
        applyOfflineERx();
      }
    } catch {
      applyOfflineERx();
    } finally {
      if (isMountedRef.current) {
        setIsPushingERx(false);
      }
    }
  };

  // Filtered lists
  const filteredOverviewQueue = useMemo(() => {
    return queueData.filter((item) => {
      if (!overviewSearchQuery.trim()) return true;
      const q = overviewSearchQuery.toLowerCase();
      return (
        (item.patient_name || '').toLowerCase().includes(q) ||
        (item.token_number || '').toLowerCase().includes(q) ||
        (item.chief_complaint || '').toLowerCase().includes(q) ||
        (item.chamber_room || '').toLowerCase().includes(q)
      );
    });
  }, [queueData, overviewSearchQuery]);

  const filteredLiveQueue = useMemo(() => {
    return queueData.filter((item) => {
      const matchSearch =
        intakeSearchQuery.trim() === '' ||
        (item.patient_name || '').toLowerCase().includes(intakeSearchQuery.toLowerCase()) ||
        (item.token_number || '').toLowerCase().includes(intakeSearchQuery.toLowerCase()) ||
        (item.chief_complaint || '').toLowerCase().includes(intakeSearchQuery.toLowerCase()) ||
        (item.department_id || '').toLowerCase().includes(intakeSearchQuery.toLowerCase());

      const matchPriority =
        priorityFilter === 'all' || item.triage_priority === priorityFilter;

      return matchSearch && matchPriority;
    });
  }, [queueData, intakeSearchQuery, priorityFilter]);

  const filteredDocuments = useMemo(() => {
    return documentsData.filter((doc) => {
      return (
        docSearchQuery.trim() === '' ||
        doc.patient_name.toLowerCase().includes(docSearchQuery.toLowerCase()) ||
        doc.document_type.toLowerCase().includes(docSearchQuery.toLowerCase()) ||
        doc.extracted_entities.some((e) =>
          e.name.toLowerCase().includes(docSearchQuery.toLowerCase())
        )
      );
    });
  }, [documentsData, docSearchQuery]);

  const filteredProfiles = useMemo(() => {
    return profilesData.filter((prof) => {
      return (
        profileSearchQuery.trim() === '' ||
        prof.name.toLowerCase().includes(profileSearchQuery.toLowerCase()) ||
        prof.abha_id.toLowerCase().includes(profileSearchQuery.toLowerCase()) ||
        prof.phone.includes(profileSearchQuery)
      );
    });
  }, [profilesData, profileSearchQuery]);

  const waitingCount = useMemo(
    () => queueData.filter((i) => i.status === 'waiting').length,
    [queueData]
  );

  const criticalPatients = useMemo(
    () => queueData.filter((i) => i.triage_priority === 'critical'),
    [queueData]
  );

  const topCriticalPatient = criticalPatients[0] || queueData[0];

  return (
    <div className="min-h-screen w-full bg-zinc-50 text-zinc-900 font-sans flex flex-col">
      {/* Toast Notification Banner */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-5 right-5 z-50 max-w-md bg-white border border-zinc-200 shadow-2xl rounded-2xl p-4 flex items-start gap-3"
        >
          <div
            className={`p-2 rounded-xl shrink-0 border ${
              toastMessage.type === 'success'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : toastMessage.type === 'warning'
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : 'bg-zinc-100 text-zinc-900 border-zinc-200'
            }`}
          >
            {toastMessage.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
            ) : toastMessage.type === 'warning' ? (
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Bell className="w-5 h-5" aria-hidden="true" />
            )}
          </div>
          <div className="flex-1 min-w-0 pr-1">
            <p className="text-sm font-semibold text-zinc-950 leading-snug">
              {toastMessage.title}
            </p>
            <p className="text-xs text-zinc-600 mt-0.5 leading-relaxed">
              {toastMessage.detail}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center text-zinc-400 hover:text-zinc-700 p-1.5 rounded-xl hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Top Obsidian Clinical Command Bar + White Navigation Tabs */}
      <ClinicianHeaderBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        waitingCount={waitingCount}
        documentsCount={documentsData.length}
        profilesCount={profilesData.length}
        queueTotalCount={queueData.length}
        criticalCount={criticalPatients.length}
        densityMode={densityMode}
        onChangeDensityMode={setDensityMode}
        clinicianLanguage={clinicianLanguage}
        onToggleLanguage={() =>
          setClinicianLanguage((prev) =>
            prev === 'bilingual' ? 'hindi' : prev === 'hindi' ? 'english' : 'bilingual'
          )
        }
        showNotificationPanel={showNotificationPanel}
        onToggleNotificationPanel={() => setShowNotificationPanel((prev) => !prev)}
        onCloseNotificationPanel={() => setShowNotificationPanel(false)}
        onOpenSurgeRadar={() => setShowSurgeRadar(true)}
        onSwitchToKiosk={onSwitchToKiosk}
        onOpenAssistant={onOpenAssistant}
      />

      {/* Main Clinical Workstation Canvas */}
      <div className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-3 space-y-3">
        {/* Facility Occupancy & Porter Telemetry Command Strip */}
        <section
          aria-label="Facility Occupancy and Porter Telemetry"
          className="bg-white border border-zinc-200 rounded-2xl px-4 py-2.5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#09090B] text-white flex items-center justify-center shrink-0">
              <Activity className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-950">
                  Facility Occupancy &amp; Porter Telemetry
                </span>
                <span className="text-[10px] font-mono text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded border border-zinc-200">
                  {isStaticDemo ? 'Static Demo · Local Simulated Telemetry' : '/api/resources/status'}
                </span>
                <span
                  className={`w-2 h-2 rounded-full ${
                    isStaticDemo ? 'bg-amber-500' : 'bg-emerald-500 animate-pulse'
                  }`}
                />
              </div>
              <p className="text-[11px] text-zinc-500">
                Resuscitation Bay, Negative-Pressure Isolation &amp; Porter Dispatch Grid
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Resus Bays */}
            <div className="flex items-center gap-1.5 bg-zinc-50 px-2 py-1 rounded-xl border border-zinc-200">
              <span className="text-[10px] font-semibold uppercase text-zinc-500 px-1">
                Resus:
              </span>
              {(
                resourceStatus?.resus_bays || [
                  { bay_id: 'RESUS-BAY-01', is_occupied: true },
                  { bay_id: 'RESUS-BAY-02', is_occupied: false },
                  { bay_id: 'RESUS-BAY-03', is_occupied: false },
                  { bay_id: 'RESUS-BAY-04', is_occupied: false },
                ]
              ).map((bay) => (
                <span
                  key={bay.bay_id}
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-md tabular-nums ${
                    bay.is_occupied
                      ? 'bg-rose-600 text-white'
                      : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  }`}
                  title={`${bay.bay_id}: ${bay.is_occupied ? 'Occupied' : 'Available'}`}
                >
                  {bay.bay_id.replace('RESUS-BAY-', 'B')}
                  {bay.is_occupied ? ' · Busy' : ' ✓'}
                </span>
              ))}
            </div>

            {/* Isolation Rooms */}
            <div className="flex items-center gap-1.5 bg-zinc-50 px-2 py-1 rounded-xl border border-zinc-200">
              <span className="text-[10px] font-semibold uppercase text-zinc-500 px-1">
                Iso:
              </span>
              {(
                resourceStatus?.isolation_rooms || [
                  { room_id: 'ISO-ROOM-01', is_occupied: false },
                  { room_id: 'ISO-ROOM-02', is_occupied: false },
                ]
              ).map((room) => (
                <span
                  key={room.room_id}
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-md tabular-nums ${
                    room.is_occupied
                      ? 'bg-amber-600 text-white'
                      : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  }`}
                  title={`${room.room_id}: ${room.is_occupied ? 'Occupied' : 'Available'}`}
                >
                  {room.room_id.replace('ISO-ROOM-', 'I')}
                  {room.is_occupied ? ' · Active' : ' ✓'}
                </span>
              ))}
            </div>

            {/* Porters */}
            <div className="bg-zinc-50 px-2.5 py-1 rounded-xl border border-zinc-200 flex items-center gap-1.5 text-xs">
              <span className="text-[10px] font-semibold uppercase text-zinc-500">Porters:</span>
              <span className="font-mono text-xs font-semibold text-zinc-950 tabular-nums">
                {resourceStatus?.total_active_porters ?? 1} Active
              </span>
            </div>

            {/* Refresh */}
            <button
              type="button"
              onClick={fetchResourceStatus}
              disabled={isLoadingResources}
              className="min-h-[34px] px-3 py-1 bg-[#09090B] hover:bg-zinc-800 text-white rounded-xl text-xs font-medium transition-colors inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
              title="Refresh Live Occupancy Status"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoadingResources ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </section>

        {/* Triage Red-Flag Alert Banner */}
        {criticalPatients.length > 0 && topCriticalPatient && (
          <section
            aria-label="Critical Triage Alert"
            className="bg-rose-50 border border-rose-200 border-l-4 border-l-rose-600 rounded-2xl px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
          >
            <div className="flex items-start sm:items-center gap-3">
              <div className="bg-rose-100 border border-rose-200 p-2 rounded-xl shrink-0 text-rose-700">
                <AlertTriangle className="w-4 h-4 animate-pulse" aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-bold tracking-wider uppercase bg-rose-600 text-white px-2 py-0.5 rounded">
                    Triage Red-Flag Veto
                  </span>
                  <span className="text-xs font-semibold text-rose-950 tabular-nums">
                    Priority review needed · {criticalPatients.length} critical patient waiting
                  </span>
                </div>
                <p className="text-xs text-rose-900 mt-0.5">
                  Intake record{' '}
                  <strong className="font-semibold">
                    {topCriticalPatient.patient_name || 'SYN-0204'}
                  </strong>{' '}
                  (Token #{topCriticalPatient.token_number || 'A-204'}) reported{' '}
                  <span className="underline decoration-rose-400 font-medium">
                    {topCriticalPatient.chief_complaint || 'chest tightness with acute breathlessness'}
                  </span>{' '}
                  during kiosk intake.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                void handleSelectPatient(topCriticalPatient);
                setActiveTab('overview');
              }}
              className="bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-semibold shadow-xs inline-flex items-center justify-center gap-1.5 transition-colors shrink-0 cursor-pointer"
            >
              <span>Review now</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </section>
        )}

        {/* 4 Metric KPI Cards */}
        <section aria-label="Shift Clinical Metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white px-3.5 py-2.5 rounded-2xl border border-zinc-200 border-l-4 border-l-sky-500 shadow-xs flex flex-col justify-between hover:border-zinc-300 transition-colors">
            <p className="text-[10px] font-semibold text-zinc-500 mb-1 uppercase tracking-wider">
              Intakes Completed
            </p>
            <div className="flex items-end justify-between gap-2">
              <p className="text-xl font-semibold text-zinc-950 tabular-nums">
                {metrics.intakes_completed}
              </p>
              <span className="text-[10px] font-medium text-sky-700 bg-sky-50 px-2 py-0.5 rounded-lg border border-sky-200 tabular-nums">
                +18% vs yesterday
              </span>
            </div>
          </div>

          <div className="bg-white px-3.5 py-2.5 rounded-2xl border border-zinc-200 border-l-4 border-l-emerald-500 shadow-xs flex flex-col justify-between hover:border-zinc-300 transition-colors">
            <p className="text-[10px] font-semibold text-zinc-500 mb-1 uppercase tracking-wider">
              Avg. Intake Time
            </p>
            <div className="flex items-end justify-between gap-2">
              <p className="text-xl font-semibold text-zinc-950 tabular-nums">
                {metrics.avg_intake_time}{' '}
                <span className="text-xs font-normal text-zinc-500">m:s</span>
              </p>
              <span className="text-[10px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200 tabular-nums">
                -1m 15s under target
              </span>
            </div>
          </div>

          <div className="bg-white px-3.5 py-2.5 rounded-2xl border border-zinc-200 border-l-4 border-l-indigo-500 shadow-xs flex flex-col justify-between hover:border-zinc-300 transition-colors">
            <p className="text-[10px] font-semibold text-zinc-500 mb-1 uppercase tracking-wider">
              Documents Processed
            </p>
            <div className="flex items-end justify-between gap-2">
              <p className="text-xl font-semibold text-zinc-950 tabular-nums">
                {metrics.documents_processed}{' '}
                <span className="text-xs font-normal text-zinc-500">scans</span>
              </p>
              <span className="text-[10px] font-medium text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-200 tabular-nums">
                98.4% OCR conf.
              </span>
            </div>
          </div>

          <div className="bg-white px-3.5 py-2.5 rounded-2xl border border-zinc-200 border-l-4 border-l-rose-500 shadow-xs flex flex-col justify-between hover:border-zinc-300 transition-colors">
            <p className="text-[10px] font-semibold text-zinc-500 mb-1 uppercase tracking-wider">
              Red Flags Caught
            </p>
            <div className="flex items-end justify-between gap-2">
              <p className="text-xl font-semibold text-zinc-950 tabular-nums">
                {String(metrics.red_flags_caught).padStart(2, '0')}
              </p>
              <span className="text-[10px] font-medium text-amber-800 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200 tabular-nums">
                100% protocol routed
              </span>
            </div>
          </div>
        </section>

        {/* Active Tab Panels */}
        <div role="tabpanel" aria-labelledby={`clinician-tab-${activeTab}`}>
          {activeTab === 'overview' && (
            <ClinicianOverviewTab
              filteredQueue={filteredOverviewQueue}
              selectedSession={selectedSession}
              overviewSearchQuery={overviewSearchQuery}
              onSearchChange={setOverviewSearchQuery}
              densityMode={densityMode}
              pagingSessionId={pagingSessionId}
              acknowledgedVetoIds={acknowledgedVetoIds}
              onAcknowledgeVeto={handleAcknowledgeVeto}
              onSelectPatient={(item) => {
                void handleSelectPatient(item);
              }}
              onManageQueue={() => setActiveTab('live_intake')}
              onPagePatientWhatsApp={(item) => {
                void handlePagePatientWhatsApp(item);
              }}
              onCallIntoRoom={handleCallIntoRoom}
              onMarkAttended={handleMarkAttended}
            />
          )}

          {activeTab === 'live_intake' && (
            <ClinicianQueueTableTab
              queueData={queueData}
              filteredLiveQueue={filteredLiveQueue}
              selectedSession={selectedSession}
              intakeSearchQuery={intakeSearchQuery}
              onSearchChange={setIntakeSearchQuery}
              priorityFilter={priorityFilter}
              onPriorityFilterChange={setPriorityFilter}
              pagingSessionId={pagingSessionId}
              onSelectAndInspect={(item) => {
                void handleSelectPatient(item);
                setActiveTab('overview');
              }}
              onPagePatientWhatsApp={(item) => {
                void handlePagePatientWhatsApp(item);
              }}
              onCallIntoRoom={handleCallIntoRoom}
              onMarkAttended={handleMarkAttended}
            />
          )}

          {activeTab === 'documents' && (
            <ClinicianDocumentsTab
              filteredDocuments={filteredDocuments}
              docSearchQuery={docSearchQuery}
              onSearchChange={setDocSearchQuery}
              activePreviewDoc={activePreviewDoc}
              onSelectPreviewDoc={setActivePreviewDoc}
              onDownloadFHIRJSON={handleDownloadFHIRJSON}
            />
          )}

          {activeTab === 'patient_profiles' && (
            <ClinicianProfilesTab
              filteredProfiles={filteredProfiles}
              activeSelectedProfile={activeSelectedProfile}
              profileSearchQuery={profileSearchQuery}
              onSearchChange={setProfileSearchQuery}
              onSelectProfile={setSelectedProfileId}
              newClinicalNote={newClinicalNote}
              onNewClinicalNoteChange={setNewClinicalNote}
              onSaveClinicalNote={handleSaveClinicalNote}
              onUpdateSoapNotes={handleUpdateSoapNotes}
              auditChainVerification={auditChainVerification}
              isVerifyingChain={isVerifyingChain}
              onVerifyAuditChain={(id) => {
                void handleVerifyAuditChain(id);
              }}
              rxSafetyReport={rxSafetyReport}
              isVerifyingSafety={isVerifyingSafety}
              onVerifyRxSafety={() => {
                void handleVerifyRxSafety();
              }}
              clinicianOverrideReason={clinicianOverrideReason}
              onOverrideReasonChange={(reason) => {
                setClinicianOverrideReason(reason);
                setOverrideError(null);
              }}
              overrideError={overrideError}
              isPushingERx={isPushingERx}
              onPushERx={() => {
                void handlePushERx();
              }}
              erxBadge={erxBadge}
            />
          )}

          {activeTab === 'integrations' && (
            <ClinicianIntegrationsTab
              integrationsData={integrationsData}
              pingingIntegrationId={pingingIntegrationId}
              onToggleIntegration={handleToggleIntegration}
              onPingIntegration={(id) => {
                void handlePingIntegration(id);
              }}
            />
          )}

          {activeTab === 'care_navigator' && (
            <CareNavigatorWorkspace
              selectedSessionId={selectedSession?.session_id}
              densityMode={densityMode}
              onShowToast={(n) =>
                setToastMessage({
                  id: `toast-${Date.now()}`,
                  type: n.type,
                  title: n.title,
                  detail: n.detail,
                })
              }
            />
          )}
        </div>
      </div>

      {/* Surge & Outbreak Intelligence Command Radar Modal */}
      <SurgeRadarModal
        isOpen={showSurgeRadar}
        onClose={() => setShowSurgeRadar(false)}
      />
    </div>
  );
}

export default ClinicianQueueView;
