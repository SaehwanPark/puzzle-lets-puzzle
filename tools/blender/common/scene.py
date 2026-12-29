"""Deterministic scene and mesh helpers for Blender 5.3.1."""

from __future__ import annotations

import bpy
import bmesh
from mathutils import Matrix, Vector


def clear_scene() -> None:
  """Reset the current Blender scene to an empty state."""
  bpy.ops.wm.read_factory_settings(use_empty=True)
  scene = bpy.context.scene
  scene.unit_settings.system = "METRIC"
  scene.unit_settings.scale_length = 1.0


def ensure_object_mode() -> None:
  if bpy.context.object and bpy.context.object.mode != "OBJECT":
    bpy.ops.object.mode_set(mode="OBJECT")


def finalize_mesh_object(
  name: str,
  bm: bmesh.types.BMesh,
  material: bpy.types.Material | None = None,
  smooth: bool = False,
) -> bpy.types.Object:
  """Create a mesh object from a BMesh, recalculate normals, and link it."""
  bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
  mesh = bpy.data.meshes.new(name)
  bm.to_mesh(mesh)
  bm.free()

  if smooth:
    for poly in mesh.polygons:
      poly.use_smooth = True

  obj = bpy.data.objects.new(name, mesh)
  bpy.context.collection.objects.link(obj)
  if material is not None:
    obj.data.materials.append(material)
  return obj


def make_extruded_polygon_xz(
  name: str,
  points_2d: list[tuple[float, float]],
  depth: float,
  material: bpy.types.Material,
  bevel_width: float = 0.04,
  bevel_segments: int = 1,
  center_y: bool = True,
  front_cap_scale: float = 1.0,
  back_cap_scale: float = 1.0,
) -> bpy.types.Object:
  """Build a faceted 2.5D polygon facing -Y in Blender (+Z in glTF Y-up).

  points_2d are (x, z) coordinates in the front plane.
  """
  bm = bmesh.new()
  y_front = -depth * 0.5 if center_y else -depth
  y_back = depth * 0.5 if center_y else 0.0

  cx = sum(p[0] for p in points_2d) / len(points_2d)
  cz = sum(p[1] for p in points_2d) / len(points_2d)

  front_verts = []
  back_verts = []
  for x, z in points_2d:
    fx = cx + (x - cx) * front_cap_scale
    fz = cz + (z - cz) * front_cap_scale
    bx = cx + (x - cx) * back_cap_scale
    bz = cz + (z - cz) * back_cap_scale
    front_verts.append(bm.verts.new((fx, y_front, fz)))
    back_verts.append(bm.verts.new((bx, y_back, bz)))

  n = len(points_2d)
  bm.faces.new(front_verts)
  bm.faces.new(list(reversed(back_verts)))
  for i in range(n):
    j = (i + 1) % n
    bm.faces.new([front_verts[i], back_verts[i], back_verts[j], front_verts[j]])

  bm.normal_update()
  if bevel_width > 0:
    bmesh.ops.bevel(
      bm,
      geom=list(bm.edges),
      offset=bevel_width,
      segments=bevel_segments,
      affect="EDGES",
      clamp_overlap=True,
    )

  return finalize_mesh_object(name, bm, material=material, smooth=False)


def make_beveled_box(
  name: str,
  size: tuple[float, float, float],
  location: tuple[float, float, float],
  material: bpy.types.Material,
  bevel_width: float = 0.02,
  bevel_segments: int = 1,
  rotation: tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> bpy.types.Object:
  """Create a beveled box mesh with deterministic geometry."""
  bm = bmesh.new()
  bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Diagonal((size[0], size[1], size[2], 1.0)))
  if bevel_width > 0:
    bmesh.ops.bevel(
      bm,
      geom=list(bm.edges),
      offset=bevel_width,
      segments=bevel_segments,
      affect="EDGES",
      clamp_overlap=True,
    )
  obj = finalize_mesh_object(name, bm, material=material, smooth=False)
  obj.location = Vector(location)
  obj.rotation_euler = rotation
  return obj


def make_cylinder(
  name: str,
  radius: float,
  depth: float,
  segments: int,
  location: tuple[float, float, float],
  material: bpy.types.Material,
  rotation: tuple[float, float, float] = (0.0, 0.0, 0.0),
  radius_top: float | None = None,
  smooth: bool = False,
) -> bpy.types.Object:
  """Create a cylinder or frustum mesh."""
  r2 = radius if radius_top is None else radius_top
  bm = bmesh.new()
  bmesh.ops.create_cone(
    bm,
    cap_ends=True,
    cap_tris=False,
    segments=segments,
    radius1=radius,
    radius2=r2,
    depth=depth,
  )
  obj = finalize_mesh_object(name, bm, material=material, smooth=smooth)
  obj.location = Vector(location)
  obj.rotation_euler = rotation
  return obj


def make_icosphere(
  name: str,
  radius: float,
  subdivisions: int,
  location: tuple[float, float, float],
  material: bpy.types.Material,
  scale: tuple[float, float, float] = (1.0, 1.0, 1.0),
  smooth: bool = False,
) -> bpy.types.Object:
  bm = bmesh.new()
  bmesh.ops.create_icosphere(bm, subdivisions=subdivisions, radius=radius)
  bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
  obj = finalize_mesh_object(name, bm, material=material, smooth=smooth)
  obj.location = Vector(location)
  return obj


def make_torus_ring(
  name: str,
  major_radius: float,
  minor_radius: float,
  major_segments: int,
  minor_segments: int,
  location: tuple[float, float, float],
  material: bpy.types.Material,
  rotation: tuple[float, float, float] = (0.0, 0.0, 0.0),
  smooth: bool = False,
) -> bpy.types.Object:
  """Create a clean low-poly torus ring directly with BMesh."""
  import math

  bm = bmesh.new()
  rings = []
  for i in range(major_segments):
    theta = (2.0 * math.pi * i) / major_segments
    ct, st = math.cos(theta), math.sin(theta)
    ring = []
    for j in range(minor_segments):
      phi = (2.0 * math.pi * j) / minor_segments
      cp, sp = math.cos(phi), math.sin(phi)
      r = major_radius + minor_radius * cp
      ring.append(bm.verts.new((r * ct, r * st, minor_radius * sp)))
    rings.append(ring)

  for i in range(major_segments):
    ni = (i + 1) % major_segments
    for j in range(minor_segments):
      nj = (j + 1) % minor_segments
      bm.faces.new([rings[i][j], rings[ni][j], rings[ni][nj], rings[i][nj]])

  obj = finalize_mesh_object(name, bm, material=material, smooth=smooth)
  obj.location = Vector(location)
  obj.rotation_euler = rotation
  return obj
