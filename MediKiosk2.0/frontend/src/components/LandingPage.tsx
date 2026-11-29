import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bot,
  Building2,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Compass,
  FileText,
  HeartPulse,
  LockKeyhole,
  MessageCircle,
  PlayCircle,
  ShieldCheck,
  Stethoscope,
  Users,
  WifiOff,
} from 'lucide-react';
import {
  createEcgState,
  drawEcgGrid,
  getEcgRhythmMetrics,
  sampleEcgDetailedAtTime,
  updateEcgState,
  type EcgRhythm,
} from '../utils/ecgWaveform';
import { INDIA_SVG_MAP } from './medivoyage/indiaMapData';
import { clearAuthEndpointOffline, safeFetchJson } from '../utils/apiFallback';
import { GuidedDemoTheater } from './demo/GuidedDemoTheater';

interface LandingPageProps {
  onStartKiosk: () => void;
  onOpenClinician: () => void;
  onOpenHeartViewer?: () => void;
  onOpenAssistant?: () => void;
  onOpenDemo?: () => void;
}

const JOURNEY_STEPS = [
  {
    number: '01',
    title: 'Screen',
    description: 'CardioVision & NEWS2 capture pre-intake physiological signals locally.',
    icon: HeartPulse,
    accent: 'border-rose-200 bg-rose-50 text-rose-700',
  },
  {
    number: '02',
    title: 'Intake',
    description: '7-step touch, voice, ABHA QR, and body map workflow captures structured patient history.',
    icon: MessageCircle,
    accent: 'border-sky-200 bg-sky-50 text-sky-700',
  },
  {
    number: '03',
    title: 'Explain',
    description: 'AyushSathi explains factors in 11+ languages with screening-only clarity.',
    icon: ClipboardCheck,
    accent: 'border-violet-200 bg-violet-50 text-violet-700',
  },
  {
    number: '04',
    title: 'Route',
    description: 'Candidate department & PM-JAY corridors stay non-binding pending review.',
    icon: Stethoscope,
    accent: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  },
  {
    number: '05',
    title: 'Follow up',
    description: 'Clinician queue preserves structured handoff, vitals, and next local step.',
    icon: Users,
    accent: 'border-amber-200 bg-amber-50 text-amber-700',
  },
];

const TRUST_BADGES = [
  'Synthetic demo records only',
  'Clinician review remains required',
  'Offline-first resilient architecture',
  'Zero-PHI external egress boundary',
];

interface ClinicalServiceItem {
  id: string;
  route: string;
  title: string;
  category: string;
  description: string;
  badge: string;
  actionText: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
  iconTone: string;
  borderAccent: string;
}

