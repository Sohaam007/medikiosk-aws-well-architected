"""E2E tests for the bounded assistant and explanation API."""

from __future__ import annotations

from typing import Any
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

from medikiosk.adapters.cache.memory import InMemoryCacheAdapter
from medikiosk.api.app import create_app
from medikiosk.api.dependencies.auth import get_assistant_user, require_kiosk_or_clinician
from medikiosk.api.dependencies.container import get_assistant_service_dep
from medikiosk.services.assistant_service import AssistantService
from tests.e2e.conftest import FakeAuditRepo, get_fake_kiosk_user


@pytest.fixture
def assistant_client() -> Any:
    audit_repo = FakeAuditRepo()
    cache = InMemoryCacheAdapter()
    service = AssistantService(
        llm=MagicMock(),
        audit_repo=audit_repo,  # type: ignore[arg-type]
        cache=cache,
        is_offline_mode=True,
    )
    app = create_app()
    app.dependency_overrides[get_assistant_service_dep] = lambda: service
    app.dependency_overrides[require_kiosk_or_clinician] = get_fake_kiosk_user
    app.dependency_overrides[get_assistant_user] = get_fake_kiosk_user

    with TestClient(app) as client:
        yield client


def test_assistant_chat_endpoint_success(assistant_client: Any) -> None:
    response = assistant_client.post(
        "/api/assistant/chat",
        json={
            "language": "hi",
            "message": "मुझे मेरी जांच समझाइए",
            "audience": "patient",
        },
    )
    assert response.status_code == 200, response.text
    data = response.json()
    assert "reply" in data
    assert data["language"] == "hi"
    assert "disclaimer" in data
    assert data["requires_review"] is True


def test_assistant_explain_endpoint_success(assistant_client: Any) -> None:
    screening_payload = {
        "cad": {"prob": 0.65, "label": 1},
        "vessels": {
            "LAD": {"prob": 0.72, "label": 1},
            "LCX": {"prob": 0.30, "label": 0},
            "RCA": {"prob": 0.40, "label": 0},
        },
        "explanations": {
            "CAD": [
                {"feature": "HTN", "value": 1, "shap": 0.55},
                {"feature": "Typical Chest Pain", "value": 1, "shap": 0.42},
            ]
        },
        "meta": {"mode": "mock", "model_version": "cardiovision-assets-v1"},
    }

    response = assistant_client.post(
        "/api/assistant/explain",
        json={
            "screening_result": screening_payload,
            "language": "en",
            "audience": "patient",
        },
    )
    assert response.status_code == 200, response.text
    data = response.json()
    explanation = data["explanation"]
    assert explanation["scene_id"] == "cardio.coronary-vessels"
    assert explanation["risk_band"] == "review"
    assert "LAD" in explanation["highlight_targets"]
    assert explanation["requires_clinician_review"] is True
    assert "disclaimer" in data
    assert "localized_narrative" in data
