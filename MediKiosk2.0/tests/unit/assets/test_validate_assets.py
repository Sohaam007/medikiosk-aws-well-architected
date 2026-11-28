"""Unit tests for 3D clinical anatomical asset validator and binary GLB parser (F-017).

Verifies:
1. Pure Python stdlib binary GLB parser: header unpacking (magic, version, length),
   Chunk 0 JSON payload extraction, node and mesh name resolution, accessor triangle count.
2. Error resilience: truncated files, invalid magic, unsupported version, corrupt length,
   invalid chunk types, malformed JSON.
3. Streaming SHA-256 hashing memory efficiency and accuracy on chunked reads.
4. Manifest schema conformance: version 1.0, required keys, budget values, exports,
   semantic nodes, approved scene highlight targets, fallback contracts, zero-PHI,
   synthetic-only provenance, clinical signoffs, and disclaimers.
5. End-to-end asset verification: file existence, size checks, checksum matching,
   budget threshold enforcement (soft warnings vs strict failure), and semantic node matching.
6. CLI argument parser and entry point execution codes.
"""

from __future__ import annotations

import hashlib
import json
import struct
import unittest.mock as mock
from pathlib import Path
from typing import Any

import pytest
from scripts.validate_assets import (
    GlbBinaryError,
    GlbInfo,
    _extract_triangle_count,
    build_cli_parser,
    compute_streaming_sha256,
    main,
    parse_glb_binary,
    validate_asset_files,
    validate_manifest_file,
    validate_manifest_schema,
)

# ─── Helper Functions to Synthesize Minimal GLB Binaries ─────────────────────


def make_minimal_glb(
    nodes: list[str] | list[dict[str, Any]] | None = None,
    meshes: list[str] | list[dict[str, Any]] | None = None,
    magic: bytes = b"glTF",
    version: int = 2,
    corrupt_length: int | None = None,
    corrupt_chunk_type: bytes | None = None,
    raw_json_str: str | None = None,
    triangle_accessors: bool = False,
) -> bytes:
    """Synthesizes a standard-compliant GLTF 2.0 Binary (.glb) byte sequence."""
    if raw_json_str is not None:
        json_bytes = raw_json_str.encode("utf-8")
    else:
        node_objs: list[dict[str, Any]] = []
        if nodes:
            for item in nodes:
                if isinstance(item, dict):
                    node_objs.append(item)
                else:
                    node_objs.append({"name": str(item)})

        mesh_objs: list[dict[str, Any]] = []
        accessors: list[dict[str, Any]] = []
        if triangle_accessors:
            # Add synthetic accessor for 100 triangles (300 indices)
            accessors.append({"count": 300, "type": "SCALAR", "componentType": 5123})
            mesh_objs.append(
                {
                    "name": "cardiac_mesh",
                    "primitives": [{"mode": 4, "indices": 0}],
                }
            )
        elif meshes:
            for item in meshes:
                if isinstance(item, dict):
                    mesh_objs.append(item)
                else:
                    mesh_objs.append({"name": str(item)})

        payload_dict: dict[str, Any] = {
            "asset": {"version": "2.0", "generator": "MediKiosk Test Harness"},
            "nodes": node_objs,
            "meshes": mesh_objs,
        }
        if accessors:
            payload_dict["accessors"] = accessors

        json_bytes = json.dumps(payload_dict).encode("utf-8")

    # Pad JSON chunk to 4-byte boundary with trailing ASCII spaces (0x20)
    padding = (4 - (len(json_bytes) % 4)) % 4
    padded_json = json_bytes + (b" " * padding)
    chunk0_length = len(padded_json)
    chunk0_type = corrupt_chunk_type if corrupt_chunk_type is not None else b"JSON"

    total_length = 12 + 8 + chunk0_length
    declared_total_length = corrupt_length if corrupt_length is not None else total_length

    header = struct.pack("<4sII", magic, version, declared_total_length)
    chunk0_header = struct.pack("<I4s", chunk0_length, chunk0_type)

    return header + chunk0_header + padded_json


