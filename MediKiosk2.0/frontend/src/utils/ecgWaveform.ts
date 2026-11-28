/**
 * Shared Physiological Lead II ECG Waveform Synthesizer & Oscilloscope Renderer
 *
 * Generates continuous, time-based Lead II ECG signals with smooth Gaussian/skewed-Gaussian
 * P-QRS-T morphology, beat-to-beat HRV R-R jitter, respiratory sinus arrhythmia,
 * subtle respiratory baseline wander, and rhythm-specific electrophysiology.
 */

export type EcgRhythm =
  | 'normal'
  | 'sinus_brady'
  | 'sinus_tachy'
  | 'afib'
  | 'vtach'
  | 'stemi';

export type EcgRhythmInput = EcgRhythm | 'bradycardia';

export interface EcgWaveformState {
  rhythm: EcgRhythm;
  bpm: number;
  /** ST-segment elevation override in mV (0 = isoelectric, ~0.35 = acute STEMI). */
  stElevation: number;
  /** Multiplier for beat-to-beat HRV and respiratory sinus arrhythmia (0..2). */
  hrvAmount: number;
  /** Multiplier for low-frequency respiratory baseline wander (0..2). */
  baselineWander: number;
  /** Multiplier for subtle electrode/EMG micro-noise (0..2). */
  noiseLevel: number;
  /** Deterministic seed for beat-to-beat variability. */
  seed: number;
  /** Continuous phase-anchor timestamp (seconds) for glitch-free BPM changes. */
  timeAnchor: number;
  /** Cumulative beat count at timeAnchor. */
  beatAnchor: number;
}

export interface EcgSampleDetail {
  /** Normalized Lead II voltage in millivolts (roughly -0.45 to +1.45 mV). */
  voltageMv: number;
  /** Normalized position within the current R-R interval [0, 1). */
  beatPhase: number;
  /** Integer index of the active beat. */
  beatIndex: number;
  /** Instantaneous R-R interval of the current beat in seconds. */
  effectiveRrSec: number;
  /** Instantaneous beat-to-beat heart rate in BPM. */
  effectiveBpm: number;
  /** True during mechanical ventricular systole (QRS onset through T-wave peak). */
  isSystole: boolean;
  /** True near the R-wave apex for beat-sync visualizers. */
  isRPeak: boolean;
}

export interface EcgRhythmMetrics {
  rhythm: EcgRhythm;
  label: string;
  shortLabel: string;
  defaultBpm: number;
  prIntervalMs: string;
  qrsDurationMs: string;
  qtcIntervalMs: string;
  stDeviationMm: string;
  severity: 'normal' | 'caution' | 'critical';
}

export interface EcgGridOptions {
  theme?: 'dark' | 'light';
  minorPx?: number;
  majorEvery?: number;
}

const RHYTHM_ALIAS_MAP: Record<string, EcgRhythm> = {
  normal: 'normal',
  sinus: 'normal',
  bradycardia: 'sinus_brady',
  sinus_brady: 'sinus_brady',
  sinus_tachy: 'sinus_tachy',
  tachycardia: 'sinus_tachy',
  afib: 'afib',
  vtach: 'vtach',
  stemi: 'stemi',
};

/**
 * Normalize external rhythm names (e.g. 'bradycardia') into canonical EcgRhythm values.
 */
export function normalizeEcgRhythm(rhythm: string | undefined | null): EcgRhythm {
  if (!rhythm) return 'normal';
  return RHYTHM_ALIAS_MAP[rhythm.toLowerCase()] ?? 'normal';
}

function clampBpm(bpm: number): number {
  if (!Number.isFinite(bpm)) return 72;
  return Math.max(25, Math.min(240, bpm));
}

/**
 * Deterministic signed hash in [-1, 1] for beat-indexed HRV without non-deterministic jumps.
 */
function beatHashSigned(index: number, seed: number): number {
  const x = Math.sin(index * 127.1 + seed * 311.7) * 43758.5453123;
  const frac = x - Math.floor(x);
  return frac * 2 - 1;
}

function gaussian(dt: number, center: number, sigma: number): number {
  const z = (dt - center) / sigma;
  return Math.exp(-0.5 * z * z);
}

function skewedGaussian(
  dt: number,
  center: number,
  sigmaLeft: number,
  sigmaRight: number,
): number {
  const sigma = dt < center ? sigmaLeft : sigmaRight;
  const z = (dt - center) / sigma;
  return Math.exp(-0.5 * z * z);
}

