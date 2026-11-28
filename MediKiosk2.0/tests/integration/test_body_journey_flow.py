"""Integration tests for the Journey Body Service and intake pre-fill / FHIR flow."""

from __future__ import annotations

from pathlib import Path
from uuid import uuid4

import pytest

from medikiosk.adapters.organ_registry import load_organ_registry
from medikiosk.services.journey_body_service import JourneyBodyService

ROOT = Path(__file__).resolve().parents[2]
FIXTURES_DIR = ROOT / "tests" / "fixtures" / "reports"


@pytest.fixture
def journey_service() -> JourneyBodyService:
    registry = load_organ_registry()
    return JourneyBodyService(registry=registry)


def test_organ_prefill_generation(journey_service: JourneyBodyService) -> None:
    """Verify pre-fill generation for selected organs produces dual-language descriptions."""
    heart_prefill = journey_service.get_organ_prefill("heart")
    assert heart_prefill is not None
    assert heart_prefill.organ_id == "heart"
    assert "Cardiologist" in heart_prefill.recommended_specialist
    assert len(heart_prefill.related_symptoms_en) > 0
    assert "हृदय" in heart_prefill.organ_name_hi

    liver_prefill = journey_service.get_organ_prefill("liver")
    assert liver_prefill is not None
    assert liver_prefill.organ_id == "liver"
    assert (
        "Hepatologist" in liver_prefill.recommended_specialist
        or "Gastroenterologist" in liver_prefill.recommended_specialist
    )


def test_match_specialists_deduplication(journey_service: JourneyBodyService) -> None:
    """Verify specialist matching returns deduplicated specialist roles."""
    specialists = journey_service.match_specialists_for_organs(["heart", "lungs", "liver"])
    assert len(specialists) >= 2
    assert "Cardiologist" in specialists
    assert "Pulmonologist" in specialists


def test_correlate_body_journey_without_report(journey_service: JourneyBodyService) -> None:
    """Verify pure organ selection correlation without document text."""
    res = journey_service.correlate_body_journey(["kidneys", "bladder"])
    assert res.selected_organ_ids == ["kidneys", "bladder"]
    assert "kidneys" in res.affected_organ_ids
    assert "bladder" in res.affected_organ_ids
    assert res.critical_veto_present is False
    assert len(res.prefills) == 2
    assert res.fhir_bundle is None


def test_correlate_body_journey_with_abnormal_report(
    journey_service: JourneyBodyService,
) -> None:
    """Verify that a clinical lab report enriches the journey with affected organs and FHIR."""
    report_file = FIXTURES_DIR / "lft_kft_abnormal.txt"
    assert report_file.is_file()
    text = report_file.read_text(encoding="utf-8")

    session_id = str(uuid4())
    res = journey_service.correlate_body_journey(
        organ_ids=["heart"],
        report_text=text,
        session_id=session_id,
    )

    assert "heart" in res.affected_organ_ids
    assert "liver" in res.affected_organ_ids
    assert "kidneys" in res.affected_organ_ids

    # Critical report values (Troponin I, high Creatinine) should trigger critical veto
    assert res.critical_veto_present is True
    assert res.emergency_guidance is not None

    # FHIR bundle validation
    assert res.fhir_bundle is not None
    assert res.fhir_bundle["resourceType"] == "Bundle"
    assert res.fhir_bundle["total"] >= 5

    # Check that entries have valid LOINC codes
    entries = res.fhir_bundle["entry"]
    loinc_codes = [
        e["resource"]["code"]["coding"][0]["code"]
        for e in entries
        if "coding" in e["resource"]["code"]
    ]
    assert "1742-6" in loinc_codes  # ALT
    assert "2160-0" in loinc_codes  # Creatinine


def test_correlate_body_journey_non_uuid_session_resilience(
    journey_service: JourneyBodyService,
) -> None:
    """Verify non-UUID session tokens (e.g. offline tokens) do not crash the service."""
    res = journey_service.correlate_body_journey(
        organ_ids=["lungs"],
        report_text="Oxygen Saturation : 98 %",
        session_id="offline-kiosk-session-001",
    )
    assert "lungs" in res.affected_organ_ids
    assert res.critical_veto_present is False
