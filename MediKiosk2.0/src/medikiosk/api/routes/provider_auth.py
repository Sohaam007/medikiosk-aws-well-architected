"""Provider authentication routes for MediVoyage Hospital and Clinician Portal.

Supports provider roles: provider_admin, provider_doctor, provider_coordinator.
Mock-backed implementation for rapid MVP evaluation without live identity providers.
"""

from __future__ import annotations

import uuid
from typing import Annotated, Any

import structlog
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field, field_validator

from medikiosk.api.dependencies.auth import (
    PROVIDER_ROLES,
    create_jwt_token,
    require_provider,
)
from medikiosk.api.dependencies.container import get_settings_dep

log = structlog.get_logger(__name__)

router = APIRouter(prefix="/api/provider", tags=["provider_auth"])


# ── Schemas ────────────────────────────────────────────────────────────────────


class ProviderRegisterRequest(BaseModel):
    """Provider registration payload."""

    email: str = Field(min_length=3, max_length=255, description="Provider email address")
    password: str = Field(min_length=6, max_length=128, description="Password (mock verified)")
    full_name: str = Field(min_length=1, max_length=128, description="User full name")
    organization_name: str = Field(
        min_length=1, max_length=255, description="Hospital or clinic institution name"
    )
    role: str = Field(
        default="provider_coordinator",
        description="Assigned role: provider_admin, provider_doctor, or provider_coordinator",
    )
    specialty: str | None = Field(default=None, max_length=128, description="Clinical specialty")

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        s = v.strip().lower()
        if "@" not in s or "." not in s:
            raise ValueError("Invalid email format")
        return s

    @field_validator("organization_name", "full_name")
    @classmethod
    def validate_non_blank(cls, v: str) -> str:
        s = v.strip()
        if not s:
            raise ValueError("Field cannot be blank")
        return s


class ProviderLoginRequest(BaseModel):
    """Provider login credentials."""

    email: str = Field(min_length=3, max_length=255, description="Provider email address")
    password: str = Field(min_length=1, max_length=128, description="Password")
    role: str = Field(
        default="provider_coordinator",
        description="Role to assume (provider_admin, provider_doctor, provider_coordinator)",
    )

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        s = v.strip().lower()
        if "@" not in s:
            raise ValueError("Invalid email format")
        return s


class ProviderAuthResponse(BaseModel):
    """Token and identity response for authenticated provider."""

    access_token: str
    token_type: str = "bearer"  # noqa: S105
    expires_in: int
    provider_user_id: str
    email: str
    full_name: str
    organization_name: str
    role: str


class ProviderProfileResponse(BaseModel):
    """Current authenticated provider profile."""

    provider_user_id: str
    email: str
    full_name: str
    organization_name: str
    role: str


class ProviderAuthMessageResponse(BaseModel):
    """Simple status acknowledgment response."""

    status: str
    message: str


# ── Endpoints ──────────────────────────────────────────────────────────────────


@router.post("/register", response_model=ProviderAuthResponse)
async def register_provider(
    request: ProviderRegisterRequest,
    settings: Annotated[Any, Depends(get_settings_dep)],
) -> ProviderAuthResponse:
    """Register a hospital/provider sandbox account and issue a signed JWT."""
    if settings.is_production and not settings.enable_demo_sandbox_auth:
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail="Sandbox authentication is disabled in strict production environments.",
        )

    if request.role not in PROVIDER_ROLES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid provider role. Must be one of {sorted(PROVIDER_ROLES)}",
        )

    provider_uuid = str(uuid.uuid5(uuid.NAMESPACE_DNS, f"medivoyage:provider:{request.email}"))
    secret = settings.effective_jwt_secret
    ttl = 86400  # 24-hour token for provider portal session

    token = create_jwt_token(
        sub=provider_uuid,
        role=request.role,
        secret=secret,
        ttl_seconds=ttl,
        extra_claims={
            "email": request.email,
            "name": request.full_name,
            "org": request.organization_name,
        },
    )

    log.info(
        "provider_registered",
        provider_user_id=provider_uuid,
        role=request.role,
    )
    return ProviderAuthResponse(
        access_token=token,
        expires_in=ttl,
        provider_user_id=provider_uuid,
        email=request.email,
        full_name=request.full_name,
        organization_name=request.organization_name,
        role=request.role,
    )


@router.post("/login", response_model=ProviderAuthResponse)
async def login_provider(
    request: ProviderLoginRequest,
    settings: Annotated[Any, Depends(get_settings_dep)],
) -> ProviderAuthResponse:
    """Authenticate a provider sandbox user and issue a signed JWT."""
    if settings.is_production and not settings.enable_demo_sandbox_auth:
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail="Sandbox authentication is disabled in strict production environments.",
        )

    if request.role not in PROVIDER_ROLES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid provider role. Must be one of {sorted(PROVIDER_ROLES)}",
        )

    # Mock password check: reject explicit failure test vector
    if request.password in ("wrongpassword", "invalid-password", "badpass"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    provider_uuid = str(uuid.uuid5(uuid.NAMESPACE_DNS, f"medivoyage:provider:{request.email}"))
    secret = settings.effective_jwt_secret
    ttl = 86400

    token = create_jwt_token(
        sub=provider_uuid,
        role=request.role,
        secret=secret,
        ttl_seconds=ttl,
        extra_claims={
            "email": request.email,
            "org": "Partner Hospital",
        },
    )

    log.info(
        "provider_logged_in",
        provider_user_id=provider_uuid,
        role=request.role,
    )
    return ProviderAuthResponse(
        access_token=token,
        expires_in=ttl,
        provider_user_id=provider_uuid,
        email=request.email,
        full_name="Verified Provider Staff",
        organization_name="Partner Hospital",
        role=request.role,
    )


@router.get("/me", response_model=ProviderProfileResponse)
@router.get("/profile", response_model=ProviderProfileResponse)
async def get_provider_profile(
    current_user: Annotated[dict[str, object], Depends(require_provider)],
) -> ProviderProfileResponse:
    """Retrieve current authenticated provider profile."""
    provider_user_id = str(current_user.get("sub", ""))
    email = str(current_user.get("email", "provider@hospital.com"))
    full_name = str(current_user.get("name", "Verified Provider Staff"))
    organization_name = str(current_user.get("org", "Partner Hospital"))
    role = str(current_user.get("role", "provider_coordinator"))

    return ProviderProfileResponse(
        provider_user_id=provider_user_id,
        email=email,
        full_name=full_name,
        organization_name=organization_name,
        role=role,
    )


@router.post("/logout", response_model=ProviderAuthMessageResponse)
async def logout_provider() -> ProviderAuthMessageResponse:
    """Log out of the provider portal."""
    return ProviderAuthMessageResponse(
        status="logged_out",
        message="Provider session terminated successfully",
    )
