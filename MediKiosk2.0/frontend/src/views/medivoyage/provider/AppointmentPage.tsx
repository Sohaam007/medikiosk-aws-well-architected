import { useState } from 'react';
import {
  CalendarCheck,
  Video,
  Clock,
  CheckCircle2,
  AlertCircle,
  Plus,
  ExternalLink,
  Lock,
} from 'lucide-react';
import { useProviderContext } from './ProviderContext';

export function AppointmentPage() {
  const { appointments, updateAppointmentStatus } = useProviderContext();
  const [filter, setFilter] = useState<'all' | 'today' | 'upcoming'>('all');
  const [showScheduleModal, setShowScheduleModal] = useState(false);

  const filteredAppointments = appointments.filter((apt) => {
    if (filter === 'today') return apt.scheduledTime.toLowerCase().includes('today');
    if (filter === 'upcoming') return !apt.scheduledTime.toLowerCase().includes('today');
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-zinc-950">
              Virtual Consultation Calendar
            </h1>
            <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs px-2.5 py-0.5 rounded-full font-semibold">
              Live Telehealth Desk
            </span>
          </div>
          <p className="text-xs sm:text-sm text-zinc-500 mt-1">
            Pre-travel specialist consultations, flight clearance assessments, and real-time patient check-ins.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-zinc-100 border border-zinc-200 p-1 rounded-xl">
            {(['all', 'today', 'upcoming'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors min-h-[38px] cursor-pointer ${
                  filter === tab
                    ? 'bg-zinc-950 text-white shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {tab === 'all' ? 'All Slots' : tab}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowScheduleModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold shadow-sm transition-colors min-h-[44px] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Slot</span>
          </button>
        </div>
      </div>

      {/* Appointments List */}
      <div className="space-y-4">
        {filteredAppointments.map((apt) => (
          <div
            key={apt.appointmentId}
            className="bg-white rounded-2xl border border-zinc-200 shadow-2xs p-5 space-y-4 hover:border-zinc-950 transition-colors"
          >
            {/* Top row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-zinc-100">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-zinc-950 bg-zinc-100 px-2.5 py-0.5 rounded flex items-center gap-1">
                  <Lock className="w-3 h-3 text-zinc-500" />
                  {apt.patientOpaqueId}
                </span>
                <span className="text-xs text-zinc-400 font-mono">
                  Slot #{apt.appointmentId}
                </span>
                <span className="text-zinc-300">•</span>
                <span className="text-xs text-zinc-600 flex items-center gap-1 font-medium">
                  <Clock className="w-3.5 h-3.5 text-zinc-400" />
                  {apt.scheduledTime} ({apt.durationMinutes} mins)
                </span>
              </div>

              {/* Status Badge */}
              <div className="flex items-center gap-2">
                {apt.status === 'patient_checked_in' ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Patient Ready in Waiting Room
                  </span>
                ) : apt.status === 'completed' ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-zinc-100 text-zinc-600">
                    Consultation Completed
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
                    Awaiting Patient Check-In
                  </span>
                )}
              </div>
            </div>

            {/* Doctor and Procedure Target */}
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-base sm:text-lg font-bold text-zinc-950">
                  {apt.doctorName}
                </h2>
                <div className="text-xs text-zinc-500 font-medium">
                  {apt.doctorSpecialty}
                </div>
                <div className="text-xs font-semibold text-zinc-900 mt-1">
                  Procedure Target: {apt.procedureTarget}
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <a
                  href={apt.meetingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-bold shadow-xs transition-colors min-h-[44px]"
                >
                  <Video className="w-4 h-4" />
                  <span>Launch Telehealth Room</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                {apt.status !== 'completed' ? (
                  <button
                    type="button"
                    onClick={() => updateAppointmentStatus(apt.appointmentId, 'completed')}
                    className="px-3.5 py-2 rounded-xl border border-zinc-300 hover:bg-zinc-50 hover:border-zinc-950 text-zinc-800 text-xs font-semibold transition-colors min-h-[44px] cursor-pointer"
                  >
                    Mark Done
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      updateAppointmentStatus(apt.appointmentId, 'patient_checked_in')
                    }
                    className="px-3.5 py-2 rounded-xl border border-zinc-300 hover:bg-zinc-50 hover:border-zinc-950 text-zinc-800 text-xs font-semibold transition-colors min-h-[44px] cursor-pointer"
                  >
                    Reopen Slot
                  </button>
                )}
              </div>
            </div>

            {/* Clinical Objective & Pre-Read Notes */}
            <div className="bg-zinc-50 rounded-xl p-3 text-xs border border-zinc-200 space-y-1.5">
              <div>
                <strong className="text-zinc-800">Clinical Objective: </strong>
                <span className="text-zinc-600">{apt.clinicalObjective}</span>
              </div>
              <div>
                <strong className="text-zinc-800">Pre-Consultation Notes: </strong>
                <span className="text-zinc-600">{apt.preReadNotes}</span>
              </div>
            </div>
          </div>
        ))}

        {filteredAppointments.length === 0 && (
          <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center text-zinc-500 text-sm">
            <CalendarCheck className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
            No consultations found for this filter.
          </div>
        )}
      </div>

      {/* Add Slot Modal Simulation */}
      {showScheduleModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-zinc-200 space-y-4">
            <h2 className="text-base font-bold text-zinc-950">
              Schedule New Specialist Teleconsult Slot
            </h2>
            <p className="text-xs text-zinc-500">
              Reserve an encrypted video room for inbound international case evaluation.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-zinc-800 mb-1">Doctor / Surgeon</label>
                <input
                  type="text"
                  defaultValue="Dr. Ashok Seth"
                  className="w-full border border-zinc-300 rounded-lg p-2.5"
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-800 mb-1">Target Date & Time</label>
                <input
                  type="text"
                  defaultValue="Tomorrow · 18:00 IST (12:30 GMT)"
                  className="w-full border border-zinc-300 rounded-lg p-2.5"
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-800 mb-1">Clinical Goal</label>
                <input
                  type="text"
                  defaultValue="Review surgical plan & verify air travel fit-to-fly status"
                  className="w-full border border-zinc-300 rounded-lg p-2.5"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-zinc-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowScheduleModal(false)}
                className="px-3.5 py-2 rounded-xl border border-zinc-300 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 min-h-[44px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setShowScheduleModal(false)}
                className="px-4 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-bold min-h-[44px] cursor-pointer"
              >
                Save Consultation Slot
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
