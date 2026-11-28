"""Ground-truth schema definitions for offline clinical evaluation scenarios.

Defines Pydantic models for expected screening outputs, deterministic vetoes,
and cross-modality clinical expectations against synthetic cohorts.
"""

from __future__ import annotations

from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from medikiosk.domain.contracts.multidisease import DiseaseModality, RiskBand


class ModalityExpectation(BaseModel):
    """Expected outcome for a single disease screening modality."""

    model_config = ConfigDict(frozen=True)

    modality: DiseaseModality
    expected_risk_band: RiskBand | None = Field(
        default=None,
        description="Expected categorical risk band (low, moderate, high, indeterminate)",
    )
    expected_critical_veto: bool = Field(
        default=False,
        description="Whether a deterministic clinical emergency veto is expected",
    )
    min_probability: float | None = Field(default=None, ge=0.0, le=1.0)
    max_probability: float | None = Field(default=None, ge=0.0, le=1.0)
    expected_scene_id: str | None = Field(
        default=None,
        description="Expected illustrative educational 3D scene ID",
    )


class PatientGroundTruth(BaseModel):
    """Ground truth expectations for a synthetic evaluation patient."""

    model_config = ConfigDict(frozen=True)

    patient_id: UUID
    cohort: str
    is_synthetic: bool = True
    split: str = Field(default="evaluation", description="evaluation or holdout")
    modalities: dict[str, ModalityExpectation] = Field(
        default_factory=dict,
        description="Per-modality expectations keyed by modality string",
    )
    metadata: dict[str, Any] = Field(default_factory=dict)


class ScenarioEvaluationSpec(BaseModel):
    """Specification of an offline evaluation run."""

    model_config = ConfigDict(frozen=True)

    scenario_name: str
    scenario_version: str = "1.0.0"
    corpus_file: str
    random_seed: int = 42
    sample_limit: int | None = None
    required_modalities: list[DiseaseModality] = Field(
        default_factory=lambda: [
            DiseaseModality.METABOLIC_DIABETES,
            DiseaseModality.RESPIRATORY,
            DiseaseModality.COGNITIVE,
        ]
    )
    budget_p95_ms: float = 500.0
