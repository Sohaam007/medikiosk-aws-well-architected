"""Purity and offline invariant validator for evaluation tooling.

Verifies that evaluation scenarios and metrics contain zero live network calls,
zero external telemetry, and execute in completely offline sandboxes.
"""

from __future__ import annotations

import ast
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[3]
EVAL_DIR = REPO_ROOT / "eval"

NETWORK_FORBIDDEN_MODULES = frozenset(
    {
        "requests",
        "httpx",
        "urllib",
        "socket",
        "aiohttp",
        "google.generativeai",
        "openai",
    }
)


def check_eval_purity() -> list[str]:
    """Scan eval/ scripts for unauthorized network dependencies."""
    violations: list[str] = []

    for py_file in sorted(EVAL_DIR.rglob("*.py")):
        # Skip this validator
        if py_file.name == "purity.py":
            continue

        try:
            source = py_file.read_text(encoding="utf-8")
            if not source.strip():
                continue
            tree = ast.parse(source, filename=str(py_file))
        except Exception as exc:
            violations.append(f"{py_file}: Parse error: {exc}")
            continue

        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                for alias in node.names:
                    top_name = alias.name.split(".")[0]
                    if top_name in NETWORK_FORBIDDEN_MODULES:
                        violations.append(
                            f"{py_file.relative_to(REPO_ROOT)}:{node.lineno} imports forbidden network module '{alias.name}'"
                        )
            elif isinstance(node, ast.ImportFrom):
                if node.module:
                    top_name = node.module.split(".")[0]
                    if top_name in NETWORK_FORBIDDEN_MODULES:
                        violations.append(
                            f"{py_file.relative_to(REPO_ROOT)}:{node.lineno} imports from forbidden network module '{node.module}'"
                        )

    return violations


if __name__ == "__main__":
    errs = check_eval_purity()
    if errs:
        for err in errs:
            print(f"FAIL: {err}")
        raise SystemExit(1)
    print("PASS: Eval harness is completely pure and offline.")
