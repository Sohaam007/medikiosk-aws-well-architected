"""Unit tests for AWS readiness adapters, TLS database configuration, and buildspec."""

from __future__ import annotations

import json
import ssl
from pathlib import Path
from typing import Any
from unittest.mock import MagicMock, patch

import pytest
import yaml
from boto3.exceptions import S3UploadFailedError
from botocore.exceptions import BotoCoreError, ClientError
from httpx import ASGITransport, AsyncClient
from pydantic import SecretStr

from medikiosk.adapters.config import Settings, get_settings
from medikiosk.adapters.database.engine import get_engine, prepare_engine_config
from medikiosk.adapters.storage.local import LocalStorageAdapter
from medikiosk.adapters.storage.s3 import S3StorageAdapter
from medikiosk.api.app import create_app
from medikiosk.api.dependencies.container import (
    _get_s3_storage,
    get_engine_dep,
    get_settings_dep,
    get_storage_dep,
)
from medikiosk.domain.errors import StorageError
from medikiosk.ports.storage import StoragePort

ROOT_DIR = Path(__file__).resolve().parents[3]


def _make_client_error(
    code: str, status_code: int = 400, operation: str = "GetObject"
) -> ClientError:
    """Build a synthetic botocore ClientError."""
    return ClientError(
        error_response={
            "Error": {"Code": code, "Message": "synthetic error"},
            "ResponseMetadata": {"HTTPStatusCode": status_code},
        },
        operation_name=operation,
    )


# ── S3StorageAdapter ──────────────────────────────────────────────────────────


def test_s3_storage_implements_storage_port() -> None:
    """S3StorageAdapter satisfies the runtime-checkable StoragePort protocol."""
    adapter = S3StorageAdapter("medikiosk-docs-test", client=MagicMock())
    assert isinstance(adapter, StoragePort)


def test_s3_storage_rejects_empty_bucket() -> None:
    """S3StorageAdapter raises ValueError when bucket_name is blank."""
    with pytest.raises(ValueError, match="bucket_name"):
        S3StorageAdapter("   ", client=MagicMock())


@pytest.mark.asyncio
async def test_s3_storage_save_get_exists_delete_roundtrip() -> None:
    """S3StorageAdapter save/get/exists/delete delegates to boto3 and closes Body."""
    mock_client = MagicMock()
    uploaded_bytes: list[bytes] = []

    def _capture_upload(
        fileobj: Any,
        bucket: str,
        obj_key: str,
        ExtraArgs: dict[str, str] | None = None,  # noqa: N803
    ) -> None:
        uploaded_bytes.append(fileobj.read())

    mock_client.upload_fileobj.side_effect = _capture_upload
    mock_body = MagicMock()
    mock_body.read.return_value = b"scan-bytes"
    mock_client.get_object.return_value = {"Body": mock_body}

    adapter = S3StorageAdapter("medikiosk-docs-test", client=mock_client)
    key = "documents/session-1/abcd.png"

    saved_key = await adapter.save(key, b"scan-bytes", "image/png")
    assert saved_key == key
    assert uploaded_bytes == [b"scan-bytes"]
    mock_client.upload_fileobj.assert_called_once()
    call_args = mock_client.upload_fileobj.call_args
    assert call_args.args[1] == "medikiosk-docs-test"
    assert call_args.args[2] == key
    assert call_args.kwargs["ExtraArgs"] == {
        "ContentType": "image/png",
        "ServerSideEncryption": "AES256",
    }

    retrieved = await adapter.get(key)
    assert retrieved == b"scan-bytes"
    mock_body.close.assert_called_once()

    assert await adapter.exists(key) is True
    mock_client.head_object.assert_called_once_with(Bucket="medikiosk-docs-test", Key=key)

    await adapter.delete(key)
    mock_client.delete_object.assert_called_once_with(Bucket="medikiosk-docs-test", Key=key)


