"""End-to-end integration tests for the Report-to-Organ API endpoints."""

from __future__ import annotations


def test_get_organ_registry_endpoint(client_kiosk) -> None:
    """Verify registry endpoint returns complete contract and disclaimer."""
    response = client_kiosk.get("/api/report-organ/registry")
    assert response.status_code == 200
    data = response.json()
    assert data["version"] == "1.0.0"
    assert "disclaimer" in data
    assert len(data["organs"]) >= 10
    assert len(data["analyte_to_organ_map"]) >= 15


def test_get_individual_organ_endpoint(client_kiosk) -> None:
    """Verify specific organ lookup by ID."""
    response = client_kiosk.get("/api/report-organ/organs/liver")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == "liver"
    assert "names" in data
    assert "function_summary" in data
    assert data["system"] == "Digestive & Hepatobiliary System"


def test_get_nonexistent_organ_returns_404(client_kiosk) -> None:
    """Verify 404 for unknown organ ID."""
    response = client_kiosk.get("/api/report-organ/organs/unknown_alien_organ")
    assert response.status_code == 404


def test_analyze_report_endpoint(client_kiosk) -> None:
    """Verify end-to-end report text analysis and organ mapping."""
    sample_text = (
        "BLOOD TEST REPORT\n"
        "Serum Creatinine : 4.2 mg/dL (Ref: 0.7 - 1.3)\n"
        "SGPT / ALT : 510 U/L (Ref: 7 - 56)\n"
        "hs-Troponin I : 80.0 ng/L (Ref: 0.0 - 14.0)\n"
    )
    response = client_kiosk.post(
        "/api/report-organ/analyze",
        json={"text": sample_text},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["critical_veto_present"] is True
    assert "liver" in data["affected_organ_ids"]
    assert "kidneys" in data["affected_organ_ids"]
    assert "heart" in data["affected_organ_ids"]
    assert len(data["organ_findings"]) >= 3


def test_grounded_qa_endpoint(client_kiosk) -> None:
    """Verify grounded Q&A answering and refusal behavior."""
    # Legitimate inquiry
    res_valid = client_kiosk.post(
        "/api/report-organ/qa",
        json={
            "organ_id": "kidneys",
            "question": "What is the function of the kidneys?",
            "patient_language": "en",
        },
    )
    assert res_valid.status_code == 200
    valid_data = res_valid.json()
    assert valid_data["refusal_triggered"] is False
    assert len(valid_data["cited_sources"]) > 0

    # Prohibited diagnosis request
    res_refusal = client_kiosk.post(
        "/api/report-organ/qa",
        json={
            "organ_id": "liver",
            "question": "Diagnose me: do I have liver cirrhosis?",
            "patient_language": "en",
        },
    )
    assert res_refusal.status_code == 200
    refusal_data = res_refusal.json()
    assert refusal_data["refusal_triggered"] is True
    assert "not an autonomous diagnostic system" in refusal_data["answer"]


def test_unauthenticated_requests_rejected(client_no_auth) -> None:
    """Verify 401 Unauthorized for unauthenticated calls to protected report-organ endpoints."""
    res_analyze = client_no_auth.post(
        "/api/report-organ/analyze", json={"text": "Hemoglobin: 12.0"}
    )
    assert res_analyze.status_code == 401

    res_qa = client_no_auth.post(
        "/api/report-organ/qa",
        json={
            "organ_id": "liver",
            "question": "What does the liver do?",
            "patient_language": "en",
        },
    )
    assert res_qa.status_code == 401


def test_analyze_report_empty_text_returns_422(client_kiosk) -> None:
    """Verify 422 Unprocessable Entity when empty text string is submitted."""
    response = client_kiosk.post(
        "/api/report-organ/analyze",
        json={"text": ""},
    )
    assert response.status_code == 422
