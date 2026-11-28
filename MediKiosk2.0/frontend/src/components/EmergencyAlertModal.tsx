import React from 'react';
import { AlertOctagon, PhoneCall, ShieldAlert, CheckCircle2, UserCheck } from 'lucide-react';
import { ModernModal } from './common/ModernModal';

export type AlertPriority = 'critical' | 'urgent' | 'normal';

export interface EmergencyAlertModalProps {
  /** Controls visibility of the modal */
  isOpen: boolean;
  /** Clinical triage priority level */
  priority?: AlertPriority;
  /** Name of the triggered clinical rule (e.g. FAST_STROKE_SIGNS) */
  ruleName?: string;
  /** Brief summary of the trigger reason (PHI-safe) */
  triggerSummary?: string;
  /** Recommended clinical action for staff or patient */
  recommendedAction?: string;
  /** Callback when patient or staff acknowledges the alert */
  onAcknowledge?: () => void;
  /** Callback when hospital staff enters override/clear action */
  onStaffOverride?: () => void;
  /** Hospital emergency helpline or extension */
  hospitalPhone?: string;
  /** Additional custom container classes */
  className?: string;
}

/**
 * EmergencyAlertModal
 *
 * Modern HTML5 <dialog> modal with @starting-style CSS transitions and top-layer
 * promotion, displayed when deterministic clinical triage detects critical red flags.
 * Uses closedby="none" for critical triage to prevent light dismiss until explicit acknowledgment.
 */
export const EmergencyAlertModal: React.FC<EmergencyAlertModalProps> = ({
  isOpen,
  priority = 'critical',
  ruleName,
  triggerSummary,
  recommendedAction,
  onAcknowledge,
  onStaffOverride,
  hospitalPhone = '108 / Ext: 2222',
  className = '',
}) => {
  const isCritical = priority === 'critical';

  const modalFooter = (
    <div className="w-full flex flex-col sm:flex-row items-center justify-end gap-3">
      {onStaffOverride && (
        <button
          type="button"
          onClick={onStaffOverride}
          className="w-full sm:w-auto min-h-[48px] min-w-[48px] px-5 py-2.5 rounded-xl border-2 border-slate-600 text-slate-200 font-semibold text-base hover:bg-slate-800 active:scale-95 transition-all flex items-center justify-center gap-2 focus:ring-4 focus:ring-slate-400/40 cursor-pointer"
        >
          <UserCheck className="w-5 h-5 text-slate-400" aria-hidden="true" />
          <span>Staff Override / Bypass</span>
        </button>
      )}

      {onAcknowledge && (
        <button
          type="button"
          onClick={onAcknowledge}
          autoFocus
          className={`w-full sm:w-auto min-h-[48px] min-w-[48px] px-6 py-2.5 rounded-xl font-bold text-base text-white ${
            isCritical
              ? 'bg-rose-600 hover:bg-rose-700 active:bg-rose-800'
              : 'bg-amber-600 hover:bg-amber-700 active:bg-amber-800'
          } shadow-lg shadow-rose-900/30 active:scale-95 transition-all flex items-center justify-center gap-2 focus:ring-4 ${
            isCritical ? 'focus:ring-rose-500/40' : 'focus:ring-amber-500/40'
          } cursor-pointer`}
        >
          <CheckCircle2 className="w-5 h-5 text-white" aria-hidden="true" />
          <span>I Understand / समझ गया</span>
        </button>
      )}
    </div>
  );

  return (
    <ModernModal
      isOpen={isOpen}
      onClose={onAcknowledge || (() => {})}
      variant={isCritical ? 'critical' : 'clinical'}
      maxWidth="2xl"
      preventDismiss={isCritical}
      closedBy={isCritical ? 'none' : 'any'}
      showCloseButton={!isCritical}
      title="Emergency Alert / आपातकालीन चेतावनी"
      subtitle={`TRIAGE PRIORITY: ${priority.toUpperCase()} · IMMEDIATE CLINICAL REVIEW`}
      icon={
        isCritical ? (
          <AlertOctagon className="w-6 h-6 text-rose-400 animate-pulse" aria-hidden="true" />
        ) : (
          <ShieldAlert className="w-6 h-6 text-amber-400" aria-hidden="true" />
        )
      }
      footer={modalFooter}
      className={className}
    >
      <div className="space-y-6">
        {/* Prominent Instruction Box */}
        <div
          id="emergency-alert-description"
          className="p-5 bg-rose-950/40 border border-rose-500/40 rounded-2xl"
        >
          <div className="text-xl md:text-2xl font-bold text-rose-200 mb-2">
            Critical clinical veto active. Immediate care triage required.
          </div>
          <div className="text-lg md:text-xl text-rose-300 font-medium">
            गंभीर लक्षण पाए गए। कृपया तुरंत आपातकालीन / आकस्मिक वार्ड से संपर्क करें।
          </div>
          <p className="mt-3 text-sm md:text-base text-rose-200/90 leading-relaxed">
            Routine intake has been paused by clinical safety rules. Please alert nearby staff or
            proceed to the emergency triage counter. If you feel dizzy or faint, please sit down immediately.
          </p>
        </div>

        {/* Rule and Clinical Recommendation info */}
        {(ruleName || triggerSummary || recommendedAction) && (
          <div className="space-y-3 bg-slate-800/60 p-4 rounded-xl border border-slate-700">
            {ruleName && (
              <div className="flex items-center justify-between text-xs md:text-sm font-semibold text-slate-300">
                <span>Trigger Condition:</span>
                <span className="font-mono bg-slate-700 px-2.5 py-1 rounded text-slate-200 border border-slate-600">
                  {ruleName}
                </span>
              </div>
            )}
            {triggerSummary && (
              <div className="text-sm text-slate-300">
                <span className="font-semibold text-white">Note: </span>
                {triggerSummary}
              </div>
            )}
            {recommendedAction && (
              <div className="text-sm font-medium text-sky-200 bg-sky-950/50 p-3 rounded-lg border border-sky-800/80">
                <strong className="text-sky-300">Clinical Action: </strong>
                {recommendedAction}
              </div>
            )}
          </div>
        )}

        {/* Contact Helpline */}
        <div className="flex items-center gap-3 p-3.5 bg-slate-800/80 rounded-xl text-slate-200 border border-slate-700">
          <PhoneCall className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />
          <div className="text-sm">
            <span className="font-semibold text-slate-300">Station Intercom / Helpline: </span>
            <span className="font-mono font-bold text-sky-300">{hospitalPhone}</span>
          </div>
        </div>
      </div>
    </ModernModal>
  );
};

export default EmergencyAlertModal;
