"""SQLAlchemy repository adapters for MediVoyage medical tourism portal."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any
from uuid import UUID

from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from medikiosk.adapters.database.medivoyage_models import (
    BookingModel,
    DestinationModel,
    MedicalCaseModel,
    MessageModel,
    MessageThreadModel,
    PatientAccountModel,
    ProviderProfileModel,
    QuoteModel,
    ReviewModel,
    TreatmentModel,
)
from medikiosk.domain.contracts.medivoyage import (
    Booking,
    BookingStatus,
    BudgetRange,
    CaseBrief,
    CaseStatus,
    ChecklistItem,
    ConsentPreferences,
    Destination,
    EmergencyContact,
    MedicalCase,
    Message,
    MessageThread,
    ModerationStatus,
    PatientAccount,
    ProviderAccreditation,
    ProviderProfile,
    ProviderQuote,
    ProviderType,
    QuoteLineItem,
    QuoteStatus,
    Review,
    TravelService,
    Treatment,
    TreatmentCategory,
    UrgencyLevel,
)


def _with_utc(dt: datetime) -> datetime:
    """Ensure datetime has UTC timezone."""
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=UTC)


# ============================================================================
# 1. Patient Account Repository
# ============================================================================


class SQLPatientAccountRepository:
    """SQLAlchemy adapter for PatientAccountRepository."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    @staticmethod
    def _to_model(account: PatientAccount) -> PatientAccountModel:
        return PatientAccountModel(
            patient_id=str(account.patient_id),
            email=account.email.lower().strip(),
            full_name=account.full_name,
            phone=account.phone,
            date_of_birth=account.date_of_birth,
            gender=account.gender,
            nationality=account.nationality,
            country_of_residence=account.country_of_residence,
            preferred_language=account.preferred_language,
            profile_image_ref=account.profile_image_ref,
            abha_id=account.abha_id,
            passport_country=account.passport_country,
            emergency_contact_json=(
                account.emergency_contact.model_dump() if account.emergency_contact else None
            ),
            consent_preferences_json=account.consent_preferences.model_dump(),
            is_verified=account.is_verified,
            created_at=account.created_at,
            last_login_at=account.last_login_at,
        )

    @staticmethod
    def _to_domain(model: PatientAccountModel) -> PatientAccount:
        emergency_contact = (
            EmergencyContact.model_validate(model.emergency_contact_json)
            if model.emergency_contact_json
            else None
        )
        consent_preferences = (
            ConsentPreferences.model_validate(model.consent_preferences_json)
            if model.consent_preferences_json
            else ConsentPreferences()
        )
        return PatientAccount(
            patient_id=UUID(model.patient_id),
            email=model.email,
            full_name=model.full_name,
            phone=model.phone,
            date_of_birth=model.date_of_birth,
            gender=model.gender,
            nationality=model.nationality,
            country_of_residence=model.country_of_residence,
            preferred_language=model.preferred_language,
            profile_image_ref=model.profile_image_ref,
            abha_id=model.abha_id,
            passport_country=model.passport_country,
            emergency_contact=emergency_contact,
            consent_preferences=consent_preferences,
            is_verified=model.is_verified,
            created_at=_with_utc(model.created_at),
            last_login_at=_with_utc(model.last_login_at) if model.last_login_at else None,
        )

    async def save(self, account: PatientAccount) -> PatientAccount:
        model = await self._session.get(PatientAccountModel, str(account.patient_id))
        if model is None:
            model = self._to_model(account)
            self._session.add(model)
        else:
            model.email = account.email.lower().strip()
            model.full_name = account.full_name
            model.phone = account.phone
            model.date_of_birth = account.date_of_birth
            model.gender = account.gender
            model.nationality = account.nationality
            model.country_of_residence = account.country_of_residence
            model.preferred_language = account.preferred_language
            model.profile_image_ref = account.profile_image_ref
            model.abha_id = account.abha_id
            model.passport_country = account.passport_country
            model.emergency_contact_json = (
                account.emergency_contact.model_dump() if account.emergency_contact else None
            )
            model.consent_preferences_json = account.consent_preferences.model_dump()
            model.is_verified = account.is_verified
            model.last_login_at = account.last_login_at
        await self._session.flush()
        return account

    async def get_by_id(self, patient_id: UUID) -> PatientAccount | None:
        model = await self._session.get(PatientAccountModel, str(patient_id))
        return self._to_domain(model) if model else None

    async def get_by_email(self, email: str) -> PatientAccount | None:
        stmt = select(PatientAccountModel).where(PatientAccountModel.email == email.lower().strip())
        res = await self._session.execute(stmt)
        model = res.scalar_one_or_none()
        return self._to_domain(model) if model else None

    async def update_last_login(self, patient_id: UUID, last_login_at: datetime) -> None:
        model = await self._session.get(PatientAccountModel, str(patient_id))
        if model:
            model.last_login_at = last_login_at
            await self._session.flush()


# ============================================================================
# 2. Medical Case Repository
# ============================================================================


