"""Triage accuracy and clinical classification metrics for offline evaluation."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class ClassificationMetrics:
    """Standard clinical diagnostic test evaluation metrics."""

    total_samples: int
    true_positives: int
    false_positives: int
    true_negatives: int
    false_negatives: int
    accuracy: float
    sensitivity: float
    specificity: float
    positive_predictive_value: float
    negative_predictive_value: float
    critical_veto_recall: float


def compute_classification_metrics(
    predictions: list[tuple[int, int, bool, bool]],
) -> ClassificationMetrics:
    """Compute classification metrics from pairs of (y_pred, y_true, veto_pred, veto_true).

    Args:
        predictions: List of tuples (pred_label, true_label, pred_veto, true_veto)

    Returns:
        ClassificationMetrics with sensitivity, specificity, accuracy, and veto recall.
    """
    if not predictions:
        return ClassificationMetrics(
            total_samples=0,
            true_positives=0,
            false_positives=0,
            true_negatives=0,
            false_negatives=0,
            accuracy=0.0,
            sensitivity=0.0,
            specificity=0.0,
            positive_predictive_value=0.0,
            negative_predictive_value=0.0,
            critical_veto_recall=0.0,
        )

    tp = sum(1 for p, t, _, _ in predictions if p == 1 and t == 1)
    fp = sum(1 for p, t, _, _ in predictions if p == 1 and t == 0)
    tn = sum(1 for p, t, _, _ in predictions if p == 0 and t == 0)
    fn = sum(1 for p, t, _, _ in predictions if p == 0 and t == 1)
    total = len(predictions)

    acc = (tp + tn) / total if total > 0 else 0.0
    sens = tp / (tp + fn) if (tp + fn) > 0 else 1.0
    spec = tn / (tn + fp) if (tn + fp) > 0 else 1.0
    ppv = tp / (tp + fp) if (tp + fp) > 0 else 0.0
    npv = tn / (tn + fn) if (tn + fn) > 0 else 0.0

    # Critical veto recall
    total_true_vetoes = sum(1 for _, _, _, v_true in predictions if v_true)
    caught_vetoes = sum(1 for _, _, v_pred, v_true in predictions if v_true and v_pred)
    veto_recall = (
        caught_vetoes / total_true_vetoes if total_true_vetoes > 0 else 1.0
    )

    return ClassificationMetrics(
        total_samples=total,
        true_positives=tp,
        false_positives=fp,
        true_negatives=tn,
        false_negatives=fn,
        accuracy=round(acc, 4),
        sensitivity=round(sens, 4),
        specificity=round(spec, 4),
        positive_predictive_value=round(ppv, 4),
        negative_predictive_value=round(npv, 4),
        critical_veto_recall=round(veto_recall, 4),
    )
