"""Unit tests for MediVoyage consultations, reviews, messaging, catalogue, and FX."""

from datetime import UTC, datetime
from uuid import uuid4

import pytest
from pydantic import ValidationError

from medikiosk.adapters.medivoyage import (
    MockConsultationRepository,
    MockCurrencyExchangeAdapter,
    MockDestinationRepository,
    MockMessagingRepository,
    MockNotificationAdapter,
    MockReviewRepository,
    MockTreatmentCatalogueRepository,
)
from medikiosk.domain.contracts.medivoyage import (
    Consultation,
    ConsultationMode,
    ConsultationStatus,
    CostRange,
    Destination,
    Message,
    MessageThread,
    ModerationStatus,
    NotificationChannel,
    NotificationMessage,
    NotificationStatus,
    Review,
    SenderRole,
    Treatment,
    TreatmentCategory,
)


@pytest.mark.asyncio
async def test_consultation_lifecycle_and_mock_repository() -> None:
    """Verify Consultation state machine and mock repository operations."""
    repo = MockConsultationRepository()
    consultation_id = uuid4()
    case_id = uuid4()
    patient_id = uuid4()
    doctor_id = uuid4()
    provider_id = uuid4()
    now = datetime(2026, 11, 16, 10, 0, 0, tzinfo=UTC)

    consultation = Consultation(
        consultation_id=consultation_id,
        case_id=case_id,
        patient_id=patient_id,
        doctor_id=doctor_id,
        provider_id=provider_id,
        mode=ConsultationMode.VIDEO,
        status=ConsultationStatus.REQUESTED,
        scheduled_at=now,
        duration_minutes=45,
        session_url="https://meet.medivoyage.org/room-123",
        created_at=now,
    )

    saved = await repo.save(consultation)
    assert saved.status == ConsultationStatus.REQUESTED

    # Advance to SCHEDULED
    scheduled = await repo.update_status(consultation_id, ConsultationStatus.SCHEDULED)
    assert scheduled is not None
    assert scheduled.status == ConsultationStatus.SCHEDULED
    assert scheduled.updated_at is not None

    # Advance to IN_PROGRESS and COMPLETED
    in_progress = await repo.update_status(consultation_id, ConsultationStatus.IN_PROGRESS)
    assert in_progress is not None
    assert in_progress.status == ConsultationStatus.IN_PROGRESS

    completed = await repo.update_status(consultation_id, ConsultationStatus.COMPLETED)
    assert completed is not None
    assert completed.status == ConsultationStatus.COMPLETED

    # Illegal transition: COMPLETED -> IN_PROGRESS raises ValueError
    with pytest.raises(ValueError, match="Invalid consultation transition"):
        await repo.update_status(consultation_id, ConsultationStatus.IN_PROGRESS)

    # Retrieval queries
    by_case = await repo.list_by_case(case_id)
    assert len(by_case) == 1
    assert by_case[0].consultation_id == consultation_id

    by_doctor = await repo.list_by_doctor(doctor_id)
    assert len(by_doctor) == 1

    by_patient = await repo.list_by_patient(patient_id)
    assert len(by_patient) == 1


