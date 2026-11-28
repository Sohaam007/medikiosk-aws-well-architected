"""Unit tests for MediVoyage Phase 2 Journey Orchestration Services.

Covers:
- ConsultationService (ET-026): Scheduling, room URL creation, clinical notes, lifecycle
- AftercareService (ET-027): Recovery plan creation, medication tracking, milestone checkpoints
- ReviewService (ET-028): Submissions, moderation, provider replies, aggregate ratings
- MessagingService (ET-029): Thread creation, message posting, read receipts
- SearchService (ET-030): Unified multi-entity search (treatments, providers, destinations)
- NotificationService (ET-031): Multi-channel dispatch and event templating
"""

from __future__ import annotations

from datetime import UTC, datetime
from uuid import uuid4

import pytest

from medikiosk.adapters.medivoyage import (
    MockAftercareRepository,
    MockConsultationRepository,
    MockDestinationRepository,
    MockMedicalCaseRepository,
    MockMessagingRepository,
    MockNotificationAdapter,
    MockProviderProfileRepository,
    MockReviewRepository,
    MockTreatmentCatalogueRepository,
)
from medikiosk.domain.contracts.medivoyage import (
    CaseStatus,
    ConsultationMode,
    ConsultationStatus,
    Destination,
    MedicationItem,
    ModerationStatus,
    NotificationChannel,
    NotificationStatus,
    ProviderProfile,
    SenderRole,
    Treatment,
    TreatmentCategory,
)
from medikiosk.services.medivoyage import (
    AftercareService,
    CaseService,
    ConsultationService,
    MessagingService,
    NotificationService,
    ReviewService,
    SearchService,
)


@pytest.mark.asyncio
async def test_consultation_service_full_flow() -> None:
    """Verify ConsultationService scheduling, start, completion with notes, and case status sync."""
    consult_repo = MockConsultationRepository()
    case_repo = MockMedicalCaseRepository()
    case_service = CaseService(case_repo=case_repo)

    consult_service = ConsultationService(
        consultation_repo=consult_repo,
        case_repo=case_repo,
        base_meet_url="https://meet.medivoyage.org/rooms",
    )

    patient_id = uuid4()
    doctor_id = uuid4()
    provider_id = uuid4()

    # Create case in BOOKED status
    case = await case_service.create_case(
        patient_id=patient_id,
        treatment_category="Cardiology",
        condition_description="Pre-operative evaluation",
        initial_status=CaseStatus.BOOKED,
    )

    # 1. Schedule consultation
    now = datetime.now(UTC)
    consultation = await consult_service.schedule_consultation(
        case_id=case.case_id,
        patient_id=patient_id,
        doctor_id=doctor_id,
        provider_id=provider_id,
        scheduled_at=now,
        mode=ConsultationMode.VIDEO,
        duration_minutes=45,
    )

    assert consultation.status == ConsultationStatus.SCHEDULED
    assert consultation.session_url is not None
    assert str(consultation.consultation_id) in consultation.session_url

    # Case should now be in CONSULTATION_SCHEDULED
    case_scheduled = await case_repo.get_by_id(case.case_id)
    assert case_scheduled is not None
    assert case_scheduled.status == CaseStatus.CONSULTATION_SCHEDULED

    # 2. Start consultation
    started = await consult_service.start_consultation(consultation.consultation_id)
    assert started.status == ConsultationStatus.IN_PROGRESS

    # 3. Complete consultation
    completed = await consult_service.complete_consultation(
        consultation_id=consultation.consultation_id,
        doctor_notes="Patient cleared for travel. Surgery planned for next Tuesday.",
        ai_notes="Pre-op vitals stable. Normal sinus rhythm.",
        prescription_ref="rx_doc_102",
    )
    assert completed.status == ConsultationStatus.COMPLETED
    assert completed.doctor_notes is not None
    assert completed.prescription_ref == "rx_doc_102"

    # Case should now be in CONSULTATION_COMPLETED
    case_completed = await case_repo.get_by_id(case.case_id)
    assert case_completed is not None
    assert case_completed.status == CaseStatus.CONSULTATION_COMPLETED


