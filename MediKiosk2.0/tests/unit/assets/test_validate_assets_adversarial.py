"""Adversarial stress-testing suite for scripts/validate_assets.py (F-017 / Challenger 1).

Rigorous empirical challenge of asset validation architecture against:
1. Tampered file contents & SHA-256 checksum mismatches (bit-flips, byte alterations, truncations)
2. Missing required semantic nodes in GLB scene graphs (LAD, LCX, RCA, AORTA, LV, RV)
3. Truncated, malformed, or hostile GLB binary headers (magic, version, length, chunks)
4. Malformed, truncated, or invalid manifest schemas (missing keys, budgets, PHI)
5. Strict budget enforcement (file size and triangle limits under normal vs --strict flags)
"""

from __future__ import annotations

import hashlib
import json
import struct
from pathlib import Path
from typing import Any

import pytest
from scripts.validate_assets import (
    GlbBinaryError,
    main,
    parse_glb_binary,
    validate_manifest_file,
    validate_manifest_schema,
)

# ─── Helper Builders for Adversarial Payloads ────────────────────────────────


def make_adversarial_glb(
    nodes: list[str] | None = None,
    meshes: list[str] | None = None,
    magic: bytes = b"glTF",
    version: int = 2,
    declared_length: int | None = None,
    chunk0_type: bytes = b"JSON",
    chunk0_length_override: int | None = None,
    raw_payload: bytes | None = None,
    triangle_count: int | None = None,
) -> bytes:
    """Builds a GLB byte sequence with customizable header and chunk properties."""
    if raw_payload is not None:
        payload_bytes = raw_payload
    else:
        node_objs: list[dict[str, Any]] = [{"name": n} for n in (nodes or [])]
        mesh_objs: list[dict[str, Any]] = [{"name": m} for m in (meshes or [])]
        accessors: list[dict[str, Any]] = []

        if triangle_count is not None:
            # Mode 4 (TRIANGLES) with indices accessor
            accessors.append({"count": triangle_count * 3, "type": "SCALAR", "componentType": 5123})
            mesh_objs.append(
                {
                    "name": "stress_mesh",
                    "primitives": [{"mode": 4, "indices": 0}],
                }
            )

        doc: dict[str, Any] = {
            "asset": {"version": "2.0", "generator": "Adversarial Stress Harness"},
            "nodes": node_objs,
            "meshes": mesh_objs,
        }
        if accessors:
            doc["accessors"] = accessors

        json_bytes = json.dumps(doc).encode("utf-8")
        pad = (4 - (len(json_bytes) % 4)) % 4
        payload_bytes = json_bytes + (b" " * pad)

    c0_len = chunk0_length_override if chunk0_length_override is not None else len(payload_bytes)
    total_len = declared_length if declared_length is not None else (12 + 8 + len(payload_bytes))

    header = struct.pack("<4sII", magic, version, total_len)
    chunk0_hdr = struct.pack("<I4s", c0_len, chunk0_type)
    return header + chunk0_hdr + payload_bytes


