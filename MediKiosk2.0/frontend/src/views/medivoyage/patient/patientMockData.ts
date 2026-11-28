import type { CaseStatus } from './PatientContext';

export type DocumentType =
  | 'lab_report'
  | 'imaging_scan'
  | 'prescription'
  | 'discharge_summary'
  | 'clinical_note'
  | 'pathology_report'
  | 'genomic_report'
  | 'insurance_document'
  | 'referral'
  | 'other';

export interface StageInfo {
  status: CaseStatus;
  label: string;
  stepNumber: number;
  description: string;
  category: 'intake' | 'evaluation' | 'selection' | 'booking' | 'treatment' | 'recovery';
}

export const CASE_20_STAGES: StageInfo[] = [
  { status: 'draft', label: 'Draft', stepNumber: 1, description: 'Case created, awaiting submission', category: 'intake' },
  { status: 'submitted', label: 'Submitted', stepNumber: 2, description: 'Case submitted for medical review', category: 'intake' },
  { status: 'qualifying', label: 'AI Qualifying', stepNumber: 3, description: 'Clinical record extraction & contraindication check', category: 'evaluation' },
  { status: 'qualified', label: 'Qualified', stepNumber: 4, description: 'Clinically verified for international corridor', category: 'evaluation' },
  { status: 'matching', label: 'Hospital Matching', stepNumber: 5, description: 'Querying JCI/NABH accredited centers', category: 'selection' },
  { status: 'matched', label: 'Matched', stepNumber: 6, description: 'Matched with top surgical departments', category: 'selection' },
  { status: 'quoting', label: 'Requesting Quotes', stepNumber: 7, description: 'Hospitals reviewing records for line-item quotes', category: 'selection' },
  { status: 'quotes_received', label: 'Quotes Received', stepNumber: 8, description: '3 verified hospital quotes ready for comparison', category: 'selection' },
  { status: 'provider_selected', label: 'Hospital Selected', stepNumber: 9, description: 'Preferred hospital and surgeon chosen', category: 'booking' },
  { status: 'booking_pending', label: 'Booking Pending', stepNumber: 10, description: 'Escrow deposit authorization underway', category: 'booking' },
  { status: 'booked', label: 'Confirmed & Booked', stepNumber: 11, description: 'Escrow funded, admission date locked', category: 'booking' },
  { status: 'consultation_scheduled', label: 'Consult Scheduled', stepNumber: 12, description: 'Pre-travel teleconsultation booked', category: 'treatment' },
  { status: 'consultation_completed', label: 'Consult Completed', stepNumber: 13, description: 'Surgical plan finalized and flight cleared', category: 'treatment' },
  { status: 'travel_planning', label: 'Travel Planning', stepNumber: 14, description: 'Medical visa issued & flight concierge active', category: 'treatment' },
  { status: 'in_treatment', label: 'In Treatment', stepNumber: 15, description: 'Hospital admission & procedure underway', category: 'treatment' },
  { status: 'discharged', label: 'Discharged', stepNumber: 16, description: 'Successful discharge from hospital', category: 'recovery' },
  { status: 'aftercare', label: 'Active Aftercare', stepNumber: 17, description: 'Medication adherence & remote monitoring', category: 'recovery' },
  { status: 'completed', label: 'Case Completed', stepNumber: 18, description: 'Full clinical resolution & case closure', category: 'recovery' },
  { status: 'cancelled', label: 'Cancelled', stepNumber: 19, description: 'Case cancelled by patient or clinical veto', category: 'recovery' },
  { status: 'on_hold', label: 'On Hold', stepNumber: 20, description: 'Awaiting additional diagnostic clarity', category: 'recovery' },
];

export interface PatientProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  dob: string;
  gender: string;
  bloodGroup: string;
  country: string;
  city: string;
  passportNumber: string;
  passportExpiry: string;
  visaStatus: string;
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
  };
  dietaryRequirements: string[];
  accessibilityNeeds: string[];
  allergies: string[];
}

