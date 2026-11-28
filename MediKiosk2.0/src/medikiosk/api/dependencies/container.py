"""
Dependency injection container for FastAPI.

This is the ONLY file in api/ allowed to import from medikiosk.adapters.*.
It wires Settings → Engine → Repositories/Adapters → Services for
clean injection into route handlers.

Stub repository classes (_SQLDocumentRepository, _SQLSummaryRepository,
_SQLFHIRRepository) are inline private implementations that satisfy the
port protocols until concrete Wave-6 adapters are written.
"""

from __future__ import annotations

import asyncio
import uuid
from collections.abc import AsyncGenerator, Awaitable, Callable
from functools import lru_cache
from typing import Annotated

import structlog
from fastapi import Depends, Request
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker

from medikiosk.adapters.cache.memory import InMemoryCacheAdapter
from medikiosk.adapters.cardiovision import CardioVisionAdapter

# ── Infrastructure imports (ONLY allowed here) ─────────────────────────────────
from medikiosk.adapters.config import LLMProvider, Settings, get_settings
from medikiosk.adapters.database.audit_repo import SQLAuditRepository
from medikiosk.adapters.database.campaign_repo import SQLCampaignRepository
from medikiosk.adapters.database.community_repo import SQLCommunityRepository
from medikiosk.adapters.database.document_repo import SQLDocumentRepository
from medikiosk.adapters.database.engine import (
    get_db_session,
    get_engine,
    get_session_factory,
)
from medikiosk.adapters.database.fhir_repo import SQLFHIRRepository
from medikiosk.adapters.database.referral_outcome_repo import SQLReferralOutcomeRepository
from medikiosk.adapters.database.session_repo import SQLSessionRepository
from medikiosk.adapters.database.summary_repo import SQLSummaryRepository
from medikiosk.adapters.llm.gemini import GeminiAdapter
from medikiosk.adapters.llm.openai_adapter import OpenAIAdapter
from medikiosk.adapters.messaging.sqs_ocr import SQSOCRQueueAdapter
from medikiosk.adapters.organ_registry import load_organ_registry
from medikiosk.adapters.screening.registry import (
    create_default_registry,
)
from medikiosk.adapters.storage.local import LocalStorageAdapter
from medikiosk.adapters.storage.s3 import S3StorageAdapter
from medikiosk.domain.contracts import IntakeSession, SessionState
from medikiosk.domain.contracts.organ_registry import OrganRegistryContract
from medikiosk.domain.report_analyzer import ReportAnalyzer

# ── Port interfaces ────────────────────────────────────────────────────────────
from medikiosk.ports.audit import AuditRepository
from medikiosk.ports.cache import CachePort
from medikiosk.ports.campaign import CampaignRepository
from medikiosk.ports.comms import NotificationPort
from medikiosk.ports.community import CommunityRepository
from medikiosk.ports.database import (
    DocumentRepository,
    FHIRRepository,
    ReferralOutcomeRepository,
    SummaryRepository,
)
from medikiosk.ports.doctor import DoctorRepository
from medikiosk.ports.insurance import PMJAYEligibilityPort
from medikiosk.ports.llm import LLMPort
from medikiosk.ports.ocr_queue import OCRQueuePort
from medikiosk.ports.package import PackageCatalogPort
from medikiosk.ports.screening import CardiovascularScreeningPort
from medikiosk.ports.screening_registry import DiseaseRegistryPort
from medikiosk.ports.storage import StoragePort

# ── Service imports ────────────────────────────────────────────────────────────
from medikiosk.services.assistant_service import AssistantService
from medikiosk.services.campaign_service import CampaignService
from medikiosk.services.community_service import CommunityService
from medikiosk.services.intake_service import IntakeService
from medikiosk.services.journey_body_service import JourneyBodyService
from medikiosk.services.multidisease_service import MultiDiseaseScreeningService
from medikiosk.services.ocr_service import OCRService
from medikiosk.services.pharma_safety_service import PharmaSafetyService
from medikiosk.services.referral_outcome_service import ReferralOutcomeService
from medikiosk.services.session_service import SessionService
from medikiosk.services.summary_service import SummaryService

log = structlog.get_logger(__name__)


# ──────────────────────────────────────────────────────────────────────────────
# Infrastructure dependencies
# ──────────────────────────────────────────────────────────────────────────────


