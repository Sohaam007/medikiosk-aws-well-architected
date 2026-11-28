import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Building2,
  Captions,
  Compass,
  Expand,
  Gauge,
  HeartPulse,
  Maximize2,
  MessageCircle,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';

export type VoiceLang = 'en' | 'hi' | 'bn' | 'mute';
export type CaptionLang = 'off' | 'en' | 'hi' | 'bn';
export type ScriptLang = 'en' | 'hi' | 'bn';

export interface TimelineCue {
  startSec: number;
  endSec: number;
  en: string;
  hi: string;
  bn: string;
}

export interface TimelineChapter {
  id: string;
  route: string;
  startSec: number;
  endSec: number;
  durationFrames?: number;
  claimLabel?: string;
  deepLinkLabel?: string;
  titles: Record<ScriptLang, string>;
  captions: Record<ScriptLang, string>;
  cues?: TimelineCue[];
  screenshotFiles?: string[];
}

export interface TimelineManifest {
  version?: string;
  status?: string;
  totalDurationSec: number;
  fps?: number;
  totalFrames?: number;
  media?: {
    video?: string;
    webmVideo?: string;
    fallbackVideo?: string;
    poster?: string;
  };
  tracks?: {
    audio?: Partial<Record<ScriptLang, string>>;
    captions?: Partial<Record<ScriptLang, string>>;
  };
  chapters: TimelineChapter[];
}

export const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5] as const;

export const VOICEOVER_OPTIONS: ReadonlyArray<{ id: VoiceLang; label: string; langAttr?: string }> = [
  { id: 'en', label: 'English ♀', langAttr: 'en' },
  { id: 'hi', label: 'हिन्दी ♀', langAttr: 'hi' },
  { id: 'bn', label: 'বাংলা ♀', langAttr: 'bn' },
  { id: 'mute', label: 'Mute' },
];

export const CAPTION_OPTIONS: ReadonlyArray<{ id: CaptionLang; label: string; short: string; langAttr?: string }> = [
  { id: 'off', label: 'Off', short: 'Off' },
  { id: 'en', label: 'English', short: 'EN', langAttr: 'en' },
  { id: 'hi', label: 'हिन्दी', short: 'हिन्दी', langAttr: 'hi' },
  { id: 'bn', label: 'বাংলা', short: 'বাংলা', langAttr: 'bn' },
];

function withBasePath(assetPath: string): string {
  if (/^(https?:)?\/\//.test(assetPath)) {
    return assetPath;
  }
  const basePrefix = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  if (basePrefix && assetPath.startsWith(`${basePrefix}/`)) {
    return assetPath;
  }
  return `${basePrefix}/${assetPath.replace(/^\/+/, '')}`;
}

