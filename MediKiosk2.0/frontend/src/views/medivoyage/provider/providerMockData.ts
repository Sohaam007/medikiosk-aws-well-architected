export interface HospitalInfo {
  id: string;
  name: string;
  city: string;
  country: string;
  accreditations: string[];
  department: string;
  coordinatorName: string;
  coordinatorEmail: string;
}

export const PROVIDER_HOSPITALS: HospitalInfo[] = [
  {
    id: 'apollo-delhi',
    name: 'Apollo Hospitals, Indraprastha',
    city: 'New Delhi',
    country: 'India',
    accreditations: ['JCI Accredited', 'NABH Certified', 'NABL Labs'],
    department: 'International Patient Services & Cardiac Sciences',
    coordinatorName: 'Priya Sharma, Lead Clinical Coordinator',
    coordinatorEmail: 'coordinator.delhi@apollo.demo',
  },
  {
    id: 'fortis-delhi',
    name: 'Fortis Escorts Heart Institute',
    city: 'New Delhi',
    country: 'India',
    accreditations: ['JCI Accredited', 'NABH', 'GreenOT Certified'],
    department: 'Cardio-Thoracic & Vascular Surgery Desk',
    coordinatorName: 'Rajesh Nair, Senior International Liaison',
    coordinatorEmail: 'liaison@fortisescorts.demo',
  },
  {
    id: 'bumrungrad-bangkok',
    name: 'Bumrungrad International Hospital',
    city: 'Bangkok',
    country: 'Thailand',
    accreditations: ['JCI Accredited', 'GHA COVID-19', 'Taqneen AACI'],
    department: 'Global Medical Travel Referral Center',
    coordinatorName: 'Dr. Somchai Prasert, Medical Director Liaison',
    coordinatorEmail: 'referrals@bumrungrad.demo',
  },
];

export type LeadUrgency = 'urgent' | 'high' | 'normal';
export type LeadStatus = 'new_lead' | 'brief_reviewed' | 'quote_drafted' | 'quote_sent' | 'declined';

export interface ProviderLead {
  caseId: string;
  patientOpaqueId: string;
  ageGender: string;
  originCountry: string;
  originCity: string;
  targetTreatment: string;
  urgency: LeadUrgency;
  urgencyReason: string;
  status: LeadStatus;
  receivedAt: string;
  aiBrief: {
    clinicalSummary: string;
    keyMetrics: string[];
    aiFeasibilityScore: number;
    flightReadiness: string;
    contraindicationsChecked: string[];
  };
  consentedRecords: {
    recordId: string;
    title: string;
    type: 'imaging' | 'lab_report' | 'cardiac_cath' | 'ecg' | 'clinical_summary';
    date: string;
    size: string;
  }[];
}

