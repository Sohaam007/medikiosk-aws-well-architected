"""Unit tests for GeminiAdapter and LLM configuration helpers."""

from __future__ import annotations

from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from google.genai import errors as genai_errors
from pydantic import BaseModel, SecretStr

from medikiosk.adapters.config import LLMProvider, Settings
from medikiosk.adapters.llm.gemini import GeminiAdapter
from medikiosk.domain.errors import LLMError, LLMParseError


class _SampleSchema(BaseModel):
    summary: str
    score: int


def _make_api_error(code: int, message: str = "error") -> genai_errors.APIError:
    return genai_errors.APIError(code, {"error": {"message": message}}, None)


def test_gemini_adapter_defaults_to_valid_model_and_candidates() -> None:
    """Default model and candidate fallback chain must use valid Gemini model IDs."""
    adapter = GeminiAdapter(api_key="test-key")
    assert adapter._model_name == "gemini-2.5-flash"
    candidates = adapter._candidate_models()
    assert candidates[0] == "gemini-2.5-flash"
    assert "gemini-2.5-flash-lite" in candidates
    assert "gemini-3.5-flash-lite" not in candidates
    assert "gemini-3.8-flash" not in candidates


def test_gemini_adapter_treats_placeholder_key_as_unconfigured() -> None:
    """Example placeholder keys must leave the client unconfigured."""
    adapter = GeminiAdapter(api_key="your-gemini-api-key-here")
    assert adapter._client is None


@pytest.mark.asyncio
async def test_gemini_generate_requires_configured_key() -> None:
    adapter = GeminiAdapter(api_key="")
    with pytest.raises(LLMError, match="not configured"):
        await adapter.generate("prompt", "system")


@pytest.mark.asyncio
async def test_gemini_generate_falls_back_through_candidates_on_404() -> None:
    with patch("medikiosk.adapters.llm.gemini.genai.Client") as mock_client_cls:
        mock_generate = AsyncMock(
            side_effect=[
                _make_api_error(404, "not found"),
                SimpleNamespace(text="Fallback model succeeded"),
            ]
        )
        mock_client = MagicMock()
        mock_client.aio.models.generate_content = mock_generate
        mock_client_cls.return_value = mock_client

        adapter = GeminiAdapter(api_key="live-test-key", model_name="custom-missing-model")
        result = await adapter.generate("Hello", "System")

        assert result == "Fallback model succeeded"
        assert mock_generate.await_count == 2
        assert mock_generate.await_args_list[0].kwargs["model"] == "custom-missing-model"
        assert mock_generate.await_args_list[1].kwargs["model"] == "gemini-2.5-flash"


@pytest.mark.asyncio
async def test_gemini_generate_stops_immediately_on_rate_limit() -> None:
    with patch("medikiosk.adapters.llm.gemini.genai.Client") as mock_client_cls:
        mock_generate = AsyncMock(side_effect=_make_api_error(429, "quota"))
        mock_client = MagicMock()
        mock_client.aio.models.generate_content = mock_generate
        mock_client_cls.return_value = mock_client

        adapter = GeminiAdapter(api_key="live-test-key", max_rate_limit_retries=0)
        with pytest.raises(LLMError, match="rate limit"):
            await adapter.generate("Hello", "System")

        assert mock_generate.await_count == 1


@pytest.mark.asyncio
async def test_gemini_vision_validates_and_uses_candidate_fallback() -> None:
    with patch("medikiosk.adapters.llm.gemini.genai.Client") as mock_client_cls:
        mock_generate = AsyncMock(
            side_effect=[
                _make_api_error(404, "not found"),
                SimpleNamespace(text="BP 120/80 mmHg"),
            ]
        )
        mock_client = MagicMock()
        mock_client.aio.models.generate_content = mock_generate
        mock_client_cls.return_value = mock_client

        adapter = GeminiAdapter(api_key="live-test-key", model_name="custom-vision-model")
        text = await adapter.generate_vision("Extract vitals", b"fake-jpeg", "image/jpeg")

        assert text == "BP 120/80 mmHg"
        assert mock_generate.await_count == 2

        with pytest.raises(LLMError, match="Unsupported image MIME"):
            await adapter.generate_vision("Extract", b"data", "application/pdf")


@pytest.mark.asyncio
async def test_gemini_generate_structured_parses_fenced_json_and_retries() -> None:
    with patch("medikiosk.adapters.llm.gemini.genai.Client") as mock_client_cls:
        mock_generate = AsyncMock(
            side_effect=[
                SimpleNamespace(text="not json"),
                SimpleNamespace(text='```json\n{"summary": "ok", "score": 2}\n```'),
            ]
        )
        mock_client = MagicMock()
        mock_client.aio.models.generate_content = mock_generate
        mock_client_cls.return_value = mock_client

        adapter = GeminiAdapter(api_key="live-test-key")
        parsed = await adapter.generate_structured("prompt", "system", _SampleSchema)

        assert parsed == _SampleSchema(summary="ok", score=2)
        assert mock_generate.await_count == 2


@pytest.mark.asyncio
async def test_gemini_generate_structured_raises_parse_error_after_three_failures() -> None:
    with patch("medikiosk.adapters.llm.gemini.genai.Client") as mock_client_cls:
        mock_generate = AsyncMock(return_value=SimpleNamespace(text="invalid"))
        mock_client = MagicMock()
        mock_client.aio.models.generate_content = mock_generate
        mock_client_cls.return_value = mock_client

        adapter = GeminiAdapter(api_key="live-test-key")
        with pytest.raises(LLMParseError, match="after 3 attempts"):
            await adapter.generate_structured("prompt", "system", _SampleSchema)

        assert mock_generate.await_count == 3


def test_settings_llm_configuration_handles_placeholders_and_fallbacks() -> None:
    """Placeholder keys are treated as unconfigured; GOOGLE_API_KEY and OpenAI work."""
    placeholder = Settings(gemini_api_key=SecretStr("your-gemini-api-key-here"))
    assert placeholder.effective_gemini_api_key == ""
    assert placeholder.is_llm_configured() is False

    google_fallback = Settings(
        gemini_api_key=SecretStr(""),
        google_api_key=SecretStr("real-google-key"),
    )
    assert google_fallback.effective_gemini_api_key == "real-google-key"
    assert google_fallback.is_llm_configured() is True

    openai_cfg = Settings(
        llm_provider=LLMProvider.OPENAI,
        gemini_api_key=SecretStr(""),
        openai_api_key=SecretStr("sk-test-openai"),
    )
    assert openai_cfg.is_llm_configured() is True
    assert "http://127.0.0.1:5173" in openai_cfg.cors_origins_list
