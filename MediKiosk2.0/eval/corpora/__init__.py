"""Synthetic evaluation corpora package (F-013)."""

from eval.corpora.synthetic_documents import generate_synthetic_documents
from eval.corpora.synthetic_patients import generate_synthetic_patients

__all__ = [
    "generate_synthetic_documents",
    "generate_synthetic_patients",
]
