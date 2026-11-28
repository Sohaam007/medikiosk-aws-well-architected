"""Multi-disease screening adapters and model registry."""

from __future__ import annotations

from medikiosk.adapters.screening.cardiovision_adapter import CardioVisionScreeningAdapter
from medikiosk.adapters.screening.cognitive_adapter import CognitiveScreeningAdapter
from medikiosk.adapters.screening.metabolic_adapter import MetabolicScreeningAdapter
from medikiosk.adapters.screening.registry import (
    InMemoryDiseaseModelRegistry,
    create_default_registry,
)
from medikiosk.adapters.screening.respiratory_adapter import RespiratoryScreeningAdapter

__all__ = [
    "CardioVisionScreeningAdapter",
    "CognitiveScreeningAdapter",
    "InMemoryDiseaseModelRegistry",
    "MetabolicScreeningAdapter",
    "RespiratoryScreeningAdapter",
    "create_default_registry",
]