export const INITIAL_PATIENT_PROFILE: PatientProfile = {
  id: 'PAT-2026-UK-8841',
  name: 'Johnathan Vance',
  email: 'j.vance.demo@medivoyage.org',
  phone: '+44 7911 123456',
  dob: '1972-04-14',
  gender: 'Male',
  bloodGroup: 'A+',
  country: 'United Kingdom',
  city: 'London',
  passportNumber: 'GB99283710',
  passportExpiry: '2031-08-20',
  visaStatus: 'e-Medical Visa Approved (India M-Visa #IND-2026-8812)',
  emergencyContact: {
    name: 'Sarah Vance',
    relationship: 'Spouse',
    phone: '+44 7911 654321',
  },
  dietaryRequirements: ['Low Sodium', 'Diabetic Friendly (Type 2 Managed)'],
  accessibilityNeeds: ['Airport Wheelchair Assistance', 'Ground Floor / Elevator Room'],
  allergies: ['Penicillin (Mild Rash)', 'Shellfish'],
};

export interface VaultDocument {
  id: string;
  title: string;
  type: DocumentType;
  fileName: string;
  fileSizeBytes: number;
  uploadedAt: string;
  sha256Hash: string;
  consentSharing: {
    allowHospitals: boolean;
    allowAiQualification: boolean;
    allowTeleconsult: boolean;
    expiresAt: string;
    revoked: boolean;
  };
  summary: string;
  tags: string[];
}

export const INITIAL_VAULT_DOCUMENTS: VaultDocument[] = [
  {
    id: 'DOC-2026-001',
    title: '128-Slice Cardiac CT Angiogram & Calcium Score',
    type: 'imaging_scan' as DocumentType,
    fileName: 'Cardiac_CT_Angio_Scan_DICOM.zip',
    fileSizeBytes: 48234496, // ~46 MB
    uploadedAt: '2026-11-12T10:14:00Z',
    sha256Hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    consentSharing: {
      allowHospitals: true,
      allowAiQualification: true,
      allowTeleconsult: true,
      expiresAt: '2027-11-12T10:14:00Z',
      revoked: false,
    },
    summary: 'Severe 85% stenosis in proximal Left Anterior Descending (LAD) artery. Agatston calcium score: 412 (high risk). Biventricular systolic function preserved.',
    tags: ['Cardiology', 'CT Scan', 'LAD Stenosis', 'Coronary'],
  },
  {
    id: 'DOC-2026-002',
    title: 'Transthoracic Echocardiogram (TTE) Doppler Report',
    type: 'imaging_scan' as DocumentType,
    fileName: 'Echocardiogram_TTE_Doppler_Report.pdf',
    fileSizeBytes: 3145728, // ~3 MB
    uploadedAt: '2026-11-12T10:22:00Z',
    sha256Hash: '7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069',
    consentSharing: {
      allowHospitals: true,
      allowAiQualification: true,
      allowTeleconsult: true,
      expiresAt: '2027-11-12T10:22:00Z',
      revoked: false,
    },
    summary: 'Left ventricular ejection fraction (LVEF) 52%. Mild concentric LVH. Normal valvular flow without hemodynamically significant regurgitation.',
    tags: ['Echocardiogram', 'LVEF 52%', 'Cardiology'],
  },
  {
    id: 'DOC-2026-003',
    title: 'Comprehensive Metabolic Panel & Lipid Profile',
    type: 'lab_report' as DocumentType,
    fileName: 'NHS_Metabolic_Lipid_Panel_Nov2026.pdf',
    fileSizeBytes: 1258291, // ~1.2 MB
    uploadedAt: '2026-11-14T08:45:00Z',
    sha256Hash: 'a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3',
    consentSharing: {
      allowHospitals: true,
      allowAiQualification: true,
      allowTeleconsult: true,
      expiresAt: '2027-11-14T08:45:00Z',
      revoked: false,
    },
    summary: 'HbA1c 6.8%, Total Cholesterol 232 mg/dL, LDL-C 148 mg/dL, Triglycerides 190 mg/dL, Creatinine 0.98 mg/dL (eGFR > 90 mL/min). Normal liver transaminases.',
    tags: ['Lab Panel', 'Lipid Profile', 'HbA1c', 'Biochemistry'],
  },
  {
    id: 'DOC-2026-004',
    title: 'Current Cardiovascular Prescription Regimen',
    type: 'prescription' as DocumentType,
    fileName: 'Current_Prescriptions_Signed_Cardio.pdf',
    fileSizeBytes: 838860, // ~800 KB
    uploadedAt: '2026-11-14T09:00:00Z',
    sha256Hash: '2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae',
    consentSharing: {
      allowHospitals: true,
      allowAiQualification: true,
      allowTeleconsult: true,
      expiresAt: '2027-11-14T09:00:00Z',
      revoked: false,
    },
    summary: 'Atorvastatin 40mg OD, Aspirin 75mg OD, Metoprolol Tartrate 25mg BD, Metformin 500mg BD with meals. No dual antiplatelet therapy active.',
    tags: ['Prescription', 'Statins', 'Beta Blocker', 'Aspirin'],
  },
  {
    id: 'DOC-2026-005',
    title: 'NHS Consultant Cardiologist Referral Letter',
    type: 'discharge_summary' as DocumentType,
    fileName: 'Cardiology_Consultant_Referral_London.pdf',
    fileSizeBytes: 1048576, // 1 MB
    uploadedAt: '2026-11-15T14:10:00Z',
    sha256Hash: '0b642b42c3b3c3b3c3b3c3b3c3b3c3b3c3b3c3b3c3b3c3b3c3b3c3b3c3b3c3b3',
    consentSharing: {
      allowHospitals: true,
      allowAiQualification: true,
      allowTeleconsult: true,
      expiresAt: '2027-11-15T14:10:00Z',
      revoked: false,
    },
    summary: 'Patient presents with CCS Class II angina on exertion. Evaluated for surgical revascularization (Minimally Invasive Direct Coronary Artery Bypass - MIDCAB) or drug-eluting stent. High patient preference for minimally invasive surgical corridor.',
    tags: ['Consultant Letter', 'NHS Referral', 'MIDCAB Candidate'],
  },
];

