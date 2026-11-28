"""HTTP request/response schemas for pharmacovigilance safety checks and education."""

from __future__ import annotations

from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class CheckPharmaSafetyRequest(BaseModel):
    """Payload to evaluate prescription safety against vitals, allergies, and history."""

    model_config = ConfigDict(extra="forbid")

    session_id: UUID | None = None
    prescribed_medications: list[str] = Field(..., min_length=1)
    existing_medications: list[str] = Field(default_factory=list)
    allergies: list[str] = Field(default_factory=list)
    vitals: dict[str, Any] | None = None
    symptoms_text: str | None = None
    language: str = Field(default="en", max_length=10)


class PharmaAlertResponse(BaseModel):
    """Clinical drug-interaction or contraindication alert."""

    model_config = ConfigDict(frozen=True)

    rule_id: str
    severity: str
    title: str
    clinical_detail: str
    offending_agents: list[str]


class DrugEducationResponse(BaseModel):
    """Plain-language patient medication education record."""

    model_config = ConfigDict(frozen=True)

    drug_class: str
    generic_name: str
    brand_examples: list[str]
    language: str
    purpose: str
    how_to_take: str
    precautions: str
    critical_warnings: str
    emergency_signs: str


class CheckPharmaSafetyResponse(BaseModel):
    """Outcome report of pharmacovigilance evaluation."""

    model_config = ConfigDict(frozen=True)

    session_id: UUID | None = None
    is_safe: bool
    severity: str
    alerts: list[PharmaAlertResponse]
    requires_override: bool
    education: list[DrugEducationResponse]
