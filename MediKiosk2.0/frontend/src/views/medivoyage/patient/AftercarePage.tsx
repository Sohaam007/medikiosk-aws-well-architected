import { useState } from 'react';
import {
  HeartHandshake,
  CheckCircle2,
  AlertTriangle,
  Pill,
  Calendar,
  ShieldAlert,
  PhoneCall,
  Check,
} from 'lucide-react';
import { usePatient } from './PatientContext';

export function AftercarePage() {
  const { medications, toggleMedicationTaken, milestones, toggleMilestoneStatus, triggerClinicalVeto, clinicalVeto } = usePatient();

  // Red-flag symptom checklist
  const [feverChecked, setFeverChecked] = useState(false);
  const [chestPainChecked, setChestPainChecked] = useState(false);
  const [woundDischargeChecked, setWoundDischargeChecked] = useState(false);
  const [shortnessOfBreathChecked, setShortnessOfBreathChecked] = useState(false);
  const [symptomNotes, setSymptomNotes] = useState('');

  const hasRedFlags =
    feverChecked || chestPainChecked || woundDischargeChecked || shortnessOfBreathChecked;

  const handleReportSymptoms = () => {
    if (hasRedFlags) {
      const flagged = [];
      if (feverChecked) flagged.push('High Fever (> 101°F / 38.3°C)');
      if (chestPainChecked) flagged.push('Sudden Severe Chest Pain / Angina recurrence');
      if (woundDischargeChecked) flagged.push('Surgical site purulent discharge / erythema');
      if (shortnessOfBreathChecked) flagged.push('Acute shortness of breath at rest');

      triggerClinicalVeto(
        `POST-DISCHARGE EMERGENCY ALERT: Patient reported acute red-flag recovery symptoms (${flagged.join(
          ', '
        )}). International emergency triage desk alerted. Immediate medical evaluation mandatory.`
      );
    } else {
      alert('Your normal recovery update has been sent to the Apollo aftercare team.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <HeartHandshake className="h-5 w-5" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Continuous Clinical Supervision
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 mt-1">
            Post-Treatment Aftercare & Recovery
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl mt-1 leading-relaxed">
            Track daily cardiovascular medication adherence, log scheduled surgical follow-up milestones,
            and immediately report post-operative red flags to your international surgical team.
          </p>
        </div>

        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-left">
          <div className="text-[10px] text-slate-400 font-bold uppercase">Emergency Desk</div>
          <div className="text-xs font-bold text-zinc-950 flex items-center gap-1.5 mt-0.5">
            <PhoneCall className="h-3.5 w-3.5 text-emerald-600" />
            <span>+91 44 2829 3333 (24/7)</span>
          </div>
        </div>
      </div>

      {/* Emergency Red-Flag Warning Banner if active */}
      {clinicalVeto?.active && (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-red-600 to-rose-700 text-white shadow-lg space-y-2">
          <div className="flex items-center gap-2 font-bold text-sm">
            <ShieldAlert className="h-5 w-5 text-white" />
            <span>CRITICAL RED-FLAG RECOVERY ALERT</span>
          </div>
          <p className="text-xs text-red-100">
            {clinicalVeto.reason}
          </p>
          <div className="pt-2 flex items-center gap-3">
            <a
              href="tel:+914428293333"
              className="px-4 py-2 rounded-xl bg-white text-red-700 font-bold text-xs shadow-xs hover:bg-red-50 transition inline-flex items-center gap-1.5"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              <span>Call Emergency Surgical Hotline</span>
            </a>
          </div>
        </div>
      )}

      {/* Daily Medication Adherence Tracker */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6" aria-labelledby="medication-tracker-heading">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-zinc-950 text-white">
              <Pill className="h-5 w-5" />
            </div>
            <div>
              <h2 id="medication-tracker-heading" className="text-base font-bold text-zinc-950">
                Daily Post-Op Medication Adherence
              </h2>
              <p className="text-xs text-zinc-500">
                Check off prescribed doses as taken to maintain graft patency and blood pressure control
              </p>
            </div>
          </div>
          <span className="text-xs font-bold bg-zinc-100 text-zinc-950 border border-zinc-200 px-3 py-1 rounded-full">
            {medications.filter((m) => m.takenToday).length} of {medications.length} taken today
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {medications.map((med) => (
            <div
              key={med.id}
              onClick={() => toggleMedicationTaken(med.id)}
              className={`p-4 rounded-2xl border cursor-pointer transition flex items-start justify-between gap-3 ${
                med.takenToday
                  ? 'border-emerald-500 bg-emerald-50/40 shadow-2xs'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-sm text-slate-900">{med.name}</h3>
                  <span className="text-xs font-semibold text-zinc-900 bg-zinc-100 border border-zinc-200 px-2 py-0.5 rounded-md">
                    {med.dosage}
                  </span>
                </div>
                <div className="text-xs text-slate-600 font-medium">{med.timing}</div>
                <p className="text-[11px] text-slate-500">{med.purpose}</p>
                <p className="text-[10px] text-slate-400 italic mt-1">Instructions: {med.instructions}</p>
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  className={`h-6 w-6 rounded-full flex items-center justify-center transition ${
                    med.takenToday
                      ? 'bg-emerald-600 text-white'
                      : 'border-2 border-slate-300 hover:border-slate-400'
                  }`}
                  aria-label={med.takenToday ? 'Mark as not taken' : 'Mark as taken'}
                >
                  {med.takenToday && <Check className="h-4 w-4" />}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recovery Milestones Checklist */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6" aria-labelledby="milestones-heading">
        <h2 id="milestones-heading" className="text-base font-bold text-slate-900 mb-1 flex items-center gap-2">
          <Calendar className="h-5 w-5 text-zinc-950" />
          <span>Post-Operative Recovery Milestones</span>
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Scheduled remote assessments, local biomarker draws, and surgeon follow-ups
        </p>

        <div className="space-y-3">
          {milestones.map((ms) => {
            const isCompleted = ms.status === 'completed';
            const isInProgress = ms.status === 'in_progress';
            return (
              <div
                key={ms.id}
                onClick={() => toggleMilestoneStatus(ms.id)}
                className={`p-4 rounded-2xl border cursor-pointer transition flex items-start justify-between gap-4 ${
                  isCompleted
                    ? 'border-emerald-300 bg-emerald-50/30'
                    : isInProgress
                    ? 'border-zinc-950 bg-zinc-50 ring-1 ring-zinc-950/20'
                    : 'border-zinc-200 bg-white hover:border-zinc-400'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`h-7 w-7 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                      isCompleted
                        ? 'bg-emerald-600 text-white'
                        : isInProgress
                        ? 'bg-zinc-950 text-white animate-pulse'
                        : 'bg-zinc-100 text-zinc-600'
                    }`}
                  >
                    D{ms.dayNumber}
                  </div>

                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-xs sm:text-sm text-zinc-950">{ms.title}</h3>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isCompleted
                            ? 'bg-emerald-100 text-emerald-800'
                            : isInProgress
                            ? 'bg-zinc-950 text-white'
                            : 'bg-zinc-100 text-zinc-500'
                        }`}
                      >
                        {isCompleted ? 'Completed' : isInProgress ? 'In Progress' : 'Pending'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{ms.description}</p>
                    <span className="text-[10px] text-slate-400 block pt-1">
                      Scheduled Target: {ms.targetDate}
                    </span>
                  </div>
                </div>

                <div className="text-xs text-slate-400 hover:text-slate-700 pt-1">
                  {isCompleted ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  ) : (
                    <div className="h-5 w-5 rounded-full border-2 border-slate-300" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Red-Flag Symptom Reporting Tool (Clinical Safety Veto Enforcer) */}
      <section className="bg-rose-50/60 rounded-2xl border border-rose-200 p-6 space-y-4" aria-labelledby="red-flags-heading">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-rose-600 text-white">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h2 id="red-flags-heading" className="text-base font-bold text-rose-950">
              Red-Flag Symptom Reporting Tool
            </h2>
            <p className="text-xs text-rose-800">
              Check any symptoms you are experiencing. Critical symptoms immediately activate emergency clinical veto and doctor contact.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <label className="flex items-center gap-3 p-3 rounded-xl bg-white border border-rose-200 cursor-pointer hover:bg-rose-50/50 transition">
            <input
              type="checkbox"
              checked={chestPainChecked}
              onChange={(e) => setChestPainChecked(e.target.checked)}
              className="h-4 w-4 rounded border-rose-300 text-rose-600 focus:ring-rose-500"
            />
            <span className="text-xs font-bold text-rose-950">
              Sudden Chest Pain / Squeezing Sensation
            </span>
          </label>

          <label className="flex items-center gap-3 p-3 rounded-xl bg-white border border-rose-200 cursor-pointer hover:bg-rose-50/50 transition">
            <input
              type="checkbox"
              checked={feverChecked}
              onChange={(e) => setFeverChecked(e.target.checked)}
              className="h-4 w-4 rounded border-rose-300 text-rose-600 focus:ring-rose-500"
            />
            <span className="text-xs font-bold text-rose-950">
              High Fever (&gt; 101°F / 38.3°C) or Chills
            </span>
          </label>

          <label className="flex items-center gap-3 p-3 rounded-xl bg-white border border-rose-200 cursor-pointer hover:bg-rose-50/50 transition">
            <input
              type="checkbox"
              checked={woundDischargeChecked}
              onChange={(e) => setWoundDischargeChecked(e.target.checked)}
              className="h-4 w-4 rounded border-rose-300 text-rose-600 focus:ring-rose-500"
            />
            <span className="text-xs font-bold text-rose-950">
              Surgical Incision Redness, Heat, or Discharge
            </span>
          </label>

          <label className="flex items-center gap-3 p-3 rounded-xl bg-white border border-rose-200 cursor-pointer hover:bg-rose-50/50 transition">
            <input
              type="checkbox"
              checked={shortnessOfBreathChecked}
              onChange={(e) => setShortnessOfBreathChecked(e.target.checked)}
              className="h-4 w-4 rounded border-rose-300 text-rose-600 focus:ring-rose-500"
            />
            <span className="text-xs font-bold text-rose-950">
              Acute Shortness of Breath at Rest
            </span>
          </label>
        </div>

        <div>
          <label htmlFor="additional-symptoms" className="block text-xs font-bold text-slate-700 mb-1">
            Additional Symptom Observations
          </label>
          <textarea
            id="additional-symptoms"
            rows={2}
            placeholder="e.g. Mild tenderness around mini-thoracotomy site when coughing..."
            value={symptomNotes}
            onChange={(e) => setSymptomNotes(e.target.value)}
            className="w-full rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-rose-400"
          />
        </div>

        <button
          type="button"
          onClick={handleReportSymptoms}
          className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-xs min-h-[48px] ${
            hasRedFlags
              ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/30'
              : 'bg-zinc-950 hover:bg-zinc-800 text-white'
          }`}
        >
          {hasRedFlags ? (
            <>
              <AlertTriangle className="h-4 w-4" />
              <span>Report Red-Flag Symptoms (Activates Emergency Clinical Veto)</span>
            </>
          ) : (
            <span>Log Daily Recovery Update (All Normal)</span>
          )}
        </button>
      </section>
    </div>
  );
}