export const INITIAL_PROVIDER_LEADS: ProviderLead[] = [
  {
    caseId: 'CAS-2026-IND-01',
    patientOpaqueId: 'PT-UK-8841',
    ageGender: '54 / M',
    originCountry: 'United Kingdom',
    originCity: 'London',
    targetTreatment: 'Off-Pump CABG (Coronary Artery Bypass)',
    urgency: 'high',
    urgencyReason: 'Triple vessel disease with 85% proximal LAD stenosis; symptomatic on mild exertion.',
    status: 'new_lead',
    receivedAt: '2 hours ago',
    aiBrief: {
      clinicalSummary: '54yo male with stable angina CCS Class III. Coronary angiography confirms severe 3-vessel CAD. Preserved LV function (EF 52%). Non-smoker, managed Type 2 Diabetes (HbA1c 6.9%).',
      keyMetrics: ['LAD: 85% Stenosis', 'LCx: 75% Stenosis', 'RCA: 70% Stenosis', 'LVEF: 52% (Preserved)'],
      aiFeasibilityScore: 94,
      flightReadiness: 'Cleared for long-haul flight with cabin oxygen advisory and DVT prophylaxis.',
      contraindicationsChecked: ['No active pulmonary edema', 'Normal renal panel (eGFR 84)', 'Zero surgical vetoes triggered'],
    },
    consentedRecords: [
      { recordId: 'REC-01', title: 'Coronary Angiogram DICOM & Report', type: 'cardiac_cath', date: '2026-11-04', size: '24.2 MB' },
      { recordId: 'REC-02', title: 'Transthoracic Echocardiogram (Echo)', type: 'imaging', date: '2026-11-02', size: '12.8 MB' },
      { recordId: 'REC-03', title: 'Comprehensive Metabolic & Lipid Panel', type: 'lab_report', date: '2026-11-01', size: '1.4 MB' },
      { recordId: 'REC-04', title: '12-Lead Resting ECG Strip', type: 'ecg', date: '2026-10-30', size: '840 KB' },
    ],
  },
  {
    caseId: 'CAS-2026-IND-02',
    patientOpaqueId: 'PT-US-2049',
    ageGender: '62 / F',
    originCountry: 'United States',
    originCity: 'Seattle, WA',
    targetTreatment: 'Bilateral Robotic Total Knee Arthroplasty',
    urgency: 'normal',
    urgencyReason: 'Severe osteoarthritis Grade IV, bone-on-bone contact; failed conservative therapy.',
    status: 'brief_reviewed',
    receivedAt: '5 hours ago',
    aiBrief: {
      clinicalSummary: '62yo female with severe bilateral gonarthrosis. Bilateral knee weight-bearing X-rays demonstrate severe joint space loss and osteophytes. No prior joint infections.',
      keyMetrics: ['Kellgren-Lawrence: Grade IV', 'Range of Motion: 15°-95°', 'BMI: 27.4 kg/m²'],
      aiFeasibilityScore: 92,
      flightReadiness: 'Fit to fly. Requires wheelchair transfer assistance at transit hubs.',
      contraindicationsChecked: ['No active joint sepsis', 'Normal bone density T-score (-1.2)', 'Clean pre-anesthesia screen'],
    },
    consentedRecords: [
      { recordId: 'REC-05', title: 'Bilateral Knee Weight-Bearing Radiographs', type: 'imaging', date: '2026-10-28', size: '18.1 MB' },
      { recordId: 'REC-06', title: 'CBC, ESR & CRP Inflammation Panel', type: 'lab_report', date: '2026-10-25', size: '1.1 MB' },
    ],
  },
  {
    caseId: 'CAS-2026-IND-03',
    patientOpaqueId: 'PT-CA-5512',
    ageGender: '49 / M',
    originCountry: 'Canada',
    originCity: 'Vancouver, BC',
    targetTreatment: 'Minimally Invasive Aortic Valve Replacement (TAVR)',
    urgency: 'urgent',
    urgencyReason: 'Severe calcific aortic stenosis; peak aortic valve gradient 68 mmHg; recent syncope.',
    status: 'quote_drafted',
    receivedAt: 'Yesterday',
    aiBrief: {
      clinicalSummary: '49yo male with severe bicuspid aortic stenosis. Echo indicates AVA 0.7 cm², mean gradient 46 mmHg. One episode of exertional presyncope 3 weeks ago.',
      keyMetrics: ['AVA: 0.7 cm²', 'Mean Gradient: 46 mmHg', 'Peak Velocity: 4.3 m/s'],
      aiFeasibilityScore: 89,
      flightReadiness: 'Priority medical clearance required; recommended medical escort if commercial travel.',
      contraindicationsChecked: ['CardioVision Veto Check: Elevated risk requiring expedited triage', 'Femoral access suitable'],
    },
    consentedRecords: [
      { recordId: 'REC-07', title: 'Cardiac CT for TAVR Annulus Sizing', type: 'imaging', date: '2026-11-05', size: '48.5 MB' },
      { recordId: 'REC-08', title: 'Transesophageal Echo (TEE) Report', type: 'imaging', date: '2026-11-03', size: '14.2 MB' },
    ],
  },
  {
    caseId: 'CAS-2026-IND-04',
    patientOpaqueId: 'PT-UAE-7731',
    ageGender: '58 / M',
    originCountry: 'United Arab Emirates',
    originCity: 'Dubai',
    targetTreatment: 'Robotic Radical Prostatectomy',
    urgency: 'normal',
    urgencyReason: 'Localized prostate adenocarcinoma Gleason 3+4=7, PSA 7.8 ng/mL, organ-confined.',
    status: 'quote_sent',
    receivedAt: '2 days ago',
    aiBrief: {
      clinicalSummary: '58yo male with biopsy-proven prostate adenocarcinoma Gleason score 7 (Grade Group 2). Multiparametric prostate MRI shows PIRADS-5 lesion confined to peripheral zone.',
      keyMetrics: ['PSA: 7.8 ng/mL', 'Gleason: 3+4=7 (ISUP 2)', 'cT2a N0 M0'],
      aiFeasibilityScore: 96,
      flightReadiness: 'Fully cleared for international flight with standard post-op catheter bag protocol.',
      contraindicationsChecked: ['No pelvic lymphadenopathy on PSMA-PET', 'Renal function normal'],
    },
    consentedRecords: [
      { recordId: 'REC-09', title: 'Multiparametric Prostate MRI 3T', type: 'imaging', date: '2026-10-18', size: '32.0 MB' },
      { recordId: 'REC-10', title: 'Histopathology Biopsy Report', type: 'clinical_summary', date: '2026-10-22', size: '890 KB' },
    ],
  },
];

