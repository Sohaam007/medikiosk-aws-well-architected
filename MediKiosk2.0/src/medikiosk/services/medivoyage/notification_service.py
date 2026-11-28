"""Multi-channel notification orchestration service for MediVoyage.

Coordinates:
- Dispatch across Email, SMS, Push, and In-App notification channels.
- Event-driven templating for key journey milestones:
  - Case submission and qualification
  - Quote receipt and acceptance
  - Booking confirmation and deposit receipt
  - Teleconsultation scheduling
  - Post-discharge recovery reminders
"""

from __future__ import annotations

from datetime import UTC, datetime
from typing import ClassVar
from uuid import UUID, uuid4

import structlog

from medikiosk.domain.contracts.medivoyage import (
    NotificationChannel,
    NotificationMessage,
    NotificationStatus,
)
from medikiosk.ports.medivoyage import NotificationPort

log = structlog.get_logger(__name__)


class NotificationService:
    """Orchestrates multi-channel notification dispatch and templated milestone messages."""

    TEMPLATES: ClassVar[dict[str, tuple[str, str]]] = {
        "case_submitted": (
            "MediVoyage: Case Submitted Successfully",
            "Your cross-border medical case (ID: {case_id}) has been submitted for clinical "
            "review.",
        ),
        "case_qualified": (
            "MediVoyage: Case Review & Qualification Completed",
            "Your case has been clinically qualified. We are now matching top accredited "
            "international hospitals.",
        ),
        "quote_received": (
            "MediVoyage: New Treatment Package Quote Received",
            "You have received a new itemized package quote from {provider_name} "
            "({total_amount} {currency}).",
        ),
        "booking_confirmed": (
            "MediVoyage: Treatment Booking Confirmed",
            "Your treatment booking has been confirmed! Please review your pre-travel "
            "preparation checklist.",
        ),
        "consultation_scheduled": (
            "MediVoyage: Teleconsultation Scheduled",
            "Your virtual consultation with Dr. {doctor_name} is scheduled for {scheduled_at}.",
        ),
        "aftercare_reminder": (
            "MediVoyage Care Reminder: {milestone_title}",
            "It is time for your scheduled recovery milestone: {milestone_title}. "
            "Instructions: {instructions}",
        ),
    }

    def __init__(self, notification_port: NotificationPort) -> None:
        self._notification_port = notification_port

    async def send_notification(
        self,
        recipient_id: UUID,
        channel: NotificationChannel,
        subject: str,
        body: str,
        metadata: dict[str, str] | None = None,
    ) -> NotificationMessage:
        """Dispatch a notification message via the designated channel.

        Args:
            recipient_id: Target user ID (patient or provider).
            channel: Delivery channel (email, sms, push, in_app).
            subject: Notification title.
            body: Notification body text.
            metadata: Contextual operational metadata.

        Returns:
            Dispatched NotificationMessage contract.
        """
        now = datetime.now(UTC)
        notification_id = uuid4()

        message = NotificationMessage(
            notification_id=notification_id,
            recipient_id=recipient_id,
            channel=channel,
            subject=subject.strip(),
            body=body.strip(),
            status=NotificationStatus.QUEUED,
            created_at=now,
            sent_at=None,
            error_detail=None,
            metadata=metadata or {},
        )

        sent = await self._notification_port.send_notification(message)
        log.info(
            "notification_dispatched",
            notification_id=str(notification_id),
            recipient_id=str(recipient_id),
            channel=channel.value,
            status=sent.status.value,
        )
        return sent

    async def notify_event(
        self,
        event_name: str,
        recipient_id: UUID,
        channel: NotificationChannel,
        context: dict[str, str],
    ) -> NotificationMessage:
        """Render a templated notification and dispatch it.

        Raises:
            ValueError: If event template is unknown.
        """
        if event_name not in self.TEMPLATES:
            raise ValueError(f"Unknown notification event template: '{event_name}'")

        tmpl_subject, tmpl_body = self.TEMPLATES[event_name]
        try:
            subject = tmpl_subject.format(**context)
            body = tmpl_body.format(**context)
        except KeyError as e:
            raise ValueError(
                f"Missing required context key '{e.args[0]}' for event '{event_name}'"
            ) from e

        return await self.send_notification(
            recipient_id=recipient_id,
            channel=channel,
            subject=subject,
            body=body,
            metadata={"event_name": event_name, **context},
        )

    async def list_notifications(self, recipient_id: UUID) -> list[NotificationMessage]:
        """List notifications sent or queued for a recipient."""
        return await self._notification_port.list_by_recipient(recipient_id)

    async def get_notification(self, notification_id: UUID) -> NotificationMessage | None:
        """Fetch notification by ID."""
        return await self._notification_port.get_by_id(notification_id)
