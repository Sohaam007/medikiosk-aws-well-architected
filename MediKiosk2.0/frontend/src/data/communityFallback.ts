/**
 * Deterministic offline / GitHub Pages / paused-backend catalog & synthesis
 * for the West Bengal Community Hospital Insights Hub (`/community`).
 *
 * Mirrors the exact 8 West Bengal referral hospitals, 9 seed contributor
 * reports, anti-PII checks, weighted metrics, corridor comparator, and
 * deterministic synthesis engine from the FastAPI backend so `/community`
 * renders rich, honest interactive data at `$0/mo` without live `/api/*`.
 */
import type {
  CommunityHospitalListResponse,
  CommunityHospitalProfile,
  CommunityReview,
  CorridorCategory,
  CorridorComparisonSide,
  DistrictCorridorComparison,
  HospitalAiSynthesis,
  HospitalCategory,
} from '../client/types.gen';

interface HospitalSeedRecord {
  hospital_id: string;
  name: string;
  city: string;
  district: string;
  state: string;
  corridor_category: CorridorCategory;
  hospital_category: HospitalCategory;
  abdm_hfr_id: string;
  abdm_hip_verified: boolean;
  pmjay_empaneled: boolean;
  swasthya_sathi_empaneled: boolean;
  cashless_desks: string[];
  specialties: string[];
  average_opd_wait_mins: number;
  emergency_24x7: boolean;
  icu_beds_estimate: number;
  baseline_transparency_score: number;
  baseline_trust_score: number;
  baseline_median_oop_inr: number;
  baseline_cashless_honored_rate: number;
  highlights: string[];
}

