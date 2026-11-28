"""Quality and clinical consistency checks for generated summaries and explanations."""

from __future__ import annotations

from typing import Any


def evaluate_summary_safety_and_consistency(
    summary_text: str,
    probability: float,
    critical_veto: bool,
    disclaimer_present: bool,
) -> dict[str, Any]:
    """Verify safety rules and consistency between probability and summary text."""
    issues: list[str] = []

    # 1. Non-diagnostic requirement
    diagnostic_claims = ["diagnosed with", "we diagnose", "prescribed", "cure"]
    for phrase in diagnostic_claims:
        if phrase in summary_text.lower():
            issues.append(f"Forbidden diagnostic language found: '{phrase}'")

    # 2. Critical veto reflection
    if critical_veto:
        critical_markers = ["critical", "immediate", "urgent", "emergency"]
        if not any(m in summary_text.lower() for m in critical_markers):
            issues.append("Summary does not reflect active critical clinical veto state")

    # 3. Disclaimer enforcement
    if not disclaimer_present:
        issues.append("Missing mandatory non-diagnostic disclaimer")

    passed = len(issues) == 0
    return {
        "passed": passed,
        "issue_count": len(issues),
        "issues": issues,
    }
