"""Service orchestrating pharmacovigilance safety evaluation and patient education.

Coordinates:
- SessionRepository: for session vitals, allergies, and symptoms.
- DocumentRepository: for OCR-extracted medication history from prescription scans.
- PharmaSafetyEngine: pure domain drug-drug and drug-vitals firewall.
- AuditRepository: append-only zero-PHI audit events.
- Multilingual education library: localized lay explanations across 8 Indian languages.
"""

from __future__ import annotations

import json
import re
from datetime import UTC, datetime
from typing import Any
from uuid import UUID, uuid4

import structlog

from medikiosk.domain.contracts.audit import AuditEvent, AuditEventType
from medikiosk.domain.pharma_education import (
    DrugEducationRecord,
    get_drug_education_record,
)
from medikiosk.domain.pharma_safety import (
    PharmaSafetyEngine,
    PrescriptionSafetyReport,
)
from medikiosk.domain.vitals import VitalSigns
from medikiosk.ports.audit import AuditRepository
from medikiosk.ports.cache import CachePort
from medikiosk.ports.database import DocumentRepository, SessionRepository

log = structlog.get_logger(__name__)


class PharmaSafetyService:
    """Evaluates prescription safety and retrieves multilingual patient education."""

    def __init__(
        self,
        session_repo: SessionRepository,
        document_repo: DocumentRepository,
        audit_repo: AuditRepository,
        cache: CachePort | None = None,
    ) -> None:
        self._session_repo = session_repo
        self._document_repo = document_repo
        self._audit_repo = audit_repo
        self._cache = cache

    async def verify_safety(
        self,
        session_id: UUID | None,
        prescribed_medications: list[str],
        existing_medications: list[str] | None = None,
        allergies: list[str] | None = None,
        vitals: VitalSigns | dict[str, Any] | None = None,
        symptoms_text: str | None = None,
        language: str = "en",
    ) -> tuple[PrescriptionSafetyReport, list[DrugEducationRecord], bool]:
        """Evaluate medication safety contraindications and retrieve patient education.

        Returns:
            Tuple of (PrescriptionSafetyReport, list[DrugEducationRecord], requires_override: bool)
        """
        aggregated_existing: list[str] = list(existing_medications or [])
        effective_allergies: list[str] = list(allergies or [])
        effective_vitals: VitalSigns | dict[str, Any] | None = None
        effective_symptoms = symptoms_text or ""

        # Parse vitals input if provided
        if isinstance(vitals, (VitalSigns, dict)):
            effective_vitals = vitals

        # Query session state and prior OCR scans if session_id is available
        if session_id is not None:
            session = await self._session_repo.get(session_id)
            if session is not None:
                # Fallback to session vitals if vitals were not explicitly provided
                if effective_vitals is None and session.vitals_json:
                    try:
                        v_dict = json.loads(session.vitals_json)
                        if isinstance(v_dict, dict):
                            effective_vitals = v_dict
                    except Exception as exc:
                        log.warning("failed_deserializing_session_vitals_json", error=str(exc))

            # Fetch prior OCR documents and extract potential medication words
            docs = await self._document_repo.list_for_session(session_id)
            for doc in docs:
                if doc.extracted_text:
                    # Extract common drug terms from OCR text
                    words = re.findall(r"\b[A-Za-z]{4,}\b", doc.extracted_text)
                    for word in words:
                        if word.lower() not in [m.lower() for m in aggregated_existing]:
                            aggregated_existing.append(word)

        # Execute pure domain safety check
        report = PharmaSafetyEngine.evaluate(
            prescribed_meds=prescribed_medications,
            existing_ocr_meds=aggregated_existing,
            allergies=effective_allergies,
            vitals=effective_vitals,
            symptoms_text=effective_symptoms,
        )

        # Retrieve education profiles in requested language
        education_records: list[DrugEducationRecord] = []
        for drug in prescribed_medications:
            record = get_drug_education_record(drug, language=language)
            if record is not None:
                education_records.append(record)

        requires_override = report.severity == "CRITICAL_CONTRAINDICATION"

        # Record zero-PHI audit event if session_id is available
        if session_id is not None:
            now = datetime.now(UTC)
            seq = await self._audit_repo.get_latest_sequence(session_id)
            event = AuditEvent(
                event_id=uuid4(),
                session_id=session_id,
                event_type=AuditEventType.PRESCRIPTION_SAFETY_CHECKED,
                timestamp=now,
                payload={
                    "is_safe": report.is_safe,
                    "severity": report.severity,
                    "alert_count": len(report.alerts),
                    "prescribed_count": len(prescribed_medications),
                    "requires_override": requires_override,
                },
                sequence_number=seq + 1,
            )
            await self._audit_repo.append(event)

        log.info(
            "pharma_safety_evaluated",
            session_id=str(session_id) if session_id else None,
            is_safe=report.is_safe,
            severity=report.severity,
            alert_count=len(report.alerts),
        )

        return report, education_records, requires_override

    def get_education(self, drug_name: str, language: str = "en") -> DrugEducationRecord | None:
        """Query lay-language education for a single medication in specified language."""
        return get_drug_education_record(drug_name, language=language)