def get_settings_dep() -> Settings:
    """Return the cached application Settings instance.

    Returns:
        The global Settings singleton.
    """
    return get_settings()


def get_engine_dep(
    settings: Annotated[Settings, Depends(get_settings_dep)],
) -> AsyncEngine:
    """Provide the cached async SQLAlchemy engine.

    Args:
        settings: Injected Settings.

    Returns:
        Cached AsyncEngine bound to settings.effective_database_url.
    """
    db_url = settings.effective_database_url
    ssl_mode = settings.database_ssl.strip()
    if ssl_mode:
        return get_engine(db_url, ssl_mode=ssl_mode)
    return get_engine(db_url)


def get_session_factory_dep(
    engine: Annotated[AsyncEngine, Depends(get_engine_dep)],
) -> async_sessionmaker[AsyncSession]:
    """Create an async session factory from the engine.

    Args:
        engine: Injected AsyncEngine.

    Returns:
        async_sessionmaker ready to yield AsyncSession instances.
    """
    return get_session_factory(engine)


async def get_db_dep(
    factory: Annotated[async_sessionmaker[AsyncSession], Depends(get_session_factory_dep)],
) -> AsyncGenerator[AsyncSession, None]:
    """Yield a managed AsyncSession per request.

    Commits on success, rolls back on any exception, always closes.

    Args:
        factory: Injected async_sessionmaker.

    Yields:
        An AsyncSession for the current request.
    """
    async for db in get_db_session(factory):
        yield db


# ──────────────────────────────────────────────────────────────────────────────
# Repository dependencies
# ──────────────────────────────────────────────────────────────────────────────


def get_session_repo_dep(
    db: Annotated[AsyncSession, Depends(get_db_dep)],
) -> SQLSessionRepository:
    """Provide a SQLSessionRepository for the current request.

    Args:
        db: Injected AsyncSession.

    Returns:
        SQLSessionRepository bound to db.
    """
    return SQLSessionRepository(db)


def get_audit_repo_dep(
    db: Annotated[AsyncSession, Depends(get_db_dep)],
) -> SQLAuditRepository:
    """Provide a SQLAuditRepository for the current request.

    Args:
        db: Injected AsyncSession.

    Returns:
        SQLAuditRepository bound to db.
    """
    return SQLAuditRepository(db)


def get_document_repo_dep(
    db: Annotated[AsyncSession, Depends(get_db_dep)],
) -> DocumentRepository:
    """Provide a DocumentRepository for the current request.

    Args:
        db: Injected AsyncSession.

    Returns:
        SQLDocumentRepository bound to db.
    """
    return SQLDocumentRepository(db)


def get_summary_repo_dep(
    db: Annotated[AsyncSession, Depends(get_db_dep)],
) -> SummaryRepository:
    """Provide a SummaryRepository for the current request.

    Args:
        db: Injected AsyncSession.

    Returns:
        SQLSummaryRepository bound to db.
    """
    return SQLSummaryRepository(db)


def get_fhir_repo_dep(
    db: Annotated[AsyncSession, Depends(get_db_dep)],
) -> FHIRRepository:
    """Provide a FHIRRepository for the current request.

    Args:
        db: Injected AsyncSession.

    Returns:
        SQLFHIRRepository bound to db.
    """
    return SQLFHIRRepository(db)


def get_referral_outcome_repo_dep(
    db: Annotated[AsyncSession, Depends(get_db_dep)],
) -> ReferralOutcomeRepository:
    """Provide the local SQL referral outcome repository."""
    return SQLReferralOutcomeRepository(db)


def get_campaign_repo_dep(
    db: Annotated[AsyncSession, Depends(get_db_dep)],
) -> CampaignRepository:
    """Provide the SQL campaign repository."""
    return SQLCampaignRepository(db)


def get_community_repo_dep(
    db: Annotated[AsyncSession, Depends(get_db_dep)],
) -> CommunityRepository:
    """Provide the SQL Community Hospital Insights Hub repository."""
    return SQLCommunityRepository(db)


# ──────────────────────────────────────────────────────────────────────────────
# Adapter dependencies
# ──────────────────────────────────────────────────────────────────────────────


