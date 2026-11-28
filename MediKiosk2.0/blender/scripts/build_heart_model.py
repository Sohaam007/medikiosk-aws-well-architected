#!/usr/bin/env python3
"""Deterministic Blender procedural model builder for MediKiosk 2.0 (F-017).

Constructs the canonical 3D cardiovascular anatomical heart scene with exact semantic
nodes matching frontend Three.js and CardioVision explainability contracts:
- Chambers: ra, rv, la, lv
- Great vessels: aorta, pulmonary-artery, svc, ivc, pulmonary-veins
- Coronary arteries: lad, lcx, rca
- Valvular annuli: aortic-valve, pulmonary-valve, tricuspid-valve, mitral-valve
- Conduction markers: sa-node, av-node
- Root node: heart

Usage:
    blender --background --python blender/scripts/build_heart_model.py
    blender --background --python blender/scripts/build_heart_model.py -- \\
        --output blender/scenes/cardio_heart.blend
"""

from __future__ import annotations

import math
import os
import sys

# Defensive import guard for non-Blender execution
try:
    import bpy
except ImportError:
    sys.stderr.write(
        "ERROR: This script must be executed within Blender Python environment:\n"
        "  blender --background --python blender/scripts/build_heart_model.py\n"
    )
    sys.exit(1)


# ---------------------------------------------------------------------------
# Vector and Spline Math (Zero External Dependencies)
# ---------------------------------------------------------------------------

Vec3 = tuple[float, float, float]


def v_add(a: Vec3, b: Vec3) -> Vec3:
    return (a[0] + b[0], a[1] + b[1], a[2] + b[2])


def v_sub(a: Vec3, b: Vec3) -> Vec3:
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def v_dot(a: Vec3, b: Vec3) -> float:
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def v_cross(a: Vec3, b: Vec3) -> Vec3:
    return (
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    )


def v_len(a: Vec3) -> float:
    return math.sqrt(v_dot(a, a))


def v_norm(a: Vec3) -> Vec3:
    length = v_len(a)
    return (a[0] / length, a[1] / length, a[2] / length) if length > 1e-8 else (0.0, 1.0, 0.0)


def v_scale(a: Vec3, s: float) -> Vec3:
    return (a[0] * s, a[1] * s, a[2] * s)


def catmull_rom_spline(
    control_points: list[Vec3],
    num_samples_per_seg: int = 6,
) -> list[Vec3]:
    """Uniform Catmull-Rom cubic spline interpolation through 3D control points."""
    if len(control_points) < 2:
        return list(control_points)

    pts = [control_points[0], *control_points, control_points[-1]]
    # Phantom endpoint extrapolation
    p0_ext = v_sub(pts[1], v_sub(pts[2], pts[1]))
    pn_ext = v_add(pts[-2], v_sub(pts[-2], pts[-3]))
    pts[0] = p0_ext
    pts[-1] = pn_ext

    res: list[Vec3] = []
    for seg in range(1, len(pts) - 2):
        p0, p1, p2, p3 = pts[seg - 1], pts[seg], pts[seg + 1], pts[seg + 2]
        for step in range(num_samples_per_seg):
            t = step / float(num_samples_per_seg)
            t2 = t * t
            t3 = t2 * t
            f0 = -0.5 * t3 + t2 - 0.5 * t
            f1 = 1.5 * t3 - 2.5 * t2 + 1.0
            f2 = -1.5 * t3 + 2.0 * t2 + 0.5 * t
            f3 = 0.5 * t3 - 0.5 * t2
            pt = (
                f0 * p0[0] + f1 * p1[0] + f2 * p2[0] + f3 * p3[0],
                f0 * p0[1] + f1 * p1[1] + f2 * p2[1] + f3 * p3[1],
                f0 * p0[2] + f1 * p1[2] + f2 * p2[2] + f3 * p3[2],
            )
            res.append(pt)
    res.append(control_points[-1])
    return res


# ---------------------------------------------------------------------------
# Procedural Geometry Generators
# ---------------------------------------------------------------------------


