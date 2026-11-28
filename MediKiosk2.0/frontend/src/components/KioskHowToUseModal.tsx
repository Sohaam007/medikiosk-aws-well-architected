import React, { useState } from 'react';
import {
  Volume2,
  VolumeX,
  Globe2,
  QrCode,
  Activity,
  Mic,
  Ticket,
  CheckCircle2,
  Users,
  ShieldCheck,
  ChevronRight,
  Accessibility,
} from 'lucide-react';
import { ModernModal } from './common';

export interface KioskHowToUseModalProps {
  isOpen: boolean;
  onClose: () => void;
  language?: string;
  onRequestWheelchair?: () => void;
  onCallAttendant?: () => void;
}

const GUIDE_STEPS = [
  {
    step: '1',
    titleEn: 'Choose Your Language',
    titleHi: 'अपनी पसंदीदा भाषा चुनें',
    descEn: 'Touch any language button on the screen. The kiosk will speak and display instructions in your mother tongue.',
    descHi: 'स्क्रीन पर दिख रहे भाषा बटन को छुएं। कियोस्क आपकी चुनी हुई भाषा में बोलेगा और स्क्रीन पर दिखाएगा।',
    icon: Globe2,
    color: 'from-blue-600 to-cyan-600',
    badge: 'Step 1 / चरण १',
  },
  {
    step: '2',
    titleEn: 'Identity or Quick Senior Walk-In',
    titleHi: 'पहचान या सीधा वॉक-इन (बिना टाइप किए)',
    descEn: 'Scan your ABHA QR with your phone, or tap "Quick Senior Walk-In" to skip all typing and proceed immediately.',
    descHi: 'अपने फोन से आभा QR स्कैन करें, या बिना कुछ लिखे सीधे आगे बढ़ने के लिए "सीधा वॉक-इन" बटन दबाएं।',
    icon: QrCode,
    color: 'from-cyan-600 to-teal-600',
    badge: 'Step 2 / चरण २',
  },
  {
    step: '3',
    titleEn: 'Quick 30-Second Vitals & Heart Check',
    titleHi: 'नब्ज़, बीपी और दिल की सरल जांच (३० सेकंड)',
    descEn: 'Rest your hand comfortably and place your index finger in the clip sensor. The kiosk reads pulse, oxygen (SpO2), and blood pressure.',
    descHi: 'आराम से बैठें और अपनी तर्जनी उंगली सेंसर क्लिप में रखें। ३० सेकंड में आपकी नब्ज़, ऑक्सीजन और रक्तचाप की जांच होगी।',
    icon: Activity,
    color: 'from-emerald-600 to-teal-600',
    badge: 'Step 3 / चरण ३',
  },
  {
    step: '4',
    titleEn: 'Speak Your Symptoms in Your Words',
    titleHi: 'माइक दबाकर अपनी परेशानी बोलें',
    descEn: 'Tap the large blue microphone button and speak freely. You do not need to write. The clinical AI listens and notes your symptoms.',
    descHi: 'बड़े माइक बटन को दबाएं और अपनी भाषा में बताएं कि क्या तकलीफ है। लिखने की कोई जरूरत नहीं है।',
    icon: Mic,
    color: 'from-indigo-600 to-blue-600',
    badge: 'Step 4 / चरण ४',
  },
  {
    step: '5',
    titleEn: 'Collect Doctor Token & Room Slip',
    titleHi: 'डॉक्टर पर्ची और टोकन नंबर प्राप्त करें',
    descEn: 'Collect your printed consultation slip below. It shows your assigned doctor, room number, and waiting instructions.',
    descHi: 'नीचे ट्रे से अपनी प्रिंटेड पर्ची निकालें। इसमें आपके डॉक्टर का नाम, कमरा नंबर और क्रम संख्या दर्ज है।',
    icon: Ticket,
    color: 'from-amber-600 to-orange-600',
    badge: 'Step 5 / चरण ५',
  },
];

