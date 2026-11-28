"""Unit tests for MediVoyage Phase 2 Core Orchestration Services.

Covers:
- PatientAccountService (ET-020): Registration, authentication, profile updates, verification
- CaseService (ET-021): Case CRUD, 20-stage state machine transitions, audit logging
- QualificationService (ET-022): Completeness check, urgency scoring, feasibility, case brief
- MatchingService (ET-023): Multi-criteria provider scoring, ranking, match explanation
- QuoteService (ET-024): Quote builder, normalization, side-by-side comparison
- BookingService (ET-025): Booking creation, payment intent, confirmation, checklist management
"""

from __future__ import annotations

from uuid import uuid4

import pytest

from medikiosk.adapters.medivoyage import (
    MockBookingRepository,
    MockCurrencyExchangeAdapter,
    MockMedicalCaseRepository,
    MockPatientAccountRepository,
    MockPaymentGatewayAdapter,
    MockProviderProfileRepository,
    MockQuoteRepository,
)
from medikiosk.domain.contracts.medivoyage import (
    BookingStatus,
    BudgetRange,
    CaseBrief,
    CaseStatus,
    ConsentPreferences,
    EmergencyContact,
    ProviderAccreditation,
    ProviderProfile,
    QuoteLineItem,
    QuoteStatus,
    TravelService,
    UrgencyLevel,
)
from medikiosk.services.medivoyage import (
    BookingService,
    CaseService,
    MatchingService,
    PatientAccountService,
    QualificationService,
    QuoteService,
)


@pytest.mark.asyncio
async def test_patient_account_service_full_lifecycle() -> None:
    """Verify PatientAccountService registration, auth, profile update, and verification."""
    repo = MockPatientAccountRepository()
    service = PatientAccountService(patient_repo=repo)

    # 1. Register new patient
    account = await service.register(
        email="elena.rostova@example.com",
        password="SecurePassword2026!",  # noqa: S106
        full_name="Elena Rostova",
        phone="+44 20 7946 0991",
        preferred_language="en",
        nationality="GB",
        country_of_residence="GB",
        emergency_contact=EmergencyContact(
            name="Alex Rostova", relationship="Spouse", phone="+44 20 7946 0992"
        ),
        consent_preferences=ConsentPreferences(share_records_with_matched_providers=True),
    )

    assert account.email == "elena.rostova@example.com"
    assert account.full_name == "Elena Rostova"
    assert not account.is_verified

    # 2. Duplicate registration rejection
    with pytest.raises(ValueError, match="already exists"):
        await service.register(
            email="elena.rostova@example.com",
            password="AnotherPassword",  # noqa: S106
            full_name="Duplicate Elena",
        )

    # 3. Authentication
    auth_success = await service.authenticate("elena.rostova@example.com", "SecurePassword2026!")
    assert auth_success is not None
    assert auth_success.patient_id == account.patient_id
    assert auth_success.last_login_at is not None

    # Failed authentication
    assert await service.authenticate("elena.rostova@example.com", "WrongPassword") is None
    assert await service.authenticate("unknown@example.com", "AnyPassword") is None

    # 4. Profile update
    updated = await service.update_profile(
        patient_id=account.patient_id,
        phone="+44 20 7946 0000",
        passport_country="GB",
    )
    assert updated.phone == "+44 20 7946 0000"
    assert updated.passport_country == "GB"

    # 5. Account verification
    verified = await service.verify_account(account.patient_id)
    assert verified.is_verified

    # 6. Lookups
    assert await service.get_by_id(account.patient_id) is not None
    assert await service.get_by_email("elena.rostova@example.com") is not None


