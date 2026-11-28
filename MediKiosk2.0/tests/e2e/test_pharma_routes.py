"""E2E tests for the pharmacovigilance safety and education API."""

from __future__ import annotations

from typing import Any

import pytest
from fastapi.testclient import TestClient

from medikiosk.adapters.cache.memory import InMemoryCacheAdapter
from medikiosk.api.app import create_app
from medikiosk.api.dependencies.auth import require_kiosk_or_clinician
from medikiosk.api.dependencies.container import get_pharma_safety_service_dep
from medikiosk.services.pharma_safety_service import PharmaSafetyService
from tests.e2e.conftest import FakeAuditRepo, FakeDocumentRepo, FakeSessionRepo, get_fake_nurse_user


@pytest.fixture
def pharma_client() -> Any:
    session_repo = FakeSessionRepo()
    document_repo = FakeDocumentRepo()
    audit_repo = FakeAuditRepo()
    cache = InMemoryCacheAdapter()
    service = PharmaSafetyService(
        session_repo=session_repo,  # type: ignore[arg-type]
        document_repo=document_repo,  # type: ignore[arg-type]
        audit_repo=audit_repo,  # type: ignore[arg-type]
        cache=cache,
    )
    app = create_app()
    app.dependency_overrides[get_pharma_safety_service_dep] = lambda: service
    app.dependency_overrides[require_kiosk_or_clinician] = get_fake_nurse_user

    with TestClient(app) as client:
        yield client


def test_check_safety_endpoint_safe(pharma_client: Any) -> None:
    response = pharma_client.post(
        "/api/pharma/check-safety",
        json={
            "prescribed_medications": ["Metoprolol 25mg"],
            "existing_medications": [],
            "vitals": {"pulse": 72, "systolic": 120, "diastolic": 80},
            "language": "hi",
        },
    )
    assert response.status_code == 200, response.text
    data = response.json()
    assert data["is_safe"] is True
    assert data["severity"] == "SAFE"
    assert data["requires_override"] is False
    assert len(data["education"]) == 1
    assert data["education"][0]["language"] == "hi"


def test_check_safety_endpoint_contraindication(pharma_client: Any) -> None:
    # Sildenafil + Sorbitrate (Nitrate + PDE5 inhibitor)
    response = pharma_client.post(
        "/api/pharma/check-safety",
        json={
            "prescribed_medications": ["Sorbitrate 10mg"],
            "existing_medications": ["Viagra 50mg"],
            "language": "en",
        },
    )
    assert response.status_code == 200, response.text
    data = response.json()
    assert data["is_safe"] is False
    assert data["severity"] == "CRITICAL_CONTRAINDICATION"
    assert data["requires_override"] is True
    assert any(a["rule_id"] == "RULE-DDI-002" for a in data["alerts"])


def test_get_drug_education_endpoint_success(pharma_client: Any) -> None:
    response = pharma_client.get("/api/pharma/education/Eliquis?language=bn")
    assert response.status_code == 200, response.text
    data = response.json()
    assert data["drug_class"] == "Anticoagulant"
    assert data["language"] == "bn"
    assert "রক্ত" in data["purpose"]


def test_get_drug_education_endpoint_not_found(pharma_client: Any) -> None:
    response = pharma_client.get("/api/pharma/education/NonExistentDrug12345")
    assert response.status_code == 404
