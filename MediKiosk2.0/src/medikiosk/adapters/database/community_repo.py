"""SQLAlchemy repository and regional West Bengal seed catalog for Community Hub."""

from __future__ import annotations

import hashlib
from collections.abc import Sequence
from datetime import UTC, datetime
from statistics import median
from uuid import UUID, uuid5

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from medikiosk.adapters.database.community_models import (
    CommunityHospitalModel,
    CommunityReviewModel,
)
from medikiosk.domain.community_safety import build_review_content_hash
from medikiosk.domain.contracts.community import (
    CommunityHospitalProfile,
    CommunityReview,
    CorridorCategory,
    HospitalCategory,
    VerificationTier,
)
from medikiosk.domain.errors import StorageError

_SEED_NAMESPACE = UUID("b7c9d4c2-8b3d-4b2b-9f5c-0c4a3e4a9211")


def _seed_review_uuid(key: str) -> UUID:
    return uuid5(_SEED_NAMESPACE, key)


def _seed_author_fp(key: str) -> str:
    return hashlib.sha256(f"seed-contributor:{key}".encode()).hexdigest()


def _default_hospital_seeds() -> list[CommunityHospitalModel]:
    return [
        CommunityHospitalModel(
            hospital_id="ipgmer-sskm-kolkata",
            name="IPGME&R & SSKM Hospital (PG Hospital)",
            city="Kolkata",
            district="Kolkata",
            state="West Bengal",
            corridor_category=CorridorCategory.KOLKATA_TERTIARY.value,
            hospital_category=HospitalCategory.GOVERNMENT_TERTIARY.value,
            abdm_hfr_id="IN1910001024",
            abdm_hip_verified=True,
            pmjay_empaneled=True,
            swasthya_sathi_empaneled=True,
            cashless_desks_json=["Swasthya Sathi", "PM-JAY", "WBHS"],
            specialties_json=[
                "Cardiology",
                "Cardiothoracic Surgery",
                "Neurology",
                "Nephrology",
                "General Medicine",
            ],
            average_opd_wait_mins=95,
            emergency_24x7=True,
            icu_beds_estimate=180,
            baseline_transparency_score=4.5,
            baseline_trust_score=4.6,
            baseline_median_oop_inr=450,
            baseline_cashless_honored_rate=0.94,
            highlights_json=[
                "Apex super-specialty referral center with zero/minimal OPD fee structure",
                "Dedicated Swasthya Sathi & PM-JAY facilitation desk near Main Block",
                "Accepts MediKiosk portable intake & NEWS2 vitals sheets for faster triage",
            ],
        ),
        CommunityHospitalModel(
            hospital_id="medical-college-kolkata",
            name="Medical College & Hospital, Kolkata",
            city="Kolkata",
            district="Kolkata",
            state="West Bengal",
            corridor_category=CorridorCategory.KOLKATA_TERTIARY.value,
            hospital_category=HospitalCategory.GOVERNMENT_TERTIARY.value,
            abdm_hfr_id="IN1910001011",
            abdm_hip_verified=True,
            pmjay_empaneled=True,
            swasthya_sathi_empaneled=True,
            cashless_desks_json=["Swasthya Sathi", "PM-JAY", "Niramoy Free Medicines"],
            specialties_json=[
                "Oncology",
                "Cardiology",
                "Ophthalmology",
                "General Surgery",
                "Maternal & Child Health",
            ],
            average_opd_wait_mins=88,
            emergency_24x7=True,
            icu_beds_estimate=150,
            baseline_transparency_score=4.4,
            baseline_trust_score=4.5,
            baseline_median_oop_inr=380,
            baseline_cashless_honored_rate=0.92,
            highlights_json=[
                "Regional oncology & surgical referral hub serving all South Bengal districts",
                "Fair-price diagnostic & Niramoy medicine counters inside campus",
                "Morning OPD queues move faster with pre-printed triage & prescription scans",
            ],
        ),
        CommunityHospitalModel(
            hospital_id="nrs-medical-kolkata",
            name="Nil Ratan Sircar (NRS) Medical College & Hospital",
            city="Kolkata",
            district="Kolkata",
            state="West Bengal",
            corridor_category=CorridorCategory.KOLKATA_TERTIARY.value,
            hospital_category=HospitalCategory.GOVERNMENT_TERTIARY.value,
            abdm_hfr_id="IN1910001038",
            abdm_hip_verified=True,
            pmjay_empaneled=True,
            swasthya_sathi_empaneled=True,
            cashless_desks_json=["Swasthya Sathi", "PM-JAY"],
            specialties_json=[
                "Hematology",
                "Cardiology",
                "Trauma & Emergency",
                "Orthopedics",
                "Pulmonology",
            ],
            average_opd_wait_mins=82,
            emergency_24x7=True,
            icu_beds_estimate=120,
            baseline_transparency_score=4.3,
            baseline_trust_score=4.4,
            baseline_median_oop_inr=420,
            baseline_cashless_honored_rate=0.91,
            highlights_json=[
                "High-volume hematology and acute trauma center steps from Sealdah railhead",
                "Quick emergency stabilization with ABDM QR health ID token desk",
            ],
        ),
        CommunityHospitalModel(
            hospital_id="tata-medical-newtown",
            name="Tata Medical Center, New Town",
            city="Kolkata",
            district="North 24 Parganas",
            state="West Bengal",
            corridor_category=CorridorCategory.KOLKATA_TERTIARY.value,
            hospital_category=HospitalCategory.CHARITY_TRUST.value,
            abdm_hfr_id="IN1910002089",
            abdm_hip_verified=True,
            pmjay_empaneled=True,
            swasthya_sathi_empaneled=True,
            cashless_desks_json=["Swasthya Sathi", "PM-JAY", "Charitable Financial Aid"],
            specialties_json=[
                "Medical Oncology",
                "Surgical Oncology",
                "Radiation Therapy",
                "Hematology",
                "Palliative Care",
            ],
            average_opd_wait_mins=42,
            emergency_24x7=True,
            icu_beds_estimate=64,
            baseline_transparency_score=4.8,
            baseline_trust_score=4.9,
            baseline_median_oop_inr=6200,
            baseline_cashless_honored_rate=0.95,
            highlights_json=[
                "Transparent published tariff bands and structured financial counseling",
                "Low turnaround friction when district pathology slides & scans arrive together",
            ],
        ),
        CommunityHospitalModel(
            hospital_id="rn-tagore-mukundapur",
            name="Rabindranath Tagore International Institute of Cardiac Sciences",
            city="Kolkata",
            district="Kolkata",
            state="West Bengal",
            corridor_category=CorridorCategory.KOLKATA_TERTIARY.value,
            hospital_category=HospitalCategory.PRIVATE_SPECIALTY.value,
            abdm_hfr_id="IN1910003105",
            abdm_hip_verified=True,
            pmjay_empaneled=True,
            swasthya_sathi_empaneled=True,
            cashless_desks_json=["Swasthya Sathi", "PM-JAY", "TPA Cashless"],
            specialties_json=[
                "Interventional Cardiology",
                "Cardiac Surgery",
                "Nephrology & Transplant",
                "Critical Care",
            ],
            average_opd_wait_mins=36,
            emergency_24x7=True,
            icu_beds_estimate=140,
            baseline_transparency_score=4.1,
            baseline_trust_score=4.4,
            baseline_median_oop_inr=9500,
            baseline_cashless_honored_rate=0.86,
            highlights_json=[
                "Rapid cath-lab & cardiac triage along EM Bypass corridor",
                "Request written Swasthya Sathi pre-auth confirmation before planned admission",
            ],
        ),
        CommunityHospitalModel(
            hospital_id="burdwan-medical-college",
            name="Burdwan Medical College & Hospital",
            city="Bardhaman",
            district="Purba Bardhaman",
            state="West Bengal",
            corridor_category=CorridorCategory.DISTRICT_HUB.value,
            hospital_category=HospitalCategory.DISTRICT_HOSPITAL.value,
            abdm_hfr_id="IN1910004012",
            abdm_hip_verified=True,
            pmjay_empaneled=True,
            swasthya_sathi_empaneled=True,
            cashless_desks_json=["Swasthya Sathi", "PM-JAY", "Niramoy"],
            specialties_json=[
                "General Medicine",
                "Cardiology",
                "Orthopedics",
                "Maternal & Child Health",
                "Emergency Trauma",
            ],
            average_opd_wait_mins=54,
            emergency_24x7=True,
            icu_beds_estimate=72,
            baseline_transparency_score=4.3,
            baseline_trust_score=4.3,
            baseline_median_oop_inr=320,
            baseline_cashless_honored_rate=0.92,
            highlights_json=[
                "Strong primary stabilization & cardiac screening hub before Kolkata referral",
                "Saves families 3-5 hours travel for routine diagnostics and follow-up refills",
            ],
        ),
        CommunityHospitalModel(
            hospital_id="bankura-sammilani-medical",
            name="Bankura Sammilani Medical College & Hospital",
            city="Bankura",
            district="Bankura",
            state="West Bengal",
            corridor_category=CorridorCategory.DISTRICT_HUB.value,
            hospital_category=HospitalCategory.DISTRICT_HOSPITAL.value,
            abdm_hfr_id="IN1910004055",
            abdm_hip_verified=True,
            pmjay_empaneled=True,
            swasthya_sathi_empaneled=True,
            cashless_desks_json=["Swasthya Sathi", "PM-JAY", "Sishu Sathi"],
            specialties_json=[
                "General Medicine",
                "Pediatrics",
                "Dialysis & Nephrology",
                "Emergency Medicine",
                "Pulmonology",
            ],
            average_opd_wait_mins=48,
            emergency_24x7=True,
            icu_beds_estimate=58,
            baseline_transparency_score=4.4,
            baseline_trust_score=4.4,
            baseline_median_oop_inr=290,
            baseline_cashless_honored_rate=0.93,
            highlights_json=[
                "Trusted Rarh Bengal anchor hospital for dialysis, pediatrics, and maternal care",
                "Swasthya Sathi verification desk processes pre-referral paperwork cleanly",
            ],
        ),
        CommunityHospitalModel(
            hospital_id="nbmc-siliguri",
            name="North Bengal Medical College & Hospital",
            city="Siliguri",
            district="Darjeeling",
            state="West Bengal",
            corridor_category=CorridorCategory.DISTRICT_HUB.value,
            hospital_category=HospitalCategory.DISTRICT_HOSPITAL.value,
            abdm_hfr_id="IN1910005019",
            abdm_hip_verified=True,
            pmjay_empaneled=True,
            swasthya_sathi_empaneled=True,
            cashless_desks_json=["Swasthya Sathi", "PM-JAY"],
            specialties_json=[
                "Trauma & Orthopedics",
                "General Medicine",
                "Neurology",
                "Pediatrics",
                "Infectious Disease",
            ],
            average_opd_wait_mins=58,
            emergency_24x7=True,
            icu_beds_estimate=85,
            baseline_transparency_score=4.2,
            baseline_trust_score=4.3,
            baseline_median_oop_inr=360,
            baseline_cashless_honored_rate=0.90,
            highlights_json=[
                "Primary North Bengal referral anchor; avoids overnight Kolkata transfer if stable",
            ],
        ),
    ]


