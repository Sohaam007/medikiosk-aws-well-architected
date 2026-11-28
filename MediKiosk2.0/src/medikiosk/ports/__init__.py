"""Ports package — abstract interface definitions.

Re-exports all port Protocols. Service layer imports from here;
adapters implement these Protocols.
"""

from __future__ import annotations

from medikiosk.ports.abdm import ABDMGateway
from medikiosk.ports.assistant import AssistantPort
from medikiosk.ports.audit import AuditRepository
from medikiosk.ports.cache import CachePort
from medikiosk.ports.campaign import CampaignRepository
from medikiosk.ports.community import CommunityRepository
from medikiosk.ports.database import (
    ABDMRepository,
    ConsentRepository,
    DocumentRepository,
    FHIRRepository,
    ReferralOutcomeRepository,
    SessionRepository,
    SummaryRepository,
)
from medikiosk.ports.doctor import DoctorRepository
from medikiosk.ports.llm import LLMPort
from medikiosk.ports.medivoyage import (
    BookingRepository,
    ConsultationRepository,
    CurrencyExchangePort,
    DestinationRepository,
    MedicalCaseRepository,
    MedicalRecordVaultPort,
    MessagingRepository,
    NotificationPort,
    PatientAccountRepository,
    PaymentGatewayPort,
    ProviderProfileRepository,
    QuoteRepository,
    ReviewRepository,
    TreatmentCatalogueRepository,
)
from medikiosk.ports.ocr_queue import OCRQueuePort
from medikiosk.ports.package import PackageCatalogPort
from medikiosk.ports.screening import CardiovascularScreeningPort
from medikiosk.ports.screening_registry import (
    DiseaseRegistryPort,
    DiseaseScreeningEnginePort,
)
from medikiosk.ports.storage import StoragePort

__all__ = [
    "ABDMGateway",
    "ABDMRepository",
    "AssistantPort",
    "AuditRepository",
    "BookingRepository",
    "CachePort",
    "CampaignRepository",
    "CardiovascularScreeningPort",
    "CommunityRepository",
    "ConsentRepository",
    "ConsultationRepository",
    "CurrencyExchangePort",
    "DestinationRepository",
    "DiseaseRegistryPort",
    "DiseaseScreeningEnginePort",
    "DoctorRepository",
    "DocumentRepository",
    "FHIRRepository",
    "LLMPort",
    "MedicalCaseRepository",
    "MedicalRecordVaultPort",
    "MessagingRepository",
    "NotificationPort",
    "OCRQueuePort",
    "PackageCatalogPort",
    "PatientAccountRepository",
    "PaymentGatewayPort",
    "ProviderProfileRepository",
    "QuoteRepository",
    "ReferralOutcomeRepository",
    "ReviewRepository",
    "SessionRepository",
    "StoragePort",
    "SummaryRepository",
    "TreatmentCatalogueRepository",
]
