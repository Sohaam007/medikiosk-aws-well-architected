"""Contract consistency invariant validator for evaluation and screening models.

Asserts that model manifests across all disease screening slots
(Cardiovascular, Metabolic, Respiratory, Cognitive) conform to uniform
governance standards and declare required safety boundaries.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[3]
MODELS_DIR = REPO_ROOT / "models"


def check_manifest_consistency() -> list[str]:
    """Check that all model manifests conform to contract invariants."""
    violations: list[str] = []
    modalities = ["cardiovision", "metabolic", "respiratory", "cognitive"]

    for mod in modalities:
        manifest_path = MODELS_DIR / mod / "manifest.json"
        if not manifest_path.is_file():
            violations.append(f"Missing manifest for modality: {mod}")
            continue

        try:
            data: dict[str, Any] = json.loads(manifest_path.read_text(encoding="utf-8"))
        except Exception as exc:
            violations.append(f"Invalid JSON in {manifest_path}: {exc}")
            continue

        # Invariant 1: Required metadata keys
        required_keys = ["manifest_schema_version", "model_id", "model_version"]
        for key in required_keys:
            if key not in data:
                violations.append(f"{mod} manifest missing required key '{key}'")

        # Invariant 2: Safety or output boundaries must enforce screening-only and clinician review
        safety = data.get("safety_boundaries") or data.get("output_boundary")
        if not safety:
            violations.append(f"{mod} manifest missing safety/output boundary section")
        else:
            if safety.get("screening_only") is not True:
                violations.append(f"{mod} manifest must enforce 'screening_only: true'")
            if safety.get("clinician_review_required") is not True:
                violations.append(f"{mod} manifest must enforce 'clinician_review_required: true'")

        # Invariant 3: Model cards exist
        card_path = MODELS_DIR / mod / "model_card.md"
        if not card_path.is_file():
            violations.append(f"Missing model card for {mod}")

    return violations


if __name__ == "__main__":
    errs = check_manifest_consistency()
    if errs:
        for err in errs:
            print(f"FAIL: {err}")
        raise SystemExit(1)
    print("PASS: All model contracts are consistent.")
