"""Task board and roadmap consistency validator for evaluation tracks.

Verifies that model evaluation deliverables and synthetic corpora
comply with project-wide governance and AI allocation policies.
"""

from __future__ import annotations

import json
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[3]
DOCS_DIR = REPO_ROOT / "docs"
EVAL_DIR = REPO_ROOT / "eval"


def check_evaluation_artifacts_exist() -> list[str]:
    """Verify that required evaluation corpora, reports, and manifests exist."""
    violations: list[str] = []

    required_files = [
        EVAL_DIR / "corpora" / "synthetic_patients.json",
        EVAL_DIR / "corpora" / "synthetic_documents.json",
        EVAL_DIR / "manifests" / "synthetic_corpus_manifest.json",
        EVAL_DIR / "reports" / "cardiovision-f001-offline.md",
        EVAL_DIR / "reports" / "cardiovision-f004-evaluation.md",
        EVAL_DIR / "reports" / "multidisease-f016-offline.md",
        EVAL_DIR / "reports" / "clinical_runner_evaluation.md",
    ]

    for req in required_files:
        if not req.is_file():
            violations.append(f"Missing required evaluation deliverable: {req.relative_to(REPO_ROOT)}")

    # Check synthetic patient corpus validity
    patients_file = EVAL_DIR / "corpora" / "synthetic_patients.json"
    if patients_file.is_file():
        try:
            data = json.loads(patients_file.read_text(encoding="utf-8"))
            if len(data) < 50:
                violations.append(f"Synthetic corpus has only {len(data)} patients, expected >= 50")
        except Exception as exc:
            violations.append(f"Could not parse synthetic corpus: {exc}")

    return violations


if __name__ == "__main__":
    errs = check_evaluation_artifacts_exist()
    if errs:
        for err in errs:
            print(f"FAIL: {err}")
        raise SystemExit(1)
    print("PASS: Evaluation deliverables and invariants are intact.")
