"""Clinician queue routes: triage queue REST and SSE stream.

These routes are THIN controllers; no business logic lives here.
Real queue data from the database is deferred to a future wave - current
responses return empty queues so the API contract is established now.

Routes:
    GET /api/clinician/queue      - REST snapshot of the department queue
    GET /api/clinician/queue/live - SSE stream of real-time queue updates

RBAC:
    Both endpoints require ``Triage_Nurse`` or ``Attending_Physician``
    role (stubbed via ``require_clinician`` - Wave 6 will wire real JWT).

SECURITY:
    PHI MUST NOT appear in any queue entry. Only ``session_id`` (opaque)
    is permitted as a patient reference.
"""

from __future__ import annotations

import asyncio
import json
import uuid
from collections.abc import AsyncGenerator, Awaitable, Callable
from datetime import UTC, datetime
from typing import Annotated, Any

import structlog
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.exc import SQLAlchemyError

from medikiosk.api.dependencies.auth import require_clinician
from medikiosk.api.dependencies.container import (
    get_cache_dep,
    get_document_repo_dep,
    get_intake_service_dep,
    get_notification_adapter_dep,
    get_queue_poll_loader_dep,
    get_session_service_dep,
)
from medikiosk.api.schemas.clinician import (
    ClinicianOverviewResponse,
    PagePatientRequest,
    PagePatientResponse,
    QueueEntry,
    QueueResponse,
    SafetyAlertSchema,
    VerifyRxSafetyRequest,
    VerifyRxSafetyResponse,
)
from medikiosk.api.schemas.clinician import (
    ClinicianSessionDetailResponse as BaseClinicianSessionDetailResponse,
)
from medikiosk.domain.contracts import IntakeSession, SessionState
from medikiosk.domain.contracts.session import SessionStatus
from medikiosk.domain.errors import MediKioskError
from medikiosk.domain.pharma_safety import PharmaSafetyEngine
from medikiosk.ports.cache import CachePort
from medikiosk.ports.comms import NotificationPort
from medikiosk.ports.database import DocumentRepository
from medikiosk.services.intake_service import IntakeService
from medikiosk.services.session_service import SessionService

log = structlog.get_logger(__name__)

router = APIRouter(tags=["clinician"])


class ClinicianSessionDetailResponse(BaseClinicianSessionDetailResponse):
    """Full detail for a patient session including Phase X.2 vitals."""

    news2_score: int | None = None
    news2_risk_band: str | None = None
    vitals: dict[str, object] | None = None


# ─── Annotated dependency alias ───────────────────────────────────────────────

_ClinicianDep = Annotated[dict[str, object], Depends(require_clinician)]
_SessionServiceDep = Annotated[SessionService, Depends(get_session_service_dep)]
_IntakeServiceDep = Annotated[IntakeService, Depends(get_intake_service_dep)]
_DocumentRepoDep = Annotated[DocumentRepository, Depends(get_document_repo_dep)]
_CacheDep = Annotated[CachePort, Depends(get_cache_dep)]
_QueuePollLoaderDep = Annotated[
    Callable[[str], Awaitable[tuple[list[SessionState], dict[uuid.UUID, IntakeSession]]]],
    Depends(get_queue_poll_loader_dep),
]

# ─── Helpers ──────────────────────────────────────────────────────────────────


def _serialize_alert(alert: object) -> dict[str, object]:
    """Normalize either a TriageAlert model or dict into JSON-safe dict fields."""
    if isinstance(alert, dict):
        return {str(k): v for k, v in alert.items()}
    if hasattr(alert, "model_dump"):
        dumped = alert.model_dump(mode="json")
        return {str(k): v for k, v in dumped.items()}
    p_raw = getattr(alert, "priority", "urgent")
    p_val = str(getattr(p_raw, "value", p_raw))
    return {
        "rule_name": getattr(alert, "rule_name", "Triage Alert"),
        "priority": p_val,
    }


def _derive_triage_priority(session: SessionState, intake: IntakeSession | None) -> str:
    """Compute critical|urgent|normal priority from IntakeSession alerts and NEWS2 score."""
    triage_priority = "normal"
    if intake is not None:
        has_critical = False
        has_urgent = False
        for alert in intake.triage_alerts:
            p: Any = (
                alert.get("priority")
                if isinstance(alert, dict)
                else getattr(alert, "priority", None)
            )
            p_val = str(getattr(p, "value", p)).lower() if p is not None else ""
            if p_val in ("critical", "immediate", "red"):
                has_critical = True
                break
            if p_val in ("urgent", "high", "yellow", "orange"):
                has_urgent = True
        if has_critical:
            triage_priority = "critical"
        elif has_urgent:
            triage_priority = "urgent"

    if session.news2_risk_band == "HIGH" or (
        session.news2_score is not None and session.news2_score >= 7
    ):
        triage_priority = "critical"
    elif session.news2_risk_band in ("MEDIUM", "LOW_MEDIUM") and triage_priority == "normal":
        triage_priority = "urgent"

    return triage_priority


