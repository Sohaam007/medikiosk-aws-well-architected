"""Secure messaging domain contracts for MediVoyage."""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class SenderRole(str, Enum):
    """Authorized role of message sender."""

    PATIENT = "patient"
    PROVIDER_DOCTOR = "provider_doctor"
    PROVIDER_COORDINATOR = "provider_coordinator"
    MEDIVOYAGE_COORDINATOR = "medivoyage_coordinator"
    SYSTEM = "system"


class Message(BaseModel):
    """Single message within a case consultation thread."""

    model_config = ConfigDict(frozen=True)

    message_id: UUID
    thread_id: UUID
    sender_id: UUID
    sender_role: str  # e.g. SenderRole or legacy string representation
    content: str
    attachments: list[str] = Field(default_factory=list)
    created_at: datetime
    is_read: bool = False

    def mark_read(self) -> Message:
        """Return a read copy of the message."""
        return self.model_copy(update={"is_read": True})


class MessageThread(BaseModel):
    """Case-anchored message thread between patient and provider team."""

    model_config = ConfigDict(frozen=True)

    thread_id: UUID
    case_id: UUID
    participants: list[UUID] = Field(default_factory=list)
    subject: str
    created_at: datetime
    last_message_at: datetime
    is_archived: bool = False

    def archive(self) -> MessageThread:
        """Mark thread as archived."""
        return self.model_copy(update={"is_archived": True})

    def update_activity(self, timestamp: datetime) -> MessageThread:
        """Update last message timestamp."""
        return self.model_copy(update={"last_message_at": timestamp})
