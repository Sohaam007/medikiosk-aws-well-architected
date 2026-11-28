"""Integration tests for MediVoyage repository adapters and seed fixtures."""

from __future__ import annotations

import json
from collections.abc import AsyncGenerator
from datetime import UTC, datetime
from pathlib import Path
from uuid import uuid4

import pytest
import pytest_asyncio
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from medikiosk.adapters.database.engine import create_all_tables, get_engine, get_session_factory
from medikiosk.adapters.database.medivoyage_repos import (
    SQLBookingRepository,
    SQLMedicalCaseRepository,
    SQLMessagingRepository,
    SQLPatientAccountRepository,
    SQLProviderProfileRepository,
    SQLQuoteRepository,
    SQLReviewRepository,
    SQLTreatmentCatalogueRepository,
    seed_medivoyage_fixtures,
)
from medikiosk.domain.contracts.doctor import DoctorProfile
from medikiosk.domain.contracts.medivoyage import (
    Booking,
    BookingStatus,
    CaseStatus,
    Destination,
    MedicalCase,
    Message,
    MessageThread,
    PatientAccount,
    ProviderProfile,
    ProviderQuote,
    QuoteStatus,
    Review,
    Treatment,
    TreatmentCategory,
)

TEST_DB_URL = "sqlite+aiosqlite:///:memory:"
FIXTURES_PATH = Path("data/demo/medivoyage_fixtures.json")


@pytest_asyncio.fixture
async def db_session_factory() -> AsyncGenerator[async_sessionmaker[AsyncSession], None]:
    get_engine.cache_clear()
    engine = get_engine(TEST_DB_URL)
    await create_all_tables(engine)
    factory = get_session_factory(engine)
    yield factory
    await engine.dispose()
    get_engine.cache_clear()


def test_fixtures_json_structure_and_pydantic_contracts() -> None:
    """Ensure medivoyage_fixtures.json exists and strictly validates against all domain models."""
    assert FIXTURES_PATH.exists(), f"Fixtures file not found at {FIXTURES_PATH}"

    with open(FIXTURES_PATH, encoding="utf-8") as f:
        data = json.load(f)

    # 1. Destinations (5)
    destinations = [Destination(**d) for d in data["destinations"]]
    assert len(destinations) == 5
    codes = {d.country_code for d in destinations}
    assert codes == {"IN", "TH", "TR", "SG", "DE"}

    # 2. Hospitals (20)
    hospitals = [ProviderProfile(**h) for h in data["hospitals"]]
    assert len(hospitals) == 20
    by_country = {}
    for h in hospitals:
        by_country[h.country] = by_country.get(h.country, 0) + 1
    assert by_country["India"] == 7
    assert by_country["Thailand"] == 4
    assert by_country["Turkey"] == 4
    assert by_country["Singapore"] == 2
    assert by_country["Germany"] == 3

    # 3. Doctors (50+)
    doctors = [DoctorProfile(**doc) for doc in data["doctors"]]
    assert len(doctors) >= 50
    departments = {doc.department for doc in doctors}
    assert "Cardiology" in departments
    assert "Orthopedics" in departments
    assert "Oncology" in departments
    assert "Neurology" in departments
    assert "Dental Surgery" in departments
    assert "AYUSH / Integrative Medicine" in departments

    # 4. Treatments (30)
    treatments = [Treatment(**tx) for tx in data["treatments"]]
    assert len(treatments) == 30
    tx_by_cat: dict[TreatmentCategory, int] = {}
    for tx in treatments:
        tx_by_cat[tx.category] = tx_by_cat.get(tx.category, 0) + 1
    assert tx_by_cat[TreatmentCategory.CARDIAC] == 6
    assert tx_by_cat[TreatmentCategory.ORTHOPEDIC] == 5
    assert tx_by_cat[TreatmentCategory.ONCOLOGY] == 6
    assert tx_by_cat[TreatmentCategory.NEURO] == 4
    assert tx_by_cat[TreatmentCategory.DENTAL] == 4
    assert tx_by_cat[TreatmentCategory.AYUSH] == 5

    # 5. Sample Patients (5)
    patients = [PatientAccount(**p) for p in data["sample_patients"]]
    assert len(patients) == 5

    # 6. Sample Cases (5)
    cases = [MedicalCase(**c) for c in data["sample_cases"]]
    assert len(cases) == 5

    # 7. Sample Quotes (8)
    quotes = [ProviderQuote(**q) for q in data["sample_quotes"]]
    assert len(quotes) == 8

    # 8. Sample Reviews (10)
    reviews = [Review(**r) for r in data["sample_reviews"]]
    assert len(reviews) == 10


