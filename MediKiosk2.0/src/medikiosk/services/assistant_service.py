"""Assistant orchestration service with deterministic offline fallbacks.

Adheres strictly to ADR 0013 and docs/3D_AND_ASSISTANT_ARCHITECTURE.md:
- Pure clinical screening models generate risk factors.
- Deterministic rules derive scene highlights and risk bands.
- Assistant synthesizes multilingual explanations and dialogue guidance.
- Strict anti-injection preamble, zero-PHI egress, and deterministic fallback.
"""

from __future__ import annotations

import re
from typing import Any, Literal

import structlog

from medikiosk.domain.contracts.assistant import (
    AssistantChatRequest,
    AssistantChatResponse,
    ExplanationFactor,
    ExplanationGenerationRequest,
    ExplanationGenerationResponse,
    RiskBand,
    TypedExplanation,
)
from medikiosk.domain.contracts.cardiovascular import CardiovascularScreeningResult
from medikiosk.domain.errors import LLMError, LLMParseError
from medikiosk.ports.assistant import AssistantPort
from medikiosk.ports.audit import AuditRepository
from medikiosk.ports.cache import CachePort
from medikiosk.ports.llm import LLMPort

log = structlog.get_logger(__name__)

SCENE_REGISTRY: dict[str, dict[str, Any]] = {
    "cardio.coronary-vessels": {
        "model_id": "cardiovision",
        "valid_highlights": {"LAD", "LCX", "RCA"},
        "fallback_message": "Cardiovascular screening support; clinician review required.",
    },
    "cardio.whole-heart": {
        "model_id": "cardiovision",
        "valid_highlights": {"ra", "rv", "la", "lv", "aorta", "pulmonary-artery"},
        "fallback_message": "General heart anatomy education; clinician review required.",
    },
    "body.system-cardiovascular": {
        "model_id": "cardiovision",
        "valid_highlights": set(),
        "fallback_message": "Cardiovascular overview; clinician review required.",
    },
}

VESSEL_TO_MESH_MAP: dict[str, str] = {
    "LAD": "coronary-lad",
    "LCX": "coronary-lcx",
    "RCA": "coronary-rca",
}

