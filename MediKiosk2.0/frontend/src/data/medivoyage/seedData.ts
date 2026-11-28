export interface DestinationItem {
  countryCode: string;
  countryName: string;
  slug: string;
  capital: string;
  flag: string;
  savingsVsUs: number;
  jciCount: number;
  nabhCount?: number;
  visaSummary: string;
  visaProcessingHours: number;
  currency: string;
  climateInfo: string;
  popularSpecialties: string[];
  description: string;
  topAirport: string;
  flightTimeFromNy: string;
  flightTimeFromLondon: string;
}

export interface CostComparisonRow {
  country: string;
  flag: string;
  costUsd: number;
  savingsVsUsPct: number;
  waitingDays: number;
}

export interface ProcedureFaq {
  question: string;
  answer: string;
}

export interface TreatmentItem {
  treatmentId: string;
  slug: string;
  title: string;
  category: string;
  description: string;
  fullOverview: string;
  typicalDurationDays: number;
  costRangeUsdMin: number;
  costRangeUsdMax: number;
  popularDestinations: string[];
  recoveryTimeWeeks: number;
  successRatePercentage: number;
  costComparison: CostComparisonRow[];
  faqs: ProcedureFaq[];
  keyInclusions: string[];
}

export interface HospitalItem {
  providerId: string;
  name: string;
  slug: string;
  country: string;
  city: string;
  address: string;
  accreditations: string[];
  specialties: string[];
  departments: string[];
  languages: string[];
  bedCount: number;
  establishedYear: number;
  internationalDesk: boolean;
  rating: number;
  reviewCount: number;
  description: string;
  doctorCount: number;
  image: string;
  phone: string;
  email: string;
}

export interface DoctorItem {
  doctorId: string;
  fullName: string;
  slug: string;
  degrees: string[];
  department: string;
  subSpecialty: string;
  clinicalInterests: string[];
  experienceYears: number;
  surgeryCount: number;
  languages: string[];
  seniorityTier: string;
  rating: number;
  reviewCount: number;
  consultationFeeUsd: number;
  hospitalAffiliation: string;
  hospitalSlug: string;
  country: string;
  city: string;
  opdSchedule: string;
  image: string;
}

export interface PackageItem {
  packageId: string;
  slug: string;
  title: string;
  treatmentName: string;
  category: string;
  hospitalName: string;
  hospitalSlug: string;
  country: string;
  city: string;
  durationDays: number;
  priceUsd: number;
  originalUsPriceUsd: number;
  savingsPct: number;
  roomType: string;
  inclusions: string[];
  exclusions: string[];
  terms: string;
}

export interface ReviewItem {
  reviewId: string;
  patientName: string;
  patientCountry: string;
  patientFlag: string;
  destinationCountry: string;
  destinationFlag: string;
  hospitalName: string;
  treatmentTitle: string;
  ratingOverall: number;
  ratingTreatment: number;
  ratingFacilities: number;
  ratingCommunication: number;
  ratingValue: number;
  title: string;
  content: string;
  date: string;
  isVerified: boolean;
  providerResponse?: string;
}

