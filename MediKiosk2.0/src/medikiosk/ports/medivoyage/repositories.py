"""MediVoyage repository and infrastructure port interfaces.

All repository and gateway methods are async and defined using Protocol.
Domain services depend on these ports, never directly on adapters.
"""

from __future__ import annotations

from datetime import datetime
from typing import Protocol, runtime_checkable
from uuid import UUID

from medikiosk.domain.contracts.medivoyage import (
    AftercarePlan,
    Booking,
    BookingStatus,
    CaseBrief,
    CaseStatus,
    ConsentSharingRule,
    Consultation,
    ConsultationStatus,
    CurrencyConversionResult,
    Destination,
    MedicalCase,
    MedicalDocument,
    Message,
    MessageThread,
    ModerationStatus,
    NotificationMessage,
    PatientAccount,
    PaymentIntent,
    PaymentMethod,
    PaymentRefund,
    PaymentTransaction,
    ProviderMatch,
    ProviderProfile,
    ProviderQuote,
    QualificationResult,
    QuoteComparisonResult,
    QuoteStatus,
    Review,
    Treatment,
    TreatmentCategory,
)


@runtime_checkable
class PatientAccountRepository(Protocol):
    """Port for PatientAccount persistence."""

    async def save(self, account: PatientAccount) -> PatientAccount:
        """Create or update a patient account."""
        ...

    async def get_by_id(self, patient_id: UUID) -> PatientAccount | None:
        """Fetch patient account by unique ID."""
        ...

    async def get_by_email(self, email: str) -> PatientAccount | None:
        """Fetch patient account by email."""
        ...

    async def update_last_login(self, patient_id: UUID, last_login_at: datetime) -> None:
        """Update last login timestamp."""
        ...


@runtime_checkable
class MedicalCaseRepository(Protocol):
    """Port for MedicalCase persistence."""

    async def save(self, case: MedicalCase) -> MedicalCase:
        """Create or update a medical case."""
        ...

    async def get_by_id(self, case_id: UUID) -> MedicalCase | None:
        """Fetch a medical case by ID."""
        ...

    async def list_by_patient(self, patient_id: UUID) -> list[MedicalCase]:
        """List all cases filed by a given patient."""
        ...

    async def list_by_status(self, status: CaseStatus) -> list[MedicalCase]:
        """List cases matching a lifecycle status."""
        ...

    async def update_status(self, case_id: UUID, status: CaseStatus) -> MedicalCase | None:
        """Transition case status."""
        ...


@runtime_checkable
class ProviderProfileRepository(Protocol):
    """Port for ProviderProfile persistence."""

    async def save(self, profile: ProviderProfile) -> ProviderProfile:
        """Create or update a provider profile."""
        ...

    async def get_by_id(self, provider_id: UUID) -> ProviderProfile | None:
        """Fetch provider profile by ID."""
        ...

    async def get_by_slug(self, slug: str) -> ProviderProfile | None:
        """Fetch provider profile by unique SEO slug."""
        ...

    async def list_all(
        self, country: str | None = None, specialty: str | None = None
    ) -> list[ProviderProfile]:
        """List provider profiles with optional country or specialty filtering."""
        ...

    async def search(self, query: str, country: str | None = None) -> list[ProviderProfile]:
        """Search providers by keyword in name, city, or specialties."""
        ...


@runtime_checkable
class QuoteRepository(Protocol):
    """Port for ProviderQuote persistence."""

    async def save(self, quote: ProviderQuote) -> ProviderQuote:
        """Create or update a quote."""
        ...

    async def get_by_id(self, quote_id: UUID) -> ProviderQuote | None:
        """Fetch quote by ID."""
        ...

    async def list_by_case(self, case_id: UUID) -> list[ProviderQuote]:
        """List all quotes received for a medical case."""
        ...

    async def list_by_provider(self, provider_id: UUID) -> list[ProviderQuote]:
        """List all quotes submitted by a hospital provider."""
        ...

    async def update_status(self, quote_id: UUID, status: QuoteStatus) -> ProviderQuote | None:
        """Update quote acceptance/rejection status."""
        ...


@runtime_checkable
class BookingRepository(Protocol):
    """Port for Booking persistence."""

    async def save(self, booking: Booking) -> Booking:
        """Create or update a booking."""
        ...

    async def get_by_id(self, booking_id: UUID) -> Booking | None:
        """Fetch booking by ID."""
        ...

    async def get_by_case(self, case_id: UUID) -> Booking | None:
        """Fetch booking associated with a medical case."""
        ...

    async def list_by_patient(self, patient_id: UUID) -> list[Booking]:
        """List bookings for a patient."""
        ...

    async def list_by_provider(self, provider_id: UUID) -> list[Booking]:
        """List bookings for a provider."""
        ...

    async def update_status(self, booking_id: UUID, status: BookingStatus) -> Booking | None:
        """Update booking status."""
        ...