def _build_queue_response(
    department_id: str,
    sessions: list[SessionState],
    intakes: dict[uuid.UUID, IntakeSession],
) -> QueueResponse:
    """Build priority-sorted QueueResponse from session and intake snapshots."""
    entries: list[QueueEntry] = []
    now = datetime.now(UTC)
    for sess in sessions:
        created_at = (
            sess.created_at
            if sess.created_at.tzinfo is not None
            else sess.created_at.replace(tzinfo=UTC)
        )
        wait_seconds = int((now - created_at).total_seconds())
        triage_priority = _derive_triage_priority(sess, intakes.get(sess.session_id))
        entries.append(
            QueueEntry(
                session_id=sess.session_id,
                department_id=department_id,
                triage_priority=triage_priority,
                wait_time_seconds=max(0, wait_seconds),
                status=sess.status.value,
            )
        )

    priority_order = {"critical": 0, "urgent": 1, "normal": 2}
    entries.sort(key=lambda e: (priority_order.get(e.triage_priority, 2), -e.wait_time_seconds))
    return QueueResponse(
        department_id=department_id,
        entries=entries,
        total_count=len(entries),
    )


async def _fetch_queue_response(
    department_id: str,
    session_svc: SessionService,
    intake_svc: IntakeService | None = None,
) -> QueueResponse:
    sessions = await session_svc.list_active_sessions(
        tenant_id="default", department_id=department_id
    )
    intakes: dict[uuid.UUID, IntakeSession] = {}
    if intake_svc is not None:
        for sess in sessions:
            try:
                intake = await intake_svc.get_intake_session(sess.session_id)
                if intake is not None:
                    intakes[sess.session_id] = intake
            except Exception as exc:
                log.warning(
                    "triage_priority_lookup_failed",
                    session_id=str(sess.session_id),
                    exc_type=type(exc).__name__,
                )
    return _build_queue_response(department_id, sessions, intakes)


_QueueSnapshot = tuple[list[SessionState], dict[uuid.UUID, IntakeSession]]


async def _queue_event_generator(
    department_id: str,
    poll_loader: Callable[[str], Awaitable[_QueueSnapshot]],
    *,
    poll_interval_seconds: float = 5.0,
    max_events: int | None = None,
) -> AsyncGenerator[str, None]:
    """Yield SSE-formatted events for the real-time queue stream using short-lived DB scopes."""
    emitted = 0
    try:
        while True:
            try:
                sessions, intakes = await poll_loader(department_id)
                queue_resp = _build_queue_response(department_id, sessions, intakes)
                state: dict[str, object] = {
                    "type": "queue_state",
                    "department_id": department_id,
                    "entries": [e.model_dump(mode="json") for e in queue_resp.entries],
                    "total_count": queue_resp.total_count,
                }
                yield f"data: {json.dumps(state)}\n\n"
            except (SQLAlchemyError, MediKioskError) as e:
                log.error("sse_queue_fetch_failed", exc_type=type(e).__name__)

            emitted += 1
            if max_events is not None and emitted >= max_events:
                break
            await asyncio.sleep(poll_interval_seconds)
    except (asyncio.CancelledError, GeneratorExit):
        log.debug("clinician_sse_client_disconnected", department_id=department_id)
        raise


# ─── Routes ───────────────────────────────────────────────────────────────────


@router.get("/api/clinician/queue", response_model=QueueResponse)
async def get_queue(
    current_user: _ClinicianDep,
    session_svc: _SessionServiceDep,
    intake_svc: _IntakeServiceDep,
    department_id: str = Query(default="general", description="Department to query"),
) -> QueueResponse:
    """Return the current triage queue for a department."""
    log.info("clinician_queue_requested", department_id=department_id)
    return await _fetch_queue_response(department_id, session_svc, intake_svc)


@router.get("/api/clinician/queue/live")
async def queue_live_stream(
    current_user: _ClinicianDep,
    poll_loader: _QueuePollLoaderDep,
    department_id: str = Query(default="general", description="Department to stream"),
    max_events: int | None = Query(
        default=None, ge=1, le=100, description="Optional bounded event count for testing"
    ),
) -> StreamingResponse:
    """Stream real-time triage queue updates via Server-Sent Events."""
    log.info("clinician_queue_live_connected", department_id=department_id)

    return StreamingResponse(
        _queue_event_generator(department_id, poll_loader, max_events=max_events),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",  # disable nginx buffering for SSE
        },
    )


