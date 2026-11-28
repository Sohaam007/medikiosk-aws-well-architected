"""Qualification domain contracts for MediVoyage AI and clinical vetting."""

from __future__ import annotations

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from medikiosk.domain.contracts.medivoyage.medical_case import CaseBrief, UrgencyLevel


class CompletenessAssessment(BaseModel):
    """Evaluation of case submission completeness and clinical readiness."""

    model_config = ConfigDict(frozen=True)

    score: float = Field(ge=0.0, le=1.0)
    is_complete: bool
    missing_items: list[str] = Field(default_factory=list)
    details: dict[str, bool] = Field(default_factory=dict)


class UrgencyAssessment(BaseModel):
    """Clinical urgency triage scoring based on condition and symptoms."""

    model_config = ConfigDict(frozen=True)

    urgency_level: UrgencyLevel
    urgency_score: float = Field(ge=0.0, le=1.0)
    clinical_flags: list[str] = Field(default_factory=list)
    rationale: str


class FeasibilityAssessment(BaseModel):
    """Cross-border travel and treatment feasibility check."""

    model_config = ConfigDict(frozen=True)

    status: str  # "feasible", "needs_review", "not_recommended"
    travel_clearance_advised: bool
    notes: list[str] = Field(default_factory=list)


class QualificationResult(BaseModel):
    """Aggregate result of the automated clinical case qualification pipeline."""

    model_config = ConfigDict(frozen=True)

    case_id: UUID
    is_qualified: bool
    completeness: CompletenessAssessment
    urgency: UrgencyAssessment
    feasibility: FeasibilityAssessment
    case_brief: CaseBrief | None = None
    evaluated_at: datetime
