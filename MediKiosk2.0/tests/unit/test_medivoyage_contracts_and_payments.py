"""Unit tests for MediVoyage Provider, Quote, Booking, and Payment contracts and mock adapters."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from uuid import uuid4

import pytest
from pydantic import ValidationError

from medikiosk.adapters.medivoyage.mock_adapters import (
    MockBookingRepository,
    MockPaymentGatewayAdapter,
    MockProviderProfileRepository,
    MockQuoteRepository,
)
from medikiosk.domain.contracts.medivoyage import (
    Booking,
    BookingStatus,
    ChecklistItem,
    PaymentIntent,
    PaymentMethod,
    PaymentStatus,
    PaymentTransaction,
    ProviderAccreditation,
    ProviderProfile,
    ProviderQuote,
    ProviderType,
    QuoteLineItem,
    QuoteStatus,
    TravelService,
    can_transition_booking,
    can_transition_quote,
    validate_booking_transition,
    validate_quote_transition,
)

# ============================================================================
# 1. Provider Profile Domain Contract Tests (ET-008)
# ============================================================================


def test_provider_profile_validation_and_immutability() -> None:
    """Verify ProviderProfile validation, default values, and frozen immutability."""
    provider_id = uuid4()
    profile = ProviderProfile(
        provider_id=provider_id,
        name="Global Heart Center",
        slug="global-heart-center",
        provider_type=ProviderType.HOSPITAL,
        country="India",
        city="Chennai",
        address="100 Greams Road, Chennai",
        accreditations=[ProviderAccreditation.JCI, ProviderAccreditation.NABH],
        specialties=["Cardiac Surgery", "Cardiology"],
        departments=["Cardiology", "Cardiothoracic Surgery"],
        languages=["en", "hi", "ta"],
        bed_count=500,
        established_year=1995,
        rating=4.9,
        review_count=350,
    )

    assert profile.provider_id == provider_id
    assert profile.provider_type == ProviderType.HOSPITAL
    assert ProviderAccreditation.JCI in profile.accreditations
    assert profile.international_patient_desk is True
    assert profile.rating == 4.9

    # Immutability check
    with pytest.raises(ValidationError):
        profile.rating = 5.0  # type: ignore[misc]

    with pytest.raises(ValidationError):
        profile.name = "Renamed Hospital"  # type: ignore[misc]


@pytest.mark.asyncio
async def test_mock_provider_profile_repository() -> None:
    """Verify MockProviderProfileRepository CRUD, filtering, and search."""
    repo = MockProviderProfileRepository()
    repo.clear()

    p1_id = uuid4()
    p2_id = uuid4()

    p1 = ProviderProfile(
        provider_id=p1_id,
        name="Apollo Speciality Hospital",
        slug="apollo-speciality-chennai",
        country="India",
        city="Chennai",
        address="21 Greams Lane",
        specialties=["Cardiac Surgery", "Robotic Surgery"],
        departments=["Cardiology"],
        rating=4.8,
    )
    p2 = ProviderProfile(
        provider_id=p2_id,
        name="Bumrungrad International",
        slug="bumrungrad-bangkok",
        country="Thailand",
        city="Bangkok",
        address="33 Sukhumvit 3",
        specialties=["Robotic Surgery", "Oncology"],
        departments=["Surgery"],
        rating=4.9,
    )

    await repo.save(p1)
    await repo.save(p2)

    # By ID and Slug
    assert await repo.get_by_id(p1_id) == p1
    assert await repo.get_by_slug("bumrungrad-bangkok") == p2
    assert await repo.get_by_slug("non-existent") is None

    # Country filter
    india_list = await repo.list_all(country="India")
    assert len(india_list) == 1
    assert india_list[0].provider_id == p1_id

    # Specialty filter
    robotic_list = await repo.list_all(specialty="Robotic")
    assert len(robotic_list) == 2
    assert robotic_list[0].rating >= robotic_list[1].rating

    # Search
    search_res = await repo.search("Apollo")
    assert len(search_res) == 1
    assert search_res[0].slug == "apollo-speciality-chennai"


# ============================================================================
# 2. Quote Domain Contract Tests (ET-009)
# ============================================================================


def test_quote_validation_and_transitions() -> None:
    """Verify ProviderQuote line items, dual-currency fields, and status transitions."""
    quote_id = uuid4()
    case_id = uuid4()
    provider_id = uuid4()
    now = datetime.now(UTC)

    items = [
        QuoteLineItem(
            category="procedure",
            description="CABG 3-Graft Surgery",
            amount=4200.0,
            currency="USD",
        ),
        QuoteLineItem(
            category="hospital_stay",
            description="Private Deluxe Room (7 nights)",
            amount=1400.0,
            currency="USD",
        ),
    ]

    quote = ProviderQuote(
        quote_id=quote_id,
        case_id=case_id,
        provider_id=provider_id,
        status=QuoteStatus.SUBMITTED,
        line_items=items,
        total_amount=5600.0,
        currency="USD",
        converted_amount=465000.0,
        patient_currency="INR",
        estimated_stay_days=7,
        valid_until="2026-12-31",
        created_at=now,
        updated_at=now,
    )

    assert quote.total_amount == 5600.0
    assert quote.patient_currency == "INR"
    assert quote.converted_amount == 465000.0

    # Immutability check
    with pytest.raises(ValidationError):
        quote.total_amount = 6000.0  # type: ignore[misc]

    # Status transition rules
    assert can_transition_quote(QuoteStatus.SUBMITTED, QuoteStatus.VIEWED) is True
    assert can_transition_quote(QuoteStatus.VIEWED, QuoteStatus.ACCEPTED) is True
    assert can_transition_quote(QuoteStatus.VIEWED, QuoteStatus.REJECTED) is True

    # Illegal transition: cannot go directly from DRAFT to ACCEPTED
    assert can_transition_quote(QuoteStatus.DRAFT, QuoteStatus.ACCEPTED) is False
    with pytest.raises(ValueError, match="Invalid quote status transition"):
        validate_quote_transition(QuoteStatus.DRAFT, QuoteStatus.ACCEPTED)

    # Model transition_to immutability
    t1 = now + timedelta(hours=2)
    viewed_quote = quote.transition_to(QuoteStatus.VIEWED, updated_at=t1)
    assert quote.status == QuoteStatus.SUBMITTED  # Original unchanged
    assert viewed_quote.status == QuoteStatus.VIEWED
    assert viewed_quote.updated_at == t1


@pytest.mark.asyncio
async def test_mock_quote_repository() -> None:
    """Verify MockQuoteRepository queries and status progression."""
    repo = MockQuoteRepository()
    repo.clear()

    quote_id = uuid4()
    case_id = uuid4()
    provider_id = uuid4()
    now = datetime.now(UTC)

    q = ProviderQuote(
        quote_id=quote_id,
        case_id=case_id,
        provider_id=provider_id,
        status=QuoteStatus.SUBMITTED,
        line_items=[],
        total_amount=4800.0,
        currency="USD",
        valid_until="2026-12-31",
        created_at=now,
        updated_at=now,
    )
    await repo.save(q)

    # List by case and provider
    assert len(await repo.list_by_case(case_id)) == 1
    assert len(await repo.list_by_provider(provider_id)) == 1

    # Valid status update
    updated = await repo.update_status(quote_id, QuoteStatus.ACCEPTED)
    assert updated is not None
    assert updated.status == QuoteStatus.ACCEPTED

    # Illegal transition raises
    with pytest.raises(ValueError):
        await repo.update_status(quote_id, QuoteStatus.DRAFT)


# ============================================================================
# 3. Booking Domain Contract Tests (ET-010)
# ============================================================================


def test_booking_validation_and_transitions() -> None:
    """Verify Booking ancillary services, checklists, and status transitions."""
    booking_id = uuid4()
    case_id = uuid4()
    patient_id = uuid4()
    provider_id = uuid4()
    quote_id = uuid4()
    now = datetime.now(UTC)

    booking = Booking(
        booking_id=booking_id,
        case_id=case_id,
        patient_id=patient_id,
        provider_id=provider_id,
        quote_id=quote_id,
        status=BookingStatus.PENDING_PAYMENT,
        total_amount=5000.0,
        currency="USD",
        travel_services=[
            TravelService(service_type="airport_transfer", description="VIP Terminal Pick-up"),
            TravelService(
                service_type="visa_support_letter",
                description="e-Medical Visa Invitation",
            ),
        ],
        pre_travel_checklist=[
            ChecklistItem(
                item_id="chk_1",
                label="Upload Passport Copy",
                category="travel",
                completed=True,
            ),
            ChecklistItem(
                item_id="chk_2",
                label="Pay Booking Deposit",
                category="financial",
                completed=False,
            ),
        ],
        created_at=now,
        updated_at=now,
    )

    assert booking.status == BookingStatus.PENDING_PAYMENT
    assert len(booking.travel_services) == 2
    assert len(booking.pre_travel_checklist) == 2

    # Immutability check
    with pytest.raises(ValidationError):
        booking.amount_paid = 1000.0  # type: ignore[misc]

    # Valid transitions
    assert can_transition_booking(BookingStatus.PENDING_PAYMENT, BookingStatus.DEPOSIT_PAID) is True
    assert can_transition_booking(BookingStatus.DEPOSIT_PAID, BookingStatus.CONFIRMED) is True
    assert can_transition_booking(BookingStatus.CONFIRMED, BookingStatus.IN_PROGRESS) is True
    assert can_transition_booking(BookingStatus.IN_PROGRESS, BookingStatus.COMPLETED) is True

    # Illegal transition: cannot go directly from PENDING_PAYMENT to IN_PROGRESS
    assert can_transition_booking(BookingStatus.PENDING_PAYMENT, BookingStatus.IN_PROGRESS) is False
    with pytest.raises(ValueError, match="Invalid booking status transition"):
        validate_booking_transition(BookingStatus.PENDING_PAYMENT, BookingStatus.IN_PROGRESS)

    # Model transition_to immutability
    t1 = now + timedelta(hours=1)
    deposit_booking = booking.transition_to(BookingStatus.DEPOSIT_PAID, updated_at=t1)
    assert booking.status == BookingStatus.PENDING_PAYMENT
    assert deposit_booking.status == BookingStatus.DEPOSIT_PAID
    assert deposit_booking.updated_at == t1


@pytest.mark.asyncio
async def test_mock_booking_repository() -> None:
    """Verify MockBookingRepository operations and status changes."""
    repo = MockBookingRepository()
    repo.clear()

    booking_id = uuid4()
    case_id = uuid4()
    patient_id = uuid4()
    provider_id = uuid4()
    now = datetime.now(UTC)

    b = Booking(
        booking_id=booking_id,
        case_id=case_id,
        patient_id=patient_id,
        provider_id=provider_id,
        quote_id=uuid4(),
        status=BookingStatus.PENDING_PAYMENT,
        total_amount=3500.0,
        currency="USD",
        created_at=now,
        updated_at=now,
    )
    await repo.save(b)

    assert await repo.get_by_id(booking_id) == b
    assert await repo.get_by_case(case_id) == b
    assert len(await repo.list_by_patient(patient_id)) == 1
    assert len(await repo.list_by_provider(provider_id)) == 1

    # Transition status
    updated = await repo.update_status(booking_id, BookingStatus.DEPOSIT_PAID)
    assert updated is not None
    assert updated.status == BookingStatus.DEPOSIT_PAID

    # Invalid transition raises
    with pytest.raises(ValueError):
        await repo.update_status(booking_id, BookingStatus.PENDING_PAYMENT)


# ============================================================================
# 4. Payment Gateway Port & Mock Adapter Tests (ET-017)
# ============================================================================


def test_payment_contracts_immutability() -> None:
    """Verify PaymentIntent and PaymentTransaction immutability and fields."""
    intent_id = uuid4()
    booking_id = uuid4()
    patient_id = uuid4()
    now = datetime.now(UTC)

    intent = PaymentIntent(
        intent_id=intent_id,
        booking_id=booking_id,
        patient_id=patient_id,
        amount=1500.0,
        currency="USD",
        status=PaymentStatus.PENDING,
        client_secret="pi_secret_12345",  # noqa: S106
        idempotency_key="idemp_abc_1",
        created_at=now,
    )

    assert intent.status == PaymentStatus.PENDING
    assert intent.amount == 1500.0

    with pytest.raises(ValidationError):
        intent.status = PaymentStatus.SUCCEEDED  # type: ignore[misc]

    tx = PaymentTransaction(
        transaction_id=uuid4(),
        intent_id=intent_id,
        booking_id=booking_id,
        amount=1500.0,
        currency="USD",
        payment_method=PaymentMethod.CREDIT_CARD,
        status=PaymentStatus.SUCCEEDED,
        gateway_reference="ch_stripe_999",
        created_at=now,
    )
    assert tx.payment_method == PaymentMethod.CREDIT_CARD
    assert tx.status == PaymentStatus.SUCCEEDED


@pytest.mark.asyncio
async def test_mock_payment_gateway_lifecycle() -> None:
    """Verify payment intent creation, idempotency, capture, card decline, and refunds."""
    gateway = MockPaymentGatewayAdapter()
    gateway.clear()

    booking_id = uuid4()
    patient_id = uuid4()
    idempotency_key = "idemp_test_case_999"

    # 1. Create Payment Intent
    intent1 = await gateway.create_payment_intent(
        booking_id=booking_id,
        patient_id=patient_id,
        amount=2500.0,
        currency="USD",
        idempotency_key=idempotency_key,
    )
    assert intent1.status == PaymentStatus.PENDING
    assert intent1.amount == 2500.0

    # 2. Idempotency Check: Repeating with same key returns identical intent
    intent2 = await gateway.create_payment_intent(
        booking_id=booking_id,
        patient_id=patient_id,
        amount=2500.0,
        currency="USD",
        idempotency_key=idempotency_key,
    )
    assert intent1.intent_id == intent2.intent_id

    # 3. Simulate Card Decline
    failed_intent = await gateway.create_payment_intent(
        booking_id=uuid4(),
        patient_id=patient_id,
        amount=100.0,
        currency="USD",
        idempotency_key="idemp_decline_test",
    )
    decline_tx = await gateway.capture_payment(
        intent_id=failed_intent.intent_id,
        payment_method=PaymentMethod.CREDIT_CARD,
        payment_method_token="tok_declined",  # noqa: S106
    )
    assert decline_tx.status == PaymentStatus.FAILED
    assert decline_tx.error_message is not None

    # 4. Successful Payment Capture
    success_tx = await gateway.capture_payment(
        intent_id=intent1.intent_id,
        payment_method=PaymentMethod.CREDIT_CARD,
        payment_method_token="tok_visa_valid",  # noqa: S106
    )
    assert success_tx.status == PaymentStatus.SUCCEEDED
    assert success_tx.gateway_reference.startswith("ch_")

    # 5. Process Full Refund
    refund = await gateway.refund_payment(
        transaction_id=success_tx.transaction_id,
        amount=2500.0,
        reason="Patient travel plan cancelled due to family emergency",
    )
    assert refund.status == PaymentStatus.REFUNDED
    assert refund.amount == 2500.0

    # 6. Verify Webhook Authenticity
    valid_sig = await gateway.verify_webhook_signature(
        b'{"event":"charge.refunded"}', "t=1700000000,v1=abc"
    )
    assert valid_sig is True
    assert await gateway.verify_webhook_signature(b"", "") is False