@pytest.mark.asyncio
async def test_review_validation_moderation_and_repository() -> None:
    """Verify Review 5-star bounds, moderation lifecycle, and repository queries."""
    repo = MockReviewRepository()
    review_id = uuid4()
    patient_id = uuid4()
    provider_id = uuid4()
    doctor_id = uuid4()
    now = datetime(2026, 11, 16, 11, 0, 0, tzinfo=UTC)

    # Valid review creation
    review = Review(
        review_id=review_id,
        patient_id=patient_id,
        provider_id=provider_id,
        doctor_id=doctor_id,
        rating_overall=5,
        rating_treatment=5,
        rating_communication=4,
        rating_facilities=5,
        rating_value=5,
        title="Flawless cardiac care",
        content="World-class CABG surgery experience with caring staff.",
        moderation_status=ModerationStatus.PENDING,
        is_published=False,
        created_at=now,
    )
    await repo.save(review)

    # Out of bounds rating (overall > 5) raises ValidationError
    with pytest.raises(ValidationError):
        Review(
            review_id=uuid4(),
            patient_id=patient_id,
            rating_overall=6,
            content="Invalid score",
            created_at=now,
        )

    # Out of bounds rating (treatment < 1) raises ValidationError
    with pytest.raises(ValidationError):
        Review(
            review_id=uuid4(),
            patient_id=patient_id,
            rating_overall=4,
            rating_treatment=0,
            content="Zero rating",
            created_at=now,
        )

    # Initial query returns empty for published reviews
    published_for_provider = await repo.list_by_provider(provider_id)
    assert len(published_for_provider) == 0

    # Moderate review to APPROVED
    approved = await repo.moderate_review(review_id, ModerationStatus.APPROVED)
    assert approved is not None
    assert approved.moderation_status == ModerationStatus.APPROVED
    assert approved.is_published is True

    # Now appears in provider and doctor queries
    published_for_provider = await repo.list_by_provider(provider_id)
    assert len(published_for_provider) == 1
    assert published_for_provider[0].review_id == review_id

    published_for_doctor = await repo.list_by_doctor(doctor_id)
    assert len(published_for_doctor) == 1

    # Add official response
    resp_ts = datetime(2026, 11, 16, 12, 0, 0, tzinfo=UTC)
    with_response = approved.add_response("Thank you for your warm words.", resp_ts)
    await repo.save(with_response)
    saved_doc = await repo.get_by_id(review_id)
    assert saved_doc is not None
    assert saved_doc.response_from_provider == "Thank you for your warm words."


@pytest.mark.asyncio
async def test_messaging_thread_and_messages() -> None:
    """Verify Messaging thread creation, message dispatch, and read receipts."""
    repo = MockMessagingRepository()
    thread_id = uuid4()
    case_id = uuid4()
    patient_id = uuid4()
    doctor_id = uuid4()
    t0 = datetime(2026, 11, 16, 9, 0, 0, tzinfo=UTC)

    thread = MessageThread(
        thread_id=thread_id,
        case_id=case_id,
        participants=[patient_id, doctor_id],
        subject="Pre-op fasting guidelines",
        created_at=t0,
        last_message_at=t0,
    )
    await repo.save_thread(thread)

    # Post message from patient
    t1 = datetime(2026, 11, 16, 9, 5, 0, tzinfo=UTC)
    msg1 = Message(
        message_id=uuid4(),
        thread_id=thread_id,
        sender_id=patient_id,
        sender_role=SenderRole.PATIENT.value,
        content="Should I stop taking blood thinners 48h before?",
        created_at=t1,
    )
    await repo.save_message(msg1)

    # Post message from doctor
    t2 = datetime(2026, 11, 16, 9, 10, 0, tzinfo=UTC)
    msg2 = Message(
        message_id=uuid4(),
        thread_id=thread_id,
        sender_id=doctor_id,
        sender_role=SenderRole.PROVIDER_DOCTOR.value,
        content="Yes, please discontinue aspirin exactly 48 hours prior to admission.",
        created_at=t2,
    )
    await repo.save_message(msg2)

    # Verify thread last activity timestamp updated
    updated_thread = await repo.get_thread_by_id(thread_id)
    assert updated_thread is not None
    assert updated_thread.last_message_at == t2

    # Verify messages in thread are sorted chronologically
    messages = await repo.list_messages_by_thread(thread_id)
    assert len(messages) == 2
    assert messages[0].sender_id == patient_id
    assert messages[1].sender_id == doctor_id
    assert not messages[0].is_read
    assert not messages[1].is_read

    # Mark read by doctor (should mark msg1 sent by patient as read)
    marked_count = await repo.mark_thread_messages_read(thread_id, reader_id=doctor_id)
    assert marked_count == 1
    refreshed_msgs = await repo.list_messages_by_thread(thread_id)
    assert refreshed_msgs[0].is_read is True
    assert refreshed_msgs[1].is_read is False


