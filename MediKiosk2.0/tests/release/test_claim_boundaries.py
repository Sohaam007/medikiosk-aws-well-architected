"""Release-gate checks for the frozen SEVA claim boundary.

These checks read only the committed claim documents.  They deliberately do not
start the application or contact a provider: a local test must be able to catch
an unsafe claim before any runtime or external evidence is available.
"""

from __future__ import annotations

import re
from pathlib import Path

import pytest

REPOSITORY_ROOT = Path(__file__).resolve().parents[2]
CANONICAL_CLAIM_DOCS = {
    "submission": REPOSITORY_ROOT / "docs" / "SEVA_SUBMISSION.md",
    "evidence": REPOSITORY_ROOT / "docs" / "DEMO_EVIDENCE.md",
    "integrations": REPOSITORY_ROOT / "docs" / "INTEGRATIONS.md",
    "status": REPOSITORY_ROOT / "docs" / "STATUS.md",
}


def _read_claim_document(name: str) -> str:
    path = CANONICAL_CLAIM_DOCS[name]
    assert path.is_file(), f"canonical claim document is missing: {path}"
    return path.read_text(encoding="utf-8")


def _normalise(document: str) -> str:
    """Make required-phrase checks insensitive to Markdown line wrapping."""
    return " ".join(document.split()).casefold()


def _section_between(document: str, start: str, end: str) -> str:
    start_index = document.index(start) + len(start)
    end_index = document.index(end, start_index)
    return document[start_index:end_index]


def _markdown_table_rows(table: str) -> dict[str, tuple[str, ...]]:
    rows: dict[str, tuple[str, ...]] = {}
    for line in table.splitlines():
        if not line.lstrip().startswith("|"):
            continue
        cells = tuple(cell.strip() for cell in line.strip().strip("|").split("|"))
        if (
            not cells
            or cells[0].startswith("---")
            or cells[0]
            in {
                "Demonstrated capability",
                "Capability",
            }
        ):
            continue
        rows[cells[0]] = cells
    return rows


@pytest.mark.parametrize(
    ("document_name", "required_phrases"),
    [
        (
            "submission",
            (
                "Mock/simulated by default; optional local model assets; not clinical validation",
                "Local explanation aid; not diagnosis",
                "Local non-binding candidates; no booking, payment, or live capacity",
                "Local structured handoff; not externally FHIR-validated",
                "We do not claim clinical validation, `>90% AUC`, diagnosis, live ABDM, PM-JAY",
            ),
        ),
        (
            "evidence",
            (
                "Screening review signal only; no diagnosis or clinical validation claim.",
                (
                    "Non-binding cardiology candidates; no doctor selection, booking, "
                    "payment, or capacity claim."
                ),
                "Provider-capable but unverified",
                (
                    "Queue, audit, summary, and FHIR-shaped output; not external FHIR "
                    "compliance evidence."
                ),
                "Never call a local FHIR-shaped bundle “FHIR-compliant” without external validator",
            ),
        ),
        (
            "integrations",
            (
                "dated, reproducible test proves the external flow with approved credentials",
                "ABDM QR/webhook/SSE",
                "PM-JAY",
                "WhatsApp",
                "Hospital/EHR",
            ),
        ),
        (
            "status",
            (
                (
                    "SEVA scope | Frozen local demo track | CardioVision → intake → "
                    "clinician handoff; no live provider claims."
                ),
                (
                    "CardioVision | Working bounded slice | Deterministic mock plus "
                    "optional local XGBoost assets; not clinical validation."
                ),
                (
                    "Summary/FHIR | Local output | FHIR-shaped/minimal bundle; external "
                    "validator/destination push unproven."
                ),
                (
                    "ABDM | Local simulation | QR/webhook/SSE behavior is in-process; "
                    "production gateway not connected."
                ),
                "PM-JAY | Mock | No live NHA eligibility verification.",
                "WhatsApp | Mock | No live Meta delivery/readback.",
            ),
        ),
    ],
)
def test_canonical_claim_documents_keep_explicit_boundaries(
    document_name: str, required_phrases: tuple[str, ...]
) -> None:
    """Keep the frozen Track A documents explicit about unsupported claims."""
    document = _normalise(_read_claim_document(document_name))
    missing = [phrase for phrase in required_phrases if _normalise(phrase) not in document]

    assert not missing, (
        f"{document_name} claim document is missing its release boundary phrases: "
        + ", ".join(repr(phrase) for phrase in missing)
    )


