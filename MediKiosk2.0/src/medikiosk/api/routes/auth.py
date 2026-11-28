"""Authentication routes for MediKiosk.

Provides:
- ``POST /api/auth/token``: Privileged API-key gated token issuance.
- ``POST /api/auth/kiosk-session``: Public rate-limited (1800s) ``Kiosk_Device`` token.
- ``POST /api/auth/clinician-preview``: Optional sandbox clinician preview token.
"""

from __future__ import annotations

import hmac
from typing import Annotated, Any
from uuid import uuid4

import structlog
from fastapi import APIRouter, Body, Depends, Header, HTTPException, Request, status
from pydantic import BaseModel, Field, field_validator

from medikiosk.api.dependencies.auth import ALLOWED_ROLES, create_jwt_token
from medikiosk.api.dependencies.container import get_cache_dep, get_settings_dep
from medikiosk.ports.cache import CachePort

log = structlog.get_logger(__name__)

router = APIRouter(tags=["auth"])

_KIOSK_SESSION_TTL_SECONDS = 1800
_CLINICIAN_PREVIEW_TTL_SECONDS = 900
_SESSION_RATE_LIMIT_MAX = 30
_SESSION_RATE_LIMIT_WINDOW_SECONDS = 60


class TokenRequest(BaseModel):
    client_id: str = Field(min_length=1, description="Client identifier")
    role: str = Field(default="Kiosk_Device", description="Role to assume")

    @field_validator("client_id")
    @classmethod
    def validate_client_id(cls, v: str) -> str:
        s = v.strip()
        if not s:
            raise ValueError("client_id cannot be blank or whitespace only")
        return s


class KioskSessionRequest(BaseModel):
    """Request payload to bootstrap an unprivileged kiosk browser session."""

    client_id: str = Field(default="kiosk-browser", min_length=1, max_length=64)

    @field_validator("client_id")
    @classmethod
    def validate_client_id(cls, v: str) -> str:
        s = v.strip()
        return s or "kiosk-browser"


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"  # noqa: S105
    expires_in: int
    role: str = "Kiosk_Device"


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("X-Forwarded-For", "").strip()
    if forwarded:
        return forwarded.split(",", 1)[0].strip() or "unknown"
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


async def _enforce_rate_limit(cache: CachePort, bucket: str) -> None:
    key = f"rl:{bucket}"
    raw = await cache.get(key)
    count = int(raw) if raw and raw.isdigit() else 0
    if count >= _SESSION_RATE_LIMIT_MAX:
        log.warning("auth_session_rate_limited", bucket=bucket)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded. Retry shortly.",
        )
    await cache.set(key, str(count + 1), ttl_seconds=_SESSION_RATE_LIMIT_WINDOW_SECONDS)


@router.post("/api/auth/token", response_model=TokenResponse)
async def generate_token(
    request: TokenRequest,
    settings: Annotated[Any, Depends(get_settings_dep)],
    x_api_key: Annotated[str | None, Header(alias="X-API-Key")] = None,
) -> TokenResponse:
    """Issue a signed HS256 JWT token (requires X-API-Key in production)."""
    if settings.is_production:
        expected_key = settings.api_key.get_secret_value()
        if not x_api_key or not expected_key or not hmac.compare_digest(x_api_key, expected_key):
            log.warning("token_issue_unauthorized", reason="invalid_or_missing_api_key")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Valid X-API-Key header required in production",
            )

    if request.role not in ALLOWED_ROLES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid role. Must be one of {list(ALLOWED_ROLES)}",
        )

    secret = settings.effective_jwt_secret
    ttl = 3600
    token = create_jwt_token(
        sub=request.client_id,
        role=request.role,
        secret=secret,
        ttl_seconds=ttl,
    )

    log.info("token_issued", client_id=request.client_id, role=request.role)
    return TokenResponse(
        access_token=token,
        expires_in=ttl,
        role=request.role,
    )


@router.post("/api/auth/kiosk-session", response_model=TokenResponse)
async def issue_kiosk_session_token(
    http_request: Request,
    settings: Annotated[Any, Depends(get_settings_dep)],
    cache: Annotated[CachePort, Depends(get_cache_dep)],
    body: Annotated[KioskSessionRequest | None, Body()] = None,
) -> TokenResponse:
    """Issue a rate-limited short-lived JWT strictly scoped to Kiosk_Device."""
    client_ip = _client_ip(http_request)
    await _enforce_rate_limit(cache, f"kiosk_session:{client_ip}")

    client_id = body.client_id if body is not None else "kiosk-browser"
    scoped_sub = f"kiosk:{client_id}:{uuid4().hex[:8]}"
    token = create_jwt_token(
        sub=scoped_sub,
        role="Kiosk_Device",
        secret=settings.effective_jwt_secret,
        ttl_seconds=_KIOSK_SESSION_TTL_SECONDS,
        extra_claims={"scope": "kiosk"},
    )
    log.info("kiosk_session_token_issued", client_id=client_id)
    return TokenResponse(
        access_token=token,
        expires_in=_KIOSK_SESSION_TTL_SECONDS,
        role="Kiosk_Device",
    )


@router.post("/api/auth/clinician-preview", response_model=TokenResponse)
async def issue_clinician_preview_token(
    http_request: Request,
    settings: Annotated[Any, Depends(get_settings_dep)],
    cache: Annotated[CachePort, Depends(get_cache_dep)],
    body: Annotated[KioskSessionRequest | None, Body()] = None,
) -> TokenResponse:
    """Issue a rate-limited short-lived demo clinician preview JWT when enabled."""
    if settings.is_production and not settings.enable_demo_sandbox_auth:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Clinician preview session issuance is disabled.",
        )
    client_ip = _client_ip(http_request)
    await _enforce_rate_limit(cache, f"clinician_preview:{client_ip}")

    client_id = body.client_id if body is not None else "clinician-preview"
    scoped_sub = f"preview:{client_id}:{uuid4().hex[:8]}"
    token = create_jwt_token(
        sub=scoped_sub,
        role="clinician",
        secret=settings.effective_jwt_secret,
        ttl_seconds=_CLINICIAN_PREVIEW_TTL_SECONDS,
        extra_claims={"scope": "clinician:preview", "demo_preview": True},
    )
    log.info("clinician_preview_token_issued", client_id=client_id)
    return TokenResponse(
        access_token=token,
        expires_in=_CLINICIAN_PREVIEW_TTL_SECONDS,
        role="clinician",
    )