/**
 * Compute continuous beat coordinate from anchored time so BPM adjustments never jump phase.
 */
function getBeatCoordinate(tSec: number, state: EcgWaveformState): number {
  const bpm = clampBpm(state.bpm);
  return state.beatAnchor + (tSec - state.timeAnchor) * (bpm / 60);
}

/**
 * Return the deterministic beat-coordinate R-peak position for beat index k.
 * Guaranteed strictly increasing across k for all supported rhythms.
 */
function getBeatRCoord(k: number, state: EcgWaveformState): number {
  const hrv = Math.max(0, Math.min(2, state.hrvAmount));
  if (state.rhythm === 'afib') {
    const j1 = beatHashSigned(k, state.seed);
    const j2 = beatHashSigned(k * 3 + 17, state.seed + 1.37);
    const offset = Math.max(-0.26, Math.min(0.26, (0.20 * j1 + 0.08 * j2) * Math.max(0.6, hrv)));
    return k + 0.36 + offset;
  }

  if (state.rhythm === 'vtach') {
    const jitter = beatHashSigned(k, state.seed) * 0.018 * hrv;
    return k + 0.36 + jitter;
  }

  // Sinus rhythms (normal, brady, tachy, stemi): Respiratory Sinus Arrhythmia + subtle beat HRV
  const rsa = Math.sin(k * 0.48 + state.seed * 0.7) * 0.032;
  const microHrv = beatHashSigned(k, state.seed) * 0.022;
  const offset = Math.max(-0.08, Math.min(0.08, (rsa + microHrv) * hrv));
  return k + 0.36 + offset;
}

/**
 * Create an initialized ECG generator state object.
 */
export function createEcgState(options?: {
  rhythm?: EcgRhythmInput;
  bpm?: number;
  stElevation?: number;
  hrvAmount?: number;
  baselineWander?: number;
  noiseLevel?: number;
  seed?: number;
  timeAnchor?: number;
}): EcgWaveformState {
  const rhythm = normalizeEcgRhythm(options?.rhythm);
  const defaultBpm =
    rhythm === 'sinus_brady'
      ? 48
      : rhythm === 'sinus_tachy'
        ? 118
        : rhythm === 'afib'
          ? 112
          : rhythm === 'vtach'
            ? 162
            : rhythm === 'stemi'
              ? 86
              : 72;

  return {
    rhythm,
    bpm: clampBpm(options?.bpm ?? defaultBpm),
    stElevation: options?.stElevation ?? (rhythm === 'stemi' ? 0.34 : 0),
    hrvAmount: options?.hrvAmount ?? 1.0,
    baselineWander: options?.baselineWander ?? 1.0,
    noiseLevel: options?.noiseLevel ?? 1.0,
    seed: options?.seed ?? 1.732,
    timeAnchor: options?.timeAnchor ?? 0,
    beatAnchor: 0,
  };
}

/**
 * Update ECG parameters smoothly at `currentTSec` without introducing phase discontinuities.
 */
export function updateEcgState(
  state: EcgWaveformState,
  patch: Partial<{
    rhythm: EcgRhythmInput;
    bpm: number;
    stElevation: number;
    hrvAmount: number;
    baselineWander: number;
    noiseLevel: number;
  }>,
  currentTSec = state.timeAnchor,
): EcgWaveformState {
  const currentBeatCoord = getBeatCoordinate(currentTSec, state);
  const nextRhythm =
    patch.rhythm !== undefined ? normalizeEcgRhythm(patch.rhythm) : state.rhythm;
  const nextSt =
    patch.stElevation !== undefined
      ? patch.stElevation
      : patch.rhythm !== undefined
        ? nextRhythm === 'stemi'
          ? 0.34
          : 0
        : state.stElevation;

  return {
    ...state,
    rhythm: nextRhythm,
    bpm: patch.bpm !== undefined ? clampBpm(patch.bpm) : state.bpm,
    stElevation: nextSt,
    hrvAmount: patch.hrvAmount !== undefined ? patch.hrvAmount : state.hrvAmount,
    baselineWander:
      patch.baselineWander !== undefined ? patch.baselineWander : state.baselineWander,
    noiseLevel: patch.noiseLevel !== undefined ? patch.noiseLevel : state.noiseLevel,
    timeAnchor: currentTSec,
    beatAnchor: currentBeatCoord,
  };
}

