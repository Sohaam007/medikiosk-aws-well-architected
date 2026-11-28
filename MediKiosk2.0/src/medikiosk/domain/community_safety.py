"""Pure anti-PII, deduplication, and deterministic synthesis helpers for Community Hub.

CRITICAL INVARIANT (domain/ purity):
- Never imports logging, os, random, network, DB, datetime.now, or uuid4.
- Never echoes raw detected PII substrings in error details.
"""

from __future__ import annotations

import hashlib
import re
from collections.abc import Sequence
from datetime import datetime

from medikiosk.domain.contracts.community import (
    CommunityHospitalProfile,
    CommunityReview,
    HospitalAISynthesis,
    VerificationTier,
)

# Regex rules detect PII patterns without retaining offending characters.
_EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
_INDIAN_PHONE_RE = re.compile(r"(?:\+?91[\s\-]?)?[6-9]\d{9}\b|\b\d{10,12}\b")
_ABHA_RE = re.compile(r"\b\d{2}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b")
_AADHAAR_RE = re.compile(r"\b[2-9]\d{3}[\s\-]?\d{4}[\s\-]?\d{4}\b")
_PAN_RE = re.compile(r"\b[A-Z]{5}\d{4}[A-Z]\b")
_PATIENT_TAG_RE = re.compile(
    r"\b(?:patient name|mrn|uhid|bed no|ward no|ipd no)\s*[:#\-]\s*\S+",
    re.IGNORECASE,
)


def detect_pii_categories(text: str) -> list[str]:
    """Return sorted PII violation categories detected in user-submitted text.

    Args:
        text: User-supplied free text to inspect.

    Returns:
        Sorted list of violated rule category identifiers (empty if clean).
    """
    if not text:
        return []
    violations: set[str] = set()
    if _EMAIL_RE.search(text):
        violations.add("email_address")
    if _ABHA_RE.search(text):
        violations.add("abha_health_id")
    if _AADHAAR_RE.search(text):
        violations.add("aadhaar_number")
    if _INDIAN_PHONE_RE.search(text):
        violations.add("phone_or_long_identifier")
    if _PAN_RE.search(text):
        violations.add("pan_identifier")
    if _PATIENT_TAG_RE.search(text):
        violations.add("patient_record_identifier")
    return sorted(violations)


def sanitize_public_alias(alias: str) -> str:
    """Normalize display alias to a concise non-identifying handle."""
    cleaned = re.sub(r"\s+", " ", alias.strip())
    return cleaned[:48] if len(cleaned) > 48 else cleaned


def build_review_content_hash(
    hospital_id: str,
    department: str,
    visit_month: str,
    pros: str,
    cautions: str,
) -> str:
    """Build a stable SHA-256 fingerprint for review deduplication."""
    normalized = "|".join(
        [
            hospital_id.strip().lower(),
            re.sub(r"\s+", " ", department.strip().lower()),
            visit_month.strip(),
            re.sub(r"\s+", " ", pros.strip().lower()),
            re.sub(r"\s+", " ", cautions.strip().lower()),
        ]
    )
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()


def build_author_fingerprint(raw_source: str) -> str:
    """Derive a one-way SHA-256 fingerprint for per-hospital rate/dedup checks."""
    canonical = raw_source.strip().encode("utf-8")
    return hashlib.sha256(b"medikiosk-community-author-v1:" + canonical).hexdigest()


def build_deterministic_synthesis(
    hospital: CommunityHospitalProfile,
    reviews: Sequence[CommunityReview],
    *,
    generated_at: datetime,
) -> HospitalAISynthesis:
    """Synthesize verified-weighted hospital insights without requiring live LLM access."""
    verified = [r for r in reviews if r.verification_tier == VerificationTier.VERIFIED_KIOSK_VISIT]
    peer = [r for r in reviews if r.verification_tier == VerificationTier.PEER_REVIEWED_CONTRIBUTOR]

    if reviews:
        total_weight = sum(
            2.0 if r.verification_tier == VerificationTier.VERIFIED_KIOSK_VISIT else 1.0
            for r in reviews
        )
        weighted_wait = (
            sum(
                r.wait_time_minutes
                * (2.0 if r.verification_tier == VerificationTier.VERIFIED_KIOSK_VISIT else 1.0)
                for r in reviews
            )
            / total_weight
        )
        weighted_transparency = (
            sum(
                r.billing_transparency_rating
                * (2.0 if r.verification_tier == VerificationTier.VERIFIED_KIOSK_VISIT else 1.0)
                for r in reviews
            )
            / total_weight
        )
        swasthya_reports = [
            r.swasthya_sathi_honored for r in reviews if r.swasthya_sathi_honored is not None
        ]
        pmjay_reports = [r.pmjay_honored for r in reviews if r.pmjay_honored is not None]
        wait_low = max(10, int(weighted_wait * 0.75))
        wait_high = max(wait_low + 10, int(weighted_wait * 1.25))
        wait_window = f"{wait_low}-{wait_high} mins (weighted across {len(reviews)} reviews)"
    else:
        weighted_transparency = hospital.transparency_score
        swasthya_reports = []
        pmjay_reports = []
        wait_low = max(10, int(hospital.average_opd_wait_mins * 0.8))
        wait_high = max(wait_low + 15, int(hospital.average_opd_wait_mins * 1.2))
        wait_window = f"~{wait_low}-{wait_high} mins (baseline estimate)"

    strengths: list[str] = []
    for r in verified[:2] + peer[:2]:
        snippet = r.pros.strip().rstrip(".")
        if snippet and snippet not in strengths:
            strengths.append(snippet[:140])
    if not strengths:
        strengths = list(hospital.highlights[:3]) or [
            "Established regional referral center with documented OPD workflows"
        ]

    cautions: list[str] = []
    for r in verified[:2] + peer[:2]:
        c = r.cautions.strip().rstrip(".")
        if c and c not in cautions:
            cautions.append(c[:140])
    if not cautions:
        cautions = ["Morning OPD counters are busiest between 9:30 AM and 12:30 PM"]

    if swasthya_reports or pmjay_reports:
        ss_ok = sum(1 for v in swasthya_reports if v)
        pm_ok = sum(1 for v in pmjay_reports if v)
        cashless_note = (
            f"Swasthya Sathi honored in {ss_ok}/{len(swasthya_reports) or 0} reports; "
            f"PM-JAY honored in {pm_ok}/{len(pmjay_reports) or 0} reports "
            f"(transparency {weighted_transparency:.1f}/5.0)."
        )
    elif hospital.cashless_desks:
        cashless_note = (
            f"Accepts {', '.join(hospital.cashless_desks)}; "
            f"reported cashless acceptance ~{int(hospital.cashless_honored_rate * 100)}%."
        )
    else:
        cashless_note = "Verify cashless scheme desk hours in advance at admission counter."

    headline = (
        f"{hospital.name} ({hospital.district}): "
        f"Trust {hospital.trust_score:.1f}/5, Transparency {hospital.transparency_score:.1f}/5 "
        f"({len(verified)} verified kiosk visits, {len(peer)} peer reports)."
    )

    return HospitalAISynthesis(
        hospital_id=hospital.hospital_id,
        summary_headline=headline[:280],
        key_strengths=tuple(strengths[:4]),
        recurring_cautions=tuple(cautions[:4]),
        best_for=hospital.specialties[:4],
        estimated_opd_wait_window=wait_window,
        cashless_reliability_note=cashless_note,
        verified_sample_size=len(verified),
        peer_sample_size=len(peer),
        generated_by="deterministic-fallback",
        generated_at=generated_at,
    )
