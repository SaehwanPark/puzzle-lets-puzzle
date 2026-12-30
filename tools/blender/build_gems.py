"""Build 6 deeply sculpted, multi-tier faceted attribute gem GLBs + optional enhanced (+) badge.

Silhouettes preserve instant 6-attribute readability from the front orthographic view while adding
true 3D jewel volume (beveled pavilion back, chamfered girdle, multi-tier crown, raised apex facets)
for sleek adult lighting and specular reflections in Three.js WebGL2:
- Fire: faceted ruby flame with bright golden inner ember crystal
- Water: deep-cut sapphire teardrop
- Wood: precision step-cut emerald hexagon with chamfered inner ribs
- Light: tall 8-pointed star diamond pyramid with crisp alternating facets
- Dark: thick sculpted amethyst crescent moon with twin-bevel ridge
- Heal: plump dimensional rose-quartz faceted heart
"""

from __future__ import annotations

import math
from pathlib import Path

import bmesh
import bpy

from common.export_glb import export_objects_to_glb
from common.materials import make_material
from common.scene import clear_scene, finalize_mesh_object, make_beveled_box


def _centroid(pts: list[tuple[float, float]]) -> tuple[float, float]:
  n = len(pts)
  return (sum(p[0] for p in pts) / n, sum(p[1] for p in pts) / n)


def _scale_pts(
  pts: list[tuple[float, float]],
  scale: float,
  center: tuple[float, float] | None = None,
) -> list[tuple[float, float]]:
  cx, cz = _centroid(pts) if center is None else center
  return [(cx + (x - cx) * scale, cz + (z - cz) * scale) for x, z in pts]


def _make_faceted_gem_xz(
  name: str,
  pts: list[tuple[float, float]],
  base_mat: bpy.types.Material,
  rim_mat: bpy.types.Material,
  *,
  table_scale: float = 0.62,
  star_scale: float = 0.82,
  girdle_depth: float = 0.14,
  pavilion_depth: float = 0.20,
  pavilion_scale: float = 0.44,
  crown_lower_height: float = 0.085,
  crown_upper_height: float = 0.115,
  apex_height: float = 0.105,
  apex_offset: tuple[float, float] = (0.0, 0.0),
  table_mat: bpy.types.Material | None = None,
) -> bpy.types.Object:
  """Build a true 3D multi-tier diamond-cut gem facing -Y in Blender (+Z in glTF).

  Includes:
  - Sloped faceted pavilion & recessed back table (gives real thickness and rear depth)
  - Defined girdle band
  - Dual-stepped bezel crown (lower bezel ring + upper star ring)
  - Raised faceted apex meeting at a subtle off-center jewel peak
  """
  bm = bmesh.new()
  n = len(pts)
  cx, cz = _centroid(pts)

  y_girdle_b = girdle_depth * 0.5
  y_girdle_f = -girdle_depth * 0.5
  y_pav = y_girdle_b + pavilion_depth
  y_star = y_girdle_f - crown_lower_height
  y_table = y_star - crown_upper_height

  pav_verts = [bm.verts.new((x, y_pav, z)) for x, z in _scale_pts(pts, pavilion_scale, (cx, cz))]
  back_verts = [bm.verts.new((x, y_girdle_b, z)) for x, z in pts]
  girdle_verts = [bm.verts.new((x, y_girdle_f, z)) for x, z in pts]
  star_verts = [bm.verts.new((x, y_star, z)) for x, z in _scale_pts(pts, star_scale, (cx, cz))]
  table_verts = [bm.verts.new((x, y_table, z)) for x, z in _scale_pts(pts, table_scale, (cx, cz))]
  apex = bm.verts.new((cx + apex_offset[0], y_table - apex_height, cz + apex_offset[1]))

  mat_base = 0
  mat_rim = 1
  mat_table = 2 if table_mat is not None else 0

  # Back pavilion cap + sloped pavilion skirt
  f_back = bm.faces.new(list(reversed(pav_verts)))
  f_back.material_index = mat_rim

  for i in range(n):
    j = (i + 1) % n
    f_pav = bm.faces.new([pav_verts[i], pav_verts[j], back_verts[j], back_verts[i]])
    f_pav.material_index = mat_rim

    # Girdle wall
    f_side = bm.faces.new([back_verts[i], back_verts[j], girdle_verts[j], girdle_verts[i]])
    f_side.material_index = mat_rim

    # Lower bezel facet (deep saturated tone)
    f_low = bm.faces.new([girdle_verts[i], girdle_verts[j], star_verts[j], star_verts[i]])
    f_low.material_index = mat_base

    # Upper star facet ring (alternating subtle highlight/base angle catch)
    f_hi = bm.faces.new([star_verts[i], star_verts[j], table_verts[j], table_verts[i]])
    f_hi.material_index = mat_table if i % 2 == 0 else mat_base

    # Raised table crown facets meeting at apex
    f_top = bm.faces.new([table_verts[i], table_verts[j], apex])
    f_top.material_index = mat_table

  obj = finalize_mesh_object(name, bm, material=base_mat, smooth=False)
  obj.data.materials.append(rim_mat)
  if table_mat is not None:
    obj.data.materials.append(table_mat)
  return obj


