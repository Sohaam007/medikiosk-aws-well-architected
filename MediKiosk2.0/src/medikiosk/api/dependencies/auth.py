"""RBAC authentication dependency for MediKiosk and MediVoyage FastAPI routes.

Supports roles:
- Legacy MediKiosk: Kiosk_Device, Triage_Nurse, Attending_Physician.
- MediVoyage: patient, provider_admin, provider_doctor, provider_coordinator,
  medivoyage_coordinator, medivoyage_admin, clinician, kiosk.

JWT secret is loaded from Settings (environment variable). NEVER hardcoded.
Uses PyJWT when available, with a stdlib HMAC HS256 fallback (base64url + hmac-sha256).
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import time
import urllib.request
from typing import Annotated
from uuid import uuid4

import structlog
from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import padding, rsa
from fastapi import Depends, Header, HTTPException, Query, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from medikiosk.adapters.config import Settings, get_settings
from medikiosk.api.dependencies.container import get_settings_dep

log = structlog.get_logger(__name__)

# ── Role Definitions ──────────────────────────────────────────────────────────

ALLOWED_ROLES: frozenset[str] = frozenset(
    {
        # Legacy MediKiosk roles (preserved for backward compatibility)
        "Kiosk_Device",
        "Triage_Nurse",
        "Attending_Physician",
        # MediVoyage multi-role claims
        "patient",
        "provider_admin",
        "provider_doctor",
        "provider_coordinator",
        "medivoyage_coordinator",
        "medivoyage_admin",
        "clinician",
        "kiosk",
    }
)

CLINICIAN_ROLES: frozenset[str] = frozenset(
    {
        "Triage_Nurse",
        "Attending_Physician",
        "clinician",
        "provider_doctor",
    }
)

PATIENT_ROLES: frozenset[str] = frozenset({"patient"})

PROVIDER_ROLES: frozenset[str] = frozenset(
    {
        "provider_admin",
        "provider_doctor",
        "provider_coordinator",
    }
)

COORDINATOR_ROLES: frozenset[str] = frozenset(
    {
        "medivoyage_coordinator",
        "medivoyage_admin",
    }
)

KIOSK_ROLES: frozenset[str] = frozenset(
    {
        "Kiosk_Device",
        "kiosk",
    }
)

KIOSK_OR_CLINICIAN_ROLES: frozenset[str] = KIOSK_ROLES | CLINICIAN_ROLES

security = HTTPBearer(auto_error=False)

# ── JWT library detection ──────────────────────────────────────────────────────

try:
    import jwt as _pyjwt  # type: ignore[import-not-found]

    _HAVE_PYJWT = True
    log.debug("auth_jwt_backend", backend="PyJWT")
except ModuleNotFoundError:
    _HAVE_PYJWT = False
    log.debug("auth_jwt_backend", backend="stdlib-hmac-hs256-fallback")


# ── Base64 URL Helpers ────────────────────────────────────────────────────────


def _b64url_decode(segment: str) -> bytes:
    """Decode a base64url segment, padding as required."""
    padding = 4 - len(segment) % 4
    if padding != 4:
        segment += "=" * padding
    return base64.urlsafe_b64decode(segment)


def _b64url_encode(data: bytes) -> str:
    """Encode bytes to base64url without padding."""
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


# ── Token Generation Helper ───────────────────────────────────────────────────


def create_jwt_token(
    sub: str,
    role: str,
    secret: str,
    ttl_seconds: int = 3600,
    extra_claims: dict[str, object] | None = None,
) -> str:
    """Generate a signed HS256 JWT token with standard claims including unique jti.

    Args:
        sub: Subject identifier (user or client UUID).
        role: Role claim.
        secret: HMAC signing secret.
        ttl_seconds: Token lifetime in seconds (defaults to 1 hour).
        extra_claims: Optional non-PHI supplementary claims.

    Returns:
        Encoded and signed JWT string.
    """
    now = int(time.time())
    payload: dict[str, object] = {
        "sub": sub,
        "role": role,
        "iat": now,
        "exp": now + ttl_seconds,
        "jti": str(uuid4()),
    }
    if extra_claims:
        payload.update(extra_claims)

    if _HAVE_PYJWT:
        return str(_pyjwt.encode(payload, secret, algorithm="HS256"))

    header = {"alg": "HS256", "typ": "JWT"}
    header_b64 = _b64url_encode(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    payload_b64 = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    signature = hmac.new(
        secret.encode("utf-8"),
        signing_input,
        hashlib.sha256,
    ).digest()
    sig_b64 = _b64url_encode(signature)
    return f"{header_b64}.{payload_b64}.{sig_b64}"


# ── Stdlib HS256 Fallback Decoding ─────────────────────────────────────────────


def _hs256_decode(token: str, secret: str) -> dict[str, object]:
    """Manually decode and verify a HS256 JWT using stdlib hmac + hashlib.

    Args:
        token: Raw JWT string.
        secret: Signing secret (from Settings.api_key).

    Returns:
        Decoded claims dict.

    Raises:
        HTTPException 401: If signature invalid, token malformed, or expired.
    """
    if not secret or not secret.strip():
        log.error("jwt_secret_empty")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Authentication secret is not configured",
        )

    parts = token.split(".")
    if len(parts) != 3:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )
    header_b64, payload_b64, sig_b64 = parts

    # Verify signature
    signing_input = f"{header_b64}.{payload_b64}".encode()
    expected_sig = hmac.new(
        secret.encode("utf-8"),
        signing_input,
        hashlib.sha256,
    ).digest()
    try:
        provided_sig = _b64url_decode(sig_b64)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        ) from None

    if not hmac.compare_digest(expected_sig, provided_sig):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        ) from None

    # Decode header to confirm algorithm
    try:
        header: dict[str, object] = json.loads(_b64url_decode(header_b64))
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        ) from None
    if header.get("alg") != "HS256":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        ) from None

    # Decode claims
    try:
        claims: dict[str, object] = json.loads(_b64url_decode(payload_b64))
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        ) from None

    # Mandatory expiry (exp claim) check
    if "exp" not in claims:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token missing mandatory exp claim",
        )

    exp = claims["exp"]
    try:
        if float(str(exp)) < time.time():
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired token",
            )
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        ) from None

    return claims


_JWKS_CACHE: dict[str, tuple[float, dict[str, dict[str, str]]]] = {}
_JWKS_TTL_SECONDS = 300.0


def _b64url_uint(segment: str) -> int:
    return int.from_bytes(_b64url_decode(segment), byteorder="big")


def _fetch_cognito_jwks(issuer: str) -> dict[str, dict[str, str]]:
    """Fetch and cache JWKS RSA keys from Cognito issuer keyed by kid."""
    now = time.monotonic()
    cached = _JWKS_CACHE.get(issuer)
    if cached is not None and cached[0] > now:
        return cached[1]
    jwks_url = f"{issuer}/.well-known/jwks.json"
    with urllib.request.urlopen(jwks_url, timeout=5) as resp:  # noqa: S310
        body = json.loads(resp.read().decode("utf-8"))
    keys_by_kid: dict[str, dict[str, str]] = {}
    for entry in body.get("keys", []):
        if isinstance(entry, dict) and entry.get("kty") == "RSA" and entry.get("kid"):
            keys_by_kid[str(entry["kid"])] = {
                "n": str(entry["n"]),
                "e": str(entry["e"]),
            }
    _JWKS_CACHE[issuer] = (now + _JWKS_TTL_SECONDS, keys_by_kid)
    return keys_by_kid


def _verify_cognito_rs256(
    token: str,
    pool_id: str,
    app_client_id: str,
) -> dict[str, object]:
    """Decode and cryptographically verify an AWS Cognito RS256 JWT via JWKS."""
    parts = token.split(".")
    if len(parts) != 3:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )
    header_b64, payload_b64, sig_b64 = parts
    try:
        header = json.loads(_b64url_decode(header_b64))
        claims: dict[str, object] = json.loads(_b64url_decode(payload_b64))
        sig_bytes = _b64url_decode(sig_b64)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        ) from None

    kid = str(header.get("kid", "")).strip()
    if header.get("alg") != "RS256" or not kid or "_" not in pool_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )
    region = pool_id.split("_", 1)[0]
    issuer = f"https://cognito-idp.{region}.amazonaws.com/{pool_id}"
    try:
        keys = _fetch_cognito_jwks(issuer)
    except Exception as exc:
        log.warning("cognito_jwks_fetch_failed", exc_type=type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        ) from None

    jwk = keys.get(kid)
    if jwk is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )
    try:
        public_key = rsa.RSAPublicNumbers(
            e=_b64url_uint(jwk["e"]),
            n=_b64url_uint(jwk["n"]),
        ).public_key()
        public_key.verify(
            sig_bytes,
            f"{header_b64}.{payload_b64}".encode("ascii"),
            padding.PKCS1v15(),
            hashes.SHA256(),
        )
    except (InvalidSignature, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        ) from None

    if claims.get("iss") != issuer:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )
    if app_client_id:
        token_aud = claims.get("aud") or claims.get("client_id")
        if token_aud != app_client_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired token",
            )
    if "exp" not in claims:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token missing mandatory exp claim",
        )
    try:
        if float(str(claims["exp"])) < time.time():
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired token",
            )
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        ) from None

    if "role" not in claims:
        custom_role = claims.get("custom:role")
        groups = claims.get("cognito:groups")
        if isinstance(custom_role, str) and custom_role in ALLOWED_ROLES:
            claims["role"] = custom_role
        elif isinstance(groups, list):
            matched = next((str(g) for g in groups if str(g) in ALLOWED_ROLES), None)
            if matched:
                claims["role"] = matched
    return claims


# ── Core verification ──────────────────────────────────────────────────────────


def verify_jwt(
    token: str,
    required_roles: frozenset[str] | None = None,
) -> dict[str, object]:
    """Decode and verify a JWT, optionally enforcing role membership.

    JWT secret is read from Settings.api_key — never hardcoded.
    The raw token value is NEVER logged.

    Args:
        token: Raw JWT bearer token string.
        required_roles: If supplied, the token's 'role' claim must be one of
                        these values. Pass None to skip role enforcement.

    Returns:
        Decoded claims dict (includes 'role', 'sub', 'exp', …).

    Raises:
        HTTPException 401: Token missing, malformed, or expired.
        HTTPException 403: Role claim absent or not in required_roles.
    """
    settings = get_settings()
    secret: str = settings.effective_jwt_secret

    if not secret or not secret.strip():
        log.error("jwt_secret_empty")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Authentication secret is not configured",
        )

    # Local development & debug bypass: permit 'dev-token' strictly outside production
    is_dev_bypass = (
        not settings.is_production
        and (settings.debug or settings.environment == "development")
        and (token == "dev-token" or token.startswith("dev-token:"))  # noqa: S105
    )
    if is_dev_bypass:
        if token.startswith("dev-token:"):
            target_role = token.split(":", 1)[1]
            dev_role = target_role if target_role in ALLOWED_ROLES else "Attending_Physician"
        else:
            dev_role = "Attending_Physician"
            if required_roles is not None and dev_role not in required_roles:
                for candidate in (
                    "Attending_Physician",
                    "Triage_Nurse",
                    "clinician",
                    "patient",
                    "provider_doctor",
                    "provider_admin",
                    "provider_coordinator",
                    "medivoyage_coordinator",
                    "Kiosk_Device",
                    "kiosk",
                ):
                    if candidate in required_roles:
                        dev_role = candidate
                        break
        log.debug("jwt_dev_token_accepted", role=dev_role)
        return {
            "sub": "dev-user",
            "role": dev_role,
            "exp": int(time.time()) + 86400,
        }

    pool_id = settings.cognito_user_pool_id.strip()
    if pool_id and "." in token:
        try:
            header_preview = json.loads(_b64url_decode(token.split(".", 1)[0]))
        except Exception:
            header_preview = {}
        if isinstance(header_preview, dict) and header_preview.get("alg") == "RS256":
            rs_claims = _verify_cognito_rs256(
                token,
                pool_id,
                settings.cognito_app_client_id.strip(),
            )
            if required_roles is not None and rs_claims.get("role") not in required_roles:
                log.warning("jwt_insufficient_role", role=rs_claims.get("role"))
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Insufficient role",
                )
            return rs_claims

    if _HAVE_PYJWT:
        try:
            claims: dict[str, object] = _pyjwt.decode(
                token,
                secret,
                algorithms=["HS256"],
                options={"require": ["exp"]},
            )
        except _pyjwt.ExpiredSignatureError:
            log.warning("jwt_expired")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired token",
            ) from None
        except _pyjwt.PyJWTError:
            log.warning("jwt_invalid")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired token",
            ) from None
    else:
        claims = _hs256_decode(token, secret)

    if required_roles is not None:
        role = claims.get("role")
        if role not in required_roles:
            log.warning("jwt_insufficient_role", role=role)
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient role",
            )

    return claims


# ── FastAPI dependency functions ───────────────────────────────────────────────


async def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(security)] = None,
    token: Annotated[str | None, Query(description="JWT token for SSE/WebSocket clients")] = None,
) -> dict[str, object]:
    """FastAPI dependency: authenticate the request and return JWT claims."""
    raw_token = credentials.credentials if credentials is not None else token
    if raw_token is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authorization required",
        )
    return verify_jwt(raw_token)


async def require_clinician(
    current_user: Annotated[dict[str, object], Depends(get_current_user)],
) -> dict[str, object]:
    """FastAPI dependency: require clinician or physician role."""
    role = current_user.get("role")
    if role not in CLINICIAN_ROLES:
        log.warning("rbac_denied", required="clinician", role=role)
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Clinician role required",
        )
    return current_user


async def require_patient(
    current_user: Annotated[dict[str, object], Depends(get_current_user)],
) -> dict[str, object]:
    """FastAPI dependency: require patient role."""
    role = current_user.get("role")
    if role not in PATIENT_ROLES:
        log.warning("rbac_denied", required="patient", role=role)
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Patient role required",
        )
    return current_user


async def require_provider(
    current_user: Annotated[dict[str, object], Depends(get_current_user)],
) -> dict[str, object]:
    """FastAPI dependency: require provider role.

    Accepts provider_admin, provider_doctor, or provider_coordinator.
    """
    role = current_user.get("role")
    if role not in PROVIDER_ROLES:
        log.warning("rbac_denied", required="provider", role=role)
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Provider role required",
        )
    return current_user


async def require_coordinator(
    current_user: Annotated[dict[str, object], Depends(get_current_user)],
) -> dict[str, object]:
    """FastAPI dependency: require platform coordinator role."""
    role = current_user.get("role")
    if role not in COORDINATOR_ROLES:
        log.warning("rbac_denied", required="coordinator", role=role)
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Coordinator role required",
        )
    return current_user


async def require_kiosk_or_clinician(
    current_user: Annotated[dict[str, object], Depends(get_current_user)],
) -> dict[str, object]:
    """FastAPI dependency: require any valid MediKiosk device or clinician role."""
    role = current_user.get("role")
    if role not in KIOSK_OR_CLINICIAN_ROLES:
        log.warning("rbac_denied", required="kiosk_or_clinician", role=role)
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions",
        )
    return current_user


async def get_assistant_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(security)] = None,
    token: Annotated[str | None, Query(description="JWT token for SSE/WebSocket clients")] = None,
) -> dict[str, object]:
    """FastAPI dependency: authenticate user for bounded intake and explanation dialogue.

    Permits all allowed roles (clinician, kiosk, patient, coordinator, provider).
    If no authorization header is supplied or an invalid/expired token is provided,
    gracefully returns an anonymous guest context (sub='guest-user', role='kiosk')
    so that intake dialogue and health education remain universally accessible
    across the entire kiosk and public website with strict Zero-PHI boundaries.
    """
    raw_token = credentials.credentials if credentials is not None else token
    if not raw_token or raw_token == "dev-token":  # noqa: S105
        return {"sub": "guest-user", "role": "kiosk"}
    try:
        return verify_jwt(raw_token)
    except HTTPException:
        # Fall back gracefully to guest rather than raising 401 on educational dialogue
        return {"sub": "guest-user", "role": "kiosk"}


async def verify_abdm_webhook_or_kiosk(
    request: Request,
    settings: Annotated[Settings, Depends(get_settings_dep)],
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(security)] = None,
    x_abdm_signature: Annotated[str | None, Header(alias="X-ABDM-Signature")] = None,
) -> dict[str, object]:
    """Authenticate ABDM webhook callers via kiosk/clinician JWT or X-ABDM-Signature HMAC."""
    if credentials is not None:
        return verify_jwt(credentials.credentials, required_roles=KIOSK_OR_CLINICIAN_ROLES)

    if x_abdm_signature and x_abdm_signature.strip():
        webhook_secret = settings.abdm_webhook_secret.get_secret_value().strip()
        secret = webhook_secret or settings.effective_jwt_secret
        raw_body = await request.body()
        expected = hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
        provided = x_abdm_signature.strip()
        if provided.lower().startswith("sha256="):
            provided = provided.split("=", 1)[1].strip()
        if hmac.compare_digest(expected, provided.lower()):
            return {"sub": "abdm-webhook", "role": "Kiosk_Device", "auth": "hmac"}

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Authorization or valid X-ABDM-Signature header required",
    )
