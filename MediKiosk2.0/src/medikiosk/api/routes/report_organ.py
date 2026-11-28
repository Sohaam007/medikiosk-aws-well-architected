"""API routes for Report-to-Organ clinical analysis and grounded organ inquiries."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

import structlog
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from medikiosk.api.dependencies.auth import require_kiosk_or_clinician
from medikiosk.api.dependencies.container import (
    get_organ_registry_dep,
    get_report_analyzer_dep,
)
from medikiosk.domain.contracts.organ_registry import OrganDefinition, OrganRegistryContract
from medikiosk.domain.contracts.report_organ import (
    OrganQARequest,
    OrganQAResponse,
    ReportAnalysisResult,
)
from medikiosk.domain.report_analyzer import ReportAnalyzer

log = structlog.get_logger(__name__)

router = APIRouter(prefix="/api/report-organ", tags=["report-organ"])

_AuthDep = Annotated[dict[str, object], Depends(require_kiosk_or_clinician)]
_AnalyzerDep = Annotated[ReportAnalyzer, Depends(get_report_analyzer_dep)]
_RegistryDep = Annotated[OrganRegistryContract, Depends(get_organ_registry_dep)]


class AnalyzeReportRequest(BaseModel):
    """Payload to analyze clinical laboratory or diagnostic text."""

    text: str = Field(..., min_length=1, max_length=50000)
    report_id: UUID | None = None


@router.get("/registry", response_model=OrganRegistryContract)
async def get_organ_registry(registry: _RegistryDep) -> OrganRegistryContract:
    """Returns the canonical organ registry with all sourced ranges and mappings."""
    return registry


@router.get("/organs/{organ_id}", response_model=OrganDefinition)
async def get_organ_definition(
    organ_id: str,
    analyzer: _AnalyzerDep,
) -> OrganDefinition:
    """Fetches details for a specific organ from the clinical registry."""
    organ = analyzer.organs_by_id.get(organ_id)
    if not organ:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Organ '{organ_id}' not found in registry",
        )
    return organ


@router.post("/analyze", response_model=ReportAnalysisResult)
async def analyze_clinical_report(
    payload: AnalyzeReportRequest,
    analyzer: _AnalyzerDep,
    _auth: _AuthDep,
) -> ReportAnalysisResult:
    """Analyzes physical clinical report text, normalizes units, and maps to organs."""
    return analyzer.analyze_report_text(payload.text, payload.report_id)


@router.post("/qa", response_model=OrganQAResponse)
async def answer_organ_qa(
    payload: OrganQARequest,
    analyzer: _AnalyzerDep,
    _auth: _AuthDep,
) -> OrganQAResponse:
    """Provides grounded answers from registry, strictly refusing diagnosis or dosage."""
    return analyzer.answer_organ_qa(payload)
