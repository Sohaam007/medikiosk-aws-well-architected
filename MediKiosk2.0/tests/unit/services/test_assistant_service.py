"""Unit tests for AssistantService."""

from __future__ import annotations

from unittest.mock import AsyncMock, MagicMock
from uuid import uuid4

import pytest

from medikiosk.domain.contracts.assistant import (
    AssistantChatRequest,
    AssistantRole,
    ExplanationGenerationRequest,
    RiskBand,
)
from medikiosk.domain.contracts.cardiovascular import (
    CardiovascularScreeningResult,
    ExplanationItem,
    RiskEstimate,
    VesselRisk,
)
from medikiosk.domain.errors import LLMError
from medikiosk.services.assistant_service import AssistantService


@pytest.fixture
def mock_screening_result() -> CardiovascularScreeningResult:
    return CardiovascularScreeningResult(
        cad=RiskEstimate(prob=0.68, label=1, ci=(0.60, 0.76)),
        vessels={
            "LAD": VesselRisk(prob=0.62, label=1),
            "LCX": VesselRisk(prob=0.25, label=0),
            "RCA": VesselRisk(prob=0.35, label=0),
        },
        explanations={
            "CAD": [
                ExplanationItem(feature="HTN", value=1, shap=0.45),
                ExplanationItem(feature="Typical Chest Pain", value=1, shap=0.38),
                ExplanationItem(feature="Age", value=58, shap=0.12),
            ]
        },
        meta={"model_version": "cardiovision-assets-v1", "mode": "mock"},
    )


def test_deterministic_explanation_generation(
    mock_screening_result: CardiovascularScreeningResult,
) -> None:
    service = AssistantService(
        llm=MagicMock(),
        audit_repo=MagicMock(),
        cache=MagicMock(),
        is_offline_mode=True,
    )
    explanation = service.get_deterministic_fallback_explanation(mock_screening_result, "en")
    assert explanation.scene_id == "cardio.coronary-vessels"
    assert explanation.risk_band == RiskBand.REVIEW
    assert "LAD" in explanation.highlight_targets
    assert len(explanation.explanation_factors) == 3
    assert explanation.explanation_factors[0].feature == "HTN"
    assert explanation.explanation_factors[0].direction == "higher_signal"
    assert explanation.requires_clinician_review is True
    assert (
        "disclaimer" in explanation.disclaimer.lower()
        or "screening" in explanation.disclaimer.lower()
    )


def test_deterministic_explanation_all_languages(
    mock_screening_result: CardiovascularScreeningResult,
) -> None:
    service = AssistantService(
        llm=MagicMock(),
        audit_repo=MagicMock(),
        cache=MagicMock(),
        is_offline_mode=True,
    )
    for lang in ["en", "hi", "bn", "ta", "te", "mr", "gu", "kn"]:
        explanation = service.get_deterministic_fallback_explanation(mock_screening_result, lang)
        assert explanation.disclaimer != ""
        assert explanation.fallback_summary != ""
        assert explanation.next_safe_action != ""


@pytest.mark.asyncio
async def test_offline_mode_returns_without_llm(
    mock_screening_result: CardiovascularScreeningResult,
) -> None:
    mock_llm = MagicMock()
    mock_llm.generate = AsyncMock()

    service = AssistantService(
        llm=mock_llm,
        audit_repo=MagicMock(),
        cache=MagicMock(),
        is_offline_mode=True,
    )

    req = ExplanationGenerationRequest(
        screening_result=mock_screening_result,
        language="hi",
        audience=AssistantRole.PATIENT,
    )
    response = await service.generate_explanation(req)
    mock_llm.generate.assert_not_called()
    assert response.explanation.risk_band == RiskBand.REVIEW
    assert "धमनियों" in response.localized_narrative or len(response.localized_narrative) > 0


@pytest.mark.asyncio
async def test_llm_failure_degrades_to_deterministic(
    mock_screening_result: CardiovascularScreeningResult,
) -> None:
    mock_llm = MagicMock()
    mock_llm.generate = AsyncMock(side_effect=LLMError("API timeout or rate limited"))

    service = AssistantService(
        llm=mock_llm,
        audit_repo=MagicMock(),
        cache=MagicMock(),
        is_offline_mode=False,
    )

    req = ExplanationGenerationRequest(
        screening_result=mock_screening_result,
        language="en",
        audience=AssistantRole.PATIENT,
    )
    response = await service.generate_explanation(req)
    assert response.explanation.risk_band == RiskBand.REVIEW
    assert "irrigation pipes" in response.localized_narrative


@pytest.mark.asyncio
async def test_chat_dialogue_offline(
    mock_screening_result: CardiovascularScreeningResult,
) -> None:
    service = AssistantService(
        llm=MagicMock(),
        audit_repo=MagicMock(),
        cache=MagicMock(),
        is_offline_mode=True,
    )
    explanation = service.get_deterministic_fallback_explanation(mock_screening_result, "en")

    req = AssistantChatRequest(
        session_id=uuid4(),
        audience=AssistantRole.PATIENT,
        language="en",
        message="What does LAD mean?",
        active_explanation=explanation,
    )
    chat_resp = await service.chat(req)
    assert chat_resp.is_offline_fallback is True
    assert "irrigation pipes" in chat_resp.reply
    assert chat_resp.requires_review is True
    assert "LAD" in chat_resp.highlight_targets


