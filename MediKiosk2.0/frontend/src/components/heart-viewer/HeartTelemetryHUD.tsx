import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Compass,
  Cpu,
  Heart,
  Layers,
  MessageSquare,
  Pause,
  Play,
  Printer,
  RotateCcw,
  Scissors,
  Sparkles,
  Waves,
  X,
  Zap,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';
import {
  CARDIAC_RHYTHMS,
  HEART_ANATOMY_DATA,
  type AnatomicalStructure,
  type CardiacRhythm,
} from './heartAnatomyData.ts';
import type { VisualizationMode } from './ProceduralHeartMesh.ts';
import type { RendererBackendKind } from './rendererFactory.ts';
import {
  GRAPHIC_MEDICINE_METAPHORS,
  VTS_CONSULTATION_STEPS,
  PATIENT_EMPOWERMENT_PROMPTS,
} from './visualArtsConsultation.ts';
import {
  createEcgState,
  drawEcgGrid,
  getEcgRhythmMetrics,
  sampleEcgDetailedAtTime,
  updateEcgState,
  type EcgWaveformState,
} from '../../utils/ecgWaveform.ts';
import { ModernModal } from '../common';

export interface HeartTelemetryHUDProps {
  bpm: number;
  onBpmChange: (bpm: number) => void;
  rhythm: CardiacRhythm;
  onRhythmChange: (rhythm: CardiacRhythm) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  playbackSpeed: number;
  onSpeedChange: (speed: number) => void;
  viewMode: VisualizationMode;
  onViewModeChange: (mode: VisualizationMode) => void;
  explodedAmount: number;
  onExplodedChange: (amount: number) => void;
  clippingPosition: number | null;
  onClippingChange: (position: number | null) => void;
  isCutaway?: boolean;
  onToggleCutaway?: () => void;
  showParticles: boolean;
  onToggleParticles: () => void;
  selectedStructure: AnatomicalStructure | null;
  onSelectStructure?: (structure: AnatomicalStructure | null) => void;
  onDeselectStructure: () => void;
  onResetCamera: () => void;
  onGlbUpload?: (file: File) => void;
  cardiacPhase?: number;
  cardiacPhaseRef?: React.RefObject<number>;
  isGlbActive?: boolean;
  onRestoreProcedural?: () => void;
  isReducedMotion?: boolean;
  onToggleReducedMotion?: () => void;
  glbErrorMessage?: string | null;
  onDismissGlbError?: () => void;
  modelMode?: string;
  rendererBackend?: RendererBackendKind | null;
  isInspectorOpen?: boolean;
  onToggleInspector?: () => void;
  isVisualAidModalOpen?: boolean;
  onToggleVisualAidModal?: (open: boolean) => void;
  hasSubHeader?: boolean;
  showPlaybackToolbar?: boolean;
}

interface HemodynamicSummary {
  svMl: number;
  coLMin: number;
  efPct: number;
  sbp: number;
  dbp: number;
  mapMmHg: number;
  svrDynes: number;
  lvPeak: number;
  lvEdp: number;
  rvPeak: number;
  rvEdp: number;
  atrialMean: number;
}

function computeHemodynamics(bpm: number, rhythm: CardiacRhythm): HemodynamicSummary {
  const safeBpm = Math.max(35, Math.min(200, bpm));
  const fillingFactor =
    safeBpm < 72
      ? 1 + (72 - safeBpm) * 0.0042
      : 1 - Math.min(0.42, (safeBpm - 72) * 0.0046);

  let svMl = 72 * fillingFactor;
  let efPct = 61;
  let sbp = 120;
  let dbp = 78;
  let lvEdp = 9;
  let rvPeak = 24;
  const rvEdp = 4;
  let atrialMean = 6;

  if (rhythm === 'bradycardia') {
    svMl = 80 * Math.min(1.16, fillingFactor);
    efPct = 62;
    sbp = 114;
    dbp = 70;
    lvEdp = 10;
    atrialMean = 6;
  } else if (rhythm === 'sinus_tachy') {
    svMl = Math.max(46, 66 * fillingFactor);
    efPct = 58;
    sbp = 128 + Math.round((safeBpm - 100) * 0.12);
    dbp = 84;
    lvEdp = 11;
    rvPeak = 28;
  } else if (rhythm === 'afib') {
    svMl = Math.max(38, 56 * fillingFactor);
    efPct = 50;
    sbp = 108;
    dbp = 74;
    lvEdp = 14;
    rvPeak = 29;
    atrialMean = 11;
  } else if (rhythm === 'stemi') {
    svMl = Math.max(40, 56 * fillingFactor);
    efPct = 42;
    sbp = 102;
    dbp = 68;
    lvEdp = 20;
    rvPeak = 31;
    atrialMean = 13;
  } else if (rhythm === 'vtach') {
    svMl = Math.max(22, 34 * Math.max(0.65, fillingFactor));
    efPct = 28;
    sbp = 76;
    dbp = 52;
    lvEdp = 24;
    rvPeak = 34;
    atrialMean = 15;
  }

  const svRounded = Math.round(svMl);
  const coLMin = Number(((svRounded * safeBpm) / 1000).toFixed(1));
  const mapMmHg = Math.round(dbp + (sbp - dbp) / 3);
  const svrDynes = Math.round(((mapMmHg - atrialMean) * 80) / Math.max(1.2, coLMin));

  return {
    svMl: svRounded,
    coLMin,
    efPct,
    sbp,
    dbp,
    mapMmHg,
    svrDynes,
    lvPeak: sbp,
    lvEdp,
    rvPeak,
    rvEdp,
    atrialMean,
  };
}

const RHYTHM_OPTIONS: { id: CardiacRhythm; label: string }[] = [
  { id: 'normal', label: 'Sinus' },
  { id: 'bradycardia', label: 'Brady' },
  { id: 'sinus_tachy', label: 'Tachy' },
  { id: 'afib', label: 'AFib' },
  { id: 'vtach', label: 'VTach' },
  { id: 'stemi', label: 'STEMI' },
];

const SPEED_STEPS = [0.5, 1.0, 2.0];

