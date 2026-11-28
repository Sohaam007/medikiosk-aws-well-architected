"""Unit tests for MediVoyage multi-role authentication and RBAC guards.

Verifies:
1. Multi-role token issuance and decoding (patient, provider_admin, provider_doctor,
   medivoyage_coordinator, clinician, kiosk).
2. FastAPI dependency guards (require_patient, require_provider, require_coordinator).
3. Patient auth endpoints: register, login, profile, logout.
4. Provider auth endpoints: register, login, profile, logout.
5. Role isolation: patient cannot access provider routes, and vice versa.
"""

from __future__ import annotations

import time

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from medikiosk.adapters.config import get_settings
from medikiosk.api.app import create_app
from medikiosk.api.dependencies.auth import (
    ALLOWED_ROLES,
    create_jwt_token,
    require_coordinator,
    require_kiosk_or_clinician,
    require_patient,
    require_provider,
    verify_jwt,
)


@pytest.fixture(scope="module")
def client() -> TestClient:
    """Create a FastAPI test client instance."""
    app = create_app()
    with TestClient(app) as test_client:
        yield test_client


# ── Token Issuance & Verification Unit Tests ──────────────────────────────────


@pytest.mark.parametrize(
    "role",
    [
        "patient",
        "provider_admin",
        "provider_doctor",
        "provider_coordinator",
        "medivoyage_coordinator",
        "medivoyage_admin",
        "clinician",
        "kiosk",
    ],
)
def test_multi_role_token_issuance_and_verification(role: str) -> None:
    """verify_jwt successfully validates and decodes all new multi-role tokens."""
    assert role in ALLOWED_ROLES

    secret = get_settings().effective_jwt_secret
    token = create_jwt_token(
        sub="test-user-id",
        role=role,
        secret=secret,
        ttl_seconds=1800,
        extra_claims={"tenant": "global-care"},
    )

    claims = verify_jwt(token, required_roles=ALLOWED_ROLES)
    assert claims["sub"] == "test-user-id"
    assert claims["role"] == role
    assert claims["tenant"] == "global-care"
    assert int(str(claims["exp"])) > int(time.time())


@pytest.mark.asyncio
async def test_require_patient_dependency_guard() -> None:
    """require_patient permits patient role and rejects other roles with 403."""
    patient_user = {"sub": "pat-1", "role": "patient"}
    doctor_user = {"sub": "doc-1", "role": "provider_doctor"}

    # Allowed
    result = await require_patient(patient_user)
    assert result["sub"] == "pat-1"

    # Forbidden
    with pytest.raises(HTTPException) as exc_info:
        await require_patient(doctor_user)
    assert exc_info.value.status_code == 403
    assert "Patient role required" in str(exc_info.value.detail)


@pytest.mark.asyncio
async def test_require_provider_dependency_guard() -> None:
    """require_provider permits provider roles and rejects patient role."""
    for role in ("provider_admin", "provider_doctor", "provider_coordinator"):
        provider_user = {"sub": "prov-1", "role": role}
        result = await require_provider(provider_user)
        assert result["role"] == role

    patient_user = {"sub": "pat-1", "role": "patient"}
    with pytest.raises(HTTPException) as exc_info:
        await require_provider(patient_user)
    assert exc_info.value.status_code == 403
    assert "Provider role required" in str(exc_info.value.detail)


@pytest.mark.asyncio
async def test_require_coordinator_dependency_guard() -> None:
    """require_coordinator permits coordinator roles and rejects provider role."""
    coord_user = {"sub": "coord-1", "role": "medivoyage_coordinator"}
    result = await require_coordinator(coord_user)
    assert result["role"] == "medivoyage_coordinator"

    doctor_user = {"sub": "doc-1", "role": "provider_doctor"}
    with pytest.raises(HTTPException) as exc_info:
        await require_coordinator(doctor_user)
    assert exc_info.value.status_code == 403


@pytest.mark.asyncio
async def test_require_kiosk_or_clinician_dependency_guard() -> None:
    """require_kiosk_or_clinician allows kiosk/clinicians and strictly denies patients/providers."""
    allowed_roles = (
        "Attending_Physician",
        "Triage_Nurse",
        "clinician",
        "Kiosk_Device",
        "kiosk",
    )
    for allowed_role in allowed_roles:
        user = {"sub": "staff-1", "role": allowed_role}
        res = await require_kiosk_or_clinician(user)
        assert res["role"] == allowed_role

    for forbidden_role in ("patient", "provider_coordinator", "medivoyage_coordinator"):
        user = {"sub": "user-2", "role": forbidden_role}
        with pytest.raises(HTTPException) as exc_info:
            await require_kiosk_or_clinician(user)
        assert exc_info.value.status_code == 403


# ── Patient Auth API Tests ────────────────────────────────────────────────────