def _default_review_seeds() -> list[CommunityReviewModel]:
    now_base = datetime(2026, 10, 18, 9, 30, tzinfo=UTC)
    raw_specs = [
        (
            "seed-sskm-1",
            "ipgmer-sskm-kolkata",
            "Cardiology OPD",
            "2026-10",
            "Caregiver-Burdwan",
            5,
            85,
            4,
            5,
            4,
            True,
            True,
            350,
            "Senior cardiology team reviewed MediKiosk summary and honored Swasthya Sathi tests.",
            "Arrive before 8:00 AM for OPD token queues; carry previous ECG prints.",
        ),
        (
            "seed-sskm-2",
            "ipgmer-sskm-kolkata",
            "Neurology",
            "2026-09",
            "Community-Hooghly",
            4,
            105,
            4,
            4,
            4,
            True,
            None,
            550,
            "Accurate diagnosis and zero consult fee; diagnostic billing stayed transparent.",
            "MRI wait slots can extend over multiple days unless marked urgent triage.",
        ),
        (
            "seed-mck-1",
            "medical-college-kolkata",
            "Oncology & General Surgery",
            "2026-10",
            "Caregiver-Nadia",
            5,
            80,
            4,
            5,
            5,
            True,
            True,
            320,
            "Niramoy counter supplied medicines at low OOP cost with clear chemo schedule notes.",
            "Carry photocopies of Swasthya Sathi card and referral note before reaching Desk 3.",
        ),
        (
            "seed-nrs-1",
            "nrs-medical-kolkata",
            "Emergency & Hematology",
            "2026-10",
            "Caregiver-Howrah",
            4,
            72,
            4,
            4,
            4,
            True,
            True,
            410,
            "Close to Sealdah railhead; saved golden-hour time and linked ABDM lab history.",
            "Emergency corridor gets crowded mid-morning; keep one attendant near registration.",
        ),
        (
            "seed-tata-1",
            "tata-medical-newtown",
            "Medical Oncology",
            "2026-10",
            "Caregiver-Bankura",
            5,
            40,
            5,
            5,
            5,
            True,
            True,
            5800,
            "Diagnostic rates and Swasthya Sathi subsidy were itemized upfront cleanly.",
            "Book follow-up slots online in advance to avoid same-day rescheduling.",
        ),
        (
            "seed-rn-1",
            "rn-tagore-mukundapur",
            "Cardiac Care",
            "2026-09",
            "PatientAdvocate-South24",
            4,
            34,
            5,
            4,
            4,
            True,
            True,
            9200,
            "Fast ECG and echocardiogram turnaround under 45 minutes with clear cath briefing.",
            "Confirm non-package consumables with the cashless TPA desk before admission.",
        ),
        (
            "seed-burdwan-1",
            "burdwan-medical-college",
            "General Medicine & Cardiology",
            "2026-10",
            "Caregiver-Katwa",
            4,
            50,
            4,
            5,
            4,
            True,
            True,
            300,
            "Handled BP stabilization and lipid follow-up locally without a Kolkata trip.",
            "Ask for digital discharge summary printout before leaving afternoon ward desk.",
        ),
        (
            "seed-bankura-1",
            "bankura-sammilani-medical",
            "Dialysis & General Medicine",
            "2026-10",
            "Caregiver-Bishnupur",
            5,
            44,
            4,
            5,
            5,
            True,
            True,
            260,
            "Swasthya Sathi dialysis desk honored cashless coverage with clear Bengali guidance.",
            "Arrive 30 mins prior to morning dialysis shift for vitals logging.",
        ),
        (
            "seed-nbmc-1",
            "nbmc-siliguri",
            "Trauma & Medicine",
            "2026-09",
            "Caregiver-Jalpaiguri",
            4,
            55,
            4,
            4,
            4,
            True,
            True,
            350,
            "Rapid emergency stabilization without needing overnight road transfer south.",
            "Sub-specialty super-consults are mainly scheduled on fixed weekday mornings.",
        ),
    ]
    models: list[CommunityReviewModel] = []
    for idx, (
        key,
        hospital_id,
        dept,
        month,
        alias,
        rating,
        wait_mins,
        hygiene,
        billing,
        respect,
        ss,
        pm,
        oop,
        pros,
        cautions,
    ) in enumerate(raw_specs):
        models.append(
            CommunityReviewModel(
                review_id=str(_seed_review_uuid(key)),
                hospital_id=hospital_id,
                verification_tier=VerificationTier.PEER_REVIEWED_CONTRIBUTOR.value,
                session_id=None,
                reviewer_alias=alias,
                visit_month=month,
                department=dept,
                overall_rating=rating,
                wait_time_minutes=wait_mins,
                hygiene_rating=hygiene,
                billing_transparency_rating=billing,
                staff_respect_rating=respect,
                swasthya_sathi_honored=ss,
                pmjay_honored=pm,
                oop_cost_inr=oop,
                pros=pros,
                cautions=cautions,
                content_hash=build_review_content_hash(hospital_id, dept, month, pros, cautions),
                author_fingerprint=_seed_author_fp(key),
                helpful_count=4 + (idx % 5),
                created_at=now_base,
            )
        )
    return models