@runtime_checkable
class ConsultationRepository(Protocol):
    """Port for Consultation persistence."""

    async def save(self, consultation: Consultation) -> Consultation:
        """Create or update a consultation."""
        ...

    async def get_by_id(self, consultation_id: UUID) -> Consultation | None:
        """Fetch consultation by ID."""
        ...

    async def list_by_case(self, case_id: UUID) -> list[Consultation]:
        """List all consultations scheduled for a case."""
        ...

    async def list_by_doctor(self, doctor_id: UUID) -> list[Consultation]:
        """List all consultations assigned to a doctor."""
        ...

    async def list_by_patient(self, patient_id: UUID) -> list[Consultation]:
        """List all consultations for a patient."""
        ...

    async def update_status(
        self, consultation_id: UUID, status: ConsultationStatus
    ) -> Consultation | None:
        """Update consultation status."""
        ...


@runtime_checkable
class ReviewRepository(Protocol):
    """Port for Review persistence and moderation."""

    async def save(self, review: Review) -> Review:
        """Save a new review."""
        ...

    async def get_by_id(self, review_id: UUID) -> Review | None:
        """Fetch review by ID."""
        ...

    async def list_by_provider(self, provider_id: UUID) -> list[Review]:
        """List published reviews for a provider."""
        ...

    async def list_by_doctor(self, doctor_id: UUID) -> list[Review]:
        """List published reviews for a specific doctor."""
        ...

    async def list_by_case(self, case_id: UUID) -> list[Review]:
        """List reviews associated with a case."""
        ...

    async def moderate_review(self, review_id: UUID, status: ModerationStatus) -> Review | None:
        """Update moderation status of a review."""
        ...


@runtime_checkable
class MessagingRepository(Protocol):
    """Port for MessageThread and Message persistence."""

    async def save_thread(self, thread: MessageThread) -> MessageThread:
        """Create or update a message thread."""
        ...

    async def get_thread_by_id(self, thread_id: UUID) -> MessageThread | None:
        """Fetch message thread by ID."""
        ...

    async def get_thread_by_case(self, case_id: UUID) -> MessageThread | None:
        """Fetch message thread for a case."""
        ...

    async def save_message(self, message: Message) -> Message:
        """Persist a new message."""
        ...

    async def list_messages_by_thread(self, thread_id: UUID) -> list[Message]:
        """List messages in a thread in chronological order."""
        ...

    async def mark_thread_messages_read(self, thread_id: UUID, reader_id: UUID) -> int:
        """Mark unread messages in thread as read."""
        ...


@runtime_checkable
class TreatmentCatalogueRepository(Protocol):
    """Port for Treatment and Destination catalogue persistence."""

    async def save_treatment(self, treatment: Treatment) -> Treatment:
        """Save a treatment definition."""
        ...

    async def get_treatment_by_id(self, treatment_id: str) -> Treatment | None:
        """Fetch treatment by ID."""
        ...

    async def get_treatment_by_slug(self, slug: str) -> Treatment | None:
        """Fetch treatment by slug."""
        ...

    async def list_treatments(self, category: TreatmentCategory | None = None) -> list[Treatment]:
        """List treatments, optionally filtered by category."""
        ...

    async def save_destination(self, destination: Destination) -> Destination:
        """Save a destination country."""
        ...

    async def get_destination_by_code(self, country_code: str) -> Destination | None:
        """Fetch destination by country code (e.g. 'IN', 'TH')."""
        ...

    async def get_destination_by_slug(self, slug: str) -> Destination | None:
        """Fetch destination by slug."""
        ...

    async def list_destinations(self) -> list[Destination]:
        """List all available destination countries."""
        ...


@runtime_checkable
class DestinationRepository(Protocol):
    """Dedicated port for destination country directory."""

    async def save(self, destination: Destination) -> Destination:
        """Save destination."""
        ...

    async def get_by_code(self, country_code: str) -> Destination | None:
        """Fetch destination by country code."""
        ...

    async def get_by_slug(self, slug: str) -> Destination | None:
        """Fetch destination by slug."""
        ...

    async def list_all(self) -> list[Destination]:
        """List all available destination countries."""
        ...


@runtime_checkable
class NotificationPort(Protocol):
    """Port for multi-channel notification dispatch."""

    async def send_notification(self, message: NotificationMessage) -> NotificationMessage:
        """Dispatch a notification via configured channel."""
        ...

    async def list_by_recipient(self, recipient_id: UUID) -> list[NotificationMessage]:
        """List all notifications sent or queued for a user."""
        ...

    async def get_by_id(self, notification_id: UUID) -> NotificationMessage | None:
        """Retrieve notification message by ID."""
        ...


