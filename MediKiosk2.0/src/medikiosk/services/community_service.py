"""Application service for Verified Community Hospital Insights Hub."""

from __future__ import annotations

import json
import uuid
from datetime import UTC, datetime
from uuid import UUID

import structlog
from pydantic import BaseModel, Field

from medikiosk.domain.community_safety import (
    build_author_fingerprint,
    build_deterministic_synthesis,
    build_review_content_hash,
    detect_pii_categories,
    sanitize_public_alias,
)
from medikiosk.domain.contracts.audit import AuditEvent, AuditEventType
from medikiosk.domain.contracts.community import (
    CommunityHospitalProfile,
    CommunityReview,
    CorridorCategory,
    CorridorComparisonSide,
    DistrictCorridorComparison,
    HospitalAISynthesis,
    VerificationTier,
)
from medikiosk.domain.contracts.session import SessionStatus
from medikiosk.domain.errors import LLMError, LLMParseError, ValidationError
from medikiosk.ports.audit import AuditRepository
from medikiosk.ports.cache import CachePort
from medikiosk.ports.community import CommunityRepository
from medikiosk.ports.database import SessionRepository
from medikiosk.ports.llm import LLMPort

log = structlog.get_logger(__name__)

_SYNTHESIS_CACHE_TTL_SECONDS = 300
_AUTHOR_COOLDOWN_SECONDS = 86400

_COMMUNITY_SYNTHESIS_SYSTEM_PROMPT = (
    "You are a neutral public-health hospital transparency analyst for West Bengal, India. "
    "Summarize community-reported hospital experiences concisely for patients and caregivers. "
    "Give higher evidentiary weight to Verified Kiosk Visits over general peer reports. "
    "NEVER fabricate clinical outcomes, NEVER include personal names or phone numbers, and "
    "stay grounded strictly in the provided review facts."
)


class _LLMSynthesisPayload(BaseModel):
    """Structured output schema requested from LLMPort.generate_structured."""

    summary_headline: str = Field(..., min_length=4, max_length=280)
    key_strengths: list[str] = Field(default_factory=list, max_length=5)
    recurring_cautions: list[str] = Field(default_factory=list, max_length=5)
    best_for: list[str] = Field(default_factory=list, max_length=5)
    estimated_opd_wait_window: str = Field(..., min_length=3, max_length=120)
    cashless_reliability_note: str = Field(..., min_length=4, max_length=280)


