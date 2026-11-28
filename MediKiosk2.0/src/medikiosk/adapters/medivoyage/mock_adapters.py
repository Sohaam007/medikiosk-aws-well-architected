"""Deterministic in-memory mock adapters for MediVoyage repository and vault ports."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import ClassVar
from uuid import UUID, uuid4

from medikiosk.domain.contracts.medivoyage import (
    AftercarePlan,
    Booking,
    BookingStatus,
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
    PaymentStatus,
    PaymentTransaction,
    ProviderProfile,
    ProviderQuote,
    QuoteStatus,
    Review,
    SupportedCurrency,
    Treatment,
    TreatmentCategory,
)


class MockPatientAccountRepository:
    """In-memory deterministic implementation of PatientAccountRepository."""

    def __init__(self) -> None:
        self._accounts: dict[UUID, PatientAccount] = {}

    def clear(self) -> None:
        """Clear all stored accounts."""
        self._accounts.clear()

    async def save(self, account: PatientAccount) -> PatientAccount:
        """Store or update account."""
        self._accounts[account.patient_id] = account
        return account

    async def get_by_id(self, patient_id: UUID) -> PatientAccount | None:
        """Get account by ID."""
        return self._accounts.get(patient_id)

    async def get_by_email(self, email: str) -> PatientAccount | None:
        """Get account by normalized email."""
        norm_email = email.lower().strip()
        for acct in self._accounts.values():
            if acct.email.lower().strip() == norm_email:
                return acct
        return None

    async def update_last_login(self, patient_id: UUID, last_login_at: datetime) -> None:
        """Update last login timestamp."""
        acct = self._accounts.get(patient_id)
        if acct:
            self._accounts[patient_id] = acct.model_copy(update={"last_login_at": last_login_at})


class MockMedicalCaseRepository:
    """In-memory deterministic implementation of MedicalCaseRepository.

    Enforces the 20-stage state machine transition validation rules.
    """

    def __init__(self) -> None:
        self._cases: dict[UUID, MedicalCase] = {}

    def clear(self) -> None:
        """Clear all stored cases."""
        self._cases.clear()

    async def save(self, case: MedicalCase) -> MedicalCase:
        """Store or update a case."""
        self._cases[case.case_id] = case
        return case

    async def get_by_id(self, case_id: UUID) -> MedicalCase | None:
        """Get case by ID."""
        return self._cases.get(case_id)

    async def list_by_patient(self, patient_id: UUID) -> list[MedicalCase]:
        """List cases for a patient ordered by creation time descending."""
        cases = [c for c in self._cases.values() if c.patient_id == patient_id]
        return sorted(cases, key=lambda c: c.created_at, reverse=True)

    async def list_by_status(self, status: CaseStatus) -> list[MedicalCase]:
        """List cases with matching lifecycle status."""
        cases = [c for c in self._cases.values() if c.status == status]
        return sorted(cases, key=lambda c: c.created_at, reverse=True)

    async def update_status(self, case_id: UUID, status: CaseStatus) -> MedicalCase | None:
        """Transition case status enforcing 20-stage state machine transition validation."""
        case = self._cases.get(case_id)
        if case is None:
            return None

        updated_case = case.transition_to(status, datetime.now(UTC))
        self._cases[case_id] = updated_case
        return updated_case


class MockProviderProfileRepository:
    """In-memory deterministic implementation of ProviderProfileRepository."""

    def __init__(self) -> None:
        self._profiles: dict[UUID, ProviderProfile] = {}

    def clear(self) -> None:
        """Clear all stored provider profiles."""
        self._profiles.clear()

    async def save(self, profile: ProviderProfile) -> ProviderProfile:
        """Store or update provider profile."""
        self._profiles[profile.provider_id] = profile
        return profile

    async def get_by_id(self, provider_id: UUID) -> ProviderProfile | None:
        """Get provider profile by ID."""
        return self._profiles.get(provider_id)

    async def get_by_slug(self, slug: str) -> ProviderProfile | None:
        """Get provider profile by unique URL slug."""
        for p in self._profiles.values():
            if p.slug == slug:
                return p
        return None

    async def list_all(
        self, country: str | None = None, specialty: str | None = None
    ) -> list[ProviderProfile]:
        """List provider profiles with optional country or specialty filtering."""
        profiles = [p for p in self._profiles.values() if p.is_active]
        if country:
            c_lower = country.lower()
            profiles = [p for p in profiles if c_lower in p.country.lower()]
        if specialty:
            s_lower = specialty.lower()
            profiles = [
                p
                for p in profiles
                if any(s_lower in s.lower() for s in p.specialties)
                or any(s_lower in d.lower() for d in p.departments)
            ]
        return sorted(profiles, key=lambda p: p.rating, reverse=True)

    async def search(self, query: str, country: str | None = None) -> list[ProviderProfile]:
        """Search providers by keyword in name, city, or description."""
        q = query.lower()
        results = [
            p
            for p in self._profiles.values()
            if p.is_active
            and (
                q in p.name.lower()
                or q in p.city.lower()
                or q in p.country.lower()
                or q in p.description.lower()
            )
        ]
        if country:
            c_lower = country.lower()
            results = [p for p in results if c_lower in p.country.lower()]
        return sorted(results, key=lambda p: p.rating, reverse=True)


class MockQuoteRepository:
    """In-memory deterministic implementation of QuoteRepository."""

    def __init__(self) -> None:
        self._quotes: dict[UUID, ProviderQuote] = {}

    def clear(self) -> None:
        """Clear all stored quotes."""
        self._quotes.clear()

    async def save(self, quote: ProviderQuote) -> ProviderQuote:
        """Store or update a quote."""
        self._quotes[quote.quote_id] = quote
        return quote

    async def get_by_id(self, quote_id: UUID) -> ProviderQuote | None:
        """Get quote by ID."""
        return self._quotes.get(quote_id)

    async def list_by_case(self, case_id: UUID) -> list[ProviderQuote]:
        """List all quotes for a case sorted by total amount ascending."""
        quotes = [q for q in self._quotes.values() if q.case_id == case_id]
        return sorted(quotes, key=lambda q: q.total_amount)

    async def list_by_provider(self, provider_id: UUID) -> list[ProviderQuote]:
        """List all quotes from a provider sorted by date descending."""
        quotes = [q for q in self._quotes.values() if q.provider_id == provider_id]
        return sorted(quotes, key=lambda q: q.created_at, reverse=True)

    async def update_status(self, quote_id: UUID, status: QuoteStatus) -> ProviderQuote | None:
        """Update quote status enforcing transition rules."""
        quote = self._quotes.get(quote_id)
        if quote is None:
            return None
        updated_quote = quote.transition_to(status, datetime.now(UTC))
        self._quotes[quote_id] = updated_quote
        return updated_quote


class MockBookingRepository:
    """In-memory deterministic implementation of BookingRepository."""

    def __init__(self) -> None:
        self._bookings: dict[UUID, Booking] = {}

    def clear(self) -> None:
        """Clear all stored bookings."""
        self._bookings.clear()

    async def save(self, booking: Booking) -> Booking:
        """Store or update a booking."""
        self._bookings[booking.booking_id] = booking
        return booking

    async def get_by_id(self, booking_id: UUID) -> Booking | None:
        """Get booking by ID."""
        return self._bookings.get(booking_id)

    async def get_by_case(self, case_id: UUID) -> Booking | None:
        """Get booking attached to a case."""
        for b in self._bookings.values():
            if b.case_id == case_id:
                return b
        return None

    async def list_by_patient(self, patient_id: UUID) -> list[Booking]:
        """List bookings for a patient."""
        bookings = [b for b in self._bookings.values() if b.patient_id == patient_id]
        return sorted(bookings, key=lambda b: b.created_at, reverse=True)

    async def list_by_provider(self, provider_id: UUID) -> list[Booking]:
        """List bookings for a provider."""
        bookings = [b for b in self._bookings.values() if b.provider_id == provider_id]
        return sorted(bookings, key=lambda b: b.created_at, reverse=True)

    async def update_status(self, booking_id: UUID, status: BookingStatus) -> Booking | None:
        """Update booking status enforcing transition validation."""
        booking = self._bookings.get(booking_id)
        if booking is None:
            return None
        updated_booking = booking.transition_to(status, datetime.now(UTC))
        self._bookings[booking_id] = updated_booking
        return updated_booking


class MockPaymentGatewayAdapter:
    """In-memory deterministic mock implementation of PaymentGatewayPort."""

    def __init__(self) -> None:
        self._intents: dict[UUID, PaymentIntent] = {}
        self._intents_by_idempotency: dict[str, PaymentIntent] = {}
        self._transactions: dict[UUID, PaymentTransaction] = {}
        self._refunds: dict[UUID, PaymentRefund] = {}

    def clear(self) -> None:
        """Reset internal ledger."""
        self._intents.clear()
        self._intents_by_idempotency.clear()
        self._transactions.clear()
        self._refunds.clear()

    async def create_payment_intent(
        self,
        booking_id: UUID,
        patient_id: UUID,
        amount: float,
        currency: str,
        idempotency_key: str,
    ) -> PaymentIntent:
        """Idempotently create or retrieve a payment intent."""
        if idempotency_key in self._intents_by_idempotency:
            return self._intents_by_idempotency[idempotency_key]

        intent_id = uuid4()
        now = datetime.now(UTC)
        intent = PaymentIntent(
            intent_id=intent_id,
            booking_id=booking_id,
            patient_id=patient_id,
            amount=amount,
            currency=currency,
            status=PaymentStatus.PENDING,
            client_secret=f"pi_secret_{intent_id}",
            idempotency_key=idempotency_key,
            created_at=now,
        )
        self._intents[intent_id] = intent
        self._intents_by_idempotency[idempotency_key] = intent
        return intent

    async def capture_payment(
        self,
        intent_id: UUID,
        payment_method: PaymentMethod,
        payment_method_token: str,
    ) -> PaymentTransaction:
        """Capture authorized funds or simulate card decline."""
        intent = self._intents.get(intent_id)
        if intent is None:
            raise KeyError(f"Payment intent {intent_id} not found.")

        now = datetime.now(UTC)
        tx_id = uuid4()

        if payment_method_token == "tok_declined":  # noqa: S105
            tx = PaymentTransaction(
                transaction_id=tx_id,
                intent_id=intent_id,
                booking_id=intent.booking_id,
                amount=intent.amount,
                currency=intent.currency,
                payment_method=payment_method,
                status=PaymentStatus.FAILED,
                gateway_reference=f"ch_failed_{tx_id.hex[:12]}",
                created_at=now,
                error_message="Card declined by issuing bank (insufficient funds)",
            )
            self._transactions[tx_id] = tx
            self._intents[intent_id] = intent.model_copy(update={"status": PaymentStatus.FAILED})
            return tx

        tx = PaymentTransaction(
            transaction_id=tx_id,
            intent_id=intent_id,
            booking_id=intent.booking_id,
            amount=intent.amount,
            currency=intent.currency,
            payment_method=payment_method,
            status=PaymentStatus.SUCCEEDED,
            gateway_reference=f"ch_{tx_id.hex[:16]}",
            created_at=now,
        )
        self._transactions[tx_id] = tx
        self._intents[intent_id] = intent.model_copy(update={"status": PaymentStatus.SUCCEEDED})
        return tx

    async def refund_payment(
        self,
        transaction_id: UUID,
        amount: float | None = None,
        reason: str = "",
    ) -> PaymentRefund:
        """Execute full or partial refund against settled transaction."""
        tx = self._transactions.get(transaction_id)
        if tx is None:
            raise KeyError(f"Transaction {transaction_id} not found.")

        if tx.status not in {PaymentStatus.SUCCEEDED, PaymentStatus.PARTIALLY_REFUNDED}:
            raise ValueError(f"Cannot refund transaction in status '{tx.status.value}'.")

        already_refunded = sum(
            r.amount for r in self._refunds.values() if r.transaction_id == transaction_id
        )
        refund_amount = amount if amount is not None else (tx.amount - already_refunded)

        if refund_amount <= 0 or (already_refunded + refund_amount) > tx.amount:
            raise ValueError(
                f"Invalid refund amount {refund_amount}. Settled: {tx.amount}, "
                f"already refunded: {already_refunded}."
            )

        refund_id = uuid4()
        now = datetime.now(UTC)

        refund = PaymentRefund(
            refund_id=refund_id,
            transaction_id=transaction_id,
            amount=refund_amount,
            currency=tx.currency,
            reason=reason or "Requested by patient",
            status=PaymentStatus.REFUNDED,
            created_at=now,
        )
        self._refunds[refund_id] = refund

        total_refunded = already_refunded + refund_amount
        new_status = (
            PaymentStatus.REFUNDED
            if total_refunded >= tx.amount
            else PaymentStatus.PARTIALLY_REFUNDED
        )
        self._transactions[transaction_id] = tx.model_copy(update={"status": new_status})
        return refund

    async def verify_webhook_signature(
        self,
        payload: bytes,
        signature_header: str,
    ) -> bool:
        """Verify simulated webhook payload authenticity."""
        if not signature_header or not payload:
            return False
        return signature_header.startswith("t=") or "valid_signature" in signature_header


class MockMedicalRecordVaultAdapter:
    """In-memory deterministic mock adapter for MedicalRecordVaultPort."""

    def __init__(self) -> None:
        self._documents: dict[UUID, MedicalDocument] = {}
        self._payloads: dict[UUID, bytes] = {}
        self._rules: dict[UUID, ConsentSharingRule] = {}

    def clear(self) -> None:
        """Reset internal vault storage."""
        self._documents.clear()
        self._payloads.clear()
        self._rules.clear()

    async def store_document(
        self, document: MedicalDocument, content_bytes: bytes
    ) -> MedicalDocument:
        """Store document metadata and simulated encrypted content."""
        self._documents[document.document_id] = document
        self._payloads[document.document_id] = content_bytes
        for rule in document.sharing_rules:
            self._rules[rule.rule_id] = rule
        return document

    async def get_document_metadata(self, document_id: UUID) -> MedicalDocument | None:
        """Retrieve metadata without returning decrypted payload."""
        return self._documents.get(document_id)

    async def retrieve_document_content(
        self,
        document_id: UUID,
        requester_id: UUID,
        is_provider: bool = False,
        access_type: str = "view",
    ) -> bytes | None:
        """Retrieve decrypted payload subject to ownership or active consent rules."""
        doc = self._documents.get(document_id)
        if doc is None:
            return None

        # Patient access: direct owner check
        if not is_provider:
            if requester_id == doc.patient_id:
                return self._payloads.get(document_id)
            return None

        # Provider access: evaluate active consent sharing rules
        if doc.is_shareable_with(
            provider_id=requester_id, access_type=access_type, current_time=datetime.now(UTC)
        ):
            return self._payloads.get(document_id)

        return None

    async def list_documents_by_patient(self, patient_id: UUID) -> list[MedicalDocument]:
        """List all documents for a patient."""
        docs = [d for d in self._documents.values() if d.patient_id == patient_id]
        return sorted(docs, key=lambda d: d.uploaded_at, reverse=True)

    async def list_documents_by_case(self, case_id: UUID) -> list[MedicalDocument]:
        """List all documents attached to a case."""
        docs = [d for d in self._documents.values() if d.case_id == case_id]
        return sorted(docs, key=lambda d: d.uploaded_at, reverse=True)

    async def add_sharing_rule(self, rule: ConsentSharingRule) -> ConsentSharingRule:
        """Add and register a consent sharing rule."""
        doc = self._documents.get(rule.document_id)
        if doc is None:
            raise KeyError(f"Document {rule.document_id} not found in vault.")

        self._rules[rule.rule_id] = rule
        updated_rules = [r for r in doc.sharing_rules if r.rule_id != rule.rule_id] + [rule]
        self._documents[rule.document_id] = doc.model_copy(update={"sharing_rules": updated_rules})
        return rule

    async def revoke_sharing_rule(self, rule_id: UUID) -> bool:
        """Revoke a consent sharing rule."""
        rule = self._rules.get(rule_id)
        if rule is None:
            return False

        revoked_rule = rule.model_copy(update={"revoked": True})
        self._rules[rule_id] = revoked_rule

        doc = self._documents.get(rule.document_id)
        if doc:
            updated_rules = [r if r.rule_id != rule_id else revoked_rule for r in doc.sharing_rules]
            self._documents[rule.document_id] = doc.model_copy(
                update={"sharing_rules": updated_rules}
            )

        return True

    async def delete_document(self, document_id: UUID) -> bool:
        """Permanently delete a document from vault."""
        if document_id in self._documents:
            del self._documents[document_id]
            self._payloads.pop(document_id, None)
            return True
        return False


class MockConsultationRepository:
    """In-memory deterministic implementation of ConsultationRepository."""

    def __init__(self) -> None:
        self._consultations: dict[UUID, Consultation] = {}

    def clear(self) -> None:
        """Clear all stored consultations."""
        self._consultations.clear()

    async def save(self, consultation: Consultation) -> Consultation:
        """Store or update consultation."""
        self._consultations[consultation.consultation_id] = consultation
        return consultation

    async def get_by_id(self, consultation_id: UUID) -> Consultation | None:
        """Fetch consultation by ID."""
        return self._consultations.get(consultation_id)

    async def list_by_case(self, case_id: UUID) -> list[Consultation]:
        """List consultations for a case."""
        consultations = [c for c in self._consultations.values() if c.case_id == case_id]
        return sorted(consultations, key=lambda c: c.scheduled_at)

    async def list_by_doctor(self, doctor_id: UUID) -> list[Consultation]:
        """List consultations assigned to a doctor."""
        consultations = [c for c in self._consultations.values() if c.doctor_id == doctor_id]
        return sorted(consultations, key=lambda c: c.scheduled_at)

    async def list_by_patient(self, patient_id: UUID) -> list[Consultation]:
        """List consultations for a patient."""
        consultations = [c for c in self._consultations.values() if c.patient_id == patient_id]
        return sorted(consultations, key=lambda c: c.scheduled_at)

    async def update_status(
        self, consultation_id: UUID, status: ConsultationStatus
    ) -> Consultation | None:
        """Update consultation status with transition validation."""
        consultation = self._consultations.get(consultation_id)
        if consultation is None:
            return None
        updated = consultation.transition_to(status, datetime.now(UTC))
        self._consultations[consultation_id] = updated
        return updated


class MockReviewRepository:
    """In-memory deterministic implementation of ReviewRepository."""

    def __init__(self) -> None:
        self._reviews: dict[UUID, Review] = {}

    def clear(self) -> None:
        """Clear all stored reviews."""
        self._reviews.clear()

    async def save(self, review: Review) -> Review:
        """Save or update a review."""
        self._reviews[review.review_id] = review
        return review

    async def get_by_id(self, review_id: UUID) -> Review | None:
        """Fetch review by ID."""
        return self._reviews.get(review_id)

    async def list_by_provider(self, provider_id: UUID) -> list[Review]:
        """List published reviews for a provider."""
        reviews = [
            r for r in self._reviews.values() if r.provider_id == provider_id and r.is_published
        ]
        return sorted(reviews, key=lambda r: r.created_at, reverse=True)

    async def list_by_doctor(self, doctor_id: UUID) -> list[Review]:
        """List published reviews for a doctor."""
        reviews = [r for r in self._reviews.values() if r.doctor_id == doctor_id and r.is_published]
        return sorted(reviews, key=lambda r: r.created_at, reverse=True)

    async def list_by_case(self, case_id: UUID) -> list[Review]:
        """List reviews for a case."""
        reviews = [r for r in self._reviews.values() if r.case_id == case_id]
        return sorted(reviews, key=lambda r: r.created_at, reverse=True)

    async def moderate_review(self, review_id: UUID, status: ModerationStatus) -> Review | None:
        """Update review moderation status."""
        review = self._reviews.get(review_id)
        if review is None:
            return None
        moderated = review.moderate(status)
        self._reviews[review_id] = moderated
        return moderated


class MockMessagingRepository:
    """In-memory deterministic implementation of MessagingRepository."""

    def __init__(self) -> None:
        self._threads: dict[UUID, MessageThread] = {}
        self._messages: dict[UUID, list[Message]] = {}

    def clear(self) -> None:
        """Clear threads and messages."""
        self._threads.clear()
        self._messages.clear()

    async def save_thread(self, thread: MessageThread) -> MessageThread:
        """Save or update a message thread."""
        self._threads[thread.thread_id] = thread
        if thread.thread_id not in self._messages:
            self._messages[thread.thread_id] = []
        return thread

    async def get_thread_by_id(self, thread_id: UUID) -> MessageThread | None:
        """Get thread by ID."""
        return self._threads.get(thread_id)

    async def get_thread_by_case(self, case_id: UUID) -> MessageThread | None:
        """Get thread by case ID."""
        for t in self._threads.values():
            if t.case_id == case_id:
                return t
        return None

    async def save_message(self, message: Message) -> Message:
        """Save message and update parent thread activity."""
        thread = self._threads.get(message.thread_id)
        if thread is None:
            raise KeyError(f"Thread {message.thread_id} not found.")

        if message.thread_id not in self._messages:
            self._messages[message.thread_id] = []

        thread_msgs = self._messages[message.thread_id]
        existing_idx = next(
            (i for i, m in enumerate(thread_msgs) if m.message_id == message.message_id),
            None,
        )
        if existing_idx is not None:
            thread_msgs[existing_idx] = message
        else:
            thread_msgs.append(message)

        self._threads[message.thread_id] = thread.update_activity(message.created_at)
        return message

    async def list_messages_by_thread(self, thread_id: UUID) -> list[Message]:
        """List all messages in thread ordered chronologically."""
        msgs = self._messages.get(thread_id, [])
        return sorted(msgs, key=lambda m: m.created_at)

    async def mark_thread_messages_read(self, thread_id: UUID, reader_id: UUID) -> int:
        """Mark unread messages not sent by reader as read."""
        msgs = self._messages.get(thread_id, [])
        count = 0
        updated_msgs: list[Message] = []
        for m in msgs:
            if m.sender_id != reader_id and not m.is_read:
                updated_msgs.append(m.mark_read())
                count += 1
            else:
                updated_msgs.append(m)
        self._messages[thread_id] = updated_msgs
        return count


class MockTreatmentCatalogueRepository:
    """In-memory deterministic implementation of TreatmentCatalogueRepository."""

    def __init__(self) -> None:
        self._treatments: dict[str, Treatment] = {}
        self._destinations: dict[str, Destination] = {}

    def clear(self) -> None:
        """Clear catalogue items."""
        self._treatments.clear()
        self._destinations.clear()

    async def save_treatment(self, treatment: Treatment) -> Treatment:
        """Save or update treatment."""
        self._treatments[treatment.treatment_id] = treatment
        return treatment

    async def get_treatment_by_id(self, treatment_id: str) -> Treatment | None:
        """Get treatment by ID."""
        return self._treatments.get(treatment_id)

    async def get_treatment_by_slug(self, slug: str) -> Treatment | None:
        """Get treatment by slug."""
        for t in self._treatments.values():
            if t.slug == slug:
                return t
        return None

    async def list_treatments(self, category: TreatmentCategory | None = None) -> list[Treatment]:
        """List treatments, optionally filtered by category."""
        treatments = [t for t in self._treatments.values() if t.is_published]
        if category:
            treatments = [t for t in treatments if t.category == category]
        return sorted(treatments, key=lambda t: t.title)

    async def save_destination(self, destination: Destination) -> Destination:
        """Save or update destination."""
        code = destination.country_code.upper().strip()
        self._destinations[code] = destination
        return destination

    async def get_destination_by_code(self, country_code: str) -> Destination | None:
        """Get destination by ISO country code."""
        return self._destinations.get(country_code.upper().strip())

    async def get_destination_by_slug(self, slug: str) -> Destination | None:
        """Get destination by slug."""
        for d in self._destinations.values():
            if d.slug == slug:
                return d
        return None

    async def list_destinations(self) -> list[Destination]:
        """List all destinations."""
        destinations = [d for d in self._destinations.values() if d.is_published]
        return sorted(destinations, key=lambda d: d.country_name)


class MockDestinationRepository:
    """In-memory deterministic implementation of DestinationRepository."""

    def __init__(self) -> None:
        self._destinations: dict[str, Destination] = {}

    def clear(self) -> None:
        """Clear all stored destinations."""
        self._destinations.clear()

    async def save(self, destination: Destination) -> Destination:
        """Save destination."""
        code = destination.country_code.upper().strip()
        self._destinations[code] = destination
        return destination

    async def get_by_code(self, country_code: str) -> Destination | None:
        """Fetch destination by country code."""
        return self._destinations.get(country_code.upper().strip())

    async def get_by_slug(self, slug: str) -> Destination | None:
        """Fetch destination by slug."""
        for d in self._destinations.values():
            if d.slug == slug:
                return d
        return None

    async def list_all(self) -> list[Destination]:
        """List all published destinations."""
        destinations = [d for d in self._destinations.values() if d.is_published]
        return sorted(destinations, key=lambda d: d.country_name)


class MockNotificationAdapter:
    """In-memory deterministic mock implementation of NotificationPort."""

    def __init__(self) -> None:
        self._notifications: dict[UUID, NotificationMessage] = {}

    def clear(self) -> None:
        """Clear all notifications."""
        self._notifications.clear()

    async def send_notification(self, message: NotificationMessage) -> NotificationMessage:
        """Simulate notification sending."""
        now = datetime.now(UTC)
        sent_message = message.mark_sent(now)
        self._notifications[sent_message.notification_id] = sent_message
        return sent_message

    async def list_by_recipient(self, recipient_id: UUID) -> list[NotificationMessage]:
        """List notifications for recipient."""
        msgs = [n for n in self._notifications.values() if n.recipient_id == recipient_id]
        return sorted(msgs, key=lambda n: n.created_at, reverse=True)

    async def get_by_id(self, notification_id: UUID) -> NotificationMessage | None:
        """Get notification by ID."""
        return self._notifications.get(notification_id)


class MockCurrencyExchangeAdapter:
    """In-memory deterministic mock implementation of CurrencyExchangePort."""

    STATIC_RATES: ClassVar[dict[str, float]] = {
        "USD": 1.0,
        "EUR": 0.92,
        "GBP": 0.79,
        "INR": 83.0,
        "THB": 36.0,
        "TRY": 32.0,
        "SGD": 1.35,
        "AED": 3.67,
    }

    async def get_rate(self, base_currency: str, target_currency: str) -> float:
        """Compute exchange rate via USD base."""
        b_curr = base_currency.upper().strip()
        t_curr = target_currency.upper().strip()

        if b_curr not in self.STATIC_RATES:
            raise ValueError(f"Unsupported base currency: {base_currency}")
        if t_curr not in self.STATIC_RATES:
            raise ValueError(f"Unsupported target currency: {target_currency}")

        usd_to_base = self.STATIC_RATES[b_curr]
        usd_to_target = self.STATIC_RATES[t_curr]

        return usd_to_target / usd_to_base

    async def convert_currency(
        self,
        amount: float,
        base_currency: str,
        target_currency: str,
        timestamp: datetime | None = None,
    ) -> CurrencyConversionResult:
        """Convert currency and return conversion record."""
        rate = await self.get_rate(base_currency, target_currency)
        converted = round(amount * rate, 2)
        conversion_ts = timestamp or datetime.now(UTC)
        return CurrencyConversionResult(
            original_amount=amount,
            original_currency=base_currency.upper().strip(),
            converted_amount=converted,
            target_currency=target_currency.upper().strip(),
            exchange_rate=round(rate, 4),
            timestamp=conversion_ts,
        )

    async def get_supported_currencies(self) -> list[str]:
        """Return list of supported ISO currency codes."""
        return [c.value for c in SupportedCurrency]


class MockAftercareRepository:
    """In-memory deterministic implementation of AftercareRepository."""

    def __init__(self) -> None:
        self._plans: dict[UUID, AftercarePlan] = {}

    def clear(self) -> None:
        """Clear all stored aftercare plans."""
        self._plans.clear()

    async def save(self, plan: AftercarePlan) -> AftercarePlan:
        """Store or update aftercare plan."""
        self._plans[plan.plan_id] = plan
        return plan

    async def get_by_id(self, plan_id: UUID) -> AftercarePlan | None:
        """Get aftercare plan by plan ID."""
        return self._plans.get(plan_id)

    async def get_by_case(self, case_id: UUID) -> AftercarePlan | None:
        """Get aftercare plan for a medical case."""
        for plan in self._plans.values():
            if plan.case_id == case_id:
                return plan
        return None
