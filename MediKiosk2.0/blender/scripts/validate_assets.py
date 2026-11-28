"""Forwarder script for 3D asset validation per docs/BLENDER_PIPELINE.md.

Delegates execution directly to scripts/validate_assets.py in pure Python 3.11 stdlib.
"""

from __future__ import annotations

import sys
from pathlib import Path


def main(argv: list[str] | None = None) -> int:
    """Delegates execution to scripts.validate_assets."""
    repo_root = Path(__file__).resolve().parent.parent.parent
    if str(repo_root) not in sys.path:
        sys.path.insert(0, str(repo_root))

    # Import dynamically once sys.path is established
    from scripts.validate_assets import main as validator_main

    return int(validator_main(argv))


if __name__ == "__main__":
    sys.exit(main())