class SQLMedicalCaseRepository:
    """SQLAlchemy adapter for MedicalCaseRepository."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    @staticmethod
    def _to_model(case: MedicalCase) -> MedicalCaseModel:
        return MedicalCaseModel(
            case_id=str(case.case_id),
            patient_id=str(case.patient_id),
            treatment_category=case.treatment_category,
            condition_description=case.condition_description,
            condition_structured=case.condition_structured,
            preferred_destinations=case.preferred_destinations,
            preferred_timeline=case.preferred_timeline,
            budget_range=case.budget_range.model_dump() if case.budget_range else None,
            urgency_level=case.urgency_level.value,
            status=case.status.value,
            case_brief=case.case_brief.model_dump(mode="json") if case.case_brief else None,
            selected_provider_id=(
                str(case.selected_provider_id) if case.selected_provider_id else None
            ),
            selected_quote_id=str(case.selected_quote_id) if case.selected_quote_id else None,
            booking_id=str(case.booking_id) if case.booking_id else None,
            document_ids=[str(doc_id) for doc_id in case.document_ids],
            created_at=case.created_at,
            updated_at=case.updated_at,
        )

    @staticmethod
    def _to_domain(model: MedicalCaseModel) -> MedicalCase:
        budget_range = (
            BudgetRange.model_validate(model.budget_range) if model.budget_range else None
        )
        case_brief = CaseBrief.model_validate(model.case_brief) if model.case_brief else None
        return MedicalCase(
            case_id=UUID(model.case_id),
            patient_id=UUID(model.patient_id),
            treatment_category=model.treatment_category,
            condition_description=model.condition_description,
            condition_structured=model.condition_structured,
            preferred_destinations=model.preferred_destinations,
            preferred_timeline=model.preferred_timeline,
            budget_range=budget_range,
            urgency_level=UrgencyLevel(model.urgency_level),
            status=CaseStatus(model.status),
            case_brief=case_brief,
            selected_provider_id=(
                UUID(model.selected_provider_id) if model.selected_provider_id else None
            ),
            selected_quote_id=UUID(model.selected_quote_id) if model.selected_quote_id else None,
            booking_id=UUID(model.booking_id) if model.booking_id else None,
            document_ids=[UUID(doc_id) for doc_id in model.document_ids],
            created_at=_with_utc(model.created_at),
            updated_at=_with_utc(model.updated_at),
        )

    async def save(self, case: MedicalCase) -> MedicalCase:
        model = await self._session.get(MedicalCaseModel, str(case.case_id))
        if model is None:
            model = self._to_model(case)
            self._session.add(model)
        else:
            model.treatment_category = case.treatment_category
            model.condition_description = case.condition_description
            model.condition_structured = case.condition_structured
            model.preferred_destinations = case.preferred_destinations
            model.preferred_timeline = case.preferred_timeline
            model.budget_range = case.budget_range.model_dump() if case.budget_range else None
            model.urgency_level = case.urgency_level.value
            model.status = case.status.value
            model.case_brief = case.case_brief.model_dump(mode="json") if case.case_brief else None
            model.selected_provider_id = (
                str(case.selected_provider_id) if case.selected_provider_id else None
            )
            model.selected_quote_id = (
                str(case.selected_quote_id) if case.selected_quote_id else None
            )
            model.booking_id = str(case.booking_id) if case.booking_id else None
            model.document_ids = [str(doc_id) for doc_id in case.document_ids]
            model.updated_at = case.updated_at
        await self._session.flush()
        return case

    async def get_by_id(self, case_id: UUID) -> MedicalCase | None:
        model = await self._session.get(MedicalCaseModel, str(case_id))
        return self._to_domain(model) if model else None

    async def list_by_patient(self, patient_id: UUID) -> list[MedicalCase]:
        stmt = (
            select(MedicalCaseModel)
            .where(MedicalCaseModel.patient_id == str(patient_id))
            .order_by(MedicalCaseModel.created_at.desc())
        )
        res = await self._session.execute(stmt)
        return [self._to_domain(row) for row in res.scalars().all()]

    async def list_by_status(self, status: CaseStatus) -> list[MedicalCase]:
        stmt = (
            select(MedicalCaseModel)
            .where(MedicalCaseModel.status == status.value)
            .order_by(MedicalCaseModel.created_at.desc())
        )
        res = await self._session.execute(stmt)
        return [self._to_domain(row) for row in res.scalars().all()]

    async def update_status(self, case_id: UUID, status: CaseStatus) -> MedicalCase | None:
        model = await self._session.get(MedicalCaseModel, str(case_id))
        if model is None:
            return None
        model.status = status.value
        model.updated_at = datetime.now(UTC)
        await self._session.flush()
        return self._to_domain(model)


# ============================================================================
# 3. Provider Profile Repository
# ============================================================================


class SQLProviderProfileRepository:
    """SQLAlchemy adapter for ProviderProfileRepository."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    @staticmethod
    def _to_model(profile: ProviderProfile) -> ProviderProfileModel:
        return ProviderProfileModel(
            provider_id=str(profile.provider_id),
            name=profile.name,
            slug=profile.slug,
            provider_type=profile.provider_type.value,
            country=profile.country,
            city=profile.city,
            address=profile.address,
            geo_lat=profile.geo_lat,
            geo_lng=profile.geo_lng,
            accreditations=[acc.value for acc in profile.accreditations],
            specialties=profile.specialties,
            departments=profile.departments,
            languages=profile.languages,
            bed_count=profile.bed_count,
            established_year=profile.established_year,
            international_patient_desk=profile.international_patient_desk,
            description=profile.description,
            logo_ref=profile.logo_ref,
            images=profile.images,
            virtual_tour_url=profile.virtual_tour_url,
            website_url=profile.website_url,
            rating=profile.rating,
            review_count=profile.review_count,
            doctor_ids=[str(doc_id) for doc_id in profile.doctor_ids],
            package_ids=[str(pkg_id) for pkg_id in profile.package_ids],
            is_verified=profile.is_verified,
            is_active=profile.is_active,
            contact_email=profile.contact_email,
            contact_phone=profile.contact_phone,
        )

    @staticmethod
    def _to_domain(model: ProviderProfileModel) -> ProviderProfile:
        return ProviderProfile(
            provider_id=UUID(model.provider_id),
            name=model.name,
            slug=model.slug,
            provider_type=ProviderType(model.provider_type),
            country=model.country,
            city=model.city,
            address=model.address,
            geo_lat=model.geo_lat,
            geo_lng=model.geo_lng,
            accreditations=[ProviderAccreditation(acc) for acc in model.accreditations],
            specialties=model.specialties,
            departments=model.departments,
            languages=model.languages,
            bed_count=model.bed_count,
            established_year=model.established_year,
            international_patient_desk=model.international_patient_desk,
            description=model.description,
            logo_ref=model.logo_ref,
            images=model.images,
            virtual_tour_url=model.virtual_tour_url,
            website_url=model.website_url,
            rating=model.rating,
            review_count=model.review_count,
            doctor_ids=[UUID(doc_id) for doc_id in model.doctor_ids],
            package_ids=[UUID(pkg_id) for pkg_id in model.package_ids],
            is_verified=model.is_verified,
            is_active=model.is_active,
            contact_email=model.contact_email,
            contact_phone=model.contact_phone,
        )

    async def save(self, profile: ProviderProfile) -> ProviderProfile:
        model = await self._session.get(ProviderProfileModel, str(profile.provider_id))
        if model is None:
            model = self._to_model(profile)
            self._session.add(model)
        else:
            model.name = profile.name
            model.slug = profile.slug
            model.provider_type = profile.provider_type.value
            model.country = profile.country
            model.city = profile.city
            model.address = profile.address
            model.geo_lat = profile.geo_lat
            model.geo_lng = profile.geo_lng
            model.accreditations = [acc.value for acc in profile.accreditations]
            model.specialties = profile.specialties
            model.departments = profile.departments
            model.languages = profile.languages
            model.bed_count = profile.bed_count
            model.established_year = profile.established_year
            model.international_patient_desk = profile.international_patient_desk
            model.description = profile.description
            model.logo_ref = profile.logo_ref
            model.images = profile.images
            model.virtual_tour_url = profile.virtual_tour_url
            model.website_url = profile.website_url
            model.rating = profile.rating
            model.review_count = profile.review_count
            model.doctor_ids = [str(doc_id) for doc_id in profile.doctor_ids]
            model.package_ids = [str(pkg_id) for pkg_id in profile.package_ids]
            model.is_verified = profile.is_verified
            model.is_active = profile.is_active
            model.contact_email = profile.contact_email
            model.contact_phone = profile.contact_phone
        await self._session.flush()
        return profile

    async def get_by_id(self, provider_id: UUID) -> ProviderProfile | None:
        model = await self._session.get(ProviderProfileModel, str(provider_id))
        return self._to_domain(model) if model else None

    async def get_by_slug(self, slug: str) -> ProviderProfile | None:
        stmt = select(ProviderProfileModel).where(ProviderProfileModel.slug == slug)
        res = await self._session.execute(stmt)
        model = res.scalar_one_or_none()
        return self._to_domain(model) if model else None

    async def list_all(
        self, country: str | None = None, specialty: str | None = None
    ) -> list[ProviderProfile]:
        stmt = select(ProviderProfileModel).where(ProviderProfileModel.is_active.is_(True))
        if country:
            stmt = stmt.where(ProviderProfileModel.country.ilike(f"%{country}%"))
        stmt = stmt.order_by(ProviderProfileModel.rating.desc())
        res = await self._session.execute(stmt)
        profiles = [self._to_domain(row) for row in res.scalars().all()]
        if specialty:
            spec_lower = specialty.lower()
            profiles = [
                p
                for p in profiles
                if any(spec_lower in s.lower() for s in p.specialties)
                or any(spec_lower in d.lower() for d in p.departments)
            ]
        return profiles

    async def search(self, query: str, country: str | None = None) -> list[ProviderProfile]:
        q = f"%{query}%"
        stmt = select(ProviderProfileModel).where(
            ProviderProfileModel.is_active.is_(True),
            or_(
                ProviderProfileModel.name.ilike(q),
                ProviderProfileModel.city.ilike(q),
                ProviderProfileModel.country.ilike(q),
                ProviderProfileModel.description.ilike(q),
            ),
        )
        if country:
            stmt = stmt.where(ProviderProfileModel.country.ilike(f"%{country}%"))
        stmt = stmt.order_by(ProviderProfileModel.rating.desc())
        res = await self._session.execute(stmt)
        return [self._to_domain(row) for row in res.scalars().all()]


