import React, { useState, useRef, useEffect, useMemo } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';
import {
  createEcgState,
  drawEcgGrid,
  getEcgRhythmMetrics,
  sampleEcgDetailedAtTime,
  updateEcgState,
  type EcgRhythm,
  type EcgWaveformState,
} from '../../utils/ecgWaveform';
import {
  HeartPulse,
  Activity,
  Sparkles,
  Stethoscope,
  Volume2,
  AlertTriangle,
  Waves,
  Gauge,
  Layers,
} from 'lucide-react';

export type CardioTarget =
  | 'LAD'
  | 'LCX'
  | 'RCA'
  | 'AORTA'
  | 'MYOCARDIUM'
  | 'PULMONARY_ARTERY'
  | 'AORTIC_VALVE'
  | 'MITRAL_VALVE'
  | 'TRICUSPID_VALVE'
  | 'PULMONARY_VALVE';

export type HeartViewMode = 'CIRCULATION' | 'VALVES' | 'PERFUSION';

export interface CardiovascularHeartDiagramProps {
  highlightTargets?: string[];
  riskLevel?: 'LOW' | 'MODERATE' | 'ELEVATED' | 'CRITICAL';
  vesselRisks?: {
    lad?: number;
    lcx?: number;
    rca?: number;
  };
  cadProbability?: number;
  pulseBpm?: number;
  selectedStructureId?: CardioTarget | null;
  onSelectStructure?: (structure: CardioTarget) => void;
  className?: string;
  compact?: boolean;
  theme?: 'dark' | 'light';
  layout?: 'side-by-side' | 'stacked';
}

interface ValveAuscultationData {
  valveName: string;
  leafletCount: number;
  anatomicalLocation: string;
  primarySound: string;
  auscultationPoint: string;
  systolicMurmur?: string;
  diastolicMurmur?: string;
  clinicalRedFlag: string;
}

interface StructureDetail {
  id: CardioTarget;
  name: string;
  subheading: string;
  anatomicalLocation: string;
  clinicalSignificance: string;
  screeningSignal: string;
  normalStatus: string;
  valveData?: ValveAuscultationData;
}

const STRUCTURE_DATA: Record<CardioTarget, StructureDetail> = {
  LAD: {
    id: 'LAD',
    name: 'Left Anterior Descending (LAD)',
    subheading: 'Anterior Interventricular Circulation',
    anatomicalLocation: 'Anterior interventricular sulcus',
    clinicalSignificance: 'Supplies 45–55% LV myocardium; anterior wall & apex',
    screeningSignal: 'Primary CAD predictor; sensitive to SBP and LDL elevation',
    normalStatus: 'Laminar flow > 250 mL/min',
  },
  LCX: {
    id: 'LCX',
    name: 'Left Circumflex (LCX)',
    subheading: 'Posterolateral LV Perfusion',
    anatomicalLocation: 'Left atrioventricular groove',
    clinicalSignificance: 'Supplies posterolateral LV and lateral papillary muscle',
    screeningSignal: 'Correlated with dyslipidemia and multi-vessel CAD',
    normalStatus: 'Smooth diastolic perfusion',
  },
  RCA: {
    id: 'RCA',
    name: 'Right Coronary Artery (RCA)',
    subheading: 'Right Ventricular & Nodal Branch',
    anatomicalLocation: 'Right atrioventricular sulcus',
    clinicalSignificance: 'Supplies right ventricle, inferior wall, SA/AV nodes',
    screeningSignal: 'Inferior ischemia and conduction risk',
    normalStatus: 'Continuous RV and nodal perfusion',
  },
  AORTA: {
    id: 'AORTA',
    name: 'Ascending Aorta & Arch',
    subheading: 'Systemic Outflow & Compliance',
    anatomicalLocation: 'LV outflow tract to aortic arch',
    clinicalSignificance: 'Buffers systolic ejection pressure (Windkessel effect)',
    screeningSignal: 'Stiffness correlates with widened pulse pressure',
    normalStatus: 'Elastic systolic damping',
  },
  MYOCARDIUM: {
    id: 'MYOCARDIUM',
    name: 'LV Myocardium & Apex',
    subheading: 'Left Ventricular Contractile Mass',
    anatomicalLocation: 'Left ventricular muscular wall and apex',
    clinicalSignificance: 'Primary cardiac pump; vulnerable to subendocardial ischemia',
    screeningSignal: 'Regional wall motion abnormalities (RWMA) reduce EF',
    normalStatus: 'Normal EF 55–70% with synchronized contraction',
  },
  PULMONARY_ARTERY: {
    id: 'PULMONARY_ARTERY',
    name: 'Pulmonary Artery Trunk',
    subheading: 'Pulmonary Inflow Trunk',
    anatomicalLocation: 'RV outflow to pulmonary vascular bed',
    clinicalSignificance: 'Directs systemic venous return for gas exchange',
    screeningSignal: 'Resistance reflects pulmonary congestion',
    normalStatus: 'Mean PAP < 20 mmHg',
  },
  AORTIC_VALVE: {
    id: 'AORTIC_VALVE',
    name: 'Aortic Valve (Semilunar)',
    subheading: 'LV Outflow Semilunar Valve',
    anatomicalLocation: 'LV outflow tract at aortic root',
    clinicalSignificance: 'Prevents diastolic regurgitation; outflow obstruction in stenosis',
    screeningSignal: 'Exertional syncope, angina, dyspnea triad',
    normalStatus: 'Orifice 3.0–4.0 cm²; mean gradient < 5 mmHg',
    valveData: {
      valveName: 'Aortic Valve',
      leafletCount: 3,
      anatomicalLocation: 'Root of ascending aorta',
      primarySound: 'S2 (A2 component)',
      auscultationPoint: 'Right 2nd ICS, sternal border',
      systolicMurmur: 'Crescendo-decrescendo ejection (Aortic Stenosis)',
      diastolicMurmur: 'Decrescendo blowing murmur (Aortic Regurgitation)',
      clinicalRedFlag: 'Exertional syncope or angina',
    },
  },
  MITRAL_VALVE: {
    id: 'MITRAL_VALVE',
    name: 'Mitral Valve (Bicuspid)',
    subheading: 'Left Atrioventricular Valve',
    anatomicalLocation: 'Left atrioventricular junction',
    clinicalSignificance: 'Maintains LV systolic pressure; papillary ischemia causes regurgitation',
    screeningSignal: 'Orthopnea, PND, elevated BNP',
    normalStatus: 'Orifice 4.0–6.0 cm²; competent seal',
    valveData: {
      valveName: 'Mitral Valve',
      leafletCount: 2,
      anatomicalLocation: 'Left atrioventricular junction',
      primarySound: 'S1 (M1 component)',
      auscultationPoint: 'Left 5th ICS, midclavicular line (apex)',
      systolicMurmur: 'Holosystolic murmur to axilla (Mitral Regurgitation)',
      diastolicMurmur: 'Mid-diastolic rumble with opening snap (Mitral Stenosis)',
      clinicalRedFlag: 'Acute pulmonary edema or new AFib',
    },
  },
  TRICUSPID_VALVE: {
    id: 'TRICUSPID_VALVE',
    name: 'Tricuspid Valve (Trifoliate)',
    subheading: 'Right Atrioventricular Valve',
    anatomicalLocation: 'Right atrioventricular junction',
    clinicalSignificance: 'Regulates forward RV filling; incompetence causes venous congestion',
    screeningSignal: 'Elevated JVP and hepatomegaly',
    normalStatus: 'Orifice 7.0–9.0 cm²; competent seal',
    valveData: {
      valveName: 'Tricuspid Valve',
      leafletCount: 3,
      anatomicalLocation: 'Right atrioventricular junction',
      primarySound: 'S1 (T1 component)',
      auscultationPoint: 'Left 4th–5th ICS, parasternal border',
      systolicMurmur: 'Holosystolic murmur accentuating with inspiration (TR)',
      clinicalRedFlag: 'Elevated JVP and peripheral edema',
    },
  },
  PULMONARY_VALVE: {
    id: 'PULMONARY_VALVE',
    name: 'Pulmonary Valve (Semilunar)',
    subheading: 'RV Outflow Semilunar Valve',
    anatomicalLocation: 'RV outflow tract at pulmonary trunk',
    clinicalSignificance: 'Prevents diastolic backflow into RV; reflects PAH severity',
    screeningSignal: 'Loud P2 indicates pulmonary arterial hypertension',
    normalStatus: 'Physiological respiratory splitting of S2',
    valveData: {
      valveName: 'Pulmonary Valve',
      leafletCount: 3,
      anatomicalLocation: 'Base of pulmonary trunk',
      primarySound: 'S2 (P2 component)',
      auscultationPoint: 'Left 2nd ICS, sternal border',
      systolicMurmur: 'Systolic ejection murmur (Pulmonic Stenosis)',
      diastolicMurmur: 'Graham Steell murmur (severe PAH)',
      clinicalRedFlag: 'Right heart failure signs or loud P2',
    },
  },
};

/**
 * 100% Offline synthesized heart sound generator using standard Web Audio API.
 */
class HeartSoundSynthesizer {
  private ctx: AudioContext | null = null;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  dispose(): void {
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close();
      this.ctx = null;
    }
  }

  playHeartBeat(hasSystolicMurmur = false, hasDiastolicMurmur = false) {
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      // S1 (Lub): ~115 Hz damped sine wave
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(115, now);
      osc1.frequency.exponentialRampToValueAtTime(45, now + 0.12);

      gain1.gain.setValueAtTime(0.35, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.13);

      // Systolic Murmur
      if (hasSystolicMurmur) {
        const bufferSize = Math.floor(ctx.sampleRate * 0.16);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / bufferSize);
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 420;
        filter.Q.value = 1.8;

        const murmurGain = ctx.createGain();
        murmurGain.gain.setValueAtTime(0.12, now + 0.07);
        murmurGain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);

        noise.connect(filter);
        filter.connect(murmurGain);
        murmurGain.connect(ctx.destination);

        noise.start(now + 0.07);
        noise.stop(now + 0.24);
      }

      // S2 (Dub): ~145 Hz crisp damped pulse
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(145, now + 0.26);
      osc2.frequency.exponentialRampToValueAtTime(55, now + 0.36);

      gain2.gain.setValueAtTime(0.3, now + 0.26);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.26);
      osc2.stop(now + 0.37);

      // Diastolic Murmur
      if (hasDiastolicMurmur) {
        const bufferSize = Math.floor(ctx.sampleRate * 0.2);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-3 * (i / bufferSize));
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 350;

        const murmurGain = ctx.createGain();
        murmurGain.gain.setValueAtTime(0.1, now + 0.32);
        murmurGain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);

        noise.connect(filter);
        filter.connect(murmurGain);
        murmurGain.connect(ctx.destination);

        noise.start(now + 0.32);
        noise.stop(now + 0.53);
      }
    } catch {
      // Audio fallback without crashing
    }
  }
}