def create_tube_geometry(
    curve_points: list[Vec3],
    radius: float = 0.1,
    radial_segments: int = 12,
    taper: float = 1.0,
    cap_ends: bool = True,
) -> tuple[list[Vec3], list[tuple[int, ...]]]:
    """Generates continuous quad-tube geometry along a 3D path using parallel transport."""
    if len(curve_points) < 2:
        return [], []

    pts = curve_points
    n_pts = len(pts)
    verts: list[Vec3] = []
    faces: list[tuple[int, ...]] = []

    # 1. Compute unit tangents along curve
    tangents: list[Vec3] = []
    for i in range(n_pts):
        if i == 0:
            t = v_norm(v_sub(pts[1], pts[0]))
        elif i == n_pts - 1:
            t = v_norm(v_sub(pts[-1], pts[-2]))
        else:
            t = v_norm(v_sub(pts[i + 1], pts[i - 1]))
        tangents.append(t)

    # 2. Rotation minimizing frames (parallel transport)
    frames: list[tuple[Vec3, Vec3]] = []
    t0 = tangents[0]
    up = (0.0, 1.0, 0.0) if abs(t0[1]) < 0.9 else (1.0, 0.0, 0.0)
    n0 = v_norm(v_cross(t0, up))
    b0 = v_norm(v_cross(t0, n0))
    frames.append((n0, b0))

    for i in range(1, n_pts):
        prev_t = tangents[i - 1]
        curr_t = tangents[i]
        prev_n, prev_b = frames[-1]
        axis = v_cross(prev_t, curr_t)
        axis_len = v_len(axis)
        if axis_len > 1e-6:
            axis = v_norm(axis)
            dot = max(-1.0, min(1.0, v_dot(prev_t, curr_t)))
            angle = math.acos(dot)
            c = math.cos(angle)
            s = math.sin(angle)
            # Rodrigues rotation formula
            curr_n = v_add(
                v_scale(prev_n, c),
                v_add(
                    v_scale(v_cross(axis, prev_n), s),
                    v_scale(axis, v_dot(axis, prev_n) * (1.0 - c)),
                ),
            )
            curr_n = v_norm(curr_n)
            curr_b = v_norm(v_cross(curr_t, curr_n))
        else:
            curr_n = prev_n
            curr_b = prev_b
        frames.append((curr_n, curr_b))

    # 3. Generate ring vertices
    k = radial_segments
    for i in range(n_pts):
        pt = pts[i]
        n, b = frames[i]
        frac = i / float(n_pts - 1)
        r_i = radius * (1.0 - (1.0 - taper) * frac)
        for j in range(k):
            phi = 2.0 * math.pi * j / float(k)
            c = math.cos(phi)
            s = math.sin(phi)
            v = v_add(pt, v_add(v_scale(n, r_i * c), v_scale(b, r_i * s)))
            verts.append(v)

    # 4. Generate quad sleeve faces
    for i in range(n_pts - 1):
        for j in range(k):
            next_j = (j + 1) % k
            p1 = i * k + j
            p2 = i * k + next_j
            p3 = (i + 1) * k + next_j
            p4 = (i + 1) * k + j
            faces.append((p1, p2, p3, p4))

    # 5. Cap start and end rings
    if cap_ends:
        start_cap = list(range(k))
        end_cap = [(n_pts - 1) * k + (k - 1 - j) for j in range(k)]
        faces.append(tuple(reversed(start_cap)))
        faces.append(tuple(reversed(end_cap)))

    return verts, faces


def create_deformed_sphere_geometry(
    radius: float,
    u_segments: int,
    v_segments: int,
    deform_fn=None,
    offset: Vec3 = (0.0, 0.0, 0.0),
) -> tuple[list[Vec3], list[tuple[int, ...]]]:
    """Generates a UV sphere with optional anatomical deformation."""
    verts: list[Vec3] = []
    faces: list[tuple[int, ...]] = []

    for i in range(v_segments + 1):
        phi = -math.pi / 2.0 + math.pi * i / float(v_segments)
        y = radius * math.sin(phi)
        r_ring = radius * math.cos(phi)
        for j in range(u_segments):
            theta = 2.0 * math.pi * j / float(u_segments)
            x = r_ring * math.cos(theta)
            z = r_ring * math.sin(theta)

            if deform_fn:
                x, y, z = deform_fn(x, y, z)

            verts.append((x + offset[0], y + offset[1], z + offset[2]))

    for i in range(v_segments):
        for j in range(u_segments):
            next_j = (j + 1) % u_segments
            p1 = i * u_segments + j
            p2 = i * u_segments + next_j
            p3 = (i + 1) * u_segments + next_j
            p4 = (i + 1) * u_segments + j
            faces.append((p1, p2, p3, p4))

    return verts, faces


