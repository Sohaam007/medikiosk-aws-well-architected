"""Pure domain multilingual medication education library.

Maps generics, Indian commercial brands, and drug classes to plain-language,
culturally tailored explanations across 8 Scheduled Indian Languages:
en (English), hi (Hindi), bn (Bengali), ta (Tamil), te (Telugu),
mr (Marathi), gu (Gujarati), kn (Kannada).

INVARIANTS:
- Pure functions and immutable value objects only.
- Zero I/O, zero network, zero framework imports, zero wall-clock reads.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

from medikiosk.domain.pharma_safety import (
    ACE_INHIBITORS_AND_ARBS,
    ANTICOAGULANTS,
    BETA_BLOCKERS,
    K_SPARING_DIURETICS,
    NITRATES,
    NSAIDS,
    PDE5_INHIBITORS,
    PENICILLIN_CROSS_REACTIVE,
    SULFA_CROSS_REACTIVE,
)


@dataclass(frozen=True)
class DrugEducationRecord:
    """Localized, lay-language clinical education profile for a medication class."""

    drug_class: str
    generic_name: str
    brand_examples: tuple[str, ...]
    language: str
    purpose: str
    how_to_take: str
    precautions: str
    critical_warnings: str
    emergency_signs: str


CLASS_BRAND_MAP: dict[str, tuple[str, ...]] = {
    "NSAID": (
        "Combiflam",
        "Voveran",
        "Brufen",
        "Aspirin",
        "Ibuprofen",
        "Diclofenac",
        "Naproxen",
    ),
    "Anticoagulant": (
        "Eliquis",
        "Xarelto",
        "Clexane",
        "Acitrom",
        "Warfarin",
        "Apixaban",
        "Rivaroxaban",
    ),
    "Nitrate": (
        "Sorbitrate",
        "Nitrocontin",
        "Nitrolingual",
        "Isordil",
        "Nitroglycerin",
        "Mononitrate",
    ),
    "Beta-Blocker": (
        "Betaloc",
        "Concor",
        "Cardivas",
        "Metoprolol",
        "Atenolol",
        "Carvedilol",
    ),
    "ACEi_ARB": (
        "Telma",
        "Cardace",
        "Candelong",
        "Ramipril",
        "Telmisartan",
        "Losartan",
    ),
    "PDE5_Inhibitor": (
        "Viagra",
        "Cialis",
        "Assurans",
        "Penegra",
        "Sildenafil",
        "Tadalafil",
    ),
    "Antibiotic": (
        "Augmentin",
        "Moxikind",
        "Bactrim",
        "Amoxiclav",
        "Septran",
        "Amoxicillin",
    ),
}

# 8-Language Education Lexicon
EDUCATION_LEXICON: dict[str, dict[str, dict[str, str]]] = {
    "NSAID": {
        "en": {
            "purpose": "Reduces joint pain, inflammation, and mild fever.",
            "how_to_take": "Always take after a full meal with a full glass of water. Never take on an empty stomach.",
            "precautions": "Avoid combining with other pain relievers. Stay well hydrated.",
            "critical_warnings": "Do NOT take with blood thinners or during suspected dengue fever due to severe bleeding risk.",
            "emergency_signs": "Black or tarry stools, vomiting blood, or sudden severe stomach pain.",
        },
        "hi": {
            "purpose": "जोड़ों के दर्द, सूजन और हल्के बुखार को कम करता है।",
            "how_to_take": "हमेशा भोजन के बाद एक गिलास पानी के साथ लें। खाली पेट कभी न लें।",
            "precautions": "अन्य दर्द निवारक दवाओं के साथ न लें। पर्याप्त पानी पिएं।",
            "critical_warnings": "खून पतला करने वाली दवाओं के साथ या डेंगू के बुखार में कतई न लें, इससे अत्यधिक रक्तस्राव का खतरा होता है।",
            "emergency_signs": "काला मल, खून की उल्टी या पेट में अचानक असहनीय दर्द होने पर तुरंत डॉक्टर से मिलें।",
        },
        "bn": {
            "purpose": "গাঁটের ব্যথা, ফোলাভাব এবং হালকা জ্বর উপশম করে।",
            "how_to_take": "সর্বদা খাবারের পর এক গ্লাস জল দিয়ে খাবেন। খালি পেটে কখনোই খাবেন না।",
            "precautions": "অন্য ব্যথানাশক ওষুধের সাথে খাবেন না। পর্যাপ্ত জল পান করুন।",
            "critical_warnings": "রক্ত পাতলা করার ওষুধের সাথে বা ডেঙ্গু জ্বরে এটি সেবন করবেন না, এতে রক্তপাতের ঝুঁকি বাড়ে।",
            "emergency_signs": "কালো মল, রক্তবমি বা পেটে তীব্র ব্যথা হলে অবিলম্বে হাসপাতালে যান।",
        },
        "ta": {
            "purpose": "மூட்டு வலி, வீக்கம் மற்றும் லேசான காய்ச்சலைக் குறைக்கிறது.",
            "how_to_take": "எப்போதும் உணவுக்குப் பிறகு ஒரு டம்ளர் தண்ணீருடன் உட்கொள்ளவும். வெறும் வயிற்றில் சாப்பிட வேண்டாம்.",
            "precautions": "பிற வலி நிவாரணிகளுடன் சேர்த்து சாப்பிட வேண்டாம். போதுமான தண்ணீர் குடிக்கவும்.",
            "critical_warnings": "இரத்தம் மெலிதாக்கும் மருந்துகளுடனோ அல்லது டெங்கு காய்ச்சலின் போதோ உட்கொள்ளக் கூடாது.",
            "emergency_signs": "கருப்பு மலம், இரத்த வாந்தி அல்லது திடீர் கடுமையான வயிற்று வலி ஏற்பட்டால் உடனே மருத்துவரை அணுகவும்.",
        },
        "te": {
            "purpose": "కీళ్ల నొప్పులు, వాపు మరియు తేలికపాటి జ్వరాన్ని తగ్గిస్తుంది.",
            "how_to_take": "ఎల్లప్పుడూ భోజనం చేసిన తర్వాత ఒక గ్లాసు నీటితో తీసుకోవాలి. పరగడుపున ఎప్పుడూ వేసుకోకూడదు.",
            "precautions": "ఇతర నొప్పి నివారణ మందులతో కలపవద్దు. తగినంత నీరు త్రాగాలి.",
            "critical_warnings": "రక్తం పలుచబడే మందులతో లేదా డెంగ్యూ జ్వరంలో తీసుకోకూడదు, ఇది తీవ్ర రక్తస్రావానికి దారితీస్తుంది.",
            "emergency_signs": "నల్లటి మల విసర్జన, రక్తపు వాంతులు లేదా తీవ్రమైన కడుపు నొప్పి వస్తే వెంటనే ఆసుపత్రికి వెళ్ళండి.",
        },
        "mr": {
            "purpose": "सांधेदुखी, सूज आणि सौम्य ताप कमी करते.",
            "how_to_take": "नेहमी जेवणानंतर एका ग्लास पाण्यासोबत घ्या. रिकाम्या पोटी कधीही घेऊ नका.",
            "precautions": "इतर वेदनाशामक गोळ्यांसोबत घेऊ नका. भरपूर पाणी प्या.",
            "critical_warnings": "रक्त पातळ करणाऱ्या औषधांसोबत किंवा डेंग्यू ताप असताना घेऊ नका, यामुळे रक्तस्रावाचा धोका वाढतो.",
            "emergency_signs": "काळी विष्ठा, रक्ताची उलटी किंवा अचानक तीव्र पोटदुखी झाल्यास तात्काळ डॉक्टरांना भेटा.",
        },
        "gu": {
            "purpose": "સાંધાનો દુખાવો, સોજો અને હળવો તાવ ઘટાડે છે.",
            "how_to_take": "હંમેશાં જમ્યા પછી એક ગ્લાસ પાણી સાથે લો. ખાલી પેટે ક્યારેય ન લેશો.",
            "precautions": "અન્ય દર્દનિવારક દવાઓ સાથે ન લેશો. પૂરતું પાણી પીવો.",
            "critical_warnings": "લોહી પાતળું કરવાની દવાઓ સાથે અથવા ડેન્ગ્યુમાં ક્યારેય ન લો, તેનાથી રક્તસ્ત્રાવનું જોખમ રહે છે.",
            "emergency_signs": "કાળો મળ, લોહીની ઉલટી અથવા અસહ્ય પેટનો દુખાવો થાય તો તરત જ ડૉક્ટર પાસે જાઓ.",
        },
        "kn": {
            "purpose": "ಕೀಲು ನೋವು, ಊತ ಮತ್ತು ಸೌಮ್ಯ ಜ್ವರವನ್ನು ಕಡಿಮೆ ಮಾಡುತ್ತದೆ.",
            "how_to_take": "ಯಾವಾಗಲೂ ಊಟದ ನಂತರ ಒಂದು ಲೋಟ ನೀರಿನೊಂದಿಗೆ ತೆಗೆದುಕೊಳ್ಳಿ. ಖಾಲಿ ಹೊಟ್ಟೆಯಲ್ಲಿ ಎಂದಿಗೂ ತೆಗೆದುಕೊಳ್ಳಬೇಡಿ.",
            "precautions": "ಇತರ ನೋವು ನಿವಾರಕಗಳೊಂದಿಗೆ ಸಂಯೋಜಿಸಬೇಡಿ. ಸಾಕಷ್ಟು ನೀರು ಕುಡಿಯಿರಿ.",
            "critical_warnings": "ರಕ್ತ ತೆಳುವಾಗಿಸುವ ಔಷಧಿಗಳೊಂದಿಗೆ ಅಥವಾ ಡೆಂಗ್ಯೂ ಜ್ವರದಲ್ಲಿ ಇದನ್ನು ತೆಗೆದುಕೊಳ್ಳಬೇಡಿ, ಇದು ರಕ್ತಸ್ರಾವಕ್ಕೆ ಕಾರಣವಾಗಬಹುದು.",
            "emergency_signs": "ಕಪ್ಪು ಮಲ, ರಕ್ತದ ವಾಂತಿ ಅಥವಾ ಹಠಾತ್ ತೀವ್ರ ಹೊಟ್ಟೆ ನೋವು ಕಾಣಿಸಿಕೊಂಡರೆ ತಕ್ಷಣ ವೈದ್ಯರನ್ನು ಭೇಟಿ ಮಾಡಿ.",
        },
    },
    "Anticoagulant": {
        "en": {
            "purpose": "Prevents harmful blood clots from forming in heart vessels and veins.",
            "how_to_take": "Take at the exact same time every day as instructed by your cardiologist.",
            "precautions": "Use a soft toothbrush and electric razor to prevent accidental bleeding cuts.",
            "critical_warnings": "Do NOT take OTC pain relievers (aspirin, brufen) without doctor approval.",
            "emergency_signs": "Unusual bruising, bleeding gums that won't stop, or persistent nosebleeds.",
        },
        "hi": {
            "purpose": "हृदय की नलिकाओं और नसों में हानिकारक खून के थक्के बनने से रोकता है।",
            "how_to_take": "हृदय रोग विशेषज्ञ द्वारा बताए अनुसार प्रतिदिन एक ही निश्चित समय पर लें।",
            "precautions": "कटने और खून बहने से बचने के लिए मुलायम टूथब्रश का प्रयोग करें।",
            "critical_warnings": "डॉक्टर की अनुमति के बिना कोई भी दर्द निवारक गोली (जैसे कॉम्बिफ्लाम, ब्रूफेन) न लें।",
            "emergency_signs": "असामान्य नीले निशान, मसूड़ों से लगातार खून आना या पेशाब में खून दिखना।",
        },
        "bn": {
            "purpose": "রক্তনালীতে ক্ষতিকারক রক্ত জমাট বাঁধা প্রতিরোধ করে।",
            "how_to_take": "প্রতিদিন ডাক্তারের নির্দেশ মতো ঠিক একই সময়ে সেবন করুন।",
            "precautions": "কাটা-ছেঁড়া এড়াতে নরম টুথব্রাশ ব্যবহার করুন।",
            "critical_warnings": "ডাক্তারের পরামর্শ ছাড়া কোনো ব্যথানাশক ওষুধ খাবেন না।",
            "emergency_signs": "শরীরে অস্বাভাবিক কালশিটে দাগ বা মাড়ি থেকে অবিরাম রক্তপাত হলে অবিলম্বে ডাক্তার দেখান।",
        },
        "ta": {
            "purpose": "இரத்தக் குழாய்களில் ஆபத்தான இரத்தம் உறைவதைத் தடுக்கிறது.",
            "how_to_take": "மருத்துவர் கூறியபடி தினமும் குறிப்பிட்ட நேரத்தில் தவறாமல் உட்கொள்ளவும்.",
            "precautions": "இரத்தக் கசிவைத் தவிர்க்க மென்மையான பல்துலக்கியைப் பயன்படுத்தவும்.",
            "critical_warnings": "மருத்துவரின் ஆலோசனையின்றி வலி நிவாரணி மாத்திரைகளை உட்கொள்ளக் கூடாது.",
            "emergency_signs": "அசாதாரண கன்றிப்போதல் அல்லது ஈறுகளில் தொடர்ந்து இரத்தம் வடிதல் ஏற்பட்டால் உடனடியாக மருத்துவரை அணுகவும்.",
        },
        "te": {
            "purpose": "రక్తనాళాల్లో ప్రమాదకరమైన రక్తం గడ్డకట్టడాన్ని నివారిస్తుంది.",
            "how_to_take": "వైద్యుల సూచన మేరకు ప్రతిరోజూ ఒకే సమయానికి క్రమం తప్పకుండా వేసుకోవాలి.",
            "precautions": "గాయాలు మరియు రక్తస్రావం కాకుండా సున్నితమైన టూత్‌బ్రష్ ఉపయోగించండి.",
            "critical_warnings": "వైద్యుల అనుమతి లేకుండా ఎలాంటి పెయిన్ కిల్లర్ మందులు వాడకూడదు.",
            "emergency_signs": "శరీరంపై అసాధారణ రక్తపు మచ్చలు లేదా ఆగని రక్తస్రావం కనిపిస్తే వెంటనే వైద్యుడిని సంప్రదించండి.",
        },
        "mr": {
            "purpose": "रक्तवाहिन्यांमध्ये रक्ताच्या गाठी तयार होण्यास प्रतिबंध करते.",
            "how_to_take": "दररोज डॉक्टरांच्या सल्ल्यानुसार एकाच निश्चित वेळेवर घ्या.",
            "precautions": "जखम आणि रक्तस्त्राव टाळण्यासाठी मऊ टूथब्रश वापरा.",
            "critical_warnings": "डॉक्टरांच्या सल्ल्याशिवाय कोणतीही वेदनाशामक औषधे घेऊ नका.",
            "emergency_signs": "असामान्य काळे-निळे डाग किंवा हिरड्यांमधून सतत रक्तस्त्राव झाल्यास तातडीने उपचार घ्या.",
        },
        "gu": {
            "purpose": "રક્તવાહિનીઓમાં લોહી ગંઠાઈ જતું અટકાવે છે.",
            "how_to_take": "રોજ નિયત સમયે ડૉક્ટરની સલાહ મુજબ લો.",
            "precautions": "રક્તસ્રાવ અટકાવવા માટે સોફ્ટ ટૂથબ્રશનો ઉપયોગ કરો.",
            "critical_warnings": "ડૉક્ટરની મંજૂરી વિના કોઈ પણ દર્દનિવારક દવા ન લો.",
            "emergency_signs": "શરીર પર અસામાન્ય કાળા ડાઘ અથવા ગૂમડાંમાંથી સતત લોહી વહે તો તરત જ સંપર્ક કરો.",
        },
        "kn": {
            "purpose": "ರಕ್ತನಾಳಗಳಲ್ಲಿ ಹಾನಿಕಾರಕ ರಕ್ತ ಹೆಪ್ಪುಗಟ್ಟುವಿಕೆಯನ್ನು ತಡೆಯುತ್ತದೆ.",
            "how_to_take": "ಪ್ರತಿದಿನ ವೈದ್ಯರು ಸೂಚಿಸಿದ ಅದೇ ನಿರ್ದಿಷ್ಟ ಸಮಯದಲ್ಲಿ ತೆಗೆದುಕೊಳ್ಳಿ.",
            "precautions": "ರಕ್ತಸ್ರಾವವನ್ನು ತಡೆಗಟ್ಟಲು ಮೃದುವಾದ ಹಲ್ಲುಜ್ಜುವ ಬ್ರಷ್ ಬಳಸಿ.",
            "critical_warnings": "ವೈದ್ಯರ ಸಲಹೆಯಿಲ್ಲದೆ ಯಾವುದೇ ನೋವು ನಿವಾರಕ ಔಷಧಿಗಳನ್ನು ತೆಗೆದುಕೊಳ್ಳಬೇಡಿ.",
            "emergency_signs": "ಅಸಾಮಾನ್ಯ ಕಲೆಗಳು ಅಥವಾ ನಿಲ್ಲದ ರಕ್ತಸ್ರಾವ ಕಂಡುಬಂದರೆ ತಕ್ಷಣ ವೈದ್ಯರನ್ನು ಭೇಟಿ ಮಾಡಿ.",
        },
    },
    "Nitrate": {
        "en": {
            "purpose": "Relaxes coronary blood vessels to relieve and prevent chest tightness (angina).",
            "how_to_take": "Take sitting down, as it can cause sudden lightheadedness or a drop in blood pressure.",
            "precautions": "Stand up slowly from bed or chair to avoid dizziness.",
            "critical_warnings": "NEVER take with erectile dysfunction medications (Sildenafil/Tadalafil) — can cause fatal shock.",
            "emergency_signs": "Severe dizziness, fainting, or chest pain that does not resolve after 5 minutes.",
        },
        "hi": {
            "purpose": "सीने में जकड़न (एनजाइना) से राहत के लिए हृदय की रक्त नलिकाओं को आराम देता है।",
            "how_to_take": "बैठकर ही दवा लें, क्योंकि इससे अचानक चक्कर आ सकता है या रक्तचाप गिर सकता है।",
            "precautions": "बिस्तर या कुर्सी से धीरे-धीरे उठें ताकि चक्कर न आए।",
            "critical_warnings": "सिल्डेनाफिल/टाडालाफिल (वियाग्रा आदि) के साथ कतई न लें — इससे जानलेवा लो बीपी हो सकता है।",
            "emergency_signs": "अत्यधिक चक्कर आना, बेहोशी या 5 मिनट बाद भी सीने का दर्द ठीक न होना।",
        },
        "bn": {
            "purpose": "বুকের ব্যথা (এনজাইনা) উপশম করতে হৃদপিণ্ডের রক্তনালীগুলিকে শিথিল করে।",
            "how_to_take": "বসে ওষুধ খান, কারণ এতে মাথা ঘোরা বা রক্তচাপ হঠাৎ কমে যেতে পারে।",
            "precautions": "বিছানা বা চেয়ার থেকে ধীরে ধীরে উঠুন।",
            "critical_warnings": "সিলডেনাফিল বা এই জাতীয় যৌনশক্তির ওষুধের সাথে কখনোই খাবেন না — মারাত্মক বিপদ হতে পারে।",
            "emergency_signs": "তীব্র মাথা ঘোরা, অজ্ঞান হয়ে যাওয়া বা ৫ মিনিট পরেও বুকের ব্যথা না কমা।",
        },
        "ta": {
            "purpose": "நெஞ்சு வலியைப் (ஆஞ்சினா) போக்க இரத்தக் குழாய்களைத் தளர்த்துகிறது.",
            "how_to_take": "அமர்ந்த நிலையில் மாத்திரையை உட்கொள்ளவும், மயக்கம் வர வாய்ப்புள்ளது.",
            "precautions": "தலைசுற்றலைத் தவிர்க்க மெதுவாக எழுந்திருக்கவும்.",
            "critical_warnings": "சில்டெனாபில்/தடாலாபில் போன்ற மருந்துகளுடன் ஒருபோதும் உட்கொள்ளக் கூடாது.",
            "emergency_signs": "கடுமையான தலைச்சுற்றல், மயக்கம் அல்லது நெஞ்சு வலி குறையாமல் இருப்பது.",
        },
        "te": {
            "purpose": "ఛాతీ నొప్పి (ఆంజైనా) నుండి ఉపశమనం పొందడానికి రక్తనాళాలను విస్తరిస్తుంది.",
            "how_to_take": "కూర్చుని మాత్రమే మందు వేసుకోవాలి, ఎందుకంటే ఇది బీపీ తగ్గించి తలతిరుగుడు కలిగించవచ్చు.",
            "precautions": "పడుకుని లేదా కూర్చుని లేచేటప్పుడు నెమ్మదిగా లేవాలి.",
            "critical_warnings": "సిల్డెనాఫిల్ లాంటి మందులతో కలిపి అస్సలు తీసుకోకూడదు — ప్రాణాంతకం కావచ్చు.",
            "emergency_signs": "తీవ్రమైన తలతిరుగుడు, స్పృహ తప్పడం లేదా 5 నిమిషాలైనా ఛాతీ నొప్పి తగ్గకపోవడం.",
        },
        "mr": {
            "purpose": "छातीतील दुखणे (एंजाइना) कमी करण्यासाठी रक्तवाहिन्या सैल करते.",
            "how_to_take": "बसून औषध घ्या, कारण यामुळे अचानक चक्कर येऊ शकते.",
            "precautions": "उठताना हळूवारपणे उठा.",
            "critical_warnings": "सिल्डेनाफिलसारख्या औषधांसोबत कधीही घेऊ नका — अत्यंत धोकादायक ठरू शकते.",
            "emergency_signs": "तीव्र चक्कर येणे, बेशुद्ध पडणे किंवा छातीतले दुखणे न थांबणे.",
        },
        "gu": {
            "purpose": "છાતીનો દુખાવો (એન્જાઇના) હળવો કરવા રક્તવાહિનીઓને આરામ આપે છે.",
            "how_to_take": "બેસીને જ દવા લો, ચક્કર આવી શકે છે.",
            "precautions": "ધીમેથી ઊભા થાઓ.",
            "critical_warnings": "સિલ્ડેનાફિલ જેવી દવાઓ સાથે ક્યારેય ન લેશો.",
            "emergency_signs": "અતિશય ચક્કર આવવા અથવા ૫ મિનિટ પછી પણ દુખાવો ન મટે તો તાત્કાલિક મદદ લો.",
        },
        "kn": {
            "purpose": "ಎದೆ ಬಿಗಿತವನ್ನು ನಿವಾರಿಸಲು ರಕ್ತನಾಳಗಳನ್ನು ಸಡಿಲಗೊಳಿಸುತ್ತದೆ.",
            "how_to_take": "ಕುಳಿತುಕೊಂಡು ಔಷಧಿ ತೆಗೆದುಕೊಳ್ಳಿ, ರಕ್ತದೊತ್ತಡ ಇಳಿದು ತಲೆತಿರುಗಬಹುದು.",
            "precautions": "ನಿಧಾನವಾಗಿ ಎದ್ದುನಿಲ್ಲಿ.",
            "critical_warnings": "ಸಿಲ್ಡೆನಾಫಿಲ್‌ನಂತಹ ಔಷಧಿಗಳೊಂದಿಗೆ ಎಂದಿಗೂ ತೆಗೆದುಕೊಳ್ಳಬೇಡಿ.",
            "emergency_signs": "ತೀವ್ರ ತಲೆತಿರುಗುವಿಕೆ, ಮೂರ್ಛೆ ಅಥವಾ ಎದೆ ನೋವು ಮುಂದುವರಿದರೆ ತಕ್ಷಣ ತುರ್ತು ಚಿಕಿತ್ಸೆ ಪಡೆಯಿರಿ.",
        },
    },
    "Beta-Blocker": {
        "en": {
            "purpose": "Slows down heart rate and lowers high blood pressure to protect the heart.",
            "how_to_take": "Take with breakfast every morning. Check pulse rate before taking.",
            "precautions": "Do NOT abruptly stop taking this medication, as it can cause a spike in heart rate.",
            "critical_warnings": "Hold dose and contact clinic if resting pulse falls below 50 beats per minute.",
            "emergency_signs": "Severe breathlessness, extreme fatigue, swollen ankles, or fainting.",
        },
        "hi": {
            "purpose": "हृदय की धड़कन को नियंत्रित करता है और रक्तचाप को सामान्य बनाए रखता है।",
            "how_to_take": "प्रतिदिन सुबह नाश्ते के साथ लें। लेने से पहले अपनी नब्ज जांचें।",
            "precautions": "अचानक इस दवा को बंद न करें, इससे दिल की धड़कन खतरनाक रूप से बढ़ सकती है।",
            "critical_warnings": "यदि नाड़ी की गति (पल्स) 50 से कम हो तो दवा न लें और डॉक्टर से संपर्क करें।",
            "emergency_signs": "सांस लेने में अत्यधिक कठिनाई, बहुत ज्यादा थकान या पैरों में सूजन।",
        },
        "bn": {
            "purpose": "হৃদস্পন্দন নিয়ন্ত্রণ করে এবং উচ্চ রক্তচাপ কমায়।",
            "how_to_take": "প্রতিদিন সকালে প্রাতঃরাশের সাথে সেবন করুন। নাড়ির স্পন্দন পরীক্ষা করুন।",
            "precautions": "হঠাৎ ওষুধ বন্ধ করবেন না।",
            "critical_warnings": "নাড়ির গতি ৫০-এর নিচে নামলে ওষুধ বন্ধ রেখে ডাক্তারের সাথে কথা বলুন।",
            "emergency_signs": "তীব্র শ্বাসকষ্ট, অতিরিক্ত ক্লান্তি বা গোড়ালি ফুলে যাওয়া।",
        },
        "ta": {
            "purpose": "இதயத் துடிப்பைக் கட்டுப்படுத்தி உயர் இரத்த அழுத்தத்தைக் குறைக்கிறது.",
            "how_to_take": "தினமும் காலை உணவுடன் உட்கொள்ளவும். நாடித் துடிப்பை சரிபார்க்கவும்.",
            "precautions": "திடீரென மருந்தை நிறுத்தக் கூடாது.",
            "critical_warnings": "நாடித் துடிப்பு 50-க்கு கீழ் குறைந்தால் மருந்தை உட்கொள்ளாமல் மருத்துவரை அணுகவும்.",
            "emergency_signs": "கடுமையான மூச்சுத் திணறல், அதிக சோர்வு அல்லது கணுக்கால் வீக்கம்.",
        },
        "te": {
            "purpose": "గుండె వేగాన్ని నియంత్రించి అధిక రక్తపోటును తగ్గిస్తుంది.",
            "how_to_take": "రోజూ ఉదయం అల్పాహారంతో తీసుకోవాలి. పల్స్ రేటును తనిఖీ చేసుకోండి.",
            "precautions": "ఈ మందును అకస్మాత్తుగా ఆపకూడదు.",
            "critical_warnings": "పల్స్ 50 కంటే తక్కువగా ఉంటే మందు వేసుకోకుండా వైద్యుడిని సంప్రదించండి.",
            "emergency_signs": "తీవ్రమైన శ్వಾಸ ఆడకపోవడం, తీవ్ర అలసట లేదా చీలమండల వాపు.",
        },
        "mr": {
            "purpose": "हृदयाचे ठोके नियंत्रित करते आणि उच्च रक्तदाब कमी करते.",
            "how_to_take": "दररोज सकाळी नाश्त्यासोबत घ्या. नाडीचे ठोके तपासा.",
            "precautions": "औषध अचानक बंद करू नका.",
            "critical_warnings": "नाडी ५० पेक्षा कमी असल्यास औषध थांबवून डॉक्टरांशी बोला.",
            "emergency_signs": "श्वास घेण्यास त्रास, तीव्र थकवा किंवा पायांवर सूज येणे.",
        },
        "gu": {
            "purpose": "હૃદયના ધબકારા નિયંત્રિત કરે છે અને બ્લડ પ્રેશર ઘટાડે છે.",
            "how_to_take": "દરરોજ સવારે નાસ્તા સાથે લો. પલ્સ તપાસો.",
            "precautions": "દવા અચાનક બંધ ન કરો.",
            "critical_warnings": "જો પલ્સ ૫૦ થી ઓછી હોય તો દવા ન લેશો.",
            "emergency_signs": "શ્વાસ લેવામાં તકલીફ, અતિશય થાક અથવા પગમાં સોજો આવવો.",
        },
        "kn": {
            "purpose": "ಹೃದಯದ ಬಡಿತವನ್ನು ನಿಯಂತ್ರಿಸುತ್ತದೆ ಮತ್ತು ರಕ್ತದೊತ್ತಡವನ್ನು ಕಡಿಮೆ ಮಾಡುತ್ತದೆ.",
            "how_to_take": "ಪ್ರತಿದಿನ ಬೆಳಗಿನ ಉಪಹಾರದೊಂದಿಗೆ ಸೇವಿಸಿ. ನಾಡಿಮಿಡಿತ ಪರೀಕ್ಷಿಸಿ.",
            "precautions": "ಔಷಧಿಯನ್ನು ಹಠಾತ್ತನೆ ನಿಲ್ಲಿಸಬೇಡಿ.",
            "critical_warnings": "ನಾಡಿಮಿಡಿತ 50 ಕ್ಕಿಂತ ಕಡಿಮೆಯಿದ್ದರೆ ಔಷಧಿಯನ್ನು ತೆಗೆದುಕೊಳ್ಳಬೇಡಿ.",
            "emergency_signs": "ತೀವ್ರ ಉಸಿರಾಟದ ತೊಂದರೆ, ಅತಿಯಾದ ಆಯಾಸ ಅಥವಾ ಪಾದಗಳಲ್ಲಿ ಊತ.",
        },
    },
}


def resolve_drug_class(drug_name: str) -> str | None:
    """Resolve medication name or generic string to canonical pharmacological class."""
    cleaned = drug_name.lower().strip()

    for term in NSAIDS:
        if re.search(rf"\b{re.escape(term)}\b", cleaned):
            return "NSAID"

    for term in ANTICOAGULANTS:
        if re.search(rf"\b{re.escape(term)}\b", cleaned):
            return "Anticoagulant"

    for term in NITRATES:
        if re.search(rf"\b{re.escape(term)}\b", cleaned):
            return "Nitrate"

    for term in BETA_BLOCKERS:
        if re.search(rf"\b{re.escape(term)}\b", cleaned):
            return "Beta-Blocker"

    for term in ACE_INHIBITORS_AND_ARBS:
        if re.search(rf"\b{re.escape(term)}\b", cleaned):
            return "ACEi_ARB"

    for term in PDE5_INHIBITORS:
        if re.search(rf"\b{re.escape(term)}\b", cleaned):
            return "PDE5_Inhibitor"

    for term in (*PENICILLIN_CROSS_REACTIVE, *SULFA_CROSS_REACTIVE):
        if re.search(rf"\b{re.escape(term)}\b", cleaned):
            return "Antibiotic"

    for term in K_SPARING_DIURETICS:
        if re.search(rf"\b{re.escape(term)}\b", cleaned):
            return "K_Sparing_Diuretic"

    return None


def get_drug_education_record(drug_name: str, language: str = "en") -> DrugEducationRecord | None:
    """Look up localized educational profile for a drug across 8 Indian languages."""
    drug_class = resolve_drug_class(drug_name)
    if drug_class is None:
        return None

    class_dict = EDUCATION_LEXICON.get(drug_class)
    if not class_dict:
        return None

    locale = language if language in class_dict else "en"
    content = class_dict[locale]
    brand_examples = CLASS_BRAND_MAP.get(drug_class, ())

    return DrugEducationRecord(
        drug_class=drug_class,
        generic_name=drug_name,
        brand_examples=brand_examples,
        language=locale,
        purpose=content["purpose"],
        how_to_take=content["how_to_take"],
        precautions=content["precautions"],
        critical_warnings=content["critical_warnings"],
        emergency_signs=content["emergency_signs"],
    )
