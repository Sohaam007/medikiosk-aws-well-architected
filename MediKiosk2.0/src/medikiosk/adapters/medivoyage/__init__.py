"""MediVoyage adapters package."""

from medikiosk.adapters.medivoyage.mock_adapters import (
    MockAftercareRepository,
    MockBookingRepository,
    MockConsultationRepository,
    MockCurrencyExchangeAdapter,
    MockDestinationRepository,
    MockMedicalCaseRepository,
    MockMedicalRecordVaultAdapter,
    MockMessagingRepository,
    MockNotificationAdapter,
    MockPatientAccountRepository,
    MockPaymentGatewayAdapter,
    MockProviderProfileRepository,
    MockQuoteRepository,
    MockReviewRepository,
    MockTreatmentCatalogueRepository,
)

__all__ = [
    "MockAftercareRepository",
    "MockBookingRepository",
    "MockConsultationRepository",
    "MockCurrencyExchangeAdapter",
    "MockDestinationRepository",
    "MockMedicalCaseRepository",
    "MockMedicalRecordVaultAdapter",
    "MockMessagingRepository",
    "MockNotificationAdapter",
    "MockPatientAccountRepository",
    "MockPaymentGatewayAdapter",
    "MockProviderProfileRepository",
    "MockQuoteRepository",
    "MockReviewRepository",
    "MockTreatmentCatalogueRepository",
]
