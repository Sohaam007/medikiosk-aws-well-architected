"""Tests for Track B multi-disease model manifests, offline evaluation, and scene contracts."""

from __future__ import annotations

import json
from pathlib import Path

from medikiosk.adapters.screening.registry import create_default_registry
from medikiosk.domain.contracts.multidisease import DiseaseModality
from scripts.verify_scene_manifests import verify_scene_manifests

REPO_ROOT = Path(__file__).resolve().parent.parent.parent.parent


def test_multidisease_manifest_files_exist_and_are_valid() -> None:
    modalities = ["metabolic", "respiratory", "cognitive"]
    for mod in modalities:
        manifest_path = REPO_ROOT / "models" / mod / "manifest.json"
        assert manifest_path.is_file(), f"Missing manifest for {mod}"
        data = json.loads(manifest_path.read_text(encoding="utf-8"))
        assert data["manifest_schema_version"] == "1.0"
        assert data["feature_id"] == "F-016"
        assert "input_schema" in data
        assert len(data["input_schema"]["features"]) > 0
        assert data["safety_boundaries"]["screening_only"] is True
        assert data["safety_boundaries"]["clinician_review_required"] is True
        assert "visualization" in data
        assert "scene_id" in data["visualization"]


def test_multidisease_model_cards_contain_governance_disclaimers() -> None:
    modalities = ["metabolic", "respiratory", "cognitive"]
    for mod in modalities:
        card_path = REPO_ROOT / "models" / mod / "model_card.md"
        assert card_path.is_file(), f"Missing model card for {mod}"
        content = card_path.read_text(encoding="utf-8")
        assert "Intended Use & Boundaries" in content
        assert "Safety & Critical Veto Policy" in content
        assert "Limitations & Unavailable Claims" in content
        assert (
            "Not an autonomous clinical diagnosis" in content
            or "Screening assessment only" in content
        )


def test_multidisease_offline_determinism_and_vetoes() -> None:
    registry = create_default_registry()

    # Metabolic determinism and critical veto test
    met_engine = registry.get_engine(DiseaseModality.METABOLIC_DIABETES)
    assert met_engine is not None
    res1 = met_engine.predict({"Fasting_Glucose_mg_dL": 120.0})
    res2 = met_engine.predict({"Fasting_Glucose_mg_dL": 120.0})
    assert res1.risk.prob == res2.risk.prob
    assert res1.critical_veto is False

    veto_res = met_engine.predict({"Fasting_Glucose_mg_dL": 380.0})
    assert veto_res.critical_veto is True

    # Respiratory SpO2 critical veto
    resp_engine = registry.get_engine(DiseaseModality.RESPIRATORY)
    assert resp_engine is not None
    resp_normal = resp_engine.predict({"SpO2": 98.0})
    assert resp_normal.critical_veto is False
    resp_veto = resp_engine.predict({"SpO2": 87.0})
    assert resp_veto.critical_veto is True

    # Cognitive orientation critical veto
    cog_engine = registry.get_engine(DiseaseModality.COGNITIVE)
    assert cog_engine is not None
    cog_normal = cog_engine.predict({"Orientation_Score": 5.0})
    assert cog_normal.critical_veto is False
    cog_veto = cog_engine.predict({"Orientation_Score": 1.0})
    assert cog_veto.critical_veto is True


def test_scene_manifest_verification_passes() -> None:
    assert verify_scene_manifests() == 0
