"""HTTP endpoints for the bounded multilingual assistant."""

from __future__ import annotations

from typing import Annotated

import structlog
from fastapi import APIRouter, Depends, status

from medikiosk.api.dependencies.auth import get_assistant_user
from medikiosk.api.dependencies.container import get_assistant_service_dep
from medikiosk.api.schemas.assistant import (
    AssistantChatRequest,
    AssistantChatResponse,
    ExplanationGenerationRequest,
    ExplanationGenerationResponse,
)
from medikiosk.services.assistant_service import AssistantService

log = structlog.get_logger(__name__)
router = APIRouter(prefix="/api/assistant", tags=["assistant"])

AssistantServiceDep = Annotated[AssistantService, Depends(get_assistant_service_dep)]


@router.post(
    "/chat",
    response_model=AssistantChatResponse,
    status_code=status.HTTP_200_OK,
    summary="Bounded intake dialogue assistant",
)
async def assistant_chat(
    body: AssistantChatRequest,
    _current_user: Annotated[dict[str, object], Depends(get_assistant_user)],
    service: AssistantServiceDep,
) -> AssistantChatResponse:
    """Process a guided conversational turn in one of the 8 scheduled languages.

    Logs only session ID and locale; message text is excluded from telemetry to ensure Zero-PHI.
    """
    log.info(
        "assistant_chat_turn",
        session_id=str(body.session_id) if body.session_id else None,
        language=body.language,
        audience=body.audience.value,
    )
    return await service.chat(body)


@router.post(
    "/explain",
    response_model=ExplanationGenerationResponse,
    status_code=status.HTTP_200_OK,
    summary="Generate typed explanation and scene mapping",
)
async def assistant_explain(
    body: ExplanationGenerationRequest,
    _current_user: Annotated[dict[str, object], Depends(get_assistant_user)],
    service: AssistantServiceDep,
) -> ExplanationGenerationResponse:
    """Translate CardioVision screening outputs into a typed 3D scene explanation.

    Maps SHAP features to allowed scene IDs and highlight targets.
    """
    log.info(
        "assistant_explain_requested",
        session_id=str(body.session_id) if body.session_id else None,
        language=body.language,
        audience=body.audience.value,
    )
    return await service.generate_explanation(body)
