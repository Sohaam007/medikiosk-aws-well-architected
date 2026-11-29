import React, { useState, useEffect, useRef } from 'react';
import {
  PlusCircle,
  MapPin,
  Users,
  Target,
  Calendar,
  Heart,
  Activity,
  Wind,
  Brain,
  AlertCircle,
  WifiOff,
  Check,
} from 'lucide-react';
import { createCampaignApiCampaignsPost } from '../client/sdk.gen';
import type { CampaignResponse } from '../client/types.gen';
import { ModernModal } from './common/ModernModal';
import {
  extractJsonErrorDetail,
  hasJsonData,
  isLiveServerRejection,
} from '../utils/apiFallback';

export interface CampaignSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCampaignCreated: (campaign: CampaignResponse) => void;
}

interface ModalityOption {
  id: string;
  labelEn: string;
  labelHi: string;
  descEn: string;
  descHi: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
  borderColor: string;
  activeBg: string;
}

const MODALITY_OPTIONS: ModalityOption[] = [
  {
    id: 'CARDIOVASCULAR',
    labelEn: 'Cardiovascular (CardioVision ECG & Vitals)',
    labelHi: 'हृदय स्वास्थ्य (ईसीजी एवं वाइटल्स)',
    descEn: 'Lead-II ECG rhythm, BP, MAP, pulse pressure & red-flag triage.',
    descHi: 'ईसीजी लय विश्लेषण, रक्तचाप एवं आपातकालीन वीटो ट्राइएज।',
    icon: Heart,
    iconColor: 'text-rose-600',
    borderColor: 'border-rose-400',
    activeBg: 'bg-rose-50',
  },
  {
    id: 'METABOLIC_DIABETES',
    labelEn: 'Metabolic & Diabetes (Blood Glucose)',
    labelHi: 'मधुमेह एवं उपापचय (रक्त शर्करा)',
    descEn: 'Random blood glucose, BMI, waist-hip ratio & diabetic risk triage.',
    descHi: 'रक्त शर्करा, बीएमआई और मधुमेह जनित जोखिम मूल्यांकन।',
    icon: Activity,
    iconColor: 'text-amber-600',
    borderColor: 'border-amber-400',
    activeBg: 'bg-amber-50',
  },
  {
    id: 'RESPIRATORY',
    labelEn: 'Respiratory (SpO2 & NEWS2)',
    labelHi: 'श्वसन स्वास्थ्य (ऑक्सीजन एवं श्वसन दर)',
    descEn: 'Pulse oximetry, respiratory rate & acute pulmonary screening.',
    descHi: 'पल्स ऑक्सीमेट्री, श्वसन दर एवं फेफड़ों की गंभीर जांच।',
    icon: Wind,
    iconColor: 'text-sky-600',
    borderColor: 'border-sky-400',
    activeBg: 'bg-sky-50',
  },
  {
    id: 'COGNITIVE',
    labelEn: 'Cognitive & Sensory Screening',
    labelHi: 'संवेदी एवं संज्ञानात्मक जांच',
    descEn: 'Rapid geriatric cognitive assessment & sensory triage.',
    descHi: 'वृद्धावस्था स्मृति, दृष्टि एवं संवेदी जांच।',
    icon: Brain,
    iconColor: 'text-purple-600',
    borderColor: 'border-purple-400',
    activeBg: 'bg-purple-50',
  },
];