@pytest.mark.asyncio
async def test_seed_fixtures_and_catalogue_repository(
    db_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    """Test seeding database with fixtures and querying via SQLTreatmentCatalogueRepository."""
    with open(FIXTURES_PATH, encoding="utf-8") as f:
        fixtures_data = json.load(f)

    async with db_session_factory() as session:
        counts = await seed_medivoyage_fixtures(session, fixtures_data)
        await session.commit()

    assert counts["destinations"] == 5
    assert counts["treatments"] == 30
    assert counts["providers"] == 20
    assert counts["patient_accounts"] == 5
    assert counts["cases"] == 5
    assert counts["quotes"] == 8
    assert counts["reviews"] == 10

    # Query back using repositories
    async with db_session_factory() as session:
        catalogue_repo = SQLTreatmentCatalogueRepository(session)

        # Destinations query
        dests = await catalogue_repo.list_destinations()
        assert len(dests) == 5
        india = await catalogue_repo.get_destination_by_code("IN")
        assert india is not None
        assert india.country_name == "India"
        assert india.currency == "INR"
        assert india.average_cost_savings_vs_us == 75

        thailand = await catalogue_repo.get_destination_by_slug("thailand")
        assert thailand is not None
        assert thailand.country_code == "TH"

        # Treatments query
        cardiac_txs = await catalogue_repo.list_treatments(category=TreatmentCategory.CARDIAC)
        assert len(cardiac_txs) == 6

        cabg = await catalogue_repo.get_treatment_by_slug("coronary-artery-bypass-graft-cabg")
        assert cabg is not None
        assert cabg.category == TreatmentCategory.CARDIAC
        assert cabg.cost_range_usd_min == 4500.0


@pytest.mark.asyncio
async def test_provider_profile_repository(
    db_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    """Test provider listing, filtering, and search operations."""
    with open(FIXTURES_PATH, encoding="utf-8") as f:
        fixtures_data = json.load(f)

    async with db_session_factory() as session:
        await seed_medivoyage_fixtures(session, fixtures_data)
        await session.commit()

    async with db_session_factory() as session:
        provider_repo = SQLProviderProfileRepository(session)

        # Country filter
        india_providers = await provider_repo.list_all(country="India")
        assert len(india_providers) == 7

        thailand_providers = await provider_repo.list_all(country="Thailand")
        assert len(thailand_providers) == 4

        # Specialty filter
        robotic_providers = await provider_repo.list_all(specialty="Robotic")
        assert len(robotic_providers) >= 3

        # Search
        results = await provider_repo.search("Bumrungrad")
        assert len(results) == 1
        assert results[0].slug == "bumrungrad-international-hospital-bangkok"

        results_city = await provider_repo.search("Istanbul")
        assert len(results_city) == 3

        results_country = await provider_repo.search("Turkey")
        assert len(results_country) == 4

        # Slug lookup
        apollo = await provider_repo.get_by_slug("apollo-hospitals-chennai")
        assert apollo is not None
        assert apollo.city == "Chennai"
        assert len(apollo.doctor_ids) >= 1


@pytest.mark.asyncio
async def test_patient_and_medical_case_lifecycle(
    db_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    """Test PatientAccount and MedicalCase CRUD and status progression."""
    with open(FIXTURES_PATH, encoding="utf-8") as f:
        fixtures_data = json.load(f)

    async with db_session_factory() as session:
        await seed_medivoyage_fixtures(session, fixtures_data)
        await session.commit()

    async with db_session_factory() as session:
        patient_repo = SQLPatientAccountRepository(session)
        case_repo = SQLMedicalCaseRepository(session)

        # Get patient
        patient = await patient_repo.get_by_email("john.smith@example.us")
        assert patient is not None
        assert patient.full_name == "Johnathan Smith"

        # Update last login
        now = datetime.now(UTC)
        await patient_repo.update_last_login(patient.patient_id, now)
        updated_patient = await patient_repo.get_by_id(patient.patient_id)
        assert updated_patient is not None
        assert updated_patient.last_login_at is not None

        # List patient cases
        cases = await case_repo.list_by_patient(patient.patient_id)
        assert len(cases) >= 1
        case = cases[0]
        assert case.treatment_category == "cardiac"

        # Update status
        updated_case = await case_repo.update_status(case.case_id, CaseStatus.BOOKED)
        assert updated_case is not None
        assert updated_case.status == CaseStatus.BOOKED


@pytest.mark.asyncio
async def test_quotes_and_reviews_repositories(
    db_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    """Test quote retrieval and review queries."""
    with open(FIXTURES_PATH, encoding="utf-8") as f:
        fixtures_data = json.load(f)

    async with db_session_factory() as session:
        await seed_medivoyage_fixtures(session, fixtures_data)
        await session.commit()

    async with db_session_factory() as session:
        case_repo = SQLMedicalCaseRepository(session)
        quote_repo = SQLQuoteRepository(session)
        review_repo = SQLReviewRepository(session)
        provider_repo = SQLProviderProfileRepository(session)

        # Check quotes for case 0
        cases = await case_repo.list_by_status(CaseStatus.QUOTES_RECEIVED)
        assert len(cases) >= 1
        first_case = cases[0]

        quotes = await quote_repo.list_by_case(first_case.case_id)
        assert len(quotes) >= 1
        q = quotes[0]
        assert q.total_amount > 0
        assert len(q.line_items) >= 2

        # Update quote status
        updated_q = await quote_repo.update_status(q.quote_id, QuoteStatus.ACCEPTED)
        assert updated_q is not None
        assert updated_q.status == QuoteStatus.ACCEPTED

        # Check reviews for Apollo Chennai
        apollo = await provider_repo.get_by_slug("apollo-hospitals-chennai")
        assert apollo is not None
        reviews = await review_repo.list_by_provider(apollo.provider_id)
        assert len(reviews) >= 1
        assert reviews[0].rating_overall == 5


@pytest.mark.asyncio
async def test_booking_and_messaging_adapters(
    db_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    """Test booking creation and secure consultation messaging thread."""
    with open(FIXTURES_PATH, encoding="utf-8") as f:
        fixtures_data = json.load(f)

    async with db_session_factory() as session:
        await seed_medivoyage_fixtures(session, fixtures_data)
        await session.commit()

    async with db_session_factory() as session:
        patient_repo = SQLPatientAccountRepository(session)
        case_repo = SQLMedicalCaseRepository(session)
        quote_repo = SQLQuoteRepository(session)
        booking_repo = SQLBookingRepository(session)
        msg_repo = SQLMessagingRepository(session)

        patient = await patient_repo.get_by_email("david.wilson@example.co.uk")
        assert patient is not None
        cases = await case_repo.list_by_patient(patient.patient_id)
        assert len(cases) >= 1
        c = cases[0]
        quotes = await quote_repo.list_by_case(c.case_id)
        assert len(quotes) >= 1
        q = quotes[0]

        # Create Booking
        booking_id = uuid4()
        now = datetime.now(UTC)
        booking = Booking(
            booking_id=booking_id,
            case_id=c.case_id,
            patient_id=patient.patient_id,
            provider_id=q.provider_id,
            quote_id=q.quote_id,
            doctor_id=q.doctor_id,
            status=BookingStatus.CONFIRMED,
            treatment_date_start="2026-12-01",
            treatment_date_end="2026-12-08",
            total_amount=q.total_amount,
            currency="USD",
            amount_paid=1000.0,
            created_at=now,
            updated_at=now,
        )
        saved_booking = await booking_repo.save(booking)
        assert saved_booking.booking_id == booking_id

        fetched_booking = await booking_repo.get_by_id(booking_id)
        assert fetched_booking is not None
        assert fetched_booking.amount_paid == 1000.0

        # Create Message Thread and Message
        thread_id = uuid4()
        thread = MessageThread(
            thread_id=thread_id,
            case_id=c.case_id,
            participants=[patient.patient_id, q.provider_id],
            subject="Pre-admission Logistics and Medical Visa",
            created_at=now,
            last_message_at=now,
        )
        await msg_repo.save_thread(thread)

        msg1 = Message(
            message_id=uuid4(),
            thread_id=thread_id,
            sender_id=patient.patient_id,
            sender_role="patient",
            content=(
                "Hello, I have submitted my passport copy. "
                "When can I expect the visa invite letter?"
            ),
            created_at=now,
        )
        await msg_repo.save_message(msg1)

        thread_messages = await msg_repo.list_messages_by_thread(thread_id)
        assert len(thread_messages) == 1
        assert thread_messages[0].content.startswith("Hello, I have submitted")
