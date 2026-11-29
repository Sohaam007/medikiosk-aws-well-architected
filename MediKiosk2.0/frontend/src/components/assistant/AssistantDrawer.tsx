import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  X,
  Send,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  WifiOff,
  AlertTriangle,
  User,
  Target,
  ClipboardCheck,
  Check,
  RefreshCw,
  Globe,
  ArrowRight,
  HeartPulse,
  MapPin,
  Stethoscope,
  Compass,
  PhoneCall,
} from 'lucide-react';
import { AyushSahayakAvatar, type AvatarState } from '../AyushSahayakAvatar';
import { LanguageSelector, ASSISTANT_LANGUAGES } from './LanguageSelector';
import { CloudPrivacyConsentModal } from './CloudPrivacyConsentModal';
import { QuickChips } from './QuickChips';
import { ModernTooltip } from '../common';
import {
  clearAuthEndpointOffline,
  hasJsonData,
  safeFetchJson,
} from '../../utils/apiFallback';
import {
  assistantChatApiAssistantChatPost,
  assistantExplainApiAssistantExplainPost,
} from '../../client/sdk.gen';
import type {
  TypedExplanation,
  CardiovascularScreeningResult,
  AssistantRole,
  AssistantChatResponse,
  ExplanationGenerationResponse,
} from '../../client/types.gen';

export interface AssistantActionCard {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  actionType: 'navigate' | 'highlight_3d' | 'highlight_body' | 'urgent';
  route?: string;
  targets?: string[];
  sceneId?: string;
  bodyOrganId?: string;
  tone: 'obsidian' | 'rose' | 'sky' | 'emerald' | 'amber';
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  audioText?: string | null;
  timestamp: Date | string;
  suggestedChips?: string[];
  recommendedSceneId?: string | null;
  highlightTargets?: string[];
  navigationRoute?: string | null;
  navigationLabel?: string | null;
  providerUsed?: string | null;
  actionCards?: AssistantActionCard[];
  isUrgentAlert?: boolean;
  isOfflineFallback?: boolean;
  disclaimer?: string;
  extractedPatientData?: {
    name?: string;
    age?: string;
    gender?: string;
    bp?: string;
    symptoms?: string[];
  };
}

type AssistantChatResponseExtended = AssistantChatResponse & {
  navigation_route?: string | null;
  navigation_label?: string | null;
  provider_used?: string | null;
};

export interface AssistantDrawerProps {
  /** Controls whether drawer is visible */
  isOpen: boolean;
  /** Callback to close drawer */
  onClose: () => void;
  /** Current active typed explanation (if any) */
  activeExplanation?: TypedExplanation | null;
  /** Optional screening result for explanation generation */
  screeningResult?: CardiovascularScreeningResult | null;
  /** Target audience: patient or clinician */
  audience?: 'patient' | 'clinician';
  /** Current active kiosk walkthrough step */
  currentStep?: string;
  /** Callback to highlight 3D scene elements */
  onHighlightTargets?: (targets: string[], sceneId?: string) => void;
  /** Session identifier for tracing */
  sessionId?: string | null;
  /** Custom wrapper class */
  className?: string;
}

const LOCALIZED_GREETINGS: Record<
  string,
  { greeting: string; metaphor: string; disclaimer: string }
> = {
  en: {
    greeting:
      'Hello! I am AyushSathi, your MediKiosk clinical navigator. Tell me what symptoms you are facing, or pick a quick pathway below to jump straight to Triage, 3D Heart, Multi-Disease Screening, or PM-JAY Hospitals.',
    metaphor:
      'Think of the coronary vessels as the heart muscle’s personal irrigation channels. Smooth blood flow keeps myocardial tissue nourished and strong.',
    disclaimer: 'Screening support only — not a diagnosis. Clinician review required.',
  },
  hi: {
    greeting:
      'नमस्ते! मैं आयुषसाथी हूँ, आपका मेडीकियोस्क स्वास्थ्य मार्गदर्शक। आप अपने लक्षण बोलकर या लिखकर बताएं — मैं आपको सही जांच, 3D हृदय मॉडल, रोग स्क्रीनिंग या आयुष्मान अस्पताल तक तुरंत मार्गदर्शन करूँगा।',
    metaphor:
      'कोरोनरी धमनियों को हृदय की सिंचाई नलिकाओं के रूप में समझें। सुचारू रक्त प्रवाह हृदय की मांसपेशियों को स्वस्थ रखता है।',
    disclaimer:
      'यह केवल एक सांकेतिक स्क्रीनिंग सहायता है, निदान नहीं। चिकित्सक द्वारा समीक्षा अनिवार्य है।',
  },
  bn: {
    greeting:
      'নমস্কার! আমি আয়ুষসাথী, আপনার মেডিকিয়স্ক স্বাস্থ্য সহায়ক। আপনার লক্ষণ বলুন বা লিখুন — আমি আপনাকে ট্রায়াজ, 3D হার্ট ভিউয়ার বা পিএম-জেওয়াই হাসপাতাল পরিষেবায় পথ দেখাব।',
    metaphor:
      'করোনারি ধমনীগুলিকে হৃৎপিণ্ডের নিজস্ব সেচ নালা হিসাবে বিবেচনা করুন। মসৃণ রক্তপ্রবাহ হৃদ্‌যন্ত্রকে সুস্থ রাখে।',
    disclaimer:
      'এটি শুধুমাত্র একটি নির্দেশক স্ক্রীনিং সহায়তা, রোগ নির্ণয় নয়। চিকিৎসকের পর্যালোচনা বাধ্যতামূলক।',
  },
  ta: {
    greeting:
      'வணக்கம்! நான் ஆயுஷ் சாதி, உங்கள் மெடிகியோஸ்க் சுகாதார உதவியாளர். உங்கள் அறிகுறிகளைப் பேசுங்கள் அல்லது தட்டச்சு செய்யுங்கள்; சரியான பிரிவுக்கு வழிகாட்டுவேன்.',
    metaphor:
      'இதயத் தமனிகளை இதயத் தசையின் நீர்ப்பாசனக் குழாய்களாகக் கருதுங்கள். சீரான இரத்த ஓட்டம் இதய ஆரோக்கியத்தைப் பாதுகாக்கும்.',
    disclaimer:
      'இது ஒரு வழிகாட்டுதல் திரையிடல் உதவி மட்டுமே, நோய் கண்டறிதல் அல்ல. மருத்துவர் ஆய்வு கட்டாயம்.',
  },
  te: {
    greeting:
      'నమస్కారం! నేను ఆయుష్‌సాథి, మీ మెడికియోస్క్ ఆరోగ్య సహాయకుడిని. మీ లక్షణాలను చెప్పండి లేదా టైప్ చేయండి — సరైన విభాగానికి నేను మార్గనిర్దేశం చేస్తాను.',
    metaphor:
      'కరోనరీ రక్తనాళాలను గుండె యొక్క సాగునీటి కాలువలుగా భావించండి. రక్త ప్రవాహం సాఫీగా ఉండటం గుండె ఆరోగ్యానికి ముఖ్యం.',
    disclaimer:
      'ఇది కేవలం సూచిక స్క్రీనింగ్ సహాయం మాత్రమే, రోగ నిర్ధారణ కాదు. వైద్యుల సమీక్ష తప్పనిసరి.',
  },
  mr: {
    greeting:
      'नमस्कार! मी आयुषसाथी आहे, आपला मेडीकिऑस्क आरोग्य मार्गदर्शक. तुमची लक्षणे सांगा — मी तुम्हाला योग्य तपासणी किंवा विभागाकडे मार्गदर्शन करेन.',
    metaphor:
      'कोरोनरी रक्तवाहिन्यांना हृदयाच्या स्नायूंच्या सिंचन नलिका समजा. सुरळीत रक्तप्रवाह हृदयाचे आरोग्य उत्तम ठेवतो.',
    disclaimer:
      'हे केवळ एक सूचक स्क्रीनिंग सहाय्य आहे, निदान नाही. डॉक्टरांचे परीक्षण अनिवार्य आहे.',
  },
  gu: {
    greeting:
      'નમસ્તે! હું આયુષસાથી છું, તમારો મેડીકિયોસ્ક આરોગ્ય સહાયક. તમારા લક્ષણો જણાવો — હું તમને યોગ્ય વિભાગ સુધી માર્ગદર્શન આપીશ.',
    metaphor:
      'કોરોનરી ધમનીઓને હૃદયની સિંચાઈ પાઇપલાઇન તરીકે સમજો. યોગ્ય રક્તપ્રવાહ હૃદયને સ્વસ્થ રાખે છે.',
    disclaimer: 'આ માત્ર એક માર્ગદર્શક સ્ક્રીનીંગ સહાય છે, નિદાન નથી. ડૉક્ટરની સમીક્ષા ફરજિયાત છે.',
  },
  kn: {
    greeting:
      'ನಮಸ್ಕಾರ! ನಾನು ಆಯುಷ್‌ಸಾಥಿ, ನಿಮ್ಮ ಮೆಡಿಕಿಯೋಸ್ಕ್ ಆರೋಗ್ಯ ಸಹಾಯಕ. ನಿಮ್ಮ ಲಕ್ಷಣಗಳನ್ನು ತಿಳಿಸಿ — ಸರಿಯಾದ ವಿಭಾಗಕ್ಕೆ ನಾನು ಮಾರ್ಗದರ್ಶನ ನೀಡುತ್ತೇನೆ.',
    metaphor:
      'ಕರೋನರಿ ರಕ್ತನಾಳಗಳನ್ನು ಹೃದಯ ಸ್ನಾಯುವಿನ ನೀರಾವರಿ ನಾಲೆಗಳಂತೆ ಭಾವಿಸಿ. ಸುಗಮ ರಕ್ತ ಪರಿಚಲನೆಯು ಹೃದಯವನ್ನು ಆರೋಗ್ಯವಾಗಿಡುತ್ತದೆ.',
    disclaimer:
      'ಇದು ಕೇವಲ ಸೂಚಕ ಸ್ಕ್ರೀನಿಂಗ್ ನೆರವು ಮಾತ್ರ, ರೋಗನಿರ್ಣಯವಲ್ಲ. ವೈದ್ಯರ ಪರಿಶೀಲನೆ ಕಡ್ಡಾಯವಾಗಿದೆ.',
  },
};

