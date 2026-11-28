"""Deterministic safety engine for multi-disease screening.

Enforces cross-modality clinical vetoes against critical physiological alerts
(e.g., severe hypoxemia, hypertensive crisis, hemodynamic collapse, severe hyperglycemia,
acute delirium/disorientation). Zero I/O, zero network, zero wall-clock reads.
"""

from __future__ import annotations

import math
from collections.abc import Mapping
from typing import Any

from medikiosk.domain.contracts.multidisease import DiseaseScreeningResult

SPO2_CRITICAL_THRESHOLD: float = 90.0
SBP_CRITICAL_THRESHOLD: float = 180.0
DBP_CRITICAL_THRESHOLD: float = 120.0
HEART_RATE_CRITICAL_MIN: float = 40.0
HEART_RATE_CRITICAL_MAX: float = 150.0
BLOOD_GLUCOSE_CRITICAL_THRESHOLD: float = 350.0
DELIRIUM_SCORE_THRESHOLD: float = 2.0


def _extract_number(features: Mapping[str, Any], *keys: str) -> float | None:
    """Safely extract a finite float value from keys (case-insensitive fallback)."""
    for key in keys:
        if key in features:
            val = features[key]
            if val is None or isinstance(val, bool):
                continue
            if isinstance(val, (int, float)):
                fval = float(val)
                return fval if math.isfinite(fval) else None
            if isinstance(val, str):
                try:
                    fval = float(val.strip())
                    return fval if math.isfinite(fval) else None
                except ValueError:
                    continue

    # Case-insensitive fallback
    lower_features = {str(k).lower(): v for k, v in features.items()}
    for key in keys:
        key_lower = key.lower()
        if key_lower in lower_features:
            val = lower_features[key_lower]
            if val is None or isinstance(val, bool):
                continue
            if isinstance(val, (int, float)):
                fval = float(val)
                return fval if math.isfinite(fval) else None
            if isinstance(val, str):
                try:
                    fval = float(val.strip())
                    return fval if math.isfinite(fval) else None
                except ValueError:
                    continue
    return None


def _check_ketoacidosis(features: Mapping[str, Any]) -> bool:
    """Check for explicit ketoacidosis flags or symptoms."""
    flag_keys = (
        "ketoacidosis",
        "acute_ketoacidosis",
        "dka",
        "dka_suspected",
        "has_ketoacidosis",
        "ketonuria",
        "ketonemia",
    )
    lower_features = {str(k).lower().strip(): v for k, v in features.items()}
    for key in flag_keys:
        if key in lower_features:
            val = lower_features[key]
            if isinstance(val, bool) and val:
                return True
            if not isinstance(val, bool) and isinstance(val, (int, float)) and val > 0:
                return True
            if isinstance(val, str) and val.strip().lower() in ("true", "1", "yes", "positive"):
                return True

    symptoms = lower_features.get("symptoms")
    keywords = ("ketoacidosis", "dka", "fruity breath", "acetone breath", "kussmaul")
    if isinstance(symptoms, list):
        for s in symptoms:
            if isinstance(s, str):
                s_lower = s.lower()
                if any(k in s_lower for k in keywords):
                    return True
    elif isinstance(symptoms, str):
        s_lower = symptoms.lower()
        if any(k in s_lower for k in keywords):
            return True

    return False


def _check_disorientation_delirium(features: Mapping[str, Any]) -> bool:
    """Check for acute severe disorientation, delirium, or altered mental status."""
    flag_keys = (
        "delirium",
        "acute_disorientation",
        "severe_disorientation",
        "altered_mental_status",
        "acute_confusion",
        "cam_positive",
    )
    lower_features = {str(k).lower().strip(): v for k, v in features.items()}
    for key in flag_keys:
        if key in lower_features:
            val = lower_features[key]
            if isinstance(val, bool) and val:
                return True
            if not isinstance(val, bool) and isinstance(val, (int, float)) and val > 0:
                return True
            if isinstance(val, str) and val.strip().lower() in ("true", "1", "yes", "positive"):
                return True

    # Low orientation score (<= 1.0) indicates acute disorientation/delirium risk
    orient = _extract_number(
        features,
        "Orientation_Score",
        "orientation_score",
        "orientation",
        "temporal_orientation",
    )
    if orient is not None and orient <= 1.0:
        return True

    # 4AT score >= 4 indicates possible delirium (scores 1-3 indicate cognitive impairment)
    four_at = _extract_number(features, "four_at_score", "four_at", "4at_score", "4at")
    if four_at is not None and four_at >= 4.0:
        return True

    score = _extract_number(
        features,
        "delirium_score",
        "cam_score",
        "disorientation_score",
    )
    if score is not None and score >= DELIRIUM_SCORE_THRESHOLD:
        return True

    avpu = lower_features.get("avpu") or lower_features.get("avpu_score")
    if isinstance(avpu, str):
        avpu_clean = avpu.strip().upper()
        if avpu_clean in ("V", "P", "U", "VOICE", "PAIN", "UNRESPONSIVE"):
            return True
    elif isinstance(avpu, int) and avpu > 0:
        return True

    gcs = _extract_number(features, "gcs", "glasgow_coma_scale")
    if gcs is not None and gcs <= 12.0:
        return True

    return False


