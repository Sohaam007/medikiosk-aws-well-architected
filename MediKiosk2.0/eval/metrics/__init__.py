"""Evaluation metrics suite for MediKiosk offline benchmarking."""

from eval.metrics.asr_wer import WERResult, compute_wer
from eval.metrics.clinical_completeness import evaluate_summary_completeness
from eval.metrics.entity_f1 import EntityF1Result, EntitySpan, compute_entity_f1
from eval.metrics.fhir_validation import FHIRValidationResult, validate_fhir_payload
from eval.metrics.latency import LatencyProfile, compute_latency_profile
from eval.metrics.ocr_accuracy import OCRAccuracyResult, compute_ocr_accuracy
from eval.metrics.summary_quality import evaluate_summary_safety_and_consistency
from eval.metrics.triage_accuracy import ClassificationMetrics, compute_classification_metrics

__all__ = [
    "ClassificationMetrics",
    "EntityF1Result",
    "EntitySpan",
    "FHIRValidationResult",
    "LatencyProfile",
    "OCRAccuracyResult",
    "WERResult",
    "compute_classification_metrics",
    "compute_entity_f1",
    "compute_latency_profile",
    "compute_ocr_accuracy",
    "compute_wer",
    "evaluate_summary_completeness",
    "evaluate_summary_safety_and_consistency",
    "validate_fhir_payload",
]
