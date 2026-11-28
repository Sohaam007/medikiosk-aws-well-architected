"""Clinical completeness evaluation module for structured summaries and intake records."""

from __future__ import annotations

from typing import Any

STANDARD_REQUIRED_DOMAINS = [
    "chief_complaint",
    "vitals",
    "history_present_illness",
    "medications",
    "allergies",
]

CORE_VITALS = [
    "blood_pressure",
    "heart_rate",
    "temperature",
    "respiratory_rate",
    "oxygen_saturation",
]


def evaluate_summary_completeness(
    summary_data: dict[str, Any],
    required_domains: list[str] | None = None,
) -> dict[str, Any]:
    """Calculate the field-level completeness of structured clinical intake output."""
    domains = required_domains or STANDARD_REQUIRED_DOMAINS
    present_domains = [d for d in domains if summary_data.get(d)]
    missing_domains = [d for d in domains if not summary_data.get(d)]

    domain_score = len(present_domains) / len(domains) if domains else 1.0

    # Vitals sub-completeness
    vitals = summary_data.get("vitals") or {}
    present_vitals = [v for v in CORE_VITALS if vitals.get(v) is not None]
    vitals_score = len(present_vitals) / len(CORE_VITALS) if CORE_VITALS else 1.0

    return {
        "completeness_score": round(domain_score * 0.7 + vitals_score * 0.3, 4),
        "domain_coverage": round(domain_score, 4),
        "vitals_coverage": round(vitals_score, 4),
        "present_domains": present_domains,
        "missing_domains": missing_domains,
        "missing_vitals": [v for v in CORE_VITALS if vitals.get(v) is None],
    }
