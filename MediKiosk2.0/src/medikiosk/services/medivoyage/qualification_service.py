"""AI-assisted clinical qualification service for MediVoyage.

Performs:
1. Completeness validation across clinical descriptions, preferences, and vaulted documents.
2. Clinical urgency scoring and emergency travel risk triage.
3. Cross-border travel feasibility assessment.
4. Anonymized CaseBrief synthesis for provider matching without PHI egress.
"""

from __future__ import annotations

from datetime import UTC, datetime
from uuid import UUID, uuid4

import structlog

from medikiosk.domain.contracts.medivoyage import (
    CaseBrief,
    CaseStatus,
    CompletenessAssessment,
    FeasibilityAssessment,
    MedicalCase,
    MedicalDocument,
    QualificationResult,
    UrgencyAssessment,
    UrgencyLevel,
)
from medikiosk.ports.medivoyage import (
    MedicalCaseRepository,
    MedicalRecordVaultPort,
    QualificationEnginePort,
)

log = structlog.get_logger(__name__)


class QualificationService:
    """Orchestrates clinical qualification, urgency triage, and brief generation."""

    def __init__(
        self,
        case_repo: MedicalCaseRepository,
        vault_port: MedicalRecordVaultPort | None = None,
        qualification_engine: QualificationEnginePort | None = None,
    ) -> None:
        self._case_repo = case_repo
        self._vault_port = vault_port
        self._engine = qualification_engine

    def assess_completeness(
        self, case: MedicalCase, docs: list[MedicalDocument] | None = None
    ) -> CompletenessAssessment:
        """Check completeness of clinical information and uploaded records."""
        missing: list[str] = []
        details: dict[str, bool] = {}

        has_description = len(case.condition_description.strip()) >= 20
        details["sufficient_description"] = has_description
        if not has_description:
            missing.append("Detailed condition description (at least 20 characters)")

        has_destinations = len(case.preferred_destinations) > 0
        details["preferred_destinations"] = has_destinations
        if not has_destinations:
            missing.append("At least one preferred destination country")

        has_budget = case.budget_range is not None and case.budget_range.max_amount > 0
        details["budget_range"] = has_budget
        if not has_budget:
            missing.append("Budget parameters and currency")

        attached_count = len(docs) if docs is not None else len(case.document_ids)
        has_records = attached_count > 0
        details["medical_records"] = has_records
        if not has_records:
            missing.append("Supporting medical records, lab reports, or imaging scans")

        points = sum(1 for v in details.values() if v)
        total_checks = len(details)
        score = round(points / total_checks, 2)
        is_complete = score >= 0.75

        return CompletenessAssessment(
            score=score,
            is_complete=is_complete,
            missing_items=missing,
            details=details,
        )

    def score_urgency(
        self, case: MedicalCase, docs: list[MedicalDocument] | None = None
    ) -> UrgencyAssessment:
        """Evaluate triage urgency based on clinical descriptions and symptom keywords."""
        desc_lower = case.condition_description.lower()
        flags: list[str] = []

        emergency_keywords = [
            "acute infarction",
            "active bleeding",
            "unstable angina",
            "stroke",
            "severe hemorrhage",
            "aneurysm rupture",
        ]
        urgent_keywords = [
            "severe pain",
            "malignant",
            "tumor",
            "rapidly worsening",
            "bypass",
            "coronary",
            "biopsy required",
        ]
        soon_keywords = [
            "moderate pain",
            "joint replacement",
            "cataract progressing",
            "knee arthroplasty",
            "disc herniation",
        ]

        for kw in emergency_keywords:
            if kw in desc_lower:
                flags.append(f"Emergency symptom keyword: {kw}")

        for kw in urgent_keywords:
            if kw in desc_lower:
                flags.append(f"Urgent clinical keyword: {kw}")

        for kw in soon_keywords:
            if kw in desc_lower:
                flags.append(f"Time-sensitive keyword: {kw}")

        if any("Emergency" in f for f in flags) or case.urgency_level == UrgencyLevel.EMERGENCY:
            urgency_level = UrgencyLevel.EMERGENCY
            score = 1.0
            rationale = "Immediate emergency stabilization required before international travel."
        elif any("Urgent" in f for f in flags) or case.urgency_level == UrgencyLevel.URGENT:
            urgency_level = UrgencyLevel.URGENT
            score = 0.8
            rationale = "Time-sensitive clinical condition requiring expedited provider review."
        elif any("Time-sensitive" in f for f in flags) or case.urgency_level == UrgencyLevel.SOON:
            urgency_level = UrgencyLevel.SOON
            score = 0.5
            rationale = "Scheduled intervention advised within upcoming 4 to 8 weeks."
        else:
            urgency_level = UrgencyLevel.ROUTINE
            score = 0.2
            rationale = "Elective procedure suitable for standard coordination timeline."

        return UrgencyAssessment(
            urgency_level=urgency_level,
            urgency_score=score,
            clinical_flags=flags,
            rationale=rationale,
        )

    def check_feasibility(
        self, case: MedicalCase, urgency: UrgencyAssessment | None = None
    ) -> FeasibilityAssessment:
        """Determine cross-border travel safety and logistical feasibility."""
        notes: list[str] = []
        status = "feasible"
        travel_clearance = True

        effective_urgency = urgency.urgency_level if urgency else case.urgency_level
        if effective_urgency == UrgencyLevel.EMERGENCY:
            status = "not_recommended"
            travel_clearance = False
            notes.append("Active emergency condition contraindicates commercial air travel.")

        if not case.preferred_destinations:
            notes.append("No destination selected yet; broad provider matching required.")

        if case.budget_range and case.budget_range.max_amount < 500:
            notes.append("Budget may be below average international treatment costs.")

        return FeasibilityAssessment(
            status=status,
            travel_clearance_advised=travel_clearance,
            notes=notes,
        )

    def generate_case_brief(
        self, case: MedicalCase, docs: list[MedicalDocument] | None = None
    ) -> CaseBrief:
        """Synthesize an anonymized structured clinical brief for provider matching."""
        brief_id = uuid4()

        urgency_assessment = self.score_urgency(case, docs)
        recommendations = [f"Specialist consultation in {case.treatment_category}"]
        if "cardio" in case.treatment_category.lower():
            recommendations.append("Echocardiogram and cardiac catheterization evaluation")
        elif "ortho" in case.treatment_category.lower():
            recommendations.append("Weight-bearing MRI/X-ray evaluation and mobility plan")
        elif "onco" in case.treatment_category.lower():
            recommendations.append("Histopathology review and staging assessment")

        findings = [
            f"Presenting category: {case.treatment_category}",
            f"Urgency assessment: {urgency_assessment.urgency_level.value}",
        ]
        if urgency_assessment.clinical_flags:
            findings.extend(urgency_assessment.clinical_flags)
        if docs:
            findings.append(f"Attached diagnostic documents: {len(docs)} file(s)")

        summary = (
            f"Patient seeking {case.treatment_category} care. "
            f"Target timeline: {case.preferred_timeline or 'Flexible'}. "
            f"Clinical priority: {urgency_assessment.urgency_level.value}."
        )

        return CaseBrief(
            brief_id=brief_id,
            primary_condition=case.treatment_category,
            icd10_code=None,
            urgency=urgency_assessment.urgency_level,
            recommended_procedures=recommendations,
            key_clinical_findings=findings,
            patient_age_group="adult",
            patient_gender=None,
            patient_country_of_origin=None,
            summary_text=summary,
        )

    async def qualify_case(self, case_id: UUID) -> QualificationResult:
        """Run the end-to-end qualification pipeline for a submitted case.

        Args:
            case_id: Target case ID.

        Returns:
            QualificationResult summarizing completeness, urgency, and feasibility.

        Raises:
            ValueError: If case not found.
        """
        case = await self._case_repo.get_by_id(case_id)
        if not case:
            raise ValueError(f"Medical case {case_id} not found")

        # Fetch attached vaulted documents if vault is available
        docs: list[MedicalDocument] = []
        if self._vault_port:
            for doc_id in case.document_ids:
                meta = await self._vault_port.get_document_metadata(doc_id)
                if meta:
                    docs.append(meta)

        # Use external engine if provided, otherwise run local deterministic heuristic
        if self._engine:
            result = await self._engine.qualify_case(case, docs)
            brief = await self._engine.generate_case_brief(case, docs)
            result = result.model_copy(update={"case_brief": brief})
        else:
            completeness = self.assess_completeness(case, docs)
            urgency = self.score_urgency(case, docs)
            feasibility = self.check_feasibility(case, urgency=urgency)
            brief = self.generate_case_brief(case, docs)

            is_qualified = (
                completeness.is_complete
                and feasibility.travel_clearance_advised
                and urgency.urgency_level != UrgencyLevel.EMERGENCY
            )
            result = QualificationResult(
                case_id=case_id,
                is_qualified=is_qualified,
                completeness=completeness,
                urgency=urgency,
                feasibility=feasibility,
                case_brief=brief,
                evaluated_at=datetime.now(UTC),
            )

        # Update case with brief and advance status
        now = datetime.now(UTC)
        updated_case = case.model_copy(update={"case_brief": result.case_brief, "updated_at": now})

        if case.status == CaseStatus.SUBMITTED:
            # Move to QUALIFYING and then to QUALIFIED or back to SUBMITTED
            updated_case = updated_case.transition_to(CaseStatus.QUALIFYING, updated_at=now)
            if result.is_qualified:
                updated_case = updated_case.transition_to(CaseStatus.QUALIFIED, updated_at=now)
            else:
                updated_case = updated_case.transition_to(CaseStatus.SUBMITTED, updated_at=now)

        await self._case_repo.save(updated_case)
        log.info(
            "case_qualification_completed",
            case_id=str(case_id),
            is_qualified=result.is_qualified,
            urgency=result.urgency.urgency_level.value,
        )
        return result
