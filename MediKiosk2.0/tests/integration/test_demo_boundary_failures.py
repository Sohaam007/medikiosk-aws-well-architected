"""Integration boundary checks for deterministic demo and provider failures.

These tests exercise existing adapter contracts without contacting external
services.  They intentionally keep provider payloads out of logs and verify
that unavailable delivery is not represented as a successful page.
"""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any
from uuid import UUID, uuid4

import pytest
from structlog.testing import capture_logs

from medikiosk.adapters.comms.mock_whatsapp import MockWhatsAppNotificationAdapter
from medikiosk.adapters.insurance.mock_pmjay import MockPMJAYAdapter
from medikiosk.adapters.llm.gemini import GeminiAdapter
from medikiosk.adapters.llm.openai_adapter import OpenAIAdapter
from medikiosk.api.routes.clinician import page_patient
from medikiosk.api.schemas.clinician import PagePatientRequest
from medikiosk.domain.contracts.session import SessionState, SessionStatus
from medikiosk.domain.errors import InsuranceGatewayError, LLMError


@pytest.mark.asyncio
async def test_mock_pmjay_is_deterministic_and_timeout_fails_closed() -> None:
    """The local PM-JAY adapter has stable outcomes and no timeout success."""
    adapter = MockPMJAYAdapter()

    eligible = await adapter.check_eligibility(pmjay_id="PMJAY-ELIGIBLE-DEMO")
    ineligible = await adapter.check_eligibility(pmjay_id="PMJAY-NOT-FOUND")

    assert eligible.eligible is True
    assert eligible.coverage_amount_inr == 500000
    assert eligible.beneficiary_name == "MOCK_BENEFICIARY"
    assert ineligible.eligible is False
    assert ineligible.coverage_amount_inr == 0
    assert ineligible.beneficiary_name is None

    with pytest.raises(InsuranceGatewayError) as exc_info:
        await adapter.check_eligibility(pmjay_id="TIMEOUT")

    assert "TIMEOUT" not in str(exc_info.value)
    assert "timed out" in str(exc_info.value)


@pytest.mark.asyncio
async def test_mock_whatsapp_does_not_log_phone_or_rendered_message() -> None:
    """The mock notification records operational metadata without PHI payloads."""
    phone_number = "+919876543210"
    token_number = "CARD-R-14"  # noqa: S105

    with capture_logs() as logs:
        sent = await MockWhatsAppNotificationAdapter().send_queue_paging(
            phone_number=phone_number,
            token_number=token_number,
            chamber_room="Room 302",
            turns_ahead=2,
            language="en",
        )

    assert sent is True
    rendered_logs = str(logs)
    assert phone_number not in rendered_logs
    assert "Attention. Your token" not in rendered_logs
    assert "phone_number" not in rendered_logs
    assert "message" not in rendered_logs


@pytest.mark.asyncio
@pytest.mark.parametrize("adapter_type", [GeminiAdapter, OpenAIAdapter])
async def test_external_llm_without_credentials_fails_closed_without_prompt_logging(
    adapter_type: type[GeminiAdapter] | type[OpenAIAdapter],
) -> None:
    """Externally capable adapters do not claim success in credentialless mode."""
    raw_prompt = "Patient Asha Rao, ABHA 12-3456-7890-1234, diagnosis: chest pain"

    with capture_logs() as logs:
        adapter = adapter_type(api_key="")
        with pytest.raises(LLMError) as exc_info:
            await adapter.generate(prompt=raw_prompt, system="Return a summary.")

    assert "not configured" in str(exc_info.value)
    assert raw_prompt not in str(exc_info.value)
    assert raw_prompt not in str(logs)


class _UnavailableNotificationAdapter:
    """Deterministic provider boundary used to exercise the existing bool port."""

    async def send_queue_paging(
        self,
        *,
        phone_number: str,
        token_number: str,
        chamber_room: str,
        turns_ahead: int,
        language: str = "en",
    ) -> bool:
        del phone_number, token_number, chamber_room, turns_ahead, language
        return False


class _PagingSessionService:
    def __init__(self, session: SessionState) -> None:
        self.session = session
        self.paged_calls: list[dict[str, Any]] = []

    async def get_session(self, session_id: UUID) -> SessionState:
        assert session_id == self.session.session_id
        return self.session

    async def record_patient_paged(
        self,
        *,
        session_id: UUID,
        token_number: str,
        chamber_room: str,
    ) -> None:
        self.paged_calls.append(
            {
                "session_id": session_id,
                "token_number": token_number,
                "chamber_room": chamber_room,
            }
        )


@pytest.mark.asyncio
async def test_page_patient_does_not_report_success_when_delivery_is_unavailable() -> None:
    """A false notification result must not become a successful patient page."""
    session_id = uuid4()
    session = SessionState(
        session_id=session_id,
        patient_language="en",
        created_at=datetime.now(UTC),
        status=SessionStatus.COMPLETED,
        token_number="CARD-R-14",  # noqa: S106
        chamber_room="Room 302",
    )
    session_service = _PagingSessionService(session)

    response = await page_patient(
        body=PagePatientRequest(
            session_id=session_id,
            phone_number="9876543210",
            turns_ahead=2,
        ),
        current_user={},
        session_svc=session_service,  # type: ignore[arg-type]
        notification_adapter=_UnavailableNotificationAdapter(),  # type: ignore[arg-type]
    )

    assert response.paged is False
    assert session_service.paged_calls == []
