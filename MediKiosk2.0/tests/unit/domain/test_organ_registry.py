"""Unit tests for the organ registry contract and JSON data integrity."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from medikiosk.domain.contracts.organ_registry import OrganRegistryContract

ROOT = Path(__file__).resolve().parents[3]
REGISTRY_PATH = ROOT / "data" / "organ-registry.json"


@pytest.fixture
def registry_data() -> dict:
    assert REGISTRY_PATH.is_file(), f"Registry file missing at {REGISTRY_PATH}"
    with open(REGISTRY_PATH, encoding="utf-8") as f:
        return json.load(f)


def test_registry_schema_validation(registry_data: dict) -> None:
    """Verify registry parses strictly into OrganRegistryContract."""
    contract = OrganRegistryContract.model_validate(registry_data)
    assert contract.version == "1.0.0"
    assert len(contract.organs) >= 10, "Must cover all major human organ systems"
    assert len(contract.analyte_to_organ_map) >= 15, "Must cover core lab analytes"


def test_registry_required_organs_present(registry_data: dict) -> None:
    """Assert all required major organs are present in the registry."""
    contract = OrganRegistryContract.model_validate(registry_data)
    organ_ids = {o.id for o in contract.organs}
    required = {
        "brain",
        "thyroid",
        "heart",
        "lungs",
        "liver",
        "gallbladder",
        "stomach",
        "pancreas",
        "spleen",
        "kidneys",
        "small_intestine",
        "large_intestine",
        "bladder",
    }
    missing = required - organ_ids
    assert not missing, f"Missing required organs in registry: {missing}"


def test_organ_names_multi_lingual(registry_data: dict) -> None:
    """Assert every organ has names in English, Hindi, and regional languages."""
    contract = OrganRegistryContract.model_validate(registry_data)
    required_languages = {"en", "hi", "bn", "te", "ta", "mr"}
    for organ in contract.organs:
        missing_langs = required_languages - set(organ.names.keys())
        assert not missing_langs, f"Organ {organ.id} missing languages: {missing_langs}"
        assert organ.native_review_status == "needs native-speaker review"


def test_analyte_mapping_integrity(registry_data: dict) -> None:
    """Assert all mapped analytes reference valid existing organs and have sources."""
    contract = OrganRegistryContract.model_validate(registry_data)
    organ_ids = {o.id for o in contract.organs}

    for analyte, mapping in contract.analyte_to_organ_map.items():
        assert mapping.primary_organ in organ_ids, (
            f"Analyte {analyte} maps to unknown primary organ: {mapping.primary_organ}"
        )
        if mapping.secondary_organ:
            assert mapping.secondary_organ in organ_ids, (
                f"Analyte {analyte} maps to unknown secondary organ: {mapping.secondary_organ}"
            )
        assert mapping.loinc, f"Analyte {analyte} missing LOINC code"
        assert mapping.source, f"Analyte {analyte} missing clinical evidence source"


def test_lab_tests_contain_citations_and_red_flags(registry_data: dict) -> None:
    """Assert all associated lab tests have guideline sources and non-empty red flag rules."""
    contract = OrganRegistryContract.model_validate(registry_data)
    for organ in contract.organs:
        assert organ.specialist_routing, f"Organ {organ.id} missing specialist routing"
        assert len(organ.red_flags) > 0, f"Organ {organ.id} missing red flags"
        for test in organ.associated_lab_tests:
            assert test.source, f"Test {test.test_name} under {organ.id} missing source"
            assert test.red_flag.alert_message, (
                f"Test {test.test_name} under {organ.id} missing red flag alert message"
            )
