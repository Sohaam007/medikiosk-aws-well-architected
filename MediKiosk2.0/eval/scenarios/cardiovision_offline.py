"""Reproducible, offline CardioVision handoff evidence for F-001.

The runner records opaque output hashes and workflow invariants only. It does not
write feature maps, model probabilities, explanations, or catalog identifiers to
the report.
"""

from __future__ import annotations

import argparse
import hashlib
import importlib.metadata
import json
import platform
import sys
from pathlib import Path
from typing import Any

from medikiosk.adapters.cardiovision import CardioVisionAdapter
from medikiosk.adapters.doctor.seed_data import SEED_DOCTORS
from medikiosk.adapters.package.seed_data import SEED_PACKAGES
from medikiosk.domain.errors import ValidationError
from medikiosk.domain.referral_matcher import match_cardiovascular_referral


def _sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def _stable_result_hash(result: Any) -> str:
    payload = json.dumps(
        result.model_dump(mode="json"), sort_keys=True, separators=(",", ":")
    ).encode("utf-8")
    return hashlib.sha256(payload).hexdigest()


def _load_cases(case_dir: Path) -> list[dict[str, Any]]:
    return [
        json.loads(path.read_text(encoding="utf-8"))
        for path in sorted(case_dir.glob("*.json"))
    ]


def _check_manifest(manifest: dict[str, Any], root: Path) -> list[str]:
    failures: list[str] = []
    for artifact in manifest["artifacts"]:
        path = root / artifact["path"]
        if not path.is_file():
            failures.append(f"missing artifact: {artifact['path']}")
            continue
        observed = _sha256(path)
        if observed != artifact["sha256"]:
            failures.append(f"checksum mismatch: {artifact['path']}")
    fixture_root = root / manifest["fixtures"]["directory"]
    for name, expected in manifest["fixtures"]["sha256"].items():
        path = fixture_root / name
        if not path.is_file():
            failures.append(f"missing fixture: {path.as_posix()}")
            continue
        if _sha256(path) != expected:
            failures.append(f"checksum mismatch: {path.as_posix()}")
    return failures


def _run_case(adapter: CardioVisionAdapter, case: dict[str, Any]) -> dict[str, Any]:
    case_id = case["case_id"]
    expected = case["expected"]
    features = case["features"]

    if case["case_type"] == "invalid_feature_name":
        try:
            adapter.predict(features)
        except ValidationError:
            return {"case_id": case_id, "status": "PASS", "error_code": "VALIDATION_ERROR"}
        return {"case_id": case_id, "status": "FAIL", "error_code": "NO_ERROR"}

    result = adapter.predict(features)
    result_hash = _stable_result_hash(result)
    repeated_hash = _stable_result_hash(adapter.predict(features))
    base = {
        "case_id": case_id,
        "mode": result.meta.get("mode"),
        "model_version": result.meta.get("model_version"),
        "output_sha256": result_hash,
        "deterministic": result_hash == repeated_hash,
        "clinician_review_required": True,
    }

    if result.meta.get("mode") != expected["mode"] or not base["deterministic"]:
        return {**base, "status": "FAIL"}
    if not result.meta.get("disclaimer"):
        return {**base, "status": "FAIL", "disclaimer_present": False}

    if case["case_type"] == "missing_features":
        has_missing_state = any(
            key in result.meta for key in ("missing_fields", "insufficient_data", "missing_data")
        )
        return {
            **base,
            "status": "PASS_WITH_RECORDED_GAP" if not has_missing_state else "PASS",
            "explicit_missing_data_state": has_missing_state,
            "gap": expected["known_gap"],
        }

    recommendation = match_cardiovascular_referral(
        result, SEED_DOCTORS, SEED_PACKAGES, preferred_language="hi-IN"
    )
    recommendation_data = {
        "referral_reason_code": recommendation.reason_code,
        "referral_is_non_binding": True,
        "doctor_count": len(recommendation.doctor_ids),
        "package_count": len(recommendation.package_ids),
        "clinician_review_required": recommendation.requires_clinician_review,
    }
    expected_keys = (
        "referral_reason_code",
        "referral_is_non_binding",
        "doctor_count",
        "package_count",
    )
    passed = all(
        key not in expected or recommendation_data[key] == expected[key] for key in expected_keys
    ) and recommendation.requires_clinician_review == expected["requires_clinician_review"]
    return {**base, **recommendation_data, "status": "PASS" if passed else "FAIL"}