def make_valid_manifest_dict(
    asset_path: str = "blender/exports/cardio_heart_lod1.glb",
    sha256: str = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    file_size_bytes: int = 1048576,
    triangle_count: int = 28400,
) -> dict[str, Any]:
    """Generates a valid schema 1.0 asset manifest dictionary for testing."""
    return {
        "manifest_schema_version": "1.0",
        "feature_id": "F-017",
        "pipeline_version": "1.0.0",
        "generated_at": "2026-11-08T10:00:00Z",
        "budgets": {
            "max_file_size_bytes": 5242880,
            "max_triangle_count": 50000,
            "max_texture_dimension": 1024,
        },
        "assets": [
            {
                "asset_id": "cardio-coronary-v1",
                "scene_id": "cardio.coronary-vessels",
                "modality": "cardiovascular",
                "display_name": "Cardiovascular Coronary Vasculature",
                "description": "Deterministic heart model highlighting coronary vessels.",
                "source": {
                    "blend_scene": "blender/scenes/cardio_heart.blend",
                    "build_script": "blender/scripts/build_heart_model.py",
                    "export_script": "blender/scripts/export_glb.py",
                },
                "exports": [
                    {
                        "lod": "lod1",
                        "role": "primary-web-glb",
                        "path": asset_path,
                        "format": "glb",
                        "sha256": sha256,
                        "file_size_bytes": file_size_bytes,
                        "metrics": {
                            "triangle_count": triangle_count,
                            "vertex_count": 14600,
                        },
                    }
                ],
                "semantic_nodes": [
                    {
                        "node_id": "LAD",
                        "target_mesh": "coronary_lad",
                        "clinical_name": "Left Anterior Descending",
                        "highlight_target": True,
                        "color_hex": "#D83232",
                    },
                    {
                        "node_id": "LCX",
                        "target_mesh": "coronary_lcx",
                        "clinical_name": "Left Circumflex",
                        "highlight_target": True,
                        "color_hex": "#D83232",
                    },
                    {
                        "node_id": "RCA",
                        "target_mesh": "coronary_rca",
                        "clinical_name": "Right Coronary Artery",
                        "highlight_target": True,
                        "color_hex": "#D83232",
                    },
                ],
                "fallbacks": {
                    "fallback_2d": "CardiovascularHeartDiagram",
                    "fallback_3d": "AnatomicalHeartViewer",
                    "fallback_summary": "Cardiovascular screening aid; clinician review required.",
                },
                "provenance_and_licensing": {
                    "synthetic_only": True,
                    "zero_phi": True,
                    "license": "CC-BY-4.0",
                    "clinical_signoff": {
                        "reviewer": "Soham",
                        "status": "approved",
                        "signed_at": "2026-11-08",
                    },
                    "qa_signoff": {
                        "reviewer": "Pabitra",
                        "status": "approved",
                        "signed_at": "2026-11-08",
                    },
                    "clinical_disclaimer": "Illustrative screening visual aid; not a diagnosis.",
                },
            }
        ],
    }


# ─── 1. Binary GLB Parser Tests ──────────────────────────────────────────────


@pytest.mark.unit
def test_parse_glb_valid_minimal(tmp_path: Path) -> None:
    """Parses a valid minimal GLB file, verifying header and node extraction."""
    glb_bytes = make_minimal_glb(nodes=["LAD", "LCX", "RCA", "aorta"], meshes=["coronary_lad"])
    glb_file = tmp_path / "test_heart.glb"
    glb_file.write_bytes(glb_bytes)

    info = parse_glb_binary(glb_file)
    assert isinstance(info, GlbInfo)
    assert info.header.magic == b"glTF"
    assert info.header.version == 2
    assert info.header.total_length == len(glb_bytes)
    assert info.file_size_bytes == len(glb_bytes)
    assert set(info.node_names) == {"LAD", "LCX", "RCA", "aorta"}
    assert set(info.mesh_names) == {"coronary_lad"}


