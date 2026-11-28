"""HTTP request/response schemas for the bounded assistant and explanation API."""

from __future__ import annotations

from medikiosk.domain.contracts.assistant import (
    AssistantChatMessage,
    AssistantChatRequest,
    AssistantChatResponse,
    AssistantRole,
    AssistantSender,
    ExplanationFactor,
    ExplanationGenerationRequest,
    ExplanationGenerationResponse,
    RiskBand,
    TypedExplanation,
)

__all__ = [
    "AssistantChatMessage",
    "AssistantChatRequest",
    "AssistantChatResponse",
    "AssistantRole",
    "AssistantSender",
    "ExplanationFactor",
    "ExplanationGenerationRequest",
    "ExplanationGenerationResponse",
    "RiskBand",
    "TypedExplanation",
]
