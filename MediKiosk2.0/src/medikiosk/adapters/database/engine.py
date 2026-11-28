"""Async SQLAlchemy engine factory."""

from __future__ import annotations

import ssl
from collections.abc import AsyncGenerator
from functools import lru_cache
from typing import Any

from sqlalchemy import inspect, text
from sqlalchemy.engine import URL, make_url
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from medikiosk.adapters.database.models import Base
from medikiosk.adapters.logging import get_logger

log = get_logger(__name__)

_SSL_VERIFY_MODES = frozenset({"verify-ca", "verify-full"})
_SSL_DISABLE_MODES = frozenset({"disable", "false", "0", "off", "no"})
_SSL_ENABLE_MODES = frozenset({"require", "allow", "prefer", "true", "1", "on", "yes"})


def _build_asyncpg_ssl_arg(
    mode: str,
    *,
    ca_file: str | None = None,
) -> bool | str | ssl.SSLContext:
    """Translate a PostgreSQL SSL/TLS mode string into an asyncpg ``ssl`` kwarg."""
    normalized = mode.strip().lower()
    if normalized in _SSL_DISABLE_MODES:
        return False
    if normalized in _SSL_VERIFY_MODES:
        ctx = ssl.create_default_context(cafile=ca_file)
        if normalized == "verify-ca":
            ctx.check_hostname = False
        return ctx
    if normalized == "require":
        if ca_file:
            ctx = ssl.create_default_context(cafile=ca_file)
            ctx.check_hostname = False
            return ctx
        return "require"
    if normalized in _SSL_ENABLE_MODES:
        return normalized if normalized in {"allow", "prefer"} else True
    raise ValueError(f"Unsupported PostgreSQL SSL mode: {mode!r}")


def prepare_engine_config(
    database_url: str,
    ssl_mode: str | None = None,
) -> tuple[str | URL, dict[str, Any]]:
    """Normalize SQLAlchemy URL and connect_args for SQLite and PostgreSQL asyncpg.

    Translates libpq-style ``?sslmode=...`` / ``?ssl=...`` query parameters (or an
    explicit ``ssl_mode`` override) into asyncpg-compatible ``connect_args['ssl']``
    so ``asyncpg.connect()`` never receives an unexpected ``sslmode`` keyword.
    SQLite URLs are returned unmodified.
    """
    if not database_url.startswith("postgresql+asyncpg"):
        return database_url, {}

    url = make_url(database_url)
    query = dict(url.query)

    def _pop_single(key: str) -> str | None:
        raw = query.pop(key, None)
        if raw is None:
            return None
        if isinstance(raw, tuple):
            return raw[-1] if raw else None
        return raw

    raw_sslmode = _pop_single("sslmode")
    raw_ssl = _pop_single("ssl")
    ca_file = _pop_single("sslrootcert")

    effective_ssl = ssl_mode.strip() if ssl_mode and ssl_mode.strip() else (raw_sslmode or raw_ssl)

    connect_args: dict[str, Any] = {}
    if effective_ssl:
        connect_args["ssl"] = _build_asyncpg_ssl_arg(effective_ssl, ca_file=ca_file)

    clean_url = url.set(query=query)
    return clean_url, connect_args


@lru_cache(maxsize=1)
def get_engine(database_url: str, ssl_mode: str | None = None) -> AsyncEngine:
    """Create and cache the async SQLAlchemy engine.

    Args:
        database_url: SQLAlchemy async URL.
        ssl_mode: Optional TLS mode for PostgreSQL asyncpg connections.

    Returns:
        Cached AsyncEngine instance.
    """
    target_url, connect_args = prepare_engine_config(database_url, ssl_mode=ssl_mode)
    log.info(
        "database_engine_created",
        url_scheme=database_url.split("://")[0],
        tls_enabled=bool(connect_args.get("ssl")),
    )
    if connect_args:
        return create_async_engine(
            target_url,
            echo=False,
            pool_pre_ping=True,
            connect_args=connect_args,
        )
    return create_async_engine(target_url, echo=False, pool_pre_ping=True)


def get_session_factory(engine: AsyncEngine) -> async_sessionmaker[AsyncSession]:
    """Create an async session factory bound to the given engine.

    Args:
        engine: The AsyncEngine to bind.

    Returns:
        An async_sessionmaker yielding AsyncSession instances.
    """
    return async_sessionmaker(
        engine,
        class_=AsyncSession,
        expire_on_commit=False,
        autoflush=False,
        autocommit=False,
    )


async def create_all_tables(engine: AsyncEngine) -> None:
    """Create all ORM tables and backfill additive columns on existing databases."""

    def _sync_create_and_upgrade(sync_conn: Any) -> None:
        Base.metadata.create_all(sync_conn)
        inspector = inspect(sync_conn)
        if "sessions" in inspector.get_table_names():
            existing_cols = {c["name"] for c in inspector.get_columns("sessions")}
            if "intake_state_json" not in existing_cols:
                sync_conn.execute(text("ALTER TABLE sessions ADD COLUMN intake_state_json TEXT"))

    async with engine.begin() as conn:
        await conn.run_sync(_sync_create_and_upgrade)
    log.info("database_tables_created")


async def get_db_session(
    session_factory: async_sessionmaker[AsyncSession],
) -> AsyncGenerator[AsyncSession, None]:
    """Yield an AsyncSession for use as a FastAPI dependency.

    Args:
        session_factory: The async_sessionmaker to use.

    Yields:
        An AsyncSession committed on success, rolled back on error.
    """
    async with session_factory() as db:
        try:
            yield db
            await db.commit()
        except Exception:
            await db.rollback()
            raise
