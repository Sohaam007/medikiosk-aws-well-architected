"""Provider matching domain contracts for MediVoyage."""

from __future__ import annotations

from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class ProviderMatch(BaseModel):
    """Ranked provider recommendation with explainable scoring breakdown."""

    model_config = ConfigDict(frozen=True)

    provider_id: UUID
    provider_name: str
    country: str
    city: str
    overall_score: float = Field(ge=0.0, le=100.0)
    specialty_score: float = Field(ge=0.0, le=100.0)
    destination_score: float = Field(ge=0.0, le=100.0)
    budget_score: float = Field(ge=0.0, le=100.0)
    reputation_score: float = Field(ge=0.0, le=100.0)
    match_reasons: list[str] = Field(default_factory=list)
    recommended_doctor_ids: list[UUID] = Field(default_factory=list)
    recommended_doctor_names: list[str] = Field(default_factory=list)
    estimated_cost_note: str | None = None
