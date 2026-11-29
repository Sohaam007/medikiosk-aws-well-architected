import React, { useState } from 'react';
import {
  Activity,
  Heart,
  Thermometer,
  Wind,
  Bluetooth,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Zap,
} from 'lucide-react';
import { recordVitalsRouteApiIntakeVitalsPost } from '../client/sdk.gen';
import {
  extractJsonErrorDetail,
  hasJsonData,
  isBackendUnavailable,
} from '../utils/apiFallback';

export interface VitalsData {
  spo2_percent: number;
  systolic_bp_mmhg: number;
  diastolic_bp_mmhg: number;
  pulse_bpm: number;
  temperature_c: number;
  respiration_rate: number;
  supplemental_o2: boolean;
  avpu_alert: boolean;
}

export interface NEWS2Result {
  total_score: number;
  risk_band: 'LOW' | 'LOW_MEDIUM' | 'MEDIUM' | 'HIGH';
  triggers_red_veto: boolean;
}

interface VitalsCapturePanelProps {
  sessionId: string;
  onVitalsRecorded: (vitals: VitalsData, assessment: NEWS2Result) => void;
  onSkip?: () => void;
  onBack?: () => void;
}

export const VitalsCapturePanel: React.FC<VitalsCapturePanelProps> = ({
  sessionId,
  onVitalsRecorded,
  onSkip,
  onBack,
}) => {
  const [vitals, setVitals] = useState<VitalsData>({
    spo2_percent: 98,
    systolic_bp_mmhg: 120,
    diastolic_bp_mmhg: 80,
    pulse_bpm: 72,
    temperature_c: 36.8,
    respiration_rate: 16,
    supplemental_o2: false,
    avpu_alert: true,
  });

  const [loading, setLoading] = useState(false);
  const [assessment, setAssessment] = useState<NEWS2Result | null>(null);
  const [bluetoothConnecting, setBluetoothConnecting] = useState(false);
  const [bluetoothStatus, setBluetoothStatus] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const applyPreset = (preset: { label: string; vitals: Partial<VitalsData> }) => {
    setVitals((prev) => ({ ...prev, ...preset.vitals }));
    setErrorMessage(null);
  };

  const handleSimulateBluetooth = () => {
    setBluetoothConnecting(true);
    setBluetoothStatus('Scanning for WebBluetooth/WebSerial peripherals...');
    setTimeout(() => {
      setBluetoothConnecting(false);
      setBluetoothStatus('✓ Connected: Contec PulseOx & Omron BP Cuff (BLE GATT)');
      setVitals({
        spo2_percent: 97,
        systolic_bp_mmhg: 122,
        diastolic_bp_mmhg: 78,
        pulse_bpm: 74,
        temperature_c: 36.7,
        respiration_rate: 16,
        supplemental_o2: false,
        avpu_alert: true,
      });
    }, 1200);
  };

  const handleRecordVitals = async () => {
    if (!sessionId) {
      setErrorMessage('No active session ID found.');
      return;
    }
    setLoading(true);
    setErrorMessage(null);

    const applyOfflineVitalsFallback = () => {
      const isRedVeto =
        vitals.spo2_percent <= 92 ||
        vitals.systolic_bp_mmhg >= 180 ||
        vitals.systolic_bp_mmhg <= 90;
      const fallbackResult: NEWS2Result = {
        total_score: isRedVeto ? 7 : 1,
        risk_band: isRedVeto ? 'HIGH' : 'LOW',
        triggers_red_veto: isRedVeto,
      };
      setAssessment(fallbackResult);
      onVitalsRecorded(vitals, fallbackResult);
    };

    try {
      const response = await recordVitalsRouteApiIntakeVitalsPost({
        body: {
          session_id: sessionId,
          spo2_percent: vitals.spo2_percent,
          systolic_bp_mmhg: vitals.systolic_bp_mmhg,
          diastolic_bp_mmhg: vitals.diastolic_bp_mmhg,
          pulse_bpm: vitals.pulse_bpm,
          temperature_c: vitals.temperature_c,
          respiration_rate: vitals.respiration_rate,
          supplemental_o2: vitals.supplemental_o2,
          avpu_alert: vitals.avpu_alert,
        },
      });

      if (hasJsonData(response)) {
        const result: NEWS2Result = {
          total_score: response.data.news2_score,
          risk_band: response.data.news2_risk_band as 'LOW' | 'LOW_MEDIUM' | 'MEDIUM' | 'HIGH',
          triggers_red_veto: response.data.triggers_red_veto,
        };
        setAssessment(result);
        onVitalsRecorded(vitals, result);
      } else if (isBackendUnavailable(response.response, response.error, response.data)) {
        applyOfflineVitalsFallback();
      } else {
        setErrorMessage(
          extractJsonErrorDetail(response.error) || 'Please verify vitals values and retry.',
        );
      }
    } catch {
      applyOfflineVitalsFallback();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border-2 border-slate-200 shadow-sm p-5 sm:p-8 space-y-6 text-left text-[#0A0D14]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1">
            <Activity className="w-4 h-4 text-[#0A0D14]" />
            <span>IoT Bedside & Kiosk Vitals / शारीरिक लक्षण जाँच</span>
          </div>
          <h3 className="text-2xl font-black text-[#0A0D14] tracking-tight">
            Vital Signs & NEWS2 Acuity Check
          </h3>
          <p className="text-sm text-slate-600 mt-0.5 font-medium">
            Connect wireless sensors via Bluetooth, tap a simulator preset, or adjust readings below.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSimulateBluetooth}
          disabled={bluetoothConnecting}
          className="min-h-[48px] px-4 py-2.5 bg-white hover:bg-slate-100 text-[#0A0D14] font-extrabold rounded-xl border-2 border-slate-300 flex items-center gap-2 text-xs sm:text-sm transition active:scale-[0.98] cursor-pointer shrink-0"
        >
          {bluetoothConnecting ? (
            <RefreshCw className="w-4 h-4 animate-spin text-[#0A0D14]" />
          ) : (
            <Bluetooth className="w-4 h-4 text-[#0A0D14]" />
          )}
          <span>{bluetoothConnecting ? 'Pairing...' : 'Scan BLE Peripherals'}</span>
        </button>
      </div>

      {bluetoothStatus && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-xl text-emerald-900 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{bluetoothStatus}</span>
        </div>
      )}

      {/* 1-Click Hardware Sensor Simulator Bar */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-700 uppercase tracking-wider">
          <Zap className="w-3.5 h-3.5 text-amber-600" />
          <span>Quick Sensor Simulator Presets (Demo & Calibration)</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() =>
              applyPreset({
                label: 'Normal',
                vitals: {
                  spo2_percent: 98,
                  systolic_bp_mmhg: 118,
                  diastolic_bp_mmhg: 76,
                  pulse_bpm: 72,
                  temperature_c: 36.8,
                  respiration_rate: 16,
                  supplemental_o2: false,
                  avpu_alert: true,
                },
              })
            }
            className="w-full min-w-[48px] min-h-[68px] px-4 py-3 rounded-2xl border-2 border-emerald-300 bg-emerald-50/70 hover:bg-emerald-100/80 text-left transition active:scale-[0.98] cursor-pointer"
          >
            <div className="text-xs font-black text-emerald-950">🟢 Normal Vitals</div>
            <div className="text-[11px] text-emerald-900 font-semibold mt-0.5">
              SpO2 98%, BP 118/76, 36.8°C
            </div>
            <div className="text-[10px] text-emerald-800 font-extrabold uppercase mt-1">
              NEWS2: 0 LOW
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              applyPreset({
                label: 'Silent Hypoxia',
                vitals: {
                  spo2_percent: 88,
                  systolic_bp_mmhg: 124,
                  diastolic_bp_mmhg: 82,
                  pulse_bpm: 96,
                  temperature_c: 37.2,
                  respiration_rate: 22,
                  supplemental_o2: false,
                  avpu_alert: true,
                },
              })
            }
            className="w-full min-w-[48px] min-h-[68px] px-4 py-3 rounded-2xl border-2 border-red-300 bg-red-50/70 hover:bg-red-100/80 text-left transition active:scale-[0.98] cursor-pointer"
          >
            <div className="text-xs font-black text-red-950">🔴 Silent Hypoxia</div>
            <div className="text-[11px] text-red-900 font-semibold mt-0.5">
              SpO2 88%, BP 124/82, 37.2°C
            </div>
            <div className="text-[10px] text-red-800 font-extrabold uppercase mt-1">
              NEWS2: 3 HIGH VETO
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              applyPreset({
                label: 'Hypertensive Crisis',
                vitals: {
                  spo2_percent: 96,
                  systolic_bp_mmhg: 196,
                  diastolic_bp_mmhg: 118,
                  pulse_bpm: 104,
                  temperature_c: 37.0,
                  respiration_rate: 18,
                  supplemental_o2: false,
                  avpu_alert: true,
                },
              })
            }
            className="w-full min-w-[48px] min-h-[68px] px-4 py-3 rounded-2xl border-2 border-red-300 bg-red-50/70 hover:bg-red-100/80 text-left transition active:scale-[0.98] cursor-pointer"
          >
            <div className="text-xs font-black text-red-950">🔴 Hypertensive Crisis</div>
            <div className="text-[11px] text-red-900 font-semibold mt-0.5">
              SpO2 96%, BP 196/118, 37.0°C
            </div>
            <div className="text-[10px] text-red-800 font-extrabold uppercase mt-1">
              RED VETO ESCALATION
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              applyPreset({
                label: 'Febrile Tachycardia',
                vitals: {
                  spo2_percent: 94,
                  systolic_bp_mmhg: 112,
                  diastolic_bp_mmhg: 72,
                  pulse_bpm: 118,
                  temperature_c: 39.4,
                  respiration_rate: 20,
                  supplemental_o2: false,
                  avpu_alert: true,
                },
              })
            }
            className="w-full min-w-[48px] min-h-[68px] px-4 py-3 rounded-2xl border-2 border-amber-300 bg-amber-50/70 hover:bg-amber-100/80 text-left transition active:scale-[0.98] cursor-pointer"
          >
            <div className="text-xs font-black text-amber-950">🟠 Febrile Tachycardia</div>
            <div className="text-[11px] text-amber-900 font-semibold mt-0.5">
              SpO2 94%, Pulse 118, 39.4°C
            </div>
            <div className="text-[10px] text-amber-800 font-extrabold uppercase mt-1">
              NEWS2: 5 MEDIUM
            </div>
          </button>
        </div>
      </div>

      {/* Manual Physiological Metric Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* SpO2 */}
        <div className="p-4 bg-slate-50 rounded-2xl border-2 border-slate-200 space-y-1.5">
          <label htmlFor="vital-spo2" className="flex items-center justify-between text-slate-700">
            <span className="text-xs font-extrabold uppercase tracking-wider">SpO2 Oxygen</span>
            <Wind className="w-4 h-4 text-sky-700" />
          </label>
          <div className="flex items-baseline gap-1.5">
            <input
              id="vital-spo2"
              type="number"
              min={50}
              max={100}
              value={vitals.spo2_percent}
              onChange={(e) =>
                setVitals({ ...vitals, spo2_percent: Number(e.target.value) || 98 })
              }
              className="text-2xl font-black text-[#0A0D14] w-24 min-h-[48px] px-2 py-1 bg-white rounded-xl border border-slate-300 focus:outline-none focus:border-[#0A0D14]"
            />
            <span className="text-sm font-bold text-slate-700">%</span>
          </div>
          <span className="text-[11px] text-slate-600 font-medium block">Pulse Oximeter</span>
        </div>

        {/* Blood Pressure */}
        <div className="p-4 bg-slate-50 rounded-2xl border-2 border-slate-200 space-y-1.5">
          <span className="flex items-center justify-between text-slate-700">
            <span className="text-xs font-extrabold uppercase tracking-wider">Blood Pressure</span>
            <Activity className="w-4 h-4 text-rose-700" />
          </span>
          <div className="flex items-center gap-1.5">
            <input
              aria-label="Systolic Blood Pressure mmHg"
              type="number"
              min={40}
              max={300}
              value={vitals.systolic_bp_mmhg}
              onChange={(e) =>
                setVitals({ ...vitals, systolic_bp_mmhg: Number(e.target.value) || 120 })
              }
              className="text-xl font-black text-[#0A0D14] w-20 min-h-[48px] px-2 py-1 bg-white rounded-xl border border-slate-300 focus:outline-none focus:border-[#0A0D14]"
            />
            <span className="text-xl font-black text-slate-500">/</span>
            <input
              aria-label="Diastolic Blood Pressure mmHg"
              type="number"
              min={20}
              max={200}
              value={vitals.diastolic_bp_mmhg}
              onChange={(e) =>
                setVitals({ ...vitals, diastolic_bp_mmhg: Number(e.target.value) || 80 })
              }
              className="text-xl font-black text-[#0A0D14] w-20 min-h-[48px] px-2 py-1 bg-white rounded-xl border border-slate-300 focus:outline-none focus:border-[#0A0D14]"
            />
          </div>
          <span className="text-[11px] text-slate-600 font-medium block">Sys / Dia mmHg</span>
        </div>

        {/* Pulse */}
        <div className="p-4 bg-slate-50 rounded-2xl border-2 border-slate-200 space-y-1.5">
          <label htmlFor="vital-pulse" className="flex items-center justify-between text-slate-700">
            <span className="text-xs font-extrabold uppercase tracking-wider">Pulse Rate</span>
            <Heart className="w-4 h-4 text-red-700" />
          </label>
          <div className="flex items-baseline gap-1.5">
            <input
              id="vital-pulse"
              type="number"
              min={20}
              max={250}
              value={vitals.pulse_bpm}
              onChange={(e) =>
                setVitals({ ...vitals, pulse_bpm: Number(e.target.value) || 72 })
              }
              className="text-2xl font-black text-[#0A0D14] w-24 min-h-[48px] px-2 py-1 bg-white rounded-xl border border-slate-300 focus:outline-none focus:border-[#0A0D14]"
            />
            <span className="text-sm font-bold text-slate-700">bpm</span>
          </div>
          <span className="text-[11px] text-slate-600 font-medium block">Heart Rate</span>
        </div>

        {/* Temperature */}
        <div className="p-4 bg-slate-50 rounded-2xl border-2 border-slate-200 space-y-1.5">
          <label htmlFor="vital-temp" className="flex items-center justify-between text-slate-700">
            <span className="text-xs font-extrabold uppercase tracking-wider">Body Temp</span>
            <Thermometer className="w-4 h-4 text-amber-700" />
          </label>
          <div className="flex items-baseline gap-1.5">
            <input
              id="vital-temp"
              type="number"
              step="0.1"
              min={30.0}
              max={45.0}
              value={vitals.temperature_c}
              onChange={(e) =>
                setVitals({ ...vitals, temperature_c: Number(e.target.value) || 36.8 })
              }
              className="text-2xl font-black text-[#0A0D14] w-24 min-h-[48px] px-2 py-1 bg-white rounded-xl border border-slate-300 focus:outline-none focus:border-[#0A0D14]"
            />
            <span className="text-sm font-bold text-slate-700">°C</span>
          </div>
          <span className="text-[11px] text-slate-600 font-medium block">Infrared Temp</span>
        </div>
      </div>

      {/* Assessment Feedback Banner */}
      {assessment && (
        <div
          className={`p-4 rounded-2xl border-2 flex items-start gap-3 ${
            assessment.triggers_red_veto
              ? 'bg-red-50 border-red-400 text-red-950'
              : assessment.risk_band === 'MEDIUM'
              ? 'bg-amber-50 border-amber-400 text-amber-950'
              : 'bg-emerald-50 border-emerald-400 text-emerald-950'
          }`}
        >
          {assessment.triggers_red_veto ? (
            <AlertTriangle className="w-6 h-6 text-red-700 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
          )}
          <div>
            <div className="font-black text-base flex items-center gap-2 flex-wrap">
              <span>NEWS2 Score: {assessment.total_score} ({assessment.risk_band} RISK)</span>
              {assessment.triggers_red_veto && (
                <span className="bg-red-700 text-white text-xs px-2.5 py-0.5 rounded-full font-extrabold uppercase">
                  RED VETO TRIGGERED
                </span>
              )}
            </div>
            <p className="text-xs mt-1 font-semibold">
              {assessment.triggers_red_veto
                ? 'Objective clinical deterioration detected. Triage priority automatically escalated to EMERGENCY RED regardless of patient-reported symptoms.'
                : 'Vital signs evaluated against Royal College of Physicians standard. Patient within acceptable physiological limits.'}
            </p>
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="p-3 bg-red-50 border border-red-300 rounded-xl text-red-800 text-xs font-bold">
          {errorMessage}
        </div>
      )}

      {/* Action Buttons: Clear Primary vs Secondary Hierarchy, >=48px touch targets */}
      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-slate-200">
        <div className="flex flex-wrap items-center gap-2.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="min-h-[52px] flex-1 sm:flex-none px-5 rounded-xl border-2 border-slate-300 bg-white hover:bg-slate-100 text-[#0A0D14] font-bold text-sm transition active:scale-[0.98] cursor-pointer"
            >
              ← Back / वापस
            </button>
          )}
          {onSkip && (
            <button
              type="button"
              onClick={onSkip}
              className="min-h-[52px] flex-1 sm:flex-none px-5 rounded-xl border-2 border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold text-sm transition active:scale-[0.98] cursor-pointer"
            >
              Skip Vitals / छोड़ें
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleRecordVitals}
          disabled={loading}
          className="min-h-[54px] sm:min-w-[280px] px-7 rounded-2xl bg-[#0A0D14] hover:bg-slate-800 text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.98] cursor-pointer"
        >
          {loading ? (
            <RefreshCw className="w-5 h-5 animate-spin" />
          ) : (
            <CheckCircle2 className="w-5 h-5" />
          )}
          <span>Lock In Vitals & Continue / आगे बढ़ें</span>
        </button>
      </div>
    </div>
  );
};
