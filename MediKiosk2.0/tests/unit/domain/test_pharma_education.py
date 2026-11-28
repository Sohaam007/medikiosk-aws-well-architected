"""Unit tests for the multilingual medication education library."""

from __future__ import annotations

import pytest

from medikiosk.domain.pharma_education import (
    DrugEducationRecord,
    get_drug_education_record,
    resolve_drug_class,
)


@pytest.mark.parametrize(
    ("drug_name", "expected_class"),
    [
        ("Combiflam 400mg", "NSAID"),
        ("Aspirin 75mg", "NSAID"),
        ("Ibuprofen", "NSAID"),
        ("Eliquis 5mg", "Anticoagulant"),
        ("Warfarin 2mg", "Anticoagulant"),
        ("Acitrom", "Anticoagulant"),
        ("Sorbitrate 10mg", "Nitrate"),
        ("Nitroglycerin sublingual", "Nitrate"),
        ("Metoprolol succinate 25mg", "Beta-Blocker"),
        ("Concor 5mg", "Beta-Blocker"),
        ("Telma 40", "ACEi_ARB"),
        ("Ramipril 5mg", "ACEi_ARB"),
        ("Viagra 50mg", "PDE5_Inhibitor"),
        ("Augmentin 625", "Antibiotic"),
        ("Bactrim DS", "Antibiotic"),
    ],
)
def test_resolve_drug_class(drug_name: str, expected_class: str) -> None:
    assert resolve_drug_class(drug_name) == expected_class


def test_resolve_unknown_drug() -> None:
    assert resolve_drug_class("UnknownHerbalExtract999") is None


@pytest.mark.parametrize("language", ["en", "hi", "bn", "ta", "te", "mr", "gu", "kn"])
def test_education_record_all_languages(language: str) -> None:
    record = get_drug_education_record("Combiflam", language=language)
    assert record is not None
    assert isinstance(record, DrugEducationRecord)
    assert record.drug_class == "NSAID"
    assert record.language == language
    assert record.purpose != ""
    assert record.how_to_take != ""
    assert record.precautions != ""
    assert record.critical_warnings != ""
    assert record.emergency_signs != ""


def test_education_record_anticoagulant_content() -> None:
    record = get_drug_education_record("Eliquis", language="hi")
    assert record is not None
    assert record.drug_class == "Anticoagulant"
    assert "थक्के" in record.purpose
    assert "दर्द निवारक" in record.critical_warnings
