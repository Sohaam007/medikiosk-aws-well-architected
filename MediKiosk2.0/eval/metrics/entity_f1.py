"""Named Entity Recognition (NER) and clinical extraction evaluation metrics.

Computes precision, recall, and F1 scores for medical entity extraction
under exact and relaxed span boundary matching.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


@dataclass(frozen=True)
class EntitySpan:
    """Extracted or ground-truth entity with character span and category."""

    text: str
    category: str
    start: int
    end: int

    def overlaps_with(self, other: EntitySpan) -> bool:
        """Check if spans overlap and share the same category."""
        if self.category.lower() != other.category.lower():
            return False
        return max(self.start, other.start) < min(self.end, other.end)

    def exact_match(self, other: EntitySpan) -> bool:
        """Check for exact boundary and category match."""
        return (
            self.category.lower() == other.category.lower()
            and self.start == other.start
            and self.end == other.end
        )


@dataclass(frozen=True)
class MetricScores:
    """Precision, recall, and F1 triplet."""

    precision: float
    recall: float
    f1: float
    true_positives: int
    false_positives: int
    false_negatives: int


@dataclass(frozen=True)
class EntityF1Result:
    """Comprehensive entity extraction evaluation results."""

    exact: MetricScores
    relaxed: MetricScores
    by_category: dict[str, MetricScores] = field(default_factory=dict)

    def to_dict(self) -> dict[str, Any]:
        """Convert results to serializable dictionary."""
        return {
            "exact": {
                "precision": self.exact.precision,
                "recall": self.exact.recall,
                "f1": self.exact.f1,
                "tp": self.exact.true_positives,
                "fp": self.exact.false_positives,
                "fn": self.exact.false_negatives,
            },
            "relaxed": {
                "precision": self.relaxed.precision,
                "recall": self.relaxed.recall,
                "f1": self.relaxed.f1,
                "tp": self.relaxed.true_positives,
                "fp": self.relaxed.false_positives,
                "fn": self.relaxed.false_negatives,
            },
            "by_category": {
                k: {
                    "precision": v.precision,
                    "recall": v.recall,
                    "f1": v.f1,
                    "tp": v.true_positives,
                    "fp": v.false_positives,
                    "fn": v.false_negatives,
                }
                for k, v in self.by_category.items()
            },
        }


def _calculate_p_r_f1(tp: int, fp: int, fn: int) -> MetricScores:
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
    f1 = (2 * precision * recall) / (precision + recall) if (precision + recall) > 0 else 0.0
    return MetricScores(
        precision=round(precision, 4),
        recall=round(recall, 4),
        f1=round(f1, 4),
        true_positives=tp,
        false_positives=fp,
        false_negatives=fn,
    )


def compute_entity_f1(
    predictions: list[EntitySpan],
    ground_truth: list[EntitySpan],
) -> EntityF1Result:
    """Compute exact and relaxed entity F1 scores between predicted and ground-truth spans.

    Args:
        predictions: List of EntitySpan predicted by model/service.
        ground_truth: List of EntitySpan reference annotations.

    Returns:
        EntityF1Result with exact, relaxed, and per-category metrics.
    """
    # 1. Exact match evaluation
    matched_gt_exact: set[int] = set()
    exact_tp = 0
    exact_fp = 0

    for pred in predictions:
        match_idx = None
        for i, gt in enumerate(ground_truth):
            if i not in matched_gt_exact and pred.exact_match(gt):
                match_idx = i
                break
        if match_idx is not None:
            exact_tp += 1
            matched_gt_exact.add(match_idx)
        else:
            exact_fp += 1

    exact_fn = len(ground_truth) - len(matched_gt_exact)
    exact_scores = _calculate_p_r_f1(exact_tp, exact_fp, exact_fn)

    # 2. Relaxed match evaluation (character overlap + same category)
    matched_gt_relaxed: set[int] = set()
    relaxed_tp = 0
    relaxed_fp = 0

    for pred in predictions:
        match_idx = None
        for i, gt in enumerate(ground_truth):
            if i not in matched_gt_relaxed and pred.overlaps_with(gt):
                match_idx = i
                break
        if match_idx is not None:
            relaxed_tp += 1
            matched_gt_relaxed.add(match_idx)
        else:
            relaxed_fp += 1

    relaxed_fn = len(ground_truth) - len(matched_gt_relaxed)
    relaxed_scores = _calculate_p_r_f1(relaxed_tp, relaxed_fp, relaxed_fn)

    # 3. By-category breakdown (exact)
    categories = {s.category.lower() for s in predictions} | {s.category.lower() for s in ground_truth}
    by_category: dict[str, MetricScores] = {}

    for cat in sorted(categories):
        cat_preds = [p for p in predictions if p.category.lower() == cat]
        cat_gts = [g for g in ground_truth if g.category.lower() == cat]

        c_matched_gt: set[int] = set()
        c_tp = 0
        c_fp = 0
        for p in cat_preds:
            m_idx = None
            for idx, g in enumerate(cat_gts):
                if idx not in c_matched_gt and p.exact_match(g):
                    m_idx = idx
                    break
            if m_idx is not None:
                c_tp += 1
                c_matched_gt.add(m_idx)
            else:
                c_fp += 1
        c_fn = len(cat_gts) - len(c_matched_gt)
        by_category[cat] = _calculate_p_r_f1(c_tp, c_fp, c_fn)

    return EntityF1Result(
        exact=exact_scores,
        relaxed=relaxed_scores,
        by_category=by_category,
    )