def create_torus_geometry(
    major_radius: float,
    minor_radius: float,
    major_segments: int = 20,
    minor_segments: int = 10,
    offset: Vec3 = (0.0, 0.0, 0.0),
    rotation_axis: Vec3 = (0.0, 0.0, 1.0),
    rotation_angle: float = 0.0,
) -> tuple[list[Vec3], list[tuple[int, ...]]]:
    """Generates a torus ring for cardiac valvular annuli."""
    verts: list[Vec3] = []
    faces: list[tuple[int, ...]] = []

    for i in range(major_segments):
        theta = 2.0 * math.pi * i / float(major_segments)
        cos_t = math.cos(theta)
        sin_t = math.sin(theta)
        for j in range(minor_segments):
            phi = 2.0 * math.pi * j / float(minor_segments)
            cos_p = math.cos(phi)
            sin_p = math.sin(phi)

            x = (major_radius + minor_radius * cos_p) * cos_t
            z = (major_radius + minor_radius * cos_p) * sin_t
            y = minor_radius * sin_p

            if rotation_angle != 0.0:
                ax = v_norm(rotation_axis)
                c = math.cos(rotation_angle)
                s = math.sin(rotation_angle)
                rx = (
                    x * (c + ax[0] * ax[0] * (1 - c))
                    + y * (ax[0] * ax[1] * (1 - c) - ax[2] * s)
                    + z * (ax[0] * ax[2] * (1 - c) + ax[1] * s)
                )
                ry = (
                    x * (ax[1] * ax[0] * (1 - c) + ax[2] * s)
                    + y * (c + ax[1] * ax[1] * (1 - c))
                    + z * (ax[1] * ax[2] * (1 - c) - ax[0] * s)
                )
                rz = (
                    x * (ax[2] * ax[0] * (1 - c) - ax[1] * s)
                    + y * (ax[2] * ax[1] * (1 - c) + ax[0] * s)
                    + z * (c + ax[2] * ax[2] * (1 - c))
                )
                x, y, z = rx, ry, rz

            verts.append((x + offset[0], y + offset[1], z + offset[2]))

    for i in range(major_segments):
        next_i = (i + 1) % major_segments
        for j in range(minor_segments):
            next_j = (j + 1) % minor_segments
            p1 = i * minor_segments + j
            p2 = i * minor_segments + next_j
            p3 = next_i * minor_segments + next_j
            p4 = next_i * minor_segments + j
            faces.append((p1, p2, p3, p4))

    return verts, faces


def combine_mesh_buffers(
    parts: list[tuple[list[Vec3], list[tuple[int, ...]]]],
) -> tuple[list[Vec3], list[tuple[int, ...]]]:
    """Combines multiple vertex/face buffers into a single compound mesh."""
    combined_verts: list[Vec3] = []
    combined_faces: list[tuple[int, ...]] = []
    offset = 0
    for verts, faces in parts:
        combined_verts.extend(verts)
        for face in faces:
            combined_faces.append(tuple(idx + offset for idx in face))
        offset += len(verts)
    return combined_verts, combined_faces


# ---------------------------------------------------------------------------
# Material Helper (Cross-Version Principled BSDF Compatibility)
# ---------------------------------------------------------------------------


def set_principled_input(bsdf: bpy.types.ShaderNode, candidates: list[str], value) -> bool:
    """Sets a Principled BSDF input matching candidate names across Blender 3.x, 4.x, and 5.x."""
    for name in candidates:
        if name in bsdf.inputs:
            bsdf.inputs[name].default_value = value
            return True
    return False


def get_or_create_material(
    name: str,
    base_color_rgba: tuple[float, float, float, float],
    roughness: float = 0.30,
    metallic: float = 0.04,
    clearcoat: float = 0.88,
    clearcoat_roughness: float = 0.14,
    sheen: float = 0.75,
    sheen_tint: tuple[float, float, float, float] = (1.0, 0.7, 0.7, 1.0),
    emission_color: tuple[float, float, float, float] = (0.0, 0.0, 0.0, 1.0),
    emission_strength: float = 0.0,
) -> bpy.types.Material:
    """Creates a PBR material compatible with Blender 4.0+ / 5.x."""
    if name in bpy.data.materials:
        return bpy.data.materials[name]

    mat = bpy.data.materials.new(name)
    if hasattr(mat, "use_nodes"):
        mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bsdf = nodes.get("Principled BSDF")
    if bsdf:
        set_principled_input(bsdf, ["Base Color"], base_color_rgba)
        set_principled_input(bsdf, ["Roughness"], roughness)
        set_principled_input(bsdf, ["Metallic"], metallic)
        set_principled_input(bsdf, ["Coat Weight", "Clearcoat"], clearcoat)
        set_principled_input(bsdf, ["Coat Roughness", "Clearcoat Roughness"], clearcoat_roughness)
        set_principled_input(bsdf, ["Sheen Weight", "Sheen"], sheen)
        set_principled_input(bsdf, ["Sheen Tint"], sheen_tint)
        set_principled_input(bsdf, ["Emission Color", "Emission"], emission_color)
        set_principled_input(bsdf, ["Emission Strength"], emission_strength)

    return mat