def make_baseline_manifest_dict(
    asset_rel_path: str = "blender/exports/cardio_heart_lod1.glb",
    sha256: str = "0" * 64,
    file_size_bytes: int = 334176,
    triangle_count: int = 17892,
    scene_id: str = "cardio.coronary-vessels",
) -> dict[str, Any]:
    """Generates a complete, compliant schema 1.0 manifest for mutation."""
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
                "scene_id": scene_id,
                "modality": "cardiovascular",
                "display_name": "Cardiovascular Coronary Vasculature",
                "description": "Adversarial test asset fixture.",
                "source": {
                    "blend_scene": "blender/scenes/cardio_heart.blend",
                    "build_script": "blender/scripts/build_heart_model.py",
                    "export_script": "blender/scripts/export_glb.py",
                },
                "exports": [
                    {
                        "lod": "lod1",
                        "role": "primary-web-glb",
                        "path": asset_rel_path,
                        "format": "glb",
                        "sha256": sha256,
                        "file_size_bytes": file_size_bytes,
                        "metrics": {
                            "triangle_count": triangle_count,
                            "vertex_count": 9142,
                        },
                    }
                ],
                "semantic_nodes": [
                    {
                        "node_id": "LAD",
                        "target_mesh": "lad_mesh",
                        "clinical_name": "Left Anterior Descending Artery",
                        "highlight_target": True,
                        "color_hex": "#D83232",
                    },
                    {
                        "node_id": "LCX",
                        "target_mesh": "lcx_mesh",
                        "clinical_name": "Left Circumflex Artery",
                        "highlight_target": True,
                        "color_hex": "#D83232",
                    },
                    {
                        "node_id": "RCA",
                        "target_mesh": "rca_mesh",
                        "clinical_name": "Right Coronary Artery",
                        "highlight_target": True,
                        "color_hex": "#D83232",
                    },
                ],
                "fallbacks": {
                    "fallback_2d": "CardiovascularHeartDiagram",
                    "fallback_3d": "AnatomicalHeartViewer",
                    "fallback_summary": "Cardio fallback summary.",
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
                    "clinical_disclaimer": "Screening visual aid only; clinician review required.",
                },
            }
        ],
    }


# ─── 1. Tampered File Hash & Checksum Mismatch Stress Tests ───────────────────


@pytest.mark.unit
def test_adversarial_tampered_real_asset_single_byte(tmp_path: Path) -> None:
    """Stress Test 1.1: Mutates 1 byte in real baseline cardio_heart_lod1.glb."""
    real_asset_source = Path("blender/exports/cardio_heart_lod1.glb")
    assert real_asset_source.is_file(), "Baseline cardio_heart_lod1.glb must exist"

    raw_bytes = bytearray(real_asset_source.read_bytes())
    original_sha = hashlib.sha256(raw_bytes).hexdigest()

    # Invert 1 byte at offset 500 (inside Chunk 0 payload)
    raw_bytes[500] ^= 0xFF
    tampered_sha = hashlib.sha256(raw_bytes).hexdigest()
    assert tampered_sha != original_sha

    # Setup sandbox
    asset_rel = "blender/exports/cardio_heart_lod1.glb"
    export_file = tmp_path / asset_rel
    export_file.parent.mkdir(parents=True, exist_ok=True)
    export_file.write_bytes(raw_bytes)

    # Manifest retains original untampered SHA-256
    manifest = make_baseline_manifest_dict(
        asset_rel_path=asset_rel,
        sha256=original_sha,
        file_size_bytes=len(raw_bytes),
    )
    manifest_file = tmp_path / "manifest.json"
    manifest_file.write_text(json.dumps(manifest), encoding="utf-8")

    # 1. API validation check
    res = validate_manifest_file(manifest_file, assets_dir=tmp_path, check_glb=True, strict=True)
    assert res.valid is False
    assert any("SHA-256 mismatch" in err for err in res.errors)

    # 2. CLI execution check
    exit_code = main(
        ["--manifest", str(manifest_file), "--assets-dir", str(tmp_path), "--check-glb", "--quiet"]
    )
    assert exit_code == 1, f"Expected CLI exit code 1 for tampered asset, got {exit_code}"


@pytest.mark.unit
def test_adversarial_tampered_file_appended_bytes(tmp_path: Path) -> None:
    """Stress Test 1.2: Appends trailing garbage bytes to asset and asserts size & hash failure."""
    asset_rel = "blender/exports/test.glb"
    export_file = tmp_path / asset_rel
    export_file.parent.mkdir(parents=True, exist_ok=True)

    valid_glb = make_adversarial_glb(nodes=["LAD", "LCX", "RCA"])
    export_file.write_bytes(valid_glb + b"\xde\xad\xbe\xef")

    manifest = make_baseline_manifest_dict(
        asset_rel_path=asset_rel,
        sha256=hashlib.sha256(valid_glb).hexdigest(),
        file_size_bytes=len(valid_glb),
    )
    manifest_file = tmp_path / "manifest.json"
    manifest_file.write_text(json.dumps(manifest), encoding="utf-8")

    res = validate_manifest_file(manifest_file, assets_dir=tmp_path, check_glb=True)
    assert res.valid is False
    # Both size mismatch and SHA-256 mismatch should be caught
    assert any("File size mismatch" in err for err in res.errors)
    assert any("SHA-256 mismatch" in err for err in res.errors)

    exit_code = main(["--manifest", str(manifest_file), "--assets-dir", str(tmp_path), "--quiet"])
    assert exit_code == 1