export interface HospitalQuoteItem {
  id: string;
  hospitalName: string;
  hospitalSlug: string;
  country: string;
  flag: string;
  city: string;
  accreditations: string[];
  doctorName: string;
  doctorCredentials: string;
  doctorExperienceYears: number;
  doctorSurgeryCount: number;
  doctorImage: string;
  totalCostUsd: number;
  benchmarkUsCostUsd: number;
  hospitalStayDays: number;
  icuStayDays: number;
  procedureDurationHours: number;
  inclusions: string[];
  exclusions: string[];
  coordinatorName: string;
  coordinatorResponseMinutes: number;
  validUntil: string;
  rating: number;
  reviewCount: number;
  notes: string;
}

export const INITIAL_HOSPITAL_QUOTES: HospitalQuoteItem[] = [
  {
    id: 'QUO-2026-APOLLO',
    hospitalName: 'Apollo Hospitals Greams Road',
    hospitalSlug: 'apollo-chennai',
    country: 'India',
    flag: '🇮🇳',
    city: 'Chennai',
    accreditations: ['JCI Accredited', 'NABH Certified', 'AHA Center of Excellence'],
    doctorName: 'Dr. Rajesh Sharma',
    doctorCredentials: 'MBBS, MS, MCh (Cardiothoracic), Fellow Royal College of Surgeons',
    doctorExperienceYears: 22,
    doctorSurgeryCount: 4200,
    doctorImage: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=400&q=80',
    totalCostUsd: 7200,
    benchmarkUsCostUsd: 125000,
    hospitalStayDays: 6,
    icuStayDays: 2,
    procedureDurationHours: 3.5,
    inclusions: [
      'Minimally Invasive CABG (MIDCAB) procedure fee',
      'Operating theater & surgical consumables',
      'Surgeon, Anesthetist & Perfusionist professional fees',
      '2 Nights Dedicated Cardiac ICU Stay',
      '4 Nights Private Deluxe Inpatient Room',
      'Pre-op diagnostics (Echo, Blood Work, X-Ray)',
      'Pre-travel Teleconsultation with Dr. Rajesh Sharma',
      'VIP Airport Pickup & Return Ambulance/Cab',
      'Dedicated English/Multilingual International Desk Concierge',
      '30-day Post-discharge recovery medication starter kit',
    ],
    exclusions: [
      'International round-trip flights',
      'Attendant/Companion hotel stay outside hospital',
      'Complications requiring extended ICU beyond 3 days',
      'Elective personal room phone and laundry services',
    ],
    coordinatorName: 'Elena Rostova (International Desk Head)',
    coordinatorResponseMinutes: 12,
    validUntil: '2026-12-15',
    rating: 4.95,
    reviewCount: 382,
    notes: 'Hospital provides free visa invitation letter within 4 hours. Dedicated international lounge with private prayer room and currency exchange on-site.',
  },
  {
    id: 'QUO-2026-BUMRUNGRAD',
    hospitalName: 'Bumrungrad International Hospital',
    hospitalSlug: 'bumrungrad-bangkok',
    country: 'Thailand',
    flag: '🇹🇭',
    city: 'Bangkok',
    accreditations: ['JCI Accredited', 'GHA COVID-Ready', 'AACI Exemplary'],
    doctorName: 'Dr. Somchai Prasert',
    doctorCredentials: 'MD, Thai Board of Thoracic Surgery, US Fellowship Cleveland Clinic',
    doctorExperienceYears: 24,
    doctorSurgeryCount: 3900,
    doctorImage: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=400&q=80',
    totalCostUsd: 9800,
    benchmarkUsCostUsd: 125000,
    hospitalStayDays: 7,
    icuStayDays: 2,
    procedureDurationHours: 3.5,
    inclusions: [
      'Off-pump coronary artery bypass graft (OPCAB)',
      'Surgical team and anesthesia package',
      '2 Nights Intensive Cardiac Care Unit',
      '5 Nights Single Executive Room with city view',
      'Pre-admission cardiac assessment panel',
      'Pre-travel 45-min Zoom consultation with Dr. Prasert',
      'Suvarnabhumi Airport Limousine Transfer',
      'Dedicated British Embassy & NHS coordination liaison',
      'In-hospital physical rehabilitation & breathing therapy',
    ],
    exclusions: [
      'International airfare',
      'Any extra coronary grafts if anatomy requires unexpected 3rd vessel',
      'Companion meals',
    ],
    coordinatorName: 'Aroon Wanavit (Senior Care Liaison)',
    coordinatorResponseMinutes: 20,
    validUntil: '2026-12-10',
    rating: 4.92,
    reviewCount: 420,
    notes: 'World-renowned medical hub with on-site 5-star hospitality, Michelin-reviewed catering options, and seamless medical visa facilitation.',
  },
  {
    id: 'QUO-2026-MEMORIAL',
    hospitalName: 'Memorial Şişli Hospital',
    hospitalSlug: 'memorial-istanbul',
    country: 'Turkey',
    flag: '🇹🇷',
    city: 'Istanbul',
    accreditations: ['JCI Accredited', 'TÜV ISO 9001', 'European Health Quality'],
    doctorName: 'Dr. Emre Demir',
    doctorCredentials: 'MD, Professor of Cardiovascular Surgery, European Board of C-T Surgery',
    doctorExperienceYears: 20,
    doctorSurgeryCount: 3500,
    doctorImage: 'https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&w=400&q=80',
    totalCostUsd: 8400,
    benchmarkUsCostUsd: 125000,
    hospitalStayDays: 6,
    icuStayDays: 2,
    procedureDurationHours: 4.0,
    inclusions: [
      'Minimally invasive bypass surgery revascularization',
      'Robotic assisted instruments & graft sets',
      '2 Nights Cardiac Surgical ICU',
      '4 Nights Private Standard Room with Bosphorus view',
      'Comprehensive pre-operative cardiovascular workup',
      'Telehealth pre-op consult with lead surgeon',
      'Istanbul Airport VIP Transfer both ways',
      '24/7 Personal Patient Host in Istanbul',
      'Complimentary 3-day recovery stay for companion at partner hotel',
    ],
    exclusions: [
      'International flights',
      'Medication after discharge exceeding 14 days',
      'Touristic city excursions',
    ],
    coordinatorName: 'Zeynep Kaya (Director of Foreign Relations)',
    coordinatorResponseMinutes: 15,
    validUntil: '2026-12-20',
    rating: 4.88,
    reviewCount: 295,
    notes: 'Strategic European/Asian nexus with immediate flight connectivity from London Heathrow (3.5 hrs direct). High volume valve and bypass center.',
  },
];

