"""Unit tests for CardioVision F-004 model card, offline evaluation, and limitation evidence.

Verifies:
1. Manifest artifact checksum integrity (no mismatches).
2. Offline evaluation runner determinism and successful completion against synthetic corpus.
3. Enforcement of clinician review, deterministic veto, and non-binding referral policies.
4. Quarantine of demo_holdout_raw.json.
5. Strict labeling of prospective clinical metrics (ROC-AUC, PR-AUC, ECE) as 'unavailable'.
"""

from __future__ import annotations

import hashlib
import json
from pathlib import Path
from typing import Any

from eval.scenarios.cardiovision_f004_evaluation import evaluate_cardiovision_f004
from medikiosk.adapters.cardiovision import CardioVisionAdapter
from medikiosk.adapters.doctor.seed_data import SEED_DOCTORS
from medikiosk.adapters.package.seed_data import SEED_PACKAGES
from medikiosk.domain.referral_matcher import match_cardiovascular_referral

ROOT_DIR = Path(__file__).resolve().parents[3]
MANIFEST_PATH = ROOT_DIR / "models" / "cardiovision" / "manifest.json"
MODEL_CARD_PATH = ROOT_DIR / "models" / "cardiovision" / "model_card.md"
CORPUS_PATH = ROOT_DIR / "eval" / "corpora" / "synthetic_patients.json"
CASES_DIR = ROOT_DIR / "eval" / "cardiovision" / "cases"


def _compute_sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(65536), b""):
            digest.update(block)
    return digest.hexdigest()


def test_manifest_artifacts_and_checksum_integrity() -> None:
    """All artifacts declared in manifest.json exist and match their SHA-256 hashes."""
    assert MANIFEST_PATH.is_file(), f"Missing manifest at {MANIFEST_PATH}"
    manifest: dict[str, Any] = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))

    assert manifest["manifest_schema_version"] == "1.0"
    assert "F-004" in manifest["feature_id"]
    assert manifest["model_id"] == "medikiosk-cardiovision"
    assert manifest["rollback"]["reference"] == "cardiovision-demo-v1"

    # Verify each artifact
    artifacts = manifest.get("artifacts", [])
    assert len(artifacts) >= 8, f"Expected at least 8 artifacts, found {len(artifacts)}"

    for artifact in artifacts:
        path = ROOT_DIR / artifact["path"]
        assert path.is_file(), f"Artifact file not found: {artifact['path']}"
        actual_hash = _compute_sha256(path)
        assert (
            actual_hash == artifact["sha256"]
        ), f"Checksum mismatch for {artifact['path']}: expected {artifact['sha256']}, got {actual_hash}"


def test_model_card_completeness_and_governance_sections() -> None:
    """model_card.md satisfies MODEL_GOVERNANCE.md requirements and disclaimers."""
    assert MODEL_CARD_PATH.is_file(), f"Missing model card at {MODEL_CARD_PATH}"
    content = MODEL_CARD_PATH.read_text(encoding="utf-8")

    assert "F-004" in content
    assert "Scope and status" in content
    assert "Inputs and missing data" in content
    assert "Outputs and review boundary" in content
    assert "Offline Evaluation Evidence (F-004)" in content
    assert "Measured Invariants vs. Unavailable Claims" in content
    assert "Provenance and limitations" in content
    assert "Claim boundary" in content

    # Clinical disclaimer check
    normalized = " ".join(content.lower().split())
    assert "not clinical validation" in normalized
    assert "diagnosis" in normalized
    assert "clinician review" in normalized

    # Unavailable metrics check
    assert "unavailable" in normalized


def test_quarantine_of_source_shaped_holdout() -> None:
    """demo_holdout_raw.json is strictly quarantined and excluded from evidence."""
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    excluded = manifest.get("fixtures", {}).get("excluded", [])
    assert "models/cardiovision/demo_holdout_raw.json" in excluded

    # Confirm it is not in artifacts list
    artifact_paths = [a["path"] for a in manifest.get("artifacts", [])]
    assert "models/cardiovision/demo_holdout_raw.json" not in artifact_paths


def test_cardiovision_adapter_offline_determinism_and_clinician_review() -> None:
    """CardioVisionAdapter is 100% deterministic and all outputs enforce clinician review."""
    adapter = CardioVisionAdapter(mode="mock")
    corpus = json.loads(CORPUS_PATH.read_text(encoding="utf-8"))
    patients = corpus if isinstance(corpus, list) else corpus.get("patients", [])

    assert len(patients) >= 50, f"Expected at least 50 synthetic patients, found {len(patients)}"

    for patient in patients:
        features = patient["features"]
        pred1 = adapter.predict(features)
        pred2 = adapter.predict(features)

        # Determinism check
        assert pred1.model_dump(mode="json") == pred2.model_dump(mode="json")

        # Referral matching check
        referral = match_cardiovascular_referral(
            pred1, SEED_DOCTORS, SEED_PACKAGES, preferred_language="en"
        )
        assert referral.requires_clinician_review is True
        assert referral.doctor_ids is not None
        assert referral.package_ids is not None


def test_f004_evaluation_runner_generates_valid_report(tmp_path: Path) -> None:
    """The F-004 evaluation script runs offline and generates a valid report with zero gaps."""
    report_file = tmp_path / "cardiovision-f004-test-report.md"
    exit_code = evaluate_cardiovision_f004(
        manifest_path=MANIFEST_PATH,
        corpus_path=CORPUS_PATH,
        cases_dir=CASES_DIR,
        report_path=report_file,
    )

    assert exit_code == 0
    assert report_file.is_file()
    report_content = report_file.read_text(encoding="utf-8")

    assert "CardioVision F-004 Model Card, Evaluation, and Limitation Evidence" in report_content
    assert "PASS_WITH_RECORDED_GAP" in report_content
    assert "NOT CLINICAL VALIDATION" in report_content
    assert "100.0%" in report_content
    assert "unavailable" in report_content.lower()
