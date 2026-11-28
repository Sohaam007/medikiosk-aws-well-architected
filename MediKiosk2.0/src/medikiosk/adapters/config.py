"""Application configuration management.

All configuration is read from environment variables (or .env file in development).
Sensitive fields use pydantic SecretStr to prevent accidental logging.

Usage:
    from medikiosk.adapters.config import get_settings
    settings = get_settings()
    api_key = settings.gemini_api_key.get_secret_value()

NEVER call settings.gemini_api_key directly in a log statement.
NEVER store the result of .get_secret_value() in a variable that could be logged.
"""

from __future__ import annotations

import json
from enum import Enum
from functools import lru_cache
from typing import Any
from urllib.parse import quote_plus

import boto3
from botocore.config import Config as BotoConfig
from pydantic import Field, PrivateAttr, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class LLMProvider(str, Enum):
    """Supported LLM provider backends."""

    GEMINI = "gemini"
    OPENAI = "openai"


class LogLevel(str, Enum):
    """Supported log levels."""

    DEBUG = "DEBUG"
    INFO = "INFO"
    WARNING = "WARNING"
    ERROR = "ERROR"
    CRITICAL = "CRITICAL"


_PLACEHOLDER_SECRETS: frozenset[str] = frozenset(
    {
        "your-gemini-api-key-here",
        "your-openai-api-key-here",
        "replace-with-local-development-secret",
        "replace-with-local-development-password",
    }
)


def _is_configured_secret(value: str) -> bool:
    """Return True if a secret value is non-empty and not an example placeholder."""
    stripped = value.strip()
    return bool(stripped) and stripped not in _PLACEHOLDER_SECRETS


