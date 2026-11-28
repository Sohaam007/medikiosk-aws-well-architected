"""Deterministic calibrated respiratory screening adapter.

Implements GOLD COPD and asthma obstructive airway risk screening.
Evaluates dyspnea severity (mMRC), smoking exposure (pack-years), pulse oximetry,
chronic cough, and wheezing. Enforces strict acute hypoxemia critical veto (< 90%).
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
    SPO2_CRITICAL_THRESHOLD,
    _extract_number,
)
from medikiosk.ports.screening_registry import DiseaseScreeningEnginePort


class RespiratoryScreeningAdapter(DiseaseScreeningEnginePort):
    """Calibrated deterministic engine for respiratory / obstructive pulmonary risk."""

    def predict(self, features: Mapping[str, Any]) -> DiseaseScreeningResult:
        """Calculate calibrated respiratory risk and feature attributions."""
        raw_age = _extract_number(features, "Age", "age", "patient_age")
        age: float = 50.0 if raw_age is None else raw_age
        raw_pack_years = _extract_number(
            features,
            "Smoking_Pack_Years",
            "smoking_pack_years",
            "pack_years",
            "smoking_years",
            "PackYears",
        )
        smoking_pack_years: float = 0.0 if raw_pack_years is None else raw_pack_years

        raw_spo2 = _extract_number(
            features,
            "SpO2",
            "spo2",
            "spo2_percent",
            "oxygen_saturation",
            "oximetry",
        )
        spo2_val: float = 98.0 if raw_spo2 is None else raw_spo2
        # Normalize fractional oximetry (e.g. 0.95 -> 95.0)
        spo2 = spo2_val * 100.0 if 0.0 < spo2_val <= 1.0 else spo2_val

        raw_cough = _extract_number(
            features,
            "Chronic_Cough",
            "chronic_cough",
            "Cough_Chronic",
            "cough_chronic",
            "ChronicCough",
            "cough",
            "persistent_cough",
        )
        chronic_cough: float = 0.0 if raw_cough is None else raw_cough
        raw_dyspnea = _extract_number(
            features,
            "Dyspnea_mMRC",
            "dyspnea_mmrc",
            "mMRC_Dyspnea",
            "mmrc_dyspnea",
            "mmrc",
            "dyspnea",
            "shortness_of_breath",
        )
        dyspnea_mmrc: float = 0.0 if raw_dyspnea is None else raw_dyspnea
        wheezing = (
            _extract_number(
                features,
                "Wheezing",
                "wheezing",
                "wheeze",
                "stridor",
            )
            or 0.0
        )

        # 1. Feature attributions (log-odds impact relative to baseline healthy state)
        # Reference: age=50, 0 pack-years, SpO2=98%, no cough, mMRC=0, no wheezing
        age_impact = 0.030 * (age - 50.0)
        smoking_impact = 0.050 * min(smoking_pack_years, 50.0)
        spo2_impact = 0.200 * (98.0 - spo2) if spo2 < 98.0 else 0.0
        cough_impact = 0.650 * (1.0 if chronic_cough > 0 else 0.0)
        dyspnea_impact = 0.500 * min(max(dyspnea_mmrc, 0.0), 4.0)
        wheeze_impact = 0.600 * (1.0 if wheezing > 0 else 0.0)

        base_logit = -2.20  # Baseline ~10% risk
        total_logit = (
            base_logit
            + age_impact
            + smoking_impact
            + spo2_impact
            + cough_impact
            + dyspnea_impact
            + wheeze_impact
        )

        raw_prob = 1.0 / (1.0 + math.exp(-max(-35.0, min(35.0, total_logit))))
        prob = round(max(0.01, min(0.99, raw_prob)), 4)

        # Critical veto check: SpO2 < 90% (acute hypoxemia)
        critical_veto = spo2 < SPO2_CRITICAL_THRESHOLD

        if critical_veto:
            prob = max(prob, 0.90)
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
        ci = (round(max(0.01, prob - 0.08), 4), round(min(0.99, prob + 0.08), 4))

        raw_explanations = [
            ("Age", age, age_impact),
            ("Smoking_Pack_Years", smoking_pack_years, smoking_impact),
            ("SpO2", spo2, spo2_impact),
            ("Chronic_Cough", int(chronic_cough > 0), cough_impact),
            ("Dyspnea_mMRC", int(dyspnea_mmrc), dyspnea_impact),
            ("Wheezing", int(wheezing > 0), wheeze_impact),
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
            "spo2": round(spo2, 1),
            "smoking_pack_years": round(smoking_pack_years, 1),
            "dyspnea_mmrc": round(dyspnea_mmrc, 1),
        }

        return DiseaseScreeningResult(
            modality=DiseaseModality.RESPIRATORY,
            slot_id="respiratory-gold-v1",
            model_version="respiratory-baseline-v1",
            risk=DiseaseRiskEstimate(
                prob=prob,
                label=label,
                risk_band=risk_band,
                ci=ci,
            ),
            sub_scores=sub_scores,
            explanations=explanations,
            scene_id="respiratory.lungs-airways",
            highlight_targets=["TRACHEA", "BRONCHI", "LUNGS"],
            safe_summary=(
                f"Obstructive respiratory risk: {prob * 100:.1f}% ({risk_band.value.capitalize()})"
            ),
            clinical_disclaimer=(
                "Screening assessment only; spirometry and clinical evaluation required."
            ),
            critical_veto=critical_veto,
            meta={
                "screening_method": "GOLD COPD & Asthma Obstructive Screener",
                "guideline": "GOLD 2024 / GINA",
            },
        )
