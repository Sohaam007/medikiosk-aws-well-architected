"""Renders 8-angle contact sheet renders using Blender headless for MODEL-01 audit.

Outputs angles around the torso:
0 deg (Anterior), 45 deg (Anterior-Left), 90 deg (Left Lateral), 135 deg (Posterior-Left),
180 deg (Posterior), 225 deg (Posterior-Right), 270 deg (Right Lateral), 315 deg (Anterior-Right).
"""

from __future__ import annotations

import math
import os

import bpy  # type: ignore[import-untyped]
import mathutils  # type: ignore[import-untyped]


def setup_lighting_and_camera(
    scene: bpy.types.Scene,
    target_center: tuple[float, float, float] = (0.0, 0.0, 1.2),
    radius: float = 2.8,
) -> tuple[bpy.types.Object, bpy.types.Object]:
    # Clear existing lights and cameras
    for obj in list(scene.objects):
        if obj.type in ("LIGHT", "CAMERA"):
            bpy.data.objects.remove(obj, do_unlink=True)

    # 1. Camera
    cam_data = bpy.data.cameras.new(name="AuditCamera")
    cam_data.lens = 50.0  # 50mm portrait lens
    cam_obj = bpy.data.objects.new("AuditCamera", cam_data)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    # 2. Studio Lighting (Sun lights work uniformly regardless of model scale)
    cx, cy, cz = target_center
    key_light_data = bpy.data.lights.new(name="KeyLight", type="SUN")
    key_light_data.energy = 3.5
    key_light_data.color = (1.0, 0.98, 0.95)
    key_light = bpy.data.objects.new("KeyLight", key_light_data)
    key_light.location = (cx + radius, cy - radius, cz + radius)
    key_light.rotation_euler = (math.radians(45), math.radians(15), math.radians(-30))
    scene.collection.objects.link(key_light)

    fill_light_data = bpy.data.lights.new(name="FillLight", type="SUN")
    fill_light_data.energy = 1.5
    fill_light_data.color = (0.92, 0.95, 1.0)
    fill_light = bpy.data.objects.new("FillLight", fill_light_data)
    fill_light.location = (cx - radius, cy - radius, cz + radius * 0.5)
    fill_light.rotation_euler = (math.radians(60), math.radians(-30), math.radians(60))
    scene.collection.objects.link(fill_light)

    rim_light_data = bpy.data.lights.new(name="RimLight", type="SUN")
    rim_light_data.energy = 2.0
    rim_light_data.color = (1.0, 1.0, 1.0)
    rim_light = bpy.data.objects.new("RimLight", rim_light_data)
    rim_light.location = (cx, cy + radius, cz + radius)
    rim_light.rotation_euler = (math.radians(-45), 0.0, math.radians(180))
    scene.collection.objects.link(rim_light)

    return cam_obj, key_light


def render_8_angles(
    output_dir: str,
    target_center: tuple[float, float, float] = (0.0, 0.0, 1.2),
    radius: float = 2.8,
    width: int = 800,
    height: int = 800,
) -> list[str]:
    os.makedirs(output_dir, exist_ok=True)
    scene = bpy.context.scene
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.film_transparent = True

    # Engine selection: prefer BLENDER_EEVEE, fallback to BLENDER_WORKBENCH
    try:
        scene.render.engine = "BLENDER_EEVEE"
    except Exception:
        scene.render.engine = "BLENDER_WORKBENCH"

    # Compute bounding box of all mesh objects to frame perfectly
    mesh_objs = [o for o in scene.objects if o.type == "MESH"]
    if mesh_objs:
        all_corners = []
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
        radius = max(max_span * 1.6, 2.0)
        target_center = (cx, cy, cz)
    else:
        cx, cy, cz = target_center

    cam_obj, _ = setup_lighting_and_camera(scene, target_center=target_center, radius=radius)
    cam_data = cam_obj.data
    cam_data.clip_end = max(radius * 10.0, 1000000.0)
    cam_data.clip_start = 0.01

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
        # Position camera around target center
        cam_x = cx + radius * math.sin(theta)
        cam_y = cy - radius * math.cos(theta)
        cam_z = cz + radius * 0.1

        cam_obj.location = (cam_x, cam_y, cam_z)

        # Look at target center
        direction = mathutils.Vector((cx - cam_x, cy - cam_y, cz - cam_z)).normalized()
        rot_quat = direction.to_track_quat("-Z", "Y")
        cam_obj.rotation_euler = rot_quat.to_euler()

        out_path = os.path.join(output_dir, f"contact_{name}.png")
        scene.render.filepath = out_path
        bpy.ops.render.render(write_still=True)
        rendered_files.append(out_path)
        print(f"Rendered: {out_path}")

    return rendered_files


if __name__ == "__main__":
    out_dir = os.path.abspath("docs/qa/contact_sheet")
    render_8_angles(output_dir=out_dir)