const CLINICAL_SERVICES: ClinicalServiceItem[] = [
  {
    id: 'kiosk',
    route: '/kiosk',
    title: 'Patient Kiosk Intake',
    category: 'Triage & Body Map',
    description:
      '7-step touch & voice check-in with ABHA Scan & Share, NEWS2 vitals, and interactive 2D/3D body map.',
    badge: '11+ Languages',
    actionText: 'Open /kiosk',
    icon: MessageCircle,
    iconTone: 'bg-sky-50 text-sky-700 border-sky-200',
    borderAccent: 'hover:border-sky-400',
  },
  {
    id: 'heart-viewer',
    route: '/heart-viewer',
    title: '3D Heart & Lead II ECG',
    category: 'CardioVision Track B',
    description:
      'Interactive anatomical 3D heart simulator (WebGPU/WebGL2) with coronary flow & live ECG.',
    badge: '3D PBR Model',
    actionText: 'Open /heart-viewer',
    icon: HeartPulse,
    iconTone: 'bg-rose-50 text-rose-700 border-rose-200',
    borderAccent: 'hover:border-rose-400',
  },
  {
    id: 'multidisease',
    route: '/multidisease',
    title: 'Multi-Disease Screening',
    category: 'Calibrated Risk Aid',
    description:
      'Pre-intake screening overlays across Cardiovascular, Diabetes, Anemia, Stroke & COPD with safety vetoes.',
    badge: 'Multi-Organ',
    actionText: 'Open /multidisease',
    icon: Activity,
    iconTone: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    borderAccent: 'hover:border-indigo-400',
  },
  {
    id: 'medivoyage',
    route: '/medivoyage',
    title: 'PM-JAY & MediVoyage Hubs',
    category: 'Care Corridors',
    description:
      'Explore 14 Indian quaternary hospital hubs, treatment packages, and Ayushman Bharat cashless corridors.',
    badge: '14 Hubs',
    actionText: 'Open /medivoyage',
    icon: Compass,
    iconTone: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    borderAccent: 'hover:border-emerald-400',
  },
  {
    id: 'queue',
    route: '/queue',
    title: 'Clinician Triage Console',
    category: 'Doctor Handoff',
    description:
      'Prioritized FHIR-shaped patient queue with NEWS2 acuity badges, surge radar, and emergency overrides.',
    badge: 'NEWS2 Priority',
    actionText: 'Open /queue',
    icon: Stethoscope,
    iconTone: 'bg-amber-50 text-amber-800 border-amber-200',
    borderAccent: 'hover:border-amber-400',
  },
  {
    id: 'community',
    route: '/community',
    title: 'Community Hospital Insights Hub',
    category: 'Verified Family Guidance',
    description:
      'Compare district vs Kolkata hospital capabilities, cost transparency, verified patient experiences & AI decision briefs.',
    badge: 'Anti-Bot + AI',
    actionText: 'Open /community',
    icon: ShieldCheck,
    iconTone: 'bg-teal-50 text-teal-800 border-teal-200',
    borderAccent: 'hover:border-teal-500',
  },
  {
    id: 'hospital-portal',
    route: '/hospitals/portal',
    title: 'Hospital & Provider Portal',
    category: 'Operations Desk',
    description:
      'Hospital onboarding, referral inbox, quote builder, and clinical corridor appointment coordination.',
    badge: 'Provider Desk',
    actionText: 'Open /hospitals/portal',
    icon: Building2,
    iconTone: 'bg-blue-50 text-blue-700 border-blue-200',
    borderAccent: 'hover:border-blue-500',
  },
  {
    id: 'community-hub',
    route: '/community',
    title: 'Verified Community Hospital Hub',
    category: 'Bengal Corridor',
    description:
      'Compare District vs. Kolkata hospitals, Swasthya Sathi / PM-JAY cashless honor rates, and AI family briefs.',
    badge: 'Live Insights',
    actionText: 'Open /community',
    icon: ShieldCheck,
    iconTone: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    borderAccent: 'hover:border-emerald-500',
  },
];

const RHYTHM_PRESETS: Array<{ id: EcgRhythm; label: string; bpm: number }> = [
  { id: 'normal', label: 'Normal Sinus', bpm: 72 },
  { id: 'sinus_tachy', label: 'Sinus Tachy', bpm: 118 },
  { id: 'stemi', label: 'STEMI Alert', bpm: 86 },
];

/**
 * Live Mini Lead II ECG Oscilloscope Card powered by shared ecgWaveform.ts synthesizer.
 */