@lru_cache(maxsize=4)
def _get_gemini_adapter(
    api_key: str,
    model_name: str,
    max_input_tokens: int,
    max_output_tokens: int,
) -> GeminiAdapter:
    """Cache GeminiAdapter by configuration to reuse client sessions."""
    return GeminiAdapter(
        api_key=api_key,
        model_name=model_name,
        max_input_tokens=max_input_tokens,
        max_output_tokens=max_output_tokens,
    )


@lru_cache(maxsize=4)
def _get_openai_adapter(
    api_key: str,
    model_name: str,
    max_output_tokens: int,
) -> OpenAIAdapter:
    """Cache OpenAIAdapter by configuration to reuse client sessions."""
    return OpenAIAdapter(
        api_key=api_key,
        model_name=model_name,
        max_output_tokens=max_output_tokens,
    )


def get_llm_dep(
    settings: Annotated[Settings, Depends(get_settings_dep)],
) -> LLMPort:
    """Provide the configured LLM adapter.

    Selects cached GeminiAdapter or OpenAIAdapter based on settings.llm_provider.

    Args:
        settings: Injected Settings.

    Returns:
        An LLMPort implementation.
    """
    if settings.llm_provider == LLMProvider.GEMINI:
        return _get_gemini_adapter(  # type: ignore[return-value]
            api_key=settings.effective_gemini_api_key,
            model_name=settings.gemini_model,
            max_input_tokens=settings.llm_max_input_tokens,
            max_output_tokens=settings.llm_max_output_tokens,
        )
    return _get_openai_adapter(  # type: ignore[return-value]
        api_key=settings.effective_openai_api_key,
        model_name=settings.openai_model,
        max_output_tokens=settings.llm_max_output_tokens,
    )


@lru_cache(maxsize=4)
def _get_s3_storage(bucket_name: str, region_name: str | None) -> S3StorageAdapter:
    """Cache S3StorageAdapter per bucket/region so the boto3 client pool is reused."""
    return S3StorageAdapter(bucket_name=bucket_name, region_name=region_name)


def get_storage_dep(
    settings: Annotated[Settings, Depends(get_settings_dep)],
) -> StoragePort:
    """Provide the configured storage adapter (S3 when configured, else local filesystem).

    Args:
        settings: Injected Settings.

    Returns:
        S3StorageAdapter when settings.s3_bucket_name is set, else LocalStorageAdapter.
    """
    bucket_name = settings.s3_bucket_name.strip()
    if bucket_name:
        return _get_s3_storage(bucket_name, settings.aws_region.strip() or None)
    return LocalStorageAdapter(settings.storage_base_path)


_shared_in_memory_cache: InMemoryCacheAdapter | None = None
_shared_session_locks: dict[uuid.UUID, asyncio.Lock] = {}
_shared_doctor_repo: DoctorRepository | None = None
_shared_package_catalog: PackageCatalogPort | None = None
_shared_pmjay_adapter: PMJAYEligibilityPort | None = None
_shared_notification_adapter: NotificationPort | None = None


def get_cache_dep() -> CachePort:
    """Provide the in-memory cache adapter.

    Returns:
        InMemoryCacheAdapter singleton for dev/test fallback.
    """
    global _shared_in_memory_cache
    if _shared_in_memory_cache is None:
        _shared_in_memory_cache = InMemoryCacheAdapter()
    return _shared_in_memory_cache


def get_doctor_repo_dep() -> DoctorRepository:
    """Provide the cached DoctorRepository."""
    global _shared_doctor_repo
    if _shared_doctor_repo is None:
        from medikiosk.adapters.doctor.postgres_repo import InMemoryDoctorRepository

        _shared_doctor_repo = InMemoryDoctorRepository()
    return _shared_doctor_repo


def get_package_catalog_dep() -> PackageCatalogPort:
    """Provide the cached PackageCatalogPort."""
    global _shared_package_catalog
    if _shared_package_catalog is None:
        from medikiosk.adapters.package.mock_repo import InMemoryPackageCatalog

        _shared_package_catalog = InMemoryPackageCatalog()
    return _shared_package_catalog


def get_pmjay_adapter_dep() -> PMJAYEligibilityPort:
    """Provide the cached PMJAYEligibilityPort."""
    global _shared_pmjay_adapter
    if _shared_pmjay_adapter is None:
        from medikiosk.adapters.insurance.mock_pmjay import MockPMJAYAdapter

        _shared_pmjay_adapter = MockPMJAYAdapter()
    return _shared_pmjay_adapter


