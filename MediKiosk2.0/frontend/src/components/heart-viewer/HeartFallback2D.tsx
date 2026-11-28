import React, { useState } from 'react';
import {
  AlertTriangle,
  Heart,
  Sparkles,
  X,
  Info,
  Activity,
} from 'lucide-react';
import {
  HEART_ANATOMY_DATA,
  type AnatomicalStructure,
} from './heartAnatomyData.ts';

export interface HeartFallback2DProps {
  selectedStructureId?: string | null;
  onStructureSelect?: (structure: AnatomicalStructure | null) => void;
  className?: string;
  isIntentionalView?: boolean;
}

interface StructureTarget {
  id: string;
  name: string;
  shortLabel: string;
  category: 'vessel' | 'chamber' | 'coronary';
  labelX: number;
  labelY: number;
  anchorX: number;
  anchorY: number;
}

const STRUCTURE_TARGETS: StructureTarget[] = [
  { id: 'aorta', name: 'Aorta', shortLabel: 'Aorta', category: 'vessel', labelX: 300, labelY: 38, anchorX: 300, anchorY: 105 },
  { id: 'pulmonary-artery', name: 'Pulmonary Artery', shortLabel: 'PA Trunk', category: 'vessel', labelX: 430, labelY: 80, anchorX: 345, anchorY: 175 },
  { id: 'ra', name: 'Right Atrium', shortLabel: 'RA', category: 'chamber', labelX: 95, labelY: 200, anchorX: 205, anchorY: 220 },
  { id: 'rv', name: 'Right Ventricle', shortLabel: 'RV', category: 'chamber', labelX: 110, labelY: 340, anchorX: 250, anchorY: 330 },
  { id: 'la', name: 'Left Atrium', shortLabel: 'LA', category: 'chamber', labelX: 495, labelY: 195, anchorX: 385, anchorY: 220 },
  { id: 'lv', name: 'Left Ventricle', shortLabel: 'LV', category: 'chamber', labelX: 485, labelY: 365, anchorX: 360, anchorY: 365 },
  { id: 'rca', name: 'Right Coronary Artery', shortLabel: 'RCA', category: 'coronary', labelX: 135, labelY: 270, anchorX: 228, anchorY: 270 },
  { id: 'lad', name: 'Left Anterior Descending', shortLabel: 'LAD', category: 'coronary', labelX: 235, labelY: 468, anchorX: 310, anchorY: 385 },
  { id: 'lcx', name: 'Left Circumflex', shortLabel: 'LCX', category: 'coronary', labelX: 470, labelY: 275, anchorX: 388, anchorY: 280 },
];

