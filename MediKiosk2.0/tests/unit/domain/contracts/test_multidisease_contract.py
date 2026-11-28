"""Unit tests for multi-disease screening domain contracts."""

from __future__ import annotations

from uuid import uuid4

import pytest
from pydantic import ValidationError

from medikiosk.domain.contracts import (
    AuditEventType,
    DiseaseExplanationItem,
    DiseaseModality,
    DiseaseRiskEstimate,
    DiseaseScreeningResult,
    ModelSlotInfo,
    MultiDiseaseScreeningRequest,
    MultiDiseaseScreeningResponse,
)
from medikiosk.domain.contracts.multidisease import RiskBand


def test_disease_modality_values() -> None:
    """Verify supported modalities."""
    assert DiseaseModality.CARDIOVASCULAR == "cardiovascular"
    assert DiseaseModality.METABOLIC_DIABETES == "metabolic_diabetes"
    assert DiseaseModality.RESPIRATORY == "respiratory"
    assert DiseaseModality.COGNITIVE == "cognitive"


def test_risk_band_values() -> None:
    """Verify risk band categories."""
    assert RiskBand.LOW == "low"
    assert RiskBand.MODERATE == "moderate"
    assert RiskBand.ELEVATED == "elevated"
    assert RiskBand.CRITICAL == "critical"


def test_audit_event_type_includes_multi_disease() -> None:
    """Verify AuditEventType has MULTI_DISEASE_SCREENED."""
    assert AuditEventType.MULTI_DISEASE_SCREENED == "multi_disease_screened"


def test_disease_risk_estimate_valid_and_frozen() -> None:
    """Verify DiseaseRiskEstimate validation and immutability."""
    estimate = DiseaseRiskEstimate(
        prob=0.42,
        label=0,
        risk_band=RiskBand.MODERATE,
        ci=(0.35, 0.49),
    )
    assert estimate.prob == 0.42
    assert estimate.label == 0
    assert estimate.risk_band == RiskBand.MODERATE
    assert estimate.ci == (0.35, 0.49)

    with pytest.raises(ValidationError):
        # Frozen check
        estimate.prob = 0.5  # type: ignore[misc]

    with pytest.raises(ValidationError):
        # Probability out of bounds (> 1.0)
        DiseaseRiskEstimate(prob=1.5, label=1, risk_band=RiskBand.CRITICAL)

    with pytest.raises(ValidationError):
        # Probability out of bounds (< 0.0)
        DiseaseRiskEstimate(prob=-0.1, label=0, risk_band=RiskBand.LOW)

    with pytest.raises(ValidationError):
        # Label out of bounds (> 1)
        DiseaseRiskEstimate(prob=0.8, label=2, risk_band=RiskBand.ELEVATED)


def test_disease_explanation_item_valid_and_frozen() -> None:
    """Verify DiseaseExplanationItem fields and immutability."""
    item = DiseaseExplanationItem(
        feature="hba1c",
        value=7.8,
        impact=1.35,
        direction="higher_signal",
    )
    assert item.feature == "hba1c"
    assert item.value == 7.8
    assert item.impact == 1.35
    assert item.direction == "higher_signal"

    with pytest.raises(ValidationError):
        item.impact = 0.0  # type: ignore[misc]


def test_disease_screening_result_valid_and_frozen() -> None:
    """Verify DiseaseScreeningResult composite fields and frozen behavior."""
    estimate = DiseaseRiskEstimate(
        prob=0.15,
        label=0,
        risk_band=RiskBand.LOW,
        ci=(0.10, 0.20),
    )
    explanation = DiseaseExplanationItem(
        feature="fev1_fvc_ratio",
        value=0.78,
        impact=-0.5,
        direction="lower_signal",
    )
    result = DiseaseScreeningResult(
        modality=DiseaseModality.RESPIRATORY,
        slot_id="resp-gold-copd-v1",
        model_version="1.0.0",
        risk=estimate,
        sub_scores={"fev1_score": 0.8},
        explanations=[explanation],
        scene_id="scene-respiratory-lungs",
        highlight_targets=["bronchi", "alveoli"],
        safe_summary="Normal spirometry airflow proxy.",
        clinical_disclaimer="Screening proxy only. Clinical review required.",
        critical_veto=False,
        meta={"calibration_method": "isotonic"},
    )
    assert result.modality == DiseaseModality.RESPIRATORY
    assert result.slot_id == "resp-gold-copd-v1"
    assert result.risk.prob == 0.15
    assert len(result.explanations) == 1
    assert result.critical_veto is False

    with pytest.raises(ValidationError):
        result.critical_veto = True  # type: ignore[misc]


def test_model_slot_info_valid() -> None:
    """Verify ModelSlotInfo structure."""
    slot = ModelSlotInfo(
        slot_id="metabolic-diabetes-idrs-v1",
        modality=DiseaseModality.METABOLIC_DIABETES,
        title="Type 2 Diabetes Screening",
        description="IDRS and fasting blood glucose proxy risk calculator",
        version="1.0.0",
        required_features=["age", "bmi", "physical_activity", "waist_circumference"],
        calibration_summary="Calibrated on Indian cohort with Platt scaling (Brier 0.08)",
        clinical_disclaimer="Risk indicator only; not an HbA1c diagnostic assay.",
        scene_id="scene-metabolic-pancreas",
        fallback_2d_target="metabolic_pancreas_liver",
    )
    assert slot.slot_id == "metabolic-diabetes-idrs-v1"
    assert slot.modality == DiseaseModality.METABOLIC_DIABETES
    assert len(slot.required_features) == 4


def test_multidisease_screening_request_response() -> None:
    """Verify request and response models."""
    sid = uuid4()
    req = MultiDiseaseScreeningRequest(
        session_id=sid,
        modalities=[DiseaseModality.METABOLIC_DIABETES, DiseaseModality.RESPIRATORY],
        features={"blood_glucose": 110, "spo2": 98},
    )
    assert req.session_id == sid
    assert len(req.modalities) == 2

    res_item = DiseaseScreeningResult(
        modality=DiseaseModality.METABOLIC_DIABETES,
        slot_id="metabolic-diabetes-idrs-v1",
        model_version="1.0.0",
        risk=DiseaseRiskEstimate(
            prob=0.2,
            label=0,
            risk_band=RiskBand.LOW,
            ci=(0.15, 0.25),
        ),
        scene_id="scene-metabolic-pancreas",
        safe_summary="Low metabolic risk.",
        clinical_disclaimer="Screening only.",
    )

    resp = MultiDiseaseScreeningResponse(
        session_id=sid,
        results={"metabolic_diabetes": res_item},
        overall_critical_veto=False,
        veto_reasons=[],
        disclaimer="Multi-disease screening results require clinical validation.",
    )
    assert resp.session_id == sid
    assert resp.overall_critical_veto is False
    assert "metabolic_diabetes" in resp.results
