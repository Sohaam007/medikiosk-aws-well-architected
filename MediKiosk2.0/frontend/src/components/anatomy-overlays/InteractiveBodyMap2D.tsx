import React, { useState, useId } from 'react';
import {
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Layers,
  Eye,
} from 'lucide-react';
import {
  ANTERIOR_MALE_SILHOUETTE,
  POSTERIOR_MALE_SILHOUETTE,
  ANTERIOR_FEMALE_SILHOUETTE,
  POSTERIOR_FEMALE_SILHOUETTE,
  ANTERIOR_SKELETON_PATHS,
  POSTERIOR_SKELETON_PATHS,
  ANTERIOR_SURFACE_CONTOURS,
  FEMALE_SURFACE_CONTOURS,
  DEFAULT_ORGAN_COLORS,
  ANTERIOR_ORGANS,
  POSTERIOR_ORGANS,
  BODY_MAP_ZONES,
} from './bodyMap2DData';
import type {
  OrganViewSide,
  OrganSeverityLevel,
  Organ2DMetadata,
  BodyZoneId,
  BodyZoneDefinition,
} from './bodyMap2DData';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';
import { ModernTooltip } from '../common';

export interface OrganSeverityMap {
  [organId: string]: {
    severity: OrganSeverityLevel;
    badgeText?: string;
    valueSummary?: string;
  };
}

interface CompactOrganLabelOverride {
  labelEn: string;
  labelHi: string;
  endX: number;
  endY?: number;
}

const COMPACT_ORGAN_OVERRIDES: Record<string, CompactOrganLabelOverride> = {
  brain: { labelEn: 'Brain', labelHi: 'मस्तिष्क', endX: 292, endY: 56 },
  eyes: { labelEn: 'Eyes', labelHi: 'आँखें', endX: 148, endY: 62 },
  thyroid: { labelEn: 'Thyroid', labelHi: 'थायराइड', endX: 148, endY: 108 },
  lungs: { labelEn: 'Lungs', labelHi: 'फेफड़े', endX: 318, endY: 152 },
  heart: { labelEn: 'Heart', labelHi: 'हृदय', endX: 318, endY: 208 },
  liver: { labelEn: 'Liver', labelHi: 'लिवर', endX: 122, endY: 246 },
  stomach: { labelEn: 'Stomach', labelHi: 'आमाशय', endX: 320, endY: 268 },
  kidneys: { labelEn: 'Kidneys', labelHi: 'किडनी', endX: 115, endY: 304 },
  small_intestine: { labelEn: 'Intestines', labelHi: 'आंतें', endX: 326, endY: 338 },
  ovaries: { labelEn: 'Ovaries', labelHi: 'अंडाशय', endX: 112, endY: 382 },
  uterus: { labelEn: 'Uterus', labelHi: 'गर्भाशय', endX: 328, endY: 388 },
  bladder: { labelEn: 'Bladder', labelHi: 'मूत्राशय', endX: 110, endY: 426 },
  spine: { labelEn: 'Spine', labelHi: 'रीढ़', endX: 320, endY: 248 },
  knees: { labelEn: 'Knees', labelHi: 'घुटने', endX: 292, endY: 610 },
};

export interface InteractiveBodyMap2DProps {
  selectedOrganIds?: string[];
  onSelectOrgan?: (organId: string) => void;
  severityMap?: OrganSeverityMap;
  patientLanguage?: 'en' | 'hi';
  showLeaderLines?: boolean;
  className?: string;
  gender?: 'male' | 'female';
  onGenderChange?: (gender: 'male' | 'female') => void;
  viewSide?: OrganViewSide;
  onViewSideChange?: (side: OrganViewSide) => void;
  activeZoneId?: BodyZoneId | null;
  onSelectZone?: (zone: BodyZoneDefinition) => void;
  showZoneChips?: boolean;
  compact?: boolean;
  studioCompact?: boolean;
  zoomLevel?: number;
  onZoomChange?: (zoom: number) => void;
}

