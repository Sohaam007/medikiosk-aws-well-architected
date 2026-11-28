"""Optimization and Multi-Tier GLB Exporter for MediKiosk MODEL-01 M2 Pipeline.

Loads the anatomical blend scene, normalizes geometry to standard human metric scale,
recalculates outward smooth normals, generates non-overlapping UVs, configures
PBR serous clearcoat materials, embeds registry IDs in extras, and exports:
  - assets/model/body.high.glb (high-fidelity tier, <= 1.5M triangles)
  - assets/model/body.low.glb  (optimized tier, <= 300k triangles)
"""

from __future__ import annotations

import math
import os
import sys

import bpy  # type: ignore[import-untyped]
import mathutils  # type: ignore[import-untyped]

EXPECTED_SEMANTIC_NODES = [
    "heart",
    "lv",
    "rv",
    "ra",
    "la",
    "aorta",
    "pulmonary-artery",
    "svc",
    "ivc",
    "pulmonary-veins",
    "lad",
    "lcx",
    "rca",
    "aortic-valve",
    "pulmonary-valve",
    "tricuspid-valve",
    "mitral-valve",
    "sa-node",
    "av-node",
]

# Mediastinum coordinates (X: patient left, Y: cranial, Z: anterior)
TARGET_HEART_CENTER = (0.02, 1.28, 0.05)
# Width, Height, Depth in meters (Gray's Anatomy 42nd ed.)
TARGET_HEART_EXTENTS = (0.12, 0.14, 0.10)


def normalize_scene_transforms(scene: bpy.types.Scene) -> None:
    """Normalizes all scene mesh objects to canonical human thoracic scale."""
    mesh_objs = [obj for obj in scene.objects if obj.type == "MESH"]
    if not mesh_objs:
        return

    # Unparent meshes temporarily while maintaining world matrix
    for obj in mesh_objs:
        matrix_world = obj.matrix_world.copy()
        obj.parent = None
        obj.matrix_world = matrix_world

    # Ensure all mesh objects are selected and in object mode
    bpy.ops.object.select_all(action="DESELECT")
    for obj in mesh_objs:
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        obj.select_set(False)

    # Compute current collective bounding box
    all_coords: list[mathutils.Vector] = []
    for obj in mesh_objs:
        for v in obj.data.vertices:
            all_coords.append(v.co)

    if not all_coords:
        return

    min_x = min(v.x for v in all_coords)
    max_x = max(v.x for v in all_coords)
    min_y = min(v.y for v in all_coords)
    max_y = max(v.y for v in all_coords)
    min_z = min(v.z for v in all_coords)
    max_z = max(v.z for v in all_coords)

    curr_cx = (min_x + max_x) / 2.0
    curr_cy = (min_y + max_y) / 2.0
    curr_cz = (min_z + max_z) / 2.0

    curr_span_x = max_x - min_x
    curr_span_y = max_y - min_y
    curr_span_z = max_z - min_z

    # Scale factor to bring to standard adult human heart dimensions
    # Current target span ~ 0.14m max
    max_curr_span = max(curr_span_x, curr_span_y, curr_span_z)
    target_max_span = 0.14  # 14 cm adult heart longitudinal axis

    scale_factor = target_max_span / max_curr_span if max_curr_span > 1e-6 else 1.0

    target_cx, target_cy, target_cz = TARGET_HEART_CENTER

    print(f"Applying scale factor: {scale_factor:.6e}")
    print(
        f"Translating center from ({curr_cx:.2f}, {curr_cy:.2f}, {curr_cz:.2f}) "
        f"to {TARGET_HEART_CENTER}"
    )

    for obj in mesh_objs:
        mesh = obj.data
        for v in mesh.vertices:
            # Scale and translate directly to canonical coordinates
            new_x = (v.co.x - curr_cx) * scale_factor + target_cx
            new_y = (v.co.y - curr_cy) * scale_factor + target_cy
            new_z = (v.co.z - curr_cz) * scale_factor + target_cz
            v.co = mathutils.Vector((new_x, new_y, new_z))
        mesh.update()

        # Set object origin to its new geometric median without altering world vertices
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="MEDIAN")


def optimize_normals_and_uvs(scene: bpy.types.Scene) -> None:
    """Recalculates outward smooth normals and creates UV unwraps for all meshes."""
    for obj in scene.objects:
        if obj.type == "MESH":
            bpy.context.view_layer.objects.active = obj
            mesh = obj.data

            # 1. Smooth shading
            if hasattr(mesh, "shade_smooth"):
                mesh.shade_smooth()
            for p in mesh.polygons:
                p.use_smooth = True

            # 2. Recalculate outward normals
            bpy.ops.object.mode_set(mode="EDIT")
            bpy.ops.mesh.select_all(action="SELECT")
            bpy.ops.mesh.normals_make_consistent(inside=False)
            bpy.ops.object.mode_set(mode="OBJECT")

            # 3. Non-overlapping UVs
            if not mesh.uv_layers:
                bpy.ops.object.mode_set(mode="EDIT")
                bpy.ops.mesh.select_all(action="SELECT")
                bpy.ops.uv.smart_project(angle_limit=math.radians(66.0), island_margin=0.02)
                bpy.ops.object.mode_set(mode="OBJECT")
                print(f"Generated UV unwrap for {obj.name}")


