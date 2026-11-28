"""Port interface for bounded assistant and explanation synthesis."""

from __future__ import annotations

from typing import Protocol, runtime_checkable

from medikiosk.domain.contracts.assistant import (
    AssistantChatRequest,
    AssistantChatResponse,
    ExplanationGenerationRequest,
    ExplanationGenerationResponse,
    TypedExplanation,
)
from medikiosk.domain.contracts.cardiovascular import CardiovascularScreeningResult


@runtime_checkable
class AssistantPort(Protocol):
    """Contract for the assistant and explanation domain."""

    async def generate_explanation(
        self, request: ExplanationGenerationRequest
    ) -> ExplanationGenerationResponse:
        """Derive a TypedExplanation and localized narrative from screening output."""
        ...

    async def chat(self, request: AssistantChatRequest) -> AssistantChatResponse:
        """Process a bounded dialogue turn, returning constrained prose and UI directives."""
        ...

    def get_deterministic_fallback_explanation(
        self, result: CardiovascularScreeningResult, language: str
    ) -> TypedExplanation:
        """Produce a guaranteed, offline-safe explanation without LLM invocation."""
        ...