def evaluate_multidisease_critical_veto(
    features: Mapping[str, Any],
    results: list[DiseaseScreeningResult],
) -> tuple[bool, list[str]]:
    """Deterministically evaluate if features or results trigger a critical clinical veto.

    Evaluates:
    - SpO2 < 90% -> critical veto (acute hypoxemia alert)
    - SBP >= 180 or DBP >= 120 -> critical veto (hypertensive crisis)
    - Heart rate < 40 or > 150 at rest -> critical veto (hemodynamic instability)
    - Blood glucose >= 350 mg/dL or acute ketoacidosis -> critical veto (hyperglycemia alert)
    - Acute severe disorientation / delirium score -> critical veto
    - Any single result with critical_veto=True -> propagate to overall veto.

    Returns:
        tuple[bool, list[str]]: (is_veto, list of human-readable veto reasons)
    """
    reasons: list[str] = []

    # 1. SpO2 check: acute hypoxemia (< 90%)
    spo2 = _extract_number(
        features, "SpO2", "spo2", "spo2_percent", "oxygen_saturation", "oximetry"
    )
    if spo2 is not None:
        if 0.0 < spo2 <= 1.0:
            spo2 = spo2 * 100.0
        if spo2 < SPO2_CRITICAL_THRESHOLD:
            msg = (
                f"Acute hypoxemia alert: SpO2 is {spo2:.1f}% "
                f"(critical threshold < {SPO2_CRITICAL_THRESHOLD:.0f}%)"
            )
            reasons.append(msg)

    # 2. Hypertensive crisis: SBP >= 180 or DBP >= 120
    sbp = _extract_number(
        features, "systolic_bp", "systolic_bp_mmhg", "sbp", "systolic", "sys_bp", "bp", "SBP"
    )
    dbp = _extract_number(
        features, "diastolic_bp", "diastolic_bp_mmhg", "dbp", "diastolic", "dia_bp", "DBP"
    )
    is_crisis = (sbp is not None and sbp >= SBP_CRITICAL_THRESHOLD) or (
        dbp is not None and dbp >= DBP_CRITICAL_THRESHOLD
    )
    if is_crisis:
        details: list[str] = []
        if sbp is not None and sbp >= SBP_CRITICAL_THRESHOLD:
            details.append(f"SBP {sbp:.0f} mmHg >= {SBP_CRITICAL_THRESHOLD:.0f}")
        if dbp is not None and dbp >= DBP_CRITICAL_THRESHOLD:
            details.append(f"DBP {dbp:.0f} mmHg >= {DBP_CRITICAL_THRESHOLD:.0f}")
        reasons.append(f"Hypertensive crisis alert: {', '.join(details)}")

    # 3. Hemodynamic instability: Heart rate < 40 or > 150 at rest
    hr = _extract_number(
        features, "heart_rate", "pulse", "pulse_bpm", "hr", "resting_heart_rate", "HR"
    )
    if hr is not None and (hr < HEART_RATE_CRITICAL_MIN or hr > HEART_RATE_CRITICAL_MAX):
        reasons.append(
            f"Hemodynamic instability alert: Heart rate is {hr:.0f} bpm "
            f"(critical range: < {HEART_RATE_CRITICAL_MIN:.0f} or "
            f"> {HEART_RATE_CRITICAL_MAX:.0f} bpm)"
        )

    # 4. Severe hyperglycemia / Ketoacidosis: Glucose >= 350 mg/dL or acute ketoacidosis symptoms
    glucose = _extract_number(
        features,
        "Fasting_Glucose_mg_dL",
        "fasting_glucose_mg_dl",
        "fasting_glucose",
        "FastingGlucose",
        "blood_glucose",
        "glucose",
        "glucose_mg_dl",
        "blood_glucose_mg_dl",
        "random_blood_sugar",
        "rbs",
        "fbs",
        "fasting_blood_glucose",
    )
    has_dka = _check_ketoacidosis(features)
    if (glucose is not None and glucose >= BLOOD_GLUCOSE_CRITICAL_THRESHOLD) or has_dka:
        details = []
        if glucose is not None and glucose >= BLOOD_GLUCOSE_CRITICAL_THRESHOLD:
            details.append(
                f"Blood glucose {glucose:.0f} mg/dL >= {BLOOD_GLUCOSE_CRITICAL_THRESHOLD:.0f} mg/dL"
            )
        if has_dka:
            details.append("acute ketoacidosis symptoms/findings detected")
        reasons.append(f"Severe hyperglycemia alert: {', '.join(details)}")

    # 5. Acute severe disorientation / delirium
    if _check_disorientation_delirium(features):
        reasons.append(
            "Acute severe disorientation / delirium alert: patient demonstrates "
            "acute confusion, delirium, or altered consciousness"
        )

    # 6. Propagation from any individual screening result critical_veto
    for result in results:
        if result.critical_veto:
            reasons.append(
                f"Critical veto triggered by {result.modality.value} screening ({result.slot_id})"
            )

    return len(reasons) > 0, reasons
