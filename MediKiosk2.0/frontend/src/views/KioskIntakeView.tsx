import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Mic,
  Send,
  Volume2,
  VolumeX,
  AlertTriangle,
  CheckCircle2,
  User,
  Users,
  Activity,
  Stethoscope,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ArrowRight,
  HeartPulse,
  RefreshCw,
  PhoneCall,
  Check,
  MapPin,
  Bell,
  Sparkles,
  FileText,
  Square,
  QrCode,
  Smartphone,
  Radio,
  Printer,
  CreditCard,
  ShieldCheck,
  Zap,
  Bot,
  HelpCircle,
  Globe,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { LanguageSelector } from '../components/LanguageSelector';
import { EmergencyAlertModal } from '../components/EmergencyAlertModal';
import { ModernModal, ModernTooltip } from '../components/common';
import { DocumentScanner } from '../components/DocumentScanner';
import { KioskStepperHeader } from '../components/KioskStepperHeader';
import { KioskHowToUseModal } from '../components/KioskHowToUseModal';
import { VitalsCapturePanel, type VitalsData, type NEWS2Result } from '../components/VitalsCapturePanel';
import { HospitalWayfinderMap } from '../components/HospitalWayfinderMap';
import {
  extractJsonErrorDetail,
  hasJsonData,
  isAuthEndpointOffline,
  isBackendUnavailable,
} from '../utils/apiFallback';
import { ThermalReceiptSlip } from '../components/ThermalReceiptSlip';
import { BodyMapContainer } from '../components/BodyMapContainer';
import { StandingOrdersCard } from '../components/StandingOrdersCard';
import { CardioVisionPanel } from '../components/CardioVisionPanel';
import { AyushSahayakAvatar } from '../components/AyushSahayakAvatar';
import { STORAGE_KEY_HIGHLIGHT_ORGAN } from '../components/assistant/AssistantDrawer';
import { useAssistant } from '../context/AssistantContext';
import { useOfflineSync } from '../hooks/useOfflineSync';
import { useTimer } from '../hooks/useTimer';
import { useVoiceInput, type SupportedLocale } from '../hooks/useVoiceInput';
import { useTTS } from '../hooks/useTTS';
import { getGreeting } from '../utils/greetings';
import {
  LANGUAGE_LOCALES,
  getInitialQuestion,
  getFollowUpQuestion,
  getQuickReplies,
  isConcludingOrNegativeResponse,
  getTerminationAcknowledgement,
  getDoctorRecommendation,
  detectSymptomCategory,
} from '../utils/clinicalQuestions';
import {
  startSessionApiIntakeStartPost,
  respondApiIntakeRespondPost,
  purgeSessionApiSessionPurgePost,
  listDoctorsApiDoctorsGet,
  listPackagesApiPackagesGet,
  selectDoctorApiIntakeSelectDoctorPost,
  selectPackageApiIntakeSelectPackagePost,
  transcribeAudioApiSpeechTranscribePost,
  generateAbdmQrApiAbdmGenerateQrGet,
  abdmWebhookApiAbdmWebhookPost,
  verifyPmjayApiIntakeVerifyPmjayPost,
  generateSummaryApiSummaryGeneratePost,
  evaluateStandingOrdersApiIntakeStandingOrdersPost,
  allocateResourceApiResourcesAllocatePost,
  issueCaregiverPassApiIntakeCaregiverPassPost,
  analyzeClinicalReportApiReportOrganAnalyzePost,
} from '../client/sdk.gen';
import { isUUID, generateClientUUID, CANONICAL_DEMO_SESSION_ID } from '../utils/uuid';
import type {
  DoctorResponse,
  PackageResponse,
  StandingOrderResponse,
  AllocateResourceResponse,
  ReportAnalysisResult,
} from '../client/types.gen';

type Step = 'language' | 'registration' | 'vitals' | 'conversation' | 'documents' | 'services' | 'completed';

export const STEP_GUIDANCE_MAP: Record<Step, { en: string; hi: string; hint: string }> = {
  language: {
    en: 'Touch your preferred language button to start. MediKiosk speaks and displays text in your language.',
    hi: 'अपनी पसंद की भाषा के बड़े बटन को छुएं। कियोस्क आपकी चुनी हुई भाषा में बोलेगा और स्क्रीन दिखाएगा।',
    hint: 'Choose language · भाषा चुनें',
  },
  registration: {
    en: 'Senior Citizens: You can skip typing! Scan your ABHA QR or tap "Quick Senior Walk-in" to proceed immediately.',
    hi: 'वरिष्ठ नागरिक: आपको टाइप करने की आवश्यकता नहीं है! "वरिष्ठ वॉक-इन" बटन दबाएं या आभा QR स्कैन करें।',
    hint: 'Identity & Walk-In · पहचान व वॉक-इन',
  },
  vitals: {
    en: 'Sit comfortably and place your index finger in the illuminated sensor. Pulse and blood pressure will be checked in 30 seconds.',
    hi: 'आराम से बैठें और अपनी तर्जनी उंगली सेंसर क्लिप में रखें। 30 सेकंड में नब्ज़ और बीपी की जांच हो जाएगी।',
    hint: '30s Health Check · नब्ज़ और बीपी जांच',
  },
  conversation: {
    en: 'Tap the blue microphone button and speak freely where it hurts. The AI clinical assistant will record your symptoms.',
    hi: 'नीले माइक बटन को दबाएं और बताएं कि आपको क्या तकलीफ है। एआई सहायक आपके लक्षणों को दर्ज करेगा।',
    hint: 'Speak Symptoms · लक्षण बताएं',
  },
  documents: {
    en: 'If you have an old prescription or lab report, hold it in front of the camera or press Continue.',
    hi: 'यदि आपके पास पुरानी पर्ची या टेस्ट रिपोर्ट है, तो कैमरे के सामने रखें या "आगे बढ़ें" बटन दबाएं।',
    hint: 'Prescriptions & Reports · पुरानी रिपोर्ट',
  },
  services: {
    en: 'Review available doctors, chamber numbers, and Ayushman PM-JAY coverage before proceeding.',
    hi: 'उपलब्ध डॉक्टर, उनके कमरे का नंबर और आयुष्मान भारत योजना की जानकारी देखें।',
    hint: 'Doctor & Ayushman · डॉक्टर व सेवाएं',
  },
  completed: {
    en: 'Intake complete! Please collect your printed token slip below and rest in the patient waiting area.',
    hi: 'आपकी जांच पूरी हो गई है! नीचे से अपनी पर्ची निकालें और प्रतीक्षा कक्ष में आराम से बैठें।',
    hint: 'Token Printed · टोकन पर्ची तैयार',
  },
};

export const ELDER_BANNER_TRANSLATIONS: Record<
  string,
  {
    title: string;
    badge: string;
    description: string;
    listenBtn: string;
    guideBtn: string;
    assistantBtn: string;
    callStaffBtn: string;
    callStaffSent: string;
  }
> = {
  en: {
    title: 'Senior Citizen & Accessible Mode Active (1.35x)',
    badge: 'HIGH CONTRAST & VOICE',
    description: 'Large fonts, easy touch buttons, and voice guidance active. No typing required.',
    listenBtn: '🔊 Read Out Loud',
    guideBtn: 'ℹ️ Kiosk Guide',
    assistantBtn: '🤖 Ask AI Assistant',
    callStaffBtn: '🔔 Call Staff / Nurse',
    callStaffSent: '✓ Staff Alerted!',
  },
  hi: {
    title: 'वरिष्ठ नागरिक एवं सुगम मोड (सक्रिय · 1.35x)',
    badge: 'हाई कंट्रास्ट व आवाज़',
    description: 'बड़ा फ़ॉन्ट, आसान बटन और आवाज़ से मार्गदर्शन सक्रिय है। आपको कुछ टाइप करने की जरूरत नहीं है।',
    listenBtn: '🔊 आवाज़ में सुनें',
    guideBtn: 'ℹ️ उपयोग मार्गदर्शिका',
    assistantBtn: '🤖 एआई सहायक से पूछें',
    callStaffBtn: '🔔 अटेंडेंट / नर्स बुलाएँ',
    callStaffSent: '✓ सहायक को सूचित किया!',
  },
  bn: {
    title: 'বয়োজ্যেষ্ঠ ও সহজ অভিগম্যতা মোড (সক্রিয় · 1.35x)',
    badge: 'উচ্চ বৈসাদৃশ্য ও ভয়েস',
    description: 'বড় হরফ, সহজ স্পর্শ বোতাম এবং অডিও নির্দেশিকা সক্রিয়। টাইপ করার প্রয়োজন নেই।',
    listenBtn: '🔊 জোরে শুনুন',
    guideBtn: 'ℹ️ ব্যবহারের নির্দেশিকা',
    assistantBtn: '🤖 এআই সহায়ককে জিজ্ঞাসা করুন',
    callStaffBtn: '🔔 নার্সকে ডাকুন',
    callStaffSent: '✓ নার্সকে জানানো হয়েছে!',
  },
  ta: {
    title: 'முதியோர் மற்றும் எளிய அணுகல் பயன்முறை (செயலில் · 1.35x)',
    badge: 'உயர் மாறுபாடு & குரல்',
    description: 'பெரிய எழுத்துருக்கள், எளிதான தொடு பொத்தான்கள் மற்றும் குரல் வழிகாட்டல் இயங்கும். தட்டச்சு செய்ய வேண்டியதில்லை.',
    listenBtn: '🔊 சத்தமாக கேட்கவும்',
    guideBtn: 'ℹ️ பயன்பாட்டு வழிகாட்டி',
    assistantBtn: '🤖 AI உதவியாளரிடம் கேளுங்கள்',
    callStaffBtn: '🔔 உதவியாளரை அழைக்கவும்',
    callStaffSent: '✓ தகவல் அனுப்பப்பட்டது!',
  },
  te: {
    title: 'సీనియర్ సిటిజన్ & సులభ ప్రాప్యత మోడ్ (క్రియాశీలం · 1.35x)',
    badge: 'హై కాంట్రాస్ట్ & వాయిస్',
    description: 'పెద్ద అక్షరాలు, సులభమైన బటన్లు మరియు వాయిస్ గైడెన్స్ ఉన్నాయి. మీరు టైప్ చేయవలసిన అవసరం లేదు.',
    listenBtn: '🔊 బిగ్గరగా వినండి',
    guideBtn: 'ℹ️ వినియోగ గైడ్',
    assistantBtn: '🤖 AI సహాయకుడిని అడగండి',
    callStaffBtn: '🔔 అటెండెంట్‌ను పిలవండి',
    callStaffSent: '✓ సమాచారం అందింది!',
  },
  mr: {
    title: 'ज्येष्ठ नागरिक व सुलभ मोड (सक्रिय · 1.35x)',
    badge: 'हाय कॉन्ट्रास्ट व आवाज',
    description: 'मोठे फॉन्ट, सोपी बटणे आणि आवाजाचे मार्गदर्शन सक्रिय आहे. आपल्याला काहीही टाइप करण्याची गरज नाही.',
    listenBtn: '🔊 मोठ्याने ऐका',
    guideBtn: 'ℹ️ वापर मार्गदर्शक',
    assistantBtn: '🤖 एआय सहाय्यकाला विचारा',
    callStaffBtn: '🔔 कर्मचाऱ्यांना बोलवा',
    callStaffSent: '✓ कर्मचाऱ्यांना कळवले!',
  },
  gu: {
    title: 'વરિષ્ઠ નાગરિક અને સુગમ મોડ (સક્રિય · 1.35x)',
    badge: 'હાઇ કોન્ટ્રાસ્ટ અને અવાજ',
    description: 'મોટા અક્ષરો, સરળ ટચ બટન અને અવાજ દ્વારા માર્ગદર્શન સક્રિય છે. કશું ટાઇપ કરવાની જરૂર નથી.',
    listenBtn: '🔊 મોટેથી સાંભળો',
    guideBtn: 'ℹ️ માર્ગદર્શિકા',
    assistantBtn: '🤖 AI સહાયકને પૂછો',
    callStaffBtn: '🔔 સહાયકને બોલાવો',
    callStaffSent: '✓ સહાયકને જાણ કરી!',
  },
  kn: {
    title: 'ಹಿರಿಯ ನಾಗರಿಕ ಹಾಗೂ ಸುಲಭ ಪ್ರವೇಶ ಮೋಡ್ (ಸಕ್ರಿಯ · 1.35x)',
    badge: 'ಹೆಚ್ಚಿನ ಕಾಂಟ್ರಾಸ್ಟ್ ಮತ್ತು ಧ್ವನಿ',
    description: 'ದೊಡ್ಡ ಅಕ್ಷರಗಳು, ಸುಲಭ ಬಟನ್‌ಗಳು ಮತ್ತು ಧ್ವನಿ ಮಾರ್ಗದರ್ಶನ ಸಕ್ರಿಯವಾಗಿದೆ. ಟೈಪ್ ಮಾಡುವ ಅಗತ್ಯವಿಲ್ಲ.',
    listenBtn: '🔊 ಧ್ವನಿಯಲ್ಲಿ ಕೇಳಿ',
    guideBtn: 'ℹ️ ಬಳಕೆದಾರ ಕೈಪಿಡಿ',
    assistantBtn: '🤖 AI ಸಹಾಯಕರನ್ನು ಕೇಳಿ',
    callStaffBtn: '🔔 ಸಿಬ್ಬಂದಿಯನ್ನು ಕರೆಯಿರಿ',
    callStaffSent: '✓ ಸಿಬ್ಬಂದಿಗೆ ತಿಳಿಸಲಾಗಿದೆ!',
  },
};

const INFORMANTS = [
  { id: 'patient', label: 'Patient (Self)', labelHi: 'मरीज (स्वयं)', icon: User },
  { id: 'relative', label: 'Family / Relative', labelHi: 'परिवार / रिश्तेदार', icon: Users },
  { id: 'caregiver', label: 'Caregiver / Nurse', labelHi: 'देखभालकर्ता / नर्स', icon: Activity },
];

interface ChatMessage {
  id: string;
  sender: 'ai' | 'patient';
  text: string;
  timestamp: string;
}

export const SEED_DOCTORS: DoctorResponse[] = [
  {
    doctor_id: '11111111-1111-1111-1111-111111111111',
    full_name: 'Dr. Devi Shetty',
    degrees: ['MBBS', 'MS', 'FRCS'],
    department: 'Cardiology',
    sub_speciality: 'Cardiac Surgeon',
    clinical_interests: ['Heart Failure', 'Arrhythmia'],
    experience_years: 34,
    languages: ['en', 'hi', 'kn', 'bn'],
    seniority_tier: 'Chairman',
    rating: 4.9,
    review_count: 2410,
    consultation_fee_inr: 1500,
    registration_fee_inr: 150,
    followup_free_days: 7,
    pmjay_accepted: true,
    tpa_insurers_accepted: ['Star Health'],
    chamber_room: 'Room 102, Heart Center',
    availability_status: 'AVAILABLE',
    opd_start_time: '09:00',
    opd_end_time: '17:00',
  },
  {
    doctor_id: '22222222-2222-2222-2222-222222222222',
    full_name: 'Dr. Rahul Verma',
    degrees: ['MBBS', 'MD'],
    department: 'General Medicine',
    sub_speciality: 'Consultant Physician',
    clinical_interests: ['Diabetes', 'Hypertension'],
    experience_years: 12,
    languages: ['en', 'hi'],
    seniority_tier: 'Consultant',
    rating: 4.7,
    review_count: 850,
    consultation_fee_inr: 800,
    registration_fee_inr: 100,
    followup_free_days: 7,
    pmjay_accepted: true,
    tpa_insurers_accepted: ['Star Health'],
    chamber_room: 'Room 205, Block A',
    availability_status: 'AVAILABLE',
  },
  {
    doctor_id: '33333333-3333-3333-3333-333333333333',
    full_name: 'Vaidya Anjali Joshi',
    degrees: ['BAMS', 'MD (Ayurveda)'],
    department: 'AYUSH',
    sub_speciality: 'Kayachikitsa & Panchakarma',
    clinical_interests: ['Prakriti Analysis', 'Lifestyle Disorders'],
    experience_years: 15,
    languages: ['en', 'hi', 'mr'],
    seniority_tier: 'Senior Consultant',
    rating: 4.8,
    review_count: 1200,
    consultation_fee_inr: 600,
    registration_fee_inr: 50,
    followup_free_days: 7,
    pmjay_accepted: false,
    tpa_insurers_accepted: [],
    chamber_room: 'Room 501, Wellness Center',
    availability_status: 'AVAILABLE',
  },
];

export const SEED_PACKAGES: PackageResponse[] = [
  {
    package_id: '44444444-4444-4444-4444-444444444444',
    title: 'Healthy Heart Check',
    category: 'Cardiac',
    description: 'Comprehensive cardiac screening with ECG, Lipid Profile, and Cardiologist review.',
    inclusions: ['ECG', 'Lipid Profile', 'Troponin-T', 'Cardiologist Review'],
    lab_tests: ['ECG', 'Lipid Profile', 'Troponin-T'],
    price_inr: 1499,
    discounted_price_inr: 1299,
    pmjay_covered: true,
    department: 'Cardiology',
    turnaround_hours: 4,
  },
  {
    package_id: '55555555-5555-5555-5555-555555555555',
    title: 'Ayush Rasayana & Metabolic',
    category: 'AYUSH Holistic',
    description: 'Holistic Ayurvedic assessment and metabolic screening including Prakriti analysis.',
    inclusions: ['Dashavidha Pariksha', 'Prakriti assessment', 'HbA1c', 'LFT', 'Ayurvedic consultation'],
    lab_tests: ['HbA1c', 'LFT'],
    price_inr: 1199,
    discounted_price_inr: 999,
    pmjay_covered: true,
    department: 'AYUSH',
    turnaround_hours: 4,
  },
  {
    package_id: '66666666-6666-6666-6666-666666666666',
    title: 'Senior Citizen Wellness 360',
    category: 'Senior Wellness',
    description: 'Full body checkup tailored for senior citizens with bone and renal panels.',
    inclusions: ['CBC', 'Renal Panel', 'Bone Mineral Density', 'Physician review'],
    lab_tests: ['CBC', 'Renal Panel', 'Bone Mineral Density'],
    price_inr: 2499,
    discounted_price_inr: 1999,
    pmjay_covered: true,
    department: 'General Medicine',
    turnaround_hours: 6,
  },
  {
    package_id: '77777777-7777-7777-7777-777777777777',
    title: 'Fever & Dengue Panel',
    category: 'Acute Fever',
    description: 'Rapid point-of-care testing for acute febrile illness and vector-borne diseases.',
    inclusions: ['Dengue NS1', 'Rapid Malaria', 'CBC with Platelet Count'],
    lab_tests: ['Dengue NS1', 'Rapid Malaria', 'CBC with Platelet Count'],
    price_inr: 850,
    discounted_price_inr: 699,
    pmjay_covered: true,
    department: 'General Medicine',
    turnaround_hours: 2,
  },
];

export interface KioskIntakeViewProps {
  onInspect3d?: (vesselKey?: 'LAD' | 'LCX' | 'RCA') => void;
  onOpenAssistant?: (screeningResult?: unknown) => void;
}

