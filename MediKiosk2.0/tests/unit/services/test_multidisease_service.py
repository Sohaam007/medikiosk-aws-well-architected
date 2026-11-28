"""Unit tests for MultiDiseaseScreeningService."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any
from uuid import UUID, uuid4

import pytest

from medikiosk.adapters.screening.registry import create_default_registry
from medikiosk.domain.contracts.audit import AuditEvent, AuditEventType
from medikiosk.domain.contracts.multidisease import (
    DiseaseModality,
    MultiDiseaseScreeningRequest,
    RiskBand,
)
from medikiosk.ports.audit import AuditRepository
from medikiosk.ports.cache import CachePort
from medikiosk.services.multidisease_service import MultiDiseaseScreeningService

NOW = datetime(2026, 11, 5, 12, 0, tzinfo=UTC)


class InMemoryAuditRepository(AuditRepository):
    def __init__(self) -> None:
        self.events: list[AuditEvent] = []

    async def append(self, event: AuditEvent) -> AuditEvent:
        self.events.append(event)
        return event

    async def list_for_session(
        self,
        session_id: UUID,
        *,
        event_type: AuditEventType | None = None,
    ) -> list[AuditEvent]:
        events = [e for e in self.events if e.session_id == session_id]
        if event_type is not None:
            events = [e for e in events if e.event_type == event_type]
        return sorted(events, key=lambda e: e.sequence_number)

    async def get_latest_sequence(self, session_id: UUID) -> int:
        seqs = [e.sequence_number for e in self.events if e.session_id == session_id]
        return max(seqs, default=-1)


class InMemoryCache(CachePort):
    def __init__(self) -> None:
        self.store: dict[str, str] = {}

    async def get(self, key: str) -> str | None:
        return self.store.get(key)

    async def set(self, key: str, value: str, *, ttl_seconds: int = 3600) -> None:
        self.store[key] = value

    async def delete(self, key: str) -> None:
        self.store.pop(key, None)


@pytest.fixture
def service() -> MultiDiseaseScreeningService:
    registry = create_default_registry()
    return MultiDiseaseScreeningService(registry=registry)


@pytest.fixture
def audited_service() -> tuple[
    MultiDiseaseScreeningService, InMemoryAuditRepository, InMemoryCache
]:
    registry = create_default_registry()
    audit_repo = InMemoryAuditRepository()
    cache = InMemoryCache()
    svc = MultiDiseaseScreeningService(registry=registry, audit_repo=audit_repo, cache=cache)
    return svc, audit_repo, cache


def test_get_registry_slots(service: MultiDiseaseScreeningService) -> None:
    slots = service.get_registry_slots()
    assert len(slots) == 4
    slot_modalities = {s.modality for s in slots}
    assert slot_modalities == {
        DiseaseModality.CARDIOVASCULAR,
        DiseaseModality.METABOLIC_DIABETES,
        DiseaseModality.RESPIRATORY,
        DiseaseModality.COGNITIVE,
    }


def test_get_explanation_scene(service: MultiDiseaseScreeningService) -> None:
    for modality in DiseaseModality:
        scene = service.get_explanation_scene(modality)
        assert scene["modality"] == modality.value
        assert "scene_id" in scene
        assert "fallback_2d_target" in scene


@pytest.mark.asyncio
async def test_screen_modality_success(service: MultiDiseaseScreeningService) -> None:
    result = await service.screen_modality(
        DiseaseModality.METABOLIC_DIABETES,
        {"Age": 45, "Fasting_Glucose_mg_dL": 92.0, "BMI": 23.0},
    )
    assert result.modality == DiseaseModality.METABOLIC_DIABETES
    assert result.risk.risk_band in (RiskBand.LOW, RiskBand.MODERATE)


@pytest.mark.asyncio
async def test_screen_multiple_all_default_modalities(
    service: MultiDiseaseScreeningService,
) -> None:
    features: dict[str, Any] = {
        "Age": 52,
        "BP": 125,
        "SpO2": 97.0,
        "Fasting_Glucose_mg_dL": 98.0,
        "Recall_Score": 3,
        "Clock_Drawing_Score": 2,
    }
    request = MultiDiseaseScreeningRequest(features=features)
    response = await service.screen_multiple(request)

    assert len(response.results) == 4
    assert response.overall_critical_veto is False
    assert len(response.veto_reasons) == 0
    assert DiseaseModality.CARDIOVASCULAR.value in response.results
    assert DiseaseModality.METABOLIC_DIABETES.value in response.results
    assert DiseaseModality.RESPIRATORY.value in response.results
    assert DiseaseModality.COGNITIVE.value in response.results


@pytest.mark.asyncio
async def test_screen_multiple_subset_modalities(service: MultiDiseaseScreeningService) -> None:
    request = MultiDiseaseScreeningRequest(
        modalities=[DiseaseModality.RESPIRATORY, DiseaseModality.COGNITIVE],
        features={"Age": 55, "SpO2": 98.0, "Recall_Score": 3},
    )
    response = await service.screen_multiple(request)

    assert len(response.results) == 2
    assert DiseaseModality.RESPIRATORY.value in response.results
    assert DiseaseModality.COGNITIVE.value in response.results
    assert DiseaseModality.CARDIOVASCULAR.value not in response.results


@pytest.mark.asyncio
async def test_screen_multiple_critical_hypoxemia_veto(
    service: MultiDiseaseScreeningService,
) -> None:
    features: dict[str, Any] = {
        "Age": 65,
        "SpO2": 86.0,  # Critical hypoxemia
    }
    request = MultiDiseaseScreeningRequest(features=features)
    response = await service.screen_multiple(request)

    assert response.overall_critical_veto is True
    assert any("hypoxemia" in r.lower() for r in response.veto_reasons)


@pytest.mark.asyncio
async def test_screen_multiple_hypertensive_crisis_veto(
    service: MultiDiseaseScreeningService,
) -> None:
    features: dict[str, Any] = {
        "Age": 60,
        "BP": 195,  # SBP >= 180
    }
    request = MultiDiseaseScreeningRequest(features=features)
    response = await service.screen_multiple(request)

    assert response.overall_critical_veto is True
    assert any("hypertensive crisis" in r.lower() for r in response.veto_reasons)


@pytest.mark.asyncio
async def test_audit_logging_and_caching(
    audited_service: tuple[MultiDiseaseScreeningService, InMemoryAuditRepository, InMemoryCache],
) -> None:
    svc, audit_repo, cache = audited_service
    session_id = uuid4()
    features: dict[str, Any] = {
        "Age": 55,
        "BP": 130,
        "Fasting_Glucose_mg_dL": 110,
        "SpO2": 97,
        "patient_name": "SECRET_NAME_MUST_NEVER_LEAK",
    }
    request = MultiDiseaseScreeningRequest(
        session_id=session_id,
        features=features,
    )
    response = await svc.screen_multiple(request)
    assert response.session_id == session_id

    # Verify audit event
    assert len(audit_repo.events) == 1
    event = audit_repo.events[0]
    assert event.event_type == AuditEventType.MULTI_DISEASE_SCREENED
    assert event.session_id == session_id
    assert event.sequence_number == 0

    # ZERO PHI VERIFICATION
    payload_str = str(event.payload)
    assert "SECRET_NAME_MUST_NEVER_LEAK" not in payload_str
    assert "patient_name" not in payload_str
    assert "Fasting_Glucose_mg_dL" not in payload_str
    assert "overall_critical_veto" in event.payload
    assert "highest_risk_band" in event.payload

    # Verify cache write
    cached_val = await cache.get(f"multidisease:{session_id}")
    assert cached_val is not None
    assert "results" in cached_val