export const HeartTelemetryHUD: React.FC<HeartTelemetryHUDProps> = ({
  bpm,
  onBpmChange,
  rhythm,
  onRhythmChange,
  isPlaying,
  onTogglePlay,
  playbackSpeed,
  onSpeedChange,
  viewMode,
  onViewModeChange,
  explodedAmount,
  onExplodedChange,
  clippingPosition,
  onClippingChange,
  isCutaway = false,
  onToggleCutaway,
  showParticles,
  onToggleParticles,
  selectedStructure,
  onSelectStructure,
  onDeselectStructure,
  onResetCamera,
  cardiacPhase = 0,
  cardiacPhaseRef,
  isReducedMotion = false,
  glbErrorMessage,
  onDismissGlbError,
  modelMode = 'realistic-heart-glb',
  rendererBackend,
  isInspectorOpen = true,
  onToggleInspector,
  isVisualAidModalOpen: externalModalOpen,
  onToggleVisualAidModal,
  hasSubHeader: _hasSubHeader = false,
  showPlaybackToolbar = true,
}) => {
  const ecgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ecgStateRef = useRef<EcgWaveformState>(createEcgState({ rhythm, bpm }));
  const ecgTimeRef = useRef<number>(0);

  // Direct DOM refs for 60fps hemodynamic & valve telemetry without React re-renders
  const phaseBadgeRef = useRef<HTMLSpanElement | null>(null);
  const phaseBarRef = useRef<HTMLDivElement | null>(null);
  const instantBpmRef = useRef<HTMLSpanElement | null>(null);
  const lvInstantRef = useRef<HTMLSpanElement | null>(null);
  const mitralDotRef = useRef<HTMLSpanElement | null>(null);
  const mitralLabelRef = useRef<HTMLSpanElement | null>(null);
  const aorticDotRef = useRef<HTMLSpanElement | null>(null);
  const aorticLabelRef = useRef<HTMLSpanElement | null>(null);
  const tricuspidDotRef = useRef<HTMLSpanElement | null>(null);
  const tricuspidLabelRef = useRef<HTMLSpanElement | null>(null);
  const pulmonaryDotRef = useRef<HTMLSpanElement | null>(null);
  const pulmonaryLabelRef = useRef<HTMLSpanElement | null>(null);

  const bpmRef = useRef(bpm);
  const rhythmRef = useRef(rhythm);
  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(playbackSpeed);
  const reducedMotionRef = useRef(isReducedMotion);
  const fallbackPhaseRef = useRef(cardiacPhase);

  useEffect(() => {
    bpmRef.current = bpm;
    rhythmRef.current = rhythm;
    isPlayingRef.current = isPlaying;
    speedRef.current = playbackSpeed;
    reducedMotionRef.current = isReducedMotion;
    fallbackPhaseRef.current = cardiacPhase;
  }, [bpm, rhythm, isPlaying, playbackSpeed, isReducedMotion, cardiacPhase]);

  useEffect(() => {
    ecgStateRef.current = updateEcgState(
      ecgStateRef.current,
      { bpm, rhythm },
      ecgTimeRef.current,
    );
  }, [bpm, rhythm]);

  // Inspector & Visual Arts Consultation States
  const [inspectorTab, setInspectorTab] = useState<'metaphor' | 'hemodynamics' | 'clinical'>('hemodynamics');
  const [internalModalOpen, setInternalModalOpen] = useState<boolean>(false);
  const [activeModalTab, setActiveModalTab] = useState<'metaphors' | 'vtsGuide' | 'questions'>('metaphors');
  const [selectedMetaphorKey, setSelectedMetaphorKey] = useState<string>('coronaryRiver');

  const isModalOpen = externalModalOpen !== undefined ? externalModalOpen : internalModalOpen;
  const setModalOpen = (open: boolean) => {
    if (onToggleVisualAidModal) {
      onToggleVisualAidModal(open);
    } else {
      setInternalModalOpen(open);
    }
  };

  const hemo = useMemo(() => computeHemodynamics(bpm, rhythm), [bpm, rhythm]);
  const hemoRef = useRef(hemo);
  useEffect(() => {
    hemoRef.current = hemo;
  }, [hemo]);

  const ecgMetrics = useMemo(() => getEcgRhythmMetrics(rhythm, bpm), [rhythm, bpm]);

  // 60fps Calibration Oscilloscope (erase-bar sweep) + Direct-DOM Hemodynamic Telemetry Loop
  useEffect(() => {
    const canvas = ecgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cssWidth = Math.max(120, canvas.clientWidth || 260);
    let cssHeight = Math.max(38, canvas.clientHeight || 48);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const configureCanvas = () => {
      cssWidth = Math.max(120, canvas.clientWidth || 260);
      cssHeight = Math.max(38, canvas.clientHeight || 48);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cssWidth * dpr);
      canvas.height = Math.round(cssHeight * dpr);
    };

    const paintBackgroundSlice = (xStart: number, sliceWidth: number) => {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.beginPath();
      ctx.rect(xStart, 0, sliceWidth, cssHeight);
      ctx.clip();
      ctx.fillStyle = '#030812';
      ctx.fillRect(xStart, 0, sliceWidth, cssHeight);
      drawEcgGrid(ctx, cssWidth, cssHeight, { theme: 'dark', minorPx: 6, majorEvery: 5 });
      ctx.restore();
    };

    const paintFullBackdrop = () => {
      paintBackgroundSlice(0, cssWidth);
    };

    configureCanvas();
    paintFullBackdrop();

    let cursorX = 0;
    let prevSampleY: number | null = null;
    let lastTs = performance.now();
    let lastDomUpdate = 0;
    let rafId = 0;
    let isTabVisible = !document.hidden;

    const resizeObserver = new ResizeObserver(() => {
      configureCanvas();
      cursorX = 0;
      prevSampleY = null;
      paintFullBackdrop();
    });
    resizeObserver.observe(canvas);

    const getStrokeColor = (r: CardiacRhythm) => {
      if (r === 'vtach' || r === 'stemi') return '#fb7185';
      if (r === 'afib' || r === 'sinus_tachy') return '#fbbf24';
      return '#34d399';
    };

    if (reducedMotionRef.current) {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const midY = cssHeight * 0.62;
      const scaleY = cssHeight * 0.42;
      ctx.strokeStyle = getStrokeColor(rhythmRef.current);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      const totalDurationSec = cssWidth / 64;
      for (let x = 0; x <= cssWidth; x += 1) {
        const t = (x / cssWidth) * totalDurationSec;
        const v = sampleEcgDetailedAtTime(t, ecgStateRef.current).voltageMv;
        const y = midY - v * scaleY;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
      return () => {
        resizeObserver.disconnect();
      };
    }

    const handleVisibility = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible) {
        lastTs = performance.now();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    const updateDirectDomTelemetry = (phase: number, instantBpm: number) => {
      const isSystole = phase >= 0.22 && phase <= 0.54;
      const h = hemoRef.current;

      if (phaseBarRef.current) {
        phaseBarRef.current.style.width = `${Math.round(phase * 100)}%`;
        phaseBarRef.current.style.backgroundColor = isSystole ? '#fb7185' : '#38bdf8';
      }
      if (phaseBadgeRef.current) {
        phaseBadgeRef.current.textContent = isSystole ? 'Systole · Ejection' : 'Diastole · Filling';
        phaseBadgeRef.current.className = isSystole
          ? 'text-[9px] font-mono px-2 py-0.5 rounded bg-rose-950/70 border border-rose-500/40 text-rose-200'
          : 'text-[9px] font-mono px-2 py-0.5 rounded bg-sky-950/70 border border-sky-500/40 text-sky-200';
      }
      if (instantBpmRef.current) {
        instantBpmRef.current.textContent = String(instantBpm);
      }
      if (lvInstantRef.current) {
        const instantLv = isSystole
          ? Math.round(h.lvEdp + (h.lvPeak - h.lvEdp) * Math.sin(((phase - 0.22) / 0.32) * Math.PI))
          : Math.round(h.lvEdp * (0.85 + 0.15 * phase));
        lvInstantRef.current.textContent = `${instantLv} mmHg`;
      }

      const setValve = (
        dot: HTMLSpanElement | null,
        label: HTMLSpanElement | null,
        open: boolean,
        openText: string,
        closedText: string,
      ) => {
        if (dot) {
          dot.className = `h-1.5 w-1.5 rounded-full ${open ? 'bg-emerald-400' : 'bg-amber-400'}`;
        }
        if (label) {
          label.textContent = open ? openText : closedText;
          label.className = open ? 'text-emerald-300' : 'text-amber-300';
        }
      };

      setValve(mitralDotRef.current, mitralLabelRef.current, !isSystole, 'OPEN (Filling)', 'CLOSED (Sealed)');
      setValve(aorticDotRef.current, aorticLabelRef.current, isSystole, 'OPEN (Ejecting)', 'CLOSED (Perfusion)');
      setValve(tricuspidDotRef.current, tricuspidLabelRef.current, !isSystole, 'OPEN (Filling)', 'CLOSED (Sealed)');
      setValve(pulmonaryDotRef.current, pulmonaryLabelRef.current, isSystole, 'OPEN (PA Flow)', 'CLOSED');
    };

    const sweepSpeedPxPerSec = 58;
    const eraseGapPx = 12;

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      if (!isTabVisible) return;

      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const phase = cardiacPhaseRef?.current ?? fallbackPhaseRef.current;

      if (isPlayingRef.current) {
        const simDt = rawDt * speedRef.current;
        const advancePx = Math.max(0.6, rawDt * sweepSpeedPxPerSec * speedRef.current);
        const nextCursorX = cursorX + advancePx;

        const eraseStart = nextCursorX;
        if (eraseStart + eraseGapPx <= cssWidth) {
          paintBackgroundSlice(eraseStart, eraseGapPx);
        } else {
          const tail = Math.max(0, cssWidth - eraseStart);
          if (tail > 0) paintBackgroundSlice(eraseStart, tail);
          const wrapWidth = eraseGapPx - tail;
          if (wrapWidth > 0) paintBackgroundSlice(0, wrapWidth);
        }

        const steps = Math.max(2, Math.ceil(simDt * 240));
        const midY = cssHeight * 0.62;
        const scaleY = cssHeight * 0.42;
        const color = getStrokeColor(rhythmRef.current);

        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.65;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowColor = color;
        ctx.shadowBlur = 4;

        let latestDetail = sampleEcgDetailedAtTime(ecgTimeRef.current, ecgStateRef.current);
        let drawX = cursorX;
        let lastY = prevSampleY;

        ctx.beginPath();
        for (let s = 1; s <= steps; s++) {
          const frac = s / steps;
          const tSample = ecgTimeRef.current + simDt * frac;
          latestDetail = sampleEcgDetailedAtTime(tSample, ecgStateRef.current);
          const xSample = (cursorX + advancePx * frac) % cssWidth;
          const ySample = Math.max(3, Math.min(cssHeight - 3, midY - latestDetail.voltageMv * scaleY));

          if (xSample < drawX) {
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(xSample, ySample);
          } else if (lastY === null || s === 1) {
            ctx.moveTo(drawX, lastY ?? ySample);
            ctx.lineTo(xSample, ySample);
          } else {
            ctx.lineTo(xSample, ySample);
          }
          drawX = xSample;
          lastY = ySample;
        }
        ctx.stroke();
        ctx.shadowBlur = 0;

        if (lastY !== null) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(drawX, lastY, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        ecgTimeRef.current += simDt;
        cursorX = nextCursorX % cssWidth;
        prevSampleY = lastY;

        if (now - lastDomUpdate > 48) {
          updateDirectDomTelemetry(phase, latestDetail.effectiveBpm);
          lastDomUpdate = now;
        }
      } else if (now - lastDomUpdate > 120) {
        updateDirectDomTelemetry(phase, bpmRef.current);
        lastDomUpdate = now;
      }
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [cardiacPhaseRef, isInspectorOpen, modelMode]);

  const handlePrintHandout = () => {
    window.print();
  };

  const supportsClipping =
    modelMode === 'cutaway-valves' ||
    modelMode === 'procedural' ||
    modelMode === 'realistic-heart-glb' ||
    modelMode === 'beating-heart-glb';

  const supportsExplode = supportsClipping;

  const cyclePlaybackSpeed = () => {
    const idx = SPEED_STEPS.indexOf(playbackSpeed);
    const next = SPEED_STEPS[(idx + 1) % SPEED_STEPS.length] ?? 1.0;
    onSpeedChange(next);
  };

  return (
    <div className="pointer-events-none absolute inset-0 select-none overflow-hidden font-sans z-20">
      {/* Graceful Error Banner for GLB Failures */}
      {glbErrorMessage && (
        <div className="pointer-events-auto absolute top-3 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-lg flex items-center justify-between gap-3 p-2.5 rounded-xl bg-rose-950/95 border border-rose-500/50 text-rose-100 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" />
            <span className="text-xs font-medium truncate">{glbErrorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => onDismissGlbError?.()}
            className="min-h-[32px] min-w-[32px] flex items-center justify-center p-1 rounded-lg text-rose-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
            aria-label="Dismiss error banner"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Collapsed Inspector Expand Pill */}
      {!isInspectorOpen && onToggleInspector && (
        <button
          type="button"
          onClick={onToggleInspector}
          className="pointer-events-auto absolute top-3 right-3 z-20 flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950/90 hover:bg-slate-900 border border-white/15 text-xs font-bold text-white shadow-2xl backdrop-blur-xl transition cursor-pointer active:scale-95 group"
          aria-label="Open Anatomy and Hemodynamics Inspector"
        >
          <Activity className="h-4 w-4 text-emerald-400 animate-pulse" />
          <span>Telemetry &amp; ECG</span>
          {rendererBackend && (
            <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-white/10 text-sky-300">
              {rendererBackend}
            </span>
          )}
          <PanelRightOpen className="h-4 w-4 text-slate-400 group-hover:text-white" />
        </button>
      )}

      {/* Sleek Collapsible Right-Side Inspector Drawer */}
      {isInspectorOpen && (
        <aside
          aria-label="Hemodynamics and Anatomy Telemetry Inspector"
          className={`pointer-events-auto absolute top-2.5 right-2.5 ${
            showPlaybackToolbar ? 'bottom-[74px]' : 'bottom-3'
          } w-[calc(100%-1.25rem)] sm:w-[310px] lg:w-[332px] rounded-2xl bg-slate-950/92 backdrop-blur-2xl border border-sky-400/20 shadow-[0_20px_50px_rgba(0,0,0,0.65)] text-slate-100 flex flex-col overflow-hidden z-20`}
        >
          {/* Inspector Header: Title, Renderer Badge, & Live Lead II Oscilloscope */}
          <div className="p-2.5 border-b border-sky-400/15 bg-slate-900/80 shrink-0 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className={`flex h-2 w-2 shrink-0 rounded-full ${
                    ecgMetrics.severity === 'critical'
                      ? 'bg-rose-400 animate-ping'
                      : ecgMetrics.severity === 'caution'
                        ? 'bg-amber-400 animate-pulse'
                        : 'bg-emerald-400 animate-pulse'
                  }`}
                />
                <span className="text-xs font-bold tracking-tight text-white truncate">
                  {selectedStructure ? selectedStructure.name : 'CardioVision™ Telemetry'}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {rendererBackend && (
                  <span
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border ${
                      rendererBackend === 'WebGPU'
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35'
                        : 'bg-sky-500/15 text-sky-300 border-sky-400/35'
                    }`}
                  >
                    <Cpu className="h-2.5 w-2.5" />
                    {rendererBackend}
                  </span>
                )}
                {selectedStructure && (
                  <button
                    type="button"
                    data-skip-tooltip="true"
                    onClick={onDeselectStructure}
                    className="min-h-[28px] px-1.5 rounded-md text-[10px] font-semibold text-sky-300 hover:text-white hover:bg-sky-500/20 transition cursor-pointer"
                    title="Clear selection"
                  >
                    Clear
                  </button>
                )}
                {onToggleInspector && (
                  <button
                    type="button"
                    data-skip-tooltip="true"
                    onClick={onToggleInspector}
                    className="min-h-[28px] min-w-[28px] flex items-center justify-center rounded-md p-1 text-slate-300 hover:bg-sky-500/15 hover:text-sky-200 transition cursor-pointer"
                    aria-label="Collapse inspector"
                    title="Collapse inspector"
                  >
                    <PanelRightClose className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Live Calibrated 60fps Erase-Bar Lead II ECG Oscilloscope */}
            <div className="bg-[#030812] p-2 rounded-xl border border-sky-400/20 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-baseline gap-1.5">
                  <span ref={instantBpmRef} className="text-sm font-black font-mono text-emerald-300 tabular-nums">
                    {bpm}
                  </span>
                  <span className="text-[9px] font-mono text-sky-300/80 uppercase">BPM · Lead II</span>
                </div>
                <span
                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                    ecgMetrics.severity === 'normal'
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : ecgMetrics.severity === 'caution'
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        : 'bg-rose-500/15 text-rose-300 border-rose-500/35'
                  }`}
                >
                  {ecgMetrics.shortLabel}
                </span>
              </div>
              <canvas
                ref={ecgCanvasRef}
                className="w-full h-11 rounded-lg border border-white/10 bg-[#030812] block"
                aria-label="Live Lead II ECG Oscilloscope"
              />
              <div className="flex items-center justify-between text-[9px] font-mono text-slate-400">
                <span className="text-sky-300/75">25 mm/s · 10 mm/mV</span>
                <span>
                  PR {ecgMetrics.prIntervalMs} · QRS {ecgMetrics.qrsDurationMs}
                </span>
              </div>
            </div>
          </div>

          {/* Compact 1-Click Coronary & Chamber Quick Selectors */}
          <div className="px-2.5 py-2 border-b border-white/10 bg-slate-900/40 shrink-0">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[9px] font-black uppercase tracking-wider text-sky-300 flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                Coronary &amp; Valve Focus
              </span>
              <span className="text-[9px] font-mono text-slate-400">1-Click Inspect</span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {[
                { id: 'lad', label: 'LAD', sub: 'Anterior' },
                { id: 'lcx', label: 'LCX', sub: 'Lateral' },
                { id: 'rca', label: 'RCA', sub: 'Inferior' },
                { id: 'coronary-circulation', label: 'LMCA', sub: 'Main' },
              ].map((item) => {
                const active = selectedStructure?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-skip-tooltip="true"
                    onClick={() => onSelectStructure?.(HEART_ANATOMY_DATA[item.id] || null)}
                    className={`px-1.5 py-1 rounded-lg border text-center transition cursor-pointer ${
                      active
                        ? 'bg-sky-500/25 border-sky-400 text-white shadow-sm'
                        : 'bg-slate-950/70 border-white/10 text-slate-300 hover:bg-sky-500/10 hover:border-sky-400/30 hover:text-white'
                    }`}
                  >
                    <div className="text-[10px] font-bold leading-tight">{item.label}</div>
                    <div className="text-[8px] font-mono text-slate-400 leading-tight">{item.sub}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Segmented Mode Selector */}
          <div className="flex border-b border-white/10 bg-slate-900/50 p-1 text-[10px] shrink-0 gap-1">
            <button
              type="button"
              data-skip-tooltip="true"
              onClick={() => setInspectorTab('hemodynamics')}
              className={`flex-1 py-1 font-bold rounded-md transition text-center cursor-pointer ${
                inspectorTab === 'hemodynamics'
                  ? 'bg-sky-500/20 text-sky-200 border border-sky-400/35 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Hemodynamics
            </button>
            <button
              type="button"
              data-skip-tooltip="true"
              onClick={() => setInspectorTab('metaphor')}
              className={`flex-1 py-1 font-bold rounded-md transition text-center flex items-center justify-center gap-1 cursor-pointer ${
                inspectorTab === 'metaphor'
                  ? 'bg-sky-500/20 text-sky-200 border border-sky-400/35 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sparkles className="h-3 w-3 text-amber-300" />
              Patient Guide
            </button>
            <button
              type="button"
              data-skip-tooltip="true"
              onClick={() => setInspectorTab('clinical')}
              className={`flex-1 py-1 font-bold rounded-md transition text-center cursor-pointer ${
                inspectorTab === 'clinical'
                  ? 'bg-sky-500/20 text-sky-200 border border-sky-400/35 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Clinical Specs
            </button>
          </div>

          {/* Tab Body: Scrollable */}
          <div className="p-2.5 overflow-y-auto flex-1 space-y-2 text-xs">
            {inspectorTab === 'hemodynamics' && (
              <div className="space-y-2">
                <div className="rounded-xl bg-slate-900/85 p-2 border border-white/10">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[9px] font-black uppercase tracking-wider text-emerald-300">
                      Pump &amp; Vascular Indices
                    </span>
                    <span className="text-[9px] font-mono text-slate-400 truncate max-w-[130px]">
                      {CARDIAC_RHYTHMS[rhythm]?.name || rhythm}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 text-[10px]">
                    <div className="p-1.5 rounded-lg bg-black/45 border border-white/5">
                      <div className="text-[8px] text-slate-400 uppercase">CO</div>
                      <div className="font-mono font-bold text-emerald-300 text-[11px]">
                        {hemo.coLMin} <span className="text-[8px] font-normal">L/m</span>
                      </div>
                    </div>
                    <div className="p-1.5 rounded-lg bg-black/45 border border-white/5">
                      <div className="text-[8px] text-slate-400 uppercase">SV</div>
                      <div className="font-mono font-bold text-sky-300 text-[11px]">
                        {hemo.svMl} <span className="text-[8px] font-normal">mL</span>
                      </div>
                    </div>
                    <div className="p-1.5 rounded-lg bg-black/45 border border-white/5">
                      <div className="text-[8px] text-slate-400 uppercase">EF%</div>
                      <div
                        className={`font-mono font-bold text-[11px] ${
                          hemo.efPct < 45 ? 'text-rose-300' : hemo.efPct < 55 ? 'text-amber-300' : 'text-emerald-300'
                        }`}
                      >
                        {hemo.efPct}%
                      </div>
                    </div>
                    <div className="p-1.5 rounded-lg bg-black/45 border border-white/5">
                      <div className="text-[8px] text-slate-400 uppercase">MAP</div>
                      <div
                        className={`font-mono font-bold text-[11px] ${
                          hemo.mapMmHg < 65 ? 'text-rose-300' : 'text-sky-300'
                        }`}
                      >
                        {hemo.mapMmHg} <span className="text-[8px] font-normal">mmHg</span>
                      </div>
                    </div>
                    <div className="p-1.5 rounded-lg bg-black/45 border border-white/5 col-span-2">
                      <div className="text-[8px] text-slate-400 uppercase">SVR (Afterload)</div>
                      <div className="font-mono font-bold text-amber-300 text-[11px]">
                        {hemo.svrDynes} <span className="text-[8px] font-normal">dyn·s/cm⁵</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Chamber Pressures & Live LV Pressure */}
                <div className="rounded-xl bg-slate-900/85 p-2 border border-white/10">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[9px] font-black uppercase tracking-wider text-sky-300">
                      Chamber Pressures
                    </span>
                    <span ref={lvInstantRef} className="text-[10px] font-mono font-bold text-rose-300">
                      {hemo.lvEdp} mmHg
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1 text-[10px]">
                    <div className="p-1.5 rounded-lg bg-black/45 border border-white/5">
                      <div className="text-[9px] text-slate-400">Left Ventricle</div>
                      <div className="font-mono font-bold text-rose-300 text-[11px]">
                        {hemo.lvPeak} / {hemo.lvEdp} mmHg
                      </div>
                    </div>
                    <div className="p-1.5 rounded-lg bg-black/45 border border-white/5">
                      <div className="text-[9px] text-slate-400">Systemic Aorta</div>
                      <div className="font-mono font-bold text-sky-300 text-[11px]">
                        {hemo.sbp} / {hemo.dbp} mmHg
                      </div>
                    </div>
                    <div className="p-1.5 rounded-lg bg-black/45 border border-white/5">
                      <div className="text-[9px] text-slate-400">Right Ventricle</div>
                      <div className="font-mono font-bold text-emerald-300 text-[11px]">
                        {hemo.rvPeak} / {hemo.rvEdp} mmHg
                      </div>
                    </div>
                    <div className="p-1.5 rounded-lg bg-black/45 border border-white/5">
                      <div className="text-[9px] text-slate-400">Atria (LA / RA)</div>
                      <div className="font-mono font-bold text-amber-300 text-[11px]">
                        {hemo.atrialMean + 3} / {hemo.atrialMean} mmHg
                      </div>
                    </div>
                  </div>
                </div>

                {/* Live Valvular Coaptation States (60fps DOM-driven) */}
                <div className="rounded-xl bg-slate-900/85 p-2 border border-white/10">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[9px] font-black uppercase tracking-wider text-rose-300">
                      Live Valvular Kinetics
                    </span>
                    <span
                      ref={phaseBadgeRef}
                      className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-sky-950/70 border border-sky-500/40 text-sky-200"
                    >
                      Diastole · Filling
                    </span>
                  </div>
                  <div className="w-full h-1 rounded-full bg-white/10 overflow-hidden mb-1.5">
                    <div
                      ref={phaseBarRef}
                      className="h-full rounded-full transition-none"
                      style={{ width: '0%', backgroundColor: '#38bdf8' }}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-1 text-[10px]">
                    <div className="p-1.5 rounded-lg bg-black/45 border border-white/5">
                      <div className="text-[9px] text-slate-400">Mitral Valve</div>
                      <div className="font-bold flex items-center gap-1 text-[10px]">
                        <span ref={mitralDotRef} className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        <span ref={mitralLabelRef} className="text-emerald-300">OPEN (Filling)</span>
                      </div>
                    </div>
                    <div className="p-1.5 rounded-lg bg-black/45 border border-white/5">
                      <div className="text-[9px] text-slate-400">Aortic Valve</div>
                      <div className="font-bold flex items-center gap-1 text-[10px]">
                        <span ref={aorticDotRef} className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                        <span ref={aorticLabelRef} className="text-amber-300">CLOSED (Perfusion)</span>
                      </div>
                    </div>
                    <div className="p-1.5 rounded-lg bg-black/45 border border-white/5">
                      <div className="text-[9px] text-slate-400">Tricuspid Valve</div>
                      <div className="font-bold flex items-center gap-1 text-[10px]">
                        <span ref={tricuspidDotRef} className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        <span ref={tricuspidLabelRef} className="text-emerald-300">OPEN (Filling)</span>
                      </div>
                    </div>
                    <div className="p-1.5 rounded-lg bg-black/45 border border-white/5">
                      <div className="text-[9px] text-slate-400">Pulmonary Valve</div>
                      <div className="font-bold flex items-center gap-1 text-[10px]">
                        <span ref={pulmonaryDotRef} className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                        <span ref={pulmonaryLabelRef} className="text-amber-300">CLOSED</span>
                      </div>
                    </div>
                  </div>
                </div>

                {selectedStructure && (
                  <div className="rounded-xl bg-sky-950/50 p-2 border border-sky-400/30 space-y-0.5">
                    <span className="text-[10px] font-bold uppercase text-sky-300">
                      Selected: {selectedStructure.name}
                    </span>
                    <p className="text-[11px] text-slate-200 leading-relaxed">
                      {selectedStructure.clinicalNotes}
                    </p>
                  </div>
                )}
              </div>
            )}

            {inspectorTab === 'metaphor' && (
              <div className="space-y-2">
                {selectedStructure?.visualMetaphor ? (
                  <>
                    <div className="rounded-xl bg-gradient-to-br from-sky-500/15 via-white/[0.04] to-indigo-500/15 p-2.5 border border-sky-400/25">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-sky-300 block">
                        Graphic Medicine Analogy
                      </span>
                      <p className="font-bold text-white text-xs mt-0.5">
                        {selectedStructure.visualMetaphor.metaphorTitle}
                      </p>
                      <p className="text-slate-300 text-[11px] leading-relaxed mt-1">
                        {selectedStructure.visualMetaphor.everydayAnalogy}
                      </p>
                    </div>

                    <div className="rounded-xl bg-white/[0.04] p-2.5 border border-white/10">
                      <span className="text-[9px] font-medium uppercase tracking-wider text-slate-400 block">
                        How It Connects to What You Feel
                      </span>
                      <p className="text-slate-200 text-[11px] mt-0.5 leading-relaxed">
                        {selectedStructure.visualMetaphor.patientFeelingExplanation}
                      </p>
                    </div>

                    <div className="rounded-xl bg-amber-500/10 p-2.5 border border-amber-400/25">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-amber-300">
                        Doctor-Patient Observation
                      </span>
                      <p className="text-amber-100/90 text-[11px] mt-0.5 leading-relaxed">
                        {selectedStructure.visualMetaphor.sharedDecisionPrompt}
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="rounded-xl bg-white/[0.03] p-4 text-center border border-white/10 space-y-2">
                    <Sparkles className="h-5 w-5 text-amber-400 mx-auto" />
                    <p className="text-xs text-slate-200 font-semibold">Interactive Graphic Medicine</p>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Click any chamber, valve, or vessel on the 3D heart or quick-select buttons above to view plain-language patient metaphors.
                    </p>
                  </div>
                )}
              </div>
            )}

            {inspectorTab === 'clinical' && (
              <div className="space-y-2">
                {selectedStructure ? (
                  <>
                    <div className="grid grid-cols-2 gap-1.5">
                      <div className="rounded-xl bg-white/[0.04] p-2 border border-white/10">
                        <span className="text-[9px] font-medium uppercase tracking-wider text-slate-400">
                          Normal Pressure
                        </span>
                        <p className="font-mono text-xs font-bold text-sky-300 mt-0.5">
                          {selectedStructure.normalPressureMmHg}
                        </p>
                      </div>
                      <div className="rounded-xl bg-white/[0.04] p-2 border border-white/10">
                        <span className="text-[9px] font-medium uppercase tracking-wider text-slate-400">
                          O₂ Saturation
                        </span>
                        <p
                          className={`font-mono text-xs font-bold mt-0.5 ${
                            selectedStructure.oxygenationStatus === 'oxygenated' ? 'text-rose-400' : 'text-sky-400'
                          }`}
                        >
                          {selectedStructure.oxygenSaturation}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-white/[0.04] p-2 border border-white/10">
                      <span className="text-[9px] font-medium uppercase tracking-wider text-slate-400 block mb-0.5">
                        Clinical Overview
                      </span>
                      <p className="text-slate-300 text-[11px] leading-relaxed">{selectedStructure.clinicalNotes}</p>
                    </div>

                    <div className="rounded-xl bg-rose-500/[0.1] p-2 border border-rose-500/25">
                      <div className="flex items-center gap-1.5 text-rose-300 font-bold text-[11px] mb-0.5">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        Pathophysiology &amp; Screening Notes
                      </div>
                      <p className="text-rose-200/90 text-[11px] leading-relaxed">
                        {selectedStructure.pathophysiologyNotes}
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="p-3 text-center text-slate-400 text-xs">
                    Click any anatomical vessel, valve, or chamber on the 3D heart to view clinical hemodynamics.
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      )}

      {/* Accessible Floating Bottom Control Dock */}
      {showPlaybackToolbar && (
        <div className="pointer-events-auto absolute bottom-2.5 left-2.5 right-2.5 z-20 flex justify-center">
          <div className="max-w-full flex flex-wrap items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-2xl bg-slate-950/92 backdrop-blur-2xl border border-sky-400/20 shadow-2xl">
            {/* 1. Play / Pause */}
            <button
              type="button"
              data-skip-tooltip="true"
              onClick={onTogglePlay}
              className={`min-h-[34px] min-w-[34px] flex items-center justify-center rounded-xl px-2 text-xs font-bold transition cursor-pointer ${
                isPlaying
                  ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 border border-amber-500/40'
                  : 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/40'
              }`}
              title={isPlaying ? 'Pause cardiac cycle' : 'Resume cardiac cycle'}
              aria-label={isPlaying ? 'Pause simulation' : 'Resume simulation'}
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>

            {/* 2. BPM Range Slider */}
            <div className="flex items-center gap-1.5 bg-slate-900/90 px-2 py-1 rounded-xl border border-white/10">
              <input
                type="range"
                min={40}
                max={180}
                value={bpm}
                onChange={(e) => onBpmChange(Number(e.target.value))}
                className="w-16 sm:w-20 accent-emerald-400 cursor-pointer h-1.5 bg-white/10 rounded-full"
                aria-label="Heart Rate Slider"
              />
              <span className="font-mono text-[11px] font-bold text-white w-12 text-right tabular-nums">
                {bpm} <span className="text-[9px] text-sky-300/80">BPM</span>
              </span>
            </div>

            {/* 3. Rhythm Pills + Speed Cycle */}
            <div className="flex flex-wrap items-center gap-0.5 bg-slate-900/90 p-0.5 rounded-xl border border-white/10">
              {RHYTHM_OPTIONS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  data-skip-tooltip="true"
                  onClick={() => onRhythmChange(r.id)}
                  className={`min-h-[28px] px-2 py-0.5 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                    rhythm === r.id
                      ? 'bg-sky-500/25 text-sky-100 border border-sky-400/50 shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {r.label}
                </button>
              ))}
              <button
                type="button"
                data-skip-tooltip="true"
                onClick={cyclePlaybackSpeed}
                className="min-h-[28px] px-1.5 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-sky-500/20 text-sky-300 hover:bg-sky-500/30 border border-sky-400/35 ml-0.5 transition cursor-pointer"
                title="Cycle simulation speed (0.5x / 1x / 2x)"
                aria-label="Playback speed"
              >
                {playbackSpeed}x
              </button>
            </div>

            {/* 4. Blood Flow Toggle (OFF by default) */}
            <button
              type="button"
              data-skip-tooltip="true"
              onClick={onToggleParticles}
              aria-pressed={showParticles}
              className={`min-h-[34px] flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10px] font-bold transition border cursor-pointer ${
                showParticles
                  ? 'bg-gradient-to-r from-sky-500/30 via-cyan-500/20 to-rose-500/25 text-white border-sky-400/60 shadow-sm'
                  : 'bg-slate-900/90 text-slate-300 border-white/10 hover:text-white hover:bg-white/10'
              }`}
              title={showParticles ? 'Hide blood flow streamlines' : 'Show animated blood flow streamlines'}
            >
              <Waves className={`h-3.5 w-3.5 ${showParticles ? 'text-sky-300' : 'text-slate-400'}`} />
              <span>Blood Flow</span>
            </button>

            {/* 5. Explode Slider (All 3D modes) */}
            {supportsExplode && (
              <div className="flex items-center gap-1.5 bg-slate-900/90 px-2 py-1 rounded-xl border border-sky-400/20">
                <Layers className="h-3 w-3 text-sky-300 shrink-0" />
                <span className="text-[10px] text-sky-300 font-bold">Explode</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={explodedAmount}
                  onChange={(e) => onExplodedChange(parseFloat(e.target.value))}
                  className="w-14 sm:w-16 accent-sky-400 cursor-pointer h-1.5 bg-white/10 rounded-full"
                  aria-label="Exploded Dissection"
                />
              </div>
            )}

            {/* 6. Cutaway + Axial Slice */}
            {supportsClipping && (
              <div className="flex items-center gap-1 bg-slate-900/90 p-0.5 rounded-xl border border-white/10">
                {onToggleCutaway && (
                  <button
                    type="button"
                    data-skip-tooltip="true"
                    onClick={onToggleCutaway}
                    aria-pressed={isCutaway}
                    className={`min-h-[28px] flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                      isCutaway
                        ? 'bg-rose-500/30 text-rose-200 border border-rose-400/50'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                    title="Toggle coronal cutaway bisection"
                  >
                    <Scissors className="h-3 w-3" />
                    <span>Cutaway</span>
                  </button>
                )}
                <button
                  type="button"
                  data-skip-tooltip="true"
                  onClick={() => onClippingChange(clippingPosition === null ? 0.15 : null)}
                  aria-pressed={clippingPosition !== null}
                  className={`min-h-[28px] px-2 py-0.5 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                    clippingPosition !== null
                      ? 'bg-amber-500/25 text-amber-200 border border-amber-400/40'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                  title="Toggle axial slice plane"
                >
                  Slice
                </button>
                {clippingPosition !== null && (
                  <input
                    type="range"
                    min={-1.4}
                    max={1.4}
                    step={0.05}
                    value={clippingPosition}
                    onChange={(e) => onClippingChange(parseFloat(e.target.value))}
                    className="w-14 accent-amber-400 cursor-pointer h-1.5 bg-white/10 rounded-full mx-1"
                    aria-label="Axial Slice Depth"
                  />
                )}
              </div>
            )}

            {/* 7. PBR / X-Ray / Wireframe */}
            <div className="flex items-center gap-0.5 bg-slate-900/90 p-0.5 rounded-xl border border-white/10">
              {(
                [
                  { id: 'anatomical', label: 'PBR' },
                  { id: 'xray', label: 'X-Ray' },
                  { id: 'wireframe', label: 'Wire' },
                ] as { id: VisualizationMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  data-skip-tooltip="true"
                  onClick={() => onViewModeChange(m.id)}
                  className={`min-h-[28px] px-2 py-0.5 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                    viewMode === m.id
                      ? 'bg-gradient-to-r from-blue-600 to-sky-600 text-white shadow-sm'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* 8. Reset */}
            <button
              type="button"
              data-skip-tooltip="true"
              onClick={onResetCamera}
              className="min-h-[34px] flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white/[0.06] hover:bg-sky-500/15 text-slate-200 hover:text-sky-200 border border-white/10 hover:border-sky-400/40 text-[10px] font-bold transition cursor-pointer"
              title="Reset camera, explode, and cutaway"
              aria-label="Reset 3D View"
            >
              <RotateCcw className="h-3 w-3" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </div>
      )}

      {/* Doctor-Patient Visual Arts & Shared Decision-Making Modal */}
      <ModernModal
        isOpen={isModalOpen}
        onClose={() => setModalOpen(false)}
        variant="glass"
        maxWidth="3xl"
        title="Doctor-Patient Visual Arts & Shared Consultation"
        subtitle="Evidence-based Graphic Medicine & Visual Thinking Strategies (VTS)"
        icon={<Sparkles className="h-5 w-5 text-amber-300" />}
        footer={
          <div className="w-full flex flex-wrap items-center justify-between gap-3 text-left">
            <div className="text-[11px] text-slate-400">
              Grounding: Graphic Medicine (Dr. Ian Williams) · VTS (Harvard/Boston Univ)
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrintHandout}
                className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] px-4 py-2 text-xs font-bold text-white border border-white/15 transition shadow-sm cursor-pointer"
                aria-label="Print Care Handout"
              >
                <Printer className="h-4 w-4 text-sky-300" />
                Print Care Handout
              </button>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[44px] flex items-center justify-center rounded-full bg-sky-600 hover:bg-sky-500 px-5 py-2 text-xs font-bold text-white transition shadow-sm cursor-pointer"
                aria-label="Return to 3D Heart model"
              >
                Return to 3D Heart
              </button>
            </div>
          </div>
        }
      >
        <div className="flex flex-col space-y-4 text-slate-100 text-left">
          <div className="flex border-b border-white/10 pb-2 gap-2">
            <button
              type="button"
              onClick={() => setActiveModalTab('metaphors')}
              className={`min-h-[44px] px-3 pb-2 text-xs font-medium border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                activeModalTab === 'metaphors'
                  ? 'border-sky-400 text-sky-300 font-bold'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <Waves className="h-4 w-4" />
              Graphic Medicine Metaphors
            </button>
            <button
              type="button"
              onClick={() => setActiveModalTab('vtsGuide')}
              className={`min-h-[44px] px-3 pb-2 text-xs font-medium border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                activeModalTab === 'vtsGuide'
                  ? 'border-sky-400 text-sky-300 font-bold'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <Compass className="h-4 w-4" />
              3-Step VTS Consultation Guide
            </button>
            <button
              type="button"
              onClick={() => setActiveModalTab('questions')}
              className={`min-h-[44px] px-3 pb-2 text-xs font-medium border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                activeModalTab === 'questions'
                  ? 'border-sky-400 text-sky-300 font-bold'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <MessageSquare className="h-4 w-4" />
              Patient Voice Questions
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {activeModalTab === 'metaphors' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {Object.values(GRAPHIC_MEDICINE_METAPHORS).map((meta) => (
                    <button
                      key={meta.id}
                      type="button"
                      onClick={() => setSelectedMetaphorKey(meta.id)}
                      className={`p-3 rounded-2xl border text-left transition flex flex-col justify-between cursor-pointer ${
                        selectedMetaphorKey === meta.id
                          ? 'bg-sky-500/15 border-sky-400/40 text-white shadow-md'
                          : 'bg-white/[0.03] border-white/[0.06] text-slate-400 hover:bg-white/[0.07] hover:text-white'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2 mb-1.5">
                          {meta.iconName === 'waves' && <Waves className="h-4 w-4 text-sky-400" />}
                          {meta.iconName === 'zap' && <Zap className="h-4 w-4 text-amber-400" />}
                          {meta.iconName === 'heart' && <Heart className="h-4 w-4 text-rose-400" />}
                          <span className="text-xs font-bold">{meta.title.split('(')[0]}</span>
                        </div>
                        <p className="text-[11px] text-slate-300 leading-snug line-clamp-2">{meta.subtitle}</p>
                      </div>
                    </button>
                  ))}
                </div>

                {GRAPHIC_MEDICINE_METAPHORS[selectedMetaphorKey] && (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-3">
                    <div>
                      <h4 className="text-sm font-bold text-white">
                        {GRAPHIC_MEDICINE_METAPHORS[selectedMetaphorKey].title}
                      </h4>
                      <p className="text-xs text-sky-300 mt-0.5">
                        {GRAPHIC_MEDICINE_METAPHORS[selectedMetaphorKey].subtitle}
                      </p>
                    </div>

                    <div className="rounded-xl bg-sky-950/40 p-3 border border-sky-400/20">
                      <span className="text-[10px] uppercase font-bold text-sky-400 tracking-wider">
                        Everyday Analogy for Patient Dialogue
                      </span>
                      <p className="text-xs text-slate-200 mt-1 leading-relaxed">
                        {GRAPHIC_MEDICINE_METAPHORS[selectedMetaphorKey].everydayAnalogy}
                      </p>
                    </div>

                    <div className="rounded-xl bg-white/[0.02] p-3 border border-white/[0.06]">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                        Clinical &amp; Patient Plain-Language Explanation
                      </span>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                        {GRAPHIC_MEDICINE_METAPHORS[selectedMetaphorKey].patientExplanation}
                      </p>
                    </div>

                    <div className="rounded-xl bg-amber-500/10 p-3 border border-amber-400/25">
                      <span className="text-[10px] uppercase font-bold text-amber-300 tracking-wider flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Dialogue Prompt for Shared Decision-Making
                      </span>
                      <p className="text-xs text-amber-100 mt-1 italic">
                        &quot;{GRAPHIC_MEDICINE_METAPHORS[selectedMetaphorKey].dialoguePrompt}&quot;
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeModalTab === 'vtsGuide' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Visual Thinking Strategies (VTS) encourage doctors and patients to examine the 3D model together as equal partners:
                </p>
                <div className="space-y-3">
                  {VTS_CONSULTATION_STEPS.map((step) => (
                    <div
                      key={step.stepNumber}
                      className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 flex gap-4 items-start"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/20 text-sky-300 font-mono text-xs font-bold border border-sky-400/30">
                        {step.stepNumber}
                      </div>
                      <div className="space-y-1.5 flex-1">
                        <h4 className="text-xs font-bold text-white">{step.title}</h4>
                        <p className="text-[11px] text-slate-400">{step.objective}</p>
                        <div className="rounded-xl bg-white/[0.04] p-2.5 border border-white/[0.06]">
                          <span className="text-[10px] uppercase font-bold text-sky-300 block">
                            Doctor Facilitation Question
                          </span>
                          <p className="text-xs text-slate-200 mt-0.5 italic">{step.doctorPrompt}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeModalTab === 'questions' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Patients often feel intimidated by medical jargon. These evidence-based prompts empower patients to ask meaningful questions:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PATIENT_EMPOWERMENT_PROMPTS.map((prompt) => (
                    <div
                      key={prompt.category}
                      className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 space-y-2 flex flex-col justify-between"
                    >
                      <div>
                        <span className="rounded-full bg-white/[0.08] px-2 py-0.5 text-[10px] font-bold text-sky-300 border border-white/10">
                          {prompt.category}
                        </span>
                        <p className="text-xs font-semibold text-white mt-2 leading-relaxed">
                          &quot;{prompt.question}&quot;
                        </p>
                      </div>
                      <p className="text-[11px] text-slate-400 border-t border-white/[0.06] pt-2">
                        <span className="font-semibold text-slate-300">Why it matters:</span> {prompt.clinicalRationale}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </ModernModal>
    </div>
  );
};
