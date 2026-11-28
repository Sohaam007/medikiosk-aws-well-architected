"""Immutable contracts for the organ registry and medical reference boundary."""

from __future__ import annotations

from enum import Enum
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class OrganModelQuality(str, Enum):
    """Quality tier of anatomical mesh in the 3D asset pipeline."""

    REAL = "real"
    PLACEHOLDER = "placeholder"


class OrganReferenceRange(BaseModel):
    """Sourced adult reference range for a clinical laboratory test."""

    model_config = ConfigDict(frozen=True)

    min: float | None = None
    max: float | None = None
    normal_value: str | None = None


class OrganRedFlagThreshold(BaseModel):
    """Deterministic, rule-based emergency red-flag boundary."""

    model_config = ConfigDict(frozen=True)

    critical_low: float | None = None
    critical_high: float | None = None
    alert_condition: str | None = None
    alert_message: str


class OrganLabTest(BaseModel):
    """Laboratory analyte associated with an anatomical organ system."""

    model_config = ConfigDict(frozen=True)

    test_name: str
    loinc: str
    standard_unit: str
    reference_range: OrganReferenceRange
    red_flag: OrganRedFlagThreshold
    source: str


class OrganCameraFocus(BaseModel):
    """Camera bounding sphere coordinates for 3D viewer focus."""

    model_config = ConfigDict(frozen=True)

    center: list[float] = Field(min_length=3, max_length=3)
    bounding_radius: float = Field(gt=0.0)


class OrganDefinition(BaseModel):
    """Canonical clinical record for an anatomical organ."""

    model_config = ConfigDict(frozen=True, populate_by_name=True)

    id: str
    mesh_name: str
    system: str
    model_quality: OrganModelQuality = Field(alias="modelQuality")
    names: dict[str, str]
    native_review_status: Literal["needs native-speaker review", "reviewed"]
    function_summary: str
    related_symptoms: list[str]
    associated_lab_tests: list[OrganLabTest]
    red_flags: list[str]
    specialist_routing: str
    camera_focus: OrganCameraFocus


class AnalyteMapping(BaseModel):
    """Mapping from clinical laboratory analyte to anatomical organs."""

    model_config = ConfigDict(frozen=True)

    primary_organ: str
    secondary_organ: str | None = None
    system: str
    loinc: str
    source: str


class OrganRegistryContract(BaseModel):
    """Root contract for the complete organ registry."""

    model_config = ConfigDict(frozen=True)

    version: str
    last_updated: str
    disclaimer: str
    organs: list[OrganDefinition]
    analyte_to_organ_map: dict[str, AnalyteMapping]