def _make_faceted_star_pyramid(
  name: str,
  pts: list[tuple[float, float]],
  base_mat: bpy.types.Material,
  crest_mat: bpy.types.Material,
  rim_mat: bpy.types.Material,
  *,
  girdle_depth: float = 0.14,
  pavilion_depth: float = 0.18,
  apex_height: float = 0.34,
) -> bpy.types.Object:
  """Build a double-sided sculpted 8-point star diamond pyramid with deep front & rear peaks."""
  bm = bmesh.new()
  n = len(pts)
  y_back = girdle_depth * 0.5
  y_front = -girdle_depth * 0.5

  back_verts = [bm.verts.new((x, y_back, z)) for x, z in pts]
  front_verts = [bm.verts.new((x, y_front, z)) for x, z in pts]
  mid_verts = [bm.verts.new((x * 0.58, y_front - apex_height * 0.42, z * 0.58)) for x, z in pts]
  apex_f = bm.verts.new((0.0, y_front - apex_height, 0.0))
  apex_b = bm.verts.new((0.0, y_back + pavilion_depth, 0.0))

  for i in range(n):
    j = (i + 1) % n
    f_pb = bm.faces.new([back_verts[j], back_verts[i], apex_b])
    f_pb.material_index = 2

    f_side = bm.faces.new([back_verts[i], back_verts[j], front_verts[j], front_verts[i]])
    f_side.material_index = 2

    f_low = bm.faces.new([front_verts[i], front_verts[j], mid_verts[j], mid_verts[i]])
    f_low.material_index = 1 if i % 2 == 0 else 0

    f_ray = bm.faces.new([mid_verts[i], mid_verts[j], apex_f])
    f_ray.material_index = 1 if i % 2 == 1 else 0

  obj = finalize_mesh_object(name, bm, material=base_mat, smooth=False)
  obj.data.materials.append(crest_mat)
  obj.data.materials.append(rim_mat)
  return obj


def _make_curved_crescent(
  name: str,
  base_mat: bpy.types.Material,
  crest_mat: bpy.types.Material,
  rim_mat: bpy.types.Material,
) -> bpy.types.Object:
  """Build a deeply sculpted twin-bevel amethyst crescent moon opening upper-right."""
  bm = bmesh.new()
  steps = 20
  start_deg = 64.0
  end_deg = 326.0
  outer_r = 0.43
  center_x = 0.04
  center_z = 0.0

  y_back_keel = 0.22
  y_back = 0.09
  y_girdle = -0.09
  y_shoulder = -0.20
  y_ridge = -0.34

  outer_b, inner_b, keel_b = [], [], []
  outer_f, inner_f, outer_s, inner_s, ridge = [], [], [], [], []

  for i in range(steps + 1):
    t = i / steps
    ang = math.radians(start_deg + (end_deg - start_deg) * t)
    bell = math.sin(math.pi * t) ** 0.82
    thickness = 0.032 + 0.26 * bell
    ox = center_x + math.cos(ang) * outer_r
    oz = center_z + math.sin(ang) * outer_r
    ir = outer_r - thickness
    ix = center_x + math.cos(ang) * ir
    iz = center_z + math.sin(ang) * ir
    mx = (ox + ix) * 0.5
    mz = (oz + iz) * 0.5
    osx = ox * 0.72 + mx * 0.28
    osz = oz * 0.72 + mz * 0.28
    isx = ix * 0.72 + mx * 0.28
    isz = iz * 0.72 + mz * 0.28

    depth_fac = 0.30 + 0.70 * bell
    outer_b.append(bm.verts.new((ox, y_back, oz)))
    inner_b.append(bm.verts.new((ix, y_back, iz)))
    keel_b.append(bm.verts.new((mx, y_back + (y_back_keel - y_back) * depth_fac, mz)))
    outer_f.append(bm.verts.new((ox, y_girdle, oz)))
    inner_f.append(bm.verts.new((ix, y_girdle, iz)))
    outer_s.append(bm.verts.new((osx, y_girdle + (y_shoulder - y_girdle) * depth_fac, osz)))
    inner_s.append(bm.verts.new((isx, y_girdle + (y_shoulder - y_girdle) * depth_fac, isz)))
    ridge.append(bm.verts.new((mx, y_girdle + (y_ridge - y_girdle) * depth_fac, mz)))

  for i in range(steps):
    j = i + 1
    bm.faces.new([keel_b[i], keel_b[j], outer_b[j], outer_b[i]]).material_index = 2
    bm.faces.new([inner_b[i], inner_b[j], keel_b[j], keel_b[i]]).material_index = 2
    bm.faces.new([outer_b[i], outer_b[j], outer_f[j], outer_f[i]]).material_index = 2
    bm.faces.new([inner_f[i], inner_f[j], inner_b[j], inner_b[i]]).material_index = 2
    bm.faces.new([outer_f[i], outer_f[j], outer_s[j], outer_s[i]]).material_index = 0
    bm.faces.new([outer_s[i], outer_s[j], ridge[j], ridge[i]]).material_index = 0
    bm.faces.new([ridge[i], ridge[j], inner_s[j], inner_s[i]]).material_index = 1
    bm.faces.new([inner_s[i], inner_s[j], inner_f[j], inner_f[i]]).material_index = 1

  for idx in (0, steps):
    bm.faces.new(
      [keel_b[idx], outer_b[idx], outer_f[idx], outer_s[idx], ridge[idx], inner_s[idx], inner_f[idx], inner_b[idx]]
    ).material_index = 2

  obj = finalize_mesh_object(name, bm, material=base_mat, smooth=False)
  obj.data.materials.append(crest_mat)
  obj.data.materials.append(rim_mat)
  return obj