@pytest.mark.asyncio
async def test_aftercare_service_recovery_workflow() -> None:
    """Verify AftercareService plan, medication logging, and milestone tracking."""
    aftercare_repo = MockAftercareRepository()
    case_repo = MockMedicalCaseRepository()
    case_service = CaseService(case_repo=case_repo)

    aftercare_service = AftercareService(
        aftercare_repo=aftercare_repo,
        case_repo=case_repo,
    )

    patient_id = uuid4()
    provider_id = uuid4()

    # Case in DISCHARGED status
    case = await case_service.create_case(
        patient_id=patient_id,
        treatment_category="Orthopedics",
        condition_description="Post total hip arthroplasty discharge.",
        initial_status=CaseStatus.DISCHARGED,
    )

    # 1. Create aftercare plan
    plan = await aftercare_service.create_aftercare_plan(
        case_id=case.case_id,
        patient_id=patient_id,
        provider_id=provider_id,
        discharge_summary="Uneventful recovery. Weight-bearing as tolerated with walker.",
        medications=[
            MedicationItem(
                medication_id="med_1",
                name="Enoxaparin",
                dosage="40mg",
                frequency="Daily subcutaneous",
                duration_days=14,
                instructions="Take in the evening",
            ),
            MedicationItem(
                medication_id="med_2",
                name="Paracetamol",
                dosage="1000mg",
                frequency="Every 8 hours as needed",
                duration_days=7,
                instructions="For post-surgical soreness",
            ),
        ],
    )

    assert plan.case_id == case.case_id
    assert len(plan.medications) == 2
    assert len(plan.follow_up_schedule) == 3

    # Case should now be in AFTERCARE
    case_aftercare = await case_repo.get_by_id(case.case_id)
    assert case_aftercare is not None
    assert case_aftercare.status == CaseStatus.AFTERCARE

    # 2. Log medication intake
    updated_plan = await aftercare_service.log_medication_intake(
        plan_id=plan.plan_id,
        medication_id="med_1",
        date_iso="2026-12-05",
    )
    med1 = next(m for m in updated_plan.medications if m.medication_id == "med_1")
    assert "2026-12-05" in med1.taken_log

    # 3. Complete milestone (Day 7 check-in)
    with_milestone = await aftercare_service.complete_milestone(
        plan_id=plan.plan_id,
        milestone_id="ms_day_7",
        notes="Incision clean, dry, and intact. No fever.",
    )
    ms7 = next(m for m in with_milestone.follow_up_schedule if m.milestone_id == "ms_day_7")
    assert ms7.status == "completed"

    # 4. Final case completion
    final_case = await aftercare_service.complete_recovery(case.case_id)
    assert final_case.status == CaseStatus.COMPLETED


@pytest.mark.asyncio
async def test_review_service_moderation_and_aggregates() -> None:
    """Verify ReviewService review submission, moderation, provider reply, and aggregate ratings."""
    review_repo = MockReviewRepository()
    review_service = ReviewService(review_repo=review_repo)

    patient_id = uuid4()
    provider_id = uuid4()

    # 1. Submit review 1 (5 stars)
    r1 = await review_service.submit_review(
        patient_id=patient_id,
        provider_id=provider_id,
        rating_overall=5,
        rating_treatment=5,
        rating_communication=5,
        rating_facilities=4,
        rating_value=5,
        title="Outstanding cardiac team",
        content="Dr. Sharma and the nursing staff at the hospital were phenomenal.",
    )
    assert r1.rating_overall == 5
    assert r1.is_published

    # 2. Submit review 2 (4 stars)
    r2 = await review_service.submit_review(
        patient_id=uuid4(),
        provider_id=provider_id,
        rating_overall=4,
        rating_treatment=4,
        rating_communication=4,
        rating_facilities=5,
        rating_value=4,
        title="Great facility",
        content="Very clean and modern hospital with international coordinator support.",
    )

    # 3. Moderate review 2 to flagged then approved
    flagged = await review_service.moderate_review(
        r2.review_id, ModerationStatus.FLAGGED, publish=False
    )
    assert flagged.moderation_status == ModerationStatus.FLAGGED
    assert not flagged.is_published

    approved = await review_service.moderate_review(
        r2.review_id, ModerationStatus.APPROVED, publish=True
    )
    assert approved.moderation_status == ModerationStatus.APPROVED
    assert approved.is_published

    # 4. Provider response
    responded = await review_service.add_provider_response(
        review_id=r1.review_id,
        response_text="Thank you Elena, we are delighted to have assisted in your recovery!",
    )
    assert responded.response_from_provider is not None

    # 5. Aggregate rating computation
    agg = await review_service.calculate_aggregate_rating(provider_id)
    assert agg.total_reviews == 2
    assert agg.average_overall == 4.5
    assert agg.average_facilities == 4.5
    assert agg.average_treatment == 4.5


@pytest.mark.asyncio
async def test_messaging_service_thread_and_messages() -> None:
    """Verify MessagingService case thread creation, message posting, and read status."""
    messaging_repo = MockMessagingRepository()
    messaging_service = MessagingService(messaging_repo=messaging_repo)

    case_id = uuid4()
    patient_id = uuid4()
    doctor_id = uuid4()

    # 1. Create or get thread
    thread = await messaging_service.create_or_get_thread(
        case_id=case_id,
        subject="Consultation Preparation Questions",
        participants=[patient_id, doctor_id],
    )
    assert thread.case_id == case_id
    assert len(thread.participants) == 2

    # Idempotent fetch
    thread_same = await messaging_service.create_or_get_thread(
        case_id=case_id,
        subject="Any Subject",
        participants=[patient_id],
    )
    assert thread_same.thread_id == thread.thread_id

    # 2. Post message from patient
    msg1 = await messaging_service.send_message(
        thread_id=thread.thread_id,
        sender_id=patient_id,
        sender_role=SenderRole.PATIENT.value,
        content="Hello Doctor, should I fast before the lab test tomorrow?",
    )
    assert not msg1.is_read
    assert msg1.sender_role == SenderRole.PATIENT.value

    # 3. Post reply from doctor
    msg2 = await messaging_service.send_message(
        thread_id=thread.thread_id,
        sender_id=doctor_id,
        sender_role=SenderRole.PROVIDER_DOCTOR.value,
        content="Yes, please maintain an 8-hour overnight fast.",
    )
    assert msg2.content == "Yes, please maintain an 8-hour overnight fast."

    # 4. List messages
    msgs = await messaging_service.list_messages(thread.thread_id)
    assert len(msgs) == 2

    # 5. Mark thread read by doctor
    marked_count = await messaging_service.mark_as_read(thread.thread_id, reader_id=doctor_id)
    assert marked_count == 1  # only patient's message was marked read for doctor


