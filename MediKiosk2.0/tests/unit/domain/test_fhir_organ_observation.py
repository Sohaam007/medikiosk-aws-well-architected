"""Unit tests for FHIR R4 organ observation mapping."""

from __future__ import annotations

import uuid

from medikiosk.domain.contracts.report_organ import AnalyteSeverity, ExtractedAnalyte
from medikiosk.domain.fhir.organ_observation import (
    HL7_INTERPRETATION_SYSTEM,
    HL7_OBS_CATEGORY_SYSTEM,
    LOINC_CODE_SYSTEM,
    SNOMED_SYSTEM,
    UCUM_SYSTEM,
    build_fhir_observation,
    build_fhir_organ_observation_bundle,
)


def test_build_fhir_observation_alt_critical() -> None:
    analyte = ExtractedAnalyte(
        analyte_key="ALT",
        raw_name="Alanine Aminotransferase (ALT)",
        raw_value=540.0,
        raw_unit="U/L",
        normalized_value=540.0,
        normalized_unit="U/L",
        printed_range_min=7.0,
        printed_range_max=56.0,
        sourced_range_min=7.0,
        sourced_range_max=56.0,
        severity=AnalyteSeverity.CRITICAL,
        is_critical_red_flag=True,
        red_flag_message="Marked transaminitis (>500 U/L)",
        confidence=0.98,
    )
    session_id = str(uuid.uuid4())
    obs = build_fhir_observation(analyte, session_id=session_id)

    assert obs["resourceType"] == "Observation"
    assert obs["status"] == "final"
    assert obs["category"][0]["coding"][0]["system"] == HL7_OBS_CATEGORY_SYSTEM
    assert obs["category"][0]["coding"][0]["code"] == "laboratory"

    # LOINC Code check
    coding = obs["code"]["coding"][0]
    assert coding["system"] == LOINC_CODE_SYSTEM
    assert coding["code"] == "1742-6"

    # Value & Unit
    val_q = obs["valueQuantity"]
    assert val_q["value"] == 540.0
    assert val_q["unit"] == "U/L"
    assert val_q["system"] == UCUM_SYSTEM

    # Critical Interpretation
    interp = obs["interpretation"][0]["coding"][0]
    assert interp["system"] == HL7_INTERPRETATION_SYSTEM
    assert interp["code"] == "HH"
    assert interp["display"] == "Critical High"

    # Body Site check
    site = obs["bodySite"]["coding"][0]
    assert site["system"] == SNOMED_SYSTEM
    assert site["code"] == "10200004"
    assert site["display"] == "Liver structure"

    # Reference range
    assert len(obs["referenceRange"]) == 1
    assert obs["referenceRange"][0]["low"]["value"] == 7.0
    assert obs["referenceRange"][0]["high"]["value"] == 56.0


def test_build_fhir_observation_creatinine_out_of_range() -> None:
    analyte = ExtractedAnalyte(
        analyte_key="CREATININE",
        raw_name="Serum Creatinine",
        raw_value=2.4,
        raw_unit="mg/dL",
        normalized_value=2.4,
        normalized_unit="mg/dL",
        printed_range_min=0.7,
        printed_range_max=1.3,
        severity=AnalyteSeverity.OUT_OF_RANGE,
        is_critical_red_flag=False,
        confidence=0.95,
    )
    obs = build_fhir_observation(analyte)

    assert obs["code"]["coding"][0]["code"] == "2160-0"
    assert obs["bodySite"]["coding"][0]["code"] == "64033007"  # Kidney
    assert obs["interpretation"][0]["coding"][0]["code"] == "H"


def test_build_fhir_organ_observation_bundle() -> None:
    analytes = [
        ExtractedAnalyte(
            analyte_key="TROPONIN_I",
            raw_name="hs-cTnI",
            raw_value=65.0,
            raw_unit="ng/L",
            normalized_value=65.0,
            normalized_unit="ng/L",
            severity=AnalyteSeverity.CRITICAL,
            is_critical_red_flag=True,
            confidence=0.99,
        ),
        ExtractedAnalyte(
            analyte_key="GLUCOSE_FASTING",
            raw_name="Fasting Blood Sugar",
            raw_value=95.0,
            raw_unit="mg/dL",
            normalized_value=95.0,
            normalized_unit="mg/dL",
            severity=AnalyteSeverity.NORMAL,
            is_critical_red_flag=False,
            confidence=0.95,
        ),
    ]
    session_id = str(uuid.uuid4())
    bundle_id = str(uuid.uuid4())
    bundle = build_fhir_organ_observation_bundle(analytes, session_id, bundle_id)

    assert bundle["resourceType"] == "Bundle"
    assert bundle["id"] == bundle_id
    assert bundle["type"] == "collection"
    assert bundle["total"] == 2
    assert len(bundle["entry"]) == 2
    assert bundle["entry"][0]["resource"]["code"]["coding"][0]["code"] == "89579-7"


def test_build_fhir_observation_critical_low_and_zero_range() -> None:
    """Verify that values below lower reference bounds produce LL / L codes."""
    analyte_low = ExtractedAnalyte(
        analyte_key="HEMOGLOBIN",
        raw_name="Hemoglobin",
        raw_value=5.5,
        raw_unit="g/dL",
        normalized_value=5.5,
        normalized_unit="g/dL",
        printed_range_min=12.0,
        printed_range_max=16.0,
        severity=AnalyteSeverity.CRITICAL,
        is_critical_red_flag=True,
        confidence=0.95,
    )
    obs_low = build_fhir_observation(analyte_low)
    interp = obs_low["interpretation"][0]["coding"][0]
    assert interp["code"] == "LL"
    assert interp["display"] == "Critical Low"

    analyte_zero = ExtractedAnalyte(
        analyte_key="TROPONIN_I",
        raw_name="hs-Troponin I",
        raw_value=5.0,
        raw_unit="ng/L",
        normalized_value=5.0,
        normalized_unit="ng/L",
        printed_range_min=0.0,
        printed_range_max=14.0,
        severity=AnalyteSeverity.NORMAL,
        is_critical_red_flag=False,
        confidence=0.95,
    )
    obs_zero = build_fhir_observation(analyte_zero)
    ref_range = obs_zero["referenceRange"][0]
    assert "low" in ref_range
    assert ref_range["low"]["value"] == 0.0