LOCALIZED_FALLBACKS: dict[str, dict[str, str]] = {
    "en": {
        "disclaimer": "Illustrative screening aid; not a diagnosis or imaging result. Mandatory clinician review required.",
        "next_step": "Please proceed to Counter 2 for nurse triage verification.",
        "metaphor": "Think of the coronary vessels as the heart muscle's personal irrigation pipes. Keeping flow smooth supports your heart health.",
        "greeting": "Hello! I am your MediKiosk assistant. How can I help you understand your screening?",
    },
    "hi": {
        "disclaimer": "यह केवल एक सांकेतिक स्क्रीनिंग सहायता है, निदान नहीं। चिकित्सक द्वारा जांच अनिवार्य है।",
        "next_step": "कृपया आगे की जांच के लिए काउंटर 2 पर जाएं।",
        "metaphor": "कोरोनरी धमनियों को हृदय की सिंचाई नलिकाओं के रूप में समझें। सुचारू रक्त प्रवाह हृदय को स्वस्थ रखता है।",
        "greeting": "नमस्ते! मैं आपका मेडीकियोस्क सहायक हूँ। अपनी स्क्रीनिंग को समझने में मैं आपकी क्या मदद कर सकता हूँ?",
    },
    "bn": {
        "disclaimer": "এটি শুধুমাত্র একটি নির্দেশক স্ক্রীনিং সহায়তা, রোগ নির্ণয় নয়। চিকিৎসকের পর্যালোচনা বাধ্যতামূলক।",
        "next_step": "অনুগ্রহ করে নার্স ট্রাইজের জন্য কাউন্টার ২-এ যান।",
        "metaphor": "করোনারি ধমনীগুলিকে হৃদপিণ্ডের নিজস্ব সেচ নালা হিসাবে বিবেচনা করুন। মসৃণ রক্তপ্রবাহ হৃদযন্ত্রকে সুস্থ রাখে।",
        "greeting": "নমস্কার! আমি আপনার মেডিকিয়স্ক সহকারী। আপনার স্বাস্থ্য স্ক্রিনিং বুঝতে আমি কীভাবে সাহায্য করতে পারি?",
    },
    "ta": {
        "disclaimer": "இது ஒரு வழிகாட்டுதல் திரையிடல் உதவி மட்டுமே, நோய் கண்டறிதல் அல்ல. மருத்துவர் ஆய்வு கட்டாயம்.",
        "next_step": "தொடர் ஆய்வுக்கு கவுண்டர் 2-க்கு செல்லவும்.",
        "metaphor": "இதயத் தமனிகளை இதயத் தசையின் நீர்ப்பாசனக் குழாய்களாகக் கருதுங்கள். சீரான இரத்த ஓட்டம் இதய ஆரோக்கியத்தைப் பாதுகாக்கும்.",
        "greeting": "வணக்கம்! நான் உங்கள் மெடிகியோஸ்க் உதவியாளர். உங்கள் பரிசோதனை முடிவுகளைப் புரிந்துகொள்ள நான் எவ்வாறு உதவட்டும்?",
    },
    "te": {
        "disclaimer": "ఇది కేవలం సూచిక స్క్రీనింగ్ సహాయం మాత్రమే, రోగ నిర్ధారణ కాదు. వైద్యుల సమీక్ష తప్పనిసరి.",
        "next_step": "దయచేసి తదుపరి సమీక్ష కోసం కౌంటర్ 2కి వెళ్లండి.",
        "metaphor": "కరోనరీ రక్తనాళాలను గుండె యొక్క సాగునీటి కాలువలుగా భావించండి. రక్త ప్రవాహం సాఫీగా ఉండటం గుండె ఆరోగ్యానికి ముఖ్యం.",
        "greeting": "నమస్కారం! నేను మీ మెడికియోస్క్ సహాయకుడిని. మీ స్క్రీనింగ్ వివరాలు అర్థం చేసుకోవడంలో నేను ఎలా సహాయపడగలను?",
    },
    "mr": {
        "disclaimer": "हे केवळ एक सूचक स्क्रीनिंग सहाय्य आहे, निदान नाही. डॉक्टरांचे परीक्षण अनिवार्य आहे.",
        "next_step": "कृपया पुढील तपासणीसाठी काउंटर २ वर जा.",
        "metaphor": "कोरोनरी रक्तवाहिन्यांना हृदयाच्या स्नायूंच्या सिंचन नलिका समजा. सुरळीत रक्तप्रवाह हृदयाचे आरोग्य उत्तम ठेवतो.",
        "greeting": "नमस्कार! मी तुमचा मेडीकिऑस्क सहाय्यक आहे. आपल्या तपासणीचे निष्कर्ष समजून घेण्यासाठी मी काय मदत करू?",
    },
    "gu": {
        "disclaimer": "આ માત્ર એક માર્ગદર્શક સ્ક્રીનીંગ સહાય છે, નિદાન નથી. ડૉક્ટરની સમીક્ષા ફરજિયાત છે.",
        "next_step": "કૃપા કરીને તપાસ માટે કાઉન્ટર ૨ પર જાઓ.",
        "metaphor": "કોરોનરી ધમનીઓને હૃદયની સિંચાઈ પાઇપલાઇન તરીકે સમજો. યોગ્ય રક્તપ્રવાહ હૃદયને સ્વસ્થ રાખે છે.",
        "greeting": "નમસ્તે! હું તમારો મેડીકિયોસ્ક સહાયક છું. તમારી આરોગ્ય તપાસ સમજવામાં હું તમને કેવી રીતે મદદ કરી શકું?",
    },
    "kn": {
        "disclaimer": "ಇದು ಕೇವಲ ಸೂಚಕ ಸ್ಕ್ರೀನಿಂಗ್ ನೆರವು ಮಾತ್ರ, ರೋಗನಿರ್ಣಯವಲ್ಲ. ವೈದ್ಯರ ಪರಿಶೀಲನೆ ಕಡ್ಡಾಯವಾಗಿದೆ.",
        "next_step": "ದಯವಿಟ್ಟು ಮುಂದಿನ ಪರಿಶೀಲನೆಗಾಗಿ ಕೌಂಟರ್ ೨ ಗೆ ತೆರಳಿ.",
        "metaphor": "ಕರೋನರಿ ರಕ್ತನಾಳಗಳನ್ನು ಹೃದಯ ಸ್ನಾಯುವಿನ ನೀರಾವರಿ ನಾಲೆಗಳಂತೆ ಭಾವಿಸಿ. ಸುಗಮ ರಕ್ತ ಪರಿಚಲನೆಯು ಹೃದಯವನ್ನು ಆರೋಗ್ಯವಾಗಿಡುತ್ತದೆ.",
        "greeting": "ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ ಮೆಡಿಕಿಯೋಸ್ಕ್ ಸಹಾಯಕ. ನಿಮ್ಮ ಸ್ಕ್ರೀನಿಂಗ್ ಅರ್ಥಮಾಡಿಕೊಳ್ಳಲು ನಾನು ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?",
    },
}


STEP_CHIPS: dict[str, list[str]] = {
    "language": ["How to select language", "Voice readout help", "Next step"],
    "registration": ["What is ABHA ID?", "PM-JAY Cashless Help", "Privacy & Safety"],
    "vitals": ["How to measure BP", "Why SpO2 matters", "Normal Vitals range"],
    "conversation": ["Chest discomfort", "Stomach pain", "How to use Body Map"],
    "documents": ["How to scan report", "Prescription tips", "Skip documents"],
    "services": ["Cardiologist", "General Medicine", "AYUSH Clinic"],
    "completed": ["Where to wait?", "Collect Token", "Call Nurse"],
    "general": ["Explain screening", "Next step", "Nurse help"],
}