/**
 * Sample both physiological Lead II ECG voltage (mV) and beat-cycle telemetry at time `tSec`.
 * Deterministic and continuous for both 60fps oscilloscope sweeps and historical strip rendering.
 */
export function sampleEcgDetailedAtTime(
  tSec: number,
  state: EcgWaveformState,
): EcgSampleDetail {
  const bpm = clampBpm(state.bpm);
  const nominalRrSec = 60 / bpm;
  const beatCoord = getBeatCoordinate(tSec, state);
  const approxK = Math.floor(beatCoord);

  // Locate surrounding R-peak beat coordinates to derive instantaneous R-R interval & phase
  let prevK = approxK - 1;
  let prevR = getBeatRCoord(prevK, state);
  for (let probe = approxK - 1; probe <= approxK + 2; probe++) {
    const rPos = getBeatRCoord(probe, state);
    if (rPos <= beatCoord) {
      prevK = probe;
      prevR = rPos;
    }
  }
  const nextR = getBeatRCoord(prevK + 1, state);
  const rrBeats = Math.max(0.32, nextR - prevR);
  const effectiveRrSec = rrBeats * nominalRrSec;
  const effectiveBpm = Math.round(60 / effectiveRrSec);
  const beatPhase = Math.max(0, Math.min(0.9999, (beatCoord - prevR) / rrBeats));

  // Physiological rate adaptation: QRS duration stays crisp, QT/PR compress with sqrt(RR)
  const qtScale = Math.max(0.68, Math.min(1.18, Math.sqrt(nominalRrSec / 0.833)));
  const prScale = Math.max(0.75, Math.min(1.12, 0.72 + 0.28 * (nominalRrSec / 0.833)));

  let signalMv = 0;

  // Synthesize beat contributions from neighboring beats so waves spanning beat boundaries stay seamless
  for (let k = prevK - 1; k <= prevK + 2; k++) {
    const uR = getBeatRCoord(k, state);
    const dt = (beatCoord - uR) * nominalRrSec;

    // Skip beats far outside +/- 0.75 s window
    if (dt < -0.5 || dt > 0.78) continue;

    // Subtle respiratory amplitude modulation (~5-6%) and beat-to-beat Frank-Starling variation in AFib
    const respMod = 1 + 0.055 * Math.sin(2 * Math.PI * 0.23 * tSec + state.seed);
    const afibBeatScale =
      state.rhythm === 'afib' ? 0.86 + 0.24 * (0.5 + 0.5 * beatHashSigned(k + 5, state.seed)) : 1;
    const ampScale = respMod * afibBeatScale;

    if (state.rhythm === 'vtach') {
      // Wide, bizarre ventricular depolarization + discordant repolarization
      const polyMod = 1 + 0.14 * Math.sin(k * 0.75 + tSec * 0.9);
      const qrsWidth = Math.min(0.052, nominalRrSec * 0.145);
      const notchOffset = qrsWidth * 0.52;
      const rUp = 1.08 * polyMod * skewedGaussian(dt, 0, qrsWidth * 0.78, qrsWidth * 1.15);
      const rNotch = 0.22 * polyMod * gaussian(dt, notchOffset, qrsWidth * 0.42);
      const deepS =
        -0.52 * polyMod * gaussian(dt, qrsWidth * 2.15, qrsWidth * 1.35);
      signalMv += rUp + rNotch + deepS;
      continue;
    }

    // 1. P wave (absent in AFib)
    if (state.rhythm !== 'afib') {
      const pCenter = -0.158 * prScale;
      const pAmp = state.rhythm === 'stemi' ? 0.145 : 0.132;
      signalMv +=
        pAmp *
        (0.96 + 0.04 * beatHashSigned(k + 11, state.seed)) *
        skewedGaussian(dt, pCenter, 0.024 * prScale, 0.021 * prScale);
    }

    // 2. Q wave (deeper pathologic Q in acute ischemia/STEMI)
    const qAmp = state.rhythm === 'stemi' ? -0.175 : -0.088;
    signalMv += qAmp * ampScale * gaussian(dt, -0.024, 0.0082);

    // 3. R wave (sharp Gaussian ventricular depolarization peak)
    signalMv += 1.16 * ampScale * gaussian(dt, 0, 0.0112);

    // 4. S wave
    const sAmp = state.rhythm === 'stemi' ? -0.12 : -0.255;
    signalMv += sAmp * ampScale * gaussian(dt, 0.024, 0.0098);

    // 5. ST Segment elevation (when STEMI or elevated stElevation override)
    const stMv = Math.max(0, state.stElevation);
    if (stMv > 0.005) {
      const stCenter = 0.125 * qtScale;
      signalMv += stMv * skewedGaussian(dt, stCenter, 0.062 * qtScale, 0.088 * qtScale);
    }

    // 6. T wave (asymmetric physiological ventricular repolarization)
    const tCenter = 0.258 * qtScale;
    const tAmp =
      (state.rhythm === 'afib' ? 0.21 : state.rhythm === 'stemi' ? 0.44 + stMv * 0.4 : 0.305) *
      (0.95 + 0.05 * respMod);
    signalMv += tAmp * skewedGaussian(dt, tCenter, 0.049 * qtScale, 0.031 * qtScale);

    // 7. Subtle U wave at slower resting heart rates
    if (nominalRrSec > 0.72 && state.rhythm !== 'afib') {
      signalMv += 0.032 * gaussian(dt, 0.385 * qtScale, 0.032 * qtScale);
    }
  }

  // Fibrillatory atrial f-waves across baseline in AFib (~350-550/min)
  if (state.rhythm === 'afib') {
    const fWave =
      0.042 * Math.sin(2 * Math.PI * 5.7 * tSec + 0.8 * Math.sin(2 * Math.PI * 1.15 * tSec)) +
      0.029 * Math.sin(2 * Math.PI * 8.1 * tSec + state.seed) +
      0.018 * Math.cos(2 * Math.PI * 10.6 * tSec + state.seed * 2.1);
    signalMv += fWave;
  }

  // Low-frequency respiratory baseline wander
  const wander =
    state.baselineWander *
    (0.026 * Math.sin(2 * Math.PI * 0.23 * tSec + state.seed) +
      0.011 * Math.sin(2 * Math.PI * 0.085 * tSec + state.seed * 1.4));

  // Subtle high-frequency EMG/electrode micro-noise
  const microNoise =
    state.noiseLevel *
    (0.010 * Math.sin(tSec * 143.7 + state.seed) +
      0.007 * Math.cos(tSec * 231.3 + state.seed * 0.6));

  const voltageMv = Math.max(-0.7, Math.min(1.55, signalMv + wander + microNoise));

  // Systole spans from QRS onset (~beatPhase 0.0 / just before R) through T-wave apex (~0.36s / ~0.40 phase)
  const isSystole = beatPhase < 0.38 || beatPhase > 0.96;
  const isRPeak = beatPhase < 0.055 || beatPhase > 0.975;

  return {
    voltageMv,
    beatPhase,
    beatIndex: prevK,
    effectiveRrSec,
    effectiveBpm,
    isSystole,
    isRPeak,
  };
}

