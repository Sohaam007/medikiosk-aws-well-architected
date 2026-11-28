import { createContext, useContext, useState, type ReactNode } from 'react';
import {
  PROVIDER_HOSPITALS,
  INITIAL_PROVIDER_LEADS,
  INITIAL_PROVIDER_QUOTES,
  INITIAL_PROVIDER_APPOINTMENTS,
  PROVIDER_STATS,
  type HospitalInfo,
  type ProviderLead,
  type ProviderQuote,
  type ProviderAppointment,
  type LeadStatus,
} from './providerMockData';

interface ProviderContextType {
  activeHospital: HospitalInfo;
  hospitals: HospitalInfo[];
  setActiveHospital: (hospital: HospitalInfo) => void;
  leads: ProviderLead[];
  quotes: ProviderQuote[];
  appointments: ProviderAppointment[];
  stats: typeof PROVIDER_STATS;
  selectedLeadForQuote: ProviderLead | null;
  setSelectedLeadForQuote: (lead: ProviderLead | null) => void;
  updateLeadStatus: (caseId: string, status: LeadStatus) => void;
  addQuote: (quote: ProviderQuote) => void;
  updateAppointmentStatus: (appointmentId: string, status: ProviderAppointment['status']) => void;
  unreadLeadsCount: number;
}

const ProviderContext = createContext<ProviderContextType | undefined>(undefined);

export function ProviderContextProvider({ children }: { children: ReactNode }) {
  const [activeHospital, setActiveHospital] = useState<HospitalInfo>(PROVIDER_HOSPITALS[0]);
  const [leads, setLeads] = useState<ProviderLead[]>(INITIAL_PROVIDER_LEADS);
  const [quotes, setQuotes] = useState<ProviderQuote[]>(INITIAL_PROVIDER_QUOTES);
  const [appointments, setAppointments] = useState<ProviderAppointment[]>(INITIAL_PROVIDER_APPOINTMENTS);
  const [selectedLeadForQuote, setSelectedLeadForQuote] = useState<ProviderLead | null>(null);

  const unreadLeadsCount = leads.filter(
    (l) => l.status === 'new_lead' || l.status === 'brief_reviewed'
  ).length;

  const updateLeadStatus = (caseId: string, status: LeadStatus) => {
    setLeads((prev) =>
      prev.map((lead) => (lead.caseId === caseId ? { ...lead, status } : lead))
    );
  };

  const addQuote = (quote: ProviderQuote) => {
    setQuotes((prev) => [quote, ...prev]);
    updateLeadStatus(quote.caseId, 'quote_sent');
  };

  const updateAppointmentStatus = (
    appointmentId: string,
    status: ProviderAppointment['status']
  ) => {
    setAppointments((prev) =>
      prev.map((apt) => (apt.appointmentId === appointmentId ? { ...apt, status } : apt))
    );
  };

  return (
    <ProviderContext.Provider
      value={{
        activeHospital,
        hospitals: PROVIDER_HOSPITALS,
        setActiveHospital,
        leads,
        quotes,
        appointments,
        stats: PROVIDER_STATS,
        selectedLeadForQuote,
        setSelectedLeadForQuote,
        updateLeadStatus,
        addQuote,
        updateAppointmentStatus,
        unreadLeadsCount,
      }}
    >
      {children}
    </ProviderContext.Provider>
  );
}

export function useProviderContext() {
  const context = useContext(ProviderContext);
  if (!context) {
    throw new Error('useProviderContext must be used within a ProviderContextProvider');
  }
  return context;
}