@pytest.mark.asyncio
async def test_treatment_catalogue_and_destination_repositories() -> None:
    """Verify Treatment catalogue and Destination country repository features."""
    cat_repo = MockTreatmentCatalogueRepository()
    dest_repo = MockDestinationRepository()

    # Destination setup
    dest = Destination(
        country_code="IN",
        country_name="India",
        slug="india",
        capital="New Delhi",
        visa_requirements_summary="e-Medical Visa valid for 60 days.",
        currency="INR",
        average_cost_savings_vs_us=75,
        popular_specialties=["Cardiac", "Orthopedic"],
        jci_accredited_count=41,
        description="Global powerhouse for complex clinical interventions.",
    )
    await cat_repo.save_destination(dest)
    await dest_repo.save(dest)

    # Treatment setup
    treatment = Treatment(
        treatment_id="TRT-CABG-001",
        slug="coronary-artery-bypass-graft",
        title="Coronary Artery Bypass Graft (CABG)",
        category=TreatmentCategory.CARDIAC,
        description="Multi-vessel off-pump coronary revascularization surgery.",
        typical_duration_days=7,
        cost_range_usd_min=5500.0,
        cost_range_usd_max=8500.0,
        popular_destinations=["IN", "TH"],
        recovery_time_weeks=4,
        success_rate_percentage=98.5,
    )
    await cat_repo.save_treatment(treatment)

    # Verify treatment queries
    t_by_id = await cat_repo.get_treatment_by_id("TRT-CABG-001")
    assert t_by_id is not None
    assert t_by_id.slug == "coronary-artery-bypass-graft"
    assert t_by_id.computed_cost_range == CostRange(min_usd=5500.0, max_usd=8500.0)

    cardiac_list = await cat_repo.list_treatments(category=TreatmentCategory.CARDIAC)
    assert len(cardiac_list) == 1
    assert cardiac_list[0].treatment_id == "TRT-CABG-001"

    neuro_list = await cat_repo.list_treatments(category=TreatmentCategory.NEURO)
    assert len(neuro_list) == 0

    # Verify destination queries
    d_by_code = await cat_repo.get_destination_by_code("in")
    assert d_by_code is not None
    assert d_by_code.country_name == "India"

    dest_list = await dest_repo.list_all()
    assert len(dest_list) == 1
    assert dest_list[0].country_code == "IN"


@pytest.mark.asyncio
async def test_notification_adapter() -> None:
    """Verify NotificationPort dispatch and delivery logging."""
    adapter = MockNotificationAdapter()
    patient_id = uuid4()
    notif_id = uuid4()
    now = datetime(2026, 11, 16, 8, 30, 0, tzinfo=UTC)

    msg = NotificationMessage(
        notification_id=notif_id,
        recipient_id=patient_id,
        channel=NotificationChannel.EMAIL,
        subject="Your Quote from Apollo Hospitals is Ready",
        body="Dear Patient, Dr. Sengottuvelu has submitted your personalized treatment plan.",
        created_at=now,
    )

    sent = await adapter.send_notification(msg)
    assert sent.status == NotificationStatus.SENT
    assert sent.sent_at is not None

    notifications = await adapter.list_by_recipient(patient_id)
    assert len(notifications) == 1
    assert notifications[0].notification_id == notif_id


@pytest.mark.asyncio
async def test_currency_exchange_adapter() -> None:
    """Verify CurrencyExchangePort rate lookups and conversion math."""
    adapter = MockCurrencyExchangeAdapter()

    supported = await adapter.get_supported_currencies()
    assert "USD" in supported
    assert "INR" in supported
    assert "EUR" in supported
    assert "THB" in supported

    # Direct USD to INR: $10,000 * 83.0 = ₹830,000
    res = await adapter.convert_currency(10000.0, "USD", "INR")
    assert res.converted_amount == 830000.0
    assert res.exchange_rate == 83.0
    assert res.target_currency == "INR"

    # Cross conversion: EUR to INR
    # EUR/USD = 0.92, USD/INR = 83.0 => EUR/INR = 83.0 / 0.92 ~ 90.2174
    rate_eur_inr = await adapter.get_rate("EUR", "INR")
    assert round(rate_eur_inr, 2) == 90.22

    res_eur = await adapter.convert_currency(1000.0, "EUR", "INR")
    assert res_eur.converted_amount == round(1000.0 * rate_eur_inr, 2)

    # Unsupported currency raises ValueError
    with pytest.raises(ValueError, match="Unsupported"):
        await adapter.get_rate("XYZ", "USD")