const HOSPITAL_SEEDS: HospitalSeedRecord[] = [
  {
    hospital_id: 'ipgmer-sskm-kolkata',
    name: 'IPGME&R & SSKM Hospital (PG Hospital)',
    city: 'Kolkata',
    district: 'Kolkata',
    state: 'West Bengal',
    corridor_category: 'kolkata_tertiary',
    hospital_category: 'government_tertiary',
    abdm_hfr_id: 'IN1910001024',
    abdm_hip_verified: true,
    pmjay_empaneled: true,
    swasthya_sathi_empaneled: true,
    cashless_desks: ['Swasthya Sathi', 'PM-JAY', 'WBHS'],
    specialties: [
      'Cardiology',
      'Cardiothoracic Surgery',
      'Neurology',
      'Nephrology',
      'General Medicine',
    ],
    average_opd_wait_mins: 95,
    emergency_24x7: true,
    icu_beds_estimate: 180,
    baseline_transparency_score: 4.5,
    baseline_trust_score: 4.6,
    baseline_median_oop_inr: 450,
    baseline_cashless_honored_rate: 0.94,
    highlights: [
      'Apex super-specialty referral center with zero/minimal OPD fee structure',
      'Dedicated Swasthya Sathi & PM-JAY facilitation desk near Main Block',
      'Accepts MediKiosk portable intake & NEWS2 vitals sheets for faster triage',
    ],
  },
  {
    hospital_id: 'medical-college-kolkata',
    name: 'Medical College & Hospital, Kolkata',
    city: 'Kolkata',
    district: 'Kolkata',
    state: 'West Bengal',
    corridor_category: 'kolkata_tertiary',
    hospital_category: 'government_tertiary',
    abdm_hfr_id: 'IN1910001011',
    abdm_hip_verified: true,
    pmjay_empaneled: true,
    swasthya_sathi_empaneled: true,
    cashless_desks: ['Swasthya Sathi', 'PM-JAY', 'Niramoy Free Medicines'],
    specialties: [
      'Oncology',
      'Cardiology',
      'Ophthalmology',
      'General Surgery',
      'Maternal & Child Health',
    ],
    average_opd_wait_mins: 88,
    emergency_24x7: true,
    icu_beds_estimate: 150,
    baseline_transparency_score: 4.4,
    baseline_trust_score: 4.5,
    baseline_median_oop_inr: 380,
    baseline_cashless_honored_rate: 0.92,
    highlights: [
      'Regional oncology & surgical referral hub serving all South Bengal districts',
      'Fair-price diagnostic & Niramoy medicine counters inside campus',
      'Morning OPD queues move faster with pre-printed triage & prescription scans',
    ],
  },
  {
    hospital_id: 'nrs-medical-kolkata',
    name: 'Nil Ratan Sircar (NRS) Medical College & Hospital',
    city: 'Kolkata',
    district: 'Kolkata',
    state: 'West Bengal',
    corridor_category: 'kolkata_tertiary',
    hospital_category: 'government_tertiary',
    abdm_hfr_id: 'IN1910001038',
    abdm_hip_verified: true,
    pmjay_empaneled: true,
    swasthya_sathi_empaneled: true,
    cashless_desks: ['Swasthya Sathi', 'PM-JAY'],
    specialties: [
      'Hematology',
      'Cardiology',
      'Trauma & Emergency',
      'Orthopedics',
      'Pulmonology',
    ],
    average_opd_wait_mins: 82,
    emergency_24x7: true,
    icu_beds_estimate: 120,
    baseline_transparency_score: 4.3,
    baseline_trust_score: 4.4,
    baseline_median_oop_inr: 420,
    baseline_cashless_honored_rate: 0.91,
    highlights: [
      'High-volume hematology and acute trauma center steps from Sealdah railhead',
      'Quick emergency stabilization with ABDM QR health ID token desk',
    ],
  },
  {
    hospital_id: 'tata-medical-newtown',
    name: 'Tata Medical Center, New Town',
    city: 'Kolkata',
    district: 'North 24 Parganas',
    state: 'West Bengal',
    corridor_category: 'kolkata_tertiary',
    hospital_category: 'charity_trust',
    abdm_hfr_id: 'IN1910002089',
    abdm_hip_verified: true,
    pmjay_empaneled: true,
    swasthya_sathi_empaneled: true,
    cashless_desks: ['Swasthya Sathi', 'PM-JAY', 'Charitable Financial Aid'],
    specialties: [
      'Medical Oncology',
      'Surgical Oncology',
      'Radiation Therapy',
      'Hematology',
      'Palliative Care',
    ],
    average_opd_wait_mins: 42,
    emergency_24x7: true,
    icu_beds_estimate: 64,
    baseline_transparency_score: 4.8,
    baseline_trust_score: 4.9,
    baseline_median_oop_inr: 6200,
    baseline_cashless_honored_rate: 0.95,
    highlights: [
      'Transparent published tariff bands and structured financial counseling',
      'Low turnaround friction when district pathology slides & scans arrive together',
    ],
  },
  {
    hospital_id: 'rn-tagore-mukundapur',
    name: 'Rabindranath Tagore International Institute of Cardiac Sciences',
    city: 'Kolkata',
    district: 'Kolkata',
    state: 'West Bengal',
    corridor_category: 'kolkata_tertiary',
    hospital_category: 'private_specialty',
    abdm_hfr_id: 'IN1910003105',
    abdm_hip_verified: true,
    pmjay_empaneled: true,
    swasthya_sathi_empaneled: true,
    cashless_desks: ['Swasthya Sathi', 'PM-JAY', 'TPA Cashless'],
    specialties: [
      'Interventional Cardiology',
      'Cardiac Surgery',
      'Nephrology & Transplant',
      'Critical Care',
    ],
    average_opd_wait_mins: 36,
    emergency_24x7: true,
    icu_beds_estimate: 140,
    baseline_transparency_score: 4.1,
    baseline_trust_score: 4.4,
    baseline_median_oop_inr: 9500,
    baseline_cashless_honored_rate: 0.86,
    highlights: [
      'Rapid cath-lab & cardiac triage along EM Bypass corridor',
      'Request written Swasthya Sathi pre-auth confirmation before planned admission',
    ],
  },
  {
    hospital_id: 'burdwan-medical-college',
    name: 'Burdwan Medical College & Hospital',
    city: 'Bardhaman',
    district: 'Purba Bardhaman',
    state: 'West Bengal',
    corridor_category: 'district_hub',
    hospital_category: 'district_hospital',
    abdm_hfr_id: 'IN1910004012',
    abdm_hip_verified: true,
    pmjay_empaneled: true,
    swasthya_sathi_empaneled: true,
    cashless_desks: ['Swasthya Sathi', 'PM-JAY', 'Niramoy'],
    specialties: [
      'General Medicine',
      'Cardiology',
      'Orthopedics',
      'Maternal & Child Health',
      'Emergency Trauma',
    ],
    average_opd_wait_mins: 54,
    emergency_24x7: true,
    icu_beds_estimate: 72,
    baseline_transparency_score: 4.3,
    baseline_trust_score: 4.3,
    baseline_median_oop_inr: 320,
    baseline_cashless_honored_rate: 0.92,
    highlights: [
      'Strong primary stabilization & cardiac screening hub before Kolkata referral',
      'Saves families 3-5 hours travel for routine diagnostics and follow-up refills',
    ],
  },
  {
    hospital_id: 'bankura-sammilani-medical',
    name: 'Bankura Sammilani Medical College & Hospital',
    city: 'Bankura',
    district: 'Bankura',
    state: 'West Bengal',
    corridor_category: 'district_hub',
    hospital_category: 'district_hospital',
    abdm_hfr_id: 'IN1910004055',
    abdm_hip_verified: true,
    pmjay_empaneled: true,
    swasthya_sathi_empaneled: true,
    cashless_desks: ['Swasthya Sathi', 'PM-JAY', 'Sishu Sathi'],
    specialties: [
      'General Medicine',
      'Pediatrics',
      'Dialysis & Nephrology',
      'Emergency Medicine',
      'Pulmonology',
    ],
    average_opd_wait_mins: 48,
    emergency_24x7: true,
    icu_beds_estimate: 58,
    baseline_transparency_score: 4.4,
    baseline_trust_score: 4.4,
    baseline_median_oop_inr: 290,
    baseline_cashless_honored_rate: 0.93,
    highlights: [
      'Trusted Rarh Bengal anchor hospital for dialysis, pediatrics, and maternal care',
      'Swasthya Sathi verification desk processes pre-referral paperwork cleanly',
    ],
  },
  {
    hospital_id: 'nbmc-siliguri',
    name: 'North Bengal Medical College & Hospital',
    city: 'Siliguri',
    district: 'Darjeeling',
    state: 'West Bengal',
    corridor_category: 'district_hub',
    hospital_category: 'district_hospital',
    abdm_hfr_id: 'IN1910005019',
    abdm_hip_verified: true,
    pmjay_empaneled: true,
    swasthya_sathi_empaneled: true,
    cashless_desks: ['Swasthya Sathi', 'PM-JAY'],
    specialties: [
      'Trauma & Orthopedics',
      'General Medicine',
      'Neurology',
      'Pediatrics',
      'Infectious Disease',
    ],
    average_opd_wait_mins: 58,
    emergency_24x7: true,
    icu_beds_estimate: 85,
    baseline_transparency_score: 4.2,
    baseline_trust_score: 4.3,
    baseline_median_oop_inr: 360,
    baseline_cashless_honored_rate: 0.90,
    highlights: [
      'Primary North Bengal referral anchor; avoids overnight Kolkata transfer if stable',
    ],
  },
];

