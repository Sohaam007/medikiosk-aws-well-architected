"""Multi-disease screening routes for Phase B3 / Track B."""

from __future__ import annotations

from typing import Annotated

import structlog
from fastapi import APIRouter, Depends, HTTPException, status

from medikiosk.api.dependencies.auth import require_kiosk_or_clinician
from medikiosk.api.dependencies.container import get_multidisease_service_dep
from medikiosk.api.schemas.multidisease import (
    ExplanationSceneResponse,
    SingleModalityScreeningRequest,
)
from medikiosk.domain.contracts.multidisease import (
    DiseaseModality,
    DiseaseScreeningResult,
    ModelSlotInfo,
    MultiDiseaseScreeningRequest,
    MultiDiseaseScreeningResponse,
)
from medikiosk.domain.errors import ValidationError
from medikiosk.services.multidisease_service import MultiDiseaseScreeningService

log = structlog.get_logger(__name__)
router = APIRouter(prefix="/api/screening", tags=["screening"])

MultiDiseaseServiceDep = Annotated[
    MultiDiseaseScreeningService, Depends(get_multidisease_service_dep)
]


@router.get("/registry", response_model=list[ModelSlotInfo])
def list_screening_registry(
    service: MultiDiseaseServiceDep,
    _current_user: Annotated[dict[str, object], Depends(require_kiosk_or_clinician)],
) -> list[ModelSlotInfo]:
    """List registered screening slots, modalities, versions, and calibration summaries."""
    slots = service.get_registry_slots()
    log.info("screening_registry_listed", slot_count=len(slots))
    return slots


@router.post("/multi", response_model=MultiDiseaseScreeningResponse)
async def screen_multiple_modalities(
    body: MultiDiseaseScreeningRequest,
    service: MultiDiseaseServiceDep,
    _current_user: Annotated[dict[str, object], Depends(require_kiosk_or_clinician)],
) -> MultiDiseaseScreeningResponse:
    """Run composite screening across multiple disease modalities.

    Evaluates cross-modality clinical safety vetoes and writes an append-only
    audit event with zero PHI egress.
    """
    log.info(
        "multi_disease_screening_requested",
        session_id=str(body.session_id) if body.session_id else None,
        modalities=[m.value for m in body.modalities],
    )
    try:
        return await service.screen_multiple(body)
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=exc.detail,
        ) from exc


@router.post("/modality/{modality}", response_model=DiseaseScreeningResult)
async def screen_single_modality(
    modality: DiseaseModality,
    body: SingleModalityScreeningRequest,
    service: MultiDiseaseServiceDep,
    _current_user: Annotated[dict[str, object], Depends(require_kiosk_or_clinician)],
) -> DiseaseScreeningResult:
    """Screen an individual disease modality with calibrated risk estimation and explainability."""
    log.info(
        "single_modality_screening_requested",
        modality=modality.value,
        session_id=str(body.session_id) if body.session_id else None,
    )
    try:
        return await service.screen_modality(
            modality=modality,
            features=body.features,
            session_id=body.session_id,
        )
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=exc.detail,
        ) from exc


@router.get("/explanation-scene/{modality}", response_model=ExplanationSceneResponse)
def get_explanation_scene(
    modality: DiseaseModality,
    service: MultiDiseaseServiceDep,
    _current_user: Annotated[dict[str, object], Depends(require_kiosk_or_clinician)],
) -> ExplanationSceneResponse:
    """Return approved visual scene ID and semantic anatomical highlight targets for a modality."""
    try:
        scene_config = service.get_explanation_scene(modality)
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=exc.detail,
        ) from exc
    return ExplanationSceneResponse(
        modality=modality,
        scene_id=str(scene_config.get("scene_id", "")),
        highlight_targets=list(scene_config.get("highlight_targets", [])),
        fallback_2d_target=str(scene_config.get("fallback_2d_target", "")),
        safe_summary=str(scene_config.get("safe_summary", "")),
        disclaimer=str(scene_config.get("disclaimer", "")),
    )
