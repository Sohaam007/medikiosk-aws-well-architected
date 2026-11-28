"""CardioVision screening adapter wrapping CardioVision inference.

Converts cardiovascular risk scores, coronary vessel probabilities, and
feature attributions into the canonical DiseaseScreeningResult contract.
Zero network I/O, deterministic offline baseline.
"""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any, Literal

from medikiosk.adapters.cardiovision.service import CardioVisionAdapter
from medikiosk.domain.contracts.multidisease import (
    DiseaseExplanationItem,
    DiseaseModality,
    DiseaseRiskEstimate,
    DiseaseScreeningResult,
    RiskBand,
)
from medikiosk.domain.multidisease_safety import (
    DBP_CRITICAL_THRESHOLD,
    HEART_RATE_CRITICAL_MAX,
    HEART_RATE_CRITICAL_MIN,
    SBP_CRITICAL_THRESHOLD,
    _extract_number,
)
from medikiosk.ports.screening_registry import DiseaseScreeningEnginePort

_FEATURE_ALIASES: dict[str, str] = {
    "age": "Age",
    "bp": "BP",
    "systolic_bp": "BP",
    "systolic": "BP",
    "sys_bp": "BP",
    "dm": "DM",
    "diabetes": "DM",
    "htn": "HTN",
    "hypertension": "HTN",
    "current smoker": "Current Smoker",
    "current_smoker": "Current Smoker",
    "smoker": "Current Smoker",
    "smoking": "Current Smoker",
    "typical chest pain": "Typical Chest Pain",
    "typical_chest_pain": "Typical Chest Pain",
    "chest_pain": "Typical Chest Pain",
    "ef-tte": "EF-TTE",
    "ef_tte": "EF-TTE",
    "ef": "EF-TTE",
    "ldl": "LDL",
    "cholesterol": "LDL",
    "chol": "LDL",
    "bmi": "BMI",
    "sex": "Sex",
    "weight": "Weight",
    "length": "Length",
    "height": "Length",
    "fh": "FH",
    "family_history": "FH",
}


class CardioVisionScreeningAdapter(DiseaseScreeningEnginePort):
    """Screening engine adapter for cardiovascular CAD and vessel evaluation."""

    def __init__(self, engine: CardioVisionAdapter | None = None) -> None:
        self._engine = engine if engine is not None else CardioVisionAdapter(mode="mock")

    def predict(self, features: Mapping[str, Any]) -> DiseaseScreeningResult:
        """Run cardiovascular prediction and return canonical DiseaseScreeningResult."""
        # Map aliases and isolate features recognized by CardioVision
        known_names = set(self._engine._feature_names)
        filtered_features: dict[str, Any] = {}

        for raw_key, raw_val in features.items():
            mapped_key = _FEATURE_ALIASES.get(str(raw_key).lower().strip(), raw_key)
            if not known_names or mapped_key in known_names:
                filtered_features[mapped_key] = raw_val

        cardio_res = self._engine.predict(filtered_features)

        # Critical vital sign check (hypertensive crisis or severe brady/tachycardia)
        sbp = _extract_number(
            features, "systolic_bp", "systolic_bp_mmhg", "sbp", "systolic", "sys_bp", "bp", "BP"
        )
        dbp = _extract_number(
            features, "diastolic_bp", "diastolic_bp_mmhg", "dbp", "diastolic", "dia_bp"
        )
        hr = _extract_number(
            features, "heart_rate", "pulse", "pulse_bpm", "hr", "resting_heart_rate"
        )

        critical_veto = (
            (sbp is not None and sbp >= SBP_CRITICAL_THRESHOLD)
            or (dbp is not None and dbp >= DBP_CRITICAL_THRESHOLD)
            or (hr is not None and (hr < HEART_RATE_CRITICAL_MIN or hr > HEART_RATE_CRITICAL_MAX))
        )

        cad_prob = cardio_res.cad.prob
        cad_label = cardio_res.cad.label
        cad_ci = cardio_res.cad.ci

        if critical_veto:
            cad_prob = max(cad_prob, 0.90)
            cad_label = 1
            risk_band = RiskBand.CRITICAL
        elif cad_prob < 0.20:
            risk_band = RiskBand.LOW
        elif cad_prob < 0.50:
            risk_band = RiskBand.MODERATE
        elif cad_prob < 0.80:
            risk_band = RiskBand.ELEVATED
        else:
            risk_band = RiskBand.CRITICAL

        # Convert feature attributions
        explanations: list[DiseaseExplanationItem] = []
        for item in cardio_res.explanations.get("CAD", []):
            impact = round(float(item.shap), 4)
            direction: Literal["higher_signal", "lower_signal", "neutral"]
            if impact > 0.01:
                direction = "higher_signal"
            elif impact < -0.01:
                direction = "lower_signal"
            else:
                direction = "neutral"
            explanations.append(
                DiseaseExplanationItem(
                    feature=item.feature,
                    value=item.value,
                    impact=impact,
                    direction=direction,
                )
            )

        sub_scores = {
            vessel_name: vessel_risk.prob for vessel_name, vessel_risk in cardio_res.vessels.items()
        }

        band_name = risk_band.value.capitalize()
        safe_summary = f"Cardiovascular CAD risk: {cad_prob * 100:.1f}% ({band_name})"

        return DiseaseScreeningResult(
            modality=DiseaseModality.CARDIOVASCULAR,
            slot_id="cardiovision-v1",
            model_version=str(cardio_res.meta.get("model_version", "cardiovision-assets-v1")),
            risk=DiseaseRiskEstimate(
                prob=cad_prob,
                label=cad_label,
                risk_band=risk_band,
                ci=cad_ci,
            ),
            sub_scores=sub_scores,
            explanations=explanations,
            scene_id="cardio.coronary-vessels",
            highlight_targets=["LAD", "LCX", "RCA"],
            safe_summary=safe_summary,
            clinical_disclaimer="Screening support only; clinician review is required.",
            critical_veto=critical_veto,
            meta=dict(cardio_res.meta),
        )
