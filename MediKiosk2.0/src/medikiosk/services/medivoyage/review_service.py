"""Patient review and provider ratings orchestration service for MediVoyage.

Coordinates:
- Verified patient review submissions.
- Administrative and clinical moderation (pending, approved, flagged, rejected).
- Provider official response capture.
- Multi-dimensional rating aggregations (treatment, communication, facilities, value).
"""

from __future__ import annotations

from datetime import UTC, datetime
from uuid import UUID, uuid4

import structlog

from medikiosk.domain.contracts.medivoyage import (
    AggregateRating,
    ModerationStatus,
    Review,
)
from medikiosk.ports.medivoyage import (
    ProviderProfileRepository,
    ReviewRepository,
)

log = structlog.get_logger(__name__)


class ReviewService:
    """Orchestrates verified reviews, moderation workflows, and provider rating scores."""

    def __init__(
        self,
        review_repo: ReviewRepository,
        provider_repo: ProviderProfileRepository | None = None,
    ) -> None:
        self._review_repo = review_repo
        self._provider_repo = provider_repo

    async def submit_review(
        self,
        patient_id: UUID,
        rating_overall: int,
        content: str,
        title: str | None = None,
        provider_id: UUID | None = None,
        doctor_id: UUID | None = None,
        case_id: UUID | None = None,
        rating_treatment: int | None = None,
        rating_communication: int | None = None,
        rating_facilities: int | None = None,
        rating_value: int | None = None,
        is_anonymous: bool = False,
        auto_approve: bool = True,
    ) -> Review:
        """Submit a new patient review.

        Args:
            patient_id: Patient author ID.
            rating_overall: Primary rating score (1-5).
            content: Detailed feedback text.
            title: Optional summary headline.
            provider_id: Target hospital/clinic provider ID.
            doctor_id: Target attending physician ID.
            case_id: Associated medical case ID.
            rating_treatment: Sub-score for medical care quality (1-5).
            rating_communication: Sub-score for staff communication (1-5).
            rating_facilities: Sub-score for hospital amenities (1-5).
            rating_value: Sub-score for cost and value (1-5).
            is_anonymous: Whether public review hides patient identity.
            auto_approve: In prototype/demo, reviews can be pre-approved.

        Returns:
            Saved Review domain contract.

        Raises:
            ValueError: If ratings are out of valid range (1 to 5).
        """
        for r_val, name in [
            (rating_overall, "overall"),
            (rating_treatment, "treatment"),
            (rating_communication, "communication"),
            (rating_facilities, "facilities"),
            (rating_value, "value"),
        ]:
            if r_val is not None and not (1 <= r_val <= 5):
                raise ValueError(f"Rating {name} must be between 1 and 5, got {r_val}")

        now = datetime.now(UTC)
        review_id = uuid4()
        mod_status = ModerationStatus.APPROVED if auto_approve else ModerationStatus.PENDING

        review = Review(
            review_id=review_id,
            patient_id=patient_id,
            case_id=case_id,
            provider_id=provider_id,
            doctor_id=doctor_id,
            rating_overall=rating_overall,
            rating_treatment=rating_treatment,
            rating_communication=rating_communication,
            rating_facilities=rating_facilities,
            rating_value=rating_value,
            title=title.strip() if title else None,
            content=content.strip(),
            is_anonymous=is_anonymous,
            is_verified_patient=(case_id is not None),
            is_published=auto_approve,
            moderation_status=mod_status,
            created_at=now,
            response_from_provider=None,
            response_at=None,
        )

        saved = await self._review_repo.save(review)
        log.info(
            "review_submitted",
            review_id=str(review_id),
            provider_id=str(provider_id) if provider_id else None,
            rating=rating_overall,
            moderation=mod_status.value,
        )
        return saved

    async def moderate_review(
        self,
        review_id: UUID,
        status: ModerationStatus,
        publish: bool | None = None,
    ) -> Review:
        """Apply administrative moderation decision to a review."""
        review = await self._review_repo.get_by_id(review_id)
        if not review:
            raise ValueError(f"Review {review_id} not found")

        moderated = review.moderate(status, publish=publish)
        saved = await self._review_repo.save(moderated)
        log.info(
            "review_moderated",
            review_id=str(review_id),
            status=status.value,
            is_published=saved.is_published,
        )
        return saved

    async def add_provider_response(self, review_id: UUID, response_text: str) -> Review:
        """Record provider official public reply to a review."""
        review = await self._review_repo.get_by_id(review_id)
        if not review:
            raise ValueError(f"Review {review_id} not found")

        now = datetime.now(UTC)
        responded = review.add_response(response_text.strip(), response_at=now)
        saved = await self._review_repo.save(responded)
        log.info("review_provider_response_added", review_id=str(review_id))
        return saved

    async def get_review(self, review_id: UUID) -> Review | None:
        """Fetch review by ID."""
        return await self._review_repo.get_by_id(review_id)

    async def list_reviews_for_provider(
        self, provider_id: UUID, published_only: bool = True
    ) -> list[Review]:
        """List reviews submitted for a provider."""
        reviews = await self._review_repo.list_by_provider(provider_id)
        if published_only:
            return [r for r in reviews if r.is_published]
        return reviews

    async def list_reviews_for_doctor(
        self, doctor_id: UUID, published_only: bool = True
    ) -> list[Review]:
        """List reviews submitted for a doctor."""
        reviews = await self._review_repo.list_by_doctor(doctor_id)
        if published_only:
            return [r for r in reviews if r.is_published]
        return reviews

    async def calculate_aggregate_rating(self, provider_id: UUID) -> AggregateRating:
        """Compute aggregate review statistics and multi-category mean scores."""
        reviews = await self.list_reviews_for_provider(provider_id, published_only=True)
        if not reviews:
            return AggregateRating(entity_id=provider_id, total_reviews=0)

        total_reviews = len(reviews)
        sum_overall = sum(r.rating_overall for r in reviews)

        treat_scores = [r.rating_treatment for r in reviews if r.rating_treatment is not None]
        comm_scores = [
            r.rating_communication for r in reviews if r.rating_communication is not None
        ]
        fac_scores = [r.rating_facilities for r in reviews if r.rating_facilities is not None]
        val_scores = [r.rating_value for r in reviews if r.rating_value is not None]

        return AggregateRating(
            entity_id=provider_id,
            total_reviews=total_reviews,
            average_overall=round(sum_overall / total_reviews, 2),
            average_treatment=round(sum(treat_scores) / len(treat_scores), 2)
            if treat_scores
            else 0.0,
            average_communication=round(sum(comm_scores) / len(comm_scores), 2)
            if comm_scores
            else 0.0,
            average_facilities=round(sum(fac_scores) / len(fac_scores), 2) if fac_scores else 0.0,
            average_value=round(sum(val_scores) / len(val_scores), 2) if val_scores else 0.0,
        )
