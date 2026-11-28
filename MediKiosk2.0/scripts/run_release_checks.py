#!/usr/bin/env python3
"""Automated release verification check runner for MediKiosk 2.0 (F-011 / Track A & Track B).

Executes all authoritative verification commands across backend, static analysis,
3D asset pipeline, repository hygiene, and boundary tests, outputting an 8-column
formatted markdown matrix.
"""

from __future__ import annotations

import datetime
import os
import platform
import subprocess
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[1]

CHECKS: list[dict[str, str]] = [
    {
        "area": "Backend suite",
        "command": "uv run --extra dev python -m pytest tests/ -q",
        "mode": "Local / Synthetic",
        "description": "Full unit, integration, and E2E test suite",
    },
    {
        "area": "Ruff linting",
        "command": "uv run --extra dev ruff check src/ tests/ scripts/ blender/",
        "mode": "Local",
        "description": "Python linting across all modules",
    },
    {
        "area": "Format check",
        "command": "uv run --extra dev ruff format --check src/ tests/ scripts/ blender/",
        "mode": "Local",
        "description": "Deterministic code formatting",
    },
    {
        "area": "Strict typing",
        "command": "uv run --extra dev mypy src/ --strict",
        "mode": "Local",
        "description": "Mypy strict type checking for src/",
    },
    {
        "area": "Asset validator typing",
        "command": "uv run --extra dev mypy scripts/validate_assets.py --strict",
        "mode": "Local",
        "description": "Mypy strict type checking for asset validation",
    },
    {
        "area": "3D asset validation",
        "command": "uv run --extra dev python scripts/validate_assets.py --strict --check-glb",
        "mode": "Local / Offline",
        "description": "Binary GLB chunks, triangle budgets, and SHA-256 integrity",
    },
    {
        "area": "Repository hygiene",
        "command": "python scripts/check_repo_hygiene.py",
        "mode": "Local",
        "description": "Tracked files, allowlists, and link validity",
    },
    {
        "area": "Diff hygiene",
        "command": "git diff --check",
        "mode": "Local",
        "description": "Whitespace, line-endings, and merge markers",
    },
    {
        "area": "Boundary & release tests",
        "command": (
            "uv run --extra dev python -m pytest "
            "tests/release/ tests/integration/test_demo_reset_and_fixtures.py -q"
        ),
        "mode": "Local / Synthetic",
        "description": "Deterministic reset, zero-PHI, and fail-closed bounds",
    },
]


def run_command(cmd: str) -> tuple[int, str]:
    """Execute a shell command in ROOT_DIR and return (exit_code, output)."""
    env = dict(os.environ)
    env["CI"] = "true"
    env["PYTHONUNBUFFERED"] = "1"
    try:
        proc = subprocess.run(  # noqa: S602
            cmd,
            shell=True,
            cwd=str(ROOT_DIR),
            capture_output=True,
            text=True,
            env=env,
            timeout=180,
        )
        output = (proc.stdout + "\n" + proc.stderr).strip()
        return proc.returncode, output
    except Exception as exc:
        return 1, str(exc)


def main() -> int:
    today = datetime.datetime.now(datetime.UTC).date().isoformat()
    system_env = f"{platform.system()} (Python {platform.python_version()})"

    print("=" * 80)
    print("MediKiosk 2.0 — Authoritative Release Verification Suite")
    print(f"Date: {today} | Platform: {system_env}")
    print("=" * 80)

    rows: list[dict[str, str | int]] = []
    all_passed = True

    for item in CHECKS:
        name = item["area"]
        cmd = item["command"]
        mode = item["mode"]
        print(f"[*] Running: {name} ({cmd})...", end="", flush=True)

        code, out = run_command(cmd)
        status = "**PASS (exit 0)**" if code == 0 else f"**FAIL (exit {code})**"
        if code != 0:
            all_passed = False
            print(" FAIL")
        else:
            print(" OK")

        # Extract concise summary line from output
        lines = [line.strip() for line in out.splitlines() if line.strip()]
        last_line = lines[-1] if lines else "No output"
        if len(last_line) > 60:
            last_line = last_line[:57] + "..."

        rows.append(
            {
                "gate": name,
                "command": f"`{cmd}`",
                "exit_code": code,
                "date": today,
                "env": system_env,
                "mode": mode,
                "result": status,
                "gap": "None" if code == 0 else last_line,
            }
        )

    print("\n" + "=" * 80)
    print("Generated 8-Column Verification Matrix Table:")
    print("=" * 80 + "\n")

    header = "| Gate | Command | Exit Code | Date | Environment | Mode | Result | Gap |"
    divider = "|---|---|:---:|---|---|---|:---:|---|"
    print(header)
    print(divider)
    for r in rows:
        row_str = (
            f"| {r['gate']} | {r['command']} | {r['exit_code']} | "
            f"{r['date']} | {r['env']} | {r['mode']} | {r['result']} | {r['gap']} |"
        )
        print(row_str)

    print("\n" + "=" * 80)
    if all_passed:
        print("ALL VERIFICATION CHECKS PASSED (Ready for release/review handoff).")
        return 0
    print("ONE OR MORE CHECKS FAILED. Review output above.", file=sys.stderr)
    return 1


if __name__ == "__main__":
    sys.exit(main())