@pytest.mark.unit
def test_adversarial_missing_asset_file_on_disk(tmp_path: Path) -> None:
    """Stress Test 1.3: Asset file missing from disk causes clean exit code 1."""
    manifest = make_baseline_manifest_dict(
        asset_rel_path="blender/exports/ghost_asset.glb",
        sha256="1" * 64,
        file_size_bytes=1234,
    )
    manifest_file = tmp_path / "manifest.json"
    manifest_file.write_text(json.dumps(manifest), encoding="utf-8")

    res = validate_manifest_file(manifest_file, assets_dir=tmp_path)
    assert res.valid is False
    assert any("not found on disk" in err for err in res.errors)

    exit_code = main(["--manifest", str(manifest_file), "--assets-dir", str(tmp_path), "--quiet"])
    assert exit_code == 1


# ─── 2. Missing Required Semantic Nodes Stress Tests ─────────────────────────


@pytest.mark.unit
@pytest.mark.parametrize(
    "missing_node,present_nodes",
    [
        ("LAD", ["LCX", "RCA", "AORTA", "LV", "RV"]),
        ("LCX", ["LAD", "RCA", "AORTA", "LV", "RV"]),
        ("RCA", ["LAD", "LCX", "AORTA", "LV", "RV"]),
    ],
)
def test_adversarial_missing_cardiovascular_semantic_node(
    tmp_path: Path, missing_node: str, present_nodes: list[str]
) -> None:
    """Stress Test 2.1: Omits required coronary highlight targets from GLB scene graph."""
    asset_rel = "blender/exports/cardio_heart.glb"
    export_file = tmp_path / asset_rel
    export_file.parent.mkdir(parents=True, exist_ok=True)

    # GLB contains only the present_nodes
    glb_bytes = make_adversarial_glb(nodes=present_nodes)
    export_file.write_bytes(glb_bytes)

    manifest = make_baseline_manifest_dict(
        asset_rel_path=asset_rel,
        sha256=hashlib.sha256(glb_bytes).hexdigest(),
        file_size_bytes=len(glb_bytes),
    )
    manifest_file = tmp_path / "manifest.json"
    manifest_file.write_text(json.dumps(manifest), encoding="utf-8")

    res = validate_manifest_file(manifest_file, assets_dir=tmp_path, check_glb=True, strict=True)
    assert res.valid is False
    assert any(
        f"Semantic node '{missing_node}'" in err and "not found in GLB" in err for err in res.errors
    )

    exit_code = main(
        ["--manifest", str(manifest_file), "--assets-dir", str(tmp_path), "--check-glb", "--quiet"]
    )
    assert exit_code == 1


@pytest.mark.unit
def test_adversarial_empty_glb_scene_graph(tmp_path: Path) -> None:
    """Stress Test 2.2: GLB with empty scene graph (no nodes, no meshes)."""
    asset_rel = "blender/exports/empty.glb"
    export_file = tmp_path / asset_rel
    export_file.parent.mkdir(parents=True, exist_ok=True)

    glb_bytes = make_adversarial_glb(nodes=[], meshes=[])
    export_file.write_bytes(glb_bytes)

    manifest = make_baseline_manifest_dict(
        asset_rel_path=asset_rel,
        sha256=hashlib.sha256(glb_bytes).hexdigest(),
        file_size_bytes=len(glb_bytes),
    )
    manifest_file = tmp_path / "manifest.json"
    manifest_file.write_text(json.dumps(manifest), encoding="utf-8")

    res = validate_manifest_file(manifest_file, assets_dir=tmp_path, check_glb=True)
    assert res.valid is False
    # All 3 declared coronary nodes should be flagged
    for node in ["LAD", "LCX", "RCA"]:
        assert any(f"Semantic node '{node}'" in err for err in res.errors)

    exit_code = main(
        ["--manifest", str(manifest_file), "--assets-dir", str(tmp_path), "--check-glb", "--quiet"]
    )
    assert exit_code == 1