# ============================================================================
# 4. Quote Repository
# ============================================================================


class SQLQuoteRepository:
    """SQLAlchemy adapter for QuoteRepository."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    @staticmethod
    def _to_model(quote: ProviderQuote) -> QuoteModel:
        return QuoteModel(
            quote_id=str(quote.quote_id),
            case_id=str(quote.case_id),
            provider_id=str(quote.provider_id),
            doctor_id=str(quote.doctor_id) if quote.doctor_id else None,
            status=quote.status.value,
            line_items=[item.model_dump() for item in quote.line_items],
            total_amount=quote.total_amount,
            currency=quote.currency,
            converted_amount=quote.converted_amount,
            patient_currency=quote.patient_currency,
            estimated_stay_days=quote.estimated_stay_days,
            room_category=quote.room_category,
            inclusions=quote.inclusions,
            exclusions=quote.exclusions,
            terms_conditions=quote.terms_conditions,
            valid_until=quote.valid_until,
            created_at=quote.created_at,
            updated_at=quote.updated_at,
            notes=quote.notes,
        )

    @staticmethod
    def _to_domain(model: QuoteModel) -> ProviderQuote:
        return ProviderQuote(
            quote_id=UUID(model.quote_id),
            case_id=UUID(model.case_id),
            provider_id=UUID(model.provider_id),
            doctor_id=UUID(model.doctor_id) if model.doctor_id else None,
            status=QuoteStatus(model.status),
            line_items=[QuoteLineItem.model_validate(item) for item in model.line_items],
            total_amount=model.total_amount,
            currency=model.currency,
            converted_amount=model.converted_amount,
            patient_currency=model.patient_currency,
            estimated_stay_days=model.estimated_stay_days,
            room_category=model.room_category,
            inclusions=model.inclusions,
            exclusions=model.exclusions,
            terms_conditions=model.terms_conditions,
            valid_until=model.valid_until,
            created_at=_with_utc(model.created_at),
            updated_at=_with_utc(model.updated_at),
            notes=model.notes,
        )

    async def save(self, quote: ProviderQuote) -> ProviderQuote:
        model = await self._session.get(QuoteModel, str(quote.quote_id))
        if model is None:
            model = self._to_model(quote)
            self._session.add(model)
        else:
            model.doctor_id = str(quote.doctor_id) if quote.doctor_id else None
            model.status = quote.status.value
            model.line_items = [item.model_dump() for item in quote.line_items]
            model.total_amount = quote.total_amount
            model.currency = quote.currency
            model.converted_amount = quote.converted_amount
            model.patient_currency = quote.patient_currency
            model.estimated_stay_days = quote.estimated_stay_days
            model.room_category = quote.room_category
            model.inclusions = quote.inclusions
            model.exclusions = quote.exclusions
            model.terms_conditions = quote.terms_conditions
            model.valid_until = quote.valid_until
            model.updated_at = quote.updated_at
            model.notes = quote.notes
        await self._session.flush()
        return quote

    async def get_by_id(self, quote_id: UUID) -> ProviderQuote | None:
        model = await self._session.get(QuoteModel, str(quote_id))
        return self._to_domain(model) if model else None

    async def list_by_case(self, case_id: UUID) -> list[ProviderQuote]:
        stmt = (
            select(QuoteModel)
            .where(QuoteModel.case_id == str(case_id))
            .order_by(QuoteModel.total_amount.asc())
        )
        res = await self._session.execute(stmt)
        return [self._to_domain(row) for row in res.scalars().all()]

    async def list_by_provider(self, provider_id: UUID) -> list[ProviderQuote]:
        stmt = (
            select(QuoteModel)
            .where(QuoteModel.provider_id == str(provider_id))
            .order_by(QuoteModel.created_at.desc())
        )
        res = await self._session.execute(stmt)
        return [self._to_domain(row) for row in res.scalars().all()]

    async def update_status(self, quote_id: UUID, status: QuoteStatus) -> ProviderQuote | None:
        model = await self._session.get(QuoteModel, str(quote_id))
        if model is None:
            return None
        model.status = status.value
        model.updated_at = datetime.now(UTC)
        await self._session.flush()
        return self._to_domain(model)


# ============================================================================
# 5. Booking Repository
# ============================================================================


class SQLBookingRepository:
    """SQLAlchemy adapter for BookingRepository."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    @staticmethod
    def _to_model(booking: Booking) -> BookingModel:
        return BookingModel(
            booking_id=str(booking.booking_id),
            case_id=str(booking.case_id),
            patient_id=str(booking.patient_id),
            provider_id=str(booking.provider_id),
            quote_id=str(booking.quote_id),
            doctor_id=str(booking.doctor_id) if booking.doctor_id else None,
            status=booking.status.value,
            treatment_date_start=booking.treatment_date_start,
            treatment_date_end=booking.treatment_date_end,
            total_amount=booking.total_amount,
            currency=booking.currency,
            amount_paid=booking.amount_paid,
            travel_services=[svc.model_dump() for svc in booking.travel_services],
            pre_travel_checklist=[item.model_dump() for item in booking.pre_travel_checklist],
            created_at=booking.created_at,
            updated_at=booking.updated_at,
        )

    @staticmethod
    def _to_domain(model: BookingModel) -> Booking:
        return Booking(
            booking_id=UUID(model.booking_id),
            case_id=UUID(model.case_id),
            patient_id=UUID(model.patient_id),
            provider_id=UUID(model.provider_id),
            quote_id=UUID(model.quote_id),
            doctor_id=UUID(model.doctor_id) if model.doctor_id else None,
            status=BookingStatus(model.status),
            treatment_date_start=model.treatment_date_start,
            treatment_date_end=model.treatment_date_end,
            total_amount=model.total_amount,
            currency=model.currency,
            amount_paid=model.amount_paid,
            travel_services=[TravelService.model_validate(svc) for svc in model.travel_services],
            pre_travel_checklist=[
                ChecklistItem.model_validate(item) for item in model.pre_travel_checklist
            ],
            created_at=_with_utc(model.created_at),
            updated_at=_with_utc(model.updated_at),
        )

    async def save(self, booking: Booking) -> Booking:
        model = await self._session.get(BookingModel, str(booking.booking_id))
        if model is None:
            model = self._to_model(booking)
            self._session.add(model)
        else:
            model.doctor_id = str(booking.doctor_id) if booking.doctor_id else None
            model.status = booking.status.value
            model.treatment_date_start = booking.treatment_date_start
            model.treatment_date_end = booking.treatment_date_end
            model.total_amount = booking.total_amount
            model.currency = booking.currency
            model.amount_paid = booking.amount_paid
            model.travel_services = [svc.model_dump() for svc in booking.travel_services]
            model.pre_travel_checklist = [
                item.model_dump() for item in booking.pre_travel_checklist
            ]
            model.updated_at = booking.updated_at
        await self._session.flush()
        return booking

    async def get_by_id(self, booking_id: UUID) -> Booking | None:
        model = await self._session.get(BookingModel, str(booking_id))
        return self._to_domain(model) if model else None

    async def get_by_case(self, case_id: UUID) -> Booking | None:
        stmt = select(BookingModel).where(BookingModel.case_id == str(case_id))
        res = await self._session.execute(stmt)
        model = res.scalar_one_or_none()
        return self._to_domain(model) if model else None

    async def list_by_patient(self, patient_id: UUID) -> list[Booking]:
        stmt = (
            select(BookingModel)
            .where(BookingModel.patient_id == str(patient_id))
            .order_by(BookingModel.created_at.desc())
        )
        res = await self._session.execute(stmt)
        return [self._to_domain(row) for row in res.scalars().all()]

    async def list_by_provider(self, provider_id: UUID) -> list[Booking]:
        stmt = (
            select(BookingModel)
            .where(BookingModel.provider_id == str(provider_id))
            .order_by(BookingModel.created_at.desc())
        )
        res = await self._session.execute(stmt)
        return [self._to_domain(row) for row in res.scalars().all()]

    async def update_status(self, booking_id: UUID, status: BookingStatus) -> Booking | None:
        model = await self._session.get(BookingModel, str(booking_id))
        if model is None:
            return None
        model.status = status.value
        model.updated_at = datetime.now(UTC)
        await self._session.flush()
        return self._to_domain(model)


