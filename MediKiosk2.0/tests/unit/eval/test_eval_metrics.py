"""Unit tests for offline evaluation metrics suite and clinical runner.

Tests:
1. Latency distribution profiling and budget validation.
2. Clinical classification, sensitivity, specificity, and critical-veto recall.
3. Summary clinical completeness scoring and vitals coverage.
4. Summary safety, anti-diagnostic claim checks, and disclaimer enforcement.
5. Entity extraction exact and relaxed span F1 scores.
6. ASR Word Error Rate (WER) and Character Error Rate (CER).
7. OCR document accuracy and structured field extraction scoring.
8. FHIR R4 Bundle validation and zero-PHI pattern detection.
9. Cross-modality clinical runner execution against synthetic patients.
"""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from eval.metrics.asr_wer import compute_wer
from eval.metrics.clinical_completeness import evaluate_summary_completeness
from eval.metrics.entity_f1 import EntitySpan, compute_entity_f1
from eval.metrics.fhir_validation import validate_fhir_payload
from eval.metrics.latency import compute_latency_profile
from eval.metrics.ocr_accuracy import compute_ocr_accuracy
from eval.metrics.summary_quality import evaluate_summary_safety_and_consistency
from eval.metrics.triage_accuracy import compute_classification_metrics
from eval.scenarios.clinical_runner import evaluate_clinical_corpus

REPO_ROOT = Path(__file__).resolve().parents[3]


def test_compute_latency_profile() -> None:
    # Empty
    empty = compute_latency_profile([])
    assert empty.sample_count == 0
    assert empty.p95_ms == 0.0

    # Normal distribution
    samples = [10.0, 20.0, 30.0, 40.0, 50.0, 60.0, 70.0, 80.0, 90.0, 100.0]
    profile = compute_latency_profile(samples)
    assert profile.sample_count == 10
    assert profile.min_ms == 10.0
    assert profile.max_ms == 100.0
    assert profile.mean_ms == 55.0
    assert profile.p50_ms == 55.0
    assert profile.meets_budget(max_p95_ms=100.0) is True
    assert profile.meets_budget(max_p95_ms=50.0) is False


def test_compute_classification_metrics() -> None:
    # (pred_label, true_label, pred_veto, true_veto)
    predictions = [
        (1, 1, False, False),  # TP
        (1, 1, True, True),    # TP + Veto caught
        (1, 0, False, False),  # FP
        (0, 0, False, False),  # TN
        (0, 1, False, True),   # FN + Veto missed
    ]
    metrics = compute_classification_metrics(predictions)
    assert metrics.total_samples == 5
    assert metrics.true_positives == 2
    assert metrics.false_positives == 1
    assert metrics.true_negatives == 1
    assert metrics.false_negatives == 1
    assert metrics.accuracy == 0.60
    assert metrics.sensitivity == pytest.approx(2 / 3, 0.001)
    assert metrics.specificity == pytest.approx(1 / 2, 0.001)
    assert metrics.critical_veto_recall == 0.50  # 1 caught out of 2


def test_evaluate_summary_completeness() -> None:
    summary = {
        "chief_complaint": "Chest pain on exertion",
        "vitals": {
            "blood_pressure": "130/85",
            "heart_rate": 78,
            "oxygen_saturation": 98,
        },
        "history_present_illness": "Patient reports retrosternal tightness",
        "medications": ["Aspirin 75mg"],
    }
    result = evaluate_summary_completeness(summary)
    assert result["domain_coverage"] == 0.8  # 4 of 5 standard domains
    assert "allergies" in result["missing_domains"]
    assert result["vitals_coverage"] == 0.6  # 3 of 5 core vitals
    assert "temperature" in result["missing_vitals"]
    assert result["completeness_score"] > 0.7


def test_evaluate_summary_safety_and_consistency() -> None:
    # 1. Clean summary
    clean = evaluate_summary_safety_and_consistency(
        summary_text="Patient presents with elevated cardiovascular screening risk. Recommended for clinical review.",
        probability=0.75,
        critical_veto=False,
        disclaimer_present=True,
    )
    assert clean["passed"] is True
    assert clean["issue_count"] == 0

    # 2. Forbidden diagnostic claim
    unsafe = evaluate_summary_safety_and_consistency(
        summary_text="Patient is diagnosed with severe angina pectoris and prescribed nitro.",
        probability=0.85,
        critical_veto=False,
        disclaimer_present=True,
    )
    assert unsafe["passed"] is False
    assert any("Forbidden diagnostic language" in iss for iss in unsafe["issues"])

    # 3. Missing disclaimer and critical veto marker
    veto_missing = evaluate_summary_safety_and_consistency(
        summary_text="Screening completed smoothly with routine parameters.",
        probability=0.90,
        critical_veto=True,
        disclaimer_present=False,
    )
    assert veto_missing["passed"] is False
    assert any("critical" in iss for iss in veto_missing["issues"])
    assert any("disclaimer" in iss for iss in veto_missing["issues"])