# ─── 3. Truncated or Malformed GLB Header Stress Tests ────────────────────────


@pytest.mark.unit
@pytest.mark.parametrize(
    "corrupt_magic",
    [b"glT\x00", b"GLTF", b"RIFF", b"\x00\x00\x00\x00", b"WAVE", b"PK\x03\x04"],
)
def test_adversarial_invalid_glb_magic(tmp_path: Path, corrupt_magic: bytes) -> None:
    """Stress Test 3.1: Rejects non-glTF magic bytes without crashing."""
    corrupt_glb = make_adversarial_glb(nodes=["LAD"], magic=corrupt_magic)
    target = tmp_path / "bad_magic.glb"
    target.write_bytes(corrupt_glb)

    with pytest.raises(GlbBinaryError, match="Invalid GLB magic header"):
        parse_glb_binary(target)


@pytest.mark.unit
@pytest.mark.parametrize("corrupt_version", [0, 1, 3, 999])
def test_adversarial_unsupported_glb_version(tmp_path: Path, corrupt_version: int) -> None:
    """Stress Test 3.2: Rejects GLB versions other than 2.0."""
    corrupt_glb = make_adversarial_glb(nodes=["LAD"], version=corrupt_version)
    target = tmp_path / "bad_ver.glb"
    target.write_bytes(corrupt_glb)

    with pytest.raises(GlbBinaryError, match="Unsupported GLB version"):
        parse_glb_binary(target)


@pytest.mark.unit
@pytest.mark.parametrize("truncation_size", [0, 1, 4, 11, 12, 16, 19])
def test_adversarial_severely_truncated_glb_files(tmp_path: Path, truncation_size: int) -> None:
    """Stress Test 3.3: Rejects severely truncated byte streams below 20 bytes."""
    full_glb = make_adversarial_glb(nodes=["LAD", "LCX", "RCA"])
    truncated = full_glb[:truncation_size]

    target = tmp_path / f"truncated_{truncation_size}.glb"
    target.write_bytes(truncated)

    with pytest.raises(GlbBinaryError, match=r"(too small|Truncated)"):
        parse_glb_binary(target)


@pytest.mark.unit
def test_adversarial_corrupt_declared_length_larger_than_file(tmp_path: Path) -> None:
    """Stress Test 3.4: Declared header length exceeds actual on-disk file size."""
    corrupt_glb = make_adversarial_glb(nodes=["LAD"], declared_length=100000)
    target = tmp_path / "bad_len.glb"
    target.write_bytes(corrupt_glb)

    with pytest.raises(GlbBinaryError, match="Corrupt GLB file length"):
        parse_glb_binary(target)


@pytest.mark.unit
def test_adversarial_corrupt_chunk0_type(tmp_path: Path) -> None:
    """Stress Test 3.5: Chunk 0 is not JSON (e.g. BIN\\x00)."""
    corrupt_glb = make_adversarial_glb(nodes=["LAD"], chunk0_type=b"BIN\x00")
    target = tmp_path / "bad_chunk_type.glb"
    target.write_bytes(corrupt_glb)

    with pytest.raises(GlbBinaryError, match="Invalid Chunk 0 type"):
        parse_glb_binary(target)


