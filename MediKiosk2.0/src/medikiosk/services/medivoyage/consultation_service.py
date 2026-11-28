"""Teleconsultation and clinical meeting orchestration service for MediVoyage.

Coordinates:
- Doctor-patient consultation scheduling across time zones.
- Deterministic WebRTC video room URL generation for secure clinical meetings.
- Clinical notes capture (doctor observations and AI meeting summaries).
- Lifecycle state transitions and synchronization with parent case records.
"""

from __future__ import annotations

from datetime import UTC, datetime
from uuid import UUID, uuid4

import structlog

from medikiosk.domain.contracts.medivoyage import (
    CaseStatus,
    Consultation,
    ConsultationMode,
    ConsultationStatus,
)
from medikiosk.ports.medivoyage import (
    ConsultationRepository,
    MedicalCaseRepository,
    NotificationPort,
)

log = structlog.get_logger(__name__)


class ConsultationService:
    """Orchestrates virtual teleconsultation lifecycle and clinical session notes."""

    def __init__(
        self,
        consultation_repo: ConsultationRepository,
        case_repo: MedicalCaseRepository,
        notification_port: NotificationPort | None = None,
        base_meet_url: str = "https://meet.medivoyage.org/rooms",
    ) -> None:
        self._consultation_repo = consultation_repo
        self._case_repo = case_repo
        self._notification_port = notification_port
        self._base_meet_url = base_meet_url.rstrip("/")

    async def schedule_consultation(
        self,
        case_id: UUID,
        patient_id: UUID,
        doctor_id: UUID,
        provider_id: UUID,
        scheduled_at: datetime,
        mode: ConsultationMode = ConsultationMode.VIDEO,
        duration_minutes: int = 30,
    ) -> Consultation:
        """Schedule a new teleconsultation session.

        Args:
            case_id: Medical case ID.
            patient_id: Patient account ID.
            doctor_id: Doctor profile ID.
            provider_id: Hospital/clinic ID.
            scheduled_at: Scheduled UTC start time.
            mode: Consultation modality (video, audio, in-person).
            duration_minutes: Scheduled session duration.

        Returns:
            Saved Consultation contract with room session URL.

        Raises:
            ValueError: If medical case is not found.
        """
        case = await self._case_repo.get_by_id(case_id)
        if not case:
            raise ValueError(f"Medical case {case_id} not found")

        now = datetime.now(UTC)
        consultation_id = uuid4()
        session_url = (
            f"{self._base_meet_url}/{consultation_id}"
            if mode in {ConsultationMode.VIDEO, ConsultationMode.AUDIO}
            else None
        )

        consultation = Consultation(
            consultation_id=consultation_id,
            case_id=case_id,
            patient_id=patient_id,
            doctor_id=doctor_id,
            provider_id=provider_id,
            mode=mode,
            status=ConsultationStatus.SCHEDULED,
            scheduled_at=scheduled_at,
            duration_minutes=duration_minutes,
            session_url=session_url,
            recording_ref=None,
            ai_notes=None,
            doctor_notes=None,
            prescription_ref=None,
            created_at=now,
            updated_at=now,
        )

        saved = await self._consultation_repo.save(consultation)

        # Advance case status if currently in BOOKED stage
        if case.status == CaseStatus.BOOKED:
            updated_case = case.transition_to(CaseStatus.CONSULTATION_SCHEDULED, updated_at=now)
            await self._case_repo.save(updated_case)

        log.info(
            "consultation_scheduled",
            consultation_id=str(consultation_id),
            case_id=str(case_id),
            doctor_id=str(doctor_id),
            mode=mode.value,
        )
        return saved

    async def start_consultation(self, consultation_id: UUID) -> Consultation:
        """Mark consultation as in-progress."""
        consultation = await self._consultation_repo.get_by_id(consultation_id)
        if not consultation:
            raise ValueError(f"Consultation {consultation_id} not found")

        now = datetime.now(UTC)
        updated = consultation.transition_to(ConsultationStatus.IN_PROGRESS, timestamp=now)
        saved = await self._consultation_repo.save(updated)
        log.info("consultation_started", consultation_id=str(consultation_id))
        return saved

    async def complete_consultation(
        self,
        consultation_id: UUID,
        doctor_notes: str | None = None,
        ai_notes: str | None = None,
        prescription_ref: str | None = None,
    ) -> Consultation:
        """Complete consultation and record doctor/AI clinical observations."""
        consultation = await self._consultation_repo.get_by_id(consultation_id)
        if not consultation:
            raise ValueError(f"Consultation {consultation_id} not found")

        now = datetime.now(UTC)
        current = consultation
        if current.status == ConsultationStatus.SCHEDULED:
            current = current.transition_to(ConsultationStatus.IN_PROGRESS, timestamp=now)
        completed = current.transition_to(ConsultationStatus.COMPLETED, timestamp=now)
        final_consultation = completed.model_copy(
            update={
                "doctor_notes": doctor_notes or completed.doctor_notes,
                "ai_notes": ai_notes or completed.ai_notes,
                "prescription_ref": prescription_ref or completed.prescription_ref,
                "updated_at": now,
            }
        )

        saved = await self._consultation_repo.save(final_consultation)

        # Update case status if in CONSULTATION_SCHEDULED
        case = await self._case_repo.get_by_id(consultation.case_id)
        if case and case.status == CaseStatus.CONSULTATION_SCHEDULED:
            updated_case = case.transition_to(CaseStatus.CONSULTATION_COMPLETED, updated_at=now)
            await self._case_repo.save(updated_case)

        log.info("consultation_completed", consultation_id=str(consultation_id))
        return saved

    async def cancel_consultation(self, consultation_id: UUID) -> Consultation:
        """Cancel consultation session."""
        consultation = await self._consultation_repo.get_by_id(consultation_id)
        if not consultation:
            raise ValueError(f"Consultation {consultation_id} not found")

        now = datetime.now(UTC)
        cancelled = consultation.transition_to(ConsultationStatus.CANCELLED, timestamp=now)
        saved = await self._consultation_repo.save(cancelled)
        log.info("consultation_cancelled", consultation_id=str(consultation_id))
        return saved

    async def get_consultation(self, consultation_id: UUID) -> Consultation | None:
        """Fetch consultation by ID."""
        return await self._consultation_repo.get_by_id(consultation_id)

    async def list_by_case(self, case_id: UUID) -> list[Consultation]:
        """List consultations for a case."""
        return await self._consultation_repo.list_by_case(case_id)

    async def list_by_patient(self, patient_id: UUID) -> list[Consultation]:
        """List consultations for a patient."""
        return await self._consultation_repo.list_by_patient(patient_id)

    async def list_by_doctor(self, doctor_id: UUID) -> list[Consultation]:
        """List consultations for a doctor."""
        return await self._consultation_repo.list_by_doctor(doctor_id)