def get_notification_adapter_dep() -> NotificationPort:
    """Provide the cached NotificationPort."""
    global _shared_notification_adapter
    if _shared_notification_adapter is None:
        from medikiosk.adapters.comms.mock_whatsapp import MockWhatsAppNotificationAdapter

        _shared_notification_adapter = MockWhatsAppNotificationAdapter()
    return _shared_notification_adapter


@lru_cache(maxsize=4)
def _get_cardiovision_adapter(mode: str, model_dir: str) -> CardioVisionAdapter:
    """Cache CardioVisionAdapter per mode/directory to reuse loaded XGBoost artifacts."""
    return CardioVisionAdapter(mode=mode, model_dir=model_dir)


def get_screening_dep(
    settings: Annotated[Settings, Depends(get_settings_dep)],
) -> CardiovascularScreeningPort:
    """Provide the cached bounded CardioVision screening adapter."""
    return _get_cardiovision_adapter(
        mode=settings.cardiovision_mode,
        model_dir=settings.cardiovision_model_dir,
    )


# ──────────────────────────────────────────────────────────────────────────────
# Service dependencies
# ──────────────────────────────────────────────────────────────────────────────


def get_session_service_dep(
    session_repo: Annotated[SQLSessionRepository, Depends(get_session_repo_dep)],
    audit_repo: Annotated[SQLAuditRepository, Depends(get_audit_repo_dep)],
    settings: Annotated[Settings, Depends(get_settings_dep)],
) -> SessionService:
    """Provide the SessionService for the current request.

    Args:
        session_repo: Injected SQLSessionRepository.
        audit_repo: Injected SQLAuditRepository.
        settings: Injected Settings (for session_ttl_seconds).

    Returns:
        SessionService wired with repos, shared locks, and TTL from settings.
    """
    return SessionService(
        session_repo,
        audit_repo,
        ttl_seconds=settings.session_ttl_seconds,
        session_locks=_shared_session_locks,
    )


def get_intake_service_dep(
    session_repo: Annotated[SQLSessionRepository, Depends(get_session_repo_dep)],
    audit_repo: Annotated[SQLAuditRepository, Depends(get_audit_repo_dep)],
    llm: Annotated[LLMPort, Depends(get_llm_dep)],
    cache: Annotated[CachePort, Depends(get_cache_dep)],
    settings: Annotated[Settings, Depends(get_settings_dep)],
) -> IntakeService:
    """Provide the IntakeService for the current request.

    Args:
        session_repo: Injected SQLSessionRepository.
        audit_repo: Injected SQLAuditRepository.
        llm: Injected LLMPort.
        cache: Injected CachePort.
        settings: Injected Settings.

    Returns:
        IntakeService wired with all dependencies and shared locks.
    """
    return IntakeService(
        session_repo,
        audit_repo,
        llm,
        cache,
        settings.session_ttl_seconds,
        session_locks=_shared_session_locks,
    )


def get_queue_poll_loader_dep(
    request: Request,
    settings: Annotated[Settings, Depends(get_settings_dep)],
    llm: Annotated[LLMPort, Depends(get_llm_dep)],
    cache: Annotated[CachePort, Depends(get_cache_dep)],
) -> Callable[[str], Awaitable[tuple[list[SessionState], dict[uuid.UUID, IntakeSession]]]]:
    """Provide a short-lived DB loader for SSE queue polling.

    Opens and closes a fresh database session on each poll iteration so SSE
    streams never pin pooled DB connections across idle sleep intervals.
    """

    async def _load_snapshot(
        department_id: str,
    ) -> tuple[list[SessionState], dict[uuid.UUID, IntakeSession]]:
        overrides = request.app.dependency_overrides
        session_override = overrides.get(get_session_service_dep)
        intake_override = overrides.get(get_intake_service_dep)
        if session_override is not None:
            session_svc: SessionService = session_override()
            sessions = await session_svc.list_active_sessions(
                tenant_id="default", department_id=department_id
            )
            intake_svc: IntakeService | None = intake_override() if intake_override else None
            intakes: dict[uuid.UUID, IntakeSession] = {}
            if intake_svc is not None:
                for sess in sessions:
                    intake = await intake_svc.get_intake_session(sess.session_id)
                    if intake is not None:
                        intakes[sess.session_id] = intake
            return sessions, intakes

        engine = get_engine_dep(settings)
        factory = get_session_factory_dep(engine)
        async for db in get_db_session(factory):
            s_repo = SQLSessionRepository(db)
            a_repo = SQLAuditRepository(db)
            s_svc = SessionService(
                s_repo,
                a_repo,
                ttl_seconds=settings.session_ttl_seconds,
                session_locks=_shared_session_locks,
            )
            i_svc = IntakeService(
                s_repo,
                a_repo,
                llm,
                cache,
                settings.session_ttl_seconds,
                session_locks=_shared_session_locks,
            )
            sessions = await s_svc.list_active_sessions(
                tenant_id="default", department_id=department_id
            )
            intakes = {}
            for sess in sessions:
                intake = await i_svc.get_intake_session(sess.session_id)
                if intake is not None:
                    intakes[sess.session_id] = intake
            return sessions, intakes
        return [], {}

    return _load_snapshot