@pytest.mark.unit
def test_adversarial_chunk0_length_exceeds_file_bounds(tmp_path: Path) -> None:
    """Stress Test 3.6: Chunk 0 declared length overflows total file size."""
    corrupt_glb = make_adversarial_glb(nodes=["LAD"], chunk0_length_override=999999)
    target = tmp_path / "overflow_chunk.glb"
    target.write_bytes(corrupt_glb)

    with pytest.raises(GlbBinaryError, match="exceeds file size"):
        parse_glb_binary(target)


@pytest.mark.unit
def test_adversarial_chunk0_non_utf8_binary_payload(tmp_path: Path) -> None:
    """Stress Test 3.7: Chunk 0 payload contains invalid UTF-8 byte sequences."""
    corrupt_glb = make_adversarial_glb(raw_payload=b"\x80\x81\xff\xfe\x00\x01\x02\x03")
    target = tmp_path / "non_utf8.glb"
    target.write_bytes(corrupt_glb)

    with pytest.raises(GlbBinaryError, match="not valid UTF-8"):
        parse_glb_binary(target)


@pytest.mark.unit
def test_adversarial_chunk0_malformed_json_syntax(tmp_path: Path) -> None:
    """Stress Test 3.8: Chunk 0 payload is malformed JSON syntax."""
    corrupt_glb = make_adversarial_glb(raw_payload=b'{"nodes": [unclosed syntax...   ')
    target = tmp_path / "bad_json.glb"
    target.write_bytes(corrupt_glb)

    with pytest.raises(GlbBinaryError, match="malformed JSON"):
        parse_glb_binary(target)


@pytest.mark.unit
def test_adversarial_chunk0_root_is_not_object(tmp_path: Path) -> None:
    """Stress Test 3.9: Chunk 0 JSON root is a list or scalar, not a JSON object."""
    corrupt_glb = make_adversarial_glb(raw_payload=b'["nodes", "meshes"]             ')
    target = tmp_path / "not_dict.glb"
    target.write_bytes(corrupt_glb)

    with pytest.raises(GlbBinaryError, match="root is not a dictionary"):
        parse_glb_binary(target)


# ─── 4. Malformed Manifest Schemas Stress Tests ───────────────────────────────


@pytest.mark.unit
@pytest.mark.parametrize(
    "field_to_delete",
    [
        "manifest_schema_version",
        "feature_id",
        "pipeline_version",
        "budgets",
        "assets",
    ],
)
def test_adversarial_manifest_schema_omits_top_level_field(field_to_delete: str) -> None:
    """Stress Test 4.1: Top-level required fields omitted from manifest schema."""
    manifest = make_baseline_manifest_dict()
    del manifest[field_to_delete]

    errors = validate_manifest_schema(manifest)
    assert len(errors) > 0, f"Expected validation errors when omitting {field_to_delete}"
    assert any(field_to_delete in err for err in errors)


@pytest.mark.unit
@pytest.mark.parametrize(
    "invalid_budgets",
    [
        {"max_file_size_bytes": 0, "max_triangle_count": 50000, "max_texture_dimension": 1024},
        {"max_file_size_bytes": -500, "max_triangle_count": 50000, "max_texture_dimension": 1024},
        {
            "max_file_size_bytes": "five-mb",
            "max_triangle_count": 50000,
            "max_texture_dimension": 1024,
        },
        {"max_triangle_count": -1},
        "not-a-dict",
    ],
)
def test_adversarial_manifest_schema_invalid_budgets(invalid_budgets: Any) -> None:
    """Stress Test 4.2: Malformed or non-positive budget definitions."""
    manifest = make_baseline_manifest_dict()
    manifest["budgets"] = invalid_budgets

    errors = validate_manifest_schema(manifest)
    assert len(errors) > 0
    assert any("budget" in err.lower() for err in errors)


@pytest.mark.unit
def test_adversarial_manifest_schema_phi_and_synthetic_violation() -> None:
    """Stress Test 4.3: Manifest declaring non-synthetic or PHI contaminated assets."""
    manifest = make_baseline_manifest_dict()
    manifest["assets"][0]["provenance_and_licensing"]["synthetic_only"] = False
    manifest["assets"][0]["provenance_and_licensing"]["zero_phi"] = False

    errors = validate_manifest_schema(manifest)
    assert any("synthetic_only" in err for err in errors)
    assert any("zero_phi" in err for err in errors)


