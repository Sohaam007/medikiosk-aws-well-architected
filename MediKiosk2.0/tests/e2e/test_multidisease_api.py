"""E2E tests for the multi-disease screening endpoints (Phase B3 / F-016)."""

from __future__ import annotations

from typing import Any


def test_screening_registry_lists_all_four_modalities(client_kiosk: Any) -> None:
    response = client_kiosk.get("/api/screening/registry")
    assert response.status_code == 200, response.text
    data = response.json()
    assert isinstance(data, list)
    modalities = {slot["modality"] for slot in data}
    assert modalities == {
        "cardiovascular",
        "metabolic_diabetes",
        "respiratory",
        "cognitive",
    }
    for slot in data:
        assert slot["slot_id"]
        assert slot["title"]
        assert slot["scene_id"]
        assert slot["fallback_2d_target"]
        assert "clinical_disclaimer" in slot


def test_single_modality_metabolic_screening(client_kiosk: Any) -> None:
    response = client_kiosk.post(
        "/api/screening/modality/metabolic_diabetes",
        json={
            "features": {
                "Age": 55,
                "BMI": 28.5,
                "Waist_Circumference_cm": 96.0,
                "Fasting_Glucose_mg_dL": 145.0,
                "Physical_Activity": 2,
                "Family_History_DM": 1,
            }
        },
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["modality"] == "metabolic_diabetes"
    assert body["slot_id"] == "metabolic-idrs-v1"
    assert body["scene_id"] == "metabolic.pancreas-liver"
    assert "PANCREAS" in body["highlight_targets"]
    assert 0.0 <= body["risk"]["prob"] <= 1.0
    assert body["risk"]["risk_band"] in ("low", "moderate", "elevated", "critical")
    assert len(body["explanations"]) > 0
    assert "clinical_disclaimer" in body


def test_single_modality_respiratory_screening(client_kiosk: Any) -> None:
    response = client_kiosk.post(
        "/api/screening/modality/respiratory",
        json={
            "features": {
                "Age": 62,
                "Smoking_Pack_Years": 35.0,
                "SpO2": 94.0,
                "Chronic_Cough": 1,
                "Dyspnea_mMRC": 3,
                "Wheezing": 1,
            }
        },
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["modality"] == "respiratory"
    assert body["scene_id"] == "respiratory.lungs-airways"
    assert "LUNGS" in body["highlight_targets"]
    assert body["critical_veto"] is False


def test_single_modality_cognitive_screening(client_kiosk: Any) -> None:
    response = client_kiosk.post(
        "/api/screening/modality/cognitive",
        json={
            "features": {
                "Age": 74,
                "Recall_Score": 1,
                "Clock_Drawing_Score": 1,
                "Orientation_Score": 4,
                "Education_Years": 10,
            }
        },
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["modality"] == "cognitive"
    assert body["scene_id"] == "cognitive.brain-lobes"
    assert "HIPPOCAMPUS" in body["highlight_targets"]


def test_multi_disease_screening_and_critical_veto(client_kiosk: Any) -> None:
    # Severe hypoxemia (SpO2=82) must trigger cross-modality critical veto
    response = client_kiosk.post(
        "/api/screening/multi",
        json={
            "modalities": ["respiratory", "cardiovascular", "metabolic_diabetes"],
            "features": {
                "Age": 68,
                "SpO2": 82.0,
                "Smoking_Pack_Years": 40.0,
                "BP": 150,
                "Fasting_Glucose_mg_dL": 120.0,
            },
        },
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["overall_critical_veto"] is True
    assert len(body["veto_reasons"]) >= 1
    assert any("hypoxemia" in r.lower() for r in body["veto_reasons"])
    assert "respiratory" in body["results"]
    assert "cardiovascular" in body["results"]


def test_explanation_scene_mapping(client_kiosk: Any) -> None:
    response = client_kiosk.get("/api/screening/explanation-scene/cardiovascular")
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["modality"] == "cardiovascular"
    assert body["scene_id"] == "cardio.coronary-vessels"
    assert set(body["highlight_targets"]) == {"LAD", "LCX", "RCA"}
    assert body["fallback_2d_target"] == "cardio.coronary-2d"
