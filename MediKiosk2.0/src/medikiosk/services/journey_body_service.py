"""Journey Body Service: coordinates organ selection, report intelligence, and FHIR observations.

Integrates Lane A (Organ Registry), Lane D (Report Analyzer), and Lane F (Journey Integration).
Clinical non-negotiables:
- Pure coordination; clinician review remains authoritative.
- Never logs PHI.
- Generates valid HL7 FHIR R4 Observations with standard LOINC codes.
"""

from __future__ import annotations

from typing import Any
from uuid import UUID, uuid4

import structlog
from pydantic import BaseModel

from medikiosk.domain.contracts.organ_registry import OrganDefinition, OrganRegistryContract
from medikiosk.domain.fhir.organ_observation import build_fhir_organ_observation_bundle
from medikiosk.domain.report_analyzer import ReportAnalyzer

log = structlog.get_logger(__name__)


class OrganIntakePrefill(BaseModel):
    """Pre-filled clinical presentation and routing based on selected anatomical organ."""

    organ_id: str
    organ_name_en: str
    organ_name_hi: str
    system: str
    recommended_specialist: str
    chief_complaint_en: str
    chief_complaint_hi: str
    related_symptoms_en: list[str]
    red_flag_warnings: list[str]


class JourneyBodyCorrelationResult(BaseModel):
    """Unified body journey correlation combining selected organs and report findings."""

    session_id: str | None = None
    selected_organ_ids: list[str]
    affected_organ_ids: list[str]
    matched_specialists: list[str]
    critical_veto_present: bool
    emergency_guidance: str | None = None
    prefills: list[OrganIntakePrefill]
    fhir_bundle: dict[str, Any] | None = None


class JourneyBodyService:
    """Orchestrates organ selection, clinical intake pre-fill, and FHIR export."""

    def __init__(
        self,
        registry: OrganRegistryContract,
        analyzer: ReportAnalyzer | None = None,
    ) -> None:
        self.registry = registry
        self.analyzer = analyzer or ReportAnalyzer(self.registry)
        self.organs_by_id: dict[str, OrganDefinition] = {o.id: o for o in self.registry.organs}

    def get_organ_prefill(self, organ_id: str) -> OrganIntakePrefill | None:
        """Generates pre-fill descriptors for a patient selecting a specific organ."""
        organ = self.organs_by_id.get(organ_id)
        if not organ:
            return None

        name_en = organ.names.get("en", organ_id.title())
        name_hi = organ.names.get("hi", name_en)

        symptoms_str_en = ", ".join(organ.related_symptoms)
        symptoms_str_hi = f"{name_hi} से संबंधित लक्षण"

        return OrganIntakePrefill(
            organ_id=organ.id,
            organ_name_en=name_en,
            organ_name_hi=name_hi,
            system=organ.system,
            recommended_specialist=organ.specialist_routing,
            chief_complaint_en=(
                f"Discomfort or symptoms reported in {name_en} region ({symptoms_str_en})."
            ),
            chief_complaint_hi=f"{name_hi} क्षेत्र में दर्द या असुविधा दर्ज की गई ({symptoms_str_hi})।",
            related_symptoms_en=organ.related_symptoms,
            red_flag_warnings=organ.red_flags,
        )

    def match_specialists_for_organs(self, organ_ids: list[str]) -> list[str]:
        """Deduplicates and matches specialist designations for a set of organ IDs."""
        specialists: list[str] = []
        for oid in organ_ids:
            organ = self.organs_by_id.get(oid)
            if organ and organ.specialist_routing not in specialists:
                specialists.append(organ.specialist_routing)
        return specialists or ["General Physician"]

    def correlate_body_journey(
        self,
        organ_ids: list[str],
        report_text: str | None = None,
        session_id: str | None = None,
    ) -> JourneyBodyCorrelationResult:
        """Correlates user-selected organs with clinical report findings into a single packet."""
        prefills: list[OrganIntakePrefill] = []
        for oid in organ_ids:
            p = self.get_organ_prefill(oid)
            if p:
                prefills.append(p)

        all_affected_organs = list(organ_ids)
        critical_veto = False
        emergency_guidance = None
        fhir_bundle: dict[str, Any] | None = None

        if report_text and report_text.strip():
            rep_id = None
            if session_id:
                try:
                    rep_id = UUID(session_id)
                except (ValueError, TypeError, AttributeError):
                    rep_id = uuid4()
            report_result = self.analyzer.analyze_report_text(report_text, report_id=rep_id)
            for aff_id in report_result.affected_organ_ids:
                if aff_id not in all_affected_organs:
                    all_affected_organs.append(aff_id)
                    p = self.get_organ_prefill(aff_id)
                    if p and p not in prefills:
                        prefills.append(p)

            if report_result.critical_veto_present:
                critical_veto = True
                emergency_guidance = report_result.emergency_guidance

            if report_result.extracted_analytes:
                sess_str = session_id or str(uuid4())
                bundle_id = f"bundle-organ-{uuid4().hex[:8]}"
                fhir_bundle = build_fhir_organ_observation_bundle(
                    analytes=report_result.extracted_analytes,
                    session_id=sess_str,
                    bundle_id=bundle_id,
                )

        specialists = self.match_specialists_for_organs(all_affected_organs)

        log.info(
            "journey_body_correlated",
            session_id=session_id,
            organ_count=len(organ_ids),
            affected_count=len(all_affected_organs),
            critical_veto=critical_veto,
        )

        return JourneyBodyCorrelationResult(
            session_id=session_id,
            selected_organ_ids=organ_ids,
            affected_organ_ids=all_affected_organs,
            matched_specialists=specialists,
            critical_veto_present=critical_veto,
            emergency_guidance=emergency_guidance,
            prefills=prefills,
            fhir_bundle=fhir_bundle,
        )