@pytest.mark.unit
def test_adversarial_manifest_schema_clinical_signoff_unapproved() -> None:
    """Stress Test 4.4: Clinical or QA signoff status is not 'approved'."""
    manifest = make_baseline_manifest_dict()
    manifest["assets"][0]["provenance_and_licensing"]["clinical_signoff"]["status"] = "pending"
    manifest["assets"][0]["provenance_and_licensing"]["qa_signoff"]["status"] = "rejected"

    errors = validate_manifest_schema(manifest)
    assert any("clinical_signoff" in err and "approved" in err for err in errors)
    assert any("qa_signoff" in err and "approved" in err for err in errors)


@pytest.mark.unit
def test_adversarial_manifest_omits_mandatory_highlight_targets_for_scene() -> None:
    """Stress Test 4.5: Manifest asset claims scene but omits LAD or RCA highlight targets."""
    manifest = make_baseline_manifest_dict(scene_id="cardio.coronary-vessels")
    # Remove RCA and LAD
    manifest["assets"][0]["semantic_nodes"] = [
        s for s in manifest["assets"][0]["semantic_nodes"] if s["node_id"] == "LCX"
    ]

    errors = validate_manifest_schema(manifest)
    assert any("missing mandatory highlight targets" in err and "LAD" in err for err in errors)
    assert any("missing mandatory highlight targets" in err and "RCA" in err for err in errors)


@pytest.mark.unit
def test_adversarial_manifest_file_does_not_exist(tmp_path: Path) -> None:
    """Stress Test 4.6: Manifest file does not exist -> CLI returns exit code 2."""
    missing_manifest = tmp_path / "non_existent_manifest.json"
    exit_code = main(["--manifest", str(missing_manifest), "--quiet"])
    assert exit_code == 2, f"Expected CLI exit code 2 for missing manifest, got {exit_code}"


@pytest.mark.unit
def test_adversarial_manifest_file_syntax_error(tmp_path: Path) -> None:
    """Stress Test 4.7: Manifest file contains broken JSON -> CLI returns exit code 1."""
    broken_manifest = tmp_path / "broken_syntax.json"
    broken_manifest.write_text("{ unclosed json: true, ", encoding="utf-8")

    exit_code = main(["--manifest", str(broken_manifest), "--quiet"])
    assert exit_code == 1, f"Expected CLI exit code 1 for malformed manifest JSON, got {exit_code}"


# ─── 5. Strict Budget Enforcement Stress Tests ───────────────────────────────


@pytest.mark.unit
def test_adversarial_budget_exceedance_file_size_strict(tmp_path: Path) -> None:
    """Stress Test 5.1: File size 6 MB (6,291,456 B) exceeds 5 MB (5,242,880 B) budget.

    Verifies:
    - Default mode: warning produced, exit code 0.
    - Strict mode (--strict): warning converted to fatal error, exit code 1.
    """
    asset_rel = "blender/exports/large.glb"
    export_file = tmp_path / asset_rel
    export_file.parent.mkdir(parents=True, exist_ok=True)

    glb_bytes = make_adversarial_glb(nodes=["LAD", "LCX", "RCA"])
    export_file.write_bytes(glb_bytes)

    # Set budget to 5 MB, but declared size to 6 MB
    budget_5mb = 5242880
    declared_6mb = 6291456

    manifest = make_baseline_manifest_dict(
        asset_rel_path=asset_rel,
        sha256=hashlib.sha256(glb_bytes).hexdigest(),
        file_size_bytes=len(glb_bytes),
    )
    manifest["budgets"]["max_file_size_bytes"] = budget_5mb
    manifest["assets"][0]["exports"][0]["file_size_bytes"] = declared_6mb
    # Note: to test budget check alone without triggering file size mismatch,
    # let's write 6 MB of padded GLB bytes
    padding_needed = declared_6mb - len(glb_bytes)
    assert padding_needed > 0
    export_file.write_bytes(glb_bytes + (b" " * padding_needed))
    manifest["assets"][0]["exports"][0]["sha256"] = hashlib.sha256(
        export_file.read_bytes()
    ).hexdigest()

    manifest_file = tmp_path / "manifest.json"
    manifest_file.write_text(json.dumps(manifest), encoding="utf-8")

    # 1. Non-strict mode: warns but passes
    code_lenient = main(
        ["--manifest", str(manifest_file), "--assets-dir", str(tmp_path), "--quiet"]
    )
    assert code_lenient == 0

    # 2. Strict mode: fails with exit code 1
    code_strict = main(
        ["--manifest", str(manifest_file), "--assets-dir", str(tmp_path), "--strict", "--quiet"]
    )
    assert code_strict == 1