export interface LineItem {
  id: string;
  category: 'Stay & Nursing' | 'Surgeon & OT' | 'Diagnostics & Labs' | 'Medications & Consumables' | 'Concierge & Logistics';
  description: string;
  amountUSD: number;
  isOptional: boolean;
}

export interface ProviderQuote {
  quoteId: string;
  caseId: string;
  patientOpaqueId: string;
  procedureTitle: string;
  hospitalStayDays: number;
  icuStayDays: number;
  lineItems: LineItem[];
  inclusions: string[];
  exclusions: string[];
  validityDays: number;
  status: 'draft' | 'submitted' | 'accepted' | 'declined';
  notesForPatient: string;
  createdAt: string;
}

export const INITIAL_PROVIDER_QUOTES: ProviderQuote[] = [
  {
    quoteId: 'QUO-2026-APL-01',
    caseId: 'CAS-2026-IND-01',
    patientOpaqueId: 'PT-UK-8841',
    procedureTitle: 'Off-Pump Coronary Artery Bypass Grafting (OPCABG x3)',
    hospitalStayDays: 7,
    icuStayDays: 2,
    lineItems: [
      { id: 'li-1', category: 'Stay & Nursing', description: '7 Days Private Deluxe Room with Attendant Couch', amountUSD: 2400, isOptional: false },
      { id: 'li-2', category: 'Surgeon & OT', description: 'Chief Cardiothoracic Surgeon, Perfusionist & OT Charges', amountUSD: 3600, isOptional: false },
      { id: 'li-3', category: 'Diagnostics & Labs', description: 'Pre-op Coronary Angio Re-eval, Echo & Daily Blood Panels', amountUSD: 850, isOptional: false },
      { id: 'li-4', category: 'Medications & Consumables', description: 'Cardiovascular Consumables, Anticoagulants & Graft Implants', amountUSD: 950, isOptional: false },
      { id: 'li-5', category: 'Concierge & Logistics', description: 'VIP Airport Transfer with Medical Escort + Sim Card & Forex', amountUSD: 200, isOptional: true },
    ],
    inclusions: [
      'Pre-operative clinical evaluation & cardiology consultation',
      'Surgery team, anesthetist & dedicated cardiac ICU nurse (1:1 ratio)',
      'Medications during hospital stay (7 days)',
      '30-day post-discharge medication pack and teleconsultations',
      'Dedicated international patient liaison for FRRO visa extension',
    ],
    exclusions: [
      'Extended ICU stay exceeding 2 allocated days ($450/day)',
      'Treatment of unrelated pre-existing acute comorbidities',
      'International airfares & hotel accommodation for family attendants',
    ],
    validityDays: 30,
    status: 'draft',
    notesForPatient: 'Dr. Seth and the surgical team have reviewed your angiogram. The OPCABG technique avoids the heart-lung bypass machine, resulting in faster recovery and lower stroke risk.',
    createdAt: '2026-11-17',
  },
  {
    quoteId: 'QUO-2026-APL-02',
    caseId: 'CAS-2026-IND-04',
    patientOpaqueId: 'PT-UAE-7731',
    procedureTitle: 'da Vinci Robotic Radical Prostatectomy with Nerve-Sparing',
    hospitalStayDays: 4,
    icuStayDays: 0,
    lineItems: [
      { id: 'li-6', category: 'Stay & Nursing', description: '4 Days Private Single Room', amountUSD: 1600, isOptional: false },
      { id: 'li-7', category: 'Surgeon & OT', description: 'da Vinci Xi Robotic Console Usage & Surgeon Fee', amountUSD: 4200, isOptional: false },
      { id: 'li-8', category: 'Diagnostics & Labs', description: 'Histopathology Margin Verification & Pre-op Labs', amountUSD: 650, isOptional: false },
      { id: 'li-9', category: 'Medications & Consumables', description: 'Robotic Instruments & Post-op Medication Pack', amountUSD: 750, isOptional: false },
    ],
    inclusions: [
      'da Vinci Robotic console fee and single-use EndoWrist instruments',
      'Frozen section pathology margin analysis during surgery',
      'Catheter care kit and 3 months follow-up PSA lab vouchers',
    ],
    exclusions: ['Extended stay beyond 4 days', 'Incidental ICU observation'],
    validityDays: 45,
    status: 'submitted',
    notesForPatient: 'Complete nerve-sparing protocol indicated based on MRI PIRADS-5 localization. High probability of urinary continence and functional preservation.',
    createdAt: '2026-11-16',
  },
];