def _fire_points() -> list[tuple[float, float]]:
  # Sharp angular faceted flame-diamond silhouette (reads clearly as flame without blobby curves)
  return [
    (0.0, 0.46),
    (0.11, 0.22),
    (0.24, 0.30),
    (0.28, 0.08),
    (0.41, -0.04),
    (0.30, -0.27),
    (0.14, -0.40),
    (0.0, -0.44),
    (-0.14, -0.40),
    (-0.30, -0.27),
    (-0.41, -0.04),
    (-0.28, 0.08),
    (-0.20, 0.27),
    (-0.10, 0.20),
  ]


def _fire_inner_flame_points() -> list[tuple[float, float]]:
  return [
    (0.0, 0.23),
    (0.09, 0.06),
    (0.18, -0.07),
    (0.10, -0.22),
    (0.0, -0.27),
    (-0.10, -0.22),
    (-0.18, -0.07),
    (-0.09, 0.06),
  ]


def _water_points() -> list[tuple[float, float]]:
  return [
    (0.0, 0.45),
    (0.13, 0.27),
    (0.25, 0.09),
    (0.34, -0.08),
    (0.35, -0.21),
    (0.26, -0.34),
    (0.12, -0.41),
    (0.0, -0.43),
    (-0.12, -0.41),
    (-0.26, -0.34),
    (-0.35, -0.21),
    (-0.34, -0.08),
    (-0.25, 0.09),
    (-0.13, 0.27),
  ]


def _wood_points() -> list[tuple[float, float]]:
  r = 0.44
  return [
    (math.cos(math.radians(90 - i * 60)) * r, math.sin(math.radians(90 - i * 60)) * r)
    for i in range(6)
  ]


def _light_points() -> list[tuple[float, float]]:
  pts: list[tuple[float, float]] = []
  for i in range(16):
    ang = math.pi * 0.5 - (i * math.pi) / 8.0
    r = 0.45 if i % 4 == 0 else (0.31 if i % 2 == 0 else 0.16)
    pts.append((math.cos(ang) * r, math.sin(ang) * r))
  return pts


def _heal_points() -> list[tuple[float, float]]:
  # Straight-edged geometric crystal-cut heart (matches light star & wood hex craft)
  return [
    (0.0, 0.20),
    (0.17, 0.38),
    (0.32, 0.34),
    (0.42, 0.16),
    (0.36, -0.04),
    (0.19, -0.24),
    (0.0, -0.42),
    (-0.19, -0.24),
    (-0.36, -0.04),
    (-0.42, 0.16),
    (-0.32, 0.34),
    (-0.17, 0.38),
  ]