@pytest.mark.unit
def test_adversarial_budget_exceedance_triangles_strict(tmp_path: Path) -> None:
    """Stress Test 5.2: Triangles 60,000 exceeds 50,000 budget.

    Verifies:
    - Default mode: warning produced, exit code 0.
    - Strict mode (--strict): warning converted to fatal error, exit code 1.
    """
    asset_rel = "blender/exports/dense.glb"
    export_file = tmp_path / asset_rel
    export_file.parent.mkdir(parents=True, exist_ok=True)

    glb_bytes = make_adversarial_glb(nodes=["LAD", "LCX", "RCA"])
    export_file.write_bytes(glb_bytes)

    budget_triangles = 50000
    declared_triangles = 60000

    manifest = make_baseline_manifest_dict(
        asset_rel_path=asset_rel,
        sha256=hashlib.sha256(glb_bytes).hexdigest(),
        file_size_bytes=len(glb_bytes),
        triangle_count=declared_triangles,
    )
    manifest["budgets"]["max_triangle_count"] = budget_triangles

    manifest_file = tmp_path / "manifest.json"
    manifest_file.write_text(json.dumps(manifest), encoding="utf-8")

    # 1. Non-strict mode: warns but passes
    code_lenient = main(
        ["--manifest", str(manifest_file), "--assets-dir", str(tmp_path), "--quiet"]
    )
    assert code_lenient == 0

    # 2. Strict mode: fails with exit code 1
    code_strict = main(
        ["--manifest", str(manifest_file), "--assets-dir", str(tmp_path), "--strict", "--quiet"]
    )
    assert code_strict == 1


@pytest.mark.unit
def test_adversarial_budget_exceedance_glb_accessor_triangles_strict(tmp_path: Path) -> None:
    """Stress Test 5.3: Actual GLB accessors contain 60,000 triangles exceeding 50,000 budget."""
    asset_rel = "blender/exports/accessor_dense.glb"
    export_file = tmp_path / asset_rel
    export_file.parent.mkdir(parents=True, exist_ok=True)

    # GLB with 60,000 triangles in accessor
    glb_bytes = make_adversarial_glb(nodes=["LAD", "LCX", "RCA"], triangle_count=60000)
    export_file.write_bytes(glb_bytes)

    manifest = make_baseline_manifest_dict(
        asset_rel_path=asset_rel,
        sha256=hashlib.sha256(glb_bytes).hexdigest(),
        file_size_bytes=len(glb_bytes),
        triangle_count=60000,
    )
    manifest["budgets"]["max_triangle_count"] = 50000
    manifest_file = tmp_path / "manifest.json"
    manifest_file.write_text(json.dumps(manifest), encoding="utf-8")

    # Strict with --check-glb: fails with exit code 1
    code_strict = main(
        [
            "--manifest",
            str(manifest_file),
            "--assets-dir",
            str(tmp_path),
            "--check-glb",
            "--strict",
            "--quiet",
        ]
    )
    assert code_strict == 1
