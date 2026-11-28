"""Multi-disease screening orchestration service.

Coordinates multi-disease risk evaluation across registered screening model slots,
enforces deterministic clinical safety vetoes, logs append-only audit events with
zero Protected Health Information (PHI), and provides explanation scene configurations.
"""

from __future__ import annotations

import hashlib
import json
from collections.abc import Mapping
from datetime import UTC, datetime
from typing import Any
from uuid import UUID, uuid4

from medikiosk.domain.contracts.audit import AuditEvent, AuditEventType
from medikiosk.domain.contracts.multidisease import (
    DiseaseModality,
    DiseaseScreeningResult,
    ModelSlotInfo,
    MultiDiseaseScreeningRequest,
    MultiDiseaseScreeningResponse,
    RiskBand,
)
from medikiosk.domain.errors import ValidationError
from medikiosk.domain.multidisease_safety import evaluate_multidisease_critical_veto
from medikiosk.ports.audit import AuditRepository
from medikiosk.ports.cache import CachePort
from medikiosk.ports.screening_registry import DiseaseRegistryPort

_RISK_BAND_RANK: dict[RiskBand, int] = {
    RiskBand.LOW: 0,
    RiskBand.MODERATE: 1,
    RiskBand.ELEVATED: 2,
    RiskBand.CRITICAL: 3,
}


_DEFAULT_HIGHLIGHT_TARGETS: dict[DiseaseModality, list[str]] = {
    DiseaseModality.CARDIOVASCULAR: ["LAD", "LCX", "RCA"],
    DiseaseModality.METABOLIC_DIABETES: ["PANCREAS", "LIVER", "VASCULAR_BED"],
    DiseaseModality.RESPIRATORY: ["TRACHEA", "BRONCHI", "LUNGS"],
    DiseaseModality.COGNITIVE: ["FRONTAL_LOBE", "TEMPORAL_LOBE", "HIPPOCAMPUS"],
}


class MultiDiseaseScreeningService:
    """Service orchestrating multi-disease screening engines and cross-modality safety."""

    def __init__(
        self,
        registry: DiseaseRegistryPort,
        audit_repo: AuditRepository | None = None,
        cache: CachePort | None = None,
    ) -> None:
        self._registry = registry
        self._audit_repo = audit_repo
        self._cache = cache

    def get_registry_slots(self) -> list[ModelSlotInfo]:
        """List metadata for all active model slots."""
        return self._registry.list_slots()

    def get_explanation_scene(self, modality: DiseaseModality) -> dict[str, Any]:
        """Retrieve visual explanation scene configuration for a modality."""
        slot = self._registry.get_slot(modality)
        if slot is None:
            raise ValidationError(f"No model slot registered for modality '{modality.value}'")
        return {
            "modality": slot.modality.value,
            "slot_id": slot.slot_id,
            "scene_id": slot.scene_id,
            "highlight_targets": _DEFAULT_HIGHLIGHT_TARGETS.get(slot.modality, []),
            "fallback_2d_target": slot.fallback_2d_target,
            "title": slot.title,
            "description": slot.description,
            "disclaimer": slot.clinical_disclaimer,
            "safe_summary": slot.calibration_summary,
        }

    async def screen_modality(
        self,
        modality: DiseaseModality,
        features: Mapping[str, Any],
        session_id: UUID | None = None,
    ) -> DiseaseScreeningResult:
        """Run screening for a single modality."""
        engine = self._registry.get_engine(modality)
        if engine is None:
            raise ValidationError(
                f"Screening engine for modality '{modality.value}' is not registered"
            )
        result = engine.predict(features)

        if self._audit_repo is not None and session_id is not None:
            sequence_number = await self._audit_repo.get_latest_sequence(session_id) + 1
            audit_payload: dict[str, object] = {
                "modality": modality.value,
                "slot_id": result.slot_id,
                "critical_veto": result.critical_veto,
                "risk_band": result.risk.risk_band.value,
            }
            audit_event = AuditEvent(
                event_id=uuid4(),
                session_id=session_id,
                event_type=AuditEventType.MULTI_DISEASE_SCREENED,
                timestamp=datetime.now(UTC),
                sequence_number=sequence_number,
                payload=audit_payload,
            )
            await self._audit_repo.append(audit_event)

        return result

    async def screen_multiple(
        self,
        request: MultiDiseaseScreeningRequest,
    ) -> MultiDiseaseScreeningResponse:
        """Run screening across modalities with clinical safety vetoes."""
        if request.modalities:
            modalities = request.modalities
        else:
            modalities = [slot.modality for slot in self._registry.list_slots()]

        results: dict[str, DiseaseScreeningResult] = {}
        for modality in modalities:
            engine = self._registry.get_engine(modality)
            if engine is not None:
                results[modality.value] = engine.predict(request.features)

        overall_veto, veto_reasons = evaluate_multidisease_critical_veto(
            request.features,
            list(results.values()),
        )

        highest_risk_band = self._calculate_highest_risk_band(
            list(results.values()),
            overall_veto=overall_veto,
        )

        # Medico-legal append-only audit trail: ZERO PHI
        if self._audit_repo is not None and request.session_id is not None:
            sequence_number = await self._audit_repo.get_latest_sequence(request.session_id) + 1
            results_json = json.dumps(
                {k: v.model_dump(mode="json") for k, v in results.items()},
                sort_keys=True,
                separators=(",", ":"),
            )
            results_hash = hashlib.sha256(results_json.encode("utf-8")).hexdigest()

            audit_payload: dict[str, object] = {
                "modalities": [m.value for m in modalities],
                "screened_modalities": list(results.keys()),
                "overall_critical_veto": overall_veto,
                "veto_reasons_count": len(veto_reasons),
                "highest_risk_band": highest_risk_band.value,
                "results_hash": results_hash,
            }
            audit_event = AuditEvent(
                event_id=uuid4(),
                session_id=request.session_id,
                event_type=AuditEventType.MULTI_DISEASE_SCREENED,
                timestamp=datetime.now(UTC),
                sequence_number=sequence_number,
                payload=audit_payload,
            )
            await self._audit_repo.append(audit_event)

        disclaimer = (
            "Screening assessment only; not a definitive medical diagnosis. "
            "Every screening response retains clinician review."
        )

        response = MultiDiseaseScreeningResponse(
            session_id=request.session_id,
            results=results,
            overall_critical_veto=overall_veto,
            veto_reasons=veto_reasons,
            disclaimer=disclaimer,
        )

        # Optional caching by session_id
        if self._cache is not None and request.session_id is not None:
            cache_key = f"multidisease:{request.session_id}"
            await self._cache.set(cache_key, response.model_dump_json(), ttl_seconds=3600)

        return response

    @staticmethod
    def _calculate_highest_risk_band(
        results: list[DiseaseScreeningResult],
        *,
        overall_veto: bool,
    ) -> RiskBand:
        """Deterministically compute highest risk band across screening results."""
        if overall_veto:
            return RiskBand.CRITICAL
        if not results:
            return RiskBand.LOW
        highest = max(results, key=lambda r: _RISK_BAND_RANK.get(r.risk.risk_band, 0))
        return highest.risk.risk_band
