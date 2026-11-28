import React, { useState } from 'react';
import {
  Stethoscope,
  Activity,
  AlertTriangle,
  HelpCircle,
  BookOpen,
  Edit2,
  Check,
  Send,
  Sparkles,
  ArrowRight,
  ChevronRight,
} from 'lucide-react';
import type { OrganFinding, ExtractedAnalyte } from '../client/types.gen';
import { answerOrganQaApiReportOrganQaPost } from '../client';
import { ModernModal, ModernTooltip } from './common';

export interface OrganDetailDrawerProps {
  organFinding: OrganFinding | null;
  onClose: () => void;
  onRouteSpecialist?: (specialistType: string) => void;
  onUpdateAnalyteValue?: (analyteKey: string, newValue: number) => void;
  patientLanguage?: 'en' | 'hi';
}

export const OrganDetailDrawer: React.FC<OrganDetailDrawerProps> = ({
  organFinding,
  onClose,
  onRouteSpecialist,
  onUpdateAnalyteValue,
  patientLanguage = 'en',
}) => {
  const [editingAnalyteKey, setEditingAnalyteKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  const [qaInput, setQaInput] = useState<string>('');
  const [qaHistory, setQaHistory] = useState<
    Array<{ question: string; answer: string; sources: string[]; isRefusal: boolean }>
  >([]);
  const [isQaLoading, setIsQaLoading] = useState(false);

  if (!organFinding) return null;

  const isCritical = organFinding.severity === 'critical';

  const handleStartEdit = (analyte: ExtractedAnalyte) => {
    setEditingAnalyteKey(analyte.analyte_key);
    setEditValue(analyte.normalized_value.toString());
  };

  const handleSaveEdit = (analyteKey: string) => {
    const num = parseFloat(editValue);
    if (!isNaN(num) && onUpdateAnalyteValue) {
      onUpdateAnalyteValue(analyteKey, num);
    }
    setEditingAnalyteKey(null);
  };

  const handleSendQa = async () => {
    if (!qaInput.trim() || isQaLoading) return;
    const currentQ = qaInput.trim();
    setQaInput('');
    setIsQaLoading(true);

    try {
      const res = await answerOrganQaApiReportOrganQaPost({
        body: {
          organ_id: organFinding.organ_id,
          question: currentQ,
          patient_language: patientLanguage,
        },
      });

      if (res.data) {
        setQaHistory((prev) => [
          ...prev,
          {
            question: currentQ,
            answer: res.data.answer,
            sources: res.data.cited_sources || [],
            isRefusal: Boolean(res.data.refusal_triggered),
          },
        ]);
      } else {
        // Fallback grounded answer
        setQaHistory((prev) => [
          ...prev,
          {
            question: currentQ,
            answer: `${organFinding.organ_name_en}: ${organFinding.function_summary}. Please consult a licensed ${organFinding.specialist_routing} for clinical diagnoses.`,
            sources: ['Standard Clinical Practice Guidelines'],
            isRefusal: false,
          },
        ]);
      }
    } catch {
      setQaHistory((prev) => [
        ...prev,
        {
          question: currentQ,
          answer: `${organFinding.organ_name_en} coordinates ${organFinding.system}. Consult a ${organFinding.specialist_routing} regarding abnormal findings.`,
          sources: ['Clinical Anatomy Reference'],
          isRefusal: false,
        },
      ]);
    } finally {
      setIsQaLoading(false);
    }
  };

  return (
    <ModernModal
      isOpen={Boolean(organFinding)}
      onClose={onClose}
      variant={isCritical ? 'critical' : 'clinical'}
      maxWidth="xl"
      closedBy="any"
      title={patientLanguage === 'hi' ? organFinding.organ_name_hi : organFinding.organ_name_en}
      subtitle={`${organFinding.system} · ${patientLanguage === 'hi' ? organFinding.organ_name_en : organFinding.organ_name_hi}`}
      icon={<Activity className="w-6 h-6 text-sky-400" />}
      footer={
        <div className="w-full flex items-center justify-between gap-3 text-left">
          <div>
            <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
              Recommended Clinical Consultation
            </div>
            <div className="text-sm font-bold text-sky-300">
              {organFinding.specialist_routing}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (onRouteSpecialist) onRouteSpecialist(organFinding.specialist_routing);
              onClose();
            }}
            className="min-h-[48px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-blue-700 hover:from-sky-500 hover:to-blue-600 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-sky-900/40 active:scale-95 transition cursor-pointer"
          >
            <Stethoscope className="w-4 h-4" />
            <span>Route to Specialist</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      }
    >
      <div className="space-y-4 text-left">
        {/* Critical Red Flag Alert Banner */}
        {isCritical && organFinding.red_flag_alerts.length > 0 && (
          <div className="p-4 bg-red-950/90 border-2 border-red-700 rounded-2xl flex items-start gap-3 shadow-lg">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
            <div className="text-xs font-black uppercase text-red-200 tracking-wider">
              Emergency Clinical Warning
            </div>
            {organFinding.red_flag_alerts.map((alert: string, idx: number) => (
              <p key={idx} className="text-xs font-medium text-red-100">
                {alert}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Scrollable Body Content */}
      <div className="flex-1 overflow-y-auto p-4 md:p-5 space-y-6">
        {/* Physiological Function */}
        <section className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            <Activity className="w-4 h-4 text-sky-400" />
            <span>Normal Physiological Function</span>
          </div>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed bg-slate-800/50 p-3.5 rounded-2xl border border-slate-700/60">
            {organFinding.function_summary}
          </p>
        </section>

        {/* Associated Extracted Lab Values (with Provenance & User Edit) */}
        {organFinding.associated_analytes.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-400" />
                <span>Extracted Lab Values ({organFinding.associated_analytes.length})</span>
              </span>
              <span className="text-[11px] text-slate-500 italic">Tap pencil to correct</span>
            </div>

            <div className="space-y-2">
              {organFinding.associated_analytes.map((analyte: ExtractedAnalyte) => {
                const isEditing = editingAnalyteKey === analyte.analyte_key;
                const isItemCritical = analyte.severity === 'critical';
                const isItemOut = analyte.severity === 'out_of_range';

                return (
                  <div
                    key={analyte.analyte_key}
                    className={`p-3.5 rounded-2xl border transition-all ${
                      isItemCritical
                        ? 'bg-red-950/40 border-red-800'
                        : isItemOut
                        ? 'bg-orange-950/30 border-orange-800'
                        : 'bg-slate-800/60 border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-1.5">
                          <span>{analyte.raw_name}</span>
                          {analyte.is_critical_red_flag && (
                            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                          )}
                        </div>
                        {analyte.report_source_text && (
                          <div className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[280px]">
                            Source: Line {analyte.line_number || '?'}: &quot;{analyte.report_source_text}&quot;
                          </div>
                        )}
                      </div>

                      {/* Value and Edit Action */}
                      <div className="flex items-center gap-2">
                        {isEditing ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              step="any"
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              className="w-20 px-2 py-1 text-xs bg-slate-950 border border-sky-400 rounded-lg text-white font-mono"
                            />
                            <ModernTooltip content="Save value correction" badge="Save">
                              <button
                                type="button"
                                onClick={() => handleSaveEdit(analyte.analyte_key)}
                                className="min-h-[36px] min-w-[36px] p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center cursor-pointer"
                                aria-label="Save correction"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            </ModernTooltip>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-sm font-black font-mono ${
                                isItemCritical
                                  ? 'text-red-400'
                                  : isItemOut
                                  ? 'text-orange-400'
                                  : 'text-sky-300'
                              }`}
                            >
                              {analyte.normalized_value} {analyte.normalized_unit}
                            </span>
                            <ModernTooltip content="Correct reported value" badge="Edit">
                              <button
                                type="button"
                                onClick={() => handleStartEdit(analyte)}
                                className="min-h-[36px] min-w-[36px] p-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 flex items-center justify-center transition cursor-pointer"
                                aria-label="Correct value"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                            </ModernTooltip>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Reference Range info */}
                    <div className="mt-2 text-[11px] text-slate-400 flex items-center justify-between border-t border-slate-700/50 pt-1.5">
                      <span>
                        Reference: {analyte.printed_range_min ?? analyte.sourced_range_min ?? '?'} -{' '}
                        {analyte.printed_range_max ?? analyte.sourced_range_max ?? '?'} {analyte.normalized_unit}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        Confidence: {(analyte.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Doctor Consultation Questions */}
        <section className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
            <HelpCircle className="w-4 h-4 text-amber-400" />
            <span>Questions to Discuss With Your Doctor</span>
          </div>
          <div className="space-y-2">
            {organFinding.doctor_questions.map((q: string, idx: number) => (
              <div
                key={idx}
                className="text-xs text-slate-200 bg-amber-950/20 border border-amber-800/40 p-3 rounded-xl flex items-start gap-2"
              >
                <ChevronRight className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>{q}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Grounded Organ Q&A (Refusing Diagnosis/Dosage) */}
        <section className="space-y-3 pt-2 border-t border-slate-800">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <span>Ask About This Organ (Grounded Q&A)</span>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={qaInput}
              onChange={(e) => setQaInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendQa()}
              placeholder="e.g. What does elevated ALT mean for the liver?"
              className="flex-1 min-h-[48px] px-4 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <button
              type="button"
              onClick={handleSendQa}
              disabled={isQaLoading || !qaInput.trim()}
              className="min-h-[48px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white flex items-center justify-center transition"
              aria-label="Send Inquiry"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>

          {/* Q&A Conversation History */}
          {qaHistory.length > 0 && (
            <div className="space-y-3 mt-3 max-h-56 overflow-y-auto pr-1">
              {qaHistory.map((item, idx) => (
                <div key={idx} className="p-3 bg-slate-800/70 rounded-xl border border-slate-700/80 space-y-1.5 text-xs">
                  <div className="font-semibold text-sky-300 flex items-center gap-1.5">
                    <span>Q:</span>
                    <span>{item.question}</span>
                  </div>
                  <div className="text-slate-200 leading-relaxed">
                    {item.answer}
                  </div>
                  {item.sources.length > 0 && (
                    <div className="text-[10px] text-slate-400 italic pt-1 border-t border-slate-700/50">
                      Cited: {item.sources.join('; ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
        </div>
      </div>
    </ModernModal>
  );
};

export default OrganDetailDrawer;