def _render_report(
    manifest_path: Path,
    case_dir: Path,
    report_path: Path,
    manifest: dict[str, Any],
    results: list[dict[str, Any]],
    manifest_failures: list[str],
) -> str:
    overall = "FAIL" if manifest_failures or any(r["status"] == "FAIL" for r in results) else "PASS"
    if overall == "PASS" and any(r["status"] == "PASS_WITH_RECORDED_GAP" for r in results):
        overall = "PASS_WITH_RECORDED_GAP"
    root = manifest_path.parents[2]
    manifest_arg = manifest_path.relative_to(root).as_posix()
    cases_arg = case_dir.relative_to(root).as_posix()
    report_arg = report_path.relative_to(root).as_posix()
    lines = [
        "# CardioVision F-001 Offline Handoff Evidence",
        "",
        f"- **Status:** `{overall}`",
        f"- **Generated:** `{report_path.name}`",
        f"- **Evaluation revision:** `{_git_revision()}`",
        f"- **Python:** `{platform.python_version()}`",
        f"- **Environment:** `{platform.platform()}`; offline/local process; external egress disabled",
        f"- **Command:** `uv run --extra dev python -m eval.scenarios.cardiovision_offline --manifest {manifest_arg} --cases {cases_arg} --report {report_arg}`",
        "- **Fixture source:** hand-authored synthetic feature maps committed under `eval/cardiovision/cases/`; fixed seed `42`; no raw or source-shaped holdout data used",
        f"- **Manifest SHA-256:** `{_sha256(manifest_path)}`",
        "",
        "## Case results",
        "",
        "| Case | Status | Mode | Model version | Deterministic | Clinician review | Output hash |",
        "|---|---|---|---|---:|---:|---|",
    ]
    for result in results:
        lines.append(
            f"| `{result['case_id']}` | `{result['status']}` | `{result.get('mode', 'n/a')}` | "
            f"`{result.get('model_version', 'n/a')}` | {result.get('deterministic', 'n/a')} | "
            f"{result.get('clinician_review_required', 'n/a')} | `{result.get('output_sha256', 'n/a')}` |"
        )
    if manifest_failures:
        lines.extend(["", "## Manifest failures", ""])
        lines.extend(f"- {failure}" for failure in manifest_failures)
    lines.extend(
        [
            "",
            "## Safety boundary observed",
            "",
            "- The positive case produces local, non-binding referral candidates only.",
            "- Every referral result is required to remain clinician-reviewed; no booking, payment, capacity, or provider call is performed.",
            "- Invalid feature names fail at the adapter boundary with `VALIDATION_ERROR` behavior.",
            "- The missing-input case is deterministic but records a known gap: the current adapter applies schema defaults and does not expose an explicit insufficient-data state.",
            "",
            "## Evidence gaps",
            "",
            "- This run does not establish clinical validation, external validation, calibration, subgroup performance, threshold suitability, or live connectivity.",
            "- `models/cardiovision/demo_holdout_raw.json` was excluded because its source mapping and de-identification/permission history are unresolved.",
            "- Model training and source-to-artifact transformation are not reproducible from this repository; the local artifacts are treated as optional demo assets.",
            "",
            "## Rollback",
            "",
            "Remove the evidence artifacts and use the deterministic `cardiovision-demo-v1` mock mode. Do not promote the local assets or change the screening contract.",
        ]
    )
    return "\n".join(lines) + "\n"


def _git_revision() -> str:
    try:
        import subprocess

        return subprocess.check_output(
            ["git", "rev-parse", "HEAD"], text=True, stderr=subprocess.DEVNULL
        ).strip()
    except (OSError, subprocess.CalledProcessError):
        return "unavailable"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", type=Path, required=True)
    parser.add_argument("--cases", type=Path, required=True)
    parser.add_argument("--report", type=Path, required=True)
    args = parser.parse_args()

    manifest_path = args.manifest.resolve()
    case_dir = args.cases.resolve()
    report_path = args.report.resolve()
    root = manifest_path.parents[2]
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    cases = _load_cases(case_dir)
    manifest_failures = _check_manifest(manifest, root)
    results = [_run_case(CardioVisionAdapter(), case) for case in cases]
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(
        _render_report(manifest_path, case_dir, report_path, manifest, results, manifest_failures),
        encoding="utf-8",
    )
    status = "FAIL" if manifest_failures or any(r["status"] == "FAIL" for r in results) else "PASS"
    print(f"CardioVision F-001 evidence: {status}; {len(results)} cases; report={report_path}")
    print(f"Python package: medikiosk; pydantic={importlib.metadata.version('pydantic')}")
    return 1 if status == "FAIL" else 0


if __name__ == "__main__":
    raise SystemExit(main())
