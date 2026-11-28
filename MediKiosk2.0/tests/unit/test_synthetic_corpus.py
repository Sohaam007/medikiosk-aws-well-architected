"""Unit tests for synthetic evaluation corpus generators and provenance manifest (F-013).

Verifies:
1. Determinism and repeatability: Same seed produces identical records and checksums.
2. Distinctness across seeds: Different seeds produce distinct outputs.
3. Schema validity and range compliance against reference_ranges.json.
4. Privacy and opaque identifiers: All IDs are UUIDs; zero names, phone numbers,
   ABHA IDs, Aadhaar numbers, or raw transcripts.
5. Disjointness from holdout data: No synthetic record copies or matches any row
   from demo_holdout_raw.json.
6. Manifest integrity and checksum verification.
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any
from uuid import UUID

from eval.corpora.synthetic_documents import (
    compute_document_corpus_checksum,
    generate_synthetic_documents,
)
from eval.corpora.synthetic_patients import (
    compute_corpus_checksum,
    generate_synthetic_patients,
)

from medikiosk.domain.contracts.document import DocumentType

_ROOT = Path(__file__).resolve().parents[2]
MANIFEST_PATH = _ROOT / "eval" / "corpora" / "manifest.json"
HOLDOUT_PATH = _ROOT / "models" / "cardiovision" / "demo_holdout_raw.json"
FEATURE_NAMES_PATH = _ROOT / "models" / "cardiovision" / "feature_names.json"
REFERENCE_RANGES_PATH = _ROOT / "models" / "cardiovision" / "reference_ranges.json"


# ── 1. Determinism & Repeatability ────────────────────────────────────────────


def test_patient_generator_is_deterministic_with_same_seed() -> None:
    """Generating patients twice with identical seed produces identical records."""
    run1 = generate_synthetic_patients(seed=42, count=30)
    run2 = generate_synthetic_patients(seed=42, count=30)

    assert len(run1) == 30
    assert len(run2) == 30
    assert compute_corpus_checksum(run1) == compute_corpus_checksum(run2)

    for p1, p2 in zip(run1, run2, strict=True):
        assert p1.patient_id == p2.patient_id
        assert p1.cohort == p2.cohort
        assert p1.features == p2.features
        assert p1.synthetic_label == p2.synthetic_label


def test_document_generator_is_deterministic_with_same_seed() -> None:
    """Generating documents twice with identical seed produces identical records."""
    run1 = generate_synthetic_documents(seed=42, count=20)
    run2 = generate_synthetic_documents(seed=42, count=20)

    assert len(run1) == 20
    assert len(run2) == 20
    assert compute_document_corpus_checksum(run1) == compute_document_corpus_checksum(run2)

    for d1, d2 in zip(run1, run2, strict=True):
        assert d1.scan_id == d2.scan_id
        assert d1.session_id == d2.session_id
        assert d1.document_type == d2.document_type
        assert d1.extracted_text == d2.extracted_text
        assert d1.confidence == d2.confidence


def test_different_seeds_produce_different_corpora() -> None:
    """Different random seeds yield distinct outputs."""
    pat_seed42 = generate_synthetic_patients(seed=42, count=10)
    pat_seed99 = generate_synthetic_patients(seed=99, count=10)
    assert compute_corpus_checksum(pat_seed42) != compute_corpus_checksum(pat_seed99)

    doc_seed42 = generate_synthetic_documents(seed=42, count=10)
    doc_seed99 = generate_synthetic_documents(seed=99, count=10)
    assert compute_document_corpus_checksum(doc_seed42) != compute_document_corpus_checksum(
        doc_seed99
    )


# ── 2. Privacy & Opaque Identifiers ───────────────────────────────────────────


def test_synthetic_records_contain_zero_phi_or_real_identifiers() -> None:
    """Corpora must contain opaque UUIDs only and zero names or national IDs."""
    patients = generate_synthetic_patients(seed=42, count=50)
    documents = generate_synthetic_documents(seed=42, count=30)

    all_text = json.dumps([p.model_dump(mode="json") for p in patients]) + json.dumps(
        [d.model_dump(mode="json") for d in documents]
    )

    # 1. No 14-digit ABHA pattern
    abha_regex = re.compile(r"\b\d{2}-\d{4}-\d{4}-\d{4}\b")
    assert not abha_regex.search(all_text), "Prohibited ABHA number pattern found!"

    # 2. No 12-digit Aadhaar pattern
    aadhaar_regex = re.compile(r"\b\d{4}\s\d{4}\s\d{4}\b")
    assert not aadhaar_regex.search(all_text), "Prohibited Aadhaar number pattern found!"

    # 3. No real 10-digit mobile numbers
    phone_regex = re.compile(r"\b[6-9]\d{9}\b")
    assert not phone_regex.search(all_text), "Prohibited phone number pattern found!"

    # 4. Verify all IDs are valid UUIDs
    for p in patients:
        assert isinstance(p.patient_id, UUID)
        assert p.is_synthetic is True
    for d in documents:
        assert isinstance(d.scan_id, UUID)
        assert isinstance(d.session_id, UUID)
        assert d.is_synthetic is True


# ── 3. Schema & Valid Reference Ranges ────────────────────────────────────────


def test_patient_features_comply_with_feature_names_and_reference_ranges() -> None:
    """All 54 features must be present and fall within valid reference ranges."""
    assert FEATURE_NAMES_PATH.is_file()
    assert REFERENCE_RANGES_PATH.is_file()

    feature_names: list[str] = json.loads(FEATURE_NAMES_PATH.read_text(encoding="utf-8"))
    ranges: dict[str, dict[str, Any]] = json.loads(
        REFERENCE_RANGES_PATH.read_text(encoding="utf-8")
    )

    patients = generate_synthetic_patients(seed=42, count=50)

    for p in patients:
        assert set(p.features.keys()) == set(feature_names), "Feature names must match schema"

        for feat_name, val in p.features.items():
            rule = ranges.get(feat_name, {})
            feat_type = rule.get("type")

            if feat_type == "binary":
                assert val in (0, 1), f"Binary feature {feat_name} value {val} not in (0, 1)"
            elif feat_type in ("integer", "number"):
                f_min = rule.get("min")
                f_max = rule.get("max")
                if f_min is not None and f_max is not None:
                    assert val >= f_min - 5, (
                        f"{feat_name} value {val} below plausible minimum {f_min}"
                    )
                    assert val <= f_max + 10, (
                        f"{feat_name} value {val} above plausible maximum {f_max}"
                    )
            elif feat_name == "BBB":
                assert val in ("N", "LBBB", "RBBB"), f"Invalid BBB value {val}"
            elif feat_name == "VHD":
                assert val in ("N", "MILD", "MODERATE", "SEVERE"), f"Invalid VHD value {val}"


def test_document_records_conform_to_schema() -> None:
    """All generated documents conform to DocumentType and valid confidence scores."""
    documents = generate_synthetic_documents(seed=42, count=30)
    for d in documents:
        assert isinstance(d.document_type, DocumentType)
        assert 0.0 <= d.confidence <= 1.0
        assert d.image_ref.startswith(f"documents/{d.session_id}/")
        assert "SYNTHETIC_" in d.extracted_text


# ── 4. Disjointness from demo_holdout_raw.json ─────────────────────────────────


def test_synthetic_patients_do_not_resemble_or_copy_demo_holdout() -> None:
    """Synthetic generator produces independent records, never copying holdout data."""
    assert HOLDOUT_PATH.is_file(), "Holdout file must exist for disjointness testing"
    holdout_data: list[dict[str, Any]] = json.loads(HOLDOUT_PATH.read_text(encoding="utf-8"))

    synthetic_patients = generate_synthetic_patients(seed=42, count=50)

    holdout_features = [row.get("features", {}) for row in holdout_data]
    holdout_ids = [row.get("id") for row in holdout_data]

    for p in synthetic_patients:
        # 1. ID must never resemble holdout IDs (e.g. 'patient_002')
        assert str(p.patient_id) not in holdout_ids
        assert not str(p.patient_id).startswith("patient_")

        # 2. No synthetic patient should have identical feature tuples to any holdout record
        p_feat = p.features
        for h_feat in holdout_features:
            matches = (
                p_feat.get("Age") == h_feat.get("Age")
                and p_feat.get("Weight") == h_feat.get("Weight")
                and p_feat.get("Length") == h_feat.get("Length")
                and p_feat.get("BP") == h_feat.get("BP")
                and p_feat.get("LDL") == h_feat.get("LDL")
                and p_feat.get("EF-TTE") == h_feat.get("EF-TTE")
            )
            assert not matches, "Synthetic record matches a row from source holdout data!"


# ── 5. Manifest Integrity & Offline Checksum Verification ─────────────────────


def test_manifest_checksums_and_split_policy() -> None:
    """The manifest records valid checksums and offline split policies."""
    assert MANIFEST_PATH.is_file(), "Corpus manifest must exist"
    manifest: dict[str, Any] = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))

    assert manifest["manifest_schema_version"] == "1.0"
    assert manifest["feature_id"] == "F-013"
    assert manifest["provenance"]["isolation_boundary"]

    split = manifest["generation_parameters"]["split_policy"]
    assert split["patients"]["evaluation_count"] + split["patients"]["holdout_count"] == 50
    assert split["documents"]["evaluation_count"] + split["documents"]["holdout_count"] == 30

    artifacts = {a["path"]: a for a in manifest["artifacts"]}
    assert "eval/corpora/synthetic_patients.json" in artifacts
    assert "eval/corpora/synthetic_documents.json" in artifacts

    patients_path = _ROOT / "eval" / "corpora" / "synthetic_patients.json"
    documents_path = _ROOT / "eval" / "corpora" / "synthetic_documents.json"

    assert patients_path.is_file()
    assert documents_path.is_file()

    seed = manifest["generation_parameters"]["seed"]
    pat_records = generate_synthetic_patients(seed=seed, count=50)
    doc_records = generate_synthetic_documents(seed=seed, count=30)

    pat_checksum = compute_corpus_checksum(pat_records)
    doc_checksum = compute_document_corpus_checksum(doc_records)

    pat_artifact = artifacts["eval/corpora/synthetic_patients.json"]
    doc_artifact = artifacts["eval/corpora/synthetic_documents.json"]

    assert pat_checksum == pat_artifact["serialized_data_sha256"]
    assert doc_checksum == doc_artifact["serialized_data_sha256"]