@pytest.mark.asyncio
async def test_case_service_lifecycle_and_audit() -> None:
    """Verify CaseService 20-stage state machine transitions and audit ledger."""
    repo = MockMedicalCaseRepository()
    service = CaseService(case_repo=repo)
    patient_id = uuid4()

    # 1. Create case in DRAFT
    case = await service.create_case(
        patient_id=patient_id,
        treatment_category="Cardiology",
        condition_description=(
            "Severe aortic stenosis requiring transcatheter aortic valve replacement."
        ),
        preferred_destinations=["IN", "TH"],
        preferred_timeline="Within 60 days",
        budget_range=BudgetRange(min_amount=8000, max_amount=15000, currency="USD"),
        urgency_level=UrgencyLevel.SOON,
    )
    assert case.status == CaseStatus.DRAFT

    # 2. Submit case
    submitted = await service.submit_case(case.case_id, actor_id=patient_id)
    assert submitted.status == CaseStatus.SUBMITTED

    # 3. Transition to QUALIFYING -> QUALIFIED
    qualifying = await service.transition_status(
        case.case_id, CaseStatus.QUALIFYING, reason="Clinical review initiated"
    )
    assert qualifying.status == CaseStatus.QUALIFYING

    qualified = await service.transition_status(
        case.case_id, CaseStatus.QUALIFIED, reason="Completeness and feasibility confirmed"
    )
    assert qualified.status == CaseStatus.QUALIFIED

    # 4. Attach brief, select provider and quote
    brief = CaseBrief(
        brief_id=uuid4(),
        primary_condition="Aortic Stenosis",
        urgency=UrgencyLevel.SOON,
        recommended_procedures=["TAVR"],
        summary_text="Candidate for TAVR",
    )
    case_with_brief = await service.set_case_brief(case.case_id, brief)
    assert case_with_brief.case_brief is not None

    prov_id = uuid4()
    quote_id = uuid4()
    with_prov = await service.select_provider(case.case_id, prov_id)
    assert with_prov.selected_provider_id == prov_id

    with_quote = await service.select_quote(case.case_id, quote_id)
    assert with_quote.selected_quote_id == quote_id

    # 5. Document attachment and deduplication
    doc_id1, doc_id2 = uuid4(), uuid4()
    with_docs = await service.attach_documents(case.case_id, [doc_id1, doc_id2, doc_id1])
    assert doc_id1 in with_docs.document_ids
    assert doc_id2 in with_docs.document_ids
    assert len(with_docs.document_ids) == 2

    # 6. Cancellation flow
    cancelled = await service.cancel_case(
        case.case_id, actor_id=patient_id, reason="Patient request"
    )
    assert cancelled.status == CaseStatus.CANCELLED

    # 7. Invalid transition rejection from terminal status
    with pytest.raises(ValueError, match="Invalid case status transition"):
        await service.transition_status(case.case_id, CaseStatus.COMPLETED)

    # 8. Audit trail verification
    audit_trail = service.get_audit_trail(case.case_id)
    assert len(audit_trail) >= 4
    statuses = [entry["to_status"] for entry in audit_trail]
    assert CaseStatus.DRAFT.value in statuses
    assert CaseStatus.SUBMITTED.value in statuses
    assert CaseStatus.QUALIFYING.value in statuses
    assert CaseStatus.QUALIFIED.value in statuses
    assert CaseStatus.CANCELLED.value in statuses


@pytest.mark.asyncio
async def test_qualification_service_engine() -> None:
    """Verify QualificationService completeness, urgency scoring, feasibility, and brief."""
    case_repo = MockMedicalCaseRepository()
    case_service = CaseService(case_repo=case_repo)
    qual_service = QualificationService(case_repo=case_repo)

    patient_id = uuid4()

    # Create a complete urgent case
    desc = (
        "Patient diagnosed with coronary artery disease and active chest pain "
        "on exertion requiring bypass surgery."
    )
    case = await case_service.create_case(
        patient_id=patient_id,
        treatment_category="Cardiovascular Surgery",
        condition_description=desc,
        preferred_destinations=["IN"],
        preferred_timeline="Urgent within 3 weeks",
        budget_range=BudgetRange(min_amount=5000, max_amount=12000, currency="USD"),
        urgency_level=UrgencyLevel.URGENT,
        document_ids=[uuid4()],
        initial_status=CaseStatus.SUBMITTED,
    )

    # Run qualification
    result = await qual_service.qualify_case(case.case_id)

    assert result.is_qualified
    assert result.completeness.is_complete
    assert result.completeness.score >= 0.75
    assert result.urgency.urgency_level == UrgencyLevel.URGENT
    assert result.feasibility.travel_clearance_advised
    assert result.case_brief is not None
    assert "Cardiovascular" in result.case_brief.summary_text

    # Case status should have transitioned to QUALIFIED
    updated_case = await case_repo.get_by_id(case.case_id)
    assert updated_case is not None
    assert updated_case.status == CaseStatus.QUALIFIED

    # Test emergency clinical veto and travel contraindication
    em_case = await case_service.create_case(
        patient_id=patient_id,
        treatment_category="Cardiovascular",
        condition_description=(
            "Active acute myocardial infarction with impending arrest and syncope."
        ),
        urgency_level=UrgencyLevel.EMERGENCY,
        initial_status=CaseStatus.SUBMITTED,
    )
    em_res = await qual_service.qualify_case(em_case.case_id)
    assert em_res.urgency.urgency_level == UrgencyLevel.EMERGENCY
    assert not em_res.feasibility.travel_clearance_advised
    assert em_res.feasibility.status == "not_recommended"
    assert not em_res.is_qualified


