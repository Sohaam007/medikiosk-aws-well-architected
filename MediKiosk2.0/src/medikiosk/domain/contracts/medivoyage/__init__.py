"""MediVoyage domain contracts package."""

from medikiosk.domain.contracts.medivoyage.aftercare import (
    AftercarePlan,
    FollowUpMilestone,
    MedicationItem,
)
from medikiosk.domain.contracts.medivoyage.booking import (
    VALID_BOOKING_TRANSITIONS,
    Booking,
    BookingStatus,
    ChecklistItem,
    TravelService,
    can_transition_booking,
    validate_booking_transition,
)
from medikiosk.domain.contracts.medivoyage.consultation import (
    VALID_CONSULTATION_TRANSITIONS,
    Consultation,
    ConsultationMode,
    ConsultationStatus,
    can_transition_consultation,
    validate_consultation_transition,
)
from medikiosk.domain.contracts.medivoyage.currency import (
    CurrencyConversionResult,
    CurrencyRate,
    SupportedCurrency,
)
from medikiosk.domain.contracts.medivoyage.destination import (
    Destination,
)
from medikiosk.domain.contracts.medivoyage.matching import (
    ProviderMatch,
)
from medikiosk.domain.contracts.medivoyage.medical_case import (
    VALID_CASE_TRANSITIONS,
    BudgetRange,
    CaseBrief,
    CaseStatus,
    MedicalCase,
    UrgencyLevel,
    can_transition,
    validate_case_transition,
)
from medikiosk.domain.contracts.medivoyage.medical_record_vault import (
    ConsentSharingRule,
    DocumentType,
    MedicalDocument,
)
from medikiosk.domain.contracts.medivoyage.messaging import (
    Message,
    MessageThread,
    SenderRole,
)
from medikiosk.domain.contracts.medivoyage.notification import (
    NotificationChannel,
    NotificationMessage,
    NotificationStatus,
)
from medikiosk.domain.contracts.medivoyage.patient_account import (
    ConsentPreferences,
    EmergencyContact,
    PatientAccount,
)
from medikiosk.domain.contracts.medivoyage.payment import (
    PaymentIntent,
    PaymentMethod,
    PaymentRefund,
    PaymentStatus,
    PaymentTransaction,
)
from medikiosk.domain.contracts.medivoyage.provider import (
    ProviderAccreditation,
    ProviderProfile,
    ProviderType,
)
from medikiosk.domain.contracts.medivoyage.qualification import (
    CompletenessAssessment,
    FeasibilityAssessment,
    QualificationResult,
    UrgencyAssessment,
)
from medikiosk.domain.contracts.medivoyage.quote import (
    VALID_QUOTE_TRANSITIONS,
    ProviderQuote,
    QuoteLineItem,
    QuoteStatus,
    can_transition_quote,
    validate_quote_transition,
)
from medikiosk.domain.contracts.medivoyage.quote_comparison import (
    NormalizedLineItem,
    NormalizedQuote,
    QuoteComparisonResult,
)
from medikiosk.domain.contracts.medivoyage.review import (
    AggregateRating,
    ModerationStatus,
    Review,
)
from medikiosk.domain.contracts.medivoyage.search import (
    UnifiedSearchResults,
)
from medikiosk.domain.contracts.medivoyage.treatment_catalogue import (
    CostRange,
    Treatment,
    TreatmentCategory,
)

__all__ = [
    "VALID_BOOKING_TRANSITIONS",
    "VALID_CASE_TRANSITIONS",
    "VALID_CONSULTATION_TRANSITIONS",
    "VALID_QUOTE_TRANSITIONS",
    "AftercarePlan",
    "AggregateRating",
    "Booking",
    "BookingStatus",
    "BudgetRange",
    "CaseBrief",
    "CaseStatus",
    "ChecklistItem",
    "CompletenessAssessment",
    "ConsentPreferences",
    "ConsentSharingRule",
    "Consultation",
    "ConsultationMode",
    "ConsultationStatus",
    "CostRange",
    "CurrencyConversionResult",
    "CurrencyRate",
    "Destination",
    "DocumentType",
    "EmergencyContact",
    "FeasibilityAssessment",
    "FollowUpMilestone",
    "MedicalCase",
    "MedicalDocument",
    "MedicationItem",
    "Message",
    "MessageThread",
    "ModerationStatus",
    "NormalizedLineItem",
    "NormalizedQuote",
    "NotificationChannel",
    "NotificationMessage",
    "NotificationStatus",
    "PatientAccount",
    "PaymentIntent",
    "PaymentMethod",
    "PaymentRefund",
    "PaymentStatus",
    "PaymentTransaction",
    "ProviderAccreditation",
    "ProviderMatch",
    "ProviderProfile",
    "ProviderQuote",
    "ProviderType",
    "QualificationResult",
    "QuoteComparisonResult",
    "QuoteLineItem",
    "QuoteStatus",
    "Review",
    "SenderRole",
    "SupportedCurrency",
    "TravelService",
    "Treatment",
    "TreatmentCategory",
    "UnifiedSearchResults",
    "UrgencyAssessment",
    "UrgencyLevel",
    "can_transition",
    "can_transition_booking",
    "can_transition_consultation",
    "can_transition_quote",
    "validate_booking_transition",
    "validate_case_transition",
    "validate_consultation_transition",
    "validate_quote_transition",
]
