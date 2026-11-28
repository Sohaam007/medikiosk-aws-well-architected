import React, { useEffect, useRef } from 'react';
import { Cloud, Lock, ShieldCheck, WifiOff, AlertTriangle } from 'lucide-react';
import { ModernModal } from '../common/ModernModal';

export interface CloudPrivacyConsentModalProps {
  /** Controls visibility of the modal */
  isOpen: boolean;
  /** Explicit callback when patient consents to external cloud LLM explanation */
  onConsent: () => void;
  /** Explicit callback when patient opts for local deterministic offline mode */
  onDeclineOffline: () => void;
  /** Active language code (en, hi, bn, ta, te, mr, gu, kn) */
  language?: string;
  /** Render mode: modal overlay or confirmation banner */
  variant?: 'modal' | 'banner';
  /** Optional custom container classes */
  className?: string;
}

interface LocalizedConsentContent {
  title: string;
  externalNoticeTitle: string;
  externalNoticeBody: string;
  privacyAssuranceTitle: string;
  privacyAssurancePoints: string[];
  offlineOptionTitle: string;
  offlineOptionBody: string;
  clinicalDisclaimer: string;
  consentBtnText: string;
  offlineBtnText: string;
}

const LOCALIZED_CONSENT: Record<string, LocalizedConsentContent> = {
  en: {
    title: 'Cloud AI Processing & Privacy Notice',
    externalNoticeTitle: 'Notice: External Cloud Processing',
    externalNoticeBody:
      'MediKiosk uses external cloud processing (Google Gemini) to synthesize conversational natural language explanations and multilingual dialogue.',
    privacyAssuranceTitle: 'Privacy Assurance: Zero Protected Health Information (PHI)',
    privacyAssurancePoints: [
      'Zero PHI is transmitted: No patient names, phone numbers, Aadhaar, or ABHA identifiers ever leave this device.',
      'Only anonymous clinical signals (e.g. non-identifying health factors and risk categories) are sent.',
      'Transmissions are encrypted in transit and never stored or retained for model training.',
    ],
    offlineOptionTitle: 'Offline Mode Available',
    offlineOptionBody:
      'You may decline cloud processing at any time. The kiosk will seamlessly continue using 100% local, deterministic clinical rules and verified templates.',
    clinicalDisclaimer:
      'Clinical Notice: AI assistant explanations are educational screening aids, not a medical diagnosis. Mandatory clinician review is required before any treatment decision.',
    consentBtnText: 'I Consent to Cloud AI Assistance',
    offlineBtnText: 'Use Offline Mode (Local Deterministic Only)',
  },
  hi: {
    title: 'क्लाउड एआई और डेटा गोपनीयता सूचना',
    externalNoticeTitle: 'सूचना: बाहरी क्लाउड प्रोसेसिंग (Google Gemini)',
    externalNoticeBody:
      'मेडीकियोस्क भाषा स्पष्टीकरण और संवाद के लिए बाहरी क्लाउड प्रोसेसिंग (Google Gemini) का उपयोग करता है।',
    privacyAssuranceTitle: 'गोपनीयता आश्वासन: शून्य व्यक्तिगत स्वास्थ्य डेटा (Zero PHI)',
    privacyAssurancePoints: [
      'कोई व्यक्तिगत डेटा बाहर नहीं जाता: मरीज का नाम, फोन नंबर, आधार या आभा पहचानकर्ता कभी नहीं भेजा जाता।',
      'केवल अज्ञात नैदानिक संकेत और गैर-पहचान योग्य स्वास्थ्य कारक ही संसाधित किए जाते हैं।',
      'डेटा पूर्णतः एन्क्रिप्टेड है और मॉडल प्रशिक्षण के लिए कभी संग्रहित नहीं किया जाता।',
    ],
    offlineOptionTitle: 'ऑफ़लाइन विकल्प उपलब्ध',
    offlineOptionBody:
      'आप क्लाउड प्रोसेसिंग को अस्वीकार कर सकते हैं। कियोस्क स्थानीय प्रमाणित नियमों और पूर्व-सत्यापित नमूनों के साथ पूरी तरह ऑफ़लाइन कार्य करेगा।',
    clinicalDisclaimer:
      'चिकित्सीय सूचना: एआई स्पष्टीकरण केवल सांकेतिक सहायता हैं, कोई चिकित्सकीय निदान नहीं। डॉक्टर की समीक्षा अनिवार्य है।',
    consentBtnText: 'मैं क्लाउड एआई सहायता स्वीकार करता हूँ',
    offlineBtnText: 'ऑफ़लाइन मोड का उपयोग करें (केवल स्थानीय)',
  },
  bn: {
    title: 'ক্লাউড এআই এবং গোপনীয়তা বিজ্ঞপ্তি',
    externalNoticeTitle: 'বিজ্ঞপ্তি: বহিরাগত ক্লাউড প্রসেসিং (Google Gemini)',
    externalNoticeBody:
      'মেডিকিয়স্ক প্রাকৃতিক ভাষা ব্যাখ্যা এবং বহুভাষিক অনুবাদের জন্য বহিরাগত ক্লাউড প্রসেসিং (Google Gemini) ব্যবহার করে।',
    privacyAssuranceTitle: 'গোপনীয়তা নিশ্চয়তা: শূন্য সংরক্ষিত স্বাস্থ্য তথ্য (Zero PHI)',
    privacyAssurancePoints: [
      'কোনো ব্যক্তিগত তথ্য বাইরে যায় না: রোগীর নাম, ফোন নম্বর, আধার বা আভা আইডি কখনো পাঠানো হয় না।',
      'কেবলমাত্র বেনামী স্বাস্থ্য সংকেত এবং অ-শনাক্তযোগ্য উপাদান প্রক্রিয়া করা হয়।',
      'সমস্ত ডেটা ট্রানজিটে এনক্রিপ্ট করা হয় এবং মডেল প্রশিক্ষণের জন্য কখনোই সংরক্ষণ করা হয় না।',
    ],
    offlineOptionTitle: 'অফলাইন বিকল্প উপলব্ধ',
    offlineOptionBody:
      'আপনি যেকোনো সময় ক্লাউড প্রক্রিয়াকরণ প্রত্যাখ্যান করতে পারেন। কিয়স্ক স্থানীয় অফলাইন মোডে সম্পূর্ণ কাজ করবে।',
    clinicalDisclaimer:
      'চিকিৎসা বিজ্ঞপ্তি: এআই ব্যাখ্যা শুধুমাত্র শিক্ষামূলক স্ক্রিনিং সহায়তা, রোগ নির্ণয় নয়। ডাক্তারের পর্যালোচনা বাধ্যতামূলক।',
    consentBtnText: 'আমি ক্লাউড এআই সহায়তায় সম্মতি জানাচ্ছি',
    offlineBtnText: 'অফলাইন মোড ব্যবহার করুন (কেবল স্থানীয়)',
  },
  ta: {
    title: 'கிளவுட் ஏஐ மற்றும் தனியுரிமை அறிவிப்பு',
    externalNoticeTitle: 'அறிவிப்பு: வெளிப்புற கிளவுட் செயலாக்கம் (Google Gemini)',
    externalNoticeBody:
      'மெடிகியோஸ்க் மொழி விளக்கம் மற்றும் உரையாடலை வழங்க வெளிப்புற கிளவுட் செயலாக்கத்தை (Google Gemini) பயன்படுத்துகிறது.',
    privacyAssuranceTitle: 'தனியுரிமை உத்தரவாதம்: பூஜ்ஜிய தனிநபர் தரவு (Zero PHI)',
    privacyAssurancePoints: [
      'தனிப்பட்ட தகவல்கள் எதுவும் வெளியே அனுப்பப்படாது: பெயர், தொலைபேசி எண், ஆதார் அல்லது ஆபா அடையாளங்கள் ஒருபோதும் பகிரப்படாது.',
      'அநாமதேய மருத்துவ சமிக்ஞைகள் மற்றும் அடையாளமற்ற காரணிகள் மட்டுமே அனுப்பப்படும்.',
      'அனைத்து தரவுகளும் குறியாக்கம் செய்யப்பட்டுள்ளன மற்றும் மாதிரி பயிற்சிக்காக ஒருபோதும் சேமிக்கப்படாது.',
    ],
    offlineOptionTitle: 'ஆஃப்லைன் முறை கிடைக்கிறது',
    offlineOptionBody:
      'நீங்கள் கிளவுட் செயலாக்கத்தை நிராகரிக்கலாம். கியோஸ்க் உள்ளூர் உறுதிப்படுத்தப்பட்ட விதிகளுடன் முழுமையாக ஆஃப்லைனில் செயல்படும்.',
    clinicalDisclaimer:
      'மருத்துவ அறிவிப்பு: ஏஐ விளக்கங்கள் வழிகாட்டுதல் மட்டுமே, மருத்துவ நோய் கண்டறிதல் அல்ல. மருத்துவர் ஆய்வு கட்டாயம்.',
    consentBtnText: 'கிளவுட் ஏஐ உதவியை ஏற்கிறேன்',
    offlineBtnText: 'ஆஃப்லைன் முறையைப் பயன்படுத்துக (உள்ளூர் மட்டும்)',
  },
  te: {
    title: 'క్లౌడ్ ఏఐ మరియు గోప్యతా నోటీసు',
    externalNoticeTitle: 'నోటీసు: బాహ్య క్లౌడ్ ప్రాసెసింగ్ (Google Gemini)',
    externalNoticeBody:
      'మెడికియోస్క్ సహజ భాషా వివరణలు మరియు బహుభాషా సంభాషణల కోసం బాహ్య క్లౌడ్ ప్రాసెసింగ్ (Google Gemini) ఉపయోగిస్తుంది.',
    privacyAssuranceTitle: 'గోప్యతా హామీ: సున్నా వ్యక్తిగత ఆరోగ్య సమాచారం (Zero PHI)',
    privacyAssurancePoints: [
      'వ్యక్తిగత సమాచారం ఏదీ బయటకు పంపబడదు: రోగి పేరు, ఫోన్ నంబర్, ఆధార్ లేదా ఆభా ఐడీలు ఎప్పుడూ రవాణా చేయబడవు.',
      'అనామక వైద్య సంకేతాలు మరియు గుర్తించలేని ఆరోగ్య అంశాలు మాత్రమే పంపబడతాయి.',
      'డేటా పూర్తిగా ఎన్‌క్రిప్ట్ చేయబడింది మరియు శిక్షణ కోసం ఎప్పుడూ నిల్వ చేయబడదు.',
    ],
    offlineOptionTitle: 'ఆఫ్‌లైన్ ఎంపిక అందుబాటులో ఉంది',
    offlineOptionBody:
      'మీరు క్లౌడ్ ప్రాసెసింగ్‌ను తిరస్కరించవచ్చు. కియోస్క్ స్థానిక క్లినికల్ నియమాలతో పూర్తిగా ఆఫ్‌లైన్‌లో పనిచేస్తుంది.',
    clinicalDisclaimer:
      'వైద్య నోటీసు: ఏఐ వివరణలు కేవలం స్క్రీనింగ్ సహాయం మాత్రమే, రోగ నిర్ధారణ కాదు. వైద్యుల సమీక్ష తప్పనిసరి.',
    consentBtnText: 'నేను క్లౌడ్ ఏఐ సహాయానికి అంగీకరిస్తున్నాను',
    offlineBtnText: 'ఆఫ్‌లైన్ మోడ్ ఉపయోగించండి (స్థానిక మాత్రమే)',
  },
  mr: {
    title: 'क्लाउड एआय आणि गोपनीयता सूचना',
    externalNoticeTitle: 'सूचना: बाह्य क्लाउड प्रक्रिया (Google Gemini)',
    externalNoticeBody:
      'मेडीकिऑस्क संवाद आणि भाषा स्पष्टीकरणासाठी बाह्य क्लाउड प्रक्रिया (Google Gemini) वापरते.',
    privacyAssuranceTitle: 'गोपनीयता हमी: शून्य संरक्षित आरोग्य माहिती (Zero PHI)',
    privacyAssurancePoints: [
      'कोणतीही वैयक्तिक माहिती बाहेर जात नाही: रुग्णाचे नाव, फोन नंबर, आधार किंवा आभा ओळख कधीही पाठवली जात नाही.',
      'केवळ निनावी वैद्यकीय संकेत आणि ओळख न पटणारे आरोग्य घटक तपासले जातात.',
      'सर्व डेटा सुरक्षितपणे एन्क्रिप्ट केलेला असतो आणि कधीही संग्रहित केला जात नाही.',
    ],
    offlineOptionTitle: 'ऑफलाइन पर्याय उपलब्ध',
    offlineOptionBody:
      'तुम्ही क्लाउड प्रक्रिया नाकारू शकता. किऑस्क स्थानिक प्रमाणित नियमांसह अखंडपणे ऑफलाइन कार्य करेल.',
    clinicalDisclaimer:
      'वैद्यकीय सूचना: एआय स्पष्टीकरणे केवळ स्क्रीनिंग सहाय्य आहेत, निदान नाही. डॉक्टरांची तपासणी अनिवार्य आहे.',
    consentBtnText: 'मी क्लाउड एआय सहाय्याला संमती देतो',
    offlineBtnText: 'ऑफलाइन मोड वापरा (केवळ स्थानिक)',
  },
  gu: {
    title: 'ક્લાઉડ AI અને ગોપનીયતા સૂચના',
    externalNoticeTitle: 'સૂચના: બાહ્ય ક્લાઉડ પ્રોસેસિંગ (Google Gemini)',
    externalNoticeBody:
      'મેડીકિયોસ્ક ભાષા સમજૂતી અને બહુભાષીય સંવાદ માટે બાહ્ય ક્લાઉડ પ્રોસેસિંગ (Google Gemini) નો ઉપયોગ કરે છે.',
    privacyAssuranceTitle: 'ગોપનીયતા ખાતરી: શૂન્ય વ્યક્તિગત ડેટા (Zero PHI)',
    privacyAssurancePoints: [
      'કોઈ વ્યક્તિગત માહિતી મોકલવામાં આવતી નથી: દર્દીનું નામ, ફોન નંબર, આધાર અથવા આભા ID ક્યારેય બહાર જતું નથી.',
      'માત્ર અનામી ક્લિનિકલ સંકેતો અને બિન-ઓળખાણપાત્ર સ્વાસ્થ્ય પરિબળો જ મોકલવામાં આવે છે.',
      'ડેટા હંમેશા એન્ક્રિપ્ટેડ રહે છે અને ક્યારેય તાલીમ માટે સંગ્રહિત થતો નથી.',
    ],
    offlineOptionTitle: 'ઑફલાઇન વિકલ્પ ઉપલબ્ધ',
    offlineOptionBody:
      'તમે ક્લાઉડ પ્રોસેસિંગને અસ્વીકાર કરી શકો છો. કિઓસ્ક સંપૂર્ણપણે સ્થાનિક ઑફલાઇન મોડમાં કાર્ય કરશે.',
    clinicalDisclaimer:
      'ક્લિનિકલ સૂચના: AI સમજૂતી માત્ર માર્ગદર્શક સહાય છે, ક્લિનિકલ નિદાન નથી. ડૉક્ટરની સમીક્ષા ફરજિયાત છે.',
    consentBtnText: 'હું ક્લાઉડ AI સહાય માટે સંમતિ આપું છું',
    offlineBtnText: 'ઑફલાઇન મોડ વાપરો (માત્ર સ્થાનિક)',
  },
  kn: {
    title: 'ಕ್ಲೌಡ್ ಎಐ ಮತ್ತು ಗೌಪ್ಯತೆ ಸೂಚನೆ',
    externalNoticeTitle: 'ಸೂಚನೆ: ಬಾಹ್ಯ ಕ್ಲೌಡ್ ಪ್ರಕ್ರಿಯೆ (Google Gemini)',
    externalNoticeBody:
      'ಮೆಡಿಕಿಯೋಸ್ಕ್ ಭಾಷಾ ವಿವರಣೆ ಮತ್ತು ಸಂವಾದಕ್ಕಾಗಿ ಬಾಹ್ಯ ಕ್ಲೌಡ್ ಪ್ರಕ್ರಿಯೆಯನ್ನು (Google Gemini) ಬಳಸುತ್ತದೆ.',
    privacyAssuranceTitle: 'ಗೌಪ್ಯತೆ ಭರವಸೆ: ಶೂನ್ಯ ವೈಯಕ್ತಿಕ ಆರೋಗ್ಯ ಮಾಹಿತಿ (Zero PHI)',
    privacyAssurancePoints: [
      'ಯಾವುದೇ ವೈಯಕ್ತಿಕ ಮಾಹಿತಿ ಹೊರಗೆ ಹೋಗುವುದಿಲ್ಲ: ರೋಗಿಯ ಹೆಸರು, ಫೋನ್ ಸಂಖ್ಯೆ, ಆಧಾರ್ ಅಥವಾ ಆಭಾ ಐಡಿ ಎಂದಿಗೂ ಕಳುಹಿಸುವುದಿಲ್ಲ.',
      'ಕೇವಲ ಅನಾಮಧೇಯ ಕ್ಲಿನಿಕಲ್ ಸಂಕೇತಗಳನ್ನು ಮತ್ತು ಗುರುತಿಸಲಾಗದ ಆರೋಗ್ಯ ಅಂಶಗಳನ್ನು ಮಾತ್ರ ಪ್ರಕ್ರಿಯೆಗೊಳಿಸಲಾಗುತ್ತದೆ.',
      'ಎಲ್ಲಾ ಡೇಟಾ ಎನ್‌ಕ್ರಿಪ್ಟ್ ಆಗಿದೆ ಮತ್ತು ಮಾದರಿ ತರಬೇತಿಗಾಗಿ ಎಂದಿಗೂ ಸಂಗ್ರಹಿಸಲಾಗುವುದಿಲ್ಲ.',
    ],
    offlineOptionTitle: 'ಆಫ್‌ಲೈನ್ ಆಯ್ಕೆ ಲಭ್ಯವಿದೆ',
    offlineOptionBody:
      'ನೀವು ಕ್ಲೌಡ್ ಪ್ರಕ್ರಿಯೆಯನ್ನು ನಿರಾಕರಿಸಬಹುದು. ಕಿಯೋಸ್ಕ್ ಸ್ಥಳೀಯ ಕ್ಲಿನಿಕಲ್ ನಿಯಮಗಳೊಂದಿಗೆ ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತದೆ.',
    clinicalDisclaimer:
      'ಕ್ಲಿನಿಕಲ್ ಸೂಚನೆ: ಎಐ ವಿವರಣೆಗಳು ಕೇವಲ ಸಾಂದರ್ಭಿಕ ನೆರವು, ವೈದ್ಯಕೀಯ ರೋಗನಿರ್ಣಯವಲ್ಲ. ವೈದ್ಯರ ಪರಿಶೀಲನೆ ಕಡ್ಡಾಯವಾಗಿದೆ.',
    consentBtnText: 'ನಾನು ಕ್ಲೌಡ್ ಎಐ ಸಹಾಯಕ್ಕೆ ಸಮ್ಮತಿಸುತ್ತೇನೆ',
    offlineBtnText: 'ಆಫ್‌ಲೈನ್ ಮೋಡ್ ಬಳಸಿ (ಸ್ಥಳೀಯ ಮಾತ್ರ)',
  },
};