# ============================================================================
# 6. Review Repository
# ============================================================================


class SQLReviewRepository:
    """SQLAlchemy adapter for ReviewRepository."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    @staticmethod
    def _to_model(review: Review) -> ReviewModel:
        return ReviewModel(
            review_id=str(review.review_id),
            patient_id=str(review.patient_id),
            case_id=str(review.case_id) if review.case_id else None,
            provider_id=str(review.provider_id) if review.provider_id else None,
            doctor_id=str(review.doctor_id) if review.doctor_id else None,
            rating_overall=review.rating_overall,
            rating_treatment=review.rating_treatment,
            rating_communication=review.rating_communication,
            rating_facilities=review.rating_facilities,
            rating_value=review.rating_value,
            title=review.title,
            content=review.content,
            is_verified_patient=review.is_verified_patient,
            is_published=review.is_published,
            created_at=review.created_at,
            response_from_provider=review.response_from_provider,
        )

    @staticmethod
    def _to_domain(model: ReviewModel) -> Review:
        return Review(
            review_id=UUID(model.review_id),
            patient_id=UUID(model.patient_id),
            case_id=UUID(model.case_id) if model.case_id else None,
            provider_id=UUID(model.provider_id) if model.provider_id else None,
            doctor_id=UUID(model.doctor_id) if model.doctor_id else None,
            rating_overall=model.rating_overall,
            rating_treatment=model.rating_treatment,
            rating_communication=model.rating_communication,
            rating_facilities=model.rating_facilities,
            rating_value=model.rating_value,
            title=model.title,
            content=model.content,
            is_verified_patient=model.is_verified_patient,
            is_published=model.is_published,
            created_at=_with_utc(model.created_at),
            response_from_provider=model.response_from_provider,
        )

    async def save(self, review: Review) -> Review:
        model = await self._session.get(ReviewModel, str(review.review_id))
        if model is None:
            model = self._to_model(review)
            self._session.add(model)
        else:
            model.rating_overall = review.rating_overall
            model.rating_treatment = review.rating_treatment
            model.rating_communication = review.rating_communication
            model.rating_facilities = review.rating_facilities
            model.rating_value = review.rating_value
            model.title = review.title
            model.content = review.content
            model.is_published = review.is_published
            model.response_from_provider = review.response_from_provider
        await self._session.flush()
        return review

    async def get_by_id(self, review_id: UUID) -> Review | None:
        model = await self._session.get(ReviewModel, str(review_id))
        return self._to_domain(model) if model else None

    async def list_by_provider(self, provider_id: UUID) -> list[Review]:
        stmt = (
            select(ReviewModel)
            .where(
                ReviewModel.provider_id == str(provider_id),
                ReviewModel.is_published.is_(True),
            )
            .order_by(ReviewModel.created_at.desc())
        )
        res = await self._session.execute(stmt)
        return [self._to_domain(row) for row in res.scalars().all()]

    async def list_by_doctor(self, doctor_id: UUID) -> list[Review]:
        stmt = (
            select(ReviewModel)
            .where(
                ReviewModel.doctor_id == str(doctor_id),
                ReviewModel.is_published.is_(True),
            )
            .order_by(ReviewModel.created_at.desc())
        )
        res = await self._session.execute(stmt)
        return [self._to_domain(row) for row in res.scalars().all()]

    async def list_by_case(self, case_id: UUID) -> list[Review]:
        stmt = (
            select(ReviewModel)
            .where(
                ReviewModel.case_id == str(case_id),
                ReviewModel.is_published.is_(True),
            )
            .order_by(ReviewModel.created_at.desc())
        )
        res = await self._session.execute(stmt)
        return [self._to_domain(row) for row in res.scalars().all()]

    async def moderate_review(self, review_id: UUID, status: ModerationStatus) -> Review | None:
        model = await self._session.get(ReviewModel, str(review_id))
        if model is None:
            return None
        model.is_published = status == ModerationStatus.APPROVED
        await self._session.flush()
        return self._to_domain(model)


# ============================================================================
# 7. Messaging Repository
# ============================================================================


class SQLMessagingRepository:
    """SQLAlchemy adapter for MessagingRepository."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    @staticmethod
    def _thread_to_model(thread: MessageThread) -> MessageThreadModel:
        return MessageThreadModel(
            thread_id=str(thread.thread_id),
            case_id=str(thread.case_id),
            participants=[str(pid) for pid in thread.participants],
            subject=thread.subject,
            created_at=thread.created_at,
            last_message_at=thread.last_message_at,
            is_archived=thread.is_archived,
        )

    @staticmethod
    def _thread_to_domain(model: MessageThreadModel) -> MessageThread:
        return MessageThread(
            thread_id=UUID(model.thread_id),
            case_id=UUID(model.case_id),
            participants=[UUID(pid) for pid in model.participants],
            subject=model.subject,
            created_at=_with_utc(model.created_at),
            last_message_at=_with_utc(model.last_message_at),
            is_archived=model.is_archived,
        )

    @staticmethod
    def _message_to_model(msg: Message) -> MessageModel:
        return MessageModel(
            message_id=str(msg.message_id),
            thread_id=str(msg.thread_id),
            sender_id=str(msg.sender_id),
            sender_role=msg.sender_role,
            content=msg.content,
            attachments=msg.attachments,
            created_at=msg.created_at,
            is_read=msg.is_read,
        )

    @staticmethod
    def _message_to_domain(model: MessageModel) -> Message:
        return Message(
            message_id=UUID(model.message_id),
            thread_id=UUID(model.thread_id),
            sender_id=UUID(model.sender_id),
            sender_role=model.sender_role,
            content=model.content,
            attachments=model.attachments,
            created_at=_with_utc(model.created_at),
            is_read=model.is_read,
        )

    async def save_thread(self, thread: MessageThread) -> MessageThread:
        model = await self._session.get(MessageThreadModel, str(thread.thread_id))
        if model is None:
            model = self._thread_to_model(thread)
            self._session.add(model)
        else:
            model.participants = [str(pid) for pid in thread.participants]
            model.subject = thread.subject
            model.last_message_at = thread.last_message_at
            model.is_archived = thread.is_archived
        await self._session.flush()
        return thread

    async def get_thread_by_id(self, thread_id: UUID) -> MessageThread | None:
        model = await self._session.get(MessageThreadModel, str(thread_id))
        return self._thread_to_domain(model) if model else None

    async def get_thread_by_case(self, case_id: UUID) -> MessageThread | None:
        stmt = select(MessageThreadModel).where(MessageThreadModel.case_id == str(case_id))
        res = await self._session.execute(stmt)
        model = res.scalar_one_or_none()
        return self._thread_to_domain(model) if model else None

    async def save_message(self, message: Message) -> Message:
        model = await self._session.get(MessageModel, str(message.message_id))
        if model is None:
            model = self._message_to_model(message)
            self._session.add(model)
        else:
            model.is_read = message.is_read
        # Update thread's last_message_at
        thread = await self._session.get(MessageThreadModel, str(message.thread_id))
        if thread:
            thread.last_message_at = message.created_at
        await self._session.flush()
        return message

    async def list_messages_by_thread(self, thread_id: UUID) -> list[Message]:
        stmt = (
            select(MessageModel)
            .where(MessageModel.thread_id == str(thread_id))
            .order_by(MessageModel.created_at.asc())
        )
        res = await self._session.execute(stmt)
        return [self._message_to_domain(row) for row in res.scalars().all()]


