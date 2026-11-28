"""Destination country domain contracts for MediVoyage."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field


class Destination(BaseModel):
    """International medical tourism destination country."""

    model_config = ConfigDict(frozen=True)

    country_code: str  # ISO 3166-1 alpha-2, e.g. "IN", "TH", "TR", "SG", "DE"
    country_name: str
    slug: str
    capital: str
    visa_requirements_summary: str
    currency: str
    average_cost_savings_vs_us: int  # percentage savings, e.g. 70
    popular_specialties: list[str] = Field(default_factory=list)
    jci_accredited_count: int
    description: str
    time_zone: str | None = None
    is_published: bool = True
