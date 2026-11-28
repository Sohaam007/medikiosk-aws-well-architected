"""Domain contracts for MediVoyage domestic India medical hubs and corridors."""

from __future__ import annotations

from enum import Enum

from pydantic import BaseModel, ConfigDict, Field


class IndianState(str, Enum):
    """Indian states and union territories."""

    ANDAMAN_AND_NICOBAR = "AN"
    ANDHRA_PRADESH = "AP"
    ARUNACHAL_PRADESH = "AR"
    ASSAM = "AS"
    BIHAR = "BR"
    CHANDIGARH = "CH"
    CHHATTISGARH = "CG"
    DADRA_AND_NAGAR_HAVELI_AND_DAMAN_AND_DIU = "DN"
    DELHI = "DL"
    GOA = "GA"
    GUJARAT = "GJ"
    HARYANA = "HR"
    HIMACHAL_PRADESH = "HP"
    JAMMU_AND_KASHMIR = "JK"
    JHARKHAND = "JH"
    KARNATAKA = "KA"
    KERALA = "KL"
    LADAKH = "LA"
    LAKSHADWEEP = "LD"
    MADHYA_PRADESH = "MP"
    MAHARASHTRA = "MH"
    MANIPUR = "MN"
    MEGHALAYA = "ML"
    MIZORAM = "MZ"
    NAGALAND = "NL"
    ODISHA = "OD"
    PUDUCHERRY = "PY"
    PUNJAB = "PB"
    RAJASTHAN = "RJ"
    SIKKIM = "SK"
    TAMIL_NADU = "TN"
    TELANGANA = "TS"
    TRIPURA = "TR"
    UTTAR_PRADESH = "UP"
    UTTARAKHAND = "UK"
    WEST_BENGAL = "WB"


class DomesticHub(BaseModel):
    """Metropolitan medical hub within India."""

    model_config = ConfigDict(frozen=True)

    hub_id: str  # e.g. "hyderabad", "chennai"
    city: str
    state: IndianState
    slug: str
    regional_languages: list[str] = Field(default_factory=list)
    airport_code: str  # "HYD", "MAA", etc.
    popular_specialties: list[str] = Field(default_factory=list)
    average_cost_index: float = 1.0  # relative to national average
    pmjay_empanelled_count: int = 0
    description: str = ""
    geo_lat: float = 0.0
    geo_lng: float = 0.0
    top_hospitals: list[str] = Field(default_factory=list)
    image_ref: str | None = None
    is_active: bool = True


class TravelCorridor(BaseModel):
    """Common inter-state patient transit corridor."""

    model_config = ConfigDict(frozen=True)

    corridor_id: str  # e.g. "wb-to-ts-cardiac"
    source_state: IndianState
    source_label: str  # e.g. "West Bengal (Kolkata / Siliguri)"
    destination_hub_id: str  # references DomesticHub.hub_id
    destination_label: str  # e.g. "Hyderabad, Telangana"
    popular_treatments: list[str] = Field(default_factory=list)
    typical_travel_modes: list[str] = Field(default_factory=list)  # ["flight", "train"]
    estimated_travel_hours: float = 2.0
    language_barrier_level: str = "moderate"  # "low", "moderate", "significant"
    language_support_notes: str = ""
    pmjay_portability: bool = True
    cost_comparison_note: str = ""
    recommended_lodging_area: str = ""
    companion_support_available: bool = True