class Settings(BaseSettings):
    """Application settings loaded from environment variables.

    All sensitive fields are SecretStr to prevent accidental logging.
    Call .get_secret_value() only at the point of use (e.g. inside an adapter).

    Attributes:
        llm_provider: Which LLM backend to use (gemini or openai).
        gemini_api_key: Google Gemini API key.
        openai_api_key: OpenAI API key.
        database_url: SQLAlchemy async database URL.
        redis_url: Redis connection URL (optional).
        abdm_api_url: ABDM gateway base URL.
        abdm_client_id: ABDM OAuth client ID.
        abdm_client_secret: ABDM OAuth client secret.
        cors_origins: Comma-separated allowed CORS origins.
        api_key: Internal API key for kiosk-to-backend authentication.
        debug: Enable debug mode (never True in production).
        session_ttl_seconds: Session expiry in seconds.
        log_level: Logging verbosity.
        storage_base_path: Base path for local file storage.
        max_upload_size_bytes: Maximum allowed upload size.
        llm_max_input_tokens: Hard token ceiling for LLM input.
        llm_max_output_tokens: Hard token ceiling for LLM output.
        cardiovision_mode: Offline ``mock`` or explicitly enabled ``real`` model mode.
        cardiovision_model_dir: Versioned CardioVision asset directory.
    """

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # ── LLM Provider ──────────────────────────────────────────────────────
    llm_provider: LLMProvider = Field(
        default=LLMProvider.GEMINI,
        description="LLM backend to use.",
    )
    gemini_api_key: SecretStr = Field(
        default=SecretStr(""),
        description="Google Gemini API key. Required when llm_provider=gemini.",
    )
    google_api_key: SecretStr = Field(
        default=SecretStr(""),
        description="Optional GOOGLE_API_KEY fallback when GEMINI_API_KEY is unset.",
    )
    openai_api_key: SecretStr = Field(
        default=SecretStr(""),
        description="OpenAI API key. Required when llm_provider=openai.",
    )
    gemini_model: str = Field(
        default="gemini-2.5-flash",
        description="Gemini model name.",
    )
    openai_model: str = Field(
        default="gpt-4o-mini",
        description="OpenAI model name.",
    )
    assistant_force_offline: bool = Field(
        default=False,
        description="Explicitly force the assistant into local offline mode.",
    )

    # ── Database ──────────────────────────────────────────────────────────
    database_url: str = Field(
        default="sqlite+aiosqlite:///./medikiosk.db",
        description="SQLAlchemy async database URL. Use asyncpg for PostgreSQL in production.",
    )

    # ── Cache ─────────────────────────────────────────────────────────────
    redis_url: str | None = Field(
        default=None,
        description="Redis connection URL. Optional — falls back to in-memory cache if absent.",
    )

    # ── ABDM Gateway ──────────────────────────────────────────────────────
    abdm_api_url: str = Field(
        default="https://dev.abdm.gov.in",
        description="ABDM gateway base URL.",
    )
    abdm_client_id: str = Field(
        default="",
        description="ABDM OAuth 2.0 client ID.",
    )
    abdm_client_secret: SecretStr = Field(
        default=SecretStr(""),
        description="ABDM OAuth 2.0 client secret.",
    )

    # ── API & Security ────────────────────────────────────────────────────
    cors_origins: str = Field(
        default="http://localhost:5173,http://127.0.0.1:5173",
        description="Comma-separated list of allowed CORS origins.",
    )
    api_key: SecretStr = Field(
        default=SecretStr("medikiosk-dev-secret-key-32chars-minimum-entropy"),
        description="Internal API key for kiosk-to-backend authentication.",
    )
    jwt_secret_key: SecretStr = Field(
        default=SecretStr(""),
        description="Dedicated JWT secret key. If empty, falls back to api_key.",
    )

    # ── Application ───────────────────────────────────────────────────────
    environment: str = Field(
        default="development",
        description="Deployment environment: 'development', 'testing', or 'production'.",
    )
    debug: bool = Field(
        default=False,
        description="Enable debug mode. MUST be False in production.",
    )
    session_ttl_seconds: int = Field(
        default=3600,
        gt=0,
        description="Session TTL in seconds. Default: 1 hour.",
    )
    log_level: LogLevel = Field(
        default=LogLevel.INFO,
        description="Log verbosity level.",
    )

    # ── Storage ───────────────────────────────────────────────────────────
    storage_base_path: str = Field(
        default="./storage",
        description="Base directory for local file storage (audio, scans).",
    )
    max_upload_size_bytes: int = Field(
        default=10 * 1024 * 1024,  # 10 MB
        gt=0,
        description="Maximum allowed file upload size in bytes.",
    )

    # ── LLM Safety ────────────────────────────────────────────────────────
    llm_max_input_tokens: int = Field(
        default=8192,
        gt=0,
        description="Hard token ceiling for LLM input. Prevents token-bomb DoS.",
    )
    llm_max_output_tokens: int = Field(
        default=4096,
        gt=0,
        description="Hard token ceiling for LLM output.",
    )

    # ── CardioVision integration ───────────────────────────────────────────
    cardiovision_mode: str = Field(
        default="mock",
        description="CardioVision mode: mock (offline demo) or real (local model assets).",
    )
    cardiovision_model_dir: str = Field(
        default="./models/cardiovision",
        description="Path to versioned CardioVision model assets.",
    )

    # ── AWS / Production Infrastructure ───────────────────────────────────
    aws_region: str = Field(
        default="",
        description="Optional AWS region override. Empty uses SDK/environment defaults.",
    )
    s3_bucket_name: str = Field(
        default="",
        description="S3 bucket for document storage. Empty = local filesystem.",
    )
    db_secret_arn: str = Field(
        default="",
        description=(
            "Secrets Manager ARN (or injected JSON) for DB credentials. Empty = use DATABASE_URL."
        ),
    )
    db_secret_json: SecretStr = Field(
        default=SecretStr(""),
        description="Optional Secrets Manager JSON payload for DB credentials.",
    )
    database_host: str = Field(
        default="",
        description="PostgreSQL host fallback when building URL from DB secret.",
    )
    database_port: int = Field(
        default=5432,
        gt=0,
        description="PostgreSQL port fallback when building URL from DB secret.",
    )
    database_name: str = Field(
        default="medikiosk",
        description="PostgreSQL database name fallback when building URL from DB secret.",
    )
    database_ssl: str = Field(
        default="",
        description="Optional PostgreSQL asyncpg SSL mode (e.g. 'require', 'verify-full').",
    )
    db_ssl_required: bool = Field(
        default=False,
        description="Append ?ssl=require for asyncpg TLS connections to RDS.",
    )
    cognito_user_pool_id: str = Field(
        default="",
        description="Optional AWS Cognito User Pool ID for RS256 JWKS verification.",
    )
    cognito_app_client_id: str = Field(
        default="",
        description="Optional AWS Cognito App Client ID for token audience verification.",
    )
    abdm_webhook_secret: SecretStr = Field(
        default=SecretStr(""),
        description="Optional HMAC-SHA256 secret for X-ABDM-Signature verification.",
    )
    sqs_ocr_queue_url: str = Field(
        default="",
        description="Optional SQS queue URL for asynchronous document OCR dispatch.",
    )
    enable_demo_sandbox_auth: bool = Field(
        default=True,
        description=(
            "Enable rate-limited demo/sandbox portal & clinician preview session endpoints."
        ),
    )

    _resolved_db_url_cache: str | None = PrivateAttr(default=None)

    @property
    def cors_origins_list(self) -> list[str]:
        """Parse cors_origins string into a list of origins.

        Returns:
            List of stripped, non-empty origin strings.
        """
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def is_production(self) -> bool:
        """True if running in production mode."""
        return self.environment.lower() == "production"

    @property
    def effective_gemini_api_key(self) -> str:
        """Return configured Gemini key (GEMINI_API_KEY or GOOGLE_API_KEY fallback)."""
        primary = self.gemini_api_key.get_secret_value()
        if _is_configured_secret(primary):
            return primary.strip()
        fallback = self.google_api_key.get_secret_value()
        if _is_configured_secret(fallback):
            return fallback.strip()
        return ""

    @property
    def effective_openai_api_key(self) -> str:
        """Return configured OpenAI API key, ignoring example placeholders."""
        key = self.openai_api_key.get_secret_value()
        return key.strip() if _is_configured_secret(key) else ""

    def is_llm_configured(self) -> bool:
        """Return True if the active LLM provider has a non-placeholder key configured."""
        if self.llm_provider == LLMProvider.GEMINI:
            return bool(self.effective_gemini_api_key)
        return bool(self.effective_openai_api_key)

    @property
    def effective_jwt_secret(self) -> str:
        """Return the active JWT secret, preferring jwt_secret_key over api_key."""
        jwt_sec = self.jwt_secret_key.get_secret_value()
        if jwt_sec and jwt_sec.strip():
            return jwt_sec
        return self.api_key.get_secret_value()

    @property
    def effective_database_url(self) -> str:
        """Return the active async SQLAlchemy URL, resolving DB secret if configured."""
        return self.resolve_database_url()

    def resolve_database_url(self, *, client: Any | None = None) -> str:
        """Resolve the SQLAlchemy database URL from DB secret or ``database_url``.

        Supports both inline Secrets Manager JSON (via ``DB_SECRET_JSON`` or ECS
        ``fromSecretsManager`` mapped into ``DB_SECRET_ARN``) and live Secrets
        Manager ARN/name lookup via ``boto3``. Caches resolved output per
        ``Settings`` instance so repeated dependency injection never re-fetches.
        """
        if client is None and self._resolved_db_url_cache is not None:
            return self._resolved_db_url_cache

        secret_json_raw = self.db_secret_json.get_secret_value().strip()
        secret_arn_raw = self.db_secret_arn.strip()

        if not secret_json_raw and not secret_arn_raw:
            resolved = self._maybe_append_ssl_require(self.database_url)
            if client is None:
                self._resolved_db_url_cache = resolved
            return resolved

        if secret_json_raw:
            raw_payload = secret_json_raw
        elif secret_arn_raw.startswith("{"):
            raw_payload = secret_arn_raw
        else:
            sm_client = client
            if sm_client is None:
                sm_kwargs: dict[str, Any] = {
                    "config": BotoConfig(
                        retries={"total_max_attempts": 3, "mode": "standard"},
                        connect_timeout=5,
                        read_timeout=10,
                    )
                }
                if self.aws_region.strip():
                    sm_kwargs["region_name"] = self.aws_region.strip()
                sm_client = boto3.client("secretsmanager", **sm_kwargs)
            secret_resp = sm_client.get_secret_value(SecretId=secret_arn_raw)
            raw_payload = str(secret_resp.get("SecretString", ""))

        try:
            payload = json.loads(raw_payload)
        except json.JSONDecodeError as exc:
            raise ValueError("Database secret payload must be valid JSON") from exc

        if not isinstance(payload, dict):
            raise ValueError("Database secret payload must be a JSON object")

        direct_url = payload.get("url") or payload.get("database_url")
        if isinstance(direct_url, str) and direct_url.strip():
            resolved = direct_url.strip()
        else:
            username = str(payload.get("username", "")).strip()
            password = str(payload.get("password", ""))
            host = str(payload.get("host") or self.database_host).strip()
            port = int(payload.get("port") or self.database_port)
            dbname = str(
                payload.get("dbname") or payload.get("database") or self.database_name
            ).strip()
            if not username or not password or not host or not dbname:
                raise ValueError(
                    "Database secret JSON must provide username, password, host, and dbname"
                )
            resolved = (
                f"postgresql+asyncpg://{quote_plus(username)}:{quote_plus(password)}"
                f"@{host}:{port}/{quote_plus(dbname)}"
            )

        resolved = self._maybe_append_ssl_require(resolved)
        if client is None:
            self._resolved_db_url_cache = resolved
        return resolved

    def _maybe_append_ssl_require(self, url: str) -> str:
        """Append ?ssl=require for asyncpg PostgreSQL URLs when db_ssl_required is True."""
        if not self.db_ssl_required or not url.startswith("postgresql+asyncpg"):
            return url
        if "ssl=" in url or "sslmode=" in url:
            return url
        separator = "&" if "?" in url else "?"
        return f"{url}{separator}ssl=require"

    @model_validator(mode="after")
    def _validate_secrets(self) -> Settings:
        """Validate that secrets are strong and non-empty in production."""
        secret = self.effective_jwt_secret
        if self.is_production:
            if not secret or len(secret) < 32 or "dev-secret" in secret or "insecure" in secret:
                raise ValueError(
                    "In production (environment='production'), api_key or jwt_secret_key must be "
                    "configured with a high-entropy secret of at least 32 characters."
                )
        return self


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return the cached application settings.

    Uses lru_cache so environment variables are read only once per process.
    In tests, call get_settings.cache_clear() to reset between test cases.

    Returns:
        Cached Settings instance.
    """
    return Settings()