export const DEFAULT_TIMELINE: TimelineManifest = {
  version: '2.1.0',
  status: 'ready',
  totalDurationSec: 95.7,
  fps: 30,
  totalFrames: 2871,
  media: {
    webmVideo: withBasePath('/demo/medikiosk-remotion-walkthrough.webm?v=20261126-v3'),
    video: withBasePath('/demo/medikiosk-remotion-walkthrough.mp4?v=20261126-v3'),
    fallbackVideo: withBasePath('/demo/medikiosk-remotion-walkthrough.mp4?v=20261126-v3'),
    poster: withBasePath('/demo/poster.jpg?v=20261126-v3'),
  },
  tracks: {
    audio: {
      en: withBasePath('/demo/vo_en.mp3?v=20261126-v3'),
      hi: withBasePath('/demo/vo_hi.mp3?v=20261126-v3'),
      bn: withBasePath('/demo/vo_bn.mp3?v=20261126-v3'),
    },
    captions: {
      en: withBasePath('/demo/captions_en.vtt?v=20261126-v3'),
      hi: withBasePath('/demo/captions_hi.vtt?v=20261126-v3'),
      bn: withBasePath('/demo/captions_bn.vtt?v=20261126-v3'),
    },
  },
  chapters: [
    {
      id: 'intro-landing',
      route: '/',
      startSec: 0.0,
      endSec: 11.5,
      durationFrames: 345,
      claimLabel: 'Local',
      deepLinkLabel: 'Explore /',
      titles: {
        en: 'MediKiosk 2.0 & MediVoyage',
        hi: 'मेडीकियोस्क 2.0 और मेडीवॉयज',
        bn: 'মেডিকিওস্ক ২.০ এবং মেডিভয়েজ',
      },
      captions: {
        en: 'Welcome to MediKiosk 2.0 and MediVoyage. Offline-first triage with live Lead II ECG and five-step care.',
        hi: 'मेडीकियोस्क 2.0 और मेडीवॉयज में स्वागत है। लाइव लीड टू ईसीजी और पाँच-चरणीय ऑफ़लाइन ट्राइएज देखें।',
        bn: 'মেডিকিওস্ক ২.০ এবং মেডিভয়েজে স্বাগতম। লাইভ লিড-টু ইসিজি এবং পাঁচ-ধাপের অফলাইন ট্রায়াজ দেখুন।',
      },
      cues: [
        {
          startSec: 0.1,
          endSec: 4.5,
          en: 'Welcome to MediKiosk 2.0 and MediVoyage.',
          hi: 'मेडीकियोस्क 2.0 और मेडीवॉयज में स्वागत है।',
          bn: 'মেডিকিওস্ক ২.০ এবং মেডিভয়েজে স্বাগতম।',
        },
        {
          startSec: 4.5,
          endSec: 11.2,
          en: 'Offline-first triage with live Lead II ECG and five-step care.',
          hi: 'लाइव लीड टू ईसीजी और पाँच-चरणीय ऑफ़लाइन ट्राइएज देखें।',
          bn: 'লাইভ লিড-টু ইসিজি এবং পাঁচ-ধাপের অফলাইন ট্রায়াজ দেখুন।',
        },
      ],
      screenshotFiles: [withBasePath('/demo/shots/shot_01_landing.webp')],
    },
    {
      id: 'kiosk-intake',
      route: '/kiosk',
      startSec: 11.5,
      endSec: 23.0,
      durationFrames: 345,
      claimLabel: 'Local · Mock',
      deepLinkLabel: 'Open /kiosk',
      titles: {
        en: 'Multilingual Kiosk & NEWS2 Vitals',
        hi: 'बहुभाषी कियोस्क और NEWS2 वाइटल्स',
        bn: 'বহুভাষিক কিয়স্ক ও NEWS2 ভাইটালস',
      },
      captions: {
        en: 'Onboard in eleven-plus languages with mock ABDM identity. NEWS2 vitals update alongside a glowing seven-icon stepper.',
        hi: 'ग्यारह से अधिक भाषाओं में मॉक एबीडीएम ऑनबोर्डिंग करें। चमकते सात-आइकन स्टेपर के साथ NEWS2 वाइटल्स देखें।',
        bn: 'এগারোটিরও বেশি ভাষায় মক এবিডিএম অনবোর্ডিং করুন। উজ্জ্বল সাত-আইকন স্টেপারের সাথে NEWS2 ভাইটালস দেখুন।',
      },
      screenshotFiles: [withBasePath('/demo/shots/shot_02_kiosk_intake.webp')],
    },
    {
      id: 'bodymap-veto',
      route: '/kiosk',
      startSec: 23.0,
      endSec: 35.4,
      durationFrames: 372,
      claimLabel: 'Local',
      deepLinkLabel: 'Body Map',
      titles: {
        en: 'Anatomical Body Maps & Safety Veto',
        hi: 'बॉडी मैप, सेफ्टी वीटो और टोकन',
        bn: 'বডি ম্যাপ, সেফটি ভেটো ও টোকেন',
      },
      captions: {
        en: 'Male-female 2D body maps and 3D organs trigger red-flag vetoes. Scan synthetic OCR and collect thermal token A-306.',
        hi: 'महिला-पुरुष 2D बॉडी मैप से तुरंत रेड-फ्लैग वीटो सक्रिय होता है। सिंथेटिक OCR के बाद थर्मल टोकन A-306 प्राप्त करें।',
        bn: 'নারী-পুরুষ 2D বডি ম্যাপ থেকে দ্রুত রেড-ফ্ল্যাগ ভেটো চালু হয়। সিন্থেটিক OCR শেষে থার্মাল টোকেন A-306 সংগ্রহ করুন।',
      },
      screenshotFiles: [withBasePath('/demo/shots/shot_03_bodymap_veto.webp')],
    },
    {
      id: 'heart-specimen-2d',
      route: '/heart-viewer',
      startSec: 35.4,
      endSec: 47.7,
      durationFrames: 369,
      claimLabel: 'Track B · Local',
      deepLinkLabel: 'Open Heart',
      titles: {
        en: 'Heart Specimen & 2D Hemodynamics',
        hi: 'हृदय स्पेसिमेन और 2D हीमोडायनामिक्स',
        bn: 'হার্ট স্পেসিমেন ও 2D হিমোডাইনামিকস',
      },
      captions: {
        en: 'Explore our beating 3D heart and anatomical specimen view. Switch seamlessly to 2D circulation, anatomy, and live ECG HUD.',
        hi: 'धड़कते 3D हृदय और स्पष्ट एनाटॉमिकल स्पेसिमेन मॉडल देखें। साथ ही 2D सर्कुलेशन, एनाटॉमी और लाइव ईसीजी भी जानें।',
        bn: 'স্পন্দিত 3D হৃদপিণ্ড এবং অ্যানাটমিক্যাল স্পেসিমেন মডেল দেখুন। পাশাপাশি 2D সার্কুলেশন, অ্যানাটমি ও লাইভ ইসিজি বুঝুন।',
      },
      screenshotFiles: [
        withBasePath('/demo/shots/shot_04_heart_specimen.webp'),
        withBasePath('/demo/shots/shot_04b_heart_circulation_2d.webp'),
        withBasePath('/demo/shots/shot_04c_heart_anatomy_2d.webp'),
      ],
    },
    {
      id: 'multidisease-2d',
      route: '/multidisease',
      startSec: 47.7,
      endSec: 60.6,
      durationFrames: 387,
      claimLabel: 'Track B · Local',
      deepLinkLabel: 'Open Labs',
      titles: {
        en: 'Multi-Disease 2D Screening Overlays',
        hi: 'मल्टी-डिजीज 2D स्क्रीनिंग ओवरले',
        bn: 'মাল্টি-ডিজিজ 2D স্ক্রিনিং ওভারলে',
      },
      captions: {
        en: 'Screen coronary risk plus 2D anemia marrow and smears. Hemoglobin below 6.5 or stroke red flags trigger clinical vetoes.',
        hi: 'हृदय जोखिम के साथ 2D एनीमिया बोन मैरो और स्मीयर देखें। गंभीर एनीमिया या स्ट्रोक संकेतों पर तुरंत चेतावनी मिलती है।',
        bn: 'হৃদরোগ ঝুঁকির সাথে 2D অ্যানিমিয়া ম্যারো ও স্মিয়ার দেখুন। হিমোগ্লোবিন কমে গেলে বা স্ট্রোকে জরুরি ভেটো চালু হয়।',
      },
      screenshotFiles: [withBasePath('/demo/shots/shot_05_multidisease.webp')],
    },
    {
      id: 'medivoyage-corridors',
      route: '/medivoyage',
      startSec: 60.6,
      endSec: 71.9,
      durationFrames: 339,
      claimLabel: 'Track B · Mock',
      deepLinkLabel: 'Corridors',
      titles: {
        en: 'MediVoyage Corridors & Provider Desk',
        hi: 'मेडीवॉयज कॉरिडोर और प्रोवाइडर डेस्क',
        bn: 'মেডিভয়েজ করিডোর ও প্রোভাইডার ডেস্ক',
      },
      captions: {
        en: 'MediVoyage spans Within India, Inbound, and Global corridors. Click India SVG pins and review local fixture hospital quotes.',
        hi: 'मेडीवॉयज घरेलू और वैश्विक देखभाल गलियारों को जोड़ता है। इंडिया एसवीजी पिन चुनें और स्थानीय अस्पताल डेस्क देखें।',
        bn: 'মেডিভয়েজ দেশীয় ও আন্তর্জাতিক চিকিৎসা করিডোর যুক্ত করে। ভারতের এসভিজি পিন এবং হাসপাতাল প্রোভাইডার ডেস্ক দেখুন।',
      },
      screenshotFiles: [withBasePath('/demo/shots/shot_06_medivoyage.webp')],
    },
    {
      id: 'clinician-radar',
      route: '/queue',
      startSec: 71.9,
      endSec: 83.3,
      durationFrames: 342,
      claimLabel: 'Local',
      deepLinkLabel: 'Open /queue',
      titles: {
        en: 'Clinician Queue & Surge Radar',
        hi: 'क्लिनिशियन कतार और सर्ज रडार',
        bn: 'ক্লিনিশিয়ান কিউ ও সার্জ রাডার',
      },
      captions: {
        en: 'Clinician Console prioritizes red-flag NEWS2 cases first. Open Surge Radar and review transparent local boundaries.',
        hi: 'क्लिनिशियन कंसोल में रेड-फ्लैग मामले सबसे ऊपर दिखते हैं। सर्ज रडार और पारदर्शी स्थानीय एकीकरण स्थिति जांचें।',
        bn: 'ক্লিনিশিয়ান কনসোলে রেড-ফ্ল্যাগ রোগীরা সবার ওপরে থাকে। সার্জ রাডার এবং স্বচ্ছ লোকাল ইন্টিগ্রেশন অবস্থা দেখুন।',
      },
      screenshotFiles: [withBasePath('/demo/shots/shot_07_clinician_radar.webp')],
    },
    {
      id: 'ayushsathi-cta',
      route: '/campaign',
      startSec: 83.3,
      endSec: 95.7,
      durationFrames: 372,
      claimLabel: 'Local · AI',
      deepLinkLabel: 'Campaigns',
      titles: {
        en: 'AyushSathi Copilot & Safe Care',
        hi: 'आयुषसाथी कोपायलट और सुरक्षित देखभाल',
        bn: 'আয়ুষসাথী কোপাইলট ও নিরাপদ সেবা',
      },
      captions: {
        en: 'AyushSathi guides community drives with 1-click navigation. Screening supports triage, never diagnosis—clinicians always review.',
        hi: 'आयुषसाथी सामुदायिक अभियानों में त्वरित मार्गदर्शन देता है। यह स्क्रीनिंग सहायता है, अंतिम निर्णय चिकित्सक ही लेते हैं।',
        bn: 'আয়ুষসাথী ক্যাম্পেইন ও নেভিগেশনে তাৎক্ষণিক সহায়তা দেয়। এটি প্রাথমিক স্ক্রিনিং, চূড়ান্ত সিদ্ধান্ত সর্বদা চিকিৎসকের।',
      },
      screenshotFiles: [withBasePath('/demo/shots/shot_08_ayushsathi.webp')],
    },
  ],
};

