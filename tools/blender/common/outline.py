"""Inverse Hull ink outline mesh generator for cel-shaded GLB assets."""

from __future__ import annotations

import bpy
import bmesh
from mathutils import Vector

from .materials import make_material

OUTLINE_MAT_NAME = "Mat_ink_outline"
OUTLINE_HEX = "#0b0f17"


def get_ink_outline_material() -> bpy.types.Material:
  mat = make_material(OUTLINE_MAT_NAME, OUTLINE_HEX, roughness=1.0, metallic=0.0)
  mat.use_backface_culling = True
  return mat


def make_inverse_hull_outline(
  source_obj: bpy.types.Object,
  thickness: float = 0.032,
  material: bpy.types.Material | None = None,
) -> bpy.types.Object:
  """Duplicate source mesh, expand along averaged vertex normals, flip faces.

  Using averaged smooth normals per unique vertex position prevents cracked seams
  along flat-shaded bevel edges.
  """
  ink_mat = material if material is not None else get_ink_outline_material()
  bm = bmesh.new()
  bm.from_mesh(source_obj.data)
  bm.normal_update()

  # Average normals per quantized vertex position so hard edges inflate smoothly.
  accum: dict[tuple[int, int, int], Vector] = {}
  for v in bm.verts:
    key = (round(v.co.x * 10000), round(v.co.y * 10000), round(v.co.z * 10000))
    if key in accum:
      accum[key] += v.normal
    else:
      accum[key] = v.normal.copy()

  for v in bm.verts:
    key = (round(v.co.x * 10000), round(v.co.y * 10000), round(v.co.z * 10000))
    avg = accum[key]
    if avg.length > 1e-6:
      v.co += avg.normalized() * thickness

  bmesh.ops.reverse_faces(bm, faces=bm.faces)

  mesh = bpy.data.meshes.new(f"{source_obj.name}_outline")
  bm.to_mesh(mesh)
  bm.free()

  for poly in mesh.polygons:
    poly.use_smooth = True

  # Flush pending location/rotation_euler edits before copying matrix_world.
  bpy.context.view_layer.update()

  outline_obj = bpy.data.objects.new(f"{source_obj.name}_outline", mesh)
  outline_obj.data.materials.append(ink_mat)
  bpy.context.collection.objects.link(outline_obj)
  outline_obj.matrix_world = source_obj.matrix_world.copy()
  return outline_obj


def add_outlines_to_parts(
  parts: list[tuple[bpy.types.Object, str]],
  *,
  thickness: float = 0.032,
  skip_substrings: tuple[str, ...] = ("glow", "eye", "core", "rune", "spark"),
) -> list[tuple[bpy.types.Object, str]]:
  """Create Inverse Hull ink outlines for non-emissive parts, inheriting bone tags."""
  ink_mat = get_ink_outline_material()
  out: list[tuple[bpy.types.Object, str]] = list(parts)
  for obj, bone_name in parts:
    lname = obj.name.lower()
    if any(token in lname for token in skip_substrings):
      continue
    scale_hint = max(0.008, thickness)
    outline = make_inverse_hull_outline(obj, thickness=scale_hint, material=ink_mat)
    out.append((outline, bone_name))
  return out