def build_gems(out_dir: Path) -> list[tuple[str, int]]:
  results: list[tuple[str, int]] = []

  # 1. Fire — deep ruby geometric flame + subtle coral-amber inner crystal core
  clear_scene()
  fire_base = make_material("Mat_gem_fire_base", "#d44740", roughness=0.25, metallic=0.10)
  fire_rim = make_material("Mat_gem_fire_rim", "#7c2220", roughness=0.38, metallic=0.14)
  fire_table = make_material("Mat_gem_fire_table", "#e47260", roughness=0.20, metallic=0.08)
  fire_crest_mat = make_material(
    "Mat_gem_fire_crest",
    "#e8a16b",
    roughness=0.20,
    metallic=0.08,
    emissive_hex="#d46e42",
    emissive_strength=0.10,
  )
  fire_body = _make_faceted_gem_xz(
    "gem_fire_body",
    _fire_points(),
    fire_base,
    fire_rim,
    table_scale=0.60,
    star_scale=0.80,
    girdle_depth=0.15,
    pavilion_depth=0.20,
    crown_lower_height=0.09,
    crown_upper_height=0.11,
    apex_height=0.095,
    apex_offset=(-0.03, 0.04),
    table_mat=fire_table,
  )
  fire_crest = _make_faceted_gem_xz(
    "gem_fire_crest",
    _fire_inner_flame_points(),
    fire_crest_mat,
    fire_table,
    table_scale=0.52,
    star_scale=0.76,
    girdle_depth=0.06,
    pavilion_depth=0.04,
    crown_lower_height=0.045,
    crown_upper_height=0.055,
    apex_height=0.06,
    apex_offset=(-0.02, 0.03),
    table_mat=fire_crest_mat,
  )
  fire_crest.location.y = -0.255
  p = out_dir / "gem_fire.glb"
  results.append((p.name, export_objects_to_glb([fire_body, fire_crest], p)))

  # 2. Water — steel sapphire faceted teardrop
  clear_scene()
  water_base = make_material("Mat_gem_water_base", "#3f8cc7", roughness=0.24, metallic=0.11)
  water_rim = make_material("Mat_gem_water_rim", "#193f66", roughness=0.38, metallic=0.15)
  water_table = make_material("Mat_gem_water_table", "#89bfe6", roughness=0.19, metallic=0.08)
  water_body = _make_faceted_gem_xz(
    "gem_water_body",
    _water_points(),
    water_base,
    water_rim,
    table_scale=0.58,
    star_scale=0.81,
    girdle_depth=0.15,
    pavilion_depth=0.21,
    crown_lower_height=0.095,
    crown_upper_height=0.12,
    apex_height=0.12,
    apex_offset=(-0.03, 0.04),
    table_mat=water_table,
  )
  p = out_dir / "gem_water.glb"
  results.append((p.name, export_objects_to_glb([water_body], p)))

  # 3. Wood — deep emerald step-cut hexagon with chamfered inner ribs
  clear_scene()
  wood_base = make_material("Mat_gem_wood_base", "#3ca670", roughness=0.25, metallic=0.10)
  wood_rim = make_material("Mat_gem_wood_rim", "#174f32", roughness=0.38, metallic=0.14)
  wood_table = make_material("Mat_gem_wood_table", "#74ce9b", roughness=0.20, metallic=0.08)
  wood_ridge = make_material("Mat_gem_wood_ridge", "#246e48", roughness=0.32, metallic=0.14)
  wood_body = _make_faceted_gem_xz(
    "gem_wood_body",
    _wood_points(),
    wood_base,
    wood_rim,
    table_scale=0.60,
    star_scale=0.82,
    girdle_depth=0.16,
    pavilion_depth=0.22,
    crown_lower_height=0.10,
    crown_upper_height=0.125,
    apex_height=0.13,
    apex_offset=(-0.02, 0.02),
    table_mat=wood_table,
  )
  inner_hex_objs = []
  inner_r = 0.44 * 0.60
  y_ring = -0.08 - 0.10 - 0.125 - 0.005
  apex_vec = (-0.02, y_ring - 0.13, 0.02)

  def _make_segment_bar(
    bar_name: str,
    p1: tuple[float, float, float],
    p2: tuple[float, float, float],
    thickness: float,
  ) -> bpy.types.Object:
    from mathutils import Vector

    v1 = Vector(p1)
    v2 = Vector(p2)
    diff = v2 - v1
    mid = (v1 + v2) * 0.5
    quat = Vector((1.0, 0.0, 0.0)).rotation_difference(diff.normalized())
    bar = make_beveled_box(bar_name, (diff.length, thickness, thickness), (mid.x, mid.y, mid.z), wood_ridge, 0.003)
    bar.rotation_mode = "QUATERNION"
    bar.rotation_quaternion = quat
    return bar

  for i in range(6):
    a1 = math.radians(90 - i * 60)
    a2 = math.radians(90 - ((i + 1) % 6) * 60)
    p1 = (math.cos(a1) * inner_r, y_ring, math.sin(a1) * inner_r)
    p2 = (math.cos(a2) * inner_r, y_ring, math.sin(a2) * inner_r)
    inner_hex_objs.append(_make_segment_bar(f"gem_wood_facet_ring_{i}", p1, p2, 0.017))
    inner_hex_objs.append(_make_segment_bar(f"gem_wood_facet_rib_{i}", p1, apex_vec, 0.013))

  p = out_dir / "gem_wood.glb"
  results.append((p.name, export_objects_to_glb([wood_body, *inner_hex_objs], p)))

  # 4. Light — champagne gold 8-pointed star diamond pyramid
  clear_scene()
  light_base = make_material("Mat_gem_light_base", "#d8be6e", roughness=0.24, metallic=0.14)
  light_crest = make_material("Mat_gem_light_crest", "#f2e4ad", roughness=0.19, metallic=0.10)
  light_rim = make_material("Mat_gem_light_rim", "#78632d", roughness=0.38, metallic=0.18)
  light_body = _make_faceted_star_pyramid(
    "gem_light_body",
    _light_points(),
    light_base,
    light_crest,
    light_rim,
    girdle_depth=0.14,
    pavilion_depth=0.20,
    apex_height=0.34,
  )
  p = out_dir / "gem_light.glb"
  results.append((p.name, export_objects_to_glb([light_body], p)))

  # 5. Dark — royal amethyst twin-bevel crescent moon
  clear_scene()
  dark_base = make_material("Mat_gem_dark_base", "#8b5ec4", roughness=0.25, metallic=0.11)
  dark_crest = make_material("Mat_gem_dark_crest", "#c1a2e8", roughness=0.20, metallic=0.08)
  dark_rim = make_material("Mat_gem_dark_rim", "#3c2261", roughness=0.38, metallic=0.15)
  dark_body = _make_curved_crescent("gem_dark_body", dark_base, dark_crest, dark_rim)
  p = out_dir / "gem_dark.glb"
  results.append((p.name, export_objects_to_glb([dark_body], p)))

  # 6. Heal — geometric rose-quartz crystal heart
  clear_scene()
  heal_base = make_material("Mat_gem_heal_base", "#d06a89", roughness=0.24, metallic=0.10)
  heal_rim = make_material("Mat_gem_heal_rim", "#6b293f", roughness=0.38, metallic=0.14)
  heal_table = make_material("Mat_gem_heal_table", "#e8a5b9", roughness=0.19, metallic=0.08)
  heal_body = _make_faceted_gem_xz(
    "gem_heal_body",
    _heal_points(),
    heal_base,
    heal_rim,
    table_scale=0.58,
    star_scale=0.81,
    girdle_depth=0.15,
    pavilion_depth=0.20,
    crown_lower_height=0.095,
    crown_upper_height=0.12,
    apex_height=0.115,
    apex_offset=(-0.02, 0.04),
    table_mat=heal_table,
  )
  p = out_dir / "gem_heal.glb"
  results.append((p.name, export_objects_to_glb([heal_body], p)))

  # 7. Enhanced (+) corner badge
  clear_scene()
  gold_mat = make_material(
    "Mat_gem_plus_gold",
    "#dcc37a",
    roughness=0.24,
    metallic=0.52,
    emissive_hex="#bfa36f",
    emissive_strength=0.14,
  )
  ink_mat = make_material("Mat_gem_plus_ink", "#141a24", roughness=0.85, metallic=0.0)
  h_back = make_beveled_box("plus_outline_h", (0.25, 0.045, 0.115), (0.0, 0.02, 0.0), ink_mat, 0.012)
  v_back = make_beveled_box("plus_outline_v", (0.115, 0.045, 0.25), (0.0, 0.02, 0.0), ink_mat, 0.012)
  h_bar = make_beveled_box("plus_h", (0.20, 0.055, 0.065), (0.0, -0.012, 0.0), gold_mat, 0.012)
  v_bar = make_beveled_box("plus_v", (0.065, 0.055, 0.20), (0.0, -0.012, 0.0), gold_mat, 0.012)
  plus_path = out_dir / "gem_plus_mark.glb"
  results.append((plus_path.name, export_objects_to_glb([h_back, v_back, h_bar, v_bar], plus_path)))

  return results


if __name__ == "__main__":
  out = Path(__file__).resolve().parents[2] / "public" / "assets" / "models"
  for fname, sz in build_gems(out):
    print(f"BUILT {fname} ({sz} bytes)")