export const CardiovascularHeartDiagram: React.FC<CardiovascularHeartDiagramProps> = ({
  highlightTargets = ['LAD', 'LCX', 'RCA'],
  riskLevel = 'LOW',
  vesselRisks = { lad: 0.35, lcx: 0.22, rca: 0.28 },
  cadProbability = 0.38,
  pulseBpm,
  selectedStructureId,
  onSelectStructure,
  className = '',
  compact = false,
  theme = 'dark',
  layout = 'side-by-side',
}) => {
  const isLight = theme === 'light';
  const isStacked = compact || layout === 'stacked';
  const [internalSelected, setInternalSelected] = useState<CardioTarget>('LAD');
  const [viewMode, setViewMode] = useState<HeartViewMode>('CIRCULATION');
  const [livePulseEnabled, setLivePulseEnabled] = useState<boolean>(true);
  const [showBloodFlow, setShowBloodFlow] = useState<boolean>(true);
  const [showValveMarkers, setShowValveMarkers] = useState<boolean>(true);
  const [stenosisDemoSeverity, setStenosisDemoSeverity] = useState<'AUTO' | '75_CALCIFIED' | '20_FIBROUS'>('AUTO');
  const [isStented, setIsStented] = useState<boolean>(false);
  const [hypokinesisModeManual, setHypokinesisModeManual] = useState<boolean | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const prefersReducedMotion = usePrefersReducedMotion();

  const synthRef = useRef<HeartSoundSynthesizer | null>(null);
  const audioTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const getSynth = () => {
    if (!synthRef.current) {
      synthRef.current = new HeartSoundSynthesizer();
    }
    return synthRef.current;
  };

  useEffect(() => {
    return () => {
      synthRef.current?.dispose();
      synthRef.current = null;
      if (audioTimeoutRef.current) {
        clearTimeout(audioTimeoutRef.current);
      }
    };
  }, []);

  const activeStructureId = selectedStructureId !== undefined ? selectedStructureId : internalSelected;
  const activeDetail = (activeStructureId && STRUCTURE_DATA[activeStructureId]) || STRUCTURE_DATA.LAD;

  const handleSelect = (id: CardioTarget) => {
    setInternalSelected(id);
    onSelectStructure?.(id);
    if (id.includes('_VALVE')) {
      setViewMode('VALVES');
    }
  };

  const isHighlighted = (id: CardioTarget) => highlightTargets.includes(id);

  // Synchronized pulse BPM calculation
  const calculatedBpm =
    pulseBpm ??
    (riskLevel === 'CRITICAL'
      ? 112
      : riskLevel === 'ELEVATED'
        ? 96
        : riskLevel === 'MODERATE'
          ? 82
          : 72);

  // Pulse period in seconds
  const cardiacCycleSeconds = (60 / calculatedBpm).toFixed(2);
  const pulseDuration = `${cardiacCycleSeconds}s`;

  // Ischemic hypokinesis mode determination
  const isIschemicHypokinesisActive =
    hypokinesisModeManual !== null
      ? hypokinesisModeManual
      : riskLevel === 'CRITICAL' || riskLevel === 'ELEVATED' || cadProbability >= 0.5;

  // Derive clinical ECG rhythm & ST deviation from riskLevel, CAD probability, BPM, and hypokinesis toggle
  const ecgRhythm: EcgRhythm = useMemo(() => {
    if (riskLevel === 'CRITICAL' && (calculatedBpm >= 135 || cadProbability >= 0.85)) {
      return 'vtach';
    }
    if (isIschemicHypokinesisActive || cadProbability >= 0.5 || riskLevel === 'CRITICAL') {
      return 'stemi';
    }
    if (riskLevel === 'ELEVATED') {
      return calculatedBpm >= 95 ? 'sinus_tachy' : 'afib';
    }
    if (calculatedBpm > 100) return 'sinus_tachy';
    if (calculatedBpm < 60) return 'sinus_brady';
    return 'normal';
  }, [riskLevel, cadProbability, calculatedBpm, isIschemicHypokinesisActive]);

  const ecgStElevation = useMemo(() => {
    if (ecgRhythm !== 'stemi') return 0;
    const base = isIschemicHypokinesisActive ? 0.30 : 0.20;
    return Math.min(0.45, Math.max(base, cadProbability * 0.45));
  }, [ecgRhythm, isIschemicHypokinesisActive, cadProbability]);

  const ecgMetrics = useMemo(
    () => getEcgRhythmMetrics(ecgRhythm, calculatedBpm, ecgStElevation),
    [ecgRhythm, calculatedBpm, ecgStElevation],
  );

  const ecgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ecgStateRef = useRef<EcgWaveformState>(
    createEcgState({ rhythm: ecgRhythm, bpm: calculatedBpm, stElevation: ecgStElevation }),
  );
  const ecgTimeRef = useRef<number>(0);
  const ecgRhythmRef = useRef<EcgRhythm>(ecgRhythm);
  const livePulseRef = useRef<boolean>(livePulseEnabled);
  const reducedMotionRef = useRef<boolean>(prefersReducedMotion);

  useEffect(() => {
    ecgRhythmRef.current = ecgRhythm;
    livePulseRef.current = livePulseEnabled;
    reducedMotionRef.current = prefersReducedMotion;
  }, [ecgRhythm, livePulseEnabled, prefersReducedMotion]);

  useEffect(() => {
    ecgStateRef.current = updateEcgState(
      ecgStateRef.current,
      { rhythm: ecgRhythm, bpm: calculatedBpm, stElevation: ecgStElevation },
      ecgTimeRef.current,
    );
  }, [ecgRhythm, calculatedBpm, ecgStElevation]);

  // 60fps high-DPI Lead II ECG oscilloscope canvas with IntersectionObserver & tab visibility pause
  useEffect(() => {
    const canvas = ecgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cssWidth = canvas.clientWidth || 640;
    let cssHeight = canvas.clientHeight || 56;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const configureCanvas = () => {
      cssWidth = Math.max(200, canvas.clientWidth || 640);
      cssHeight = Math.max(48, canvas.clientHeight || 56);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cssWidth * dpr);
      canvas.height = Math.round(cssHeight * dpr);
    };

    configureCanvas();

    let cursorX = 0;
    let prevSampleY: number | null = null;
    let lastTs = performance.now();
    let rafId = 0;
    let isInView = true;
    let isTabVisible = !document.hidden;

    const getTraceColor = (r: EcgRhythm) => {
      if (r === 'vtach' || r === 'stemi') return '#fb7185';
      if (r === 'afib' || r === 'sinus_tachy') return '#fbbf24';
      return '#22d3ee';
    };

    const paintBackdropSlice = (xStart: number, sliceWidth: number) => {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.beginPath();
      ctx.rect(xStart, 0, sliceWidth, cssHeight);
      ctx.clip();
      ctx.fillStyle = '#020b14';
      ctx.fillRect(xStart, 0, sliceWidth, cssHeight);
      drawEcgGrid(ctx, cssWidth, cssHeight, { theme: 'dark', minorPx: 6, majorEvery: 5 });
      ctx.restore();
    };

    const drawStaticSnapshot = () => {
      paintBackdropSlice(0, cssWidth);
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const midY = cssHeight * 0.62;
      const scaleY = cssHeight * 0.42;
      const color = getTraceColor(ecgRhythmRef.current);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.85;
      ctx.lineJoin = 'round';
      ctx.shadowColor = color;
      ctx.shadowBlur = 4;
      ctx.beginPath();
      const durationSec = cssWidth / 96;
      for (let x = 0; x <= cssWidth; x += 1) {
        const t = ecgTimeRef.current + (x / cssWidth) * durationSec;
        const v = sampleEcgDetailedAtTime(t, ecgStateRef.current).voltageMv;
        const y = Math.max(4, Math.min(cssHeight - 4, midY - v * scaleY));
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.restore();
    };

    const resizeObserver = new ResizeObserver(() => {
      configureCanvas();
      cursorX = 0;
      prevSampleY = null;
      if (reducedMotionRef.current || !livePulseRef.current) {
        drawStaticSnapshot();
      } else {
        paintBackdropSlice(0, cssWidth);
      }
    });
    resizeObserver.observe(canvas);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isInView = entries[0]?.isIntersecting ?? true;
        if (isInView) {
          lastTs = performance.now();
        }
      },
      { threshold: 0.05 },
    );
    intersectionObserver.observe(canvas);

    const handleVisibility = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible) {
        lastTs = performance.now();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    if (reducedMotionRef.current || !livePulseRef.current) {
      drawStaticSnapshot();
      return () => {
        resizeObserver.disconnect();
        intersectionObserver.disconnect();
        document.removeEventListener('visibilitychange', handleVisibility);
      };
    }

    paintBackdropSlice(0, cssWidth);
    const sweepSpeedPxPerSec = 96;
    const eraseGapPx = 16;

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      if (!isInView || !isTabVisible || !livePulseRef.current) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const advancePx = Math.max(0.8, dt * sweepSpeedPxPerSec);
      const nextCursorX = cursorX + advancePx;

      // Clear erase bar ahead of leading beam
      if (nextCursorX + eraseGapPx <= cssWidth) {
        paintBackdropSlice(nextCursorX, eraseGapPx);
      } else {
        const tail = Math.max(0, cssWidth - nextCursorX);
        if (tail > 0) paintBackdropSlice(nextCursorX, tail);
        const wrapWidth = eraseGapPx - tail;
        if (wrapWidth > 0) paintBackdropSlice(0, wrapWidth);
      }

      const steps = Math.max(2, Math.ceil(dt * 240));
      const midY = cssHeight * 0.62;
      const scaleY = cssHeight * 0.42;
      const color = getTraceColor(ecgRhythmRef.current);

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.85;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = color;
      ctx.shadowBlur = 4;

      let drawX = cursorX;
      let lastY = prevSampleY;

      ctx.beginPath();
      for (let s = 1; s <= steps; s++) {
        const frac = s / steps;
        const tSample = ecgTimeRef.current + dt * frac;
        const sample = sampleEcgDetailedAtTime(tSample, ecgStateRef.current);
        const xSample = (cursorX + advancePx * frac) % cssWidth;
        const ySample = Math.max(4, Math.min(cssHeight - 4, midY - sample.voltageMv * scaleY));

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
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(drawX, lastY, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ecgTimeRef.current += dt;
      cursorX = nextCursorX % cssWidth;
      prevSampleY = lastY;
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [prefersReducedMotion, livePulseEnabled, ecgRhythm, calculatedBpm, ecgStElevation]);

  // Selected coronary artery stenosis calculation
  const getSelectedCoronaryStenosis = () => {
    const isCoronary = activeStructureId === 'LAD' || activeStructureId === 'LCX' || activeStructureId === 'RCA';
    if (!isCoronary) return null;

    if (isStented) {
      return {
        vessel: activeStructureId,
        percentage: 8,
        type: 'Post-PCI Stent (Patent)',
        ffr: 0.96,
        morphology: 'Drug-eluting stent (DES) with optimal radial strut expansion',
        hemodynamics: 'Normal laminar hyperemic reserve restored (CFR > 3.2)',
        isSevere: false,
      };
    }

    const vesselKey = activeStructureId.toLowerCase() as 'lad' | 'lcx' | 'rca';
    const risk = vesselRisks[vesselKey] ?? 0.35;

    if (stenosisDemoSeverity === '75_CALCIFIED') {
      return {
        vessel: activeStructureId,
        percentage: 75,
        type: 'Severe Calcified Plaque',
        ffr: 0.72,
        morphology: 'Eccentric fibrocalcific atheroma with lipid pool',
        hemodynamics: 'Flow-limiting pressure drop during exertion',
        isSevere: true,
      };
    }
    if (stenosisDemoSeverity === '20_FIBROUS') {
      return {
        vessel: activeStructureId,
        percentage: 20,
        type: 'Mild Intimal Thickening',
        ffr: 0.95,
        morphology: 'Concentric intimal hyperplasia without obstruction',
        hemodynamics: 'Preserved coronary flow reserve (CFR > 3.0)',
        isSevere: false,
      };
    }

    if (risk >= 0.7) {
      return {
        vessel: activeStructureId,
        percentage: 88,
        type: 'Critical Plaque (TCFA)',
        ffr: 0.62,
        morphology: 'Thin-cap fibroatheroma (<65µm cap) with necrotic core',
        hemodynamics: 'Critical trans-stenotic pressure drop; acute thrombosis risk',
        isSevere: true,
      };
    }
    if (risk >= 0.5) {
      return {
        vessel: activeStructureId,
        percentage: 74,
        type: 'Severe Calcified Plaque',
        ffr: 0.73,
        morphology: 'Dense calcified acoustic shadowing with luminal compromise',
        hemodynamics: 'Flow-limiting stenosis under exertional demand',
        isSevere: true,
      };
    }
    if (risk >= 0.3) {
      return {
        vessel: activeStructureId,
        percentage: 45,
        type: 'Moderate Fibroatheroma',
        ffr: 0.86,
        morphology: 'Mixed fibrous and lipid plaque without critical narrowing',
        hemodynamics: 'Borderline significance; stable at resting conditions',
        isSevere: false,
      };
    }
    return {
      vessel: activeStructureId,
      percentage: 20,
      type: 'Mild Intimal Thickening',
      ffr: 0.95,
      morphology: 'Non-obstructive intimal remodeling with normal caliber',
      hemodynamics: 'Preserved coronary reserve and compliance',
      isSevere: false,
    };
  };

  const currentStenosis = getSelectedCoronaryStenosis();

  // Risk styling
  const riskColor = isLight
    ? riskLevel === 'CRITICAL'
      ? 'border-rose-300 bg-rose-50 text-rose-800'
      : riskLevel === 'ELEVATED'
        ? 'border-amber-300 bg-amber-50 text-amber-800'
        : riskLevel === 'MODERATE'
          ? 'border-yellow-300 bg-yellow-50 text-yellow-800'
          : 'border-emerald-300 bg-emerald-50 text-emerald-800'
    : riskLevel === 'CRITICAL'
      ? 'border-rose-500 bg-rose-950/40 text-rose-300'
      : riskLevel === 'ELEVATED'
        ? 'border-amber-500 bg-amber-950/40 text-amber-300'
        : riskLevel === 'MODERATE'
          ? 'border-yellow-500 bg-yellow-950/40 text-yellow-300'
          : 'border-emerald-500 bg-emerald-950/40 text-emerald-300';

  const riskBadge =
    riskLevel === 'CRITICAL'
      ? 'CRITICAL RISK'
      : riskLevel === 'ELEVATED'
        ? 'ELEVATED'
        : riskLevel === 'MODERATE'
          ? 'MODERATE'
          : 'LOW RISK';

  // Perfusion territory risk colors for 17-Segment mode
  const ladRisk = vesselRisks.lad ?? 0.35;
  const lcxRisk = vesselRisks.lcx ?? 0.22;
  const rcaRisk = vesselRisks.rca ?? 0.28;

  return (
    <div
      className={`relative flex flex-col rounded-2xl border p-4 shadow-sm ${
        isLight
          ? 'border-slate-200 bg-white text-slate-900'
          : 'border-slate-800 bg-slate-950 shadow-2xl backdrop-blur-md'
      } ${className}`}
    >
      {/* Header Bar */}
      <div
        className={`mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b pb-2.5 ${
          isLight ? 'border-slate-200' : 'border-slate-800/80'
        }`}
      >
        <div className="flex items-center gap-2">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${
              isLight
                ? 'bg-rose-50 text-rose-600 ring-rose-200'
                : 'bg-rose-500/10 text-rose-400 ring-rose-500/20'
            }`}
          >
            <HeartPulse className={`h-5 w-5 ${livePulseEnabled && !prefersReducedMotion ? 'animate-pulse' : ''}`} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className={`text-sm font-semibold tracking-tight ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>
                CardioVision™ Live 2D Heart & Hemodynamics
              </h3>
              <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${riskColor}`}>
                {riskBadge} · CAD {Math.round(cadProbability * 100)}%
              </span>
            </div>
          </div>
        </div>

        {/* Live Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* BPM Badge & Sync Indicator */}
          <div
            className={`flex min-h-[44px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-mono font-bold shadow-xs ${
              isLight
                ? 'border-rose-200 bg-rose-50 text-rose-800'
                : 'border-rose-500/30 bg-rose-950/30 text-rose-300'
            }`}
          >
            <Activity className={`h-3.5 w-3.5 ${isLight ? 'text-rose-600' : 'text-rose-400'} ${livePulseEnabled && !prefersReducedMotion ? 'animate-spin' : ''}`} />
            <span>{calculatedBpm} BPM</span>
            <span className={`text-[10px] ${isLight ? 'text-rose-700/80' : 'text-slate-400'}`}>({cardiacCycleSeconds}s)</span>
          </div>

          <button
            type="button"
            onClick={() => setLivePulseEnabled((prev) => !prev)}
            aria-label={livePulseEnabled ? 'Pause live pulse animation' : 'Activate live pulse animation'}
            className={`flex min-h-[44px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-all cursor-pointer ${
              livePulseEnabled
                ? isLight
                  ? 'border-rose-300 bg-rose-50 text-rose-800 shadow-2xs'
                  : 'border-rose-500/50 bg-rose-500/10 text-rose-300 shadow-sm'
                : isLight
                  ? 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                  : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            {livePulseEnabled
              ? prefersReducedMotion
                ? 'Pulse: On (Static)'
                : 'Pulse: On'
              : 'Pulse: Off'}
          </button>

          <button
            type="button"
            onClick={() => setShowBloodFlow((prev) => !prev)}
            aria-label="Toggle coronary blood flow animation"
            className={`flex min-h-[44px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-all cursor-pointer ${
              showBloodFlow
                ? isLight
                  ? 'border-sky-300 bg-sky-50 text-sky-800 shadow-2xs'
                  : 'border-sky-500/50 bg-sky-500/10 text-sky-300 shadow-sm'
                : isLight
                  ? 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                  : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {showBloodFlow ? 'Perfusion: On' : 'Perfusion: Off'}
          </button>

          <button
            type="button"
            onClick={() => setShowValveMarkers((prev) => !prev)}
            aria-label="Toggle heart valve markers"
            className={`flex min-h-[44px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-all cursor-pointer ${
              showValveMarkers
                ? isLight
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 shadow-2xs'
                  : 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300 shadow-sm'
                : isLight
                  ? 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                  : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Stethoscope className="h-3.5 w-3.5" />
            {showValveMarkers ? 'Valves: Visible' : 'Valves: Hidden'}
          </button>
        </div>
      </div>

      {/* Synchronized Lead II ECG Waveform Strip */}
      <div
        className={`mb-2.5 rounded-xl border p-2 ${
          isLight ? 'border-slate-200 bg-slate-50' : 'border-slate-800 bg-slate-950/90'
        }`}
      >
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className={`flex items-center gap-1 font-mono font-bold uppercase tracking-wider ${isLight ? 'text-sky-700' : 'text-cyan-400'}`}>
              <Waves className="h-3.5 w-3.5" />
              Lead II Synchronized ECG
            </span>
            {ecgMetrics.severity !== 'normal' && (
              <span
                className={`flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold ring-1 ${
                  ecgMetrics.severity === 'critical'
                    ? isLight
                      ? 'bg-rose-100 text-rose-800 ring-rose-300'
                      : 'bg-rose-950/80 text-rose-300 ring-rose-500/40'
                    : isLight
                      ? 'bg-amber-100 text-amber-800 ring-amber-300'
                      : 'bg-amber-950/80 text-amber-300 ring-amber-500/40'
                }`}
              >
                <AlertTriangle className="h-2.5 w-2.5" />
                {ecgRhythm === 'stemi'
                  ? `ST Elevation (${ecgMetrics.stDeviationMm})`
                  : ecgMetrics.shortLabel}
              </span>
            )}
          </div>
          <div className={`flex flex-wrap items-center gap-2 font-mono text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
            <span className={`rounded px-1.5 py-0.5 border ${isLight ? 'bg-white border-slate-200 text-slate-700' : 'bg-slate-900 border-slate-800'}`}>
              PR: {ecgMetrics.prIntervalMs}
            </span>
            <span className={`rounded px-1.5 py-0.5 border ${isLight ? 'bg-white border-slate-200 text-slate-700' : 'bg-slate-900 border-slate-800'}`}>
              QRS: {ecgMetrics.qrsDurationMs}
            </span>
            <span
              className={`rounded px-1.5 py-0.5 border ${
                isLight
                  ? `bg-white border-slate-200 ${ecgMetrics.severity !== 'normal' ? 'font-bold text-rose-700' : 'text-slate-700'}`
                  : `bg-slate-900 border-slate-800 ${ecgMetrics.severity !== 'normal' ? 'font-bold text-rose-400' : 'text-slate-300'}`
              }`}
            >
              QTc: {ecgMetrics.qtcIntervalMs}
            </span>
            <span
              className={`rounded px-2 py-0.5 text-[10px] border font-bold ${
                ecgMetrics.severity === 'critical'
                  ? isLight
                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                    : 'bg-rose-950/60 text-rose-300 border-rose-800/40'
                  : ecgMetrics.severity === 'caution'
                    ? isLight
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-amber-950/60 text-amber-300 border-amber-800/40'
                    : isLight
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-emerald-950/60 text-emerald-300 border-emerald-800/40'
              }`}
            >
              {ecgMetrics.label}
            </span>
          </div>
        </div>

        {/* Live 60fps Calibrated Lead II Oscilloscope Canvas */}
        <div className="relative h-14 w-full overflow-hidden rounded-lg border border-cyan-950/60 bg-[#020b14]">
          <canvas
            ref={ecgCanvasRef}
            className="block h-full w-full"
            aria-label="Live Lead II ECG oscilloscope rhythm strip"
          />
        </div>
      </div>

      {/* 3 Clinical View Switcher Tabs (Min 48px Touch Targets) */}
      <div
        className={`mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border p-1.5 ${
          isLight ? 'border-slate-200 bg-slate-100' : 'border-slate-800 bg-slate-900/80 shadow-inner'
        }`}
      >
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setViewMode('CIRCULATION')}
            className={`min-h-[44px] rounded-lg px-3.5 py-2 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'CIRCULATION'
                ? 'bg-amber-400 text-slate-950 shadow-sm ring-1 ring-amber-300'
                : isLight
                  ? 'text-slate-700 hover:bg-white hover:text-slate-900'
                  : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            <span>Coronary Circulation</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('VALVES')}
            className={`min-h-[44px] rounded-lg px-3.5 py-2 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'VALVES'
                ? 'bg-emerald-500 text-white shadow-sm ring-1 ring-emerald-400'
                : isLight
                  ? 'text-slate-700 hover:bg-white hover:text-slate-900'
                  : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Stethoscope className="h-3.5 w-3.5" />
            <span>Valves & Auscultation</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('PERFUSION')}
            className={`min-h-[44px] rounded-lg px-3.5 py-2 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'PERFUSION'
                ? 'bg-purple-600 text-white shadow-sm ring-1 ring-purple-400'
                : isLight
                  ? 'text-slate-700 hover:bg-white hover:text-slate-900'
                  : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>17-Segment Perfusion</span>
          </button>
        </div>

        <div className="flex items-center gap-2 font-mono text-[10px]">
          <span className={`flex items-center gap-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
            <span className={`h-2 w-2 rounded-full ${isLight ? 'bg-sky-600' : 'bg-cyan-400'} ${prefersReducedMotion ? '' : 'animate-pulse'}`} />
            Cardiac Phase:
          </span>
          <span
            className={`rounded border px-2 py-0.5 font-bold ${
              isLight ? 'bg-white border-slate-200 text-sky-800' : 'bg-slate-950 border-slate-800 text-cyan-300'
            }`}
          >
            {calculatedBpm > 95 ? 'Tachycardic Systole' : 'Systole / Diastole Sync'}
          </span>
        </div>
      </div>

      {/* Main Grid: SVG Diagram Left, Clinical Inspector Right (or Stacked in Multi-Disease) */}
      <div className={`grid gap-4 items-start ${isStacked ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'}`}>
        {/* Left Column: 2D Heart SVG Canvas + Dedicated Selector Bar */}
        <div className={`flex flex-col gap-2.5 ${isStacked ? '' : 'lg:col-span-7'}`}>
          {/* SVG Diagram Canvas */}
          <div
            className={`relative flex items-center justify-center rounded-xl border p-2 overflow-hidden ${
              isStacked ? 'min-h-[340px] h-[380px] sm:h-[420px]' : 'min-h-[420px] h-[460px]'
            } ${isLight ? 'border-slate-200 bg-slate-900' : 'border-slate-800/80 bg-slate-900/60'}`}
          >
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#1e293b0a_1px,transparent_1px),linear-gradient(to_bottom,#1e293b0a_1px,transparent_1px)] bg-[size:16px_16px]" />

            {/* Ischemic Regional Hypokinesis Badge */}
            {isIschemicHypokinesisActive && (
              <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1.5 rounded-lg border border-purple-500/50 bg-purple-950/85 px-2.5 py-1 text-[11px] font-semibold text-purple-200 shadow-md backdrop-blur-xs">
                {!prefersReducedMotion && <span className="flex h-2 w-2 rounded-full bg-purple-400 animate-ping" />}
                <span>Hypokinesis Mode: Anterior & Apex</span>
              </div>
            )}

            <svg
              viewBox="80 0 410 440"
              className="h-full w-full select-none"
              style={{
                filter: 'drop-shadow(0 10px 20px rgba(0,0,0,0.5))',
              }}
              aria-label="Interactive 2D Heart, Coronary Arteries, and Heart Valves"
            >
              <defs>
                {/* Healthy Myocardium Gradient */}
                <linearGradient id="cardioMyoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#BE123C" />
                  <stop offset="50%" stopColor="#881337" />
                  <stop offset="100%" stopColor="#4C0519" />
                </linearGradient>

                {/* Ischemic Dusky Myocardium Gradient */}
                <linearGradient id="cardioIschemicGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#831843" />
                  <stop offset="40%" stopColor="#581c87" />
                  <stop offset="75%" stopColor="#3b0764" />
                  <stop offset="100%" stopColor="#1e1b4b" />
                </linearGradient>

                {/* Right Ventricle / Venous Gradient */}
                <linearGradient id="cardioRvGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#9F1239" />
                  <stop offset="100%" stopColor="#4C0519" />
                </linearGradient>

                {/* Aorta Arterial Gradient */}
                <linearGradient id="cardioAortaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#EF4444" />
                  <stop offset="50%" stopColor="#DC2626" />
                  <stop offset="100%" stopColor="#991B1B" />
                </linearGradient>

                {/* Pulmonary Artery Gradient */}
                <linearGradient id="cardioPulmGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#3B82F6" />
                  <stop offset="100%" stopColor="#1E3A8A" />
                </linearGradient>

                {/* Vena Cava Gradient */}
                <linearGradient id="cardioVenaCavaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#2563EB" />
                  <stop offset="100%" stopColor="#1E3A8A" />
                </linearGradient>

                {/* Coronary Glow Filter */}
                <filter id="coronaryGlow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="3.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>

                {/* Valve Marker Glow Filter */}
                <filter id="valveGlow" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>

                {/* Alert Pulsing Glow */}
                <filter id="alertGlow" x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="5" result="blur" />
                  <feComponentTransfer in="blur" result="glow">
                    <feFuncA type="linear" slope="1.5" />
                  </feComponentTransfer>
                  <feMerge>
                    <feMergeNode in="glow" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>

                {/* Live heartbeat styles */}
                <style>{`
                  @keyframes cardioHeartbeatNormal {
                    0% { transform: scale(1); }
                    14% { transform: scale(1.036) rotate(-0.5deg); }
                    28% { transform: scale(0.985); }
                    42% { transform: scale(1.02) rotate(0.3deg); }
                    70% { transform: scale(1); }
                    100% { transform: scale(1); }
                  }
                  @keyframes cardioIschemicHypokinesis {
                    0% { transform: scale(1); }
                    14% { transform: scale(1.011) rotate(-0.15deg); }
                    28% { transform: scale(0.995); }
                    42% { transform: scale(1.008) rotate(0.1deg); }
                    70% { transform: scale(1); }
                    100% { transform: scale(1); }
                  }
                  .heart-normal-pulse {
                    transform-origin: 290px 240px;
                    animation: cardioHeartbeatNormal ${pulseDuration} cubic-bezier(0.25, 1, 0.5, 1) infinite;
                  }
                  .heart-ischemic-pulse {
                    transform-origin: 290px 240px;
                    animation: cardioIschemicHypokinesis ${pulseDuration} cubic-bezier(0.25, 1, 0.5, 1) infinite;
                  }
                  @keyframes flowDash {
                    to { stroke-dashoffset: -40; }
                  }
                  .blood-flow-dash {
                    stroke-dasharray: 6 8;
                    animation: flowDash 1.2s linear infinite;
                  }
                  .coronary-flow-dash {
                    stroke-dasharray: 4 6;
                    animation: flowDash 0.9s linear infinite;
                  }
                  @keyframes acousticRipples {
                    0% { r: 9px; opacity: 0.9; }
                    100% { r: 24px; opacity: 0; }
                  }
                  .valve-acoustic-ripple {
                    animation: acousticRipples ${pulseDuration} cubic-bezier(0.1, 0.8, 0.3, 1) infinite;
                  }
                  @media (prefers-reduced-motion: reduce) {
                    .heart-normal-pulse,
                    .heart-ischemic-pulse,
                    .blood-flow-dash,
                    .coronary-flow-dash,
                    .valve-acoustic-ripple {
                      animation: none !important;
                      stroke-dashoffset: 0 !important;
                    }
                  }
                `}</style>
              </defs>

              {/* Heart Core Group */}
              <g
                className={
                  livePulseEnabled && !prefersReducedMotion
                    ? isIschemicHypokinesisActive
                      ? 'heart-ischemic-pulse'
                      : 'heart-normal-pulse'
                    : ''
                }
              >
                {/* 1. Superior & Inferior Vena Cava (SVC & IVC) */}
                <g
                  id="vena-cava-group"
                  className="cursor-pointer transition-opacity hover:opacity-90"
                  onClick={() => handleSelect('PULMONARY_ARTERY')}
                >
                  <path
                    d="M175,65 L175,170 C175,185 190,195 205,195 L205,140 C195,140 190,120 190,65 Z"
                    fill="url(#cardioVenaCavaGrad)"
                    stroke="#1E40AF"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M175,340 L175,410 C185,410 195,410 205,410 L205,355 C190,355 175,350 175,340 Z"
                    fill="url(#cardioVenaCavaGrad)"
                    stroke="#1E40AF"
                    strokeWidth="1.5"
                  />
                  <text x="182" y="90" fill="#93c5fd" fontSize="8" fontWeight="bold">SVC</text>
                  <text x="182" y="380" fill="#93c5fd" fontSize="8" fontWeight="bold">IVC</text>
                </g>

                {/* 2. Pulmonary Vein entries into Left Atrium (Oxygenated Blood from Lungs) */}
                <g id="pulmonary-veins-inflow" opacity="0.85">
                  <ellipse cx="370" cy="180" rx="6" ry="4" fill="#ef4444" stroke="#991b1b" strokeWidth="1" />
                  <ellipse cx="380" cy="195" rx="5" ry="3.5" fill="#ef4444" stroke="#991b1b" strokeWidth="1" />
                  <ellipse cx="165" cy="180" rx="5" ry="4" fill="#ef4444" stroke="#991b1b" strokeWidth="1" />
                </g>

                {/* 3. Ascending Aorta & Arch with 3 branches */}
                <g
                  id="aorta-group"
                  className={`cursor-pointer transition-all ${
                    activeStructureId === 'AORTA' ? 'filter-drop-shadow' : ''
                  }`}
                  onClick={() => handleSelect('AORTA')}
                >
                  <path
                    d="M235,175 C235,110 250,50 315,50 C370,50 385,100 385,175 L355,185 C355,130 345,80 315,80 C275,80 265,120 265,180 Z"
                    fill="url(#cardioAortaGrad)"
                    stroke={activeStructureId === 'AORTA' ? '#FDE047' : '#EF4444'}
                    strokeWidth={activeStructureId === 'AORTA' ? '3' : '1.5'}
                    filter={activeStructureId === 'AORTA' ? 'url(#alertGlow)' : undefined}
                  />
                  {/* Brachiocephalic trunk */}
                  <path d="M285,62 L275,18 L292,18 L298,58 Z" fill="url(#cardioAortaGrad)" stroke="#B91C1C" />
                  {/* Left Common Carotid */}
                  <path d="M315,50 L315,14 L330,14 L328,50 Z" fill="url(#cardioAortaGrad)" stroke="#B91C1C" />
                  {/* Left Subclavian */}
                  <path d="M345,58 L355,16 L370,16 L358,64 Z" fill="url(#cardioAortaGrad)" stroke="#B91C1C" />

                  {showBloodFlow && (
                    <path
                      d="M250,175 C250,120 260,65 315,65 C355,65 370,105 370,180"
                      fill="none"
                      stroke="#FEF08A"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      className={prefersReducedMotion ? 'opacity-70' : 'blood-flow-dash opacity-80'}
                    />
                  )}
                </g>

                {/* 4. Pulmonary Artery Trunk & Branches */}
                <g
                  id="pulmonary-artery-group"
                  className="cursor-pointer transition-all"
                  onClick={() => handleSelect('PULMONARY_ARTERY')}
                >
                  <path
                    d="M295,140 C280,180 260,205 240,225 L215,200 C240,180 260,155 270,125 Z"
                    fill="url(#cardioPulmGrad)"
                    stroke={activeStructureId === 'PULMONARY_ARTERY' ? '#FDE047' : '#2563EB'}
                    strokeWidth={activeStructureId === 'PULMONARY_ARTERY' ? '3' : '1.5'}
                  />
                  <path d="M255,145 C230,135 180,130 150,135 L150,115 C185,110 240,115 270,125 Z" fill="url(#cardioPulmGrad)" />
                  <path d="M285,135 C320,130 370,135 410,150 L405,170 C370,155 320,150 280,155 Z" fill="url(#cardioPulmGrad)" />
                </g>

                {/* 5. Left Atrium & Right Atrium */}
                <path
                  d="M175,170 C175,140 215,140 230,175 C215,205 175,205 175,170 Z"
                  fill="#9F1239"
                  stroke="#881337"
                  strokeWidth="1.5"
                />
                <path
                  d="M340,165 C360,140 405,145 405,185 C390,210 355,205 340,165 Z"
                  fill="#9F1239"
                  stroke="#881337"
                  strokeWidth="1.5"
                />

                {/* 6. Ventricular Muscle Mass (LV, RV & Apex) */}
                <g
                  id="myocardium-group"
                  className="cursor-pointer"
                  onClick={() => handleSelect('MYOCARDIUM')}
                >
                  {/* Ventricles Contour */}
                  <path
                    d="M190,195
                       C170,240 180,310 210,360
                       C240,405 285,425 315,425
                       C355,425 405,370 415,310
                       C425,250 405,205 375,190
                       C340,215 260,215 190,195 Z"
                    fill={isIschemicHypokinesisActive ? 'url(#cardioIschemicGrad)' : 'url(#cardioMyoGrad)'}
                    stroke={activeStructureId === 'MYOCARDIUM' ? '#FDE047' : isIschemicHypokinesisActive ? '#c084fc' : '#9F1239'}
                    strokeWidth={activeStructureId === 'MYOCARDIUM' ? '3.5' : '2'}
                    filter={activeStructureId === 'MYOCARDIUM' ? 'url(#alertGlow)' : undefined}
                  />

                  {/* Right Ventricle Chamber Line */}
                  <path
                    d="M210,210 C200,260 215,330 250,375 C240,330 235,270 245,215 Z"
                    fill="url(#cardioRvGrad)"
                    opacity="0.85"
                  />

                  {/* Interventricular Groove Shadow */}
                  <path
                    d="M275,210 C270,260 280,330 310,420"
                    fill="none"
                    stroke="#3B0713"
                    strokeWidth="8"
                    opacity="0.5"
                  />

                  {/* Ischemic Regional Hypokinesis Overlay */}
                  {isIschemicHypokinesisActive && (
                    <g className="pointer-events-none">
                      <path
                        d="M265,340 C280,390 300,420 315,424 C335,422 360,395 375,345 C345,355 295,355 265,340 Z"
                        fill="#7e22ce"
                        fillOpacity="0.4"
                        stroke="#c084fc"
                        strokeWidth="2"
                        strokeDasharray="4 3"
                      />
                      <text
                        x="320"
                        y="390"
                        textAnchor="middle"
                        fill="#f3e8ff"
                        fontSize="9"
                        fontWeight="bold"
                      >
                        RWMA: Apical Hypokinesis
                      </text>
                    </g>
                  )}
                </g>

                {/* 7. AHA 17-Segment Regional Perfusion Map Mode */}
                {viewMode === 'PERFUSION' && (
                  <g id="aha-perfusion-mode-overlay" className="pointer-events-none">
                    {/* LAD Territory (Anteroseptal, Anterior, Apical) */}
                    <path
                      d="M268,210 C275,255 285,310 295,355 C305,395 310,415 315,424 C340,422 365,385 370,335 C345,340 310,310 295,245 C285,220 278,210 268,210 Z"
                      fill={ladRisk >= 0.5 ? '#f43f5e' : ladRisk >= 0.3 ? '#facc15' : '#10b981'}
                      fillOpacity="0.38"
                      stroke={ladRisk >= 0.5 ? '#fb7185' : '#fde047'}
                      strokeWidth="2"
                      strokeDasharray="3 3"
                    />
                    <text x="330" y="295" fill="#ffffff" fontSize="9" fontWeight="bold">
                      LAD: Anterior/Apex ({Math.round(ladRisk * 100)}%)
                    </text>

                    {/* LCX Territory (Posterolateral) */}
                    <path
                      d="M370,335 C390,310 412,275 415,240 C410,215 385,200 355,205 C335,215 320,240 305,255 C325,290 350,320 370,335 Z"
                      fill={lcxRisk >= 0.5 ? '#f43f5e' : lcxRisk >= 0.3 ? '#facc15' : '#10b981'}
                      fillOpacity="0.32"
                      stroke={lcxRisk >= 0.5 ? '#fb7185' : '#38bdf8'}
                      strokeWidth="2"
                      strokeDasharray="3 3"
                    />
                    <text x="420" y="275" fill="#ffffff" fontSize="9" fontWeight="bold" textAnchor="end">
                      LCX: Lateral ({Math.round(lcxRisk * 100)}%)
                    </text>

                    {/* RCA Territory (Inferior & RV) */}
                    <path
                      d="M190,205 C175,245 185,305 210,355 C235,395 260,415 285,422 C275,375 260,315 250,255 C240,215 220,210 190,205 Z"
                      fill={rcaRisk >= 0.5 ? '#f43f5e' : rcaRisk >= 0.3 ? '#facc15' : '#10b981'}
                      fillOpacity="0.32"
                      stroke={rcaRisk >= 0.5 ? '#fb7185' : '#f59e0b'}
                      strokeWidth="2"
                      strokeDasharray="3 3"
                    />
                    <text x="180" y="315" fill="#ffffff" fontSize="9" fontWeight="bold">
                      RCA: RV/Inf ({Math.round(rcaRisk * 100)}%)
                    </text>
                  </g>
                )}

                {/* 8. CORONARY ARTERY TREE (LAD, LCX, RCA + Branches) */}
                {/* RCA (Right Coronary Artery) */}
                <g
                  id="rca-artery"
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelect('RCA');
                  }}
                >
                  <path
                    d="M235,210 C210,225 195,260 205,305 C215,345 230,370 245,385"
                    fill="none"
                    stroke={
                      activeStructureId === 'RCA'
                        ? '#FACC15'
                        : isHighlighted('RCA')
                          ? '#F59E0B'
                          : '#EF4444'
                    }
                    strokeWidth={activeStructureId === 'RCA' ? '6' : isHighlighted('RCA') ? '4.5' : '3'}
                    strokeLinecap="round"
                    filter={activeStructureId === 'RCA' || isHighlighted('RCA') ? 'url(#coronaryGlow)' : undefined}
                  />
                  {/* Acute Marginal Branch */}
                  <path d="M200,265 C185,280 180,300 185,315" fill="none" stroke="#F59E0B" strokeWidth="2.5" />
                  {/* Posterior Descending Artery (PDA) */}
                  <path d="M210,325 C195,340 195,360 205,370" fill="none" stroke="#F59E0B" strokeWidth="2" />

                  {/* Stent visualization if RCA stented */}
                  {isStented && activeStructureId === 'RCA' && (
                    <circle cx="204" cy="285" r="7" fill="none" stroke="#38bdf8" strokeWidth="3" strokeDasharray="2 2" />
                  )}

                  {showBloodFlow && (
                    <path
                      d="M235,210 C210,225 195,260 205,305 C215,345 230,370 245,385"
                      fill="none"
                      stroke="#FFFBEB"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      className={prefersReducedMotion ? 'opacity-80' : 'coronary-flow-dash'}
                    />
                  )}
                </g>

                {/* LCX (Left Circumflex Artery) */}
                <g
                  id="lcx-artery"
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelect('LCX');
                  }}
                >
                  <path
                    d="M295,215 C330,215 365,225 390,250 C405,270 410,295 400,320"
                    fill="none"
                    stroke={
                      activeStructureId === 'LCX'
                        ? '#FACC15'
                        : isHighlighted('LCX')
                          ? '#F59E0B'
                          : '#EF4444'
                    }
                    strokeWidth={activeStructureId === 'LCX' ? '6' : isHighlighted('LCX') ? '4.5' : '3'}
                    strokeLinecap="round"
                    filter={activeStructureId === 'LCX' || isHighlighted('LCX') ? 'url(#coronaryGlow)' : undefined}
                  />
                  {/* Obtuse Marginal 1 (OM1) */}
                  <path d="M365,235 C380,265 385,305 380,340" fill="none" stroke="#F59E0B" strokeWidth="2.5" />
                  {/* Obtuse Marginal 2 (OM2) */}
                  <path d="M388,270 C398,295 400,315 394,330" fill="none" stroke="#F59E0B" strokeWidth="2" />

                  {/* Stent visualization if LCX stented */}
                  {isStented && activeStructureId === 'LCX' && (
                    <circle cx="360" cy="235" r="7" fill="none" stroke="#38bdf8" strokeWidth="3" strokeDasharray="2 2" />
                  )}

                  {showBloodFlow && (
                    <path
                      d="M295,215 C330,215 365,225 390,250 C405,270 410,295 400,320"
                      fill="none"
                      stroke="#FFFBEB"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      className={prefersReducedMotion ? 'opacity-80' : 'coronary-flow-dash'}
                    />
                  )}
                </g>

                {/* LAD (Left Anterior Descending Artery - Widowmaker) */}
                <g
                  id="lad-artery"
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelect('LAD');
                  }}
                >
                  <path
                    d="M280,210 C275,255 285,310 295,355 C305,395 310,415 315,425"
                    fill="none"
                    stroke={
                      activeStructureId === 'LAD'
                        ? '#FACC15'
                        : isHighlighted('LAD')
                          ? '#F59E0B'
                          : '#EF4444'
                    }
                    strokeWidth={activeStructureId === 'LAD' ? '7' : isHighlighted('LAD') ? '5.5' : '3.5'}
                    strokeLinecap="round"
                    filter={activeStructureId === 'LAD' || isHighlighted('LAD') ? 'url(#coronaryGlow)' : undefined}
                  />
                  {/* Diagonal 1 (D1) */}
                  <path d="M283,260 C310,285 335,315 345,345" fill="none" stroke="#F59E0B" strokeWidth="2.5" />
                  {/* Diagonal 2 (D2) */}
                  <path d="M292,320 C315,340 330,365 335,385" fill="none" stroke="#F59E0B" strokeWidth="2" />
                  {/* Septal Perforators */}
                  <path d="M280,240 L265,255" fill="none" stroke="#F59E0B" strokeWidth="2" />
                  <path d="M285,285 L270,300" fill="none" stroke="#F59E0B" strokeWidth="2" />

                  {/* Stent visualization if LAD stented */}
                  {isStented && activeStructureId === 'LAD' && (
                    <circle cx="282" cy="270" r="8" fill="none" stroke="#38bdf8" strokeWidth="3.5" strokeDasharray="2 2" />
                  )}

                  {showBloodFlow && (
                    <path
                      d="M280,210 C275,255 285,310 295,355 C305,395 310,415 315,425"
                      fill="none"
                      stroke="#FFFBEB"
                      strokeWidth="3"
                      strokeLinecap="round"
                      className={prefersReducedMotion ? 'opacity-80' : 'coronary-flow-dash'}
                    />
                  )}
                </g>

                {/* 9. ANATOMICAL HEART VALVES (Aortic, Mitral, Tricuspid, Pulmonary) */}
                {showValveMarkers && (
                  <g id="heart-valves-group">
                    {/* AORTIC VALVE (AV) */}
                    <g
                      className="cursor-pointer transition-transform hover:scale-110"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelect('AORTIC_VALVE');
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label="Aortic Valve: Click to inspect auscultation"
                    >
                      <circle cx="268" cy="172" r="22" fill="transparent" />
                      {activeStructureId === 'AORTIC_VALVE' && (
                        <circle cx="268" cy="172" r="14" fill="none" stroke="#38bdf8" strokeWidth="2" className={prefersReducedMotion ? 'opacity-80' : 'valve-acoustic-ripple'} />
                      )}
                      <circle
                        cx="268"
                        cy="172"
                        r="9"
                        fill={activeStructureId === 'AORTIC_VALVE' ? '#38bdf8' : '#0284c7'}
                        stroke="#f8fafc"
                        strokeWidth="2"
                        filter="url(#valveGlow)"
                      />
                      {/* Tri-leaflet coaptation lines */}
                      <line x1="268" y1="172" x2="268" y2="165" stroke="#ffffff" strokeWidth="1.5" />
                      <line x1="268" y1="172" x2="262" y2="177" stroke="#ffffff" strokeWidth="1.5" />
                      <line x1="268" y1="172" x2="274" y2="177" stroke="#ffffff" strokeWidth="1.5" />
                      <text
                        x="268"
                        y="158"
                        textAnchor="middle"
                        fill="#e0f2fe"
                        fontSize="9"
                        fontWeight="bold"
                        className="pointer-events-none drop-shadow"
                      >
                        AV
                      </text>
                    </g>

                    {/* PULMONARY VALVE (PV) */}
                    <g
                      className="cursor-pointer transition-transform hover:scale-110"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelect('PULMONARY_VALVE');
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label="Pulmonary Valve: Click to inspect auscultation"
                    >
                      <circle cx="256" cy="196" r="22" fill="transparent" />
                      {activeStructureId === 'PULMONARY_VALVE' && (
                        <circle cx="256" cy="196" r="14" fill="none" stroke="#38bdf8" strokeWidth="2" className={prefersReducedMotion ? 'opacity-80' : 'valve-acoustic-ripple'} />
                      )}
                      <circle
                        cx="256"
                        cy="196"
                        r="8.5"
                        fill={activeStructureId === 'PULMONARY_VALVE' ? '#38bdf8' : '#0369a1'}
                        stroke="#f8fafc"
                        strokeWidth="2"
                        filter="url(#valveGlow)"
                      />
                      <line x1="256" y1="196" x2="256" y2="202" stroke="#ffffff" strokeWidth="1.5" />
                      <line x1="256" y1="196" x2="251" y2="191" stroke="#ffffff" strokeWidth="1.5" />
                      <line x1="256" y1="196" x2="261" y2="191" stroke="#ffffff" strokeWidth="1.5" />
                      <text
                        x="238"
                        y="198"
                        textAnchor="end"
                        fill="#e0f2fe"
                        fontSize="9"
                        fontWeight="bold"
                        className="pointer-events-none drop-shadow"
                      >
                        PV
                      </text>
                    </g>

                    {/* MITRAL VALVE (MV) */}
                    <g
                      className="cursor-pointer transition-transform hover:scale-110"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelect('MITRAL_VALVE');
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label="Mitral Valve: Click to inspect auscultation"
                    >
                      <circle cx="330" cy="235" r="22" fill="transparent" />
                      {activeStructureId === 'MITRAL_VALVE' && (
                        <circle cx="330" cy="235" r="14" fill="none" stroke="#34d399" strokeWidth="2" className={prefersReducedMotion ? 'opacity-80' : 'valve-acoustic-ripple'} />
                      )}
                      <circle
                        cx="330"
                        cy="235"
                        r="9"
                        fill={activeStructureId === 'MITRAL_VALVE' ? '#34d399' : '#059669'}
                        stroke="#f8fafc"
                        strokeWidth="2"
                        filter="url(#valveGlow)"
                      />
                      {/* Bicuspid slit line & chordae tendineae anchors */}
                      <line x1="324" y1="235" x2="336" y2="235" stroke="#ffffff" strokeWidth="2" />
                      <line x1="327" y1="237" x2="322" y2="248" stroke="#a7f3d0" strokeWidth="1" strokeDasharray="1 1" />
                      <line x1="333" y1="237" x2="338" y2="248" stroke="#a7f3d0" strokeWidth="1" strokeDasharray="1 1" />
                      <text
                        x="348"
                        y="238"
                        textAnchor="start"
                        fill="#d1fae5"
                        fontSize="9"
                        fontWeight="bold"
                        className="pointer-events-none drop-shadow"
                      >
                        MV
                      </text>
                    </g>

                    {/* TRICUSPID VALVE (TV) */}
                    <g
                      className="cursor-pointer transition-transform hover:scale-110"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelect('TRICUSPID_VALVE');
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label="Tricuspid Valve: Click to inspect auscultation"
                    >
                      <circle cx="220" cy="238" r="22" fill="transparent" />
                      {activeStructureId === 'TRICUSPID_VALVE' && (
                        <circle cx="220" cy="238" r="14" fill="none" stroke="#34d399" strokeWidth="2" className={prefersReducedMotion ? 'opacity-80' : 'valve-acoustic-ripple'} />
                      )}
                      <circle
                        cx="220"
                        cy="238"
                        r="9"
                        fill={activeStructureId === 'TRICUSPID_VALVE' ? '#34d399' : '#059669'}
                        stroke="#f8fafc"
                        strokeWidth="2"
                        filter="url(#valveGlow)"
                      />
                      <line x1="220" y1="238" x2="220" y2="232" stroke="#ffffff" strokeWidth="1.5" />
                      <line x1="220" y1="238" x2="214" y2="243" stroke="#ffffff" strokeWidth="1.5" />
                      <line x1="220" y1="238" x2="226" y2="243" stroke="#ffffff" strokeWidth="1.5" />
                      <text
                        x="202"
                        y="242"
                        textAnchor="end"
                        fill="#d1fae5"
                        fontSize="9"
                        fontWeight="bold"
                        className="pointer-events-none drop-shadow"
                      >
                        TV
                      </text>
                    </g>
                  </g>
                )}

                {/* 10. Anatomical Structure Badges */}
                <g className="text-[10px] font-bold tracking-wider">
                  {/* LAD Tag */}
                  <g
                    className="cursor-pointer transition-transform hover:scale-105"
                    onClick={() => handleSelect('LAD')}
                  >
                    <rect
                      x="320"
                      y="310"
                      width="60"
                      height="20"
                      rx="4"
                      fill={activeStructureId === 'LAD' ? '#FEF08A' : '#1E293B'}
                      stroke="#F59E0B"
                      strokeWidth="1.5"
                    />
                    <text
                      x="350"
                      y="324"
                      textAnchor="middle"
                      fill={activeStructureId === 'LAD' ? '#713F12' : '#F8FAFC'}
                    >
                      LAD ({Math.round(ladRisk * 100)}%)
                    </text>
                    <line x1="320" y1="320" x2="295" y2="330" stroke="#F59E0B" strokeWidth="1" strokeDasharray="2 2" />
                  </g>

                  {/* LCX Tag */}
                  <g
                    className="cursor-pointer transition-transform hover:scale-105"
                    onClick={() => handleSelect('LCX')}
                  >
                    <rect
                      x="410"
                      y="240"
                      width="60"
                      height="20"
                      rx="4"
                      fill={activeStructureId === 'LCX' ? '#FEF08A' : '#1E293B'}
                      stroke="#F59E0B"
                      strokeWidth="1.5"
                    />
                    <text
                      x="440"
                      y="254"
                      textAnchor="middle"
                      fill={activeStructureId === 'LCX' ? '#713F12' : '#F8FAFC'}
                    >
                      LCX ({Math.round(lcxRisk * 100)}%)
                    </text>
                    <line x1="410" y1="250" x2="390" y2="250" stroke="#F59E0B" strokeWidth="1" strokeDasharray="2 2" />
                  </g>

                  {/* RCA Tag */}
                  <g
                    className="cursor-pointer transition-transform hover:scale-105"
                    onClick={() => handleSelect('RCA')}
                  >
                    <rect
                      x="105"
                      y="275"
                      width="60"
                      height="20"
                      rx="4"
                      fill={activeStructureId === 'RCA' ? '#FEF08A' : '#1E293B'}
                      stroke="#F59E0B"
                      strokeWidth="1.5"
                    />
                    <text
                      x="135"
                      y="289"
                      textAnchor="middle"
                      fill={activeStructureId === 'RCA' ? '#713F12' : '#F8FAFC'}
                    >
                      RCA ({Math.round(rcaRisk * 100)}%)
                    </text>
                    <line x1="165" y1="285" x2="200" y2="290" stroke="#F59E0B" strokeWidth="1" strokeDasharray="2 2" />
                  </g>

                  {/* AORTA Tag */}
                  <g
                    className="cursor-pointer transition-transform hover:scale-105"
                    onClick={() => handleSelect('AORTA')}
                  >
                    <rect
                      x="345"
                      y="60"
                      width="55"
                      height="18"
                      rx="4"
                      fill={activeStructureId === 'AORTA' ? '#FEF08A' : '#1E293B'}
                      stroke="#EF4444"
                      strokeWidth="1"
                    />
                    <text
                      x="372"
                      y="73"
                      textAnchor="middle"
                      fill={activeStructureId === 'AORTA' ? '#713F12' : '#F8FAFC'}
                    >
                      Aorta
                    </text>
                  </g>
                </g>
              </g>
            </svg>
          </div>

          {/* Dedicated Selector Toolbar (BELOW the SVG canvas) */}
          <div
            className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
              isLight ? 'border-slate-200 bg-slate-50' : 'border-slate-800 bg-slate-950/90'
            }`}
          >
            <div className="flex flex-wrap items-center gap-1">
              <span className={`text-[10px] font-semibold ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>Vessels:</span>
              {(['LAD', 'LCX', 'RCA', 'AORTA', 'MYOCARDIUM'] as CardioTarget[]).map((tgt) => (
                <button
                  key={tgt}
                  type="button"
                  onClick={() => handleSelect(tgt)}
                  className={`min-h-[34px] rounded px-2.5 py-1 text-[10px] font-bold tracking-wider transition-all cursor-pointer ${
                    activeStructureId === tgt
                      ? 'bg-amber-400 text-slate-950 shadow-sm ring-1 ring-amber-400'
                      : isLight
                        ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {tgt}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1">
              <span className={`text-[10px] font-semibold ${isLight ? 'text-emerald-700' : 'text-emerald-400'}`}>Valves:</span>
              {(['AORTIC_VALVE', 'MITRAL_VALVE', 'TRICUSPID_VALVE', 'PULMONARY_VALVE'] as CardioTarget[]).map((tgt) => (
                <button
                  key={tgt}
                  type="button"
                  onClick={() => handleSelect(tgt)}
                  className={`min-h-[34px] rounded px-2 py-1 text-[10px] font-bold tracking-wider transition-all cursor-pointer ${
                    activeStructureId === tgt
                      ? 'bg-emerald-500 text-white shadow-sm ring-1 ring-emerald-400'
                      : isLight
                        ? 'border border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100'
                        : 'text-emerald-300/80 hover:bg-emerald-950/60 hover:text-emerald-100'
                  }`}
                >
                  {tgt.replace('_VALVE', '')}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Clinical Inspector Card */}
        <div className={`flex flex-col space-y-2.5 ${isStacked ? 'mt-1' : 'lg:col-span-5'}`}>
          <div
            className={`space-y-2.5 rounded-xl border p-3.5 ${
              isLight ? 'border-slate-200 bg-slate-50/70' : 'border-slate-800/80 bg-slate-900/70 shadow-xl'
            }`}
          >
            {/* Structure Title & Subheading */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className={`text-[10px] font-mono uppercase tracking-wider font-bold ${isLight ? 'text-amber-700' : 'text-amber-400'}`}>
                  Target: {activeDetail.id}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    isLight ? 'bg-white border border-slate-200 text-slate-700' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {activeDetail.valveData ? 'Valvular Auscultation' : 'Coronary Hemodynamics'}
                </span>
              </div>
              <h4 className={`text-sm font-bold mt-0.5 ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>{activeDetail.name}</h4>
              <p className={`text-xs font-medium ${isLight ? 'text-amber-700' : 'text-amber-300/80'}`}>{activeDetail.subheading}</p>
            </div>

            {/* Ischemic Myocardial Hypokinesis Toggle Option */}
            <div
              className={`rounded-lg border p-2.5 ${
                isLight ? 'border-purple-200 bg-purple-50/70' : 'border-purple-900/50 bg-purple-950/20'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className={`flex items-center gap-1.5 text-xs font-semibold ${isLight ? 'text-purple-900' : 'text-purple-300'}`}>
                  <Layers className={`h-3.5 w-3.5 ${isLight ? 'text-purple-600' : 'text-purple-400'}`} />
                  <span>Wall Motion Simulation</span>
                </div>
                <button
                  type="button"
                  onClick={() => setHypokinesisModeManual((prev) => (prev === null ? !isIschemicHypokinesisActive : !prev))}
                  className={`min-h-[34px] rounded px-2.5 py-0.5 text-[10px] font-bold transition-all cursor-pointer ${
                    isIschemicHypokinesisActive
                      ? 'bg-purple-600 text-white shadow'
                      : isLight
                        ? 'bg-white border border-purple-200 text-purple-800 hover:bg-purple-100'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {isIschemicHypokinesisActive ? 'Apical Hypokinesis' : 'Simulate'}
                </button>
              </div>
              <div className={`mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-mono ${isLight ? 'text-purple-800' : 'text-purple-300/80'}`}>
                <span>Status:</span>
                <span className={`font-semibold ${isLight ? 'text-purple-950' : 'text-purple-200'}`}>
                  {isIschemicHypokinesisActive ? 'Apical / anterior hypokinesis (violet)' : 'Normal concentric motion'}
                </span>
              </div>
            </div>

            {/* Valve Auscultation Card with S1-S2 Synthesized Audio Player */}
            {activeDetail.valveData && (
              <div
                className={`space-y-2 rounded-lg border p-2.5 text-xs ${
                  isLight ? 'border-emerald-200 bg-emerald-50/70' : 'border-emerald-900/40 bg-emerald-950/20'
                }`}
              >
                <div className={`flex flex-wrap items-center justify-between gap-2 border-b pb-1.5 ${isLight ? 'border-emerald-200' : 'border-emerald-900/40'}`}>
                  <div className={`flex items-center gap-1.5 font-bold ${isLight ? 'text-emerald-900' : 'text-emerald-300'}`}>
                    <Stethoscope className={`h-3.5 w-3.5 ${isLight ? 'text-emerald-700' : 'text-emerald-400'}`} />
                    <span>Auscultation & Heart Sounds</span>
                  </div>
                  {/* Play Audio Button */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlayingAudio(true);
                      getSynth().playHeartBeat(
                        Boolean(activeDetail.valveData?.systolicMurmur),
                        Boolean(activeDetail.valveData?.diastolicMurmur)
                      );
                      if (audioTimeoutRef.current) {
                        clearTimeout(audioTimeoutRef.current);
                      }
                      audioTimeoutRef.current = setTimeout(() => setIsPlayingAudio(false), 900);
                    }}
                    className={`min-h-[32px] rounded px-2.5 py-0.5 text-[10px] font-bold transition flex items-center gap-1 cursor-pointer ${
                      isPlayingAudio
                        ? `bg-emerald-500 text-white ring-1 ring-emerald-400 ${prefersReducedMotion ? '' : 'animate-pulse'}`
                        : isLight
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'bg-emerald-900/70 text-emerald-200 hover:bg-emerald-800'
                    }`}
                  >
                    <Volume2 className={`h-3 w-3 ${isPlayingAudio && !prefersReducedMotion ? 'animate-bounce' : ''}`} />
                    <span>{isPlayingAudio ? 'Listening...' : 'Listen S1/S2'}</span>
                  </button>
                </div>

                <div className="grid gap-1.5 pt-0.5">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className={`text-[10px] uppercase tracking-wider ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>Landmark:</span>
                    <span className={`text-[11px] font-medium ${isLight ? 'text-slate-900' : 'text-slate-200'}`}>{activeDetail.valveData.auscultationPoint}</span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className={`text-[10px] uppercase tracking-wider ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>Primary Sound:</span>
                    <span className={`text-[11px] font-medium flex items-center gap-1 ${isLight ? 'text-emerald-800' : 'text-emerald-300'}`}>
                      <Volume2 className="h-3 w-3" />
                      {activeDetail.valveData.primarySound}
                    </span>
                  </div>

                  {activeDetail.valveData.systolicMurmur && (
                    <div className={`rounded p-1.5 border ${isLight ? 'bg-white border-amber-200' : 'bg-slate-900/60 border-slate-800'}`}>
                      <span className={`text-[10px] uppercase tracking-wider font-semibold block ${isLight ? 'text-amber-800' : 'text-amber-400'}`}>Systolic Murmur:</span>
                      <p className={`text-[11px] ${isLight ? 'text-slate-800' : 'text-amber-200'}`}>{activeDetail.valveData.systolicMurmur}</p>
                    </div>
                  )}

                  {activeDetail.valveData.diastolicMurmur && (
                    <div className={`rounded p-1.5 border ${isLight ? 'bg-white border-sky-200' : 'bg-slate-900/60 border-slate-800'}`}>
                      <span className={`text-[10px] uppercase tracking-wider font-semibold block ${isLight ? 'text-sky-800' : 'text-sky-400'}`}>Diastolic Murmur:</span>
                      <p className={`text-[11px] ${isLight ? 'text-slate-800' : 'text-sky-200'}`}>{activeDetail.valveData.diastolicMurmur}</p>
                    </div>
                  )}

                  <div className={`rounded p-1.5 border ${isLight ? 'bg-rose-50 border-rose-200' : 'bg-rose-950/40 border-rose-900/40'}`}>
                    <span className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${isLight ? 'text-rose-800' : 'text-rose-300'}`}>
                      <AlertTriangle className={`h-3 w-3 ${isLight ? 'text-rose-600' : 'text-rose-400'}`} />
                      Clinical Red Flag
                    </span>
                    <p className={`text-[11px] mt-0.5 ${isLight ? 'text-rose-900' : 'text-rose-200'}`}>{activeDetail.valveData.clinicalRedFlag}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Simulated Arterial Lumen Cross-Section with Interactive PCI Stenting */}
            {currentStenosis && (
              <div
                className={`rounded-xl border p-2.5 ${
                  isLight ? 'border-slate-200 bg-white' : 'border-slate-800 bg-slate-950/90'
                }`}
              >
                <div className={`flex flex-wrap items-center justify-between gap-2 border-b pb-1.5 ${isLight ? 'border-slate-200' : 'border-slate-800/80'}`}>
                  <div className={`flex items-center gap-1.5 text-xs font-bold ${isLight ? 'text-amber-800' : 'text-amber-300'}`}>
                    <Gauge className={`h-3.5 w-3.5 ${isLight ? 'text-amber-600' : 'text-amber-400'}`} />
                    <span>Lumen Cross-Section</span>
                  </div>
                  {/* Stenosis Severity Demo Toggle & Stent Simulation */}
                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsStented(false);
                        setStenosisDemoSeverity('75_CALCIFIED');
                      }}
                      className={`min-h-[30px] rounded px-2 py-0.5 text-[10px] font-semibold transition cursor-pointer ${
                        !isStented && stenosisDemoSeverity === '75_CALCIFIED'
                          ? 'bg-rose-600 text-white'
                          : isLight
                            ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      75% Plaque
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsStented(false);
                        setStenosisDemoSeverity('20_FIBROUS');
                      }}
                      className={`min-h-[30px] rounded px-2 py-0.5 text-[10px] font-semibold transition cursor-pointer ${
                        !isStented && stenosisDemoSeverity === '20_FIBROUS'
                          ? 'bg-emerald-600 text-white'
                          : isLight
                            ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      20% Intimal
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsStented((prev) => !prev)}
                      className={`min-h-[30px] rounded px-2 py-0.5 text-[10px] font-bold transition flex items-center gap-1 cursor-pointer ${
                        isStented
                          ? 'bg-sky-600 text-white shadow-sm ring-1 ring-sky-400'
                          : isLight
                            ? 'bg-sky-50 text-sky-800 hover:bg-sky-100 border border-sky-200'
                            : 'bg-slate-800 text-cyan-300 hover:bg-slate-700 border border-cyan-800/40'
                      }`}
                    >
                      <Sparkles className="h-2.5 w-2.5" />
                      <span>{isStented ? 'Stented' : 'PCI Stent'}</span>
                    </button>
                  </div>
                </div>

                {/* SVG of Arterial Cross-Section */}
                <div className="mt-2 flex items-center gap-3">
                  <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 p-1">
                    <svg viewBox="0 0 100 100" className="h-full w-full">
                      <circle cx="50" cy="50" r="44" fill="#334155" stroke="#64748b" strokeWidth="2" />
                      <circle cx="50" cy="50" r="38" fill="#7f1d1d" stroke="#991b1b" strokeWidth="2" />
                      <circle cx="50" cy="50" r="32" fill="#dc2626" />

                      {isStented ? (
                        /* Post-PCI Stented Lumen */
                        <g>
                          <circle cx="50" cy="50" r="30" fill="#ef4444" />
                          <circle cx="50" cy="50" r="32" fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="3 3" />
                          <circle cx="50" cy="50" r="26" fill="none" stroke="#bae6fd" strokeWidth="1" strokeDasharray="2 2" opacity="0.6" />
                        </g>
                      ) : currentStenosis.percentage >= 60 ? (
                        <g>
                          <path
                            d="M 50 18 C 76 18, 82 45, 78 72 C 60 72, 40 60, 32 40 C 30 25, 40 18, 50 18 Z"
                            fill="#ca8a04"
                            stroke="#eab308"
                            strokeWidth="1.5"
                          />
                          <ellipse cx="64" cy="40" rx="6" ry="10" fill="#f1f5f9" opacity="0.9" />
                          <circle cx="58" cy="56" r="3.5" fill="#f1f5f9" opacity="0.85" />
                          <path
                            d="M 50 18 C 40 28, 38 46, 42 62"
                            fill="none"
                            stroke="#f87171"
                            strokeWidth="2"
                          />
                          <path
                            d="M 22 45 C 22 66, 38 80, 56 80 C 46 72, 38 60, 36 45 C 36 32, 40 24, 46 20 C 32 24, 22 34, 22 45 Z"
                            fill="#ef4444"
                            stroke="#fee2e2"
                            strokeWidth="1"
                          />
                        </g>
                      ) : (
                        <g>
                          <path
                            d="M 72 32 C 82 45, 82 58, 72 70 C 66 66, 64 40, 72 32 Z"
                            fill="#f59e0b"
                            stroke="#fbbf24"
                            strokeWidth="1"
                            opacity="0.85"
                          />
                          <circle cx="48" cy="50" r="28" fill="#ef4444" opacity="0.95" />
                        </g>
                      )}

                      <circle cx="50" cy="50" r="1.5" fill="#ffffff" />
                    </svg>
                  </div>

                  {/* Lumen Metrics Callout */}
                  <div className="flex-1 space-y-1 text-xs min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className={`font-bold ${isLight ? 'text-slate-900' : 'text-slate-200'}`}>{currentStenosis.type}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                          currentStenosis.isSevere
                            ? isLight
                              ? 'bg-rose-50 text-rose-800 ring-1 ring-rose-300'
                              : 'bg-rose-950 text-rose-300 ring-1 ring-rose-500/50'
                            : isLight
                              ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-300'
                              : 'bg-emerald-950 text-emerald-300 ring-1 ring-emerald-500/50'
                        }`}
                      >
                        {currentStenosis.percentage}% Stenosis
                      </span>
                    </div>

                    <div className={`flex items-center gap-3 font-mono text-[11px] ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                      <span>
                        FFR:{' '}
                        <strong className={currentStenosis.ffr < 0.8 ? (isLight ? 'text-rose-700' : 'text-rose-400') : (isLight ? 'text-emerald-700' : 'text-emerald-400')}>
                          {currentStenosis.ffr}
                        </strong>
                      </span>
                      <span className={isLight ? 'text-slate-500' : 'text-slate-400'}>
                        {currentStenosis.ffr < 0.8 ? 'Ischemic (<0.80)' : 'Physiologic'}
                      </span>
                    </div>

                    <p className={`text-[11px] leading-tight ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                      {currentStenosis.morphology}
                    </p>
                  </div>
                </div>

                <div
                  className={`mt-1.5 rounded p-1.5 text-[10px] flex flex-wrap items-center justify-between gap-1 ${
                    isLight ? 'bg-slate-50 text-slate-700 border border-slate-200/70' : 'bg-slate-900/90 text-slate-300'
                  }`}
                >
                  <span className={`font-semibold ${isLight ? 'text-amber-800' : 'text-amber-300'}`}>Hemodynamics:</span>
                  <span className={isLight ? 'text-slate-800' : 'text-slate-200'}>{currentStenosis.hemodynamics}</span>
                </div>
              </div>
            )}

            {/* Concise Clinical Parameters Card */}
            <div
              className={`rounded-lg border p-2.5 text-xs space-y-1.5 ${
                isLight ? 'border-slate-200 bg-white' : 'border-slate-800 bg-slate-950/60'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className={isLight ? 'text-slate-600' : 'text-slate-400'}>Location:</span>
                <span className={`font-medium text-right ${isLight ? 'text-slate-900' : 'text-slate-200'}`}>{activeDetail.anatomicalLocation}</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className={isLight ? 'text-slate-600' : 'text-slate-400'}>Clinical Focus:</span>
                <span className={`font-medium text-right ${isLight ? 'text-amber-800' : 'text-amber-300'}`}>{activeDetail.clinicalSignificance}</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className={isLight ? 'text-slate-600' : 'text-slate-400'}>Baseline Reserve:</span>
                <span className={`font-medium text-right ${isLight ? 'text-emerald-700' : 'text-emerald-400'}`}>{activeDetail.normalStatus}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CardiovascularHeartDiagram;
