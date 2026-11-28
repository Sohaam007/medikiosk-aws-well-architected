"""Unit tests for multi-disease safety engine and critical clinical vetoes."""

from __future__ import annotations

from medikiosk.domain.contracts.multidisease import (
    DiseaseModality,
    DiseaseRiskEstimate,
    DiseaseScreeningResult,
    RiskBand,
)
from medikiosk.domain.multidisease_safety import evaluate_multidisease_critical_veto


def _sample_result(
    modality: DiseaseModality = DiseaseModality.CARDIOVASCULAR,
    critical_veto: bool = False,
) -> DiseaseScreeningResult:
    return DiseaseScreeningResult(
        modality=modality,
        slot_id="slot-test-01",
        model_version="1.0.0",
        risk=DiseaseRiskEstimate(
            prob=0.1,
            label=0,
            risk_band=RiskBand.LOW,
            ci=(0.05, 0.15),
        ),
        scene_id="scene-test",
        safe_summary="Normal test screening.",
        clinical_disclaimer="Screening only.",
        critical_veto=critical_veto,
    )


def test_normal_vitals_no_veto() -> None:
    """Verify that normal clinical features do not trigger any veto."""
    features = {
        "spo2": 98,
        "systolic_bp": 120,
        "diastolic_bp": 80,
        "heart_rate": 72,
        "blood_glucose": 95,
        "delirium_score": 0,
        "avpu": "Alert",
    }
    results = [_sample_result()]
    is_veto, reasons = evaluate_multidisease_critical_veto(features, results)
    assert is_veto is False
    assert len(reasons) == 0


def test_hypoxemia_veto_percentage() -> None:
    """Verify SpO2 < 90% triggers acute hypoxemia alert."""
    features = {"spo2": 88}
    is_veto, reasons = evaluate_multidisease_critical_veto(features, [])
    assert is_veto is True
    assert any("hypoxemia" in r.lower() for r in reasons)


def test_hypoxemia_veto_decimal_fraction() -> None:
    """Verify SpO2 represented as fraction e.g. 0.88 triggers acute hypoxemia alert."""
    features = {"spo2_percent": 0.86}
    is_veto, reasons = evaluate_multidisease_critical_veto(features, [])
    assert is_veto is True
    assert any("hypoxemia" in r.lower() for r in reasons)


def test_hypertensive_crisis_sbp() -> None:
    """Verify SBP >= 180 triggers hypertensive crisis alert."""
    features = {"systolic_bp": 185, "diastolic_bp": 95}
    is_veto, reasons = evaluate_multidisease_critical_veto(features, [])
    assert is_veto is True
    assert any("hypertensive crisis" in r.lower() and "SBP" in r for r in reasons)


def test_hypertensive_crisis_dbp() -> None:
    """Verify DBP >= 120 triggers hypertensive crisis alert."""
    features = {"systolic_bp": 140, "diastolic_bp": 125}
    is_veto, reasons = evaluate_multidisease_critical_veto(features, [])
    assert is_veto is True
    assert any("hypertensive crisis" in r.lower() and "DBP" in r for r in reasons)


def test_hemodynamic_instability_bradycardia() -> None:
    """Verify heart rate < 40 bpm triggers hemodynamic alert."""
    features = {"heart_rate": 36}
    is_veto, reasons = evaluate_multidisease_critical_veto(features, [])
    assert is_veto is True
    assert any("hemodynamic" in r.lower() for r in reasons)


def test_hemodynamic_instability_tachycardia() -> None:
    """Verify heart rate > 150 bpm triggers hemodynamic alert."""
    features = {"pulse": 160}
    is_veto, reasons = evaluate_multidisease_critical_veto(features, [])
    assert is_veto is True
    assert any("hemodynamic" in r.lower() for r in reasons)


def test_severe_hyperglycemia_glucose_threshold() -> None:
    """Verify blood glucose >= 350 mg/dL triggers alert."""
    features = {"blood_glucose": 380}
    is_veto, reasons = evaluate_multidisease_critical_veto(features, [])
    assert is_veto is True
    assert any("hyperglycemia" in r.lower() for r in reasons)


def test_severe_hyperglycemia_ketoacidosis_flag() -> None:
    """Verify acute ketoacidosis flag triggers severe hyperglycemia/DKA alert."""
    features = {"ketoacidosis": True}
    is_veto, reasons = evaluate_multidisease_critical_veto(features, [])
    assert is_veto is True
    assert any("ketoacidosis" in r.lower() for r in reasons)


def test_severe_hyperglycemia_ketoacidosis_symptoms() -> None:
    """Verify ketoacidosis symptoms in symptom list trigger alert."""
    features = {"symptoms": ["vomiting", "fruity breath odor", "extreme thirst"]}
    is_veto, reasons = evaluate_multidisease_critical_veto(features, [])
    assert is_veto is True
    assert any("ketoacidosis" in r.lower() for r in reasons)


def test_acute_disorientation_delirium_score() -> None:
    """Verify delirium score >= 2 triggers critical alert."""
    features = {"delirium_score": 3}
    is_veto, reasons = evaluate_multidisease_critical_veto(features, [])
    assert is_veto is True
    assert any("disorientation / delirium" in r.lower() for r in reasons)


def test_acute_disorientation_avpu_unresponsive() -> None:
    """Verify depressed consciousness on AVPU triggers alert."""
    features = {"avpu": "P"}
    is_veto, reasons = evaluate_multidisease_critical_veto(features, [])
    assert is_veto is True
    assert any("disorientation / delirium" in r.lower() for r in reasons)


def test_propagate_single_screening_result_veto() -> None:
    """Verify an individual screening result with critical_veto=True propagates to overall veto."""
    res1 = _sample_result(modality=DiseaseModality.RESPIRATORY, critical_veto=False)
    res2 = _sample_result(modality=DiseaseModality.CARDIOVASCULAR, critical_veto=True)

    is_veto, reasons = evaluate_multidisease_critical_veto({}, [res1, res2])
    assert is_veto is True
    assert any("cardiovascular" in r.lower() for r in reasons)


def test_multiple_simultaneous_vetoes() -> None:
    """Verify multiple critical conditions all trigger distinct reasons."""
    features = {
        "spo2": 82,
        "systolic_bp": 210,
        "diastolic_bp": 130,
        "heart_rate": 165,
        "blood_glucose": 420,
        "delirium": True,
    }
    is_veto, reasons = evaluate_multidisease_critical_veto(features, [])
    assert is_veto is True
    assert len(reasons) >= 5
    assert any("hypoxemia" in r.lower() for r in reasons)
    assert any("hypertensive" in r.lower() for r in reasons)
    assert any("hemodynamic" in r.lower() for r in reasons)
    assert any("hyperglycemia" in r.lower() for r in reasons)
    assert any("delirium" in r.lower() for r in reasons)
