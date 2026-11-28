/**
 * Standalone physiological Lead II ECG synthesizer for ClinicianQueueView.
 *
 * NOTE: Can be unified with `frontend/src/utils/ecgWaveform.ts` during branch
 * integration by delegating `sampleClinicianEcgAtTime` to the shared module.
 */
export type ClinicianEcgRhythm =
  | 'normal'
  | 'sinus_brady'
  | 'sinus_tachy'
  | 'stemi_ischemia'
  | 'vtach_alert';

export function parsePulseBpm(pulseStr?: string, fallbackBpm = 76): number {
  if (!pulseStr) return fallbackBpm;
  const match = pulseStr.match(/\d{2,3}/);
  if (!match) return fallbackBpm;
  const parsed = Number.parseInt(match[0], 10);
  if (Number.isNaN(parsed)) return fallbackBpm;
  return Math.max(36, Math.min(210, parsed));
}

export function deriveRhythmFromPatient(
  bpm: number,
  triagePriority?: string,
  chiefComplaint?: string,
  riskScore?: number
): {
  rhythm: ClinicianEcgRhythm;
  label: string;
  severity: 'critical' | 'urgent' | 'normal';
} {
  const complaint = (chiefComplaint || '').toLowerCase();
  const isCardiacComplaint =
    complaint.includes('chest') ||
    complaint.includes('cardiac') ||
    complaint.includes('heart') ||
    complaint.includes('breath') ||
    complaint.includes('palpitation');

  const priority = (triagePriority || 'normal').toLowerCase();

  if (priority === 'critical' || (riskScore !== undefined && riskScore >= 85)) {
    if (bpm >= 145) {
      return {
        rhythm: 'vtach_alert',
        label: 'WIDE-COMPLEX TACHY ALERT',
        severity: 'critical',
      };
    }
    if (isCardiacComplaint || bpm >= 100) {
      return {
        rhythm: 'stemi_ischemia',
        label: 'SINUS TACHY · ST-ELEVATION ALERT',
        severity: 'critical',
      };
    }
    return {
      rhythm: 'sinus_tachy',
      label: 'CRITICAL SINUS TACHYCARDIA',
      severity: 'critical',
    };
  }

  if (priority === 'urgent' || bpm >= 96) {
    return {
      rhythm: 'sinus_tachy',
      label: bpm >= 100 ? 'SINUS TACHYCARDIA' : 'BORDERLINE TACHYCARDIA',
      severity: 'urgent',
    };
  }

  if (bpm < 58) {
    return {
      rhythm: 'sinus_brady',
      label: 'SINUS BRADYCARDIA',
      severity: 'urgent',
    };
  }

  return {
    rhythm: 'normal',
    label: 'NORMAL SINUS RHYTHM',
    severity: 'normal',
  };
}

function gaussian(phase: number, center: number, width: number, amplitude: number): number {
  const delta = (phase - center) / width;
  return amplitude * Math.exp(-0.5 * delta * delta);
}

/**
 * Computes physiological Lead II voltage (in mV-scaled units, roughly -0.5 to +1.4)
 * for continuous time `tSec` with beat-to-beat HRV jitter, respiratory baseline
 * wander, and rhythm-specific P-QRS-T morphology.
 */
export function sampleClinicianEcgAtTime(
  tSec: number,
  bpm: number,
  rhythm: ClinicianEcgRhythm
): number {
  const clampedBpm = Math.max(36, Math.min(210, bpm));
  const basePeriod = 60 / clampedBpm;

  // Deterministic smooth beat-to-beat HRV R-R modulation (respiratory sinus arrhythmia + LF/HF)
  const hrvFactor =
    rhythm === 'vtach_alert'
      ? 1 + 0.03 * Math.sin(tSec * 2.9)
      : 1 +
        0.042 * Math.sin(tSec * 1.45) +
        0.022 * Math.sin(tSec * 3.7 + 1.1) +
        0.012 * Math.cos(tSec * 0.65);

  const localTime = tSec / hrvFactor;
  const beatIndex = Math.floor(localTime / basePeriod);
  const phase = localTime / basePeriod - beatIndex;

  // Subtle respiratory baseline wander (~0.24 Hz) + micro-muscle noise
  const respWander =
    0.045 * Math.sin(2 * Math.PI * 0.24 * tSec) +
    0.018 * Math.sin(2 * Math.PI * 0.11 * tSec + 0.8);
  const microNoise =
    0.008 * Math.sin(tSec * 73.1) +
    0.006 * Math.cos(tSec * 119.7) +
    0.004 * Math.sin(tSec * 191.3);

  if (rhythm === 'vtach_alert') {
    const wideQrs =
      gaussian(phase, 0.26, 0.048, 1.05) +
      gaussian(phase, 0.35, 0.055, -0.52) +
      gaussian(phase, 0.49, 0.08, -0.28);
    return wideQrs + respWander * 1.4 + microNoise * 1.5;
  }

  const pWave = gaussian(phase, 0.16, 0.026, 0.14);
  const qWave = gaussian(phase, 0.278, 0.009, -0.14);
  const rWave = gaussian(phase, 0.308, 0.011, 1.18);
  const sWave = gaussian(phase, 0.34, 0.012, -0.26);

  if (rhythm === 'stemi_ischemia') {
    const stElevation = gaussian(phase, 0.43, 0.068, 0.36);
    const tWave = gaussian(phase, 0.56, 0.052, 0.34);
    const alternans = beatIndex % 4 === 0 ? 0.94 : 1.0;
    return pWave + qWave + rWave * alternans + sWave + stElevation + tWave + respWander + microNoise;
  }

  const tWave = gaussian(phase, 0.55, 0.044, 0.26);
  const uWave = gaussian(phase, 0.67, 0.025, 0.04);

  return pWave + qWave + rWave + sWave + tWave + uWave + respWander + microNoise;
}
