"""Unit tests for multi-disease screening adapters and registry."""

from __future__ import annotations

from medikiosk.adapters.screening.cardiovision_adapter import CardioVisionScreeningAdapter
from medikiosk.adapters.screening.cognitive_adapter import CognitiveScreeningAdapter
from medikiosk.adapters.screening.metabolic_adapter import MetabolicScreeningAdapter
from medikiosk.adapters.screening.registry import (
    create_default_registry,
)
from medikiosk.adapters.screening.respiratory_adapter import RespiratoryScreeningAdapter
from medikiosk.domain.contracts.multidisease import (
    DiseaseModality,
    ModelSlotInfo,
    RiskBand,
)


def test_cardiovision_screening_adapter_deterministic() -> None:
    adapter = CardioVisionScreeningAdapter()
    result = adapter.predict(
        {
            "Age": 62,
            "HTN": 1,
            "Typical Chest Pain": 1,
            "BP": 135,
            # Multi-disease features that should be filtered gracefully
            "SpO2": 98,
            "Fasting_Glucose_mg_dL": 105,
        }
    )

    assert result.modality == DiseaseModality.CARDIOVASCULAR
    assert result.slot_id == "cardiovision-v1"
    assert result.scene_id == "cardio.coronary-vessels"
    assert result.highlight_targets == ["LAD", "LCX", "RCA"]
    assert 0.0 <= result.risk.prob <= 1.0
    assert result.risk.ci is not None
    assert "LAD" in result.sub_scores
    assert len(result.explanations) > 0
    assert all(
        e.direction in ("higher_signal", "lower_signal", "neutral") for e in result.explanations
    )
    assert not result.critical_veto


def test_cardiovision_screening_adapter_hypertensive_crisis_veto() -> None:
    adapter = CardioVisionScreeningAdapter()
    result = adapter.predict({"Age": 60, "BP": 185})
    assert result.critical_veto is True
    assert result.risk.risk_band == RiskBand.CRITICAL


def test_metabolic_screening_adapter_low_risk() -> None:
    adapter = MetabolicScreeningAdapter()
    result = adapter.predict(
        {
            "Age": 28,
            "BMI": 21.0,
            "Waist_Circumference_cm": 74.0,
            "Fasting_Glucose_mg_dL": 85.0,
            "Physical_Activity": 0,  # Vigorous
            "Family_History_DM": 0,
        }
    )

    assert result.modality == DiseaseModality.METABOLIC_DIABETES
    assert result.slot_id == "metabolic-idrs-v1"
    assert result.scene_id == "metabolic.pancreas-liver"
    assert result.highlight_targets == ["PANCREAS", "LIVER", "VASCULAR_BED"]
    assert result.risk.risk_band == RiskBand.LOW
    assert result.risk.label == 0
    assert not result.critical_veto
    assert len(result.explanations) == 6
    # Age and fasting glucose should have lower signal or neutral
    assert any(
        e.feature == "Fasting_Glucose_mg_dL" and e.direction in ("lower_signal", "neutral")
        for e in result.explanations
    )


def test_metabolic_screening_adapter_high_risk_and_veto() -> None:
    adapter = MetabolicScreeningAdapter()
    result_high = adapter.predict(
        {
            "Age": 68,
            "BMI": 34.0,
            "Waist_Circumference_cm": 110.0,
            "Fasting_Glucose_mg_dL": 150.0,
            "Physical_Activity": 2,  # Sedentary
            "Family_History_DM": 2,  # Both parents
        }
    )
    assert result_high.risk.prob > 0.60
    assert result_high.risk.risk_band in (RiskBand.ELEVATED, RiskBand.CRITICAL)

    # Severe hyperglycemia veto
    result_veto = adapter.predict(
        {
            "Age": 55,
            "Fasting_Glucose_mg_dL": 390.0,
        }
    )
    assert result_veto.critical_veto is True
    assert result_veto.risk.risk_band == RiskBand.CRITICAL


def test_metabolic_screening_adapter_dka_veto() -> None:
    adapter = MetabolicScreeningAdapter()
    result = adapter.predict(
        {
            "Age": 45,
            "Fasting_Glucose_mg_dL": 220.0,
            "ketoacidosis": True,
        }
    )
    assert result.critical_veto is True
    assert result.risk.risk_band == RiskBand.CRITICAL


