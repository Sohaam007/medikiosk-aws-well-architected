import { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Expand,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  DEFAULT_TIMELINE,
  GuidedDemoTheater,
  getChapterIcon,
  getClaimBadgeClass,
  type ScriptLang,
  type TimelineManifest,
} from '../components/demo/GuidedDemoTheater';

interface ClaimRow {
  surface: string;
  route: string;
  status: string;
  badgeTone: string;
  evidence: string;
  boundary: string;
}

const CLAIM_BOUNDARIES: ClaimRow[] = [
  {
    surface: 'CardioVision Screening & Explanation',
    route: '/kiosk · /api/screening/cardiovascular',
    status: 'Mock / Simulated · Local',
    badgeTone: 'bg-sky-50 text-sky-900 border-sky-200',
    evidence: 'Deterministic mock adapter by default; optional local XGBoost assets under models/cardiovision/.',
    boundary: 'Risk flag for clinical oversight only — never autonomous diagnosis or clinical validation.',
  },
  {
    surface: 'Multilingual Intake, Body Map & Safety Veto',
    route: '/kiosk',
    status: 'Local · Mock / Simulated',
    badgeTone: 'bg-emerald-50 text-emerald-900 border-emerald-200',
    evidence: 'Local React workflow & deterministic veto rules; /api/speech returns language-specific mock text.',
    boundary: 'Red-flag clinical veto bypasses routine packages/queue; speech transcription is simulated.',
  },
  {
    surface: '3D Heart Specimen, 2D Diagrams & Multi-Disease',
    route: '/heart-viewer · /multidisease',
    status: 'Track B · Local',
    badgeTone: 'bg-indigo-50 text-indigo-900 border-indigo-200',
    evidence: 'Local WebGPU/WebGL2 GLB heart specimen, 2D circulation/anatomy & calibrated risk overlays.',
    boundary: 'Progressive Track B visualization and pre-intake screening; not clinically validated diagnosis.',
  },
  {
    surface: 'ABDM Scan & Share / PM-JAY / MediVoyage',
    route: '/medivoyage · /hospitals/portal',
    status: 'Mock / Simulated · Track B',
    badgeTone: 'bg-amber-50 text-amber-950 border-amber-200',
    evidence: 'Local fixtures, MockABDMGateway, MockPMJAYAdapter, and non-binding cardiology candidate matching.',
    boundary: 'No live ABHA/ABDM exchange, PM-JAY claim settlement, booking, UPI payment, or live bed capacity.',
  },
  {
    surface: 'Clinician Console, Surge Radar & FHIR Handoff',
    route: '/queue',
    status: 'Local · PostgreSQL HA',
    badgeTone: 'bg-emerald-50 text-emerald-900 border-emerald-200',
    evidence: 'PostgreSQL / SQLAlchemy persisted queue sorting NEWS2 red-flag overrides first and FHIR-shaped JSON.',
    boundary: 'Structured handoff persisted across Multi-AZ ECS tasks — not externally FHIR-validated against hospital EHRs.',
  },
  {
    surface: 'Verified Community Hospital Insights & Gemini Brief',
    route: '/community',
    status: 'Live DB · Provider-Capable AI',
    badgeTone: 'bg-teal-50 text-teal-900 border-teal-200',
    evidence: 'Anti-PII, deduplicated hospital experience ledger with Bengal District-to-Kolkata comparisons and AI synthesis.',
    boundary: 'Verified-kiosk & peer reviews stored in PostgreSQL; Gemini synthesis runs via Secrets Manager or local fallback.',
  },
  {
    surface: 'AyushSathi AI & Document OCR',
    route: '/campaign · Drawer',
    status: 'Local · Provider-capable',
    badgeTone: 'bg-violet-50 text-violet-900 border-violet-200',
    evidence: 'Local deterministic fallback; Gemini/OpenAI adapters use Secrets Manager credentials with magic-byte validation.',
    boundary: 'Do not claim fully offline operation if external LLM keys are configured; zero real PHI.',
  },
];

function resolveDemoAssetUrl(rawPath?: string): string | undefined {
  if (!rawPath) return undefined;
  if (/^(https?:|data:|blob:)/.test(rawPath)) return rawPath;
  const basePrefix = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  const cleanRel = rawPath.replace(/^\/+/, '');
  if (basePrefix && rawPath.startsWith(`${basePrefix}/`)) return rawPath;
  return `${basePrefix}/${cleanRel}`;
}