/**
 * CloudPrivacyConsentModal
 *
 * Enforces mandatory patient privacy consent and clinical guardrails prior to external
 * cloud LLM (Google Gemini) processing for multilingual intake and visual explanation.
 *
 * Non-negotiable boundaries:
 * 1. Prominent notice of external cloud processing.
 * 2. Explicit Zero-PHI assurance (no names, phone numbers, Aadhaar, ABHA identifiers).
 * 3. Choice between Cloud AI Assistance and Local Deterministic Offline Mode.
 * 4. Touch targets >= 48px, high contrast, WCAG AAA accessible, keyboard trap safe.
 */
export const CloudPrivacyConsentModal: React.FC<CloudPrivacyConsentModalProps> = ({
  isOpen,
  onConsent,
  onDeclineOffline,
  language = 'en',
  variant = 'modal',
  className = '',
}) => {
  const consentBtnRef = useRef<HTMLButtonElement>(null);

  const activeContent = LOCALIZED_CONSENT[language] || LOCALIZED_CONSENT.en;

  // Keyboard navigation: Escape defaults to safe local offline mode
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onDeclineOffline();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    // Focus the initial action for accessibility
    const timer = setTimeout(() => {
      consentBtnRef.current?.focus();
    }, 100);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearTimeout(timer);
    };
  }, [isOpen, onDeclineOffline]);

  if (!isOpen) return null;

  const bodyContent = (
    <div className="space-y-4 text-left">
      {/* Notice: Cloud Processing */}
      <div className="p-4 sm:p-5 bg-blue-50 dark:bg-blue-950/40 border-2 border-blue-200 dark:border-blue-900 rounded-2xl flex items-start gap-3.5">
        <Cloud
          className="w-6 h-6 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div>
          <h3 className="text-base font-bold text-blue-950 dark:text-blue-100 mb-1">
            {activeContent.externalNoticeTitle}
          </h3>
          <p className="text-sm text-blue-900 dark:text-blue-200 leading-relaxed m-0">
            {activeContent.externalNoticeBody}
          </p>
        </div>
      </div>

      {/* Privacy Assurance: Zero PHI */}
      <div className="p-4 sm:p-5 bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-200 dark:border-emerald-800 rounded-2xl flex items-start gap-3.5">
        <Lock
          className="w-6 h-6 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="space-y-2">
          <h3 className="text-base font-bold text-emerald-950 dark:text-emerald-100 m-0">
            {activeContent.privacyAssuranceTitle}
          </h3>
          <ul className="list-disc pl-5 text-sm text-emerald-900 dark:text-emerald-200 space-y-1.5 m-0">
            {activeContent.privacyAssurancePoints.map((point, index) => (
              <li key={index} className="leading-snug">
                {point}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Offline Fallback Assurance */}
      <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl flex items-start gap-3.5">
        <WifiOff
          className="w-5 h-5 text-slate-600 dark:text-slate-400 shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-0.5">
            {activeContent.offlineOptionTitle}
          </h4>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed m-0">
            {activeContent.offlineOptionBody}
          </p>
        </div>
      </div>

      {/* Mandatory Clinical Disclaimer */}
      <div className="flex items-start gap-2.5 px-3.5 py-2.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/80 rounded-xl text-xs text-amber-900 dark:text-amber-200">
        <AlertTriangle
          className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <span>{activeContent.clinicalDisclaimer}</span>
      </div>
    </div>
  );

  const actionsFooter = (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 sm:gap-4 w-full">
      {/* Offline Choice */}
      <button
        type="button"
        onClick={onDeclineOffline}
        className="order-2 sm:order-1 min-h-[48px] px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 active:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 dark:active:bg-slate-600 text-slate-800 dark:text-slate-100 border-2 border-slate-300 dark:border-slate-600 font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition focus:outline-none focus:ring-4 focus:ring-slate-300 dark:focus:ring-slate-700 cursor-pointer"
      >
        <WifiOff className="w-5 h-5 text-slate-600 dark:text-slate-400" aria-hidden="true" />
        <span>{activeContent.offlineBtnText}</span>
      </button>

      {/* Consent Choice */}
      <button
        ref={consentBtnRef}
        type="button"
        onClick={onConsent}
        className="order-1 sm:order-2 min-h-[48px] px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-bold text-sm sm:text-base shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 transition focus:outline-none focus:ring-4 focus:ring-indigo-300 dark:focus:ring-indigo-800 cursor-pointer"
      >
        <ShieldCheck className="w-5 h-5 text-white" aria-hidden="true" />
        <span>{activeContent.consentBtnText}</span>
      </button>
    </div>
  );

  if (variant === 'banner') {
    return (
      <div className={`w-full my-4 p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 ${className}`}>
        <h2 className="text-xl font-bold mb-4 text-slate-900 dark:text-white">{activeContent.title}</h2>
        {bodyContent}
        <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
          {actionsFooter}
        </div>
      </div>
    );
  }

  return (
    <ModernModal
      isOpen={isOpen}
      onClose={onDeclineOffline}
      variant="clinical"
      maxWidth="2xl"
      closedBy="any"
      title={activeContent.title}
      subtitle="Zero PHI Clinical Intelligence · गोपनीयता एवं सुरक्षा"
      icon={<ShieldCheck className="w-6 h-6 text-sky-400" />}
      footer={actionsFooter}
      className={className}
    >
      {bodyContent}
    </ModernModal>
  );
};