def build_mesh_object(
    name: str,
    verts: list[Vec3],
    faces: list[tuple[int, ...]],
    material: bpy.types.Material,
    parent_obj: bpy.types.Object | None = None,
    custom_props: dict[str, str | bool | int | float] | None = None,
) -> bpy.types.Object:
    """Builds a Blender object from raw geometry and attaches materials and metadata."""
    mesh = bpy.data.meshes.new(f"{name}_mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.update(calc_edges=True)

    if hasattr(mesh, "shade_smooth"):
        mesh.shade_smooth()
    elif hasattr(mesh, "polygons"):
        for p in mesh.polygons:
            p.use_smooth = True

    mesh.materials.append(material)

    obj = bpy.data.objects.new(name, mesh)
    if parent_obj:
        obj.parent = parent_obj

    if custom_props:
        for k, v in custom_props.items():
            obj[k] = v

    bpy.context.scene.collection.objects.link(obj)
    return obj


# ---------------------------------------------------------------------------
# Main Procedural Anatomy Scene Assembly
# ---------------------------------------------------------------------------


def build_cardio_heart_scene(
    output_blend_path: str = "blender/scenes/cardio_heart.blend",
) -> dict[str, int]:
    """Assembles the complete cardiovascular anatomy scene and saves to .blend."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "CardioHeartScene"
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0

    # Create Root Object ('heart')
    root = bpy.data.objects.new("heart", None)
    root.empty_display_type = "PLAIN_AXES"
    root.empty_display_size = 0.5
    root["structureId"] = "heart"
    root["clinical_name"] = "Cardiovascular Anatomical Heart"
    root["semantic_id"] = "HEART_ROOT"
    root["highlight_target"] = False
    scene.collection.objects.link(root)

    # Orientation: tilt 42° to anatomical left and anteriorly
    root.rotation_euler = (0.10, 0.24, -0.16)

    # Create Core PBR Materials
    mat_lv = get_or_create_material(
        "mat_myocardium_lv", (0.518, 0.192, 0.180, 1.0), roughness=0.28, clearcoat=0.92
    )
    mat_rv = get_or_create_material(
        "mat_myocardium_rv", (0.478, 0.180, 0.173, 1.0), roughness=0.30, clearcoat=0.88
    )
    mat_ra = get_or_create_material(
        "mat_atrium_ra", (0.227, 0.322, 0.533, 1.0), roughness=0.32, clearcoat=0.82
    )
    mat_la = get_or_create_material(
        "mat_atrium_la", (0.549, 0.196, 0.188, 1.0), roughness=0.31, clearcoat=0.85
    )
    mat_aorta = get_or_create_material(
        "mat_vascular_aorta", (0.639, 0.180, 0.180, 1.0), roughness=0.24, clearcoat=0.94
    )
    mat_pa = get_or_create_material(
        "mat_vascular_pa", (0.239, 0.329, 0.549, 1.0), roughness=0.26, clearcoat=0.90
    )
    mat_svc = get_or_create_material(
        "mat_vascular_svc", (0.169, 0.243, 0.420, 1.0), roughness=0.29, clearcoat=0.86
    )
    mat_ivc = get_or_create_material(
        "mat_vascular_ivc", (0.149, 0.231, 0.400, 1.0), roughness=0.30, clearcoat=0.85
    )
    mat_pv = get_or_create_material(
        "mat_vascular_pv", (0.659, 0.196, 0.196, 1.0), roughness=0.27, clearcoat=0.90
    )
    mat_cor = get_or_create_material(
        "mat_coronary_art", (0.847, 0.196, 0.196, 1.0), roughness=0.22, clearcoat=0.96
    )
    mat_valves = get_or_create_material(
        "mat_fibrous_valves", (0.886, 0.910, 0.941, 1.0), roughness=0.38, clearcoat=0.70
    )
    mat_nodes = get_or_create_material(
        "mat_conduction_nodes",
        (0.984, 0.749, 0.141, 1.0),
        roughness=0.15,
        emission_color=(0.984, 0.749, 0.141, 1.0),
        emission_strength=2.0,
    )

    created_objects: list[bpy.types.Object] = []

    # 1. Left Ventricle (LV)
    def lv_deform(x: float, y: float, z: float) -> Vec3:
        if y < 0:
            taper = 1.0 + y * 0.46
            x *= max(0.14, taper)
            z *= max(0.14, taper)
            x += y * 0.35
            z += y * 0.14
            ang = y * 0.28
            ca, sa = math.cos(ang), math.sin(ang)
            x, z = x * ca - z * sa, x * sa + z * ca
        else:
            x *= 1.06
            z *= 0.96
        if -0.2 < x < 0.25 and z > 0.4 and y < 0.2:
            z *= 0.94
        return x, y * 1.38, z

    lv_v, lv_f = create_deformed_sphere_geometry(
        1.08, 36, 36, lv_deform, offset=(-0.35, -0.46, 0.10)
    )
    created_objects.append(
        build_mesh_object(
            "lv",
            lv_v,
            lv_f,
            mat_lv,
            root,
            {
                "structureId": "lv",
                "clinical_name": "Left Ventricle",
                "semantic_id": "LV",
                "highlight_target": True,
            },
        )
    )

    # 2. Right Ventricle (RV)
    def rv_deform(x: float, y: float, z: float) -> Vec3:
        if y < 0:
            x *= max(0.22, 1.0 + y * 0.42)
            z *= max(0.22, 1.0 + y * 0.32)
        x *= 1.16
        z *= 0.88
        if y > 0.3 and x < 0.1 and z > 0.1:
            y *= 1.15
            z *= 1.10
        return x, y * 1.18, z

    rv_v, rv_f = create_deformed_sphere_geometry(
        0.88, 32, 32, rv_deform, offset=(0.44, -0.34, 0.46)
    )
    created_objects.append(
        build_mesh_object(
            "rv",
            rv_v,
            rv_f,
            mat_rv,
            root,
            {
                "structureId": "rv",
                "clinical_name": "Right Ventricle",
                "semantic_id": "RV",
                "highlight_target": True,
            },
        )
    )

    # 3. Right Atrium (RA)
    def ra_deform(x: float, y: float, z: float) -> Vec3:
        if z > 0 and x > -0.1:
            z *= 1.28
            x *= 1.18
        return x * 1.06, y * 1.12, z * 0.96

    ra_v, ra_f = create_deformed_sphere_geometry(0.74, 28, 28, ra_deform, offset=(0.86, 0.44, 0.18))
    created_objects.append(
        build_mesh_object(
            "ra",
            ra_v,
            ra_f,
            mat_ra,
            root,
            {
                "structureId": "ra",
                "clinical_name": "Right Atrium",
                "semantic_id": "RA",
                "highlight_target": False,
            },
        )
    )

    # 4. Left Atrium (LA)
    def la_deform(x: float, y: float, z: float) -> Vec3:
        if z < 0:
            z *= 1.22
        if z > 0 and x < -0.2:
            x *= 1.20
        return x * 1.10, y * 0.96, z * 1.06

    la_v, la_f = create_deformed_sphere_geometry(
        0.70, 28, 28, la_deform, offset=(-0.48, 0.60, -0.42)
    )
    created_objects.append(
        build_mesh_object(
            "la",
            la_v,
            la_f,
            mat_la,
            root,
            {
                "structureId": "la",
                "clinical_name": "Left Atrium",
                "semantic_id": "LA",
                "highlight_target": False,
            },
        )
    )

    # 5. Ascending Aorta & Arch
    aorta_trunk = catmull_rom_spline(
        [
            (-0.08, 0.20, 0.05),
            (0.05, 0.96, 0.12),
            (-0.02, 1.58, 0.00),
            (-0.38, 1.54, -0.32),
            (-0.56, 0.92, -0.56),
            (-0.52, -0.10, -0.66),
        ],
        num_samples_per_seg=8,
    )
    aorta_b1 = catmull_rom_spline(
        [(0.02, 1.54, 0.08), (0.18, 1.96, 0.05), (0.24, 2.32, -0.02)],
        num_samples_per_seg=5,
    )
    aorta_b2 = catmull_rom_spline(
        [(-0.16, 1.58, -0.08), (-0.18, 2.06, -0.10), (-0.19, 2.36, -0.12)],
        num_samples_per_seg=5,
    )
    aorta_b3 = catmull_rom_spline(
        [(-0.32, 1.55, -0.22), (-0.40, 2.04, -0.25), (-0.45, 2.34, -0.28)],
        num_samples_per_seg=5,
    )

    aorta_parts = [
        create_tube_geometry(aorta_trunk, radius=0.36, radial_segments=16),
        create_tube_geometry(aorta_b1, radius=0.115, radial_segments=12),
        create_tube_geometry(aorta_b2, radius=0.098, radial_segments=12),
        create_tube_geometry(aorta_b3, radius=0.092, radial_segments=12),
    ]
    aorta_v, aorta_f = combine_mesh_buffers(aorta_parts)
    created_objects.append(
        build_mesh_object(
            "aorta",
            aorta_v,
            aorta_f,
            mat_aorta,
            root,
            {
                "structureId": "aorta",
                "clinical_name": "Ascending Aorta & Arch",
                "semantic_id": "AORTA",
                "highlight_target": True,
            },
        )
    )

    # 6. Pulmonary Artery
    pa_trunk = catmull_rom_spline(
        [(0.22, 0.16, 0.52), (0.08, 0.76, 0.52), (-0.12, 1.16, 0.38), (-0.25, 1.30, 0.12)],
        num_samples_per_seg=6,
    )
    pa_left = catmull_rom_spline(
        [(-0.25, 1.30, 0.12), (-0.66, 1.26, -0.15), (-1.18, 1.16, -0.35)],
        num_samples_per_seg=6,
    )
    pa_right = catmull_rom_spline(
        [(-0.25, 1.30, 0.12), (0.26, 1.24, -0.05), (0.76, 1.16, -0.28), (1.18, 1.06, -0.42)],
        num_samples_per_seg=6,
    )

    pa_parts = [
        create_tube_geometry(pa_trunk, radius=0.32, radial_segments=16),
        create_tube_geometry(pa_left, radius=0.19, radial_segments=12),
        create_tube_geometry(pa_right, radius=0.20, radial_segments=12),
    ]
    pa_v, pa_f = combine_mesh_buffers(pa_parts)
    created_objects.append(
        build_mesh_object(
            "pulmonary-artery",
            pa_v,
            pa_f,
            mat_pa,
            root,
            {
                "structureId": "pulmonary-artery",
                "clinical_name": "Pulmonary Artery Trunk",
                "semantic_id": "PULMONARY_ARTERY",
                "highlight_target": False,
            },
        )
    )

    # 7. Superior Vena Cava (SVC)
    svc_pts = catmull_rom_spline(
        [(0.82, 0.86, 0.12), (0.85, 1.46, 0.05), (0.88, 2.12, -0.02)],
        num_samples_per_seg=6,
    )
    svc_v, svc_f = create_tube_geometry(svc_pts, radius=0.26, radial_segments=14)
    created_objects.append(
        build_mesh_object(
            "svc",
            svc_v,
            svc_f,
            mat_svc,
            root,
            {
                "structureId": "svc",
                "clinical_name": "Superior Vena Cava",
                "semantic_id": "SVC",
                "highlight_target": False,
            },
        )
    )

    # 8. Inferior Vena Cava (IVC)
    ivc_pts = catmull_rom_spline(
        [(0.78, 0.06, -0.15), (0.76, -0.76, -0.22), (0.74, -1.68, -0.32)],
        num_samples_per_seg=6,
    )
    ivc_v, ivc_f = create_tube_geometry(ivc_pts, radius=0.25, radial_segments=14)
    created_objects.append(
        build_mesh_object(
            "ivc",
            ivc_v,
            ivc_f,
            mat_ivc,
            root,
            {
                "structureId": "ivc",
                "clinical_name": "Inferior Vena Cava",
                "semantic_id": "IVC",
                "highlight_target": False,
            },
        )
    )

    # 9. Pulmonary Veins
    pv_ls = catmull_rom_spline(
        [(-0.66, 0.76, -0.45), (-1.16, 0.89, -0.62), (-1.46, 0.96, -0.75)],
        num_samples_per_seg=5,
    )
    pv_li = catmull_rom_spline(
        [(-0.63, 0.43, -0.52), (-1.13, 0.39, -0.72), (-1.43, 0.33, -0.85)],
        num_samples_per_seg=5,
    )
    pv_rs = catmull_rom_spline(
        [(-0.25, 0.79, -0.62), (0.36, 0.86, -0.75), (0.86, 0.89, -0.82)],
        num_samples_per_seg=5,
    )
    pv_ri = catmull_rom_spline(
        [(-0.22, 0.46, -0.68), (0.33, 0.43, -0.82), (0.83, 0.39, -0.90)],
        num_samples_per_seg=5,
    )

    pv_parts = [
        create_tube_geometry(pv_ls, radius=0.12, radial_segments=10),
        create_tube_geometry(pv_li, radius=0.11, radial_segments=10),
        create_tube_geometry(pv_rs, radius=0.12, radial_segments=10),
        create_tube_geometry(pv_ri, radius=0.11, radial_segments=10),
    ]
    pv_v, pv_f = combine_mesh_buffers(pv_parts)
    created_objects.append(
        build_mesh_object(
            "pulmonary-veins",
            pv_v,
            pv_f,
            mat_pv,
            root,
            {
                "structureId": "pulmonary-veins",
                "clinical_name": "Pulmonary Veins",
                "semantic_id": "PULMONARY_VEINS",
                "highlight_target": False,
            },
        )
    )

    # 10. Left Anterior Descending (LAD)
    lad_trunk = catmull_rom_spline(
        [
            (-0.06, 0.30, 0.54),
            (-0.03, -0.04, 0.73),
            (-0.09, -0.46, 0.83),
            (-0.23, -0.96, 0.75),
            (-0.50, -1.48, 0.53),
        ],
        num_samples_per_seg=7,
    )
    lad_d1 = catmull_rom_spline(
        [(-0.09, -0.46, 0.83), (-0.36, -0.66, 0.77), (-0.64, -0.86, 0.63)],
        num_samples_per_seg=5,
    )
    lad_d2 = catmull_rom_spline(
        [(-0.23, -0.96, 0.75), (-0.42, -1.12, 0.68), (-0.58, -1.24, 0.56)],
        num_samples_per_seg=5,
    )

    lad_parts = [
        create_tube_geometry(lad_trunk, radius=0.056, radial_segments=10, taper=0.65),
        create_tube_geometry(lad_d1, radius=0.038, radial_segments=8, taper=0.70),
        create_tube_geometry(lad_d2, radius=0.032, radial_segments=8, taper=0.70),
    ]
    lad_v, lad_f = combine_mesh_buffers(lad_parts)
    created_objects.append(
        build_mesh_object(
            "lad",
            lad_v,
            lad_f,
            mat_cor,
            root,
            {
                "structureId": "lad",
                "clinical_name": "Left Anterior Descending Artery",
                "semantic_id": "LAD",
                "highlight_target": True,
            },
        )
    )

    # 11. Left Circumflex (LCX)
    lcx_trunk = catmull_rom_spline(
        [
            (-0.06, 0.30, 0.54),
            (-0.43, 0.23, 0.43),
            (-0.76, 0.16, 0.13),
            (-0.86, 0.06, -0.27),
            (-0.73, -0.21, -0.54),
        ],
        num_samples_per_seg=6,
    )
    lcx_om1 = catmull_rom_spline(
        [(-0.76, 0.16, 0.13), (-0.85, -0.25, 0.12), (-0.88, -0.72, 0.08)],
        num_samples_per_seg=5,
    )

    lcx_parts = [
        create_tube_geometry(lcx_trunk, radius=0.048, radial_segments=10, taper=0.70),
        create_tube_geometry(lcx_om1, radius=0.036, radial_segments=8, taper=0.70),
    ]
    lcx_v, lcx_f = combine_mesh_buffers(lcx_parts)
    created_objects.append(
        build_mesh_object(
            "lcx",
            lcx_v,
            lcx_f,
            mat_cor,
            root,
            {
                "structureId": "lcx",
                "clinical_name": "Left Circumflex Artery",
                "semantic_id": "LCX",
                "highlight_target": True,
            },
        )
    )

    # 12. Right Coronary Artery (RCA)
    rca_trunk = catmull_rom_spline(
        [
            (0.18, 0.26, 0.46),
            (0.56, 0.19, 0.53),
            (0.79, -0.04, 0.43),
            (0.83, -0.44, 0.19),
            (0.76, -0.74, -0.14),
            (0.49, -0.93, -0.36),
        ],
        num_samples_per_seg=6,
    )
    rca_pda = catmull_rom_spline(
        [
            (0.49, -0.93, -0.36),
            (0.24, -1.12, -0.22),
            (-0.12, -1.32, -0.05),
            (-0.46, -1.45, 0.45),
        ],
        num_samples_per_seg=5,
    )

    rca_parts = [
        create_tube_geometry(rca_trunk, radius=0.052, radial_segments=10, taper=0.70),
        create_tube_geometry(rca_pda, radius=0.042, radial_segments=8, taper=0.70),
    ]
    rca_v, rca_f = combine_mesh_buffers(rca_parts)
    created_objects.append(
        build_mesh_object(
            "rca",
            rca_v,
            rca_f,
            mat_cor,
            root,
            {
                "structureId": "rca",
                "clinical_name": "Right Coronary Artery",
                "semantic_id": "RCA",
                "highlight_target": True,
            },
        )
    )

    # 13. Aortic Valve
    av_v, av_f = create_torus_geometry(
        0.34,
        0.045,
        20,
        10,
        offset=(-0.08, 0.22, 0.06),
        rotation_axis=(1, 0, 0),
        rotation_angle=0.18,
    )
    created_objects.append(
        build_mesh_object(
            "aortic-valve",
            av_v,
            av_f,
            mat_valves,
            root,
            {
                "structureId": "aortic-valve",
                "clinical_name": "Aortic Valve",
                "semantic_id": "VALVE_AORTIC",
                "highlight_target": False,
            },
        )
    )

    # 14. Pulmonary Valve
    pv_v, pv_f = create_torus_geometry(
        0.30,
        0.040,
        20,
        10,
        offset=(0.18, 0.25, 0.52),
        rotation_axis=(1, 0, 0),
        rotation_angle=-0.12,
    )
    created_objects.append(
        build_mesh_object(
            "pulmonary-valve",
            pv_v,
            pv_f,
            mat_valves,
            root,
            {
                "structureId": "pulmonary-valve",
                "clinical_name": "Pulmonary Valve",
                "semantic_id": "VALVE_PULMONARY",
                "highlight_target": False,
            },
        )
    )

    # 15. Tricuspid Valve
    tv_v, tv_f = create_torus_geometry(
        0.42,
        0.045,
        20,
        10,
        offset=(0.65, 0.05, 0.25),
        rotation_axis=(0, 1, 0),
        rotation_angle=0.22,
    )
    created_objects.append(
        build_mesh_object(
            "tricuspid-valve",
            tv_v,
            tv_f,
            mat_valves,
            root,
            {
                "structureId": "tricuspid-valve",
                "clinical_name": "Tricuspid Valve",
                "semantic_id": "VALVE_TRICUSPID",
                "highlight_target": False,
            },
        )
    )

    # 16. Mitral Valve
    mv_v, mv_f = create_torus_geometry(
        0.38,
        0.042,
        20,
        10,
        offset=(-0.35, 0.10, -0.15),
        rotation_axis=(0, 1, 0),
        rotation_angle=-0.25,
    )
    created_objects.append(
        build_mesh_object(
            "mitral-valve",
            mv_v,
            mv_f,
            mat_valves,
            root,
            {
                "structureId": "mitral-valve",
                "clinical_name": "Mitral Valve",
                "semantic_id": "VALVE_MITRAL",
                "highlight_target": False,
            },
        )
    )

    # 17. Sinoatrial Node (SA Node)
    sa_v, sa_f = create_deformed_sphere_geometry(0.08, 16, 16, offset=(0.85, 0.85, 0.12))
    created_objects.append(
        build_mesh_object(
            "sa-node",
            sa_v,
            sa_f,
            mat_nodes,
            root,
            {
                "structureId": "sa-node",
                "clinical_name": "Sinoatrial (SA) Node",
                "semantic_id": "NODE_SA",
                "highlight_target": False,
            },
        )
    )

    # 18. Atrioventricular Node (AV Node)
    av_node_v, av_node_f = create_deformed_sphere_geometry(0.07, 16, 16, offset=(0.25, 0.12, 0.05))
    created_objects.append(
        build_mesh_object(
            "av-node",
            av_node_v,
            av_node_f,
            mat_nodes,
            root,
            {
                "structureId": "av-node",
                "clinical_name": "Atrioventricular (AV) Node",
                "semantic_id": "NODE_AV",
                "highlight_target": False,
            },
        )
    )

    # Save to .blend file
    out_dir = os.path.dirname(output_blend_path)
    if out_dir:
        os.makedirs(out_dir, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=output_blend_path)

    # Telemetry summary
    total_triangles = 0
    total_vertices = 0
    node_summary: dict[str, int] = {}
    for obj in created_objects:
        if obj.type == "MESH" and obj.data:
            # Accurate triangle calculation: an N-gon triangulates to (N - 2) triangles.
            # Accounts for quad faces (2 tris) and N-gon tube caps (k - 2 tris).
            tri_count = sum(max(0, len(p.vertices) - 2) for p in obj.data.polygons)
            total_triangles += tri_count
            total_vertices += len(obj.data.vertices)
            node_summary[obj.name] = tri_count

    sys.stdout.write(
        f"\n=======================================================\n"
        f" CARDIOVASCULAR ANATOMY MODEL GENERATED SUCCESSFULLY\n"
        f"=======================================================\n"
        f"Destination:      {output_blend_path}\n"
        f"Semantic Nodes:   {len(created_objects)} children + 1 root\n"
        f"Total Triangles:  {total_triangles:,}\n"
        f"Total Vertices:   {total_vertices:,}\n"
        f"Root Hierarchy:   'heart'\n"
        f"-------------------------------------------------------\n"
    )
    for name, tris in node_summary.items():
        sys.stdout.write(f" - {name:<18} : {tris:>5} triangles\n")
    sys.stdout.write("=======================================================\n\n")

    return node_summary


def main() -> None:
    output_path = "blender/scenes/cardio_heart.blend"
    args = sys.argv
    if "--" in args:
        user_args = args[args.index("--") + 1 :]
        for i in range(len(user_args)):
            if user_args[i] in ("--output", "-o") and i + 1 < len(user_args):
                output_path = user_args[i + 1]

    build_cardio_heart_scene(output_path)


if __name__ == "__main__":
    main()
