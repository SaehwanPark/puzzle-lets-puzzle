"""High-polygon sculpted mesh primitives for sleek, modern 2.5D enemy models (Blender 5.3.1)."""

from __future__ import annotations

import math

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

from .scene import finalize_mesh_object


def _pos_scalar(co: Vector) -> float:
  # Bounded enemy part coords fit comfortably in [-10, 10]; pack into one strictly ordered float key.
  return round(co.x * 1000) * 1_000_000_000 + round(co.y * 1000) * 1_000_000 + round(co.z * 1000)


def _edge_sort_key(e: bmesh.types.BMEdge) -> tuple[float, float]:
  k0 = _pos_scalar(e.verts[0].co)
  k1 = _pos_scalar(e.verts[1].co)
  return (k0, k1) if k0 <= k1 else (k1, k0)


def _apply_smooth_with_sharp_edges(obj: bpy.types.Object, angle_deg: float = 42.0) -> None:
  """Shade curved surfaces smooth while keeping machined chamfers/creases crisp and deterministic."""
  mesh = obj.data
  bm = bmesh.new()
  bm.from_mesh(mesh)
  bm.normal_update()
  rad = math.radians(angle_deg)
  sharp_edges = sorted(
    (e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0.0) > rad),
    key=_edge_sort_key,
  )
  if sharp_edges:
    # Splitting sharp edges in sorted order ensures deterministic crisp shading in glTF export.
    bmesh.ops.split_edges(bm, edges=sharp_edges)
  bm.verts.sort(key=lambda v: _pos_scalar(v.co))
  bm.edges.sort(key=lambda e: _pos_scalar((e.verts[0].co + e.verts[1].co) * 0.5))
  bm.faces.sort(key=lambda f: _pos_scalar(f.calc_center_median()))
  bm.to_mesh(mesh)
  bm.free()
  for poly in mesh.polygons:
    poly.use_smooth = True


def make_smooth_sphere(
  name: str,
  radius: float,
  location: tuple[float, float, float],
  material: bpy.types.Material,
  *,
  segments: int = 24,
  rings: int = 16,
  scale: tuple[float, float, float] = (1.0, 1.0, 1.0),
  rotation: tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> bpy.types.Object:
  """Build a strictly deterministic UV sphere via explicit math (avoids Blender C hash order)."""
  bm = bmesh.new()
  sx, sy, sz = scale
  top = bm.verts.new((0.0, 0.0, radius * sz))
  bot = bm.verts.new((0.0, 0.0, -radius * sz))
  lat_rings: list[list[bmesh.types.BMVert]] = []
  for r in range(1, rings):
    phi = (math.pi * r) / rings
    sp, cp = math.sin(phi), math.cos(phi)
    ring: list[bmesh.types.BMVert] = []
    for s in range(segments):
      theta = (2.0 * math.pi * s) / segments
      ring.append(
        bm.verts.new(
          (
            math.cos(theta) * sp * radius * sx,
            math.sin(theta) * sp * radius * sy,
            cp * radius * sz,
          )
        )
      )
    lat_rings.append(ring)

  for s in range(segments):
    ns = (s + 1) % segments
    bm.faces.new([top, lat_rings[0][s], lat_rings[0][ns]])
    bm.faces.new([bot, lat_rings[-1][ns], lat_rings[-1][s]])

  for r in range(len(lat_rings) - 1):
    r0, r1 = lat_rings[r], lat_rings[r + 1]
    for s in range(segments):
      ns = (s + 1) % segments
      bm.faces.new([r0[s], r1[s], r1[ns], r0[ns]])

  obj = finalize_mesh_object(name, bm, material=material, smooth=True)
  obj.location = Vector(location)
  obj.rotation_euler = rotation
  return obj


def make_lathe_profile(
  name: str,
  profile_rz: list[tuple[float, float]],
  segments: int,
  location: tuple[float, float, float],
  material: bpy.types.Material,
  *,
  rotation: tuple[float, float, float] = (0.0, 0.0, 0.0),
  scale: tuple[float, float, float] = (1.0, 1.0, 1.0),
  cap_ends: bool = True,
  crease_deg: float = 44.0,
) -> bpy.types.Object:
  """Revolve a list of (radius, z) points around local Z for machined housings, domes, greaves."""
  bm = bmesh.new()
  rings: list[list[bmesh.types.BMVert]] = []
  for r, z in profile_rz:
    ring: list[bmesh.types.BMVert] = []
    safe_r = max(0.002, r)
    for i in range(segments):
      ang = (2.0 * math.pi * i) / segments
      ring.append(bm.verts.new((math.cos(ang) * safe_r, math.sin(ang) * safe_r, z)))
    rings.append(ring)

  for ri in range(len(rings) - 1):
    r0, r1 = rings[ri], rings[ri + 1]
    for i in range(segments):
      j = (i + 1) % segments
      bm.faces.new([r0[i], r0[j], r1[j], r1[i]])

  if cap_ends:
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])

  bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
  obj = finalize_mesh_object(name, bm, material=material, smooth=True)
  _apply_smooth_with_sharp_edges(obj, crease_deg)
  obj.location = Vector(location)
  obj.rotation_euler = rotation
  return obj


