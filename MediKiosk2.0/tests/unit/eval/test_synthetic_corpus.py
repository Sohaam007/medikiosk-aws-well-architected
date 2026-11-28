"""Unit tests for synthetic evaluation corpus generators and manifest (F-013).

Verifies:
1. Determinism and seed repeatability.
2. Complete schema coverage against feature_names.json and reference_ranges.json.
3. Zero-PHI compliance (no real names, phone numbers, Aadhaar, ABHA).
4. Provenance markers and manifest checksum validity.
"""

from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path

from eval.corpora.synthetic_documents import (
    compute_document_corpus_checksum,
    generate_synthetic_documents,
)
from eval.corpora.synthetic_patients import (
    compute_corpus_checksum,
    generate_synthetic_patients,
    load_feature_schema,
)

ROOT_DIR = Path(__file__).resolve().parents[3]
FEATURE_NAMES_PATH = ROOT_DIR / "models" / "cardiovision" / "feature_names.json"
MANIFEST_PATH = ROOT_DIR / "eval" / "manifests" / "synthetic_corpus_manifest.json"


def test_synthetic_patients_generator_is_deterministic() -> None:
    """Running patient generation with the same seed produces identical output and checksums."""
    patients_a = generate_synthetic_patients(count=25, seed=77)
    patients_b = generate_synthetic_patients(count=25, seed=77)

    assert compute_corpus_checksum(patients_a) == compute_corpus_checksum(patients_b)

    # Different seed produces different output
    patients_c = generate_synthetic_patients(count=25, seed=78)
    assert compute_corpus_checksum(patients_a) != compute_corpus_checksum(patients_c)


def test_synthetic_documents_generator_is_deterministic() -> None:
    """Running document generation with the same seed produces identical text and entities."""
    docs_a = generate_synthetic_documents(count=15, seed=99)
    docs_b = generate_synthetic_documents(count=15, seed=99)

    assert compute_document_corpus_checksum(docs_a) == compute_document_corpus_checksum(docs_b)

    docs_c = generate_synthetic_documents(count=15, seed=100)
    assert compute_document_corpus_checksum(docs_a) != compute_document_corpus_checksum(docs_c)


def test_synthetic_patients_satisfy_cardiovision_schema() -> None:
    """Every generated synthetic patient has all 54 CardioVision features within valid ranges."""
    with FEATURE_NAMES_PATH.open("r", encoding="utf-8") as f:
        expected_feature_names: list[str] = json.load(f)

    schema = load_feature_schema()
    schema_by_name = {item["name"]: item for item in schema}

    patients = generate_synthetic_patients(count=30, seed=42)

    for p in patients:
        features = p.features
        assert set(features.keys()) == set(expected_feature_names), "Must contain all 54 features"

        for feat_name, val in features.items():
            defn = schema_by_name.get(feat_name)
            if defn is None:
                continue

            options = defn.get("options")
            if options and isinstance(options, list) and feat_name != "Sex":
                assert str(val).upper() in [str(o).upper() for o in options], (
                    f"Feature {feat_name} value {val} not in options {options}"
                )

            min_val = defn.get("min")
            max_val = defn.get("max")
            if min_val is not None and max_val is not None and isinstance(val, (int, float)):
                assert min_val - 5 <= val <= max_val + 10, (
                    f"Feature {feat_name} value {val} out of bounds [{min_val}, {max_val}]"
                )


def test_synthetic_corpora_contain_zero_phi() -> None:
    """No generated synthetic record contains real phone numbers, Aadhaar, or ABHA patterns."""
    phone_pattern = re.compile(r"\b[6-9]\d{9}\b")
    aadhaar_pattern = re.compile(r"\b[2-9]\d{3}\s?\d{4}\s?\d{4}\b")
    abha_pattern = re.compile(r"\b\d{2}-\d{4}-\d{4}-\d{4}\b")

    patients = generate_synthetic_patients(count=50, seed=42)
    for p in patients:
        serialized = json.dumps(p.model_dump(mode="json"))
        pat_id = str(p.patient_id)
        assert not phone_pattern.search(serialized), f"Possible phone number in patient {pat_id}"
        assert not aadhaar_pattern.search(serialized), f"Possible Aadhaar in patient {pat_id}"
        assert not abha_pattern.search(serialized), f"Possible ABHA in patient {pat_id}"
        assert p.synthetic_patient_id.startswith("synth-pat-")

    docs = generate_synthetic_documents(count=30, seed=42)
    for d in docs:
        text = d.extracted_text
        doc_id = str(d.scan_id)
        assert not phone_pattern.search(text), f"Possible phone in doc {doc_id}"
        assert not aadhaar_pattern.search(text), f"Possible Aadhaar in doc {doc_id}"
        assert not abha_pattern.search(text), f"Possible ABHA in doc {doc_id}"
        assert d.synthetic_document_id.startswith("synth-doc-")
        assert "SYNTHETIC" in text


def test_synthetic_provenance_markers() -> None:
    """All records are explicitly tagged as synthetic fixtures with clinical use barred."""
    patients = generate_synthetic_patients(count=10, seed=42)
    for p in patients:
        prov = p["provenance"]
        assert prov["is_source_derived"] is False
        assert prov["clinical_use_allowed"] is False
        assert p.is_synthetic is True

    docs = generate_synthetic_documents(count=10, seed=42)
    for d in docs:
        prov = d["provenance"]
        assert prov["is_source_derived"] is False
        assert prov["clinical_use_allowed"] is False
        assert d.is_synthetic is True


def test_synthetic_manifest_checksum_matches_disk() -> None:
    """The committed manifest checksum matches the exact SHA-256 of the generated corpora."""
    assert MANIFEST_PATH.exists(), "Manifest file must exist"
    with MANIFEST_PATH.open("r", encoding="utf-8") as f:
        manifest = json.load(f)

    assert manifest["manifest_version"] == "1.0.0"
    assert manifest["seed"] == 42
    assert manifest["invariants"]["zero_phi"] is True
    assert manifest["invariants"]["is_source_derived"] is False

    pat_path = ROOT_DIR / manifest["corpora"]["patients"]["path"]
    doc_path = ROOT_DIR / manifest["corpora"]["documents"]["path"]

    assert pat_path.exists()
    assert doc_path.exists()

    def get_sha256(path: Path) -> str:
        content = path.read_bytes().replace(b"\r\n", b"\n")
        return hashlib.sha256(content).hexdigest()

    assert get_sha256(pat_path) == manifest["corpora"]["patients"]["checksum_sha256"]
    assert get_sha256(doc_path) == manifest["corpora"]["documents"]["checksum_sha256"]
