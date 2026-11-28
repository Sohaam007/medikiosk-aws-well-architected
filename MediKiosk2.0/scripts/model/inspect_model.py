"""Headless Blender Model Inspection Script for MediKiosk MODEL-01 Audit.

Dumps node hierarchy, mesh metrics, bounding boxes, materials, normals, and units.
"""

from __future__ import annotations

import json

import bpy  # type: ignore[import-untyped]
import mathutils  # type: ignore[import-untyped]


def inspect_scene() -> dict[str, object]:
    info: dict[str, object] = {}
    info["blender_version"] = bpy.app.version_string
    info["unit_system"] = bpy.context.scene.unit_settings.system
    info["unit_scale"] = bpy.context.scene.unit_settings.scale_length

    objects_data = []
    total_verts = 0
    total_faces = 0
    total_tris = 0

    for obj in bpy.context.scene.objects:
        obj_info: dict[str, object] = {
            "name": obj.name,
            "type": obj.type,
            "location": [round(v, 4) for v in obj.location],
            "rotation_euler": [round(v, 4) for v in obj.rotation_euler],
            "scale": [round(v, 4) for v in obj.scale],
            "parent": obj.parent.name if obj.parent else None,
        }

        if obj.type == "MESH":
            mesh = obj.data
            # Compute world bounding box
            bbox_corners = [obj.matrix_world @ mathutils.Vector(corner) for corner in obj.bound_box]
            min_x = min(c.x for c in bbox_corners)
            max_x = max(c.x for c in bbox_corners)
            min_y = min(c.y for c in bbox_corners)
            max_y = max(c.y for c in bbox_corners)
            min_z = min(c.z for c in bbox_corners)
            max_z = max(c.z for c in bbox_corners)

            dims = [round(max_x - min_x, 4), round(max_y - min_y, 4), round(max_z - min_z, 4)]
            center = [
                round((min_x + max_x) / 2, 4),
                round((min_y + max_y) / 2, 4),
                round((min_z + max_z) / 2, 4),
            ]

            # Triangle count estimation
            mesh.calc_loop_triangles()
            tris = len(mesh.loop_triangles)
            verts = len(mesh.vertices)
            faces = len(mesh.polygons)

            total_verts += verts
            total_faces += faces
            total_tris += tris

            # Materials
            mats = []
            for slot in obj.material_slots:
                if slot.material:
                    m = slot.material
                    mat_info: dict[str, object] = {
                        "name": m.name,
                        "use_nodes": m.use_nodes,
                    }
                    if m.use_nodes and m.node_tree:
                        for node in m.node_tree.nodes:
                            if node.type == "BSDF_PRINCIPLED":
                                # Extract Principled BSDF values
                                def get_input_val(inp_node: object, input_name: str) -> object:
                                    inputs = getattr(inp_node, "inputs", {})
                                    inp = inputs.get(input_name)
                                    if inp and hasattr(inp, "default_value"):
                                        val = inp.default_value
                                        if hasattr(val, "__iter__"):
                                            return [round(x, 3) for x in val]
                                        return round(float(val), 3)
                                    return None

                                mat_info["base_color"] = get_input_val(node, "Base Color")
                                mat_info["roughness"] = get_input_val(node, "Roughness")
                                mat_info["metallic"] = get_input_val(node, "Metallic")
                                mat_info["clearcoat"] = get_input_val(
                                    node, "Coat Weight"
                                ) or get_input_val(node, "Clearcoat")
                    mats.append(mat_info)

            # UV maps
            uv_layers = [uv.name for uv in mesh.uv_layers]

            obj_info["mesh_data"] = {
                "vertex_count": verts,
                "face_count": faces,
                "triangle_count": tris,
                "dimensions": dims,
                "world_center": center,
                "uv_layers": uv_layers,
                "materials": mats,
            }

        objects_data.append(obj_info)

    info["total_vertices"] = total_verts
    info["total_faces"] = total_faces
    info["total_triangles"] = total_tris
    info["objects"] = objects_data
    return info


if __name__ == "__main__":
    result = inspect_scene()
    print("---INSPECTION_JSON_START---")
    print(json.dumps(result, indent=2))
    print("---INSPECTION_JSON_END---")