export function DemoWalkthroughView() {
  const navigate = useNavigate();

  const [timeline, setTimeline] = useState<TimelineManifest>(DEFAULT_TIMELINE);
  const [scriptLangForText, setScriptLangForText] = useState<ScriptLang>('en');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [lightboxChapterIndex, setLightboxChapterIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const handleTimelineChange = useCallback(
    (nextTimeline: TimelineManifest, nextLang: ScriptLang) => {
      setTimeline((prev) => (prev === nextTimeline ? prev : nextTimeline));
      setScriptLangForText((prev) => (prev === nextLang ? prev : nextLang));
    },
    []
  );

  const chapters =
    timeline.chapters && timeline.chapters.length > 0
      ? timeline.chapters
      : DEFAULT_TIMELINE.chapters;

  const openLightbox = (index: number) => {
    setLightboxChapterIndex(index);
    requestAnimationFrame(() => {
      dialogRef.current?.showModal();
    });
  };

  const closeLightbox = () => {
    dialogRef.current?.close();
    setLightboxChapterIndex(null);
  };

  const lightboxChapter =
    lightboxChapterIndex !== null ? chapters[lightboxChapterIndex] ?? null : null;

  return (
    <main className="flex-1 bg-[#F8FAFC] text-[#0A0D14] pb-12">
      {/* ─── Compact Top Header Strip (keeps full Theater above the fold) ─── */}
      <section className="bg-gradient-to-r from-sky-50/90 via-white to-blue-50/70 border-b border-slate-200 py-4">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="min-h-[42px] px-3 py-1.5 rounded-xl bg-white hover:bg-sky-50 text-[#0A0D14] border border-slate-300 hover:border-blue-500 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-2xs transition cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <span>Back to Landing</span>
            </button>

            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#0A0D14]">
                MediKiosk 2.0 &amp; MediVoyage Interactive Demo Theater
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 font-medium">
                95.7s Remotion motion-graphics walkthrough with female English, हिन्दी &amp; বাংলা voiceovers and live captions.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 border border-sky-200 px-3 py-1 text-xs font-extrabold text-sky-950">
              <span className="w-2 h-2 rounded-full bg-emerald-600" aria-hidden="true" />
              SEVA 2026 Track A + B
            </span>
            <button
              type="button"
              onClick={() => navigate('/kiosk')}
              className="min-h-[42px] px-3.5 py-1.5 rounded-xl bg-[#0A0D14] hover:bg-blue-950 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition cursor-pointer"
            >
              <span>Open Live Patient Kiosk</span>
              <ArrowRight className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* ─── Interactive Theater Stage & Chapter Rail ─── */}
      <section className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 pt-5">
        <GuidedDemoTheater
          variant="full"
          onTimelineChange={handleTimelineChange}
        />
      </section>

      {/* ─── Screenshot Showcase Grid + Native <dialog> Lightbox ─── */}
      <section className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 pt-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-blue-700">
              Visual Evidence Gallery
            </p>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[#0A0D14]">
              8-Chapter Screenshot Showcase
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 font-medium">
            Specimen &amp; 2D interactive views across Kiosk, Heart Viewer, Multi-Disease, MediVoyage &amp; Clinician Queue.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {chapters.map((ch, idx) => {
            const rawShot = ch.screenshotFiles?.[0];
            const shotSrc = resolveDemoAssetUrl(rawShot);
            const isBroken = !shotSrc || brokenImages[shotSrc];
            const Icon = getChapterIcon(ch.id);

            return (
              <article
                key={ch.id}
                className="rounded-2xl bg-white border-2 border-slate-200 overflow-hidden shadow-xs hover:border-sky-400 transition flex flex-col justify-between"
              >
                <div className="relative aspect-video bg-[#07111e] overflow-hidden border-b border-slate-200">
                  {!isBroken && shotSrc ? (
                    <img
                      src={shotSrc}
                      alt={`${ch.titles.en} screenshot (${ch.route})`}
                      width={1280}
                      height={720}
                      loading="lazy"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [shotSrc]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full p-4 flex flex-col justify-between bg-gradient-to-br from-[#07111e] via-[#0c1b30] to-[#0a2540] text-white">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-extrabold text-sky-300">
                          CH {String(idx + 1).padStart(2, '0')} · {ch.route}
                        </span>
                        <Icon className="w-4 h-4 text-emerald-300" aria-hidden="true" />
                      </div>
                      <p className="text-xs font-extrabold leading-snug text-slate-100 line-clamp-2">
                        {ch.titles.en}
                      </p>
                    </div>
                  )}
                </div>

                <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${getClaimBadgeClass(
                          ch.claimLabel
                        )}`}
                      >
                        {ch.claimLabel ?? 'Local'}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {ch.route}
                      </span>
                    </div>
                    <h3
                      className="mt-1.5 text-sm font-black text-[#0A0D14] leading-snug"
                      lang={scriptLangForText}
                    >
                      {ch.titles[scriptLangForText] || ch.titles.en}
                    </h3>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => openLightbox(idx)}
                      className="min-h-[40px] px-3 py-1 rounded-xl bg-slate-50 hover:bg-sky-50 text-[#0A0D14] border border-slate-300 text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Expand className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                      <span>Inspect</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate(ch.route)}
                      className="min-h-[40px] px-2.5 py-1 rounded-xl text-xs font-extrabold text-blue-700 hover:text-blue-950 hover:bg-sky-50 inline-flex items-center gap-1 transition cursor-pointer"
                    >
                      <span>Open</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* ─── Canonical Claim Boundaries Table ─── */}
      <section className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 pt-8">
        <div className="rounded-2xl bg-white border-2 border-slate-200 p-4 sm:p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-200">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-blue-700">
                Verification &amp; Claim Truth
              </p>
              <h2 className="text-lg sm:text-xl font-black tracking-tight text-[#0A0D14]">
                Canonical Claim Boundaries (SEVA Track A vs. Track B)
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-950">
              <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              Clinician review remains mandatory on every screening
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <caption className="sr-only">
                MediKiosk 2.0 and MediVoyage canonical local, mock, Track B, and provider-capable claim boundaries
              </caption>
              <thead>
                <tr className="border-b-2 border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                  <th scope="col" className="py-2.5 pr-4">Capability Surface</th>
                  <th scope="col" className="py-2.5 px-4">Status Label</th>
                  <th scope="col" className="py-2.5 px-4">Verified Local Evidence</th>
                  <th scope="col" className="py-2.5 pl-4">Explicit Claim Boundary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {CLAIM_BOUNDARIES.map((row) => (
                  <tr key={row.surface} className="align-top hover:bg-slate-50/70">
                    <th scope="row" className="py-3 pr-4 font-extrabold text-[#0A0D14]">
                      <div>{row.surface}</div>
                      <div className="font-mono text-[11px] font-semibold text-slate-500 mt-0.5">
                        {row.route}
                      </div>
                    </th>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${row.badgeTone}`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium">{row.evidence}</td>
                    <td className="py-3 pl-4 text-slate-700 font-medium">{row.boundary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ─── Native Accessible <dialog> Lightbox Modal ─── */}
      <dialog
        ref={dialogRef}
        aria-labelledby="demo-lightbox-title"
        onClose={() => setLightboxChapterIndex(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            closeLightbox();
          }
        }}
        className="w-[min(94vw,1040px)] rounded-3xl bg-[#0A0D14] text-white border-2 border-slate-700 p-0 shadow-2xl backdrop:bg-slate-950/80 backdrop:backdrop-blur-xs"
      >
        {lightboxChapter && lightboxChapterIndex !== null && (
          <div className="flex flex-col">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-extrabold text-sky-300">
                    Chapter {String(lightboxChapterIndex + 1).padStart(2, '0')}
                  </span>
                  <span className="rounded-full bg-slate-800 border border-slate-600 px-2.5 py-0.5 text-[11px] font-bold text-sky-200">
                    {lightboxChapter.claimLabel ?? 'Local'}
                  </span>
                </div>
                <h2
                  id="demo-lightbox-title"
                  className="text-base sm:text-xl font-black text-white mt-0.5 truncate"
                  lang={scriptLangForText}
                >
                  {lightboxChapter.titles[scriptLangForText] || lightboxChapter.titles.en}
                </h2>
              </div>

              <button
                type="button"
                onClick={closeLightbox}
                aria-label="Close screenshot preview"
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span>Close</span>
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-4">
              <div className="aspect-video w-full rounded-2xl overflow-hidden bg-[#07111e] border border-slate-800 flex items-center justify-center">
                {(() => {
                  const resolvedLb = resolveDemoAssetUrl(lightboxChapter.screenshotFiles?.[0]);
                  if (resolvedLb && !brokenImages[resolvedLb]) {
                    return (
                      <img
                        src={resolvedLb}
                        alt={`${lightboxChapter.titles.en} fullscreen screenshot`}
                        width={1280}
                        height={720}
                        className="w-full h-full object-contain"
                      />
                    );
                  }
                  return null;
                })() ?? (
                  <div className="p-8 text-center max-w-xl space-y-3">
                    <p className="font-mono text-xs text-sky-300">
                      Route: {lightboxChapter.route}
                    </p>
                    <p className="text-lg font-black text-white">
                      {lightboxChapter.titles.en}
                    </p>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {lightboxChapter.captions[scriptLangForText] || lightboxChapter.captions.en}
                    </p>
                  </div>
                )}
              </div>

              <p
                className="text-xs sm:text-sm text-slate-200 leading-relaxed"
                lang={scriptLangForText}
              >
                {lightboxChapter.captions[scriptLangForText] || lightboxChapter.captions.en}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxChapterIndex(
                        (lightboxChapterIndex - 1 + chapters.length) % chapters.length
                      )
                    }
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxChapterIndex((lightboxChapterIndex + 1) % chapters.length)
                    }
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const targetRoute = lightboxChapter.route;
                      closeLightbox();
                      navigate(targetRoute);
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Open Live {lightboxChapter.route}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </main>
  );
}
export default DemoWalkthroughView;
