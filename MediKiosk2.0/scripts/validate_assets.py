"""Standalone 3D anatomical asset validator.

Validates Blender 3D scene exports, binary GLB scene graphs, SHA-256 checksums,
and asset manifest schemas in pure Python 3.11 stdlib (zero third-party dependencies).

Designed for CI gates, pre-commit checks, and standalone build verification.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import struct
import sys
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, NamedTuple

# Canonical scene highlight targets per docs/3D_AND_ASSISTANT_ARCHITECTURE.md
# and scripts/verify_scene_manifests.py
APPROVED_SCENE_HIGHLIGHT_TARGETS: dict[str, set[str]] = {
    "cardio.coronary-vessels": {"LAD", "LCX", "RCA"},
    "metabolic.pancreas-liver": {"PANCREAS", "LIVER", "VASCULAR_BED"},
    "respiratory.lungs-airways": {"TRACHEA", "BRONCHI", "LUNGS"},
    "cognitive.brain-lobes": {"FRONTAL_LOBE", "TEMPORAL_LOBE", "HIPPOCAMPUS"},
}

HEX_COLOR_PATTERN = re.compile(r"^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$")
SHA256_HEX_PATTERN = re.compile(r"^[0-9a-fA-F]{64}$")


class AssetValidationError(Exception):
    """Base exception for asset validation failures."""


class ManifestSchemaError(AssetValidationError):
    """Manifest schema is malformed or missing required keys."""


class GlbBinaryError(AssetValidationError):
    """GLB binary file header, chunk structure, or JSON payload is invalid."""


class ChecksumMismatchError(AssetValidationError):
    """Computed SHA-256 does not match declared manifest checksum."""


class GlbHeader(NamedTuple):
    """Parsed 12-byte binary GLB file header."""

    magic: bytes
    version: int
    total_length: int


class GlbInfo(NamedTuple):
    """Metadata and inspection results extracted from a binary GLB file."""

    header: GlbHeader
    chunk0_json: dict[str, Any]
    node_names: list[str]
    mesh_names: list[str]
    triangle_count: int | None
    file_size_bytes: int


@dataclass
class ValidationResult:
    """Aggregated validation statistics, errors, and warnings for asset verification."""

    valid: bool = True
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
    assets_verified: int = 0
    exports_verified: int = 0
    glb_files_inspected: int = 0

    def add_error(self, message: str) -> None:
        """Appends a validation error and marks result invalid."""
        self.errors.append(message)
        self.valid = False

    def add_warning(self, message: str, strict: bool = False) -> None:
        """Appends a warning or elevates to an error in strict mode."""
        if strict:
            self.errors.append(f"[STRICT] {message}")
            self.valid = False
        else:
            self.warnings.append(message)


class Reporter:
    """Configurable console reporter handling quiet and verbose flags."""

    def __init__(self, quiet: bool = False, verbose: bool = False) -> None:
        """Initializes reporter with verbosity levels."""
        self.quiet = quiet
        self.verbose = verbose

    def info(self, message: str) -> None:
        """Outputs standard information message if not silenced."""
        if not self.quiet:
            sys.stdout.write(f"{message}\n")

    def detail(self, message: str) -> None:
        """Outputs detailed debug message when verbose mode is active."""
        if self.verbose and not self.quiet:
            sys.stdout.write(f"    {message}\n")

    def warning(self, message: str) -> None:
        """Outputs a warning message to stderr."""
        if not self.quiet:
            sys.stderr.write(f"[WARN] {message}\n")

    def error(self, message: str) -> None:
        """Outputs an error message to stderr."""
        sys.stderr.write(f"[ERROR] {message}\n")


def compute_streaming_sha256(filepath: Path | str, chunk_size: int = 65536) -> str:
    """Computes SHA-256 hash using streaming chunks to minimize memory consumption."""
    path = Path(filepath)
    if not path.is_file():
        raise FileNotFoundError(f"Asset file not found: {path}")

    hasher = hashlib.sha256()
    with path.open("rb") as f:
        while chunk := f.read(chunk_size):
            hasher.update(chunk)
    return hasher.hexdigest().lower()


def _extract_triangle_count(chunk0_json: dict[str, Any]) -> int | None:
    """Extracts total triangle count from GLB accessors if geometry is uncompressed."""
    accessors = chunk0_json.get("accessors", [])
    meshes = chunk0_json.get("meshes", [])
    if not isinstance(accessors, list) or not isinstance(meshes, list):
        return None

    total_triangles = 0
    found_any = False

    for mesh in meshes:
        if not isinstance(mesh, dict):
            continue
        for prim in mesh.get("primitives", []):
            if not isinstance(prim, dict):
                continue
            mode = prim.get("mode", 4)  # mode 4 is TRIANGLES
            if mode != 4:
                continue

            idx = prim.get("indices")
            if isinstance(idx, int) and not isinstance(idx, bool) and 0 <= idx < len(accessors):
                acc = accessors[idx]
                if isinstance(acc, dict):
                    count = acc.get("count", 0)
                    if isinstance(count, int) and not isinstance(count, bool) and count > 0:
                        total_triangles += count // 3
                        found_any = True
            elif "attributes" in prim and isinstance(prim["attributes"], dict):
                pos_idx = prim["attributes"].get("POSITION")
                if (
                    isinstance(pos_idx, int)
                    and not isinstance(pos_idx, bool)
                    and 0 <= pos_idx < len(accessors)
                ):
                    acc = accessors[pos_idx]
                    if isinstance(acc, dict):
                        count = acc.get("count", 0)
                        if isinstance(count, int) and not isinstance(count, bool) and count > 0:
                            total_triangles += count // 3
                            found_any = True

    return total_triangles if found_any else None


def parse_glb_binary(filepath: Path | str) -> GlbInfo:
    """Parses binary GLB file header and Chunk 0 JSON chunk in pure Python stdlib."""
    path = Path(filepath)
    if not path.is_file():
        raise FileNotFoundError(f"GLB file not found: {path}")

    file_size = path.stat().st_size
    if file_size < 20:
        raise GlbBinaryError(
            f"File '{path}' is too small to be a valid GLB ({file_size} bytes; minimum 20 bytes)"
        )

    with path.open("rb") as f:
        # Read 12-byte header: <4sII (magic: 4B, version: 4B uint32, length: 4B uint32)
        header_bytes = f.read(12)
        if len(header_bytes) < 12:
            raise GlbBinaryError(f"Truncated GLB header in '{path}'")

        magic, version, declared_length = struct.unpack("<4sII", header_bytes)

        if magic != b"glTF":
            raise GlbBinaryError(
                f"Invalid GLB magic header in '{path}': expected b'glTF', got {magic!r}"
            )
        if version != 2:
            raise GlbBinaryError(f"Unsupported GLB version in '{path}': expected 2, got {version}")
        if declared_length != file_size:
            raise GlbBinaryError(
                f"Corrupt GLB file length in '{path}': header declares {declared_length} bytes, "
                f"actual file size is {file_size} bytes"
            )

        # Read Chunk 0 header: <I4s (chunkLength: 4B uint32, chunkType: 4B)
        chunk0_header = f.read(8)
        if len(chunk0_header) < 8:
            raise GlbBinaryError(f"Truncated Chunk 0 header in GLB '{path}'")

        chunk_length, chunk_type = struct.unpack("<I4s", chunk0_header)

        if chunk_type != b"JSON":
            raise GlbBinaryError(
                f"Invalid Chunk 0 type in GLB '{path}': expected b'JSON', got {chunk_type!r}"
            )

        if 12 + 8 + chunk_length > file_size:
            raise GlbBinaryError(
                f"Corrupt Chunk 0 in GLB '{path}': declared chunk length {chunk_length} bytes "
                f"exceeds file size {file_size} bytes"
            )

        if chunk_length % 4 != 0:
            raise GlbBinaryError(
                f"GLB Chunk 0 length {chunk_length} in '{path}' is not aligned to a 4-byte boundary"
            )

        chunk0_bytes = f.read(chunk_length)
        if len(chunk0_bytes) < chunk_length:
            raise GlbBinaryError(
                f"Truncated Chunk 0 payload in GLB '{path}': expected {chunk_length} bytes, "
                f"got {len(chunk0_bytes)}"
            )

        # Validate Chunk 1 (BIN) per glTF 2.0 specification §3.6.1 if present
        remaining = file_size - (12 + 8 + chunk_length)
        if remaining > 0:
            if remaining < 8:
                raise GlbBinaryError(
                    f"Corrupt GLB '{path}': trailing {remaining} bytes after Chunk 0 "
                    f"is too small for a chunk header"
                )
            chunk1_header = f.read(8)
            if len(chunk1_header) < 8:
                raise GlbBinaryError(f"Truncated Chunk 1 header in GLB '{path}'")
            chunk1_length, chunk1_type = struct.unpack("<I4s", chunk1_header)
            if chunk1_type != b"BIN\x00":
                raise GlbBinaryError(
                    f"Invalid Chunk 1 type in GLB '{path}': expected b'BIN\\x00', "
                    f"got {chunk1_type!r}"
                )
            if chunk1_length % 4 != 0:
                raise GlbBinaryError(
                    f"GLB Chunk 1 length {chunk1_length} in '{path}' "
                    f"is not aligned to a 4-byte boundary"
                )
            if 12 + 8 + chunk_length + 8 + chunk1_length != file_size:
                raise GlbBinaryError(
                    f"Corrupt Chunk 1 in GLB '{path}': declared length {chunk1_length} "
                    f"bytes does not match remaining file size {remaining - 8} bytes"
                )
            chunk1_bytes = f.read(chunk1_length)
            if len(chunk1_bytes) < chunk1_length:
                raise GlbBinaryError(
                    f"Truncated Chunk 1 payload in GLB '{path}': expected {chunk1_length} bytes, "
                    f"got {len(chunk1_bytes)}"
                )

    try:
        json_str = chunk0_bytes.decode("utf-8")
        chunk0_json = json.loads(json_str)
    except UnicodeDecodeError as exc:
        raise GlbBinaryError(f"GLB Chunk 0 in '{path}' is not valid UTF-8: {exc}") from exc
    except json.JSONDecodeError as exc:
        raise GlbBinaryError(f"GLB Chunk 0 in '{path}' contains malformed JSON: {exc}") from exc

    if not isinstance(chunk0_json, dict):
        raise GlbBinaryError(f"GLB Chunk 0 JSON in '{path}' root is not a dictionary")

    raw_nodes = chunk0_json.get("nodes", [])
    if not isinstance(raw_nodes, list):
        raise GlbBinaryError(
            f"GLB Chunk 0 'nodes' in '{path}' must be an array, got {type(raw_nodes).__name__}"
        )
    node_names: list[str] = [
        str(n["name"])
        for n in raw_nodes
        if isinstance(n, dict) and "name" in n and isinstance(n["name"], str) and n["name"]
    ]

    raw_meshes = chunk0_json.get("meshes", [])
    if not isinstance(raw_meshes, list):
        raise GlbBinaryError(
            f"GLB Chunk 0 'meshes' in '{path}' must be an array, got {type(raw_meshes).__name__}"
        )
    mesh_names: list[str] = [
        str(m["name"])
        for m in raw_meshes
        if isinstance(m, dict) and "name" in m and isinstance(m["name"], str) and m["name"]
    ]

    triangle_count = _extract_triangle_count(chunk0_json)

    return GlbInfo(
        header=GlbHeader(magic=magic, version=version, total_length=declared_length),
        chunk0_json=chunk0_json,
        node_names=node_names,
        mesh_names=mesh_names,
        triangle_count=triangle_count,
        file_size_bytes=file_size,
    )


def validate_manifest_schema(data: dict[str, Any]) -> list[str]:
    """Validates asset manifest top-level and asset structures against 1.0 schema."""
    errors: list[str] = []

    # 1. Top-level keys
    version = data.get("manifest_schema_version")
    if version != "1.0":
        errors.append(f"Invalid manifest_schema_version: expected '1.0', got '{version}'")

    if not data.get("feature_id") or not isinstance(data.get("feature_id"), str):
        errors.append("Manifest missing non-empty string 'feature_id'")

    if not data.get("pipeline_version") or not isinstance(data.get("pipeline_version"), str):
        errors.append("Manifest missing non-empty string 'pipeline_version'")

    budgets = data.get("budgets")
    if not isinstance(budgets, dict):
        errors.append("Manifest missing 'budgets' dictionary")
    else:
        for bkey in ["max_file_size_bytes", "max_triangle_count", "max_texture_dimension"]:
            val = budgets.get(bkey)
            if isinstance(val, bool) or not isinstance(val, int) or val <= 0:
                errors.append(f"Budget '{bkey}' must be a positive integer, got {val!r}")

    assets = data.get("assets")
    if not isinstance(assets, list) or len(assets) == 0:
        errors.append("Manifest 'assets' must be a non-empty list of asset definitions")
        return errors

    # 2. Per-asset keys
    for idx, asset in enumerate(assets):
        prefix = f"Asset[{idx}]"
        if not isinstance(asset, dict):
            errors.append(f"{prefix} is not a dictionary")
            continue

        asset_id = asset.get("asset_id")
        if not asset_id or not isinstance(asset_id, str):
            errors.append(f"{prefix} missing valid non-empty 'asset_id'")
        else:
            prefix = f"Asset '{asset_id}'"

        scene_id = asset.get("scene_id")
        if not scene_id or not isinstance(scene_id, str):
            errors.append(f"{prefix} missing valid non-empty 'scene_id'")

        if not asset.get("modality") or not isinstance(asset.get("modality"), str):
            errors.append(f"{prefix} missing 'modality'")

        # Source dictionary
        source = asset.get("source")
        if not isinstance(source, dict):
            errors.append(f"{prefix} missing 'source' dictionary")
        else:
            for skey in ["blend_scene", "build_script", "export_script"]:
                if not source.get(skey) or not isinstance(source.get(skey), str):
                    errors.append(f"{prefix}.source missing '{skey}' string path")

        # Exports
        exports = asset.get("exports")
        if not isinstance(exports, list) or len(exports) == 0:
            errors.append(f"{prefix} 'exports' must be a non-empty list")
        else:
            for eidx, exp in enumerate(exports):
                eprefix = f"{prefix}.exports[{eidx}]"
                if not isinstance(exp, dict):
                    errors.append(f"{eprefix} is not a dictionary")
                    continue
                for req_str in ["lod", "role", "path", "format"]:
                    if not exp.get(req_str) or not isinstance(exp.get(req_str), str):
                        errors.append(f"{eprefix} missing required string '{req_str}'")

                rel_path_val = exp.get("path")
                if isinstance(rel_path_val, str):
                    if (
                        Path(rel_path_val).is_absolute()
                        or rel_path_val.startswith(("/", "\\"))
                        or ".." in Path(rel_path_val).parts
                    ):
                        errors.append(
                            f"{eprefix} 'path' must be a relative path without traversal ('..'), "
                            f"got {rel_path_val!r}"
                        )

                sha = exp.get("sha256")
                if not sha or not isinstance(sha, str) or not SHA256_HEX_PATTERN.match(sha):
                    errors.append(f"{eprefix} 'sha256' must be a 64-char hex string, got {sha!r}")

                size = exp.get("file_size_bytes")
                if isinstance(size, bool) or not isinstance(size, int) or size <= 0:
                    errors.append(
                        f"{eprefix} 'file_size_bytes' must be a positive int, got {size!r}"
                    )

                metrics = exp.get("metrics")
                if not isinstance(metrics, dict):
                    errors.append(f"{eprefix} missing 'metrics' dictionary")
                else:
                    t_count = metrics.get("triangle_count")
                    if isinstance(t_count, bool) or not isinstance(t_count, int) or t_count < 0:
                        errors.append(
                            f"{eprefix}.metrics missing non-negative integer 'triangle_count'"
                        )
                    v_count = metrics.get("vertex_count")
                    if isinstance(v_count, bool) or not isinstance(v_count, int) or v_count < 0:
                        errors.append(
                            f"{eprefix}.metrics missing non-negative integer 'vertex_count'"
                        )

        # Semantic nodes
        semantic_nodes = asset.get("semantic_nodes")
        if not isinstance(semantic_nodes, list) or len(semantic_nodes) == 0:
            errors.append(f"{prefix} 'semantic_nodes' must be a non-empty list")
        else:
            defined_node_ids: set[str] = set()
            highlight_target_ids: set[str] = set()
            for sidx, snode in enumerate(semantic_nodes):
                sprefix = f"{prefix}.semantic_nodes[{sidx}]"
                if not isinstance(snode, dict):
                    errors.append(f"{sprefix} is not a dictionary")
                    continue
                node_id = snode.get("node_id")
                if not node_id or not isinstance(node_id, str) or not node_id.strip():
                    errors.append(f"{sprefix} missing valid non-empty 'node_id'")
                else:
                    clean_nid = node_id.strip()
                    defined_node_ids.add(clean_nid)
                    if snode.get("highlight_target") is True:
                        highlight_target_ids.add(clean_nid)

                if not snode.get("target_mesh") or not isinstance(snode.get("target_mesh"), str):
                    errors.append(f"{sprefix} missing 'target_mesh'")
                cname = snode.get("clinical_name")
                if not cname or not isinstance(cname, str):
                    errors.append(f"{sprefix} missing 'clinical_name'")
                if not isinstance(snode.get("highlight_target"), bool):
                    errors.append(f"{sprefix} 'highlight_target' must be boolean")

                color = snode.get("color_hex")
                if not color or not isinstance(color, str) or not HEX_COLOR_PATTERN.match(color):
                    errors.append(f"{sprefix} 'color_hex' must be valid hex, got {color!r}")

            # Verify against approved scene highlight targets
            if isinstance(scene_id, str) and scene_id in APPROVED_SCENE_HIGHLIGHT_TARGETS:
                approved_targets = APPROVED_SCENE_HIGHLIGHT_TARGETS[scene_id]
                missing = approved_targets - highlight_target_ids
                if missing:
                    errors.append(
                        f"{prefix} missing mandatory highlight targets {sorted(missing)} "
                        f"for approved scene '{scene_id}'"
                    )

        # Fallbacks
        fallbacks = asset.get("fallbacks")
        if not isinstance(fallbacks, dict):
            errors.append(f"{prefix} missing 'fallbacks' dictionary")
        else:
            for fkey in ["fallback_2d", "fallback_3d", "fallback_summary"]:
                if not fallbacks.get(fkey) or not isinstance(fallbacks.get(fkey), str):
                    errors.append(f"{prefix}.fallbacks missing non-empty string '{fkey}'")

        # Provenance and licensing
        prov = asset.get("provenance_and_licensing")
        if not isinstance(prov, dict):
            errors.append(f"{prefix} missing 'provenance_and_licensing' dictionary")
        else:
            if prov.get("synthetic_only") is not True:
                errors.append(f"{prefix}.provenance_and_licensing 'synthetic_only' must be true")
            if prov.get("zero_phi") is not True:
                errors.append(f"{prefix}.provenance_and_licensing 'zero_phi' must be true")
            if not prov.get("license") or not isinstance(prov.get("license"), str):
                errors.append(f"{prefix}.provenance_and_licensing missing 'license'")

            for signoff_key in ["clinical_signoff", "qa_signoff"]:
                so = prov.get(signoff_key)
                if not isinstance(so, dict):
                    errors.append(f"{prefix}.provenance_and_licensing missing '{signoff_key}' dict")
                else:
                    if not so.get("reviewer"):
                        errors.append(f"{prefix}.{signoff_key} missing 'reviewer'")
                    if so.get("status") != "approved":
                        errors.append(
                            f"{prefix}.{signoff_key} status must be 'approved', "
                            f"got '{so.get('status')}'"
                        )
                    if not so.get("signed_at"):
                        errors.append(f"{prefix}.{signoff_key} missing 'signed_at'")

            disclaimer = prov.get("clinical_disclaimer")
            if not disclaimer or not isinstance(disclaimer, str):
                errors.append(f"{prefix}.provenance_and_licensing missing 'clinical_disclaimer'")

    return errors


def validate_asset_files(
    manifest_data: dict[str, Any],
    base_dir: Path,
    strict: bool = False,
    check_glb: bool = False,
    reporter: Reporter | None = None,
) -> ValidationResult:
    """Validates on-disk files, hashes, budgets, and GLB scene graphs."""
    result = ValidationResult()
    rep = reporter or Reporter(quiet=True)

    budgets = manifest_data.get("budgets") or {}
    max_file_size = (
        budgets.get("max_file_size_bytes", 5242880) if isinstance(budgets, dict) else 5242880
    )
    max_triangles = budgets.get("max_triangle_count", 50000) if isinstance(budgets, dict) else 50000

    assets = manifest_data.get("assets") or []
    result.assets_verified = len(assets)

    for asset in assets:
        asset_id = asset.get("asset_id", "unknown")
        scene_id = asset.get("scene_id", "unknown")
        rep.info(f"[+] Verifying Asset '{asset_id}' (scene: {scene_id})")

        semantic_nodes = asset.get("semantic_nodes", [])
        exports = asset.get("exports", [])

        for exp in exports:
            result.exports_verified += 1
            rel_path = exp.get("path", "")
            expected_sha = exp.get("sha256", "").lower()
            declared_size = exp.get("file_size_bytes", 0)
            metrics = exp.get("metrics", {})
            declared_triangles = metrics.get("triangle_count", 0)

            # Check budget limits declared in manifest
            if declared_size > max_file_size:
                result.add_warning(
                    f"Asset '{asset_id}' export '{rel_path}' declared size {declared_size} B "
                    f"exceeds budget {max_file_size} B",
                    strict=strict,
                )
            if declared_triangles > max_triangles:
                result.add_warning(
                    f"Asset '{asset_id}' export '{rel_path}' declared triangles "
                    f"{declared_triangles} exceeds budget {max_triangles}",
                    strict=strict,
                )

            # Path traversal and containment validation
            if (
                Path(rel_path).is_absolute()
                or rel_path.startswith(("/", "\\"))
                or ".." in Path(rel_path).parts
            ):
                result.add_error(f"Asset export path must be relative without '..': '{rel_path}'")
                continue

            try:
                candidate_path = (base_dir / rel_path).resolve()
                if not candidate_path.is_relative_to(base_dir.resolve()):
                    result.add_error(
                        f"Path traversal detected: '{rel_path}' resolves outside '{base_dir}'"
                    )
                    continue
            except (ValueError, RuntimeError):
                result.add_error(
                    f"Path traversal detected: '{rel_path}' resolves outside '{base_dir}'"
                )
                continue

            asset_file = candidate_path
            rep.detail(f"Checking export file: {rel_path}")

            if not asset_file.is_file():
                result.add_error(f"Asset file not found on disk: {asset_file}")
                continue

            # Verify actual file size
            actual_size = asset_file.stat().st_size
            if actual_size != declared_size:
                result.add_error(
                    f"File size mismatch for '{rel_path}': manifest declared {declared_size} B, "
                    f"actual size is {actual_size} B"
                )

            # Verify SHA-256
            try:
                actual_sha = compute_streaming_sha256(asset_file)
                if actual_sha != expected_sha:
                    result.add_error(
                        f"SHA-256 mismatch for '{rel_path}':\n"
                        f"  Declared: {expected_sha}\n"
                        f"  Actual:   {actual_sha}"
                    )
                else:
                    rep.detail(f"SHA-256 verified: {actual_sha} [OK]")
            except Exception as exc:
                result.add_error(f"Failed to compute SHA-256 for '{rel_path}': {exc}")

            # GLB Binary Inspection
            is_glb = exp.get("format") == "glb" or rel_path.lower().endswith(".glb")
            if check_glb and is_glb:
                result.glb_files_inspected += 1
                rep.detail(f"Inspecting binary GLB: {rel_path}")
                try:
                    glb_info = parse_glb_binary(asset_file)
                    rep.detail(
                        f"GLB Header: magic={glb_info.header.magic!r}, "
                        f"version={glb_info.header.version}, "
                        f"length={glb_info.header.total_length} B"
                    )

                    all_names = set(glb_info.node_names) | set(glb_info.mesh_names)
                    lower_names = {name.lower(): name for name in all_names}

                    rep.detail(f"GLB Nodes ({len(glb_info.node_names)}): {glb_info.node_names}")
                    rep.detail(f"GLB Meshes ({len(glb_info.mesh_names)}): {glb_info.mesh_names}")

                    # Verify semantic nodes
                    for snode in semantic_nodes:
                        nid = str(snode.get("node_id", "")).strip()
                        tmesh = str(snode.get("target_mesh", "")).strip()

                        if not nid:
                            result.add_error(
                                f"Semantic node in asset '{asset_id}' has empty 'node_id'"
                            )
                            continue

                        matched = False
                        match_desc = ""

                        # 1. Exact match against node or mesh names
                        if nid in all_names:
                            matched = True
                            match_desc = f"node '{nid}'"
                        elif tmesh and tmesh in all_names:
                            matched = True
                            match_desc = f"mesh '{tmesh}'"
                        # 2. Case-insensitive exact match
                        elif nid.lower() in lower_names:
                            matched = True
                            match_desc = f"node '{lower_names[nid.lower()]}'"
                        elif tmesh and tmesh.lower() in lower_names:
                            matched = True
                            match_desc = f"mesh '{lower_names[tmesh.lower()]}'"
                        # 3. Delimiter / prefix / suffix token match (e.g. "LAD" -> "lad_mesh")
                        else:
                            nid_l = nid.lower()
                            tmesh_l = tmesh.lower() if tmesh else ""
                            allowed_variants = {
                                f"{nid_l}_mesh",
                                f"mesh_{nid_l}",
                                f"{nid_l}-mesh",
                                f"node_{nid_l}",
                            }
                            if tmesh_l:
                                allowed_variants.update({f"{tmesh_l}_mesh", f"mesh_{tmesh_l}"})

                            for cand_lower, orig_name in lower_names.items():
                                if cand_lower in allowed_variants:
                                    matched = True
                                    match_desc = f"variant match '{orig_name}'"
                                    break

                        if not matched:
                            result.add_error(
                                f"Semantic node '{nid}' (target_mesh: '{tmesh}') not found in GLB "
                                f"'{rel_path}'. Scene nodes: {sorted(glb_info.node_names)}, "
                                f"meshes: {sorted(glb_info.mesh_names)}"
                            )
                        else:
                            rep.detail(f"Semantic node '{nid}' verified -> {match_desc}")

                    # Check calculated triangle count if accessible
                    if glb_info.triangle_count is not None:
                        rep.detail(f"GLB uncompressed triangles: {glb_info.triangle_count}")
                        if glb_info.triangle_count > max_triangles:
                            result.add_warning(
                                f"GLB '{rel_path}' accessor triangles {glb_info.triangle_count} "
                                f"exceeds budget {max_triangles}",
                                strict=strict,
                            )

                except GlbBinaryError as exc:
                    result.add_error(f"GLB validation failed for '{rel_path}': {exc}")
                except Exception as exc:
                    result.add_error(f"Unexpected error inspecting GLB '{rel_path}': {exc}")

    return result


def validate_manifest_file(
    manifest_path: Path | str,
    assets_dir: Path | str | None = None,
    strict: bool = False,
    check_glb: bool = False,
    reporter: Reporter | None = None,
) -> ValidationResult:
    """End-to-end validation of manifest file, schema, hashes, and binary assets."""
    rep = reporter or Reporter(quiet=True)
    mpath = Path(manifest_path).resolve()
    if assets_dir:
        base_dir = Path(assets_dir).resolve()
    else:
        # Detect repo root by walking up ancestors (checking pyproject.toml or blender/)
        curr: Path = mpath.parent
        detected_root: Path | None = None
        while curr != curr.parent:
            if (curr / "pyproject.toml").is_file() or (curr / "blender").is_dir():
                detected_root = curr
                break
            curr = curr.parent
        base_dir = (detected_root or mpath.parent.parent.parent).resolve()

    rep.info(f"=== Validating 3D Asset Manifest: {mpath} ===")
    rep.detail(f"Resolved base assets directory: {base_dir}")

    if not mpath.is_file():
        res = ValidationResult()
        res.add_error(f"Manifest file does not exist: {mpath}")
        return res

    try:
        data = json.loads(mpath.read_text(encoding="utf-8"))
    except UnicodeDecodeError as exc:
        res = ValidationResult()
        res.add_error(f"Manifest file '{mpath}' is not valid UTF-8: {exc}")
        return res
    except json.JSONDecodeError as exc:
        res = ValidationResult()
        res.add_error(f"Manifest file '{mpath}' contains malformed JSON: {exc}")
        return res

    if not isinstance(data, dict):
        res = ValidationResult()
        res.add_error(f"Manifest root must be a JSON object, got {type(data).__name__}")
        return res

    # 1. Schema check
    schema_errors = validate_manifest_schema(data)
    if schema_errors:
        res = ValidationResult()
        for err in schema_errors:
            res.add_error(f"Schema violation: {err}")
        return res

    rep.info("[✓] Manifest schema validation: PASS")

    # 2. File and binary checks
    return validate_asset_files(
        manifest_data=data,
        base_dir=base_dir,
        strict=strict,
        check_glb=check_glb,
        reporter=rep,
    )


def build_cli_parser() -> argparse.ArgumentParser:
    """Builds the CLI argument parser."""
    parser = argparse.ArgumentParser(
        prog="validate_assets.py",
        description="Validate 3D anatomical asset manifests, checksums, and GLB scene graphs.",
    )
    parser.add_argument(
        "--manifest",
        type=str,
        default="blender/manifests/asset-manifest.json",
        help="Path to asset manifest JSON (default: blender/manifests/asset-manifest.json)",
    )
    parser.add_argument(
        "--assets-dir",
        type=str,
        default=None,
        help="Base directory for resolving asset paths (default: repository root)",
    )
    parser.add_argument(
        "--strict",
        action="store_true",
        help="Treat warnings (e.g. triangle budget advisory, optional LODs) as fatal errors",
    )
    parser.add_argument(
        "--check-glb",
        action="store_true",
        help="Perform binary inspection of .glb files (magic, chunks, semantic nodes)",
    )
    parser.add_argument(
        "--quiet",
        "-q",
        action="store_true",
        help="Suppress informational output; display only errors and final failure status",
    )
    parser.add_argument(
        "--verbose",
        "-v",
        action="store_true",
        help="Display detailed per-asset, per-node, chunk details, and checksums",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    """CLI entrypoint returning 0 on success, 1 on validation error, 2 on usage error."""
    parser = build_cli_parser()
    args = parser.parse_args(argv)

    reporter = Reporter(quiet=args.quiet, verbose=args.verbose)

    manifest_path = Path(args.manifest)
    assets_dir = Path(args.assets_dir) if args.assets_dir else None

    if args.assets_dir and not Path(args.assets_dir).is_dir():
        reporter.error(f"Assets directory not found or not a directory: {args.assets_dir}")
        return 2

    if not manifest_path.is_file():
        reporter.error(f"Manifest file not found: {manifest_path}")
        return 2

    result = validate_manifest_file(
        manifest_path=manifest_path,
        assets_dir=assets_dir,
        strict=args.strict,
        check_glb=args.check_glb,
        reporter=reporter,
    )

    if result.warnings:
        for warn in result.warnings:
            reporter.warning(warn)

    if not result.valid or result.errors:
        reporter.error("=== 3D ASSET VALIDATION FAILED ===")
        for err in result.errors:
            reporter.error(f"  - {err}")
        reporter.error(
            f"Summary: {len(result.errors)} error(s), {len(result.warnings)} warning(s) "
            f"across {result.assets_verified} asset(s), {result.exports_verified} export(s)."
        )
        return 1

    reporter.info(
        f"[✓] 3D Asset Validation: PASS ({result.assets_verified} asset(s), "
        f"{result.exports_verified} export(s), "
        f"{result.glb_files_inspected} GLB binary inspection(s) verified; "
        f"0 errors, {len(result.warnings)} warning(s))"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