/**
 * Convenience 60fps continuous Lead II voltage sampler (returns voltage in mV).
 */
export function sampleEcgAtTime(tSec: number, state: EcgWaveformState): number {
  return sampleEcgDetailedAtTime(tSec, state).voltageMv;
}

/**
 * Return clinical ECG interval metadata (PR, QRS, QTc, ST deviation) for UI telemetry badges.
 */
export function getEcgRhythmMetrics(
  rhythmInput: EcgRhythmInput,
  bpm: number,
  stElevation = 0,
): EcgRhythmMetrics {
  const rhythm = normalizeEcgRhythm(rhythmInput);
  const clampedBpm = clampBpm(bpm);
  const rrSec = 60 / clampedBpm;
  const bazettFactor = 1 / Math.sqrt(Math.max(0.35, rrSec));

  if (rhythm === 'vtach') {
    return {
      rhythm,
      label: 'Ventricular Tachycardia',
      shortLabel: 'VTach',
      defaultBpm: 162,
      prIntervalMs: 'Dissociated',
      qrsDurationMs: '168 ms',
      qtcIntervalMs: `${Math.round(445 * Math.min(1.18, bazettFactor * 0.88))} ms`,
      stDeviationMm: 'Discordant',
      severity: 'critical',
    };
  }

  if (rhythm === 'afib') {
    return {
      rhythm,
      label: 'Atrial Fibrillation',
      shortLabel: 'AFib',
      defaultBpm: 112,
      prIntervalMs: 'Absent (f-waves)',
      qrsDurationMs: '86 ms',
      qtcIntervalMs: `${Math.round(418 * Math.min(1.12, Math.max(0.92, bazettFactor * 0.92)))} ms`,
      stDeviationMm: '0.0 mm',
      severity: 'caution',
    };
  }

  if (rhythm === 'stemi' || stElevation >= 0.15) {
    const mm = (Math.max(0.25, stElevation) * 10).toFixed(1);
    return {
      rhythm: 'stemi',
      label: 'Acute ST-Elevation (Ischemia)',
      shortLabel: 'STEMI',
      defaultBpm: 86,
      prIntervalMs: '162 ms',
      qrsDurationMs: '92 ms',
      qtcIntervalMs: `${Math.round(446 + Math.max(0, clampedBpm - 72) * 0.35)} ms`,
      stDeviationMm: `+${mm} mm`,
      severity: 'critical',
    };
  }

  if (rhythm === 'sinus_brady' || clampedBpm < 60) {
    return {
      rhythm: 'sinus_brady',
      label: 'Sinus Bradycardia',
      shortLabel: 'Brady',
      defaultBpm: 48,
      prIntervalMs: '172 ms',
      qrsDurationMs: '84 ms',
      qtcIntervalMs: `${Math.round(396 + (60 - clampedBpm) * 0.4)} ms`,
      stDeviationMm: '0.0 mm',
      severity: clampedBpm < 45 ? 'caution' : 'normal',
    };
  }

  if (rhythm === 'sinus_tachy' || clampedBpm > 100) {
    return {
      rhythm: 'sinus_tachy',
      label: 'Sinus Tachycardia',
      shortLabel: 'Tachy',
      defaultBpm: 118,
      prIntervalMs: '142 ms',
      qrsDurationMs: '80 ms',
      qtcIntervalMs: `${Math.round(426 + (clampedBpm - 100) * 0.3)} ms`,
      stDeviationMm: '0.0 mm',
      severity: 'caution',
    };
  }

  return {
    rhythm: 'normal',
    label: 'Normal Sinus Rhythm',
    shortLabel: 'Sinus',
    defaultBpm: 72,
    prIntervalMs: '158 ms',
    qrsDurationMs: '84 ms',
    qtcIntervalMs: `${Math.round(408 * Math.min(1.08, Math.max(0.94, bazettFactor * 0.94)))} ms`,
    stDeviationMm: '0.0 mm',
    severity: 'normal',
  };
}