export function KioskIntakeView({ onInspect3d, onOpenAssistant }: KioskIntakeViewProps = {}) {
  const assistant = useAssistant();

  // Stepper & Session State
  const [currentStep, setCurrentStep] = useState<Step>('language');

  // Synchronize active step with AyushSathi AI walkthrough assistant
  useEffect(() => {
    assistant.setCurrentStep(currentStep);
  }, [currentStep, assistant]);
  const [selectedLanguage, setSelectedLanguage] = useState<string>('hi');
  const [selectedInformant, setSelectedInformant] = useState<string>('patient');
  const [sessionId, setSessionId] = useState<string>('');
  const [tokenNumber, setTokenNumber] = useState<string>('');
  const [abhaId, setAbhaId] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);

  // Manual Patient Demographics (for patients without PM-JAY / ABHA)
  const [patientName, setPatientName] = useState<string>('Ramesh Kumar');
  const [patientAge, setPatientAge] = useState<string>('42');
  const [patientGender, setPatientGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [patientPhone, setPatientPhone] = useState<string>('+91 98765 43210');

  // ABDM Scan & Share State
  const [registrationMode, setRegistrationMode] = useState<'scan_share' | 'manual'>('scan_share');
  const [abdmToken, setAbdmToken] = useState<string>('');
  const [abdmQrData, setAbdmQrData] = useState<string>('');
  const [abdmExpiresAt, setAbdmExpiresAt] = useState<string>('');
  const [isAbdmScanning, setIsAbdmScanning] = useState<boolean>(false);
  const [abdmProfileReceived, setAbdmProfileReceived] = useState<boolean>(false);
  const [abdmSuccessToast, setAbdmSuccessToast] = useState<string | null>(null);

  // Track detected symptom category for smart doctor recommendation and risk score
  const [detectedCategory, setDetectedCategory] = useState<string>('general');
  const [evaluatedRiskScore, setEvaluatedRiskScore] = useState<number>(24);
  const [triagePriorityLevel, setTriagePriorityLevel] = useState<'critical' | 'urgent' | 'normal'>('normal');
  const [isIntakeComplete, setIsIntakeComplete] = useState<boolean>(false);

  // Wave 14 & 15 Vitals & Offline Sync State
  const [recordedVitals, setRecordedVitals] = useState<VitalsData | null>(null);
  const [news2Result, setNews2Result] = useState<NEWS2Result | null>(null);
  const { isOnline, isSyncing, pendingCount, flushQueue, queueOfflineSession } = useOfflineSync();

  // Timer starts only when reaching identity/registration and stops when intake is completed (token generated)
  const isTimerActive = currentStep !== 'language' && currentStep !== 'completed';
  const { seconds: elapsedTime, reset: resetTimer } = useTimer(isTimerActive);

  // Reset timer whenever starting fresh from language into registration
  useEffect(() => {
    if (currentStep === 'registration') {
      resetTimer();
    }
  }, [currentStep, resetTimer]);

  // Listen for AyushSathi automated patient intake autofill events
  useEffect(() => {
    const applyData = (data: any) => {
      if (!data) return;
      if (data.name) setPatientName(data.name);
      if (data.age) setPatientAge(String(data.age));
      if (data.gender) {
        if (/female/i.test(data.gender)) setPatientGender('Female');
        else if (/male/i.test(data.gender)) setPatientGender('Male');
      }
      if (data.bp && typeof data.bp === 'string') {
        const parts = data.bp.split('/');
        if (parts.length === 2) {
          const sys = parseInt(parts[0], 10);
          const dia = parseInt(parts[1], 10);
          if (!isNaN(sys) && !isNaN(dia)) {
            setRecordedVitals((prev) => ({
              pulse_bpm: prev?.pulse_bpm ?? 76,
              spo2_percent: prev?.spo2_percent ?? 98,
              systolic_bp_mmhg: sys,
              diastolic_bp_mmhg: dia,
              temperature_c: prev?.temperature_c ?? 37.0,
              respiration_rate: prev?.respiration_rate ?? 16,
              supplemental_o2: prev?.supplemental_o2 ?? false,
              avpu_alert: prev?.avpu_alert ?? true,
            }));
          }
        }
      }
      if (data.symptoms && Array.isArray(data.symptoms) && data.symptoms.length > 0) {
        const symptomsStr = data.symptoms.join(', ');
        setInputText((prev) => (prev ? `${prev}, ${symptomsStr}` : symptomsStr));

        // Auto-feed into conversation dialogue if active
        setMessages((prev) => {
          const hasAlready = prev.some((m) => m.text.includes(symptomsStr));
          if (hasAlready) return prev;
          return [
            ...prev,
            {
              id: `intake-auto-${Date.now()}`,
              sender: 'patient',
              text: `Symptoms reported: ${symptomsStr}`,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            },
          ];
        });

        // Auto-select organ on body map if matched
        const sympLower = symptomsStr.toLowerCase();
        if (sympLower.includes('chest') || sympLower.includes('heart') || sympLower.includes('छाती')) {
          setSelectedBodyRegions((prev: string[]) => Array.from(new Set([...prev, 'heart'])));
          setDetectedCategory('chest_pain');
        } else if (sympLower.includes('stomach') || sympLower.includes('पेट') || sympLower.includes('abdomen')) {
          setSelectedBodyRegions((prev: string[]) => Array.from(new Set([...prev, 'stomach'])));
          setDetectedCategory('stomach_ache');
        } else if (sympLower.includes('head') || sympLower.includes('सिर') || sympLower.includes('dizz')) {
          setSelectedBodyRegions((prev: string[]) => Array.from(new Set([...prev, 'brain'])));
          setDetectedCategory('headache_dizziness');
        } else if (sympLower.includes('breath') || sympLower.includes('lung') || sympLower.includes('सांस')) {
          setSelectedBodyRegions((prev: string[]) => Array.from(new Set([...prev, 'lungs'])));
          setDetectedCategory('breathlessness');
        } else if (sympLower.includes('kidney') || sympLower.includes('flank') || sympLower.includes('कमर')) {
          setSelectedBodyRegions((prev: string[]) => Array.from(new Set([...prev, 'kidneys'])));
          setDetectedCategory('flank_pain');
        } else if (sympLower.includes('pain') || sympLower.includes('दर्द') || sympLower.includes('discomfort')) {
          setSelectedBodyRegions((prev: string[]) => Array.from(new Set([...prev, 'heart'])));
          setDetectedCategory('chest_pain');
        }
      }

      setAbdmSuccessToast('✅ Patient intake details & symptoms synced from AyushSathi!');
      setTimeout(() => setAbdmSuccessToast(null), 4000);
    };

    try {
      const stored = sessionStorage.getItem('medikiosk_active_intake_payload');
      if (stored) {
        applyData(JSON.parse(stored));
      }
    } catch {
      // ignore
    }

    const handler = (event: Event) => {
      const customEvent = event as CustomEvent;
      applyData(customEvent.detail);
    };

    window.addEventListener('medikiosk:apply-intake', handler);
    return () => window.removeEventListener('medikiosk:apply-intake', handler);
  }, []);

  // Listen for AyushSathi body-map highlight requests
  useEffect(() => {
    const applyOrganHighlight = (organId: string | null) => {
      if (!organId) return;
      setSelectedBodyRegions((prev) => Array.from(new Set([...prev, organId])));
      if (organId === 'heart' || organId === 'chest') {
        setDetectedCategory('chest_pain');
      }
      setCurrentStep((prev) =>
        prev === 'language' || prev === 'registration' || prev === 'vitals' ? 'conversation' : prev
      );
      try {
        sessionStorage.removeItem(STORAGE_KEY_HIGHLIGHT_ORGAN);
      } catch {
        // ignore
      }
    };

    try {
      const pendingOrgan = sessionStorage.getItem(STORAGE_KEY_HIGHLIGHT_ORGAN);
      if (pendingOrgan) {
        applyOrganHighlight(pendingOrgan);
      }
    } catch {
      // ignore
    }

    const onHighlightOrgan = (event: Event) => {
      const customEvent = event as CustomEvent<{ organId?: string }>;
      if (customEvent.detail?.organId) {
        applyOrganHighlight(customEvent.detail.organId);
      }
    };

    window.addEventListener('medikiosk:highlight-body-organ', onHighlightOrgan);
    return () => window.removeEventListener('medikiosk:highlight-body-organ', onHighlightOrgan);
  }, []);

  // Active locale derived dynamically for all 8 Indian languages
  const activeLocale = (LANGUAGE_LOCALES[selectedLanguage] || 'en-IN') as SupportedLocale;

  // Hook-powered Speech Synthesis (TTS)
  const { speak, stop: stopTTS, isSpeaking } = useTTS();

  // Voice & Conversation State
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<string>(
    getInitialQuestion('hi')
  );
  const [currentQuickReplies, setCurrentQuickReplies] = useState<string[]>(
    getQuickReplies('hi')
  );
  const [questionCount, setQuestionCount] = useState<number>(0);
  const [inputText, setInputText] = useState<string>('');
  const [intakeProgress, setIntakeProgress] = useState<number>(0.15);
  const [triageAlert, setTriageAlert] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);

  // PM-JAY Cashless Verification State
  const [pmjayVerified, setPmjayVerified] = useState<boolean>(false);
  const [isVerifyingPmjay, setIsVerifyingPmjay] = useState<boolean>(false);

  // Scanned documents records state
  const [scannedDocs, setScannedDocs] = useState<
    Array<{ url: string; ocr: any; session_id: string; scan_id?: string }>
  >([]);

  // Emergency Station Lockdown Guardrail
  const [emergencyLockdown, setEmergencyLockdown] = useState<boolean>(false);
  const [overridePin, setOverridePin] = useState<string>('');
  const [overridePinError, setOverridePinError] = useState<string | null>(null);

  // Touchless UPI Payment Modal State
  const [showPaymentModal, setShowPaymentModal] = useState<boolean>(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState<boolean>(false);
  const [paymentSuccess, setPaymentSuccess] = useState<boolean>(false);
  const [whatsappSent, setWhatsappSent] = useState<boolean>(false);

  // Phase X.3 (Waves 19-23) Component & Accessibility State
  const [selectedBodyRegions, setSelectedBodyRegions] = useState<string[]>([]);
  const [isCardioAccordionOpen, setIsCardioAccordionOpen] = useState<boolean>(false);

  // Auto-expand CardioVision accordion whenever a cardiac red flag or chest symptom is active
  const hasCardiacRedFlag =
    selectedBodyRegions.includes('heart') ||
    selectedBodyRegions.includes('chest') ||
    detectedCategory === 'chest_pain' ||
    triagePriorityLevel === 'critical' ||
    Boolean(triageAlert);

  useEffect(() => {
    if (hasCardiacRedFlag) {
      setIsCardioAccordionOpen(true);
    }
  }, [hasCardiacRedFlag]);
  const [reportAnalysisResult, setReportAnalysisResult] = useState<ReportAnalysisResult | null>(null);
  const [standingOrders, setStandingOrders] = useState<StandingOrderResponse | null>(null);
  const [isLoadingStandingOrders, setIsLoadingStandingOrders] = useState<boolean>(false);
  const [isRequestingWheelchair, setIsRequestingWheelchair] = useState<boolean>(false);
  const [allocatedPorterTicket, setAllocatedPorterTicket] = useState<string | null>(null);
  const [allocatedResource, setAllocatedResource] = useState<AllocateResourceResponse | null>(null);
  const [isElderMode, setIsElderMode] = useState<boolean>(false);
  const [showHowToUseModal, setShowHowToUseModal] = useState<boolean>(false);
  const [attendantAlertSent, setAttendantAlertSent] = useState<boolean>(false);
  const [caregiverPhone, setCaregiverPhone] = useState<string>('');
  const [caregiverPassId, setCaregiverPassId] = useState<string | null>(null);
  const [isIssuingCaregiverPass, setIsIssuingCaregiverPass] = useState<boolean>(false);
  const [caregiverPassError, setCaregiverPassError] = useState<string | null>(null);

  // Wave 11: Native MediaRecorder Audio Capture & Backend Transcription (/api/speech/transcribe)
  const [isRecordingAudio, setIsRecordingAudio] = useState<boolean>(false);
  const [isTranscribingAudio, setIsTranscribingAudio] = useState<boolean>(false);
  const [lastTranscribedSnippet, setLastTranscribedSnippet] = useState<string | null>(null);
  const [audioRecordingError, setAudioRecordingError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const abdmAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fallbackQuestionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abdmEventSourceRef = useRef<EventSource | null>(null);
  const isMountedRef = useRef<boolean>(true);
  const handleStartSessionRef = useRef<(overrideConsent?: boolean) => Promise<void>>(() => Promise.resolve());

  // Master unmount cleanup for timers, microphone tracks, and speech synthesis
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (abdmAdvanceTimerRef.current) {
        clearTimeout(abdmAdvanceTimerRef.current);
        abdmAdvanceTimerRef.current = null;
      }
      if (fallbackQuestionTimerRef.current) {
        clearTimeout(fallbackQuestionTimerRef.current);
        fallbackQuestionTimerRef.current = null;
      }
      if (abdmEventSourceRef.current) {
        abdmEventSourceRef.current.close();
        abdmEventSourceRef.current = null;
      }
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach((track) => track.stop());
        audioStreamRef.current = null;
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  // Hook-powered Voice Recognition with real Web Audio level
  const {
    isListening,
    interimTranscript,
    finalTranscript,
    audioLevel,
    hasAudioInput,
    startListening,
    stopListening,
    resetTranscript,
  } = useVoiceInput({
    locale: activeLocale,
    silenceTimeoutMs: 3500,
    onSpeechEnd: (transcript) => {
      if (transcript && transcript.trim()) {
        handleSendResponse(transcript.trim());
      }
    },
  });

  // Sync speech recognition transcripts to input text
  useEffect(() => {
    if (interimTranscript) {
      setLastTranscribedSnippet(interimTranscript);
      setInputText(interimTranscript);
    }
  }, [interimTranscript]);

  useEffect(() => {
    if (finalTranscript) {
      setLastTranscribedSnippet(finalTranscript);
      setInputText((prev) => (prev ? `${prev} ${finalTranscript}` : finalTranscript));
      resetTranscript();
    }
  }, [finalTranscript, resetTranscript]);

  // Doctor & Package Catalog State initialized with robust SEED fallback
  const [doctors, setDoctors] = useState<DoctorResponse[]>(SEED_DOCTORS);
  const [packages, setPackages] = useState<PackageResponse[]>(SEED_PACKAGES);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(
    SEED_DOCTORS[0].doctor_id
  );
  const [selectedPackageIds, setSelectedPackageIds] = useState<string[]>([]);

  const chatScrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat box when new messages arrive or intake completes
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, isLoading, isIntakeComplete]);

  // Fetch doctors and packages without broken department filter
  useEffect(() => {
    let ignore = false;
    async function fetchCatalog() {
      try {
        const docRes = await listDoctorsApiDoctorsGet();
        if (!ignore) {
          if (hasJsonData(docRes) && docRes.data.doctors && docRes.data.doctors.length > 0) {
            setDoctors(docRes.data.doctors);
            if (!selectedDoctorId) {
              setSelectedDoctorId(docRes.data.doctors[0].doctor_id);
            }
          } else {
            setDoctors(SEED_DOCTORS);
            if (!selectedDoctorId && SEED_DOCTORS.length > 0) {
              setSelectedDoctorId(SEED_DOCTORS[0].doctor_id);
            }
          }
        }
      } catch {
        if (!ignore) {
          setDoctors(SEED_DOCTORS);
        }
      }

      try {
        const pkgRes = await listPackagesApiPackagesGet();
        if (!ignore) {
          if (hasJsonData(pkgRes) && pkgRes.data.packages && pkgRes.data.packages.length > 0) {
            setPackages(pkgRes.data.packages);
          } else {
            setPackages(SEED_PACKAGES);
          }
        }
      } catch {
        if (!ignore) {
          setPackages(SEED_PACKAGES);
        }
      }
    }

    if (currentStep === 'services' || currentStep === 'registration') {
      void fetchCatalog();
    }

    return () => {
      ignore = true;
    };
  }, [currentStep, selectedDoctorId]);

  // Fetch Clinical Standing Orders (Wave 19)
  useEffect(() => {
    let ignore = false;
    async function fetchOrders() {
      if ((currentStep === 'services' || currentStep === 'completed') && !standingOrders) {
        setIsLoadingStandingOrders(true);
        const symptomsSummary =
          messages
            .filter((m) => m.sender === 'patient')
            .map((m) => m.text)
            .join('. ') ||
          inputText ||
          detectedCategory ||
          'general presentation';
        const targetSessionId = (sessionId && isUUID(sessionId)) ? sessionId : CANONICAL_DEMO_SESSION_ID;

        const buildOfflineStandingOrders = (): StandingOrderResponse => {
          const isCardiac = /chest|heart|cardiac|bp|palpitation|breath/i.test(symptomsSummary);
          return {
            session_id: targetSessionId,
            orders: isCardiac
              ? [
                  {
                    code: 'ECG-01',
                    name_en: '12-Lead Resting Electrocardiogram (ECG)',
                    name_hi: '12-लीड ईसीजी (ECG)',
                    urgency: 'STAT',
                    bay_room: 'Cardiology Diagnostics Bay 1',
                  },
                  {
                    code: 'LAB-TROP',
                    name_en: 'Point-of-Care Troponin-I + Lipid Screen',
                    name_hi: 'ट्रोपोनिन-I एवं लिपिड जांच',
                    urgency: 'URGENT',
                    bay_room: 'Fast-Track Phlebotomy Counter',
                  },
                ]
              : [
                  {
                    code: 'LAB-CBC',
                    name_en: 'Complete Blood Count (CBC) + RBS',
                    name_hi: 'सीबीसी एवं रैंडम ब्लड शुगर जांच',
                    urgency: 'ROUTINE',
                    bay_room: 'Ground Floor Phlebotomy Bay 2',
                  },
                ],
            clinical_rationale:
              'Pre-visit standing triage workup generated locally while cloud backend is paused/offline.',
            estimated_time_saved_minutes: 25,
            requires_fasting: false,
            message: 'Static Demo · Offline standing-order protocol active.',
          };
        };

        try {
          const res = await evaluateStandingOrdersApiIntakeStandingOrdersPost({
            body: {
              session_id: targetSessionId,
              symptoms_text: symptomsSummary,
              age: parseInt(patientAge, 10) || 42,
            },
          });
          if (!ignore) {
            if (hasJsonData(res)) {
              setStandingOrders(res.data);
            } else {
              setStandingOrders(buildOfflineStandingOrders());
            }
          }
        } catch {
          if (!ignore) {
            setStandingOrders(buildOfflineStandingOrders());
          }
        } finally {
          if (!ignore) {
            setIsLoadingStandingOrders(false);
          }
        }
      }
    }
    void fetchOrders();
    return () => {
      ignore = true;
    };
  }, [currentStep, sessionId, standingOrders, messages, inputText, detectedCategory, patientAge]);

  // Handle Wheelchair / Porter Dispatch Request (Wave 20)
  const handleRequestWheelchair = async () => {
    setIsRequestingWheelchair(true);
    const assignFallbackPorter = () => {
      const fallbackTicket = `PORTER-${Math.floor(1000 + Math.random() * 9000)}`;
      setAllocatedPorterTicket(fallbackTicket);
    };
    try {
      const currentSessionId = (sessionId && isUUID(sessionId)) ? sessionId : CANONICAL_DEMO_SESSION_ID;
      const symptomsSummary =
        messages
          .filter((m) => m.sender === 'patient')
          .map((m) => m.text)
          .join('. ') ||
        inputText ||
        detectedCategory ||
        'mobility assistance request';

      const res = await allocateResourceApiResourcesAllocatePost({
        body: {
          session_id: currentSessionId,
          needs_wheelchair: true,
          triage_priority: triagePriorityLevel,
          news2_score: news2Result?.total_score,
          symptoms_text: symptomsSummary,
        },
      });

      if (hasJsonData(res)) {
        setAllocatedPorterTicket(res.data.porter_ticket_id || 'PORTER-0001');
        setAllocatedResource(res.data);
      } else {
        assignFallbackPorter();
      }
    } catch {
      assignFallbackPorter();
    } finally {
      setIsRequestingWheelchair(false);
    }
  };

  // Handle Caregiver Companion Pass Issuance (Wave 23)
  const handleIssueCaregiverPass = async () => {
    if (!caregiverPhone.trim()) {
      setCaregiverPassError('Please enter caregiver phone number');
      return;
    }
    setIsIssuingCaregiverPass(true);
    setCaregiverPassError(null);
    const issueFallbackPass = () => {
      const fallbackPass = `CG-${Math.floor(1000 + Math.random() * 9000)}`;
      setCaregiverPassId(fallbackPass);
    };
    try {
      let clean = caregiverPhone.replace(/[^\d+]/g, '');
      if (!clean.startsWith('+')) {
        if (clean.length === 10) {
          clean = `+91${clean}`;
        } else {
          clean = `+${clean}`;
        }
      }
      const currentSessionId = (sessionId && isUUID(sessionId)) ? sessionId : CANONICAL_DEMO_SESSION_ID;
      const res = await issueCaregiverPassApiIntakeCaregiverPassPost({
        body: {
          session_id: currentSessionId,
          caregiver_phone: clean,
        },
      });
      if (hasJsonData(res)) {
        setCaregiverPassId(res.data.caregiver_pass_id);
      } else if (isBackendUnavailable(res.response, res.error, res.data)) {
        issueFallbackPass();
      } else {
        setCaregiverPassError(
          extractJsonErrorDetail(res.error) || 'Please verify caregiver mobile number.',
        );
      }
    } catch {
      issueFallbackPass();
    } finally {
      setIsIssuingCaregiverPass(false);
    }
  };

  // Handle Language Selection with native greeting audio readout
  const handleSelectLanguage = (langCode: string) => {
    setSelectedLanguage(langCode);
    setCurrentQuickReplies(getQuickReplies(langCode));
    const loc = (LANGUAGE_LOCALES[langCode] || 'en-IN') as SupportedLocale;
    const nativeGreeting = getGreeting(loc);
    speak(nativeGreeting, loc);
    setCurrentStep('registration');
  };

  // Preview language audio in step 1
  const handlePreviewGreeting = (langCode: string) => {
    const loc = (LANGUAGE_LOCALES[langCode] || 'en-IN') as SupportedLocale;
    const nativeGreeting = getGreeting(loc);
    speak(nativeGreeting, loc);
  };

  // ABDM Scan & Share: Fetch dynamic QR code and token from backend
  const fetchAbdmQr = async () => {
    setIsAbdmScanning(true);
    const assignFallbackQr = () => {
      const fallbackToken = `ABDM-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      setAbdmToken(fallbackToken);
      setAbdmQrData(
        JSON.stringify({
          hip_id: 'IN0810000001',
          counter_id: 'KIOSK-01',
          token: fallbackToken,
          intent: 'ABHA_SCAN_AND_SHARE',
        })
      );
    };
    try {
      const res = await generateAbdmQrApiAbdmGenerateQrGet({
        query: {
          kiosk_id: 'KIOSK-01',
          session_id: (sessionId && isUUID(sessionId)) ? sessionId : undefined,
        },
      });
      if (hasJsonData(res)) {
        setAbdmToken(res.data.token);
        setAbdmQrData(res.data.qr_code_data);
        setAbdmExpiresAt(res.data.expires_at);
      } else {
        assignFallbackQr();
      }
    } catch {
      assignFallbackQr();
    } finally {
      setIsAbdmScanning(false);
    }
  };

  // Fetch ABDM QR on entering registration stage or selecting scan_share mode
  useEffect(() => {
    let ignore = false;
    if (currentStep === 'registration' && registrationMode === 'scan_share' && !abdmToken) {
      const timer = setTimeout(() => {
        if (!ignore) {
          void fetchAbdmQr();
        }
      }, 0);
      return () => {
        ignore = true;
        clearTimeout(timer);
      };
    }
  }, [currentStep, registrationMode, abdmToken]);

  // Connect to ABDM SSE stream for instant demographic profile receipt
  useEffect(() => {
    if (
      currentStep !== 'registration' ||
      registrationMode !== 'scan_share' ||
      !abdmToken ||
      isAuthEndpointOffline()
    ) {
      return;
    }

    const sseUrl = `/api/abdm/events/${sessionId || 'default'}?token=${encodeURIComponent(abdmToken)}`;
    let eventSource: EventSource | null = null;

    try {
      eventSource = new EventSource(sseUrl);
      abdmEventSourceRef.current = eventSource;

      const onProfileShared = (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          if (data && (data.event === 'abha_profile_shared' || data.abha_id)) {
            const fullName = data.patient_name || data.name || 'Verified Patient';
            const age = String(data.age || 38);
            const gender = data.gender === 'Female' ? 'Female' : 'Male';
            const abha = data.abha_id || '91-0000-0000-0000';
            const phone = data.phone_number || '+91 98765 43210';

            setPatientName(fullName);
            setPatientAge(age);
            setPatientGender(gender);
            setAbhaId(abha);
            setPatientPhone(phone);
            setConsentGiven(true);
            setAbdmProfileReceived(true);
            setAbdmSuccessToast(`✅ ABHA Profile Linked: ${fullName} (ABHA: ${abha})`);

            // Automatically advance to symptom triage step in 1.5 seconds
            if (abdmAdvanceTimerRef.current) {
              clearTimeout(abdmAdvanceTimerRef.current);
            }
            abdmAdvanceTimerRef.current = setTimeout(() => {
              if (!isMountedRef.current) return;
              void handleStartSessionRef.current(true);
              abdmAdvanceTimerRef.current = null;
            }, 1500);
          }
        } catch {
          // Ignore parse errors
        }
      };

      eventSource.addEventListener('abha_profile_shared', onProfileShared);
      eventSource.onmessage = onProfileShared;
      eventSource.onerror = () => {
        if (eventSource) {
          eventSource.close();
          if (abdmEventSourceRef.current === eventSource) {
            abdmEventSourceRef.current = null;
          }
        }
      };
    } catch {
      // EventSource fallback
    }

    return () => {
      if (eventSource) {
        eventSource.close();
        if (abdmEventSourceRef.current === eventSource) {
          abdmEventSourceRef.current = null;
        }
      }
      if (abdmAdvanceTimerRef.current) {
        clearTimeout(abdmAdvanceTimerRef.current);
        abdmAdvanceTimerRef.current = null;
      }
    };
  }, [currentStep, registrationMode, abdmToken, sessionId]);

  // Simulate mobile ABHA app scan (testing CTA)
  const handleSimulateAbdmScan = async () => {
    if (!abdmToken) return;
    const applySimulatedAbdmProfile = () => {
      setPatientName('Riya Kapoor');
      setPatientAge('38');
      setPatientGender('Female');
      setAbhaId('91-8273-1928-3921');
      setPatientPhone('+91 98765 11223');
      setConsentGiven(true);
      setAbdmProfileReceived(true);
      setAbdmSuccessToast('✅ ABHA Profile Linked: Riya Kapoor (ABHA: 91-8273-1928-3921)');
      if (abdmAdvanceTimerRef.current) {
        clearTimeout(abdmAdvanceTimerRef.current);
      }
      abdmAdvanceTimerRef.current = setTimeout(() => {
        if (!isMountedRef.current) return;
        void handleStartSessionRef.current(true);
        abdmAdvanceTimerRef.current = null;
      }, 1500);
    };

    try {
      const res = await abdmWebhookApiAbdmWebhookPost({
        body: {
          token: abdmToken,
          session_id: (sessionId && isUUID(sessionId)) ? sessionId : undefined,
          name: 'Riya Kapoor',
          age: 38,
          gender: 'Female',
          abha_id: '91-8273-1928-3921',
          phone_number: '+91 98765 11223',
        },
      });
      if (!hasJsonData(res) || !abdmEventSourceRef.current) {
        applySimulatedAbdmProfile();
      }
    } catch {
      applySimulatedAbdmProfile();
    }
  };

  // Start intake session and ask initial question in chosen language
  const handleStartSession = async (overrideConsent = false) => {
    if (!consentGiven && !overrideConsent) {
      alert('Please authorize DPDP Act 2023 Consent to proceed.');
      return;
    }
    setIsLoading(true);
    let newSessionId = (sessionId && isUUID(sessionId)) ? sessionId : generateClientUUID();

    try {
      const res = await startSessionApiIntakeStartPost({
        body: {
          patient_language: selectedLanguage,
          department_id: 'general',
          informant_type: selectedInformant,
          tenant_id: 'aiia-delhi-01',
        },
      });
      if (hasJsonData(res) && res.data.session_id) {
        newSessionId = res.data.session_id;
      }
    } catch {
      // Backend offline fallback handled gracefully
    } finally {
      setSessionId(newSessionId);
      setIsLoading(false);
      const initialQ = getInitialQuestion(selectedLanguage);
      setCurrentQuestion(initialQ);
      setCurrentQuickReplies(getQuickReplies(selectedLanguage));
      setQuestionCount(1);
      speak(initialQ, activeLocale);
      setMessages([
        {
          id: 'msg-initial',
          sender: 'ai',
          text: initialQ,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      setCurrentStep('vitals');
    }
  };

  useEffect(() => {
    handleStartSessionRef.current = handleStartSession;
  });

  // Verify PM-JAY eligibility via backend integration
  const handleVerifyPmjay = async () => {
    setIsVerifyingPmjay(true);
    try {
      const sess = (sessionId && isUUID(sessionId)) ? sessionId : CANONICAL_DEMO_SESSION_ID;
      const res = await verifyPmjayApiIntakeVerifyPmjayPost({
        body: {
          session_id: sess,
          pmjay_id: abhaId || 'PMJAY-9988-7766-5544',
          abha_number: abhaId || undefined,
        },
      });
      if (hasJsonData(res)) {
        setPmjayVerified(res.data.eligible !== false);
      } else if (isBackendUnavailable(res.response, res.error, res.data)) {
        setPmjayVerified(true);
      }
    } catch {
      // Mock / offline fallback for kiosk
      setPmjayVerified(true);
    } finally {
      setIsVerifyingPmjay(false);
    }
  };

  // Handle patient response submission (manual or voice)
  const handleSendResponse = async (textToSend?: string) => {
    if (isLoading) return;
    const text = (textToSend || inputText).trim();
    if (!text) return;

    if (isListening) {
      stopListening();
    }

    const msgId = `msg-pat-${messages.length + 1}`;
    setMessages((prev) => [
      ...prev,
      {
        id: msgId,
        sender: 'patient',
        text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setInputText('');
    setIsLoading(true);

    // Direct transition if patient chooses "Scan with camera now"
    if (
      /scan with camera|कैमरे से स्कैन|ক্যামেরায় স্ক্যান|கேமராவில் ஸ்கேன்|కెమెరాతో స్కాన్|कॅमेऱ्याने स्कॅन|કેમેરાથી સ્કેન|ಕ್ಯಾಮರಾದಿಂದ ಸ್ಕ್ಯಾನ್/i.test(
        text
      )
    ) {
      setIsLoading(false);
      setCurrentStep('documents');
      return;
    }

    // Deterministic Clinical Triage Red-Flag Engine
    if (
      /chest pain|heart|छाती में दर्द|सांस फूलना|shortness of breath|unconscious|pressure in chest|stabbing chest|stroke/i.test(
        text
      )
    ) {
      setTriageAlert('CRITICAL RED-FLAG: Severe chest pain / breathlessness detected.');
      setEvaluatedRiskScore(92);
      setTriagePriorityLevel('critical');
      setShowEmergencyModal(true);
    }

    // Symptom categorization & doctor pre-selection
    const detected = detectSymptomCategory(text);
    if (detected !== 'general') {
      setDetectedCategory(detected);
      const rec = getDoctorRecommendation(detected);
      setEvaluatedRiskScore(rec.riskScore);
      setTriagePriorityLevel(rec.urgencyLevel === 'routine' ? 'normal' : rec.urgencyLevel);
      const matchDoc = doctors.find((d) =>
        d.department.toLowerCase().includes(rec.department.toLowerCase())
      );
      if (matchDoc) {
        setSelectedDoctorId(matchDoc.doctor_id);
      }
    }

    const nextCount = questionCount + 1;
    setQuestionCount(nextCount);

    // Negative / Concluding intent detection ("no concern", "no", "nothing", "all good", etc.)
    const isConcluding =
      (nextCount >= 3 ||
        currentQuestion.toLowerCase().includes('thank you') ||
        currentQuestion.includes('धन्यवाद') ||
        currentQuestion.includes('ধন্যবাদ') ||
        currentQuestion.includes('நன்றி') ||
        currentQuestion.includes('ధన్యవాదాలు') ||
        currentQuestion.includes('ಧನ್ಯವಾದಗಳು')) &&
      isConcludingOrNegativeResponse(text);

    if (isConcluding) {
      setIsLoading(false);
      const ackText = getTerminationAcknowledgement(selectedLanguage);
      setCurrentQuestion(ackText);
      setCurrentQuickReplies([]);
      speak(ackText, activeLocale);
      setIntakeProgress(1.0);
      setIsIntakeComplete(true);

      setMessages((prev) => [
        ...prev,
        {
          id: `msg-ai-${prev.length + 1}`,
          sender: 'ai',
          text: ackText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      return;
    }

    try {
      const sess = (sessionId && isUUID(sessionId)) ? sessionId : CANONICAL_DEMO_SESSION_ID;
      const res = await respondApiIntakeRespondPost({
        body: {
          session_id: sess,
          response_text: text,
          confidence: 0.95,
        },
      });

      if (hasJsonData(res)) {
        const nextProgress = res.data.intake_progress || Math.min(0.4 + nextCount * 0.15, 0.85);
        const rawNextQuestion = res.data.next_question;
        const isBackendComplete =
          rawNextQuestion === null ||
          nextProgress >= 1.0 ||
          (typeof rawNextQuestion === 'string' &&
            /thank you.*complete|intake is complete|धन्यवाद.*पूरी हो गई|ধন্যবাদ.*সম্পূর্ণ|நன்றி.*பெறப்பட்டன|ಧನ್ಯವಾದಗಳು.*పూర్తయింది|धन्यवाद.*पूर्ण झाली|આભાર.*પૂર્ણ થઈ|ಧನ್ಯವಾದಗಳು.*ಪೂರ್ಣಗೊಂಡಿವೆ/i.test(
              rawNextQuestion
            ));
        const displayQuestion =
          rawNextQuestion ?? getTerminationAcknowledgement(selectedLanguage);

        setIntakeProgress(isBackendComplete ? 1.0 : nextProgress);
        setCurrentQuestion(displayQuestion);
        speak(displayQuestion, activeLocale);

        if (isBackendComplete) {
          setIsIntakeComplete(true);
          setCurrentQuickReplies([]);
        } else {
          setIsIntakeComplete(false);
          const dynamicFollowUp = getFollowUpQuestion(text, nextCount, selectedLanguage);
          if (dynamicFollowUp?.quickReplies) {
            setCurrentQuickReplies(dynamicFollowUp.quickReplies);
          }
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `msg-ai-${prev.length + 1}`,
            sender: 'ai',
            text: displayQuestion,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      } else {
        throw new Error('No question returned');
      }
    } catch {
      // Dynamic fallback based on patient language and context
      if (fallbackQuestionTimerRef.current) {
        clearTimeout(fallbackQuestionTimerRef.current);
      }
      fallbackQuestionTimerRef.current = setTimeout(() => {
        if (!isMountedRef.current) return;
        setIsIntakeComplete(false);
        setIntakeProgress((p) => Math.min(p + 0.2, 0.85));
        const dynamicFollowUp = getFollowUpQuestion(text, nextCount, selectedLanguage);
        setCurrentQuestion(dynamicFollowUp.question);
        if (dynamicFollowUp?.quickReplies) {
          setCurrentQuickReplies(dynamicFollowUp.quickReplies);
        }
        speak(dynamicFollowUp.question, activeLocale);
        setMessages((prev) => [
          ...prev,
          {
            id: `msg-ai-${prev.length + 1}`,
            sender: 'ai',
            text: dynamicFollowUp.question,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        fallbackQuestionTimerRef.current = null;
      }, 400);
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  };

  // Re-read current question
  const handleReplayQuestion = () => {
    if (isSpeaking) {
      stopTTS();
    } else {
      speak(currentQuestion, activeLocale);
    }
  };

  // Speak current step guidance for elderly and low-vision accessibility
  const handleSpeakCurrentStepGuidance = () => {
    const guidance = STEP_GUIDANCE_MAP[currentStep];
    const text = selectedLanguage === 'hi' ? guidance.hi : guidance.en;
    if (isSpeaking) {
      stopTTS();
    } else {
      speak(text, activeLocale);
    }
  };

  // Senior Citizen 1-Click Fast-Path: pre-fills walk-in defaults and enables Elder Mode with 0 typing
  const handleSeniorQuickWalkIn = () => {
    setRegistrationMode('manual');
    setSelectedInformant('patient');
    setPatientName('वरिष्ठ नागरिक (Senior Walk-in)');
    setPatientPhone('+91 98000 00000');
    setPatientAge('68');
    setPatientGender('Male');
    setConsentGiven(true);
    setIsElderMode(true);
    speak(
      selectedLanguage === 'hi'
        ? 'वरिष्ठ नागरिक वॉक-इन मोड सक्रिय। बिना टाइप किए तुरंत आगे बढ़ें।'
        : 'Senior Walk-In mode active. Fast track enabled with zero typing required.',
      activeLocale
    );
  };

  // Alert hospital floor attendant or volunteer
  const handleCallAttendant = () => {
    setAttendantAlertSent(true);
    speak(
      selectedLanguage === 'hi'
        ? 'अस्पताल सहायक को संदेश भेज दिया गया है। वे तुरंत आपके पास आ रहे हैं।'
        : 'Hospital attendant has been alerted. Help is on the way.',
      activeLocale
    );
    setTimeout(() => {
      if (isMountedRef.current) {
        setAttendantAlertSent(false);
      }
    }, 6000);
  };

  // Wave 11: Start recording audio using native MediaRecorder API
  const handleStartAudioRecording = async () => {
    try {
      setAudioRecordingError(null);
      if (isSpeaking) {
        stopTTS();
      }
      if (isListening) {
        stopListening();
      }

      if (!navigator?.mediaDevices?.getUserMedia) {
        setAudioRecordingError(
          'Microphone input is not supported on this browser or kiosk terminal. Please type or use touch quick-replies.'
        );
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      audioChunksRef.current = [];

      let mimeType = 'audio/webm';
      if (typeof MediaRecorder !== 'undefined') {
        if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
          mimeType = 'audio/webm;codecs=opus';
        } else if (MediaRecorder.isTypeSupported('audio/webm')) {
          mimeType = 'audio/webm';
        } else if (MediaRecorder.isTypeSupported('audio/ogg')) {
          mimeType = 'audio/ogg';
        }
      }

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        if (audioStreamRef.current) {
          audioStreamRef.current.getTracks().forEach((track) => track.stop());
          audioStreamRef.current = null;
        }

        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        if (audioBlob.size === 0) {
          setAudioRecordingError('No audio recorded. Please speak clearly into the microphone.');
          setIsTranscribingAudio(false);
          setIsRecordingAudio(false);
          return;
        }

        setIsTranscribingAudio(true);
        try {
          const res = await transcribeAudioApiSpeechTranscribePost({
            body: {
              file: audioBlob,
              language: selectedLanguage,
              session_id: sessionId || undefined,
            },
          });

          if (hasJsonData(res) && res.data.text) {
            const transcribed = res.data.text;
            setLastTranscribedSnippet(transcribed);
            setInputText((prev) => (prev ? `${prev} ${transcribed}` : transcribed));
          } else {
            setAudioRecordingError(
              'Voice transcription endpoint unavailable in static/offline mode. Please use browser speech or touch quick replies.',
            );
          }
        } catch {
          setAudioRecordingError(
            'Voice transcription endpoint unavailable in static/offline mode. Please use browser speech or touch quick replies.',
          );
        } finally {
          setIsTranscribingAudio(false);
          setIsRecordingAudio(false);
        }
      };

      recorder.start(250);
      setIsRecordingAudio(true);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      const errName = err instanceof Error ? err.name : '';
      if (
        errName === 'NotAllowedError' ||
        errName === 'PermissionDeniedError' ||
        errMsg.includes('Permission') ||
        errMsg.includes('NotAllowedError')
      ) {
        setAudioRecordingError(
          'Microphone permission denied. Please allow microphone access in your browser settings or use touch quick replies.'
        );
      } else if (
        errName === 'NotFoundError' ||
        errName === 'DevicesNotFoundError' ||
        errMsg.includes('NotFound') ||
        errMsg.includes('not found')
      ) {
        setAudioRecordingError(
          'No microphone hardware detected on this kiosk terminal. Please use on-screen quick replies or touch keyboard.'
        );
      } else {
        setAudioRecordingError(
          'Could not access microphone on this device. Please use touch quick-replies or on-screen typing.'
        );
      }
      setIsRecordingAudio(false);
    }
  };

  // Wave 11: Stop recording audio
  const handleStopAudioRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  // Wave 11: Toggle Tap to Speak (Prefers Web Speech API with MediaRecorder fallback)
  const handleToggleTapToSpeak = () => {
    if (isListening) {
      stopListening();
    } else if (isRecordingAudio) {
      handleStopAudioRecording();
    } else {
      if (typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
        void startListening();
      } else {
        void handleStartAudioRecording();
      }
    }
  };

  // Finalize Intake and Transition to Token & Wayfinding
  const handleFinishIntake = async () => {
    const generatedToken = `A-${Math.floor(100 + Math.random() * 900)}`;
    setTokenNumber(generatedToken);

    const activeSessionId = (sessionId && isUUID(sessionId)) ? sessionId : CANONICAL_DEMO_SESSION_ID;

    // Submit selected doctor and package to backend if session exists
    if (selectedDoctorId) {
      try {
        await selectDoctorApiIntakeSelectDoctorPost({
          body: {
            session_id: activeSessionId,
            doctor_id: selectedDoctorId,
          },
        });
      } catch {
        // Fallback gracefully
      }
    }

    if (selectedPackageIds.length > 0) {
      try {
        await selectPackageApiIntakeSelectPackagePost({
          body: {
            session_id: activeSessionId,
            package_ids: selectedPackageIds,
          },
        });
      } catch {
        // Fallback gracefully
      }
    }

    // Trigger bilingual clinical summary generation and FHIR bundle creation in background
    void generateSummaryApiSummaryGeneratePost({
      body: { session_id: activeSessionId },
    }).catch(() => {
      // Fallback gracefully
    });

    const activeDoc = doctors.find((d) => d.doctor_id === selectedDoctorId) || SEED_DOCTORS[0];

    // Build structured Gemini Clinical Intake Analysis
    const structuredSummary = `## 🩺 AI CLINICAL INTAKE ANALYSIS (Gemini Medical Core)
- **Patient**: ${patientName}, ${patientAge}Y / ${patientGender} · Phone: ${patientPhone}
- **Assigned Doctor**: ${activeDoc.full_name} (${activeDoc.department}) · Chamber: ${activeDoc.chamber_room || 'Room 102'}
- **Triage Level**: ${triagePriorityLevel.toUpperCase()} · Evaluated Risk Score: ${evaluatedRiskScore}%
- **Chief Complaint**: ${messages.filter((m) => m.sender === 'patient').map((m) => m.text).join('; ') || 'Reported acute discomfort'}
- **Clinical Presentation (SOCRATES)**:
  * Symptom Category: ${detectedCategory.replace('_', ' ').toUpperCase()}
  * Associated Red Flags: ${triageAlert || 'None reported'}
  * Progression: Rapid onset, evaluated at Kiosk #01
- **Vitals & Risk Assessment**:
  * Evaluated Severity: ${evaluatedRiskScore}% (${triagePriorityLevel === 'critical' ? 'High Risk / Immediate ECG Protocol' : triagePriorityLevel === 'urgent' ? 'Moderate Risk / Priority OPD' : 'Low Risk / Standard Consultation'})
- **Recommended Action**: Direct dispatch to ${activeDoc.chamber_room || 'OPD Room 104'}.`;

    const newPatientEntry = {
      session_id: (sessionId && isUUID(sessionId)) ? sessionId : generateClientUUID(),
      patient_name: patientName || 'Walk-in Patient',
      token_number: generatedToken,
      triage_priority: triagePriorityLevel,
      wait_time_seconds: 60,
      status: 'waiting',
      chief_complaint: messages.filter((m) => m.sender === 'patient').map((m) => m.text).join('; ') || 'Acute symptoms',
      department_id: activeDoc.department.toLowerCase(),
      age: parseInt(patientAge) || 42,
      gender: patientGender,
      phone_number: patientPhone,
      doctor_name: activeDoc.full_name,
      chamber_room: activeDoc.chamber_room || 'Room 102, Heart Center',
      risk_score: evaluatedRiskScore,
      gemini_summary: structuredSummary,
      created_at: new Date().toISOString(),
      vitals: {
        spo2: triagePriorityLevel === 'critical' ? '93%' : '98%',
        bp: triagePriorityLevel === 'critical' ? '146/94 mmHg' : '120/80 mmHg',
        pulse: triagePriorityLevel === 'critical' ? '112 bpm' : '76 bpm',
        temp: detectedCategory === 'fever' ? '102.2°F' : '98.6°F',
      },
      checklist: {
        consent: true,
        complaint: true,
        red_flag: triagePriorityLevel === 'critical',
        abha_auth: Boolean(abhaId),
        vitals: true,
      },
      timeline: [
        {
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          title: 'Kiosk Intake Completed',
          description: `Patient ${patientName} registered at Kiosk #01. Chief complaint: ${messages.filter((m) => m.sender === 'patient').map((m) => m.text)[0] || 'Symptoms captured'}. Assigned to ${activeDoc.full_name}.`,
          type: triagePriorityLevel === 'critical' ? 'alert' : 'info',
        },
      ],
    };

    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = localStorage.getItem('medikiosk_live_patient_queue');
        let existing: any[] = [];
        if (raw) {
          try {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              existing = parsed.filter((p) => p && typeof p === 'object' && p.session_id);
            }
          } catch {
            existing = [];
          }
        }
        const updated = [newPatientEntry, ...existing.filter((p: any) => p.session_id !== newPatientEntry.session_id)];
        localStorage.setItem('medikiosk_live_patient_queue', JSON.stringify(updated));
        window.dispatchEvent(new Event('medikiosk_queue_updated'));
      }
    } catch {
      // ignore storage error
    }

    // Wave 15: If kiosk is offline or network disconnected, queue for IndexedDB store-and-forward batch reconciliation
    if (!isOnline || !sessionId) {
      void queueOfflineSession({
        client_session_uuid: (sessionId && isUUID(sessionId)) ? sessionId : generateClientUUID(),
        created_at_iso: new Date().toISOString(),
        language: selectedLanguage,
        symptoms: messages.filter((m) => m.sender === 'patient').map((m) => m.text),
        vitals: recordedVitals || undefined,
        department_id: activeDoc.department.toLowerCase(),
      });
    }

    setCurrentStep('completed');
  };

  // Step transition audio & SSE cleanup
  useEffect(() => {
    if (currentStep !== 'conversation' && currentStep !== 'language') {
      stopTTS();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
      if (isListening) {
        stopListening();
      }
      if (isRecordingAudio) {
        handleStopAudioRecording();
      }
    }
    if (currentStep !== 'registration') {
      if (abdmEventSourceRef.current) {
        abdmEventSourceRef.current.close();
        abdmEventSourceRef.current = null;
      }
      if (abdmAdvanceTimerRef.current) {
        clearTimeout(abdmAdvanceTimerRef.current);
        abdmAdvanceTimerRef.current = null;
      }
    }
  }, [currentStep, isListening, isRecordingAudio, stopListening, stopTTS]);

  // Full DPDP Session Purge & Instant Timer Reset
  const handlePurgeSession = async () => {
    // Clear all pending timeouts immediately
    if (abdmAdvanceTimerRef.current) {
      clearTimeout(abdmAdvanceTimerRef.current);
      abdmAdvanceTimerRef.current = null;
    }
    if (fallbackQuestionTimerRef.current) {
      clearTimeout(fallbackQuestionTimerRef.current);
      fallbackQuestionTimerRef.current = null;
    }
    setIsIntakeComplete(false);

    // Close any active ABDM SSE stream
    if (abdmEventSourceRef.current) {
      abdmEventSourceRef.current.close();
      abdmEventSourceRef.current = null;
    }

    if (sessionId && isUUID(sessionId)) {
      try {
        await purgeSessionApiSessionPurgePost({
          body: { session_id: sessionId, reason: 'user_request' },
        });
      } catch {
        // Ignore network errors on purge
      }
    }

    // Reset live timer to 0:00 immediately
    resetTimer();

    // Reset voice & speech
    stopListening();
    resetTranscript();
    stopTTS();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    if (isRecordingAudio) {
      handleStopAudioRecording();
    }
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
    }
    setLastTranscribedSnippet(null);
    setAudioRecordingError(null);

    // Reset intake states
    setSessionId('');
    setTokenNumber('');
    setMessages([]);
    setInputText('');
    setQuestionCount(0);
    setIntakeProgress(0.15);
    setTriageAlert(null);
    setConsentGiven(false);
    setAbhaId('');
    setSelectedPackageIds([]);
    setSelectedDoctorId(doctors[0]?.doctor_id || SEED_DOCTORS[0].doctor_id);
    setCurrentQuickReplies(getQuickReplies('hi'));
    setAbdmToken('');
    setAbdmQrData('');
    setAbdmExpiresAt('');
    setAbdmProfileReceived(false);
    setAbdmSuccessToast(null);
    setRegistrationMode('scan_share');
    setSelectedBodyRegions([]);
    setIsCardioAccordionOpen(false);
    setStandingOrders(null);
    setAllocatedPorterTicket(null);
    setAllocatedResource(null);
    setCaregiverPhone('');
    setCaregiverPassId(null);
    setCaregiverPassError(null);

    // Navigate cleanly back to 'language' step
    setCurrentStep('language');
  };

  // DEF-02: Acute radiating cardiac pain veto helper shared by body map & shortcuts
  const triggerCardiacRadiatingAlertIfMatched = (updatedRegions: string[]) => {
    if (
      (updatedRegions.includes('chest') || updatedRegions.includes('heart')) &&
      (updatedRegions.includes('left_arm') || updatedRegions.includes('arm'))
    ) {
      setTriagePriorityLevel('critical');
      setTriageAlert(
        'High Cardiac Alert: Chest discomfort radiating to left arm detected. Immediate clinical assessment recommended.'
      );
      setShowEmergencyModal(true);
    }
  };

  // Find currently selected doctor & package objects for Stage 6
  const activeDoctor =
    doctors.find((d) => d.doctor_id === selectedDoctorId) ||
    SEED_DOCTORS.find((d) => d.doctor_id === selectedDoctorId) ||
    SEED_DOCTORS[0];

  const activePackage =
    packages.find((p) => selectedPackageIds.includes(p.package_id)) ||
    SEED_PACKAGES.find((p) => selectedPackageIds.includes(p.package_id)) ||
    null;

  return (
    <div
      className={`w-full min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col font-sans select-none transition-all ${
        isElderMode ? 'text-xl font-medium tracking-normal contrast-125 bg-amber-50/15' : ''
      }`}
    >
      {/* Resettable Stepper Header with Medical Blue styling & Elder scaling toggle */}
      <KioskStepperHeader
        currentStep={currentStep}
        intakeProgress={intakeProgress}
        sessionId={sessionId}
        elapsedTime={elapsedTime}
        onPurge={handlePurgeSession}
        isElderMode={isElderMode}
        onToggleElderMode={() => setIsElderMode((prev) => !prev)}
        onOpenHowToUse={() => setShowHowToUseModal(true)}
      />

      {/* Accessible Wheelchair & Mobility Assistance Bar (integrated into Step 4 header strip on conversation step) */}
      {(currentStep !== 'conversation' || isElderMode) && (
        <div className="w-full bg-white border-b border-slate-200 px-4 md:px-8 py-2.5 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-xs text-[#0A0D14] font-bold">
            <span className="text-base" aria-hidden="true">♿</span>
            <span>Mobility & Wheelchair Assistance / व्हीलचेयर सहायता:</span>
          </div>
          <div className="flex items-center gap-2">
            {allocatedPorterTicket ? (
              <div className="min-h-[48px] flex items-center gap-2 bg-emerald-50 text-emerald-950 border border-emerald-300 px-3.5 py-2 rounded-xl text-xs font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span>
                  Porter Dispatched: <strong className="font-mono">{allocatedPorterTicket}</strong>
                </span>
              </div>
            ) : (
              <ModernTooltip
                content="Request Wheelchair or Stretcher Assistance"
                badge="Assistance"
                placement="bottom"
              >
                <button
                  type="button"
                  onClick={handleRequestWheelchair}
                  disabled={isRequestingWheelchair}
                  className="min-h-[48px] min-w-[48px] px-4 py-2 bg-amber-400 hover:bg-amber-500 active:bg-amber-600 text-[#0A0D14] font-extrabold text-xs rounded-xl shadow-2xs transition active:scale-95 flex items-center justify-center gap-2 border border-amber-600 cursor-pointer"
                  aria-label="Request Wheelchair or Stretcher Assistance"
                >
                  <span>
                    {isRequestingWheelchair
                      ? 'Requesting Porter...'
                      : '♿ Request Wheelchair / Stretcher (व्हीलचेयर सहायता)'}
                  </span>
                </button>
              </ModernTooltip>
            )}
          </div>
        </div>
      )}

      {/* Elder Friendly & Multi-Language Assistance Guidance Bar */}
      {isElderMode ? (() => {
        const elderText = ELDER_BANNER_TRANSLATIONS[selectedLanguage] || ELDER_BANNER_TRANSLATIONS.en;
        return (
          <div className="w-full bg-[#0A0D14] border-b-2 border-amber-400 px-4 md:px-8 py-3 text-white shadow-sm">
            <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-2xl p-1.5 bg-amber-400 text-[#0A0D14] rounded-xl font-black">👴</span>
                <div>
                  <div className="font-black text-base md:text-lg flex items-center gap-2 flex-wrap">
                    <span className="text-white tracking-tight">{elderText.title}</span>
                    <span className="text-[10px] bg-amber-400 text-[#0A0D14] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                      {elderText.badge}
                    </span>
                  </div>
                  <p className="text-xs md:text-sm font-medium text-amber-200 mt-0.5">
                    {elderText.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleSpeakCurrentStepGuidance}
                  className="min-h-[48px] px-4 py-2 bg-white hover:bg-slate-100 text-[#0A0D14] font-extrabold text-xs md:text-sm rounded-xl transition active:scale-95 flex items-center gap-2 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4 text-[#0A0D14]" />
                  <span>{elderText.listenBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowHowToUseModal(true)}
                  className="min-h-[48px] px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs md:text-sm rounded-xl transition active:scale-95 flex items-center gap-1.5 cursor-pointer border border-slate-600"
                >
                  <HelpCircle className="w-4 h-4 text-white" />
                  <span>{elderText.guideBtn}</span>
                </button>

                {onOpenAssistant && (
                  <button
                    type="button"
                    onClick={() => onOpenAssistant()}
                    className="min-h-[48px] px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs md:text-sm rounded-xl transition active:scale-95 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Bot className="w-4 h-4 text-white" />
                    <span>{elderText.assistantBtn}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleCallAttendant}
                  className={`min-h-[48px] px-4 py-2 font-bold text-xs md:text-sm rounded-xl transition active:scale-95 flex items-center gap-1.5 cursor-pointer ${
                    attendantAlertSent
                      ? 'bg-emerald-600 text-white'
                      : 'bg-red-600 hover:bg-red-700 text-white'
                  }`}
                >
                  <Bell className="w-4 h-4 text-white" />
                  <span>{attendantAlertSent ? elderText.callStaffSent : elderText.callStaffBtn}</span>
                </button>
              </div>
            </div>
          </div>
        );
      })() : currentStep !== 'conversation' ? (
        <div className="w-full bg-[#F8FAFC] border-b border-slate-200 px-4 md:px-8 py-2">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-slate-700 font-semibold">
              <HelpCircle className="w-4 h-4 text-[#0A0D14] shrink-0" />
              <span>First time at MediKiosk? Follow step-by-step instructions or enable Elder Mode (1.35x):</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowHowToUseModal(true)}
                className="min-h-[48px] px-3.5 py-2 bg-white hover:bg-slate-100 text-[#0A0D14] border border-slate-300 rounded-xl font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <HelpCircle className="w-4 h-4 text-[#0A0D14]" />
                <span>How to Use (गाइड)</span>
              </button>
              {onOpenAssistant && (
                <button
                  type="button"
                  onClick={() => onOpenAssistant()}
                  className="min-h-[48px] px-3.5 py-2 bg-white hover:bg-slate-100 text-[#0A0D14] border border-slate-300 rounded-xl font-bold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Bot className="w-4 h-4 text-[#0A0D14]" />
                  <span>Ask AI Assistant (एआई सहायक)</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsElderMode(true)}
                className="min-h-[48px] px-3.5 py-2 bg-amber-100 hover:bg-amber-200 text-[#0A0D14] rounded-xl font-extrabold flex items-center gap-1.5 transition border border-amber-400 cursor-pointer"
              >
                <span>👴 Elder Mode (1.35x फ़ॉन्ट)</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {showEmergencyModal && (
        <EmergencyAlertModal
          isOpen={showEmergencyModal}
          priority="critical"
          ruleName="ACUTE_CARDIORESPIRATORY_RED_FLAG"
          triggerSummary={triageAlert || 'Immediate clinical attention required.'}
          recommendedAction="Stay at the kiosk. Medical emergency response team has been alerted."
          onAcknowledge={() => {
            setShowEmergencyModal(false);
            setEmergencyLockdown(true);
          }}
          onStaffOverride={() => {
            setShowEmergencyModal(false);
            setEmergencyLockdown(false);
          }}
        />
      )}

      <main
        className={`flex-1 flex flex-col items-center justify-start w-full mx-auto ${
          currentStep === 'conversation'
            ? 'px-3 py-1.5 md:px-6 md:py-1.5 max-w-7xl'
            : 'p-4 md:p-8 pb-24 max-w-6xl'
        }`}
      >
        {/* Wave 15: Offline Edge Mode Banner */}
        {(!isOnline || pendingCount > 0) && (
          <div className="w-full bg-[#DC2626] text-white px-5 py-3.5 rounded-2xl font-bold flex items-center justify-between shadow-lg mb-6 border-2 border-white/30 text-xs sm:text-sm">
            <div className="flex items-center gap-2.5">
              <Zap className="w-5 h-5 text-amber-300 animate-pulse shrink-0" />
              <span>
                ⚡ Offline Edge Mode Active — Queued Locally ({pendingCount} pending) & Auto-Syncing
              </span>
            </div>
            {pendingCount > 0 && isOnline && (
              <button
                type="button"
                onClick={() => flushQueue()}
                disabled={isSyncing}
                className="min-h-[48px] px-4 py-2 bg-white text-red-900 rounded-xl font-semibold text-xs hover:bg-slate-100 transition active:scale-[0.98]"
              >
                {isSyncing ? 'Syncing...' : 'Sync Now'}
              </button>
            )}
          </div>
        )}

        {emergencyLockdown ? (
          <div className="w-full max-w-3xl mx-auto bg-red-50 border-4 border-red-600 rounded-3xl p-8 md:p-10 shadow-2xl text-center space-y-6">
            <div className="w-20 h-20 bg-red-600 text-white rounded-full flex items-center justify-center mx-auto shadow-lg animate-bounce">
              <AlertTriangle className="w-12 h-12" />
            </div>

            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-red-700 bg-red-100 px-4 py-1 rounded-full border border-red-300">
                CRITICAL CLINICAL VETO · IMMEDIATE CARE CORRIDOR
              </span>
              <h2 className="text-3xl md:text-4xl font-semibold text-red-900 mt-3">
                Emergency Alert Triggered / आपातकालीन चेतावनी
              </h2>
            </div>

            <div className="p-5 bg-white rounded-2xl border-2 border-red-300 text-left text-sm text-red-950 font-medium space-y-2">
              <p className="font-extrabold text-base text-red-800">
                🚨 {triageAlert || 'High-risk cardiovascular / respiratory red flag symptoms reported.'}
              </p>
              <p>
                Routine kiosk intake, doctor selection, packages, and payments have been bypassed by clinical safety veto.
              </p>
              <p className="font-bold text-slate-800">
                👉 Please alert nearby hospital staff or proceed immediately to the Emergency / Casualty triage desk.
              </p>
            </div>

            <div className="p-4 bg-red-100/80 rounded-2xl border border-red-300 flex items-center justify-center gap-3 text-red-900 font-semibold text-base">
              <PhoneCall className="w-6 h-6 animate-pulse" />
              <span>National Emergency Helpline: 112 / 108 · Local Casualty Triage</span>
            </div>

            {/* Staff Override Unlock Section */}
            <div className="pt-6 border-t border-red-200 max-w-sm mx-auto space-y-3">
              <div className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                Staff Override (Authorized Clinicians Only)
              </div>
              <div className="flex gap-2">
                <input
                  type="password"
                  maxLength={4}
                  value={overridePin}
                  onChange={(e) => {
                    setOverridePin(e.target.value);
                    setOverridePinError(null);
                  }}
                  placeholder="Enter PIN (9999)"
                  className="min-h-[48px] flex-1 border-2 border-slate-300 rounded-xl px-4 text-center font-bold text-base focus:outline-none focus:border-red-600"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (overridePin === '9999') {
                      setEmergencyLockdown(false);
                      setOverridePin('');
                      setOverridePinError(null);
                    } else {
                      setOverridePinError('Invalid PIN. Use 9999 for emergency bypass.');
                    }
                  }}
                  className="min-h-[48px] px-5 bg-red-700 hover:bg-red-800 text-white font-bold rounded-xl text-sm transition"
                >
                  Unlock
                </button>
              </div>
              {overridePinError && (
                <p className="text-xs font-bold text-red-600">{overridePinError}</p>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Step Guidance & Help Callout (Standard Card on Steps 2,3,5,6,7; integrated into AyushSahayak header on Step 4) */}
            {currentStep !== 'language' && currentStep !== 'conversation' ? (
              <div className="w-full mb-6 bg-white border-2 border-slate-200 border-l-4 border-l-[#0A0D14] rounded-2xl p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-3.5 max-w-3xl">
                  <div className="w-11 h-11 rounded-xl bg-[#0A0D14] text-white flex items-center justify-center shrink-0 mt-0.5">
                    <Sparkles className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0A0D14] bg-slate-100 px-3 py-0.5 rounded-full border border-slate-300">
                        {STEP_GUIDANCE_MAP[currentStep].hint}
                      </span>
                      <span className="text-xs font-extrabold text-slate-600">
                        Step {currentStep === 'registration' ? 2 : currentStep === 'vitals' ? 3 : currentStep === 'documents' ? 5 : currentStep === 'services' ? 6 : 7} of 7
                      </span>
                    </div>
                    <h3 className="text-base md:text-lg font-black text-[#0A0D14] mt-1.5 leading-snug">
                      {selectedLanguage === 'hi' ? STEP_GUIDANCE_MAP[currentStep].hi : STEP_GUIDANCE_MAP[currentStep].en}
                    </h3>
                    <p className="text-xs md:text-sm text-slate-600 font-medium mt-1">
                      {selectedLanguage === 'hi' ? STEP_GUIDANCE_MAP[currentStep].en : STEP_GUIDANCE_MAP[currentStep].hi}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSpeakCurrentStepGuidance}
                    className="min-h-[48px] px-4 py-2 bg-white hover:bg-slate-100 text-[#0A0D14] border-2 border-slate-300 rounded-xl font-extrabold text-xs md:text-sm flex items-center gap-2 transition cursor-pointer active:scale-95"
                    aria-label="Listen to step guidance"
                  >
                    <Volume2 className="w-4 h-4 text-[#0A0D14]" />
                    <span>🔊 आवाज़ में सुनें (Listen)</span>
                  </button>
                </div>
              </div>
            ) : null}

            {/* STAGE 1: LANGUAGE SELECTION - ERGONOMIC 2-COLUMN SPLIT */}
            {currentStep === 'language' && (
              <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* LEFT COLUMN (5 cols): Instructions, Voice Previews, Nurse Call, Emergency Helpline */}
                <div className="lg:col-span-5 flex flex-col gap-4">
                  {/* Step Guidance & Audio Card */}
                  <div className="bg-white rounded-3xl p-6 shadow-md border-2 border-blue-100 flex flex-col gap-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black uppercase tracking-wider text-blue-900 bg-blue-100 px-3 py-1 rounded-full border border-blue-200">
                        Step 1 of 7 · Choose Language
                      </span>
                      <span className="text-xs font-bold text-slate-400">
                        Kiosk Guidance
                      </span>
                    </div>

                    <div>
                      <h3 className="text-xl font-black text-[#0F2E4A] leading-snug">
                        {selectedLanguage === 'hi'
                          ? 'अपनी पसंद की भाषा के बड़े बटन को छुएं।'
                          : 'Touch your preferred language button to start.'}
                      </h3>
                      <p className="text-sm text-slate-600 font-medium mt-2 leading-relaxed">
                        {selectedLanguage === 'hi'
                          ? '👉 कियोस्क आपकी चुनी हुई भाषा में बोलेगा और स्क्रीन दिखाएगा। आपको कुछ भी टाइप करने की ज़रूरत नहीं है।'
                          : '👉 MediKiosk speaks and displays all intake screens in your chosen language. No typing required.'}
                      </p>
                    </div>

                    {/* Interactive Help & Voice Buttons */}
                    <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={handleSpeakCurrentStepGuidance}
                        className="min-h-[44px] px-3.5 py-2 bg-blue-50 hover:bg-blue-100 active:bg-blue-200 text-blue-950 border-2 border-blue-200 rounded-2xl font-bold text-xs flex items-center gap-2 transition shadow-xs cursor-pointer active:scale-95"
                      >
                        <Volume2 className="w-4 h-4 text-blue-700" />
                        <span>🔊 आवाज़ में सुनें (Listen)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowHowToUseModal(true)}
                        className="min-h-[44px] px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 active:bg-indigo-200 text-indigo-950 border-2 border-indigo-200 rounded-2xl font-bold text-xs flex items-center gap-1.5 transition shadow-xs cursor-pointer active:scale-95"
                      >
                        <HelpCircle className="w-4 h-4 text-indigo-700" />
                        <span>ℹ️ Kiosk Guide (मार्गदर्शिका)</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleCallAttendant}
                        className={`min-h-[44px] px-3.5 py-2 rounded-2xl font-bold text-xs flex items-center gap-1.5 transition shadow-xs cursor-pointer active:scale-95 border ${
                          attendantAlertSent
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                            : 'bg-amber-50 hover:bg-amber-100 active:bg-amber-200 text-amber-950 border-amber-300'
                        }`}
                      >
                        <Bell className="w-4 h-4 text-amber-700" />
                        <span>{attendantAlertSent ? '✓ Staff Alerted' : '🔔 Call Staff (सहायक)'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Multilingual Voice Sample Previews */}
                  <div className="bg-gradient-to-br from-blue-50/70 to-slate-50 rounded-3xl p-5 border border-blue-200/80 shadow-xs flex flex-col gap-3">
                    <span className="text-xs font-black uppercase tracking-wider text-[#0F2E4A] flex items-center gap-1.5">
                      <Volume2 className="w-4 h-4 text-blue-600" />
                      Voice Sample Preview / आवाज़ सुनें:
                    </span>
                    <p className="text-xs text-slate-500 font-medium -mt-1">
                      Touch any language to hear spoken pronunciation sample:
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { code: 'en', label: 'English' },
                        { code: 'hi', label: 'हिन्दी' },
                        { code: 'bn', label: 'বাংলা' },
                        { code: 'ta', label: 'தமிழ்' },
                        { code: 'te', label: 'తెలుగు' },
                        { code: 'mr', label: 'मराठी' },
                        { code: 'gu', label: 'ગુજરાતી' },
                        { code: 'kn', label: 'ಕನ್ನಡ' },
                      ].map((lang) => (
                        <button
                          key={lang.code}
                          type="button"
                          onClick={() => handlePreviewGreeting(lang.code)}
                          className="min-h-[42px] px-2 py-1.5 bg-white border border-blue-200 hover:bg-blue-100 active:bg-blue-200 text-blue-900 rounded-xl text-xs font-bold transition flex items-center justify-center cursor-pointer shadow-xs active:scale-95"
                          title={`Listen to sample in ${lang.label}`}
                        >
                          🔊 {lang.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Emergency Helpline Banner */}
                  <div className="w-full bg-gradient-to-r from-red-600 to-rose-700 text-white p-4 rounded-2xl shadow-md border border-red-500 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <PhoneCall className="w-6 h-6 animate-pulse" />
                      <div>
                        <div className="font-black text-sm md:text-base leading-tight">
                          Emergency Helpline: 112 / 108
                        </div>
                        <div className="text-[11px] font-semibold text-red-100">
                          Immediate clinical assistance available at Counter 1
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowEmergencyModal(true)}
                      className="px-3 py-1.5 bg-white text-red-700 font-black text-xs rounded-xl shadow-xs hover:bg-red-50 transition cursor-pointer"
                    >
                      Alert Staff
                    </button>
                  </div>
                </div>

                {/* RIGHT COLUMN (7 cols): The 8 Big Language Buttons */}
                <div className="lg:col-span-7 bg-white rounded-3xl p-6 md:p-8 shadow-xl border-2 border-blue-100 flex flex-col gap-5">
                  <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                    <div className="w-12 h-12 rounded-2xl bg-hospital-blue-50 text-hospital-blue-700 flex items-center justify-center shrink-0 border border-hospital-blue-200 shadow-xs">
                      <Globe className="w-6 h-6 text-hospital-blue-600" />
                    </div>
                    <div>
                      <h2 className="text-xl md:text-2xl font-black text-[#0F2E4A] tracking-tight">
                        {selectedLanguage === 'hi' ? 'अपनी भाषा चुनें / Select Your Language' : 'Select Your Language / अपनी भाषा चुनें'}
                      </h2>
                      <p className="text-xs md:text-sm text-slate-500 font-medium mt-0.5">
                        Touch any button below to proceed in your mother tongue
                      </p>
                    </div>
                  </div>

                  {/* The 8 Big Touch-Friendly Language Cards */}
                  <LanguageSelector
                    selectedLanguage={selectedLanguage}
                    onSelectLanguage={handleSelectLanguage}
                    isLargeMode={true}
                    hideHeader={true}
                    gridClassName="grid grid-cols-2 gap-3.5 sm:gap-4"
                  />
                </div>
              </div>
            )}

        {/* STAGE 2: PATIENT REGISTRATION & DPDP CONSENT */}
        {currentStep === 'registration' && (
          <div className="max-w-4xl mx-auto w-full bg-white p-5 sm:p-8 md:p-10 rounded-3xl shadow-sm border-2 border-slate-200 space-y-6 text-[#0A0D14]">
            <div className="border-b border-slate-200 pb-5">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#0A0D14] bg-slate-100 px-3 py-1 rounded-full border border-slate-300">
                Step 2 of 7 · Patient Registration & Consent / पंजीकरण
              </span>
              <h2 className="text-2xl md:text-3xl font-black text-[#0A0D14] mt-3 tracking-tight">
                Patient Registration & Consent
              </h2>
              <p className="text-slate-600 text-sm font-medium mt-1">
                Scan your ABHA App to pre-fill details or complete registration manually.
              </p>
            </div>

            {/* Senior Fast-Track One-Tap Button */}
            <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <span className="text-3xl p-2 bg-amber-400 text-[#0A0D14] rounded-2xl font-black shrink-0">👴</span>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-sm sm:text-base text-[#0A0D14]">
                      Senior Citizen Quick Walk-In (वरिष्ठ नागरिक त्वरित प्रवेश)
                    </span>
                    <span className="text-[10px] font-black uppercase tracking-wider bg-amber-300 text-[#0A0D14] px-2.5 py-0.5 rounded-full border border-amber-500">
                      ZERO TYPING · बिना लिखे
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 font-medium mt-0.5">
                    No smartphone or typing needed. Pre-fills senior registration in 1 second.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSeniorQuickWalkIn}
                className="min-h-[48px] px-5 py-2.5 bg-[#0A0D14] hover:bg-slate-800 text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-xs transition active:scale-95 flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <span>⚡ Senior 1-Tap Entry (वरिष्ठ वॉक-इन)</span>
              </button>
            </div>

            {/* Registration Mode Switcher */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <button
                type="button"
                onClick={() => setRegistrationMode('scan_share')}
                aria-pressed={registrationMode === 'scan_share'}
                className={`min-h-[64px] min-w-[48px] w-full p-4 rounded-2xl border-2 text-left flex items-center gap-3.5 transition-all cursor-pointer ${
                  registrationMode === 'scan_share'
                    ? 'border-[#0A0D14] bg-slate-50 shadow-sm ring-2 ring-[#0A0D14]/10'
                    : 'border-slate-200 bg-white hover:border-slate-400 hover:bg-slate-50/60'
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                    registrationMode === 'scan_share'
                      ? 'bg-[#0A0D14] text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  <QrCode className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-sm text-[#0A0D14]">Scan ABHA App (QR)</span>
                    <span className="text-[10px] bg-[#0A0D14] text-white font-bold px-2 py-0.5 rounded-full">
                      FAST TRACK
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 font-medium mt-0.5">Instant profile pre-fill via NHA Gateway</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRegistrationMode('manual')}
                aria-pressed={registrationMode === 'manual'}
                className={`min-h-[64px] min-w-[48px] w-full p-4 rounded-2xl border-2 text-left flex items-center gap-3.5 transition-all cursor-pointer ${
                  registrationMode === 'manual'
                    ? 'border-[#0A0D14] bg-slate-50 shadow-sm ring-2 ring-[#0A0D14]/10'
                    : 'border-slate-200 bg-white hover:border-slate-400 hover:bg-slate-50/60'
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                    registrationMode === 'manual'
                      ? 'bg-[#0A0D14] text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  <User className="w-6 h-6" />
                </div>
                <div>
                  <span className="font-black text-sm text-[#0A0D14]">Manual Entry / स्वयं भरें</span>
                  <p className="text-xs text-slate-600 font-medium mt-0.5">Walk-in without smartphone / ABHA card</p>
                </div>
              </button>
            </div>

            {/* TAB 1: ABDM SCAN & SHARE (QR DISPLAY & SSE LISTENER) */}
            {registrationMode === 'scan_share' && (
              <div className="bg-slate-50/70 p-5 sm:p-6 rounded-3xl border-2 border-slate-200 space-y-5">
                {/* NHA ABDM Gateway Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#0A0D14] flex items-center justify-center text-white font-black text-xs">
                      NHA
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-[#0A0D14]">
                        National Health Authority (ABDM Gateway)
                      </h3>
                      <p className="text-[11px] text-slate-600 font-semibold">
                        Ayushman Bharat Digital Mission · Scan & Share Counter #01
                      </p>
                    </div>
                  </div>
                  {abdmToken && (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-slate-600">Counter Token:</span>
                      <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-[#0A0D14] font-mono font-bold text-xs tracking-wider">
                        #{abdmToken}
                      </span>
                      {abdmExpiresAt ? (
                        <span className="text-[10px] text-slate-500 font-medium">(15m validity)</span>
                      ) : null}
                    </div>
                  )}
                </div>

                {abdmSuccessToast || abdmProfileReceived ? (
                  <div className="p-6 bg-emerald-50 border-2 border-emerald-400 rounded-2xl text-center space-y-3">
                    <CheckCircle2 className="w-12 h-12 text-emerald-700 mx-auto" />
                    <h4 className="text-base font-black text-emerald-950">{abdmSuccessToast}</h4>
                    <p className="text-xs font-semibold text-emerald-800">
                      Demographic data verified via NHA ABDM Gateway. Advancing to clinical triage...
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleStartSession(true)}
                      className="min-h-[48px] min-w-[48px] px-6 py-2.5 bg-[#0A0D14] hover:bg-slate-800 text-white rounded-xl text-xs font-extrabold shadow-sm transition inline-flex items-center justify-center cursor-pointer"
                    >
                      Proceed Now →
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                    {/* Visual QR Code Display */}
                    <div className="flex flex-col items-center justify-center p-5 bg-white rounded-2xl border-2 border-slate-200 relative overflow-hidden">
                      <div className="relative p-2.5 bg-white rounded-xl border border-slate-200">
                        {isAbdmScanning && !abdmQrData ? (
                          <div className="w-[190px] h-[190px] flex items-center justify-center">
                            <RefreshCw className="w-8 h-8 text-[#0A0D14] animate-spin" />
                          </div>
                        ) : (
                          <QRCodeSVG
                            value={abdmQrData || abdmToken || 'https://abdm.gov.in'}
                            size={190}
                            level="H"
                            includeMargin
                          />
                        )}
                      </div>
                      <div className="mt-3 flex items-center gap-2 text-xs font-bold text-[#0A0D14]">
                        <Radio className="w-4 h-4 text-emerald-700 animate-pulse" />
                        <span>Listening for ABHA App Scan (Live SSE)...</span>
                      </div>
                    </div>

                    {/* How to scan & Simulator CTA */}
                    <div className="space-y-4">
                      <div className="space-y-2.5">
                        <h4 className="text-sm font-black text-[#0A0D14] flex items-center gap-2">
                          <Smartphone className="w-4 h-4 text-[#0A0D14]" />
                          <span>How to Scan (कैसे स्कैन करें):</span>
                        </h4>
                        <ol className="text-xs sm:text-sm text-slate-700 space-y-2 list-decimal list-inside font-medium leading-relaxed">
                          <li>Open your <strong>ABHA App</strong> (Aarogya Setu, ABHA, Paytm, or Eka Care).</li>
                          <li>Tap <strong>Scan & Share (स्कैन और शेयर)</strong> at the top.</li>
                          <li>Point camera at the QR code on the left to share your profile.</li>
                        </ol>
                      </div>

                      <div className="pt-3 border-t border-slate-200 space-y-2">
                        <p className="text-[11px] text-slate-600 font-semibold">
                          Testing or no phone? Click below to simulate instant NHA webhook & SSE trigger:
                        </p>
                        <button
                          type="button"
                          onClick={() => void handleSimulateAbdmScan()}
                          className="w-full min-h-[48px] min-w-[48px] px-4 bg-[#0A0D14] hover:bg-slate-800 text-white rounded-xl text-xs font-extrabold shadow-xs flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer"
                        >
                          <Sparkles className="w-4 h-4" />
                          <span>Simulate Mobile App Scan (Riya Kapoor, 38Y)</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: MANUAL REGISTRATION FORM */}
            {registrationMode === 'manual' && (
              <div className="space-y-6">
                {/* Informant Selection */}
                <div className="space-y-3">
                  <label className="block text-sm font-extrabold text-[#0A0D14]">
                    Who is completing this intake? / फॉर्म कौन भर रहा है?
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {INFORMANTS.map((info) => {
                      const isSelected = selectedInformant === info.id;
                      const Icon = info.icon;
                      return (
                        <button
                          key={info.id}
                          type="button"
                          onClick={() => setSelectedInformant(info.id)}
                          aria-pressed={isSelected}
                          className={`w-full min-w-[48px] min-h-[76px] p-4 rounded-2xl border-2 text-center flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            isSelected
                              ? 'border-[#0A0D14] bg-slate-50 text-[#0A0D14] shadow-sm ring-2 ring-[#0A0D14]/10'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50'
                          }`}
                        >
                          <Icon className={`w-6 h-6 ${isSelected ? 'text-[#0A0D14]' : 'text-slate-600'}`} />
                          <div className="text-sm font-black">{info.label}</div>
                          <div className="text-[11px] text-slate-600 font-medium">{info.labelHi}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Patient Demographics (Manual Intake Form) */}
                <div className="space-y-4 bg-slate-50 p-5 rounded-2xl border-2 border-slate-200">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                    <h3 className="text-sm font-black text-[#0A0D14] flex items-center gap-2">
                      <User className="w-4 h-4 text-[#0A0D14]" />
                      <span>Patient Demographics / मरीज का विवरण</span>
                    </h3>
                    <span className="text-[11px] text-slate-600 font-semibold">Mandatory for OPD queue</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="patient-name-input" className="block text-xs font-extrabold text-[#0A0D14] mb-1.5">
                        Full Name / पूरा नाम <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="patient-name-input"
                        type="text"
                        value={patientName}
                        onChange={(e) => setPatientName(e.target.value)}
                        placeholder="e.g. Ramesh Kumar / रमेश कुमार"
                        className="w-full min-h-[48px] border-2 border-slate-300 rounded-xl px-3.5 text-sm font-semibold text-[#0A0D14] focus:outline-none focus:border-[#0A0D14] bg-white"
                      />
                    </div>

                    <div>
                      <label htmlFor="patient-phone-input" className="block text-xs font-extrabold text-[#0A0D14] mb-1.5">
                        Mobile Number / मोबाइल नंबर <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="patient-phone-input"
                        type="tel"
                        value={patientPhone}
                        onChange={(e) => setPatientPhone(e.target.value)}
                        placeholder="e.g. +91 98765 43210"
                        className="w-full min-h-[48px] border-2 border-slate-300 rounded-xl px-3.5 text-sm font-semibold text-[#0A0D14] focus:outline-none focus:border-[#0A0D14] bg-white"
                      />
                    </div>

                    <div>
                      <label htmlFor="patient-age-input" className="block text-xs font-extrabold text-[#0A0D14] mb-1.5">
                        Age / उम्र <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="patient-age-input"
                        type="number"
                        value={patientAge}
                        onChange={(e) => setPatientAge(e.target.value)}
                        placeholder="e.g. 42"
                        min="1"
                        max="120"
                        className="w-full min-h-[48px] border-2 border-slate-300 rounded-xl px-3.5 text-sm font-semibold text-[#0A0D14] focus:outline-none focus:border-[#0A0D14] bg-white"
                      />
                    </div>

                    <div>
                      <span className="block text-xs font-extrabold text-[#0A0D14] mb-1.5">
                        Gender / लिंग <span className="text-red-600">*</span>
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        {(['Male', 'Female', 'Other'] as const).map((gen) => (
                          <button
                            key={gen}
                            type="button"
                            onClick={() => setPatientGender(gen)}
                            aria-pressed={patientGender === gen}
                            className={`min-h-[48px] min-w-[48px] w-full px-2.5 rounded-xl text-xs font-extrabold transition border-2 flex items-center justify-center cursor-pointer ${
                              patientGender === gen
                                ? 'bg-[#0A0D14] text-white border-[#0A0D14] shadow-2xs'
                                : 'bg-white text-[#0A0D14] border-slate-300 hover:bg-slate-100'
                            }`}
                          >
                            {gen === 'Male' ? 'Male / पुरुष' : gen === 'Female' ? 'Female / महिला' : 'Other / अन्य'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* ABHA Number Input & PM-JAY Cashless Section */}
                <div className="space-y-3">
                  <label htmlFor="abha-id-input" className="block text-sm font-extrabold text-[#0A0D14]">
                    Ayushman Bharat Health Account (ABHA ID) / PM-JAY Card
                    <span className="text-xs font-semibold text-slate-600 ml-1.5">(Optional / यदि उपलब्ध हो)</span>
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      id="abha-id-input"
                      type="text"
                      value={abhaId}
                      onChange={(e) => setAbhaId(e.target.value)}
                      placeholder="e.g. 14-digit ABHA Number (91-XXXX-XXXX-XXXX) or PM-JAY Golden Card ID"
                      className="flex-1 min-h-[52px] border-2 border-slate-300 rounded-xl px-4 text-sm sm:text-base font-medium text-[#0A0D14] bg-white focus:outline-none focus:border-[#0A0D14] transition"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyPmjay}
                      disabled={isVerifyingPmjay}
                      className="min-h-[52px] px-6 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-sm rounded-xl flex items-center justify-center gap-2 shadow-xs transition disabled:opacity-50 shrink-0 cursor-pointer"
                    >
                      {isVerifyingPmjay ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Verifying... / जांच हो रही है</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-5 h-5" />
                          <span>Verify PM-JAY / पात्रता जांचें</span>
                        </>
                      )}
                    </button>
                  </div>

                  {pmjayVerified && (
                    <div className="p-4 bg-emerald-50 border-2 border-emerald-400 rounded-2xl flex items-center gap-3.5 text-emerald-950 animate-in fade-in">
                      <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-6 h-6" />
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-black flex items-center gap-2 flex-wrap">
                          <span>PM-JAY Cashless Benefits Active / आयुष्मान भारत सत्यापित</span>
                          <span className="text-[10px] bg-emerald-800 text-white px-2.5 py-0.5 rounded-full font-extrabold">100% Free</span>
                        </div>
                        <p className="text-xs text-emerald-900 font-medium mt-0.5">
                          Eligible for complete cashless OPD consultation, lab diagnostics, and hospital packages under Ayushman Bharat Pradhan Mantri Jan Arogya Yojana.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* DPDP Act 2023 Consent Box */}
                <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border-2 border-slate-300 flex items-start gap-3">
                  <label
                    htmlFor="consent"
                    className="min-h-[48px] min-w-[48px] inline-flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      id="consent"
                      checked={consentGiven}
                      onChange={(e) => setConsentGiven(e.target.checked)}
                      className="w-6 h-6 rounded border-slate-400 accent-[#0A0D14] cursor-pointer"
                    />
                  </label>
                  <label htmlFor="consent" className="text-sm text-slate-800 cursor-pointer leading-relaxed">
                    <span className="font-black text-[#0A0D14] block mb-1">
                      DPDP Act 2023 Digital Consent & Right to Erasure
                    </span>
                    I hereby authorize MediKiosk to process my clinical responses for triage and doctor allocation. Data will be retained for 30 days and securely purged thereafter. You may invoke the Walk-away Purge at any time.
                  </label>
                </div>
              </div>
            )}

            {/* Navigation Actions */}
            <div className="pt-4 border-t border-slate-200 flex flex-col-reverse sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => setCurrentStep('language')}
                className="w-full sm:w-1/3 min-h-[54px] rounded-xl border-2 border-slate-300 bg-white hover:bg-slate-100 font-extrabold text-[#0A0D14] transition text-base cursor-pointer"
              >
                ← Back / वापस
              </button>
              <button
                type="button"
                disabled={isLoading || (registrationMode === 'manual' && !consentGiven)}
                onClick={() => void handleStartSession(registrationMode === 'scan_share')}
                className={`w-full sm:w-2/3 min-h-[54px] rounded-xl font-extrabold text-base text-white shadow-sm flex items-center justify-center gap-2 transition-all ${
                  isLoading || (registrationMode === 'manual' && !consentGiven)
                    ? 'bg-slate-400 cursor-not-allowed'
                    : 'bg-[#0A0D14] hover:bg-slate-800 active:scale-[0.98] cursor-pointer'
                }`}
              >
                {isLoading ? (
                  <RefreshCw className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <span>Proceed to Vitals & Intake / आगे बढ़ें</span>
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* STAGE: IOT VITALS PERIPHERALS & NEWS2 ACUITY */}
        {currentStep === 'vitals' && (
          <div className="w-full max-w-4xl mx-auto">
            <VitalsCapturePanel
              sessionId={sessionId}
              onVitalsRecorded={(vitalsData, result) => {
                setRecordedVitals(vitalsData);
                setNews2Result(result);
                if (result.triggers_red_veto) {
                  setTriagePriorityLevel('critical');
                  setShowEmergencyModal(true);
                }
                setCurrentStep('conversation');
              }}
              onSkip={() => setCurrentStep('conversation')}
              onBack={() => setCurrentStep('registration')}
            />
          </div>
        )}

        {/* STAGE 4: VOICE INTAKE WITH AYUSH SAHAYAK AI & INTERACTIVE BODY MAP */}
        {currentStep === 'conversation' && (
          <div className="w-full flex flex-col gap-2">
            {/* Viewport-locked Split Workspace (1440x900 100% zoom fits cleanly in 1 screen) */}
            <div
              className={`w-full grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch ${
                isElderMode
                  ? 'lg:min-h-[560px]'
                  : 'lg:h-[calc(100vh-332px)] lg:min-h-[490px] lg:max-h-[568px]'
              }`}
            >
              {/* LEFT COLUMN (lg:col-span-6): UNIFIED INTERACTIVE PAIN & SYMPTOM MAPPER */}
              <div className="lg:col-span-6 h-full min-h-0 flex flex-col">
                <BodyMapContainer
                  reportResult={reportAnalysisResult}
                  selectedOrganIds={selectedBodyRegions}
                  patientLanguage={selectedLanguage === 'hi' ? 'hi' : 'en'}
                  modelGender={patientGender === 'Female' ? 'female' : 'male'}
                  onGenderChange={(g) => setPatientGender(g === 'female' ? 'Female' : 'Male')}
                  compact={true}
                  className="h-full flex-1 min-h-0"
                  quickSymptomChips={[
                    { id: 'heart', labelEn: '❤️ Chest Pain', labelHi: '❤️ सीने में दर्द' },
                    { id: 'lungs', labelEn: '🫁 Breathless', labelHi: '🫁 सांस फूलना' },
                    { id: 'stomach', labelEn: '🤢 Stomach Ache', labelHi: '🤢 पेट में दर्द' },
                    { id: 'kidneys', labelEn: '🩺 Back / Flank', labelHi: '🩺 कमर-पसली' },
                    { id: 'liver', labelEn: '🩸 Right Abd.', labelHi: '🩸 दाईं ओर' },
                    { id: 'brain', labelEn: '🤕 Headache', labelHi: '🤕 सिरदर्द' },
                  ]}
                  onQuickSymptomSelect={(chip) => {
                    const updated = Array.from(new Set([...selectedBodyRegions, chip.id]));
                    setSelectedBodyRegions(updated);
                    const symptomText =
                      selectedLanguage === 'hi'
                        ? `मुझे ${chip.labelHi.replace(/^[^\s]+\s*/, '')} महसूस हो रहा है।`
                        : `I am experiencing ${chip.labelEn.replace(/^[^\s]+\s*/, '')}.`;
                    void handleSendResponse(symptomText);
                    triggerCardiacRadiatingAlertIfMatched(updated);
                  }}
                  onSelectOrgan={(organId: string) => {
                    const updatedRegions = Array.from(new Set([...selectedBodyRegions, organId]));
                    setSelectedBodyRegions(updatedRegions);
                    triggerCardiacRadiatingAlertIfMatched(updatedRegions);
                  }}
                  onReportPainToAI={(organId: string, organName: string, severity = 'moderate') => {
                    const updatedRegions = Array.from(new Set([...selectedBodyRegions, organId]));
                    setSelectedBodyRegions(updatedRegions);
                    const sevHi =
                      severity === 'mild' ? 'हल्का' : severity === 'severe' ? 'गंभीर' : 'मध्यम';
                    const reportText =
                      selectedLanguage === 'hi'
                        ? `मुझे मेरे ${organName} के हिस्से में ${sevHi} दर्द और तकलीफ महसूस हो रही है।`
                        : `I am experiencing ${severity} pain and discomfort in my ${organName} area.`;
                    void handleSendResponse(reportText);
                    triggerCardiacRadiatingAlertIfMatched(updatedRegions);
                  }}
                  onRouteSpecialist={(specialist: string) => {
                    const match = doctors.find(
                      (d) =>
                        d.department.toLowerCase().includes(specialist.toLowerCase()) ||
                        specialist.toLowerCase().includes(d.department.toLowerCase())
                    );
                    if (match) {
                      setSelectedDoctorId(match.doctor_id);
                    } else {
                      const generalMed = doctors.find(
                        (d) =>
                          d.department.toLowerCase().includes('general') ||
                          d.department.toLowerCase().includes('medicine')
                      );
                      setSelectedDoctorId(generalMed ? generalMed.doctor_id : doctors[0]?.doctor_id || null);
                    }
                    setCurrentStep('services');
                  }}
                />
              </div>

              {/* RIGHT COLUMN (lg:col-span-6): AYUSH SAHAYAK AI VOICE & INTAKE CONSOLE */}
              <div className="lg:col-span-6 h-full min-h-0 flex flex-col gap-2">
                {triageAlert && (
                  <div
                    role="alert"
                    className="px-3 py-1.5 bg-red-50 border-2 border-red-500 rounded-xl text-red-950 text-xs flex items-center justify-between gap-2 shadow-xs shrink-0"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
                      <p className="m-0 min-w-0 leading-tight truncate" title={triageAlert}>
                        <strong className="font-black text-red-800 mr-1.5">
                          Emergency Warning / आपातकालीन चेतावनी:
                        </strong>
                        <span className="font-semibold text-red-950">{triageAlert}</span>
                      </p>
                    </div>
                    <span className="shrink-0 px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold uppercase tracking-wider">
                      {selectedLanguage === 'hi' ? 'अति आवश्यक' : 'Urgent'}
                    </span>
                  </div>
                )}

                {/* Chat & Voice Interaction Card — matched height with pinned top prompt & pinned bottom controls */}
                <div className="bg-white rounded-3xl shadow-sm border-2 border-slate-200 flex flex-col flex-1 min-h-0 overflow-hidden">
                  {/* Compact AyushSahayak Avatar Header with Integrated Step 4 Controls */}
                  <div className="px-3 py-1.5 bg-[#0A0D14] text-white flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 border-b border-slate-800 shrink-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <AyushSahayakAvatar
                        state={
                          triageAlert
                            ? 'alert'
                            : isListening || isRecordingAudio
                            ? 'listening'
                            : isLoading
                            ? 'thinking'
                            : isSpeaking
                            ? 'speaking'
                            : 'idle'
                        }
                        compact
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-black text-sm tracking-wide text-white whitespace-nowrap shrink-0">
                            AyushSahayak™ AI
                          </span>
                          <span className="text-[10px] bg-sky-500/25 text-sky-200 font-bold px-1.5 py-0.5 rounded-full border border-sky-400/35 shrink-0">
                            {selectedLanguage.toUpperCase()}
                          </span>
                          <span className="hidden sm:inline-flex text-[10px] font-black text-sky-300 bg-white/10 px-1.5 py-0.5 rounded-full border border-white/15 shrink-0">
                            {Math.round(intakeProgress * 100)}%
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300 m-0 truncate">
                          {isSpeaking
                            ? 'Speaking question...'
                            : isListening || isRecordingAudio
                            ? 'Listening to response...'
                            : isLoading
                            ? 'Analyzing response...'
                            : isIntakeComplete
                            ? 'Intake complete · Review & continue'
                            : 'Clinical Intake · Step 4/7'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 flex-wrap">
                      {!isElderMode && (
                        allocatedPorterTicket ? (
                          <span className="min-h-[34px] inline-flex items-center gap-1 bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 px-2 py-1 rounded-xl text-[11px] font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                            <span>Porter: {allocatedPorterTicket}</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={handleRequestWheelchair}
                            disabled={isRequestingWheelchair}
                            className="min-h-[34px] px-2 py-1 bg-amber-300/95 hover:bg-amber-400 text-[#0A0D14] font-extrabold text-[11px] rounded-xl border border-amber-500 transition flex items-center gap-1 cursor-pointer"
                            aria-label="Request Wheelchair or Stretcher Assistance"
                          >
                            <span aria-hidden="true">♿</span>
                            <span>{isRequestingWheelchair ? 'Requesting...' : 'Wheelchair'}</span>
                          </button>
                        )
                      )}
                      <button
                        type="button"
                        data-skip-tooltip="true"
                        onClick={handleSpeakCurrentStepGuidance}
                        className="min-h-[34px] px-2 py-1 rounded-xl bg-white/12 hover:bg-white/22 text-white border border-white/20 transition flex items-center justify-center gap-1 text-[11px] font-extrabold cursor-pointer"
                        aria-label="Listen to step guidance"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-sky-300" />
                        <span>{selectedLanguage === 'hi' ? 'सुनें' : 'Listen'}</span>
                      </button>
                      <button
                        type="button"
                        data-skip-tooltip="true"
                        onClick={() => {
                          assistant.openAssistant({ currentStep });
                        }}
                        className="min-h-[34px] px-2 py-1 rounded-xl bg-sky-500/25 hover:bg-sky-500/35 text-white border border-sky-400/45 text-[11px] font-extrabold transition flex items-center gap-1 cursor-pointer"
                        aria-label="Ask AyushSathi AI Assistant for step-by-step guidance"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-sky-300" />
                        <span>Guide</span>
                        <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      </button>
                      <button
                        type="button"
                        data-skip-tooltip="true"
                        onClick={handleReplayQuestion}
                        className="min-h-[34px] px-2 py-1 rounded-xl bg-white/15 hover:bg-white/25 text-white transition flex items-center justify-center gap-1 text-[11px] font-bold cursor-pointer"
                        aria-label={isSpeaking ? 'Mute speech' : 'Replay question voice'}
                      >
                        {isSpeaking ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5 text-rose-300" />
                            <span>Mute</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5 text-sky-300" />
                            <span>Replay</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Current Question + Prominent Tap-to-Speak Bar */}
                  <div className="px-3.5 py-2 bg-sky-50/70 border-b border-sky-200/80 space-y-1.5 shrink-0">
                    <div className="flex items-start gap-2">
                      <div className="w-6 h-6 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                        <Sparkles className="w-3.5 h-3.5" />
                      </div>
                      <p className="text-sm font-extrabold text-[#0A0D14] leading-snug m-0">
                        {currentQuestion}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={handleToggleTapToSpeak}
                          disabled={isTranscribingAudio || isLoading}
                          className={`min-h-[38px] flex items-center justify-center gap-2 px-3.5 py-1 rounded-xl font-extrabold text-xs shadow-xs transition-all active:scale-95 cursor-pointer ${
                            isListening || isRecordingAudio
                              ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse ring-4 ring-rose-300'
                              : isTranscribingAudio
                              ? 'bg-slate-700 text-white cursor-wait'
                              : 'bg-blue-600 hover:bg-blue-700 text-white'
                          }`}
                        >
                          {isListening || isRecordingAudio ? (
                            <>
                              <Square className="w-4 h-4 fill-white" />
                              <span>Stop Listening (रोकें)</span>
                            </>
                          ) : isTranscribingAudio ? (
                            <>
                              <RefreshCw className="w-4 h-4 animate-spin text-white" />
                              <span>Transcribing Audio...</span>
                            </>
                          ) : (
                            <>
                              <Mic className="w-4 h-4 text-white" />
                              <span>Tap to Speak (बोलें)</span>
                            </>
                          )}
                        </button>

                        <span className="text-[11px] text-slate-700 font-semibold hidden sm:inline">
                          {isListening
                            ? '🎙️ Listening live... Speak now'
                            : isRecordingAudio
                            ? '🎙️ Recording... Tap stop when done'
                            : isTranscribingAudio
                            ? '⚡ Converting speech to text...'
                            : `Speak in ${selectedLanguage.toUpperCase()} — real-time transcription`}
                        </span>
                      </div>

                      {(isListening || isRecordingAudio) && (
                        <div className="flex items-center gap-1.5 px-2.5 py-1 bg-rose-50 border border-rose-300 rounded-full text-rose-800 font-extrabold text-[10px]">
                          <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
                          <span>{isListening ? 'LISTENING LIVE' : 'RECORDING'}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Transcribed Speech Banner */}
                  {(interimTranscript || lastTranscribedSnippet) && (
                    <div className="mx-3 mt-2 p-2.5 bg-emerald-50 border border-emerald-300 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-950 shrink-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-6 h-6 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0">
                          <Sparkles className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                          <span className="font-extrabold uppercase text-[10px] tracking-wider text-emerald-800 block">
                            Transcribed Speech:
                          </span>
                          <span className="font-bold text-emerald-950 text-xs break-words">
                            "{interimTranscript || lastTranscribedSnippet}"
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            if (lastTranscribedSnippet) void handleSendResponse(lastTranscribedSnippet);
                          }}
                          className="min-h-[38px] px-3 py-1 bg-[#0A0D14] hover:bg-blue-700 text-white font-bold rounded-lg text-xs transition active:scale-95 cursor-pointer"
                        >
                          Send
                        </button>
                        <button
                          type="button"
                          onClick={() => setLastTranscribedSnippet(null)}
                          className="min-h-[38px] min-w-[38px] text-slate-700 hover:text-[#0A0D14] text-base font-bold flex items-center justify-center rounded-lg hover:bg-slate-200 transition cursor-pointer"
                          aria-label="Dismiss transcript"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  )}

                  {audioRecordingError && (
                    <div className="mx-3 mt-2 p-2.5 bg-red-50 border border-red-300 rounded-xl flex items-center gap-2 text-xs font-semibold text-red-900 shrink-0">
                      <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
                      <span>{audioRecordingError}</span>
                    </div>
                  )}

                  {/* Compact Scrollable Chat Messages Stream */}
                  <div
                    ref={chatScrollRef}
                    className="flex-1 min-h-0 p-2.5 overflow-y-auto space-y-2 bg-[#F8FAFC] overscroll-contain"
                  >
                    {messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${msg.sender === 'patient' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 shadow-2xs text-sm ${
                            msg.sender === 'patient'
                              ? 'bg-[#0A0D14] text-white rounded-br-none'
                              : 'bg-white text-[#0A0D14] border border-slate-200 rounded-bl-none'
                          }`}
                        >
                          <p className="m-0 leading-relaxed font-medium">{msg.text}</p>
                          <div
                            className={`text-[10px] mt-1 text-right font-mono ${
                              msg.sender === 'patient' ? 'text-slate-300' : 'text-slate-500'
                            }`}
                          >
                            {msg.timestamp}
                          </div>
                        </div>
                      </div>
                    ))}

                    {messages.length <= 2 && !isLoading && (
                      <div className="bg-white border border-sky-200/90 rounded-xl px-2.5 py-1.5 text-[11px] text-slate-700 space-y-1 shadow-2xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">
                            {selectedLanguage === 'hi'
                              ? 'आगे कैसे बताएं (Voice / Body Map)'
                              : 'Quick Clinical Tips'}
                          </span>
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                            {selectedBodyRegions.length > 0
                              ? `${selectedBodyRegions.length} zone selected`
                              : 'Ready'}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1 text-[10.5px] font-semibold">
                          <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-900 border border-sky-200">
                            🎙️ Speak or tap a quick chip
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200">
                            ⏱️ Duration & severity
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-900 border border-indigo-200">
                            🫀 Tap left body zones
                          </span>
                        </div>
                      </div>
                    )}

                    {isLoading && (
                      <div className="flex items-center gap-2 text-slate-700 text-xs font-semibold bg-white px-3.5 py-1.5 rounded-full w-max border border-slate-200 shadow-2xs">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-600" />
                        <span>AyushSahayak is analyzing response...</span>
                      </div>
                    )}

                    {isIntakeComplete && (
                      <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-500 p-3.5 shadow-xs space-y-2.5">
                        <div className="flex items-start gap-2.5">
                          <div className="w-7 h-7 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                            <CheckCircle2 className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-black uppercase tracking-wider text-emerald-900">
                              {selectedLanguage === 'hi'
                                ? 'प्राथमिक जांच पूर्ण'
                                : 'Clinical Intake Complete'}
                            </div>
                            <p className="text-xs font-semibold text-emerald-950 m-0 mt-0.5 leading-snug">
                              {selectedLanguage === 'hi'
                                ? 'अपने उत्तर पढ़ें और तैयार होने पर दस्तावेज़ स्कैन के लिए आगे बढ़ें।'
                                : 'Review your responses above. Click below when you are ready to continue to documents.'}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            stopTTS();
                            setCurrentStep('documents');
                          }}
                          className="w-full min-h-[44px] px-4 py-2 bg-[#0A0D14] hover:bg-blue-700 text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-sm transition active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <span>
                            {selectedLanguage === 'hi'
                              ? 'दस्तावेज़ पर आगे बढ़ें · Continue to Documents →'
                              : 'Continue to Documents →'}
                          </span>
                        </button>
                      </div>
                    )}

                    {isListening && (
                      <div className="flex items-center gap-2 text-rose-700 text-xs font-bold bg-rose-50 px-3.5 py-1.5 rounded-full w-max border border-rose-300 shadow-2xs">
                        <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
                        <span>Listening... {interimTranscript && `"${interimTranscript}"`}</span>
                      </div>
                    )}
                  </div>

                  {/* Pinned Bottom Quick-Reply Chips + Voice/Text Input */}
                  <div className="mt-auto shrink-0 bg-white border-t border-slate-200">
                    {currentQuickReplies.length > 0 && (
                      <div className="px-3 py-1 bg-slate-50/95 border-b border-slate-200 flex flex-nowrap items-center gap-1 overflow-x-auto">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700 mr-0.5 shrink-0">
                          Quick:
                        </span>
                        {currentQuickReplies.map((pill: string) => (
                          <button
                            key={pill}
                            type="button"
                            onClick={() => void handleSendResponse(pill)}
                            className="min-h-[30px] px-2.5 py-0.5 bg-white border border-slate-300 hover:bg-sky-50 hover:border-blue-400 text-[#0A0D14] font-bold rounded-lg text-[11px] whitespace-nowrap shrink-0 transition active:scale-95 flex items-center justify-center cursor-pointer"
                          >
                            {pill}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="px-3 py-1.5 flex items-center gap-2">
                      <button
                        type="button"
                        data-skip-tooltip="true"
                        onClick={handleToggleTapToSpeak}
                        disabled={isTranscribingAudio || isLoading}
                        className={`min-w-[40px] min-h-[40px] rounded-xl text-white shadow-2xs flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                          isRecordingAudio || isListening
                            ? 'bg-rose-600 animate-pulse ring-4 ring-rose-400/40'
                            : isTranscribingAudio
                            ? 'bg-slate-700 animate-pulse'
                            : 'bg-blue-600 hover:bg-blue-700'
                        }`}
                        aria-label={isRecordingAudio ? 'Stop recording & transcribe' : 'Tap to speak'}
                      >
                        {isRecordingAudio ? (
                          <Square className="w-4 h-4 fill-white" />
                        ) : isTranscribingAudio ? (
                          <RefreshCw className="w-4 h-4 animate-spin text-white" />
                        ) : isListening ? (
                          <Mic className="w-4 h-4 animate-bounce" />
                        ) : (
                          <Mic className="w-4 h-4" />
                        )}
                      </button>

                      {/* Real-time Dynamic Sound-Wave Visualizer */}
                      {(isListening || isRecordingAudio) && (
                        <div className="flex items-center gap-1 px-2 py-1.5 bg-rose-50 border border-rose-200 rounded-xl shrink-0">
                          <span className="text-[10px] font-bold text-rose-700 mr-1 flex items-center gap-1">
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                hasAudioInput || isRecordingAudio
                                  ? 'bg-emerald-600 animate-ping'
                                  : 'bg-rose-600 animate-pulse'
                              }`}
                            />
                            {isRecordingAudio ? 'Rec' : hasAudioInput ? 'Live' : 'Mic'}
                          </span>
                          {[0.4, 0.9, 1.3, 0.7, 1.1, 0.5, 1.0, 0.6].map((multiplier, idx) => {
                            const level = audioLevel > 0 ? audioLevel : 18;
                            const barHeight = Math.max(5, Math.min(22, Math.round(level * multiplier * 0.32)));
                            return (
                              <div
                                key={idx}
                                className="w-1 bg-rose-600 rounded-full transition-all duration-75"
                                style={{ height: `${barHeight}px` }}
                              />
                            );
                          })}
                        </div>
                      )}

                      <input
                        type="text"
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && void handleSendResponse()}
                        placeholder={
                          isRecordingAudio
                            ? 'Recording audio... Speak clearly'
                            : isTranscribingAudio
                            ? 'Transcribing audio...'
                            : isListening
                            ? 'Listening... speak into kiosk mic'
                            : 'Type or speak your answer...'
                        }
                        className="flex-1 min-w-0 min-h-[40px] border-2 border-slate-300 rounded-xl px-3 text-sm text-[#0A0D14] bg-white focus:outline-none focus:border-blue-600 transition"
                      />

                      <button
                        type="button"
                        disabled={!inputText.trim() || isLoading || isTranscribingAudio}
                        onClick={() => void handleSendResponse()}
                        aria-label="Send symptom response"
                        className="min-w-[40px] min-h-[40px] px-3 bg-[#0A0D14] hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-xl shadow-2xs flex items-center justify-center transition active:scale-95 cursor-pointer shrink-0"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* SLIM BOTTOM ACTION FOOTER: Review Vitals | Optional CardioVision Trigger | Next: Documents */}
            <div className="w-full bg-white border-2 border-slate-200 rounded-2xl px-3 py-1.5 sm:pr-44 shadow-2xs flex flex-wrap items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCurrentStep('vitals')}
                className="min-h-[40px] px-3 py-1 border border-slate-300 bg-white hover:bg-slate-100 text-[#0A0D14] text-xs font-bold rounded-xl flex items-center gap-1.5 transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Review Vitals / पूर्व जांच</span>
              </button>

              <button
                type="button"
                onClick={() => setIsCardioAccordionOpen((prev) => !prev)}
                aria-expanded={isCardioAccordionOpen}
                aria-controls="cardiovision-accordion-panel"
                className={`min-h-[40px] px-3 py-1 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                  isCardioAccordionOpen || hasCardiacRedFlag
                    ? 'bg-[#0A0D14] hover:bg-slate-900 text-white border-[#0A0D14]'
                    : 'bg-rose-50/85 hover:bg-rose-100 text-rose-950 border-rose-200'
                }`}
              >
                <HeartPulse
                  className={`w-4 h-4 shrink-0 ${
                    isCardioAccordionOpen || hasCardiacRedFlag ? 'text-rose-400' : 'text-rose-600'
                  }`}
                  aria-hidden="true"
                />
                <span>Optional Pre-Intake CardioVision Heart Screen (2D / 3D)</span>
                {hasCardiacRedFlag && (
                  <span className="rounded-full bg-rose-600 text-white px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                    Cardiac Flag
                  </span>
                )}
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    isCardioAccordionOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={() => {
                  stopTTS();
                  setCurrentStep('documents');
                }}
                className={`min-h-[40px] px-4 py-1 text-white font-extrabold text-xs sm:text-sm rounded-xl transition flex items-center gap-1.5 active:scale-95 cursor-pointer shadow-2xs ${
                  isIntakeComplete
                    ? 'bg-blue-600 hover:bg-blue-700 ring-2 ring-emerald-400'
                    : 'bg-[#0A0D14] hover:bg-blue-700'
                }`}
              >
                <span>Next: Documents</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Expandable CardioVision Panel (renders cleanly below footer without distorting Step 4 split) */}
            {isCardioAccordionOpen && (
              <div
                id="cardiovision-accordion-panel"
                className="bg-white border-2 border-slate-200 rounded-3xl p-4 sm:p-5 shadow-sm"
              >
                <CardioVisionPanel
                  patientAge={patientAge}
                  sessionId={sessionId}
                  onInspect3d={onInspect3d}
                  onOpenAssistant={onOpenAssistant}
                />
              </div>
            )}
          </div>
        )}

        {/* STAGE 5: DOCUMENT SCANNER */}
        {currentStep === 'documents' && (
          <div className="w-full max-w-4xl mx-auto bg-white p-5 sm:p-8 md:p-10 rounded-3xl shadow-sm border-2 border-slate-200 space-y-6 text-[#0A0D14]">
            <div className="border-b border-slate-200 pb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#0A0D14] bg-slate-100 px-3 py-1 rounded-full border border-slate-300">
                  Step 5 of 7 · Prescription & Document Scanner / पर्चा व रिपोर्ट
                </span>
                <h2 className="text-2xl md:text-3xl font-black text-[#0A0D14] mt-2.5 flex items-center gap-2.5 tracking-tight">
                  <FileText className="w-7 h-7 text-[#0A0D14]" />
                  <span>Scan Medical Documents</span>
                </h2>
              </div>
            </div>

            <p className="text-slate-600 text-sm font-medium">
              Place prior prescriptions, discharge summaries, or lab reports in front of the kiosk scanner, or continue without documents.
            </p>

            <DocumentScanner
              sessionId={sessionId}
              onUploadComplete={(docs) => {
                const allDocs = [...scannedDocs, ...docs];
                setScannedDocs(allDocs);
                const summaries = allDocs
                  .map((d: any) => d.ocr?.summary || '')
                  .filter((s: string) => s.length > 0)
                  .join('\n\n');
                if (summaries) {
                  const applyOfflineReportAnalysis = () => {
                    const offlineReport: ReportAnalysisResult = {
                      report_id: `offline-rep-${Date.now()}`,
                      report_date: new Date().toISOString().split('T')[0],
                      extracted_analytes: [
                        {
                          analyte_key: 'systolic_lipid_screen',
                          raw_name: 'Cardiometabolic Screen',
                          raw_value: 1,
                          raw_unit: 'panel',
                          normalized_value: 1,
                          normalized_unit: 'panel',
                          severity: 'borderline',
                          confidence: 0.85,
                          report_source_text: summaries.slice(0, 140),
                        },
                      ],
                      organ_findings: [
                        {
                          organ_id: 'heart',
                          organ_name_en: 'Heart & Coronary Vessels',
                          organ_name_hi: 'हृदय एवं कोरोनरी धमनियाँ',
                          system: 'Cardiovascular',
                          severity: 'borderline',
                          associated_analytes: [],
                          red_flag_alerts: [],
                          specialist_routing: 'Cardiology / General Medicine',
                          function_summary:
                            'Correlated locally from uploaded prescription/lab summary (Static Demo offline analyzer).',
                          doctor_questions: [
                            'Review current BP medication timing and ECG baseline.',
                          ],
                        },
                      ],
                      affected_organ_ids: ['heart'],
                      critical_veto_present: false,
                      emergency_guidance: null,
                      mean_confidence: 0.85,
                    };
                    setReportAnalysisResult(offlineReport);
                  };

                  analyzeClinicalReportApiReportOrganAnalyzePost({
                    body: { text: summaries },
                  })
                    .then((res) => {
                      if (hasJsonData(res)) {
                        setReportAnalysisResult(res.data);
                        if (res.data.critical_veto_present) {
                          setTriagePriorityLevel('critical');
                          setTriageAlert(
                            res.data.emergency_guidance ||
                              'Critical lab values detected requiring urgent evaluation.'
                          );
                          setShowEmergencyModal(true);
                        }
                      } else {
                        applyOfflineReportAnalysis();
                      }
                    })
                    .catch(() => {
                      applyOfflineReportAnalysis();
                    });
                }
              }}
            />

            {reportAnalysisResult && (
              <div className="mt-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#0A0D14] bg-slate-100 px-3 py-1 rounded-full border border-slate-300">
                    Correlated Organ Findings ({reportAnalysisResult.affected_organ_ids.length} affected)
                  </span>
                  <span className="text-xs text-slate-600 font-medium">
                    Click any highlighted organ below for doctor discussion points
                  </span>
                </div>
                <BodyMapContainer
                  reportResult={reportAnalysisResult}
                  selectedOrganIds={selectedBodyRegions}
                  patientLanguage={selectedLanguage === 'hi' ? 'hi' : 'en'}
                  modelGender={patientGender === 'Female' ? 'female' : 'male'}
                  onGenderChange={(g) => setPatientGender(g === 'female' ? 'Female' : 'Male')}
                  onSelectOrgan={(organId: string) => {
                    setSelectedBodyRegions((prev: string[]) => Array.from(new Set([...prev, organId])));
                  }}
                  onRouteSpecialist={(specialist: string) => {
                    const match = doctors.find(
                      (d) =>
                        d.department.toLowerCase().includes(specialist.toLowerCase()) ||
                        specialist.toLowerCase().includes(d.department.toLowerCase())
                    );
                    if (match) {
                      setSelectedDoctorId(match.doctor_id);
                    }
                    setCurrentStep('services');
                  }}
                />
              </div>
            )}

            {scannedDocs.length > 0 && (
              <div className="p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#0A0D14] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    <span>Attached Scanned Records ({scannedDocs.length})</span>
                  </h4>
                  <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-300">
                    Linked to Session
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {scannedDocs.map((doc, idx) => (
                    <div key={idx} className="p-3 bg-white border border-slate-200 rounded-xl text-left flex items-start gap-3">
                      <FileText className="w-5 h-5 text-[#0A0D14] shrink-0 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold text-[#0A0D14] truncate">
                          {doc.ocr?.document_type || 'Prescription / Lab Record'}
                        </div>
                        <div className="text-[11px] text-slate-600 truncate">
                          {doc.ocr?.confidence ? `OCR Confidence: ${Math.round(doc.ocr.confidence * 100)}%` : 'Attached to Session'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-5 flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center gap-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setCurrentStep('conversation')}
                className="px-6 min-h-[54px] rounded-xl border-2 border-slate-300 bg-white font-extrabold text-[#0A0D14] hover:bg-slate-100 transition cursor-pointer"
              >
                ← Back to Voice Intake
              </button>
              <button
                type="button"
                onClick={() => {
                  const rec = getDoctorRecommendation(detectedCategory);
                  const match = doctors.find(
                    (d) =>
                      d.full_name.toLowerCase().includes(rec.recommendedDoctorName.toLowerCase()) ||
                      d.department.toLowerCase() === rec.department.toLowerCase()
                  );
                  if (match) {
                    setSelectedDoctorId(match.doctor_id);
                  }
                  setCurrentStep('services');
                }}
                className="px-8 min-h-[54px] bg-[#0A0D14] hover:bg-slate-800 text-white text-base font-extrabold rounded-xl flex items-center justify-center gap-2 shadow-sm transition cursor-pointer active:scale-[0.98]"
              >
                <span>Continue to Doctor & Services</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {/* STAGE 6: DOCTOR & PACKAGE CATALOG */}
        {currentStep === 'services' && (
          <div className="w-full max-w-5xl mx-auto space-y-6 text-[#0A0D14]">
            <div className="text-center max-w-2xl mx-auto">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#0A0D14] bg-white px-3.5 py-1 rounded-full border-2 border-slate-200">
                Step 6 of 7 · Department & Doctor Routing / डॉक्टर चयन
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-[#0A0D14] mt-3 tracking-tight">
                Select Attending Doctor & Health Package
              </h2>
              <p className="text-slate-600 text-sm font-medium mt-1">
                Choose an available specialist for your consultation and optionally add a preventive package.
              </p>
            </div>

            {/* AI Clinical Specialty Recommendation Banner */}
            {(() => {
              const rec = getDoctorRecommendation(detectedCategory);

              let organSpecialty = '';
              let organReason = '';
              const allFlaggedOrgans = Array.from(
                new Set([...selectedBodyRegions, ...(reportAnalysisResult?.affected_organ_ids || [])])
              );

              if (allFlaggedOrgans.includes('heart')) {
                organSpecialty = 'Cardiology';
                organReason = 'Patient reported cardiovascular symptoms (Chest/Heart)';
              } else if (allFlaggedOrgans.includes('lungs')) {
                organSpecialty = 'Pulmonology';
                organReason = 'Patient reported respiratory symptoms (Lungs/Airways)';
              } else if (allFlaggedOrgans.includes('kidneys') || allFlaggedOrgans.includes('bladder')) {
                organSpecialty = 'Nephrology';
                organReason = 'Patient reported renal or urinary tract symptoms';
              } else if (allFlaggedOrgans.includes('uterus') || allFlaggedOrgans.includes('ovaries')) {
                organSpecialty = 'Gynecology';
                organReason = 'Patient reported pelvic reproductive symptoms';
              } else if (
                allFlaggedOrgans.includes('liver') ||
                allFlaggedOrgans.includes('stomach') ||
                allFlaggedOrgans.includes('gallbladder') ||
                allFlaggedOrgans.includes('pancreas') ||
                allFlaggedOrgans.includes('small_intestine') ||
                allFlaggedOrgans.includes('large_intestine')
              ) {
                organSpecialty = 'Gastroenterology';
                organReason = 'Patient reported gastrointestinal or hepatic symptoms';
              } else if (allFlaggedOrgans.includes('brain')) {
                organSpecialty = 'Neurology';
                organReason = 'Patient reported cephalic or neurological symptoms';
              }

              const targetDepartment = organSpecialty || rec.department;
              const matchedDoctor =
                doctors.find((d) => d.department.toLowerCase().includes(targetDepartment.toLowerCase())) ||
                doctors.find((d) => d.full_name.toLowerCase().includes(rec.recommendedDoctorName.toLowerCase())) ||
                doctors[0];
              const recommendedName = matchedDoctor ? matchedDoctor.full_name : rec.recommendedDoctorName;
              const reasonText = organReason || rec.reason;

              return (
                <div className="bg-[#0A0D14] text-white p-5 rounded-3xl shadow-sm border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start sm:items-center gap-4">
                    <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center border border-white/20 shrink-0">
                      <Sparkles className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0A0D14] bg-white px-2.5 py-0.5 rounded-full">
                          AI Smart Recommendation
                        </span>
                        {allFlaggedOrgans.length > 0 && (
                          <span className="text-[10px] font-bold uppercase tracking-wider bg-white/15 text-white px-2.5 py-0.5 rounded-full border border-white/25">
                            Focus: {allFlaggedOrgans.map((o) => o.replace('_', ' ').toUpperCase()).join(', ')}
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-bold text-white mt-1.5">
                        Recommended: <span className="underline font-black">{recommendedName}</span> ({targetDepartment}) — {reasonText}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (matchedDoctor) {
                        setSelectedDoctorId(matchedDoctor.doctor_id);
                      }
                    }}
                    className="min-h-[48px] min-w-[48px] px-5 py-2.5 bg-white hover:bg-slate-100 text-[#0A0D14] rounded-xl text-xs font-extrabold shadow-xs transition active:scale-95 shrink-0 flex items-center justify-center cursor-pointer"
                  >
                    Select Recommended Specialist
                  </button>
                </div>
              );
            })()}

            {/* Pre-Consultation Standing Orders Card */}
            <StandingOrdersCard
              standingOrders={standingOrders}
              isLoading={isLoadingStandingOrders}
              patientLanguage={selectedLanguage}
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Doctor Directory */}
              <div className="bg-white p-5 sm:p-7 rounded-3xl shadow-sm border-2 border-slate-200 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                  <h3 className="text-xl font-black text-[#0A0D14] flex items-center gap-2">
                    <Stethoscope className="w-6 h-6 text-[#0A0D14]" />
                    <span>Attending Doctors</span>
                  </h3>
                  <span className="text-xs text-slate-600 font-bold bg-slate-100 px-2.5 py-1 rounded-full">
                    {doctors.length} Available
                  </span>
                </div>

                <div className="space-y-3.5">
                  {doctors.map((doc) => {
                    const isSelected = selectedDoctorId === doc.doctor_id;
                    const rec = getDoctorRecommendation(detectedCategory);
                    const isRecommended =
                      doc.full_name.toLowerCase().includes(rec.recommendedDoctorName.toLowerCase()) ||
                      doc.department.toLowerCase() === rec.department.toLowerCase();
                    return (
                      <button
                        key={doc.doctor_id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedDoctorId(doc.doctor_id)}
                        className={`min-h-[48px] min-w-[48px] w-full p-4 rounded-2xl border-2 text-left cursor-pointer transition-all block ${
                          isSelected
                            ? 'border-[#0A0D14] bg-slate-50 shadow-sm ring-2 ring-[#0A0D14]/10'
                            : 'border-slate-200 hover:border-slate-400 bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-black text-lg text-[#0A0D14]">
                                {doc.full_name}
                              </span>
                              {isRecommended && (
                                <span className="text-[10px] font-extrabold bg-[#0A0D14] text-white px-2.5 py-0.5 rounded-full flex items-center gap-1">
                                  <Sparkles className="w-3 h-3" /> Recommended
                                </span>
                              )}
                            </div>
                            <div className="text-xs font-bold text-slate-700 mt-0.5">
                              {doc.department} · {doc.degrees.join(', ')}
                            </div>
                            <div className="text-xs text-slate-600 mt-1">
                              {doc.seniority_tier} · {doc.experience_years} Years Experience
                            </div>
                            {doc.chamber_room && (
                              <div className="text-xs font-semibold text-[#0A0D14] mt-1.5 flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5 text-[#0A0D14]" />
                                <span>{doc.chamber_room}</span>
                              </div>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-lg font-black text-[#0A0D14]">
                              ₹{doc.consultation_fee_inr}
                            </div>
                            <div className="text-[10px] text-slate-600 uppercase font-bold">
                              Consult Fee
                            </div>
                            {isSelected && (
                              <span className="mt-2 inline-flex items-center p-1.5 bg-[#0A0D14] text-white rounded-full">
                                <Check className="w-3.5 h-3.5 stroke-[3]" />
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="text-slate-700 font-semibold">
                            Rating: ★ {doc.rating || 4.8} ({doc.review_count} reviews)
                          </span>
                          {doc.pmjay_accepted && (
                            <span className="bg-emerald-50 text-emerald-900 border border-emerald-300 font-bold px-2.5 py-0.5 rounded-full text-[11px]">
                              PM-JAY Accepted
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Hospital Health Packages */}
              <div className="bg-white p-5 sm:p-7 rounded-3xl shadow-sm border-2 border-slate-200 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                  <h3 className="text-xl font-black text-[#0A0D14] flex items-center gap-2">
                    <Activity className="w-6 h-6 text-[#0A0D14]" />
                    <span>Health Packages</span>
                  </h3>
                  <span className="text-xs text-slate-600 font-bold bg-slate-100 px-2.5 py-1 rounded-full">
                    Optional
                  </span>
                </div>

                <div className="space-y-3.5">
                  {packages.map((pkg) => {
                    const isSelected = selectedPackageIds.includes(pkg.package_id);
                    return (
                      <button
                        key={pkg.package_id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          setSelectedPackageIds((prev) =>
                            prev.includes(pkg.package_id) ? [] : [pkg.package_id]
                          );
                        }}
                        className={`min-h-[48px] min-w-[48px] w-full p-4 rounded-2xl border-2 text-left cursor-pointer transition-all block ${
                          isSelected
                            ? 'border-[#0A0D14] bg-slate-50 shadow-sm ring-2 ring-[#0A0D14]/10'
                            : 'border-slate-200 hover:border-slate-400 bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="font-black text-lg text-[#0A0D14]">
                              {pkg.title}
                            </div>
                            <div className="text-xs font-bold text-slate-700 mt-0.5">
                              {pkg.department} · {pkg.category}
                            </div>
                            <p className="text-xs text-slate-600 mt-1 line-clamp-2 font-medium">
                              {pkg.description}
                            </p>
                          </div>
                          <div className="text-right whitespace-nowrap shrink-0">
                            <div className="text-lg font-black text-[#0A0D14]">
                              ₹{pkg.discounted_price_inr || pkg.price_inr}
                            </div>
                            {pkg.discounted_price_inr && (
                              <div className="text-xs text-slate-500 line-through">
                                ₹{pkg.price_inr}
                              </div>
                            )}
                            {isSelected && (
                              <span className="mt-2 inline-flex items-center p-1.5 bg-[#0A0D14] text-white rounded-full">
                                <Check className="w-3.5 h-3.5 stroke-[3]" />
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Inclusions Chips */}
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {pkg.inclusions.map((inc, i) => (
                            <span
                              key={i}
                              className="text-[10px] bg-slate-100 text-slate-800 border border-slate-200 px-2 py-0.5 rounded font-semibold"
                            >
                              {inc}
                            </span>
                          ))}
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-slate-200 flex items-center justify-between text-xs">
                          <span className="text-slate-600 font-semibold">
                            Report: ~{pkg.turnaround_hours}h
                          </span>
                          {pkg.pmjay_covered && (
                            <span className="bg-emerald-50 text-emerald-900 border border-emerald-300 font-bold px-2.5 py-0.5 rounded-full text-[11px]">
                              PM-JAY Covered
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bottom Proceed Action */}
            <div className="flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCurrentStep('documents')}
                className="px-6 min-h-[56px] rounded-xl border-2 border-slate-300 bg-white font-extrabold text-[#0A0D14] hover:bg-slate-100 transition cursor-pointer"
              >
                ← Back to Documents
              </button>

              <button
                type="button"
                onClick={() => {
                  const total =
                    (activeDoctor?.consultation_fee_inr || 0) +
                    (activePackage?.discounted_price_inr || activePackage?.price_inr || 0);
                  if (total > 0 && !pmjayVerified) {
                    setShowPaymentModal(true);
                  } else {
                    void handleFinishIntake();
                  }
                }}
                disabled={!selectedDoctorId}
                className="px-10 min-h-[56px] bg-[#0A0D14] hover:bg-slate-800 disabled:bg-slate-400 text-white text-base sm:text-lg font-extrabold rounded-xl flex items-center justify-center gap-2.5 shadow-sm transition active:scale-[0.98] cursor-pointer"
              >
                <span>
                  {pmjayVerified
                    ? 'Confirm & Issue Token (PM-JAY Free)'
                    : ((activeDoctor?.consultation_fee_inr || 0) +
                        (activePackage?.discounted_price_inr || activePackage?.price_inr || 0)) > 0
                    ? `Pay ₹${
                        (activeDoctor?.consultation_fee_inr || 0) +
                        (activePackage?.discounted_price_inr || activePackage?.price_inr || 0)
                      } & Confirm`
                    : 'Confirm & Issue Token'}
                </span>
                <Check className="w-6 h-6 stroke-[3]" />
              </button>
            </div>
          </div>
        )}

        {/* STAGE 7: CONFIRMATION, TOKEN & WAYFINDING */}
        {currentStep === 'completed' && (
          <div className="max-w-3xl mx-auto w-full bg-white p-5 sm:p-8 md:p-10 rounded-3xl shadow-sm border-2 border-slate-200 text-center space-y-6 animate-in fade-in text-[#0A0D14]">
            <div className="w-16 h-16 bg-emerald-50 text-emerald-700 border-2 border-emerald-300 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-900 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-300">
                Step 7 of 7 · Intake Complete · Queue Registered
              </span>
              <h2 className="text-2xl sm:text-4xl font-black text-[#0A0D14] mt-2.5 tracking-tight">
                Your Consultation Token
              </h2>
            </div>

            {/* Large Obsidian Token Banner */}
            <div className="p-6 sm:p-8 bg-[#0A0D14] text-white rounded-3xl shadow-sm">
              <div className="text-xs font-bold text-slate-300 uppercase tracking-widest mb-1">
                Queue Token ID
              </div>
              <div className="text-6xl md:text-7xl font-black text-white tracking-tight font-mono">
                {tokenNumber}
              </div>
              <p className="text-xs text-slate-300 font-medium mt-2">
                Please listen for your token call on the overhead display screens.
              </p>
            </div>

            {/* Patient Demographics Identity Card */}
            <div className="p-4 sm:p-5 bg-slate-50 rounded-2xl border-2 border-slate-200 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider">
                  Patient Identity (Registered at Kiosk)
                </div>
                <div className="text-xl font-black text-[#0A0D14] mt-0.5">
                  {patientName || 'Walk-in Patient'}
                </div>
                <div className="text-xs text-slate-700 font-semibold mt-0.5">
                  Age: {patientAge} Yrs · Gender: {patientGender} · Phone: {patientPhone}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-900 border border-emerald-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" /> Identity Verified
                </span>
              </div>
            </div>

            {/* Patient Reported Symptoms & Anatomical Triage Summary */}
            {selectedBodyRegions.length > 0 && (
              <div className="p-4 bg-slate-50 rounded-2xl border-2 border-slate-200 text-left flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#0A0D14] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-extrabold text-[#0A0D14] uppercase tracking-wider">
                    Reported Anatomical Pain Points & Affected Regions
                  </div>
                  <div className="flex flex-wrap gap-2 mt-1.5">
                    {selectedBodyRegions.map((organId) => (
                      <span
                        key={organId}
                        className="text-xs font-extrabold bg-white text-[#0A0D14] px-3 py-1 rounded-full border border-slate-300 flex items-center gap-1.5"
                      >
                        <span className="w-2 h-2 rounded-full bg-[#0A0D14]" />
                        {organId.replace('_', ' ').toUpperCase()}
                      </span>
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1.5 font-medium">
                    Recorded in digital consultation slip for attending clinician review.
                  </p>
                </div>
              </div>
            )}

            {paymentSuccess && (
              <div className="p-3.5 bg-emerald-50 border-2 border-emerald-300 rounded-2xl text-emerald-900 text-xs font-extrabold flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span>UPI Digital Payment Received & Confirmed via Touchless BharatQR</span>
              </div>
            )}

            {/* Selected Doctor Summary */}
            <div className="p-5 bg-white rounded-2xl border-2 border-slate-200 text-left">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-600 uppercase tracking-wider mb-2">
                <Stethoscope className="w-4 h-4 text-[#0A0D14]" />
                <span>Assigned Attending Doctor</span>
              </div>
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xl font-black text-[#0A0D14]">
                    {activeDoctor.full_name}
                  </h4>
                  <div className="text-sm text-slate-700 font-semibold">
                    {activeDoctor.department} · {activeDoctor.degrees.join(', ')} ({activeDoctor.seniority_tier})
                  </div>
                  <div className="text-sm font-bold text-[#0A0D14] mt-1.5 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4" />
                    <span>{activeDoctor.chamber_room || 'Chamber Room 102, Main OPD'}</span>
                  </div>
                </div>
                <div className="text-left sm:text-right bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-200 shrink-0">
                  <div className="text-[10px] text-slate-600 font-extrabold uppercase">Consultation Fee</div>
                  <div className="text-lg font-black text-[#0A0D14]">
                    ₹{activeDoctor.consultation_fee_inr}
                  </div>
                  {activeDoctor.pmjay_accepted && (
                    <span className="text-[10px] text-emerald-800 font-bold">PM-JAY 100% Free</span>
                  )}
                </div>
              </div>
            </div>

            {/* Selected Package Details (if chosen) */}
            {activePackage && (
              <div className="p-5 bg-slate-50 rounded-2xl border-2 border-slate-200 text-left space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#0A0D14] uppercase tracking-wider">
                    <Activity className="w-4 h-4 text-[#0A0D14]" />
                    <span>Selected Health Package: {activePackage.title}</span>
                  </div>
                  <div className="text-base font-black text-[#0A0D14]">
                    ₹{activePackage.discounted_price_inr || activePackage.price_inr}
                  </div>
                </div>
                <p className="text-xs text-slate-600 font-medium">{activePackage.description}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {activePackage.inclusions.map((inc, i) => (
                    <span
                      key={i}
                      className="text-[10px] bg-white text-[#0A0D14] border border-slate-300 px-2 py-0.5 rounded font-semibold"
                    >
                      ✓ {inc}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Wayfinding and SMS Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
              <div className="p-4 bg-slate-50 rounded-2xl border-2 border-slate-200 flex items-start gap-3">
                <MapPin className="text-[#0A0D14] w-6 h-6 shrink-0 mt-0.5" />
                <div>
                  <div className="font-black text-base text-[#0A0D14]">
                    {activeDoctor.chamber_room || 'OPD Chamber 102'}
                  </div>
                  <div className="text-xs text-slate-600 font-medium mt-0.5">
                    Proceed to Level 1, Wing B waiting lounge
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border-2 border-slate-200 flex items-start gap-3">
                <Bell className="text-[#0A0D14] w-6 h-6 shrink-0 mt-0.5" />
                <div>
                  <div className="font-black text-base text-[#0A0D14]">SMS Queue Alert</div>
                  <div className="text-xs text-slate-600 font-medium mt-0.5">
                    Virtual queue update sent to your registered mobile
                  </div>
                </div>
              </div>
            </div>

            {/* Pre-Consultation Diagnostic Standing Orders Card */}
            {standingOrders && standingOrders.orders && standingOrders.orders.length > 0 && (
              <StandingOrdersCard
                standingOrders={standingOrders}
                patientLanguage={selectedLanguage}
              />
            )}

            {/* Caregiver / Attendant Companion Pass Issuance Card */}
            <div className="p-5 bg-slate-50 rounded-2xl border-2 border-slate-200 text-left space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-base font-black text-[#0A0D14]">
                    Caregiver / Attendant Companion Pass (सहयोगी पास)
                  </h4>
                  <p className="text-xs text-slate-600 font-medium mt-0.5">
                    Issue digital hospital gate pass for patient's attendant (DPDP Zero-PHI).
                  </p>
                </div>
                {caregiverPassId && (
                  <span className="bg-[#0A0D14] text-white font-mono font-bold text-sm px-3 py-1.5 rounded-xl">
                    {caregiverPassId}
                  </span>
                )}
              </div>

              {!caregiverPassId ? (
                <div className="space-y-2">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="tel"
                      placeholder="+91 98765 43210 (Caregiver Phone)"
                      value={caregiverPhone}
                      onChange={(e) => setCaregiverPhone(e.target.value)}
                      className="flex-1 min-h-[48px] px-4 rounded-xl border-2 border-slate-300 text-sm text-[#0A0D14] focus:outline-none focus:border-[#0A0D14] bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleIssueCaregiverPass}
                      disabled={isIssuingCaregiverPass}
                      className="min-h-[48px] min-w-[48px] px-5 py-2.5 bg-[#0A0D14] hover:bg-slate-800 text-white font-extrabold text-xs rounded-xl transition active:scale-[0.98] shrink-0 cursor-pointer"
                    >
                      {isIssuingCaregiverPass ? 'Issuing Pass...' : 'Issue Companion Pass / पास जारी करें'}
                    </button>
                  </div>
                  {caregiverPassError && (
                    <p className="text-xs text-red-700 font-bold">{caregiverPassError}</p>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 bg-emerald-50 p-3 rounded-xl border border-emerald-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>
                    Companion Pass <strong className="font-mono text-emerald-950">{caregiverPassId}</strong> generated and linked to active consultation.
                  </span>
                </div>
              )}
            </div>

            {/* Interactive 2D SVG Hospital Wayfinder Floor Map */}
            <HospitalWayfinderMap
              chamberRoom={activeDoctor.chamber_room || 'Room 102, Heart Center'}
              triagePriority={triagePriorityLevel}
              patientLanguage={selectedLanguage}
              standingOrders={standingOrders}
              allocatedResource={allocatedResource}
            />

            {/* Dedicated 80mm Thermal Receipt Slip Layout */}
            <ThermalReceiptSlip
              tokenNumber={tokenNumber || '#A-104'}
              patientName={patientName || 'PATIENT ENCOUNTER'}
              department={activeDoctor.department}
              chamberRoom={activeDoctor.chamber_room || 'OPD Chamber 102'}
              doctorName={activeDoctor.full_name}
              triagePriority={triagePriorityLevel.toUpperCase()}
              news2Score={news2Result?.total_score || 0}
              vitalsSummary={
                recordedVitals
                  ? `SpO2: ${recordedVitals.spo2_percent}% | BP: ${recordedVitals.systolic_bp_mmhg}/${recordedVitals.diastolic_bp_mmhg} | Pulse: ${recordedVitals.pulse_bpm}`
                  : undefined
              }
              wayfindingDirections={`Proceed via corridors to ${activeDoctor.chamber_room || 'Chamber 102'}`}
              standingOrders={standingOrders}
              porterTicketId={allocatedPorterTicket}
              caregiverPassId={caregiverPassId}
              allocatedResourceId={allocatedResource?.resource_id}
            />

            {/* Action CTAs: Print Slip & WhatsApp */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[54px] px-6 bg-[#0A0D14] hover:bg-slate-800 text-white font-extrabold rounded-xl flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.98] cursor-pointer"
              >
                <Printer className="w-5 h-5" />
                <span>Print Token Slip / पर्ची प्रिंट करें</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setWhatsappSent(true);
                  setTimeout(() => setWhatsappSent(false), 4000);
                }}
                className="min-h-[54px] px-6 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold rounded-xl flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.98] cursor-pointer"
              >
                <Send className="w-5 h-5" />
                <span>{whatsappSent ? '✓ Token Sent to WhatsApp / भेजा गया!' : 'WhatsApp My Token / व्हाट्सएप भेजें'}</span>
              </button>
            </div>

            {/* Verified Community Hospital Insights Hub Bridge */}
            <div className="p-4 rounded-2xl border-2 border-indigo-200 bg-indigo-50/70 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-black uppercase tracking-wider text-indigo-900">
                  Bengal Care Corridor · Verified Hospital Insights
                </div>
                <p className="text-xs text-slate-700 font-medium mt-0.5">
                  Compare District vs. Kolkata hospitals or publish a zero-PII verified visit report using this kiosk session.
                </p>
              </div>
              <Link
                to="/community"
                onClick={() => {
                  if (sessionId) {
                    localStorage.setItem('medikiosk_last_session_id', sessionId);
                  }
                }}
                className="min-h-[48px] shrink-0 px-4 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition"
              >
                <span>Open Community Hub (/community)</span>
              </Link>
            </div>

            {/* DPDP Walk-away Reset Button */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handlePurgeSession}
                className="min-h-[56px] w-full bg-white hover:bg-slate-100 text-[#0A0D14] border-2 border-[#0A0D14] text-base sm:text-lg font-black rounded-2xl flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer"
              >
                <span>Finish & Reset Kiosk (DPDP Walk-away)</span>
                <RefreshCw className="w-5 h-5" />
              </button>
              <p className="text-[11px] text-slate-600 mt-2 font-medium">
                Clicking reset immediately clears session data and restores the kiosk for the next patient.
              </p>
            </div>
          </div>
        )}
          </>
        )}
      </main>

      {/* Touchless BharatQR UPI Payment Modal */}
      <ModernModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        variant="neutral"
        maxWidth="md"
        title="Touchless BharatQR UPI"
        subtitle="Instant OPD Fee · Scan with any UPI app"
        icon={<CreditCard className="w-6 h-6 text-[#0A0D14]" />}
        closedBy="any"
      >
        <div className="text-center space-y-5">
          <div className="text-center">
            <div className="text-3xl font-black text-[#0A0D14]">
              ₹{(activeDoctor?.consultation_fee_inr || 0) + (activePackage?.discounted_price_inr || activePackage?.price_inr || 0)}
            </div>
            <p className="text-xs text-slate-600 mt-1 font-semibold">
              {activeDoctor.full_name} · {activePackage ? `+ ${activePackage.title}` : 'Consultation'}
            </p>
          </div>

          {/* QR Code Container */}
          <div className="p-4 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center">
            <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-xs">
              <QRCodeSVG
                value={`upi://pay?pa=hospital@upi&pn=MediKiosk%20OPD&am=${(activeDoctor?.consultation_fee_inr || 0) + (activePackage?.discounted_price_inr || activePackage?.price_inr || 0)}&cu=INR`}
                size={180}
                level="H"
              />
            </div>
            <p className="text-xs font-bold text-[#0A0D14] mt-3 text-center">
              Scan with any UPI App (GPay, PhonePe, Paytm, BHIM)
            </p>
            <div className="flex items-center gap-2 mt-2 text-[11px] text-slate-600 font-medium">
              <span>⚡ Touchless Auto-Verification</span>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              disabled={isProcessingPayment}
              onClick={async () => {
                setIsProcessingPayment(true);
                setTimeout(() => {
                  setIsProcessingPayment(false);
                  setPaymentSuccess(true);
                  setShowPaymentModal(false);
                  void handleFinishIntake();
                }, 800);
              }}
              className="w-full min-h-[52px] bg-[#0A0D14] hover:bg-slate-800 text-white font-extrabold rounded-xl flex items-center justify-center gap-2 shadow-sm transition active:scale-95 cursor-pointer"
            >
              {isProcessingPayment ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Verifying UPI Receipt...</span>
                </>
              ) : (
                <>
                  <Check className="w-5 h-5 stroke-[3]" />
                  <span>Simulate UPI Payment Success / भुगतान सफल</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowPaymentModal(false)}
              className="w-full min-h-[48px] text-slate-700 hover:text-[#0A0D14] border border-slate-300 rounded-xl text-xs font-bold transition cursor-pointer"
            >
              Cancel / Change Services
            </button>
          </div>
        </div>
      </ModernModal>

      {/* Step Walkthrough AI Assistant Floating Trigger (omitted in Step 4 where it lives cleanly in the header strip) */}
      {currentStep !== 'conversation' && (
        <div className="fixed bottom-6 left-6 z-40 hidden sm:block">
          <button
            type="button"
            onClick={() => {
              assistant.openAssistant({ currentStep });
            }}
            className="flex items-center gap-2.5 rounded-full bg-[#0A0D14] hover:bg-slate-800 text-white border-2 border-slate-700 px-4 py-2.5 text-xs font-extrabold shadow-lg transition-all active:scale-95 cursor-pointer min-h-[48px]"
            aria-label="Ask AyushSathi AI Assistant for step-by-step guidance"
          >
            <Sparkles className="w-4 h-4 text-white" />
            <span>Walkthrough Guide · Ask AyushSathi</span>
            <span className="flex h-2 w-2 rounded-full bg-emerald-400" />
          </button>
        </div>
      )}

      {/* Step-by-Step Kiosk Guide Modal */}
      <KioskHowToUseModal
        isOpen={showHowToUseModal}
        onClose={() => setShowHowToUseModal(false)}
        language={selectedLanguage}
        onRequestWheelchair={handleRequestWheelchair}
        onCallAttendant={handleCallAttendant}
      />
    </div>
  );
}

export default KioskIntakeView;