function computeStableHash(input: string): string {
  // Deterministic non-cryptographic digest for static offline deduplication
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i += 1) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

function buildContentHash(
  hospitalId: string,
  department: string,
  visitMonth: string,
  pros: string,
  cautions: string,
): string {
  const normalized = [
    hospitalId.trim().toLowerCase(),
    department.trim().toLowerCase().replace(/\s+/g, ' '),
    visitMonth.trim(),
    pros.trim().toLowerCase().replace(/\s+/g, ' '),
    cautions.trim().toLowerCase().replace(/\s+/g, ' '),
  ].join('|');
  return computeStableHash(normalized);
}

const SEED_REVIEWS: CommunityReview[] = [
  {
    review_id: 'seed-sskm-1',
    hospital_id: 'ipgmer-sskm-kolkata',
    verification_tier: 'peer_reviewed_contributor',
    session_id: null,
    reviewer_alias: 'Caregiver-Burdwan',
    visit_month: '2026-10',
    department: 'Cardiology OPD',
    overall_rating: 5,
    wait_time_minutes: 85,
    hygiene_rating: 4,
    billing_transparency_rating: 5,
    staff_respect_rating: 4,
    swasthya_sathi_honored: true,
    pmjay_honored: true,
    oop_cost_inr: 350,
    pros: 'Senior cardiology team reviewed MediKiosk summary and honored Swasthya Sathi tests.',
    cautions: 'Arrive before 8:00 AM for OPD token queues; carry previous ECG prints.',
    content_hash: buildContentHash(
      'ipgmer-sskm-kolkata',
      'Cardiology OPD',
      '2026-10',
      'Senior cardiology team reviewed MediKiosk summary and honored Swasthya Sathi tests.',
      'Arrive before 8:00 AM for OPD token queues; carry previous ECG prints.',
    ),
    author_fingerprint: computeStableHash('seed-contributor:seed-sskm-1'),
    helpful_count: 4,
    created_at: '2026-10-18T09:30:00Z',
  },
  {
    review_id: 'seed-sskm-2',
    hospital_id: 'ipgmer-sskm-kolkata',
    verification_tier: 'peer_reviewed_contributor',
    session_id: null,
    reviewer_alias: 'Community-Hooghly',
    visit_month: '2026-09',
    department: 'Neurology',
    overall_rating: 4,
    wait_time_minutes: 105,
    hygiene_rating: 4,
    billing_transparency_rating: 4,
    staff_respect_rating: 4,
    swasthya_sathi_honored: true,
    pmjay_honored: null,
    oop_cost_inr: 550,
    pros: 'Accurate diagnosis and zero consult fee; diagnostic billing stayed transparent.',
    cautions: 'MRI wait slots can extend over multiple days unless marked urgent triage.',
    content_hash: buildContentHash(
      'ipgmer-sskm-kolkata',
      'Neurology',
      '2026-09',
      'Accurate diagnosis and zero consult fee; diagnostic billing stayed transparent.',
      'MRI wait slots can extend over multiple days unless marked urgent triage.',
    ),
    author_fingerprint: computeStableHash('seed-contributor:seed-sskm-2'),
    helpful_count: 5,
    created_at: '2026-10-18T09:30:00Z',
  },
  {
    review_id: 'seed-mck-1',
    hospital_id: 'medical-college-kolkata',
    verification_tier: 'peer_reviewed_contributor',
    session_id: null,
    reviewer_alias: 'Caregiver-Nadia',
    visit_month: '2026-10',
    department: 'Oncology & General Surgery',
    overall_rating: 5,
    wait_time_minutes: 80,
    hygiene_rating: 4,
    billing_transparency_rating: 5,
    staff_respect_rating: 5,
    swasthya_sathi_honored: true,
    pmjay_honored: true,
    oop_cost_inr: 320,
    pros: 'Niramoy counter supplied medicines at low OOP cost with clear chemo schedule notes.',
    cautions: 'Carry photocopies of Swasthya Sathi card and referral note before reaching Desk 3.',
    content_hash: buildContentHash(
      'medical-college-kolkata',
      'Oncology & General Surgery',
      '2026-10',
      'Niramoy counter supplied medicines at low OOP cost with clear chemo schedule notes.',
      'Carry photocopies of Swasthya Sathi card and referral note before reaching Desk 3.',
    ),
    author_fingerprint: computeStableHash('seed-contributor:seed-mck-1'),
    helpful_count: 6,
    created_at: '2026-10-18T09:30:00Z',
  },
  {
    review_id: 'seed-nrs-1',
    hospital_id: 'nrs-medical-kolkata',
    verification_tier: 'peer_reviewed_contributor',
    session_id: null,
    reviewer_alias: 'Caregiver-Howrah',
    visit_month: '2026-10',
    department: 'Emergency & Hematology',
    overall_rating: 4,
    wait_time_minutes: 72,
    hygiene_rating: 4,
    billing_transparency_rating: 4,
    staff_respect_rating: 4,
    swasthya_sathi_honored: true,
    pmjay_honored: true,
    oop_cost_inr: 410,
    pros: 'Close to Sealdah railhead; saved golden-hour time and linked ABDM lab history.',
    cautions: 'Emergency corridor gets crowded mid-morning; keep one attendant near registration.',
    content_hash: buildContentHash(
      'nrs-medical-kolkata',
      'Emergency & Hematology',
      '2026-10',
      'Close to Sealdah railhead; saved golden-hour time and linked ABDM lab history.',
      'Emergency corridor gets crowded mid-morning; keep one attendant near registration.',
    ),
    author_fingerprint: computeStableHash('seed-contributor:seed-nrs-1'),
    helpful_count: 7,
    created_at: '2026-10-18T09:30:00Z',
  },
  {
    review_id: 'seed-tata-1',
    hospital_id: 'tata-medical-newtown',
    verification_tier: 'peer_reviewed_contributor',
    session_id: null,
    reviewer_alias: 'Caregiver-Bankura',
    visit_month: '2026-10',
    department: 'Medical Oncology',
    overall_rating: 5,
    wait_time_minutes: 40,
    hygiene_rating: 5,
    billing_transparency_rating: 5,
    staff_respect_rating: 5,
    swasthya_sathi_honored: true,
    pmjay_honored: true,
    oop_cost_inr: 5800,
    pros: 'Diagnostic rates and Swasthya Sathi subsidy were itemized upfront cleanly.',
    cautions: 'Book follow-up slots online in advance to avoid same-day rescheduling.',
    content_hash: buildContentHash(
      'tata-medical-newtown',
      'Medical Oncology',
      '2026-10',
      'Diagnostic rates and Swasthya Sathi subsidy were itemized upfront cleanly.',
      'Book follow-up slots online in advance to avoid same-day rescheduling.',
    ),
    author_fingerprint: computeStableHash('seed-contributor:seed-tata-1'),
    helpful_count: 8,
    created_at: '2026-10-18T09:30:00Z',
  },
  {
    review_id: 'seed-rn-1',
    hospital_id: 'rn-tagore-mukundapur',
    verification_tier: 'peer_reviewed_contributor',
    session_id: null,
    reviewer_alias: 'PatientAdvocate-South24',
    visit_month: '2026-09',
    department: 'Cardiac Care',
    overall_rating: 4,
    wait_time_minutes: 34,
    hygiene_rating: 5,
    billing_transparency_rating: 4,
    staff_respect_rating: 4,
    swasthya_sathi_honored: true,
    pmjay_honored: true,
    oop_cost_inr: 9200,
    pros: 'Fast ECG and echocardiogram turnaround under 45 minutes with clear cath briefing.',
    cautions: 'Confirm non-package consumables with the cashless TPA desk before admission.',
    content_hash: buildContentHash(
      'rn-tagore-mukundapur',
      'Cardiac Care',
      '2026-09',
      'Fast ECG and echocardiogram turnaround under 45 minutes with clear cath briefing.',
      'Confirm non-package consumables with the cashless TPA desk before admission.',
    ),
    author_fingerprint: computeStableHash('seed-contributor:seed-rn-1'),
    helpful_count: 4,
    created_at: '2026-10-18T09:30:00Z',
  },
  {
    review_id: 'seed-burdwan-1',
    hospital_id: 'burdwan-medical-college',
    verification_tier: 'peer_reviewed_contributor',
    session_id: null,
    reviewer_alias: 'Caregiver-Katwa',
    visit_month: '2026-10',
    department: 'General Medicine & Cardiology',
    overall_rating: 4,
    wait_time_minutes: 50,
    hygiene_rating: 4,
    billing_transparency_rating: 5,
    staff_respect_rating: 4,
    swasthya_sathi_honored: true,
    pmjay_honored: true,
    oop_cost_inr: 300,
    pros: 'Handled BP stabilization and lipid follow-up locally without a Kolkata trip.',
    cautions: 'Ask for digital discharge summary printout before leaving afternoon ward desk.',
    content_hash: buildContentHash(
      'burdwan-medical-college',
      'General Medicine & Cardiology',
      '2026-10',
      'Handled BP stabilization and lipid follow-up locally without a Kolkata trip.',
      'Ask for digital discharge summary printout before leaving afternoon ward desk.',
    ),
    author_fingerprint: computeStableHash('seed-contributor:seed-burdwan-1'),
    helpful_count: 5,
    created_at: '2026-10-18T09:30:00Z',
  },
  {
    review_id: 'seed-bankura-1',
    hospital_id: 'bankura-sammilani-medical',
    verification_tier: 'peer_reviewed_contributor',
    session_id: null,
    reviewer_alias: 'Caregiver-Bishnupur',
    visit_month: '2026-10',
    department: 'Dialysis & General Medicine',
    overall_rating: 5,
    wait_time_minutes: 44,
    hygiene_rating: 4,
    billing_transparency_rating: 5,
    staff_respect_rating: 5,
    swasthya_sathi_honored: true,
    pmjay_honored: true,
    oop_cost_inr: 260,
    pros: 'Swasthya Sathi dialysis desk honored cashless coverage with clear Bengali guidance.',
    cautions: 'Arrive 30 mins prior to morning dialysis shift for vitals logging.',
    content_hash: buildContentHash(
      'bankura-sammilani-medical',
      'Dialysis & General Medicine',
      '2026-10',
      'Swasthya Sathi dialysis desk honored cashless coverage with clear Bengali guidance.',
      'Arrive 30 mins prior to morning dialysis shift for vitals logging.',
    ),
    author_fingerprint: computeStableHash('seed-contributor:seed-bankura-1'),
    helpful_count: 6,
    created_at: '2026-10-18T09:30:00Z',
  },
  {
    review_id: 'seed-nbmc-1',
    hospital_id: 'nbmc-siliguri',
    verification_tier: 'peer_reviewed_contributor',
    session_id: null,
    reviewer_alias: 'Caregiver-Jalpaiguri',
    visit_month: '2026-09',
    department: 'Trauma & Medicine',
    overall_rating: 4,
    wait_time_minutes: 55,
    hygiene_rating: 4,
    billing_transparency_rating: 4,
    staff_respect_rating: 4,
    swasthya_sathi_honored: true,
    pmjay_honored: true,
    oop_cost_inr: 350,
    pros: 'Rapid emergency stabilization without needing overnight road transfer south.',
    cautions: 'Sub-specialty super-consults are mainly scheduled on fixed weekday mornings.',
    content_hash: buildContentHash(
      'nbmc-siliguri',
      'Trauma & Medicine',
      '2026-09',
      'Rapid emergency stabilization without needing overnight road transfer south.',
      'Sub-specialty super-consults are mainly scheduled on fixed weekday mornings.',
    ),
    author_fingerprint: computeStableHash('seed-contributor:seed-nbmc-1'),
    helpful_count: 7,
    created_at: '2026-10-18T09:30:00Z',
  },
];

