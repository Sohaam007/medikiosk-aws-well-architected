"""Automatic Speech Recognition (ASR) evaluation metrics: WER and CER.

Computes Word Error Rate (WER) and Character Error Rate (CER) via dynamic
programming Levenshtein distance on tokenized sequences.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class WERResult:
    """Detailed Word Error Rate evaluation breakdown."""

    wer: float
    cer: float
    substitutions: int
    deletions: int
    insertions: int
    hits: int
    reference_words: int
    hypothesis_words: int

    def to_dict(self) -> dict[str, Any]:
        """Convert result to serializable dict."""
        return {
            "wer": self.wer,
            "cer": self.cer,
            "substitutions": self.substitutions,
            "deletions": self.deletions,
            "insertions": self.insertions,
            "hits": self.hits,
            "reference_words": self.reference_words,
            "hypothesis_words": self.hypothesis_words,
        }


def _normalize_text(text: str) -> str:
    """Basic acoustic text normalization (lowercase, remove punctuation, collapse whitespace)."""
    text = text.lower()
    text = re.sub(r"[^\w\s]", "", text)
    return re.sub(r"\s+", " ", text).strip()


def _edit_distance_tokens(
    ref_tokens: list[str],
    hyp_tokens: list[str],
) -> tuple[int, int, int, int]:
    """Compute (substitutions, deletions, insertions, hits) between reference and hypothesis tokens."""
    r_len = len(ref_tokens)
    h_len = len(hyp_tokens)

    # dp[i][j] stores (cost, subs, dels, ins, hits)
    # Using classic Wagner-Fischer algorithm
    dp: list[list[tuple[int, int, int, int]]] = [
        [(0, 0, 0, 0) for _ in range(h_len + 1)] for _ in range(r_len + 1)
    ]

    for i in range(1, r_len + 1):
        dp[i][0] = (i, 0, i, 0)  # i deletions
    for j in range(1, h_len + 1):
        dp[0][j] = (j, 0, 0, j)  # j insertions

    for i in range(1, r_len + 1):
        for j in range(1, h_len + 1):
            if ref_tokens[i - 1] == hyp_tokens[j - 1]:
                cost, s, d, ins = dp[i - 1][j - 1]
                dp[i][j] = (cost, s, d, ins)
            else:
                # Substitution
                sub_cost, sub_s, sub_d, sub_ins = dp[i - 1][j - 1]
                opt_sub = (sub_cost + 1, sub_s + 1, sub_d, sub_ins)

                # Deletion (token in ref missing in hyp)
                del_cost, del_s, del_d, del_ins = dp[i - 1][j]
                opt_del = (del_cost + 1, del_s, del_d + 1, del_ins)

                # Insertion (extra token in hyp)
                ins_cost, ins_s, ins_d, ins_ins = dp[i][j - 1]
                opt_ins = (ins_cost + 1, ins_s, ins_d, ins_ins + 1)

                dp[i][j] = min(opt_sub, opt_del, opt_ins, key=lambda x: x[0])

    _, subs, dels, insertions = dp[r_len][h_len]
    hits = r_len - subs - dels
    return subs, dels, insertions, hits


def compute_wer(
    reference: str,
    hypothesis: str,
    normalize: bool = True,
) -> WERResult:
    """Compute Word Error Rate (WER) and Character Error Rate (CER).

    Args:
        reference: Reference ground-truth transcript.
        hypothesis: Predicted hypothesis transcript from ASR engine.
        normalize: Whether to strip punctuation and normalize case.

    Returns:
        WERResult breakdown.
    """
    ref_norm = _normalize_text(reference) if normalize else reference.strip()
    hyp_norm = _normalize_text(hypothesis) if normalize else hypothesis.strip()

    ref_words = ref_norm.split() if ref_norm else []
    hyp_words = hyp_norm.split() if hyp_norm else []

    if not ref_words:
        # Edge case: empty reference
        ins = len(hyp_words)
        wer = 1.0 if ins > 0 else 0.0
        return WERResult(
            wer=wer,
            cer=1.0 if hyp_norm else 0.0,
            substitutions=0,
            deletions=0,
            insertions=ins,
            hits=0,
            reference_words=0,
            hypothesis_words=ins,
        )

    subs, dels, insertions, hits = _edit_distance_tokens(ref_words, hyp_words)
    total_errors = subs + dels + insertions
    wer = round(total_errors / len(ref_words), 4)

    # Compute CER (character-level edit distance)
    ref_chars = list(ref_norm)
    hyp_chars = list(hyp_norm)
    c_subs, c_dels, c_ins, _ = _edit_distance_tokens(ref_chars, hyp_chars)
    cer = round((c_subs + c_dels + c_ins) / len(ref_chars), 4) if ref_chars else 0.0

    return WERResult(
        wer=wer,
        cer=cer,
        substitutions=subs,
        deletions=dels,
        insertions=insertions,
        hits=hits,
        reference_words=len(ref_words),
        hypothesis_words=len(hyp_words),
    )