def test_positive_submission_claims_do_not_widen_the_frozen_boundary() -> None:
    """The positive claim paragraph must not contain unsupported claim language."""
    document = _read_claim_document("submission")
    positive_claims = _section_between(
        document,
        "## Claims we do and do not make",
        "We do not claim",
    )
    forbidden_patterns = (
        re.compile(r"\bclinical validation\b", re.IGNORECASE),
        re.compile(r"\bdiagnos(?:is|e|tic)\b", re.IGNORECASE),
        re.compile(r"\bFHIR[- ]compliant\b", re.IGNORECASE),
        re.compile(r"\blive (?:provider|integration|connectivity|capacity)\b", re.IGNORECASE),
    )
    violations = [
        pattern.pattern for pattern in forbidden_patterns if pattern.search(positive_claims)
    ]

    assert not violations, (
        "the positive SEVA claim paragraph contains unsupported claim language: "
        + ", ".join(violations)
    )


def test_track_a_matrix_uses_only_non_promotional_claim_labels() -> None:
    """Every demonstrated capability remains local, simulated, or unverified."""
    document = _read_claim_document("evidence")
    matrix = _section_between(document, "## Canonical Track A claim matrix", "## Evidence naming")
    rows = _markdown_table_rows(matrix)
    required_capabilities = frozenset(
        {
            "CardioVision screen",
            "Explanation",
            "Referral candidates",
            "Voice/touch intake",
            "Document/OCR path",
            "Clinician handoff",
            "Offline/auth-failure/reset",
        }
    )
    assert required_capabilities <= rows.keys(), (
        "Track A claim matrix is missing capabilities: "
        + repr(sorted(required_capabilities - rows.keys()))
    )
    allowed_labels = frozenset(
        {
            "Mock/simulated by default; optional local model assets",
            "Local",
            "Local; speech transcription mock/simulated",
            "Provider-capable but unverified",
            "Local fallback",
        }
    )
    unexpected = {
        capability: cells[1]
        for capability, cells in rows.items()
        if len(cells) < 3 or cells[1] not in allowed_labels
    }

    assert unexpected == {}, (
        "Track A claim matrix contains an unsupported implementation label: " + repr(unexpected)
    )


def test_current_integration_matrix_has_no_live_or_sandbox_verified_rows() -> None:
    """The current integration matrix cannot advertise unverified live access."""
    document = _read_claim_document("integrations")
    matrix = _section_between(
        document,
        "## Current integration matrix",
        "## Known external-data boundaries",
    )
    rows = _markdown_table_rows(matrix)
    required_capabilities = frozenset({"ABDM QR/webhook/SSE", "PM-JAY", "WhatsApp", "Hospital/EHR"})
    assert required_capabilities <= rows.keys(), (
        "current integration matrix is missing boundary rows: "
        + repr(sorted(required_capabilities - rows.keys()))
    )
    allowed_statuses = frozenset(
        {"Local", "Local/mock", "Mock", "Planned", "Planned/local", "Provider-capable"}
    )
    unexpected_statuses = {
        capability: cells[2]
        for capability, cells in rows.items()
        if len(cells) < 3 or cells[2] not in allowed_statuses
    }

    assert unexpected_statuses == {}, (
        "current integration matrix advertises an unsupported status: " + repr(unexpected_statuses)
    )
