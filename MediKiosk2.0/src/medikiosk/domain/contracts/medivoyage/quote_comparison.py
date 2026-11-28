"""Quote comparison and normalization domain contracts for MediVoyage."""

from __future__ import annotations

from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class NormalizedLineItem(BaseModel):
    """Normalized line item converted to patient's target currency."""

    model_config = ConfigDict(frozen=True)

    category: str
    description: str
    original_amount: float
    original_currency: str
    normalized_amount: float
    target_currency: str
    is_optional: bool = False


class NormalizedQuote(BaseModel):
    """Provider quote normalized to standard currency with itemized breakdowns."""

    model_config = ConfigDict(frozen=True)

    quote_id: UUID
    provider_id: UUID
    provider_name: str | None = None
    original_amount: float
    original_currency: str
    normalized_total: float
    target_currency: str
    estimated_stay_days: int | None = None
    inclusions: list[str] = Field(default_factory=list)
    exclusions: list[str] = Field(default_factory=list)
    normalized_line_items: list[NormalizedLineItem] = Field(default_factory=list)


class QuoteComparisonResult(BaseModel):
    """Side-by-side multi-provider quote comparison summary."""

    model_config = ConfigDict(frozen=True)

    case_id: UUID
    target_currency: str
    quotes: list[NormalizedQuote] = Field(default_factory=list)
    lowest_quote_id: UUID | None = None
    highest_quote_id: UUID | None = None
    summary_text: str
    cost_differences: dict[str, float] = Field(default_factory=dict)