@pytest.mark.unit
def test_parse_glb_triangle_count_extraction(tmp_path: Path) -> None:
    """Extracts triangle count from uncompressed accessors."""
    glb_bytes = make_minimal_glb(nodes=["heart"], triangle_accessors=True)
    glb_file = tmp_path / "triangles.glb"
    glb_file.write_bytes(glb_bytes)

    info = parse_glb_binary(glb_file)
    assert info.triangle_count == 100


@pytest.mark.unit
def test_parse_glb_invalid_magic(tmp_path: Path) -> None:
    """Rejects GLB files with invalid magic header bytes."""
    glb_bytes = make_minimal_glb(magic=b"NOPE")
    glb_file = tmp_path / "bad_magic.glb"
    glb_file.write_bytes(glb_bytes)

    with pytest.raises(GlbBinaryError, match="Invalid GLB magic header"):
        parse_glb_binary(glb_file)


@pytest.mark.unit
def test_parse_glb_unsupported_version(tmp_path: Path) -> None:
    """Rejects GLB files with unsupported version."""
    glb_bytes = make_minimal_glb(version=1)
    glb_file = tmp_path / "v1.glb"
    glb_file.write_bytes(glb_bytes)

    with pytest.raises(GlbBinaryError, match="Unsupported GLB version"):
        parse_glb_binary(glb_file)


@pytest.mark.unit
def test_parse_glb_corrupt_declared_length(tmp_path: Path) -> None:
    """Rejects GLB files whose header length mismatches actual file size."""
    glb_bytes = make_minimal_glb(corrupt_length=999999)
    glb_file = tmp_path / "bad_len.glb"
    glb_file.write_bytes(glb_bytes)

    with pytest.raises(GlbBinaryError, match="Corrupt GLB file length"):
        parse_glb_binary(glb_file)


@pytest.mark.unit
def test_parse_glb_invalid_chunk_type(tmp_path: Path) -> None:
    """Rejects GLB files whose Chunk 0 is not JSON."""
    glb_bytes = make_minimal_glb(corrupt_chunk_type=b"BIN\x00")
    glb_file = tmp_path / "bad_chunk.glb"
    glb_file.write_bytes(glb_bytes)

    with pytest.raises(GlbBinaryError, match="Invalid Chunk 0 type"):
        parse_glb_binary(glb_file)


@pytest.mark.unit
def test_parse_glb_file_too_small(tmp_path: Path) -> None:
    """Rejects files smaller than minimum GLB header size."""
    short_file = tmp_path / "tiny.glb"
    short_file.write_bytes(b"glTF\x02\x00\x00\x00")

    with pytest.raises(GlbBinaryError, match="too small"):
        parse_glb_binary(short_file)


@pytest.mark.unit
def test_parse_glb_malformed_json(tmp_path: Path) -> None:
    """Rejects GLB files whose Chunk 0 payload is malformed JSON."""
    glb_bytes = make_minimal_glb(raw_json_str="{not valid json:")
    glb_file = tmp_path / "malformed.glb"
    glb_file.write_bytes(glb_bytes)

    with pytest.raises(GlbBinaryError, match="malformed JSON"):
        parse_glb_binary(glb_file)


@pytest.mark.unit
def test_parse_glb_missing_file() -> None:
    """Raises FileNotFoundError when target path does not exist."""
    with pytest.raises(FileNotFoundError):
        parse_glb_binary("non_existent_file.glb")


# ─── 2. Streaming SHA-256 Tests ──────────────────────────────────────────────


@pytest.mark.unit
def test_compute_streaming_sha256(tmp_path: Path) -> None:
    """Verifies chunked streaming SHA-256 calculation."""
    content = b"CardioVision 3D Clinical Anatomy Pipeline"
    test_file = tmp_path / "sample.bin"
    test_file.write_bytes(content)

    expected = hashlib.sha256(content).hexdigest()
    actual = compute_streaming_sha256(test_file, chunk_size=8)
    assert actual == expected


@pytest.mark.unit
def test_compute_streaming_sha256_missing_file() -> None:
    """Raises FileNotFoundError on missing file."""
    with pytest.raises(FileNotFoundError):
        compute_streaming_sha256("missing_file.bin")


# ─── 3. Manifest Schema Validation Tests ──────────────────────────────────────


