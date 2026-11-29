import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Box,
  MapPin,
  AlertCircle,
  MessageSquarePlus,
  Info,
  Eye,
  Layers,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';
import { InteractiveBodyMap2D } from './anatomy-overlays/InteractiveBodyMap2D';
import type { OrganSeverityMap } from './anatomy-overlays/InteractiveBodyMap2D';
import {
  ANTERIOR_ORGANS,
  POSTERIOR_ORGANS,
  BODY_MAP_ZONES,
  type OrganViewSide,
  type BodyZoneId,
} from './anatomy-overlays/bodyMap2DData';
import { OrganDetailDrawer } from './OrganDetailDrawer';
import { AnatomicalBodyViewer3D } from './anatomy-3d/AnatomicalBodyViewer3D';
import { ModernTooltip } from './common';
import type { OrganFinding, ReportAnalysisResult } from '../client/types.gen';

export type PainSeverityLevel = 'mild' | 'moderate' | 'severe';

export interface QuickSymptomChip {
  id: string;
  labelEn: string;
  labelHi: string;
}

export interface BodyMapContainerProps {
  reportResult?: ReportAnalysisResult | null;
  selectedOrganIds?: string[];
  onSelectOrgan?: (organId: string) => void;
  onRouteSpecialist?: (specialist: string) => void;
  onReportPainToAI?: (organId: string, organName: string, severity?: PainSeverityLevel) => void;
  onUpdateAnalyteValue?: (analyteKey: string, newValue: number) => void;
  patientLanguage?: 'en' | 'hi';
  compact?: boolean;
  hideHeader?: boolean;
  className?: string;
  modelGender?: 'male' | 'female' | string;
  onGenderChange?: (gender: 'male' | 'female') => void;
  quickSymptomChips?: QuickSymptomChip[];
  onQuickSymptomSelect?: (chip: QuickSymptomChip) => void;
}

const FALLBACK_ORGAN_META: Record<
  string,
  { nameEn: string; nameHi: string; system: string; specialist: string; summary: string }
> = {
  brain: {
    nameEn: 'Brain & Cranium',
    nameHi: 'मस्तिष्क (सिर)',
    system: 'Nervous System',
    specialist: 'Neurology',
    summary: 'Central nervous system control center for cognition, vision, and balance.',
  },
  eyes: {
    nameEn: 'Eyes & Vision',
    nameHi: 'आँखें और दृष्टि',
    system: 'Nervous System',
    specialist: 'Ophthalmology',
    summary: 'Visual sensory pathways evaluated for blurring, pain, or pressure.',
  },
  thyroid: {
    nameEn: 'Thyroid & Throat',
    nameHi: 'थायराइड / गला',
    system: 'Endocrine System',
    specialist: 'General Medicine',
    summary: 'Metabolic endocrine gland at the anterior lower neck.',
  },
  heart: {
    nameEn: 'Heart & Chest',
    nameHi: 'हृदय (छाती)',
    system: 'Cardiovascular System',
    specialist: 'Cardiology',
    summary: 'Cardiac pump and coronary vessels evaluated for chest tightness or palpitations.',
  },
  lungs: {
    nameEn: 'Lungs & Airways',
    nameHi: 'फेफड़े (श्वसन)',
    system: 'Respiratory System',
    specialist: 'General Medicine',
    summary: 'Pulmonary airways and oxygen exchange lungs.',
  },
  liver: {
    nameEn: 'Liver (Upper Right)',
    nameHi: 'यकृत / लिवर',
    system: 'Hepatobiliary System',
    specialist: 'General Medicine',
    summary: 'Metabolic organ in the right upper abdomen.',
  },
  stomach: {
    nameEn: 'Stomach (Upper Abdomen)',
    nameHi: 'आमाशय / पेट',
    system: 'Digestive System',
    specialist: 'General Medicine',
    summary: 'Upper gastrointestinal pouch evaluated for acidity, nausea, or epigastric pain.',
  },
  kidneys: {
    nameEn: 'Kidneys (Flank)',
    nameHi: 'गुर्दे / किडनी',
    system: 'Urinary System',
    specialist: 'General Medicine',
    summary: 'Bilateral renal filtration organs along the posterior flanks.',
  },
  small_intestine: {
    nameEn: 'Intestines & Abdomen',
    nameHi: 'आंतें / निचला पेट',
    system: 'Digestive System',
    specialist: 'General Medicine',
    summary: 'Lower abdominal digestive tract evaluated for cramps or discomfort.',
  },
  uterus: {
    nameEn: 'Uterus (Pelvic)',
    nameHi: 'गर्भाशय (यूटेरस)',
    system: 'Reproductive System',
    specialist: 'Gynecology',
    summary: 'Pelvic reproductive organ evaluated for lower pelvic pain or cycle symptoms.',
  },
  ovaries: {
    nameEn: 'Ovaries (Bilateral)',
    nameHi: 'अंडाशय (ओवरीज़)',
    system: 'Reproductive System',
    specialist: 'Gynecology',
    summary: 'Bilateral pelvic reproductive glands.',
  },
  bladder: {
    nameEn: 'Urinary Bladder',
    nameHi: 'मूत्राशय',
    system: 'Urinary System',
    specialist: 'General Medicine',
    summary: 'Pelvic urinary reservoir evaluated for dysuria or urgency.',
  },
  spine: {
    nameEn: 'Spine & Back',
    nameHi: 'रीढ़ की हड्डी (पीठ)',
    system: 'Musculoskeletal System',
    specialist: 'General Medicine',
    summary: 'Cervical, thoracic, and lumbar spinal column along the back.',
  },
  knees: {
    nameEn: 'Knees & Joints',
    nameHi: 'घुटने और जोड़',
    system: 'Musculoskeletal System',
    specialist: 'General Medicine',
    summary: 'Weight-bearing knee joints evaluated for swelling or mobility pain.',
  },
};