const STORAGE_KEY_MESSAGES = 'medikiosk_assistant_chat_history';
const STORAGE_KEY_INTAKE = 'medikiosk_active_intake_payload';
export const STORAGE_KEY_HIGHLIGHT_ORGAN = 'medikiosk_highlight_body_organ';

const INITIAL_ACTION_CARDS: AssistantActionCard[] = [
  {
    id: 'init-kiosk',
    title: 'Kiosk Symptom Triage',
    subtitle: 'Check vitals, body map & voice intake',
    ctaLabel: 'Open Kiosk Symptom Triage → /kiosk',
    actionType: 'navigate',
    route: '/kiosk',
    tone: 'obsidian',
  },
  {
    id: 'init-heart',
    title: '3D Anatomical Heart & ECG',
    subtitle: 'Inspect coronary flow & Lead II waveform',
    ctaLabel: 'Inspect 3D Heart & ECG → /heart-viewer',
    actionType: 'navigate',
    route: '/heart-viewer',
    tone: 'rose',
  },
  {
    id: 'init-multidisease',
    title: 'Multi-Disease Screening',
    subtitle: 'Anemia, Stroke, Diabetes & COPD checks',
    ctaLabel: 'Check Anemia / Stroke / Diabetes Screen → /multidisease',
    actionType: 'navigate',
    route: '/multidisease',
    tone: 'sky',
  },
  {
    id: 'init-medivoyage',
    title: 'PM-JAY Hospital Corridors',
    subtitle: '14 quaternary hubs & cashless packages',
    ctaLabel: 'Find PM-JAY Hospital Corridors → /medivoyage',
    actionType: 'navigate',
    route: '/medivoyage',
    tone: 'emerald',
  },
];

// Words that MUST NEVER be treated as patient names
const NON_NAME_WORDS = new Set([
  'having', 'feeling', 'suffering', 'experiencing', 'facing', 'getting', 'taking', 'trying',
  'wanting', 'needing', 'looking', 'asking', 'hurting', 'living', 'working', 'going', 'coming',
  'showing', 'reporting', 'using', 'pain', 'fever', 'cough', 'cold', 'ache', 'dizzy', 'dizziness',
  'headache', 'chest', 'stomach', 'back', 'leg', 'arm', 'eye', 'ear', 'throat', 'breathless',
  'breathlessness', 'vomiting', 'nausea', 'sick', 'ill', 'unwell', 'injured', 'bleeding', 'tired',
  'weak', 'weakness', 'swelling', 'infection', 'image', 'photo', 'picture', 'report', 'scanner',
  'scan', 'doctor', 'high', 'low', 'normal', 'here', 'there', 'not', 'very', 'too', 'so',
  'just', 'also', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'a', 'an', 'the', 'my', 'your',
  'दर्द', 'बीमार', 'बुखार', 'खांसी', 'चक्कर', 'उल्टी', 'कमजोरी', 'दवा', 'इलाज', 'तबीयत', 'तकलीफ',
  'परेशान', 'हो', 'रहा', 'रही', 'है', 'फोटो', 'चित्र',
]);