export interface PatientCase {
  id: string;
  conditionTitle: string;
  specialty: string;
  status: CaseStatus;
  createdAt: string;
  targetDestination: string;
  estimatedCostRange: { min: number; max: number };
  assignedDoctor: string;
  assignedHospital: string;
  quotesReceivedCount: number;
  recordsCount: number;
  targetTravelDate: string;
  urgency: 'routine' | 'urgent' | 'clinical_veto';
}

export const INITIAL_PATIENT_CASES: PatientCase[] = [
  {
    id: 'CAS-2026-9042',
    conditionTitle: 'Minimally Invasive Coronary Artery Bypass (MIDCAB)',
    specialty: 'Cardiology & Cardiothoracic Surgery',
    status: 'quotes_received',
    createdAt: '2026-11-10T14:30:00Z',
    targetDestination: 'India (Apollo Chennai) or Thailand (Bumrungrad)',
    estimatedCostRange: { min: 7200, max: 9800 },
    assignedDoctor: 'Dr. Rajesh Sharma (Lead)',
    assignedHospital: 'Apollo Hospitals Chennai',
    quotesReceivedCount: 3,
    recordsCount: 5,
    targetTravelDate: '2026-12-05',
    urgency: 'routine',
  },
  {
    id: 'CAS-2025-1108',
    conditionTitle: 'Bilateral Hip Resurfacing Arthroplasty',
    specialty: 'Orthopedics',
    status: 'completed',
    createdAt: '2025-08-15T11:00:00Z',
    targetDestination: 'India (Apollo Chennai)',
    estimatedCostRange: { min: 6500, max: 7200 },
    assignedDoctor: 'Dr. K. S. Murthy',
    assignedHospital: 'Apollo Hospitals Chennai',
    quotesReceivedCount: 2,
    recordsCount: 6,
    targetTravelDate: '2025-09-20',
    urgency: 'routine',
  },
];

