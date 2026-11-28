"""Payment domain contracts for MediVoyage cross-border healthcare payments."""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class PaymentStatus(str, Enum):
    """Payment transaction states."""

    PENDING = "pending"
    PROCESSING = "processing"
    SUCCEEDED = "succeeded"
    FAILED = "failed"
    REFUNDED = "refunded"
    PARTIALLY_REFUNDED = "partially_refunded"


class PaymentMethod(str, Enum):
    """Supported payment methods for medical travel bookings."""

    CREDIT_CARD = "credit_card"
    BANK_TRANSFER = "bank_transfer"
    CRYPTO = "crypto"
    INSURANCE_DIRECT = "insurance_direct"


class PaymentIntent(BaseModel):
    """Initial payment reservation and client checkout intent."""

    model_config = ConfigDict(frozen=True)

    intent_id: UUID
    booking_id: UUID
    patient_id: UUID
    amount: float = Field(gt=0, description="Amount must be positive")
    currency: str = "USD"
    status: PaymentStatus = PaymentStatus.PENDING
    client_secret: str
    idempotency_key: str
    created_at: datetime
    metadata: dict[str, object] = Field(default_factory=dict)


class PaymentTransaction(BaseModel):
    """Recorded financial settlement transaction."""

    model_config = ConfigDict(frozen=True)

    transaction_id: UUID
    intent_id: UUID
    booking_id: UUID
    amount: float = Field(gt=0, description="Amount must be positive")
    currency: str = "USD"
    payment_method: PaymentMethod
    status: PaymentStatus
    gateway_reference: str
    created_at: datetime
    error_message: str | None = None


class PaymentRefund(BaseModel):
    """Refund execution record."""

    model_config = ConfigDict(frozen=True)

    refund_id: UUID
    transaction_id: UUID
    amount: float = Field(gt=0, description="Amount must be positive")
    currency: str = "USD"
    reason: str
    status: PaymentStatus = PaymentStatus.REFUNDED
    created_at: datetime
