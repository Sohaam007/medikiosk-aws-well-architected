"""Patient account orchestration service for MediVoyage.

Handles patient registration, authentication, profile management, and account verification.
Strictly adheres to Clean Architecture: depends on ports and domain contracts only.
Logs zero PHI: opaque UUIDs and operational status only.
"""

from __future__ import annotations

import hashlib
import hmac
from datetime import UTC, datetime
from uuid import UUID, uuid4

import structlog

from medikiosk.domain.contracts.medivoyage import (
    ConsentPreferences,
    EmergencyContact,
    PatientAccount,
)
from medikiosk.ports.medivoyage import PatientAccountRepository

log = structlog.get_logger(__name__)


class PatientAccountService:
    """Orchestrates patient lifecycle, credential verification, and profile updates."""

    def __init__(
        self,
        patient_repo: PatientAccountRepository,
        password_salt: str = "medivoyage_dev_salt_2026",  # noqa: S107
    ) -> None:
        self._repo = patient_repo
        self._salt = password_salt.encode("utf-8")
        # In-memory credential hash store for mock/testing environments
        self._password_hashes: dict[UUID, str] = {}

    def _hash_password(self, password: str) -> str:
        """Derive deterministic cryptographic digest for password verification."""
        return hmac.new(self._salt, password.encode("utf-8"), hashlib.sha256).hexdigest()

    async def register(
        self,
        email: str,
        password: str,
        full_name: str,
        phone: str | None = None,
        preferred_language: str = "en",
        nationality: str | None = None,
        country_of_residence: str | None = None,
        emergency_contact: EmergencyContact | None = None,
        consent_preferences: ConsentPreferences | None = None,
        abha_id: str | None = None,
        passport_country: str | None = None,
    ) -> PatientAccount:
        """Register a new patient account with credential hashing.

        Args:
            email: Unique patient email.
            password: Plain text password (hashed immediately).
            full_name: Patient legal or preferred name.
            phone: Optional phone contact.
            preferred_language: ISO language code.
            nationality: Optional ISO country code.
            country_of_residence: Optional residence country code.
            emergency_contact: Optional emergency contact details.
            consent_preferences: Cross-border sharing consent settings.
            abha_id: Optional Ayushman Bharat Health Account ID.
            passport_country: Optional passport issuing country.

        Returns:
            Newly created PatientAccount domain contract.

        Raises:
            ValueError: If an account already exists with the given email.
        """
        norm_email = email.strip().lower()
        existing = await self._repo.get_by_email(norm_email)
        if existing:
            raise ValueError("Patient account with email already exists")

        patient_id = uuid4()
        now = datetime.now(UTC)

        account = PatientAccount(
            patient_id=patient_id,
            email=norm_email,
            full_name=full_name.strip(),
            phone=phone.strip() if phone else None,
            preferred_language=preferred_language.strip().lower(),
            nationality=nationality.strip().upper() if nationality else None,
            country_of_residence=country_of_residence.strip().upper()
            if country_of_residence
            else None,
            emergency_contact=emergency_contact,
            consent_preferences=consent_preferences or ConsentPreferences(),
            abha_id=abha_id.strip() if abha_id else None,
            passport_country=passport_country.strip().upper() if passport_country else None,
            is_verified=False,
            created_at=now,
            last_login_at=None,
        )

        self._password_hashes[patient_id] = self._hash_password(password)
        saved = await self._repo.save(account)
        log.info("patient_account_registered", patient_id=str(patient_id))
        return saved

    async def authenticate(self, email: str, password: str) -> PatientAccount | None:
        """Authenticate patient credentials and update login timestamp.

        Args:
            email: Registered patient email.
            password: Plain text password.

        Returns:
            Authenticated PatientAccount or None if invalid credentials.
        """
        norm_email = email.strip().lower()
        account = await self._repo.get_by_email(norm_email)
        if not account:
            log.warning("patient_auth_failed_unknown_email")
            return None

        expected_hash = self._password_hashes.get(account.patient_id)
        if expected_hash is None:
            log.warning("patient_auth_failed_no_credentials", patient_id=str(account.patient_id))
            return None

        provided_hash = self._hash_password(password)
        if not hmac.compare_digest(expected_hash, provided_hash):
            log.warning("patient_auth_failed_bad_password", patient_id=str(account.patient_id))
            return None

        now = datetime.now(UTC)
        await self._repo.update_last_login(account.patient_id, now)
        updated = account.model_copy(update={"last_login_at": now})
        log.info("patient_authenticated", patient_id=str(account.patient_id))
        return updated

    async def get_by_id(self, patient_id: UUID) -> PatientAccount | None:
        """Fetch patient account by ID."""
        return await self._repo.get_by_id(patient_id)

    async def get_by_email(self, email: str) -> PatientAccount | None:
        """Fetch patient account by normalized email."""
        return await self._repo.get_by_email(email.strip().lower())

    async def update_profile(
        self,
        patient_id: UUID,
        full_name: str | None = None,
        phone: str | None = None,
        preferred_language: str | None = None,
        nationality: str | None = None,
        country_of_residence: str | None = None,
        emergency_contact: EmergencyContact | None = None,
        consent_preferences: ConsentPreferences | None = None,
        passport_country: str | None = None,
        abha_id: str | None = None,
    ) -> PatientAccount:
        """Update patient profile attributes.

        Raises:
            ValueError: If patient is not found.
        """
        account = await self._repo.get_by_id(patient_id)
        if not account:
            raise ValueError(f"Patient account {patient_id} not found")

        updates: dict[str, object] = {}
        if full_name is not None:
            updates["full_name"] = full_name.strip()
        if phone is not None:
            updates["phone"] = phone.strip()
        if preferred_language is not None:
            updates["preferred_language"] = preferred_language.strip().lower()
        if nationality is not None:
            updates["nationality"] = nationality.strip().upper()
        if country_of_residence is not None:
            updates["country_of_residence"] = country_of_residence.strip().upper()
        if emergency_contact is not None:
            updates["emergency_contact"] = emergency_contact
        if consent_preferences is not None:
            updates["consent_preferences"] = consent_preferences
        if passport_country is not None:
            updates["passport_country"] = passport_country.strip().upper()
        if abha_id is not None:
            updates["abha_id"] = abha_id.strip()

        updated_account = account.model_copy(update=updates)
        saved = await self._repo.save(updated_account)
        log.info("patient_profile_updated", patient_id=str(patient_id))
        return saved

    async def verify_account(self, patient_id: UUID) -> PatientAccount:
        """Mark patient account as identity verified.

        Raises:
            ValueError: If patient is not found.
        """
        account = await self._repo.get_by_id(patient_id)
        if not account:
            raise ValueError(f"Patient account {patient_id} not found")

        verified = account.model_copy(update={"is_verified": True})
        saved = await self._repo.save(verified)
        log.info("patient_account_verified", patient_id=str(patient_id))
        return saved