@pytest.mark.asyncio
async def test_matching_service_scoring_and_ranking() -> None:
    """Verify MatchingService multi-criteria scoring, ranking, and explanation."""
    case_repo = MockMedicalCaseRepository()
    provider_repo = MockProviderProfileRepository()
    matching_service = MatchingService(case_repo=case_repo, provider_repo=provider_repo)

    # Setup hospital providers
    apollo = ProviderProfile(
        provider_id=uuid4(),
        name="Apollo Hospital Delhi",
        slug="apollo-delhi",
        country="IN",
        city="New Delhi",
        address="Sarita Vihar, Delhi Mathura Road",
        accreditations=[ProviderAccreditation.JCI, ProviderAccreditation.NABH],
        specialties=["Cardiology", "Cardiac Surgery", "Oncology"],
        rating=4.8,
        doctor_ids=[uuid4(), uuid4()],
    )
    bumrungrad = ProviderProfile(
        provider_id=uuid4(),
        name="Bumrungrad International Hospital",
        slug="bumrungrad-bangkok",
        country="TH",
        city="Bangkok",
        address="33 Sukhumvit 3",
        accreditations=[ProviderAccreditation.JCI],
        specialties=["Cardiology", "Orthopedics"],
        rating=4.9,
        doctor_ids=[uuid4()],
    )
    unrelated_clinic = ProviderProfile(
        provider_id=uuid4(),
        name="Istanbul Dental Care",
        slug="istanbul-dental",
        country="TR",
        city="Istanbul",
        address="Nisantasi",
        accreditations=[ProviderAccreditation.OTHER],
        specialties=["Dentistry", "Cosmetic"],
        rating=4.0,
        doctor_ids=[],
    )

    await provider_repo.save(apollo)
    await provider_repo.save(bumrungrad)
    await provider_repo.save(unrelated_clinic)

    # Create qualified case
    case = await case_repo.save(
        await CaseService(case_repo).create_case(
            patient_id=uuid4(),
            treatment_category="Cardiology",
            condition_description="Valve replacement required.",
            preferred_destinations=["IN"],
            budget_range=BudgetRange(min_amount=5000, max_amount=15000, currency="USD"),
            initial_status=CaseStatus.QUALIFIED,
        )
    )

    # Match providers
    matches = await matching_service.match_providers_for_case(case.case_id, min_score=40.0)

    assert len(matches) >= 2
    # Apollo should be rank 1 (specialty match + preferred destination IN + JCI)
    assert matches[0].provider_id == apollo.provider_id
    assert matches[0].overall_score > matches[1].overall_score
    assert "JCI" in " ".join(matches[0].match_reasons)

    # Explanation test
    explanation = matching_service.explain_match(matches[0])
    assert "Apollo Hospital Delhi" in explanation
    assert "New Delhi" in explanation


@pytest.mark.asyncio
async def test_quote_service_and_multi_currency_comparison() -> None:
    """Verify QuoteService builder, acceptance, rejection, and currency normalized comparison."""
    quote_repo = MockQuoteRepository()
    case_repo = MockMedicalCaseRepository()
    provider_repo = MockProviderProfileRepository()
    currency_adapter = MockCurrencyExchangeAdapter()

    quote_service = QuoteService(
        quote_repo=quote_repo,
        case_repo=case_repo,
        currency_port=currency_adapter,
        provider_repo=provider_repo,
    )

    case = await CaseService(case_repo).create_case(
        patient_id=uuid4(),
        treatment_category="Orthopedics",
        condition_description="Total knee replacement.",
        initial_status=CaseStatus.QUOTING,
    )

    prov_1 = uuid4()
    prov_2 = uuid4()

    # 1. Hospital 1 submits quote in USD ($7,000)
    q1 = await quote_service.create_quote(
        case_id=case.case_id,
        provider_id=prov_1,
        line_items=[
            QuoteLineItem(category="procedure", description="Knee Replacement", amount=5000.0),
            QuoteLineItem(category="stay", description="Private Room 5 Days", amount=2000.0),
        ],
        total_amount=7000.0,
        currency="USD",
        estimated_stay_days=5,
        inclusions=["Implants", "Physiotherapy", "Airport Pickup"],
    )
    assert q1.status == QuoteStatus.SUBMITTED

    # Case should now be in QUOTES_RECEIVED
    updated_case = await case_repo.get_by_id(case.case_id)
    assert updated_case is not None
    assert updated_case.status == CaseStatus.QUOTES_RECEIVED

    # 2. Hospital 2 submits quote in EUR (€6,000 -> approx $6,522 USD)
    q2 = await quote_service.create_quote(
        case_id=case.case_id,
        provider_id=prov_2,
        line_items=[
            QuoteLineItem(
                category="procedure", description="Knee Surgery & Implant", amount=4500.0
            ),
            QuoteLineItem(category="stay", description="Deluxe Suite 4 Days", amount=1500.0),
        ],
        total_amount=6000.0,
        currency="EUR",
        estimated_stay_days=4,
        inclusions=["Implants", "3 Meals", "Local SIM"],
    )

    # 3. Compare quotes normalized to USD
    comparison = await quote_service.compare_quotes(case.case_id, target_currency="USD")
    assert len(comparison.quotes) == 2
    assert comparison.lowest_quote_id is not None
    assert comparison.highest_quote_id is not None
    assert len(comparison.cost_differences) == 2

    # 4. Accept Quote 1
    accepted = await quote_service.accept_quote(q1.quote_id)
    assert accepted.status == QuoteStatus.ACCEPTED

    case_after_accept = await case_repo.get_by_id(case.case_id)
    assert case_after_accept is not None
    assert case_after_accept.selected_quote_id == q1.quote_id
    assert case_after_accept.selected_provider_id == prov_1
    assert case_after_accept.status == CaseStatus.PROVIDER_SELECTED

    # 5. Reject Quote 2
    rejected = await quote_service.reject_quote(q2.quote_id, reason="Chosen lower cost alternative")
    assert rejected.status == QuoteStatus.REJECTED