class CommunityService:
    """Orchestrates verified community reviews, AI synthesis, and corridor comparison."""

    def __init__(
        self,
        community_repo: CommunityRepository,
        session_repo: SessionRepository,
        audit_repo: AuditRepository,
        llm: LLMPort,
        cache: CachePort,
    ) -> None:
        self._community_repo = community_repo
        self._session_repo = session_repo
        self._audit_repo = audit_repo
        self._llm = llm
        self._cache = cache

    async def list_hospitals(
        self,
        *,
        district: str | None = None,
        corridor_category: CorridorCategory | None = None,
        search: str | None = None,
        swasthya_sathi_only: bool = False,
        pmjay_only: bool = False,
    ) -> list[CommunityHospitalProfile]:
        """Ensure defaults are seeded and list matching regional corridor hospitals."""
        await self._community_repo.seed_defaults_if_empty()
        return await self._community_repo.list_hospitals(
            district=district,
            corridor_category=corridor_category,
            search=search,
            swasthya_sathi_only=swasthya_sathi_only,
            pmjay_only=pmjay_only,
        )

    async def get_hospital_detail(
        self,
        hospital_id: str,
    ) -> tuple[CommunityHospitalProfile, list[CommunityReview], HospitalAISynthesis] | None:
        """Return hospital profile, vetted reviews, and synthesized insights."""
        await self._community_repo.seed_defaults_if_empty()
        hospital = await self._community_repo.get_hospital(hospital_id)
        if hospital is None:
            return None
        reviews = await self._community_repo.list_reviews(hospital_id, limit=50)
        synthesis = await self.synthesize_hospital(hospital_id, force_refresh=False)
        assert synthesis is not None
        return hospital, reviews, synthesis

    async def submit_review(
        self,
        *,
        hospital_id: str,
        author_key: str,
        reviewer_alias: str,
        visit_month: str,
        department: str,
        overall_rating: int,
        wait_time_minutes: int,
        hygiene_rating: int,
        billing_transparency_rating: int,
        staff_respect_rating: int,
        swasthya_sathi_honored: bool | None,
        pmjay_honored: bool | None,
        oop_cost_inr: int | None,
        pros: str,
        cautions: str,
        session_id: UUID | None = None,
        honeypot_website: str = "",
        now: datetime | None = None,
    ) -> tuple[CommunityReview, CommunityHospitalProfile] | None:
        """Validate anti-spam/anti-PII/dedup/provenance rules and persist review."""
        if honeypot_website.strip():
            raise ValidationError("Submission rejected by automated anti-spam check.")

        await self._community_repo.seed_defaults_if_empty()
        hospital = await self._community_repo.get_hospital(hospital_id)
        if hospital is None:
            return None

        cleaned_alias = sanitize_public_alias(reviewer_alias) or "Anonymous Caregiver"
        violations = detect_pii_categories(f"{cleaned_alias}\n{department}\n{pros}\n{cautions}")
        if violations:
            raise ValidationError(
                f"Review blocked to protect patient privacy (detected: {', '.join(violations)}). "
                "Remove names, phone numbers, Aadhaar, PAN, emails, or ABHA IDs."
            )

        content_hash = build_review_content_hash(
            hospital_id=hospital_id,
            department=department,
            visit_month=visit_month,
            pros=pros,
            cautions=cautions,
        )
        existing_hash = await self._community_repo.find_review_by_hash(content_hash)
        if existing_hash is not None:
            raise ValidationError("Duplicate review detected for this hospital and visit window.")

        timestamp = now or datetime.now(UTC)
        author_fingerprint = build_author_fingerprint(author_key)
        recent_author_review = await self._community_repo.find_recent_author_review(
            hospital_id=hospital_id,
            author_fingerprint=author_fingerprint,
        )
        if recent_author_review is not None:
            elapsed = (timestamp - recent_author_review.created_at).total_seconds()
            distinct_verified_visit = (
                session_id is not None and recent_author_review.session_id != session_id
            )
            if elapsed < _AUTHOR_COOLDOWN_SECONDS and not distinct_verified_visit:
                raise ValidationError(
                    "Rate limit reached: you already submitted feedback for this hospital recently."
                )

        verification_tier = VerificationTier.PEER_REVIEWED_CONTRIBUTOR
        if session_id is not None:
            sess = await self._session_repo.get(session_id)
            if sess is None or sess.status == SessionStatus.TERMINATED:
                raise ValidationError(
                    "Provided visit session_id could not be verified as an active MediKiosk visit."
                )
            verification_tier = VerificationTier.VERIFIED_KIOSK_VISIT

        review = CommunityReview(
            review_id=uuid.uuid4(),
            hospital_id=hospital_id,
            verification_tier=verification_tier,
            session_id=session_id,
            reviewer_alias=cleaned_alias,
            visit_month=visit_month,
            department=department.strip(),
            overall_rating=overall_rating,
            wait_time_minutes=wait_time_minutes,
            hygiene_rating=hygiene_rating,
            billing_transparency_rating=billing_transparency_rating,
            staff_respect_rating=staff_respect_rating,
            swasthya_sathi_honored=swasthya_sathi_honored,
            pmjay_honored=pmjay_honored,
            oop_cost_inr=oop_cost_inr,
            pros=pros.strip(),
            cautions=cautions.strip(),
            content_hash=content_hash,
            author_fingerprint=author_fingerprint,
            helpful_count=0,
            created_at=timestamp,
        )
        await self._community_repo.save_review(review)

        if session_id is not None:
            latest_seq = await self._audit_repo.get_latest_sequence(session_id)
            await self._audit_repo.append(
                AuditEvent(
                    event_id=uuid.uuid4(),
                    session_id=session_id,
                    event_type=AuditEventType.COMMUNITY_REVIEW_SUBMITTED,
                    timestamp=timestamp,
                    sequence_number=latest_seq + 1,
                    payload={
                        "review_id": str(review.review_id),
                        "hospital_id": hospital_id,
                        "verification_tier": verification_tier.value,
                        "content_hash": content_hash[:16],
                    },
                )
            )

        updated_hospital = await self._community_repo.get_hospital(hospital_id)
        await self._cache.delete(f"community:synthesis:{hospital_id}:{hospital.total_reviews}")
        assert updated_hospital is not None
        log.info(
            "community_review_saved",
            hospital_id=hospital_id,
            verification_tier=verification_tier.value,
        )
        return review, updated_hospital

    async def synthesize_hospital(
        self,
        hospital_id: str,
        *,
        force_refresh: bool = False,
        now: datetime | None = None,
    ) -> HospitalAISynthesis | None:
        """Return Live Gemini AI synthesis when configured, else deterministic fallback."""
        await self._community_repo.seed_defaults_if_empty()
        hospital = await self._community_repo.get_hospital(hospital_id)
        if hospital is None:
            return None

        reviews = await self._community_repo.list_reviews(hospital_id, limit=30)
        cache_key = f"community:synthesis:{hospital_id}:{hospital.total_reviews}"
        if not force_refresh:
            cached_raw = await self._cache.get(cache_key)
            if cached_raw:
                try:
                    return HospitalAISynthesis.model_validate_json(cached_raw)
                except Exception:
                    log.warning("community_synthesis_cache_invalid", hospital_id=hospital_id)

        timestamp = now or datetime.now(UTC)
        verified_count = sum(
            1 for r in reviews if r.verification_tier == VerificationTier.VERIFIED_KIOSK_VISIT
        )
        peer_count = len(reviews) - verified_count

        review_snippets = [
            {
                "tier": r.verification_tier.value,
                "department": r.department,
                "rating": r.overall_rating,
                "wait_mins": r.wait_time_minutes,
                "billing_score": r.billing_transparency_rating,
                "swasthya_sathi_honored": r.swasthya_sathi_honored,
                "pmjay_honored": r.pmjay_honored,
                "pros": r.pros[:240],
                "cautions": r.cautions[:240],
            }
            for r in reviews[:12]
        ]
        prompt_payload = json.dumps(
            {
                "hospital_name": hospital.name,
                "district": hospital.district,
                "category": hospital.hospital_category.value,
                "cashless_desks": list(hospital.cashless_desks),
                "specialties": list(hospital.specialties),
                "verified_reviews_count": verified_count,
                "peer_reviews_count": peer_count,
                "reviews": review_snippets,
            },
            sort_keys=True,
        )

        synthesis: HospitalAISynthesis
        try:
            llm_out = await self._llm.generate_structured(
                prompt=(
                    "Synthesize community feedback for this hospital JSON payload:\n"
                    f"{prompt_payload}"
                ),
                system=_COMMUNITY_SYNTHESIS_SYSTEM_PROMPT,
                response_schema=_LLMSynthesisPayload,
                temperature=0.15,
            )
            synthesis = HospitalAISynthesis(
                hospital_id=hospital_id,
                summary_headline=llm_out.summary_headline,
                key_strengths=tuple(llm_out.key_strengths[:4]),
                recurring_cautions=tuple(llm_out.recurring_cautions[:4]),
                best_for=tuple(llm_out.best_for[:4]) or hospital.specialties[:4],
                estimated_opd_wait_window=llm_out.estimated_opd_wait_window,
                cashless_reliability_note=llm_out.cashless_reliability_note,
                verified_sample_size=verified_count,
                peer_sample_size=peer_count,
                generated_by="gemini-live",
                generated_at=timestamp,
            )
        except (LLMError, LLMParseError, ValueError, Exception) as exc:
            log.info(
                "community_synthesis_deterministic_fallback",
                hospital_id=hospital_id,
                reason=type(exc).__name__,
            )
            synthesis = build_deterministic_synthesis(hospital, reviews, generated_at=timestamp)

        await self._cache.set(
            cache_key,
            synthesis.model_dump_json(),
            ttl_seconds=_SYNTHESIS_CACHE_TTL_SECONDS,
        )
        return synthesis

    async def compare_corridor(
        self,
        *,
        district_hospital_id: str | None = None,
        kolkata_hospital_id: str | None = None,
    ) -> DistrictCorridorComparison:
        """Compare a Bengal District Hospital against a Kolkata Tertiary Referral Hub."""
        hospitals = await self.list_hospitals()
        by_id = {h.hospital_id: h for h in hospitals}

        district_candidates = [
            h for h in hospitals if h.corridor_category != CorridorCategory.KOLKATA_TERTIARY
        ]
        kolkata_candidates = [
            h for h in hospitals if h.corridor_category == CorridorCategory.KOLKATA_TERTIARY
        ]

        dist = (
            by_id.get(district_hospital_id)
            if district_hospital_id
            else (
                by_id.get("burdwan-medical-college")
                or (district_candidates[0] if district_candidates else hospitals[0])
            )
        )
        kol = (
            by_id.get(kolkata_hospital_id)
            if kolkata_hospital_id
            else (
                by_id.get("ipgmer-sskm-kolkata")
                or (kolkata_candidates[0] if kolkata_candidates else hospitals[-1])
            )
        )
        if dist is None:
            raise ValidationError(f"Unknown district hospital_id: {district_hospital_id}")
        if kol is None:
            raise ValidationError(f"Unknown kolkata hospital_id: {kolkata_hospital_id}")

        wait_delta = kol.average_opd_wait_mins - dist.average_opd_wait_mins
        oop_delta = (
            (kol.median_oop_bill_inr - dist.median_oop_bill_inr)
            if kol.median_oop_bill_inr is not None and dist.median_oop_bill_inr is not None
            else None
        )

        if wait_delta > 25:
            strategy = (
                f"Stabilize vitals, ECG, and baseline pathology at {dist.name} "
                f"(~{dist.average_opd_wait_mins} min OPD) first; escalate to {kol.name} "
                f"only for super-specialty intervention to save ~{wait_delta} mins queue wait."
            )
        else:
            dist_pct = int(dist.cashless_honored_rate * 100)
            kol_pct = int(kol.cashless_honored_rate * 100)
            strategy = (
                f"Both centers report strong cashless acceptance ({dist_pct}% vs {kol_pct}%). "
                f"Carry your MediKiosk summary packet to avoid duplicate intake at {kol.name}."
            )

        return DistrictCorridorComparison(
            district_hospital=CorridorComparisonSide(
                hospital_id=dist.hospital_id,
                name=dist.name,
                district=dist.district,
                corridor_category=dist.corridor_category,
                hospital_category=dist.hospital_category,
                average_opd_wait_mins=dist.average_opd_wait_mins,
                median_oop_bill_inr=dist.median_oop_bill_inr,
                cashless_honored_rate=dist.cashless_honored_rate,
                trust_score=dist.trust_score,
                transparency_score=dist.transparency_score,
                abdm_hip_verified=dist.abdm_hip_verified,
                swasthya_sathi_empaneled=dist.swasthya_sathi_empaneled,
                pmjay_empaneled=dist.pmjay_empaneled,
                specialties=dist.specialties,
            ),
            kolkata_hospital=CorridorComparisonSide(
                hospital_id=kol.hospital_id,
                name=kol.name,
                district=kol.district,
                corridor_category=kol.corridor_category,
                hospital_category=kol.hospital_category,
                average_opd_wait_mins=kol.average_opd_wait_mins,
                median_oop_bill_inr=kol.median_oop_bill_inr,
                cashless_honored_rate=kol.cashless_honored_rate,
                trust_score=kol.trust_score,
                transparency_score=kol.transparency_score,
                abdm_hip_verified=kol.abdm_hip_verified,
                swasthya_sathi_empaneled=kol.swasthya_sathi_empaneled,
                pmjay_empaneled=kol.pmjay_empaneled,
                specialties=kol.specialties,
            ),
            wait_time_delta_mins=wait_delta,
            oop_delta_inr=oop_delta,
            recommended_corridor_strategy=strategy,
            portable_profile_handoff_hint=(
                "Complete your MediKiosk /kiosk intake before the referral corridor and export "
                "your zero-PHI NEWS2 + ABDM summary sheet so receiving nurses triage faster."
            ),
        )

    async def mark_helpful(self, review_id: UUID) -> CommunityReview | None:
        """Record a helpful upvote for an existing community review."""
        return await self._community_repo.increment_helpful(review_id)
