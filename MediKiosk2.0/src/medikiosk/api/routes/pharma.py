"""HTTP routes for medication safety verification and patient education."""

from __future__ import annotations

from typing import Annotated

import structlog
from fastapi import APIRouter, Depends, HTTPException, Query, status

from medikiosk.api.dependencies.auth import require_kiosk_or_clinician
from medikiosk.api.dependencies.container import get_pharma_safety_service_dep
from medikiosk.api.schemas.pharma import (
    CheckPharmaSafetyRequest,
    CheckPharmaSafetyResponse,
    DrugEducationResponse,
    PharmaAlertResponse,
)
from medikiosk.services.pharma_safety_service import PharmaSafetyService

log = structlog.get_logger(__name__)
router = APIRouter(prefix="/api/pharma", tags=["pharma"])

PharmaSafetyServiceDep = Annotated[PharmaSafetyService, Depends(get_pharma_safety_service_dep)]


@router.post(
    "/check-safety",
    response_model=CheckPharmaSafetyResponse,
    status_code=status.HTTP_200_OK,
    summary="Evaluate prescription safety contraindications and interactions",
)
async def check_pharma_safety(
    body: CheckPharmaSafetyRequest,
    _current_user: Annotated[dict[str, object], Depends(require_kiosk_or_clinician)],
    service: PharmaSafetyServiceDep,
) -> CheckPharmaSafetyResponse:
    """Evaluate prescribed drugs against session vitals, allergies, and OCR medication records."""
    log.info(
        "check_pharma_safety_requested",
        session_id=str(body.session_id) if body.session_id else None,
        prescribed_count=len(body.prescribed_medications),
        language=body.language,
    )
    report, education_records, requires_override = await service.verify_safety(
        session_id=body.session_id,
        prescribed_medications=body.prescribed_medications,
        existing_medications=body.existing_medications,
        allergies=body.allergies,
        vitals=body.vitals,
        symptoms_text=body.symptoms_text,
        language=body.language,
    )

    alerts = [
        PharmaAlertResponse(
            rule_id=a.rule_id,
            severity=a.severity,
            title=a.title,
            clinical_detail=a.clinical_detail,
            offending_agents=list(a.offending_agents),
        )
        for a in report.alerts
    ]

    education = [
        DrugEducationResponse(
            drug_class=e.drug_class,
            generic_name=e.generic_name,
            brand_examples=list(e.brand_examples),
            language=e.language,
            purpose=e.purpose,
            how_to_take=e.how_to_take,
            precautions=e.precautions,
            critical_warnings=e.critical_warnings,
            emergency_signs=e.emergency_signs,
        )
        for e in education_records
    ]

    return CheckPharmaSafetyResponse(
        session_id=body.session_id,
        is_safe=report.is_safe,
        severity=report.severity,
        alerts=alerts,
        requires_override=requires_override,
        education=education,
    )


@router.get(
    "/education/{drug_name}",
    response_model=DrugEducationResponse,
    status_code=status.HTTP_200_OK,
    summary="Get localized lay-language patient medication education",
)
def get_drug_education(
    drug_name: str,
    service: PharmaSafetyServiceDep,
    _current_user: Annotated[dict[str, object], Depends(require_kiosk_or_clinician)],
    language: str = Query(default="en", max_length=10),
) -> DrugEducationResponse:
    """Look up plain-language medication guidance in one of the 8 scheduled Indian languages."""
    record = service.get_education(drug_name, language=language)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No clinical education profile found for medication: {drug_name}",
        )

    return DrugEducationResponse(
        drug_class=record.drug_class,
        generic_name=record.generic_name,
        brand_examples=list(record.brand_examples),
        language=record.language,
        purpose=record.purpose,
        how_to_take=record.how_to_take,
        precautions=record.precautions,
        critical_warnings=record.critical_warnings,
        emergency_signs=record.emergency_signs,
    )