_NotificationDep = Annotated[NotificationPort, Depends(get_notification_adapter_dep)]


@router.post("/api/clinician/queue/page-patient", response_model=PagePatientResponse)
async def page_patient(
    body: PagePatientRequest,
    current_user: _ClinicianDep,
    session_svc: _SessionServiceDep,
    notification_adapter: _NotificationDep,
) -> PagePatientResponse:
    """Page a patient in the virtual waiting room."""
    session = await session_svc.get_session(body.session_id)

    token = session.token_number
    chamber = session.chamber_room

    if not token or not chamber:
        raise HTTPException(
            status_code=400, detail="Session does not have a token or chamber assigned."
        )

    notification_sent = await notification_adapter.send_queue_paging(
        phone_number=body.phone_number,
        token_number=token,
        chamber_room=chamber,
        turns_ahead=body.turns_ahead,
    )

    if not notification_sent:
        return PagePatientResponse(
            paged=False,
            token=token,
            turns_ahead=body.turns_ahead,
        )

    await session_svc.record_patient_paged(
        session_id=body.session_id,
        token_number=token,
        chamber_room=chamber,
    )

    return PagePatientResponse(
        paged=True,
        token=token,
        turns_ahead=body.turns_ahead,
    )


@router.get("/api/clinician/overview", response_model=ClinicianOverviewResponse)
async def get_overview(
    current_user: _ClinicianDep,
    session_svc: _SessionServiceDep,
    intake_svc: _IntakeServiceDep,
    document_repo: _DocumentRepoDep,
) -> ClinicianOverviewResponse:
    """Return dashboard KPI summary metrics and active red-flag alert details."""
    log.info("clinician_overview_requested")

    active_sessions = await session_svc.list_active_sessions()
    now = datetime.now(UTC)
    completed_durations: list[float] = []
    intakes_completed = 0
    for s in active_sessions:
        if s.status == SessionStatus.COMPLETED:
            intakes_completed += 1
            created_at = (
                s.created_at
                if s.created_at.tzinfo is not None
                else s.created_at.replace(tzinfo=UTC)
            )
            completed_durations.append(max(0.0, (now - created_at).total_seconds()))

    avg_intake_time = (
        round(sum(completed_durations) / len(completed_durations), 1)
        if completed_durations
        else 0.0
    )

    active_red_flags: list[dict[str, object]] = []
    red_flags_caught = 0

    for s in active_sessions:
        try:
            intake = await intake_svc.get_intake_session(s.session_id)
        except Exception as exc:
            log.warning(
                "clinician_overview_intake_lookup_failed",
                session_id=str(s.session_id),
                exc_type=type(exc).__name__,
            )
            intake = None

        if intake is not None and intake.triage_alerts:
            red_flags_caught += len(intake.triage_alerts)
            for alert in intake.triage_alerts:
                serialized = _serialize_alert(alert)
                active_red_flags.append(
                    {
                        "session_id": str(s.session_id),
                        "token_number": s.token_number or "QUEUE",
                        "rule_name": serialized.get("rule_name", "Triage Alert"),
                        "priority": serialized.get("priority", "urgent"),
                    }
                )

    documents_processed = await document_repo.count_all()

    return ClinicianOverviewResponse(
        intakes_completed=intakes_completed,
        avg_intake_time_seconds=avg_intake_time,
        documents_processed=documents_processed,
        red_flags_caught=red_flags_caught,
        active_red_flags=active_red_flags,
    )