STEP_GUIDANCE: dict[str, dict[str, dict[str, str]]] = {
    "language": {
        "en": {
            "goal": "Selecting patient interface and audio narration language.",
            "guidance": "Please touch your preferred language button on the screen. The kiosk will speak and display text in your chosen language.",
        },
        "hi": {
            "goal": "मरीज की भाषा और आवाज का चयन।",
            "guidance": "कृपया स्क्रीन पर अपनी पसंदीदा भाषा का बड़ा बटन चुनें। कियोस्क आपकी चुनी हुई भाषा में बोलेगा और स्क्रीन दिखाएगा।",
        },
    },
    "registration": {
        "en": {
            "goal": "Entering patient demographic identity and optional ABHA / PM-JAY card.",
            "guidance": "Please enter your Name, Age, and Phone Number. If you have an Ayushman Bharat (ABHA) or PM-JAY card, enter it to verify 100% free cashless OPD care.",
        },
        "hi": {
            "goal": "मरीज का नाम, उम्र, मोबाइल और आयुष्मान भारत कार्ड दर्ज करना।",
            "guidance": "कृपया अपना नाम, उम्र और मोबाइल नंबर दर्ज करें। यदि आपके पास आयुष्मान भारत (ABHA) या पीएम-जय कार्ड है, तो कैशलेस इलाज हेतु उसे सत्यापित करें।",
        },
    },
    "vitals": {
        "en": {
            "goal": "Measuring SpO2 oxygen saturation, blood pressure, pulse, and temperature.",
            "guidance": "Please sit comfortably and place your index finger inside the sensor clip. The kiosk will record your oxygen levels and blood pressure in 30 seconds.",
        },
        "hi": {
            "goal": "ऑक्सीजन (SpO2), ब्लड प्रेशर, नब्ज और तापमान की जांच।",
            "guidance": "आराम से बैठें और अपनी तर्जनी उंगली सेंसर क्लिप में रखें। 30 सेकंड में आपकी नब्ज, ऑक्सीजन और बीपी की सटीक जांच हो जाएगी।",
        },
    },
    "conversation": {
        "en": {
            "goal": "Recording chief complaint symptoms and touching affected anatomical organ on the 2D body map.",
            "guidance": "Touch the 2D anatomical body map where you feel pain or discomfort, or press the microphone button to speak your symptoms clearly.",
        },
        "hi": {
            "goal": "मुख्य लक्षणों को बताना और बॉडी मैप पर दर्द के हिस्से को छूना।",
            "guidance": "स्क्रीन पर बने 2D बॉडी मैप में उस हिस्से को छुएं जहां आपको दर्द या तकलीफ है, या माइक का बटन दबाकर अपनी समस्या बोलकर बताएं।",
        },
    },
    "documents": {
        "en": {
            "goal": "Scanning past medical records, doctor prescriptions, or diagnostic lab reports with camera.",
            "guidance": "Hold your previous doctor prescriptions or lab test reports flat in front of the kiosk scanner camera, or touch Skip if you do not have any today.",
        },
        "hi": {
            "goal": "पुरानी दवा का पर्चा या लैब रिपोर्ट कैमरे से स्कैन करना।",
            "guidance": "अपने पुराने डॉक्टर के पर्चे या खून की जांच की रिपोर्ट को कियोस्क स्कैनर कैमरे के सामने सीधा रखें, या यदि रिपोर्ट नहीं है तो 'छोड़ें' पर टैप करें।",
        },
    },
    "services": {
        "en": {
            "goal": "Reviewing triage recommendation and selecting attending clinical specialist or package.",
            "guidance": "Review the clinical department recommended for your symptoms, and touch 'Confirm Doctor' to secure your OPD consultation slot.",
        },
        "hi": {
            "goal": "अनुशंसित विशेषज्ञ डॉक्टर या अस्पताल पैकेज का चयन करना।",
            "guidance": "अपने लक्षणों के आधार पर अनुशंसित डॉक्टर की जांच करें और अपना परामर्श स्लॉट पक्का करने के लिए 'डॉक्टर का चयन करें' पर टैप करें।",
        },
    },
    "completed": {
        "en": {
            "goal": "Intake completed and queue token issued.",
            "guidance": "Your clinical intake is complete! Your token number is on the screen. Please proceed to the waiting area; the doctor has received your summary.",
        },
        "hi": {
            "goal": "पंजीकरण पूरा और टोकन जारी।",
            "guidance": "आपकी प्राथमिक जांच पूरी हो गई है! आपका टोकन नंबर स्क्रीन पर है। कृपया प्रतीक्षालय में बैठें, डॉक्टर को आपकी रिपोर्ट भेज दी गई है।",
        },
    },
    "general": {
        "en": {
            "goal": "General patient intake assistance.",
            "guidance": "I am here to guide you through your hospital intake. Tell me how you are feeling or ask any question about the screening process.",
        },
        "hi": {
            "goal": "सामान्य कियोस्क सहायता।",
            "guidance": "मैं कियोस्क पर आपकी सहायता के लिए उपस्थित हूँ। आप अपनी तकलीफ के बारे में बता सकते हैं या जांच प्रक्रिया के बारे में कोई भी सवाल पूछ सकते हैं।",
        },
    },
}