function extractPatientInfo(text: string) {
  const result: {
    name?: string;
    age?: string;
    gender?: string;
    bp?: string;
    symptoms?: string[];
  } = {};

  const explicitNameMatch = text.match(
    /(?:my name is|name is|patient name(?:\s+is)?|मेरा नाम|नाम है)\s+([A-Za-z\u0900-\u097F]+(?:\s+[A-Za-z\u0900-\u097F]+){0,2})/i
  );
  let candidateName = explicitNameMatch ? explicitNameMatch[1].trim() : null;

  const lowerText = text.toLowerCase();
  const hasSymptomExpression =
    lowerText.includes('pain') ||
    lowerText.includes('दर्द') ||
    lowerText.includes('fever') ||
    lowerText.includes('बुखार') ||
    lowerText.includes('cough') ||
    lowerText.includes('खांसी') ||
    lowerText.includes('having') ||
    lowerText.includes('ache') ||
    lowerText.includes('discomfort') ||
    lowerText.includes('तकलीफ') ||
    lowerText.includes('परेशान');

  if (!candidateName && !hasSymptomExpression) {
    const iAmMatch = text.match(
      /(?:i am|i'm|मैं हूँ)\s+([A-Za-z\u0900-\u097F]+(?:\s+[A-Za-z\u0900-\u097F]+){0,2})/i
    );
    if (iAmMatch && iAmMatch[1]) {
      const words = iAmMatch[1].trim().split(/\s+/);
      const isAnySymptomWord = words.some((w) => NON_NAME_WORDS.has(w.toLowerCase()));
      if (!isAnySymptomWord && words.every((w) => /^[A-Z]/.test(w) || /^[\u0900-\u097F]/.test(w))) {
        candidateName = iAmMatch[1].trim();
      }
    }
  }

  if (candidateName) {
    const words = candidateName.split(/\s+/);
    const hasBlacklisted = words.some((w) => NON_NAME_WORDS.has(w.toLowerCase()));
    if (!hasBlacklisted && words.length <= 3) {
      result.name = candidateName;
    }
  }

  const ageMatch = text.match(
    /(?:age\s*:?\s*|उम्र\s*:?\s*)?(\b\d{1,2}\b)\s*(?:years|yrs|y|वर्ष|साल)?\s*(?:old)?/i
  );
  if (ageMatch && parseInt(ageMatch[1], 10) > 0 && parseInt(ageMatch[1], 10) < 120) {
    result.age = ageMatch[1];
  }

  if (/\b(?:female|woman|महिला|स्त्री|girl)\b/i.test(text)) {
    result.gender = 'Female';
  } else if (/\b(?:male|man|पुरुष|boy)\b/i.test(text)) {
    result.gender = 'Male';
  }

  const bpMatch = text.match(/\b(\d{2,3})\s*\/\s*(\d{2,3})\b/);
  if (bpMatch) {
    result.bp = `${bpMatch[1]}/${bpMatch[2]}`;
  }

  const foundSymptoms: string[] = [];
  const symptomKeywords = [
    'having pain',
    'chest pain',
    'छाती में दर्द',
    'सीने में दर्द',
    'bukhar',
    'fever',
    'बुखार',
    'dizziness',
    'चक्कर',
    'headache',
    'सिरदर्द',
    'cough',
    'खांसी',
    'breathlessness',
    'सांस फूलना',
    'shortness of breath',
    'stomach pain',
    'पेट दर्द',
    'joint pain',
    'जोड़ों में दर्द',
    'back pain',
    'पीठ दर्द',
    'कमर दर्द',
    'flank pain',
    'vomiting',
    'उल्टी',
    'acute pain',
    'pain',
    'दर्द',
  ];
  for (const s of symptomKeywords) {
    if (lowerText.includes(s.toLowerCase())) {
      const displaySymptom =
        s === 'having pain' || s === 'pain' || s === 'दर्द' ? 'Pain / Discomfort' : s;
      if (!foundSymptoms.includes(displaySymptom)) {
        foundSymptoms.push(displaySymptom);
      }
    }
  }
  if (foundSymptoms.length > 0) {
    result.symptoms = foundSymptoms;
  }

  const hasData = Boolean(
    result.name ||
      result.age ||
      result.gender ||
      result.bp ||
      (result.symptoms && result.symptoms.length > 0)
  );
  return hasData ? result : null;
}

function routeLabelFromPath(route: string): { title: string; subtitle: string; tone: AssistantActionCard['tone'] } {
  if (route.startsWith('/heart-viewer')) {
    return {
      title: '3D Heart & ECG Simulator',
      subtitle: 'Inspect coronary circulation & Lead II telemetry',
      tone: 'rose',
    };
  }
  if (route.startsWith('/multidisease')) {
    return {
      title: 'Multi-Disease Screening',
      subtitle: 'Anemia, Stroke, Diabetes & COPD risk checks',
      tone: 'sky',
    };
  }
  if (route.startsWith('/medivoyage')) {
    return {
      title: 'PM-JAY Hospital Corridors',
      subtitle: 'Explore 14 Indian hubs & cashless care',
      tone: 'emerald',
    };
  }
  if (route.startsWith('/queue')) {
    return {
      title: 'Clinician Triage Console',
      subtitle: 'View live NEWS2 priority & clinician handoff',
      tone: 'amber',
    };
  }
  return {
    title: 'Kiosk Symptom Triage',
    subtitle: 'Record vitals, body map & intake token',
    tone: 'obsidian',
  };
}

/**
 * Derive contextual patient navigation & action cards from a query and/or backend metadata.
 */
function buildContextualActionCards(
  query: string,
  options?: {
    navigationRoute?: string | null;
    navigationLabel?: string | null;
    highlightTargets?: string[];
    recommendedSceneId?: string | null;
  }
): { cards: AssistantActionCard[]; isUrgent: boolean } {
  const q = query.toLowerCase();
  const cards: AssistantActionCard[] = [];
  let isUrgent = false;

  // 1. Explicit backend navigation route if provided
  if (options?.navigationRoute) {
    const meta = routeLabelFromPath(options.navigationRoute);
    cards.push({
      id: `nav-backend-${Date.now()}`,
      title: meta.title,
      subtitle: meta.subtitle,
      ctaLabel: options.navigationLabel || `${meta.title} → ${options.navigationRoute}`,
      actionType: 'navigate',
      route: options.navigationRoute,
      tone: meta.tone,
    });
  }

  // 2. Urgent / red-flag detection
  if (
    /urgent|emergency|chest pain|breathless|shortness of breath|unconscious|faint|stroke|severe|room 104|सीने में दर्द|छाती में दर्द|सांस फूलना|आपात/i.test(
      q
    )
  ) {
    isUrgent = true;
    cards.push({
      id: 'act-urgent-104',
      title: 'Urgent Clinical Triage',
      subtitle: 'Radiating pain, breathlessness, or dizziness needs immediate review',
      ctaLabel: 'Urgent Care / Call Room 104',
      actionType: 'urgent',
      route: '/kiosk',
      tone: 'amber',
    });
  }

  // 3. Body Map Organ Highlighting
  if (/chest|heart|cardiac|palpitation|सीने|छाती|हृदय/i.test(q)) {
    cards.push({
      id: 'act-body-heart',
      title: 'Body Map · Heart & Chest',
      subtitle: 'Mark chest location and severity for the doctor',
      ctaLabel: 'Highlight Chest / Heart on Body Map',
      actionType: 'highlight_body',
      bodyOrganId: 'heart',
      route: '/kiosk',
      tone: 'rose',
    });
  } else if (/stomach|abdomen|belly|acid|vomit|nausea|पेट|उल्टी/i.test(q)) {
    cards.push({
      id: 'act-body-stomach',
      title: 'Body Map · Abdomen & Stomach',
      subtitle: 'Mark upper/lower abdominal pain on the interactive map',
      ctaLabel: 'Highlight Abdomen on Body Map',
      actionType: 'highlight_body',
      bodyOrganId: 'stomach',
      route: '/kiosk',
      tone: 'sky',
    });
  } else if (/head|dizzy|dizz|migraine|vision|सिर|चक्कर/i.test(q)) {
    cards.push({
      id: 'act-body-brain',
      title: 'Body Map · Head & Neurology',
      subtitle: 'Pinpoint headache or dizziness symptoms',
      ctaLabel: 'Highlight Head on Body Map',
      actionType: 'highlight_body',
      bodyOrganId: 'brain',
      route: '/kiosk',
      tone: 'sky',
    });
  } else if (/breath|lung|cough|asthma|copd|सांस|खांसी|फेफड़े/i.test(q)) {
    cards.push({
      id: 'act-body-lungs',
      title: 'Body Map · Lungs & Airways',
      subtitle: 'Log respiratory symptoms for triage review',
      ctaLabel: 'Highlight Lungs on Body Map',
      actionType: 'highlight_body',
      bodyOrganId: 'lungs',
      route: '/kiosk',
      tone: 'sky',
    });
  } else if (/kidney|flank|back|spine|कमर|पीठ|गुर्दे/i.test(q)) {
    cards.push({
      id: 'act-body-kidneys',
      title: 'Body Map · Flank & Spine',
      subtitle: 'Switch to back view & pinpoint flank/back pain',
      ctaLabel: 'Highlight Back / Kidneys on Body Map',
      actionType: 'highlight_body',
      bodyOrganId: 'kidneys',
      route: '/kiosk',
      tone: 'obsidian',
    });
  }

  // 4. 3D Heart & CardioVision
  if (
    /heart|3d|ecg|vessel|lad|lcx|rca|cardio|coronary|chest|हृदय|धमनी/i.test(q) ||
    (options?.highlightTargets && options.highlightTargets.length > 0)
  ) {
    if (!cards.some((c) => c.route === '/heart-viewer')) {
      cards.push({
        id: 'act-nav-heart',
        title: '3D Anatomical Heart & ECG',
        subtitle: 'Explore coronary vessels & Lead II waveform',
        ctaLabel: 'Inspect 3D Heart & ECG → /heart-viewer',
        actionType: 'navigate',
        route: '/heart-viewer',
        targets: options?.highlightTargets,
        sceneId: options?.recommendedSceneId || undefined,
        tone: 'rose',
      });
    }
  }

  // 5. Multi-Disease Screening
  if (/anemia|stroke|diabetes|sugar|copd|multi|screen|रक्त|मधुमेह|स्ट्रोक/i.test(q)) {
    if (!cards.some((c) => c.route === '/multidisease')) {
      cards.push({
        id: 'act-nav-multidisease',
        title: 'Multi-Disease Risk Screen',
        subtitle: 'Calibrated screening across Anemia, Stroke, Diabetes & COPD',
        ctaLabel: 'Check Anemia / Stroke / Diabetes Screen → /multidisease',
        actionType: 'navigate',
        route: '/multidisease',
        tone: 'sky',
      });
    }
  }

  // 6. MediVoyage / PM-JAY / Hospitals
  if (/pm-jay|pmjay|ayushman|abha|hospital|hub|corridor|medivoyage|surgery|travel|आयुष्मान|अस्पताल/i.test(q)) {
    if (!cards.some((c) => c.route === '/medivoyage')) {
      cards.push({
        id: 'act-nav-medivoyage',
        title: 'PM-JAY Hospital Corridors',
        subtitle: 'Compare 14 domestic hubs & cashless portability',
        ctaLabel: 'Find PM-JAY Hospital Corridors → /medivoyage',
        actionType: 'navigate',
        route: '/medivoyage',
        tone: 'emerald',
      });
    }
  }

  // 7. Kiosk Triage fallback if no specific route card yet
  if (
    /start|symptom|kiosk|check|vital|bp|pain|fever|कियोस्क|लक्षण|जांच/i.test(q) &&
    !cards.some((c) => c.route === '/kiosk' && c.actionType === 'navigate')
  ) {
    cards.push({
      id: 'act-nav-kiosk',
      title: 'Kiosk Symptom Triage',
      subtitle: 'Complete vitals capture, body map & doctor token',
      ctaLabel: 'Open Kiosk Symptom Triage → /kiosk',
      actionType: 'navigate',
      route: '/kiosk',
      tone: 'obsidian',
    });
  }

  return { cards: cards.slice(0, 3), isUrgent };
}

// ── Smart Context-Aware Local Offline Response Generator ────────────────────
function generateSmartOfflineResponse(
  query: string,
  language: string,
  activeExplanation?: TypedExplanation | null
): {
  reply: string;
  chips: string[];
  recommendedSceneId?: string;
  highlightTargets?: string[];
  actionCards: AssistantActionCard[];
  isUrgentAlert: boolean;
} {
  const q = query.toLowerCase().trim();
  const loc = LOCALIZED_GREETINGS[language] || LOCALIZED_GREETINGS.en;

  // 1. Greetings
  if (
    /^(?:hi|hello|hey|namaste|नमस्ते|নমস্কার|வணக்கம்|నమస్కారం|नमस्कार|hola|good\s*(?:morning|afternoon|evening))\b/i.test(
      q
    )
  ) {
    const greetingText =
      language === 'hi'
        ? 'नमस्ते! मैं स्थानीय ऑफ़लाइन मोड में आपकी सहायता कर रहा हूँ। बताएं कि आपको क्या तकलीफ है — मैं आपको कियोस्क जांच, 3D हृदय मॉडल, रोग स्क्रीनिंग या आयुष्मान अस्पतालों तक पहुंचा सकता हूँ।'
        : 'Hello! I am operating in offline screening mode. Tell me what you are experiencing, or use the quick pathways below to start Kiosk Triage, inspect the 3D Heart, run Multi-Disease Screening, or browse PM-JAY hospitals.';
    return {
      reply: greetingText,
      chips: ['Start Symptom Check', 'Inspect 3D Heart', 'Multi-Disease Screen', 'PM-JAY Hospitals'],
      recommendedSceneId: 'cardio.coronary-vessels',
      actionCards: INITIAL_ACTION_CARDS.slice(0, 2),
      isUrgentAlert: false,
    };
  }

  // 2. Urgent / Chest Pain / Breathing / Stroke Red Flags
  if (
    /chest pain|radiating|breathless|shortness of breath|stroke|faint|unconscious|urgent|emergency|सीने में दर्द|छाती में दर्द|सांस फूलना/i.test(
      q
    )
  ) {
    const urgentText =
      language === 'hi'
        ? 'यदि आपको सीने में दबाव/दर्द, बाएं हाथ में दर्द, सांस फूलना या चक्कर आ रहे हैं, तो कृपया तुरंत काउंटर 1 / रूम 104 (आपातकालीन ट्रायज) में संपर्क करें या 112 पर कॉल करें। आप नीचे बॉडी मैप पर लक्षण दर्ज कर सकते हैं या 3D हृदय मॉडल देख सकते हैं।'
        : 'If you are experiencing chest tightness, pain radiating to your arm/jaw, shortness of breath, or sudden dizziness, please alert staff or proceed immediately to Room 104 / Emergency Desk (112). This is a screening aid only — immediate clinician review is essential.';
    const { cards } = buildContextualActionCards(query, {
      highlightTargets: ['LAD'],
      recommendedSceneId: 'cardio.coronary-vessels',
    });
    return {
      reply: urgentText,
      chips: ['Urgent Care Help', 'Inspect 3D Heart', 'Start Symptom Check'],
      recommendedSceneId: 'cardio.coronary-vessels',
      highlightTargets: ['LAD'],
      actionCards: cards,
      isUrgentAlert: true,
    };
  }

  // 3. Multi-Disease Screening (Anemia, Diabetes, Stroke, COPD)
  if (/anemia|stroke|diabetes|sugar|copd|multi|screen|रक्त|मधुमेह|स्ट्रोक/i.test(q)) {
    const mdText =
      language === 'hi'
        ? 'आप मल्टी-डिजीज स्क्रीनिंग मॉड्यूल में एनीमिया, स्ट्रोक, मधुमेह (Diabetes) और श्वसन जोखिम की प्रारंभिक जांच देख सकते हैं। कृपया याद रखें कि अंतिम निदान केवल डॉक्टर द्वारा किया जाता है।'
        : 'You can run calibrated pre-intake screening across Cardiovascular, Metabolic (Diabetes), Respiratory (COPD), Anemia, and Stroke risk factors in our Multi-Disease Screen module. A clinician must review all outputs.';
    const { cards } = buildContextualActionCards(query);
    return {
      reply: mdText,
      chips: ['Multi-Disease Screen', 'Start Symptom Check', 'PM-JAY Hospitals'],
      actionCards: cards,
      isUrgentAlert: false,
    };
  }

  // 4. Kiosk walkthrough / Symptoms / Pain
  if (/kiosk|how to use|step|start|symptom|stomach|headache|fever|cough|pain|उपयोग|चरण|कियोस्क|पेट|सिर|बुखार/i.test(q)) {
    const kioskText =
      language === 'hi'
        ? 'कियोस्क ट्रायज के 5 आसान चरण: 1) भाषा चुनें 2) आभा QR या त्वरित वॉक-इन दर्ज करें 3) सेंसर क्लिप में उंगली रखकर वाइटल्स जांचें 4) बॉडी मैप पर दर्द का स्थान चुनें 5) डॉक्टर टोकन प्राप्त करें।'
        : 'To log your symptoms and see a clinician:\n1. Open Kiosk Symptom Triage\n2. Scan ABHA QR or tap Walk-In\n3. Check SpO2 & BP in 30 seconds\n4. Tap your pain area on the 2D/3D Body Map\n5. Collect your room token.';
    const { cards } = buildContextualActionCards(query);
    return {
      reply: kioskText,
      chips: ['Review Vitals', 'Inspect 3D Heart', 'Urgent Care Help'],
      recommendedSceneId: 'cardio.coronary-vessels',
      actionCards: cards.length > 0 ? cards : [INITIAL_ACTION_CARDS[0]],
      isUrgentAlert: false,
    };
  }

  // 5. Vitals & Blood Pressure
  if (/bp|vital|pressure|oxygen|spo2|pulse|रक्तचाप|वाइटल्स|नब्ज|বিপি/i.test(q)) {
    const vitalsText =
      language === 'hi'
        ? 'आराम से बैठें और अपनी तर्जनी उंगली सेंसर क्लिप में रखें। 30 सेकंड में ऑक्सीजन (SpO2) और बीपी की जांच हो जाएगी। सामान्य बीपी 120/80 mmHg से कम होता है; 140/90 से अधिक होने पर डॉक्टर से तुरंत जांच कराएं।'
        : 'Sit comfortably and place your index finger inside the sensor clip. The kiosk records your oxygen (SpO2), pulse, and blood pressure in 30 seconds. Normal BP is below 120/80 mmHg; readings above 140/90 mmHg require clinician verification.';
    return {
      reply: vitalsText,
      chips: ['Start Symptom Check', 'Inspect 3D Heart', 'Urgent Care Help'],
      recommendedSceneId: 'cardio.coronary-vessels',
      actionCards: [INITIAL_ACTION_CARDS[0]],
      isUrgentAlert: false,
    };
  }

  // 6. Domestic Hubs, Hospitals, MediVoyage, PM-JAY
  if (/hub|hospital|domestic|inbound|travel|corridor|pm-jay|pmjay|ayushman|हब|अस्पताल|आयुष्मान/i.test(q)) {
    const hubText =
      language === 'hi'
        ? 'मेडीवॉयज भारत के 14 प्रमुख चिकित्सा केंद्रों (दिल्ली-एनसीआर, मुंबई, हैदराबाद, कोलकाता, चेन्नई, बेंगलुरु आदि) को जोड़ता है। यहाँ पीएम-जय (PM-JAY) कैशलेस पोर्टेबिलिटी और क्षेत्रीय भाषा डेस्क उपलब्ध हैं।'
        : 'MediVoyage connects 14 quaternary medical hubs across India (Delhi-NCR, Mumbai, Kolkata, Chennai, Hyderabad, Bengaluru, and more) with PM-JAY portability verification and hospital package comparisons.';
    return {
      reply: hubText,
      chips: ['PM-JAY Hospitals', 'Start Symptom Check', 'Inspect 3D Heart'],
      recommendedSceneId: 'cardio.coronary-vessels',
      actionCards: [INITIAL_ACTION_CARDS[3]],
      isUrgentAlert: false,
    };
  }

  // 7. Heart / CardioVision / Vessels / activeExplanation
  if (/heart|vessel|cardiovision|lad|lcx|rca|ecg|3d|धमनी|हृदय/i.test(q) || activeExplanation) {
    return {
      reply: loc.metaphor,
      chips: ['Inspect 3D Heart', 'Review Vitals', 'Start Symptom Check'],
      recommendedSceneId: activeExplanation?.scene_id || 'cardio.coronary-vessels',
      highlightTargets: activeExplanation?.highlight_targets || ['LAD'],
      actionCards: [INITIAL_ACTION_CARDS[1]],
      isUrgentAlert: false,
    };
  }

  // 8. Doctor / Nurse
  if (/nurse|doctor|triage|counter|room|डॉक्टर|नर्स|कौंटर/i.test(q)) {
    const triageText =
      language === 'hi'
        ? 'कृपया आगे की जांच और सहायता के लिए रूम 104 / काउंटर 2 पर उपस्थित ऑन-साइट नर्स से संपर्क करें।'
        : 'Please proceed to Room 104 / Counter 2 for on-site nurse triage verification, or open the Kiosk Triage workflow to generate a priority token.';
    return {
      reply: triageText,
      chips: ['Start Symptom Check', 'Review Vitals', 'PM-JAY Hospitals'],
      actionCards: [
        {
          id: 'act-urgent-counter',
          title: 'On-Site Triage Desk',
          subtitle: 'Room 104 · Immediate nurse verification',
          ctaLabel: 'Urgent Care / Call Room 104',
          actionType: 'urgent',
          route: '/kiosk',
          tone: 'amber',
        },
      ],
      isUrgentAlert: false,
    };
  }

  // 9. General fallback
  const defaultText =
    language === 'hi'
      ? 'मैं स्थानीय ऑफ़लाइन मोड में आपकी सहायता कर रहा हूँ। नीचे दिए गए कार्ड से आप कियोस्क जांच, 3D हृदय मॉडल, मल्टी-डिजीज स्क्रीनिंग या आयुष्मान अस्पताल हब सीधे खोल सकते हैं।'
      : 'I am operating in offline screening mode. Describe what symptoms you are facing, or choose one of the direct clinical pathways below. Formal medical decisions always require clinician review.';

  return {
    reply: defaultText,
    chips: ['Start Symptom Check', 'Inspect 3D Heart', 'Multi-Disease Screen', 'PM-JAY Hospitals'],
    recommendedSceneId: 'cardio.coronary-vessels',
    actionCards: INITIAL_ACTION_CARDS.slice(0, 3),
    isUrgentAlert: false,
  };
}

export const AssistantDrawer: React.FC<AssistantDrawerProps> = ({
  isOpen,
  onClose,
  activeExplanation,
  screeningResult,
  audience = 'patient',
  currentStep,
  onHighlightTargets,
  sessionId,
  className = '',
}) => {
  const navigate = useNavigate();
  const location = useLocation();

  const [language, setLanguage] = useState<string>(() => {
    return sessionStorage.getItem('medikiosk_assistant_lang') || 'hi';
  });

  const [speechEngine, setSpeechEngine] = useState<'webspeech' | 'bhashini'>('webspeech');
  const [isListening, setIsListening] = useState(false);
  const [speechInterim, setSpeechInterim] = useState('');

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY_MESSAGES);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((m: ChatMessage) => ({
            ...m,
            timestamp: new Date(m.timestamp),
          }));
        }
      }
    } catch {
      // ignore parse errors
    }
    const loc = LOCALIZED_GREETINGS.hi;
    return [
      {
        id: 'welcome-init',
        sender: 'assistant',
        text: loc.greeting,
        audioText: loc.greeting,
        timestamp: new Date(),
        suggestedChips: ['Start Symptom Check', 'Inspect 3D Heart', 'Multi-Disease Screen', 'PM-JAY Hospitals'],
        actionCards: INITIAL_ACTION_CARDS.slice(0, 2),
        disclaimer: loc.disclaimer,
      },
    ];
  });

  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [hasCloudConsent, setHasCloudConsent] = useState(true);
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [pendingMessageText, setPendingMessageText] = useState<string | null>(null);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [extractedPatientState, setExtractedPatientState] = useState<{
    name?: string;
    age?: string;
    gender?: string;
    bp?: string;
    symptoms?: string[];
  } | null>(null);
  const [appliedSuccess, setAppliedSuccess] = useState(false);
  const [urgentRoomNotified, setUrgentRoomNotified] = useState(false);

  const [suggestedChips, setSuggestedChips] = useState<string[]>([
    'Start Symptom Check',
    'Inspect 3D Heart',
    'Multi-Disease Screen',
    'PM-JAY Hospitals',
    'Review Vitals',
    'Urgent Care Help',
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const recognitionRef = useRef<{
    lang: string;
    continuous: boolean;
    interimResults: boolean;
    onstart: (() => void) | null;
    onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
    onerror: (() => void) | null;
    onend: (() => void) | null;
    start: () => void;
    stop: () => void;
    abort: () => void;
  } | null>(null);

  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      const frame = requestAnimationFrame(() => setIsAnimating(true));
      return () => cancelAnimationFrame(frame);
    } else {
      setIsAnimating(false);
      const timer = setTimeout(() => setShouldRender(false), 260);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Close drawer on Escape key (unless consent modal is open)
  useEffect(() => {
    if (!isOpen || showConsentModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, showConsentModal, onClose]);

  useEffect(() => {
    try {
      if (messages.length > 0) {
        sessionStorage.setItem(STORAGE_KEY_MESSAGES, JSON.stringify(messages));
      }
    } catch {
      // storage quota or serialization ignore
    }
  }, [messages]);

  useEffect(() => {
    sessionStorage.setItem('medikiosk_assistant_lang', language);
  }, [language]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isLoading, speechInterim]);

  const stopTTS = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (currentUtteranceRef.current) {
          currentUtteranceRef.current.onstart = null;
          currentUtteranceRef.current.onend = null;
          currentUtteranceRef.current.onerror = null;
          currentUtteranceRef.current = null;
        }
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    setSpeakingMessageId(null);
  }, []);

  const stopSTT = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
    setSpeechInterim('');
  }, []);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150);
    } else {
      stopTTS();
      stopSTT();
    }
  }, [isOpen, stopTTS, stopSTT]);

  useEffect(() => {
    return () => {
      stopTTS();
      stopSTT();
    };
  }, [stopTTS, stopSTT]);

  const playTTS = useCallback(
    (messageId: string, text: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

      if (speakingMessageId === messageId) {
        stopTTS();
        return;
      }

      stopTTS();

      try {
        const langConfig = ASSISTANT_LANGUAGES.find((l) => l.code === language);
        const speechLocale = langConfig?.speechLocale || 'en-IN';

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = speechLocale;

        const availableVoices = window.speechSynthesis.getVoices();
        const matchedVoice =
          availableVoices.find(
            (v) => v.lang === speechLocale || v.lang.startsWith(speechLocale.split('-')[0])
          ) || null;

        if (matchedVoice) {
          utterance.voice = matchedVoice;
        }

        utterance.onstart = () => setSpeakingMessageId(messageId);
        utterance.onend = () => {
          if (currentUtteranceRef.current === utterance) currentUtteranceRef.current = null;
          setSpeakingMessageId(null);
        };
        utterance.onerror = () => {
          if (currentUtteranceRef.current === utterance) currentUtteranceRef.current = null;
          setSpeakingMessageId(null);
        };

        currentUtteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);
      } catch {
        setSpeakingMessageId(null);
      }
    },
    [language, speakingMessageId, stopTTS]
  );

  const startSTT = useCallback(() => {
    if (typeof window === 'undefined') return;

    const win = window as unknown as {
      SpeechRecognition?: new () => NonNullable<typeof recognitionRef.current>;
      webkitSpeechRecognition?: new () => NonNullable<typeof recognitionRef.current>;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      alert('Live speech recognition is not supported in this browser. Please use Google Chrome or Edge.');
      return;
    }

    stopTTS();

    try {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }

      const recognition = new SpeechRec();
      const langConfig = ASSISTANT_LANGUAGES.find((l) => l.code === language);
      recognition.lang = langConfig?.speechLocale || 'hi-IN';
      recognition.continuous = false;
      recognition.interimResults = true;

      recognition.onstart = () => {
        setIsListening(true);
        setSpeechInterim('Listening...');
      };

      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          transcript += event.results[i][0].transcript;
        }
        setSpeechInterim(transcript);
        setInputText(transcript);
      };

      recognition.onerror = () => {
        setIsListening(false);
        setSpeechInterim('');
      };

      recognition.onend = () => {
        setIsListening(false);
        setSpeechInterim('');
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
    }
  }, [language, stopTTS]);

  const handleClearChat = () => {
    sessionStorage.removeItem(STORAGE_KEY_MESSAGES);
    const loc = LOCALIZED_GREETINGS[language] || LOCALIZED_GREETINGS.en;
    setMessages([
      {
        id: `fresh-${Date.now()}`,
        sender: 'assistant',
        text: loc.greeting,
        audioText: loc.greeting,
        timestamp: new Date(),
        suggestedChips: ['Start Symptom Check', 'Inspect 3D Heart', 'Multi-Disease Screen', 'PM-JAY Hospitals'],
        actionCards: INITIAL_ACTION_CARDS.slice(0, 2),
        disclaimer: loc.disclaimer,
      },
    ]);
    setExtractedPatientState(null);
    setUrgentRoomNotified(false);
  };

  const handleApplyToKiosk = (patientData: NonNullable<ChatMessage['extractedPatientData']>) => {
    try {
      sessionStorage.setItem(STORAGE_KEY_INTAKE, JSON.stringify(patientData));
      sessionStorage.setItem('medikiosk_active_intake_payload', JSON.stringify(patientData));
      window.dispatchEvent(new CustomEvent('medikiosk:apply-intake', { detail: patientData }));
    } catch {
      // ignore
    }

    setAppliedSuccess(true);
    setTimeout(() => setAppliedSuccess(false), 3500);

    if (!location.pathname.startsWith('/kiosk')) {
      navigate('/kiosk');
      onClose();
    }
  };

  const handleActionCardClick = (card: AssistantActionCard) => {
    if (card.actionType === 'urgent') {
      setUrgentRoomNotified(true);
      if (!location.pathname.startsWith('/kiosk')) {
        navigate('/kiosk');
        onClose();
      }
      return;
    }

    if (card.actionType === 'highlight_body' && card.bodyOrganId) {
      try {
        sessionStorage.setItem(STORAGE_KEY_HIGHLIGHT_ORGAN, card.bodyOrganId);
        window.dispatchEvent(
          new CustomEvent('medikiosk:highlight-body-organ', {
            detail: { organId: card.bodyOrganId },
          })
        );
      } catch {
        // ignore
      }
      if (!location.pathname.startsWith('/kiosk')) {
        navigate('/kiosk');
      }
      onClose();
      return;
    }

    if (card.actionType === 'highlight_3d' && card.targets && card.targets.length > 0) {
      onHighlightTargets?.(card.targets, card.sceneId);
      return;
    }

    if (card.route) {
      navigate(card.route);
      onClose();
    }
  };

  const handleConsent = () => {
    setHasCloudConsent(true);
    setIsOfflineMode(false);
    setShowConsentModal(false);
    if (pendingMessageText) {
      const text = pendingMessageText;
      setPendingMessageText(null);
      void executeSendMessage(text);
    }
  };

  const handleDeclineOffline = () => {
    setIsOfflineMode(true);
    setHasCloudConsent(false);
    setShowConsentModal(false);
    if (pendingMessageText) {
      const text = pendingMessageText;
      setPendingMessageText(null);
      void executeSendMessage(text);
    }
  };

  const handleSendMessage = (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isLoading) return;

    if (!hasCloudConsent && !isOfflineMode) {
      setPendingMessageText(trimmed);
      setShowConsentModal(true);
      return;
    }

    void executeSendMessage(trimmed);
  };

  const executeSendMessage = async (trimmed: string) => {
    stopSTT();

    const detected = extractPatientInfo(trimmed);
    if (detected) {
      setExtractedPatientState(detected);
    }

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: new Date(),
      extractedPatientData: detected || undefined,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    if (hasCloudConsent) {
      try {
        if (
          (trimmed.toLowerCase().includes('factor') || trimmed.toLowerCase().includes('explain')) &&
          screeningResult
        ) {
          const explainRes = await assistantExplainApiAssistantExplainPost({
            body: {
              screening_result: screeningResult,
              language,
              audience: audience as AssistantRole,
              session_id: sessionId || null,
            },
          });

          if (hasJsonData(explainRes)) {
            const resp = explainRes.data as ExplanationGenerationResponse;
            const highlights = resp.explanation.highlight_targets || [];
            const { cards, isUrgent } = buildContextualActionCards(trimmed, {
              highlightTargets: highlights,
              recommendedSceneId: resp.explanation.scene_id,
            });
            const assistantMessage: ChatMessage = {
              id: `assistant-${Date.now()}`,
              sender: 'assistant',
              text: resp.localized_narrative,
              audioText: resp.audio_script,
              timestamp: new Date(),
              highlightTargets: highlights,
              recommendedSceneId: resp.explanation.scene_id,
              actionCards: cards,
              isUrgentAlert: isUrgent,
              suggestedChips: ['Inspect 3D Heart', 'Start Symptom Check', 'Review Vitals'],
              disclaimer: resp.disclaimer,
              isOfflineFallback: false,
            };

            setIsOfflineMode(false);
            setMessages((prev) => [...prev, assistantMessage]);
            setSuggestedChips(['Inspect 3D Heart', 'Start Symptom Check', 'Review Vitals']);
            if (highlights.length > 0) {
              onHighlightTargets?.(highlights, resp.explanation.scene_id);
            }
            setIsLoading(false);
            return;
          }
        }

        const chatRes = await assistantChatApiAssistantChatPost({
          body: {
            message: trimmed,
            language,
            audience: audience as AssistantRole,
            session_id: sessionId || null,
            context_scene_id: activeExplanation?.scene_id || null,
            active_explanation: activeExplanation || null,
            current_step: currentStep || 'general',
          } as never,
        });

        if (hasJsonData(chatRes)) {
          const resp = chatRes.data as AssistantChatResponseExtended;
          const { cards, isUrgent } = buildContextualActionCards(trimmed, {
            navigationRoute: resp.navigation_route,
            navigationLabel: resp.navigation_label,
            highlightTargets: resp.highlight_targets,
            recommendedSceneId: resp.recommended_scene_id,
          });
          const assistantMessage: ChatMessage = {
            id: `assistant-${Date.now()}`,
            sender: 'assistant',
            text: resp.reply,
            audioText: resp.audio_text || resp.reply,
            timestamp: new Date(),
            suggestedChips: resp.suggested_chips || [
              'Start Symptom Check',
              'Inspect 3D Heart',
              'PM-JAY Hospitals',
            ],
            recommendedSceneId: resp.recommended_scene_id,
            highlightTargets: resp.highlight_targets,
            navigationRoute: resp.navigation_route ?? null,
            navigationLabel: resp.navigation_label ?? null,
            providerUsed: resp.provider_used ?? null,
            actionCards: cards,
            isUrgentAlert: isUrgent,
            isOfflineFallback: Boolean(resp.is_offline_fallback),
            disclaimer: resp.disclaimer,
          };

          setIsOfflineMode(Boolean(resp.is_offline_fallback));
          setMessages((prev) => [...prev, assistantMessage]);

          if (resp.suggested_chips && resp.suggested_chips.length > 0) {
            setSuggestedChips(resp.suggested_chips);
          }

          if (resp.highlight_targets && resp.highlight_targets.length > 0) {
            onHighlightTargets?.(resp.highlight_targets, resp.recommended_scene_id || undefined);
          }

          setIsLoading(false);
          return;
        }
      } catch (err) {
        console.warn('Live API connection failed, automatically falling back to smart offline response:', err);
        setIsOfflineMode(true);
      }
    }

    const loc = LOCALIZED_GREETINGS[language] || LOCALIZED_GREETINGS.en;
    const smart = generateSmartOfflineResponse(trimmed, language, activeExplanation);

    const fallbackMessage: ChatMessage = {
      id: `assistant-offline-${Date.now()}`,
      sender: 'assistant',
      text: smart.reply,
      audioText: smart.reply,
      timestamp: new Date(),
      suggestedChips: smart.chips,
      highlightTargets: smart.highlightTargets || activeExplanation?.highlight_targets || [],
      recommendedSceneId: smart.recommendedSceneId || activeExplanation?.scene_id || 'cardio.coronary-vessels',
      actionCards: smart.actionCards,
      isUrgentAlert: smart.isUrgentAlert,
      providerUsed: 'Offline Rules',
      isOfflineFallback: true,
      disclaimer: loc.disclaimer,
    };

    setMessages((prev) => [...prev, fallbackMessage]);
    setSuggestedChips(smart.chips);
    if (smart.highlightTargets && smart.highlightTargets.length > 0) {
      onHighlightTargets?.(smart.highlightTargets, smart.recommendedSceneId || undefined);
    }
    setIsLoading(false);
  };

  const handleChipClick = (chip: string) => {
    const lower = chip.toLowerCase();
    if (lower.includes('3d heart') || lower.includes('inspect vessel')) {
      onHighlightTargets?.(
        activeExplanation?.highlight_targets || ['LAD'],
        activeExplanation?.scene_id || 'cardio.coronary-vessels'
      );
    }
    handleSendMessage(chip);
  };

  const isTTSAvailable = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const lastAssistantMsg = [...messages].reverse().find((m) => m.sender === 'assistant');

  // Derive live AvatarState for the animated SVG companion
  const avatarState: AvatarState = isListening
    ? 'listening'
    : isLoading
    ? 'thinking'
    : speakingMessageId !== null
    ? 'speaking'
    : lastAssistantMsg?.isUrgentAlert || urgentRoomNotified
    ? 'alert'
    : 'idle';

  const avatarStatusText =
    avatarState === 'listening'
      ? `Listening (${language.toUpperCase()})`
      : avatarState === 'thinking'
      ? 'Analyzing symptoms...'
      : avatarState === 'speaking'
      ? 'Speaking aloud'
      : avatarState === 'alert'
      ? 'Priority Care Guidance'
      : 'Ready · Zero-PHI Navigator';

  if (!shouldRender && !isOpen) return null;

  return (
    <div
      role="region"
      aria-label="AyushSathi AI Healthcare Assistant"
      className={`fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-50 pointer-events-none transition-all duration-250 ease-out transform ${
        isAnimating && isOpen
          ? 'opacity-100 translate-y-0 scale-100'
          : 'opacity-0 translate-y-6 scale-95 pointer-events-none'
      } ${className}`}
    >
      {/* Floating White-First + Obsidian Clinical Assistant Card */}
      <div className="pointer-events-auto w-[95vw] sm:w-[460px] md:w-[480px] h-[640px] max-h-[calc(100vh-3.5rem)] bg-white rounded-3xl shadow-2xl border-2 border-slate-200 flex flex-col overflow-hidden text-[#0A0D14]">
        {/* Obsidian Header with Live Animated AyushSahayakAvatar */}
        <header className="px-3.5 py-3 border-b border-slate-800 bg-[#0A0D14] text-white sticky top-0 z-10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <AyushSahayakAvatar state={avatarState} compact size="xs" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="text-sm sm:text-base font-black text-white leading-tight truncate">
                  AyushSathi™
                </h2>
                {!isOfflineMode ? (
                  <ModernTooltip
                    content="Connected to AI Navigator. Tap to view Zero-PHI Privacy notice."
                    badge="Live AI"
                    placement="bottom"
                  >
                    <button
                      type="button"
                      onClick={() => setShowConsentModal(true)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border border-emerald-500/40 shrink-0 cursor-pointer"
                      aria-label="Live Cloud AI Active"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span>Live AI</span>
                    </button>
                  </ModernTooltip>
                ) : (
                  <ModernTooltip
                    content="Operating in Local Offline Mode. Tap to retry Live AI."
                    badge="Offline"
                    placement="bottom"
                  >
                    <button
                      type="button"
                      onClick={async () => {
                        const healthRes = await safeFetchJson<{ status?: string }>('/api/health');
                        if (healthRes.ok && healthRes.data?.status === 'ok') {
                          clearAuthEndpointOffline();
                          setIsOfflineMode(false);
                          setHasCloudConsent(true);
                        } else {
                          setIsOfflineMode(true);
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-950 hover:bg-amber-900 text-amber-200 border border-amber-500/40 shrink-0 cursor-pointer"
                      aria-label="Offline Mode Active"
                    >
                      <WifiOff className="w-3 h-3 text-amber-400" />
                      <span>Offline</span>
                    </button>
                  </ModernTooltip>
                )}
              </div>
              <p className="text-[11px] text-slate-300 truncate font-medium">
                {avatarStatusText}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <LanguageSelector
              selectedLanguage={language}
              onSelectLanguage={(newLang) => setLanguage(newLang)}
              compact
              aria-label="Change assistant language"
            />

            <ModernTooltip content="Clear conversation history" placement="bottom">
              <button
                type="button"
                onClick={handleClearChat}
                aria-label="Clear chat history"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </ModernTooltip>

            <ModernTooltip content="Close Assistant" shortcut="Esc" placement="bottom">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Assistant"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </ModernTooltip>
          </div>
        </header>

        {/* Engine Status Bar: Web Speech vs Bhashini AI */}
        <div className="bg-slate-50 px-3.5 py-1.5 border-b border-slate-200 flex items-center justify-between text-[11px] text-slate-700 shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="font-extrabold text-[#0A0D14]">Voice:</span>
            <button
              type="button"
              onClick={() => {
                setSpeechEngine((prev) => (prev === 'webspeech' ? 'bhashini' : 'webspeech'));
              }}
              className="px-2 py-0.5 rounded-lg bg-white hover:bg-slate-100 text-[#0A0D14] border border-slate-300 font-bold transition cursor-pointer flex items-center gap-1"
              title="Click to toggle between Web Speech and Bhashini AI engine"
            >
              {speechEngine === 'webspeech' ? (
                <>
                  <Mic className="w-3 h-3 text-emerald-700" />
                  <span>Web Speech API</span>
                </>
              ) : (
                <>
                  <Globe className="w-3 h-3 text-amber-700" />
                  <span>Bhashini AI (Preview)</span>
                </>
              )}
            </button>
          </div>
          <span className="text-[10px] font-bold text-slate-500 hidden sm:inline">
            13 Indian Languages · Screening Aid
          </span>
        </div>

        {/* Mandatory Clinical Aid Banner */}
        <section
          aria-label="Clinical Disclaimer"
          className="bg-amber-50 border-b border-amber-200 px-3.5 py-1.5 flex items-center gap-2 text-[11px] text-amber-950 shrink-0"
        >
          <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
          <p className="leading-snug font-medium m-0">
            <strong className="font-extrabold">Screening aid only:</strong> Not a diagnosis. Clinician review required.
          </p>
        </section>

        {/* Urgent Room 104 Alert Confirmation */}
        {urgentRoomNotified && (
          <div className="bg-red-50 border-b border-red-300 px-3.5 py-2 flex items-center justify-between gap-2 text-xs text-red-950 shrink-0">
            <div className="flex items-center gap-2 font-bold">
              <PhoneCall className="w-4 h-4 text-red-700 shrink-0 animate-pulse" />
              <span>Proceed to Room 104 / Casualty Desk immediately or call 112.</span>
            </div>
            <button
              type="button"
              onClick={() => setUrgentRoomNotified(false)}
              className="text-[11px] font-extrabold text-red-800 hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Active Kiosk Auto-Fill Banner */}
        {extractedPatientState && (
          <div className="bg-sky-50 border-b border-sky-200 px-3.5 py-2 flex items-center justify-between gap-2 text-xs text-sky-950 shrink-0">
            <div className="truncate">
              <span className="font-extrabold text-[#0A0D14] block truncate">
                Patient Details Detected:
              </span>
              <span className="text-[11px] text-slate-700 font-medium truncate block">
                {[
                  extractedPatientState.name && `Name: ${extractedPatientState.name}`,
                  extractedPatientState.age && `Age: ${extractedPatientState.age}y`,
                  extractedPatientState.gender && `Sex: ${extractedPatientState.gender}`,
                  extractedPatientState.bp && `BP: ${extractedPatientState.bp}`,
                  extractedPatientState.symptoms?.length &&
                    `Symptoms: ${extractedPatientState.symptoms.join(', ')}`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleApplyToKiosk(extractedPatientState)}
              className={`px-3 py-1.5 rounded-xl font-extrabold text-xs shrink-0 flex items-center gap-1.5 shadow-2xs transition cursor-pointer active:scale-95 min-h-[38px] ${
                appliedSuccess
                  ? 'bg-emerald-700 text-white'
                  : 'bg-[#0A0D14] hover:bg-slate-800 text-white'
              }`}
            >
              {appliedSuccess ? (
                <>
                  <Check className="w-3.5 h-3.5 text-white" />
                  <span>Applied!</span>
                </>
              ) : (
                <>
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>Apply to Kiosk</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Chat Messages Body */}
        <main
          role="log"
          aria-live="polite"
          className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3.5 bg-[#F8FAFC] [scrollbar-width:thin]"
        >
          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            const isSpeakingThis = speakingMessageId === msg.id;

            return (
              <div
                key={msg.id}
                className={`flex items-start gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="shrink-0 mt-0.5">
                    <AyushSahayakAvatar
                      state={isSpeakingThis ? 'speaking' : msg.isUrgentAlert ? 'alert' : 'idle'}
                      compact
                      size="xs"
                    />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl p-3.5 shadow-2xs relative ${
                    isUser
                      ? 'bg-[#0A0D14] text-white rounded-br-none'
                      : msg.isUrgentAlert
                      ? 'bg-white text-[#0A0D14] rounded-bl-none border-2 border-red-400'
                      : 'bg-white text-[#0A0D14] rounded-bl-none border border-slate-200'
                  }`}
                >
                  <p className="text-xs sm:text-sm whitespace-pre-wrap leading-relaxed font-medium m-0">
                    {msg.text}
                  </p>

                  {/* 3D Highlight Button */}
                  {!isUser && msg.highlightTargets && msg.highlightTargets.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-slate-100 flex flex-wrap gap-2 items-center">
                      <button
                        type="button"
                        onClick={() =>
                          onHighlightTargets?.(
                            msg.highlightTargets!,
                            msg.recommendedSceneId || undefined
                          )
                        }
                        className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-extrabold flex items-center gap-1.5 hover:bg-rose-100 transition cursor-pointer"
                      >
                        <Target className="w-3.5 h-3.5 text-rose-700" />
                        <span>Inspect in 3D: {msg.highlightTargets.join(', ')}</span>
                      </button>
                    </div>
                  )}

                  {/* Interactive 1-Click Patient Navigation & Use-Case Action Cards */}
                  {!isUser && msg.actionCards && msg.actionCards.length > 0 && (
                    <div className="mt-2.5 pt-2.5 border-t border-slate-100 space-y-2">
                      {msg.actionCards.map((card) => {
                        const toneMap: Record<AssistantActionCard['tone'], string> = {
                          obsidian:
                            'bg-slate-50 border-slate-300 hover:border-[#0A0D14] text-[#0A0D14]',
                          rose: 'bg-rose-50/70 border-rose-200 hover:border-rose-400 text-rose-950',
                          sky: 'bg-sky-50/70 border-sky-200 hover:border-sky-400 text-sky-950',
                          emerald:
                            'bg-emerald-50/70 border-emerald-200 hover:border-emerald-400 text-emerald-950',
                          amber:
                            'bg-red-50 border-red-300 hover:border-red-500 text-red-950',
                        };

                        const icon =
                          card.actionType === 'urgent' ? (
                            <PhoneCall className="w-4 h-4 text-red-700 shrink-0" />
                          ) : card.actionType === 'highlight_body' ? (
                            <MapPin className="w-4 h-4 text-sky-700 shrink-0" />
                          ) : card.route?.startsWith('/heart-viewer') ? (
                            <HeartPulse className="w-4 h-4 text-rose-600 shrink-0" />
                          ) : card.route?.startsWith('/multidisease') ? (
                            <Stethoscope className="w-4 h-4 text-sky-700 shrink-0" />
                          ) : (
                            <Compass className="w-4 h-4 text-emerald-700 shrink-0" />
                          );

                        return (
                          <button
                            key={card.id}
                            type="button"
                            onClick={() => handleActionCardClick(card)}
                            className={`w-full text-left p-2.5 rounded-xl border transition flex items-center justify-between gap-2 cursor-pointer active:scale-[0.99] min-h-[44px] ${toneMap[card.tone]}`}
                          >
                            <div className="flex items-start gap-2 min-w-0">
                              <div className="mt-0.5">{icon}</div>
                              <div className="min-w-0">
                                <div className="text-xs font-extrabold truncate">
                                  {card.ctaLabel}
                                </div>
                                <div className="text-[11px] opacity-80 truncate">
                                  {card.subtitle}
                                </div>
                              </div>
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-75" />
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Metadata & Voice Readout Button */}
                  <div
                    className={`mt-2 flex items-center justify-between gap-3 text-[10px] ${
                      isUser ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    <span>
                      {typeof msg.timestamp === 'string'
                        ? new Date(msg.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : msg.timestamp.toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                    </span>

                    {!isUser && (
                      <div className="flex items-center gap-1.5">
                        {msg.providerUsed && (
                          <span className="font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                            {msg.providerUsed}
                          </span>
                        )}
                        {msg.isOfflineFallback && !msg.providerUsed && (
                          <span className="font-bold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                            Offline Mode
                          </span>
                        )}
                        <ModernTooltip
                          content={isSpeakingThis ? 'Stop speaking' : 'Read aloud in current language'}
                          placement="top"
                        >
                          <button
                            type="button"
                            disabled={!isTTSAvailable}
                            onClick={() => playTTS(msg.id, msg.audioText || msg.text)}
                            aria-label="Listen to answer"
                            className={`p-1.5 rounded-lg flex items-center justify-center transition cursor-pointer ${
                              isSpeakingThis
                                ? 'text-rose-700 bg-rose-50'
                                : 'text-slate-500 hover:text-[#0A0D14] hover:bg-slate-100'
                            }`}
                          >
                            {isSpeakingThis ? (
                              <VolumeX className="w-3.5 h-3.5 animate-pulse" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </ModernTooltip>
                      </div>
                    )}
                  </div>
                </div>

                {isUser && (
                  <div className="w-8 h-8 rounded-full bg-slate-200 text-[#0A0D14] flex items-center justify-center shrink-0 mt-0.5 border border-slate-300">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })}

          {/* Loading Animation */}
          {isLoading && (
            <div className="flex items-start gap-2.5 max-w-[85%]">
              <AyushSahayakAvatar state="thinking" compact size="xs" />
              <div className="bg-white rounded-2xl p-3.5 border border-slate-200 space-y-2 w-60 shadow-2xs">
                <div className="text-[11px] font-bold text-slate-600">
                  AyushSathi is thinking...
                </div>
                <div className="h-2 bg-slate-200 rounded-full w-3/4 animate-pulse" />
                <div className="h-2 bg-slate-100 rounded-full w-1/2 animate-pulse" />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </main>

        {/* Quick Action Category Chips */}
        <div className="px-3 py-1.5 border-t border-slate-200 bg-slate-50 shrink-0">
          <QuickChips
            chips={suggestedChips}
            onSelectChip={handleChipClick}
            disabled={isLoading}
          />
        </div>

        {/* Live Speech Recognition Wave Banner */}
        {isListening && (
          <div className="bg-red-50 border-t border-red-200 px-4 py-2 flex items-center justify-between text-xs text-red-950 shrink-0">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping" />
              <span className="font-extrabold">Listening in {language.toUpperCase()}...</span>
              <span className="text-red-800 truncate max-w-[180px]">
                {speechInterim || 'Speak now'}
              </span>
            </div>
            <button
              type="button"
              onClick={stopSTT}
              className="text-[11px] font-extrabold text-white bg-red-700 hover:bg-red-800 px-2.5 py-1 rounded-lg cursor-pointer"
            >
              Stop
            </button>
          </div>
        )}

        {/* Input Bar */}
        <footer className="p-3 border-t border-slate-200 bg-white shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(inputText);
            }}
            className="flex items-center gap-2"
          >
            <ModernTooltip
              content={isListening ? 'Stop listening' : `Speak in ${language.toUpperCase()} (Voice STT)`}
              placement="top"
            >
              <button
                type="button"
                onClick={isListening ? stopSTT : startSTT}
                aria-label={isListening ? 'Stop speech recognition' : 'Start speaking'}
                className={`min-h-[48px] min-w-[48px] rounded-xl flex items-center justify-center transition cursor-pointer border-2 ${
                  isListening
                    ? 'bg-red-600 border-red-700 text-white animate-pulse'
                    : 'bg-slate-50 border-slate-300 text-[#0A0D14] hover:bg-slate-100'
                }`}
              >
                {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
            </ModernTooltip>

            <div className="relative flex-1">
              <input
                ref={inputRef}
                type="text"
                value={inputText}
                disabled={isLoading}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={
                  isListening
                    ? 'Transcribing your voice...'
                    : 'Describe symptoms, ask next step, or navigate...'
                }
                aria-label="Ask a question about your screening"
                className="w-full min-h-[48px] px-3.5 py-2 rounded-xl border-2 border-slate-300 bg-white text-[#0A0D14] placeholder-slate-400 text-xs sm:text-sm font-medium focus:outline-none focus:border-[#0A0D14] transition"
              />
            </div>

            <button
              type="submit"
              disabled={!inputText.trim() || isLoading}
              aria-label="Send message"
              className="min-h-[48px] min-w-[48px] rounded-xl bg-[#0A0D14] hover:bg-slate-800 text-white font-bold flex items-center justify-center transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-95"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </footer>
      </div>

      {/* Cloud Privacy Consent Modal */}
      <CloudPrivacyConsentModal
        isOpen={showConsentModal}
        onConsent={handleConsent}
        onDeclineOffline={handleDeclineOffline}
        language={language}
      />
    </div>
  );
};
