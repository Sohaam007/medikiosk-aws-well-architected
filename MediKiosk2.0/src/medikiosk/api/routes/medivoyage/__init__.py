"""MediVoyage API route modules package."""

from fastapi import APIRouter

from medikiosk.api.routes.medivoyage.public_domestic import (
    inbound_router,
    outbound_router,
)
from medikiosk.api.routes.medivoyage.public_domestic import (
    router as domestic_router,
)

medivoyage_router = APIRouter(prefix="/api/v1/medivoyage")

# Mount Domestic Hubs, Corridors, Inbound and Outbound Routers
medivoyage_router.include_router(domestic_router)
medivoyage_router.include_router(inbound_router)
medivoyage_router.include_router(outbound_router)

__all__ = [
    "domestic_router",
    "inbound_router",
    "medivoyage_router",
    "outbound_router",
]