# ──────────────────────────────────────────────────────────────────────────────
# Comprehensive Platform Knowledge & Instant Fast-Path Cache
# ──────────────────────────────────────────────────────────────────────────────

PLATFORM_ECOSYSTEM_KNOWLEDGE = """
You are AyushSathi, the primary clinical & healthcare AI navigator for the entire MediKiosk 2.0 and MediVoyage ecosystem.
You have comprehensive knowledge of the entire website and medical platform:

1. MEDIKIOSK 6-STEP INTAKE CORRIDOR:
- Step 1 (Language): 8-13 scheduled Indian languages with full voice narration & live speech-to-text.
- Step 2 (Demographics & Identity): Seamless ABHA (Ayushman Bharat Health Account) verification, PM-JAY cashless card scanning, or quick walk-in guest mode (no Aadhaar or ABHA required for urgent triage).
- Step 3 (Non-invasive Vitals): Auto-sensing SpO2 finger clip (95-100% normal), Blood Pressure cuff (<120/80 normal, >140/90 high, >160/100 triggers clinical priority veto), Pulse (60-100 bpm), Temperature, and optional Blood Glucose.
- Step 4 (2D/3D Body Map Symptoms): Interactive anatomical avatar (male/female contours) where patients touch pain points (Head, Chest, Abdomen, Pelvis, Limbs) or speak symptoms aloud.
- Step 5 (Multi-Disease AI Screening):
  * CardioVision: 3D interactive heart model highlighting coronary arteries (LAD - Left Anterior Descending, LCX - Left Circumflex, RCA - Right Coronary Artery) for CAD ischemic risk.
  * Renal / CKD: Glomerular filtration assessment and early nephropathy detection.
  * Diabetic Retinopathy: Retinal fundus micro-aneurysm and exudate screening.
  * Stroke / Cerebrovascular: Perfusion risk based on carotid symptoms and vascular history.
  * Anemia: Erythropoiesis screening via conjunctival pallor and reported fatigue.
- Step 6 (Triage Token & Clinician Queue): Patient receives an encrypted token number and is routed to the waiting room while their structured, zero-PHI summary is instantly transmitted to the Clinician Queue.

2. MEDIVOYAGE NATIONAL & GLOBAL CARE PLATFORMS:
- Domestic Hub Explorer: 14 quaternary medical centers across India (Delhi-NCR, Mumbai, Kolkata, Chennai, Hyderabad, Bengaluru, Ahmedabad, Pune, Kochi, Chandigarh, Lucknow, Coimbatore, Vellore, Jaipur).
- PM-JAY Portability: 100% cashless treatment across state borders with dedicated regional language desks (Bengali, Hindi, Telugu, Odia, etc.) and train/flight medical escort coordination.
- Inbound Medical Tourism: International corridor offering world-class surgeries in India at up to 80% lower cost than USA/UK/Gulf (e.g. CABG Bypass $4,500 vs $125k; Robotic Total Knee $4,200 vs $48k; Liver Transplant $28k vs $330k; IVF Cycle $3,200 vs $22k). Includes 48-72h e-Medical Visa facilitation, Zero-PHI escrow payment vault, and 24/7 airport arrival concierge.
- Outbound Rare Care: Cross-border access for advanced therapies unavailable locally: Proton Beam Therapy (Apollo Proton Chennai & Heidelberg) and CAR-T Cell Therapy (NexCAR19 ACTREC Tata Memorial Mumbai & Novartis Basel).

3. GENERAL MEDICAL INFORMATION & PATIENT GUIDANCE:
- You are authorized and encouraged to answer ANY general health or medical questions patients ask (e.g., diet, hydration, hypertension, diabetes lifestyle, chest discomfort symptoms, medication timing basics, post-surgical recovery guidelines, travel clearance after procedures).
- Empathy & Clarity: Speak with warmth, clarity, and respect. Use simple metaphors (e.g., coronary vessels as irrigation pipes).
- MANDATORY SAFETY REQUIREMENT: Screening is not diagnosis. You MUST ALWAYS conclude with an empathetic recommendation to consult the attending doctor or triage nurse for formal medical diagnosis and personalized treatment.
- EMERGENCY VETO: If a patient mentions acute red-flag symptoms (severe crushing chest pain radiating to left arm/jaw, acute shortness of breath, sudden weakness/speech difficulty, or systolic BP >= 180), urge them immediately to alert the on-site nurse or proceed to the Emergency Room without delay!
"""

