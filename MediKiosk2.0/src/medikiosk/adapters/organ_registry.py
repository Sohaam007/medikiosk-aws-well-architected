"""Adapter for loading the clinical organ registry from disk."""

from __future__ import annotations

import json
from pathlib import Path

from medikiosk.domain.contracts.organ_registry import OrganRegistryContract

ROOT = Path(__file__).resolve().parents[3]
DEFAULT_REGISTRY_PATH = ROOT / "data" / "organ-registry.json"


def load_organ_registry(path: Path | None = None) -> OrganRegistryContract:
    """Loads and validates the clinical organ registry from the designated JSON file."""
    target_path = path or DEFAULT_REGISTRY_PATH
    if not target_path.is_file():
        raise FileNotFoundError(f"Organ registry not found at {target_path}")

    raw_data = json.loads(target_path.read_text(encoding="utf-8"))
    return OrganRegistryContract.model_validate(raw_data)
