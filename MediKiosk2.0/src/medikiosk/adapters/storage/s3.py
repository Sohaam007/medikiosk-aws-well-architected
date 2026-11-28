"""Amazon S3 storage adapter implementing StoragePort.

For production AWS deployments where uploaded scans and audio recordings are
persisted in a private S3 bucket with server-side encryption (SSE-S3).
All blocking boto3 I/O is offloaded to a worker thread via asyncio.to_thread.
NEVER log object contents, patient identifiers, or PHI.
"""

from __future__ import annotations

import asyncio
import io
from typing import Any

import boto3
from boto3.exceptions import Boto3Error
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError

from medikiosk.adapters.logging import get_logger
from medikiosk.domain.errors import StorageError

log = get_logger(__name__)

_NOT_FOUND_CODES: frozenset[str] = frozenset({"NoSuchKey", "404", "NotFound"})


class S3StorageAdapter:
    """S3-backed implementation of StoragePort.

    Args:
        bucket_name: Target S3 bucket name (must be non-empty).
        region_name: Optional AWS region override.
        endpoint_url: Optional custom S3 endpoint URL (useful for local mocks).
        client: Optional pre-configured boto3 S3 client (for testing).
    """

    def __init__(
        self,
        bucket_name: str,
        *,
        region_name: str | None = None,
        endpoint_url: str | None = None,
        client: Any | None = None,
    ) -> None:
        cleaned_bucket = bucket_name.strip()
        if not cleaned_bucket:
            raise ValueError("S3 bucket_name must not be empty")
        self._bucket = cleaned_bucket
        if client is not None:
            self._client: Any = client
        else:
            boto_config = Config(
                retries={"total_max_attempts": 3, "mode": "standard"},
                connect_timeout=5,
                read_timeout=10,
            )
            client_kwargs: dict[str, Any] = {"config": boto_config}
            if region_name:
                client_kwargs["region_name"] = region_name
            if endpoint_url:
                client_kwargs["endpoint_url"] = endpoint_url
            self._client = boto3.client("s3", **client_kwargs)
        log.info("s3_storage_init", bucket=self._bucket)

    @staticmethod
    def _normalize_key(key: str) -> str:
        """Normalize and validate an S3 object key against path traversal."""
        cleaned = "".join(c for c in key if c.isalnum() or c in "-_./").lstrip("/")
        parts = [part for part in cleaned.split("/") if part and part != "."]
        if not parts or any(part == ".." for part in parts):
            raise StorageError("Invalid storage key")
        return "/".join(parts)

    @staticmethod
    def _is_not_found_error(exc: ClientError) -> bool:
        """Return True if a botocore ClientError represents a missing object."""
        response = getattr(exc, "response", {}) or {}
        error_code = str(response.get("Error", {}).get("Code", ""))
        http_status = response.get("ResponseMetadata", {}).get("HTTPStatusCode")
        return error_code in _NOT_FOUND_CODES or http_status == 404

    async def save(self, key: str, data: bytes, content_type: str) -> str:
        """Store bytes under key in S3 with AES256 server-side encryption.

        Args:
            key: Storage key.
            data: Raw bytes.
            content_type: MIME type of the uploaded object.

        Returns:
            The normalized storage key.

        Raises:
            StorageError: If key is invalid or S3 upload fails.
        """
        normalized = self._normalize_key(key)
        try:
            await asyncio.to_thread(self._upload_bytes, normalized, data, content_type)
        except (Boto3Error, ClientError, BotoCoreError) as exc:
            log.warning(
                "s3_storage_save_failed",
                key=normalized,
                error_type=type(exc).__name__,
            )
            raise StorageError("S3 write failed") from exc
        log.info("storage_saved", key=normalized, size=len(data))
        return normalized

    def _upload_bytes(self, key: str, data: bytes, content_type: str) -> None:
        with io.BytesIO(data) as buffer:
            self._client.upload_fileobj(
                buffer,
                self._bucket,
                key,
                ExtraArgs={
                    "ContentType": content_type,
                    "ServerSideEncryption": "AES256",
                },
            )

    async def get(self, key: str) -> bytes | None:
        """Retrieve bytes by key from S3, returning None if absent.

        Args:
            key: Storage key.

        Returns:
            Object bytes or None if the key does not exist.

        Raises:
            StorageError: If key is invalid or S3 read fails.
        """
        normalized = self._normalize_key(key)
        try:
            return await asyncio.to_thread(self._get_object, normalized)
        except ClientError as exc:
            if self._is_not_found_error(exc):
                return None
            log.warning(
                "s3_storage_get_failed",
                key=normalized,
                error_type=type(exc).__name__,
            )
            raise StorageError("S3 read failed") from exc
        except BotoCoreError as exc:
            log.warning(
                "s3_storage_get_failed",
                key=normalized,
                error_type=type(exc).__name__,
            )
            raise StorageError("S3 read failed") from exc

    def _get_object(self, key: str) -> bytes | None:
        no_such_key = getattr(getattr(self._client, "exceptions", None), "NoSuchKey", None)
        try:
            response = self._client.get_object(Bucket=self._bucket, Key=key)
        except ClientError as exc:
            if (
                isinstance(no_such_key, type)
                and issubclass(no_such_key, Exception)
                and isinstance(exc, no_such_key)
            ):
                return None
            raise
        body = response["Body"]
        try:
            raw = body.read()
            return raw if isinstance(raw, bytes) else bytes(raw)
        finally:
            body.close()

    async def delete(self, key: str) -> None:
        """Delete an object by key from S3 (used during DPDP purge).

        Args:
            key: Storage key.

        Raises:
            StorageError: If key is invalid or S3 delete fails.
        """
        normalized = self._normalize_key(key)
        try:
            await asyncio.to_thread(self._delete_object, normalized)
        except (ClientError, BotoCoreError) as exc:
            log.warning(
                "s3_storage_delete_failed",
                key=normalized,
                error_type=type(exc).__name__,
            )
            raise StorageError("S3 delete failed") from exc
        log.info("storage_deleted", key=normalized)

    def _delete_object(self, key: str) -> None:
        self._client.delete_object(Bucket=self._bucket, Key=key)

    async def exists(self, key: str) -> bool:
        """Return True if the key exists in S3.

        Args:
            key: Storage key.

        Returns:
            True if the object exists, False otherwise.

        Raises:
            StorageError: If key is invalid or S3 head check fails.
        """
        normalized = self._normalize_key(key)
        try:
            return await asyncio.to_thread(self._head_object, normalized)
        except ClientError as exc:
            if self._is_not_found_error(exc):
                return False
            log.warning(
                "s3_storage_exists_failed",
                key=normalized,
                error_type=type(exc).__name__,
            )
            raise StorageError("S3 existence check failed") from exc
        except BotoCoreError as exc:
            log.warning(
                "s3_storage_exists_failed",
                key=normalized,
                error_type=type(exc).__name__,
            )
            raise StorageError("S3 existence check failed") from exc

    def _head_object(self, key: str) -> bool:
        self._client.head_object(Bucket=self._bucket, Key=key)
        return True
