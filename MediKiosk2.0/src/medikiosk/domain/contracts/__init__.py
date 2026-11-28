"""Domain contracts package.

Re-exports all contract types from domain/contracts/.
This is the ONLY import path for domain types across module boundaries.

Usage:
    from medikiosk.domain.contracts import SessionState, IntakeQuestion, TriageAlert

All models are frozen Pydantic v2 models — immutable value objects.
"""

from __future__ import annotations

from medikiosk.domain.contracts.abdm import ABDMPayload
from medikiosk.domain.contracts.assistant import (
    AssistantChatMessage,
    AssistantChatRequest,
    AssistantChatResponse,
    AssistantRole,
    AssistantSender,
    ExplanationFactor,
    ExplanationGenerationRequest,
    ExplanationGenerationResponse,
    RiskBand,
    TypedExplanation,
)
from medikiosk.domain.contracts.audit import AuditEvent, AuditEventType
from medikiosk.domain.contracts.campaign import (
    BatchScreeningItem,
    Campaign,
    CampaignAggregateMetrics,
    CampaignManifest,
    CampaignStatus,
    SyncStatus,
)
from medikiosk.domain.contracts.cardiovascular import (
    CardiovascularScreeningResult,
    ExplanationItem,
    RiskEstimate,
    VesselRisk,
)
from medikiosk.domain.contracts.community import (
    CommunityHospitalProfile,
    CommunityReview,
    CorridorCategory,
    CorridorComparisonSide,
    DistrictCorridorComparison,
    HospitalAISynthesis,
    HospitalCategory,
    VerificationTier,
)
from medikiosk.domain.contracts.consent import (
    ConsentPurpose,
    ConsentRecord,
    VerificationMethod,
)
from medikiosk.domain.contracts.doctor import (
    DoctorAvailabilityStatus,
    DoctorProfile,
    DoctorSeniorityTier,
)
from medikiosk.domain.contracts.document import DocumentScan, DocumentType
from medikiosk.domain.contracts.entity import CodeSystem, EntityType, MedicalEntity
from medikiosk.domain.contracts.eval import EvalResult
from medikiosk.domain.contracts.fhir import FHIRBundle
from medikiosk.domain.contracts.insurance import PMJAYVerificationResult
from medikiosk.domain.contracts.intake import (
    ClinicalDomain,
    IntakeQuestion,
    IntakeResponse,
    IntakeSession,
    QuestionType,
    ResponseSource,
)
from medikiosk.domain.contracts.multidisease import (
    DiseaseExplanationItem,
    DiseaseModality,
    DiseaseRiskEstimate,
    DiseaseScreeningResult,
    ModelSlotInfo,
    MultiDiseaseRiskBand,
    MultiDiseaseScreeningRequest,
    MultiDiseaseScreeningResponse,
)
from medikiosk.domain.contracts.package import HospitalPackage, PackageCategory
from medikiosk.domain.contracts.referral import ReferralRecommendation
from medikiosk.domain.contracts.referral_outcome import (
    ReferralCandidateType,
    ReferralOutcome,
    ReferralOutcomeStatus,
)
from medikiosk.domain.contracts.session import (
    InformantType,
    SessionState,
    SessionStatus,
)
from medikiosk.domain.contracts.summary import ClinicalSummary, SummarySection
from medikiosk.domain.contracts.timeline import (
    ClinicalTimeline,
    EventSource,
    TimelineEvent,
)
from medikiosk.domain.contracts.triage import TriageAlert, TriagePriority
from medikiosk.domain.contracts.voice import VoiceCapture

__all__ = [
    "ABDMPayload",
    "AssistantChatMessage",
    "AssistantChatRequest",
    "AssistantChatResponse",
    "AssistantRole",
    "AssistantSender",
    "AuditEvent",
    "AuditEventType",
    "BatchScreeningItem",
    "Campaign",
    "CampaignAggregateMetrics",
    "CampaignManifest",
    "CampaignStatus",
    "CardiovascularScreeningResult",
    "ClinicalDomain",
    "ClinicalSummary",
    "ClinicalTimeline",
    "CodeSystem",
    "CommunityHospitalProfile",
    "CommunityReview",
    "ConsentPurpose",
    "ConsentRecord",
    "CorridorCategory",
    "CorridorComparisonSide",
    "DiseaseExplanationItem",
    "DiseaseModality",
    "DiseaseRiskEstimate",
    "DiseaseScreeningResult",
    "DistrictCorridorComparison",
    "DoctorAvailabilityStatus",
    "DoctorProfile",
    "DoctorSeniorityTier",
    "DocumentScan",
    "DocumentType",
    "EntityType",
    "EvalResult",
    "EventSource",
    "ExplanationFactor",
    "ExplanationGenerationRequest",
    "ExplanationGenerationResponse",
    "ExplanationItem",
    "FHIRBundle",
    "HospitalAISynthesis",
    "HospitalCategory",
    "HospitalPackage",
    "InformantType",
    "IntakeQuestion",
    "IntakeResponse",
    "IntakeSession",
    "MedicalEntity",
    "ModelSlotInfo",
    "MultiDiseaseRiskBand",
    "MultiDiseaseScreeningRequest",
    "MultiDiseaseScreeningResponse",
    "PMJAYVerificationResult",
    "PackageCategory",
    "QuestionType",
    "ReferralCandidateType",
    "ReferralOutcome",
    "ReferralOutcomeStatus",
    "ReferralRecommendation",
    "ResponseSource",
    "RiskBand",
    "RiskEstimate",
    "SessionState",
    "SessionStatus",
    "SummarySection",
    "SyncStatus",
    "TimelineEvent",
    "TriageAlert",
    "TriagePriority",
    "TypedExplanation",
    "VerificationMethod",
    "VerificationTier",
    "VesselRisk",
    "VoiceCapture",
]
