"""Unit tests for bounded assistant domain contracts."""

from __future__ import annotations

from datetime import UTC, datetime
from uuid import uuid4

import pytest
from pydantic import ValidationError

from medikiosk.domain.contracts.assistant import (
    AssistantChatMessage,
    AssistantChatRequest,
    AssistantRole,
    AssistantSender,
    ExplanationFactor,
    RiskBand,
    TypedExplanation,
)


def test_explanation_factor_immutability() -> None:
    factor = ExplanationFactor(
        feature="HTN",
        value=1,
        direction="higher_signal",
        importance_score=0.42,
        display_name="Hypertension",
    )
    assert factor.feature == "HTN"
    assert factor.direction == "higher_signal"
    assert factor.importance_score == 0.42

    with pytest.raises(ValidationError):
        factor.feature = "BP"  # type: ignore[misc]


def test_typed_explanation_creation_and_immutability() -> None:
    factor = ExplanationFactor(
        feature="Typical Chest Pain",
        value=1,
        direction="higher_signal",
        importance_score=0.85,
    )
    explanation = TypedExplanation(
        scene_id="cardio.coronary-vessels",
        mode="illustrative-screening",
        model_id="cardiovision",
        model_version="cardiovision-v1",
        risk_band=RiskBand.REVIEW,
        explanation_factors=[factor],
        highlight_targets=["LAD"],
        patient_message_key="cardio.review_required",
        fallback_summary="Clinical review required.",
        requires_clinician_review=True,
        disclaimer="Screening aid only; not a diagnosis.",
    )
    assert explanation.scene_id == "cardio.coronary-vessels"
    assert explanation.risk_band == RiskBand.REVIEW
    assert len(explanation.explanation_factors) == 1
    assert explanation.highlight_targets == ["LAD"]
    assert explanation.requires_clinician_review is True


def test_assistant_chat_message() -> None:
    now = datetime.now(UTC)
    msg = AssistantChatMessage(
        sender=AssistantSender.ASSISTANT,
        text="Please consult your doctor.",
        timestamp=now,
        language="hi",
    )
    assert msg.sender == AssistantSender.ASSISTANT
    assert msg.language == "hi"


def test_assistant_chat_request_validation() -> None:
    req = AssistantChatRequest(
        session_id=uuid4(),
        audience=AssistantRole.PATIENT,
        language="en",
        message="Why is my score flagged?",
    )
    assert req.audience == AssistantRole.PATIENT
    assert req.message == "Why is my score flagged?"

    # Empty message should fail
    with pytest.raises(ValidationError):
        AssistantChatRequest(message="")
