"""Patient review domain contracts for MediVoyage."""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class ModerationStatus(str, Enum):
    """Clinical and administrative review moderation state."""

    PENDING = "pending"
    APPROVED = "approved"
    FLAGGED = "flagged"
    REJECTED = "rejected"


class Review(BaseModel):
    """Verified patient review for a hospital or doctor."""

    model_config = ConfigDict(frozen=True)

    review_id: UUID
    patient_id: UUID
    case_id: UUID | None = None
    provider_id: UUID | None = None
    doctor_id: UUID | None = None
    rating_overall: int = Field(ge=1, le=5)
    rating_treatment: int | None = Field(default=None, ge=1, le=5)
    rating_communication: int | None = Field(default=None, ge=1, le=5)
    rating_facilities: int | None = Field(default=None, ge=1, le=5)
    rating_value: int | None = Field(default=None, ge=1, le=5)
    title: str | None = None
    content: str
    is_anonymous: bool = False
    is_verified_patient: bool = False
    is_published: bool = False
    moderation_status: ModerationStatus = ModerationStatus.PENDING
    created_at: datetime
    response_from_provider: str | None = None
    response_at: datetime | None = None

    def moderate(
        self,
        status: ModerationStatus,
        publish: bool | None = None,
    ) -> Review:
        """Update review moderation status and publication visibility."""
        is_published = publish if publish is not None else (status == ModerationStatus.APPROVED)
        return self.model_copy(
            update={
                "moderation_status": status,
                "is_published": is_published,
            }
        )

    def add_response(self, response: str, response_at: datetime) -> Review:
        """Attach provider official response."""
        return self.model_copy(
            update={
                "response_from_provider": response,
                "response_at": response_at,
            }
        )


class AggregateRating(BaseModel):
    """Aggregated ratings across reviews for a hospital or doctor."""

    model_config = ConfigDict(frozen=True)

    entity_id: UUID
    total_reviews: int = 0
    average_overall: float = 0.0
    average_treatment: float = 0.0
    average_communication: float = 0.0
    average_facilities: float = 0.0
    average_value: float = 0.0