const formatDateTimeLocal = (date: Date): string => {
  const pad = (n: number) => n.toString().padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

const createOfflineCampaignId = (): string => {
  return `offline-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
};

export const CampaignSetupModal: React.FC<CampaignSetupModalProps> = ({
  isOpen,
  onClose,
  onCampaignCreated,
}) => {
  const [name, setName] = useState<string>('');
  const [locationCode, setLocationCode] = useState<string>('');
  const [cohortDescription, setCohortDescription] = useState<string>(
    'Elderly Population (60+), Agricultural Cohort'
  );
  const [targetScreenings, setTargetScreenings] = useState<number>(100);
  const [startDate, setStartDate] = useState<string>(() => formatDateTimeLocal(new Date()));
  const [endDate, setEndDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return formatDateTimeLocal(d);
  });
  const [modalities, setModalities] = useState<string[]>([
    'CARDIOVASCULAR',
    'METABOLIC_DIABETES',
  ]);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [offlineNotice, setOfflineNotice] = useState<string | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);

  // Focus trap & Escape key handler
  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    firstInputRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggleModality = (id: string) => {
    setModalities((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setOfflineNotice(null);

    const trimmedName = name.trim();
    const trimmedLoc = locationCode.trim().toUpperCase().replace(/\s+/g, '-');

    if (trimmedName.length < 3) {
      setValidationError('Campaign name must be at least 3 characters. / अभियान का नाम कम से कम 3 अक्षरों का होना चाहिए।');
      return;
    }
    if (trimmedLoc.length < 2) {
      setValidationError('Location code must be at least 2 characters. / स्थान कोड कम से कम 2 अक्षरों का होना चाहिए।');
      return;
    }
    if (targetScreenings < 1) {
      setValidationError('Target screening count must be at least 1. / लक्षित जांच संख्या कम से कम 1 होनी चाहिए।');
      return;
    }
    if (!startDate) {
      setValidationError('Start date is required. / प्रारंभ तिथि आवश्यक है।');
      return;
    }
    if (endDate && new Date(endDate) < new Date(startDate)) {
      setValidationError('End date cannot precede start date. / समाप्ति तिथि प्रारंभ तिथि से पहले नहीं हो सकती।');
      return;
    }
    if (modalities.length === 0) {
      setValidationError('Please select at least one screening modality. / कृपया कम से कम एक जांच पद्धति चुनें।');
      return;
    }

    const startParsed = new Date(startDate);
    if (isNaN(startParsed.getTime())) {
      setValidationError('Please enter a valid start date. / कृपया एक मान्य प्रारंभ तिथि दर्ज करें।');
      return;
    }

    let endIso: string | null = null;
    if (endDate) {
      const endParsed = new Date(endDate);
      if (isNaN(endParsed.getTime())) {
        setValidationError('Please enter a valid end date. / कृपया एक मान्य समाप्ति तिथि दर्ज करें।');
        return;
      }
      endIso = endParsed.toISOString();
    }

    setSubmitting(true);

    const payload = {
      name: trimmedName,
      location_code: trimmedLoc,
      target_screenings: Number(targetScreenings),
      start_date: startParsed.toISOString(),
      end_date: endIso,
    };

    let created: CampaignResponse | null = null;
    let isOffline = false;

    try {
      const res = await createCampaignApiCampaignsPost({ body: payload });
      if (isLiveServerRejection(res.response, res.error)) {
        const detail =
          extractJsonErrorDetail(res.error) || 'Server rejected campaign creation';
        setValidationError(`${detail} / सर्वर पर अभियान निर्माण विफल रहा।`);
        setSubmitting(false);
        return;
      }
      if (hasJsonData(res)) {
        created = res.data;
      } else {
        isOffline = true;
      }
    } catch {
      isOffline = true;
    }

    if (!created) {
      isOffline = true;
      const offlineId = createOfflineCampaignId();
      created = {
        campaign_id: offlineId,
        name: payload.name,
        location_code: payload.location_code,
        target_screenings: payload.target_screenings,
        status: 'draft',
        start_date: payload.start_date,
        end_date: payload.end_date,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      try {
        const rawQueue = localStorage.getItem('offline_campaigns_queue');
        let queue: CampaignResponse[] = [];
        if (rawQueue) {
          const parsed = JSON.parse(rawQueue);
          if (Array.isArray(parsed)) {
            queue = parsed;
          }
        }
        queue.unshift(created);
        localStorage.setItem('offline_campaigns_queue', JSON.stringify(queue));
      } catch {
        // LocalStorage fallback
      }
    }

    // Persist extended metadata (cohort description and modalities)
    try {
      const meta = {
        cohortDescription: cohortDescription.trim(),
        modalities,
        isOffline,
      };
      localStorage.setItem(`campaign_meta_${created.campaign_id}`, JSON.stringify(meta));
    } catch {
      // LocalStorage fallback
    }

    setSubmitting(false);
    onCampaignCreated(created);
    onClose();
  };

  return (
    <ModernModal
      isOpen={isOpen}
      onClose={onClose}
      variant="neutral"
      maxWidth="2xl"
      title="Launch Community Campaign"
      subtitle="सामुदायिक स्वास्थ्य जांच अभियान स्थापित करें (Offline-first / पूर्ण सुरक्षित)"
      icon={<PlusCircle className="w-6 h-6 text-sky-400" />}
      closedBy="any"
    >
      <div className="space-y-6 text-left">
        {/* Validation or Offline Error Alert */}
        {validationError && (
          <div
            role="alert"
            className="p-4 bg-rose-50 border-2 border-rose-300 rounded-2xl flex items-center gap-3 text-rose-950 text-sm font-semibold"
          >
            <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        {offlineNotice && (
          <div
            role="status"
            className="p-4 bg-amber-50 border-2 border-amber-300 rounded-2xl flex items-center gap-3 text-amber-950 text-sm font-semibold"
          >
            <WifiOff className="w-5 h-5 text-amber-700 flex-shrink-0" />
            <span>{offlineNotice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {/* Campaign Name */}
          <div className="space-y-1.5">
            <label
              htmlFor="campaign-name"
              className="block text-sm font-bold text-slate-900"
            >
              Campaign Name / अभियान का नाम <span className="text-rose-600">*</span>
            </label>
            <input
              ref={firstInputRef}
              id="campaign-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rampur Rural Cardiovascular & Diabetes Drive"
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border-2 border-slate-300 text-slate-900 bg-white placeholder:text-slate-500 font-medium focus:border-blue-600 focus:ring-2 focus:ring-blue-600 focus:outline-none transition"
            />
          </div>

          {/* Location Code & Target Count Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="location-code"
                className="block text-sm font-bold text-slate-900"
              >
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-sky-700" />
                  <span>Location / PHC Code / स्थान</span>
                  <span className="text-rose-600">*</span>
                </span>
              </label>
              <input
                id="location-code"
                type="text"
                required
                value={locationCode}
                onChange={(e) => setLocationCode(e.target.value)}
                placeholder="e.g. PHC-RAMPUR-NORTH"
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border-2 border-slate-300 text-slate-900 bg-white placeholder:text-slate-500 font-medium uppercase focus:border-blue-600 focus:ring-2 focus:ring-blue-600 focus:outline-none transition"
              />
              <span className="text-[11px] text-slate-600 font-medium">
                Unique village or primary health center code
              </span>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="target-screenings"
                className="block text-sm font-bold text-slate-900"
              >
                <span className="flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-sky-700" />
                  <span>Target Screenings / जांच कोटा</span>
                  <span className="text-rose-600">*</span>
                </span>
              </label>
              <input
                id="target-screenings"
                type="number"
                min={1}
                required
                value={targetScreenings}
                onChange={(e) => setTargetScreenings(Math.max(1, parseInt(e.target.value) || 0))}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border-2 border-slate-300 text-slate-900 bg-white font-bold focus:border-blue-600 focus:ring-2 focus:ring-blue-600 focus:outline-none transition"
              />
              <span className="text-[11px] text-slate-600 font-medium">
                Screening capacity quota for camp
              </span>
            </div>
          </div>

          {/* Target Cohort Description */}
          <div className="space-y-1.5">
            <label
              htmlFor="target-cohort"
              className="block text-sm font-bold text-slate-900"
            >
              <span className="flex items-center gap-1.5">
                <Users className="w-4 h-4 text-sky-700" />
                <span>Target Cohort Description / लक्षित समुदाय समूह</span>
              </span>
            </label>
            <input
              id="target-cohort"
              type="text"
              value={cohortDescription}
              onChange={(e) => setCohortDescription(e.target.value)}
              placeholder="e.g. Elderly Population (60+), Agricultural Labourers, High-Risk Hypertensive"
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border-2 border-slate-300 text-slate-900 bg-white placeholder:text-slate-500 font-medium focus:border-blue-600 focus:ring-2 focus:ring-blue-600 focus:outline-none transition"
            />
          </div>

          {/* Date Range Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="start-date"
                className="block text-sm font-bold text-slate-900"
              >
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-sky-700" />
                  <span>Start Date / प्रारंभ तिथि</span>
                  <span className="text-rose-600">*</span>
                </span>
              </label>
              <input
                id="start-date"
                type="datetime-local"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border-2 border-slate-300 text-slate-900 bg-white font-medium focus:border-blue-600 focus:ring-2 focus:ring-blue-600 focus:outline-none transition"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="end-date"
                className="block text-sm font-bold text-slate-900"
              >
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-sky-700" />
                  <span>End Date / समाप्ति तिथि (ऐच्छिक)</span>
                </span>
              </label>
              <input
                id="end-date"
                type="datetime-local"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border-2 border-slate-300 text-slate-900 bg-white font-medium focus:border-blue-600 focus:ring-2 focus:ring-blue-600 focus:outline-none transition"
              />
            </div>
          </div>

          {/* Screening Modalities Selection */}
          <div className="space-y-2 pt-1">
            <div className="block text-sm font-bold text-slate-900">
              Screening Modalities / लक्षित जांच पद्धतियाँ <span className="text-rose-600">*</span>
            </div>
            <p className="text-xs text-slate-700 font-medium">
              Select all disease verticals to activate during this camp batch:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {MODALITY_OPTIONS.map((opt) => {
                const isSelected = modalities.includes(opt.id);
                const IconComponent = opt.icon;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleModality(opt.id)}
                    aria-pressed={isSelected}
                    className={`min-h-[56px] p-3.5 rounded-2xl border-2 text-left transition flex items-start gap-3 active:scale-[0.99] ${
                      isSelected
                        ? `${opt.borderColor} ${opt.activeBg} ring-1 ring-blue-500 shadow-sm`
                        : 'border-slate-300 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div
                      className={`w-6 h-6 rounded-lg border-2 mt-0.5 flex items-center justify-center flex-shrink-0 transition ${
                        isSelected
                          ? 'bg-[#0F2E4A] border-[#0F2E4A] text-white'
                          : 'border-slate-400 bg-white'
                      }`}
                    >
                      {isSelected && <Check className="w-4 h-4 stroke-[3]" />}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-slate-950 text-sm">
                        <IconComponent className={`w-4 h-4 ${opt.iconColor}`} />
                        <span>{opt.labelEn}</span>
                      </div>
                      <div className="text-xs text-slate-800 font-semibold">
                        {opt.labelHi}
                      </div>
                      <div className="text-[11px] text-slate-600 font-medium leading-tight">
                        {opt.descEn}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="min-h-[48px] px-6 py-2.5 rounded-xl border-2 border-slate-300 hover:bg-slate-100 text-slate-800 font-bold transition active:scale-[0.98]"
            >
              Cancel / रद्द करें
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[48px] px-7 py-2.5 rounded-xl bg-[#0F2E4A] hover:bg-[#16436b] text-white font-bold shadow-lg shadow-blue-950/20 transition active:scale-[0.98] flex items-center gap-2 border border-sky-400"
            >
              {submitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Creating Campaign... / जारी है...</span>
                </>
              ) : (
                <>
                  <PlusCircle className="w-5 h-5 text-sky-400" />
                  <span>Launch Campaign / अभियान शुरू करें</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </ModernModal>
  );
};