export const BodyMapContainer: React.FC<BodyMapContainerProps> = ({
  reportResult = null,
  selectedOrganIds = [],
  onSelectOrgan,
  onRouteSpecialist,
  onReportPainToAI,
  onUpdateAnalyteValue,
  patientLanguage = 'en',
  compact = false,
  hideHeader = false,
  className = '',
  modelGender = 'male',
  onGenderChange,
  quickSymptomChips,
  onQuickSymptomSelect,
}) => {
  const [selectedOrganId, setSelectedOrganId] = useState<string | null>(null);
  const [painSeverity, setPainSeverity] = useState<PainSeverityLevel>('moderate');
  const [reportedBanner, setReportedBanner] = useState<string | null>(null);
  const [showDrawer, setShowDrawer] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
  const [viewSide, setViewSide] = useState<OrganViewSide>('front');
  const [activeZoneId, setActiveZoneId] = useState<BodyZoneId | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1.0);

  // Build severity map from reportResult + active patient pain selection
  const severityMap: OrganSeverityMap = {};
  if (reportResult) {
    for (const finding of reportResult.organ_findings) {
      severityMap[finding.organ_id] = {
        severity: finding.severity,
        badgeText: finding.severity.toUpperCase(),
        valueSummary: `${finding.associated_analytes.length} values`,
      };
    }
  }

  const effectiveSelectedId =
    selectedOrganId || (selectedOrganIds.length > 0 ? selectedOrganIds[selectedOrganIds.length - 1] : null);

  if (effectiveSelectedId && !severityMap[effectiveSelectedId]) {
    severityMap[effectiveSelectedId] = {
      severity:
        painSeverity === 'severe'
          ? 'critical'
          : painSeverity === 'moderate'
          ? 'out_of_range'
          : 'borderline',
      badgeText: painSeverity.toUpperCase(),
    };
  }

  const handleOrganSelect = (organId: string) => {
    setSelectedOrganId(organId);
    setReportedBanner(null);
    if (onSelectOrgan) {
      onSelectOrgan(organId);
    }
  };

  const allOrganMeta = [...ANTERIOR_ORGANS, ...POSTERIOR_ORGANS];
  const matchedOrganMeta = effectiveSelectedId
    ? allOrganMeta.find((o) => o.id === effectiveSelectedId)
    : undefined;
  const fallbackMeta = effectiveSelectedId ? FALLBACK_ORGAN_META[effectiveSelectedId] : undefined;

  const selectedFinding: OrganFinding | null =
    (reportResult?.organ_findings.find((f: OrganFinding) => f.organ_id === effectiveSelectedId) as OrganFinding) ||
    (effectiveSelectedId
      ? ({
          organ_id: effectiveSelectedId,
          organ_name_en:
            fallbackMeta?.nameEn ||
            matchedOrganMeta?.nameEn ||
            effectiveSelectedId.replace('_', ' ').toUpperCase(),
          organ_name_hi:
            fallbackMeta?.nameHi || matchedOrganMeta?.nameHi || effectiveSelectedId,
          system: fallbackMeta?.system || matchedOrganMeta?.system || 'Organ System',
          severity:
            painSeverity === 'severe'
              ? 'critical'
              : painSeverity === 'moderate'
              ? 'out_of_range'
              : 'normal',
          associated_analytes: [],
          red_flag_alerts: [],
          specialist_routing: fallbackMeta?.specialist || 'General Practitioner',
          function_summary:
            fallbackMeta?.summary ||
            matchedOrganMeta?.ariaDescription ||
            'Anatomical organ monitored during clinical intake.',
          doctor_questions: [
            'What routine check-ups are recommended for this area?',
            'Are there any warning symptoms I should watch out for?',
          ],
        } as OrganFinding)
      : null);

  const handleTriggerReportPain = (organId: string, organName: string) => {
    if (onReportPainToAI) {
      onReportPainToAI(organId, organName, painSeverity);
    }
    setReportedBanner(
      patientLanguage === 'hi'
        ? `✓ "${organName}" (${painSeverity === 'mild' ? 'हल्का' : painSeverity === 'severe' ? 'गंभीर' : 'मध्यम'}) डॉक्टर एआई को भेजा गया`
        : `✓ Reported ${painSeverity} symptom in ${organName} to Consultation AI`
    );
  };

  const activeGenderNormalized: 'male' | 'female' =
    modelGender === 'female' ? 'female' : 'male';

  const handleCompactGenderToggle = (nextGender: 'male' | 'female') => {
    if (onGenderChange) {
      onGenderChange(nextGender);
    }
  };

  if (compact) {
    return (
      <div
        className={`relative w-full h-full rounded-3xl bg-white border-2 border-slate-200 shadow-sm text-[#0A0D14] flex flex-col overflow-hidden ${className}`}
      >
        {/* Unified Single-Row Top Toolbar: 2D/3D | Male/Female | Front/Back | Zoom */}
        <div className="shrink-0 px-2.5 py-1.5 border-b border-slate-200 bg-gradient-to-r from-white via-sky-50/45 to-white flex flex-wrap items-center justify-between gap-1.5">
          {/* 2D / 3D Switcher */}
          <div className="flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setViewMode('2d')}
              aria-pressed={viewMode === '2d'}
              className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition flex items-center gap-1 cursor-pointer ${
                viewMode === '2d'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-700 hover:text-[#0A0D14] hover:bg-white'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>2D</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              aria-pressed={viewMode === '3d'}
              className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition flex items-center gap-1 cursor-pointer ${
                viewMode === '3d'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-700 hover:text-[#0A0D14] hover:bg-white'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>3D</span>
            </button>
          </div>

          {/* Male / Female Toggle */}
          <div className="flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => handleCompactGenderToggle('male')}
              aria-pressed={activeGenderNormalized === 'male'}
              className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition flex items-center gap-1 cursor-pointer ${
                activeGenderNormalized === 'male'
                  ? 'bg-[#0A0D14] text-white shadow-2xs'
                  : 'text-slate-700 hover:text-[#0A0D14] hover:bg-white'
              }`}
            >
              <span aria-hidden="true">♂</span>
              <span>{patientLanguage === 'hi' ? 'पुरुष' : 'Male'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleCompactGenderToggle('female')}
              aria-pressed={activeGenderNormalized === 'female'}
              className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition flex items-center gap-1 cursor-pointer ${
                activeGenderNormalized === 'female'
                  ? 'bg-[#0A0D14] text-white shadow-2xs'
                  : 'text-slate-700 hover:text-[#0A0D14] hover:bg-white'
              }`}
            >
              <span aria-hidden="true">♀</span>
              <span>{patientLanguage === 'hi' ? 'महिला' : 'Female'}</span>
            </button>
          </div>

          {/* Front / Back Toggle (synced in 2D) */}
          {viewMode === '2d' && (
            <div className="flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setViewSide('front')}
                aria-pressed={viewSide === 'front'}
                className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition flex items-center gap-1 cursor-pointer ${
                  viewSide === 'front'
                    ? 'bg-[#0A0D14] text-white shadow-2xs'
                    : 'text-slate-700 hover:text-[#0A0D14] hover:bg-white'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{patientLanguage === 'hi' ? 'सामने' : 'Front'}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewSide('back')}
                aria-pressed={viewSide === 'back'}
                className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition flex items-center gap-1 cursor-pointer ${
                  viewSide === 'back'
                    ? 'bg-[#0A0D14] text-white shadow-2xs'
                    : 'text-slate-700 hover:text-[#0A0D14] hover:bg-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{patientLanguage === 'hi' ? 'पीछे' : 'Back'}</span>
              </button>
            </div>
          )}

          {/* Zoom Controls (2D) */}
          {viewMode === '2d' && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-skip-tooltip="true"
                onClick={() => setZoomLevel((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
                className="min-h-[40px] min-w-[38px] p-1.5 rounded-xl bg-white hover:bg-sky-50 hover:border-blue-300 text-[#0A0D14] flex items-center justify-center transition border border-slate-300 cursor-pointer"
                aria-label="Zoom Out Diagram"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                data-skip-tooltip="true"
                onClick={() => setZoomLevel((z) => Math.min(1.35, Number((z + 0.15).toFixed(2))))}
                className="min-h-[40px] min-w-[38px] p-1.5 rounded-xl bg-white hover:bg-sky-50 hover:border-blue-300 text-[#0A0D14] flex items-center justify-center transition border border-slate-300 cursor-pointer"
                aria-label="Zoom In Diagram"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                data-skip-tooltip="true"
                onClick={() => setZoomLevel(1.0)}
                className="min-h-[40px] px-2 py-1.5 rounded-xl bg-white hover:bg-sky-50 hover:border-blue-300 text-[#0A0D14] text-[11px] font-bold flex items-center gap-1 transition border border-slate-300 cursor-pointer"
                aria-label="Reset Zoom"
              >
                <RotateCcw className="w-3 h-3" />
                <span className="hidden xl:inline">Reset</span>
              </button>
            </div>
          )}
        </div>

        {/* Middle Split Workspace: Compact Quick-Symptom / Body-Zone Side Rail + Full-Fit Body Canvas */}
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row overflow-hidden">
          {/* Left Quick Rail */}
          <aside className="sm:w-[152px] xl:w-[162px] shrink-0 border-b sm:border-b-0 sm:border-r border-slate-200 bg-slate-50/75 p-1.5 flex flex-col gap-1.5 overflow-y-auto">
            {quickSymptomChips && quickSymptomChips.length > 0 && (
              <div className="space-y-0.5">
                <div className="flex items-center justify-between px-0.5">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">
                    {patientLanguage === 'hi' ? 'त्वरित लक्षण' : '1-Tap Symptoms'}
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-1 gap-1">
                  {quickSymptomChips.map((chip) => {
                    const isChipSelected = selectedOrganIds.includes(chip.id);
                    const chipLabel = patientLanguage === 'hi' ? chip.labelHi : chip.labelEn;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        title={chipLabel}
                        onClick={() => {
                          setSelectedOrganId(chip.id);
                          setViewSide('front');
                          if (onQuickSymptomSelect) {
                            onQuickSymptomSelect(chip);
                          }
                        }}
                        aria-pressed={isChipSelected}
                        className={`min-h-[28px] px-2 py-1 rounded-lg text-[11px] font-bold text-left border transition flex items-center gap-1 cursor-pointer ${
                          isChipSelected
                            ? 'bg-blue-600 text-white border-blue-700 shadow-2xs'
                            : 'bg-white hover:bg-sky-50 hover:border-blue-300 text-[#0A0D14] border-slate-200'
                        }`}
                      >
                        <span className="truncate">{chipLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-0.5">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600 px-0.5 block">
                {patientLanguage === 'hi' ? 'शरीर के हिस्से' : 'Quick Body Zones'}
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-1 gap-1">
                {BODY_MAP_ZONES.map((zone) => {
                  const isZoneActive = activeZoneId === zone.id;
                  const zoneLabel = patientLanguage === 'hi' ? zone.labelHi : zone.labelEn;
                  return (
                    <button
                      key={zone.id}
                      type="button"
                      title={zoneLabel}
                      onClick={() => {
                        setActiveZoneId(zone.id);
                        setViewSide(zone.viewSide);
                        handleOrganSelect(zone.primaryOrganId);
                      }}
                      aria-pressed={isZoneActive}
                      className={`min-h-[28px] px-2 py-1 rounded-lg text-[11px] font-bold text-left border transition flex items-center justify-between gap-1 cursor-pointer ${
                        isZoneActive
                          ? 'bg-[#0A0D14] text-white border-[#0A0D14] shadow-2xs'
                          : 'bg-white hover:bg-sky-50 hover:border-sky-300 text-slate-800 border-slate-200'
                      }`}
                    >
                      <span className="truncate">{zoneLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Main Body Map Canvas */}
          <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
            {viewMode === '2d' ? (
              <InteractiveBodyMap2D
                studioCompact
                showZoneChips={false}
                selectedOrganIds={effectiveSelectedId ? [effectiveSelectedId] : selectedOrganIds}
                onSelectOrgan={handleOrganSelect}
                severityMap={severityMap}
                patientLanguage={patientLanguage}
                gender={activeGenderNormalized}
                onGenderChange={onGenderChange}
                viewSide={viewSide}
                onViewSideChange={setViewSide}
                activeZoneId={activeZoneId}
                onSelectZone={(zone) => {
                  setActiveZoneId(zone.id);
                  setViewSide(zone.viewSide);
                  handleOrganSelect(zone.primaryOrganId);
                }}
                zoomLevel={zoomLevel}
                onZoomChange={setZoomLevel}
              />
            ) : (
              <div className="flex-1 min-h-0 h-full flex flex-col bg-[#FAFBFD] overflow-hidden">
                <AnatomicalBodyViewer3D
                  compact
                  selectedOrganId={effectiveSelectedId}
                  onSelectOrgan={handleOrganSelect}
                  onReportPain={(organId, organName) => handleTriggerReportPain(organId, organName)}
                  patientLanguage={patientLanguage}
                  modelGender={activeGenderNormalized}
                  onGenderChange={onGenderChange}
                  className="flex-1 min-h-0 h-full border-0 rounded-none shadow-none"
                />
              </div>
            )}
          </div>
        </div>

        {/* Bottom Docked Selected-Organ Action Bar OR Compact Clinical Legend */}
        {effectiveSelectedId && selectedFinding ? (
          <div className="shrink-0 relative z-20 px-3 py-2 bg-sky-50/85 border-t-2 border-blue-600 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <MapPin className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black text-[#0A0D14] truncate">
                    {patientLanguage === 'hi'
                      ? selectedFinding.organ_name_hi
                      : selectedFinding.organ_name_en}
                  </div>
                  <div className="text-[10px] font-semibold text-slate-600 truncate">
                    {selectedFinding.system}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {(
                  [
                    { id: 'mild', en: 'Mild', hi: 'हल्का', activeCls: 'bg-amber-100 border-amber-600 text-amber-950' },
                    { id: 'moderate', en: 'Mod', hi: 'मध्यम', activeCls: 'bg-orange-100 border-orange-600 text-orange-950' },
                    { id: 'severe', en: 'Severe', hi: 'गंभीर', activeCls: 'bg-red-100 border-red-600 text-red-950' },
                  ] as const
                ).map((lvl) => {
                  const isActive = painSeverity === lvl.id;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => setPainSeverity(lvl.id)}
                      aria-pressed={isActive}
                      className={`min-h-[34px] px-2 py-1 rounded-lg text-[11px] font-extrabold border transition cursor-pointer ${
                        isActive
                          ? lvl.activeCls
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {patientLanguage === 'hi' ? lvl.hi : lvl.en}
                    </button>
                  );
                })}

                <button
                  type="button"
                  data-skip-tooltip="true"
                  onClick={() => setShowDrawer(true)}
                  className="min-h-[34px] px-2.5 py-1 bg-white hover:bg-slate-100 text-[#0A0D14] font-bold rounded-lg text-[11px] border border-slate-300 transition cursor-pointer inline-flex items-center gap-1"
                  aria-label="Open Clinical Details"
                >
                  <Info className="w-3.5 h-3.5 text-blue-600" />
                  <span>{patientLanguage === 'hi' ? 'विवरण' : 'Info'}</span>
                </button>

                {onReportPainToAI && (
                  <button
                    type="button"
                    onClick={() => {
                      const organName =
                        patientLanguage === 'hi'
                          ? selectedFinding.organ_name_hi
                          : selectedFinding.organ_name_en;
                      handleTriggerReportPain(effectiveSelectedId, organName);
                    }}
                    className="min-h-[36px] px-3 py-1.5 bg-[#0A0D14] hover:bg-blue-700 text-white font-extrabold rounded-xl text-[11px] shadow-2xs transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" />
                    <span>{patientLanguage === 'hi' ? 'AI को बताएं →' : 'Report to AI →'}</span>
                  </button>
                )}
              </div>
            </div>

            {reportedBanner && (
              <div className="px-2.5 py-1 bg-emerald-50 border border-emerald-300 rounded-lg text-[11px] font-bold text-emerald-900 truncate">
                {reportedBanner}
              </div>
            )}
          </div>
        ) : (
          <div className="shrink-0 px-3 py-1.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[10px]">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-extrabold text-[#0A0D14]">Status:</span>
              <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                <span className="w-2 h-2 rounded-full bg-slate-300 border border-slate-500" />
                Normal
              </span>
              <span className="inline-flex items-center gap-1 text-amber-800 font-semibold">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                Borderline
              </span>
              <span className="inline-flex items-center gap-1 text-orange-800 font-semibold">
                <span className="w-2 h-2 rounded-xs bg-orange-600" />
                Out of Range
              </span>
              <span className="inline-flex items-center gap-1 text-red-800 font-bold">
                <span className="w-2 h-2 rounded-full bg-red-600" />
                Critical
              </span>
            </div>
            <span className="text-slate-600 font-semibold">
              {patientLanguage === 'hi'
                ? 'किसी भी अंग या शॉर्टकट पर टैप करें'
                : 'Tap any organ or shortcut to report pain'}
            </span>
          </div>
        )}

        {/* Organ Detail Drawer Modal */}
        {showDrawer && selectedFinding && (
          <OrganDetailDrawer
            organFinding={selectedFinding}
            onClose={() => setShowDrawer(false)}
            onRouteSpecialist={onRouteSpecialist}
            onUpdateAnalyteValue={onUpdateAnalyteValue}
            patientLanguage={patientLanguage}
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative w-full rounded-3xl bg-white border-2 border-slate-200 shadow-sm text-[#0A0D14] flex flex-col p-4 sm:p-6 overflow-hidden ${className}`}
    >
      {/* Top Action Header */}
      {!hideHeader && (
        <div
          className={`relative z-10 flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 ${
            compact ? 'pb-2.5 mb-2.5' : 'pb-3.5 mb-4'
          }`}
        >
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="rounded-full bg-slate-100 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#0A0D14] border border-slate-300">
                {patientLanguage === 'hi' ? 'शरीर मानचित्र (Body Map)' : 'Clinical Body Map'}
              </span>
              {reportResult?.critical_veto_present && (
                <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-extrabold text-red-800 border border-red-300 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 text-red-600" />
                  Emergency Veto Active
                </span>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-black text-[#0A0D14] mt-1 tracking-tight">
              {patientLanguage === 'hi'
                ? 'जहाँ दर्द या तकलीफ है, वहाँ स्पर्श करें'
                : 'Tap Where You Feel Pain or Discomfort'}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5 font-medium">
              {patientLanguage === 'hi'
                ? 'पुरुष/महिला व सामने/पीछे चुनें, अंग पर टैप करें और एक क्लिक में डॉक्टर को बताएं।'
                : 'Choose Male/Female, flip Front/Back, pick a body zone or tap directly on an organ.'}
            </p>
          </div>

          {/* 2D / 3D Mode Switcher */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl border border-slate-200">
            <button
              type="button"
              onClick={() => setViewMode('2d')}
              aria-pressed={viewMode === '2d'}
              className={`min-h-[48px] px-3.5 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer ${
                viewMode === '2d'
                  ? 'bg-[#0A0D14] text-white shadow-sm'
                  : 'text-slate-700 hover:text-[#0A0D14] hover:bg-white'
              }`}
            >
              <MapPin className="w-4 h-4" />
              <span>2D Map</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              aria-pressed={viewMode === '3d'}
              className={`min-h-[48px] px-3.5 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer ${
                viewMode === '3d'
                  ? 'bg-[#0A0D14] text-white shadow-sm'
                  : 'text-slate-700 hover:text-[#0A0D14] hover:bg-white'
              }`}
            >
              <Box className="w-4 h-4" />
              <span>3D Viewer</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Diagram Area */}
      <div className={`relative z-10 ${compact ? 'mk-compact-bodymap' : ''}`}>
        {viewMode === '2d' ? (
          <InteractiveBodyMap2D
            selectedOrganIds={effectiveSelectedId ? [effectiveSelectedId] : selectedOrganIds}
            onSelectOrgan={handleOrganSelect}
            severityMap={severityMap}
            patientLanguage={patientLanguage}
            gender={modelGender === 'female' ? 'female' : 'male'}
            onGenderChange={onGenderChange}
            className="border-0 p-0 shadow-none"
          />
        ) : (
          <div className="space-y-3">
            <AnatomicalBodyViewer3D
              selectedOrganId={effectiveSelectedId}
              onSelectOrgan={handleOrganSelect}
              onReportPain={(organId, organName) => handleTriggerReportPain(organId, organName)}
              patientLanguage={patientLanguage}
              modelGender={modelGender === 'female' ? 'female' : 'male'}
              onGenderChange={onGenderChange}
              className="w-full"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-50 rounded-2xl border border-slate-200">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                <span className="text-xs text-slate-700 font-semibold">
                  Interactive 3D Multi-Organ Model ({modelGender === 'female' ? 'Female' : 'Male'})
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setViewMode('2d')}
                  className="min-h-[44px] px-3.5 py-1.5 bg-white hover:bg-slate-100 text-[#0A0D14] border border-slate-300 text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  Switch to 2D Map
                </button>
                <Link
                  to="/heart-viewer"
                  className="min-h-[44px] px-3.5 py-1.5 bg-white hover:bg-rose-50 text-rose-800 text-xs font-bold rounded-xl border border-rose-300 transition inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>🫀 3D Heart Simulator</span>
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Selected Organ Action Banner — Severity Selector + One-Tap Report Pain */}
      {effectiveSelectedId && selectedFinding && (
        <div
          className={`relative z-20 ${
            compact ? 'mt-3 p-3.5 space-y-2.5' : 'mt-4 p-4 space-y-3'
          } bg-slate-50 border-2 border-[#0A0D14] rounded-2xl shadow-sm`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0A0D14] text-white flex items-center justify-center font-bold text-base shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-black tracking-tight text-[#0A0D14] flex items-center gap-2 flex-wrap">
                  <span>
                    {patientLanguage === 'hi'
                      ? selectedFinding.organ_name_hi
                      : selectedFinding.organ_name_en}
                  </span>
                  <span className="text-xs font-semibold text-slate-600">
                    (
                    {patientLanguage === 'hi'
                      ? selectedFinding.organ_name_en
                      : selectedFinding.organ_name_hi}
                    )
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5 font-medium">
                  {selectedFinding.function_summary || selectedFinding.system}
                </p>
              </div>
            </div>

            <ModernTooltip
              content="Open Clinical Details & Lab Range Inspector"
              badge="Anatomy"
              placement="top"
            >
              <button
                type="button"
                onClick={() => setShowDrawer(true)}
                className="min-h-[48px] px-3.5 py-2 bg-white hover:bg-slate-100 text-[#0A0D14] font-bold rounded-xl text-xs border-2 border-slate-300 transition cursor-pointer inline-flex items-center justify-center gap-1.5 shrink-0"
                aria-label="Open Clinical Details"
              >
                <Info className="w-4 h-4" />
                <span>{patientLanguage === 'hi' ? 'विवरण देखें' : 'Organ Info'}</span>
              </button>
            </ModernTooltip>
          </div>

          {/* Pain Severity Feedback + One-Tap Report CTA */}
          <div className="pt-2.5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mr-1">
                {patientLanguage === 'hi' ? 'दर्द स्तर:' : 'Pain Level:'}
              </span>
              {(
                [
                  { id: 'mild', en: 'Mild', hi: 'हल्का', activeCls: 'bg-amber-100 border-amber-600 text-amber-950' },
                  { id: 'moderate', en: 'Moderate', hi: 'मध्यम', activeCls: 'bg-orange-100 border-orange-600 text-orange-950' },
                  { id: 'severe', en: 'Severe', hi: 'गंभीर', activeCls: 'bg-red-100 border-red-600 text-red-950' },
                ] as const
              ).map((lvl) => {
                const isActive = painSeverity === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setPainSeverity(lvl.id)}
                    aria-pressed={isActive}
                    className={`min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 transition cursor-pointer ${
                      isActive
                        ? lvl.activeCls
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {patientLanguage === 'hi' ? lvl.hi : lvl.en}
                  </button>
                );
              })}
            </div>

            {onReportPainToAI && (
              <button
                type="button"
                onClick={() => {
                  const organName =
                    patientLanguage === 'hi'
                      ? selectedFinding.organ_name_hi
                      : selectedFinding.organ_name_en;
                  handleTriggerReportPain(effectiveSelectedId, organName);
                }}
                className="min-h-[48px] px-5 py-2.5 bg-[#0A0D14] hover:bg-slate-800 text-white font-extrabold rounded-xl text-xs shadow-sm transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <MessageSquarePlus className="w-4 h-4" />
                <span>
                  {patientLanguage === 'hi'
                    ? 'यहाँ दर्द / लक्षण दर्ज करें →'
                    : 'Report Pain / Symptom Here →'}
                </span>
              </button>
            )}
          </div>

          {reportedBanner && (
            <div className="px-3 py-2 bg-emerald-50 border border-emerald-300 rounded-xl text-xs font-bold text-emerald-900">
              {reportedBanner}
            </div>
          )}
        </div>
      )}

      {/* Organ Detail Drawer Modal */}
      {showDrawer && selectedFinding && (
        <OrganDetailDrawer
          organFinding={selectedFinding}
          onClose={() => setShowDrawer(false)}
          onRouteSpecialist={onRouteSpecialist}
          onUpdateAnalyteValue={onUpdateAnalyteValue}
          patientLanguage={patientLanguage}
        />
      )}
    </div>
  );
};

export default BodyMapContainer;