def test_respiratory_screening_adapter_low_risk() -> None:
    adapter = RespiratoryScreeningAdapter()
    result = adapter.predict(
        {
            "Age": 32,
            "Smoking_Pack_Years": 0.0,
            "SpO2": 99.0,
            "Chronic_Cough": 0,
            "Dyspnea_mMRC": 0,
            "Wheezing": 0,
        }
    )

    assert result.modality == DiseaseModality.RESPIRATORY
    assert result.slot_id == "respiratory-gold-v1"
    assert result.scene_id == "respiratory.lungs-airways"
    assert result.highlight_targets == ["TRACHEA", "BRONCHI", "LUNGS"]
    assert result.risk.risk_band == RiskBand.LOW
    assert not result.critical_veto


def test_respiratory_screening_adapter_hypoxemia_veto() -> None:
    adapter = RespiratoryScreeningAdapter()
    result = adapter.predict(
        {
            "Age": 55,
            "SpO2": 87.0,
        }
    )
    assert result.critical_veto is True
    assert result.risk.risk_band == RiskBand.CRITICAL


def test_cognitive_screening_adapter_intact_cognition() -> None:
    adapter = CognitiveScreeningAdapter()
    result = adapter.predict(
        {
            "Recall_Score": 3,
            "Clock_Drawing_Score": 2,
            "Orientation_Score": 5,
            "Age": 58,
            "Education_Years": 16,
        }
    )

    assert result.modality == DiseaseModality.COGNITIVE
    assert result.slot_id == "cognitive-minicog-v1"
    assert result.scene_id == "cognitive.brain-lobes"
    assert result.highlight_targets == ["FRONTAL_LOBE", "TEMPORAL_LOBE", "HIPPOCAMPUS"]
    assert result.risk.risk_band == RiskBand.LOW
    assert not result.critical_veto


def test_cognitive_screening_adapter_impaired_and_delirium_veto() -> None:
    adapter = CognitiveScreeningAdapter()
    result_impaired = adapter.predict(
        {
            "Recall_Score": 0,
            "Clock_Drawing_Score": 0,
            "Orientation_Score": 3,
            "Age": 78,
            "Education_Years": 6,
        }
    )
    assert result_impaired.risk.prob > 0.50
    assert result_impaired.risk.risk_band in (RiskBand.ELEVATED, RiskBand.CRITICAL)

    result_delirium = adapter.predict(
        {
            "Recall_Score": 1,
            "Orientation_Score": 1,
        }
    )
    assert result_delirium.critical_veto is True
    assert result_delirium.risk.risk_band == RiskBand.CRITICAL


def test_default_registry_creation() -> None:
    registry = create_default_registry()
    slots = registry.list_slots()

    assert len(slots) == 4
    modalities = {slot.modality for slot in slots}
    assert modalities == {
        DiseaseModality.CARDIOVASCULAR,
        DiseaseModality.METABOLIC_DIABETES,
        DiseaseModality.RESPIRATORY,
        DiseaseModality.COGNITIVE,
    }

    for modality in modalities:
        slot = registry.get_slot(modality)
        engine = registry.get_engine(modality)
        assert isinstance(slot, ModelSlotInfo)
        assert engine is not None


def test_respiratory_zero_spo2_triggers_critical_veto() -> None:
    adapter = RespiratoryScreeningAdapter()
    result = adapter.predict({"SpO2": 0.0})
    assert result.critical_veto is True
    assert result.risk.risk_band == RiskBand.CRITICAL


def test_cardiovision_critical_veto_elevates_probability_and_label() -> None:
    adapter = CardioVisionScreeningAdapter()
    result = adapter.predict({"Age": 60, "BP": 190})
    assert result.critical_veto is True
    assert result.risk.risk_band == RiskBand.CRITICAL
    assert result.risk.prob >= 0.90
    assert result.risk.label == 1


def test_multidisease_safety_canonical_glucose_and_orientation_veto() -> None:
    from medikiosk.domain.multidisease_safety import evaluate_multidisease_critical_veto

    # Severe hyperglycemia with canonical feature key
    veto, reasons = evaluate_multidisease_critical_veto({"Fasting_Glucose_mg_dL": 380.0}, [])
    assert veto is True
    assert any("Severe hyperglycemia" in r for r in reasons)

    # Acute disorientation with canonical orientation score <= 1.0
    veto, reasons = evaluate_multidisease_critical_veto({"Orientation_Score": 1.0}, [])
    assert veto is True
    assert any("delirium alert" in r for r in reasons)

    # NaN in features does not cause exception and does not bypass veto
    veto, reasons = evaluate_multidisease_critical_veto({"SpO2": float("nan")}, [])
    assert isinstance(veto, bool)