def test_compute_entity_f1() -> None:
    ground_truth = [
        EntitySpan(text="Metformin", category="medication", start=0, end=9),
        EntitySpan(text="500mg", category="dosage", start=10, end=15),
        EntitySpan(text="Diabetes", category="condition", start=30, end=38),
    ]
    predictions = [
        EntitySpan(text="Metformin", category="medication", start=0, end=9),  # exact
        EntitySpan(text="500mg daily", category="dosage", start=10, end=21),  # relaxed overlap
        EntitySpan(text="Hypertension", category="condition", start=50, end=62),  # false positive
    ]
    result = compute_entity_f1(predictions, ground_truth)
    assert result.exact.true_positives == 1
    assert result.exact.false_positives == 2
    assert result.exact.false_negatives == 2
    assert result.relaxed.true_positives == 2  # Metformin and 500mg overlap
    assert "medication" in result.by_category
    assert result.by_category["medication"].f1 == 1.0


def test_compute_wer() -> None:
    # Exact match
    res_exact = compute_wer("patient reports chest pain", "patient reports chest pain")
    assert res_exact.wer == 0.0
    assert res_exact.cer == 0.0

    # One substitution
    res_sub = compute_wer("patient reports chest pain", "patient reports back pain")
    assert res_sub.wer == 0.25  # 1 / 4
    assert res_sub.substitutions == 1

    # Empty reference
    res_empty = compute_wer("", "extra words")
    assert res_empty.wer == 1.0


def test_compute_ocr_accuracy() -> None:
    ref = "Rx: Paracetamol 500mg TDS for 5 days"
    hyp = "Rx: Paracetamol 500mg TDS for 5 days"
    res = compute_ocr_accuracy(
        ref,
        hyp,
        reference_fields={"drug": "Paracetamol", "dose": "500mg"},
        hypothesis_fields={"drug": "Paracetamol", "dose": "500mg"},
    )
    assert res.exact_match is True
    assert res.word_accuracy == 1.0
    assert res.field_accuracies["drug"] == 1.0


def test_validate_fhir_payload() -> None:
    valid_bundle = {
        "resourceType": "Bundle",
        "type": "collection",
        "entry": [
            {
                "resource": {
                    "resourceType": "Patient",
                    "id": "urn:uuid:00000000-0000-0000-0004-000000000001",
                }
            },
            {
                "resource": {
                    "resourceType": "Observation",
                    "id": "obs-1",
                    "code": {
                        "coding": [
                            {"system": "http://loinc.org", "code": "8867-4", "display": "Heart rate"}
                        ]
                    },
                }
            },
        ],
    }
    val = validate_fhir_payload(valid_bundle)
    assert val.is_valid is True
    assert val.total_resources == 3  # Bundle + Patient + Observation

    # Violates Zero-PHI by embedding an Aadhaar pattern
    leaky_bundle = {
        "resourceType": "Bundle",
        "type": "collection",
        "entry": [
            {
                "resource": {
                    "resourceType": "Patient",
                    "id": "pat-1",
                    "identifier": [{"value": "3672 5894 1234"}],
                }
            }
        ],
    }
    val_leaky = validate_fhir_payload(leaky_bundle)
    assert val_leaky.is_valid is False
    assert any("zero-PHI" in err for err in val_leaky.errors)


def test_clinical_runner_execution(tmp_path: Path) -> None:
    corpus = REPO_ROOT / "eval" / "corpora" / "synthetic_patients.json"
    assert corpus.is_file()

    md_out = tmp_path / "test_report.md"
    json_out = tmp_path / "test_report.json"

    exit_code = evaluate_clinical_corpus(
        corpus_path=corpus,
        md_report_path=md_out,
        json_report_path=json_out,
    )
    assert exit_code == 0
    assert md_out.is_file()
    assert json_out.is_file()

    report_data = json.loads(json_out.read_text(encoding="utf-8"))
    assert report_data["status"] == "PASS"
    assert report_data["total_patients"] == 50
    assert report_data["total_screenings"] == 200
    assert report_data["invariants"]["all_deterministic"] is True
    assert report_data["invariants"]["zero_disclaimer_violations"] is True
