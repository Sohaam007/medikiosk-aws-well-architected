import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

export type CaseStatus =
  | 'draft'
  | 'submitted'
  | 'qualifying'
  | 'qualified'
  | 'matching'
  | 'matched'
  | 'quoting'
  | 'quotes_received'
  | 'provider_selected'
  | 'booking_pending'
  | 'booked'
  | 'consultation_scheduled'
  | 'consultation_completed'
  | 'travel_planning'
  | 'in_treatment'
  | 'discharged'
  | 'aftercare'
  | 'completed'
  | 'cancelled'
  | 'on_hold';

export type BookingStatus = 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
import {
  INITIAL_PATIENT_PROFILE,
  INITIAL_VAULT_DOCUMENTS,
  INITIAL_HOSPITAL_QUOTES,
  INITIAL_PATIENT_CASES,
  INITIAL_MESSAGES,
  INITIAL_MEDICATIONS,
  INITIAL_MILESTONES,
  type PatientProfile,
  type VaultDocument,
  type HospitalQuoteItem,
  type PatientCase,
  type ChatMessage,
  type MedicationSchedule,
  type RecoveryMilestone,
} from './patientMockData';

export interface ConciergeAddon {
  id: string;
  title: string;
  costUsd: number;
  description: string;
  included: boolean;
}

export interface BookingState {
  bookingId: string;
  quoteId: string;
  hospitalName: string;
  doctorName: string;
  treatmentTitle: string;
  baseCostUsd: number;
  addons: ConciergeAddon[];
  totalCostUsd: number;
  escrowDepositUsd: number;
  status: BookingStatus;
  escrowTransactionId: string;
  isPaid: boolean;
  paidAt?: string;
  admissionDate: string;
}

export interface PatientNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: 'quote' | 'consultation' | 'message' | 'alert' | 'veto';
  actionUrl?: string;
}

export interface ClinicalVetoState {
  active: boolean;
  reason: string;
  detectedAt: string;
  vitalSigns: Record<string, string | number>;
  recommendedAction: string;
}