@pytest.mark.asyncio
async def test_chat_dialogue_vitals_intent() -> None:
    service = AssistantService(
        llm=MagicMock(),
        audit_repo=MagicMock(),
        cache=MagicMock(),
        is_offline_mode=True,
    )
    req = AssistantChatRequest(
        session_id=uuid4(),
        audience=AssistantRole.PATIENT,
        language="en",
        message="Review Vitals and blood pressure",
    )
    chat_resp = await service.chat(req)
    assert chat_resp.is_offline_fallback is True
    assert "blood pressure" in chat_resp.reply.lower() or "vital" in chat_resp.reply.lower()
    assert "Review Vitals" in chat_resp.suggested_chips


@pytest.mark.asyncio
async def test_chat_dialogue_triage_intent() -> None:
    service = AssistantService(
        llm=MagicMock(),
        audit_repo=MagicMock(),
        cache=MagicMock(),
        is_offline_mode=True,
    )
    req = AssistantChatRequest(
        session_id=uuid4(),
        audience=AssistantRole.PATIENT,
        language="en",
        message="Where is the nurse triage counter?",
    )
    chat_resp = await service.chat(req)
    assert chat_resp.is_offline_fallback is True
    assert "Counter 2" in chat_resp.reply
    assert "Nurse Help" in chat_resp.suggested_chips


@pytest.mark.asyncio
async def test_chat_dialogue_hindi_vitals() -> None:
    service = AssistantService(
        llm=MagicMock(),
        audit_repo=MagicMock(),
        cache=MagicMock(),
        is_offline_mode=True,
    )
    req = AssistantChatRequest(
        session_id=uuid4(),
        audience=AssistantRole.PATIENT,
        language="hi",
        message="वाइटल्स और रक्तचाप जांच",
    )
    chat_resp = await service.chat(req)
    assert chat_resp.is_offline_fallback is True
    assert "रक्तचाप" in chat_resp.reply
    assert "Review Vitals" in chat_resp.suggested_chips


def test_container_assistant_decoupled_from_cardiovision_mock() -> None:
    from pydantic import SecretStr

    from medikiosk.adapters.config import Settings
    from medikiosk.api.dependencies.container import get_assistant_service_dep

    settings = Settings(
        cardiovision_mode="mock",
        gemini_api_key=SecretStr("test-key"),
        assistant_force_offline=False,
    )
    svc = get_assistant_service_dep(
        llm=MagicMock(),
        audit_repo=MagicMock(),
        cache=MagicMock(),
        settings=settings,
    )
    assert svc._is_offline is False

    settings_forced = Settings(
        cardiovision_mode="mock",
        gemini_api_key=SecretStr("test-key"),
        assistant_force_offline=True,
    )
    svc_forced = get_assistant_service_dep(
        llm=MagicMock(),
        audit_repo=MagicMock(),
        cache=MagicMock(),
        settings=settings_forced,
    )
    assert svc_forced._is_offline is True

    settings_placeholder = Settings(
        cardiovision_mode="mock",
        gemini_api_key=SecretStr("your-gemini-api-key-here"),
        assistant_force_offline=False,
    )
    svc_placeholder = get_assistant_service_dep(
        llm=MagicMock(),
        audit_repo=MagicMock(),
        cache=MagicMock(),
        settings=settings_placeholder,
    )
    assert svc_placeholder._is_offline is True


@pytest.mark.asyncio
async def test_chat_online_calls_llm_and_degrades_cleanly_on_error() -> None:
    mock_llm = MagicMock()
    mock_llm.generate = AsyncMock(return_value="Please rest and review with your physician.")

    service = AssistantService(
        llm=mock_llm,
        audit_repo=MagicMock(),
        cache=MagicMock(),
        is_offline_mode=False,
    )
    req = AssistantChatRequest(
        session_id=uuid4(),
        audience=AssistantRole.PATIENT,
        language="en",
        message="What should I eat before a checkup?",
    )
    live_resp = await service.chat(req)
    assert live_resp.is_offline_fallback is False
    assert "physician" in live_resp.reply
    mock_llm.generate.assert_awaited_once()

    failing_llm = MagicMock()
    failing_llm.generate = AsyncMock(side_effect=LLMError("network error"))
    degraded_service = AssistantService(
        llm=failing_llm,
        audit_repo=MagicMock(),
        cache=MagicMock(),
        is_offline_mode=False,
    )
    degraded_resp = await degraded_service.chat(
        AssistantChatRequest(
            session_id=uuid4(),
            audience=AssistantRole.PATIENT,
            language="en",
            message="Where is the nurse triage counter?",
        )
    )
    assert degraded_resp.is_offline_fallback is True
    assert "Counter 2" in degraded_resp.reply


@pytest.mark.asyncio
async def test_chat_online_does_not_short_circuit_acute_chest_pain_bp_query() -> None:
    mock_llm = MagicMock()
    mock_llm.generate = AsyncMock(
        return_value="Please alert the emergency nurse immediately for chest pain."
    )
    service = AssistantService(
        llm=mock_llm,
        audit_repo=MagicMock(),
        cache=MagicMock(),
        is_offline_mode=False,
    )
    resp = await service.chat(
        AssistantChatRequest(
            session_id=uuid4(),
            audience=AssistantRole.PATIENT,
            language="en",
            message="My bp is high and I have chest pain",
        )
    )
    mock_llm.generate.assert_awaited_once()
    assert resp.is_offline_fallback is False
    assert "emergency nurse" in resp.reply.lower()