@router.get("/api/clinician/session/{session_id}", response_model=ClinicianSessionDetailResponse)
async def get_session_detail(
    session_id: str,
    current_user: _ClinicianDep,
    session_svc: _SessionServiceDep,
    intake_svc: _IntakeServiceDep,
    cache: _CacheDep,
) -> ClinicianSessionDetailResponse:
    """Return full patient profile, status, token, wait time, chief complaint, triage alerts,
    and timeline events.
    """
    try:
        session_uuid = uuid.UUID(session_id)
    except ValueError as err:
        raise HTTPException(status_code=400, detail="Invalid session ID") from err

    session = await session_svc.get_session(session_uuid)

    now = datetime.now(UTC)
    created_at = (
        session.created_at
        if session.created_at.tzinfo is not None
        else session.created_at.replace(tzinfo=UTC)
    )
    wait_time_seconds = int((now - created_at).total_seconds())

    triage_alerts: list[dict[str, object]] = []
    patient_profile: dict[str, object] | None = None
    chief_complaint: str | None = None
    timeline_events: list[dict[str, object]] = []

    intake = await intake_svc.get_intake_session(session_uuid)
    if intake is not None:
        triage_alerts = [_serialize_alert(a) for a in intake.triage_alerts]
        if intake.clinical_data:
            patient_profile = {str(k): v for k, v in intake.clinical_data.items()}
            raw_cc = intake.clinical_data.get("chief_complaint")
            if isinstance(raw_cc, str) and raw_cc.strip():
                chief_complaint = raw_cc.strip()
        timeline_events = [
            {
                "event": f"question:{q.clinical_domain.value}",
                "question_id": str(q.question_id),
            }
            for q in intake.questions_asked
        ]

    try:
        cached_intake = await cache.get(f"intake:{session.session_id}")
        if cached_intake:
            intake_data = json.loads(cached_intake)
            if not triage_alerts and isinstance(intake_data.get("triage_alerts"), list):
                triage_alerts = [_serialize_alert(a) for a in intake_data.get("triage_alerts", [])]
            if isinstance(intake_data.get("patient_profile"), dict):
                patient_profile = intake_data["patient_profile"]
            if isinstance(intake_data.get("chief_complaint"), str):
                chief_complaint = intake_data["chief_complaint"]
            if (
                isinstance(intake_data.get("timeline_events"), list)
                and intake_data["timeline_events"]
            ):
                timeline_events = intake_data["timeline_events"]
    except (json.JSONDecodeError, KeyError, TypeError, ValueError) as exc:
        log.warning(
            "clinician_session_detail_cache_lookup_failed",
            session_id=session_id,
            exc_type=type(exc).__name__,
        )

    vitals_data: dict[str, object] | None = None
    if session.vitals_json:
        try:
            loaded_vitals = json.loads(session.vitals_json)
            if isinstance(loaded_vitals, dict):
                vitals_data = loaded_vitals
        except (json.JSONDecodeError, TypeError, ValueError):
            vitals_data = None

    return ClinicianSessionDetailResponse(
        session_id=str(session.session_id),
        status=session.status.value,
        token_number=session.token_number,
        wait_time_seconds=max(0, wait_time_seconds),
        patient_profile=patient_profile,
        chief_complaint=chief_complaint,
        triage_alerts=triage_alerts,
        timeline_events=timeline_events,
        news2_score=session.news2_score,
        news2_risk_band=session.news2_risk_band,
        vitals=vitals_data,
    )


# ── Phase X.3 Pharmacovigilance DDI & Safety Firewall Routes ─────────────────


@router.post(
    "/api/clinician/verify-rx-safety",
    response_model=VerifyRxSafetyResponse,
    status_code=200,
)
async def verify_rx_safety(
    body: VerifyRxSafetyRequest,
    current_user: _ClinicianDep,
    session_svc: _SessionServiceDep,
) -> VerifyRxSafetyResponse:
    """Evaluate pharmacovigilance drug interactions, vitals contraindications, and allergies.

    Protected by clinician role. Zero-PHI telemetry logged: records only session_id,
    risk severity, and alert counts without exposing drug names or patient details.
    """
    session = await session_svc.get_session(body.session_id)
    if session.status == SessionStatus.TERMINATED:
        raise HTTPException(
            status_code=410,
            detail="Session has been terminated or purged",
        )

    vitals_data: dict[str, object] | None = None
    if session.vitals_json:
        try:
            loaded_vitals = json.loads(session.vitals_json)
            if isinstance(loaded_vitals, dict):
                vitals_data = loaded_vitals
        except (json.JSONDecodeError, TypeError, ValueError):
            vitals_data = None

    report = PharmaSafetyEngine.evaluate(
        prescribed_meds=body.prescribed_medications,
        existing_ocr_meds=body.existing_medications,
        allergies=body.allergies,
        vitals=vitals_data,
        symptoms_text=body.symptoms_text,
    )

    requires_override = report.severity == "CRITICAL_CONTRAINDICATION"
    now = datetime.now(UTC)

    log.info(
        "rx_safety_verified",
        session_id=str(body.session_id),
        is_safe=report.is_safe,
        severity=report.severity,
        alert_count=len(report.alerts),
        requires_override=requires_override,
    )

    return VerifyRxSafetyResponse(
        session_id=body.session_id,
        is_safe=report.is_safe,
        severity=report.severity,
        alerts=[
            SafetyAlertSchema(
                rule_id=a.rule_id,
                severity=a.severity,
                title=a.title,
                clinical_detail=a.clinical_detail,
                offending_agents=list(a.offending_agents),
            )
            for a in report.alerts
        ],
        requires_override=requires_override,
        evaluated_at=now.isoformat(),
        message=(
            f"Prescription safety evaluation completed with status: {report.severity}"
            if not requires_override
            else "CRITICAL CONTRAINDICATION DETECTED: Clinician override required"
        ),
    )