@pytest.mark.asyncio
async def test_s3_storage_get_missing_returns_none_and_closes_never_leaks() -> None:
    """Missing keys return None for both typed NoSuchKey and 404 ClientError."""

    class FakeNoSuchKeyError(ClientError):
        pass

    mock_client = MagicMock()
    mock_client.exceptions.NoSuchKey = FakeNoSuchKeyError
    mock_client.get_object.side_effect = FakeNoSuchKeyError(
        error_response={
            "Error": {"Code": "NoSuchKey"},
            "ResponseMetadata": {"HTTPStatusCode": 404},
        },
        operation_name="GetObject",
    )
    adapter = S3StorageAdapter("medikiosk-docs-test", client=mock_client)
    assert await adapter.get("documents/missing.png") is None

    mock_client.get_object.side_effect = _make_client_error("NoSuchKey", status_code=404)
    assert await adapter.get("documents/missing2.png") is None


@pytest.mark.asyncio
async def test_s3_storage_exists_returns_false_on_404() -> None:
    """exists() returns False when head_object reports 404/NotFound."""
    mock_client = MagicMock()
    mock_client.head_object.side_effect = _make_client_error(
        "404", status_code=404, operation="HeadObject"
    )
    adapter = S3StorageAdapter("medikiosk-docs-test", client=mock_client)
    assert await adapter.exists("documents/missing.png") is False


@pytest.mark.asyncio
async def test_s3_storage_rejects_traversal_and_maps_client_errors() -> None:
    """Traversal keys and non-404 AWS failures raise StorageError."""
    mock_client = MagicMock()
    adapter = S3StorageAdapter("medikiosk-docs-test", client=mock_client)

    with pytest.raises(StorageError):
        await adapter.save("../escape.png", b"data", "image/png")

    mock_client.upload_fileobj.side_effect = S3UploadFailedError("upload denied")
    with pytest.raises(StorageError, match="S3 write failed"):
        await adapter.save("documents/a.png", b"data", "image/png")

    mock_client.get_object.side_effect = BotoCoreError()
    with pytest.raises(StorageError, match="S3 read failed"):
        await adapter.get("documents/a.png")

    mock_client.delete_object.side_effect = _make_client_error("InternalError", 500, "DeleteObject")
    with pytest.raises(StorageError, match="S3 delete failed"):
        await adapter.delete("documents/a.png")

    mock_client.head_object.side_effect = _make_client_error("AccessDenied", 403, "HeadObject")
    with pytest.raises(StorageError, match="S3 existence check failed"):
        await adapter.exists("documents/a.png")


# ── Settings, Container Wiring & Secrets Manager ──────────────────────────────


def test_storage_dep_defaults_to_local_and_switches_to_s3(tmp_path: Path) -> None:
    """get_storage_dep uses LocalStorageAdapter by default and S3StorageAdapter when configured."""
    _get_s3_storage.cache_clear()
    local_settings = Settings(_env_file=None, storage_base_path=str(tmp_path), s3_bucket_name="")
    local_adapter = get_storage_dep(local_settings)
    assert isinstance(local_adapter, LocalStorageAdapter)

    with patch("medikiosk.adapters.storage.s3.boto3.client", return_value=MagicMock()) as mock_boto:
        s3_settings = Settings(
            _env_file=None, s3_bucket_name="medikiosk-docs-prod", aws_region="ap-southeast-2"
        )
        s3_adapter = get_storage_dep(s3_settings)
        assert isinstance(s3_adapter, S3StorageAdapter)
        mock_boto.assert_called_once()
        assert mock_boto.call_args.args == ("s3",)
        assert mock_boto.call_args.kwargs["region_name"] == "ap-southeast-2"
    _get_s3_storage.cache_clear()


