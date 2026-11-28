"""Catalogue and destination domain contracts for MediVoyage.

Re-exports for backwards compatibility.
"""

from __future__ import annotations

from medikiosk.domain.contracts.medivoyage.destination import Destination
from medikiosk.domain.contracts.medivoyage.treatment_catalogue import (
    CostRange,
    Treatment,
    TreatmentCategory,
)

__all__ = [
    "CostRange",
    "Destination",
    "Treatment",
    "TreatmentCategory",
]