export interface ProviderAppointment {
  appointmentId: string;
  caseId: string;
  patientOpaqueId: string;
  doctorName: string;
  doctorSpecialty: string;
  procedureTarget: string;
  scheduledTime: string;
  durationMinutes: number;
  meetingUrl: string;
  status: 'scheduled' | 'patient_checked_in' | 'in_progress' | 'completed' | 'rescheduled';
  clinicalObjective: string;
  preReadNotes: string;
}

export const INITIAL_PROVIDER_APPOINTMENTS: ProviderAppointment[] = [
  {
    appointmentId: 'APT-2026-081',
    caseId: 'CAS-2026-IND-01',
    patientOpaqueId: 'PT-UK-8841',
    doctorName: 'Dr. Ashok Seth',
    doctorSpecialty: 'Chairman of Cardiology & Senior Cardiothoracic Director',
    procedureTarget: 'Off-Pump Coronary Artery Bypass (OPCABG x3)',
    scheduledTime: 'Today · 16:30 IST (11:00 GMT)',
    durationMinutes: 30,
    meetingUrl: 'https://telehealth.medivoyage.org/room/cv-uk-8841-conf',
    status: 'patient_checked_in',
    clinicalObjective: 'Angiogram review with patient; explain off-pump technique advantages; clear travel schedule.',
    preReadNotes: 'Patient expressed anxiety regarding post-op flying. Confirm DVT stockings and 14-day local recovery stay before return flight.',
  },
  {
    appointmentId: 'APT-2026-082',
    caseId: 'CAS-2026-IND-02',
    patientOpaqueId: 'PT-US-2049',
    doctorName: 'Dr. Raju Vaishya',
    doctorSpecialty: 'Senior Consultant Joint Replacement & Orthopedic Surgeon',
    procedureTarget: 'Bilateral Robotic Total Knee Replacement',
    scheduledTime: 'Tomorrow · 14:00 IST (08:30 GMT)',
    durationMinutes: 25,
    meetingUrl: 'https://telehealth.medivoyage.org/room/ortho-us-2049-conf',
    status: 'scheduled',
    clinicalObjective: 'Evaluate bilateral vs. staged replacement; discuss robotic alignment benefits.',
    preReadNotes: 'Review weight-bearing X-rays; patient prefers concurrent bilateral procedure if anesthesia assessment agrees.',
  },
  {
    appointmentId: 'APT-2026-083',
    caseId: 'CAS-2026-IND-03',
    patientOpaqueId: 'PT-CA-5512',
    doctorName: 'Dr. Z. S. Meharwal',
    doctorSpecialty: 'Executive Director of Cardiovascular Surgery',
    procedureTarget: 'Transcatheter Aortic Valve Replacement (TAVR)',
    scheduledTime: '19 Nov 2026 · 17:00 IST (11:30 GMT)',
    durationMinutes: 30,
    meetingUrl: 'https://telehealth.medivoyage.org/room/tavr-ca-5512-conf',
    status: 'scheduled',
    clinicalObjective: 'TAVR annular sizing confirmation; discuss Sapien 3 vs Evolut valve choice.',
    preReadNotes: 'Syncope episode noted; prioritize fast-track travel visa and airport medical reception.',
  },
];

export const PROVIDER_STATS = {
  inboundLeadsCount: 28,
  pendingQuotesCount: 6,
  scheduledConsultationsCount: 14,
  conversionRate: '38.5%',
  avgResponseTimeHours: '3.2 hrs',
  acceptedVolumeUSD: '$218,400',
};