export interface ChatMessage {
  id: string;
  sender: 'patient' | 'coordinator' | 'doctor' | 'system';
  senderName: string;
  timestamp: string;
  content: string;
  attachmentName?: string;
  attachmentSize?: string;
  isRead: boolean;
}

export const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'MSG-001',
    sender: 'coordinator',
    senderName: 'Elena Rostova (Apollo Chennai)',
    timestamp: '2026-11-15T09:12:00Z',
    content: 'Dear Mr. Vance, good morning from Chennai. Dr. Rajesh Sharma has reviewed your 128-Slice Cardiac CT Angiogram. He confirms you are an excellent candidate for the Minimally Invasive Direct CABG (MIDCAB) corridor.',
    isRead: true,
  },
  {
    id: 'MSG-002',
    sender: 'patient',
    senderName: 'Johnathan Vance',
    timestamp: '2026-11-15T10:04:00Z',
    content: 'Thank you Elena. That is very reassuring. Could you please confirm if the quote includes the Indian e-Medical Visa invitation letter for both myself and my spouse as companion?',
    isRead: true,
  },
  {
    id: 'MSG-003',
    sender: 'coordinator',
    senderName: 'Elena Rostova (Apollo Chennai)',
    timestamp: '2026-11-15T10:18:00Z',
    content: 'Yes, absolutely! The medical visa invitation letter and companion visa letter are generated with priority hospital seal. I have uploaded the official draft for your review.',
    attachmentName: 'Apollo_Visa_Invitation_Letter_Vance.pdf',
    attachmentSize: '412 KB',
    isRead: true,
  },
  {
    id: 'MSG-004',
    sender: 'coordinator',
    senderName: 'Elena Rostova (Apollo Chennai)',
    timestamp: '2026-11-16T14:30:00Z',
    content: 'Also, our pre-travel teleconsultation with Dr. Sharma is scheduled for tomorrow at 14:00 UTC (19:30 IST). You can join directly from your patient portal video room.',
    isRead: false,
  },
];

