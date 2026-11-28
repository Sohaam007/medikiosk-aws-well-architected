"""Medical records vault and consent sharing domain contracts for MediVoyage."""

from __future__ import annotations

from datetime import UTC, datetime
from enum import Enum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class DocumentType(str, Enum):
    """Category of international medical records and diagnostic files."""

    LAB_REPORT = "lab_report"
    IMAGING_SCAN = "imaging_scan"  # CT, MRI, PET, X-Ray, Ultrasound
    PRESCRIPTION = "prescription"
    DISCHARGE_SUMMARY = "discharge_summary"
    CLINICAL_NOTE = "clinical_note"
    PATHOLOGY_REPORT = "pathology_report"
    GENOMIC_REPORT = "genomic_report"
    INSURANCE_DOCUMENT = "insurance_document"
    OTHER = "other"


class ConsentSharingRule(BaseModel):
    """Granular cross-border consent rule governing access to a vaulted record."""

    model_config = ConfigDict(frozen=True)

    rule_id: UUID
    document_id: UUID
    recipient_provider_ids: list[UUID] = Field(
        default_factory=list,
        description=(
            "Authorized hospital/provider IDs. Empty list grants access to matched providers."
        ),
    )
    allow_ai_qualification: bool = True
    allow_teleconsultation_access: bool = True
    expires_at: datetime | None = None
    revoked: bool = False

    def is_authorized(
        self,
        provider_id: UUID | None = None,
        access_type: str = "view",
        current_time: datetime | None = None,
    ) -> bool:
        """Evaluate if access is permitted under this consent rule.

        Args:
            provider_id: Requesting hospital or clinic ID.
            access_type: Action requested ("view", "ai_qualification", "teleconsultation").
            current_time: Reference time for expiration checks (defaults to UTC now).

        Returns:
            True if authorized, False otherwise.
        """
        if self.revoked:
            return False

        if self.expires_at is not None and current_time is not None:
            rule_expiry = (
                self.expires_at
                if self.expires_at.tzinfo is not None
                else self.expires_at.replace(tzinfo=UTC)
            )
            ref_time = (
                current_time
                if current_time.tzinfo is not None
                else current_time.replace(tzinfo=UTC)
            )
            if ref_time > rule_expiry:
                return False

        if access_type == "ai_qualification" and not self.allow_ai_qualification:
            return False

        if access_type == "teleconsultation" and not self.allow_teleconsultation_access:
            return False

        if self.recipient_provider_ids:
            if provider_id is None:
                return False
            return provider_id in self.recipient_provider_ids

        return True


class MedicalDocument(BaseModel):
    """Encrypted clinical record stored in the MediVoyage vault."""

    model_config = ConfigDict(frozen=True)

    document_id: UUID
    patient_id: UUID
    case_id: UUID | None = None
    document_type: DocumentType
    file_name: str
    mime_type: str
    file_size_bytes: int
    storage_ref: str
    encryption_algorithm: str = "AES-256-GCM"
    file_hash_sha256: str
    uploaded_at: datetime
    extracted_summary: str | None = None
    metadata: dict[str, object] = Field(default_factory=dict)
    sharing_rules: list[ConsentSharingRule] = Field(default_factory=list)

    def is_shareable_with(
        self,
        provider_id: UUID,
        access_type: str = "view",
        current_time: datetime | None = None,
    ) -> bool:
        """Check if any active sharing rule authorizes the provider to access this document."""
        if not self.sharing_rules:
            # If no explicit rules exist, default to locked/restricted
            return False

        return any(
            rule.is_authorized(
                provider_id=provider_id, access_type=access_type, current_time=current_time
            )
            for rule in self.sharing_rules
        )