@pytest.mark.unit
def test_validate_manifest_schema_valid() -> None:
    """Returns empty error list for valid manifest schema."""
    manifest = make_valid_manifest_dict()
    errors = validate_manifest_schema(manifest)
    assert errors == []


@pytest.mark.unit
def test_validate_manifest_schema_invalid_version() -> None:
    """Rejects manifest with invalid or missing schema version."""
    manifest = make_valid_manifest_dict()
    manifest["manifest_schema_version"] = "2.0"
    errors = validate_manifest_schema(manifest)
    assert any("manifest_schema_version" in e for e in errors)


@pytest.mark.unit
def test_validate_manifest_schema_missing_budgets() -> None:
    """Rejects manifest missing budgets dictionary or containing invalid limits."""
    manifest = make_valid_manifest_dict()
    manifest["budgets"] = {"max_file_size_bytes": -1, "max_triangle_count": "fifty-thousand"}
    errors = validate_manifest_schema(manifest)
    assert any("max_file_size_bytes" in e for e in errors)
    assert any("max_triangle_count" in e for e in errors)


@pytest.mark.unit
def test_validate_manifest_schema_empty_assets() -> None:
    """Rejects manifest with empty assets list."""
    manifest = make_valid_manifest_dict()
    manifest["assets"] = []
    errors = validate_manifest_schema(manifest)
    assert any("non-empty list" in e for e in errors)


@pytest.mark.unit
def test_validate_manifest_schema_invalid_sha256() -> None:
    """Rejects exports with invalid SHA-256 strings."""
    manifest = make_valid_manifest_dict()
    manifest["assets"][0]["exports"][0]["sha256"] = "invalid-not-64-hex"
    errors = validate_manifest_schema(manifest)
    assert any("sha256" in e and "hex" in e for e in errors)


@pytest.mark.unit
def test_validate_manifest_schema_missing_approved_scene_targets() -> None:
    """Rejects assets that omit mandatory highlight targets for approved scenes."""
    manifest = make_valid_manifest_dict()
    # Remove LAD from cardio.coronary-vessels semantic nodes
    manifest["assets"][0]["semantic_nodes"] = [
        s for s in manifest["assets"][0]["semantic_nodes"] if s["node_id"] != "LAD"
    ]
    errors = validate_manifest_schema(manifest)
    assert any("missing mandatory highlight targets" in e and "LAD" in e for e in errors)


@pytest.mark.unit
def test_validate_manifest_schema_zero_phi_enforcement() -> None:
    """Rejects manifest if zero_phi or synthetic_only is false."""
    manifest = make_valid_manifest_dict()
    manifest["assets"][0]["provenance_and_licensing"]["zero_phi"] = False
    manifest["assets"][0]["provenance_and_licensing"]["synthetic_only"] = False
    errors = validate_manifest_schema(manifest)
    assert any("zero_phi" in e for e in errors)
    assert any("synthetic_only" in e for e in errors)


@pytest.mark.unit
def test_validate_manifest_schema_clinical_signoff() -> None:
    """Rejects manifest if clinical signoff is missing or unapproved."""
    manifest = make_valid_manifest_dict()
    manifest["assets"][0]["provenance_and_licensing"]["clinical_signoff"]["status"] = "pending"
    errors = validate_manifest_schema(manifest)
    assert any("clinical_signoff" in e and "approved" in e for e in errors)


# ─── 4. End-to-End Asset Files & Binary Inspection Tests ─────────────────────


@pytest.mark.unit
def test_validate_asset_files_success(tmp_path: Path) -> None:
    """Verifies complete pass when GLB binary, checksum, and semantic nodes match."""
    export_rel_path = "blender/exports/cardio_heart_lod1.glb"
    export_abs_path = tmp_path / export_rel_path
    export_abs_path.parent.mkdir(parents=True, exist_ok=True)

    glb_bytes = make_minimal_glb(nodes=["LAD", "LCX", "RCA", "aorta"])
    export_abs_path.write_bytes(glb_bytes)

    actual_sha = compute_streaming_sha256(export_abs_path)
    actual_size = len(glb_bytes)

    manifest = make_valid_manifest_dict(
        asset_path=export_rel_path,
        sha256=actual_sha,
        file_size_bytes=actual_size,
    )

    result = validate_asset_files(
        manifest_data=manifest,
        base_dir=tmp_path,
        strict=True,
        check_glb=True,
    )
    assert result.valid is True
    assert result.errors == []
    assert result.assets_verified == 1
    assert result.exports_verified == 1
    assert result.glb_files_inspected == 1


