"""Port definition for asynchronous OCR job dispatch."""

from __future__ import annotations

from typing import Protocol, runtime_checkable
from uuid import UUID

from medikiosk.domain.contracts import DocumentType


@runtime_checkable
class OCRQueuePort(Protocol):
    """Abstract queue interface for dispatching stored scans to async OCR workers."""

    async def enqueue(
        self,
        *,
        scan_id: UUID,
        session_id: UUID,
        storage_key: str,
        mime_type: str,
        document_type: DocumentType,
    ) -> str:
        """Enqueue a stored document scan and return the broker message ID."""
        ...