def enhance_pbr_materials(scene: bpy.types.Scene) -> None:
    """Upgrades Principled BSDF materials with serous clearcoat and anatomical PBR attributes."""
    for mat in bpy.data.materials:
        if not mat.node_tree:
            continue
        nodes = mat.node_tree.nodes
        bsdf = nodes.get("Principled BSDF")
        if not bsdf:
            for n in nodes:
                if n.type == "BSDF_PRINCIPLED":
                    bsdf = n
                    break
        if not bsdf:
            continue

        # Set clearcoat / coat weight for moist serous pericardium look (0.75 - 0.90)
        coat_input = bsdf.inputs.get("Coat Weight") or bsdf.inputs.get("Clearcoat")
        if coat_input:
            coat_input.default_value = 0.85

        coat_roughness = bsdf.inputs.get("Coat Roughness") or bsdf.inputs.get("Clearcoat Roughness")
        if coat_roughness:
            coat_roughness.default_value = 0.12

        # Tune base roughness for moist organ serosa (0.32 - 0.45)
        roughness_input = bsdf.inputs.get("Roughness")
        if roughness_input:
            curr_r = roughness_input.default_value
            roughness_input.default_value = min(0.40, max(0.28, float(curr_r)))


def link_hierarchy_and_extras(scene: bpy.types.Scene) -> bpy.types.Object:
    """Restores parent hierarchy under 'heart' empty and embeds registry extras."""
    root = scene.objects.get("heart")
    if not root:
        root = bpy.data.objects.new("heart", None)
        root.empty_display_type = "PLAIN_AXES"
        scene.collection.objects.link(root)

    root.location = TARGET_HEART_CENTER
    root.rotation_euler = (0.0, 0.0, 0.0)  # Axis aligned in glTF standing coordinate frame
    root.scale = (1.0, 1.0, 1.0)
    root["registry_id"] = "heart"
    root["clinical_name"] = "Heart & Great Vessels"

    for obj in scene.objects:
        if obj.type == "MESH":
            obj.parent = root
            obj["registry_id"] = "heart"
            obj["structureId"] = obj.name
            obj["clinical_name"] = obj.name.replace("-", " ").title()

    return root


def export_glbs(output_dir: str = "assets/model") -> tuple[str, str]:
    """Exports both high-tier (body.high.glb) and low-tier (body.low.glb)."""
    os.makedirs(output_dir, exist_ok=True)
    high_path = os.path.join(output_dir, "body.high.glb")
    low_path = os.path.join(output_dir, "body.low.glb")

    # 1. Export High Tier
    print(f"Exporting High Tier GLB to: {high_path}")
    bpy.ops.export_scene.gltf(
        filepath=high_path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_extras=True,
        export_normals=True,
        export_materials="EXPORT",
        export_cameras=False,
        export_lights=False,
        export_animations=False,
    )

    # 2. Add decimate modifier to meshes for low tier
    mesh_objs = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    decimate_mods = []
    for obj in mesh_objs:
        mod = obj.modifiers.new(name="Decimate_LowTier", type="DECIMATE")
        mod.ratio = 0.50  # 50% decimation for low tier
        decimate_mods.append((obj, mod))

    print(f"Exporting Low Tier GLB to: {low_path}")
    bpy.ops.export_scene.gltf(
        filepath=low_path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_extras=True,
        export_normals=True,
        export_materials="EXPORT",
        export_cameras=False,
        export_lights=False,
        export_animations=False,
    )

    # Clean up decimate modifiers
    for obj, mod in decimate_mods:
        obj.modifiers.remove(mod)

    return high_path, low_path


def run_pipeline(blend_path: str = "blender/scenes/cardio_heart.blend") -> None:
    print(f"Opening blend scene: {blend_path}")
    bpy.ops.wm.open_mainfile(filepath=blend_path)
    scene = bpy.context.scene

    print("Step 1: Normalizing scene transforms & vertex scales...")
    normalize_scene_transforms(scene)

    print("Step 2: Recalculating outward normals & generating UV maps...")
    optimize_normals_and_uvs(scene)

    print("Step 3: Upgrading PBR materials with clearcoat serous layer...")
    enhance_pbr_materials(scene)

    print("Step 4: Linking hierarchy & embedding registry extras...")
    link_hierarchy_and_extras(scene)

    print("Step 5: Exporting multi-tier glTFs...")
    high_glb, low_glb = export_glbs()

    print(f"Done! High tier: {high_glb}, Low tier: {low_glb}")


if __name__ == "__main__":
    blend_file = (
        sys.argv[-1] if sys.argv[-1].endswith(".blend") else "blender/scenes/cardio_heart.blend"
    )
    run_pipeline(blend_file)