@pytest.mark.unit
def test_validate_asset_files_missing_file_on_disk(tmp_path: Path) -> None:
    """Flags error when declared asset file is missing from disk."""
    manifest = make_valid_manifest_dict(asset_path="blender/exports/missing.glb")
    result = validate_asset_files(manifest_data=manifest, base_dir=tmp_path)
    assert result.valid is False
    assert any("not found on disk" in e for e in result.errors)


@pytest.mark.unit
def test_validate_asset_files_checksum_mismatch(tmp_path: Path) -> None:
    """Detects SHA-256 checksum mismatches between manifest and disk."""
    export_rel = "blender/exports/heart.glb"
    export_abs = tmp_path / export_rel
    export_abs.parent.mkdir(parents=True, exist_ok=True)
    export_abs.write_bytes(make_minimal_glb(nodes=["LAD", "LCX", "RCA"]))

    manifest = make_valid_manifest_dict(
        asset_path=export_rel,
        sha256="0000000000000000000000000000000000000000000000000000000000000000",
        file_size_bytes=export_abs.stat().st_size,
    )

    result = validate_asset_files(manifest_data=manifest, base_dir=tmp_path)
    assert result.valid is False
    assert any("SHA-256 mismatch" in e for e in result.errors)


@pytest.mark.unit
def test_validate_asset_files_missing_semantic_node_in_glb(tmp_path: Path) -> None:
    """Flags error when a required semantic node is missing from the GLB scene graph."""
    export_rel = "blender/exports/heart.glb"
    export_abs = tmp_path / export_rel
    export_abs.parent.mkdir(parents=True, exist_ok=True)
    # GLB contains only LAD and LCX; RCA is missing!
    export_abs.write_bytes(make_minimal_glb(nodes=["LAD", "LCX"]))

    manifest = make_valid_manifest_dict(
        asset_path=export_rel,
        sha256=compute_streaming_sha256(export_abs),
        file_size_bytes=export_abs.stat().st_size,
    )

    result = validate_asset_files(
        manifest_data=manifest,
        base_dir=tmp_path,
        strict=True,
        check_glb=True,
    )
    assert result.valid is False
    assert any("Semantic node 'RCA'" in e and "not found in GLB" in e for e in result.errors)


@pytest.mark.unit
def test_validate_asset_files_budget_threshold_strict(tmp_path: Path) -> None:
    """Converts budget threshold warnings to fatal errors under strict mode."""
    export_rel = "blender/exports/large.glb"
    export_abs = tmp_path / export_rel
    export_abs.parent.mkdir(parents=True, exist_ok=True)
    export_abs.write_bytes(make_minimal_glb(nodes=["LAD", "LCX", "RCA"]))

    manifest = make_valid_manifest_dict(
        asset_path=export_rel,
        sha256=compute_streaming_sha256(export_abs),
        file_size_bytes=export_abs.stat().st_size,
    )
    # Set declared size higher than budget limit
    manifest["budgets"]["max_file_size_bytes"] = 100
    manifest["assets"][0]["exports"][0]["file_size_bytes"] = 500

    # Non-strict: warning recorded, but valid is True (if file didn't mismatch)
    res_lenient = validate_asset_files(manifest_data=manifest, base_dir=tmp_path, strict=False)
    assert any("exceeds budget" in w for w in res_lenient.warnings)

    # Strict: warning promoted to error
    res_strict = validate_asset_files(manifest_data=manifest, base_dir=tmp_path, strict=True)
    assert res_strict.valid is False
    assert any("[STRICT]" in e and "exceeds budget" in e for e in res_strict.errors)


