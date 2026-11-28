import type { QueueEntry } from '../../client/types.gen';

export type ClinicianTabId =
  | 'overview'
  | 'live_intake'
  | 'documents'
  | 'patient_profiles'
  | 'integrations'
  | 'care_navigator';

export interface EnrichedQueueItem extends QueueEntry {
  patient_name?: string;
  age?: number;
  gender?: string;
  token_number?: string;
  kiosk_id?: string;
  abha_id?: string;
  chief_complaint?: string;
  language?: string;
  phone_number?: string;
  pmjay_eligible?: boolean;
  chamber_room?: string;
  attended_at?: string;
  risk_score?: number;
  gemini_summary?: string;
  vitals?: {
    spo2: string;
    bp: string;
    pulse: string;
    temp: string;
  };
  checklist?: {
    consent: boolean;
    complaint: boolean;
    red_flag: boolean;
    abha_auth: boolean;
    vitals: boolean;
  };
  timeline?: Array<{
    time: string;
    title: string;
    description: string;
    type: 'neutral' | 'info' | 'alert' | 'success';
  }>;
}

export interface OverviewMetrics {
  intakes_completed: number;
  avg_intake_time: string;
  documents_processed: number;
  red_flags_caught: number;
}

export interface ProcessedDocument {
  id: string;
  patient_name: string;
  session_id: string;
  token_number: string;
  document_type: string;
  scanned_timestamp: string;
  confidence_score: number;
  status: 'verified' | 'flagged' | 'pending';
  extracted_entities: Array<{
    name: string;
    category: 'medication' | 'lab_value' | 'diagnosis' | 'ayush';
    confidence: number;
    code?: string;
  }>;
  summary: string;
  raw_ocr_snippet: string;
}

export interface HistoricalPatientProfile {
  id: string;
  name: string;
  age: number;
  gender: string;
  blood_group: string;
  abha_id: string;
  pmjay_id: string;
  phone: string;
  primary_doctor: string;
  preferred_language: string;
  risk_profile: 'High' | 'Moderate' | 'Low';
  chief_complaint_breakdown: {
    primary: string;
    duration: string;
    severity: string;
    triggers: string;
    associated_symptoms: string[];
    triage_category: string;
  };
  visit_history: Array<{
    date: string;
    department: string;
    doctor: string;
    diagnosis: string;
    rx_summary: string;
    follow_up: string;
  }>;
  soap_ayush_notes: {
    subjective: string;
    objective: string;
    prakriti_assessment: string;
    nadi_pariksha: string;
    assessment: string;
    icd10_code: string;
    namaste_code: string;
    plan: string;
    pathya_apathya: string;
  };
}

export interface IntegrationCard {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  mode: 'local' | 'mock' | 'provider-capable-unverified' | 'planned';
  status: 'operational' | 'paused' | 'degraded';
  gateway: string;
  endpoints: string[];
  tags: string[];
}

export interface ToastNotification {
  id: string;
  type: 'success' | 'info' | 'warning';
  title: string;
  detail: string;
}
