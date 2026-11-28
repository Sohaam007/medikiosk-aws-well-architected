"""Notification domain contracts for MediVoyage communications."""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class NotificationChannel(str, Enum):
    """Delivery channel for notification dispatch."""

    EMAIL = "email"
    SMS = "sms"
    PUSH = "push"
    IN_APP = "in_app"


class NotificationStatus(str, Enum):
    """Delivery status for a notification message."""

    QUEUED = "queued"
    SENT = "sent"
    FAILED = "failed"


class NotificationMessage(BaseModel):
    """Dispatch payload for patient and provider communications."""

    model_config = ConfigDict(frozen=True)

    notification_id: UUID
    recipient_id: UUID
    channel: NotificationChannel
    subject: str
    body: str
    status: NotificationStatus = NotificationStatus.QUEUED
    created_at: datetime
    sent_at: datetime | None = None
    error_detail: str | None = None
    metadata: dict[str, str] = Field(default_factory=dict)

    def mark_sent(self, sent_at: datetime) -> NotificationMessage:
        """Mark notification as successfully sent."""
        return self.model_copy(
            update={
                "status": NotificationStatus.SENT,
                "sent_at": sent_at,
                "error_detail": None,
            }
        )

    def mark_failed(self, error: str) -> NotificationMessage:
        """Mark notification as failed with error details."""
        return self.model_copy(
            update={
                "status": NotificationStatus.FAILED,
                "error_detail": error,
            }
        )
