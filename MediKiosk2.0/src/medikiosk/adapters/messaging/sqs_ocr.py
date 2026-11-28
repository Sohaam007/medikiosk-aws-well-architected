"""Amazon SQS adapter implementing OCRQueuePort for async document OCR dispatch.

Offloads blocking boto3 SQS I/O to worker threads via asyncio.to_thread.
NEVER includes image bytes or PHI in queue messages — only opaque storage keys and IDs.
"""

from __future__ import annotations

import asyncio
import json
from typing import Any
from uuid import UUID

import boto3
from boto3.exceptions import Boto3Error
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError

from medikiosk.adapters.logging import get_logger
from medikiosk.domain.contracts import DocumentType
from medikiosk.domain.errors import StorageError

log = get_logger(__name__)


class SQSOCRQueueAdapter:
    """SQS-backed asynchronous OCR job dispatcher."""

    def __init__(
        self,
        queue_url: str,
        *,
        region_name: str | None = None,
        client: Any | None = None,
    ) -> None:
        cleaned_url = queue_url.strip()
        if not cleaned_url:
            raise ValueError("SQS queue_url must not be empty")
        self._queue_url = cleaned_url
        if client is not None:
            self._client: Any = client
        else:
            boto_config = Config(
                retries={"total_max_attempts": 3, "mode": "standard"},
                connect_timeout=5,
                read_timeout=10,
            )
            kwargs: dict[str, Any] = {"config": boto_config}
            if region_name:
                kwargs["region_name"] = region_name
            self._client = boto3.client("sqs", **kwargs)
        log.info("sqs_ocr_queue_init")

    async def enqueue(
        self,
        *,
        scan_id: UUID,
        session_id: UUID,
        storage_key: str,
        mime_type: str,
        document_type: DocumentType,
    ) -> str:
        """Dispatch a non-PHI OCR processing reference to SQS."""
        payload = json.dumps(
            {
                "scan_id": str(scan_id),
                "session_id": str(session_id),
                "storage_key": storage_key,
                "mime_type": mime_type,
                "document_type": document_type.value,
            },
            sort_keys=True,
        )
        try:
            message_id = await asyncio.to_thread(self._send_message, payload)
        except (Boto3Error, ClientError, BotoCoreError) as exc:
            log.warning("sqs_ocr_enqueue_failed", error_type=type(exc).__name__)
            raise StorageError("SQS OCR dispatch failed") from exc
        log.info("sqs_ocr_enqueued", scan_id=str(scan_id))
        return message_id

    def _send_message(self, payload: str) -> str:
        response = self._client.send_message(
            QueueUrl=self._queue_url,
            MessageBody=payload,
        )
        return str(response.get("MessageId") or "")
