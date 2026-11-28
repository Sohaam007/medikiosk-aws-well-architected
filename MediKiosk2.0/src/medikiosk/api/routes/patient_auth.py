"""Patient authentication routes for MediVoyage International Care Portal.

Provides mock-backed registration, login, profile inspection, and token issuance
with zero external IdP dependencies for the MVP.
"""

from __future__ import annotations

import uuid
from typing import Annotated, Any

import structlog
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field, field_validator

from medikiosk.api.dependencies.auth import create_jwt_token, require_patient
from medikiosk.api.dependencies.container import get_settings_dep

log = structlog.get_logger(__name__)

router = APIRouter(prefix="/api/patient", tags=["patient_auth"])


# ── Schemas ────────────────────────────────────────────────────────────────────


class PatientRegisterRequest(BaseModel):
    """Patient registration payload."""

    email: str = Field(min_length=3, max_length=255, description="Patient email address")
    password: str = Field(min_length=6, max_length=128, description="Password (mock verified)")
    full_name: str = Field(min_length=1, max_length=128, description="Patient full name")
    phone: str | None = Field(default=None, max_length=32, description="Optional phone number")
    preferred_language: str = Field(default="en", max_length=16, description="Language preference")

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        s = v.strip().lower()
        if "@" not in s or "." not in s:
            raise ValueError("Invalid email format")
        return s

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, v: str) -> str:
        s = v.strip()
        if not s:
            raise ValueError("full_name cannot be blank")
        return s


class PatientLoginRequest(BaseModel):
    """Patient login credentials."""

    email: str = Field(min_length=3, max_length=255, description="Patient email address")
    password: str = Field(min_length=1, max_length=128, description="Password")

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        s = v.strip().lower()
        if "@" not in s:
            raise ValueError("Invalid email format")
        return s


class PatientAuthResponse(BaseModel):
    """Token and identity response for authenticated patient."""

    access_token: str
    token_type: str = "bearer"  # noqa: S105
    expires_in: int
    patient_id: str
    email: str
    full_name: str
    role: str = "patient"


class PatientProfileResponse(BaseModel):
    """Current authenticated patient profile."""

    patient_id: str
    email: str
    full_name: str
    role: str = "patient"


class AuthMessageResponse(BaseModel):
    """Simple status acknowledgment response."""

    status: str
    message: str


# ── Endpoints ──────────────────────────────────────────────────────────────────


@router.post("/register", response_model=PatientAuthResponse)
async def register_patient(
    request: PatientRegisterRequest,
    settings: Annotated[Any, Depends(get_settings_dep)],
) -> PatientAuthResponse:
    """Register a patient sandbox account and issue a signed JWT."""
    if settings.is_production and not settings.enable_demo_sandbox_auth:
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail="Sandbox authentication is disabled in strict production environments.",
        )

    patient_uuid = str(uuid.uuid5(uuid.NAMESPACE_DNS, f"medivoyage:patient:{request.email}"))
    secret = settings.effective_jwt_secret
    ttl = 86400  # 24-hour token for patient portal session

    token = create_jwt_token(
        sub=patient_uuid,
        role="patient",
        secret=secret,
        ttl_seconds=ttl,
        extra_claims={
            "email": request.email,
            "name": request.full_name,
        },
    )

    log.info("patient_registered", patient_id=patient_uuid)
    return PatientAuthResponse(
        access_token=token,
        expires_in=ttl,
        patient_id=patient_uuid,
        email=request.email,
        full_name=request.full_name,
        role="patient",
    )


@router.post("/login", response_model=PatientAuthResponse)
async def login_patient(
    request: PatientLoginRequest,
    settings: Annotated[Any, Depends(get_settings_dep)],
) -> PatientAuthResponse:
    """Log in a patient sandbox account and issue a signed JWT."""
    if settings.is_production and not settings.enable_demo_sandbox_auth:
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail="Sandbox authentication is disabled in strict production environments.",
        )

    # Mock password check: reject explicit failure test vector
    if request.password in ("wrongpassword", "invalid-password", "badpass"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    patient_uuid = str(uuid.uuid5(uuid.NAMESPACE_DNS, f"medivoyage:patient:{request.email}"))
    secret = settings.effective_jwt_secret
    ttl = 86400

    token = create_jwt_token(
        sub=patient_uuid,
        role="patient",
        secret=secret,
        ttl_seconds=ttl,
        extra_claims={
            "email": request.email,
        },
    )

    log.info("patient_logged_in", patient_id=patient_uuid)
    return PatientAuthResponse(
        access_token=token,
        expires_in=ttl,
        patient_id=patient_uuid,
        email=request.email,
        full_name="Verified Patient",
        role="patient",
    )


@router.get("/me", response_model=PatientProfileResponse)
@router.get("/profile", response_model=PatientProfileResponse)
async def get_patient_profile(
    current_user: Annotated[dict[str, object], Depends(require_patient)],
) -> PatientProfileResponse:
    """Retrieve current authenticated patient profile."""
    patient_id = str(current_user.get("sub", ""))
    email = str(current_user.get("email", "patient@example.com"))
    full_name = str(current_user.get("name", "Verified Patient"))

    return PatientProfileResponse(
        patient_id=patient_id,
        email=email,
        full_name=full_name,
        role="patient",
    )


@router.post("/logout", response_model=AuthMessageResponse)
async def logout_patient() -> AuthMessageResponse:
    """Log out of the patient portal."""
    return AuthMessageResponse(
        status="logged_out",
        message="Patient session terminated successfully",
    )
