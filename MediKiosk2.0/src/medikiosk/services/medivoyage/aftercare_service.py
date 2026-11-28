"""Post-treatment aftercare and recovery orchestration service for MediVoyage.

Coordinates:
- Structured recovery plan and discharge summary integration.
- Prescription medication adherence logging.
- Scheduled clinical follow-up milestones (Day 7, Day 30, Day 90).
- Final case completion state machine transitions.
"""

from __future__ import annotations

from datetime import UTC, datetime
from uuid import UUID, uuid4

import structlog

from medikiosk.domain.contracts.medivoyage import (
    AftercarePlan,
    CaseStatus,
    FollowUpMilestone,
    MedicalCase,
    MedicationItem,
)
from medikiosk.ports.medivoyage import (
    AftercareRepository,
    MedicalCaseRepository,
    NotificationPort,
)

log = structlog.get_logger(__name__)


class AftercareService:
    """Orchestrates post-discharge clinical follow-ups, recovery milestones, and medication logs."""

    def __init__(
        self,
        aftercare_repo: AftercareRepository,
        case_repo: MedicalCaseRepository,
        notification_port: NotificationPort | None = None,
    ) -> None:
        self._aftercare_repo = aftercare_repo
        self._case_repo = case_repo
        self._notification_port = notification_port

    def _generate_default_milestones(self) -> list[FollowUpMilestone]:
        """Generate standardized clinical follow-up checkpoints."""
        return [
            FollowUpMilestone(
                milestone_id="ms_day_7",
                title="Day 7 Post-Op Remote Health Check-in",
                target_days_post_op=7,
                milestone_type="remote_checkin",
                status="pending",
            ),
            FollowUpMilestone(
                milestone_id="ms_day_30",
                title="Day 30 Virtual Review with Operating Surgeon",
                target_days_post_op=30,
                milestone_type="teleconsultation",
                status="pending",
            ),
            FollowUpMilestone(
                milestone_id="ms_day_90",
                title="Day 90 Full Rehabilitation & Recovery Milestone",
                target_days_post_op=90,
                milestone_type="local_lab_test",
                status="pending",
            ),
        ]

    async def create_aftercare_plan(
        self,
        case_id: UUID,
        patient_id: UUID,
        provider_id: UUID,
        discharge_summary: str,
        medications: list[MedicationItem] | None = None,
        follow_up_schedule: list[FollowUpMilestone] | None = None,
        emergency_contact_instructions: str = (
            "Contact provider 24/7 emergency hotline or local emergency services."
        ),
    ) -> AftercarePlan:
        """Create a new post-discharge aftercare recovery plan.

        Args:
            case_id: Medical case ID.
            patient_id: Patient account ID.
            provider_id: Hospital/clinic ID.
            discharge_summary: Clinical discharge summary notes.
            medications: Post-treatment prescribed medication list.
            follow_up_schedule: Recovery checkpoints and milestones.
            emergency_contact_instructions: Rapid escalation instructions.

        Returns:
            Saved AftercarePlan domain contract.

        Raises:
            ValueError: If medical case is not found.
        """
        case = await self._case_repo.get_by_id(case_id)
        if not case:
            raise ValueError(f"Medical case {case_id} not found")

        now = datetime.now(UTC)
        plan_id = uuid4()
        milestones = follow_up_schedule or self._generate_default_milestones()

        plan = AftercarePlan(
            plan_id=plan_id,
            case_id=case_id,
            patient_id=patient_id,
            provider_id=provider_id,
            discharge_summary=discharge_summary.strip(),
            medications=medications or [],
            follow_up_schedule=milestones,
            emergency_contact_instructions=emergency_contact_instructions.strip(),
            created_at=now,
            updated_at=now,
        )

        saved = await self._aftercare_repo.save(plan)

        # Advance case status if currently in DISCHARGED stage
        if case.status == CaseStatus.DISCHARGED:
            updated_case = case.transition_to(CaseStatus.AFTERCARE, updated_at=now)
            await self._case_repo.save(updated_case)

        log.info("aftercare_plan_created", plan_id=str(plan_id), case_id=str(case_id))
        return saved

    async def get_plan_by_id(self, plan_id: UUID) -> AftercarePlan | None:
        """Fetch aftercare plan by plan ID."""
        return await self._aftercare_repo.get_by_id(plan_id)

    async def get_plan_by_case(self, case_id: UUID) -> AftercarePlan | None:
        """Fetch aftercare plan for a case."""
        return await self._aftercare_repo.get_by_case(case_id)

    async def log_medication_intake(
        self, plan_id: UUID, medication_id: str, date_iso: str | None = None
    ) -> AftercarePlan:
        """Record patient confirmation of medication dose."""
        plan = await self._aftercare_repo.get_by_id(plan_id)
        if not plan:
            raise ValueError(f"Aftercare plan {plan_id} not found")

        today_str = date_iso or datetime.now(UTC).strftime("%Y-%m-%d")
        updated_meds: list[MedicationItem] = []

        for med in plan.medications:
            if med.medication_id == medication_id:
                new_logs = list(dict.fromkeys([*med.taken_log, today_str]))
                updated_meds.append(med.model_copy(update={"taken_log": new_logs}))
            else:
                updated_meds.append(med)

        now = datetime.now(UTC)
        updated = plan.model_copy(update={"medications": updated_meds, "updated_at": now})
        saved = await self._aftercare_repo.save(updated)
        log.info("medication_intake_logged", plan_id=str(plan_id), med_id=medication_id)
        return saved

    async def complete_milestone(
        self, plan_id: UUID, milestone_id: str, notes: str | None = None
    ) -> AftercarePlan:
        """Mark a follow-up milestone as completed."""
        plan = await self._aftercare_repo.get_by_id(plan_id)
        if not plan:
            raise ValueError(f"Aftercare plan {plan_id} not found")

        now = datetime.now(UTC)
        updated_ms: list[FollowUpMilestone] = []

        for ms in plan.follow_up_schedule:
            if ms.milestone_id == milestone_id:
                updated_ms.append(
                    ms.model_copy(
                        update={
                            "status": "completed",
                            "completed_at": now,
                            "notes": notes or ms.notes,
                        }
                    )
                )
            else:
                updated_ms.append(ms)

        updated = plan.model_copy(update={"follow_up_schedule": updated_ms, "updated_at": now})
        saved = await self._aftercare_repo.save(updated)
        log.info("aftercare_milestone_completed", plan_id=str(plan_id), milestone_id=milestone_id)
        return saved

    async def complete_recovery(self, case_id: UUID) -> MedicalCase:
        """Transition case from AFTERCARE to COMPLETED."""
        case = await self._case_repo.get_by_id(case_id)
        if not case:
            raise ValueError(f"Medical case {case_id} not found")

        now = datetime.now(UTC)
        updated_case = case.transition_to(CaseStatus.COMPLETED, updated_at=now)
        saved = await self._case_repo.save(updated_case)
        log.info("case_fully_completed", case_id=str(case_id))
        return saved