export interface BlogArticleItem {
  articleId: string;
  slug: string;
  title: string;
  category: string;
  author: string;
  authorRole: string;
  publishedDate: string;
  readTimeMinutes: number;
  summary: string;
  contentMarkdown: string;
  tags: string[];
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. DESTINATIONS
// ─────────────────────────────────────────────────────────────────────────────

export const SEED_DESTINATIONS: DestinationItem[] = [
  {
    countryCode: 'IN',
    countryName: 'India',
    slug: 'india',
    capital: 'New Delhi',
    flag: '🇮🇳',
    savingsVsUs: 75,
    jciCount: 41,
    nabhCount: 1200,
    visaSummary: 'e-Medical Visa (triple entry, 60-day validity, granted in 72-96h with hospital invitation letter). Extendable up to 1 year.',
    visaProcessingHours: 72,
    currency: 'INR',
    climateInfo: 'Best travel window: October to March. Mild winter conditions across Delhi NCR, Chennai, Mumbai, and Bangalore.',
    popularSpecialties: ['Cardiac Surgery', 'Orthopedics & Joint Replacement', 'Oncology & Bone Marrow', 'Robotic Surgery', 'Ayurvedic Wellness'],
    description: 'World-renowned medical hub performing over 200,000 cross-border complex surgeries annually with elite English-speaking faculty trained at Harvard, Stanford, and Oxford.',
    topAirport: 'DEL (Indira Gandhi Int’l) / BLR (Kempegowda) / MAA (Chennai)',
    flightTimeFromNy: '14h direct (DEL)',
    flightTimeFromLondon: '8.5h direct (DEL/BOM)',
  },
  {
    countryCode: 'TH',
    countryName: 'Thailand',
    slug: 'thailand',
    capital: 'Bangkok',
    flag: '🇹🇭',
    savingsVsUs: 70,
    jciCount: 66,
    visaSummary: '90-day Medical Treatment Visa (Non-MT) or 30-day visa exemption on arrival with fast-track immigration hospital escort.',
    visaProcessingHours: 48,
    currency: 'THB',
    climateInfo: 'Tropical savanna. Best visiting months are November through February when humidity drops and temperatures hover around 28°C.',
    popularSpecialties: ['Cosmetic & Reconstructive', 'Dental Implants', 'Cardiology', 'Integrative Wellness & Longevity', 'Orthopedics'],
    description: 'Pioneer of medical tourism combining five-star luxury recovery suites with cutting-edge JCI quaternary hospital networks.',
    topAirport: 'BKK (Suvarnabhumi) / DMK (Don Mueang) / HKT (Phuket)',
    flightTimeFromNy: '19h (1-stop)',
    flightTimeFromLondon: '11.5h direct',
  },
  {
    countryCode: 'TR',
    countryName: 'Turkey',
    slug: 'turkey',
    capital: 'Ankara',
    flag: '🇹🇷',
    savingsVsUs: 68,
    jciCount: 38,
    visaSummary: 'e-Visa available in 3 minutes online for 100+ countries; healthcare corridor fast-track border clearance at Istanbul Airport.',
    visaProcessingHours: 24,
    currency: 'TRY',
    climateInfo: 'Mediterranean and continental climate. Ideal spring (April–June) and autumn (September–November) post-op recovery seasons.',
    popularSpecialties: ['Hair Restoration', 'Aesthetic Surgery', 'Ophthalmology & Lasik', 'Organ Transplantation', 'Bariatric Surgery'],
    description: 'Strategic Euro-Asian crossroads with 38 JCI-accredited medical centers serving over 1.2 million international patients annually.',
    topAirport: 'IST (Istanbul Int’l) / SAW (Sabiha Gökçen)',
    flightTimeFromNy: '9.5h direct (IST)',
    flightTimeFromLondon: '3.5h direct (IST)',
  },
  {
    countryCode: 'AE',
    countryName: 'United Arab Emirates',
    slug: 'uae',
    capital: 'Abu Dhabi',
    flag: '🇦🇪',
    savingsVsUs: 50,
    jciCount: 80,
    visaSummary: 'Dubai/Abu Dhabi Health Tourism Visa (90-day multiple entry permit with single companion visa issued in 48 hours).',
    visaProcessingHours: 48,
    currency: 'AED',
    climateInfo: 'Sunny year-round. Modern indoor climate-controlled medical cities. Best outdoor visits between November and April.',
    popularSpecialties: ['Pediatric Surgery', 'Rehabilitation', 'Sports Medicine', 'Regenerative Medicine', 'Oncology'],
    description: 'Ultra-modern healthcare destination featuring Cleveland Clinic, Mayo Clinic, and Burjeel Health complexes with zero language barriers.',
    topAirport: 'DXB (Dubai Int’l) / AUH (Zayed Int’l)',
    flightTimeFromNy: '12.5h direct (DXB)',
    flightTimeFromLondon: '7h direct (DXB)',
  },
  {
    countryCode: 'MY',
    countryName: 'Malaysia',
    slug: 'malaysia',
    capital: 'Kuala Lumpur',
    flag: '🇲🇾',
    savingsVsUs: 72,
    jciCount: 18,
    visaSummary: 'Malaysia Healthcare Travel Council (MHTC) VIP green lane with concierge airport lounge and fast-track electronic medical pass.',
    visaProcessingHours: 48,
    currency: 'MYR',
    climateInfo: 'Tropical warm climate year-round with gentle ocean breezes in Penang and Kuala Lumpur lush valley breezes.',
    popularSpecialties: ['Cardiology', 'Fertility & IVF', 'Orthopedics', 'Health Screening Packages', 'Dentistry'],
    description: 'Government-backed medical tourism ecosystem with stringently regulated medical pricing caps and fluent English-speaking care teams.',
    topAirport: 'KUL (Kuala Lumpur Int’l) / PEN (Penang Int’l)',
    flightTimeFromNy: '20h (1-stop)',
    flightTimeFromLondon: '13h direct',
  },
  {
    countryCode: 'MX',
    countryName: 'Mexico',
    slug: 'mexico',
    capital: 'Mexico City',
    flag: '🇲🇽',
    savingsVsUs: 65,
    jciCount: 12,
    visaSummary: 'Visa-free entry for up to 180 days for US, Canadian, UK, and Schengen passport holders with standard FMM tourist form.',
    visaProcessingHours: 1,
    currency: 'MXN',
    climateInfo: 'Pleasant year-round weather in Tijuana, Monterrey, Guadalajara, and Mexico City temperate central plateaus.',
    popularSpecialties: ['Bariatric Surgery', 'Dental Restoration', 'Orthopedics', 'Plastic Surgery', 'Stem Cell Therapy'],
    description: 'Convenient nearshore destination for North American patients with drive-across border access and non-stop domestic flights.',
    topAirport: 'MEX (Mexico City) / TIJ (Tijuana) / CUN (Cancun)',
    flightTimeFromNy: '4.5h direct (MEX)',
    flightTimeFromLondon: '11h direct (MEX)',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// 2. TREATMENTS
// ─────────────────────────────────────────────────────────────────────────────

export const SEED_TREATMENTS: TreatmentItem[] = [
  {
    treatmentId: 'tx_cabg',
    slug: 'coronary-artery-bypass-graft-cabg',
    title: 'Coronary Artery Bypass Graft (CABG)',
    category: 'cardiac',
    description: 'Surgical revascularization restoring blood flow to ischemic myocardium using off-pump (beating-heart) or endoscopic vessel harvesting.',
    fullOverview: 'CABG is a major surgical procedure used to treat severe coronary heart disease. Arteries or veins from elsewhere in the patient’s body are grafted to bypass narrowed coronary arteries. Our international centers specialize in beating-heart (off-pump) CABG and robotic minimally invasive direct coronary bypass (MIDCAB), eliminating the heart-lung machine and reducing recovery hospital stay to 7–8 days.',
    typicalDurationDays: 8,
    costRangeUsdMin: 5200,
    costRangeUsdMax: 9800,
    popularDestinations: ['India', 'Thailand', 'Turkey'],
    recoveryTimeWeeks: 6,
    successRatePercentage: 98.7,
    keyInclusions: ['Beating-heart surgeon fees', '7-8 nights private room & ICU', 'Pre-op angiography & CT', 'Post-op cardiac rehab consultation'],
    costComparison: [
      { country: 'United States', flag: '🇺🇸', costUsd: 115000, savingsVsUsPct: 0, waitingDays: 45 },
      { country: 'United Kingdom', flag: '🇬🇧', costUsd: 38000, savingsVsUsPct: 67, waitingDays: 90 },
      { country: 'India', flag: '🇮🇳', costUsd: 6200, savingsVsUsPct: 94, waitingDays: 3 },
      { country: 'Thailand', flag: '🇹🇭', costUsd: 14500, savingsVsUsPct: 87, waitingDays: 5 },
      { country: 'Turkey', flag: '🇹🇷', costUsd: 11800, savingsVsUsPct: 90, waitingDays: 4 },
      { country: 'UAE', flag: '🇦🇪', costUsd: 28000, savingsVsUsPct: 75, waitingDays: 5 },
    ],
    faqs: [
      { question: 'When is it safe to fly back home after CABG?', answer: 'Most international cardiothoracic surgeons approve commercial flights 14–21 days post-op after a final echocardiogram and flight clearance fit-to-fly certificate.' },
      { question: 'What is beating-heart (off-pump) surgery?', answer: 'In off-pump surgery, the surgeon operates while the heart is still pumping blood, eliminating the need for a bypass machine and significantly reducing post-op cognitive complications.' },
      { question: 'Do international hospitals accept medical reports from my home doctor?', answer: 'Yes, your uploaded angiogram, ECG, and blood panels are reviewed by the surgical chief prior to travel to confirm your personalized surgical blueprint.' },
    ],
  },
  {
    treatmentId: 'tx_tkr',
    slug: 'total-knee-replacement-tkr',
    title: 'Total Knee Replacement (TKR - Robotic & Navigation)',
    category: 'orthopedic',
    description: 'Precision robotic-assisted joint arthroplasty utilizing Mako or Rosa robotic systems for sub-millimeter alignment and rapid mobilization.',
    fullOverview: 'Total Knee Replacement replaces diseased articular cartilage with state-of-the-art biocompatible titanium/cobalt chrome femoral components and ultra-high-molecular-weight polyethylene inserts. Our partner centers leverage CT-free optical navigation or 3D robotic guidance, allowing patients to stand and walk with a walker within 6–12 hours of surgery.',
    typicalDurationDays: 5,
    costRangeUsdMin: 4500,
    costRangeUsdMax: 7800,
    popularDestinations: ['India', 'Thailand', 'Malaysia'],
    recoveryTimeWeeks: 4,
    successRatePercentage: 99.1,
    keyInclusions: ['FDA-approved Zimmer/Stryker implant', 'Robotic Mako/Rosa navigation', 'Daily in-hospital physiotherapy', 'Compression garment & walker'],
    costComparison: [
      { country: 'United States', flag: '🇺🇸', costUsd: 48000, savingsVsUsPct: 0, waitingDays: 60 },
      { country: 'United Kingdom', flag: '🇬🇧', costUsd: 19500, savingsVsUsPct: 59, waitingDays: 180 },
      { country: 'India', flag: '🇮🇳', costUsd: 5200, savingsVsUsPct: 89, waitingDays: 2 },
      { country: 'Thailand', flag: '🇹🇭', costUsd: 11200, savingsVsUsPct: 76, waitingDays: 3 },
      { country: 'Malaysia', flag: '🇲🇾', costUsd: 7800, savingsVsUsPct: 83, waitingDays: 3 },
      { country: 'Mexico', flag: '🇲🇽', costUsd: 9500, savingsVsUsPct: 80, waitingDays: 4 },
    ],
    faqs: [
      { question: 'How long do modern knee implants last?', answer: 'Modern high-crosslinked polyethylene and titanium implants have documented survivorship of over 20–25 years in 90%+ of active patients.' },
      { question: 'Can both knees be operated in a single trip?', answer: 'Yes, bilateral simultaneous knee replacement is routinely conducted in eligible patients under 75 years with good cardiovascular clearance, saving travel costs.' },
    ],
  },
  {
    treatmentId: 'tx_dental_implants',
    slug: 'all-on-4-full-mouth-dental-implants',
    title: 'All-on-4 / All-on-6 Full Arch Dental Implants',
    category: 'dental',
    description: 'Immediate-load full arch rehabilitation using Nobel Biocare or Straumann titanium implants and CAD/CAM milled monolithic zirconia prosthetics.',
    fullOverview: 'The All-on-4 technique is a cost-effective, graftless solution that provides patients with a fixed full-arch prosthesis on four implants on the day of surgery. 3D cone-beam computed tomography (CBCT) guides guided flapless surgery with zero nerve impairment and permanent fixed bite.',
    typicalDurationDays: 6,
    costRangeUsdMin: 3200,
    costRangeUsdMax: 6800,
    popularDestinations: ['Thailand', 'Turkey', 'Mexico', 'India'],
    recoveryTimeWeeks: 2,
    successRatePercentage: 98.2,
    keyInclusions: ['Nobel Biocare or Straumann implants', 'Pre-op 3D CBCT digital scan', 'Temporary fixed bridge same day', 'Permanent CAD/CAM zirconia arch'],
    costComparison: [
      { country: 'United States', flag: '🇺🇸', costUsd: 32000, savingsVsUsPct: 0, waitingDays: 21 },
      { country: 'United Kingdom', flag: '🇬🇧', costUsd: 18500, savingsVsUsPct: 42, waitingDays: 30 },
      { country: 'India', flag: '🇮🇳', costUsd: 3800, savingsVsUsPct: 88, waitingDays: 1 },
      { country: 'Thailand', flag: '🇹🇭', costUsd: 5500, savingsVsUsPct: 82, waitingDays: 2 },
      { country: 'Turkey', flag: '🇹🇷', costUsd: 4200, savingsVsUsPct: 86, waitingDays: 1 },
      { country: 'Mexico', flag: '🇲🇽', costUsd: 6200, savingsVsUsPct: 80, waitingDays: 2 },
    ],
    faqs: [
      { question: 'Do I get teeth on the very first day?', answer: 'Yes. With immediate load technology, you receive high-density aesthetic acrylic temporary teeth on day one, followed by the permanent zirconia arch after osseointegration.' },
      { question: 'Is bone grafting necessary?', answer: 'The All-on-4 protocol specifically tilts posterior implants up to 45 degrees, bypassing the maxillary sinus or inferior alveolar nerve without bone grafting in 95% of cases.' },
    ],
  },
  {
    treatmentId: 'tx_ivf',
    slug: 'ivf-icsi-fertility-treatment',
    title: 'In Vitro Fertilization (IVF with ICSI & PGT-A)',
    category: 'fertility',
    description: 'Comprehensive assisted reproduction cycles with intracytoplasmic sperm injection, blastocyst vitrification, and preimplantation genetic testing.',
    fullOverview: 'Our partner embryology labs are equipped with time-lapse incubators (EmbryoScope) and next-generation sequencing (NGS) for aneuploidy screening. High success rates exceed international benchmarks across all age brackets with personalized stimulation protocols.',
    typicalDurationDays: 14,
    costRangeUsdMin: 3400,
    costRangeUsdMax: 6500,
    popularDestinations: ['India', 'Turkey', 'Malaysia', 'UAE'],
    recoveryTimeWeeks: 1,
    successRatePercentage: 68.5,
    keyInclusions: ['Ovarian stimulation monitoring', 'Ultrasound-guided egg retrieval', 'ICSI sperm microinjection', 'Blastocyst culture & transfer', '1-year embryo cryopreservation'],
    costComparison: [
      { country: 'United States', flag: '🇺🇸', costUsd: 24000, savingsVsUsPct: 0, waitingDays: 30 },
      { country: 'United Kingdom', flag: '🇬🇧', costUsd: 12000, savingsVsUsPct: 50, waitingDays: 60 },
      { country: 'India', flag: '🇮🇳', costUsd: 3500, savingsVsUsPct: 85, waitingDays: 2 },
      { country: 'Turkey', flag: '🇹🇷', costUsd: 4200, savingsVsUsPct: 82, waitingDays: 3 },
      { country: 'Malaysia', flag: '🇲🇾', costUsd: 4800, savingsVsUsPct: 80, waitingDays: 3 },
    ],
    faqs: [
      { question: 'How many days do we need to stay in the country?', answer: 'A typical cycle takes 12–16 days starting from Day 2 of the menstrual cycle through to egg retrieval and fresh embryo transfer.' },
      { question: 'Can PGT-A testing be done for chromosomal screening?', answer: 'Yes, biopsies are performed on Day 5/6 trophectoderm and tested using NGS, ensuring only euploid embryos with the highest implantation potential are transferred.' },
    ],
  },
  {
    treatmentId: 'tx_oncology_bmt',
    slug: 'bone-marrow-transplant-allogeneic-autologous',
    title: 'Bone Marrow / Stem Cell Transplant (BMT)',
    category: 'oncology',
    description: 'Curative allogeneic or autologous hematopoietic stem cell transplantation with HEPA-filtered positive pressure laminar airflow ICU suites.',
    fullOverview: 'For acute leukemias, aplastic anemia, lymphomas, and multiple myeloma, our specialized transplant centers provide full HLA typing, matched sibling/unrelated donor harvesting, conditioning chemotherapy, and dedicated post-transplant infectious disease isolation with zero-compromise survival rates.',
    typicalDurationDays: 30,
    costRangeUsdMin: 22000,
    costRangeUsdMax: 38000,
    popularDestinations: ['India', 'Turkey', 'Singapore'],
    recoveryTimeWeeks: 12,
    successRatePercentage: 88.0,
    keyInclusions: ['Pre-transplant HLA high-resolution typing', 'Conditioning chemotherapy protocol', 'Stem cell harvest and infusion', '25+ days positive-pressure HEPA isolation', 'Daily transfusion and antibiotic support'],
    costComparison: [
      { country: 'United States', flag: '🇺🇸', costUsd: 350000, savingsVsUsPct: 0, waitingDays: 60 },
      { country: 'United Kingdom', flag: '🇬🇧', costUsd: 140000, savingsVsUsPct: 60, waitingDays: 120 },
      { country: 'India', flag: '🇮🇳', costUsd: 26000, savingsVsUsPct: 92, waitingDays: 7 },
      { country: 'Turkey', flag: '🇹🇷', costUsd: 45000, savingsVsUsPct: 87, waitingDays: 10 },
      { country: 'Singapore', flag: '🇸🇬', costUsd: 95000, savingsVsUsPct: 72, waitingDays: 14 },
    ],
    faqs: [
      { question: 'How is a matched donor found?', answer: 'Transplant centers access global registries including DATRI, Be The Match (NMDP), and DKMS with high-resolution 10/10 HLA matching.' },
      { question: 'How long must the patient remain near the hospital after discharge?', answer: 'Patients usually remain in a nearby sterilized serviced apartment for 30–60 days post-discharge for weekly chimeric PCR and graft monitoring.' },
    ],
  },
  {
    treatmentId: 'tx_spine',
    slug: 'minimally-invasive-spine-fusion-mis-tlif',
    title: 'Minimally Invasive Spine Fusion (MIS-TLIF)',
    category: 'neuro',
    description: 'Percutaneous transforaminal lumbar interbody fusion utilizing tubular retractors, 3D intraoperative O-Arm navigation, and neuromonitoring.',
    fullOverview: 'Indicated for spondylolisthesis, recurrent disc herniation, and spinal stenosis. MIS-TLIF preserves paraspinous muscle integrity, results in minimal blood loss (<50ml), and reduces postoperative pain with rapid restoration of spinal balance.',
    typicalDurationDays: 5,
    costRangeUsdMin: 5500,
    costRangeUsdMax: 9200,
    popularDestinations: ['India', 'Thailand', 'Turkey', 'Germany'],
    recoveryTimeWeeks: 4,
    successRatePercentage: 96.8,
    keyInclusions: ['FDA-approved titanium cage & pedicle screws', 'Intraoperative neuro-monitoring (IONM)', 'O-arm 3D imaging navigation', 'Lumbar support brace & physical therapy'],
    costComparison: [
      { country: 'United States', flag: '🇺🇸', costUsd: 82000, savingsVsUsPct: 0, waitingDays: 45 },
      { country: 'United Kingdom', flag: '🇬🇧', costUsd: 32000, savingsVsUsPct: 60, waitingDays: 120 },
      { country: 'India', flag: '🇮🇳', costUsd: 6800, savingsVsUsPct: 91, waitingDays: 2 },
      { country: 'Thailand', flag: '🇹🇭', costUsd: 13500, savingsVsUsPct: 83, waitingDays: 3 },
      { country: 'Turkey', flag: '🇹🇷', costUsd: 9800, savingsVsUsPct: 88, waitingDays: 3 },
    ],
    faqs: [
      { question: 'How small is the surgical incision?', answer: 'Through two small incisions of approximately 2 cm each, specialized tubular retractors allow the surgeon to reach the spine without cutting muscles.' },
      { question: 'Will I be able to walk immediately after surgery?', answer: 'Most patients are encouraged to ambulate with assistance within 24 hours of surgery.' },
    ],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// 3. HOSPITALS
// ─────────────────────────────────────────────────────────────────────────────

export const SEED_HOSPITALS: HospitalItem[] = [
  {
    providerId: 'hosp_apollo_chennai',
    name: 'Apollo Hospitals Greams Road',
    slug: 'apollo-hospitals-chennai',
    country: 'India',
    city: 'Chennai',
    address: '21 Greams Lane, Off Greams Road, Thousand Lights, Chennai 600006',
    accreditations: ['JCI', 'NABH', 'NABL', 'ISO 9001'],
    specialties: ['Cardiology & CTVS', 'Orthopedics', 'Oncology', 'Organ Transplants', 'Neurology'],
    departments: ['Cardiothoracic Surgery', 'Surgical Oncology', 'Joint Replacement Institute', 'Nephrology & Renal Transplant', 'Advanced Robotic Surgery'],
    languages: ['English', 'Hindi', 'Tamil', 'Arabic', 'French', 'Russian'],
    bedCount: 650,
    establishedYear: 1983,
    internationalDesk: true,
    rating: 4.9,
    reviewCount: 1420,
    doctorCount: 42,
    description: 'Flagship quaternary care hospital of Apollo Group. Over 170,000 heart surgeries performed. Recognized globally as one of the world’s foremost centers for beating-heart bypass and multi-organ transplants.',
    image: 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=800&q=80',
    phone: '+91 44 2829 0200',
    email: 'international_chennai@apollohospitals.com',
  },
  {
    providerId: 'hosp_medanta_gurgaon',
    name: 'Medanta - The Medicity',
    slug: 'medanta-the-medicity-gurgaon',
    country: 'India',
    city: 'Gurgaon (Delhi NCR)',
    address: 'Sector 38, Gurugram, Haryana 122001 (20 mins from Delhi International Airport)',
    accreditations: ['JCI', 'NABH', 'NABL'],
    specialties: ['Heart Institute', 'Bone & Joint Institute', 'Cancer Institute', 'Liver & Biliary Sciences', 'Neurosciences'],
    departments: ['Cardiothoracic & Vascular', 'Orthopedic Arthroplasty', 'Medical & Surgical Oncology', 'Living Donor Liver Transplant', 'Interventional Neuroradiology'],
    languages: ['English', 'Hindi', 'Arabic', 'Russian', 'Bengali', 'Uzbek'],
    bedCount: 1250,
    establishedYear: 2009,
    internationalDesk: true,
    rating: 4.8,
    reviewCount: 1890,
    doctorCount: 85,
    description: 'Founded by world-renowned heart surgeon Dr. Naresh Trehan. Spanning 43 acres with 45 operating rooms, Medanta combines compassionate patient care with groundbreaking clinical research.',
    image: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=80',
    phone: '+91 124 414 1414',
    email: 'international@medanta.org',
  },
  {
    providerId: 'hosp_bumrungrad_bangkok',
    name: 'Bumrungrad International Hospital',
    slug: 'bumrungrad-international-hospital',
    country: 'Thailand',
    city: 'Bangkok',
    address: '33 Sukhumvit 3, Khlong Toei Nuea, Watthana, Bangkok 10110',
    accreditations: ['JCI', 'GHA (Global Healthcare Accreditation)', 'HA Thailand'],
    specialties: ['Cardiology', 'Robotic Surgery', 'Orthopedics', 'Digestive Disease', 'Aesthetic & Longevity'],
    departments: ['Heart Center', 'Joint Replacement Center', 'Horizon Regional Cancer Center', 'VitalLife Scientific Wellness Center', 'Digestive Disease Clinic'],
    languages: ['English', 'Thai', 'Arabic', 'Japanese', 'Mandarin', 'German'],
    bedCount: 580,
    establishedYear: 1980,
    internationalDesk: true,
    rating: 4.9,
    reviewCount: 2450,
    doctorCount: 120,
    description: 'One of the largest private multi-specialty hospitals in Southeast Asia. Over 500,000 international patients treated annually from 190+ countries. 5-star hotel ambiance with world-class clinical precision.',
    image: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=800&q=80',
    phone: '+66 2 066 8888',
    email: 'info@bumrungrad.com',
  },
  {
    providerId: 'hosp_memorial_sisli',
    name: 'Memorial Sisli Hospital',
    slug: 'memorial-sisli-hospital-istanbul',
    country: 'Turkey',
    city: 'Istanbul',
    address: 'Piyalepasa Bulvari, 34385 Sisli, Istanbul',
    accreditations: ['JCI', 'ISO 9001', 'ISO 27001'],
    specialties: ['Cardiovascular Surgery', 'IVF & Genetics', 'Organ Transplantation', 'Oncology', 'Spine & Neurosurgery'],
    departments: ['Cardiology Department', 'Reproductive Genetics Center', 'Bone Marrow Transplantation Unit', 'Robotic Spine Surgery', 'Minimally Invasive Onco-Surgery'],
    languages: ['English', 'Turkish', 'Arabic', 'Russian', 'German', 'French'],
    bedCount: 252,
    establishedYear: 2000,
    internationalDesk: true,
    rating: 4.8,
    reviewCount: 980,
    doctorCount: 50,
    description: 'First hospital in Turkey to achieve JCI accreditation. Celebrated globally for pioneering IVF techniques and kidney/liver transplants with exceptional 99%+ surgical survival rates.',
    image: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=800&q=80',
    phone: '+90 212 314 6666',
    email: 'international@memorial.com.tr',
  },
  {
    providerId: 'hosp_burjeel_abudhabi',
    name: 'Burjeel Medical City',
    slug: 'burjeel-medical-city-abu-dhabi',
    country: 'United Arab Emirates',
    city: 'Abu Dhabi',
    address: '28th Street, Mohamed Bin Zayed City, Abu Dhabi',
    accreditations: ['JCI', 'ESMO Designated Center of Integrated Oncology'],
    specialties: ['Comprehensive Cancer Center', 'Fetal Medicine', 'Complex Orthopedics', 'Pediatrics & Neonatology', 'Physiotherapy & Rehabilitation'],
    departments: ['Medical Oncology', 'Pediatric Intensive Care', 'Advanced Robotic Surgery', 'Adult Bone Marrow Transplant', 'Cardiopulmonary Care'],
    languages: ['English', 'Arabic', 'Hindi', 'Urdu', 'Tagalog', 'French'],
    bedCount: 400,
    establishedYear: 2020,
    internationalDesk: true,
    rating: 4.8,
    reviewCount: 640,
    doctorCount: 45,
    description: 'State-of-the-art 1.2 million sq. ft. quaternary medical center offering advanced oncology, bone marrow transplants, and minimally invasive surgeries in a luxurious healing environment.',
    image: 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&w=800&q=80',
    phone: '+971 2 614 9999',
    email: 'concierge@burjeelmedicalcity.com',
  },
  {
    providerId: 'hosp_prince_court_kl',
    name: 'Prince Court Medical Centre',
    slug: 'prince-court-medical-centre-kuala-lumpur',
    country: 'Malaysia',
    city: 'Kuala Lumpur',
    address: '39 Jalan Kia Peng, 50450 Kuala Lumpur',
    accreditations: ['JCI', 'MSQH (Malaysian Society for Quality in Health)'],
    specialties: ['Interventional Cardiology', 'IVF & Reproductive Health', 'Orthopedic Surgery', 'Burn Unit', 'Health Screening'],
    departments: ['Heart & Lung Center', 'Joint Replacement Institute', 'Comprehensive Fertility Clinic', 'Medical Day Surgery', 'Executive Wellness'],
    languages: ['English', 'Malay', 'Mandarin', 'Cantonese', 'Indonesian', 'Arabic'],
    bedCount: 270,
    establishedYear: 2007,
    internationalDesk: true,
    rating: 4.9,
    reviewCount: 820,
    doctorCount: 38,
    description: 'Ranked repeatedly among the top medical travel hospitals worldwide by MTQUA. Located in the diplomatic heart of Kuala Lumpur with dedicated international concierge suites.',
    image: 'https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=800&q=80',
    phone: '+60 3 2160 0000',
    email: 'corporate.affairs@princecourt.com',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// 4. DOCTORS
// ─────────────────────────────────────────────────────────────────────────────

export const SEED_DOCTORS: DoctorItem[] = [
  {
    doctorId: 'doc_trehan',
    fullName: 'Dr. Naresh Trehan',
    slug: 'dr-naresh-trehan',
    degrees: ['MBBS', 'MS (Surgery)', 'Diplomate American Board of Cardiothoracic Surgery'],
    department: 'Cardiology',
    subSpecialty: 'Cardiovascular & Cardiothoracic Surgery',
    clinicalInterests: ['Beating-Heart CABG', 'Minimally Invasive Cardiac Surgery', 'Aortic Aneurysm Repair', 'Heart Failure Therapeutics'],
    experienceYears: 42,
    surgeryCount: 48000,
    languages: ['English', 'Hindi', 'Punjabi'],
    seniorityTier: 'Chairman & Chief Cardiac Surgeon',
    rating: 4.95,
    reviewCount: 1420,
    consultationFeeUsd: 120,
    hospitalAffiliation: 'Medanta - The Medicity',
    hospitalSlug: 'medanta-the-medicity-gurgaon',
    country: 'India',
    city: 'Gurgaon',
    opdSchedule: 'Mon, Wed, Fri: 10:00 - 15:00',
    image: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=400&q=80',
  },
  {
    doctorId: 'doc_sengottuvelu',
    fullName: 'Dr. Sengottuvelu G',
    slug: 'dr-sengottuvelu-g',
    degrees: ['MBBS', 'MD', 'DM (Cardiology)', 'FSCAI (USA)', 'FACC (USA)'],
    department: 'Cardiology',
    subSpecialty: 'Interventional Cardiology & Structural Heart',
    clinicalInterests: ['TAVI / TAVR', 'Complex Bifurcation PCI', 'Rotablation', 'Left Main Stenting'],
    experienceYears: 25,
    surgeryCount: 22000,
    languages: ['English', 'Tamil', 'Hindi', 'Telugu'],
    seniorityTier: 'Senior Consultant & Director of Interventional Cardiology',
    rating: 4.9,
    reviewCount: 890,
    consultationFeeUsd: 85,
    hospitalAffiliation: 'Apollo Hospitals Greams Road',
    hospitalSlug: 'apollo-hospitals-chennai',
    country: 'India',
    city: 'Chennai',
    opdSchedule: 'Tue, Thu, Sat: 09:00 - 14:00',
    image: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=400&q=80',
  },
  {
    doctorId: 'doc_rajgopal',
    fullName: 'Dr. Ashok Rajgopal',
    slug: 'dr-ashok-rajgopal',
    degrees: ['MS (Ortho)', 'MCh (Ortho - Liverpool)', 'FRCS (England)'],
    department: 'Orthopedics',
    subSpecialty: 'Joint Arthroplasty & Robotic Knee Replacement',
    clinicalInterests: ['Mako Robotic Knee Replacement', 'Complex Revision Arthroplasty', 'MIS Total Hip Replacement'],
    experienceYears: 38,
    surgeryCount: 32000,
    languages: ['English', 'Hindi'],
    seniorityTier: 'Chairman of Orthopedic Institute',
    rating: 4.9,
    reviewCount: 1100,
    consultationFeeUsd: 110,
    hospitalAffiliation: 'Medanta - The Medicity',
    hospitalSlug: 'medanta-the-medicity-gurgaon',
    country: 'India',
    city: 'Gurgaon',
    opdSchedule: 'Mon - Thu: 09:30 - 13:30',
    image: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80',
  },
  {
    doctorId: 'doc_boonchai',
    fullName: 'Dr. Boonchai Kowsuvon',
    slug: 'dr-boonchai-kowsuvon',
    degrees: ['MD (Chulalongkorn)', 'Diploma Thai Board of Orthopedic Surgery', 'Spine Fellowship (USA)'],
    department: 'Orthopedics',
    subSpecialty: 'Spine Surgery & Endoscopic Discectomy',
    clinicalInterests: ['Full Endoscopic Spine Surgery', 'Minimally Invasive Spine Fusion', 'Cervical Disc Replacement'],
    experienceYears: 28,
    surgeryCount: 16500,
    languages: ['English', 'Thai'],
    seniorityTier: 'Chief of Spine Institute',
    rating: 4.88,
    reviewCount: 740,
    consultationFeeUsd: 130,
    hospitalAffiliation: 'Bumrungrad International Hospital',
    hospitalSlug: 'bumrungrad-international-hospital',
    country: 'Thailand',
    city: 'Bangkok',
    opdSchedule: 'Mon, Wed, Fri: 13:00 - 18:00',
    image: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=400&q=80',
  },
  {
    doctorId: 'doc_aksoy',
    fullName: 'Dr. Murat Aksoy',
    slug: 'dr-murat-aksoy',
    degrees: ['MD (Istanbul Univ)', 'EBQS-Vasc (European Board of Vascular Surgery)'],
    department: 'Cardiology',
    subSpecialty: 'Vascular & Endovascular Surgery',
    clinicalInterests: ['Endovascular Aneurysm Repair (EVAR)', 'Peripheral Arterial Disease', 'Venous Interventions'],
    experienceYears: 24,
    surgeryCount: 14000,
    languages: ['English', 'Turkish', 'French'],
    seniorityTier: 'Head of Cardiovascular Surgery',
    rating: 4.85,
    reviewCount: 520,
    consultationFeeUsd: 100,
    hospitalAffiliation: 'Memorial Sisli Hospital',
    hospitalSlug: 'memorial-sisli-hospital-istanbul',
    country: 'Turkey',
    city: 'Istanbul',
    opdSchedule: 'Mon - Fri: 10:00 - 16:00',
    image: 'https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&w=400&q=80',
  },
  {
    doctorId: 'doc_bilge',
    fullName: 'Dr. Ayse Bilge Ozturk',
    slug: 'dr-ayse-bilge-ozturk',
    degrees: ['MD (Hacettepe)', 'Clinical Immunology & IVF Specialist'],
    department: 'Fertility',
    subSpecialty: 'Reproductive Endocrinology & IVF',
    clinicalInterests: ['Repeated Implantation Failure', 'Time-Lapse Embryo Monitoring', 'Ovarian Rejuvenation (PRP)'],
    experienceYears: 20,
    surgeryCount: 8500,
    languages: ['English', 'Turkish', 'German'],
    seniorityTier: 'Director of IVF and Genetics Center',
    rating: 4.92,
    reviewCount: 680,
    consultationFeeUsd: 95,
    hospitalAffiliation: 'Memorial Sisli Hospital',
    hospitalSlug: 'memorial-sisli-hospital-istanbul',
    country: 'Turkey',
    city: 'Istanbul',
    opdSchedule: 'Tue - Sat: 09:00 - 15:00',
    image: 'https://images.unsplash.com/photo-1594824813511-a5d5218d6e9f?auto=format&fit=crop&w=400&q=80',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// 5. PACKAGES
// ─────────────────────────────────────────────────────────────────────────────

export const SEED_PACKAGES: PackageItem[] = [
  {
    packageId: 'pkg_cabg_apollo',
    slug: 'all-inclusive-beating-heart-cabg-apollo',
    title: 'All-Inclusive Beating-Heart CABG Surgery Package',
    treatmentName: 'Coronary Artery Bypass Graft (CABG)',
    category: 'cardiac',
    hospitalName: 'Apollo Hospitals Greams Road',
    hospitalSlug: 'apollo-hospitals-chennai',
    country: 'India',
    city: 'Chennai',
    durationDays: 8,
    priceUsd: 5800,
    originalUsPriceUsd: 115000,
    savingsPct: 95,
    roomType: 'Private Deluxe Inpatient Suite',
    inclusions: [
      'Surgeon, Assistant Surgeon & Anesthesiologist procedural fees',
      'Operating Room & Perfusionist charges',
      '2 nights Cardiac Surgical ICU with 1:1 dedicated nursing care',
      '6 nights Private Deluxe Inpatient Suite accommodation',
      'All routine pre-op lab work, blood gases, cross-matching, and chest X-rays',
      'Standard intraoperative and post-operative medications',
      'VIP Airport pickup and drop-off in private climate-controlled vehicle',
      'Dedicated international patient coordinator & medical visa extension assistance',
      'Post-discharge fit-to-fly clinical assessment & medical summary',
    ],
    exclusions: [
      'International roundtrip commercial airfare',
      'Emergency blood products or non-standard implants (e.g. bioresorbable stents)',
      'Prolonged ICU stay beyond protocol due to unrelated pre-existing comorbidities',
      'Personal companion meals and laundry',
    ],
    terms: 'Fixed package guaranteed with escrow. Zero unexpected hospital surcharges. Valid for 60 days following medical review approval.',
  },
  {
    packageId: 'pkg_tkr_medanta',
    slug: 'robotic-total-knee-replacement-medanta',
    title: 'Robotic-Assisted Mako Total Knee Replacement Package',
    treatmentName: 'Total Knee Replacement (TKR)',
    category: 'orthopedic',
    hospitalName: 'Medanta - The Medicity',
    hospitalSlug: 'medanta-the-medicity-gurgaon',
    country: 'India',
    city: 'Gurgaon',
    durationDays: 5,
    priceUsd: 5400,
    originalUsPriceUsd: 48000,
    savingsPct: 89,
    roomType: 'Single Private Room',
    inclusions: [
      'FDA-approved Stryker / Zimmer Biomet high-flexion prosthetic implant',
      'Mako 3D Robotic Navigation CT-guided surgical fee',
      'Chief Orthopedic Surgeon & rehabilitation specialist fees',
      '5 nights private hospital stay including nutritious patient meals',
      'Daily in-hospital physical therapy and walking gait rehabilitation',
      'High-grade supportive walker and compression stocking kit',
      'Airport pick-up and hotel transfer assistance',
    ],
    exclusions: [
      'Bilateral replacement requires dual package addon (+$3,200)',
      'Pre-op dental clearances if required',
      'Post-discharge extended hotel stay',
    ],
    terms: 'Fixed pricing upon clearance of pre-travel weight and medical screening parameters.',
  },
  {
    packageId: 'pkg_allon4_bumrungrad',
    slug: 'all-on-4-dental-implants-bumrungrad',
    title: 'All-on-4 Full Arch Immediate Teeth Dental Package',
    treatmentName: 'All-on-4 Full Arch Dental Implants',
    category: 'dental',
    hospitalName: 'Bumrungrad International Hospital',
    hospitalSlug: 'bumrungrad-international-hospital',
    country: 'Thailand',
    city: 'Bangkok',
    durationDays: 6,
    priceUsd: 5600,
    originalUsPriceUsd: 32000,
    savingsPct: 82,
    roomType: 'Outpatient VIP Suite with 4-Star Hotel Partner Stay',
    inclusions: [
      '4 Nobel Biocare genuine titanium implants with manufacturer lifetime passport',
      'Full-mouth 3D CBCT imaging and virtual surgical guide planning',
      'Extractions and alveolar ridge smoothing under twilight IV sedation',
      'Immediate fixed aesthetic acrylic provisional teeth on Day 1',
      'Final CAD/CAM milled monolithic zirconia permanent arch',
      'Antibiotic, analgesic, and antiseptic oral recovery kit',
      'Suvarnabhumi Airport VIP arrival greeting and transfer',
    ],
    exclusions: [
      'Zygomatic implant modifications (if extreme maxillary atrophy)',
      'Night-guard appliance (optional $150)',
    ],
    terms: 'Backed by 10-year manufacturer warranty and international clinical guarantee.',
  },
  {
    packageId: 'pkg_ivf_memorial',
    slug: 'advanced-ivf-icsi-guarantee-memorial',
    title: 'Advanced IVF + ICSI & PGT-A 2-Cycle Guarantee Package',
    treatmentName: 'In Vitro Fertilization (IVF with ICSI)',
    category: 'fertility',
    hospitalName: 'Memorial Sisli Hospital',
    hospitalSlug: 'memorial-sisli-hospital-istanbul',
    country: 'Turkey',
    city: 'Istanbul',
    durationDays: 14,
    priceUsd: 4500,
    originalUsPriceUsd: 24000,
    savingsPct: 81,
    roomType: 'Fertility Day Clinic VIP Care + Recovery Suite',
    inclusions: [
      'Full ovarian stimulation monitoring & hormonal blood assays',
      'Ultrasound-guided oocyte retrieval under deep intravenous sedation',
      'Intracytoplasmic Sperm Injection (ICSI) with IMSI magnification',
      'EmbryoScope time-lapse automated incubation',
      'Next-Generation Sequencing (NGS) PGT-A testing for up to 4 embryos',
      'Single/dual blastocyst transfer under abdominal ultrasound guidance',
      '12-month cryogenic storage for surplus vitrified embryos',
      'Airport transfer & English-speaking medical companion',
    ],
    exclusions: [
      'Hormonal stimulation pharmaceuticals (approx. $800–$1,200 depending on ovarian reserve)',
      'Donor egg or sperm procedures (subject to local regulatory guidelines)',
    ],
    terms: 'Transparent pricing. Unused cycles or frozen transfers refunded per schedule.',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// 6. REVIEWS
// ─────────────────────────────────────────────────────────────────────────────

export const SEED_REVIEWS: ReviewItem[] = [
  {
    reviewId: 'rev_1',
    patientName: 'Robert M.',
    patientCountry: 'United States',
    patientFlag: '🇺🇸',
    destinationCountry: 'India',
    destinationFlag: '🇮🇳',
    hospitalName: 'Apollo Hospitals Greams Road',
    treatmentTitle: 'Coronary Artery Bypass Graft (CABG)',
    ratingOverall: 5,
    ratingTreatment: 5,
    ratingFacilities: 5,
    ratingCommunication: 5,
    ratingValue: 5,
    title: 'Life-saving CABG surgery — saved over $100,000 with unmatched medical care',
    content: 'Facing a $120,000 quote in Texas without adequate insurance, I was terrified. MediVoyage coordinated my records directly with Dr. Sengottuvelu’s team at Apollo Chennai. Within 4 days of arrival, my beating-heart bypass was successfully performed. The hospital facilities felt like a five-star hotel with around-the-clock nursing care. Today, 6 months later, my cardiologist in Dallas remarked that the anastomosis was the cleanest he had ever seen.',
    date: '2026-10-14',
    isVerified: true,
    providerResponse: 'Thank you Mr. Robert. It was an honor to care for you. Wishing you abundant vitality on your recovery journey.',
  },
  {
    reviewId: 'rev_2',
    patientName: 'Fiona C.',
    patientCountry: 'United Kingdom',
    patientFlag: '🇬🇧',
    destinationCountry: 'Thailand',
    destinationFlag: '🇹🇭',
    hospitalName: 'Bumrungrad International Hospital',
    treatmentTitle: 'All-on-4 Full Arch Dental Implants',
    ratingOverall: 5,
    ratingTreatment: 5,
    ratingFacilities: 5,
    ratingCommunication: 5,
    ratingValue: 5,
    title: 'From severe pain to a Hollywood smile in 6 days in Bangkok',
    content: 'NHS waiting lists were quoted at 18 months, and private Harley Street clinics wanted £24,000. I flew to Bumrungrad in Bangkok. Everything was seamless from the airport limo pickup to the digital 3D scans. The temporary teeth were fitted on day one without pain. I was able to enjoy Thai cuisine comfortably before returning to London with permanent zirconia arches.',
    date: '2026-09-28',
    isVerified: true,
    providerResponse: 'Dear Fiona, our dental team is delighted with your bright new smile. Safe travels!',
  },
  {
    reviewId: 'rev_3',
    patientName: 'David K.',
    patientCountry: 'Canada',
    patientFlag: '🇨🇦',
    destinationCountry: 'India',
    destinationFlag: '🇮🇳',
    hospitalName: 'Medanta - The Medicity',
    treatmentTitle: 'Total Knee Replacement (TKR)',
    ratingOverall: 5,
    ratingTreatment: 5,
    ratingFacilities: 4,
    ratingCommunication: 5,
    ratingValue: 5,
    title: 'Walking pain-free after robotic surgery with Dr. Ashok Rajgopal',
    content: 'In Ontario, my knee surgery was postponed three times over 14 months while I could barely walk 50 meters. With MediVoyage, I booked Medanta Gurgaon. Dr. Rajgopal performed robotic Mako surgery on Tuesday morning, and the physical therapist had me walking the corridor by Tuesday evening! The total bill was $5,300 including all meds and private room.',
    date: '2026-10-02',
    isVerified: true,
    providerResponse: 'Warmest regards David. Continue your quadriceps exercises and stay active!',
  },
  {
    reviewId: 'rev_4',
    patientName: 'Elena & Marcus S.',
    patientCountry: 'Germany',
    patientFlag: '🇩🇪',
    destinationCountry: 'Turkey',
    destinationFlag: '🇹🇷',
    hospitalName: 'Memorial Sisli Hospital',
    treatmentTitle: 'IVF with ICSI & PGT-A',
    ratingOverall: 5,
    ratingTreatment: 5,
    ratingFacilities: 5,
    ratingCommunication: 4,
    ratingValue: 5,
    title: 'Blessed with our baby girl after 3 failed European cycles',
    content: 'We had almost given up hope after unsuccessful cycles in Munich and Prague. Memorial Istanbul’s IVF team conducted in-depth immunogenetic testing and identified uterine natural killer cell activity. Dr. Bilge tailored a gentle protocol with EmbryoScope monitoring. We are now 24 weeks pregnant with our healthy baby girl. The empathy and professionalism were beyond words.',
    date: '2026-11-01',
    isVerified: true,
    providerResponse: 'Elena and Marcus, this brings immense joy to our entire embryology department. Congratulations!',
  },
  {
    reviewId: 'rev_5',
    patientName: 'Tariq A.',
    patientCountry: 'Saudi Arabia',
    patientFlag: '🇸🇦',
    destinationCountry: 'United Arab Emirates',
    destinationFlag: '🇦🇪',
    hospitalName: 'Burjeel Medical City',
    treatmentTitle: 'Minimally Invasive Spine Fusion (MIS-TLIF)',
    ratingOverall: 5,
    ratingTreatment: 5,
    ratingFacilities: 5,
    ratingCommunication: 5,
    ratingValue: 4,
    title: 'World-class spine surgeons and immediate relief from sciatica',
    content: 'The neurological team at Burjeel Medical City resolved my severe L4-L5 herniation with precision robotic navigation. The luxury suite allowed my family to stay comfortably with me. The pain disappeared right when I woke up from anesthesia.',
    date: '2026-08-19',
    isVerified: true,
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// 7. BLOG & GUIDES
// ─────────────────────────────────────────────────────────────────────────────

export const SEED_ARTICLES: BlogArticleItem[] = [
  {
    articleId: 'art_flight_safety',
    slug: 'flight-safety-guidelines-post-surgery',
    title: 'Flight Safety Guidelines: How to Safely Fly After Major Surgery',
    category: 'Travel & Safety',
    author: 'Dr. Katherine Wells, MD',
    authorRole: 'Aviation Medicine & Global Triage Consultant',
    publishedDate: '2026-11-04',
    readTimeMinutes: 7,
    summary: 'Essential protocols for cabin pressure adaptation, deep vein thrombosis (DVT) prevention, hydration, and fit-to-fly certifications before your medical flight home.',
    contentMarkdown: `
# Flying After Major Surgery: Clinical Safety Protocols

Cross-border medical travelers frequently face questions regarding when and how it is safe to board a commercial aircraft following surgery. Cabin atmospheric pressure is equivalent to an altitude of 6,000 to 8,000 feet, which causes gases inside the body to expand by approximately 25% to 30% and reduces arterial oxygen saturation.

## 1. Safe Minimum Timelines by Surgical Type

- **Cardiac Surgery (CABG, Valve Replacement):** 14 to 21 days minimum. Requires fit-to-fly echocardiogram and stable hemoglobin > 10 g/dL.
- **Orthopedic Arthroplasty (Knee, Hip):** 7 to 10 days for short haul (<4h), 14 days for long-haul (>8h).
- **Abdominal & Laparoscopic Surgery:** 7 to 10 days to allow complete resorption of pneumoperitoneum gas.
- **Eye Surgery (Vitrectomy, Gas Bubble):** Flying is **strictly prohibited** until intraocular gas bubble has fully resorbed (typically 2–6 weeks).

## 2. Preventing Deep Vein Thrombosis (DVT)

- **Graduated Compression Stockings:** Class II (20–30 mmHg) medical-grade knee-high stockings.
- **Low-Molecular-Weight Heparin (LMWH):** If prescribed by your surgeon, administer enoxaparin or dalteparin 2–4 hours prior to departure.
- **Hydration:** Consume 250ml of non-caffeinated fluid per hour in flight. Avoid alcohol.
- **Aisle Mobility:** Stand and flex calf muscles for 5 minutes every 90 minutes.

## 3. Fit-to-Fly Certification

Before discharge, your attending surgeon and hospital international desk will issue a formal **MEDA (Medical Clearance Form)** and stamped fit-to-fly certificate detailing that surgical incisions are sealed, stitches/staples are removed or dry, and no supplemental oxygen is required during flight.
    `,
    tags: ['Aviation Medicine', 'DVT Prevention', 'CABG Recovery', 'Fit-to-Fly'],
  },
  {
    articleId: 'art_medical_visa_guide',
    slug: 'complete-guide-to-e-medical-visas',
    title: 'Understanding e-Medical Visas: Step-by-Step Guide for India, Thailand & Turkey',
    category: 'Visa & Logistics',
    author: 'Alistair Vance',
    authorRole: 'Senior Medical Corridor Liaison',
    publishedDate: '2026-10-22',
    readTimeMinutes: 6,
    summary: 'A complete walkthrough of government medical visa processes, hospital invitation letters, companion permits, and expedited border clearance corridors.',
    contentMarkdown: `
# Navigating International Medical Visas with Ease

Obtaining an official medical visa provides patients with legal protection, extended stay privileges (up to 1 year for complex treatments), and priority immigration green lanes.

## 1. India (e-Medical Visa)

- **Validity:** 60 days from arrival date with triple entry. Can be extended for up to 12 months via local FRRO.
- **Medical Attendant Visa:** Up to 2 companions/caregivers can travel under an accompanying e-Medical Attendant Visa.
- **Required Documents:**
  1. Passport with minimum 6 months validity.
  2. Official letterhead invitation from an accredited Indian hospital stating diagnosis and treatment plan.
  3. Recent passport-sized photograph with white background.
- **Processing Time:** 72 to 96 hours online.

## 2. Thailand (Non-Immigrant MT Visa)

- **Validity:** 90 days single entry or multiple entry for 1 year for prolonged rehabilitation.
- **Exemption:** Citizens of 30+ countries (including GCC, Europe, US) can also enter on visa exemption and convert to medical status in Bangkok with hospital assistance.
- **Perk:** Bumrungrad and Bangkok Hospital operate dedicated airside immigration fast-track counters at Suvarnabhumi Airport (BKK).

## 3. Turkey (e-Visa Medical Corridor)

- **Procedure:** Instant online e-Visa issued in under 3 minutes for eligible national passports with medical tourism accreditation code.
- **Airport Reception:** Dedicated health tourism information desks in Istanbul Airport (IST) arrival terminal assist with transfers.
    `,
    tags: ['e-Medical Visa', 'India Medical Travel', 'Thailand Health Visa', 'Immigration'],
  },
  {
    articleId: 'art_jci_vs_nabh',
    slug: 'jci-vs-nabh-international-accreditations-explained',
    title: 'JCI vs. NABH: What International Hospital Accreditations Actually Mean for Patients',
    category: 'Accreditation & Quality',
    author: 'Dr. Sunita Rao, PhD',
    authorRole: 'Clinical Quality & Patient Safety Director',
    publishedDate: '2026-10-08',
    readTimeMinutes: 5,
    summary: 'Demystifying hospital quality seals: How Joint Commission International (JCI) and NABH standards ensure sterile operating suites, nurse-to-patient ratios, and medication safety.',
    contentMarkdown: `
# Why Hospital Accreditations Matter to Cross-Border Patients

When traveling thousands of miles for surgery, quality validation cannot rely on glossy marketing brochures. International accreditation provides objective, audited proof that a hospital adheres to rigorous clinical safety benchmarks.

## 1. Joint Commission International (JCI)

Based in the United States, JCI is considered the gold standard in global healthcare evaluation. A JCI-accredited facility must meet over 1,200 measurable elements across 14 chapters:
- International Patient Safety Goals (IPSG) including correct patient identification, surgery site verification, and reduction of healthcare-associated infections.
- Medication management safety to eliminate dosage and dispensing errors.
- Continuous facility management, air filtration in operating theaters, and emergency power redundancies.

## 2. National Accreditation Board for Hospitals (NABH - India)

NABH is a constituent board of the Quality Council of India and is an institutional member of ISQua (International Society for Quality in Health Care).
- NABH International standards match or exceed JCI in rigorous clinical infection control audits.
- Regular unannounced inspections guarantee adherence to nurse-to-patient ratios in ICUs (1:1 for ventilated patients).

## 3. Our Zero-Compromise Guarantee

At MediVoyage, **every listed partner hospital is certified by either JCI or NABH**, with verified credentials for every primary operating surgeon.
    `,
    tags: ['JCI Accreditation', 'NABH Quality', 'Patient Safety', 'Clinical Standards'],
  },
];
