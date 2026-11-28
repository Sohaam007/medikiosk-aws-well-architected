import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Pause, Play } from 'lucide-react';
import {
  deriveRhythmFromPatient,
  parsePulseBpm,
  sampleClinicianEcgAtTime,
} from './clinicianEcgEngine';

export interface ClinicianEcgMonitorProps {
  pulseStr?: string;
  bpm?: number;
  triagePriority?: string;
  chiefComplaint?: string;
  riskScore?: number;
  spo2?: string;
  bp?: string;
  temp?: string;
  chamberRoom?: string;
  patientName?: string;
  compact?: boolean;
}

export const ClinicianEcgMonitor: React.FC<ClinicianEcgMonitorProps> = ({
  pulseStr,
  bpm: propBpm,
  triagePriority,
  chiefComplaint,
  riskScore,
  spo2,
  bp,
  temp,
  chamberRoom = 'Room 104',
  compact = false,
}) => {
  const bpm = useMemo(
    () => propBpm ?? parsePulseBpm(pulseStr, 76),
    [propBpm, pulseStr]
  );

  const rhythmInfo = useMemo(
    () => deriveRhythmFromPatient(bpm, triagePriority, chiefComplaint, riskScore),
    [bpm, triagePriority, chiefComplaint, riskScore]
  );

  const [isPaused, setIsPaused] = useState(false);
  const [gain, setGain] = useState<0.8 | 1.0 | 1.35>(1.0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const configRef = useRef({
    bpm,
    rhythm: rhythmInfo.rhythm,
    severity: rhythmInfo.severity,
    gain,
    isPaused,
  });

  useEffect(() => {
    configRef.current = {
      bpm,
      rhythm: rhythmInfo.rhythm,
      severity: rhythmInfo.severity,
      gain,
      isPaused,
    };
  }, [bpm, rhythmInfo.rhythm, rhythmInfo.severity, gain, isPaused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const windowSeconds = 4.2;
    const bufferLen = 420;
    const samples = new Float32Array(bufferLen);
    let headIdx = 0;
    let simTimeSec = 0;
    let lastTimestamp: number | null = null;
    let rafId = 0;

    for (let i = 0; i < bufferLen; i++) {
      const t = (i / bufferLen) * windowSeconds;
      samples[i] = sampleClinicianEcgAtTime(t, configRef.current.bpm, configRef.current.rhythm);
    }
    simTimeSec = windowSeconds;

    const resizeCanvas = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(260, Math.floor(rect.width));
      const h = compact ? 104 : 128;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w, h };
    };

    let dims = resizeCanvas();
    const resizeObserver = new ResizeObserver(() => {
      dims = resizeCanvas();
    });
    resizeObserver.observe(container);

    const drawGridAndTrace = (w: number, h: number, currentHead: number, animateSweep: boolean) => {
      ctx.fillStyle = '#09090B';
      ctx.fillRect(0, 0, w, h);

      const minor = 10;
      const major = 50;

      ctx.lineWidth = 0.6;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
      ctx.beginPath();
      for (let x = 0; x <= w; x += minor) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      for (let y = 0; y <= h; y += minor) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }
      ctx.stroke();

      ctx.lineWidth = 0.9;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
      ctx.beginPath();
      for (let x = 0; x <= w; x += major) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      for (let y = 0; y <= h; y += major) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }
      ctx.stroke();

      const baselineY = h * 0.64;
      const ampScale = h * 0.42 * configRef.current.gain;

      const traceColor =
        configRef.current.severity === 'critical'
          ? '#F87171'
          : configRef.current.severity === 'urgent'
          ? '#FBBF24'
          : '#34D399';

      const glowColor =
        configRef.current.severity === 'critical'
          ? 'rgba(248, 113, 113, 0.55)'
          : configRef.current.severity === 'urgent'
          ? 'rgba(251, 191, 36, 0.45)'
          : 'rgba(52, 211, 153, 0.45)';

      const gapCount = animateSweep ? 14 : 0;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 1.9;
      ctx.strokeStyle = traceColor;
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 6;

      let drawing = false;
      ctx.beginPath();
      for (let i = 0; i < bufferLen; i++) {
        const distAhead = (i - currentHead + bufferLen) % bufferLen;
        if (animateSweep && distAhead > 0 && distAhead <= gapCount) {
          if (drawing) {
            ctx.stroke();
            ctx.beginPath();
            drawing = false;
          }
          continue;
        }
        const x = (i / (bufferLen - 1)) * w;
        const y = baselineY - samples[i] * ampScale;
        if (!drawing) {
          ctx.moveTo(x, y);
          drawing = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      if (drawing) ctx.stroke();
      ctx.restore();

      if (animateSweep) {
        const hx = (currentHead / (bufferLen - 1)) * w;
        const hy = baselineY - samples[currentHead] * ampScale;
        ctx.save();
        ctx.fillStyle = '#FFFFFF';
        ctx.shadowColor = traceColor;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(hx, hy, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    const tick = (timestamp: number) => {
      if (lastTimestamp === null) {
        lastTimestamp = timestamp;
      }
      const dtSec = Math.min(0.05, Math.max(0.001, (timestamp - lastTimestamp) / 1000));
      lastTimestamp = timestamp;

      if (!configRef.current.isPaused && !prefersReducedMotion) {
        const stepsFloat = (dtSec / windowSeconds) * bufferLen;
        const steps = Math.max(1, Math.round(stepsFloat));
        const stepDt = dtSec / steps;

        for (let s = 0; s < steps; s++) {
          simTimeSec += stepDt;
          headIdx = (headIdx + 1) % bufferLen;
          samples[headIdx] = sampleClinicianEcgAtTime(
            simTimeSec,
            configRef.current.bpm,
            configRef.current.rhythm
          );
        }
      }

      drawGridAndTrace(dims.w, dims.h, headIdx, !prefersReducedMotion);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
    };
  }, [compact]);

  const badgeTone =
    rhythmInfo.severity === 'critical'
      ? 'bg-red-500/15 text-red-300 border-red-500/40'
      : rhythmInfo.severity === 'urgent'
      ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
      : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40';

  const dotColor =
    rhythmInfo.severity === 'critical'
      ? 'bg-red-400'
      : rhythmInfo.severity === 'urgent'
      ? 'bg-amber-400'
      : 'bg-emerald-400';

  return (
    <section
      aria-label="Live Lead II ECG Telemetry Monitor"
      className="bg-white border border-zinc-200 rounded-2xl shadow-sm overflow-hidden"
    >
      {/* Top Clinical Strip Header */}
      <div className="px-4 py-2.5 border-b border-zinc-200 bg-zinc-50/80 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#09090B] text-white shrink-0">
            <Activity className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-xs font-semibold text-zinc-950 tracking-tight">
                Live Lead II ECG Telemetry · {chamberRoom}
              </h4>
              <span className="text-[10px] font-mono text-zinc-500 uppercase">
                25 mm/s · 10 mm/mV
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 truncate">
              Simulated physiological waveform synced to triage vitals · Clinician verification required
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div
            className="inline-flex items-center bg-white border border-zinc-200 rounded-lg p-0.5 text-[11px] font-medium"
            role="group"
            aria-label="ECG amplitude gain"
          >
            {([0.8, 1.0, 1.35] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGain(g)}
                aria-pressed={gain === g}
                className={`min-h-[28px] px-2 rounded-md transition-colors tabular-nums cursor-pointer ${
                  gain === g
                    ? 'bg-[#09090B] text-white'
                    : 'text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100'
                }`}
              >
                {g === 0.8 ? '0.8x' : g === 1.0 ? '1x' : '1.35x'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            aria-pressed={isPaused}
            aria-label={isPaused ? 'Resume ECG sweep' : 'Freeze ECG sweep'}
            className="min-h-[32px] px-2.5 py-1 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-800 text-[11px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            {isPaused ? (
              <>
                <Play className="w-3 h-3" aria-hidden="true" />
                <span>Resume</span>
              </>
            ) : (
              <>
                <Pause className="w-3 h-3" aria-hidden="true" />
                <span>Freeze</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Obsidian-Black Oscilloscope Viewport */}
      <div className="bg-[#09090B] px-3 pt-2.5 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-semibold uppercase tracking-wider ${badgeTone}`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${dotColor} ${
                isPaused ? '' : 'animate-pulse'
              }`}
            />
            {rhythmInfo.label}
          </span>

          <div className="flex items-center gap-4 text-xs tabular-nums">
            <div className="flex items-baseline gap-1">
              <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-medium">
                HR
              </span>
              <span
                className={`text-base font-bold font-mono ${
                  rhythmInfo.severity === 'critical'
                    ? 'text-red-400'
                    : rhythmInfo.severity === 'urgent'
                    ? 'text-amber-300'
                    : 'text-emerald-400'
                }`}
              >
                {bpm}
              </span>
              <span className="text-[10px] text-zinc-400">bpm</span>
            </div>

            {spo2 && (
              <div className="flex items-baseline gap-1">
                <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-medium">
                  SpO2
                </span>
                <span className="text-sm font-semibold font-mono text-sky-300">{spo2}</span>
              </div>
            )}

            {bp && (
              <div className="hidden sm:flex items-baseline gap-1">
                <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-medium">
                  NIBP
                </span>
                <span className="text-sm font-semibold font-mono text-zinc-100">
                  {bp.replace(' mmHg', '')}
                </span>
              </div>
            )}

            {temp && (
              <div className="hidden md:flex items-baseline gap-1">
                <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-medium">
                  TEMP
                </span>
                <span className="text-sm font-semibold font-mono text-zinc-200">{temp}</span>
              </div>
            )}
          </div>
        </div>

        <div ref={containerRef} className="w-full rounded-lg overflow-hidden border border-zinc-800/90">
          <canvas
            ref={canvasRef}
            className="block w-full"
            role="img"
            aria-label={`Lead II ECG monitor waveform at ${bpm} beats per minute, ${rhythmInfo.label}`}
          />
        </div>
      </div>
    </section>
  );
};