# ─── 5. Manifest File Loader & CLI Runner Tests ──────────────────────────────


@pytest.mark.unit
def test_validate_manifest_file_integration(tmp_path: Path) -> None:
    """Executes full file-based validation from disk JSON manifest."""
    manifest_path = tmp_path / "blender" / "manifests" / "asset-manifest.json"
    manifest_path.parent.mkdir(parents=True, exist_ok=True)

    export_path = tmp_path / "blender" / "exports" / "cardio_heart_lod1.glb"
    export_path.parent.mkdir(parents=True, exist_ok=True)
    export_path.write_bytes(make_minimal_glb(nodes=["LAD", "LCX", "RCA"]))

    manifest_dict = make_valid_manifest_dict(
        asset_path="blender/exports/cardio_heart_lod1.glb",
        sha256=compute_streaming_sha256(export_path),
        file_size_bytes=export_path.stat().st_size,
    )
    manifest_path.write_text(json.dumps(manifest_dict, indent=2), encoding="utf-8")

    result = validate_manifest_file(
        manifest_path=manifest_path,
        assets_dir=tmp_path,
        strict=True,
        check_glb=True,
    )
    assert result.valid is True
    assert result.errors == []


@pytest.mark.unit
def test_validate_manifest_file_not_found(tmp_path: Path) -> None:
    """Returns invalid result when manifest file does not exist."""
    result = validate_manifest_file(tmp_path / "missing_manifest.json")
    assert result.valid is False
    assert any("does not exist" in e for e in result.errors)


@pytest.mark.unit
def test_validate_manifest_file_malformed_json(tmp_path: Path) -> None:
    """Returns invalid result when manifest file is malformed JSON."""
    bad_manifest = tmp_path / "bad.json"
    bad_manifest.write_text("{not json", encoding="utf-8")
    result = validate_manifest_file(bad_manifest)
    assert result.valid is False
    assert any("malformed JSON" in e for e in result.errors)


@pytest.mark.unit
def test_cli_parser_defaults() -> None:
    """Verifies default options of CLI argument parser."""
    parser = build_cli_parser()
    args = parser.parse_args([])
    assert args.manifest == "blender/manifests/asset-manifest.json"
    assert args.assets_dir is None
    assert args.strict is False
    assert args.check_glb is False
    assert args.quiet is False
    assert args.verbose is False


@pytest.mark.unit
def test_cli_main_success_and_failure(tmp_path: Path) -> None:
    """Verifies main() exit codes: 0 for success, 1 for validation failure, 2 for missing file."""
    # 1. Missing manifest -> exit code 2
    code_missing = main(["--manifest", str(tmp_path / "non_existent.json")])
    assert code_missing == 2

    # 2. Valid manifest -> exit code 0
    manifest_path = tmp_path / "asset-manifest.json"
    export_path = tmp_path / "heart.glb"
    export_path.write_bytes(make_minimal_glb(nodes=["LAD", "LCX", "RCA"]))

    manifest_dict = make_valid_manifest_dict(
        asset_path="heart.glb",
        sha256=compute_streaming_sha256(export_path),
        file_size_bytes=export_path.stat().st_size,
    )
    manifest_path.write_text(json.dumps(manifest_dict), encoding="utf-8")

    code_success = main(
        [
            "--manifest",
            str(manifest_path),
            "--assets-dir",
            str(tmp_path),
            "--check-glb",
            "--strict",
            "--quiet",
        ]
    )
    assert code_success == 0

    # 3. Validation failure (corrupt hash) -> exit code 1
    manifest_dict["assets"][0]["exports"][0]["sha256"] = "f" * 64
    manifest_path.write_text(json.dumps(manifest_dict), encoding="utf-8")

    code_failure = main(
        [
            "--manifest",
            str(manifest_path),
            "--assets-dir",
            str(tmp_path),
            "--quiet",
        ]
    )
    assert code_failure == 1


# ─── Hardening & Regression Unit Tests (Skeptic Verified Fixes) ────────────────