def test_settings_resolves_db_secret_json_and_secrets_manager_arn() -> None:
    """Settings builds asyncpg URLs from inline JSON or Secrets Manager ARN with caching."""
    get_settings.cache_clear()

    default_settings = Settings(_env_file=None)
    assert default_settings.effective_database_url == "sqlite+aiosqlite:///./medikiosk.db"

    secret_payload = {
        "username": "medikiosk",
        "password": "p@ss/word+test",
        "host": "medikiosk-db.internal",
        "port": 5432,
        "dbname": "medikiosk",
    }
    inline_settings = Settings(_env_file=None, db_secret_arn=json.dumps(secret_payload))
    assert (
        inline_settings.effective_database_url
        == "postgresql+asyncpg://medikiosk:p%40ss%2Fword%2Btest@medikiosk-db.internal:5432/medikiosk"
    )
    json_secret_settings = Settings(
        _env_file=None,
        db_secret_json=SecretStr(json.dumps(secret_payload)),
        db_ssl_required=True,
    )
    assert (
        json_secret_settings.effective_database_url
        == "postgresql+asyncpg://medikiosk:p%40ss%2Fword%2Btest"
        "@medikiosk-db.internal:5432/medikiosk?ssl=require"
    )

    # DB_SSL_REQUIRED=true leaves SQLite untouched and appends ?ssl=require to asyncpg URLs
    sqlite_ssl_settings = Settings(_env_file=None, db_ssl_required=True)
    assert sqlite_ssl_settings.effective_database_url == "sqlite+aiosqlite:///./medikiosk.db"
    pg_ssl_settings = Settings(
        _env_file=None,
        database_url="postgresql+asyncpg://medikiosk:pw@rds.internal:5432/medikiosk",
        db_ssl_required=True,
    )
    assert (
        pg_ssl_settings.effective_database_url
        == "postgresql+asyncpg://medikiosk:pw@rds.internal:5432/medikiosk?ssl=require"
    )

    # Secrets Manager ARN lookup with host/port/dbname fallback
    mock_sm = MagicMock()
    mock_sm.get_secret_value.return_value = {
        "SecretString": json.dumps({"username": "appuser", "password": "secret-value"})
    }
    arn_settings = Settings(
        _env_file=None,
        db_secret_arn="arn:aws:secretsmanager:ap-southeast-2:368138022407:secret:medikiosk/db",  # noqa: S106
        database_host="rds.ap-southeast-2.internal",
        database_port=5432,
        database_name="medikiosk",
        aws_region="ap-southeast-2",
    )
    with patch("medikiosk.adapters.config.boto3.client", return_value=mock_sm) as mock_client_fn:
        resolved_first = arn_settings.effective_database_url
        resolved_second = arn_settings.effective_database_url
        assert resolved_first == resolved_second
        assert (
            resolved_first
            == "postgresql+asyncpg://appuser:secret-value@rds.ap-southeast-2.internal:5432/medikiosk"
        )
        mock_client_fn.assert_called_once()
        mock_sm.get_secret_value.assert_called_once_with(
            SecretId="arn:aws:secretsmanager:ap-southeast-2:368138022407:secret:medikiosk/db"
        )


# ── PostgreSQL asyncpg TLS + SQLite compatibility ─────────────────────────────


def test_prepare_engine_config_preserves_sqlite_and_translates_asyncpg_tls() -> None:
    """SQLite URLs stay untouched while asyncpg sslmode/ssl maps to connect_args['ssl']."""
    sqlite_url, sqlite_args = prepare_engine_config("sqlite+aiosqlite:///:memory:")
    assert sqlite_url == "sqlite+aiosqlite:///:memory:"
    assert sqlite_args == {}

    pg_url, pg_args = prepare_engine_config(
        "postgresql+asyncpg://medikiosk:pw@rds.internal:5432/medikiosk?sslmode=require"
    )
    assert str(pg_url) == "postgresql+asyncpg://medikiosk:***@rds.internal:5432/medikiosk"
    assert pg_args == {"ssl": "require"}

    pg_url_explicit, pg_args_explicit = prepare_engine_config(
        "postgresql+asyncpg://medikiosk:pw@rds.internal:5432/medikiosk",
        ssl_mode="verify-full",
    )
    assert "sslmode" not in str(pg_url_explicit)
    assert isinstance(pg_args_explicit["ssl"], ssl.SSLContext)
    assert pg_args_explicit["ssl"].check_hostname is True
    assert pg_args_explicit["ssl"].verify_mode == ssl.CERT_REQUIRED


def test_get_engine_accepts_asyncpg_sslmode_without_type_error() -> None:
    """get_engine constructs an AsyncEngine for PostgreSQL URLs with ?sslmode=require."""
    get_engine.cache_clear()
    try:
        engine = get_engine(
            "postgresql+asyncpg://medikiosk:pw@rds.internal:5432/medikiosk?sslmode=require"
        )
        assert engine.dialect.name == "postgresql"
    finally:
        get_engine.cache_clear()