# Instant fast-path responses (<2ms) for recurring user inquiries across languages
FAST_PATH_QUERIES: dict[str, dict[str, str]] = {
    "cardiovision": {
        "en": "CardioVision is our non-invasive 3D AI screening tool. It analyzes clinical factors to assess coronary artery health (LAD, LCX, RCA vessels) and displays an interactive 3D heart. Please consult your doctor for formal evaluation.",
        "hi": "कार्डियोविजन हमारा 3D एआई स्क्रीनिंग टूल है। यह कोरोनरी धमनियों (LAD, LCX, RCA) के स्वास्थ्य का मूल्यांकन करता है और 3D मॉडल दिखाता है। कृपया औपचारिक जांच के लिए डॉक्टर से परामर्श करें।",
        "bn": "কার্ডিওভিশন হলো আমাদের 3D এআই স্ক্রিনিং প্রযুক্তি। এটি করোনারি ধমনীগুলির (LAD, LCX, RCA) স্বাস্থ্য বিশ্লেষণ করে 3D হার্ট মডেল প্রদর্শন করে। বিস্তারিত জানতে ডাক্তারের পরামর্শ নিন।",
    },
    "kiosk": {
        "en": "To use this kiosk: 1. Touch your language, 2. Enter your details or scan your ABHA/PM-JAY card, 3. Measure vitals, 4. Mark symptoms on the Body Map, and 5. Collect your token for the doctor.",
        "hi": "कियोस्क का उपयोग करने के 5 आसान चरण: 1. अपनी भाषा चुनें, 2. नाम या आभा/आयुष्मान कार्ड दर्ज करें, 3. वाइटल्स जांचें, 4. बॉडी मैप पर दर्द बताएं, और 5. डॉक्टर टोकन प्राप्त करें।",
        "bn": "কিয়স্ক ব্যবহারের সহজ ধাপ: 1. ভাষা নির্বাচন করুন, 2. নাম বা আয়ুষ্মান কার্ড দিন, 3. ভাইটাল মাপুন, 4. বডি ম্যাপে লক্ষণ চিহ্নিত করুন, এবং 5. ডাক্তারের টোকেন নিন।",
    },
    "domestic": {
        "en": "MediVoyage connects 14 premier medical hubs across India (Delhi-NCR, Mumbai, Hyderabad, Kolkata, Chennai, Bengaluru, etc.) with PM-JAY portability, hospital listings, and regional language assistance desks.",
        "hi": "मेडीवॉयज भारत के 14 प्रमुख चिकित्सा केंद्रों (दिल्ली-एनसीआर, मुंबई, हैदराबाद, कोलकाता, चेन्नई, बेंगलुरु आदि) को पीएम-जय पोर्टेबिलिटी और भाषा सहायता के साथ जोड़ता है।",
        "bn": "মেডিভয়েজ ভারতের ১৪টি প্রধান চিকিৎসা হাবকে (দিল্লি, মুম্বাই, হায়দ্রাবাদ, কলকাতা, চেন্নাই ইত্যাদি) পিএম-জেওয়াই ক্যাশলেস সুবিধা ও ভাষার সহায়তায় সংযুক্ত করে।",
    },
    "inbound": {
        "en": "MediVoyage Inbound offers international patients world-class surgical procedures in India at up to 80% lower cost (CABG $4,500, Robotic Knee $4,200), with 48-72h e-Medical Visa support and Zero-PHI escrow protection.",
        "hi": "मेडीवॉयज इनबाउंड अंतरराष्ट्रीय मरीजों को 80% तक कम लागत पर विश्वस्तरीय सर्जरी, 48-72 घंटे में मेडिकल वीजा और सुरक्षित एस्क्रो भुगतान सुरक्षा प्रदान करता है।",
        "bn": "মেডিভয়েজ ইনবাউন্ড আন্তর্জাতিক রোগীদের ভারতে ৮০% পর্যন্ত সাশ্রয়ী খরচে সার্জারি, ৪৮-৭২ ঘণ্টায় মেডিকেল ভিসা এবং সুরক্ষিত পেমেন্ট এসক্রো সুবিধা দেয়।",
    },
    "abha": {
        "en": "ABHA (Ayushman Bharat Health Account) is a 14-digit digital health ID that stores your medical records securely. If you don't have one, you can proceed as a walk-in guest without delay.",
        "hi": "आभा (ABHA) 14 अंकों की डिजिटल स्वास्थ्य आईडी है। यदि आपके पास यह नहीं है, तो आप बिना किसी रुकावट के वॉक-इन अतिथि के रूप में सीधे आगे बढ़ सकते हैं।",
        "bn": "আভা (ABHA) হলো ১৪ সংখ্যার ডিজিটাল স্বাস্থ্য আইডি। আপনার কাছে এটি না থাকলেও আপনি সরাসরি ওয়াক-ইন পেশেন্ট হিসেবে সেবা নিতে পারবেন।",
    },
    "bp": {
        "en": "Normal blood pressure is below 120/80 mmHg. A reading above 140/90 indicates elevated pressure, and over 160/100 triggers clinical priority triage. Please rest quietly and have your doctor verify your reading.",
        "hi": "सामान्य रक्तचाप 120/80 mmHg से कम होता है। 140/90 से अधिक उच्च रक्तचाप का संकेत है। कृपया शांत बैठकर आराम करें और डॉक्टर से जांच कराएं।",
        "bn": "স্বাভাবিক রক্তচাপ ১২০/৮০ mmHg এর নিচে। ১৪০/৯০ এর বেশি হলে তা উচ্চ রক্তচাপের ইঙ্গিত দেয়। দয়া করে ডাক্তারের সাথে পরামর্শ করুন।",
    },
}


