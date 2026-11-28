"""Release-gate tests for the SEVA Release Verification Matrix (F-011).

Verifies:
1. docs/evidence/F-011-verification-matrix.md is fully populated with zero pending checks.
2. Clean-clone runtime pins (.python-version, .nvmrc, uv.lock, frontend/package-lock.json).
3. Boundary scenarios in the matrix correspond to active automated tests.
4. Absence of unverified live or clinical diagnostic claims.
"""

from __future__ import annotations

from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[2]
MATRIX_PATH = ROOT_DIR / "docs" / "evidence" / "F-011-verification-matrix.md"
DEMO_EVIDENCE_PATH = ROOT_DIR / "docs" / "DEMO_EVIDENCE.md"
PYTHON_VERSION_PATH = ROOT_DIR / ".python-version"
NVMRC_PATH = ROOT_DIR / ".nvmrc"
UV_LOCK_PATH = ROOT_DIR / "uv.lock"
PACKAGE_LOCK_PATH = ROOT_DIR / "frontend" / "package-lock.json"
BOUNDARY_TESTS_PATH = ROOT_DIR / "tests" / "integration" / "test_demo_reset_and_fixtures.py"


def test_verification_matrix_is_fully_populated() -> None:
    """The F-011 verification matrix has no 'Pending' entries in check tables."""
    assert MATRIX_PATH.is_file(), f"Missing verification matrix at {MATRIX_PATH}"
    content = MATRIX_PATH.read_text(encoding="utf-8")

    # Status must be verified
    assert "Verified on 2026-11-05" in content

    # Check Required Checks section
    assert "## Required Checks" in content
    assert "## Boundary Checks" in content

    # Extract tables
    tables_part = content.split("## Claim and Submission Gates")[0]
    assert "Pending" not in tables_part, "Found unresolved 'Pending' entries in verification tables"

    # Verify pass indicators
    assert content.count("**PASS (exit 0)**") >= 16


def test_clean_clone_runtime_pins_exist() -> None:
    """Pinned runtimes and lockfiles exist for clean-clone repeatability."""
    assert PYTHON_VERSION_PATH.is_file(), "Missing .python-version"
    assert PYTHON_VERSION_PATH.read_text(encoding="utf-8").strip() == "3.11.9"

    assert NVMRC_PATH.is_file(), "Missing .nvmrc"
    assert NVMRC_PATH.read_text(encoding="utf-8").strip() == "24.19.0"

    assert UV_LOCK_PATH.is_file(), "Missing uv.lock"
    assert PACKAGE_LOCK_PATH.is_file(), "Missing frontend/package-lock.json"


def test_boundary_scenarios_have_test_coverage() -> None:
    """Each boundary scenario listed in the matrix has executable coverage in integration tests."""
    assert BOUNDARY_TESTS_PATH.is_file(), f"Missing boundary tests at {BOUNDARY_TESTS_PATH}"
    test_code = BOUNDARY_TESTS_PATH.read_text(encoding="utf-8")

    expected_tests = [
        "test_demo_reset_is_idempotent_with_zero_drift",
        "test_cardiovision_fixture_invalid_features_fails_closed",
        "test_ocr_fixtures_validation_boundaries",
        "test_ocr_fixture_unconfigured_provider_fails_closed",
        "test_pmjay_fixtures_deterministic_behavior",
        "test_comms_fixture_unavailable_and_scrubbed_logs",
        "test_auth_fixtures_visibly_distinct_from_success",
        "test_webhook_sse_fixtures_blank_session_rejection",
    ]

    for test_fn in expected_tests:
        assert test_fn in test_code, f"Missing test function {test_fn} in boundary test suite"


def test_verification_matrix_strictly_labels_boundaries() -> None:
    """The verification matrix preserves honest boundary labels without promotional claims."""
    content = MATRIX_PATH.read_text(encoding="utf-8")

    # Anti-hallucination checks
    assert "screening is not diagnosis" in content.lower()
    assert "referrals are non-binding" in content.lower()
    assert "demo_holdout_raw.json` remains strictly quarantined" in content

    # No unsupported claims
    forbidden_claims = [
        "live abdm",
        "verified live",
        "sandbox-verified",
        "fhir compliant",
        "100% accurate",
    ]
    for claim in forbidden_claims:
        assert claim not in content.lower(), f"Forbidden promotional claim found: {claim}"
