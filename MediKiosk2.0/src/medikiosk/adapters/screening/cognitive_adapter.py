"""Deterministic calibrated cognitive impairment screening adapter.

Implements Mini-Cog and MoCA proxy cognitive screening.
Evaluates 3-word delayed recall, clock drawing test (CDT), spatial-temporal orientation,
age, and years of formal education (cognitive reserve).
Enforces clinical veto for acute severe disorientation or delirium symptoms.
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
    _check_disorientation_delirium,
    _extract_number,
)
from medikiosk.ports.screening_registry import DiseaseScreeningEnginePort


class CognitiveScreeningAdapter(DiseaseScreeningEnginePort):
    """Calibrated deterministic engine for cognitive impairment and memory risk."""

    def predict(self, features: Mapping[str, Any]) -> DiseaseScreeningResult:
        """Calculate calibrated cognitive impairment risk and feature attributions."""
        raw_recall = _extract_number(
            features,
            "Three_Word_Recall_Score",
            "three_word_recall_score",
            "three_word_recall",
            "MiniCogRecall",
            "mini_cog_recall",
            "Recall_Score",
            "recall_score",
            "word_recall",
            "recall",
            "delayed_recall",
        )
        recall_score: float = 3.0 if raw_recall is None else raw_recall

        raw_clock = _extract_number(
            features,
            "Clock_Drawing_Score",
            "clock_drawing_score",
            "clock_score",
            "clock_drawing",
            "cdt",
        )
        if raw_clock is None:
            raw_abnormal = _extract_number(
                features, "ClockDrawingAbnormal", "clock_drawing_abnormal"
            )
            clock_score: float = 0.0 if raw_abnormal and raw_abnormal > 0 else 2.0
        else:
            clock_score = raw_clock

        raw_orient = _extract_number(
            features,
            "Orientation_Score",
            "orientation_score",
            "orientation",
            "temporal_orientation",
        )
        orientation_score: float = 5.0 if raw_orient is None else raw_orient

        raw_age = _extract_number(features, "Age", "age", "patient_age")
        age: float = 65.0 if raw_age is None else raw_age

        raw_edu = _extract_number(
            features,
            "Education_Years",
            "education_years",
            "education",
            "years_of_education",
        )
        education_years: float = 12.0 if raw_edu is None else raw_edu

        # 1. Feature attributions (log-odds impact relative to intact baseline)
        # Reference: recall=3/3, clock=2/2, orientation=5/5, age=65, education=12 years
        recall_clamped = min(max(recall_score, 0.0), 3.0)
        clock_clamped = min(max(clock_score, 0.0), 2.0)
        orient_clamped = min(max(orientation_score, 0.0), 5.0)

        # In Mini-Cog: 0 recall is strongly predictive of impairment (+2.5 log-odds)
        recall_impact = 0.850 * (3.0 - recall_clamped)
        # Abnormal clock drawing adds significant executive dysfunction risk (+1.3)
        clock_impact = 0.650 * (2.0 - clock_clamped)
        # Disorientation impacts working memory / sensorium
        orientation_impact = 0.450 * (5.0 - orient_clamped)
        # Age increases dementia incidence (+0.04 per year over 65)
        age_impact = 0.040 * (age - 65.0)
        # Formal education provides cognitive reserve (-0.05 per year beyond 12)
        edu_diff = min(max(education_years - 12.0, -8.0), 8.0)
        education_impact = -0.050 * edu_diff

        base_logit = -2.30  # Baseline ~9% risk in cognitively intact cohort
        total_logit = (
            base_logit
            + recall_impact
            + clock_impact
            + orientation_impact
            + age_impact
            + education_impact
        )

        raw_prob = 1.0 / (1.0 + math.exp(-max(-35.0, min(35.0, total_logit))))
        prob = round(max(0.01, min(0.99, raw_prob)), 4)

        # Critical veto check: severe acute disorientation (orientation <= 1) or delirium
        has_delirium = _check_disorientation_delirium(features)
        critical_veto = (orient_clamped <= 1.0) or has_delirium

        if critical_veto:
            prob = max(prob, 0.88)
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
            ("Recall_Score", recall_clamped, recall_impact),
            ("Clock_Drawing_Score", clock_clamped, clock_impact),
            ("Orientation_Score", orient_clamped, orientation_impact),
            ("Age", age, age_impact),
            ("Education_Years", education_years, education_impact),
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
            "recall_score": round(recall_clamped, 1),
            "clock_drawing_score": round(clock_clamped, 1),
            "orientation_score": round(orient_clamped, 1),
        }

        return DiseaseScreeningResult(
            modality=DiseaseModality.COGNITIVE,
            slot_id="cognitive-minicog-v1",
            model_version="cognitive-baseline-v1",
            risk=DiseaseRiskEstimate(
                prob=prob,
                label=label,
                risk_band=risk_band,
                ci=ci,
            ),
            sub_scores=sub_scores,
            explanations=explanations,
            scene_id="cognitive.brain-lobes",
            highlight_targets=["FRONTAL_LOBE", "TEMPORAL_LOBE", "HIPPOCAMPUS"],
            safe_summary=(
                f"Cognitive impairment risk: {prob * 100:.1f}% ({risk_band.value.capitalize()})"
            ),
            clinical_disclaimer=(
                "Screening assessment only; formal neuropsychological evaluation required."
            ),
            critical_veto=critical_veto,
            meta={
                "screening_method": "Mini-Cog & MoCA Proxy Protocol",
                "guideline": "Mini-Cog / MoCA Clinical Screener",
            },
        )
