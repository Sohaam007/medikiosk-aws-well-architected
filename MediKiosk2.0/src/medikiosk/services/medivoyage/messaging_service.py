"""Secure messaging orchestration service for MediVoyage.

Coordinates:
- Case-anchored asynchronous communication threads.
- Multi-role messaging (patient, provider doctor, coordinator, system).
- Read receipt tracking and unread message counters.
"""

from __future__ import annotations

from datetime import UTC, datetime
from uuid import UUID, uuid4

import structlog

from medikiosk.domain.contracts.medivoyage import (
    Message,
    MessageThread,
)
from medikiosk.ports.medivoyage import (
    MedicalCaseRepository,
    MessagingRepository,
    NotificationPort,
)

log = structlog.get_logger(__name__)


class MessagingService:
    """Orchestrates case communication threads, message delivery, and read receipts."""

    def __init__(
        self,
        messaging_repo: MessagingRepository,
        case_repo: MedicalCaseRepository | None = None,
        notification_port: NotificationPort | None = None,
    ) -> None:
        self._messaging_repo = messaging_repo
        self._case_repo = case_repo
        self._notification_port = notification_port

    async def create_or_get_thread(
        self,
        case_id: UUID,
        subject: str,
        participants: list[UUID],
    ) -> MessageThread:
        """Fetch existing message thread for a case or initialize a new one.

        Args:
            case_id: Parent medical case ID.
            subject: Conversation topic headline.
            participants: List of user IDs authorized to read/post.

        Returns:
            Active MessageThread instance.
        """
        existing = await self._messaging_repo.get_thread_by_case(case_id)
        if existing:
            # Add any missing participant IDs
            combined = list(dict.fromkeys(existing.participants + participants))
            if len(combined) > len(existing.participants):
                updated = existing.model_copy(update={"participants": combined})
                return await self._messaging_repo.save_thread(updated)
            return existing

        now = datetime.now(UTC)
        thread_id = uuid4()
        thread = MessageThread(
            thread_id=thread_id,
            case_id=case_id,
            participants=list(dict.fromkeys(participants)),
            subject=subject.strip(),
            created_at=now,
            last_message_at=now,
            is_archived=False,
        )

        saved = await self._messaging_repo.save_thread(thread)
        log.info("message_thread_created", thread_id=str(thread_id), case_id=str(case_id))
        return saved

    async def send_message(
        self,
        thread_id: UUID,
        sender_id: UUID,
        sender_role: str,
        content: str,
        attachments: list[str] | None = None,
    ) -> Message:
        """Post a new message to a thread and update last activity timestamp.

        Raises:
            ValueError: If thread is not found or content is empty.
        """
        stripped = content.strip()
        if not stripped:
            raise ValueError("Message content cannot be blank")

        thread = await self._messaging_repo.get_thread_by_id(thread_id)
        if not thread:
            raise ValueError(f"Message thread {thread_id} not found")

        if sender_id not in thread.participants and sender_role != "system":
            log.warning(
                "messaging_unauthorized_sender",
                thread_id=str(thread_id),
                sender_id=str(sender_id),
            )
            raise ValueError("Sender is not an authorized participant in this message thread.")

        now = datetime.now(UTC)
        message_id = uuid4()

        message = Message(
            message_id=message_id,
            thread_id=thread_id,
            sender_id=sender_id,
            sender_role=sender_role,
            content=stripped,
            attachments=attachments or [],
            created_at=now,
            is_read=False,
        )

        saved_msg = await self._messaging_repo.save_message(message)
        updated_thread = thread.update_activity(now)
        await self._messaging_repo.save_thread(updated_thread)

        log.info(
            "message_sent",
            message_id=str(message_id),
            thread_id=str(thread_id),
            sender_role=sender_role,
        )
        return saved_msg

    async def get_thread(self, thread_id: UUID) -> MessageThread | None:
        """Fetch message thread by ID."""
        return await self._messaging_repo.get_thread_by_id(thread_id)

    async def get_thread_for_case(self, case_id: UUID) -> MessageThread | None:
        """Fetch message thread anchored to a medical case."""
        return await self._messaging_repo.get_thread_by_case(case_id)

    async def list_messages(self, thread_id: UUID) -> list[Message]:
        """List messages in chronological sequence."""
        return await self._messaging_repo.list_messages_by_thread(thread_id)

    async def mark_as_read(self, thread_id: UUID, reader_id: UUID) -> int:
        """Mark unread messages in a thread as read for a given participant."""
        return await self._messaging_repo.mark_thread_messages_read(thread_id, reader_id)
