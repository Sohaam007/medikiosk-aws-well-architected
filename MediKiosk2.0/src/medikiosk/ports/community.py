"""Port interface for Verified Community Hospital Insights Hub persistence."""

from __future__ import annotations

from typing import Protocol, runtime_checkable
from uuid import UUID

from medikiosk.domain.contracts.community import (
    CommunityHospitalProfile,
    CommunityReview,
    CorridorCategory,
)


@runtime_checkable
class CommunityRepository(Protocol):
    """Repository Protocol for hospitals and anti-PII-vetted community reviews."""

    async def seed_defaults_if_empty(self) -> None:
        """Populate baseline West Bengal & Kolkata corridor hospitals and reviews once."""
        ...

    async def list_hospitals(
        self,
        *,
        district: str | None = None,
        corridor_category: CorridorCategory | None = None,
        search: str | None = None,
        swasthya_sathi_only: bool = False,
        pmjay_only: bool = False,
    ) -> list[CommunityHospitalProfile]:
        """List hospitals with aggregated community ratings and optional filters."""
        ...

    async def get_hospital(self, hospital_id: str) -> CommunityHospitalProfile | None:
        """Return a single hospital profile with live review aggregates, or None."""
        ...

    async def list_reviews(
        self,
        hospital_id: str,
        *,
        limit: int = 50,
    ) -> list[CommunityReview]:
        """List reviews for a hospital, verified kiosk visits weighted first."""
        ...

    async def find_review_by_hash(self, content_hash: str) -> CommunityReview | None:
        """Return an existing review matching content_hash to prevent duplicates."""
        ...

    async def find_recent_author_review(
        self,
        hospital_id: str,
        author_fingerprint: str,
    ) -> CommunityReview | None:
        """Return the latest review by author_fingerprint for this hospital, if any."""
        ...

    async def save_review(self, review: CommunityReview) -> CommunityReview:
        """Persist a validated community review."""
        ...

    async def increment_helpful(self, review_id: UUID) -> CommunityReview | None:
        """Increment helpful vote count for a review and return the updated record."""
        ...
