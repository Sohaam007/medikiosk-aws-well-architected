"""Treatment catalogue domain contracts for MediVoyage."""

from __future__ import annotations

from enum import Enum

from pydantic import BaseModel, ConfigDict, Field


class TreatmentCategory(str, Enum):
    """Broad clinical specialty categories."""

    CARDIAC = "cardiac"
    ORTHOPEDIC = "orthopedic"
    ONCOLOGY = "oncology"
    NEURO = "neuro"
    NEUROLOGY = "neurology"
    DENTAL = "dental"
    AYUSH = "ayush"
    FERTILITY = "fertility"
    COSMETIC = "cosmetic"
    TRANSPLANT = "transplant"
    OPHTHALMOLOGY = "ophthalmology"
    BARIATRIC = "bariatric"
    GENERAL_SURGERY = "general_surgery"


class CostRange(BaseModel):
    """Estimated cost range for a clinical treatment."""

    model_config = ConfigDict(frozen=True)

    min_usd: float
    max_usd: float
    currency: str = "USD"


class Treatment(BaseModel):
    """Medical treatment procedure with cost benchmarks and recovery metrics."""

    model_config = ConfigDict(frozen=True)

    treatment_id: str
    slug: str
    title: str
    category: TreatmentCategory
    description: str
    typical_duration_days: int
    cost_range_usd_min: float
    cost_range_usd_max: float
    popular_destinations: list[str] = Field(default_factory=list)
    recovery_time_weeks: int = 2
    success_rate_percentage: float = 95.0
    cost_range: CostRange | None = None
    is_published: bool = True

    @property
    def computed_cost_range(self) -> CostRange:
        """Return explicit cost range or derive from min/max usd."""
        if self.cost_range is not None:
            return self.cost_range
        return CostRange(min_usd=self.cost_range_usd_min, max_usd=self.cost_range_usd_max)