export const KioskHowToUseModal: React.FC<KioskHowToUseModalProps> = ({
  isOpen,
  onClose,
  language = 'en',
  onRequestWheelchair,
  onCallAttendant,
}) => {
  const [isReadingAudio, setIsReadingAudio] = useState<boolean>(false);
  const [attendantCalled, setAttendantCalled] = useState<boolean>(false);

  const isHindi = language === 'hi';

  const handleToggleReadAudio = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    if (isReadingAudio) {
      window.speechSynthesis.cancel();
      setIsReadingAudio(false);
      return;
    }

    const script = isHindi
      ? 'मेडीकियोस्क उपयोग मार्गदर्शिका। पहला चरण: अपनी भाषा चुनें। दूसरा चरण: आभा कोड स्कैन करें या सीधा वॉक-इन चुनें। तीसरा चरण: सेंसर पर उंगली रखकर नब्ज़ और बीपी जांचें। चौथा चरण: माइक बटन दबाकर अपनी परेशानी बोलें। पांचवा चरण: अपनी डॉक्टर पर्ची नीचे से प्राप्त करें। यदि आपको सहायता चाहिए, तो अटेंडेंट बुलाएँ बटन दबाएं।'
      : 'Welcome to MediKiosk step-by-step guide. Step one: Select your preferred language. Step two: Scan your ABHA app or tap Senior Walk-In. Step three: Place your finger in the clip for resting vitals. Step four: Tap the microphone to speak your symptoms. Step five: Collect your printed doctor token. For immediate assistance, tap the Call Attendant button.';

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(script);
      utterance.lang = isHindi ? 'hi-IN' : 'en-IN';
      utterance.rate = 0.9;
      utterance.onend = () => setIsReadingAudio(false);
      utterance.onerror = () => setIsReadingAudio(false);
      window.speechSynthesis.speak(utterance);
      setIsReadingAudio(true);
    } catch {
      setIsReadingAudio(false);
    }
  };

  const handleCallStaff = () => {
    setAttendantCalled(true);
    onCallAttendant?.();
    setTimeout(() => setAttendantCalled(false), 5000);
  };

  return (
    <ModernModal
      isOpen={isOpen}
      onClose={() => {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
        setIsReadingAudio(false);
        onClose();
      }}
      title="How to Use MediKiosk · कियोस्क का उपयोग कैसे करें"
      subtitle="Easy 5-step guide for senior citizens, patients & caregivers · सरल चरण-दर-चरण मार्गदर्शिका"
      icon={<Accessibility className="w-5 h-5 text-cyan-600" />}
      maxWidth="4xl"
    >
      <div className="space-y-6">
        {/* Audio narration & quick assist bar */}
        <div className="bg-gradient-to-r from-blue-900 to-[#0F2E4A] text-white p-4 sm:p-5 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-md border border-blue-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/50 flex items-center justify-center shrink-0 border border-blue-400/30">
              <Accessibility className="w-6 h-6 text-cyan-300" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-white">
                {isHindi ? 'वरिष्ठ नागरिक एवं सुगम सहायता' : 'Senior Citizen & Accessible Support'}
              </h3>
              <p className="text-xs text-blue-200">
                {isHindi
                  ? 'आप बिना किसी सहायता के या हमारे अटेंडेंट के साथ आसानी से जांच पूरी कर सकते हैं।'
                  : 'Designed for effortless touch, clear speech guidance, and zero required typing.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleReadAudio}
              className={`min-h-[48px] px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition cursor-pointer shadow-sm ${
                isReadingAudio
                  ? 'bg-amber-400 text-slate-950 animate-pulse'
                  : 'bg-white/15 hover:bg-white/25 text-white border border-white/20'
              }`}
            >
              {isReadingAudio ? (
                <>
                  <VolumeX className="w-4 h-4 text-slate-950" />
                  <span>{isHindi ? 'आवाज़ रोकें (Stop)' : 'Stop Audio'}</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-cyan-300" />
                  <span>{isHindi ? '🔊 आवाज़ में सुनें (Listen)' : '🔊 Listen to Guide'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 5-Step Visual Walkthrough Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {GUIDE_STEPS.map((item) => {
            const IconComponent = item.icon;
            return (
              <div
                key={item.step}
                className="bg-white border-2 border-slate-200 hover:border-blue-400 rounded-2xl p-4 sm:p-5 shadow-sm transition hover:shadow-md flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200">
                      {item.badge}
                    </span>
                    <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${item.color} text-white flex items-center justify-center font-black text-sm shadow-sm`}>
                      <IconComponent className="w-5 h-5" />
                    </div>
                  </div>

                  <h4 className="font-extrabold text-base text-slate-900 leading-snug">
                    {item.titleEn}
                  </h4>
                  <p className="text-xs font-bold text-blue-800 mt-0.5">
                    {item.titleHi}
                  </p>

                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                    {item.descEn}
                  </p>
                  <p className="text-xs text-slate-700 font-medium mt-1 leading-relaxed bg-slate-50 p-2 rounded-xl border border-slate-100">
                    👉 {item.descHi}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Hospital Assistance and Helpline Row */}
        <div className="bg-amber-50/90 border-2 border-amber-200 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0 shadow-sm font-black text-lg">
              🆘
            </div>
            <div>
              <h4 className="font-extrabold text-sm sm:text-base text-amber-950">
                {isHindi ? 'मदद चाहिए? हमारे अस्पताल सहायक आपकी सेवा में हैं' : 'Need Assistance Right Now?'}
              </h4>
              <p className="text-xs text-amber-900/80">
                {isHindi
                  ? 'यदि आपको चलने में दिक्कत है या मदद चाहिए, तो तुरंत सहायता मंगवाएं।'
                  : 'Hospital attendants and wheelchair porters are available immediately.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {onRequestWheelchair && (
              <button
                type="button"
                onClick={onRequestWheelchair}
                className="min-h-[48px] px-4 py-2 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-extrabold text-xs rounded-xl shadow-sm transition active:scale-95 flex items-center gap-1.5 cursor-pointer border border-amber-600"
              >
                <span>♿ {isHindi ? 'व्हीलचेयर सहायता' : 'Request Wheelchair'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCallStaff}
              className={`min-h-[48px] px-4 py-2 font-extrabold text-xs rounded-xl shadow-sm transition active:scale-95 flex items-center gap-1.5 cursor-pointer border ${
                attendantCalled
                  ? 'bg-emerald-600 text-white border-emerald-700'
                  : 'bg-blue-600 hover:bg-blue-700 text-white border-blue-700'
              }`}
            >
              {attendantCalled ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-white" />
                  <span>{isHindi ? 'अटेंडेंट को संदेश भेजा गया!' : 'Attendant Alerted!'}</span>
                </>
              ) : (
                <>
                  <Users className="w-4 h-4 text-cyan-200" />
                  <span>{isHindi ? '🔔 अस्पताल सहायक बुलाएँ' : '🔔 Call Attendant'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Modal Footer Dismiss */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-200">
          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Zero-PHI Data Protection · Privacy Protected</span>
          </div>

          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                window.speechSynthesis.cancel();
              }
              setIsReadingAudio(false);
              onClose();
            }}
            className="min-h-[48px] px-6 py-2.5 bg-[#0F2E4A] hover:bg-[#1E3A8A] text-white font-extrabold text-sm rounded-xl shadow-md transition active:scale-95 flex items-center gap-2 cursor-pointer"
          >
            <span>{isHindi ? 'समझ गया, आगे बढ़ें' : 'Got it, Start Intake'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </ModernModal>
  );
};

export default KioskHowToUseModal;
