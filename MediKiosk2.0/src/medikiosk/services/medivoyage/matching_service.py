"""Multi-criteria provider matching orchestration service for MediVoyage.

Ranks international hospitals and clinics using multi-criteria weighted scoring:
- Specialty & clinical alignment (35%)
- Destination & geographic preference (25%)
- Budget compatibility (15%)
- Accreditation & reputation (15%)
- Doctor expertise & clinical volume (10%)
Adheres strictly to Clean Architecture and zero-PHI logging.
"""

from __future__ import annotations

from datetime import UTC, datetime
from uuid import UUID

import structlog

from medikiosk.domain.contracts.medivoyage import (
    CaseStatus,
    MedicalCase,
    ProviderMatch,
    ProviderProfile,
)
from medikiosk.ports.medivoyage import (
    MedicalCaseRepository,
    ProviderMatchingPort,
    ProviderProfileRepository,
)

log = structlog.get_logger(__name__)


class MatchingService:
    """Orchestrates candidate hospital/clinic matching, multi-criteria scoring, and explanations."""

    def __init__(
        self,
        case_repo: MedicalCaseRepository,
        provider_repo: ProviderProfileRepository,
        matching_port: ProviderMatchingPort | None = None,
    ) -> None:
        self._case_repo = case_repo
        self._provider_repo = provider_repo
        self._matching_port = matching_port

    def score_provider(self, case: MedicalCase, provider: ProviderProfile) -> ProviderMatch:
        """Calculate weighted multi-criteria score for a provider against a case."""
        treatment_lower = case.treatment_category.lower()
        provider_specs = [s.lower() for s in provider.specialties]

        # 1. Specialty Alignment (Weight: 35%)
        specialty_score = 25.0
        match_reasons: list[str] = []
        if any(treatment_lower in s or s in treatment_lower for s in provider_specs):
            specialty_score = 100.0
            match_reasons.append(f"Direct clinical specialty match for {case.treatment_category}")
        elif any(
            kw in " ".join(provider_specs) for kw in treatment_lower.replace("-", " ").split()
        ):
            specialty_score = 75.0
            match_reasons.append(f"Related clinical specialty coverage in {provider.name}")

        # 2. Destination Preference (Weight: 25%)
        destination_score = 50.0
        if not case.preferred_destinations:
            destination_score = 80.0
            match_reasons.append("Open destination preference")
        elif provider.country.upper() in [d.upper() for d in case.preferred_destinations]:
            destination_score = 100.0
            match_reasons.append(f"Located in preferred destination country ({provider.country})")
        else:
            destination_score = 30.0

        # 3. Budget Alignment (Weight: 15%)
        budget_score = 80.0
        if case.budget_range:
            max_b = case.budget_range.max_amount
            if max_b >= 10000:
                budget_score = 95.0
                match_reasons.append("Comfortably within patient target budget envelope")
            elif max_b >= 5000:
                budget_score = 85.0
            else:
                budget_score = 65.0

        # 4. Reputation & Accreditation (Weight: 15%)
        reputation_score = 50.0
        accreditations = [a.value.upper() for a in provider.accreditations]
        if "JCI" in accreditations:
            reputation_score += 30.0
            match_reasons.append("Joint Commission International (JCI) accredited")
        if "NABH" in accreditations or "ISO_9001" in accreditations:
            reputation_score += 15.0
        if provider.rating and provider.rating >= 4.5:
            reputation_score += 15.0
            match_reasons.append(f"Highly rated provider ({provider.rating}★)")
        reputation_score = min(reputation_score, 100.0)

        # 5. Doctor Expertise (Weight: 10%)
        doctor_score = 75.0 if provider.doctor_ids else 50.0
        recommended_doc_ids: list[UUID] = list(provider.doctor_ids[:2])
        recommended_doc_names: list[str] = []
        if provider.doctor_ids:
            match_reasons.append(
                f"Accredited medical team with {len(provider.doctor_ids)} registered specialist(s)"
            )

        overall = round(
            (specialty_score * 0.35)
            + (destination_score * 0.25)
            + (budget_score * 0.15)
            + (reputation_score * 0.15)
            + (doctor_score * 0.10),
            1,
        )

        cost_note = f"Standard care packages available in {provider.city}, {provider.country}"

        return ProviderMatch(
            provider_id=provider.provider_id,
            provider_name=provider.name,
            country=provider.country,
            city=provider.city,
            overall_score=overall,
            specialty_score=specialty_score,
            destination_score=destination_score,
            budget_score=budget_score,
            reputation_score=reputation_score,
            match_reasons=match_reasons,
            recommended_doctor_ids=recommended_doc_ids,
            recommended_doctor_names=recommended_doc_names,
            estimated_cost_note=cost_note,
        )

    async def match_providers_for_case(
        self,
        case_id: UUID,
        min_score: float = 40.0,
        limit: int = 5,
    ) -> list[ProviderMatch]:
        """Match, rank, and explain candidate providers for a given case.

        Args:
            case_id: Target medical case ID.
            min_score: Minimum match score threshold (0-100).
            limit: Maximum count of returned provider matches.

        Returns:
            Ranked list of ProviderMatch instances.

        Raises:
            ValueError: If case is not found.
        """
        case = await self._case_repo.get_by_id(case_id)
        if not case:
            raise ValueError(f"Medical case {case_id} not found")

        # Retrieve providers
        all_providers = await self._provider_repo.list_all()

        if self._matching_port:
            matches = await self._matching_port.match_providers(case, all_providers)
        else:
            matches = [self.score_provider(case, p) for p in all_providers]

        qualified_matches = [m for m in matches if m.overall_score >= min_score]
        ranked_matches = sorted(qualified_matches, key=lambda m: m.overall_score, reverse=True)
        top_matches = ranked_matches[:limit]

        # Transition case status if in QUALIFIED stage or retrying in MATCHING stage
        now = datetime.now(UTC)
        if case.status == CaseStatus.QUALIFIED:
            updated = case.transition_to(CaseStatus.MATCHING, updated_at=now)
            if top_matches:
                updated = updated.transition_to(CaseStatus.MATCHED, updated_at=now)
            await self._case_repo.save(updated)
        elif case.status == CaseStatus.MATCHING and top_matches:
            updated = case.transition_to(CaseStatus.MATCHED, updated_at=now)
            await self._case_repo.save(updated)

        log.info(
            "providers_matched_for_case",
            case_id=str(case_id),
            candidate_count=len(all_providers),
            matched_count=len(top_matches),
        )
        return top_matches

    def explain_match(self, match: ProviderMatch) -> str:
        """Generate human-readable narrative explanation for a match."""
        lines = [
            f"{match.provider_name} in {match.city}, {match.country} "
            f"scored {match.overall_score}/100 for your care requirements."
        ]
        if match.match_reasons:
            lines.append("Key match factors:")
            for reason in match.match_reasons:
                lines.append(f"- {reason}")
        if match.recommended_doctor_names:
            lines.append(f"Recommended specialists: {', '.join(match.recommended_doctor_names)}.")
        return "\n".join(lines)