interface PatientContextType {
  profile: PatientProfile;
  updateProfile: (updates: Partial<PatientProfile>) => void;
  cases: PatientCase[];
  activeCaseId: string;
  activeCase: PatientCase;
  setActiveCaseId: (id: string) => void;
  updateCaseStatus: (caseId: string, status: CaseStatus) => void;
  createNewCase: (caseData: Partial<PatientCase>) => string;
  vaultDocuments: VaultDocument[];
  addVaultDocument: (doc: VaultDocument) => void;
  toggleConsentRule: (
    docId: string,
    ruleKey: 'allowHospitals' | 'allowAiQualification' | 'allowTeleconsult'
  ) => void;
  quotes: HospitalQuoteItem[];
  selectedQuoteId: string;
  setSelectedQuoteId: (id: string) => void;
  selectedQuote: HospitalQuoteItem;
  messages: ChatMessage[];
  sendMessage: (content: string, attachmentName?: string, attachmentSize?: string) => void;
  medications: MedicationSchedule[];
  toggleMedicationTaken: (id: string) => void;
  milestones: RecoveryMilestone[];
  toggleMilestoneStatus: (id: string) => void;
  booking: BookingState;
  updateBookingAddons: (addons: ConciergeAddon[]) => void;
  confirmBookingDeposit: () => void;
  notifications: PatientNotification[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clinicalVeto: ClinicalVetoState | null;
  triggerClinicalVeto: (
    reason: string,
    vitals?: Record<string, string | number>,
    action?: string
  ) => void;
  clearClinicalVeto: () => void;
}

const PatientContext = createContext<PatientContextType | undefined>(undefined);

const STORAGE_KEY_PREFIX = 'medivoyage_patient_';

export function PatientProvider({ children }: { children: ReactNode }) {
  // Profile
  const [profile, setProfile] = useState<PatientProfile>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}profile`);
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return INITIAL_PATIENT_PROFILE;
  });

  const updateProfile = (updates: Partial<PatientProfile>) => {
    setProfile((prev) => {
      const updated = { ...prev, ...updates };
      try {
        localStorage.setItem(`${STORAGE_KEY_PREFIX}profile`, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  };

  // Cases
  const [cases, setCases] = useState<PatientCase[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}cases`);
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return INITIAL_PATIENT_CASES;
  });

  const [activeCaseId, setActiveCaseId] = useState<string>(() => cases[0]?.id ?? 'CAS-2026-9042');

  const activeCase = cases.find((c) => c.id === activeCaseId) ?? cases[0] ?? INITIAL_PATIENT_CASES[0];

  const updateCaseStatus = (caseId: string, status: CaseStatus) => {
    setCases((prev) =>
      prev.map((c) => (c.id === caseId ? { ...c, status } : c))
    );
  };

  const createNewCase = (caseData: Partial<PatientCase>): string => {
    const newId = `CAS-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const newCase: PatientCase = {
      id: newId,
      conditionTitle: caseData.conditionTitle || 'Cardiovascular Consultation & Evaluation',
      specialty: caseData.specialty || 'Cardiology',
      status: 'submitted',
      createdAt: new Date().toISOString(),
      targetDestination: caseData.targetDestination || 'India / Thailand',
      estimatedCostRange: caseData.estimatedCostRange || { min: 7000, max: 10000 },
      assignedDoctor: 'Matched Clinical Review Panel',
      assignedHospital: 'JCI Accredited Partner Hospital',
      quotesReceivedCount: 0,
      recordsCount: caseData.recordsCount || 1,
      targetTravelDate: caseData.targetTravelDate || '2026-12-15',
      urgency: 'routine',
    };
    setCases((prev) => [newCase, ...prev]);
    setActiveCaseId(newId);
    return newId;
  };

  // Vault Documents
  const [vaultDocuments, setVaultDocuments] = useState<VaultDocument[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}vault`);
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return INITIAL_VAULT_DOCUMENTS;
  });

  const addVaultDocument = (doc: VaultDocument) => {
    setVaultDocuments((prev) => [doc, ...prev]);
  };

  const toggleConsentRule = (
    docId: string,
    ruleKey: 'allowHospitals' | 'allowAiQualification' | 'allowTeleconsult'
  ) => {
    setVaultDocuments((prev) =>
      prev.map((doc) => {
        if (doc.id === docId) {
          return {
            ...doc,
            consentSharing: {
              ...doc.consentSharing,
              [ruleKey]: !doc.consentSharing[ruleKey],
            },
          };
        }
        return doc;
      })
    );
  };

  // Quotes
  const [quotes] = useState<HospitalQuoteItem[]>(INITIAL_HOSPITAL_QUOTES);
  const [selectedQuoteId, setSelectedQuoteId] = useState<string>(
    INITIAL_HOSPITAL_QUOTES[0].id
  );

  const selectedQuote =
    quotes.find((q) => q.id === selectedQuoteId) ?? INITIAL_HOSPITAL_QUOTES[0];

  // Messages
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}messages`);
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return INITIAL_MESSAGES;
  });

  const sendMessage = (content: string, attachmentName?: string, attachmentSize?: string) => {
    const newMsg: ChatMessage = {
      id: `MSG-${Date.now()}`,
      sender: 'patient',
      senderName: profile.name,
      timestamp: new Date().toISOString(),
      content,
      attachmentName,
      attachmentSize,
      isRead: true,
    };

    setMessages((prev) => [...prev, newMsg]);

    // Simulated auto-acknowledgement from coordinator after 1.5 seconds
    setTimeout(() => {
      const replyMsg: ChatMessage = {
        id: `MSG-${Date.now() + 1}`,
        sender: 'coordinator',
        senderName: 'Elena Rostova (Apollo International Coordinator)',
        timestamp: new Date().toISOString(),
        content: `Thank you Mr. Vance. I have received your message regarding: "${content.substring(0, 40)}${
          content.length > 40 ? '...' : ''
        }". Our clinical desk is reviewing it immediately.`,
        isRead: false,
      };
      setMessages((prev) => [...prev, replyMsg]);
    }, 1500);
  };

  // Medications
  const [medications, setMedications] = useState<MedicationSchedule[]>(INITIAL_MEDICATIONS);

  const toggleMedicationTaken = (id: string) => {
    setMedications((prev) =>
      prev.map((med) => {
        if (med.id === id) {
          const nextTaken = !med.takenToday;
          return {
            ...med,
            takenToday: nextTaken,
            historyDays: [
              ...med.historyDays.slice(0, -1),
              { date: new Date().toISOString().split('T')[0], taken: nextTaken },
            ],
          };
        }
        return med;
      })
    );
  };

  // Recovery Milestones
  const [milestones, setMilestones] = useState<RecoveryMilestone[]>(INITIAL_MILESTONES);

  const toggleMilestoneStatus = (id: string) => {
    setMilestones((prev) =>
      prev.map((ms) => {
        if (ms.id === id) {
          const nextStatus =
            ms.status === 'completed'
              ? 'pending'
              : ms.status === 'pending'
              ? 'in_progress'
              : 'completed';
          return { ...ms, status: nextStatus };
        }
        return ms;
      })
    );
  };

  // Booking & Escrow
  const [booking, setBooking] = useState<BookingState>({
    bookingId: 'BKG-2026-8819',
    quoteId: INITIAL_HOSPITAL_QUOTES[0].id,
    hospitalName: INITIAL_HOSPITAL_QUOTES[0].hospitalName,
    doctorName: INITIAL_HOSPITAL_QUOTES[0].doctorName,
    treatmentTitle: 'Minimally Invasive CABG (MIDCAB) Revascularization Package',
    baseCostUsd: INITIAL_HOSPITAL_QUOTES[0].totalCostUsd,
    addons: [
      {
        id: 'addon-visa',
        title: 'Priority Medical Visa Concierge',
        costUsd: 150,
        description: 'Direct submission to Ministry of External Affairs with certified hospital endorsement letter',
        included: true,
      },
      {
        id: 'addon-transfer',
        title: 'VIP Airport Transfer with Escort Nurse',
        costUsd: 180,
        description: 'Private temperature-controlled ambulance / Mercedes Van from Chennai International Airport',
        included: true,
      },
      {
        id: 'addon-interpreter',
        title: 'Professional Medical Interpreter (Dedicated 24/7)',
        costUsd: 200,
        description: 'Dedicated English/Russian/Arabic clinical translator assisting bedside consultations',
        included: false,
      },
      {
        id: 'addon-resort',
        title: 'Post-Op 4-Night Recovery Suite at Partner Seaside Resort',
        costUsd: 650,
        description: 'Five-star convalescence with on-call doctor, low-sodium organic chef dining, and companion access',
        included: false,
      },
    ],
    totalCostUsd: 7530, // 7200 + 150 + 180
    escrowDepositUsd: 1500, // 20% refundable deposit
    status: 'deposit_paid' as BookingStatus,
    escrowTransactionId: 'ESC-2026-USDT-99410',
    isPaid: true,
    paidAt: '2026-11-16T12:00:00Z',
    admissionDate: '2026-12-05',
  });

  const updateBookingAddons = (addons: ConciergeAddon[]) => {
    setBooking((prev) => {
      const addonsTotal = addons.filter((a) => a.included).reduce((acc, curr) => acc + curr.costUsd, 0);
      const total = prev.baseCostUsd + addonsTotal;
      const deposit = Math.round(total * 0.2); // 20% escrow deposit
      return {
        ...prev,
        addons,
        totalCostUsd: total,
        escrowDepositUsd: deposit,
      };
    });
  };

  const confirmBookingDeposit = () => {
    setBooking((prev) => ({
      ...prev,
      isPaid: true,
      status: 'deposit_paid' as BookingStatus,
      paidAt: new Date().toISOString(),
      escrowTransactionId: `ESC-2026-TXN-${Math.floor(100000 + Math.random() * 900000)}`,
    }));
    updateCaseStatus(activeCaseId, 'booked');
  };

  // Notifications
  const [notifications, setNotifications] = useState<PatientNotification[]>([
    {
      id: 'notif-1',
      title: '3 Hospital Quotes Received',
      message: 'Apollo Hospitals, Bumrungrad International, and Memorial Şişli have sent competitive quotes.',
      time: '10 mins ago',
      read: false,
      type: 'quote',
      actionUrl: '/medivoyage/patient/quotes',
    },
    {
      id: 'notif-2',
      title: 'Teleconsultation Tomorrow at 14:00 UTC',
      message: 'Dr. Rajesh Sharma (Lead Surgeon) confirmed pre-travel surgical consultation.',
      time: '2 hours ago',
      read: false,
      type: 'consultation',
      actionUrl: '/medivoyage/patient/consultations',
    },
    {
      id: 'notif-3',
      title: 'Diagnostic CT Angiogram Verified',
      message: 'Zero-PHI Vault successfully decrypted and indexed 128-slice CT scan.',
      time: '1 day ago',
      read: true,
      type: 'alert',
      actionUrl: '/medivoyage/patient/records',
    },
  ]);

  const markNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  // Clinical Veto State (Critical clinical safety supremacy)
  const [clinicalVeto, setClinicalVeto] = useState<ClinicalVetoState | null>(null);

  const triggerClinicalVeto = (
    reason: string,
    vitals?: Record<string, string | number>,
    action?: string
  ) => {
    const vetoState: ClinicalVetoState = {
      active: true,
      reason,
      detectedAt: new Date().toISOString(),
      vitalSigns: vitals || {
        NEWS2_Score: 8,
        Systolic_BP: 85,
        Heart_Rate: 128,
        SpO2: '89% on Room Air',
        Cardiac_Enzymes: 'Troponin-T Elevated (0.18 ng/mL)',
      },
      recommendedAction:
        action ||
        'IMMEDIATE CLINICAL VETO: Acute hemodynamic instability / critical myocardial ischemia detected. International elective travel corridor is HALTED. Immediate emergency referral to local cardiac care unit required.',
    };
    setClinicalVeto(vetoState);
    updateCaseStatus(activeCaseId, 'cancelled');

    // Add high-priority emergency notification
    setNotifications((prev) => [
      {
        id: `veto-${Date.now()}`,
        title: '⚠️ CRITICAL CLINICAL VETO ACTIVE',
        message: reason,
        time: 'Just now',
        read: false,
        type: 'veto',
        actionUrl: '/medivoyage/kiosk-bridge',
      },
      ...prev,
    ]);
  };

  const clearClinicalVeto = () => {
    setClinicalVeto(null);
  };

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(`${STORAGE_KEY_PREFIX}cases`, JSON.stringify(cases));
      localStorage.setItem(`${STORAGE_KEY_PREFIX}vault`, JSON.stringify(vaultDocuments));
      localStorage.setItem(`${STORAGE_KEY_PREFIX}messages`, JSON.stringify(messages));
    } catch {
      // ignore
    }
  }, [cases, vaultDocuments, messages]);

  return (
    <PatientContext.Provider
      value={{
        profile,
        updateProfile,
        cases,
        activeCaseId,
        activeCase,
        setActiveCaseId,
        updateCaseStatus,
        createNewCase,
        vaultDocuments,
        addVaultDocument,
        toggleConsentRule,
        quotes,
        selectedQuoteId,
        setSelectedQuoteId,
        selectedQuote,
        messages,
        sendMessage,
        medications,
        toggleMedicationTaken,
        milestones,
        toggleMilestoneStatus,
        booking,
        updateBookingAddons,
        confirmBookingDeposit,
        notifications,
        markNotificationRead,
        markAllNotificationsRead,
        clinicalVeto,
        triggerClinicalVeto,
        clearClinicalVeto,
      }}
    >
      {children}
    </PatientContext.Provider>
  );
}

export function usePatient(): PatientContextType {
  const context = useContext(PatientContext);
  if (!context) {
    throw new Error('usePatient must be used within a PatientProvider');
  }
  return context;
}
