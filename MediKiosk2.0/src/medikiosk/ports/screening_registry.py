"""Ports for multi-disease screening engines and slot registries."""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any, Protocol

from medikiosk.domain.contracts.multidisease import (
    DiseaseModality,
    DiseaseScreeningResult,
    ModelSlotInfo,
)


class DiseaseScreeningEnginePort(Protocol):
    """Stable boundary for an individual disease screening model engine."""

    def predict(self, features: Mapping[str, Any]) -> DiseaseScreeningResult:
        """Return a calibrated screening result for given patient features."""
        ...


class DiseaseRegistryPort(Protocol):
    """Registry maintaining active screening model slots and their engine instances."""

    def register(self, slot: ModelSlotInfo, engine: DiseaseScreeningEnginePort) -> None:
        """Register a screening engine against its slot specification."""
        ...

    def get_engine(self, modality: DiseaseModality) -> DiseaseScreeningEnginePort | None:
        """Retrieve the active screening engine for a modality."""
        ...

    def get_slot(self, modality: DiseaseModality) -> ModelSlotInfo | None:
        """Retrieve slot metadata for a modality."""
        ...

    def list_slots(self) -> list[ModelSlotInfo]:
        """List all registered screening model slots."""
        ...
