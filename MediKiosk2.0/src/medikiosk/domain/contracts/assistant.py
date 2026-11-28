"""Domain contracts for the bounded multilingual assistant and typed explanation.

Strictly follows ADR 0013 and docs/3D_AND_ASSISTANT_ARCHITECTURE.md.
Pure domain layer: zero I/O, zero network, zero wall-clock reads.
"""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from medikiosk.domain.contracts.cardiovascular import CardiovascularScreeningResult


class AssistantRole(str, Enum):
    """Audience context determining language complexity and evidentiary detail."""

    PATIENT = "patient"
    CLINICIAN = "clinician"


class AssistantSender(str, Enum):
    """Participant in a conversational turn."""

    USER = "user"
    ASSISTANT = "assistant"
    SYSTEM = "system"


class RiskBand(str, Enum):
    """Stratified cardiovascular risk category."""

    STANDARD = "standard"
    MODERATE = "moderate"
    REVIEW = "review"
    CRITICAL_REVIEW = "critical_review"


class ExplanationFactor(BaseModel):
    """An individual clinical factor contributing to the screening estimate."""

    model_config = ConfigDict(frozen=True)

    feature: str = Field(..., description="Internal feature identifier, e.g. HTN")
    value: Any = Field(..., description="Recorded value of the feature")
    direction: Literal["higher_signal", "lower_signal", "neutral"] = Field(
        ..., description="Signal direction relative to population baseline"
    )
    importance_score: float = Field(
        default=0.0, ge=0.0, description="Normalized absolute contribution"
    )
    display_name: str | None = Field(
        default=None, description="Human-readable feature name in requested locale"
    )


class TypedExplanation(BaseModel):
    """Canonical typed explanation object conforming to 3D and assistant architecture."""

    model_config = ConfigDict(frozen=True)

    scene_id: str = Field(..., description="Registered local scene ID")
    mode: Literal["illustrative-screening", "anatomy-education", "2d-fallback"] = Field(
        default="illustrative-screening"
    )
    model_id: str = Field(..., description="Model identifier, e.g. cardiovision")
    model_version: str = Field(..., description="Semantic version of model assets")
    risk_band: RiskBand = Field(..., description="Categorized risk tier")
    explanation_factors: list[ExplanationFactor] = Field(default_factory=list)
    highlight_targets: list[str] = Field(
        default_factory=list, description="Mesh node IDs to highlight, e.g. ['LAD']"
    )
    patient_message_key: str = Field(..., description="Approved localized string key")
    fallback_summary: str = Field(..., description="Deterministic offline-safe prose")
    requires_clinician_review: bool = Field(default=True)
    disclaimer: str = Field(..., description="Mandatory screening disclaimer")
    provenance: dict[str, str] = Field(
        default_factory=dict, description="Source provenance per feature (patient/device/model)"
    )
    next_safe_action: str = Field(
        default="Please proceed to triage or wait for your clinician.",
        description="Safe, bounded next action",
    )


class AssistantChatMessage(BaseModel):
    """A single bounded conversational turn."""

    model_config = ConfigDict(frozen=True)

    sender: AssistantSender
    text: str
    timestamp: datetime
    language: str = "en"


class AssistantChatRequest(BaseModel):
    """Request payload for assistant dialogue."""

    model_config = ConfigDict(frozen=True)

    session_id: UUID | None = None
    audience: AssistantRole = AssistantRole.PATIENT
    language: str = Field(default="en", max_length=10)
    message: str = Field(..., min_length=1, max_length=1000)
    context_scene_id: str | None = None
    active_explanation: TypedExplanation | None = None
    current_step: str | None = Field(default="general", description="Current kiosk step")


class AssistantChatResponse(BaseModel):
    """Response payload containing bounded narrative and UI guidance."""

    model_config = ConfigDict(frozen=True)

    reply: str
    language: str
    audio_text: str | None = None
    suggested_chips: list[str] = Field(default_factory=list)
    recommended_scene_id: str | None = None
    highlight_targets: list[str] = Field(default_factory=list)
    requires_review: bool = True
    is_offline_fallback: bool = False
    disclaimer: str


class ExplanationGenerationRequest(BaseModel):
    """Request payload to generate a typed explanation from screening results."""

    model_config = ConfigDict(frozen=True)

    session_id: UUID | None = None
    screening_result: CardiovascularScreeningResult
    language: str = Field(default="en", max_length=10)
    audience: AssistantRole = AssistantRole.PATIENT


class ExplanationGenerationResponse(BaseModel):
    """Localized explanation payload returned to client."""

    model_config = ConfigDict(frozen=True)

    explanation: TypedExplanation
    localized_narrative: str
    audio_script: str
    disclaimer: str
