"""Domain contracts for MediVoyage outbound advanced specialized therapies abroad."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field


class CostRange(BaseModel):
    """Estimated cost interval."""

    model_config = ConfigDict(frozen=True)

    min_usd: float
    max_usd: float
    currency: str = "USD"


class OutboundTherapy(BaseModel):
    """Specialized cutting-edge therapy abroad not widely accessible domestically."""

    model_config = ConfigDict(frozen=True)

    therapy_id: str
    therapy_name: str
    category: str  # "proton_therapy", "car_t_cell", "robotic_surgery", "rare_disease"
    destination_countries: list[str] = Field(default_factory=list)  # ["US", "DE", "JP", "SG"]
    estimated_cost_range_usd: CostRange
    not_available_in_india: bool = True
    typical_wait_weeks: int = 4
    visa_requirement: str = "Medical Treatment Visa"
    description: str = ""
    leading_centers: list[str] = Field(default_factory=list)
