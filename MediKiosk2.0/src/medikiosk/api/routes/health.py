"""Health check route.

Provides a lightweight liveness/readiness probe that verifies database
connectivity and returns the running version.

Route:
    GET /api/health
"""

from __future__ import annotations

from typing import Annotated

import structlog
from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncEngine

from medikiosk.api.dependencies.container import get_engine_dep

log = structlog.get_logger(__name__)

router = APIRouter(tags=["health"])


@router.get("/api/health")
async def health_check(
    engine: Annotated[AsyncEngine, Depends(get_engine_dep)],
) -> JSONResponse:
    """Check system health including database connectivity.

    Performs a lightweight ``SELECT 1`` probe against the configured
    database engine. Returns HTTP 200 when healthy and HTTP 503 with
    ``"status": "degraded"`` when the database probe fails.

    Args:
        engine: Async SQLAlchemy engine (injected).

    Returns:
        JSONResponse: Health payload with keys ``status``, ``version``,
                      ``database``.
    """
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
    except Exception:
        log.warning("health_check_db_failed")
        return JSONResponse(
            status_code=503,
            content={"status": "degraded", "version": "0.2.0", "database": "error"},
        )

    return JSONResponse(
        status_code=200,
        content={"status": "ok", "version": "0.2.0", "database": "ok"},
    )
