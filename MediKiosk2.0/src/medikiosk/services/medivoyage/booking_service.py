"""Booking and payment orchestration service for MediVoyage.

Coordinates:
- Booking creation from an accepted hospital quote.
- Automated pre-travel and clinical preparation checklist generation.
- Cross-border deposit payment intent creation and payment confirmation.
- State machine alignment between bookings and parent medical cases.
"""

from __future__ import annotations

from datetime import UTC, datetime
from uuid import UUID, uuid4

import structlog

from medikiosk.domain.contracts.medivoyage import (
    Booking,
    BookingStatus,
    CaseStatus,
    ChecklistItem,
    PaymentIntent,
    TravelService,
)
from medikiosk.ports.medivoyage import (
    BookingRepository,
    MedicalCaseRepository,
    PaymentGatewayPort,
    QuoteRepository,
)

log = structlog.get_logger(__name__)


class BookingService:
    """Orchestrates treatment bookings, checklists, and deposit payments."""

    def __init__(
        self,
        booking_repo: BookingRepository,
        quote_repo: QuoteRepository,
        case_repo: MedicalCaseRepository,
        payment_gateway: PaymentGatewayPort,
    ) -> None:
        self._booking_repo = booking_repo
        self._quote_repo = quote_repo
        self._case_repo = case_repo
        self._payment_gateway = payment_gateway

    def _generate_default_checklist(self) -> list[ChecklistItem]:
        """Generate mandatory pre-travel, clinical, and financial checklist items."""
        return [
            ChecklistItem(
                item_id="chk_passport",
                label="Ensure passport has at least 6 months remaining validity",
                category="travel",
                completed=False,
            ),
            ChecklistItem(
                item_id="chk_visa",
                label="Obtain Medical Visa (e-Med Visa) or travel authorization",
                category="travel",
                completed=False,
            ),
            ChecklistItem(
                item_id="chk_records",
                label="Upload latest diagnostic scans and lab results to records vault",
                category="medical",
                completed=False,
            ),
            ChecklistItem(
                item_id="chk_insurance",
                label="Secure international medical travel & complication coverage",
                category="financial",
                completed=False,
            ),
            ChecklistItem(
                item_id="chk_deposit",
                label="Complete initial treatment package confirmation deposit",
                category="financial",
                completed=False,
            ),
        ]

    async def create_booking_from_quote(
        self,
        quote_id: UUID,
        patient_id: UUID,
        travel_services: list[TravelService] | None = None,
        treatment_date_start: str | None = None,
        treatment_date_end: str | None = None,
    ) -> Booking:
        """Create a new booking anchored to an accepted quote.

        Args:
            quote_id: ID of the selected provider quote.
            patient_id: Patient account ID.
            travel_services: Optional ancillary services (airport transfer, interpreter, etc.).
            treatment_date_start: Target arrival/procedure date (YYYY-MM-DD).
            treatment_date_end: Target discharge/departure date (YYYY-MM-DD).

        Returns:
            Saved Booking domain contract.

        Raises:
            ValueError: If quote or case not found.
        """
        quote = await self._quote_repo.get_by_id(quote_id)
        if not quote:
            raise ValueError(f"Quote {quote_id} not found")

        case = await self._case_repo.get_by_id(quote.case_id)
        if not case:
            raise ValueError(f"Medical case {quote.case_id} not found")

        if case.patient_id != patient_id:
            log.warning(
                "booking_idor_prevented",
                case_id=str(case.case_id),
                caller_id=str(patient_id),
            )
            raise ValueError(
                "Unauthorized: Quote and case do not belong to the requesting patient."
            )

        now = datetime.now(UTC)
        booking_id = uuid4()
        checklist = self._generate_default_checklist()

        booking = Booking(
            booking_id=booking_id,
            case_id=case.case_id,
            patient_id=patient_id,
            provider_id=quote.provider_id,
            quote_id=quote_id,
            doctor_id=quote.doctor_id,
            status=BookingStatus.PENDING_PAYMENT,
            treatment_date_start=treatment_date_start,
            treatment_date_end=treatment_date_end,
            total_amount=quote.total_amount,
            currency=quote.currency,
            amount_paid=0.0,
            travel_services=travel_services or [],
            pre_travel_checklist=checklist,
            created_at=now,
            updated_at=now,
        )

        saved = await self._booking_repo.save(booking)

        # Update case: associate booking and advance status through valid transition sequence
        updated_case = case.model_copy(update={"booking_id": booking_id, "updated_at": now})
        if updated_case.status == CaseStatus.QUOTES_RECEIVED:
            updated_case = updated_case.transition_to(CaseStatus.PROVIDER_SELECTED, updated_at=now)
        if updated_case.status == CaseStatus.PROVIDER_SELECTED:
            updated_case = updated_case.transition_to(CaseStatus.BOOKING_PENDING, updated_at=now)
        await self._case_repo.save(updated_case)

        log.info(
            "booking_created",
            booking_id=str(booking_id),
            case_id=str(case.case_id),
            provider_id=str(quote.provider_id),
        )
        return saved

    async def initiate_deposit_payment(
        self,
        booking_id: UUID,
        deposit_ratio: float = 0.20,
        idempotency_key: str | None = None,
    ) -> PaymentIntent:
        """Create an idempotent deposit payment intent for a booking."""
        booking = await self._booking_repo.get_by_id(booking_id)
        if not booking:
            raise ValueError(f"Booking {booking_id} not found")

        deposit_amount = round(booking.total_amount * deposit_ratio, 2)
        ik = idempotency_key or f"book_dep_{booking_id}_{deposit_amount}"

        intent = await self._payment_gateway.create_payment_intent(
            booking_id=booking_id,
            patient_id=booking.patient_id,
            amount=deposit_amount,
            currency=booking.currency,
            idempotency_key=ik,
        )

        log.info(
            "deposit_payment_intent_created",
            booking_id=str(booking_id),
            amount=deposit_amount,
            currency=booking.currency,
        )
        return intent

    async def confirm_payment(
        self,
        booking_id: UUID,
        transaction_id: UUID,
        amount_paid: float,
    ) -> Booking:
        """Process successful payment receipt, update checklist, and advance booking status."""
        booking = await self._booking_repo.get_by_id(booking_id)
        if not booking:
            raise ValueError(f"Booking {booking_id} not found")

        case = await self._case_repo.get_by_id(booking.case_id)
        if not case:
            raise ValueError(f"Case {booking.case_id} not found")

        now = datetime.now(UTC)
        new_paid = round(booking.amount_paid + amount_paid, 2)

        # Update checklist item for deposit
        updated_checklist = [
            item.model_copy(update={"completed": True}) if item.item_id == "chk_deposit" else item
            for item in booking.pre_travel_checklist
        ]

        # Determine target state and apply valid transitions
        if booking.status in {BookingStatus.PENDING_PAYMENT, BookingStatus.DEPOSIT_PAID}:
            target_status = (
                BookingStatus.FULLY_PAID
                if new_paid >= booking.total_amount
                else BookingStatus.DEPOSIT_PAID
            )
            step1 = booking.transition_to(target_status, updated_at=now)
            confirmed = step1.transition_to(BookingStatus.CONFIRMED, updated_at=now)
        else:
            confirmed = booking.model_copy(update={"updated_at": now})

        final_booking = confirmed.model_copy(
            update={"amount_paid": new_paid, "pre_travel_checklist": updated_checklist}
        )

        saved = await self._booking_repo.save(final_booking)

        # Advance case to BOOKED
        if case.status == CaseStatus.BOOKING_PENDING:
            updated_case = case.transition_to(CaseStatus.BOOKED, updated_at=now)
            await self._case_repo.save(updated_case)

        log.info(
            "booking_payment_confirmed",
            booking_id=str(booking_id),
            amount_paid=amount_paid,
            total_paid=new_paid,
        )
        return saved

    async def update_checklist_item(
        self, booking_id: UUID, item_id: str, completed: bool
    ) -> Booking:
        """Toggle checklist completion item."""
        booking = await self._booking_repo.get_by_id(booking_id)
        if not booking:
            raise ValueError(f"Booking {booking_id} not found")

        updated_items = [
            item.model_copy(update={"completed": completed}) if item.item_id == item_id else item
            for item in booking.pre_travel_checklist
        ]
        now = datetime.now(UTC)
        updated = booking.model_copy(
            update={"pre_travel_checklist": updated_items, "updated_at": now}
        )
        return await self._booking_repo.save(updated)

    async def get_booking(self, booking_id: UUID) -> Booking | None:
        """Fetch booking by ID."""
        return await self._booking_repo.get_by_id(booking_id)

    async def get_by_case(self, case_id: UUID) -> Booking | None:
        """Fetch booking associated with a case."""
        return await self._booking_repo.get_by_case(case_id)

    async def list_by_patient(self, patient_id: UUID) -> list[Booking]:
        """List bookings for a patient."""
        return await self._booking_repo.list_by_patient(patient_id)

    async def list_by_provider(self, provider_id: UUID) -> list[Booking]:
        """List bookings for a provider."""
        return await self._booking_repo.list_by_provider(provider_id)