@pytest.mark.asyncio
async def test_booking_service_and_payment_orchestration() -> None:
    """Verify BookingService creation, checklist, deposit payment intent, and confirmation."""
    booking_repo = MockBookingRepository()
    quote_repo = MockQuoteRepository()
    case_repo = MockMedicalCaseRepository()
    payment_gateway = MockPaymentGatewayAdapter()

    booking_service = BookingService(
        booking_repo=booking_repo,
        quote_repo=quote_repo,
        case_repo=case_repo,
        payment_gateway=payment_gateway,
    )

    patient_id = uuid4()
    prov_id = uuid4()

    case = await CaseService(case_repo).create_case(
        patient_id=patient_id,
        treatment_category="Oncology",
        condition_description="Targeted chemotherapy treatment.",
        initial_status=CaseStatus.PROVIDER_SELECTED,
    )

    quote = await quote_repo.save(
        await QuoteService(
            quote_repo=quote_repo,
            case_repo=case_repo,
            currency_port=MockCurrencyExchangeAdapter(),
        ).create_quote(
            case_id=case.case_id,
            provider_id=prov_id,
            line_items=[QuoteLineItem(category="treatment", description="Therapy", amount=10000.0)],
            total_amount=10000.0,
            currency="USD",
        )
    )

    # 1. Create booking from accepted quote
    booking = await booking_service.create_booking_from_quote(
        quote_id=quote.quote_id,
        patient_id=patient_id,
        travel_services=[
            TravelService(service_type="airport_transfer", description="VIP Transfer to Hospital"),
            TravelService(
                service_type="visa_support_letter", description="Medical Visa Invitation"
            ),
        ],
        treatment_date_start="2026-12-01",
        treatment_date_end="2026-12-15",
    )

    assert booking.status == BookingStatus.PENDING_PAYMENT
    assert booking.total_amount == 10000.0
    assert len(booking.pre_travel_checklist) == 5
    assert len(booking.travel_services) == 2

    # Case should now be in BOOKING_PENDING
    updated_case = await case_repo.get_by_id(case.case_id)
    assert updated_case is not None
    assert updated_case.status == CaseStatus.BOOKING_PENDING

    # 2. Initiate deposit payment (20% = $2,000)
    intent = await booking_service.initiate_deposit_payment(booking.booking_id, deposit_ratio=0.20)
    assert intent.amount == 2000.0
    assert intent.currency == "USD"

    # 3. Confirm deposit payment
    tx_id = uuid4()
    confirmed = await booking_service.confirm_payment(
        booking_id=booking.booking_id,
        transaction_id=tx_id,
        amount_paid=2000.0,
    )

    assert confirmed.status == BookingStatus.CONFIRMED
    assert confirmed.amount_paid == 2000.0
    deposit_item = next(
        item for item in confirmed.pre_travel_checklist if item.item_id == "chk_deposit"
    )
    assert deposit_item.completed

    # Case should now be in BOOKED
    booked_case = await case_repo.get_by_id(case.case_id)
    assert booked_case is not None
    assert booked_case.status == CaseStatus.BOOKED

    # 4. Update checklist item
    with_visa_done = await booking_service.update_checklist_item(
        booking_id=booking.booking_id,
        item_id="chk_visa",
        completed=True,
    )
    visa_item = next(
        item for item in with_visa_done.pre_travel_checklist if item.item_id == "chk_visa"
    )
    assert visa_item.completed