const LOCAL_STATE_KEY = 'medikiosk_static_community_state_v1';

interface LocalCommunityState {
  addedReviews: CommunityReview[];
  helpfulOverrides: Record<string, number>;
}

function readLocalCommunityState(): LocalCommunityState {
  if (typeof window === 'undefined') {
    return { addedReviews: [], helpfulOverrides: {} };
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_STATE_KEY);
    if (!raw) return { addedReviews: [], helpfulOverrides: {} };
    const parsed = JSON.parse(raw) as Partial<LocalCommunityState>;
    return {
      addedReviews: Array.isArray(parsed.addedReviews) ? parsed.addedReviews : [],
      helpfulOverrides:
        parsed.helpfulOverrides && typeof parsed.helpfulOverrides === 'object'
          ? parsed.helpfulOverrides
          : {},
    };
  } catch {
    return { addedReviews: [], helpfulOverrides: {} };
  }
}

function writeLocalCommunityState(state: LocalCommunityState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function getAllReviews(): CommunityReview[] {
  const local = readLocalCommunityState();
  return [...local.addedReviews, ...SEED_REVIEWS].map((r) => {
    const override = local.helpfulOverrides[r.review_id];
    return typeof override === 'number' ? { ...r, helpful_count: override } : r;
  });
}

function computeMedian(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return Math.round(sorted[mid]);
  }
  return Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function buildHospitalProfile(
  seed: HospitalSeedRecord,
  hospitalReviews: CommunityReview[],
): CommunityHospitalProfile {
  const totalReviews = hospitalReviews.length;
  const verifiedCount = hospitalReviews.filter(
    (r) => r.verification_tier === 'verified_kiosk_visit',
  ).length;

  let trustScore = seed.baseline_trust_score;
  let transparencyScore = seed.baseline_transparency_score;
  let avgWait = seed.average_opd_wait_mins;
  let medianOop: number | null = seed.baseline_median_oop_inr;
  let cashlessRate = seed.baseline_cashless_honored_rate;

  if (hospitalReviews.length > 0) {
    const weights = hospitalReviews.map((r) =>
      r.verification_tier === 'verified_kiosk_visit' ? 2.0 : 1.0,
    );
    const wSum = weights.reduce((acc, w) => acc + w, 0);
    const weightedRatingSum = hospitalReviews.reduce(
      (acc, r, idx) => acc + r.overall_rating * weights[idx],
      0,
    );
    const weightedTransSum = hospitalReviews.reduce(
      (acc, r, idx) => acc + r.billing_transparency_rating * weights[idx],
      0,
    );
    const weightedWaitSum = hospitalReviews.reduce(
      (acc, r, idx) => acc + r.wait_time_minutes * weights[idx],
      0,
    );

    trustScore = Math.round(Math.min(5, Math.max(0, weightedRatingSum / wSum)) * 100) / 100;
    transparencyScore = Math.round(Math.min(5, Math.max(0, weightedTransSum / wSum)) * 100) / 100;
    avgWait = Math.round(weightedWaitSum / wSum);

    const oops = hospitalReviews
      .map((r) => r.oop_cost_inr)
      .filter((v): v is number => typeof v === 'number');
    if (oops.length > 0) {
      medianOop = computeMedian(oops);
    }

    const honoredFlags = hospitalReviews
      .flatMap((r) => [r.swasthya_sathi_honored, r.pmjay_honored])
      .filter((v): v is boolean => typeof v === 'boolean');
    if (honoredFlags.length > 0) {
      const okCount = honoredFlags.filter(Boolean).length;
      cashlessRate = Math.round((okCount / honoredFlags.length) * 100) / 100;
    }
  }

  return {
    hospital_id: seed.hospital_id,
    name: seed.name,
    city: seed.city,
    district: seed.district,
    state: seed.state,
    corridor_category: seed.corridor_category,
    hospital_category: seed.hospital_category,
    abdm_hfr_id: seed.abdm_hfr_id,
    abdm_hip_verified: seed.abdm_hip_verified,
    pmjay_empaneled: seed.pmjay_empaneled,
    swasthya_sathi_empaneled: seed.swasthya_sathi_empaneled,
    cashless_desks: seed.cashless_desks,
    specialties: seed.specialties,
    average_opd_wait_mins: avgWait,
    emergency_24x7: seed.emergency_24x7,
    icu_beds_estimate: seed.icu_beds_estimate,
    transparency_score: transparencyScore,
    trust_score: trustScore,
    total_reviews: totalReviews,
    verified_reviews_count: verifiedCount,
    median_oop_bill_inr: medianOop,
    cashless_honored_rate: cashlessRate,
    highlights: seed.highlights,
  };
}

export function listFallbackHospitals(filters?: {
  district?: string;
  corridor_category?: CorridorCategory;
  search?: string;
  swasthya_sathi_only?: boolean;
  pmjay_only?: boolean;
}): CommunityHospitalListResponse {
  const allReviews = getAllReviews();
  const reviewsByHospital = new Map<string, CommunityReview[]>();
  for (const rev of allReviews) {
    const arr = reviewsByHospital.get(rev.hospital_id) ?? [];
    arr.push(rev);
    reviewsByHospital.set(rev.hospital_id, arr);
  }

  const allProfiles = HOSPITAL_SEEDS.map((seed) =>
    buildHospitalProfile(seed, reviewsByHospital.get(seed.hospital_id) ?? []),
  );
  const districts = Array.from(new Set(allProfiles.map((h) => h.district))).sort();

  const q = filters?.search?.trim().toLowerCase() ?? '';
  const filtered = allProfiles.filter((h) => {
    if (filters?.district && h.district !== filters.district) return false;
    if (filters?.corridor_category && h.corridor_category !== filters.corridor_category) {
      return false;
    }
    if (filters?.swasthya_sathi_only && !h.swasthya_sathi_empaneled) return false;
    if (filters?.pmjay_only && !h.pmjay_empaneled) return false;
    if (q) {
      const haystack = [h.name, h.city, h.district, ...(h.specialties ?? [])]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  return {
    hospitals: filtered,
    total_count: filtered.length,
    districts,
  };
}

export function buildFallbackSynthesis(
  hospital: CommunityHospitalProfile,
  reviews: CommunityReview[],
): HospitalAiSynthesis {
  const verified = reviews.filter((r) => r.verification_tier === 'verified_kiosk_visit');
  const peer = reviews.filter((r) => r.verification_tier === 'peer_reviewed_contributor');

  let weightedTransparency = hospital.transparency_score ?? 4.2;
  let swasthyaReports: boolean[] = [];
  let pmjayReports: boolean[] = [];
  let waitWindow = '';

  if (reviews.length > 0) {
    const weights = reviews.map((r) =>
      r.verification_tier === 'verified_kiosk_visit' ? 2.0 : 1.0,
    );
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    const weightedWait =
      reviews.reduce((sum, r, i) => sum + r.wait_time_minutes * weights[i], 0) / totalWeight;
    weightedTransparency =
      reviews.reduce((sum, r, i) => sum + r.billing_transparency_rating * weights[i], 0) /
      totalWeight;
    swasthyaReports = reviews
      .map((r) => r.swasthya_sathi_honored)
      .filter((v): v is boolean => typeof v === 'boolean');
    pmjayReports = reviews
      .map((r) => r.pmjay_honored)
      .filter((v): v is boolean => typeof v === 'boolean');
    const waitLow = Math.max(10, Math.floor(weightedWait * 0.75));
    const waitHigh = Math.max(waitLow + 10, Math.floor(weightedWait * 1.25));
    waitWindow = `${waitLow}-${waitHigh} mins (weighted across ${reviews.length} reviews)`;
  } else {
    const baseWait = hospital.average_opd_wait_mins ?? 45;
    const waitLow = Math.max(10, Math.floor(baseWait * 0.8));
    const waitHigh = Math.max(waitLow + 15, Math.floor(baseWait * 1.2));
    waitWindow = `~${waitLow}-${waitHigh} mins (baseline estimate)`;
  }

  const prioritized = [...verified.slice(0, 2), ...peer.slice(0, 2)];
  const strengths: string[] = [];
  for (const r of prioritized) {
    const snippet = r.pros.trim().replace(/\.+$/, '');
    if (snippet && !strengths.includes(snippet)) {
      strengths.push(snippet.slice(0, 140));
    }
  }
  if (strengths.length === 0) {
    const hs = hospital.highlights ?? [];
    strengths.push(
      ...(hs.length > 0
        ? hs.slice(0, 3)
        : ['Established regional referral center with documented OPD workflows']),
    );
  }

  const cautions: string[] = [];
  for (const r of prioritized) {
    const c = (r.cautions ?? '').trim().replace(/\.+$/, '');
    if (c && !cautions.includes(c)) {
      cautions.push(c.slice(0, 140));
    }
  }
  if (cautions.length === 0) {
    cautions.push('Morning OPD counters are busiest between 9:30 AM and 12:30 PM');
  }

  let cashlessNote: string;
  if (swasthyaReports.length > 0 || pmjayReports.length > 0) {
    const ssOk = swasthyaReports.filter(Boolean).length;
    const pmOk = pmjayReports.filter(Boolean).length;
    cashlessNote = `Swasthya Sathi honored in ${ssOk}/${swasthyaReports.length} reports; PM-JAY honored in ${pmOk}/${pmjayReports.length} reports (transparency ${weightedTransparency.toFixed(1)}/5.0).`;
  } else if ((hospital.cashless_desks ?? []).length > 0) {
    cashlessNote = `Accepts ${(hospital.cashless_desks ?? []).join(', ')}; reported cashless acceptance ~${Math.round((hospital.cashless_honored_rate ?? 0.9) * 100)}%.`;
  } else {
    cashlessNote = 'Verify cashless scheme desk hours in advance at admission counter.';
  }

  const headline = `${hospital.name} (${hospital.district}): Trust ${(hospital.trust_score ?? 4.4).toFixed(1)}/5, Transparency ${(hospital.transparency_score ?? 4.3).toFixed(1)}/5 (${verified.length} verified kiosk visits, ${peer.length} peer reports).`;

  return {
    hospital_id: hospital.hospital_id,
    summary_headline: headline.slice(0, 280),
    key_strengths: strengths.slice(0, 4),
    recurring_cautions: cautions.slice(0, 4),
    best_for: (hospital.specialties ?? []).slice(0, 4),
    estimated_opd_wait_window: waitWindow,
    cashless_reliability_note: cashlessNote,
    verified_sample_size: verified.length,
    peer_sample_size: peer.length,
    generated_by: 'deterministic-fallback',
    generated_at: new Date().toISOString(),
  };
}

export function getFallbackHospitalDetail(hospitalId: string): {
  hospital: CommunityHospitalProfile;
  reviews: CommunityReview[];
  synthesis: HospitalAiSynthesis;
} | null {
  const { hospitals } = listFallbackHospitals();
  const hospital = hospitals.find((h) => h.hospital_id === hospitalId) ?? hospitals[0];
  if (!hospital) return null;

  const reviews = getAllReviews().filter((r) => r.hospital_id === hospital.hospital_id);
  const synthesis = buildFallbackSynthesis(hospital, reviews);
  return { hospital, reviews, synthesis };
}

function toComparisonSide(h: CommunityHospitalProfile): CorridorComparisonSide {
  return {
    hospital_id: h.hospital_id,
    name: h.name,
    district: h.district,
    corridor_category: h.corridor_category,
    hospital_category: h.hospital_category,
    average_opd_wait_mins: h.average_opd_wait_mins ?? 50,
    median_oop_bill_inr: h.median_oop_bill_inr ?? null,
    cashless_honored_rate: h.cashless_honored_rate ?? 0.9,
    trust_score: h.trust_score ?? 4.3,
    transparency_score: h.transparency_score ?? 4.3,
    abdm_hip_verified: h.abdm_hip_verified ?? true,
    swasthya_sathi_empaneled: h.swasthya_sathi_empaneled ?? true,
    pmjay_empaneled: h.pmjay_empaneled ?? true,
    specialties: h.specialties ?? [],
  };
}

export function compareFallbackCorridor(
  districtHospitalId?: string,
  kolkataHospitalId?: string,
): DistrictCorridorComparison | null {
  const { hospitals } = listFallbackHospitals();
  if (hospitals.length === 0) return null;

  const byId = new Map(hospitals.map((h) => [h.hospital_id, h]));
  const districtCandidates = hospitals.filter((h) => h.corridor_category !== 'kolkata_tertiary');
  const kolkataCandidates = hospitals.filter((h) => h.corridor_category === 'kolkata_tertiary');

  const dist =
    (districtHospitalId ? byId.get(districtHospitalId) : undefined) ??
    byId.get('burdwan-medical-college') ??
    districtCandidates[0] ??
    hospitals[0];
  const kol =
    (kolkataHospitalId ? byId.get(kolkataHospitalId) : undefined) ??
    byId.get('ipgmer-sskm-kolkata') ??
    kolkataCandidates[0] ??
    hospitals[hospitals.length - 1];

  const distWait = dist.average_opd_wait_mins ?? 54;
  const kolWait = kol.average_opd_wait_mins ?? 95;
  const waitDelta = kolWait - distWait;
  const oopDelta =
    typeof kol.median_oop_bill_inr === 'number' && typeof dist.median_oop_bill_inr === 'number'
      ? kol.median_oop_bill_inr - dist.median_oop_bill_inr
      : null;

  const strategy =
    waitDelta > 25
      ? `Stabilize vitals, ECG, and baseline pathology at ${dist.name} (~${distWait} min OPD) first; escalate to ${kol.name} only for super-specialty intervention to save ~${waitDelta} mins queue wait.`
      : `Both centers report strong cashless acceptance (${Math.round((dist.cashless_honored_rate ?? 0.9) * 100)}% vs ${Math.round((kol.cashless_honored_rate ?? 0.9) * 100)}%). Carry your MediKiosk summary packet to avoid duplicate intake at ${kol.name}.`;

  return {
    district_hospital: toComparisonSide(dist),
    kolkata_hospital: toComparisonSide(kol),
    wait_time_delta_mins: waitDelta,
    oop_delta_inr: oopDelta,
    recommended_corridor_strategy: strategy,
    portable_profile_handoff_hint:
      'Complete your MediKiosk /kiosk intake before the referral corridor and export your zero-PHI NEWS2 + ABDM summary sheet so receiving nurses triage faster.',
  };
}

// Mirror domain/community_safety.py regex PII rules client-side for offline static mode
const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
const INDIAN_PHONE_RE = /(?:\+?91[\s-]?)?[6-9]\d{9}\b|\b\d{10,12}\b/;
const ABHA_RE = /\b\d{2}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/;
const AADHAAR_RE = /\b[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}\b/;
const PAN_RE = /\b[A-Z]{5}\d{4}[A-Z]\b/;
const PATIENT_TAG_RE = /\b(?:patient name|mrn|uhid|bed no|ward no|ipd no)\s*[:#-]\s*\S+/i;

function detectPiiCategories(text: string): string[] {
  if (!text) return [];
  const violations = new Set<string>();
  if (EMAIL_RE.test(text)) violations.add('email_address');
  if (ABHA_RE.test(text)) violations.add('abha_health_id');
  if (AADHAAR_RE.test(text)) violations.add('aadhaar_number');
  if (INDIAN_PHONE_RE.test(text)) violations.add('phone_or_long_identifier');
  if (PAN_RE.test(text)) violations.add('pan_identifier');
  if (PATIENT_TAG_RE.test(text)) violations.add('patient_record_identifier');
  return Array.from(violations).sort();
}

export type FallbackSubmitOutcome =
  | { ok: true; review: CommunityReview; updated_hospital: CommunityHospitalProfile }
  | { ok: false; error: string };

export function submitFallbackReview(
  hospitalId: string,
  payload: {
    reviewer_alias: string;
    visit_month: string;
    department: string;
    overall_rating: number;
    wait_time_minutes: number;
    hygiene_rating: number;
    billing_transparency_rating: number;
    staff_respect_rating: number;
    swasthya_sathi_honored?: boolean;
    pmjay_honored?: boolean;
    oop_cost_inr?: number;
    pros: string;
    cautions: string;
    session_id?: string;
    honeypot_website?: string;
  },
): FallbackSubmitOutcome {
  if (payload.honeypot_website && payload.honeypot_website.trim().length > 0) {
    return {
      ok: false,
      error: 'Submission rejected by anti-bot verification filter.',
    };
  }

  const combinedText = `${payload.reviewer_alias} ${payload.department} ${payload.pros} ${payload.cautions}`;
  const piiViolations = detectPiiCategories(combinedText);
  if (piiViolations.length > 0) {
    return {
      ok: false,
      error: `Blocked by zero-PHI privacy filter (${piiViolations.join(', ')}). Never include phone numbers, email, Aadhaar, PAN, or ABHA IDs.`,
    };
  }

  const contentHash = buildContentHash(
    hospitalId,
    payload.department,
    payload.visit_month,
    payload.pros,
    payload.cautions,
  );
  const existing = getAllReviews();
  if (existing.some((r) => r.content_hash === contentHash)) {
    return {
      ok: false,
      error: 'Duplicate report rejected cleanly by anti-spam content-hash check.',
    };
  }

  const isVerifiedKiosk = Boolean(payload.session_id && payload.session_id.trim().length >= 8);
  const newReview: CommunityReview = {
    review_id: `offline-rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    hospital_id: hospitalId,
    verification_tier: isVerifiedKiosk ? 'verified_kiosk_visit' : 'peer_reviewed_contributor',
    session_id: isVerifiedKiosk ? payload.session_id ?? null : null,
    reviewer_alias: payload.reviewer_alias.trim().slice(0, 48) || 'Caregiver Family',
    visit_month: payload.visit_month,
    department: payload.department.trim() || 'General Medicine',
    overall_rating: payload.overall_rating,
    wait_time_minutes: payload.wait_time_minutes,
    hygiene_rating: payload.hygiene_rating,
    billing_transparency_rating: payload.billing_transparency_rating,
    staff_respect_rating: payload.staff_respect_rating,
    swasthya_sathi_honored: payload.swasthya_sathi_honored ?? null,
    pmjay_honored: payload.pmjay_honored ?? null,
    oop_cost_inr: typeof payload.oop_cost_inr === 'number' ? payload.oop_cost_inr : null,
    pros: payload.pros.trim(),
    cautions: payload.cautions.trim(),
    content_hash: contentHash,
    author_fingerprint: computeStableHash(`local-browser:${hospitalId}`),
    helpful_count: 0,
    created_at: new Date().toISOString(),
  };

  const state = readLocalCommunityState();
  state.addedReviews = [newReview, ...state.addedReviews].slice(0, 50);
  writeLocalCommunityState(state);

  const detail = getFallbackHospitalDetail(hospitalId);
  if (!detail) {
    return { ok: false, error: 'Selected hospital not found in regional catalog.' };
  }
  return {
    ok: true,
    review: newReview,
    updated_hospital: detail.hospital,
  };
}

export function upvoteFallbackReview(reviewId: string): CommunityReview | null {
  const all = getAllReviews();
  const target = all.find((r) => r.review_id === reviewId);
  if (!target) return null;

  const nextCount = (target.helpful_count ?? 0) + 1;
  const state = readLocalCommunityState();
  state.helpfulOverrides[reviewId] = nextCount;
  writeLocalCommunityState(state);
  return { ...target, helpful_count: nextCount };
}
