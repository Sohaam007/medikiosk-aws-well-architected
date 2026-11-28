from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from medikiosk.api.app import create_app
from medikiosk.api.dependencies.auth import require_kiosk_or_clinician
from medikiosk.api.dependencies.container import get_campaign_service_dep
from medikiosk.services.campaign_service import CampaignService
from tests.unit.services.test_campaign_service import (
    FakeAuditRepository,
    FakeCampaignRepository,
)

NOW = datetime(2026, 11, 5, 12, 0, tzinfo=UTC)
SECRET = "test-secret-key-32chars-minimum-entropy"  # noqa: S105


def get_fake_nurse_user() -> dict[str, Any]:
    return {"sub": "nurse-01", "role": "Triage_Nurse", "tenant_id": "default"}


@pytest.fixture
def campaign_client():
    campaign_repo = FakeCampaignRepository()
    audit_repo = FakeAuditRepository()
    service = CampaignService(
        campaign_repo=campaign_repo,
        audit_repo=audit_repo,
        sync_secret=SECRET,
    )

    app = create_app()
    app.dependency_overrides[get_campaign_service_dep] = lambda: service
    app.dependency_overrides[require_kiosk_or_clinician] = get_fake_nurse_user

    with TestClient(app) as client:
        yield client, service


def test_campaign_lifecycle_and_batch_manifest_e2e(campaign_client) -> None:
    client, _ = campaign_client

    # 1. Create campaign
    create_resp = client.post(
        "/api/campaigns",
        json={
            "name": "Kolkata Slum Screening Drive",
            "location_code": "WB-KOL-02",
            "target_screenings": 100,
            "start_date": NOW.isoformat(),
            "end_date": None,
        },
    )
    assert create_resp.status_code == 201, create_resp.text
    campaign_data = create_resp.json()
    campaign_id = campaign_data["campaign_id"]
    assert campaign_data["status"] == "draft"

    # 2. Transition to ACTIVE
    transition_resp = client.post(
        f"/api/campaigns/{campaign_id}/transition",
        json={"status": "active"},
    )
    assert transition_resp.status_code == 200
    assert transition_resp.json()["status"] == "active"

    # 3. Read campaign by ID
    get_resp = client.get(f"/api/campaigns/{campaign_id}")
    assert get_resp.status_code == 200
    assert get_resp.json()["name"] == "Kolkata Slum Screening Drive"

    # 4. List campaigns
    list_resp = client.get("/api/campaigns", params={"status": "active"})
    assert list_resp.status_code == 200
    assert list_resp.json()["total_count"] == 1

    # 5. Record screening item
    session_id = str(uuid4())
    item_resp = client.post(
        f"/api/campaigns/{campaign_id}/items",
        json={
            "session_id": session_id,
            "anonymous_subject_id": "SUBJ-998877",
            "cardio_risk_band": "HIGH",
            "news2_risk_band": "MEDIUM",
            "critical_veto_triggered": False,
            "screened_at": NOW.isoformat(),
        },
    )
    assert item_resp.status_code == 201, item_resp.text
    item_data = item_resp.json()
    assert item_data["cardio_risk_band"] == "HIGH"
    assert item_data["sync_status"] == "pending_sync"

    # 6. List campaign items
    items_list_resp = client.get(f"/api/campaigns/{campaign_id}/items")
    assert items_list_resp.status_code == 200
    assert items_list_resp.json()["total_count"] == 1

    # 7. Get operational metrics
    metrics_resp = client.get(f"/api/campaigns/{campaign_id}/metrics")
    assert metrics_resp.status_code == 200
    metrics_data = metrics_resp.json()
    assert metrics_data["total_screened"] == 1
    assert metrics_data["completion_rate"] == 0.01

    # 8. Export manifest
    export_resp = client.post(f"/api/campaigns/{campaign_id}/export-manifest")
    assert export_resp.status_code == 200
    manifest_data = export_resp.json()
    assert manifest_data["total_screenings"] == 1
    assert len(manifest_data["signature"]) == 64
    assert len(manifest_data["manifest_hash"]) == 64

    # 9. Sync manifest
    sync_resp = client.post(
        "/api/campaigns/sync-manifest",
        json={"manifest": manifest_data},
    )
    assert sync_resp.status_code == 200, sync_resp.text
    assert sync_resp.json()["synced_items_count"] == 1


def test_campaign_route_unauthenticated_rejected() -> None:
    app = create_app()
    with TestClient(app) as client:
        resp = client.get(f"/api/campaigns/{uuid4()}")
        assert resp.status_code == 401


def test_campaign_invalid_dates_rejected(campaign_client) -> None:
    client, _ = campaign_client
    resp = client.post(
        "/api/campaigns",
        json={
            "name": "Invalid Date Camp",
            "location_code": "DEL-01",
            "target_screenings": 50,
            "start_date": "2026-11-10T10:00:00Z",
            "end_date": "2026-11-09T10:00:00Z",
        },
    )
    assert resp.status_code == 422