def test_patient_register_and_profile_flow(client: TestClient) -> None:
    """Register patient, verify token issuance, and inspect profile."""
    reg_payload = {
        "email": "riya.kapoor@example.com",
        "password": "SecurePassword123!",
        "full_name": "Riya Kapoor",
        "phone": "+91-9876543210",
        "preferred_language": "hi",
    }
    reg_res = client.post("/api/patient/register", json=reg_payload)
    assert reg_res.status_code == 200
    reg_data = reg_res.json()
    assert "access_token" in reg_data
    assert reg_data["role"] == "patient"
    assert reg_data["email"] == "riya.kapoor@example.com"
    token = reg_data["access_token"]

    # Access /api/patient/me with token
    me_res = client.get("/api/patient/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 200
    me_data = me_res.json()
    assert me_data["email"] == "riya.kapoor@example.com"
    assert me_data["role"] == "patient"

    # Also test /api/patient/profile alias
    profile_res = client.get("/api/patient/profile", headers={"Authorization": f"Bearer {token}"})
    assert profile_res.status_code == 200
    assert profile_res.json()["patient_id"] == me_data["patient_id"]


def test_patient_login_success_and_failure(client: TestClient) -> None:
    """Patient login issues token on valid credentials and 401 on bad credentials."""
    login_payload = {
        "email": "riya.kapoor@example.com",
        "password": "CorrectPassword123",
    }
    res = client.post("/api/patient/login", json=login_payload)
    assert res.status_code == 200
    assert res.json()["role"] == "patient"

    # Invalid password test vector
    bad_res = client.post(
        "/api/patient/login",
        json={"email": "riya.kapoor@example.com", "password": "wrongpassword"},
    )
    assert bad_res.status_code == 401
    assert "Invalid email or password" in bad_res.json()["detail"]


def test_patient_profile_unauthorized_without_token(client: TestClient) -> None:
    """GET /api/patient/me requires Authorization Bearer token."""
    res = client.get("/api/patient/me")
    assert res.status_code == 401


def test_patient_logout(client: TestClient) -> None:
    """POST /api/patient/logout returns 200 acknowledgment."""
    res = client.post("/api/patient/logout")
    assert res.status_code == 200
    assert res.json()["status"] == "logged_out"


# ── Provider Auth API Tests ───────────────────────────────────────────────────


def test_provider_register_and_profile_flow(client: TestClient) -> None:
    """Register provider doctor and access provider profile endpoint."""
    reg_payload = {
        "email": "dr.sharma@apollo.delhi.com",
        "password": "HospitalSecure2026!",
        "full_name": "Dr. Devendra Sharma",
        "organization_name": "Apollo Hospitals Delhi",
        "role": "provider_doctor",
        "specialty": "Cardiothoracic Surgery",
    }
    reg_res = client.post("/api/provider/register", json=reg_payload)
    assert reg_res.status_code == 200
    reg_data = reg_res.json()
    assert reg_data["role"] == "provider_doctor"
    assert reg_data["organization_name"] == "Apollo Hospitals Delhi"
    token = reg_data["access_token"]

    # Access /api/provider/me
    me_res = client.get("/api/provider/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 200
    me_data = me_res.json()
    assert me_data["role"] == "provider_doctor"
    assert me_data["organization_name"] == "Apollo Hospitals Delhi"


def test_provider_register_invalid_role_rejected(client: TestClient) -> None:
    """Registering with non-provider role returns 400 Bad Request."""
    payload = {
        "email": "intruder@bad.com",
        "password": "Password123!",
        "full_name": "Intruder User",
        "organization_name": "Unknown",
        "role": "patient",  # not in PROVIDER_ROLES
    }
    res = client.post("/api/provider/register", json=payload)
    assert res.status_code == 400
    assert "Invalid provider role" in res.json()["detail"]


def test_provider_login_and_logout(client: TestClient) -> None:
    """Provider login succeeds with valid role and fails on bad password."""
    login_payload = {
        "email": "admin@bumrungrad.th",
        "password": "ValidPassword123",
        "role": "provider_admin",
    }
    res = client.post("/api/provider/login", json=login_payload)
    assert res.status_code == 200
    assert res.json()["role"] == "provider_admin"

    # Bad password
    bad_res = client.post(
        "/api/provider/login",
        json={
            "email": "admin@bumrungrad.th",
            "password": "wrongpassword",
            "role": "provider_admin",
        },
    )
    assert bad_res.status_code == 401

    # Logout
    logout_res = client.post("/api/provider/logout")
    assert logout_res.status_code == 200
    assert logout_res.json()["status"] == "logged_out"


# ── Role Cross-Boundary Isolation Tests ───────────────────────────────────────


def test_patient_token_rejected_on_provider_route(client: TestClient) -> None:
    """A patient Bearer token cannot access provider routes (returns 403)."""
    # Obtain patient token
    reg_res = client.post(
        "/api/patient/register",
        json={
            "email": "cross.check.patient@example.com",
            "password": "Password123!",
            "full_name": "Cross Check Patient",
        },
    )
    patient_token = reg_res.json()["access_token"]

    # Attempt to access provider endpoint
    res = client.get(
        "/api/provider/me",
        headers={"Authorization": f"Bearer {patient_token}"},
    )
    assert res.status_code == 403
    assert "Provider role required" in res.json()["detail"]


def test_provider_token_rejected_on_patient_route(client: TestClient) -> None:
    """A provider Bearer token cannot access patient routes (returns 403)."""
    # Obtain provider token
    reg_res = client.post(
        "/api/provider/register",
        json={
            "email": "cross.check.doc@hospital.com",
            "password": "Password123!",
            "full_name": "Dr. Cross Check",
            "organization_name": "Test Hospital",
            "role": "provider_doctor",
        },
    )
    provider_token = reg_res.json()["access_token"]

    # Attempt to access patient endpoint
    res = client.get(
        "/api/patient/me",
        headers={"Authorization": f"Bearer {provider_token}"},
    )
    assert res.status_code == 403
    assert "Patient role required" in res.json()["detail"]