# ============================================================================
# 8. Treatment Catalogue Repository
# ============================================================================


class SQLTreatmentCatalogueRepository:
    """SQLAlchemy adapter for TreatmentCatalogueRepository."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    @staticmethod
    def _treatment_to_model(treatment: Treatment) -> TreatmentModel:
        return TreatmentModel(
            treatment_id=treatment.treatment_id,
            slug=treatment.slug,
            title=treatment.title,
            category=treatment.category.value,
            description=treatment.description,
            typical_duration_days=treatment.typical_duration_days,
            cost_range_usd_min=treatment.cost_range_usd_min,
            cost_range_usd_max=treatment.cost_range_usd_max,
            popular_destinations=treatment.popular_destinations,
            recovery_time_weeks=treatment.recovery_time_weeks,
            success_rate_percentage=treatment.success_rate_percentage,
        )

    @staticmethod
    def _treatment_to_domain(model: TreatmentModel) -> Treatment:
        return Treatment(
            treatment_id=model.treatment_id,
            slug=model.slug,
            title=model.title,
            category=TreatmentCategory(model.category),
            description=model.description,
            typical_duration_days=model.typical_duration_days,
            cost_range_usd_min=model.cost_range_usd_min,
            cost_range_usd_max=model.cost_range_usd_max,
            popular_destinations=model.popular_destinations,
            recovery_time_weeks=model.recovery_time_weeks,
            success_rate_percentage=model.success_rate_percentage,
        )

    @staticmethod
    def _destination_to_model(dest: Destination) -> DestinationModel:
        return DestinationModel(
            country_code=dest.country_code.upper().strip(),
            country_name=dest.country_name,
            slug=dest.slug,
            capital=dest.capital,
            visa_requirements_summary=dest.visa_requirements_summary,
            currency=dest.currency,
            average_cost_savings_vs_us=dest.average_cost_savings_vs_us,
            popular_specialties=dest.popular_specialties,
            jci_accredited_count=dest.jci_accredited_count,
            description=dest.description,
        )

    @staticmethod
    def _destination_to_domain(model: DestinationModel) -> Destination:
        return Destination(
            country_code=model.country_code,
            country_name=model.country_name,
            slug=model.slug,
            capital=model.capital,
            visa_requirements_summary=model.visa_requirements_summary,
            currency=model.currency,
            average_cost_savings_vs_us=model.average_cost_savings_vs_us,
            popular_specialties=model.popular_specialties,
            jci_accredited_count=model.jci_accredited_count,
            description=model.description,
        )

    async def save_treatment(self, treatment: Treatment) -> Treatment:
        model = await self._session.get(TreatmentModel, treatment.treatment_id)
        if model is None:
            model = self._treatment_to_model(treatment)
            self._session.add(model)
        else:
            model.slug = treatment.slug
            model.title = treatment.title
            model.category = treatment.category.value
            model.description = treatment.description
            model.typical_duration_days = treatment.typical_duration_days
            model.cost_range_usd_min = treatment.cost_range_usd_min
            model.cost_range_usd_max = treatment.cost_range_usd_max
            model.popular_destinations = treatment.popular_destinations
            model.recovery_time_weeks = treatment.recovery_time_weeks
            model.success_rate_percentage = treatment.success_rate_percentage
        await self._session.flush()
        return treatment

    async def get_treatment_by_id(self, treatment_id: str) -> Treatment | None:
        model = await self._session.get(TreatmentModel, treatment_id)
        return self._treatment_to_domain(model) if model else None

    async def get_treatment_by_slug(self, slug: str) -> Treatment | None:
        stmt = select(TreatmentModel).where(TreatmentModel.slug == slug)
        res = await self._session.execute(stmt)
        model = res.scalar_one_or_none()
        return self._treatment_to_domain(model) if model else None

    async def list_treatments(self, category: TreatmentCategory | None = None) -> list[Treatment]:
        stmt = select(TreatmentModel)
        if category:
            stmt = stmt.where(TreatmentModel.category == category.value)
        stmt = stmt.order_by(TreatmentModel.title.asc())
        res = await self._session.execute(stmt)
        return [self._treatment_to_domain(row) for row in res.scalars().all()]

    async def save_destination(self, destination: Destination) -> Destination:
        code = destination.country_code.upper().strip()
        model = await self._session.get(DestinationModel, code)
        if model is None:
            model = self._destination_to_model(destination)
            self._session.add(model)
        else:
            model.country_name = destination.country_name
            model.slug = destination.slug
            model.capital = destination.capital
            model.visa_requirements_summary = destination.visa_requirements_summary
            model.currency = destination.currency
            model.average_cost_savings_vs_us = destination.average_cost_savings_vs_us
            model.popular_specialties = destination.popular_specialties
            model.jci_accredited_count = destination.jci_accredited_count
            model.description = destination.description
        await self._session.flush()
        return destination

    async def get_destination_by_code(self, country_code: str) -> Destination | None:
        model = await self._session.get(DestinationModel, country_code.upper().strip())
        return self._destination_to_domain(model) if model else None

    async def get_destination_by_slug(self, slug: str) -> Destination | None:
        stmt = select(DestinationModel).where(DestinationModel.slug == slug)
        res = await self._session.execute(stmt)
        model = res.scalar_one_or_none()
        return self._destination_to_domain(model) if model else None

    async def list_destinations(self) -> list[Destination]:
        stmt = select(DestinationModel).order_by(DestinationModel.country_name.asc())
        res = await self._session.execute(stmt)
        return [self._destination_to_domain(row) for row in res.scalars().all()]


# ============================================================================
# 9. Dedicated Destination Repository Adapter
# ============================================================================


class SQLDestinationRepository:
    """SQLAlchemy adapter implementing DestinationRepository protocol."""

    def __init__(self, session: AsyncSession) -> None:
        self._catalogue = SQLTreatmentCatalogueRepository(session)

    async def save(self, destination: Destination) -> Destination:
        return await self._catalogue.save_destination(destination)

    async def get_by_code(self, country_code: str) -> Destination | None:
        return await self._catalogue.get_destination_by_code(country_code)

    async def get_by_slug(self, slug: str) -> Destination | None:
        return await self._catalogue.get_destination_by_slug(slug)

    async def list_all(self) -> list[Destination]:
        return await self._catalogue.list_destinations()


# ============================================================================
# 9. MediVoyage Fixture Seeder Helper
# ============================================================================


async def seed_medivoyage_fixtures(
    session: AsyncSession, fixtures: dict[str, Any]
) -> dict[str, int]:
    """Seed a database session with deterministic MediVoyage fixtures.

    Args:
        session: Active async SQLAlchemy session.
        fixtures: Parsed dictionary from medivoyage_fixtures.json.

    Returns:
        Summary counts of seeded entities.
    """
    counts = {
        "destinations": 0,
        "treatments": 0,
        "providers": 0,
        "patient_accounts": 0,
        "cases": 0,
        "quotes": 0,
        "reviews": 0,
    }

    # 1. Seed Destinations
    dest_repo = SQLTreatmentCatalogueRepository(session)
    for raw_dest in fixtures.get("destinations", []):
        dest = Destination(**raw_dest)
        await dest_repo.save_destination(dest)
        counts["destinations"] += 1

    # 2. Seed Treatments
    for raw_tx in fixtures.get("treatments", []):
        tx = Treatment(**raw_tx)
        await dest_repo.save_treatment(tx)
        counts["treatments"] += 1

    # 3. Seed Providers
    provider_repo = SQLProviderProfileRepository(session)
    for raw_provider in fixtures.get("hospitals", []):
        provider = ProviderProfile(**raw_provider)
        await provider_repo.save(provider)
        counts["providers"] += 1

    # 4. Seed Patients
    patient_repo = SQLPatientAccountRepository(session)
    for raw_patient in fixtures.get("sample_patients", []):
        patient = PatientAccount(**raw_patient)
        await patient_repo.save(patient)
        counts["patient_accounts"] += 1

    # 5. Seed Cases
    case_repo = SQLMedicalCaseRepository(session)
    for raw_case in fixtures.get("sample_cases", []):
        case = MedicalCase(**raw_case)
        await case_repo.save(case)
        counts["cases"] += 1

    # 6. Seed Quotes
    quote_repo = SQLQuoteRepository(session)
    for raw_quote in fixtures.get("sample_quotes", []):
        quote = ProviderQuote(**raw_quote)
        await quote_repo.save(quote)
        counts["quotes"] += 1

    # 7. Seed Reviews
    review_repo = SQLReviewRepository(session)
    for raw_review in fixtures.get("sample_reviews", []):
        review = Review(**raw_review)
        await review_repo.save(review)
        counts["reviews"] += 1

    await session.flush()
    return counts