@lru_cache(maxsize=4)
def _get_sqs_ocr_queue(queue_url: str, region_name: str | None) -> SQSOCRQueueAdapter:
    """Cache SQSOCRQueueAdapter per queue URL/region to reuse the boto3 SQS client."""
    return SQSOCRQueueAdapter(queue_url=queue_url, region_name=region_name)


def get_ocr_queue_dep(
    settings: Annotated[Settings, Depends(get_settings_dep)],
) -> OCRQueuePort | None:
    """Provide optional SQS async OCR queue dispatcher when SQS_OCR_QUEUE_URL is configured."""
    queue_url = settings.sqs_ocr_queue_url.strip()
    if not queue_url:
        return None
    return _get_sqs_ocr_queue(queue_url, settings.aws_region.strip() or None)


def get_ocr_service_dep(
    llm: Annotated[LLMPort, Depends(get_llm_dep)],
    storage: Annotated[StoragePort, Depends(get_storage_dep)],
    document_repo: Annotated[DocumentRepository, Depends(get_document_repo_dep)],
    audit_repo: Annotated[SQLAuditRepository, Depends(get_audit_repo_dep)],
    ocr_queue: Annotated[OCRQueuePort | None, Depends(get_ocr_queue_dep)],
) -> OCRService:
    """Provide the OCRService for the current request."""
    return OCRService(llm, storage, document_repo, audit_repo, ocr_queue=ocr_queue)


def get_summary_service_dep(
    llm: Annotated[LLMPort, Depends(get_llm_dep)],
    summary_repo: Annotated[SummaryRepository, Depends(get_summary_repo_dep)],
    fhir_repo: Annotated[FHIRRepository, Depends(get_fhir_repo_dep)],
    audit_repo: Annotated[SQLAuditRepository, Depends(get_audit_repo_dep)],
) -> SummaryService:
    """Provide the SummaryService for the current request.

    Args:
        llm: Injected LLMPort.
        summary_repo: Injected SummaryRepository.
        fhir_repo: Injected FHIRRepository.
        audit_repo: Injected SQLAuditRepository.

    Returns:
        SummaryService wired with all dependencies.
    """
    return SummaryService(llm, summary_repo, fhir_repo, audit_repo)


def get_referral_outcome_service_dep(
    outcome_repo: Annotated[ReferralOutcomeRepository, Depends(get_referral_outcome_repo_dep)],
    session_repo: Annotated[SQLSessionRepository, Depends(get_session_repo_dep)],
    audit_repo: Annotated[SQLAuditRepository, Depends(get_audit_repo_dep)],
    cache: Annotated[CachePort, Depends(get_cache_dep)],
) -> ReferralOutcomeService:
    """Provide the clinician-only referral outcome service."""
    return ReferralOutcomeService(outcome_repo, session_repo, audit_repo, cache)


def get_campaign_service_dep(
    campaign_repo: Annotated[CampaignRepository, Depends(get_campaign_repo_dep)],
    audit_repo: Annotated[AuditRepository, Depends(get_audit_repo_dep)],
    settings: Annotated[Settings, Depends(get_settings_dep)],
) -> CampaignService:
    """Provide the Community Screening Campaign service."""
    sync_secret = settings.effective_jwt_secret
    return CampaignService(campaign_repo, audit_repo, sync_secret)


