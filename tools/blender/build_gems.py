"""Build 6 faceted attribute gem GLBs + optional dark-outlined enhanced (+) badge.

Silhouettes follow docs/reference/sheet1-art-bible.png (front orthographic view):
- Fire: faceted flame ruby with warm golden-orange inner flame crest
- Water: faceted teardrop sapphire with inner cyan crown
- Wood: faceted pointy-top hexagon emerald with beveled border and inner facet splits
- Light: faceted 8-pointed star diamond (longer cardinal rays)
- Dark: faceted purple crescent moon opening upper-right
- Heal: faceted pink heart with inner heart crown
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
  ox: float = 0.0,
  oz: float = 0.0,
) -> list[tuple[float, float]]:
  cx, cz = _centroid(pts) if center is None else center
  return [(cx + (x - cx) * scale + ox, cz + (z - cz) * scale + oz) for x, z in pts]


def _rotate_pts(pts: list[tuple[float, float]], deg: float) -> list[tuple[float, float]]:
  rad = math.radians(deg)
  ca, sa = math.cos(rad), math.sin(rad)
  return [(x * ca - z * sa, x * sa + z * ca) for x, z in pts]


def _make_faceted_gem_xz(
  name: str,
  pts: list[tuple[float, float]],
  base_mat: bpy.types.Material,
  rim_mat: bpy.types.Material,
  table_scale: float = 0.64,
  girdle_depth: float = 0.12,
  crown_height: float = 0.12,
  apex_height: float = 0.055,
  apex_offset: tuple[float, float] = (0.0, 0.0),
  table_mat: bpy.types.Material | None = None,
  use_apex_facets: bool = True,
) -> bpy.types.Object:
  """Build a single flat-shaded 2.5D faceted gem facing -Y in Blender (+Z in glTF).

  Uses distinct angled trapezoidal bezel facets around the perimeter and optional
  angled triangular crown facets meeting at a raised apex so 3-step cel shading
  reads clearly from the front orthographic camera.
  """
  bm = bmesh.new()
  n = len(pts)
  cx, cz = _centroid(pts)
  y_back = girdle_depth * 0.5
  y_girdle = -girdle_depth * 0.5
  y_table = y_girdle - crown_height

  back_verts = [bm.verts.new((x, y_back, z)) for x, z in pts]
  girdle_verts = [bm.verts.new((x, y_girdle, z)) for x, z in pts]
  table_pts = _scale_pts(pts, table_scale, center=(cx, cz))
  table_verts = [bm.verts.new((x, y_table, z)) for x, z in table_pts]

  # Material slot mapping: 0 = base, 1 = rim, 2 = table/crown (optional)
  mat_idx_base = 0
  mat_idx_rim = 1
  mat_idx_table = 2 if table_mat is not None else 0

  # Back cap (rim)
  f_back = bm.faces.new(list(reversed(back_verts)))
  f_back.material_index = mat_idx_rim

  # Girdle wall (rim) and angled crown bezel skirt (base)
  for i in range(n):
    j = (i + 1) % n
    f_side = bm.faces.new([back_verts[i], back_verts[j], girdle_verts[j], girdle_verts[i]])
    f_side.material_index = mat_idx_rim

    f_bezel = bm.faces.new([girdle_verts[i], girdle_verts[j], table_verts[j], table_verts[i]])
    f_bezel.material_index = mat_idx_base

  if use_apex_facets:
    apex = bm.verts.new((cx + apex_offset[0], y_table - apex_height, cz + apex_offset[1]))
    for i in range(n):
      j = (i + 1) % n
      f_top = bm.faces.new([table_verts[i], table_verts[j], apex])
      f_top.material_index = mat_idx_table
  else:
    f_top = bm.faces.new(table_verts)
    f_top.material_index = mat_idx_table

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
  girdle_depth: float = 0.11,
  apex_height: float = 0.21,
) -> bpy.types.Object:
  """Build a sharp flat-shaded star pyramid whose alternating ray halves catch cel bands."""
  bm = bmesh.new()
  n = len(pts)
  y_back = girdle_depth * 0.5
  y_girdle = -girdle_depth * 0.5

  back_verts = [bm.verts.new((x, y_back, z)) for x, z in pts]
  girdle_verts = [bm.verts.new((x, y_girdle, z)) for x, z in pts]
  apex = bm.verts.new((0.0, y_girdle - apex_height, 0.0))

  f_back = bm.faces.new(list(reversed(back_verts)))
  f_back.material_index = 2  # rim

  for i in range(n):
    j = (i + 1) % n
    f_side = bm.faces.new([back_verts[i], back_verts[j], girdle_verts[j], girdle_verts[i]])
    f_side.material_index = 2  # rim

    f_ray = bm.faces.new([girdle_verts[i], girdle_verts[j], apex])
    # Alternate light/base facets per ray side to echo the sheet's diamond star facets
    f_ray.material_index = 1 if i % 2 == 0 else 0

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
  """Build a clean faceted crescent moon opening upper-right (no concave apex artifact)."""
  bm = bmesh.new()
  steps = 12
  # Crescent spans 265 degrees, leaving an opening centered at +22 degrees (upper-right)
  start_deg = 66.0
  end_deg = 324.0
  outer_r = 0.42
  center_x = 0.04
  center_z = 0.0

  y_back = 0.06
  y_girdle = -0.06
  y_ridge = -0.20

  outer_back = []
  inner_back = []
  outer_front = []
  inner_front = []
  ridge_verts = []

  for i in range(steps + 1):
    t = i / steps
    ang = math.radians(start_deg + (end_deg - start_deg) * t)
    # Taper thickness smoothly to crisp horns at both ends (sin(pi * t))
    thickness = 0.03 + 0.25 * math.sin(math.pi * t) ** 0.85
    ox = center_x + math.cos(ang) * outer_r
    oz = center_z + math.sin(ang) * outer_r
    ir = outer_r - thickness
    ix = center_x + math.cos(ang) * ir
    iz = center_z + math.sin(ang) * ir
    mx = (ox + ix) * 0.5
    mz = (oz + iz) * 0.5

    outer_back.append(bm.verts.new((ox, y_back, oz)))
    inner_back.append(bm.verts.new((ix, y_back, iz)))
    outer_front.append(bm.verts.new((ox, y_girdle, oz)))
    inner_front.append(bm.verts.new((ix, y_girdle, iz)))
    # Ridge stands tallest along the fat belly and tapers down into the horn tips
    ridge_y = y_girdle + (y_ridge - y_girdle) * (0.25 + 0.75 * math.sin(math.pi * t))
    ridge_verts.append(bm.verts.new((mx, ridge_y, mz)))

  # Material slots: 0 = base, 1 = crest (inner facet strip), 2 = rim (back/walls)
  for i in range(steps):
    j = i + 1
    # Back quad
    f_b = bm.faces.new([inner_back[i], inner_back[j], outer_back[j], outer_back[i]])
    f_b.material_index = 2
    # Outer wall
    f_ow = bm.faces.new([outer_back[i], outer_back[j], outer_front[j], outer_front[i]])
    f_ow.material_index = 2
    # Inner wall
    f_iw = bm.faces.new([inner_front[i], inner_front[j], inner_back[j], inner_back[i]])
    f_iw.material_index = 2
    # Outer front bevel slope (base)
    f_of = bm.faces.new([outer_front[i], outer_front[j], ridge_verts[j], ridge_verts[i]])
    f_of.material_index = 0
    # Inner front bevel slope (crest highlights)
    f_if = bm.faces.new([ridge_verts[i], ridge_verts[j], inner_front[j], inner_front[i]])
    f_if.material_index = 1

  # Close horn caps
  for idx in (0, steps):
    f_cap = bm.faces.new([outer_back[idx], inner_back[idx], inner_front[idx], ridge_verts[idx], outer_front[idx]])
    f_cap.material_index = 2

  obj = finalize_mesh_object(name, bm, material=base_mat, smooth=False)
  obj.data.materials.append(crest_mat)
  obj.data.materials.append(rim_mat)
  return obj


def _fire_points() -> list[tuple[float, float]]:
  # Faceted flame ruby matching sheet1: tall peak slightly curved, right shoulder flame, faceted bottom
  return [
    (-0.04, 0.44),
    (0.08, 0.25),
    (0.20, 0.30),
    (0.26, 0.14),
    (0.39, 0.02),
    (0.36, -0.20),
    (0.18, -0.37),
    (0.0, -0.43),
    (-0.18, -0.37),
    (-0.36, -0.19),
    (-0.39, 0.02),
    (-0.26, 0.18),
    (-0.15, 0.29),
  ]


def _fire_inner_flame_points() -> list[tuple[float, float]]:
  return [
    (-0.02, 0.22),
    (0.07, 0.06),
    (0.14, 0.10),
    (0.20, -0.06),
    (0.15, -0.21),
    (0.0, -0.27),
    (-0.15, -0.21),
    (-0.20, -0.06),
    (-0.12, 0.08),
  ]


def _water_points() -> list[tuple[float, float]]:
  # Crisp faceted teardrop matching sheet1 WATER FRONT
  return [
    (0.0, 0.44),
    (0.17, 0.21),
    (0.31, -0.01),
    (0.35, -0.16),
    (0.25, -0.33),
    (0.0, -0.42),
    (-0.25, -0.33),
    (-0.35, -0.16),
    (-0.31, -0.01),
    (-0.17, 0.21),
  ]


def _wood_points() -> list[tuple[float, float]]:
  # Regular pointy-top hexagon matching sheet1 WOOD FRONT (no leaf silhouette)
  r = 0.43
  return [
    (math.cos(math.radians(90 - i * 60)) * r, math.sin(math.radians(90 - i * 60)) * r)
    for i in range(6)
  ]


def _light_points() -> list[tuple[float, float]]:
  # 8-pointed star diamond matching sheet1 LIGHT FRONT (longer cardinal rays)
  pts: list[tuple[float, float]] = []
  for i in range(16):
    ang = math.pi * 0.5 - (i * math.pi) / 8.0
    if i % 4 == 0:
      r = 0.44  # cardinal ray tip (N, E, S, W)
    elif i % 2 == 0:
      r = 0.31  # diagonal ray tip (NE, SE, SW, NW)
    else:
      r = 0.16  # inner valley notch
    pts.append((math.cos(ang) * r, math.sin(ang) * r))
  return pts


def _heal_points() -> list[tuple[float, float]]:
  # Symmetrical faceted heart matching sheet1 HEAL FRONT
  return [
    (0.0, 0.19),
    (0.13, 0.36),
    (0.29, 0.36),
    (0.41, 0.19),
    (0.38, -0.02),
    (0.22, -0.22),
    (0.0, -0.40),
    (-0.22, -0.22),
    (-0.38, -0.02),
    (-0.41, 0.19),
    (-0.29, 0.36),
    (-0.13, 0.36),
  ]


def build_gems(out_dir: Path) -> list[tuple[str, int]]:
  results: list[tuple[str, int]] = []

  # 1. Fire — flame ruby + bright warm yellow-orange inner flame crest
  clear_scene()
  fire_base = make_material("Mat_gem_fire_base", "#e53935", roughness=0.35, metallic=0.06)
  fire_rim = make_material("Mat_gem_fire_rim", "#8f1916", roughness=0.55, metallic=0.10)
  fire_table = make_material("Mat_gem_fire_table", "#f26b3a", roughness=0.30, metallic=0.05)
  fire_crest_mat = make_material(
    "Mat_gem_fire_crest",
    "#ffca3a",
    roughness=0.26,
    metallic=0.04,
    emissive_hex="#fb923c",
    emissive_strength=0.12,
  )
  fire_body = _make_faceted_gem_xz(
    "gem_fire_body",
    _fire_points(),
    fire_base,
    fire_rim,
    table_scale=0.66,
    girdle_depth=0.12,
    crown_height=0.11,
    apex_height=0.04,
    apex_offset=(-0.03, 0.04),
    table_mat=fire_table,
    use_apex_facets=True,
  )
  fire_crest = _make_faceted_gem_xz(
    "gem_fire_crest",
    _fire_inner_flame_points(),
    fire_crest_mat,
    fire_table,
    table_scale=0.55,
    girdle_depth=0.05,
    crown_height=0.05,
    apex_height=0.03,
    apex_offset=(-0.02, 0.03),
    table_mat=fire_crest_mat,
    use_apex_facets=True,
  )
  fire_crest.location.y = -0.175
  p = out_dir / "gem_fire.glb"
  results.append((p.name, export_objects_to_glb([fire_body, fire_crest], p)))

  # 2. Water — faceted teardrop sapphire
  clear_scene()
  water_base = make_material("Mat_gem_water_base", "#2b9df4", roughness=0.32, metallic=0.08)
  water_rim = make_material("Mat_gem_water_rim", "#0f3c73", roughness=0.52, metallic=0.12)
  water_table = make_material("Mat_gem_water_table", "#7fd8ff", roughness=0.24, metallic=0.05)
  water_body = _make_faceted_gem_xz(
    "gem_water_body",
    _water_points(),
    water_base,
    water_rim,
    table_scale=0.62,
    girdle_depth=0.12,
    crown_height=0.12,
    apex_height=0.065,
    apex_offset=(-0.03, 0.04),
    table_mat=water_table,
    use_apex_facets=True,
  )
  p = out_dir / "gem_water.glb"
  results.append((p.name, export_objects_to_glb([water_body], p)))

  # 3. Wood — faceted pointy-top hexagon emerald with beveled outer facets & crisp inner divisions
  clear_scene()
  wood_base = make_material("Mat_gem_wood_base", "#2ec956", roughness=0.34, metallic=0.08)
  wood_rim = make_material("Mat_gem_wood_rim", "#0f5c28", roughness=0.52, metallic=0.10)
  wood_table = make_material("Mat_gem_wood_table", "#7ef095", roughness=0.26, metallic=0.05)
  wood_ridge = make_material("Mat_gem_wood_ridge", "#1c8f3d", roughness=0.38, metallic=0.06)
  wood_pts = _wood_points()
  wood_body = _make_faceted_gem_xz(
    "gem_wood_body",
    wood_pts,
    wood_base,
    wood_rim,
    table_scale=0.66,
    girdle_depth=0.13,
    crown_height=0.13,
    apex_height=0.075,
    apex_offset=(-0.02, 0.02),
    table_mat=wood_table,
    use_apex_facets=True,
  )
  # Crisp subtle interior hex facet ring + true 3D radial edges sloping from ring to apex
  inner_hex_objs = []
  inner_r = 0.43 * 0.66
  y_ring = -0.065 - 0.13 - 0.004
  apex_vec = (-0.02, -0.065 - 0.13 - 0.075 - 0.004, 0.02)

  def _make_segment_bar(bar_name: str, p1: tuple[float, float, float], p2: tuple[float, float, float], thickness: float) -> bpy.types.Object:
    from mathutils import Vector

    v1 = Vector(p1)
    v2 = Vector(p2)
    diff = v2 - v1
    length = diff.length
    mid = (v1 + v2) * 0.5
    quat = Vector((1.0, 0.0, 0.0)).rotation_difference(diff.normalized())
    bar = make_beveled_box(bar_name, (length, thickness, thickness), (mid.x, mid.y, mid.z), wood_ridge, 0.0)
    bar.rotation_mode = "QUATERNION"
    bar.rotation_quaternion = quat
    return bar

  for i in range(6):
    a1 = math.radians(90 - i * 60)
    a2 = math.radians(90 - ((i + 1) % 6) * 60)
    p1 = (math.cos(a1) * inner_r, y_ring, math.sin(a1) * inner_r)
    p2 = (math.cos(a2) * inner_r, y_ring, math.sin(a2) * inner_r)
    inner_hex_objs.append(_make_segment_bar(f"gem_wood_facet_ring_{i}", p1, p2, 0.015))
    inner_hex_objs.append(_make_segment_bar(f"gem_wood_facet_rib_{i}", p1, apex_vec, 0.012))

  p = out_dir / "gem_wood.glb"
  results.append((p.name, export_objects_to_glb([wood_body, *inner_hex_objs], p)))

  # 4. Light — faceted 8-pointed star diamond
  clear_scene()
  light_base = make_material("Mat_gem_light_base", "#f5c518", roughness=0.30, metallic=0.14)
  light_crest = make_material("Mat_gem_light_crest", "#fff199", roughness=0.22, metallic=0.10)
  light_rim = make_material("Mat_gem_light_rim", "#9a6700", roughness=0.48, metallic=0.16)
  light_body = _make_faceted_star_pyramid(
    "gem_light_body",
    _light_points(),
    light_base,
    light_crest,
    light_rim,
    girdle_depth=0.11,
    apex_height=0.22,
  )
  p = out_dir / "gem_light.glb"
  results.append((p.name, export_objects_to_glb([light_body], p)))

  # 5. Dark — faceted purple crescent moon opening upper-right
  clear_scene()
  dark_base = make_material("Mat_gem_dark_base", "#8c46d9", roughness=0.34, metallic=0.10)
  dark_crest = make_material("Mat_gem_dark_crest", "#cda4ff", roughness=0.26, metallic=0.06)
  dark_rim = make_material("Mat_gem_dark_rim", "#3c1469", roughness=0.52, metallic=0.12)
  dark_body = _make_curved_crescent("gem_dark_body", dark_base, dark_crest, dark_rim)
  p = out_dir / "gem_dark.glb"
  results.append((p.name, export_objects_to_glb([dark_body], p)))

  # 6. Heal — faceted pink heart
  clear_scene()
  heal_base = make_material("Mat_gem_heal_base", "#f05396", roughness=0.32, metallic=0.08)
  heal_rim = make_material("Mat_gem_heal_rim", "#851544", roughness=0.52, metallic=0.10)
  heal_table = make_material("Mat_gem_heal_table", "#ffb0d2", roughness=0.24, metallic=0.05)
  heal_body = _make_faceted_gem_xz(
    "gem_heal_body",
    _heal_points(),
    heal_base,
    heal_rim,
    table_scale=0.64,
    girdle_depth=0.12,
    crown_height=0.12,
    apex_height=0.06,
    apex_offset=(-0.03, 0.04),
    table_mat=heal_table,
    use_apex_facets=True,
  )
  p = out_dir / "gem_heal.glb"
  results.append((p.name, export_objects_to_glb([heal_body], p)))

  # 7. Optional enhanced (+) corner badge with bold dark outline backing (sheet1 section 02)
  clear_scene()
  gold_mat = make_material(
    "Mat_gem_plus_gold",
    "#fde047",
    roughness=0.24,
    metallic=0.5,
    emissive_hex="#facc15",
    emissive_strength=0.28,
  )
  ink_mat = make_material("Mat_gem_plus_ink", "#1c232e", roughness=0.85, metallic=0.0)
  h_back = make_beveled_box("plus_outline_h", (0.25, 0.04, 0.115), (0.0, 0.02, 0.0), ink_mat, 0.01)
  v_back = make_beveled_box("plus_outline_v", (0.115, 0.04, 0.25), (0.0, 0.02, 0.0), ink_mat, 0.01)
  h_bar = make_beveled_box("plus_h", (0.20, 0.05, 0.065), (0.0, -0.01, 0.0), gold_mat, 0.01)
  v_bar = make_beveled_box("plus_v", (0.065, 0.05, 0.20), (0.0, -0.01, 0.0), gold_mat, 0.01)
  plus_path = out_dir / "gem_plus_mark.glb"
  plus_size = export_objects_to_glb([h_back, v_back, h_bar, v_bar], plus_path)
  results.append((plus_path.name, plus_size))

  return results


if __name__ == "__main__":
  out = Path(__file__).resolve().parents[2] / "public" / "assets" / "models"
  for fname, sz in build_gems(out):
    print(f"BUILT {fname} ({sz} bytes)")
