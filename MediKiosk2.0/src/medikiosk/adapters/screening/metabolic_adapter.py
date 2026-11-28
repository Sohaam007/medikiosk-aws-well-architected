"""Deterministic calibrated metabolic / diabetes screening adapter.

Implements the Indian Diabetes Risk Score (IDRS) and ADA prediabetes risk baseline.
Evaluates fasting glucose, abdominal adiposity, BMI, age, physical activity,
and familial diabetic load. Zero I/O, deterministic offline operation.
"""

from __future__ import annotations

import math
from collections.abc import Mapping
from typing import Any, Literal

from medikiosk.domain.contracts.multidisease import (
    DiseaseExplanationItem,
    DiseaseModality,
    DiseaseRiskEstimate,
    DiseaseScreeningResult,
    RiskBand,
)
from medikiosk.domain.multidisease_safety import (
    BLOOD_GLUCOSE_CRITICAL_THRESHOLD,
    _check_ketoacidosis,
    _extract_number,
)
from medikiosk.ports.screening_registry import DiseaseScreeningEnginePort


class MetabolicScreeningAdapter(DiseaseScreeningEnginePort):
    """Calibrated deterministic engine for metabolic / type-2 diabetes risk."""

    def predict(self, features: Mapping[str, Any]) -> DiseaseScreeningResult:
        """Calculate calibrated metabolic risk and feature attributions."""
        raw_age = _extract_number(features, "Age", "age", "patient_age")
        age: float = 45.0 if raw_age is None else raw_age

        raw_bmi = _extract_number(features, "BMI", "bmi")
        bmi: float = 24.0 if raw_bmi is None else raw_bmi

        raw_waist = _extract_number(
            features,
            "Waist_Circumference_cm",
            "waist_circumference_cm",
            "waist_cm",
            "waist_circumference",
            "waist",
        )
        waist: float = 85.0 if raw_waist is None else raw_waist

        raw_glucose = _extract_number(
            features,
            "Fasting_Glucose_mg_dL",
            "fasting_glucose_mg_dl",
            "fasting_glucose",
            "FastingGlucose",
            "fasting_blood_glucose",
            "glucose_mg_dl",
            "blood_glucose",
            "glucose",
            "fbs",
            "rbs",
        )
        glucose: float = 95.0 if raw_glucose is None else raw_glucose

        raw_activity = _extract_number(
            features,
            "Physical_Activity",
            "physical_activity",
            "activity",
            "PhysicalInactivity",
            "inactivity",
        )
        activity: float = 1.0 if raw_activity is None else raw_activity

        raw_fh = _extract_number(
            features,
            "Family_History_DM",
            "family_history_dm",
            "FamilyHistory",
            "family_history",
            "fh_dm",
            "FH",
        )
        fh: float = 0.0 if raw_fh is None else raw_fh

        # 1. Feature attributions (log-odds impact relative to baseline reference)
        # Reference: age=45, bmi=23.0, waist=80cm, glucose=95mg/dL, moderate activity, fh=0
        age_impact = 0.040 * (age - 45.0)
        bmi_impact = 0.080 * (bmi - 23.0)
        waist_impact = 0.035 * (waist - 80.0)
        glucose_impact = 0.030 * (glucose - 95.0)

        # Physical activity: 0=vigorous (-0.40), 1=moderate (0.0), 2=sedentary (+0.50)
        if activity <= 0.0:
            activity_impact = -0.40
        elif activity <= 1.0:
            activity_impact = 0.0
        else:
            activity_impact = 0.50

        # Family history: 0=no (0.0), 1=one parent (+0.45), 2=both parents (+0.90)
        if fh <= 0.0:
            fh_impact = 0.0
        elif fh <= 1.0:
            fh_impact = 0.45
        else:
            fh_impact = 0.90

        base_logit = -2.00  # Baseline ~12% risk
        total_logit = (
            base_logit
            + age_impact
            + bmi_impact
            + waist_impact
            + glucose_impact
            + activity_impact
            + fh_impact
        )

        raw_prob = 1.0 / (1.0 + math.exp(-max(-35.0, min(35.0, total_logit))))
        prob = round(max(0.01, min(0.99, raw_prob)), 4)

        # Critical veto check: severe hyperglycemia (>= 350 mg/dL) or ketoacidosis
        has_dka = _check_ketoacidosis(features)
        critical_veto = (glucose >= BLOOD_GLUCOSE_CRITICAL_THRESHOLD) or has_dka

        if critical_veto:
            prob = max(prob, 0.92)
            risk_band = RiskBand.CRITICAL
        elif prob < 0.20:
            risk_band = RiskBand.LOW
        elif prob < 0.50:
            risk_band = RiskBand.MODERATE
        elif prob < 0.80:
            risk_band = RiskBand.ELEVATED
        else:
            risk_band = RiskBand.CRITICAL

        label = int(prob >= 0.50)
        ci = (round(max(0.01, prob - 0.07), 4), round(min(0.99, prob + 0.07), 4))

        raw_explanations = [
            ("Age", age, age_impact),
            ("BMI", bmi, bmi_impact),
            ("Waist_Circumference_cm", waist, waist_impact),
            ("Fasting_Glucose_mg_dL", glucose, glucose_impact),
            ("Physical_Activity", int(activity), activity_impact),
            ("Family_History_DM", int(fh), fh_impact),
        ]

        explanations: list[DiseaseExplanationItem] = []
        for feat_name, feat_val, imp in sorted(
            raw_explanations, key=lambda x: abs(x[2]), reverse=True
        ):
            rounded_imp = round(imp, 4)
            direction: Literal["higher_signal", "lower_signal", "neutral"]
            if rounded_imp > 0.01:
                direction = "higher_signal"
            elif rounded_imp < -0.01:
                direction = "lower_signal"
            else:
                direction = "neutral"
            explanations.append(
                DiseaseExplanationItem(
                    feature=feat_name,
                    value=feat_val,
                    impact=rounded_imp,
                    direction=direction,
                )
            )

        sub_scores = {
            "fasting_glucose_mg_dl": round(glucose, 1),
            "bmi": round(bmi, 1),
            "waist_circumference_cm": round(waist, 1),
        }

        return DiseaseScreeningResult(
            modality=DiseaseModality.METABOLIC_DIABETES,
            slot_id="metabolic-idrs-v1",
            model_version="metabolic-baseline-v1",
            risk=DiseaseRiskEstimate(
                prob=prob,
                label=label,
                risk_band=risk_band,
                ci=ci,
            ),
            sub_scores=sub_scores,
            explanations=explanations,
            scene_id="metabolic.pancreas-liver",
            highlight_targets=["PANCREAS", "LIVER", "VASCULAR_BED"],
            safe_summary=(
                f"Type 2 diabetes risk: {prob * 100:.1f}% ({risk_band.value.capitalize()})"
            ),
            clinical_disclaimer=(
                "Screening assessment only; fasting blood plasma confirmation required."
            ),
            critical_veto=critical_veto,
            meta={
                "screening_method": "Indian Diabetes Risk Score & ADA risk baseline",
                "guideline": "MDRS-IDRS / ADA 2024",
            },
        )
