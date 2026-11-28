"""Pydantic schemas for the multi-disease screening API boundary."""

from __future__ import annotations

from typing import Any
from uuid import UUID

from pydantic import BaseModel, Field

from medikiosk.domain.contracts.multidisease import (
    DiseaseModality,
    DiseaseScreeningResult,
    ModelSlotInfo,
    MultiDiseaseScreeningRequest,
    MultiDiseaseScreeningResponse,
)


class SingleModalityScreeningRequest(BaseModel):
    """Request payload for screening a single disease modality."""

    session_id: UUID | None = None
    features: dict[str, Any] = Field(default_factory=dict)


class ExplanationSceneResponse(BaseModel):
    """Visual scene and anatomical target mapping for model-aware explanations."""

    modality: DiseaseModality
    scene_id: str
    highlight_targets: list[str]
    fallback_2d_target: str
    safe_summary: str
    disclaimer: str


__all__ = [
    "DiseaseModality",
    "DiseaseScreeningResult",
    "ExplanationSceneResponse",
    "ModelSlotInfo",
    "MultiDiseaseScreeningRequest",
    "MultiDiseaseScreeningResponse",
    "SingleModalityScreeningRequest",
]
