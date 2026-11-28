import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ShieldAlert,
  CheckCircle2,
  FolderHeart,
  FileCheck2,
  RefreshCw,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import { usePatient } from './PatientContext';
import { KioskIntakeView } from '../../KioskIntakeView';
import type { VaultDocument, DocumentType } from './patientMockData';

export function KioskIntakeBridge() {
  const { profile, addVaultDocument, triggerClinicalVeto, clinicalVeto, clearClinicalVeto } = usePatient();

  const [bridgeMode, setBridgeMode] = useState<'overview' | 'embedded_kiosk'>('overview');
  const [syncedDocMessage, setSyncedDocMessage] = useState<string | null>(null);

  // Simulate pushing a completed kiosk intake report back into the patient records vault
  const handleSimulateSyncFromKiosk = () => {
    const newKioskDoc: VaultDocument = {
      id: `DOC-KIOSK-${Date.now()}`,
      title: 'Walk-in Kiosk Vitals & NEWS2 Clinical Screening Report',
      type: 'lab_report' as DocumentType,
      fileName: 'SEVA_Walkin_Kiosk_Intake_Slip.pdf',
      fileSizeBytes: 1845000,
      uploadedAt: new Date().toISOString(),
      sha256Hash: `hash-kiosk-${Math.random().toString(36).substring(2, 12)}`,
      consentSharing: {
        allowHospitals: true,
        allowAiQualification: true,
        allowTeleconsult: true,
        expiresAt: '2027-11-18T00:00:00Z',
        revoked: false,
      },
      summary: 'Kiosk intake completed: BP 124/76 mmHg, Pulse 72 bpm, SpO2 98%, NEWS2 Score 0 (Low risk). Preserved sinus rhythm on 2-lead ECG telemetry.',
      tags: ['SEVA Kiosk', 'NEWS2', 'Vitals', 'Walk-in Mode'],
    };

    addVaultDocument(newKioskDoc);
    setSyncedDocMessage('Walk-in Kiosk screening report successfully vaulted and encrypted.');
    setTimeout(() => setSyncedDocMessage(null), 5000);
  };

  const handleSimulateEmergencyVeto = () => {
    triggerClinicalVeto(
      'EMERGENCY CLINICAL VETO: High acute risk score detected (NEWS2 Score 8, Troponin-T positive, severe chest constriction). Elective medical tourism workflow is suspended. Emergency cardiac triage protocol initiated.'
    );
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-rose-50 text-rose-700">
              <Activity className="h-5 w-5" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              SEVA 2026 Dual-Mode Bridge
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 mt-1">
            Walk-in Kiosk Intake Bridge
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl mt-1 leading-relaxed">
            Bidirectional integration connecting your MediVoyage international travel profile with
            the SEVA clinical walk-in kiosk console. Completed on-site screenings automatically sync
            to your Zero-PHI records vault.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {bridgeMode === 'overview' ? (
            <button
              type="button"
              onClick={() => setBridgeMode('embedded_kiosk')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs transition"
            >
              <Activity className="h-4 w-4" />
              <span>Launch Embedded Kiosk Console</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setBridgeMode('overview')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition"
            >
              <span>Exit to Bridge Overview</span>
            </button>
          )}
        </div>
      </div>

      {syncedDocMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center justify-between animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>{syncedDocMessage}</span>
          </div>
          <Link
            to="/medivoyage/patient/records"
            className="text-xs font-bold text-emerald-800 hover:underline"
          >
            Inspect in Vault →
          </Link>
        </div>
      )}

      {/* CRITICAL CLINICAL VETO SUPREMACY BANNER */}
      <section className="bg-rose-700 text-white rounded-3xl p-6 sm:p-8 shadow-md relative overflow-hidden" aria-labelledby="clinical-veto-heading">
        <div className="relative z-10 space-y-3">
          <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider text-white">
            <ShieldAlert className="h-4 w-4 text-amber-300" />
            <span>Non-Negotiable Constitutional Rule</span>
          </div>

          <h2 id="clinical-veto-heading" className="text-xl sm:text-2xl font-black">
            Clinical Veto Supremacy Protocol
          </h2>

          <p className="text-xs sm:text-sm text-red-100 leading-relaxed max-w-3xl">
            In accordance with MediKiosk & MediVoyage Clinical Governance:
            <strong className="text-white block mt-1">
              Screening is not diagnosis; every screening response retains clinician review.
              A critical clinical veto bypasses doctor choice, packages, payment, and routine queue
              routing directly to emergency triage alert.
            </strong>
          </p>

          <div className="pt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleSimulateEmergencyVeto}
              className="px-4 py-2.5 rounded-xl bg-white text-red-700 hover:bg-red-50 text-xs font-bold shadow-md transition flex items-center gap-2"
            >
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <span>Simulate Acute Crisis (Test Clinical Veto Override)</span>
            </button>

            {clinicalVeto?.active && (
              <button
                type="button"
                onClick={clearClinicalVeto}
                className="px-4 py-2.5 rounded-xl bg-red-950/60 hover:bg-red-950 text-white text-xs font-bold transition"
              >
                Reset Veto Simulation
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Bridge Mode Switcher View */}
      {bridgeMode === 'embedded_kiosk' ? (
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xl p-4 sm:p-6 space-y-4 animate-fade-in">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-bold text-xs text-slate-800">
                Live Embedded Kiosk Console (Patient Profile Pre-loaded: {profile.name})
              </span>
            </div>
            <button
              type="button"
              onClick={handleSimulateSyncFromKiosk}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition"
            >
              + Sync Screening Results to Vault
            </button>
          </div>

          <div className="min-h-[600px] border border-slate-200 rounded-2xl overflow-hidden">
            <KioskIntakeView />
          </div>
        </div>
      ) : (
        /* Overview Mode Cards */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: Pre-loaded Profile Status */}
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-4" aria-labelledby="profile-sync-heading">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-zinc-950 text-white">
                <FileCheck2 className="h-5 w-5" />
              </div>
              <h2 id="profile-sync-heading" className="text-base font-bold text-slate-900">
                Pre-Loaded Kiosk Session Token
              </h2>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              When launching the physical kiosk, your demographic profile and consent status are
              transferred via QR code handoff without requiring manual re-entry.
            </p>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Patient:</span>
                <strong className="text-slate-900">{profile.name} ({profile.country})</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">ABHA / Passport ID:</span>
                <span className="font-mono text-slate-800">{profile.passportNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Blood Group:</span>
                <span className="font-bold text-slate-800">{profile.bloodGroup}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Clinical Corridor:</span>
                <span className="font-semibold text-zinc-950">Cardiovascular Screening</span>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setBridgeMode('embedded_kiosk')}
                className="flex-1 py-2.5 px-4 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white font-bold text-xs shadow-xs transition text-center min-h-[48px]"
              >
                Launch Embedded Console
              </button>
              <Link
                to="/kiosk"
                className="py-2.5 px-4 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition text-center flex items-center justify-center gap-1.5"
              >
                <span>Standalone Kiosk Route</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>

          {/* Card 2: Vault Bidirectional Sync */}
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-4" aria-labelledby="vault-sync-heading">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                <FolderHeart className="h-5 w-5" />
              </div>
              <h2 id="vault-sync-heading" className="text-base font-bold text-slate-900">
                Vault Ingestion Bridge
              </h2>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              When a walk-in intake or CardioVision vascular screening completes at the kiosk, the
              summary report is instantly uploaded to the MediVoyage records vault.
            </p>

            <div className="p-4 bg-emerald-50/60 rounded-xl border border-emerald-200 space-y-2 text-xs text-emerald-950">
              <div className="font-bold flex items-center gap-1.5 text-emerald-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>Zero-Latency Vault Synchronization</span>
              </div>
              <p className="text-[11px] text-emerald-800">
                Vitals telemetry (NEWS2, pulse, SpO2, blood pressure) and AI risk stratification
                are packaged into an encrypted PDF slip accessible by hospital reviewers.
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={handleSimulateSyncFromKiosk}
                className="w-full py-2.5 px-4 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white font-bold text-xs shadow-xs transition flex items-center justify-center gap-2 min-h-[48px]"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Simulate Completed Screening Vault Ingestion</span>
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
