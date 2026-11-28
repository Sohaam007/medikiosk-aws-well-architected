"""Immutable contracts for the multi-disease screening boundary."""

from __future__ import annotations

from enum import Enum
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class DiseaseModality(str, Enum):
    """Supported multi-disease screening modalities."""

    CARDIOVASCULAR = "cardiovascular"
    METABOLIC_DIABETES = "metabolic_diabetes"
    RESPIRATORY = "respiratory"
    COGNITIVE = "cognitive"


class MultiDiseaseRiskBand(str, Enum):
    """Calibrated risk classification bands for multi-disease screening."""

    LOW = "low"
    MODERATE = "moderate"
    ELEVATED = "elevated"
    CRITICAL = "critical"


RiskBand = MultiDiseaseRiskBand


class DiseaseRiskEstimate(BaseModel):
    """Calibrated risk estimate for a specific disease modality.

    Screening is not diagnosis; every screening response retains clinician review.
    """

    model_config = ConfigDict(frozen=True)

    prob: float = Field(ge=0.0, le=1.0)
    label: int = Field(ge=0, le=1)
    risk_band: MultiDiseaseRiskBand
    ci: tuple[float, float] | None = None


class DiseaseExplanationItem(BaseModel):
    """Feature-level attribution for a screening result."""

    model_config = ConfigDict(frozen=True)

    feature: str
    value: Any
    impact: float
    direction: Literal["higher_signal", "lower_signal", "neutral"]


class DiseaseScreeningResult(BaseModel):
    """Modality-specific screening output shared by API, UI, and referral routing."""

    model_config = ConfigDict(frozen=True)

    modality: DiseaseModality
    slot_id: str
    model_version: str
    risk: DiseaseRiskEstimate
    sub_scores: dict[str, float] = Field(default_factory=dict)
    explanations: list[DiseaseExplanationItem] = Field(default_factory=list)
    scene_id: str
    highlight_targets: list[str] = Field(default_factory=list)
    safe_summary: str
    clinical_disclaimer: str
    critical_veto: bool = False
    meta: dict[str, Any] = Field(default_factory=dict)


class ModelSlotInfo(BaseModel):
    """Metadata describing an available screening model slot."""

    model_config = ConfigDict(frozen=True)

    slot_id: str
    modality: DiseaseModality
    title: str
    description: str
    version: str
    required_features: list[str]
    calibration_summary: str
    clinical_disclaimer: str
    scene_id: str
    fallback_2d_target: str


class MultiDiseaseScreeningRequest(BaseModel):
    """Request payload for multi-disease screening."""

    model_config = ConfigDict(frozen=True)

    session_id: UUID | None = None
    modalities: list[DiseaseModality] = Field(default_factory=list)
    features: dict[str, Any] = Field(default_factory=dict)


class MultiDiseaseScreeningResponse(BaseModel):
    """Composite multi-disease screening response across selected modalities."""

    model_config = ConfigDict(frozen=True)

    session_id: UUID | None = None
    results: dict[str, DiseaseScreeningResult]
    overall_critical_veto: bool
    veto_reasons: list[str] = Field(default_factory=list)
    disclaimer: str