_default_disease_registry: DiseaseRegistryPort | None = None
_default_disease_registry_key: tuple[str, str] | None = None


def get_disease_registry_dep(
    settings: Annotated[Settings, Depends(get_settings_dep)],
) -> DiseaseRegistryPort:
    """Return the cached default multi-disease model registry."""
    global _default_disease_registry, _default_disease_registry_key
    desired_key = (settings.cardiovision_mode, settings.cardiovision_model_dir)
    if _default_disease_registry is None or _default_disease_registry_key != desired_key:
        _default_disease_registry = create_default_registry(
            cardiovision_mode=settings.cardiovision_mode,
            cardiovision_model_dir=settings.cardiovision_model_dir,
        )
        _default_disease_registry_key = desired_key
    return _default_disease_registry


def get_multidisease_service_dep(
    registry: Annotated[DiseaseRegistryPort, Depends(get_disease_registry_dep)],
    audit_repo: Annotated[SQLAuditRepository, Depends(get_audit_repo_dep)],
    cache: Annotated[CachePort, Depends(get_cache_dep)],
) -> MultiDiseaseScreeningService:
    """Provide the multi-disease screening service."""
    return MultiDiseaseScreeningService(registry, audit_repo, cache)


def get_assistant_service_dep(
    llm: Annotated[LLMPort, Depends(get_llm_dep)],
    audit_repo: Annotated[SQLAuditRepository, Depends(get_audit_repo_dep)],
    cache: Annotated[CachePort, Depends(get_cache_dep)],
    settings: Annotated[Settings, Depends(get_settings_dep)],
) -> AssistantService:
    """Provide the AssistantService instance."""
    is_offline = settings.assistant_force_offline or not settings.is_llm_configured()
    return AssistantService(
        llm=llm,
        audit_repo=audit_repo,
        cache=cache,
        is_offline_mode=is_offline,
    )


def get_pharma_safety_service_dep(
    session_repo: Annotated[SQLSessionRepository, Depends(get_session_repo_dep)],
    document_repo: Annotated[DocumentRepository, Depends(get_document_repo_dep)],
    audit_repo: Annotated[SQLAuditRepository, Depends(get_audit_repo_dep)],
    cache: Annotated[CachePort, Depends(get_cache_dep)],
) -> PharmaSafetyService:
    """Provide the PharmaSafetyService instance."""
    return PharmaSafetyService(
        session_repo=session_repo,
        document_repo=document_repo,
        audit_repo=audit_repo,
        cache=cache,
    )


_default_organ_registry: OrganRegistryContract | None = None
_default_report_analyzer: ReportAnalyzer | None = None


def get_organ_registry_dep() -> OrganRegistryContract:
    """Provide the clinical organ registry singleton."""
    global _default_organ_registry
    if _default_organ_registry is None:
        _default_organ_registry = load_organ_registry()
    return _default_organ_registry


def get_report_analyzer_dep(
    registry: Annotated[OrganRegistryContract, Depends(get_organ_registry_dep)],
) -> ReportAnalyzer:
    """Provide the report analyzer service."""
    global _default_report_analyzer
    if _default_report_analyzer is None:
        _default_report_analyzer = ReportAnalyzer(registry)
    return _default_report_analyzer


def get_journey_body_service_dep(
    registry: Annotated[OrganRegistryContract, Depends(get_organ_registry_dep)],
    analyzer: Annotated[ReportAnalyzer, Depends(get_report_analyzer_dep)],
) -> JourneyBodyService:
    """Provide the journey body service instance."""
    return JourneyBodyService(registry=registry, analyzer=analyzer)


def get_community_service_dep(
    community_repo: Annotated[CommunityRepository, Depends(get_community_repo_dep)],
    session_repo: Annotated[SQLSessionRepository, Depends(get_session_repo_dep)],
    audit_repo: Annotated[SQLAuditRepository, Depends(get_audit_repo_dep)],
    llm: Annotated[LLMPort, Depends(get_llm_dep)],
    cache: Annotated[CachePort, Depends(get_cache_dep)],
) -> CommunityService:
    """Provide the Verified Community Hospital Insights Hub service."""
    return CommunityService(
        community_repo=community_repo,
        session_repo=session_repo,
        audit_repo=audit_repo,
        llm=llm,
        cache=cache,
    )
