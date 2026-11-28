"""Multi-currency exchange domain contracts for MediVoyage."""

from __future__ import annotations

from datetime import datetime
from enum import Enum

from pydantic import BaseModel, ConfigDict


class SupportedCurrency(str, Enum):
    """Core currencies supported for cross-border medical quotes and bookings."""

    USD = "USD"
    EUR = "EUR"
    GBP = "GBP"
    INR = "INR"
    THB = "THB"
    TRY = "TRY"
    SGD = "SGD"
    AED = "AED"


class CurrencyRate(BaseModel):
    """Bilateral foreign exchange rate."""

    model_config = ConfigDict(frozen=True)

    base_currency: str = "USD"
    target_currency: str
    rate: float
    last_updated: datetime


class CurrencyConversionResult(BaseModel):
    """Normalized monetary conversion output."""

    model_config = ConfigDict(frozen=True)

    original_amount: float
    original_currency: str
    converted_amount: float
    target_currency: str
    exchange_rate: float
    timestamp: datetime