def make_swept_horn(
  name: str,
  spine_points: list[tuple[tuple[float, float, float], float]],
  material: bpy.types.Material,
  *,
  sides: int = 12,
  twist_rad: float = 0.0,
  flatten_x: float = 1.0,
) -> bpy.types.Object:
  """Sweep a smoothly tapered elliptical cross-section along 3D spine points."""
  bm = bmesh.new()
  n = len(spine_points)
  rings: list[list[bmesh.types.BMVert]] = []

  for idx, (pt, rad) in enumerate(spine_points):
    p = Vector(pt)
    if idx == 0:
      tangent = (Vector(spine_points[1][0]) - p).normalized()
    elif idx == n - 1:
      tangent = (p - Vector(spine_points[idx - 1][0])).normalized()
    else:
      tangent = (Vector(spine_points[idx + 1][0]) - Vector(spine_points[idx - 1][0])).normalized()

    up_ref = Vector((0.0, 1.0, 0.0)) if abs(tangent.y) < 0.9 else Vector((1.0, 0.0, 0.0))
    side_a = tangent.cross(up_ref).normalized()
    side_b = tangent.cross(side_a).normalized()
    tw = twist_rad * (idx / max(1, n - 1))
    ring: list[bmesh.types.BMVert] = []
    safe_r = max(0.004, rad)
    for i in range(sides):
      ang = (2.0 * math.pi * i) / sides + tw
      offset = side_a * (math.cos(ang) * safe_r * flatten_x) + side_b * (math.sin(ang) * safe_r)
      ring.append(bm.verts.new(p + offset))
    rings.append(ring)

  for ri in range(n - 1):
    r0, r1 = rings[ri], rings[ri + 1]
    for i in range(sides):
      j = (i + 1) % sides
      bm.faces.new([r0[i], r0[j], r1[j], r1[i]])

  bm.faces.new(list(reversed(rings[0])))
  bm.faces.new(rings[-1])
  obj = finalize_mesh_object(name, bm, material=material, smooth=True)
  _apply_smooth_with_sharp_edges(obj, 48.0)
  return obj


def make_sculpted_plate(
  name: str,
  size: tuple[float, float, float],
  location: tuple[float, float, float],
  material: bpy.types.Material,
  *,
  rotation: tuple[float, float, float] = (0.0, 0.0, 0.0),
  bevel_width: float = 0.04,
  bevel_segments: int = 3,
  arch_y: float = 0.0,
  taper_z: float = 0.0,
) -> bpy.types.Object:
  """Create a sleek arched and tapered armored plate with multi-segment smooth bevels."""
  bm = bmesh.new()
  sx, sy, sz = size
  bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Diagonal((sx, sy, sz, 1.0)))
  bmesh.ops.subdivide_edges(bm, edges=sorted(bm.edges, key=_edge_sort_key), cuts=2, use_grid_fill=True)

  for v in bm.verts:
    nx = v.co.x / max(0.01, sx * 0.5)
    nz = v.co.z / max(0.01, sz * 0.5)
    if arch_y != 0.0:
      v.co.y += arch_y * (1.0 - nx * nx)
    if taper_z != 0.0:
      factor = 1.0 + taper_z * (nz * 0.5)
      v.co.x *= max(0.35, factor)

  if bevel_width > 0:
    bmesh.ops.bevel(
      bm,
      geom=sorted(bm.edges, key=_edge_sort_key),
      offset=bevel_width,
      segments=bevel_segments,
      affect="EDGES",
      clamp_overlap=True,
    )

  obj = finalize_mesh_object(name, bm, material=material, smooth=True)
  _apply_smooth_with_sharp_edges(obj, 40.0)
  obj.location = Vector(location)
  obj.rotation_euler = rotation
  return obj