export const InteractiveBodyMap2D: React.FC<InteractiveBodyMap2DProps> = ({
  selectedOrganIds = [],
  onSelectOrgan,
  severityMap = {},
  patientLanguage = 'en',
  showLeaderLines = true,
  className = '',
  gender: propGender = 'male',
  onGenderChange,
  viewSide: propViewSide,
  onViewSideChange,
  activeZoneId: propZoneId = null,
  onSelectZone,
  showZoneChips = true,
  compact = false,
  studioCompact = false,
  zoomLevel: propZoomLevel,
  onZoomChange,
}) => {
  const [internalGender, setInternalGender] = useState<'male' | 'female'>(propGender);
  const activeGender = onGenderChange ? propGender : internalGender;

  const [internalViewSide, setInternalViewSide] = useState<OrganViewSide>('front');
  const activeViewSide = propViewSide ?? internalViewSide;

  const [internalZoneId, setInternalZoneId] = useState<BodyZoneId | null>(propZoneId);
  const activeZone = propZoneId ?? internalZoneId;

  const [hoveredOrganId, setHoveredOrganId] = useState<string | null>(null);
  const [internalZoomLevel, setInternalZoomLevel] = useState<number>(1.0);
  const zoomLevel = propZoomLevel ?? internalZoomLevel;
  const setZoomLevel = (updater: number | ((z: number) => number)) => {
    const next = typeof updater === 'function' ? updater(zoomLevel) : updater;
    setInternalZoomLevel(next);
    if (onZoomChange) {
      onZoomChange(next);
    }
  };
  const prefersReducedMotion = usePrefersReducedMotion();
  const filterIdPrefix = useId().replace(/:/g, '');

  // Detect embedded dark/mini compact card (e.g. ClinicianQueueView / ClinicianOverviewTab)
  const isEmbeddedCompact = compact || className.includes('bg-transparent');

  const handleGenderToggle = (newGender: 'male' | 'female') => {
    setInternalGender(newGender);
    if (onGenderChange) {
      onGenderChange(newGender);
    }
  };

  const handleViewSideToggle = (side: OrganViewSide) => {
    setInternalViewSide(side);
    if (onViewSideChange) {
      onViewSideChange(side);
    }
  };

  const handleZoneClick = (zone: BodyZoneDefinition) => {
    setInternalZoneId(zone.id);
    handleViewSideToggle(zone.viewSide);
    if (onSelectZone) {
      onSelectZone(zone);
    } else if (onSelectOrgan) {
      onSelectOrgan(zone.primaryOrganId);
    }
  };

  // Filter organs: Female view includes uterus and ovaries; Male view omits them
  const baseOrgans = activeViewSide === 'front' ? ANTERIOR_ORGANS : POSTERIOR_ORGANS;
  const activeOrgans: Organ2DMetadata[] = baseOrgans.filter((organ) => {
    if (activeGender === 'male') {
      return organ.id !== 'uterus' && organ.id !== 'ovaries';
    }
    return true;
  });
  const isAnySelected = selectedOrganIds.length > 0;

  const handleOrganClick = (organ: Organ2DMetadata) => {
    setInternalZoneId(organ.zoneId);
    if (onSelectOrgan) {
      onSelectOrgan(organ.id);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent, organ: Organ2DMetadata) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleOrganClick(organ);
    }
  };

  const getSeverity = (organId: string): OrganSeverityLevel => {
    return severityMap[organId]?.severity || 'normal';
  };

  const activeZoneDef = BODY_MAP_ZONES.find((z) => z.id === activeZone);

  const getOrganVisualStyles = (organ: Organ2DMetadata) => {
    const isSelected = selectedOrganIds.includes(organ.id);
    const isHovered = hoveredOrganId === organ.id;
    const isInActiveZone = activeZoneDef?.organIds.includes(organ.id) ?? false;
    const severity = getSeverity(organ.id);

    let opacity = isAnySelected && !isSelected ? (isInActiveZone ? 0.78 : 0.36) : 0.96;
    if (isHovered && !isSelected) opacity = 1.0;

    const defaultColor = DEFAULT_ORGAN_COLORS[organ.id] || {
      fill: 'rgba(15, 23, 42, 0.16)',
      stroke: '#334155',
      glow: '#0284C7',
    };

    let fillColor = defaultColor.fill;
    let strokeColor = defaultColor.stroke;
    let strokeWidth = 1.7;
    let filter = 'none';

    if (severity === 'critical') {
      fillColor = 'rgba(220, 38, 38, 0.78)';
      strokeColor = '#7F1D1D';
      strokeWidth = isSelected ? 3.4 : 2.6;
      filter = `url(#${filterIdPrefix}-glow-critical)`;
    } else if (severity === 'out_of_range') {
      fillColor = 'rgba(234, 88, 12, 0.72)';
      strokeColor = '#7C2D12';
      strokeWidth = isSelected ? 3.2 : 2.3;
      filter = `url(#${filterIdPrefix}-glow-warning)`;
    } else if (severity === 'borderline') {
      fillColor = 'rgba(217, 119, 6, 0.65)';
      strokeColor = '#78350F';
      strokeWidth = isSelected ? 3.2 : 2.2;
      filter = `url(#${filterIdPrefix}-glow-borderline)`;
    } else if (isSelected) {
      fillColor = activeGender === 'female' && (organ.id === 'uterus' || organ.id === 'ovaries')
        ? 'rgba(190, 24, 93, 0.72)'
        : 'rgba(2, 132, 199, 0.72)';
      strokeColor = '#0A0D14';
      strokeWidth = 3.2;
      filter = `url(#${filterIdPrefix}-glow-select)`;
    } else if (isHovered) {
      fillColor = defaultColor.stroke;
      strokeColor = '#0A0D14';
      strokeWidth = 2.6;
      filter = `url(#${filterIdPrefix}-glow-hover)`;
    }

    return { fillColor, strokeColor, strokeWidth, opacity, filter };
  };

  return (
    <div
      className={
        studioCompact && !isEmbeddedCompact
          ? `relative w-full h-full flex-1 min-h-0 flex flex-col bg-[#FAFBFD] text-[#0A0D14] select-none overflow-hidden ${className}`
          : `relative w-full bg-white rounded-3xl border-2 border-slate-200 shadow-sm p-3.5 sm:p-5 text-[#0A0D14] select-none overflow-hidden ${className}`
      }
      role="region"
      aria-label="Interactive 2D Anatomical Body Map"
    >
      {/* SVG Filters for subtle crisp clinical elevation */}
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <filter id={`${filterIdPrefix}-glow-select`} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="1" stdDeviation="2.5" floodColor="#0284C7" floodOpacity="0.45" />
          </filter>
          <filter id={`${filterIdPrefix}-glow-critical`} x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="1" stdDeviation="3.5" floodColor="#DC2626" floodOpacity="0.55" />
          </filter>
          <filter id={`${filterIdPrefix}-glow-warning`} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="1" stdDeviation="2.5" floodColor="#EA580C" floodOpacity="0.45" />
          </filter>
          <filter id={`${filterIdPrefix}-glow-borderline`} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor="#D97706" floodOpacity="0.4" />
          </filter>
          <filter id={`${filterIdPrefix}-glow-hover`} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor="#0F172A" floodOpacity="0.3" />
          </filter>
        </defs>
      </svg>

      {/* Top Toolbar: Gender, Orientation & Zoom (hidden in studioCompact since BodyMapContainer renders unified bar) */}
      {!studioCompact && (!isEmbeddedCompact ? (
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 pb-3 mb-3">
          {/* Male / Female Toggle */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl border border-slate-200">
            <button
              type="button"
              onClick={() => handleGenderToggle('male')}
              aria-pressed={activeGender === 'male'}
              className={`min-h-[48px] px-3.5 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer ${
                activeGender === 'male'
                  ? 'bg-[#0A0D14] text-white shadow-sm'
                  : 'text-slate-700 hover:text-[#0A0D14] hover:bg-white'
              }`}
            >
              <span aria-hidden="true">♂</span>
              <span>{patientLanguage === 'hi' ? 'पुरुष (Male)' : 'Male / पुरुष'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleGenderToggle('female')}
              aria-pressed={activeGender === 'female'}
              className={`min-h-[48px] px-3.5 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer ${
                activeGender === 'female'
                  ? 'bg-[#0A0D14] text-white shadow-sm'
                  : 'text-slate-700 hover:text-[#0A0D14] hover:bg-white'
              }`}
            >
              <span aria-hidden="true">♀</span>
              <span>{patientLanguage === 'hi' ? 'महिला (Female)' : 'Female / महिला'}</span>
            </button>
          </div>

          {/* Front / Back View Orientation Toggle */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl border border-slate-200">
            <button
              type="button"
              onClick={() => handleViewSideToggle('front')}
              aria-pressed={activeViewSide === 'front'}
              className={`min-h-[48px] px-3.5 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer ${
                activeViewSide === 'front'
                  ? 'bg-[#0A0D14] text-white shadow-sm'
                  : 'text-slate-700 hover:text-[#0A0D14] hover:bg-white'
              }`}
            >
              <Eye className="w-4 h-4" />
              <span>{patientLanguage === 'hi' ? 'सामने (Front)' : 'Front / सामने'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleViewSideToggle('back')}
              aria-pressed={activeViewSide === 'back'}
              className={`min-h-[48px] px-3.5 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer ${
                activeViewSide === 'back'
                  ? 'bg-[#0A0D14] text-white shadow-sm'
                  : 'text-slate-700 hover:text-[#0A0D14] hover:bg-white'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>{patientLanguage === 'hi' ? 'पीछे (Back)' : 'Back / पीछे'}</span>
            </button>
          </div>

          {/* Zoom & Reset Controls */}
          <div className="flex items-center gap-1.5">
            <ModernTooltip content="Zoom In Diagram" shortcut="+" badge="View" placement="bottom">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(1.35, Number((z + 0.15).toFixed(2))))}
                className="min-h-[48px] min-w-[48px] p-2.5 rounded-xl bg-white hover:bg-slate-100 text-[#0A0D14] flex items-center justify-center transition border border-slate-300 cursor-pointer"
                aria-label="Zoom In Diagram"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </ModernTooltip>

            <ModernTooltip content="Zoom Out Diagram" shortcut="-" badge="View" placement="bottom">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
                className="min-h-[48px] min-w-[48px] p-2.5 rounded-xl bg-white hover:bg-slate-100 text-[#0A0D14] flex items-center justify-center transition border border-slate-300 cursor-pointer"
                aria-label="Zoom Out Diagram"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
            </ModernTooltip>

            <ModernTooltip content="Reset Zoom to Default" badge="View" placement="bottom">
              <button
                type="button"
                onClick={() => setZoomLevel(1.0)}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-[#0A0D14] text-xs font-bold flex items-center gap-1.5 transition border border-slate-300 cursor-pointer"
                aria-label="Reset Zoom"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </ModernTooltip>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-1 mb-2">
          <button
            type="button"
            onClick={() => handleGenderToggle(activeGender === 'male' ? 'female' : 'male')}
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white text-[#0A0D14] border border-slate-300 text-[10px] font-bold cursor-pointer"
          >
            {activeGender === 'male' ? '♂ Male' : '♀ Female'}
          </button>
          <button
            type="button"
            onClick={() => handleViewSideToggle(activeViewSide === 'front' ? 'back' : 'front')}
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white text-[#0A0D14] border border-slate-300 text-[10px] font-bold cursor-pointer"
          >
            {activeViewSide === 'front' ? 'Front' : 'Back'}
          </button>
        </div>
      ))}

      {/* Body-Zone Quick Chips */}
      {showZoneChips && !isEmbeddedCompact && !studioCompact && (
        <div className="mb-3 space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
            {patientLanguage === 'hi'
              ? 'शरीर का हिस्सा चुनें (या नीचे अंग पर टैप करें):'
              : 'Quick Body Zones (or tap directly on the body below):'}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {BODY_MAP_ZONES.map((zone) => {
              const isZoneActive = activeZone === zone.id;
              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => handleZoneClick(zone)}
                  aria-pressed={isZoneActive}
                  className={`min-h-[48px] px-3 py-2 rounded-xl text-xs font-bold transition border cursor-pointer ${
                    isZoneActive
                      ? 'bg-[#0A0D14] text-white border-[#0A0D14] shadow-sm'
                      : 'bg-slate-50 hover:bg-slate-100 text-[#0A0D14] border-slate-300'
                  }`}
                >
                  {patientLanguage === 'hi' ? zone.labelHi : zone.labelEn}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Crisp White Clinical Anatomical Plate */}
      <div
        className={`relative flex ${
          studioCompact && !isEmbeddedCompact
            ? 'flex-1 min-h-0 flex-col bg-[#FAFBFD] overflow-hidden'
            : isEmbeddedCompact
            ? 'justify-center items-center min-h-[240px] p-1 overflow-hidden rounded-2xl border border-slate-200 bg-[#FAFBFD]'
            : 'justify-center items-center min-h-[520px] p-2 sm:p-4 overflow-hidden rounded-2xl border border-slate-200 bg-[#FAFBFD]'
        }`}
        style={
          !isEmbeddedCompact
            ? {
                backgroundImage:
                  'radial-gradient(#CBD5E1 0.85px, transparent 0.85px)',
                backgroundSize: '20px 20px',
              }
            : undefined
        }
      >
        {/* Top Plate Orientation Watermark */}
        {!isEmbeddedCompact && (
          <div
            className={
              studioCompact
                ? 'absolute top-1.5 left-2 right-2 flex items-center justify-between pointer-events-none z-10'
                : 'absolute top-2 left-2.5 right-2.5 flex items-center justify-between pointer-events-none z-10'
            }
          >
            <span
              className={`rounded-lg bg-sky-50/95 border border-sky-200 font-extrabold uppercase tracking-wider text-sky-900 shadow-2xs ${
                studioCompact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-0.5 text-[10px]'
              }`}
            >
              {activeViewSide === 'front' ? 'Anterior · Front' : 'Posterior · Back'}
            </span>
            <span
              className={`rounded-lg bg-white/95 border border-slate-200 font-extrabold uppercase tracking-wider text-slate-700 shadow-2xs ${
                studioCompact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-0.5 text-[10px]'
              }`}
            >
              {activeGender === 'female' ? 'Female Anatomy' : 'Male Anatomy'}
            </span>
          </div>
        )}

        <div
          className={
            studioCompact && !isEmbeddedCompact
              ? `flex-1 min-h-0 w-full flex items-center justify-center p-0.5 ${
                  zoomLevel > 1 ? 'overflow-auto' : 'overflow-hidden'
                }`
              : 'w-full flex items-center justify-center'
          }
        >
          <div
            className={`transition-transform duration-300 ease-out ${
              studioCompact && !isEmbeddedCompact
                ? 'w-full h-full min-h-0 flex items-center justify-center'
                : ''
            }`}
            style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'center center' }}
          >
            <svg
              viewBox={studioCompact && !isEmbeddedCompact ? '38 12 364 808' : '0 0 440 840'}
              preserveAspectRatio="xMidYMid meet"
              className={`${
                isEmbeddedCompact
                  ? 'w-full max-w-[200px] h-auto'
                  : studioCompact
                  ? 'h-full max-h-full w-auto max-w-full mx-auto'
                  : 'w-[290px] sm:w-[340px] md:w-[390px] h-auto'
              } select-none`}
            role="img"
            aria-label={`Human Full-Body Clinical Anatomy (${activeGender === 'female' ? 'Female' : 'Male'}) - ${
              activeViewSide === 'front' ? 'Anterior Front' : 'Posterior Back'
            } View`}
          >
            {/* Outer Clinical Silhouette */}
            <path
              d={
                activeGender === 'female'
                  ? activeViewSide === 'front'
                    ? ANTERIOR_FEMALE_SILHOUETTE
                    : POSTERIOR_FEMALE_SILHOUETTE
                  : activeViewSide === 'front'
                  ? ANTERIOR_MALE_SILHOUETTE
                  : POSTERIOR_MALE_SILHOUETTE
              }
              fill={activeGender === 'female' ? '#FBF5F8' : '#F1F5F9'}
              stroke="#0F172A"
              strokeWidth="2.2"
              strokeLinejoin="round"
              className="transition-all duration-200"
            />
            {/* Inner Anatomical Depth Contour */}
            <path
              d={
                activeGender === 'female'
                  ? activeViewSide === 'front'
                    ? ANTERIOR_FEMALE_SILHOUETTE
                    : POSTERIOR_FEMALE_SILHOUETTE
                  : activeViewSide === 'front'
                  ? ANTERIOR_MALE_SILHOUETTE
                  : POSTERIOR_MALE_SILHOUETTE
              }
              fill="#FFFFFF"
              fillOpacity="0.65"
              stroke={activeGender === 'female' ? '#BE185D' : '#334155'}
              strokeWidth="0.9"
              strokeOpacity="0.28"
              transform="translate(4.4, 8.4) scale(0.98)"
            />

            {/* Anatomical Skeletal & Surface Landmarks */}
            <g pointerEvents="none">
              {(activeViewSide === 'front' ? ANTERIOR_SKELETON_PATHS : POSTERIOR_SKELETON_PATHS).map(
                (bone, idx) => (
                  <path
                    key={`bone-${idx}`}
                    d={bone.path}
                    stroke={bone.stroke}
                    strokeWidth={bone.width}
                    opacity={bone.opacity}
                    fill="none"
                    strokeLinecap="round"
                  />
                )
              )}
              {activeViewSide === 'front' &&
                (activeGender === 'female' ? FEMALE_SURFACE_CONTOURS : ANTERIOR_SURFACE_CONTOURS).map(
                  (contour, cIdx) => (
                    <path
                      key={`contour-${cIdx}`}
                      d={contour.path}
                      stroke={contour.stroke}
                      strokeWidth={contour.width}
                      opacity={contour.opacity}
                      fill="none"
                      strokeLinecap="round"
                      strokeDasharray={contour.strokeDasharray}
                    />
                  )
                )}
            </g>

            {/* Interactive Organ Vector Targets */}
            {activeOrgans.map((organ) => {
              const { fillColor, strokeColor, strokeWidth, opacity, filter } =
                getOrganVisualStyles(organ);
              const isSelected = selectedOrganIds.includes(organ.id);
              const isBreathing = organ.id === 'lungs' && !prefersReducedMotion;
              const severity = getSeverity(organ.id);

              return (
                <g
                  key={organ.id}
                  id={`organ-${organ.id}`}
                  className="cursor-pointer transition-all duration-200 outline-none focus-visible:outline-none"
                  tabIndex={0}
                  role="button"
                  aria-pressed={isSelected}
                  aria-label={`${patientLanguage === 'hi' ? organ.nameHi : organ.nameEn} - Status: ${severity}`}
                  aria-describedby={`desc-${organ.id}`}
                  onClick={() => handleOrganClick(organ)}
                  onKeyDown={(e) => handleKeyDown(e, organ)}
                  onMouseEnter={() => setHoveredOrganId(organ.id)}
                  onMouseLeave={() => setHoveredOrganId(null)}
                >
                  {/* Generous transparent touch hit area */}
                  <path
                    d={organ.svgPath}
                    fill="transparent"
                    stroke="transparent"
                    strokeWidth={16}
                  />

                  <path
                    d={organ.svgPath}
                    fill={fillColor}
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    opacity={opacity}
                    filter={filter}
                    className={`transition-all duration-200 ${
                      isBreathing ? 'animate-pulse' : ''
                    }`}
                  />

                  {organ.subPaths?.map((sub, sIdx) => (
                    <path
                      key={sIdx}
                      d={sub.path}
                      stroke={sub.stroke || strokeColor}
                      strokeWidth={sub.width || 1}
                      opacity={sub.opacity ?? opacity}
                      fill={sub.fill || 'none'}
                      strokeLinecap="round"
                      pointerEvents="none"
                    />
                  ))}

                  {/* Selected Target Crosshair Ring */}
                  {isSelected && (
                    <circle
                      cx={organ.center.x}
                      cy={organ.center.y}
                      r={16}
                      fill="none"
                      stroke="#0A0D14"
                      strokeWidth="1.6"
                      strokeDasharray="3 2.5"
                      pointerEvents="none"
                    />
                  )}

                  <desc id={`desc-${organ.id}`}>{organ.ariaDescription}</desc>

                  {/* Non-Color Severity Badges */}
                  {severity === 'critical' && (
                    <g transform={`translate(${organ.center.x - 7}, ${organ.center.y - 7})`} pointerEvents="none">
                      <circle cx="7" cy="7" r="8.5" fill="#991B1B" stroke="#FFFFFF" strokeWidth="1.5" />
                      <text x="7" y="10.5" fill="#FFFFFF" fontSize="10" fontWeight="900" textAnchor="middle">
                        !
                      </text>
                    </g>
                  )}
                  {severity === 'out_of_range' && (
                    <g transform={`translate(${organ.center.x - 7}, ${organ.center.y - 7})`} pointerEvents="none">
                      <polygon points="7,0 14,13 0,13" fill="#C2410C" stroke="#FFFFFF" strokeWidth="1.2" />
                      <text x="7" y="11" fill="#FFFFFF" fontSize="8" fontWeight="bold" textAnchor="middle">
                        ▲
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Crisp Leader Lines & High-Contrast Obsidian Labels */}
            {showLeaderLines &&
              !isEmbeddedCompact &&
              activeOrgans.map((organ) => {
                const isSelected = selectedOrganIds.includes(organ.id);
                const isHovered = hoveredOrganId === organ.id;
                const shouldHighlight = isSelected || isHovered;
                const severity = getSeverity(organ.id);
                const compactOverride = studioCompact
                  ? COMPACT_ORGAN_OVERRIDES[organ.id]
                  : undefined;
                const endX = compactOverride ? compactOverride.endX : organ.leaderLine.end.x;
                const endY = compactOverride?.endY ?? organ.leaderLine.end.y;
                const labelText = compactOverride
                  ? patientLanguage === 'hi'
                    ? compactOverride.labelHi
                    : compactOverride.labelEn
                  : patientLanguage === 'hi'
                  ? organ.nameHi
                  : organ.nameEn;

                return (
                  <g
                    key={`label-${organ.id}`}
                    opacity={isAnySelected && !isSelected && !isHovered ? 0.45 : 1.0}
                    className="pointer-events-none transition-opacity duration-200"
                  >
                    <line
                      x1={organ.leaderLine.start.x}
                      y1={organ.leaderLine.start.y}
                      x2={endX}
                      y2={endY}
                      stroke={shouldHighlight ? '#0A0D14' : '#64748B'}
                      strokeWidth={shouldHighlight ? 1.8 : 0.9}
                      strokeDasharray={shouldHighlight ? 'none' : '2.5 2.5'}
                    />
                    <circle
                      cx={organ.leaderLine.start.x}
                      cy={organ.leaderLine.start.y}
                      r={shouldHighlight ? 3.2 : 2}
                      fill={shouldHighlight ? '#0284C7' : '#475569'}
                      stroke="#FFFFFF"
                      strokeWidth="1"
                    />
                    <text
                      x={endX + (organ.leaderLine.labelAnchor === 'start' ? 5 : -5)}
                      y={endY + 3.5}
                      textAnchor={organ.leaderLine.labelAnchor}
                      fill={
                        severity === 'critical'
                          ? '#991B1B'
                          : shouldHighlight
                          ? '#0A0D14'
                          : '#1E293B'
                      }
                      stroke="#FFFFFF"
                      strokeWidth="3.5"
                      paintOrder="stroke"
                      fontSize={studioCompact ? '11.2' : '10.5'}
                      fontWeight={shouldHighlight ? '800' : '600'}
                      className="font-sans"
                    >
                      {labelText}
                    </text>
                  </g>
                );
              })}
          </svg>
          </div>
        </div>
      </div>

      {/* Accessible Clinical Severity Legend (hidden in studioCompact; BodyMapContainer shows docked bar) */}
      {!isEmbeddedCompact && !studioCompact && (
        <div className="mt-3 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-bold text-[#0A0D14]">Clinical Status:</span>
            <div className="flex items-center gap-1.5 text-slate-700 font-medium">
              <span className="w-3 h-3 rounded-full bg-slate-200 border border-slate-500 inline-block" />
              <span>Normal / सामान्य</span>
            </div>
            <div className="flex items-center gap-1.5 text-amber-800 font-semibold">
              <span className="w-3 h-3 rounded-full bg-amber-500 border border-amber-800 inline-block" />
              <span>Borderline / सीमांत</span>
            </div>
            <div className="flex items-center gap-1.5 text-orange-800 font-semibold">
              <span className="w-3.5 h-3.5 bg-orange-600 border border-orange-900 inline-flex items-center justify-center text-[8px] font-bold text-white rounded-xs">
                ▲
              </span>
              <span>Out of Range / विचलन</span>
            </div>
            <div className="flex items-center gap-1.5 text-red-800 font-bold">
              <span className="w-3.5 h-3.5 rounded-full bg-red-600 border border-red-900 inline-flex items-center justify-center text-[9px] text-white">
                !
              </span>
              <span>Critical / गंभीर</span>
            </div>
          </div>

          <div className="text-[11px] text-slate-600 font-medium">
            {patientLanguage === 'hi'
              ? 'लक्षण बताने के लिए किसी भी अंग पर टैप करें'
              : 'Tap any organ or zone chip to highlight and report pain.'}
          </div>
        </div>
      )}
    </div>
  );
};

export default InteractiveBodyMap2D;