@pytest.mark.asyncio
async def test_search_service_unified_discovery() -> None:
    """Verify SearchService unified search across treatments, providers, and destinations."""
    treatment_repo = MockTreatmentCatalogueRepository()
    provider_repo = MockProviderProfileRepository()
    destination_repo = MockDestinationRepository()

    search_service = SearchService(
        treatment_repo=treatment_repo,
        provider_repo=provider_repo,
        destination_repo=destination_repo,
    )

    # Seed treatment
    treatment = Treatment(
        treatment_id="treat_cabg",
        slug="coronary-artery-bypass",
        title="Coronary Artery Bypass Graft (CABG)",
        category=TreatmentCategory.CARDIAC,
        description="Open heart surgery to restore blood flow to heart tissue.",
        typical_duration_days=7,
        cost_range_usd_min=5000.0,
        cost_range_usd_max=8500.0,
        popular_destinations=["IN", "TH"],
    )
    await treatment_repo.save_treatment(treatment)

    # Seed provider
    provider = ProviderProfile(
        provider_id=uuid4(),
        name="Fortis Escorts Heart Institute",
        slug="fortis-escorts-delhi",
        country="IN",
        city="New Delhi",
        address="Okhla Road",
        specialties=["Cardiac", "Cardiology"],
    )
    await provider_repo.save(provider)

    # Seed destination
    destination = Destination(
        country_code="IN",
        country_name="India",
        slug="india",
        capital="New Delhi",
        visa_requirements_summary="e-Medical Visa available online within 72 hours",
        currency="INR",
        average_cost_savings_vs_us=75,
        popular_specialties=["Cardiac & Heart Surgery", "Orthopedics"],
        jci_accredited_count=42,
        description="Global hub for high-complexity tertiary heart, cardiac and orthopedic care.",
    )
    await destination_repo.save(destination)

    # 1. Search treatments
    treatments = await search_service.search_treatments("Coronary")
    assert len(treatments) == 1
    assert treatments[0].treatment_id == "treat_cabg"

    # 2. Search providers
    providers = await search_service.search_providers("Fortis", country="IN")
    assert len(providers) == 1
    assert providers[0].name == "Fortis Escorts Heart Institute"

    # 3. Search destinations
    destinations = await search_service.search_destinations("India")
    assert len(destinations) == 1
    assert destinations[0].country_code == "IN"

    # 4. Search all (unified)
    unified = await search_service.search_all(
        query="heart",
        country="IN",
        max_budget=10000.0,
    )
    assert unified.total_results >= 2
    assert len(unified.treatments) >= 1
    assert len(unified.destinations) >= 1


@pytest.mark.asyncio
async def test_notification_service_templating_and_dispatch() -> None:
    """Verify NotificationService multi-channel delivery and templated event triggers."""
    notification_port = MockNotificationAdapter()
    service = NotificationService(notification_port=notification_port)
    recipient_id = uuid4()

    # 1. Direct notification dispatch
    direct = await service.send_notification(
        recipient_id=recipient_id,
        channel=NotificationChannel.EMAIL,
        subject="Welcome to MediVoyage",
        body="Your account is active.",
    )
    assert direct.status == NotificationStatus.SENT
    assert direct.sent_at is not None

    # 2. Templated event: case_submitted
    case_msg = await service.notify_event(
        event_name="case_submitted",
        recipient_id=recipient_id,
        channel=NotificationChannel.IN_APP,
        context={"case_id": "MV-2026-9901"},
    )
    assert "MV-2026-9901" in case_msg.body
    assert "Submitted Successfully" in case_msg.subject

    # 3. Templated event: quote_received
    quote_msg = await service.notify_event(
        event_name="quote_received",
        recipient_id=recipient_id,
        channel=NotificationChannel.SMS,
        context={
            "provider_name": "Apollo Hospitals",
            "total_amount": "6,500",
            "currency": "USD",
        },
    )
    assert "Apollo Hospitals" in quote_msg.body
    assert "6,500 USD" in quote_msg.body

    # 4. Missing context key raises ValueError
    with pytest.raises(ValueError, match="Missing required context key"):
        await service.notify_event(
            event_name="quote_received",
            recipient_id=recipient_id,
            channel=NotificationChannel.SMS,
            context={"provider_name": "Apollo Hospitals"},  # missing total_amount, currency
        )

    # 5. List notifications
    notifications = await service.list_notifications(recipient_id)
    assert len(notifications) == 3