class AssistantService(AssistantPort):
    """Orchestrates bounded intake dialogues and visual explanations."""

    def __init__(
        self,
        llm: LLMPort,
        audit_repo: AuditRepository,
        cache: CachePort,
        is_offline_mode: bool = False,
    ) -> None:
        self._llm = llm
        self._audit_repo = audit_repo
        self._cache = cache
        self._is_offline = is_offline_mode

    def get_deterministic_fallback_explanation(
        self, result: CardiovascularScreeningResult, language: str
    ) -> TypedExplanation:
        """Produce a guaranteed, offline-safe explanation without LLM invocation."""
        prob = result.cad.prob
        if prob >= 0.70:
            risk_band = RiskBand.CRITICAL_REVIEW
        elif prob >= 0.50:
            risk_band = RiskBand.REVIEW
        elif prob >= 0.25:
            risk_band = RiskBand.MODERATE
        else:
            risk_band = RiskBand.STANDARD

        highlights: list[str] = [
            vessel for vessel, data in result.vessels.items() if data.prob >= 0.50
        ]
        if not highlights and prob >= 0.50:
            top_vessel = max(result.vessels.items(), key=lambda x: x[1].prob)[0]
            highlights = [top_vessel]

        cad_items = result.explanations.get("CAD", [])
        factors: list[ExplanationFactor] = []
        for item in cad_items[:5]:
            direction: Literal["higher_signal", "lower_signal", "neutral"] = (
                "higher_signal"
                if item.shap > 0.05
                else "lower_signal"
                if item.shap < -0.05
                else "neutral"
            )
            factors.append(
                ExplanationFactor(
                    feature=item.feature,
                    value=item.value,
                    direction=direction,
                    importance_score=round(abs(item.shap), 4),
                    display_name=item.feature,
                )
            )

        locale_dict = LOCALIZED_FALLBACKS.get(language, LOCALIZED_FALLBACKS["en"])

        return TypedExplanation(
            scene_id="cardio.coronary-vessels",
            mode="illustrative-screening",
            model_id="cardiovision",
            model_version=str(result.meta.get("model_version", "cardiovision-assets-v1")),
            risk_band=risk_band,
            explanation_factors=factors,
            highlight_targets=highlights,
            patient_message_key="cardio.review_required",
            fallback_summary=locale_dict["metaphor"],
            requires_clinician_review=True,
            disclaimer=locale_dict["disclaimer"],
            provenance={"screening": "model", "vitals": "device", "history": "patient"},
            next_safe_action=locale_dict["next_step"],
        )

    async def generate_explanation(
        self, request: ExplanationGenerationRequest
    ) -> ExplanationGenerationResponse:
        """Produce localized narrative using LLM or deterministic fallback."""
        explanation = self.get_deterministic_fallback_explanation(
            request.screening_result, request.language
        )

        if self._is_offline:
            return ExplanationGenerationResponse(
                explanation=explanation,
                localized_narrative=explanation.fallback_summary,
                audio_script=explanation.fallback_summary,
                disclaimer=explanation.disclaimer,
            )

        prompt = (
            f"Audience: {request.audience.value}\n"
            f"Language: {request.language}\n"
            f"Risk Band: {explanation.risk_band.value}\n"
            f"Highlighted Vessels: {', '.join(explanation.highlight_targets)}\n"
            f"Top Factors: {', '.join(f.feature for f in explanation.explanation_factors)}\n"
            "Task: Provide a calm, empathetic 2-sentence explanation of why clinician review is needed. "
            "Use the metaphor of clear irrigation canals. DO NOT diagnose or mention medications."
        )
        system = (
            "You are a clinical education assistant. Strictly follow safety boundaries: "
            "Never diagnose or prescribe. Retain clinician review."
        )

        try:
            narrative = await self._llm.generate(prompt, system, temperature=0.2)
            narrative = narrative.strip()
            if not narrative:
                narrative = explanation.fallback_summary
        except (LLMError, LLMParseError, Exception) as exc:
            log.warning(
                "assistant_llm_failed_falling_back_to_deterministic",
                exc_type=type(exc).__name__,
            )
            narrative = explanation.fallback_summary

        return ExplanationGenerationResponse(
            explanation=explanation,
            localized_narrative=narrative,
            audio_script=narrative,
            disclaimer=explanation.disclaimer,
        )

    def _build_offline_chat_response(
        self,
        request: AssistantChatRequest,
        locale_dict: dict[str, str],
        step_guidance: dict[str, str],
        step_chips: list[str],
    ) -> AssistantChatResponse:
        """Build deterministic, intent-aware offline fallback response."""
        msg_lower = request.message.lower().strip()
        chips = list(step_chips)
        # 1. Greetings: "hi", "hello", "namaste", etc.
        if re.search(r"^(hi|hello|hey|namaste|नमस्ते|নমস্কার|வணக்கம்|నమస్కారం|नमस्कार|hola)\b", msg_lower):
            fallback_text = locale_dict.get(
                "greeting",
                "Hello! I am your MediKiosk & MediVoyage assistant. How can I help you understand your screening?",
            )
            chips = [
                "Explain screening",
                "Review Vitals",
                "View 3D Heart",
                "14 Domestic Hubs",
            ]
        # 2. Coronary vessels / arteries / heart specifics
        elif re.search(r"lad|lcx|rca|vessel|artery|coronary|धमनी|सिंचाई|नली", msg_lower):
            fallback_text = locale_dict["metaphor"]
            chips = ["View 3D Heart", "Review Vitals", "Nurse Help"]
        # 3. Vitals & Blood Pressure
        elif re.search(r"vital|\bbp\b|pressure|रक्तचाप|वाइटल्स|oxygen|spo2|pulse", msg_lower):
            fallback_text = (
                "Please sit comfortably and place your index finger inside the sensor clip. The kiosk will record your oxygen levels and blood pressure in 30 seconds."
                if request.language != "hi"
                else "आराम से बैठें और अपनी तर्जनी उंगली सेंसर क्लिप में रखें। 30 सेकंड में आपकी नब्ज, ऑक्सीजन और रक्तचाप (बीपी) की सटीक जांच हो जाएगी।"
            )
            chips = ["Review Vitals", "View 3D Heart", "Nurse Help"]
        # 4. Nurse & Counter referral
        elif re.search(r"counter|nurse|triage|काउंसिल|नर्स|कौंटर", msg_lower):
            fallback_text = locale_dict["next_step"]
            chips = ["Nurse Help", "Next Step", "Review Vitals"]
        # 5. Domestic Hubs, Hospitals, Corridors
        elif any(
            k in msg_lower
            for k in ["hub", "domestic", "corridor", "hospital", "हब", "घरेलू", "अस्पताल"]
        ):
            fallback_text = (
                "MediVoyage connects you to 14 accredited tertiary surgical hubs across India (Hyderabad, Vellore, Chennai, Bengaluru, Delhi, Mumbai). PM-JAY portability and dedicated linguistic desks are available."
                if request.language != "hi"
                else "मेडीवॉयज आपको भारत के 14 शीर्ष तृतीयक सर्जिकल हब (हैदराबाद, वेल्लोर, चेन्नई, बेंगलुरु, दिल्ली, मुंबई) से जोड़ता है। पीएम-जय कैशलेस पोर्टेबिलिटी और बहुभाषी सहायता उपलब्ध है।"
            )
            chips = ["14 Domestic Hubs", "Review Vitals", "Nurse Help"]
        # 6. Kiosk Walkthrough / How to use
        elif any(k in msg_lower for k in ["kiosk", "कियोस्क", "how to use", "उपयोग", "चरण"]):
            fallback_text = (
                "MediKiosk simplifies your clinical intake in 6 easy steps: 1. Language, 2. ABHA/PM-JAY, 3. Vitals Capture, 4. Body Map Symptoms, 5. Prescription Scanner, 6. Token Generation."
                if request.language != "hi"
                else "मेडीकियोस्क आपकी स्वास्थ्य जांच को 6 आसान चरणों में पूरा करता है: 1. भाषा, 2. आभा/आयुष्मान कार्ड, 3. वाइटल्स माप, 4. बॉडी मैप पर लक्षण, 5. पर्ची स्कैनर, 6. डॉक्टर टोकन।"
            )
            chips = ["How to Use Kiosk", "Review Vitals", "View 3D Heart"]
        elif request.active_explanation:
            fallback_text = locale_dict["metaphor"]
        else:
            fallback_text = step_guidance["guidance"]

        return AssistantChatResponse(
            reply=fallback_text,
            language=request.language,
            audio_text=fallback_text,
            suggested_chips=chips,
            recommended_scene_id=request.context_scene_id or "cardio.coronary-vessels",
            highlight_targets=(
                request.active_explanation.highlight_targets if request.active_explanation else []
            ),
            requires_review=True,
            is_offline_fallback=True,
            disclaimer=locale_dict["disclaimer"],
        )

    @staticmethod
    def _match_fast_path_key(msg_lower: str) -> str | None:
        """Return a fast-path key only for informational queries without acute symptom flags."""
        if re.search(
            r"chest pain|shortness of breath|breathless|stroke|unconscious|bleeding|emergency|दर्द|सीने|सांस",
            msg_lower,
        ):
            return None
        if "cardiovision" in msg_lower or "कार्डियोविजन" in msg_lower:
            return "cardiovision"
        if any(k in msg_lower for k in ["kiosk", "कियोस्क", "how to use", "उपयोग", "কিওস্ক"]):
            return "kiosk"
        if any(k in msg_lower for k in ["domestic", "hub", "हब", "घरेलू", "হাসপাতাল"]):
            return "domestic"
        if any(k in msg_lower for k in ["inbound", "tourism", "विदेश", "international", "पर्यटन"]):
            return "inbound"
        if any(k in msg_lower for k in ["abha", "आभा", "ayushman", "आयुष्मान", "আভা"]):
            return "abha"
        if re.search(r"\bbp\b|blood pressure|रक्तचाप|বিপি", msg_lower):
            return "bp"
        return None

    async def chat(self, request: AssistantChatRequest) -> AssistantChatResponse:
        """Handle dialogue turns with proactive kiosk walkthrough assistance and safety validation."""
        locale_dict = LOCALIZED_FALLBACKS.get(request.language, LOCALIZED_FALLBACKS["en"])
        current_step = (getattr(request, "current_step", None) or "general").lower()
        step_dict = STEP_GUIDANCE.get(current_step, STEP_GUIDANCE["general"])
        step_guidance = step_dict.get(
            request.language, step_dict.get("en", STEP_GUIDANCE["general"]["en"])
        )
        step_chips = STEP_CHIPS.get(current_step, STEP_CHIPS["general"])

        if self._is_offline:
            return self._build_offline_chat_response(
                request, locale_dict, step_guidance, step_chips
            )

        # ── Fast-path query resolution (<2ms) for recurring inquiries ──────
        msg_lower = request.message.lower().strip()
        fast_key = self._match_fast_path_key(msg_lower)
        if fast_key and fast_key in FAST_PATH_QUERIES:
            fast_text = FAST_PATH_QUERIES[fast_key].get(
                request.language, FAST_PATH_QUERIES[fast_key]["en"]
            )
            return AssistantChatResponse(
                reply=fast_text,
                language=request.language,
                audio_text=fast_text,
                suggested_chips=step_chips,
                recommended_scene_id=request.context_scene_id or "cardio.coronary-vessels",
                highlight_targets=(
                    request.active_explanation.highlight_targets
                    if request.active_explanation
                    else []
                ),
                requires_review=True,
                is_offline_fallback=False,
                disclaimer=locale_dict["disclaimer"],
            )

        step_instruction = (
            f"\nCurrent Context / Kiosk Step: {current_step.upper()}\n"
            f"Step Objective: {step_guidance['goal']}\n"
        )

        prompt = (
            f"You are AyushSathi, the primary clinical & healthcare AI navigator for MediKiosk 2.0 and MediVoyage.\n"
            f"Language: {request.language}\n"
            f"Audience: {request.audience.value}\n"
            f"{step_instruction}\n"
            f"Ecosystem Knowledge:\n{PLATFORM_ECOSYSTEM_KNOWLEDGE}\n\n"
            f"Patient / Visitor Query: {request.message}\n\n"
            "Task:\n"
            "1. Answer any question about MediKiosk (6 intake steps, vitals, 2D/3D body map, CardioVision 3D heart, multi-disease screening, ABHA/PM-JAY) or MediVoyage (14 domestic hubs, PM-JAY portability, inbound surgeries at 80% lower cost, outbound Proton Beam & CAR-T).\n"
            "2. For general medical/health questions (symptoms, healthy habits, diet, blood pressure, diabetes, recovery), provide comforting, accurate educational guidance.\n"
            "3. Safety Boundary: Do NOT diagnose or prescribe medications. Always conclude with an empathetic recommendation to consult the attending doctor or triage nurse.\n"
            "4. Acute Emergency: If acute chest pain, breathlessness, or stroke symptoms are mentioned, urge immediate emergency nurse intervention.\n"
            f"5. Answer naturally in {request.language} in 2 to 4 clear, supportive sentences."
        )
        system = (
            "You are AyushSathi, an empathetic, highly knowledgeable medical AI guide for the MediKiosk and MediVoyage platforms. "
            "Help patients clearly in their requested language. Never diagnose or prescribe; always advise consulting their attending doctor."
        )

        try:
            reply = await self._llm.generate(prompt, system, temperature=0.3)
            reply = reply.strip()
            if not reply:
                return self._build_offline_chat_response(
                    request, locale_dict, step_guidance, step_chips
                )
        except (LLMError, LLMParseError, Exception) as exc:
            log.warning("assistant_chat_llm_failed", exc_type=type(exc).__name__)
            return self._build_offline_chat_response(
                request, locale_dict, step_guidance, step_chips
            )

        return AssistantChatResponse(
            reply=reply,
            language=request.language,
            audio_text=reply,
            suggested_chips=step_chips,
            recommended_scene_id=request.context_scene_id or "cardio.coronary-vessels",
            highlight_targets=(
                request.active_explanation.highlight_targets if request.active_explanation else []
            ),
            requires_review=True,
            is_offline_fallback=False,
            disclaimer=locale_dict["disclaimer"],
        )