@runtime_checkable
class CurrencyExchangePort(Protocol):
    """Port for currency conversion and exchange rate lookups."""

    async def get_rate(self, base_currency: str, target_currency: str) -> float:
        """Get exchange rate between base and target currency."""
        ...

    async def convert_currency(
        self,
        amount: float,
        base_currency: str,
        target_currency: str,
        timestamp: datetime | None = None,
    ) -> CurrencyConversionResult:
        """Convert monetary amount to target currency."""
        ...

    async def get_supported_currencies(self) -> list[str]:
        """List supported ISO currency codes."""
        ...


@runtime_checkable
class MedicalRecordVaultPort(Protocol):
    """Port for secure encrypted clinical record storage and consent-governed retrieval."""

    async def store_document(
        self, document: MedicalDocument, content_bytes: bytes
    ) -> MedicalDocument:
        """Store an encrypted document and its binary payload."""
        ...

    async def get_document_metadata(self, document_id: UUID) -> MedicalDocument | None:
        """Fetch document metadata without decrypting content."""
        ...

    async def retrieve_document_content(
        self,
        document_id: UUID,
        requester_id: UUID,
        is_provider: bool = False,
        access_type: str = "view",
    ) -> bytes | None:
        """Retrieve and decrypt document content if consent authorization permits."""
        ...

    async def list_documents_by_patient(self, patient_id: UUID) -> list[MedicalDocument]:
        """List all documents owned by a patient."""
        ...

    async def list_documents_by_case(self, case_id: UUID) -> list[MedicalDocument]:
        """List all documents attached to a medical case."""
        ...

    async def add_sharing_rule(self, rule: ConsentSharingRule) -> ConsentSharingRule:
        """Attach a new consent sharing rule to a vaulted document."""
        ...

    async def revoke_sharing_rule(self, rule_id: UUID) -> bool:
        """Revoke a consent sharing rule immediately."""
        ...

    async def delete_document(self, document_id: UUID) -> bool:
        """Purge a document from vault."""
        ...


@runtime_checkable
class PaymentGatewayPort(Protocol):
    """Port for idempotent cross-border payment gateway operations."""

    async def create_payment_intent(
        self,
        booking_id: UUID,
        patient_id: UUID,
        amount: float,
        currency: str,
        idempotency_key: str,
    ) -> PaymentIntent:
        """Create an idempotent payment intent."""
        ...

    async def capture_payment(
        self,
        intent_id: UUID,
        payment_method: PaymentMethod,
        payment_method_token: str,
    ) -> PaymentTransaction:
        """Capture and settle funds against an authorized payment intent."""
        ...

    async def refund_payment(
        self,
        transaction_id: UUID,
        amount: float | None = None,
        reason: str = "",
    ) -> PaymentRefund:
        """Process a full or partial refund for a settled transaction."""
        ...

    async def verify_webhook_signature(
        self,
        payload: bytes,
        signature_header: str,
    ) -> bool:
        """Verify the cryptographic authenticity of an incoming gateway webhook payload."""
        ...


@runtime_checkable
class AftercareRepository(Protocol):
    """Port for AftercarePlan persistence."""

    async def save(self, plan: AftercarePlan) -> AftercarePlan:
        """Create or update an aftercare recovery plan."""
        ...

    async def get_by_id(self, plan_id: UUID) -> AftercarePlan | None:
        """Fetch aftercare plan by plan ID."""
        ...

    async def get_by_case(self, case_id: UUID) -> AftercarePlan | None:
        """Fetch aftercare plan for a case."""
        ...


@runtime_checkable
class QualificationEnginePort(Protocol):
    """Port for AI-assisted clinical qualification."""

    async def qualify_case(
        self, case: MedicalCase, docs: list[MedicalDocument]
    ) -> QualificationResult:
        """Run qualification, completeness, feasibility, and urgency scoring."""
        ...

    async def generate_case_brief(
        self, case: MedicalCase, docs: list[MedicalDocument] | None = None
    ) -> CaseBrief:
        """Generate anonymized clinical case brief."""
        ...


@runtime_checkable
class ProviderMatchingPort(Protocol):
    """Port for AI-assisted provider matching."""

    async def match_providers(
        self, case: MedicalCase, providers: list[ProviderProfile]
    ) -> list[ProviderMatch]:
        """Rank and score candidate providers for a case."""
        ...

    async def explain_match(self, match: ProviderMatch) -> str:
        """Generate a clinical and logistical rationale for the match."""
        ...


@runtime_checkable
class QuoteComparisonPort(Protocol):
    """Port for multi-provider quote comparison analysis."""

    async def compare_quotes(
        self, quotes: list[ProviderQuote], target_currency: str = "USD"
    ) -> QuoteComparisonResult:
        """Normalize and analyze quotes across providers."""
        ...
