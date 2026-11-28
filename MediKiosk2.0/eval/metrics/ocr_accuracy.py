"""Optical Character Recognition (OCR) accuracy evaluation metrics.

Calculates character-level and word-level accuracy, normalized edit distance,
and structured key-value field extraction accuracy for digitized prescriptions and lab reports.
"""

from __future__ import annotations

import difflib
from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class OCRAccuracyResult:
    """OCR document digitization accuracy metrics."""

    character_accuracy: float
    word_accuracy: float
    exact_match: bool
    similarity_ratio: float
    reference_length: int
    hypothesis_length: int
    field_accuracies: dict[str, float]

    def to_dict(self) -> dict[str, Any]:
        """Convert results to serializable dict."""
        return {
            "character_accuracy": self.character_accuracy,
            "word_accuracy": self.word_accuracy,
            "exact_match": self.exact_match,
            "similarity_ratio": self.similarity_ratio,
            "reference_length": self.reference_length,
            "hypothesis_length": self.hypothesis_length,
            "field_accuracies": self.field_accuracies,
        }


def compute_ocr_accuracy(
    reference_text: str,
    hypothesis_text: str,
    reference_fields: dict[str, str] | None = None,
    hypothesis_fields: dict[str, str] | None = None,
) -> OCRAccuracyResult:
    """Evaluate text accuracy and field extraction precision of an OCR process.

    Args:
        reference_text: Canonical ground-truth text of the document.
        hypothesis_text: OCR-transcribed text.
        reference_fields: Optional structured key-value ground truth.
        hypothesis_fields: Optional structured key-value predictions.

    Returns:
        OCRAccuracyResult containing accuracy metrics.
    """
    ref_clean = reference_text.strip()
    hyp_clean = hypothesis_text.strip()

    # Similarity ratio via SequenceMatcher
    matcher = difflib.SequenceMatcher(None, ref_clean, hyp_clean)
    sim_ratio = round(matcher.ratio(), 4)

    # Word-level accuracy
    ref_words = ref_clean.split()
    hyp_words = hyp_clean.split()
    word_matcher = difflib.SequenceMatcher(None, ref_words, hyp_words)
    word_acc = round(word_matcher.ratio(), 4)

    # Field-level accuracies
    field_accs: dict[str, float] = {}
    if reference_fields:
        hyp_fields = hypothesis_fields or {}
        for key, ref_val in reference_fields.items():
            hyp_val = hyp_fields.get(key, "")
            field_matcher = difflib.SequenceMatcher(None, str(ref_val).strip().lower(), str(hyp_val).strip().lower())
            field_accs[key] = round(field_matcher.ratio(), 4)

    return OCRAccuracyResult(
        character_accuracy=sim_ratio,
        word_accuracy=word_acc,
        exact_match=(ref_clean == hyp_clean),
        similarity_ratio=sim_ratio,
        reference_length=len(ref_clean),
        hypothesis_length=len(hyp_clean),
        field_accuracies=field_accs,
    )