export const HeartFallback2D: React.FC<HeartFallback2DProps> = ({
  selectedStructureId,
  onStructureSelect,
  className = '',
  isIntentionalView = false,
}) => {
  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(
    selectedStructureId || null,
  );
  const [inspectorTab, setInspectorTab] = useState<'visualArt' | 'clinical'>('visualArt');

  const activeId = selectedStructureId !== undefined ? selectedStructureId : internalSelectedId;
  const currentStructure: AnatomicalStructure | null = activeId
    ? HEART_ANATOMY_DATA[activeId] || null
    : null;

  const handleSelect = (id: string | null) => {
    setInternalSelectedId(id);
    if (onStructureSelect) {
      onStructureSelect(id ? HEART_ANATOMY_DATA[id] || null : null);
    }
  };

  return (
    <div
      role="region"
      aria-label="2D Anatomical Heart Diagram and Hemodynamic Viewer"
      className={`relative w-full h-full min-h-[650px] flex flex-col justify-between p-4 sm:p-6 bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 shadow-2xl overflow-y-auto select-none ${className}`}
    >
      {/* Screen Reader Live Region */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {currentStructure
          ? `Selected ${currentStructure.name}. Normal pressure: ${currentStructure.normalPressureMmHg}, Oxygen saturation: ${currentStructure.oxygenSaturation}.`
          : 'No anatomical structure selected in 2D heart diagram.'}
      </div>

      {/* Notice Banner */}
      <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl ${
        isIntentionalView
          ? 'bg-rose-500/10 border border-rose-500/30 text-rose-200'
          : 'bg-amber-500/10 border border-amber-500/30 text-amber-200'
      } backdrop-blur-xl shadow-lg mb-4`}>
        <div className="flex items-center gap-3">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            isIntentionalView
              ? 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
              : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
          }`}>
            {isIntentionalView ? <Heart className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-xs sm:text-sm text-white">
                {isIntentionalView
                  ? '2D Anatomical Cross-Section & Valvular Architecture'
                  : 'WebGL / 3D Hardware Acceleration Unavailable · 2D Anatomical Diagram Active'}
              </span>
            </div>
            <p className={`text-[11px] ${isIntentionalView ? 'text-rose-300/80' : 'text-amber-300/80'} mt-0.5`}>
              High-resolution anatomical vector diagram with interactive chamber hemodynamics, coronary pathways, and valve coaptation zones.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-center">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/80 border ${
            isIntentionalView ? 'border-rose-400/30 text-rose-300' : 'border-amber-400/30 text-amber-300'
          } text-[11px] font-medium`}>
            <span className={`h-2 w-2 rounded-full ${isIntentionalView ? 'bg-rose-400' : 'bg-amber-400'} animate-pulse`} />
            {isIntentionalView ? '2D Anatomical Mode' : '2D Fallback Mode'}
          </span>
        </div>
      </div>

      {/* Main Diagram & Inspection Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center flex-1">
        {/* Left Column: 2D Interactive Anatomical Heart SVG (7 cols on desktop) */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center relative w-full bg-slate-900/40 rounded-2xl p-4 border border-white/[0.06]">
          <svg
            viewBox="0 0 600 520"
            className="w-full max-w-[540px] h-auto drop-shadow-[0_15px_35px_rgba(0,0,0,0.6)]"
            aria-label="Interactive Anterior Heart Anatomy Diagram"
          >
            <defs>
              {/* Gradients */}
              <linearGradient id="aortaGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FB7185" />
                <stop offset="40%" stopColor="#E11D48" />
                <stop offset="100%" stopColor="#BE123C" />
              </linearGradient>

              <linearGradient id="paGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="60%" stopColor="#0284C7" />
                <stop offset="100%" stopColor="#0369A1" />
              </linearGradient>

              <linearGradient id="venaCavaGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#1E40AF" />
                <stop offset="100%" stopColor="#1D4ED8" />
              </linearGradient>

              <linearGradient id="raGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#3B82F6" />
                <stop offset="100%" stopColor="#1D4ED8" />
              </linearGradient>

              <linearGradient id="rvGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#991B1B" />
                <stop offset="100%" stopColor="#7F1D1D" />
              </linearGradient>

              <linearGradient id="laGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#DC2626" />
                <stop offset="100%" stopColor="#991B1B" />
              </linearGradient>

              <linearGradient id="lvGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#881337" />
                <stop offset="60%" stopColor="#9F1239" />
                <stop offset="100%" stopColor="#4C0519" />
              </linearGradient>

              {/* Glow filter for active selection */}
              <filter id="selectionGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="6" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>

            {/* Background Anatomical Shadow */}
            <ellipse cx="300" cy="495" rx="180" ry="18" fill="rgba(0,0,0,0.4)" filter="blur(8px)" />

            {/* 1. Superior Vena Cava (SVC) */}
            <path
              d="M 215,80 L 215,185 Q 215,195 225,200 L 255,200 L 255,80 Z"
              fill="url(#venaCavaGrad)"
              stroke="#60A5FA"
              strokeWidth="1.5"
              className="opacity-90"
            />

            {/* 2. Inferior Vena Cava (IVC) */}
            <path
              d="M 225,320 L 225,410 L 260,410 L 260,335 Z"
              fill="url(#venaCavaGrad)"
              stroke="#60A5FA"
              strokeWidth="1.5"
              className="opacity-80"
            />

            {/* 3. Ascending Aorta & Arch (High priority) */}
            <g
              role="button"
              tabIndex={0}
              aria-label="Ascending Aorta and Arch"
              onClick={() => handleSelect('aorta')}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelect('aorta')}
              className="cursor-pointer transition-transform duration-200 hover:scale-[1.01] focus:outline-none"
            >
              {/* Arch & 3 Branches: Brachiocephalic, Carotid, Subclavian */}
              {/* Brachiocephalic Artery */}
              <path d="M 270,95 L 265,45 L 285,45 L 290,92 Z" fill="url(#aortaGrad)" stroke="#FDA4AF" strokeWidth="1.5" />
              {/* Left Common Carotid */}
              <path d="M 302,90 L 305,42 L 322,42 L 320,90 Z" fill="url(#aortaGrad)" stroke="#FDA4AF" strokeWidth="1.5" />
              {/* Left Subclavian */}
              <path d="M 335,92 L 342,48 L 358,48 L 350,98 Z" fill="url(#aortaGrad)" stroke="#FDA4AF" strokeWidth="1.5" />

              {/* Main Aorta Body */}
              <path
                d="M 255,185 C 255,100 280,68 340,70 C 390,72 400,110 395,195 L 360,195 C 365,130 355,105 330,105 C 295,105 290,140 290,185 Z"
                fill="url(#aortaGrad)"
                stroke={activeId === 'aorta' ? '#38BDF8' : '#FDA4AF'}
                strokeWidth={activeId === 'aorta' ? '4' : '2'}
                filter={activeId === 'aorta' ? 'url(#selectionGlow)' : undefined}
              />
            </g>

            {/* 4. Pulmonary Artery Trunk */}
            <g
              role="button"
              tabIndex={0}
              aria-label="Pulmonary Artery Trunk"
              onClick={() => handleSelect('pulmonary-artery')}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelect('pulmonary-artery')}
              className="cursor-pointer transition-transform duration-200 hover:scale-[1.01] focus:outline-none"
            >
              {/* Right PA Branch (behind aorta) */}
              <path d="M 230,140 L 175,135 L 175,160 L 235,162 Z" fill="url(#paGrad)" stroke="#7DD3FC" strokeWidth="1.5" />
              {/* Left PA Branch */}
              <path d="M 360,148 L 435,155 L 435,178 L 355,170 Z" fill="url(#paGrad)" stroke="#7DD3FC" strokeWidth="1.5" />
              {/* Main Trunk */}
              <path
                d="M 285,185 C 285,135 310,130 355,135 C 375,150 370,180 345,215 C 315,225 295,210 285,185 Z"
                fill="url(#paGrad)"
                stroke={activeId === 'pulmonary-artery' ? '#38BDF8' : '#7DD3FC'}
                strokeWidth={activeId === 'pulmonary-artery' ? '4' : '2'}
                filter={activeId === 'pulmonary-artery' ? 'url(#selectionGlow)' : undefined}
              />
            </g>

            {/* 5. Left Atrium (LA - Auricle visible) */}
            <g
              role="button"
              tabIndex={0}
              aria-label="Left Atrium"
              onClick={() => handleSelect('la')}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelect('la')}
              className="cursor-pointer transition-transform duration-200 hover:scale-[1.01] focus:outline-none"
            >
              <path
                d="M 370,195 C 410,190 440,210 435,250 C 420,265 390,265 375,250 Z"
                fill="url(#laGrad)"
                stroke={activeId === 'la' ? '#38BDF8' : '#F87171'}
                strokeWidth={activeId === 'la' ? '4' : '2'}
                filter={activeId === 'la' ? 'url(#selectionGlow)' : undefined}
              />
            </g>

            {/* 6. Right Atrium (RA) */}
            <g
              role="button"
              tabIndex={0}
              aria-label="Right Atrium"
              onClick={() => handleSelect('ra')}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelect('ra')}
              className="cursor-pointer transition-transform duration-200 hover:scale-[1.01] focus:outline-none"
            >
              <path
                d="M 215,190 C 160,205 155,275 190,315 C 215,335 240,325 245,280 C 250,225 240,190 215,190 Z"
                fill="url(#raGrad)"
                stroke={activeId === 'ra' ? '#38BDF8' : '#93C5FD'}
                strokeWidth={activeId === 'ra' ? '4' : '2'}
                filter={activeId === 'ra' ? 'url(#selectionGlow)' : undefined}
              />
            </g>

            {/* 7. Right Ventricle (RV) */}
            <g
              role="button"
              tabIndex={0}
              aria-label="Right Ventricle"
              onClick={() => handleSelect('rv')}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelect('rv')}
              className="cursor-pointer transition-transform duration-200 hover:scale-[1.01] focus:outline-none"
            >
              <path
                d="M 245,280 C 235,330 220,380 260,425 C 290,445 320,410 325,360 C 330,290 320,230 290,220 C 265,225 250,250 245,280 Z"
                fill="url(#rvGrad)"
                stroke={activeId === 'rv' ? '#38BDF8' : '#FCA5A5'}
                strokeWidth={activeId === 'rv' ? '4' : '2'}
                filter={activeId === 'rv' ? 'url(#selectionGlow)' : undefined}
              />
            </g>

            {/* 8. Left Ventricle (LV) with Muscular Apex */}
            <g
              role="button"
              tabIndex={0}
              aria-label="Left Ventricle"
              onClick={() => handleSelect('lv')}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelect('lv')}
              className="cursor-pointer transition-transform duration-200 hover:scale-[1.01] focus:outline-none"
            >
              <path
                d="M 325,360 C 320,410 295,450 315,475 C 335,490 365,475 395,435 C 440,375 440,285 390,255 C 365,250 340,300 325,360 Z"
                fill="url(#lvGrad)"
                stroke={activeId === 'lv' ? '#38BDF8' : '#FDA4AF'}
                strokeWidth={activeId === 'lv' ? '4' : '2'}
                filter={activeId === 'lv' ? 'url(#selectionGlow)' : undefined}
              />
            </g>

            {/* CORONARY ARTERIES (Prominent High-Contrast Overlay) */}

            {/* RCA: Right Coronary Artery */}
            <g
              role="button"
              tabIndex={0}
              aria-label="Right Coronary Artery"
              onClick={() => handleSelect('rca')}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelect('rca')}
              className="cursor-pointer transition-transform duration-200 hover:scale-[1.02] focus:outline-none"
            >
              <path
                d="M 270,205 Q 235,245 228,295 T 235,360"
                fill="none"
                stroke={activeId === 'rca' ? '#38BDF8' : '#FB7185'}
                strokeWidth={activeId === 'rca' ? '6.5' : '4.5'}
                strokeLinecap="round"
                filter={activeId === 'rca' ? 'url(#selectionGlow)' : undefined}
              />
              {/* RCA acute marginal branches */}
              <path d="M 230,285 Q 215,295 205,310" fill="none" stroke="#FB7185" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M 232,330 Q 218,345 210,365" fill="none" stroke="#FB7185" strokeWidth="2.5" strokeLinecap="round" />
            </g>

            {/* LCX: Left Circumflex Artery */}
            <g
              role="button"
              tabIndex={0}
              aria-label="Left Circumflex Artery"
              onClick={() => handleSelect('lcx')}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelect('lcx')}
              className="cursor-pointer transition-transform duration-200 hover:scale-[1.02] focus:outline-none"
            >
              <path
                d="M 330,215 Q 365,245 405,270 T 425,320"
                fill="none"
                stroke={activeId === 'lcx' ? '#38BDF8' : '#FB923C'}
                strokeWidth={activeId === 'lcx' ? '6.5' : '4.5'}
                strokeLinecap="round"
                filter={activeId === 'lcx' ? 'url(#selectionGlow)' : undefined}
              />
              {/* LCX obtuse marginal branches */}
              <path d="M 380,255 Q 405,275 420,295" fill="none" stroke="#FB923C" strokeWidth="2.5" strokeLinecap="round" />
            </g>

            {/* LAD: Left Anterior Descending Artery */}
            <g
              role="button"
              tabIndex={0}
              aria-label="Left Anterior Descending Artery"
              onClick={() => handleSelect('lad')}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelect('lad')}
              className="cursor-pointer transition-transform duration-200 hover:scale-[1.02] focus:outline-none"
            >
              <path
                d="M 320,225 Q 315,280 322,345 T 315,465"
                fill="none"
                stroke={activeId === 'lad' ? '#38BDF8' : '#EF4444'}
                strokeWidth={activeId === 'lad' ? '7' : '5'}
                strokeLinecap="round"
                filter={activeId === 'lad' ? 'url(#selectionGlow)' : undefined}
              />
              {/* LAD diagonal & septal branches */}
              <path d="M 318,275 Q 345,300 365,330" fill="none" stroke="#EF4444" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M 321,325 Q 350,355 375,385" fill="none" stroke="#EF4444" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M 319,380 Q 295,400 280,418" fill="none" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" />
            </g>

            {/* ANATOMICAL CALLOUT LABELS & LEADER LINES */}
            {STRUCTURE_TARGETS.map((t) => {
              const isSelected = activeId === t.id;
              return (
                <g key={t.id} className="transition-opacity duration-200">
                  {/* Leader line from label to anatomical anchor */}
                  <line
                    x1={t.labelX}
                    y1={t.labelY}
                    x2={t.anchorX}
                    y2={t.anchorY}
                    stroke={isSelected ? '#38BDF8' : 'rgba(255,255,255,0.25)'}
                    strokeWidth={isSelected ? '2' : '1'}
                    strokeDasharray={isSelected ? undefined : '3,3'}
                  />
                  {/* Anchor Point Circle */}
                  <circle
                    cx={t.anchorX}
                    cy={t.anchorY}
                    r={isSelected ? '5' : '3.5'}
                    fill={isSelected ? '#38BDF8' : '#ffffff'}
                    stroke="#020617"
                    strokeWidth="1.5"
                  />
                  {/* Interactive Label Badge */}
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label={`Select ${t.name}`}
                    onClick={() => handleSelect(t.id)}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelect(t.id)}
                    className="cursor-pointer focus:outline-none"
                    transform={`translate(${t.labelX}, ${t.labelY})`}
                  >
                    <rect
                      x="-44"
                      y="-14"
                      width="88"
                      height="28"
                      rx="8"
                      fill={isSelected ? '#0284C7' : '#0F172A'}
                      stroke={isSelected ? '#38BDF8' : 'rgba(255,255,255,0.2)'}
                      strokeWidth={isSelected ? '2' : '1'}
                      className="shadow-md transition-all hover:fill-sky-900/60"
                    />
                    <text
                      x="0"
                      y="4"
                      textAnchor="middle"
                      fill={isSelected ? '#ffffff' : '#E2E8F0'}
                      fontSize="11"
                      fontWeight={isSelected ? '700' : '500'}
                      fontFamily="system-ui, -apple-system, sans-serif"
                    >
                      {t.shortLabel}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>

          {/* Quick Select Buttons Grid (Touch targets minimum 48px) */}
          <div className="w-full mt-3">
            <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider block mb-2 text-center">
              Tap any structure to inspect
            </span>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {STRUCTURE_TARGETS.map((t) => {
                const isSelected = activeId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleSelect(t.id)}
                    className={`min-h-[48px] min-w-[48px] px-3 py-2 rounded-xl text-xs font-medium transition flex items-center gap-1.5 border shadow-sm ${
                      isSelected
                        ? 'bg-sky-600 text-white border-sky-400 shadow-sky-900/40'
                        : 'bg-white/[0.05] text-slate-300 border-white/[0.08] hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        backgroundColor:
                          t.category === 'coronary'
                            ? '#EF4444'
                            : t.category === 'chamber'
                              ? '#38BDF8'
                              : '#A855F7',
                      }}
                    />
                    {t.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Structure Inspection Panel (5 cols on desktop) */}
        <div className="lg:col-span-5 flex flex-col justify-between h-full bg-slate-900/50 backdrop-blur-2xl rounded-2xl p-5 border border-white/[0.1] shadow-2xl min-h-[440px]">
          {currentStructure ? (
            <div className="space-y-4">
              {/* Header */}
              <div className="flex items-start justify-between border-b border-white/[0.08] pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-full border border-white/20"
                      style={{ backgroundColor: currentStructure.baseColorHex }}
                    />
                    <h3 className="text-base font-semibold text-white tracking-tight">
                      {currentStructure.name}
                    </h3>
                  </div>
                  <p className="text-xs italic text-slate-400 mt-0.5">{currentStructure.latinName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelect(null)}
                  className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl p-2 text-slate-400 hover:text-white hover:bg-white/10 transition"
                  aria-label="Close structure inspector"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Segmented Inspector Tab Selector (Touch targets >= 48px) */}
              <div className="flex items-center rounded-xl bg-white/[0.05] p-1 border border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setInspectorTab('visualArt')}
                  className={`flex-1 min-h-[48px] rounded-lg font-medium text-xs transition flex items-center justify-center gap-1.5 ${
                    inspectorTab === 'visualArt'
                      ? 'bg-white/20 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Sparkles className="h-4 w-4 text-amber-300" />
                  Visual Art & SDM
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorTab('clinical')}
                  className={`flex-1 min-h-[48px] rounded-lg font-medium text-xs transition flex items-center justify-center gap-1.5 ${
                    inspectorTab === 'clinical'
                      ? 'bg-white/20 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Activity className="h-4 w-4 text-sky-400" />
                  Clinical Specs
                </button>
              </div>

              {/* Tab 1: Visual Art & Graphic Medicine Metaphor */}
              {inspectorTab === 'visualArt' ? (
                <div className="space-y-3">
                  {currentStructure.visualMetaphor ? (
                    <>
                      <div className="rounded-xl bg-gradient-to-br from-sky-500/10 via-white/[0.04] to-indigo-500/10 p-3.5 border border-sky-400/25">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-300 block">
                          Graphic Medicine Concept
                        </span>
                        <h4 className="font-semibold text-white text-sm mt-0.5">
                          {currentStructure.visualMetaphor.metaphorTitle}
                        </h4>
                        <p className="text-slate-300 text-xs leading-relaxed mt-1.5">
                          {currentStructure.visualMetaphor.everydayAnalogy}
                        </p>
                      </div>

                      <div className="rounded-xl bg-white/[0.03] p-3 border border-white/[0.06]">
                        <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400 block">
                          How It Connects to What You Feel
                        </span>
                        <p className="text-slate-200 text-xs mt-1 leading-relaxed">
                          {currentStructure.visualMetaphor.patientFeelingExplanation}
                        </p>
                      </div>

                      <div className="rounded-xl bg-amber-500/10 p-3 border border-amber-400/25">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                          🤝 Doctor & Patient Observation
                        </span>
                        <p className="text-amber-100 text-xs mt-1 leading-relaxed">
                          {currentStructure.visualMetaphor.sharedDecisionPrompt}
                        </p>
                      </div>

                      <div className="rounded-xl bg-white/[0.03] p-2.5 border border-white/[0.06]">
                        <span className="text-[10px] font-medium text-slate-400 block">Question to Ask Today:</span>
                        <p className="text-sky-200 text-xs mt-0.5 italic">
                          &quot;{currentStructure.visualMetaphor.doctorPatientQuestion}&quot;
                        </p>
                      </div>
                    </>
                  ) : (
                    <p className="text-slate-400 text-xs">
                      Select an anatomical structure to view its Graphic Medicine metaphor.
                    </p>
                  )}
                </div>
              ) : (
                /* Tab 2: Clinical Specs & Hemodynamics */
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl bg-white/[0.03] p-3 border border-white/[0.06]">
                      <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                        Normal Pressure
                      </span>
                      <p className="font-mono text-xs font-semibold text-sky-300 mt-1">
                        {currentStructure.normalPressureMmHg}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/[0.03] p-3 border border-white/[0.06]">
                      <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                        O₂ Saturation
                      </span>
                      <p
                        className={`font-mono text-xs font-semibold mt-1 ${
                          currentStructure.oxygenationStatus === 'oxygenated'
                            ? 'text-rose-400'
                            : 'text-sky-400'
                        }`}
                      >
                        {currentStructure.oxygenSaturation} ({currentStructure.oxygenationStatus})
                      </p>
                    </div>
                  </div>

                  {currentStructure.connectedValves.length > 0 && (
                    <div className="rounded-xl bg-white/[0.03] p-3 border border-white/[0.06]">
                      <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400 block mb-1">
                        Connected Valves & Inflow
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {currentStructure.connectedValves.map((v) => (
                          <span
                            key={v}
                            className="rounded-full bg-white/[0.08] px-2.5 py-0.5 text-[11px] font-normal text-slate-200"
                          >
                            {v}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="rounded-xl bg-white/[0.03] p-3 border border-white/[0.06]">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400 block mb-1">
                      Clinical Overview
                    </span>
                    <p className="text-slate-300 text-xs font-normal leading-relaxed">
                      {currentStructure.clinicalNotes}
                    </p>
                  </div>

                  <div className="rounded-xl bg-rose-500/[0.08] p-3 border border-rose-500/20">
                    <div className="flex items-center gap-1.5 text-rose-300 font-medium text-xs mb-1">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      CardioVision Screening Relevance
                    </div>
                    <p className="text-rose-200 text-xs font-normal leading-relaxed">
                      {currentStructure.pathophysiologyNotes}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Empty State */
            <div className="flex flex-col items-center justify-center text-center p-8 space-y-3 my-auto">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.05] border border-white/[0.08] text-sky-400">
                <Heart className="h-7 w-7 animate-pulse text-rose-400" />
              </div>
              <h4 className="text-sm font-semibold text-white">Structure Inspector Ready</h4>
              <p className="text-xs text-slate-400 leading-relaxed max-w-xs">
                Select any chamber (RA, RV, LA, LV) or coronary vessel (LAD, LCX, RCA, Aorta) in the diagram or buttons to inspect hemodynamics, clinical notes, and Graphic Medicine metaphors.
              </p>
              <div className="pt-2 flex items-center gap-1.5 text-[11px] text-sky-300">
                <Info className="h-3.5 w-3.5" />
                <span>All 4 chambers & 3 coronary vessels interactive</span>
              </div>
            </div>
          )}

          {/* Footer note */}
          <div className="border-t border-white/[0.08] pt-3 mt-4 flex items-center justify-between text-[11px] text-slate-400">
            <span>MediKiosk CardioVision 2D Engine</span>
            <span className="text-slate-400">Accessible Fallback Mode</span>
          </div>
        </div>
      </div>
    </div>
  );
};
