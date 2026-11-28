"""Unified search domain contracts for MediVoyage catalogue discovery."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field

from medikiosk.domain.contracts.medivoyage.destination import Destination
from medikiosk.domain.contracts.medivoyage.provider import ProviderProfile
from medikiosk.domain.contracts.medivoyage.treatment_catalogue import Treatment


class UnifiedSearchResults(BaseModel):
    """Aggregated search matches across medical treatments, providers, and destinations."""

    model_config = ConfigDict(frozen=True)

    query: str
    treatments: list[Treatment] = Field(default_factory=list)
    providers: list[ProviderProfile] = Field(default_factory=list)
    destinations: list[Destination] = Field(default_factory=list)
    total_results: int = 0
