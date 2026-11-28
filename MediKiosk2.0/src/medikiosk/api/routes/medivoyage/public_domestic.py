"""Public domestic India medical hubs, corridors, and inbound/outbound care routes."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import structlog
from fastapi import APIRouter, HTTPException, Query, status

from medikiosk.domain.contracts.medivoyage.domestic_hub import (
    DomesticHub,
    TravelCorridor,
)
from medikiosk.domain.contracts.medivoyage.inbound_care import (
    InboundPackage,
    VisaType,
)
from medikiosk.domain.contracts.medivoyage.outbound_care import (
    CostRange,
    OutboundTherapy,
)

log = structlog.get_logger(__name__)

router = APIRouter(prefix="/public/domestic", tags=["public_domestic"])


def _load_domestic_data() -> dict[str, Any]:
    """Load domestic hubs and corridors from data fixture."""
    fixture_path = Path("data/demo/domestic_hubs.json")
    if not fixture_path.exists():
        # Fallback to absolute or parent search
        fixture_path = Path(__file__).resolve().parents[4] / "data" / "demo" / "domestic_hubs.json"
    if not fixture_path.exists():
        return {"hubs": [], "corridors": []}
    with open(fixture_path, encoding="utf-8") as f:
        return json.load(f)  # type: ignore[no-any-return]


@router.get("/hubs", response_model=list[DomesticHub])
async def list_domestic_hubs(
    state: str | None = Query(None, description="Filter by IndianState code (e.g. TS, TN, KA)"),
    specialty: str | None = Query(None, description="Filter by specialty keyword"),
) -> list[DomesticHub]:
    """List metropolitan medical hubs within India."""
    data = _load_domestic_data()
    hubs = [DomesticHub(**h) for h in data.get("hubs", [])]
    if state:
        hubs = [h for h in hubs if h.state.value.lower() == state.lower()]
    if specialty:
        spec_lower = specialty.lower()
        hubs = [h for h in hubs if any(spec_lower in s.lower() for s in h.popular_specialties)]
    log.info("domestic_hubs_listed", count=len(hubs))
    return hubs


@router.get("/hubs/{hub_id}", response_model=DomesticHub)
async def get_domestic_hub(hub_id: str) -> DomesticHub:
    """Get detailed metropolitan medical hub by ID or slug."""
    data = _load_domestic_data()
    for h in data.get("hubs", []):
        if h["hub_id"].lower() == hub_id.lower() or h.get("slug", "").lower() == hub_id.lower():
            return DomesticHub(**h)
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"Domestic hub '{hub_id}' not found.",
    )


@router.get("/corridors", response_model=list[TravelCorridor])
async def list_travel_corridors(
    source_state: str | None = Query(None, description="Patient home state (e.g. WB, AS, BR, OD)"),
    destination_hub: str | None = Query(
        None, description="Destination hub ID (e.g. hyderabad, vellore)"
    ),
) -> list[TravelCorridor]:
    """List inter-state patient transit corridors with language & PM-JAY guidance."""
    data = _load_domestic_data()
    corridors = [TravelCorridor(**c) for c in data.get("corridors", [])]
    if source_state:
        corridors = [c for c in corridors if c.source_state.value.lower() == source_state.lower()]
    if destination_hub:
        corridors = [
            c for c in corridors if c.destination_hub_id.lower() == destination_hub.lower()
        ]
    log.info("travel_corridors_listed", count=len(corridors))
    return corridors


@router.get("/corridors/{corridor_id}", response_model=TravelCorridor)
async def get_travel_corridor(corridor_id: str) -> TravelCorridor:
    """Get corridor transit logistics and lodging guidance."""
    data = _load_domestic_data()
    for c in data.get("corridors", []):
        if c["corridor_id"].lower() == corridor_id.lower():
            return TravelCorridor(**c)
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"Corridor '{corridor_id}' not found.",
    )


# ── Inbound International Care Routes ─────────────────────────────────────────

inbound_router = APIRouter(prefix="/public/inbound", tags=["public_inbound"])


@inbound_router.get("/packages", response_model=list[InboundPackage])
async def list_inbound_packages(
    procedure: str | None = Query(None, description="Filter by procedure name"),
) -> list[InboundPackage]:
    """List all-inclusive international patient packages at JCI/NABH accredited hospitals."""
    # Curated accredited packages at premier Indian centers
    packages = [
        InboundPackage(
            package_id="inbound-cardiac-bypass-apollo",
            provider_id="91ea4398-0a45-5c49-9106-fc2f82fe54b9",  # type: ignore[arg-type]
            provider_name="Apollo Hospitals, Greams Road",
            city="Chennai",
            treatment_category="Cardiac Surgery",
            procedure_name="Coronary Artery Bypass Graft (CABG) All-Inclusive",
            includes_airport_pickup=True,
            includes_accommodation=True,
            includes_interpreter=True,
            includes_visa_assistance=True,
            includes_post_discharge_teleconsult=True,
            cost_inr=320000.0,
            cost_usd=3850.0,
            duration_days=8,
            accreditation_required=["jci", "nabh"],
            savings_vs_us_percent=82,
        ),
        InboundPackage(
            package_id="inbound-liver-transplant-aig",
            provider_id="a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",  # type: ignore[arg-type]
            provider_name="AIG Hospitals (Asian Institute of Gastroenterology)",
            city="Hyderabad",
            treatment_category="Organ Transplant",
            procedure_name="Living Donor Liver Transplant Comprehensive Package",
            includes_airport_pickup=True,
            includes_accommodation=True,
            includes_interpreter=True,
            includes_visa_assistance=True,
            includes_post_discharge_teleconsult=True,
            cost_inr=2100000.0,
            cost_usd=25200.0,
            duration_days=21,
            accreditation_required=["jci", "nabh"],
            savings_vs_us_percent=78,
        ),
        InboundPackage(
            package_id="inbound-knee-replacement-narayana",
            provider_id="91ea4398-0a45-5c49-9106-fc2f82fe54b9",  # type: ignore[arg-type]
            provider_name="Narayana Health City",
            city="Bengaluru",
            treatment_category="Orthopedics",
            procedure_name="Bilateral Total Knee Replacement (Robotic Assisted)",
            includes_airport_pickup=True,
            includes_accommodation=True,
            includes_interpreter=True,
            includes_visa_assistance=True,
            includes_post_discharge_teleconsult=True,
            cost_inr=450000.0,
            cost_usd=5400.0,
            duration_days=7,
            accreditation_required=["nabh", "jci"],
            savings_vs_us_percent=75,
        ),
    ]
    if procedure:
        p_lower = procedure.lower()
        packages = [
            p
            for p in packages
            if p_lower in p.procedure_name.lower() or p_lower in p.treatment_category.lower()
        ]
    return packages


@inbound_router.get("/visa-guide/{nationality}")
async def get_visa_guide(nationality: str) -> dict[str, Any]:
    """Provide structured Indian Medical Visa / e-Medical Visa requirements."""
    nat = nationality.upper()
    return {
        "nationality": nat,
        "recommended_visa": VisaType.E_MEDICAL_VISA.value,
        "processing_time_days": 3,
        "validity": "60 days, triple entry",
        "attendants_allowed": 2,
        "required_documents": [
            "Valid passport with at least 6 months validity and 2 blank pages",
            "Letter from accredited Indian hospital confirming consultation/treatment",
            "Recent medical records and doctor's referral letter from home country",
            "Return flight itinerary confirmation",
        ],
        "concierge_support": (
            "MediVoyage provides official hospital invitation visa support letters within 24 hours."
        ),
    }


# ── Outbound Advanced Care Routes ─────────────────────────────────────────────

outbound_router = APIRouter(prefix="/public/outbound", tags=["public_outbound"])


@outbound_router.get("/therapies", response_model=list[OutboundTherapy])
async def list_outbound_therapies() -> list[OutboundTherapy]:
    """List advanced therapies and clinical trials available abroad."""
    return [
        OutboundTherapy(
            therapy_id="proton-beam-pediatric",
            therapy_name="Advanced Pencil-Beam Scanning Proton Therapy",
            category="proton_therapy",
            destination_countries=["US", "DE", "SG", "JP"],
            estimated_cost_range_usd=CostRange(min_usd=65000.0, max_usd=120000.0),
            not_available_in_india=False,
            typical_wait_weeks=2,
            visa_requirement="Medical Treatment Category Visa",
            description=(
                "Ultra-precise sub-millimeter proton radiation sparing healthy developing "
                "pediatric tissue in central nervous system malignancies."
            ),
            leading_centers=[
                "MD Anderson Cancer Center (USA)",
                "Heidelberg Ion-Beam Therapy Center (Germany)",
                "National Cancer Centre Singapore (Singapore)",
            ],
        ),
        OutboundTherapy(
            therapy_id="car-t-novel-trials",
            therapy_name="Next-Gen Dual-Targeted CAR-T Cell Clinical Trials",
            category="car_t_cell",
            destination_countries=["US", "DE", "IL"],
            estimated_cost_range_usd=CostRange(min_usd=150000.0, max_usd=350000.0),
            not_available_in_india=True,
            typical_wait_weeks=4,
            visa_requirement="Special Clinical Trial Entry Visa",
            description=(
                "Investigational dual-antigen engineered autologous T-cells for refractory "
                "multiple myeloma and aggressive non-Hodgkin lymphomas."
            ),
            leading_centers=[
                "Memorial Sloan Kettering (USA)",
                "Charité - Universitätsmedizin Berlin (Germany)",
                "Sheba Medical Center (Israel)",
            ],
        ),
    ]