/**
 * Draw a crisp, calibrated medical ECG paper/oscilloscope grid (1mm minor, 5mm major) on Canvas2D.
 */
export function drawEcgGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options?: EcgGridOptions,
): void {
  const theme = options?.theme ?? 'dark';
  const minorPx = options?.minorPx ?? 8;
  const majorEvery = options?.majorEvery ?? 5;
  const majorPx = minorPx * majorEvery;

  ctx.save();
  ctx.lineWidth = 1;

  // Minor 1mm grid
  ctx.strokeStyle =
    theme === 'dark' ? 'rgba(56, 189, 248, 0.065)' : 'rgba(14, 116, 144, 0.08)';
  ctx.beginPath();
  for (let x = 0; x <= width; x += minorPx) {
    const aligned = Math.floor(x) + 0.5;
    ctx.moveTo(aligned, 0);
    ctx.lineTo(aligned, height);
  }
  for (let y = 0; y <= height; y += minorPx) {
    const aligned = Math.floor(y) + 0.5;
    ctx.moveTo(0, aligned);
    ctx.lineTo(width, aligned);
  }
  ctx.stroke();

  // Major 5mm grid
  ctx.strokeStyle =
    theme === 'dark' ? 'rgba(56, 189, 248, 0.16)' : 'rgba(14, 116, 144, 0.18)';
  ctx.beginPath();
  for (let x = 0; x <= width; x += majorPx) {
    const aligned = Math.floor(x) + 0.5;
    ctx.moveTo(aligned, 0);
    ctx.lineTo(aligned, height);
  }
  for (let y = 0; y <= height; y += majorPx) {
    const aligned = Math.floor(y) + 0.5;
    ctx.moveTo(0, aligned);
    ctx.lineTo(width, aligned);
  }
  ctx.stroke();

  // Isoelectric baseline guide
  const midY = Math.floor(height * 0.62) + 0.5;
  ctx.strokeStyle =
    theme === 'dark' ? 'rgba(148, 163, 184, 0.14)' : 'rgba(100, 116, 139, 0.18)';
  ctx.beginPath();
  ctx.moveTo(0, midY);
  ctx.lineTo(width, midY);
  ctx.stroke();
  ctx.restore();
}
