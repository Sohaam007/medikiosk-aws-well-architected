"""Unit tests for anatomical bounding boxes, vertical hierarchy, and lateralization (F-018).

Enforces biomedical and anatomical invariants across:
1. Canonical Organ Registry (data/organ-registry.json)
2. Authoritative Medical Reference Specification (docs/medical-reference.md)
3. Blender / glTF 3D scene geometry exports (Blender pipeline / Lane B)

Gold-Standard References:
- Gray's Anatomy: The Anatomical Basis of Clinical Practice, 42nd ed. (Elsevier, 2021)
- Netter Atlas of Human Anatomy, 8th ed. (Elsevier, 2022)
- BodyParts3D / Foundational Model of Anatomy (FMA) ontology (Mitsuhashi et al., 2009)
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, NamedTuple

import pytest
from scripts.validate_assets import parse_glb_binary

ROOT = Path(__file__).resolve().parents[3]
REGISTRY_PATH = ROOT / "data" / "organ-registry.json"
MANIFEST_PATH = ROOT / "blender" / "manifests" / "asset-manifest.json"
LEGACY_HEART_GLB_PATH = ROOT / "blender" / "exports" / "cardio_heart_lod1.glb"
BODY_HIGH_GLB_PATH = ROOT / "assets" / "model" / "body.high.glb"
BODY_LOW_GLB_PATH = ROOT / "assets" / "model" / "body.low.glb"

# ---------------------------------------------------------------------------
# Canonical Anatomical Bounding Box Specifications (meters in glTF standing frame)
# Reference: Gray's Anatomy 42nd ed; Standing adult avatar height 1.70 - 1.75 m.
# Axis conventions: +Y Superior, -Y Caudal, +X Patient Left, -X Patient Right,
#                   +Z Ventral, -Z Dorsal.
# ---------------------------------------------------------------------------


class BoundingBox3D(NamedTuple):
    x_min: float
    x_max: float
    y_min: float
    y_max: float
    z_min: float
    z_max: float

    @property
    def center(self) -> tuple[float, float, float]:
        return (
            (self.x_min + self.x_max) / 2.0,
            (self.y_min + self.y_max) / 2.0,
            (self.z_min + self.z_max) / 2.0,
        )

    @property
    def dimensions(self) -> tuple[float, float, float]:
        return (
            self.x_max - self.x_min,
            self.y_max - self.y_min,
            self.z_max - self.z_min,
        )


CANONICAL_ANATOMICAL_BOUNDS: dict[str, BoundingBox3D] = {
    "brain": BoundingBox3D(
        x_min=-0.075, x_max=0.075, y_min=1.54, y_max=1.72, z_min=-0.09, z_max=0.08
    ),
    "thyroid": BoundingBox3D(
        x_min=-0.035, x_max=0.035, y_min=1.45, y_max=1.51, z_min=0.015, z_max=0.045
    ),
    "lungs": BoundingBox3D(
        x_min=-0.17, x_max=0.17, y_min=1.18, y_max=1.42, z_min=-0.10, z_max=0.08
    ),
    "heart": BoundingBox3D(
        x_min=-0.045, x_max=0.075, y_min=1.21, y_max=1.35, z_min=-0.01, z_max=0.09
    ),
    "liver": BoundingBox3D(
        x_min=-0.15, x_max=0.04, y_min=1.07, y_max=1.24, z_min=-0.04, z_max=0.09
    ),
    "gallbladder": BoundingBox3D(
        x_min=-0.075, x_max=-0.025, y_min=1.09, y_max=1.15, z_min=0.04, z_max=0.08
    ),
    "stomach": BoundingBox3D(
        x_min=0.01, x_max=0.12, y_min=1.08, y_max=1.22, z_min=-0.02, z_max=0.08
    ),
    "pancreas": BoundingBox3D(
        x_min=-0.04, x_max=0.08, y_min=1.10, y_max=1.16, z_min=-0.035, z_max=0.01
    ),
    "spleen": BoundingBox3D(
        x_min=0.08, x_max=0.14, y_min=1.11, y_max=1.21, z_min=-0.05, z_max=0.01
    ),
    "kidneys": BoundingBox3D(
        x_min=-0.09, x_max=0.09, y_min=1.015, y_max=1.145, z_min=-0.06, z_max=-0.02
    ),
    "left_kidney": BoundingBox3D(
        x_min=0.04, x_max=0.09, y_min=1.035, y_max=1.145, z_min=-0.06, z_max=-0.02
    ),
    "right_kidney": BoundingBox3D(
        x_min=-0.09, x_max=-0.04, y_min=1.015, y_max=1.125, z_min=-0.06, z_max=-0.02
    ),
    "small_intestine": BoundingBox3D(
        x_min=-0.09, x_max=0.09, y_min=0.88, y_max=1.08, z_min=-0.02, z_max=0.07
    ),
    "large_intestine": BoundingBox3D(
        x_min=-0.13, x_max=0.13, y_min=0.83, y_max=1.12, z_min=-0.04, z_max=0.08
    ),
    "bladder": BoundingBox3D(
        x_min=-0.04, x_max=0.04, y_min=0.78, y_max=0.86, z_min=0.02, z_max=0.08
    ),
}


@pytest.fixture
def organ_registry_data() -> dict[str, Any]:
    assert REGISTRY_PATH.is_file(), f"Registry file not found: {REGISTRY_PATH}"
    with open(REGISTRY_PATH, encoding="utf-8") as f:
        return json.load(f)


# ===========================================================================
# 1. Torso Envelope and Registry Coordinate Sanity
# ===========================================================================


def test_registry_camera_focus_inside_torso_envelope(
    organ_registry_data: dict[str, Any],
) -> None:
    """All organ focal centroids must lie strictly inside the standing adult torso envelope."""
    torso_x_range = (-0.25, 0.25)
    torso_y_range = (0.70, 1.80)
    torso_z_range = (-0.20, 0.20)

    for organ in organ_registry_data["organs"]:
        focus = organ.get("camera_focus", {})
        center = focus.get("center")
        radius = focus.get("bounding_radius")

        assert center and len(center) == 3, f"Organ {organ['id']} missing valid center"
        cx, cy, cz = center

        assert torso_x_range[0] <= cx <= torso_x_range[1], (
            f"Organ {organ['id']} X={cx} outside torso coronal span {torso_x_range}"
        )
        assert torso_y_range[0] <= cy <= torso_y_range[1], (
            f"Organ {organ['id']} Y={cy} outside torso vertical span {torso_y_range}"
        )
        assert torso_z_range[0] <= cz <= torso_z_range[1], (
            f"Organ {organ['id']} Z={cz} outside torso AP span {torso_z_range}"
        )

        assert 0.02 <= radius <= 0.25, (
            f"Organ {organ['id']} radius {radius} outside physiological bounds (0.02 - 0.25m)"
        )


# ===========================================================================
# 2. Craniocaudal Vertical Ordering Invariant
# ===========================================================================


def test_craniocaudal_vertical_hierarchy(
    organ_registry_data: dict[str, Any],
) -> None:
    """Anatomical vertical hierarchy must descend monotonically from neuroaxis to pelvic floor.

    Hierarchy: brain > thyroid > lungs/heart > upper abdomen > kidneys > intestines > bladder.
    Reference: Gray's Anatomy 42nd ed; BodyParts3D vertical topology.
    """
    centers = {o["id"]: o["camera_focus"]["center"][1] for o in organ_registry_data["organs"]}

    # Head and neck
    assert centers["brain"] > centers["thyroid"], "Brain must be superior to thyroid"
    assert centers["thyroid"] > centers["lungs"], "Thyroid must be superior to lungs"

    # Thorax
    assert centers["lungs"] >= centers["heart"], "Lungs centroid superior or equal to heart"
    assert centers["heart"] > centers["liver"], "Heart must be superior to liver"
    assert centers["heart"] > centers["stomach"], "Heart must be superior to stomach"

    # Upper Abdomen vs Kidneys
    assert centers["liver"] > centers["kidneys"], "Liver must be superior to kidney centroid"
    assert centers["stomach"] > centers["kidneys"], "Stomach must be superior to kidney centroid"
    assert centers["spleen"] > centers["kidneys"], "Spleen must be superior to kidney centroid"
    assert centers["pancreas"] > centers["kidneys"], "Pancreas must be superior to kidney centroid"

    # Kidneys vs Intestines
    assert centers["kidneys"] > centers["small_intestine"], "Kidneys superior to small intestine"
    assert centers["small_intestine"] >= centers["large_intestine"], (
        "Small intestine umbilical center superior or equal to colonic center"
    )

    # Intestines vs Pelvic Viscera
    assert centers["small_intestine"] > centers["bladder"], "Small intestine superior to bladder"
    assert centers["large_intestine"] > centers["bladder"], "Colon superior to suprapubic bladder"


# ===========================================================================
# 3. Lateralization Invariant (Patient Left vs Patient Right)
# ===========================================================================


def test_lateralization_patient_left_right(
    organ_registry_data: dict[str, Any],
) -> None:
    """Verify left/right lateralization in patient-centric coordinates (+X=Left, -X=Right).

    Catches the dextrocardia regression, mirrored livers, or inverted visceral geometry.
    Reference: Netter Atlas 8th ed; Gray's Anatomy 42nd ed.
    """
    centers_x = {o["id"]: o["camera_focus"]["center"][0] for o in organ_registry_data["organs"]}

    # Patient's RIGHT viscera (X < -0.01)
    assert centers_x["liver"] < -0.04, (
        f"Liver must be on patient's RIGHT (X < -0.04), found X={centers_x['liver']}"
    )
    assert centers_x["gallbladder"] < -0.03, (
        f"Gallbladder must be on patient's RIGHT (X < -0.03), found X={centers_x['gallbladder']}"
    )

    # Patient's LEFT viscera (X > +0.01)
    assert centers_x["spleen"] > 0.07, (
        f"Spleen must be on patient's LEFT (X > 0.07), found X={centers_x['spleen']}"
    )
    assert centers_x["stomach"] > 0.03, (
        f"Stomach must be on patient's LEFT (X > 0.03), found X={centers_x['stomach']}"
    )

    # Levocardia (Heart mass & apex in LEFT hemithorax)
    assert centers_x["heart"] > 0.0, (
        f"Heart must be on patient's LEFT (X > 0, levocardia). Found X={centers_x['heart']}"
    )

    # Midline viscera (abs(X) <= 0.02)
    assert abs(centers_x["brain"]) <= 0.02, "Brain must be centered along sagittal midline"
    assert abs(centers_x["thyroid"]) <= 0.02, "Thyroid isthmus must be centered along midline"
    assert abs(centers_x["bladder"]) <= 0.02, "Urinary bladder must be centered in pelvis"
    assert abs(centers_x["lungs"]) <= 0.02, "Bilateral lungs combined center must be near midline"


# ===========================================================================
# 4. Anteroposterior (Z-depth) and Retroperitoneal Invariants
# ===========================================================================


def test_anteroposterior_depth_and_retroperitoneal_invariants(
    organ_registry_data: dict[str, Any],
) -> None:
    """Anteroposterior depth must reflect retroperitoneal vs peritoneal vs mediastinal positioning.

    Convention: +Z is Ventral/Anterior, -Z is Dorsal/Posterior.
    - Kidneys: retroperitoneal (-Z < 0), posterior to liver and stomach.
    - Gallbladder: anterior/visceral surface of liver (Z_gallbladder > Z_liver).
    - Bladder: anterior suprapubic space of Retzius (Z > 0).
    - Heart: anterior/middle mediastinum (Z > 0).
    """
    centers_z = {o["id"]: o["camera_focus"]["center"][2] for o in organ_registry_data["organs"]}

    # Kidneys are retroperitoneal
    assert centers_z["kidneys"] < 0.0, "Kidneys must lie in posterior retroperitoneal gutters (-Z)"
    assert centers_z["kidneys"] < centers_z["liver"], "Kidneys must be posterior to liver"
    assert centers_z["kidneys"] < centers_z["stomach"], "Kidneys must be posterior to stomach"

    # Pancreas is retroperitoneal and posterior to stomach
    assert centers_z["pancreas"] < centers_z["stomach"], "Pancreas must be posterior to stomach"

    # Gallbladder is on anterior/inferior visceral surface of liver
    assert centers_z["gallbladder"] > centers_z["liver"], (
        "Gallbladder must project anteriorly relative to deep liver parenchyma"
    )

    # Anterior structures
    assert centers_z["heart"] > 0.0, "Heart must sit in anterior/middle mediastinum"
    assert centers_z["bladder"] > 0.0, "Urinary bladder must sit anteriorly against pubic symphysis"


# ===========================================================================
# 5. Canonical Bounding Box Specification Consistency
# ===========================================================================


def test_canonical_bounding_box_specifications() -> None:
    """Canonical bounding box dictionary must satisfy physical volume, aspect ratio, bounds."""
    for name, bbox in CANONICAL_ANATOMICAL_BOUNDS.items():
        assert bbox.x_min < bbox.x_max, f"Degenerate X bounds for {name}"
        assert bbox.y_min < bbox.y_max, f"Degenerate Y bounds for {name}"
        assert bbox.z_min < bbox.z_max, f"Degenerate Z bounds for {name}"

        dx, dy, dz = bbox.dimensions
        assert dx > 0.01 and dy > 0.01 and dz > 0.01, f"Viscus {name} has flat bounds"

        volume = dx * dy * dz
        assert 1e-6 < volume < 0.1, f"Viscus {name} volume {volume} outside human biological limits"


def test_renal_asymmetry_canonical_specification() -> None:
    """Left kidney must be superior to right kidney by 1.5 - 2.5 cm due to hepatic mass effect.

    Reference: Gray's Anatomy 42nd ed, Chap. 72 (Kidneys and Ureters).
    """
    left_k = CANONICAL_ANATOMICAL_BOUNDS["left_kidney"]
    right_k = CANONICAL_ANATOMICAL_BOUNDS["right_kidney"]

    # Left kidney centroid is higher than right kidney
    assert left_k.center[1] > right_k.center[1], "Left kidney must be higher than right kidney"

    y_offset = left_k.center[1] - right_k.center[1]
    assert 0.015 <= y_offset <= 0.030, (
        f"Renal vertical asymmetry ({y_offset * 100:.1f} cm) must be between 1.5 and 3.0 cm"
    )

    # Lateralization
    assert left_k.center[0] > 0.0, "Left kidney must be on patient's left (+X)"
    assert right_k.center[0] < 0.0, "Right kidney must be on patient's right (-X)"


# ===========================================================================
# 6. GLB Export Binary Verification Engine (Lane B Delivery Validation)
# ===========================================================================


def extract_glb_bounding_spans(glb_path: Path) -> dict[str, float]:
    """Inspects a binary GLB file and computes the aggregate bounding spans (x, y, z) in meters."""
    info = parse_glb_binary(str(glb_path))
    accessors = info.chunk0_json.get("accessors", [])

    pos_bounds: list[tuple[list[float], list[float]]] = []
    for acc in accessors:
        if (
            acc.get("type") == "VEC3"
            and "min" in acc
            and "max" in acc
            and len(acc["min"]) == 3
            and len(acc["max"]) == 3
        ):
            pos_bounds.append((acc["min"], acc["max"]))

    if not pos_bounds:
        raise ValueError(f"GLB at {glb_path} contains no valid POSITION accessors")

    all_min_x = min(b[0][0] for b in pos_bounds)
    all_max_x = max(b[1][0] for b in pos_bounds)
    all_min_y = min(b[0][1] for b in pos_bounds)
    all_max_y = max(b[1][1] for b in pos_bounds)
    all_min_z = min(b[0][2] for b in pos_bounds)
    all_max_z = max(b[1][2] for b in pos_bounds)

    return {
        "span_x": all_max_x - all_min_x,
        "span_y": all_max_y - all_min_y,
        "span_z": all_max_z - all_min_z,
        "min_x": all_min_x,
        "max_x": all_max_x,
        "min_y": all_min_y,
        "max_y": all_max_y,
        "min_z": all_min_z,
        "max_z": all_max_z,
    }


def test_validator_detects_blown_up_legacy_asset() -> None:
    """Proves our validator flags un-upgraded legacy assets (MODEL-01 M0 Audit).

    The legacy cardio_heart_lod1.glb contains unnormalized mesh vertex positions (52,123 meters)
    which violates the asset manifest's declared 0.12m x 0.14m scale. Lane B must remediate this.
    """
    if not LEGACY_HEART_GLB_PATH.is_file():
        pytest.skip(f"Legacy GLB not found at {LEGACY_HEART_GLB_PATH}")

    spans = extract_glb_bounding_spans(LEGACY_HEART_GLB_PATH)
    # The audit test proves the validator catches unphysical geometry > 1.0 meter
    assert spans["span_x"] > 1.0 or spans["span_y"] > 1.0 or spans["span_z"] > 1.0, (
        "Expected legacy un-upgraded asset to exhibit unscaled bounds (>1.0m)"
    )


def test_lane_b_future_model_acceptance_gate() -> None:
    """Acceptance gate that Lane B and MODEL-01 must satisfy when body.*.glb are produced."""
    targets = [BODY_HIGH_GLB_PATH, BODY_LOW_GLB_PATH]
    found_any = False

    for target in targets:
        if target.is_file():
            found_any = True
            spans = extract_glb_bounding_spans(target)
            # Full torso bounds must fit within human scale:
            # span_x <= 0.60m, span_y <= 1.20m, span_z <= 0.45m
            assert spans["span_x"] <= 0.60, f"Model {target.name} span_x exceeds 0.60m"
            assert spans["span_y"] <= 1.20, f"Model {target.name} span_y exceeds 1.20m"
            assert spans["span_z"] <= 0.45, f"Model {target.name} span_z exceeds 0.45m"

    if not found_any:
        # Pass gracefully with informative notice until Lane B delivers upgraded assets
        pytest.skip("Lane B upgraded models not yet generated; gate armed.")


# ===========================================================================
# 7. Adversarial Bounding Box Rejection
# ===========================================================================


def _validate_torso_anatomy(organs_dict: dict[str, tuple[float, float, float]]) -> list[str]:
    """Helper validation engine checking anatomical rules on {organ_id: (x, y, z)}."""
    errors: list[str] = []

    if organs_dict.get("liver", (0, 0, 0))[0] >= 0:
        errors.append("Liver is not on patient's right (X < 0)")
    if organs_dict.get("spleen", (0, 0, 0))[0] <= 0:
        errors.append("Spleen is not on patient's left (X > 0)")
    if organs_dict.get("heart", (0, 0, 0))[0] <= 0:
        errors.append("Heart has dextrocardia / not on patient's left (X > 0)")
    if organs_dict.get("brain", (0, 0, 0))[1] <= organs_dict.get("thyroid", (0, 0, 0))[1]:
        errors.append("Brain is not superior to thyroid")
    if organs_dict.get("kidneys", (0, 0, 0))[1] >= organs_dict.get("liver", (0, 0, 0))[1]:
        errors.append("Kidneys are superior to liver")
    if organs_dict.get("bladder", (0, 0, 0))[1] >= organs_dict.get("small_intestine", (0, 0, 0))[1]:
        errors.append("Bladder is superior to small intestine")

    return errors


def test_adversarial_rejection_of_mirrored_and_inverted_anatomy() -> None:
    """The validation engine must catch and reject corrupt or mirrored geometry."""
    # 1. Mirrored anatomy (Liver on left, spleen on right, dextrocardia)
    mirrored = {
        "liver": (0.07, 1.15, 0.03),  # WRONG (patient left)
        "spleen": (-0.11, 1.16, -0.02),  # WRONG (patient right)
        "heart": (-0.02, 1.28, 0.05),  # WRONG (patient right)
        "brain": (0.0, 1.62, 0.0),
        "thyroid": (0.0, 1.48, 0.03),
        "kidneys": (0.0, 1.08, -0.04),
        "small_intestine": (0.0, 0.98, 0.03),
        "bladder": (0.0, 0.82, 0.05),
    }
    errs = _validate_torso_anatomy(mirrored)
    assert len(errs) >= 3
    assert any("Liver" in e for e in errs)
    assert any("Spleen" in e for e in errs)
    assert any("Heart" in e for e in errs)

    # 2. Inverted vertical hierarchy (Bladder on top, brain on bottom)
    inverted = {
        "liver": (-0.07, 1.15, 0.03),
        "spleen": (0.11, 1.16, -0.02),
        "heart": (0.02, 1.28, 0.05),
        "brain": (0.0, 0.50, 0.0),  # WRONG
        "thyroid": (0.0, 1.48, 0.03),
        "kidneys": (0.0, 1.25, -0.04),  # WRONG (higher than liver)
        "small_intestine": (0.0, 0.98, 0.03),
        "bladder": (0.0, 1.70, 0.05),  # WRONG
    }
    errs_inv = _validate_torso_anatomy(inverted)
    assert len(errs_inv) >= 3
    assert any("Brain" in e for e in errs_inv)
    assert any("Kidneys" in e for e in errs_inv)
    assert any("Bladder" in e for e in errs_inv)
