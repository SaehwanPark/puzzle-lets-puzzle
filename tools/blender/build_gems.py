"""Build 6 stylized attribute gem GLBs + optional enhanced (+) badge."""

from __future__ import annotations

import math
from pathlib import Path

from common.export_glb import export_objects_to_glb
from common.materials import make_material
from common.scene import clear_scene, make_beveled_box, make_extruded_polygon_xz


def _scale_pts(
  pts: list[tuple[float, float]], scale: float, ox: float = 0.0, oz: float = 0.0
) -> list[tuple[float, float]]:
  return [(x * scale + ox, z * scale + oz) for x, z in pts]


def _fire_points() -> list[tuple[float, float]]:
  return [
    (0.0, 0.42),
    (0.14, 0.24),
    (0.28, 0.28),
    (0.38, 0.04),
    (0.35, -0.22),
    (0.20, -0.38),
    (0.0, -0.41),
    (-0.20, -0.38),
    (-0.35, -0.22),
    (-0.38, 0.04),
    (-0.24, 0.22),
    (-0.11, 0.14),
  ]


def _water_points() -> list[tuple[float, float]]:
  pts: list[tuple[float, float]] = [(0.0, 0.42)]
  pts.append((0.18, 0.18))
  for i in range(9):
    ang = math.radians(15 - i * (210 / 8))
    pts.append((math.cos(ang) * 0.34, -0.07 + math.sin(ang) * 0.33))
  pts.append((-0.18, 0.18))
  return pts


def _wood_points() -> list[tuple[float, float]]:
  return [
    (0.36, 0.34),
    (0.38, 0.06),
    (0.28, -0.18),
    (0.08, -0.34),
    (-0.18, -0.37),
    (-0.37, -0.33),
    (-0.38, -0.04),
    (-0.26, 0.20),
    (-0.04, 0.35),
    (0.18, 0.38),
  ]


def _light_points() -> list[tuple[float, float]]:
  pts: list[tuple[float, float]] = []
  for i in range(10):
    ang = math.pi * 0.5 - (i * math.pi) / 5.0
    r = 0.42 if i % 2 == 0 else 0.19
    pts.append((math.cos(ang) * r, math.sin(ang) * r))
  return pts


def _dark_points() -> list[tuple[float, float]]:
  # Crescent moon silhouette matching the moodboard purple crescent.
  pts: list[tuple[float, float]] = []
  for i in range(9):
    ang = math.radians(48 + i * (264 / 8))
    pts.append((0.05 + math.cos(ang) * 0.39, math.sin(ang) * 0.39))
  for i in range(7):
    ang = math.radians(300 - i * (240 / 6))
    pts.append((0.18 + math.cos(ang) * 0.26, math.sin(ang) * 0.27))
  return pts


def _heal_points() -> list[tuple[float, float]]:
  return [
    (0.0, 0.18),
    (0.14, 0.35),
    (0.30, 0.34),
    (0.40, 0.17),
    (0.37, -0.05),
    (0.22, -0.24),
    (0.0, -0.40),
    (-0.22, -0.24),
    (-0.37, -0.05),
    (-0.40, 0.17),
    (-0.30, 0.34),
    (-0.14, 0.35),
  ]


def build_gems(out_dir: Path) -> list[tuple[str, int]]:
  specs = [
    ("gem_fire", _fire_points(), "#ef4444", "#ffb09c", "#991b1b"),
    ("gem_water", _water_points(), "#2b9df4", "#a8e6ff", "#0f3c73"),
    ("gem_wood", _wood_points(), "#22c55e", "#b2f7c8", "#0d572a"),
    ("gem_light", _light_points(), "#facc15", "#fff4b0", "#9c6b00"),
    ("gem_dark", _dark_points(), "#9b5de5", "#e2c9ff", "#3b1566"),
    ("gem_heal", _heal_points(), "#f45d9b", "#ffc4de", "#7f1242"),
  ]

  results: list[tuple[str, int]] = []
  for name, pts, base_hex, crest_hex, rim_hex in specs:
    clear_scene()
    base_mat = make_material(f"Mat_{name}_base", base_hex, roughness=0.32, metallic=0.08)
    crest_mat = make_material(
      f"Mat_{name}_crest",
      crest_hex,
      roughness=0.22,
      metallic=0.06,
      emissive_hex=crest_hex,
      emissive_strength=0.14,
    )
    rim_mat = make_material(f"Mat_{name}_rim", rim_hex, roughness=0.52, metallic=0.12)

    body = make_extruded_polygon_xz(
      f"{name}_body",
      pts,
      depth=0.24,
      material=base_mat,
      bevel_width=0.045,
      bevel_segments=1,
      front_cap_scale=0.86,
      back_cap_scale=0.92,
    )
    crest = make_extruded_polygon_xz(
      f"{name}_crest",
      _scale_pts(pts, 0.56, 0.0, 0.02 if name != "gem_dark" else 0.0),
      depth=0.09,
      material=crest_mat,
      bevel_width=0.02,
      bevel_segments=1,
      front_cap_scale=0.72,
      back_cap_scale=1.0,
    )
    crest.location.y = -0.11

    back_bevel = make_extruded_polygon_xz(
      f"{name}_back",
      _scale_pts(pts, 1.04),
      depth=0.06,
      material=rim_mat,
      bevel_width=0.015,
      bevel_segments=1,
    )
    back_bevel.location.y = 0.09

    out_path = out_dir / f"{name}.glb"
    size = export_objects_to_glb([body, crest, back_bevel], out_path)
    results.append((out_path.name, size))

  # Optional enhanced (+) cross mark for future reuse
  clear_scene()
  gold_mat = make_material(
    "Mat_gem_plus_gold",
    "#fde047",
    roughness=0.24,
    metallic=0.6,
    emissive_hex="#facc15",
    emissive_strength=0.35,
  )
  h_bar = make_beveled_box("plus_h", (0.20, 0.05, 0.065), (0.0, 0.0, 0.0), gold_mat, 0.01)
  v_bar = make_beveled_box("plus_v", (0.065, 0.05, 0.20), (0.0, 0.0, 0.0), gold_mat, 0.01)
  plus_path = out_dir / "gem_plus_mark.glb"
  plus_size = export_objects_to_glb([h_bar, v_bar], plus_path)
  results.append((plus_path.name, plus_size))

  return results


if __name__ == "__main__":
  out = Path(__file__).resolve().parents[2] / "public" / "assets" / "models"
  for fname, sz in build_gems(out):
    print(f"BUILT {fname} ({sz} bytes)")