@pytest.mark.unit
def test_parse_glb_chunk0_unaligned_4byte(tmp_path: Path) -> None:
    """Verifies that Chunk 0 lengths not aligned to 4 bytes are rejected per glTF spec."""
    json_bytes = b'{"asset":{"version":"2.0"}}'  # length 27, not divisible by 4
    total_length = 12 + 8 + len(json_bytes)
    header = struct.pack("<4sII", b"glTF", 2, total_length)
    chunk0_hdr = struct.pack("<I4s", len(json_bytes), b"JSON")
    file_bytes = header + chunk0_hdr + json_bytes

    target = tmp_path / "unaligned_c0.glb"
    target.write_bytes(file_bytes)

    with pytest.raises(GlbBinaryError, match="not aligned to a 4-byte boundary"):
        parse_glb_binary(target)


@pytest.mark.unit
def test_parse_glb_chunk1_invalid_type(tmp_path: Path) -> None:
    """Verifies that Chunk 1 chunk types other than b'BIN\\x00' are rejected."""
    c0_bytes = b'{"asset":{"version":"2.0"}}     '  # 32 bytes (4-byte aligned)
    c1_bytes = b"abcd"  # 4 bytes
    total_len = 12 + 8 + len(c0_bytes) + 8 + len(c1_bytes)

    header = struct.pack("<4sII", b"glTF", 2, total_len)
    c0_hdr = struct.pack("<I4s", len(c0_bytes), b"JSON")
    c1_hdr = struct.pack("<I4s", len(c1_bytes), b"WXYZ")  # Invalid chunk 1 type
    file_bytes = header + c0_hdr + c0_bytes + c1_hdr + c1_bytes

    target = tmp_path / "invalid_c1.glb"
    target.write_bytes(file_bytes)

    with pytest.raises(GlbBinaryError, match="Invalid Chunk 1 type"):
        parse_glb_binary(target)


@pytest.mark.unit
def test_parse_glb_chunk1_length_mismatch(tmp_path: Path) -> None:
    """Verifies that Chunk 1 declared length mismatching remaining bytes is rejected."""
    c0_bytes = b'{"asset":{"version":"2.0"}}     '  # 32 bytes (4-byte aligned)
    c1_bytes = b"1234"  # 4 bytes
    total_len = 12 + 8 + len(c0_bytes) + 8 + len(c1_bytes)

    header = struct.pack("<4sII", b"glTF", 2, total_len)
    c0_hdr = struct.pack("<I4s", len(c0_bytes), b"JSON")
    c1_hdr = struct.pack("<I4s", 8, b"BIN\x00")  # Declares 8 bytes, but only 4 remain
    file_bytes = header + c0_hdr + c0_bytes + c1_hdr + c1_bytes

    target = tmp_path / "mismatch_c1.glb"
    target.write_bytes(file_bytes)

    with pytest.raises(GlbBinaryError, match="declared length 8 bytes does not match"):
        parse_glb_binary(target)


@pytest.mark.unit
def test_triangle_count_non_indexed_attributes_fallback() -> None:
    """Verifies non-indexed primitive with indices: null falls back to attributes.POSITION."""
    chunk0_json: dict[str, Any] = {
        "accessors": [{"count": 90, "type": "VEC3", "componentType": 5126}],
        "meshes": [
            {
                "primitives": [
                    {
                        "mode": 4,
                        "indices": None,  # Null indices
                        "attributes": {"POSITION": 0},
                    }
                ]
            }
        ],
    }
    triangles = _extract_triangle_count(chunk0_json)
    assert triangles == 30


@pytest.mark.unit
def test_triangle_count_negative_or_bool_count_rejected() -> None:
    """Verifies negative numbers or boolean counts in accessors are rejected."""
    chunk0_neg: dict[str, Any] = {
        "accessors": [{"count": -300}],
        "meshes": [{"primitives": [{"mode": 4, "indices": 0}]}],
    }
    assert _extract_triangle_count(chunk0_neg) is None

    chunk0_bool: dict[str, Any] = {
        "accessors": [{"count": True}],
        "meshes": [{"primitives": [{"mode": 4, "indices": 0}]}],
    }
    assert _extract_triangle_count(chunk0_bool) is None