class SQLCommunityRepository:
    """SQLAlchemy-backed repository for Verified Community Hospital Insights Hub."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    @staticmethod
    def _review_to_domain(model: CommunityReviewModel) -> CommunityReview:
        created = (
            model.created_at
            if model.created_at.tzinfo is not None
            else model.created_at.replace(tzinfo=UTC)
        )
        return CommunityReview(
            review_id=UUID(model.review_id),
            hospital_id=model.hospital_id,
            verification_tier=VerificationTier(model.verification_tier),
            session_id=UUID(model.session_id) if model.session_id else None,
            reviewer_alias=model.reviewer_alias,
            visit_month=model.visit_month,
            department=model.department,
            overall_rating=model.overall_rating,
            wait_time_minutes=model.wait_time_minutes,
            hygiene_rating=model.hygiene_rating,
            billing_transparency_rating=model.billing_transparency_rating,
            staff_respect_rating=model.staff_respect_rating,
            swasthya_sathi_honored=model.swasthya_sathi_honored,
            pmjay_honored=model.pmjay_honored,
            oop_cost_inr=model.oop_cost_inr,
            pros=model.pros,
            cautions=model.cautions,
            content_hash=model.content_hash,
            author_fingerprint=model.author_fingerprint,
            helpful_count=model.helpful_count,
            created_at=created,
        )

    @staticmethod
    def _hospital_to_domain(
        model: CommunityHospitalModel,
        reviews: Sequence[CommunityReviewModel],
    ) -> CommunityHospitalProfile:
        total_reviews = len(reviews)
        verified_count = sum(
            1 for r in reviews if r.verification_tier == VerificationTier.VERIFIED_KIOSK_VISIT.value
        )
        if reviews:
            weights = [
                2.0 if r.verification_tier == VerificationTier.VERIFIED_KIOSK_VISIT.value else 1.0
                for r in reviews
            ]
            w_sum = sum(weights)
            weighted_rating_sum = sum(
                r.overall_rating * w for r, w in zip(reviews, weights, strict=True)
            )
            trust_score = round(min(5.0, max(0.0, weighted_rating_sum / w_sum)), 2)
            transparency_score = round(
                min(
                    5.0,
                    max(
                        0.0,
                        sum(
                            r.billing_transparency_rating * w
                            for r, w in zip(reviews, weights, strict=True)
                        )
                        / w_sum,
                    ),
                ),
                2,
            )
            avg_wait = round(
                sum(r.wait_time_minutes * w for r, w in zip(reviews, weights, strict=True)) / w_sum
            )
            oops = [r.oop_cost_inr for r in reviews if r.oop_cost_inr is not None]
            median_oop = int(median(oops)) if oops else model.baseline_median_oop_inr
            honored_flags = [
                flag
                for r in reviews
                for flag in (r.swasthya_sathi_honored, r.pmjay_honored)
                if flag is not None
            ]
            cashless_rate = (
                round(sum(1 for f in honored_flags if f) / len(honored_flags), 2)
                if honored_flags
                else model.baseline_cashless_honored_rate
            )
        else:
            trust_score = model.baseline_trust_score
            transparency_score = model.baseline_transparency_score
            avg_wait = model.average_opd_wait_mins
            median_oop = model.baseline_median_oop_inr
            cashless_rate = model.baseline_cashless_honored_rate

        return CommunityHospitalProfile(
            hospital_id=model.hospital_id,
            name=model.name,
            city=model.city,
            district=model.district,
            state=model.state,
            corridor_category=CorridorCategory(model.corridor_category),
            hospital_category=HospitalCategory(model.hospital_category),
            abdm_hfr_id=model.abdm_hfr_id,
            abdm_hip_verified=model.abdm_hip_verified,
            pmjay_empaneled=model.pmjay_empaneled,
            swasthya_sathi_empaneled=model.swasthya_sathi_empaneled,
            cashless_desks=tuple(model.cashless_desks_json or []),
            specialties=tuple(model.specialties_json or []),
            average_opd_wait_mins=avg_wait,
            emergency_24x7=model.emergency_24x7,
            icu_beds_estimate=model.icu_beds_estimate,
            transparency_score=transparency_score,
            trust_score=trust_score,
            total_reviews=total_reviews,
            verified_reviews_count=verified_count,
            median_oop_bill_inr=median_oop,
            cashless_honored_rate=cashless_rate,
            highlights=tuple(model.highlights_json or []),
        )

    async def seed_defaults_if_empty(self) -> None:
        try:
            res = await self._session.execute(
                select(func.count()).select_from(CommunityHospitalModel)
            )
            count = int(res.scalar_one() or 0)
            if count > 0:
                return
            for hospital in _default_hospital_seeds():
                self._session.add(hospital)
            await self._session.flush()
            for review in _default_review_seeds():
                self._session.add(review)
            await self._session.flush()
        except IntegrityError:
            await self._session.rollback()
        except SQLAlchemyError as exc:
            raise StorageError(f"Failed to seed community catalog: {type(exc).__name__}") from exc

    async def list_hospitals(
        self,
        *,
        district: str | None = None,
        corridor_category: CorridorCategory | None = None,
        search: str | None = None,
        swasthya_sathi_only: bool = False,
        pmjay_only: bool = False,
    ) -> list[CommunityHospitalProfile]:
        try:
            stmt = select(CommunityHospitalModel)
            if district and district.strip():
                stmt = stmt.where(
                    func.lower(CommunityHospitalModel.district) == district.strip().lower()
                )
            if corridor_category is not None:
                stmt = stmt.where(
                    CommunityHospitalModel.corridor_category == corridor_category.value
                )
            if swasthya_sathi_only:
                stmt = stmt.where(CommunityHospitalModel.swasthya_sathi_empaneled.is_(True))
            if pmjay_only:
                stmt = stmt.where(CommunityHospitalModel.pmjay_empaneled.is_(True))

            hospitals = (await self._session.execute(stmt)).scalars().all()
            review_rows = (
                (await self._session.execute(select(CommunityReviewModel))).scalars().all()
            )
            by_hospital: dict[str, list[CommunityReviewModel]] = {}
            for row in review_rows:
                by_hospital.setdefault(row.hospital_id, []).append(row)

            profiles = [
                self._hospital_to_domain(h, by_hospital.get(h.hospital_id, [])) for h in hospitals
            ]
            if search and search.strip():
                q = search.strip().lower()
                profiles = [
                    p
                    for p in profiles
                    if q in p.name.lower()
                    or q in p.district.lower()
                    or q in p.city.lower()
                    or any(q in spec.lower() for spec in p.specialties)
                ]
            profiles.sort(key=lambda p: (-p.trust_score, -p.total_reviews, p.name))
            return profiles
        except SQLAlchemyError as exc:
            raise StorageError(f"Failed to list hospitals: {type(exc).__name__}") from exc

    async def get_hospital(self, hospital_id: str) -> CommunityHospitalProfile | None:
        try:
            res = await self._session.execute(
                select(CommunityHospitalModel).where(
                    CommunityHospitalModel.hospital_id == hospital_id
                )
            )
            model = res.scalar_one_or_none()
            if model is None:
                return None
            reviews = (
                (
                    await self._session.execute(
                        select(CommunityReviewModel).where(
                            CommunityReviewModel.hospital_id == hospital_id
                        )
                    )
                )
                .scalars()
                .all()
            )
            return self._hospital_to_domain(model, reviews)
        except SQLAlchemyError as exc:
            raise StorageError(f"Failed to load hospital: {type(exc).__name__}") from exc

    async def list_reviews(
        self,
        hospital_id: str,
        *,
        limit: int = 50,
    ) -> list[CommunityReview]:
        try:
            stmt = (
                select(CommunityReviewModel)
                .where(CommunityReviewModel.hospital_id == hospital_id)
                .order_by(CommunityReviewModel.created_at.desc())
                .limit(limit)
            )
            rows = (await self._session.execute(stmt)).scalars().all()
            domain_rows = [self._review_to_domain(r) for r in rows]
            # Sort verified kiosk visits ahead of peer reviews for trustworthy clinical visibility.
            domain_rows.sort(
                key=lambda r: (
                    0 if r.verification_tier == VerificationTier.VERIFIED_KIOSK_VISIT else 1,
                    -r.helpful_count,
                    -r.created_at.timestamp(),
                )
            )
            return domain_rows
        except SQLAlchemyError as exc:
            raise StorageError(f"Failed to list reviews: {type(exc).__name__}") from exc

    async def find_review_by_hash(self, content_hash: str) -> CommunityReview | None:
        try:
            res = await self._session.execute(
                select(CommunityReviewModel).where(
                    CommunityReviewModel.content_hash == content_hash
                )
            )
            model = res.scalar_one_or_none()
            return self._review_to_domain(model) if model is not None else None
        except SQLAlchemyError as exc:
            raise StorageError(f"Failed to check review hash: {type(exc).__name__}") from exc

    async def find_recent_author_review(
        self,
        hospital_id: str,
        author_fingerprint: str,
    ) -> CommunityReview | None:
        try:
            res = await self._session.execute(
                select(CommunityReviewModel)
                .where(
                    CommunityReviewModel.hospital_id == hospital_id,
                    CommunityReviewModel.author_fingerprint == author_fingerprint,
                )
                .order_by(CommunityReviewModel.created_at.desc())
                .limit(1)
            )
            model = res.scalar_one_or_none()
            return self._review_to_domain(model) if model is not None else None
        except SQLAlchemyError as exc:
            raise StorageError(f"Failed to inspect author history: {type(exc).__name__}") from exc

    async def save_review(self, review: CommunityReview) -> CommunityReview:
        try:
            self._session.add(
                CommunityReviewModel(
                    review_id=str(review.review_id),
                    hospital_id=review.hospital_id,
                    verification_tier=review.verification_tier.value,
                    session_id=str(review.session_id) if review.session_id else None,
                    reviewer_alias=review.reviewer_alias,
                    visit_month=review.visit_month,
                    department=review.department,
                    overall_rating=review.overall_rating,
                    wait_time_minutes=review.wait_time_minutes,
                    hygiene_rating=review.hygiene_rating,
                    billing_transparency_rating=review.billing_transparency_rating,
                    staff_respect_rating=review.staff_respect_rating,
                    swasthya_sathi_honored=review.swasthya_sathi_honored,
                    pmjay_honored=review.pmjay_honored,
                    oop_cost_inr=review.oop_cost_inr,
                    pros=review.pros,
                    cautions=review.cautions,
                    content_hash=review.content_hash,
                    author_fingerprint=review.author_fingerprint,
                    helpful_count=review.helpful_count,
                    created_at=review.created_at,
                )
            )
            await self._session.flush()
            return review
        except IntegrityError as exc:
            raise StorageError("Duplicate review detected") from exc
        except SQLAlchemyError as exc:
            raise StorageError(f"Failed to persist review: {type(exc).__name__}") from exc

    async def increment_helpful(self, review_id: UUID) -> CommunityReview | None:
        try:
            res = await self._session.execute(
                select(CommunityReviewModel).where(CommunityReviewModel.review_id == str(review_id))
            )
            model = res.scalar_one_or_none()
            if model is None:
                return None
            model.helpful_count += 1
            await self._session.flush()
            return self._review_to_domain(model)
        except SQLAlchemyError as exc:
            raise StorageError(f"Failed to increment helpful count: {type(exc).__name__}") from exc
