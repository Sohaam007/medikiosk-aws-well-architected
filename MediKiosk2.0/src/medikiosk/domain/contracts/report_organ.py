"""Immutable contracts for the Report-to-Organ AI & Clinical Mapping Pipeline."""

from __future__ import annotations

from enum import Enum
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class AnalyteSeverity(str, Enum):
    """Clinical tier of an analyzed laboratory analyte."""

    NORMAL = "normal"
    BORDERLINE = "borderline"
    OUT_OF_RANGE = "out_of_range"
    CRITICAL = "critical"


class ExtractedAnalyte(BaseModel):
    """Normalized clinical laboratory measurement extracted from a physical report."""

    model_config = ConfigDict(frozen=True)

    analyte_key: str = Field(..., description="Canonical key matching analyte_to_organ_map.")
    raw_name: str
    raw_value: float
    raw_unit: str
    normalized_value: float
    normalized_unit: str
    printed_range_min: float | None = None
    printed_range_max: float | None = None
    sourced_range_min: float | None = None
    sourced_range_max: float | None = None
    severity: AnalyteSeverity
    is_critical_red_flag: bool = False
    red_flag_message: str | None = None
    confidence: float = Field(..., ge=0.0, le=1.0)
    line_number: int | None = None
    report_source_text: str | None = None


class OrganFinding(BaseModel):
    """Organ-level synthesis detailing affected status, provenance, and clinician questions."""

    model_config = ConfigDict(frozen=True)

    organ_id: str
    organ_name_en: str
    organ_name_hi: str
    system: str
    severity: AnalyteSeverity
    associated_analytes: list[ExtractedAnalyte]
    red_flag_alerts: list[str]
    specialist_routing: str
    function_summary: str
    doctor_questions: list[str]


class ReportAnalysisResult(BaseModel):
    """Complete structured output of the report-to-organ analysis pipeline."""

    model_config = ConfigDict(frozen=True)

    report_id: UUID
    report_date: str | None = None
    extracted_analytes: list[ExtractedAnalyte]
    organ_findings: list[OrganFinding]
    affected_organ_ids: list[str]
    critical_veto_present: bool = False
    emergency_guidance: str | None = None
    mean_confidence: float = Field(..., ge=0.0, le=1.0)


class OrganQARequest(BaseModel):
    """Patient or clinician inquiry grounded strictly in the organ registry."""

    model_config = ConfigDict(frozen=True)

    organ_id: str = Field(..., min_length=1, max_length=100)
    question: str = Field(..., min_length=1, max_length=1000)
    patient_language: Literal["en", "hi"] = "en"


class OrganQAResponse(BaseModel):
    """Grounded informational response refusing autonomous diagnosis or dosage."""

    model_config = ConfigDict(frozen=True)

    organ_id: str
    answer: str
    cited_sources: list[str]
    doctor_discussion_points: list[str]
    refusal_triggered: bool = False
    refusal_reason: str | None = None
    is_grounded: bool = True
