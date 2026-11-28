import React, { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from './anatomy-overlays/usePrefersReducedMotion';
import { createEcgState, sampleEcgAtTime } from '../utils/ecgWaveform';

export interface MedicalBackgroundCanvasProps {
  className?: string;
  activePulse?: boolean;
}

/**
 * Subtle interactive medical ECG / biometric rhythm background rendered on HTML5 canvas.
 * Uses the shared physiological Lead II ECG generator with HRV R-R variability and baseline wander.
 * Automatically pauses when off-screen or when tab is hidden to preserve kiosk CPU/battery.
 */
export const MedicalBackgroundCanvas: React.FC<MedicalBackgroundCanvasProps> = ({
  className = '',
  activePulse = true,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || prefersReducedMotion) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    let isVisible = !document.hidden;
    let isInView = true;

    let cssWidth = canvas.parentElement?.clientWidth || window.innerWidth;
    let cssHeight = canvas.parentElement?.clientHeight || window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const configureCanvas = () => {
      cssWidth = canvas.parentElement?.clientWidth || window.innerWidth;
      cssHeight = canvas.parentElement?.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cssWidth * dpr);
      canvas.height = Math.round(cssHeight * dpr);
    };

    configureCanvas();

    const resizeObserver = new ResizeObserver(configureCanvas);
    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isInView = entries[0]?.isIntersecting ?? true;
        if (isInView && isVisible) {
          lastTs = performance.now();
        }
      },
      { threshold: 0.01 },
    );
    intersectionObserver.observe(canvas);

    const handleVisibilityChange = () => {
      isVisible = !document.hidden;
      if (isVisible) {
        lastTs = performance.now();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const ecgState = createEcgState({
      rhythm: 'normal',
      bpm: activePulse ? 72 : 58,
      hrvAmount: 1.15,
      baselineWander: 1.0,
      noiseLevel: 0.5,
      seed: 3.14159,
    });

    const pxPerSec = activePulse ? 145 : 95;
    let simTimeSec = 10;
    let lastTs = performance.now();

    const render = (now: number) => {
      animationFrameId = requestAnimationFrame(render);
      if (!isVisible || !isInView) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      simTimeSec += dt;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssWidth, cssHeight);

      // Subtle clinical grid lines (batched in single stroke)
      ctx.lineWidth = 0.5;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.04)';
      ctx.beginPath();
      const gridSize = 40;
      for (let x = 0; x < cssWidth; x += gridSize) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, cssHeight);
      }
      for (let y = 0; y < cssHeight; y += gridSize) {
        ctx.moveTo(0, y);
        ctx.lineTo(cssWidth, y);
      }
      ctx.stroke();

      // Physiological variable-HRV Lead II trace scrolling continuously across the backdrop
      const baselineY = cssHeight * 0.54;
      const ampScale = Math.min(72, Math.max(40, cssHeight * 0.14));

      ctx.beginPath();
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.24)';
      ctx.shadowColor = 'rgba(56, 189, 248, 0.42)';
      ctx.shadowBlur = 4;

      const stepPx = 2;
      for (let x = 0; x <= cssWidth; x += stepPx) {
        const sampleTime = simTimeSec - (cssWidth - x) / pxPerSec;
        const voltageMv = sampleEcgAtTime(sampleTime, ecgState);
        const y = baselineY - voltageMv * ampScale;
        if (x === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.restore();
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [prefersReducedMotion, activePulse]);

  if (prefersReducedMotion) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 pointer-events-none w-full h-full ${className}`}
      aria-hidden="true"
    />
  );
};

export default MedicalBackgroundCanvas;