def make_precision_gear(
  name: str,
  outer_radius: float,
  inner_radius: float,
  thickness: float,
  teeth: int,
  location: tuple[float, float, float],
  material: bpy.types.Material,
  *,
  tooth_depth: float = 0.14,
  bevel_width: float = 0.016,
  axis_y: bool = True,
) -> bpy.types.Object:
  """Build a single clean manifold toothed gear wheel lying in the XZ plane (facing -Y)."""
  bm = bmesh.new()
  steps = teeth * 4
  y_f = -thickness * 0.5
  y_b = thickness * 0.5
  outer_f: list[bmesh.types.BMVert] = []
  outer_b: list[bmesh.types.BMVert] = []
  inner_f: list[bmesh.types.BMVert] = []
  inner_b: list[bmesh.types.BMVert] = []

  for i in range(steps):
    ang = (2.0 * math.pi * i) / steps
    slot = i % 4
    r_out = outer_radius + tooth_depth if slot in (1, 2) else outer_radius
    # Slight involute tooth taper
    if slot == 1:
      ang += (2.0 * math.pi) / (steps * 5.0)
    elif slot == 2:
      ang -= (2.0 * math.pi) / (steps * 5.0)
    cx, cz = math.cos(ang), math.sin(ang)
    outer_f.append(bm.verts.new((cx * r_out, y_f, cz * r_out)))
    outer_b.append(bm.verts.new((cx * r_out, y_b, cz * r_out)))
    inner_f.append(bm.verts.new((cx * inner_radius, y_f, cz * inner_radius)))
    inner_b.append(bm.verts.new((cx * inner_radius, y_b, cz * inner_radius)))

  for i in range(steps):
    j = (i + 1) % steps
    bm.faces.new([inner_f[i], outer_f[i], outer_f[j], inner_f[j]])
    bm.faces.new([outer_b[i], inner_b[i], inner_b[j], outer_b[j]])
    bm.faces.new([outer_f[i], outer_b[i], outer_b[j], outer_f[j]])
    bm.faces.new([inner_b[i], inner_f[i], inner_f[j], inner_b[j]])

  if bevel_width > 0:
    bmesh.ops.bevel(
      bm,
      geom=sorted(bm.edges, key=_edge_sort_key),
      offset=bevel_width,
      segments=1,
      affect="EDGES",
      clamp_overlap=True,
    )

  obj = finalize_mesh_object(name, bm, material=material, smooth=True)
  _apply_smooth_with_sharp_edges(obj, 36.0)
  obj.location = Vector(location)
  if not axis_y:
    obj.rotation_euler = Euler((math.radians(90), 0.0, 0.0), "XYZ")
  return obj


def make_tapered_blade(
  name: str,
  profile_xz: list[tuple[float, float]],
  edge_thickness: float,
  spine_thickness: float,
  location: tuple[float, float, float],
  material: bpy.types.Material,
  *,
  rotation: tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> bpy.types.Object:
  """Build a double-beveled chamfered blade with sharp cutting edge & thick central spine."""
  bm = bmesh.new()
  n = len(profile_xz)
  cx = sum(p[0] for p in profile_xz) / n
  cz = sum(p[1] for p in profile_xz) / n

  f_out = [bm.verts.new((x, -edge_thickness * 0.5, z)) for x, z in profile_xz]
  b_out = [bm.verts.new((x, edge_thickness * 0.5, z)) for x, z in profile_xz]
  f_mid = [
    bm.verts.new((cx + (x - cx) * 0.52, -spine_thickness * 0.5, cz + (z - cz) * 0.56))
    for x, z in profile_xz
  ]
  b_mid = [
    bm.verts.new((cx + (x - cx) * 0.52, spine_thickness * 0.5, cz + (z - cz) * 0.56))
    for x, z in profile_xz
  ]

  for i in range(n):
    j = (i + 1) % n
    bm.faces.new([f_out[i], f_out[j], f_mid[j], f_mid[i]])
    bm.faces.new([b_mid[i], b_mid[j], b_out[j], b_out[i]])
    bm.faces.new([f_out[i], b_out[i], b_out[j], f_out[j]])
  bm.faces.new(f_mid)
  bm.faces.new(list(reversed(b_mid)))

  obj = finalize_mesh_object(name, bm, material=material, smooth=False)
  obj.location = Vector(location)
  obj.rotation_euler = rotation
  return obj