function LiveMiniEcgCard({ onOpenHeartViewer }: { onOpenHeartViewer?: () => void }) {
  const [selectedRhythm, setSelectedRhythm] = useState<EcgRhythm>('normal');
  const [liveBpm, setLiveBpm] = useState<number>(72);
  const liveBpmRef = useRef<number>(72);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ecgStateRef = useRef(createEcgState({ rhythm: 'normal', bpm: 72 }));

  const handleSelectRhythm = (preset: { id: EcgRhythm; bpm: number }) => {
    setSelectedRhythm(preset.id);
    setLiveBpm(preset.bpm);
    liveBpmRef.current = preset.bpm;
    ecgStateRef.current = updateEcgState(ecgStateRef.current, {
      rhythm: preset.id,
      bpm: preset.bpm,
    });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    const startMs = performance.now();

    const renderFrame = (nowMs: number) => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(280, Math.floor(rect.width));
      const height = 132;

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Obsidian medical scope backdrop
      ctx.fillStyle = '#0A0D14';
      ctx.fillRect(0, 0, width, height);

      drawEcgGrid(ctx, width, height, { theme: 'dark', minorPx: 8, majorEvery: 5 });

      const tNow = prefersReducedMotion ? 2.4 : (nowMs - startMs) / 1000;
      const windowSec = 3.2;
      const baseLineY = height * 0.64;
      const pxPerMv = height * 0.34;
      const state = ecgStateRef.current;

      const latestSample = sampleEcgDetailedAtTime(tNow, state);
      if (Math.abs(latestSample.effectiveBpm - liveBpmRef.current) >= 2 && !prefersReducedMotion) {
        liveBpmRef.current = latestSample.effectiveBpm;
        setLiveBpm(latestSample.effectiveBpm);
      }

      // Draw continuous Lead II trace
      const traceColor =
        state.rhythm === 'stemi'
          ? '#FB7185'
          : state.rhythm === 'sinus_tachy'
          ? '#FBBF24'
          : '#34D399';

      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = traceColor;
      ctx.shadowColor = traceColor;
      ctx.shadowBlur = 6;
      ctx.beginPath();

      const stepPx = 2;
      for (let x = 0; x <= width; x += stepPx) {
        const tSample = tNow - ((width - x) / width) * windowSec;
        const mv = sampleEcgDetailedAtTime(tSample, state).voltageMv;
        const y = baseLineY - mv * pxPerMv;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Glowing lead cursor dot on right edge
      const headY = baseLineY - latestSample.voltageMv * pxPerMv;
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(width - 4, headY, 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [selectedRhythm]);

  const metrics = getEcgRhythmMetrics(selectedRhythm, liveBpm);

  return (
    <div className="rounded-3xl bg-white border-2 border-sky-200/80 shadow-lg ring-1 ring-blue-500/10 overflow-hidden text-[#0A0D14]">
      {/* Obsidian Telemetry Header */}
      <div className="px-4 py-3.5 bg-[#0A0D14] text-white flex items-center justify-between gap-3 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <span
            className={`w-2.5 h-2.5 rounded-full animate-pulse ${
              metrics.severity === 'critical'
                ? 'bg-rose-500'
                : metrics.severity === 'caution'
                ? 'bg-amber-400'
                : 'bg-emerald-400'
            }`}
          />
          <div>
            <div className="text-xs font-extrabold tracking-wide uppercase text-sky-300">
              Live Lead II ECG Telemetry
            </div>
            <div className="text-[11px] text-slate-300 font-medium">{metrics.label}</div>
          </div>
        </div>

        <div className="text-right">
          <div className="font-mono text-xl font-black text-emerald-400 leading-none">
            {liveBpm} <span className="text-[11px] font-bold text-slate-300">BPM</span>
          </div>
          <div className="text-[10px] font-mono text-slate-400 mt-0.5">25 mm/s · 10 mm/mV</div>
        </div>
      </div>

      {/* Live Oscilloscope Canvas */}
      <div className="bg-[#0A0D14] px-3 pb-3 pt-1">
        <canvas
          ref={canvasRef}
          className="w-full h-[132px] rounded-xl border border-slate-800 block"
          aria-label={`Live Lead II ECG waveform preview showing ${metrics.label} at ${liveBpm} BPM`}
        />
      </div>

      {/* Clinical Interval Strip + Rhythm Switcher */}
      <div className="p-4 space-y-3 bg-white">
        <div className="grid grid-cols-4 gap-2 text-center">
          <div className="rounded-xl bg-sky-50/55 border border-sky-100 p-2">
            <div className="text-[10px] font-bold uppercase text-sky-700">PR</div>
            <div className="text-xs font-black font-mono text-[#0A0D14] mt-0.5">
              {metrics.prIntervalMs}
            </div>
          </div>
          <div className="rounded-xl bg-indigo-50/55 border border-indigo-100 p-2">
            <div className="text-[10px] font-bold uppercase text-indigo-700">QRS</div>
            <div className="text-xs font-black font-mono text-[#0A0D14] mt-0.5">
              {metrics.qrsDurationMs}
            </div>
          </div>
          <div className="rounded-xl bg-emerald-50/55 border border-emerald-100 p-2">
            <div className="text-[10px] font-bold uppercase text-emerald-700">QTc</div>
            <div className="text-xs font-black font-mono text-[#0A0D14] mt-0.5">
              {metrics.qtcIntervalMs}
            </div>
          </div>
          <div
            className={`rounded-xl border p-2 ${
              metrics.severity === 'critical'
                ? 'bg-rose-50/70 border-rose-200'
                : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div
              className={`text-[10px] font-bold uppercase ${
                metrics.severity === 'critical' ? 'text-rose-700' : 'text-slate-600'
              }`}
            >
              ST Dev
            </div>
            <div
              className={`text-xs font-black font-mono mt-0.5 ${
                metrics.severity === 'critical' ? 'text-rose-700' : 'text-[#0A0D14]'
              }`}
            >
              {metrics.stDeviationMm}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            {RHYTHM_PRESETS.map((preset) => {
              const active = selectedRhythm === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectRhythm(preset)}
                  aria-pressed={active}
                  className={`min-h-[44px] px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-600/30 ${
                    active
                      ? 'bg-[#0A0D14] text-white border-blue-500/50 ring-2 ring-blue-600/20'
                      : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-sky-50 hover:border-sky-300'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {onOpenHeartViewer && (
            <button
              type="button"
              onClick={onOpenHeartViewer}
              className="min-h-[44px] px-3.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-900 border border-rose-300 text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <HeartPulse className="w-3.5 h-3.5 text-rose-700" aria-hidden="true" />
              <span>Open 3D Heart</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

const HERO_INDIA_HUBS = [
  { id: 'delhi', x: 186, y: 210, color: '#0284c7' },
  { id: 'mumbai', x: 112, y: 442, color: '#2563eb' },
  { id: 'hyderabad', x: 237, y: 457, color: '#059669' },
  { id: 'kolkata', x: 396, y: 350, color: '#0284c7' },
  { id: 'bengaluru', x: 198, y: 556, color: '#4f46e5' },
  { id: 'chennai', x: 248, y: 542, color: '#059669' },
];

/**
 * Low-opacity, pointer-events-none clinical watermark layer (India corridor map,
 * vector stethoscope, and subtle clinical dot grid) for atmospheric depth behind the white hero.
 */
function LandingHeroBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 overflow-hidden"
    >
      {/* Soft clinical blue radial washes */}
      <div className="absolute -top-28 -left-24 h-80 w-80 rounded-full bg-sky-200/35 blur-3xl" />
      <div className="absolute top-12 right-8 h-96 w-96 rounded-full bg-blue-100/45 blur-3xl" />
      <div className="absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-emerald-100/30 blur-3xl" />

      {/* Subtle clinical dot grid */}
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: 'radial-gradient(#0369a1 0.9px, transparent 0.9px)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Finely crafted vector Stethoscope watermark (left/bottom-left hero edge) */}
      <svg
        viewBox="0 0 240 240"
        fill="none"
        className="hidden md:block absolute -left-8 bottom-2 w-60 h-60 text-blue-700 opacity-[0.075]"
      >
        {/* Binaural earpieces & headframe */}
        <path
          d="M54 34 C44 34 38 42 38 54 V90 C38 118 58 138 84 138 C110 138 130 118 130 90 V54 C130 42 124 34 114 34"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <circle cx="57" cy="34" r="5" fill="currentColor" />
        <circle cx="111" cy="34" r="5" fill="currentColor" />
        {/* Acoustic tubing down to chestpiece */}
        <path
          d="M84 138 V164 C84 192 108 208 134 208 C160 208 178 190 178 164 V134"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Diaphragm chestpiece */}
        <circle cx="178" cy="112" r="22" stroke="currentColor" strokeWidth="6" />
        <circle cx="178" cy="112" r="10" stroke="#0284c7" strokeWidth="3.5" strokeDasharray="3 3" />
        {/* Faint clinical ECG pulse accent */}
        <path
          d="M20 184 H44 L52 168 L62 198 L72 176 L80 184 H102"
          stroke="#059669"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {/* Clean Map of India watermark with faint corridor arcs */}
      <svg
        viewBox={INDIA_SVG_MAP.viewBox}
        fill="none"
        className="hidden sm:block absolute right-[2%] lg:right-[14%] top-1/2 -translate-y-1/2 h-[420px] lg:h-[500px] w-auto opacity-[0.13]"
      >
        <g>
          {INDIA_SVG_MAP.locations.map((loc) => (
            <path
              key={loc.id}
              d={loc.path}
              fill="#bae6fd"
              fillOpacity="0.55"
              stroke="#0284c7"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
          ))}
        </g>

        {/* Faint corridor arcs connecting major quaternary hubs */}
        <g strokeDasharray="5 5" strokeLinecap="round" fill="none">
          <path d="M186 210 Q140 320 112 442" stroke="#2563eb" strokeWidth="1.8" />
          <path d="M186 210 Q220 330 237 457" stroke="#0284c7" strokeWidth="1.8" />
          <path d="M396 350 Q320 405 237 457" stroke="#059669" strokeWidth="1.8" />
          <path d="M396 350 Q330 450 248 542" stroke="#059669" strokeWidth="1.8" />
          <path d="M237 457 Q215 505 198 556" stroke="#4f46e5" strokeWidth="1.8" />
          <path d="M112 442 Q155 500 198 556" stroke="#0284c7" strokeWidth="1.6" />
        </g>

        {/* Hub nodes */}
        {HERO_INDIA_HUBS.map((hub) => (
          <g key={hub.id}>
            <circle cx={hub.x} cy={hub.y} r="9" fill={hub.color} fillOpacity="0.22" />
            <circle cx={hub.x} cy={hub.y} r="4.2" fill={hub.color} />
          </g>
        ))}
      </svg>
    </div>
  );
}

export function LandingPage({
  onStartKiosk,
  onOpenClinician,
  onOpenHeartViewer,
  onOpenAssistant,
  onOpenDemo,
}: LandingPageProps) {
  const navigate = useNavigate();
  const [cloudHealth, setCloudHealth] = useState<{
    status: string;
    database?: string;
    storage?: string;
  } | null>(null);
  const [healthChecked, setHealthChecked] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    safeFetchJson<{ status?: string; database?: string; storage?: string }>('/api/health')
      .then((res) => {
        if (!active) return;
        if (res.ok && res.data?.status === 'ok') {
          clearAuthEndpointOffline();
          setCloudHealth({
            status: String(res.data.status || 'ok'),
            database: res.data.database ? String(res.data.database) : undefined,
            storage: res.data.storage ? String(res.data.storage) : undefined,
          });
        } else {
          setCloudHealth(null);
        }
      })
      .finally(() => {
        if (active) setHealthChecked(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleOpenDemo = () => {
    if (onOpenDemo) {
      onOpenDemo();
      return;
    }
    navigate('/demo');
  };

  const handleServiceClick = (service: ClinicalServiceItem) => {
    if (service.id === 'kiosk') {
      onStartKiosk();
      return;
    }
    if (service.id === 'queue') {
      onOpenClinician();
      return;
    }
    if (service.id === 'heart-viewer' && onOpenHeartViewer) {
      onOpenHeartViewer();
      return;
    }
    navigate(service.route);
  };

  return (
    <main className="min-h-[calc(100svh-5rem)] bg-[#F8FAFC] text-[#0A0D14] pb-20">
      {/* ─── Hero Section (White-first + Clinical Blue Atmospheric Depth + Obsidian System) ─── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-sky-50/80 via-white to-blue-50/50 border-b border-slate-200 py-10 sm:py-14">
        <LandingHeroBackdrop />
        <div className="relative z-10 mx-auto grid w-full max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:items-center lg:px-10">
          {/* Left Hero Copy + Instant Patient Pathway Selector */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50/85 px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider text-sky-950 shadow-2xs">
                <span className="h-2 w-2 rounded-full bg-emerald-600" aria-hidden="true" />
                Offline-First Clinical Kiosk · 3D CardioVision
              </div>
              <button
                type="button"
                onClick={handleOpenDemo}
                className="min-h-[44px] px-4 py-2 rounded-full bg-[#0A0D14] hover:bg-blue-950 text-white border border-slate-800 text-xs font-extrabold inline-flex items-center gap-2 shadow-sm transition active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer whitespace-nowrap"
              >
                <PlayCircle className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
                <span>Watch Guided Demo</span>
                <span className="text-[10px] font-bold text-sky-200 bg-slate-800 px-2 py-0.5 rounded-full">
                  EN · हिं · বা
                </span>
              </button>
            </div>

            <div className="space-y-3">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-[#0A0D14] leading-[1.04]">
                Clinical intake.
                <span className="block text-blue-700 font-bold">Clarified at the kiosk.</span>
              </h1>
              <p className="max-w-2xl text-base sm:text-lg text-slate-600 font-medium leading-relaxed">
                Cardiovascular screening, multilingual voice &amp; body-map intake, and structured clinician handoff — built to keep working even when hospital networks drop.
              </p>
            </div>

            {/* Live AWS Cloud Status & Quick Judge Path */}
            <div className="rounded-2xl bg-[#0A0D14] text-white px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm border border-slate-800">
              <div className="flex items-center gap-2 text-xs font-bold">
                <span
                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                    cloudHealth?.status === 'ok' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                  }`}
                />
                <span>
                  {cloudHealth?.status === 'ok'
                    ? `Live Cloud API Healthy${cloudHealth.database ? ` · ${cloudHealth.database}` : ''}`
                    : healthChecked
                    ? 'Static Demo · AWS Backend Paused / Offline'
                    : 'Offline-Ready Edge Mode'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                <span className="text-slate-400 mr-1">Judge Path:</span>
                <button
                  type="button"
                  onClick={onStartKiosk}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 cursor-pointer"
                >
                  1. /kiosk
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/community')}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 cursor-pointer"
                >
                  2. /community
                </button>
                <button
                  type="button"
                  onClick={onOpenClinician}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 cursor-pointer"
                >
                  3. /queue
                </button>
                <button
                  type="button"
                  onClick={handleOpenDemo}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-violet-300 cursor-pointer"
                >
                  4. /demo
                </button>
              </div>
            </div>

            {/* Instant Patient Pathway Selector */}
            <div className="rounded-3xl bg-white/90 backdrop-blur-xs border-2 border-sky-200/80 p-4 sm:p-5 space-y-3 shadow-xs">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0A0D14] flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-600" aria-hidden="true" />
                  Instant Patient Pathway Selector
                </span>
                <span className="text-[11px] font-semibold text-sky-800 bg-sky-50 border border-sky-200 px-2.5 py-0.5 rounded-full">
                  Choose where to start · 1-click entry
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={onStartKiosk}
                  className="min-h-[54px] px-4 py-3 rounded-2xl bg-[#0A0D14] hover:bg-blue-950 text-white font-extrabold text-xs sm:text-sm flex items-center justify-between gap-2 shadow-sm ring-1 ring-blue-500/20 transition active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
                >
                  <span className="text-left">Start Patient Check-In</span>
                  <ArrowRight className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => onOpenAssistant?.()}
                  className="min-h-[54px] px-4 py-3 rounded-2xl bg-white hover:bg-sky-50 text-[#0A0D14] border-2 border-sky-200 hover:border-blue-500 font-extrabold text-xs sm:text-sm flex items-center justify-between gap-2 transition active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
                >
                  <span className="text-left">Ask AyushSathi AI Navigator</span>
                  <Bot className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/multidisease')}
                  className="min-h-[54px] px-4 py-3 rounded-2xl bg-white hover:bg-rose-50 text-[#0A0D14] border-2 border-slate-300 hover:border-rose-500 font-extrabold text-xs sm:text-sm flex items-center justify-between gap-2 transition active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
                >
                  <span className="text-left">Explore 3D Heart &amp; Multi-Disease</span>
                  <HeartPulse className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 text-xs">
                <span className="text-slate-600 font-medium">
                  Screening support only — clinician review remains mandatory.
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleOpenDemo}
                    className="min-h-[44px] px-3.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-950 border border-sky-300 font-extrabold inline-flex items-center gap-1.5 transition active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer whitespace-nowrap"
                  >
                    <PlayCircle className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                    <span>Full Walkthrough &amp; Voice Guide</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenClinician}
                    className="min-h-[44px] px-2.5 font-extrabold text-blue-700 hover:text-blue-900 hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <span>Open Clinician Console</span>
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Hero: Live Mini Animated ECG Rhythm Card */}
          <div className="lg:col-span-5">
            <LiveMiniEcgCard onOpenHeartViewer={onOpenHeartViewer} />
          </div>
        </div>
      </section>

      {/* ─── 5-Step Clinical Journey (Screen → Intake → Explain → Route → Follow up) ─── */}
      <section className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10 pt-10 sm:pt-12">
        <div className="rounded-3xl bg-white border-2 border-slate-200 p-5 sm:p-7 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4 mb-6">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-blue-700">
                5-Stage Platform Lifecycle (with 7-Step Kiosk Intake)
              </p>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[#0A0D14] mt-1">
                Screen → Intake → Explain → Route → Follow up
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-300 px-3 py-1 text-xs font-bold text-amber-950">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
              Safety veto bypasses routine routing on red flags
            </span>
          </div>

          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5" aria-label="MediKiosk 5-stage clinical journey">
            {JOURNEY_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <li
                  key={step.number}
                  className="rounded-2xl bg-slate-50/90 hover:bg-white hover:border-sky-300 border border-slate-200 p-4 flex flex-col gap-2.5 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center ${step.accent}`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <span className="font-mono text-xs font-black text-slate-400">
                      {step.number}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-[#0A0D14]">{step.title}</h3>
                    <p className="text-xs text-slate-600 font-medium leading-relaxed mt-1">
                      {step.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* ─── Embedded Remotion Guided Demo Video & Trilingual Voice Showcase ─── */}
      <section
        id="landing-guided-demo"
        aria-labelledby="landing-guided-demo-heading"
        className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10 pt-8"
      >
        <div className="mb-3.5 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-blue-700">
                Remotion Studio Tour
              </span>
              <span className="text-[11px] font-bold text-slate-500">
                8 Chapters · Specimen 3D &amp; 2D Interactive Views
              </span>
            </div>
            <h2
              id="landing-guided-demo-heading"
              className="text-xl sm:text-2xl font-black tracking-tight text-[#0A0D14] mt-1"
            >
              Interactive Platform Video Tour
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 font-medium">
              Watch live motion graphics across Patient Kiosk, Heart Specimen, 2D Body Maps &amp; MediVoyage — toggle sweet female narration and live captions below.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 tabular-nums">
              <PlayCircle className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
              <span>01:35</span>
              <span className="text-slate-300">|</span>
              <span>EN · हिन्दी · বাংলা</span>
            </div>
            <button
              type="button"
              onClick={handleOpenDemo}
              className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl bg-[#0A0D14] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-xs hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <span>Full /demo Gallery</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <GuidedDemoTheater
          variant="landing"
          onExpandFullTheater={handleOpenDemo}
        />
      </section>

      {/* ─── Interactive Service Cards Linking Directly to All Active Modules ─── */}
      <section className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10 pt-10 sm:pt-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-blue-700">
              Active Clinical Modules
            </p>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-[#0A0D14] mt-1">
              Direct Service Pathways
            </h2>
          </div>
          <p className="max-w-md text-xs sm:text-sm text-slate-600 font-medium">
            Every card routes straight into the verified module. Purposeful color accents highlight clinical domain boundaries.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CLINICAL_SERVICES.map((srv) => {
            const Icon = srv.icon;
            return (
              <button
                key={srv.id}
                type="button"
                onClick={() => handleServiceClick(srv)}
                className={`group text-left min-h-[48px] rounded-3xl bg-white border-2 border-slate-200 ${srv.borderAccent} p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between cursor-pointer active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-blue-600/30`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`w-11 h-11 rounded-2xl border flex items-center justify-center ${srv.iconTone}`}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="rounded-full bg-slate-50 border border-slate-200 px-2.5 py-0.5 text-[11px] font-extrabold text-[#0A0D14]">
                      {srv.badge}
                    </span>
                  </div>

                  <p className="mt-4 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    {srv.category}
                  </p>
                  <h3 className="mt-0.5 text-base font-black text-[#0A0D14]">{srv.title}</h3>
                  <p className="mt-1.5 text-xs text-slate-600 font-medium leading-relaxed">
                    {srv.description}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-extrabold text-blue-700 group-hover:text-blue-900">
                  <span>{srv.actionText}</span>
                  <ChevronRight
                    className="w-4 h-4 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ─── Clean Footer Trust Badges & Offline Boundary ─── */}
      <footer className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10 pt-10 sm:pt-12">
        <div className="rounded-3xl bg-white border-2 border-slate-200 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#0A0D14] text-sky-400 ring-2 ring-blue-600/15 flex items-center justify-center shrink-0">
              <WifiOff className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-black text-[#0A0D14]">
                Offline-First Prototype · Clear Clinical &amp; Privacy Boundaries
              </h3>
              <p className="text-xs text-slate-600 font-medium mt-1 max-w-2xl">
                Patient intake, CardioVision screening, and clinician queue operations function offline. External ABDM, PM-JAY, and hospital portal links use local demonstration data.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {TRUST_BADGES.map((badge, idx) => (
              <span
                key={badge}
                className="inline-flex items-center gap-1.5 rounded-full bg-sky-50/50 border border-sky-200/80 px-3 py-1.5 text-[11px] font-bold text-[#0A0D14]"
              >
                {idx === 0 ? (
                  <FileText className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                ) : idx === 3 ? (
                  <LockKeyhole className="w-3.5 h-3.5 text-indigo-700" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                )}
                <span>{badge}</span>
              </span>
            ))}
          </div>
        </div>
      </footer>
    </main>
  );
}
