import React from 'react';
import {
  Check,
  ClipboardList,
  Filter,
  PhoneCall,
  Search,
  Send,
  X,
} from 'lucide-react';
import type { EnrichedQueueItem } from './clinicianTypes';

export interface ClinicianQueueTableTabProps {
  queueData: EnrichedQueueItem[];
  filteredLiveQueue: EnrichedQueueItem[];
  selectedSession: EnrichedQueueItem | null;
  intakeSearchQuery: string;
  onSearchChange: (q: string) => void;
  priorityFilter: 'all' | 'critical' | 'urgent' | 'normal';
  onPriorityFilterChange: (p: 'all' | 'critical' | 'urgent' | 'normal') => void;
  pagingSessionId: string | null;
  onSelectAndInspect: (patient: EnrichedQueueItem) => void;
  onPagePatientWhatsApp: (patient: EnrichedQueueItem) => void;
  onCallIntoRoom: (patient: EnrichedQueueItem) => void;
  onMarkAttended: (patient: EnrichedQueueItem) => void;
}

export const ClinicianQueueTableTab: React.FC<ClinicianQueueTableTabProps> = ({
  queueData,
  filteredLiveQueue,
  selectedSession,
  intakeSearchQuery,
  onSearchChange,
  priorityFilter,
  onPriorityFilterChange,
  pagingSessionId,
  onSelectAndInspect,
  onPagePatientWhatsApp,
  onCallIntoRoom,
  onMarkAttended,
}) => {
  const renderPriorityBadge = (priority: string) => {
    if (priority === 'critical') {
      return (
        <span className="bg-red-50 text-red-700 border border-red-200 text-[10px] font-semibold px-2.5 py-0.5 rounded-full uppercase tracking-wider inline-flex items-center gap-1">
          <span className="w-1.5 h-1.5 bg-red-600 rounded-full animate-pulse" />
          Critical P1
        </span>
      );
    }
    if (priority === 'urgent') {
      return (
        <span className="bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold px-2.5 py-0.5 rounded-full uppercase tracking-wider inline-flex items-center gap-1">
          Urgent P2
        </span>
      );
    }
    return (
      <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold px-2.5 py-0.5 rounded-full uppercase tracking-wider inline-flex items-center gap-1">
        Routine P3
      </span>
    );
  };

  const renderStatusBadge = (status: string) => (
    <span
      className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${
        status === 'paged'
          ? 'bg-sky-50 text-sky-700 border-sky-200'
          : status === 'in_room'
          ? 'bg-amber-50 text-amber-800 border-amber-200'
          : status === 'attended'
          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
          : 'bg-zinc-100 text-zinc-700 border-zinc-200'
      }`}
    >
      {status.replace('_', ' ')}
    </span>
  );

  return (
    <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm overflow-hidden flex flex-col">
      {/* Header with Search and Priority Filter Chips */}
      <div className="p-4 border-b border-zinc-200 bg-amber-50/40 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-zinc-950 flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center">
                <ClipboardList className="w-4 h-4" aria-hidden="true" />
              </span>
              <span>Live Intake Waiting Room</span>
              <span className="bg-[#09090B] text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-full tabular-nums">
                {filteredLiveQueue.length} Active
              </span>
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Triage queue synchronized with local kiosk terminal · St. Ananya OPD Hall
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search
              className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Search live intake queue"
              placeholder="Search patient, token, complaint..."
              value={intakeSearchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full min-h-[40px] pl-9 pr-9 py-2 bg-white border border-zinc-200 rounded-xl text-xs text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900/15 focus:border-zinc-900 transition-colors"
            />
            {intakeSearchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[32px] min-w-[32px] flex items-center justify-center text-zinc-400 hover:text-zinc-700 rounded-lg cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Triage Filter Chips */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-medium text-zinc-600 mr-1 inline-flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" aria-hidden="true" /> Priority:
          </span>
          {(['all', 'critical', 'urgent', 'normal'] as const).map((filterVal) => {
            const count =
              filterVal === 'all'
                ? queueData.length
                : queueData.filter((i) => i.triage_priority === filterVal).length;
            const isActive = priorityFilter === filterVal;
            return (
              <button
                key={filterVal}
                type="button"
                onClick={() => onPriorityFilterChange(filterVal)}
                aria-pressed={isActive}
                className={`min-h-[36px] text-xs font-medium px-3 py-1 rounded-xl transition-colors capitalize inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  isActive
                    ? 'bg-[#09090B] text-white shadow-sm'
                    : 'bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-100'
                }`}
              >
                <span>{filterVal === 'normal' ? 'Routine' : filterVal}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full tabular-nums ${
                    isActive ? 'bg-zinc-800 text-zinc-100' : 'bg-zinc-100 text-zinc-700'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Responsive Desktop Table (hidden on narrow mobile) */}
      <div
        tabIndex={0}
        role="region"
        aria-label="Live Intake Waiting Room Table"
        className="hidden md:block overflow-x-auto"
      >
        <table className="w-full text-left text-xs border-collapse">
          <caption className="sr-only">
            Live clinician triage waiting queue sorted by clinical priority
          </caption>
          <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-600 font-semibold uppercase tracking-wider text-[10px] sticky top-0">
            <tr>
              <th scope="col" className="py-3 px-4">Token &amp; Patient</th>
              <th scope="col" className="py-3 px-4">Department / Room</th>
              <th scope="col" className="py-3 px-4">Triage Priority</th>
              <th scope="col" className="py-3 px-4">Wait Time</th>
              <th scope="col" className="py-3 px-4">Chief Complaint &amp; Vitals</th>
              <th scope="col" className="py-3 px-4">Status</th>
              <th scope="col" className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200/80">
            {filteredLiveQueue.map((item) => {
              const isSelected = selectedSession?.session_id === item.session_id;
              const rowAccent =
                item.triage_priority === 'critical'
                  ? 'border-l-4 border-l-rose-600'
                  : item.triage_priority === 'urgent'
                  ? 'border-l-4 border-l-amber-500'
                  : 'border-l-4 border-l-emerald-500';
              return (
                <tr
                  key={item.session_id}
                  className={`transition-colors ${rowAccent} ${
                    isSelected ? 'bg-zinc-50' : 'hover:bg-zinc-50/70'
                  }`}
                >
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-semibold text-xs bg-zinc-100 border border-zinc-200 text-zinc-900 px-2 py-0.5 rounded tabular-nums">
                        #{item.token_number || 'A-200'}
                      </span>
                      <div>
                        <button
                          type="button"
                          onClick={() => onSelectAndInspect(item)}
                          className="font-semibold text-zinc-950 hover:underline text-xs text-left cursor-pointer"
                        >
                          {item.patient_name}
                        </button>
                        <p className="text-[10px] text-zinc-500">
                          {item.gender}, {item.age} Yrs · {item.kiosk_id}
                        </p>
                        <p className="text-[10px] font-mono text-zinc-400">{item.abha_id}</p>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4 text-zinc-700">
                    <span className="font-semibold text-zinc-900 block capitalize text-xs">
                      {item.department_id.replace('_', ' ')}
                    </span>
                    <span className="text-[11px] text-zinc-600 font-medium">
                      {item.chamber_room || 'Room 104'}
                    </span>
                  </td>

                  <td className="py-3.5 px-4">{renderPriorityBadge(item.triage_priority)}</td>

                  <td className="py-3.5 px-4 font-mono text-zinc-700 text-xs tabular-nums">
                    {Math.floor(item.wait_time_seconds / 60)} mins
                  </td>

                  <td className="py-3.5 px-4 max-w-xs">
                    <p className="font-medium text-zinc-900 line-clamp-1 text-xs">
                      {item.chief_complaint}
                    </p>
                    {item.vitals && (
                      <p className="text-[10px] text-zinc-500 mt-0.5 font-mono tabular-nums">
                        SpO2: {item.vitals.spo2} | BP: {item.vitals.bp} | HR: {item.vitals.pulse}
                      </p>
                    )}
                  </td>

                  <td className="py-3.5 px-4">{renderStatusBadge(item.status)}</td>

                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        title="Page Patient via WhatsApp"
                        onClick={() => onPagePatientWhatsApp(item)}
                        disabled={pagingSessionId === item.session_id}
                        className="min-h-[34px] px-2.5 py-1 bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-800 rounded-lg text-[11px] font-medium transition-colors inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <Send className="w-3 h-3" aria-hidden="true" />
                        <span className="hidden xl:inline">Page</span>
                      </button>

                      <button
                        type="button"
                        title={`Call into ${item.chamber_room || 'Room 104'}`}
                        onClick={() => onCallIntoRoom(item)}
                        className="min-h-[34px] px-2.5 py-1 bg-[#09090B] hover:bg-zinc-800 text-white rounded-lg text-[11px] font-medium transition-colors shadow-xs inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <PhoneCall className="w-3 h-3" aria-hidden="true" />
                        <span className="hidden xl:inline">Call In</span>
                      </button>

                      <button
                        type="button"
                        title="Mark as Attended"
                        onClick={() => onMarkAttended(item)}
                        className="min-h-[34px] px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-[11px] font-medium transition-colors shadow-xs inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3 h-3" aria-hidden="true" />
                        <span className="hidden xl:inline">Attended</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Card Layout (< md) to prevent horizontal overflow */}
      <div className="md:hidden divide-y divide-zinc-200">
        {filteredLiveQueue.map((item) => (
          <div key={item.session_id} className="p-4 space-y-3 bg-white">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-semibold bg-zinc-100 border border-zinc-200 px-2 py-0.5 rounded tabular-nums">
                    #{item.token_number || 'A-200'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectAndInspect(item)}
                    className="text-sm font-semibold text-zinc-950 text-left underline-offset-2 hover:underline"
                  >
                    {item.patient_name}
                  </button>
                </div>
                <p className="text-[11px] text-zinc-500 mt-1">
                  {item.department_id.replace('_', ' ')} · {item.chamber_room || 'Room 104'} ·{' '}
                  <span className="tabular-nums">{Math.floor(item.wait_time_seconds / 60)}m wait</span>
                </p>
              </div>
              {renderPriorityBadge(item.triage_priority)}
            </div>

            <p className="text-xs text-zinc-700">{item.chief_complaint}</p>

            {item.vitals && (
              <p className="text-[11px] font-mono text-zinc-600 bg-zinc-50 px-2.5 py-1.5 rounded-lg border border-zinc-200 tabular-nums">
                SpO2: {item.vitals.spo2} · BP: {item.vitals.bp} · HR: {item.vitals.pulse}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {renderStatusBadge(item.status)}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onPagePatientWhatsApp(item)}
                  disabled={pagingSessionId === item.session_id}
                  className="min-h-[36px] px-3 py-1 bg-white border border-zinc-200 text-zinc-800 rounded-lg text-xs font-medium inline-flex items-center gap-1"
                >
                  <Send className="w-3 h-3" aria-hidden="true" />
                  Page
                </button>
                <button
                  type="button"
                  onClick={() => onCallIntoRoom(item)}
                  className="min-h-[36px] px-3 py-1 bg-[#09090B] text-white rounded-lg text-xs font-medium inline-flex items-center gap-1"
                >
                  <PhoneCall className="w-3 h-3" aria-hidden="true" />
                  Call In
                </button>
                <button
                  type="button"
                  onClick={() => onMarkAttended(item)}
                  className="min-h-[36px] px-3 py-1 bg-emerald-700 text-white rounded-lg text-xs font-medium inline-flex items-center gap-1"
                >
                  <Check className="w-3 h-3" aria-hidden="true" />
                  Attended
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