export function formatTime(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function getChapterIcon(id: string) {
  switch (id) {
    case 'intro-landing':
      return Activity;
    case 'kiosk-intake':
      return MessageCircle;
    case 'bodymap-veto':
      return ShieldAlert;
    case 'heart-specimen-2d':
      return HeartPulse;
    case 'multidisease-2d':
      return Stethoscope;
    case 'medivoyage-corridors':
      return Compass;
    case 'clinician-radar':
      return Building2;
    case 'ayushsathi-cta':
      return Users;
    default:
      return Sparkles;
  }
}

export function getClaimBadgeClass(label?: string): string {
  if (!label) return 'bg-slate-100 text-slate-800 border-slate-300';
  if (label.includes('Track B')) return 'bg-indigo-50 text-indigo-900 border-indigo-200';
  if (label.includes('Mock')) return 'bg-amber-50 text-amber-950 border-amber-200';
  if (label.includes('AI')) return 'bg-violet-50 text-violet-900 border-violet-200';
  return 'bg-emerald-50 text-emerald-900 border-emerald-200';
}

interface GuidedDemoTheaterProps {
  variant?: 'full' | 'landing';
  onTimelineChange?: (manifest: TimelineManifest, scriptLang: ScriptLang) => void;
  onExpandFullTheater?: () => void;
}

export function GuidedDemoTheater({
  variant = 'full',
  onTimelineChange,
  onExpandFullTheater,
}: GuidedDemoTheaterProps) {
  const navigate = useNavigate();

  const [timeline, setTimeline] = useState<TimelineManifest>(DEFAULT_TIMELINE);
  const [voLang, setVoLang] = useState<VoiceLang>('en');
  const [captionLang, setCaptionLang] = useState<CaptionLang>('en');
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [volume, setVolume] = useState<number>(0.9);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(DEFAULT_TIMELINE.totalDurationSec);

  const [videoStatus, setVideoStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const [audioError, setAudioError] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [isCinemaExpanded, setIsCinemaExpanded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeVttCueText, setActiveVttCueText] = useState<string>('');
  const [hoverPreview, setHoverPreview] = useState<{ timeSec: number; pct: number } | null>(null);

  const theaterShellRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isScrubbingRef = useRef(false);
  const onTimelineChangeRef = useRef(onTimelineChange);
  const stallWatchdogRef = useRef<number | null>(null);
  const currentTimeRef = useRef(0);
  const isPlayingRef = useRef(false);
  const playbackRateRef = useRef(1);
  const videoStatusRef = useRef<'loading' | 'ready' | 'fallback'>('loading');

  useEffect(() => {
    currentTimeRef.current = currentTime;
    isPlayingRef.current = isPlaying;
    playbackRateRef.current = playbackRate;
    videoStatusRef.current = videoStatus;
  }, [currentTime, isPlaying, playbackRate, videoStatus]);

  useEffect(() => {
    onTimelineChangeRef.current = onTimelineChange;
  }, [onTimelineChange]);

  const chapters = useMemo(
    () => (timeline.chapters && timeline.chapters.length > 0 ? timeline.chapters : DEFAULT_TIMELINE.chapters),
    [timeline]
  );

  useEffect(() => {
    let cancelled = false;
    fetch(withBasePath('/demo/timeline.json?v=20261126-v3'))
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<Partial<TimelineManifest>>;
      })
      .then((data) => {
        if (cancelled) return;
        setTimeline((prev) => ({
          ...prev,
          ...data,
          media: { ...prev.media, ...data.media },
          tracks: {
            audio: { ...prev.tracks?.audio, ...data.tracks?.audio },
            captions: { ...prev.tracks?.captions, ...data.tracks?.captions },
          },
          chapters:
            Array.isArray(data.chapters) && data.chapters.length > 0
              ? data.chapters
              : prev.chapters,
        }));
        if (typeof data.totalDurationSec === 'number' && data.totalDurationSec > 0) {
          setDuration(data.totalDurationSec);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const totalDuration = duration > 0 ? duration : timeline.totalDurationSec || 95.7;

  const findChapterAtTime = useCallback(
    (timeSec: number) => {
      const idx = chapters.findIndex(
        (ch, i) =>
          timeSec >= ch.startSec &&
          (timeSec < ch.endSec || i === chapters.length - 1)
      );
      const safeIdx = idx >= 0 ? idx : 0;
      return { index: safeIdx, chapter: chapters[safeIdx] ?? chapters[0] };
    },
    [chapters]
  );

  const { index: activeChapterIndex, chapter: activeChapter } = useMemo(
    () => findChapterAtTime(currentTime),
    [currentTime, findChapterAtTime]
  );

  const hoverChapterInfo = useMemo(
    () => (hoverPreview ? findChapterAtTime(hoverPreview.timeSec) : null),
    [findChapterAtTime, hoverPreview]
  );

  const webmSrc = withBasePath(
    timeline.media?.webmVideo ?? '/demo/medikiosk-remotion-walkthrough.webm?v=20261126-v3'
  );
  const mp4Src = withBasePath(
    timeline.media?.video ?? '/demo/medikiosk-remotion-walkthrough.mp4?v=20261126-v3'
  );
  const posterSrc = withBasePath(
    timeline.media?.poster ?? '/demo/poster.jpg?v=20261126-v3'
  );

  const audioTrackSrc = useMemo(() => {
    if (voLang === 'mute') return undefined;
    return withBasePath(
      timeline.tracks?.audio?.[voLang] ?? `/demo/vo_${voLang}.mp3?v=20261126-v3`
    );
  }, [timeline.tracks?.audio, voLang]);

  const captionTracks = useMemo(
    () => ({
      en: withBasePath(timeline.tracks?.captions?.en ?? '/demo/captions_en.vtt?v=20261126-v3'),
      hi: withBasePath(timeline.tracks?.captions?.hi ?? '/demo/captions_hi.vtt?v=20261126-v3'),
      bn: withBasePath(timeline.tracks?.captions?.bn ?? '/demo/captions_bn.vtt?v=20261126-v3'),
    }),
    [timeline.tracks?.captions]
  );

  const scriptLangForText: ScriptLang =
    captionLang !== 'off'
      ? captionLang
      : voLang !== 'mute'
      ? voLang
      : 'en';

  useEffect(() => {
    onTimelineChangeRef.current?.(timeline, scriptLangForText);
  }, [scriptLangForText, timeline]);

  const clearStallWatchdog = useCallback(() => {
    if (stallWatchdogRef.current !== null) {
      window.clearTimeout(stallWatchdogRef.current);
      stallWatchdogRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearStallWatchdog();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [clearStallWatchdog]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === theaterShellRef.current);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isCinemaExpanded) {
        setIsCinemaExpanded(false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isCinemaExpanded]);

  const handleToggleCinema = useCallback(() => {
    if (document.fullscreenElement === theaterShellRef.current) {
      void document.exitFullscreen().catch(() => {});
    }
    setIsCinemaExpanded((prev) => !prev);
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    const shell = theaterShellRef.current;
    if (!shell) return;
    if (document.fullscreenElement === shell) {
      void document.exitFullscreen().catch(() => {});
      return;
    }
    if (typeof shell.requestFullscreen === 'function') {
      void shell.requestFullscreen().catch(() => {
        setIsCinemaExpanded(true);
      });
    } else {
      setIsCinemaExpanded(true);
    }
  }, []);

  // Reconcile <video> readiness on cached metadata load
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const markReady = () => {
      setVideoStatus((prev) => (prev === 'fallback' ? 'fallback' : 'ready'));
      if (Number.isFinite(video.duration) && video.duration > 0) {
        setDuration(video.duration);
      }
    };

    if (video.readyState >= 1) {
      markReady();
    }

    video.addEventListener('loadedmetadata', markReady);
    video.addEventListener('loadeddata', markReady);
    video.addEventListener('canplay', markReady);
    return () => {
      video.removeEventListener('loadedmetadata', markReady);
      video.removeEventListener('loadeddata', markReady);
      video.removeEventListener('canplay', markReady);
    };
  }, [mp4Src, webmSrc]);

  // Fallback storyboard clock whenever video decoding falls back to Animated Storyboard + Audio
  useEffect(() => {
    if (videoStatus !== 'fallback' || !isPlaying) return;

    const audio = audioRef.current;
    if (audio && voLang !== 'mute' && audio.paused) {
      try {
        if (Math.abs((audio.currentTime || 0) - currentTimeRef.current) > 0.35) {
          audio.currentTime = currentTimeRef.current;
        }
      } catch {
        // Ignore while loading
      }
      audio.playbackRate = playbackRateRef.current;
      void audio.play().catch(() => {});
    }

    const tickMs = 100;
    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + (tickMs / 1000) * playbackRateRef.current;
        if (next >= totalDuration) {
          setIsPlaying(false);
          audioRef.current?.pause();
          return 0;
        }
        return next;
      });
    }, tickMs);

    return () => window.clearInterval(interval);
  }, [isPlaying, playbackRate, totalDuration, videoStatus, voLang]);

  useEffect(() => {
    const video = videoRef.current;
    const audio = audioRef.current;
    const useNativeVideoEn = voLang === 'en' && videoStatus !== 'fallback' && !audioError;

    if (video) {
      video.playbackRate = playbackRate;
      video.muted = !useNativeVideoEn;
      if (useNativeVideoEn) {
        video.volume = volume;
      }
    }

    if (audio) {
      audio.playbackRate = playbackRate;
      audio.volume = volume;
      const shouldUseExternalAudio =
        voLang === 'hi' ||
        voLang === 'bn' ||
        (voLang === 'en' && (videoStatus === 'fallback' || audioError));
      audio.muted = !shouldUseExternalAudio;
      if (!shouldUseExternalAudio) {
        audio.pause();
      }
    }
  }, [audioError, playbackRate, videoStatus, voLang, volume]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const cleanups: Array<() => void> = [];
    const syncTracks = () => {
      const tracks = video.textTracks;
      let matchedText = '';
      for (let i = 0; i < tracks.length; i += 1) {
        const track = tracks[i];
        const isTarget = captionLang !== 'off' && track.language === captionLang;
        track.mode = isTarget ? 'hidden' : 'disabled';

        if (isTarget) {
          const readActiveCue = () => {
            const cue = track.activeCues?.[0] as VTTCue | undefined;
            setActiveVttCueText(cue?.text ?? '');
          };
          readActiveCue();
          track.addEventListener('cuechange', readActiveCue);
          cleanups.push(() => track.removeEventListener('cuechange', readActiveCue));
          const cue = track.activeCues?.[0] as VTTCue | undefined;
          matchedText = cue?.text ?? '';
        }
      }
      setActiveVttCueText(captionLang === 'off' ? '' : matchedText);
    };

    syncTracks();
    video.textTracks.addEventListener('addtrack', syncTracks);
    return () => {
      video.textTracks.removeEventListener('addtrack', syncTracks);
      cleanups.forEach((fn) => fn());
    };
  }, [captionLang, videoStatus]);

  const handleSelectVoiceover = useCallback(
    (nextLang: VoiceLang) => {
      setVoLang(nextLang);
      if (nextLang !== 'mute' && captionLang !== 'off') {
        setCaptionLang(nextLang);
      }
      setAudioError(false);
      setAudioBlocked(false);

      const video = videoRef.current;
      const audio = audioRef.current;

      if (nextLang === 'mute') {
        if (video) video.muted = true;
        if (audio) {
          audio.muted = true;
          audio.pause();
        }
        return;
      }

      if (nextLang === 'en' && video && videoStatusRef.current !== 'fallback') {
        if (audio) {
          audio.muted = true;
          audio.pause();
        }
        video.muted = false;
        video.volume = volume;
        return;
      }

      // Switching directly inside user click gesture for Hindi / Bengali / Fallback English
      if (video) {
        video.muted = true;
      }
      if (audio) {
        const nextSrc = withBasePath(
          timeline.tracks?.audio?.[nextLang] ?? `/demo/vo_${nextLang}.mp3`
        );
        const targetTime =
          video && videoStatusRef.current !== 'fallback'
            ? video.currentTime
            : currentTimeRef.current;
        const shouldBePlaying =
          (video && videoStatusRef.current !== 'fallback' && !video.paused) ||
          (videoStatusRef.current === 'fallback' && isPlayingRef.current);
        audio.src = nextSrc;
        audio.muted = false;
        audio.volume = volume;
        audio.playbackRate = playbackRateRef.current;
        audio.load();
        const startLoaded = () => {
          try {
            audio.currentTime = targetTime;
          } catch {
            // Ignore until seekable
          }
          if (shouldBePlaying) {
            void audio
              .play()
              .then(() => setAudioBlocked(false))
              .catch(() => setAudioBlocked(true));
          }
        };
        if (audio.readyState >= 2) {
          startLoaded();
        } else {
          audio.addEventListener('canplay', startLoaded, { once: true });
        }
      }
    },
    [captionLang, timeline.tracks?.audio, volume]
  );

  useEffect(() => {
    const audio = audioRef.current;
    const video = videoRef.current;
    if (!audio) return;

    const needsExternalAudio =
      voLang === 'hi' ||
      voLang === 'bn' ||
      (voLang === 'en' && videoStatus === 'fallback');

    if (!needsExternalAudio) {
      audio.pause();
      return;
    }

    // Only reload audio when external audio track changes (never on every currentTime/isPlaying tick)
    if (audioTrackSrc && audio.getAttribute('src') !== audioTrackSrc) {
      audio.src = audioTrackSrc;
      audio.load();
    }

    const syncAtLoad = () => {
      const targetTime =
        video && videoStatusRef.current !== 'fallback'
          ? video.currentTime
          : currentTimeRef.current;
      const shouldBePlaying =
        (video && videoStatusRef.current !== 'fallback' && !video.paused) ||
        (videoStatusRef.current === 'fallback' && isPlayingRef.current);
      try {
        audio.currentTime = targetTime;
      } catch {
        // Ignore until seekable
      }
      audio.muted = false;
      audio.volume = volume;
      audio.playbackRate = playbackRateRef.current;
      if (shouldBePlaying && audio.paused) {
        void audio
          .play()
          .then(() => setAudioBlocked(false))
          .catch(() => setAudioBlocked(true));
      }
    };

    if (audio.readyState >= 2) {
      syncAtLoad();
    }
    audio.addEventListener('canplay', syncAtLoad, { once: true });
    return () => audio.removeEventListener('canplay', syncAtLoad);
  }, [audioTrackSrc, videoStatus, voLang, volume]);

  const playVideoAndAudioSynchronously = useCallback(() => {
    const video = videoRef.current;
    const audio = audioRef.current;
    if (!video || videoStatus === 'fallback') return;

    clearStallWatchdog();
    setIsBuffering(true);
    setAudioBlocked(false);
    const startSampleTime = video.currentTime;

    const useNativeVideoEn = voLang === 'en' && !audioError;
    video.playbackRate = playbackRate;
    video.muted = !useNativeVideoEn;
    if (useNativeVideoEn) {
      video.volume = volume;
    }

    // Trigger external audio synchronously inside the user-click gesture for HI / BN
    if (audio && (voLang === 'hi' || voLang === 'bn')) {
      try {
        if (Math.abs((audio.currentTime || 0) - startSampleTime) > 0.25) {
          audio.currentTime = startSampleTime;
        }
      } catch {
        // Ignore if not yet seekable; canplay handler aligns it
      }
      audio.muted = false;
      audio.playbackRate = playbackRate;
      audio.volume = volume;
      void audio
        .play()
        .then(() => setAudioBlocked(false))
        .catch(() => setAudioBlocked(true));
    } else if (audio) {
      audio.pause();
    }

    const playPromise = video.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          setIsBuffering(false);
          setIsPlaying(true);
          if (useNativeVideoEn) {
            video.muted = false;
            video.volume = volume;
          }
          // Watchdog: if video fails to advance any frame within 2200ms (e.g. locked codec), switch smoothly to animated storyboard + voiceover
          stallWatchdogRef.current = window.setTimeout(() => {
            const v = videoRef.current;
            if (v && !v.paused && Math.abs(v.currentTime - startSampleTime) < 0.08) {
              v.pause();
              setVideoStatus('fallback');
              setIsPlaying(true);
            }
          }, 2200);
        })
        .catch(() => {
          setIsBuffering(false);
          setVideoStatus('fallback');
          setIsPlaying(true);
        });
    }
  }, [audioError, clearStallWatchdog, playbackRate, videoStatus, voLang, volume]);

  const handleTogglePlay = useCallback(() => {
    const video = videoRef.current;
    if (video && videoStatus !== 'fallback') {
      if (video.paused || video.ended) {
        playVideoAndAudioSynchronously();
      } else {
        clearStallWatchdog();
        video.pause();
        audioRef.current?.pause();
        setIsPlaying(false);
      }
      return;
    }

    setIsPlaying((prev) => {
      const next = !prev;
      if (!next) {
        audioRef.current?.pause();
      } else if (audioRef.current && voLang !== 'mute') {
        void audioRef.current.play().catch(() => {});
      }
      return next;
    });
  }, [clearStallWatchdog, playVideoAndAudioSynchronously, videoStatus, voLang]);

  const handleSeekToTime = useCallback(
    (targetSec: number, autoPlay = false) => {
      const clamped = Math.max(0, Math.min(targetSec, totalDuration));
      setCurrentTime(clamped);

      const video = videoRef.current;
      const audio = audioRef.current;
      if (video && videoStatus !== 'fallback') {
        try {
          video.currentTime = clamped;
        } catch {
          // Will clamp once metadata arrives
        }
        if (audio && voLang !== 'mute') {
          try {
            audio.currentTime = clamped;
          } catch {
            // Audio not yet seekable
          }
        }
        if (autoPlay) {
          playVideoAndAudioSynchronously();
        }
      } else {
        if (audio && voLang !== 'mute') {
          try {
            audio.currentTime = clamped;
          } catch {
            // Ignore
          }
        }
        if (autoPlay) {
          setIsPlaying(true);
        }
      }
    },
    [playVideoAndAudioSynchronously, totalDuration, videoStatus, voLang]
  );

  const handleSelectChapter = useCallback(
    (chapter: TimelineChapter) => {
      handleSeekToTime(chapter.startSec, true);
    },
    [handleSeekToTime]
  );

  const handleRestart = useCallback(() => {
    handleSeekToTime(0, true);
  }, [handleSeekToTime]);

  const handleVideoLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;
    setVideoStatus((prev) => (prev === 'fallback' ? 'fallback' : 'ready'));
    if (Number.isFinite(video.duration) && video.duration > 0) {
      setDuration(video.duration);
    }
  };

  const handleVideoTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || isScrubbingRef.current || videoStatus === 'fallback') return;
    if (video.currentTime > 0.05) {
      clearStallWatchdog();
      setIsBuffering(false);
    }
    setCurrentTime(video.currentTime);

    const audio = audioRef.current;
    if (audio && (voLang === 'hi' || voLang === 'bn') && !video.paused) {
      if (Math.abs((audio.currentTime || 0) - video.currentTime) > 0.25) {
        try {
          audio.currentTime = video.currentTime;
        } catch {
          // Ignore until metadata loads
        }
      }
      if (audio.paused && audio.readyState >= 2) {
        audio.muted = false;
        audio.volume = volume;
        void audio
          .play()
          .then(() => setAudioBlocked(false))
          .catch(() => setAudioBlocked(true));
      }
    } else if (voLang === 'en' && !video.paused && video.muted && !audioError) {
      video.muted = false;
      video.volume = volume;
    }
  };

  const handleVideoPlay = () => {
    setIsPlaying(true);
    setIsBuffering(false);
  };

  const handleVideoPause = () => {
    clearStallWatchdog();
    setIsBuffering(false);
    if (videoStatus !== 'fallback') {
      setIsPlaying(false);
      audioRef.current?.pause();
    }
  };

  const handleVideoEnded = () => {
    clearStallWatchdog();
    setIsPlaying(false);
    audioRef.current?.pause();
  };

  const handleVideoSeeked = () => {
    const video = videoRef.current;
    const audio = audioRef.current;
    if (video && audio && voLang !== 'mute') {
      try {
        audio.currentTime = video.currentTime;
      } catch {
        // Ignore if not loaded
      }
    }
  };

  const handleVideoRateChange = () => {
    const video = videoRef.current;
    if (!video) return;
    setPlaybackRate(video.playbackRate);
    if (audioRef.current) {
      audioRef.current.playbackRate = video.playbackRate;
    }
  };

  const displayedCaption = useMemo(() => {
    if (captionLang === 'off') return '';
    if (activeVttCueText.trim()) return activeVttCueText.trim();

    const cues = activeChapter.cues ?? [];
    const matchingCue = cues.find(
      (cue) => currentTime >= cue.startSec && currentTime < cue.endSec
    );
    if (matchingCue) {
      return matchingCue[captionLang] || matchingCue.en;
    }
    return activeChapter.captions[captionLang] || activeChapter.captions.en;
  }, [activeChapter, activeVttCueText, captionLang, currentTime]);

  const progressPct = Math.min(100, Math.max(0, (currentTime / totalDuration) * 100));
  const idPrefix = variant === 'landing' ? 'landing-demo' : 'demo';

  const handleScrubPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverPreview({
      timeSec: pct * totalDuration,
      pct: pct * 100,
    });
  };

  const activeStoryboardImage = withBasePath(
    activeChapter.screenshotFiles?.[0] ?? '/demo/poster.jpg'
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
      {/* Left 8 cols: Uncropped 16:10 Theater (with zero-interrupt Cinema Expand / Fullscreen) + Dense Shadcn Control Toolbar */}
      <div className="lg:col-span-8 flex flex-col">
        {isCinemaExpanded && <div className="aspect-[16/10] w-full rounded-2xl bg-slate-100/70 border border-slate-200" aria-hidden="true" />}
        <div
          ref={theaterShellRef}
          onClick={(e) => {
            if (isCinemaExpanded && e.target === e.currentTarget) {
              setIsCinemaExpanded(false);
            }
          }}
          className={
            isFullscreen
              ? 'w-full h-full bg-[#050a14] p-4 sm:p-6 flex flex-col justify-center overflow-y-auto'
              : isCinemaExpanded
              ? 'fixed inset-0 z-50 bg-[#050a14]/92 backdrop-blur-md p-3 sm:p-6 flex flex-col items-center justify-center overflow-y-auto'
              : 'flex flex-col gap-3 h-full'
          }
        >
          <div className={isCinemaExpanded || isFullscreen ? 'w-full max-w-5xl mx-auto flex flex-col gap-3' : 'flex flex-col gap-3'}>
            <div className="rounded-2xl bg-[#0A0D14] border-2 border-slate-800 shadow-lg overflow-hidden text-white">
              {/* Compact Obsidian Status HUD */}
              <div className="px-3.5 py-2 border-b border-slate-800 flex items-center justify-between gap-2 bg-[#07111e]">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      isPlaying ? 'bg-emerald-400 animate-pulse' : 'bg-sky-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-300 shrink-0">
                    Ch {String(activeChapterIndex + 1).padStart(2, '0')}/{chapters.length}
                  </span>
                  <span className="text-xs font-bold text-white truncate">
                    {activeChapter.titles[scriptLangForText] || activeChapter.titles.en}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {activeChapter.claimLabel && (
                    <span className="hidden sm:inline-flex rounded-full bg-slate-800 border border-slate-600 px-2 py-0.5 text-[10px] font-bold text-sky-200 whitespace-nowrap">
                      {activeChapter.claimLabel}
                    </span>
                  )}
                  <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                    {formatTime(currentTime)} / {formatTime(totalDuration)}
                  </span>
                  <button
                    type="button"
                    onClick={handleToggleCinema}
                    aria-label={isCinemaExpanded ? 'Exit expanded video view' : 'Expand video view'}
                    title={isCinemaExpanded ? 'Exit Expanded View (Esc)' : 'Expand Video View'}
                    className="min-h-[30px] px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-extrabold text-sky-200 inline-flex items-center gap-1 transition cursor-pointer"
                  >
                    {isCinemaExpanded ? (
                      <>
                        <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Exit</span>
                      </>
                    ) : (
                      <>
                        <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Expand</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleFullscreen}
                    aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                    title={isFullscreen ? 'Exit Fullscreen' : 'Browser Fullscreen'}
                    className="min-h-[30px] px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-extrabold text-slate-200 inline-flex items-center gap-1 transition cursor-pointer"
                  >
                    <Expand className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{isFullscreen ? 'Windowed' : 'Fullscreen'}</span>
                  </button>
                </div>
              </div>

              {/* 16:10 Uncropped Full-Frame Video Stage */}
              <div className="relative bg-[#07111e]">
                <video
                  ref={videoRef}
                  width={1280}
                  height={800}
                  poster={posterSrc}
                  preload="auto"
                  playsInline
                  muted={voLang !== 'en' || videoStatus === 'fallback'}
                  onClick={handleTogglePlay}
                  onLoadedMetadata={handleVideoLoadedMetadata}
                  onLoadedData={handleVideoLoadedMetadata}
                  onCanPlay={handleVideoLoadedMetadata}
                  onTimeUpdate={handleVideoTimeUpdate}
                  onPlaying={handleVideoPlay}
                  onPause={handleVideoPause}
                  onEnded={handleVideoEnded}
                  onSeeked={handleVideoSeeked}
                  onRateChange={handleVideoRateChange}
                  aria-label="MediKiosk 2.0 and MediVoyage Remotion Guided Walkthrough Video"
                  className={
                    videoStatus === 'fallback'
                      ? 'sr-only'
                      : isCinemaExpanded || isFullscreen
                      ? 'max-h-[68vh] w-auto max-w-full aspect-[16/10] mx-auto block bg-[#07111e] object-contain cursor-pointer'
                      : 'w-full h-auto aspect-[16/10] block bg-[#07111e] object-contain cursor-pointer'
                  }
                >
              <source src={mp4Src} type="video/mp4" />
              <source
                src={webmSrc}
                type="video/webm"
                onError={() => {
                  setIsBuffering(false);
                  setVideoStatus('fallback');
                }}
              />
              <track kind="captions" src={captionTracks.en} srcLang="en" label="English" />
              <track kind="captions" src={captionTracks.hi} srcLang="hi" label="हिन्दी" />
              <track kind="captions" src={captionTracks.bn} srcLang="bn" label="বাংলা" />
            </video>

            {/* Unobstructed Play Badge Overlay when Paused */}
            {videoStatus !== 'fallback' && !isPlaying && (
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label="Play walkthrough video"
                className="absolute inset-0 m-auto w-16 h-16 rounded-full bg-[#0A0D14]/88 hover:bg-blue-700 text-white border-2 border-sky-400/80 shadow-2xl flex items-center justify-center transition transform hover:scale-105 cursor-pointer"
              >
                <Play className="w-7 h-7 fill-white text-white ml-0.5" aria-hidden="true" />
              </button>
            )}

            <audio
              ref={audioRef}
              src={audioTrackSrc}
              preload="auto"
              onError={() => setAudioError(true)}
              aria-hidden="true"
            />

            {/* Animated Storyboard Fallback Stage if a restricted webview/sandbox fails video decoding */}
            {videoStatus === 'fallback' && (
              <div
                onClick={handleTogglePlay}
                className="aspect-video w-full relative overflow-hidden bg-[#07111e] cursor-pointer select-none"
              >
                <img
                  src={activeStoryboardImage}
                  alt={activeChapter.titles.en}
                  className="w-full h-full object-cover opacity-95 transition-transform duration-700"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0A0D14] via-[#0A0D14]/85 to-transparent p-4 flex items-end justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/20 border border-sky-400/40 px-2.5 py-0.5 text-[10px] font-bold text-sky-200 mb-1">
                      {String(activeChapterIndex + 1).padStart(2, '0')} / {chapters.length} ·{' '}
                      {activeChapter.route}
                    </span>
                    <h4 className="text-sm sm:text-base font-black text-white">
                      {activeChapter.titles[scriptLangForText] || activeChapter.titles.en}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(activeChapter.route);
                    }}
                    className="min-h-[38px] px-3 py-1 rounded-xl bg-white text-[#0A0D14] text-xs font-extrabold shrink-0 cursor-pointer"
                  >
                    {activeChapter.deepLinkLabel ?? `Open ${activeChapter.route}`}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Interactive Scrubber with Chapter Ticks & Hover Chapter Thumbnail */}
          <div
            className="relative px-3.5 py-2.5 bg-[#07111e] border-t border-slate-800"
            onPointerMove={handleScrubPointerMove}
            onPointerLeave={() => {
              if (!isScrubbingRef.current) setHoverPreview(null);
            }}
          >
            {hoverPreview && hoverChapterInfo && (
              <div
                aria-hidden="true"
                style={{
                  left: `clamp(96px, ${hoverPreview.pct}%, calc(100% - 96px))`,
                }}
                className="pointer-events-none absolute -top-32 -translate-x-1/2 z-30 w-48 rounded-xl bg-[#0A0D14] border-2 border-sky-400/70 shadow-2xl overflow-hidden"
              >
                {hoverChapterInfo.chapter.screenshotFiles?.[0] && (
                  <img
                    src={withBasePath(hoverChapterInfo.chapter.screenshotFiles[0])}
                    alt=""
                    className="w-full h-24 object-cover border-b border-slate-700"
                  />
                )}
                <div className="px-2 py-1 flex items-center justify-between gap-1 text-[10px]">
                  <span className="font-mono font-black text-sky-300">
                    {formatTime(hoverPreview.timeSec)}
                  </span>
                  <span className="truncate font-bold text-white">
                    {hoverChapterInfo.chapter.titles[scriptLangForText] ||
                      hoverChapterInfo.chapter.titles.en}
                  </span>
                </div>
              </div>
            )}

            <div className="relative flex items-center gap-3">
              <div className="relative flex-1 flex items-center h-6">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 h-2 rounded-full bg-slate-800 overflow-hidden"
                >
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 to-blue-500 transition-[width] duration-75"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                {chapters.slice(1).map((ch) => (
                  <span
                    key={ch.id}
                    aria-hidden="true"
                    style={{ left: `${(ch.startSec / totalDuration) * 100}%` }}
                    className="pointer-events-none absolute w-0.5 h-3 bg-white/40 z-10"
                  />
                ))}
                <label htmlFor={`${idPrefix}-timeline-scrubber`} className="sr-only">
                  Demo walkthrough timeline position
                </label>
                <input
                  id={`${idPrefix}-timeline-scrubber`}
                  type="range"
                  min={0}
                  max={totalDuration}
                  step={0.1}
                  value={Math.min(currentTime, totalDuration)}
                  onPointerDown={() => {
                    isScrubbingRef.current = true;
                  }}
                  onPointerUp={() => {
                    isScrubbingRef.current = false;
                    setHoverPreview(null);
                  }}
                  onBlur={() => {
                    isScrubbingRef.current = false;
                    setHoverPreview(null);
                  }}
                  onChange={(e) => {
                    const nextSec = Number(e.target.value);
                    setHoverPreview({
                      timeSec: nextSec,
                      pct: (nextSec / totalDuration) * 100,
                    });
                    handleSeekToTime(nextSec, false);
                  }}
                  className="relative z-20 w-full accent-sky-400 cursor-pointer opacity-90"
                />
              </div>

              <span className="font-mono text-[11px] font-bold text-slate-300 shrink-0 w-9 text-right tabular-nums">
                {Math.round(progressPct)}%
              </span>
            </div>
          </div>

          {/* Live Accessible Caption Bar */}
          <div className="px-3.5 py-2 bg-[#050b14] border-t border-slate-800 min-h-[46px] flex items-center justify-center">
            {captionLang === 'off' ? (
              <p className="text-[11px] text-slate-400 font-medium">
                Captions off · Choose English, हिन्दी, or বাংলা below
              </p>
            ) : (
              <div
                role="status"
                aria-live="polite"
                lang={captionLang}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900/95 border border-sky-500/35 px-3 py-1 text-center max-w-full"
              >
                <span className="rounded bg-sky-500/20 border border-sky-400/40 px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-sky-300 shrink-0">
                  {captionLang.toUpperCase()}
                </span>
                <p className="text-xs font-semibold text-white leading-snug">
                  {displayedCaption}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* ─── Dense Shadcn Segmented Studio Control Deck (Zero Awkward Whitespace) ─── */}
        <div className="rounded-2xl bg-white border border-slate-200/90 p-3 shadow-xs space-y-2.5">
          {/* Row 1: Transport + Segmented Playback Speed + WCAG Volume */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#0A0D14] hover:bg-blue-950 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
                    <span>{isBuffering ? 'Loading...' : 'Pause'}</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                    <span>Play Demo</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleRestart}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-[#0A0D14] border border-slate-200 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
                <span>Restart</span>
              </button>

              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-slate-100/80 border border-slate-200 px-2.5 py-1.5 text-[11px] font-mono font-bold text-slate-700">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-600" aria-hidden="true" />
                {formatTime(currentTime)} / {formatTime(totalDuration)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Segmented Speed Control */}
              <div
                className="inline-flex items-center rounded-xl bg-slate-100/90 border border-slate-200 p-0.5"
                role="group"
                aria-label="Playback speed"
              >
                <Gauge className="w-3.5 h-3.5 text-slate-500 mx-1.5 shrink-0" aria-hidden="true" />
                {SPEED_OPTIONS.map((rate) => {
                  const active = playbackRate === rate;
                  return (
                    <button
                      key={rate}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPlaybackRate(rate)}
                      className={`min-h-[34px] px-2 py-1 rounded-lg text-[11px] font-extrabold font-mono transition cursor-pointer ${
                        active
                          ? 'bg-white text-[#0A0D14] shadow-2xs ring-1 ring-slate-200'
                          : 'text-slate-600 hover:text-[#0A0D14]'
                      }`}
                    >
                      {rate}x
                    </button>
                  );
                })}
              </div>

              {/* WCAG 1.4.2 Volume Slider */}
              <div className="flex items-center gap-1.5 rounded-xl bg-slate-100/90 border border-slate-200 px-2 py-0.5">
                <button
                  type="button"
                  aria-pressed={voLang === 'mute'}
                  onClick={() => handleSelectVoiceover(voLang === 'mute' ? 'en' : 'mute')}
                  aria-label={voLang === 'mute' ? 'Unmute voiceover' : 'Mute voiceover'}
                  className="min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center text-[#0A0D14] hover:bg-white transition cursor-pointer"
                >
                  {voLang === 'mute' || volume === 0 ? (
                    <VolumeX className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                  )}
                </button>
                <label
                  htmlFor={`${idPrefix}-vo-volume`}
                  className="text-[11px] font-extrabold text-slate-700 whitespace-nowrap"
                >
                  VO
                </label>
                <input
                  id={`${idPrefix}-vo-volume`}
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={voLang === 'mute' ? 0 : volume}
                  onChange={(e) => {
                    const nextVol = Number(e.target.value);
                    setVolume(nextVol);
                    if (nextVol > 0 && voLang === 'mute') {
                      handleSelectVoiceover('en');
                    }
                  }}
                  className="w-16 sm:w-20 accent-blue-700 cursor-pointer"
                />
                <span className="font-mono text-[11px] font-bold text-slate-700 w-8 text-right tabular-nums">
                  {voLang === 'mute' ? '0%' : `${Math.round(volume * 100)}%`}
                </span>
              </div>

              {audioBlocked && voLang !== 'mute' && (
                <button
                  type="button"
                  onClick={() => {
                    setAudioBlocked(false);
                    if (voLang === 'en' && videoRef.current && videoStatus !== 'fallback') {
                      videoRef.current.muted = false;
                      videoRef.current.volume = volume;
                    } else if (audioRef.current) {
                      audioRef.current.muted = false;
                      audioRef.current.volume = volume;
                      void audioRef.current.play().catch(() => {});
                    }
                  }}
                  className="min-h-[36px] px-2.5 py-1 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 text-[11px] font-extrabold transition cursor-pointer"
                >
                  Tap for Voice
                </button>
              )}
            </div>
          </div>

          {/* Row 2: Segmented Voiceover Language + Captions + Gallery CTA */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex flex-wrap items-center gap-0.5 rounded-xl bg-slate-100/90 border border-slate-200 p-0.5"
                role="group"
                aria-label="Voiceover language"
              >
                <span className="inline-flex items-center gap-1 px-2 text-[11px] font-extrabold text-slate-600">
                  <Volume2 className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                  Voice
                </span>
                {VOICEOVER_OPTIONS.map((opt) => {
                  const active = voLang === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      lang={opt.langAttr}
                      aria-pressed={active}
                      onClick={() => handleSelectVoiceover(opt.id)}
                      className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                        active
                          ? 'bg-[#0A0D14] text-white shadow-2xs'
                          : 'text-slate-700 hover:bg-white hover:text-[#0A0D14]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <div
                className="inline-flex flex-wrap items-center gap-0.5 rounded-xl bg-slate-100/90 border border-slate-200 p-0.5"
                role="group"
                aria-label="Captions language"
              >
                <span className="inline-flex items-center gap-1 px-2 text-[11px] font-extrabold text-slate-600">
                  <Captions className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  CC
                </span>
                {CAPTION_OPTIONS.map((opt) => {
                  const active = captionLang === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      lang={opt.langAttr}
                      aria-pressed={active}
                      onClick={() => setCaptionLang(opt.id)}
                      className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                        active
                          ? 'bg-blue-700 text-white shadow-2xs'
                          : 'text-slate-700 hover:bg-white hover:text-[#0A0D14]'
                      }`}
                    >
                      {opt.short}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleToggleCinema}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0A0D14] border border-slate-200 text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
              >
                {isCinemaExpanded ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                    <span>Exit Expand</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                    <span>Expand Video</span>
                  </>
                )}
              </button>

              {variant === 'landing' && onExpandFullTheater && !isCinemaExpanded && !isFullscreen && (
                <button
                  type="button"
                  onClick={onExpandFullTheater}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-950 border border-sky-200 text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                >
                  <Expand className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                  <span>Full Gallery &amp; Specs</span>
                </button>
              )}
            </div>
          </div>
        </div>
          </div>
        </div>
      </div>

      {/* Right 4 cols: Height-Matched Interactive 8-Chapter Selector (Zero Void Gap) */}
      <aside
        aria-label="Interactive walkthrough chapters"
        className="lg:col-span-4 rounded-2xl bg-white border border-slate-200/90 p-3.5 shadow-xs flex flex-col justify-between gap-2.5 h-full"
      >
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 shrink-0">
          <div>
            <h3 className="text-sm font-black text-[#0A0D14]">8 Guided Chapters</h3>
            <p className="text-[11px] text-slate-600 font-medium">Click any step to jump or launch</p>
          </div>
          <span className="rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-[11px] font-extrabold text-sky-900 tabular-nums">
            {formatTime(totalDuration)}
          </span>
        </div>

        <ol className="flex-1 overflow-y-auto space-y-1.5 pr-1" aria-label="Walkthrough chapters">
          {chapters.map((ch, idx) => {
            const isActive = idx === activeChapterIndex;
            const Icon = getChapterIcon(ch.id);
            const compactBadge = (ch.claimLabel ?? 'Local')
              .replace('Mock / Simulated · Track B', 'Track B · Mock')
              .replace('Local · Mock / Simulated', 'Local · Mock')
              .replace('Local · Provider-capable', 'Local · AI');
            return (
              <li
                key={ch.id}
                className={`rounded-xl border p-2 transition flex items-center justify-between gap-2 ${
                  isActive
                    ? 'bg-sky-50/90 border-blue-500 ring-1 ring-blue-500/30'
                    : 'bg-slate-50/70 border-slate-200 hover:border-sky-300 hover:bg-white'
                }`}
              >
                <button
                  type="button"
                  aria-current={isActive ? 'step' : undefined}
                  onClick={() => handleSelectChapter(ch)}
                  className="text-left flex-1 min-w-0 min-h-[42px] flex items-center gap-2 cursor-pointer rounded-lg focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <span
                    className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${
                      isActive
                        ? 'bg-[#0A0D14] text-sky-300 border-slate-800'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-[10px]">
                      <span className="font-mono font-black text-blue-700">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="font-mono text-slate-500">
                        {formatTime(ch.startSec)}
                      </span>
                      <span
                        className={`rounded-full border px-1.5 py-0 text-[9px] font-extrabold whitespace-nowrap shrink-0 ${getClaimBadgeClass(
                          ch.claimLabel
                        )}`}
                      >
                        {compactBadge}
                      </span>
                    </span>
                    <span
                      className="block text-xs font-extrabold text-[#0A0D14] truncate mt-0.5"
                      lang={scriptLangForText}
                    >
                      {ch.titles[scriptLangForText] || ch.titles.en}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate(ch.route)}
                  className="min-h-[36px] px-2 py-1 rounded-lg text-[11px] font-extrabold text-blue-700 hover:text-blue-950 hover:bg-sky-100 inline-flex items-center gap-0.5 shrink-0 transition cursor-pointer whitespace-nowrap"
                >
                  <span>{ch.deepLinkLabel ?? 'Open'}</span>
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ol>

        {variant === 'landing' && onExpandFullTheater && (
          <button
            type="button"
            onClick={onExpandFullTheater}
            className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#0A0D14] hover:bg-blue-950 text-white text-xs font-extrabold flex items-center justify-center gap-2 shrink-0 transition cursor-pointer"
          >
            <span>Open Full Gallery &amp; Specs</span>
            <ArrowRight className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
          </button>
        )}
      </aside>
    </div>
  );
}