export interface MedicationSchedule {
  id: string;
  name: string;
  dosage: string;
  timing: string;
  purpose: string;
  instructions: string;
  takenToday: boolean;
  historyDays: { date: string; taken: boolean }[];
}

export const INITIAL_MEDICATIONS: MedicationSchedule[] = [
  {
    id: 'MED-01',
    name: 'Aspirin (Enteric Coated)',
    dosage: '75 mg',
    timing: 'Once Daily (With Breakfast)',
    purpose: 'Antiplatelet therapy to preserve graft patency',
    instructions: 'Take with food and a full glass of water. Do not crush.',
    takenToday: true,
    historyDays: [
      { date: '2026-11-15', taken: true },
      { date: '2026-11-16', taken: true },
      { date: '2026-11-17', taken: true },
    ],
  },
  {
    id: 'MED-02',
    name: 'Atorvastatin',
    dosage: '40 mg',
    timing: 'Once Daily (Bedtime)',
    purpose: 'Cardiovascular lipid plaque stabilization',
    instructions: 'Take at the same time each evening.',
    takenToday: false,
    historyDays: [
      { date: '2026-11-15', taken: true },
      { date: '2026-11-16', taken: true },
      { date: '2026-11-17', taken: false },
    ],
  },
  {
    id: 'MED-03',
    name: 'Metoprolol Tartrate',
    dosage: '25 mg',
    timing: 'Twice Daily (Morning & Evening)',
    purpose: 'Heart rate regulation and myocardial oxygen demand reduction',
    instructions: 'Monitor pulse before taking. Hold if resting pulse < 55 bpm.',
    takenToday: true,
    historyDays: [
      { date: '2026-11-15', taken: true },
      { date: '2026-11-16', taken: true },
      { date: '2026-11-17', taken: true },
    ],
  },
  {
    id: 'MED-04',
    name: 'Pantoprazole',
    dosage: '40 mg',
    timing: 'Once Daily (30 mins before Breakfast)',
    purpose: 'Gastric mucosal protection during antiplatelet therapy',
    instructions: 'Swallow whole before first meal of the day.',
    takenToday: true,
    historyDays: [
      { date: '2026-11-15', taken: true },
      { date: '2026-11-16', taken: true },
      { date: '2026-11-17', taken: true },
    ],
  },
];

export interface RecoveryMilestone {
  id: string;
  dayNumber: number;
  title: string;
  description: string;
  targetDate: string;
  status: 'completed' | 'in_progress' | 'pending';
  notes?: string;
}

export const INITIAL_MILESTONES: RecoveryMilestone[] = [
  {
    id: 'MS-01',
    dayNumber: 3,
    title: 'Hospital Discharge & Step-down Transfer',
    description: 'Post-op mobility test passed. Chest drain removed cleanly. Transferred to executive recovery suite.',
    targetDate: '2026-12-11',
    status: 'completed',
    notes: 'Vitals stable, incision clean and dry without erythema.',
  },
  {
    id: 'MS-02',
    dayNumber: 7,
    title: 'Wound Site Video Assessment & Dressing Change',
    description: 'Remote video check-in with Apollo surgical nurse to inspect MIDCAB lateral mini-thoracotomy incision.',
    targetDate: '2026-12-15',
    status: 'in_progress',
  },
  {
    id: 'MS-03',
    dayNumber: 14,
    title: 'Local Lab Biomarker Check (London)',
    description: 'Complete blood count, Renal panel, and hs-CRP test at local London partner clinic.',
    targetDate: '2026-12-22',
    status: 'pending',
  },
  {
    id: 'MS-04',
    dayNumber: 30,
    title: 'Post-Op 1-Month Virtual Follow-up with Dr. Sharma',
    description: 'Final review of exercise tolerance, ECG telemetry, and return-to-work clearance.',
    targetDate: '2027-01-08',
    status: 'pending',
  },
];