@pytest.mark.unit
def test_semantic_nodes_no_false_substring_match(tmp_path: Path) -> None:
    """Verifies that short node IDs like 'LAD' do NOT match unrelated words like 'bladder'."""
    glb_bytes = make_minimal_glb(nodes=["bladder", "gallbladder"])
    glb_path = tmp_path / "heart.glb"
    glb_path.write_bytes(glb_bytes)

    manifest_dict = make_valid_manifest_dict(
        asset_path="heart.glb",
        sha256=compute_streaming_sha256(glb_path),
        file_size_bytes=glb_path.stat().st_size,
    )
    result = validate_asset_files(
        manifest_data=manifest_dict,
        base_dir=tmp_path,
        strict=True,
        check_glb=True,
    )
    assert not result.valid
    assert any("Semantic node 'LAD'" in err and "not found" in err for err in result.errors)


@pytest.mark.unit
def test_semantic_nodes_token_variant_match(tmp_path: Path) -> None:
    """Verifies that node ID 'LAD' matches valid token variants like 'lad_mesh'."""
    glb_bytes = make_minimal_glb(nodes=["lad_mesh", "lcx_mesh", "rca_mesh"])
    glb_path = tmp_path / "heart.glb"
    glb_path.write_bytes(glb_bytes)

    manifest_dict = make_valid_manifest_dict(
        asset_path="heart.glb",
        sha256=compute_streaming_sha256(glb_path),
        file_size_bytes=glb_path.stat().st_size,
    )
    result = validate_asset_files(
        manifest_data=manifest_dict,
        base_dir=tmp_path,
        strict=True,
        check_glb=True,
    )
    assert result.valid
    assert len(result.errors) == 0


@pytest.mark.unit
def test_manifest_schema_mandatory_highlight_target_boolean() -> None:
    """Verifies that required scene targets marked with highlight_target: false are rejected."""
    manifest_dict = make_valid_manifest_dict()
    # Mark LAD as highlight_target: false
    for snode in manifest_dict["assets"][0]["semantic_nodes"]:
        if snode["node_id"] == "LAD":
            snode["highlight_target"] = False

    errors = validate_manifest_schema(manifest_dict)
    assert any("missing mandatory highlight targets ['LAD']" in err for err in errors)


@pytest.mark.unit
def test_manifest_schema_path_traversal_rejected() -> None:
    """Verifies that relative export paths with directory traversal '..' are rejected by schema."""
    manifest_dict = make_valid_manifest_dict()
    manifest_dict["assets"][0]["exports"][0]["path"] = "../../etc/shadow"
    errors = validate_manifest_schema(manifest_dict)
    assert any("must be a relative path without traversal" in err for err in errors)


@pytest.mark.unit
def test_validate_asset_files_path_traversal_rejected(tmp_path: Path) -> None:
    """Verifies that validate_asset_files blocks path traversal attempting to escape base_dir."""
    manifest_dict = make_valid_manifest_dict()
    manifest_dict["assets"][0]["exports"][0]["path"] = "../outside.glb"
    result = validate_asset_files(
        manifest_data=manifest_dict,
        base_dir=tmp_path,
    )
    assert not result.valid
    assert any("Asset export path must be relative without '..'" in err for err in result.errors)


@pytest.mark.unit
def test_blender_forwarder_script() -> None:
    """Verifies that blender/scripts/validate_assets.py forwards correctly to validator main."""
    from blender.scripts.validate_assets import main as forwarder_main

    # --help exits via SystemExit(0)
    with pytest.raises(SystemExit) as exc:
        forwarder_main(["--help"])
    assert exc.value.code == 0


@pytest.mark.unit
def test_export_glb_missing_blend_file_raises() -> None:
    """Verifies that export_cardio_heart_glb raises FileNotFoundError before touching output."""
    with mock.patch.dict("sys.modules", {"bpy": mock.MagicMock()}):
        from blender.scripts.export_glb import export_cardio_heart_glb

        with pytest.raises(FileNotFoundError, match="Source blend file not found"):
            export_cardio_heart_glb(blend_path="completely_non_existent_scene.blend")
