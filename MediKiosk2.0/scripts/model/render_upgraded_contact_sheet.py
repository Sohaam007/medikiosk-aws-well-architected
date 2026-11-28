"""Renders 8-angle contact sheet renders of the upgraded body.high.glb using Blender headless.

Outputs:
000 deg (Anterior), 045 deg (Anterior-Left), 090 deg (Left Lateral), 135 deg (Posterior-Left),
180 deg (Posterior), 225 deg (Posterior-Right), 270 deg (Right Lateral), 315 deg (Anterior-Right).
"""

from __future__ import annotations

import math
import os

import bpy  # type: ignore[import-untyped]
import mathutils  # type: ignore[import-untyped]


def render_glb_contact_sheet(
    glb_path: str = "assets/model/body.high.glb",
    output_dir: str = "docs/qa/contact_sheet_upgraded",
    width: int = 800,
    height: int = 800,
) -> list[str]:
    os.makedirs(output_dir, exist_ok=True)

    # 1. Clear scene
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene

    # 2. Import GLB
    print(f"Importing GLB: {glb_path}")
    bpy.ops.import_scene.gltf(filepath=glb_path)

    # 3. Setup render settings
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.film_transparent = True

    try:
        scene.render.engine = "BLENDER_EEVEE"
    except Exception:
        scene.render.engine = "BLENDER_WORKBENCH"

    # 4. Calculate bounding box of all imported meshes
    mesh_objs = [o for o in scene.objects if o.type == "MESH"]
    if not mesh_objs:
        raise ValueError("No mesh objects found in imported GLB")

    all_corners: list[mathutils.Vector] = []
    for obj in mesh_objs:
        all_corners.extend(
            [obj.matrix_world @ mathutils.Vector(corner) for corner in obj.bound_box]
        )

    min_x = min(c.x for c in all_corners)
    max_x = max(c.x for c in all_corners)
    min_y = min(c.y for c in all_corners)
    max_y = max(c.y for c in all_corners)
    min_z = min(c.z for c in all_corners)
    max_z = max(c.z for c in all_corners)

    cx = (min_x + max_x) / 2.0
    cy = (min_y + max_y) / 2.0
    cz = (min_z + max_z) / 2.0
    max_span = max(max_x - min_x, max_y - min_y, max_z - min_z)
    radius = max_span * 2.2

    # 5. Setup Camera & 3-point Studio Sun Lighting
    cam_data = bpy.data.cameras.new(name="AuditCamera")
    cam_data.lens = 55.0
    cam_data.clip_start = 0.005
    cam_data.clip_end = max(radius * 10.0, 50.0)
    cam_obj = bpy.data.objects.new("AuditCamera", cam_data)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    key_light_data = bpy.data.lights.new(name="KeyLight", type="SUN")
    key_light_data.energy = 4.0
    key_light_data.color = (1.0, 0.98, 0.95)
    key_light = bpy.data.objects.new("KeyLight", key_light_data)
    key_light.location = (cx + radius, cy - radius, cz + radius)
    key_light.rotation_euler = (math.radians(45), math.radians(15), math.radians(-30))
    scene.collection.objects.link(key_light)

    fill_light_data = bpy.data.lights.new(name="FillLight", type="SUN")
    fill_light_data.energy = 2.0
    fill_light_data.color = (0.92, 0.95, 1.0)
    fill_light = bpy.data.objects.new("FillLight", fill_light_data)
    fill_light.location = (cx - radius, cy - radius, cz + radius * 0.5)
    fill_light.rotation_euler = (math.radians(60), math.radians(-30), math.radians(60))
    scene.collection.objects.link(fill_light)

    rim_light_data = bpy.data.lights.new(name="RimLight", type="SUN")
    rim_light_data.energy = 2.5
    rim_light_data.color = (1.0, 1.0, 1.0)
    rim_light = bpy.data.objects.new("RimLight", rim_light_data)
    rim_light.location = (cx, cy + radius, cz + radius)
    rim_light.rotation_euler = (math.radians(-45), 0.0, math.radians(180))
    scene.collection.objects.link(rim_light)

    # 6. Render 8 angles
    angle_names = [
        "000_anterior",
        "045_anterior_left",
        "090_left_lateral",
        "135_posterior_left",
        "180_posterior",
        "225_posterior_right",
        "270_right_lateral",
        "315_anterior_right",
    ]

    rendered_files = []
    for idx, name in enumerate(angle_names):
        theta = math.radians(idx * 45)
        cam_x = cx + radius * math.sin(theta)
        cam_y = cy - radius * math.cos(theta)
        cam_z = cz + radius * 0.15

        cam_obj.location = (cam_x, cam_y, cam_z)
        direction = mathutils.Vector((cx - cam_x, cy - cam_y, cz - cam_z)).normalized()
        rot_quat = direction.to_track_quat("-Z", "Y")
        cam_obj.rotation_euler = rot_quat.to_euler()

        out_path = os.path.join(output_dir, f"contact_upgraded_{name}.png")
        scene.render.filepath = out_path
        bpy.ops.render.render(write_still=True)
        rendered_files.append(out_path)
        print(f"Rendered: {out_path}")

    return rendered_files


if __name__ == "__main__":
    glb = os.path.abspath("assets/model/body.high.glb")
    out = os.path.abspath("docs/qa/contact_sheet_upgraded")
    render_glb_contact_sheet(glb_path=glb, output_dir=out)