# ── CodeBuild & Container Assets ──────────────────────────────────────────────


def test_buildspec_and_docker_assets_valid() -> None:
    """buildspec.yml is valid YAML and Dockerfile assets exist in the repo."""
    buildspec_path = ROOT_DIR / "buildspec.yml"
    dockerfile_path = ROOT_DIR / "Dockerfile"
    assert buildspec_path.is_file()
    assert dockerfile_path.is_file()

    parsed: dict[str, Any] = yaml.safe_load(buildspec_path.read_text(encoding="utf-8"))
    assert parsed["version"] == 0.2
    assert "phases" in parsed
    assert "imagedefinitions.json" in parsed["artifacts"]["files"]
    assert (ROOT_DIR / "models" / "cardiovision" / "manifest.json").is_file()
    assert (ROOT_DIR / "data" / "organ-registry.json").is_file()

    dockerfile_text = dockerfile_path.read_text(encoding="utf-8")
    assert "UV_PYTHON_DOWNLOADS=never" in dockerfile_text
    assert "--python /usr/local/bin/python3" in dockerfile_text
    assert "/app/.venv/bin/uvicorn --version" in dockerfile_text


# ── Phase 3 WA Security & Reliability Fixes (F-02, F-06) ─────────────────────


@pytest.mark.asyncio
async def test_auth_token_requires_valid_api_key_in_production() -> None:
    """POST /api/auth/token requires X-API-Key in production, optional in dev."""
    prod_key = "prod-kiosk-api-key-with-at-least-32-chars"
    prod_settings = Settings(
        _env_file=None,
        environment="production",
        api_key=SecretStr(prod_key),
    )
    app = create_app()
    app.dependency_overrides[get_settings_dep] = lambda: prod_settings

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        missing = await client.post("/api/auth/token", json={"client_id": "kiosk-01"})
        assert missing.status_code == 401

        wrong = await client.post(
            "/api/auth/token",
            json={"client_id": "kiosk-01"},
            headers={"X-API-Key": "wrong-key"},
        )
        assert wrong.status_code == 401

        valid = await client.post(
            "/api/auth/token",
            json={"client_id": "kiosk-01", "role": "Kiosk_Device"},
            headers={"X-API-Key": prod_key},
        )
        assert valid.status_code == 200
        body = valid.json()
        assert body["token_type"] == "bearer"  # noqa: S105
        assert body["expires_in"] == 3600
        assert body["access_token"]

    dev_settings = Settings(_env_file=None, environment="development")
    app.dependency_overrides[get_settings_dep] = lambda: dev_settings
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        dev_resp = await client.post("/api/auth/token", json={"client_id": "kiosk-dev"})
        assert dev_resp.status_code == 200


@pytest.mark.asyncio
async def test_health_check_returns_503_when_database_fails() -> None:
    """GET /api/health returns 503 degraded when DB probe fails, 200 ok when healthy."""

    class _HealthyConn:
        async def __aenter__(self) -> _HealthyConn:
            return self

        async def __aexit__(self, *args: object) -> None:
            return None

        async def execute(self, stmt: object) -> None:
            return None

    class _HealthyEngine:
        def connect(self) -> _HealthyConn:
            return _HealthyConn()

    class _FailingEngine:
        def connect(self) -> Any:
            raise RuntimeError("simulated db outage")

    app = create_app()
    app.dependency_overrides[get_engine_dep] = lambda: _FailingEngine()
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        fail_resp = await client.get("/api/health")
        assert fail_resp.status_code == 503
        assert fail_resp.json() == {
            "status": "degraded",
            "version": "0.2.0",
            "database": "error",
        }

    app.dependency_overrides[get_engine_dep] = lambda: _HealthyEngine()
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        ok_resp = await client.get("/api/health")
        assert ok_resp.status_code == 200
        assert ok_resp.json() == {
            "status": "ok",
            "version": "0.2.0",
            "database": "ok",
        }
