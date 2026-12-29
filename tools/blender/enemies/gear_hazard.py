"""Build enemy_gear_hazard.glb — 2F-4F sleek high-poly industrial turbine & clockwork sentinel."""

from __future__ import annotations

import math
from pathlib import Path

from common.anim import add_nla_clip, attach_parts_to_bones, create_armature, make_speech_anchor
from common.export_glb import export_objects_to_glb
from common.hi_poly import (
  make_lathe_profile,
  make_precision_gear,
  make_sculpted_plate,
  make_smooth_sphere,
  make_swept_horn,
)
from common.materials import make_material
from common.outline import add_outlines_to_parts
from common.scene import clear_scene, make_torus_ring


def _build_spoked_gear(prefix: str, outer_r: float, inner_r: float, thick: float, teeth: int, y: float, z: float, spokes: int, mat, bone: str):
  parts = [
    (make_precision_gear(f"{prefix}_wheel", outer_r, inner_r, thick, teeth, (0.0, y, z), mat, tooth_depth=0.13, bevel_width=0.014), bone),
  ]
  for i in range(spokes):
    ang = (2.0 * math.pi * i) / spokes
    sx = math.cos(ang) * (inner_r * 0.54)
    sz = z + math.sin(ang) * (inner_r * 0.54)
    parts.append((make_sculpted_plate(f"{prefix}_spoke_{i}", (inner_r * 0.96, thick * 0.65, 0.08), (sx, y, sz), mat, bevel_width=0.012, rotation=(0.0, -ang, 0.0)), bone))
  return parts


def _build_parts():
  slate = make_material("Mat_gear_slate", "#354052", roughness=0.32, metallic=0.72)
  iron = make_material("Mat_gear_iron", "#1b222e", roughness=0.42, metallic=0.78)
  brass = make_material("Mat_gear_brass", "#c9964a", roughness=0.24, metallic=0.90)
  amber = make_material("Mat_gear_amber", "#d97706", roughness=0.28, metallic=0.45)
  spark = make_material(
    "Mat_gear_spark",
    "#38bdf8",
    roughness=0.14,
    metallic=0.12,
    emissive_hex="#22d3ee",
    emissive_strength=1.55,
  )
  warn = make_material(
    "Mat_gear_eye",
    "#fbbf24",
    roughness=0.14,
    metallic=0.10,
    emissive_hex="#ef4444",
    emissive_strength=1.5,
  )

  parts = []
  # Precision hydraulic tripod base
  parts.append((make_lathe_profile("base_hub", [(0.62, 0.0), (0.58, 0.10), (0.44, 0.24), (0.28, 0.30)], 28, (0.0, 0.0, 0.0), iron), "root"))
  parts.append((make_torus_ring("base_ring", 0.50, 0.035, 28, 10, (0.0, 0.0, 0.16), brass, smooth=True), "root"))
  for i in range(3):
    ang = (2.0 * math.pi * i) / 3.0 + math.radians(30)
    lx = math.cos(ang) * 0.62
    ly = math.sin(ang) * 0.62
    parts.append((make_swept_horn(f"leg_strut_{i}", [((math.cos(ang) * 0.32, math.sin(ang) * 0.32, 0.26), 0.085), ((lx, ly, 0.10), 0.115)], slate, sides=12, flatten_x=1.2), "root"))
    parts.append((make_lathe_profile(f"leg_pad_{i}", [(0.16, 0.0), (0.14, 0.08), (0.08, 0.12)], 16, (lx, ly, 0.0), brass), "root"))

  # Central spherical/cylindrical turbine reactor housing
  parts.append((make_lathe_profile("stalk", [(0.26, 0.0), (0.19, 0.20), (0.22, 0.44), (0.30, 0.60)], 24, (0.0, 0.0, 0.26), iron), "body"))
  parts.append((make_torus_ring("stalk_collar", 0.25, 0.038, 24, 10, (0.0, 0.0, 0.56), brass, smooth=True), "body"))
  parts.append((make_lathe_profile("drum_shell", [(0.38, -0.44), (0.56, -0.26), (0.62, 0.0), (0.56, 0.26), (0.40, 0.44)], 28, (0.0, 0.0, 1.38), slate, scale=(1.04, 0.84, 1.0)), "body"))
  parts.append((make_torus_ring("warn_band", 0.635, 0.042, 32, 12, (0.0, 0.0, 1.18), amber, smooth=True), "body"))
  parts.append((make_torus_ring("upper_trim", 0.585, 0.036, 32, 12, (0.0, 0.0, 1.60), brass, smooth=True), "body"))
  parts.append((make_lathe_profile("drum_cap", [(0.42, 0.0), (0.34, 0.10), (0.18, 0.18)], 24, (0.0, 0.0, 1.80), brass), "body"))

  # Optical aperture lens facing -Y (front)
  parts.append((make_lathe_profile("eye_bezel", [(0.34, -0.06), (0.34, 0.08), (0.27, 0.14)], 28, (0.0, -0.47, 1.40), brass, rotation=(math.radians(90), 0.0, 0.0)), "head"))
  parts.append((make_torus_ring("eye_inner_ring", 0.24, 0.026, 28, 10, (0.0, -0.52, 1.40), iron, rotation=(math.radians(90), 0.0, 0.0), smooth=True), "head"))
  parts.append((make_smooth_sphere("eye_core", 0.20, (0.0, -0.505, 1.40), warn, segments=24, rings=16, scale=(1.0, 0.55, 1.0)), "head"))

  # True precision-toothed spoked gears (back halo + counter-rotating planetary gear)
  parts.extend(_build_spoked_gear("gear_back", 0.94, 0.72, 0.10, 14, 0.42, 1.42, 6, brass, "gear_main"))
  parts.extend(_build_spoked_gear("gear_front", 0.36, 0.24, 0.075, 8, -0.42, 1.76, 4, iron, "gear_sub"))

  # Twin high-voltage Tesla coil pylons with smooth insulators
  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    parts.append((make_swept_horn(f"arm_strut_{t}", [((side * 0.50, -0.02, 1.38), 0.08), ((side * 0.80, -0.08, 1.32), 0.07), ((side * 0.96, -0.10, 1.42), 0.09)], iron, sides=12), f"arm_{t}"))
    parts.append((make_lathe_profile(f"coil_body_{t}", [(0.11, 0.0), (0.145, 0.12), (0.11, 0.52), (0.15, 0.68), (0.07, 0.78)], 22, (side * 0.96, -0.10, 1.34), slate), f"arm_{t}"))
    for ri, rz in enumerate((1.50, 1.66, 1.82)):
      parts.append((make_torus_ring(f"coil_ring_{ri}_{t}", 0.175 - ri * 0.012, 0.028, 22, 10, (side * 0.96, -0.10, rz), brass, rotation=(math.radians(90), 0.0, 0.0), smooth=True), f"arm_{t}"))
    parts.append((make_smooth_sphere(f"coil_spark_{t}", 0.13, (side * 0.96, -0.10, 2.16), spark, segments=20, rings=14), f"arm_{t}"))

  # Top telemetry spire
  parts.append((make_lathe_profile("spire", [(0.065, 0.0), (0.042, 0.28), (0.022, 0.52)], 16, (0.0, 0.0, 1.98), iron), "head"))
  parts.append((make_smooth_sphere("spire_spark", 0.095, (0.0, 0.0, 2.52), spark, segments=18, rings=12), "head"))

  return parts


def _author_clips(arm):
  add_nla_clip(
    arm,
    "Idle",
    [
      (1, {"body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "gear_main": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "gear_sub": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
      (25, {"body": ((0, 0.08, 0), (0.035, 0, 0), (1.02, 0.985, 1.02)), "gear_main": ((0, 0, 0), (0, 3.14159, 0), (1, 1, 1)), "gear_sub": ((0, 0, 0), (0, -3.14159, 0), (1, 1, 1)), "arm_l": ((0, 0.05, 0), (0, 0, 0.08), (1, 1, 1)), "arm_r": ((0, -0.04, 0), (0, 0, -0.08), (1, 1, 1))}),
      (49, {"body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "gear_main": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1)), "gear_sub": ((0, 0, 0), (0, -6.28318, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
    ],
  )
  add_nla_clip(
    arm,
    "Telegraph",
    [
      (1, {"body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "gear_main": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
      (8, {"body": ((0, 0.14, 0), (0.12, 0, 0), (1.06, 1.05, 1.06)), "gear_main": ((0, 0, 0), (0, 2.2, 0), (1.1, 1.1, 1.1)), "arm_l": ((0, 0.12, 0), (0.28, 0, 0.22), (1.06, 1.12, 1.06)), "arm_r": ((0, 0.12, 0), (0.28, 0, -0.22), (1.06, 1.12, 1.06)), "head": ((0, 0, 0), (0, 0, 0), (1.16, 1.16, 1.16))}),
      (16, {"body": ((0, 0.16, 0), (-0.09, 0, 0.07), (1.08, 1.03, 1.08)), "gear_main": ((0, 0, 0), (0, 4.4, 0), (1.12, 1.12, 1.12)), "arm_l": ((0, 0.14, 0), (0.36, 0, 0.26), (1.08, 1.15, 1.08)), "arm_r": ((0, 0.14, 0), (0.36, 0, -0.26), (1.08, 1.15, 1.08)), "head": ((0, 0, 0), (0, 0, 0), (1.2, 1.2, 1.2))}),
      (25, {"body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "gear_main": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
    ],
  )
  add_nla_clip(
    arm,
    "Hit",
    [
      (1, {"root": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "gear_main": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
      (4, {"root": ((-0.20, 0.04, 0), (0, 0, -0.14), (1.09, 0.90, 1.06)), "body": ((-0.07, -0.05, 0), (-0.24, 0, -0.16), (1.04, 0.92, 1.04)), "gear_main": ((0, 0, 0), (0, -1.6, 0), (0.95, 0.95, 0.95)), "arm_l": ((0, -0.07, 0), (-0.22, 0, 0.36), (1, 1, 1)), "arm_r": ((0, -0.07, 0), (-0.22, 0, -0.36), (1, 1, 1))}),
      (9, {"root": ((-0.08, 0.0, 0), (0, 0, -0.04), (0.96, 1.05, 0.97)), "body": ((0, 0.04, 0), (-0.09, 0, -0.05), (1, 1, 1)), "gear_main": ((0, 0, 0), (0, 0.4, 0), (1.02, 1.02, 1.02)), "arm_l": ((0, 0, 0), (0, 0, 0.12), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, -0.12), (1, 1, 1))}),
      (17, {"root": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "gear_main": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
    ],
  )
  add_nla_clip(
    arm,
    "Defeat",
    [
      (1, {"root": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "gear_main": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
      (12, {"root": ((-0.12, 0.04, 0), (0.12, 0, -0.22), (1.04, 0.95, 1.04)), "body": ((0, -0.18, 0), (-0.42, 0, 0.25), (1, 1, 1)), "gear_main": ((0, -0.2, 0), (0.25, 2.4, 0), (1, 1, 1)), "arm_l": ((0, -0.24, 0), (0.35, 0, 0.72), (1, 1, 1)), "arm_r": ((0, -0.24, 0), (0.35, 0, -0.72), (1, 1, 1))}),
      (28, {"root": ((-0.26, -0.58, 0), (0.28, 0, -0.82), (0.94, 0.80, 0.94)), "body": ((0, -0.45, 0), (-0.30, 0, -0.35), (1, 1, 1)), "gear_main": ((0, -0.52, 0), (0.85, 3.8, 0), (0.95, 0.95, 0.95)), "arm_l": ((0, -0.42, 0), (0.5, 0, 1.08), (1, 1, 1)), "arm_r": ((0, -0.42, 0), (0.5, 0, -1.08), (1, 1, 1))}),
      (37, {"root": ((-0.30, -0.72, 0), (0.32, 0, -0.96), (0.90, 0.74, 0.90)), "body": ((0, -0.54, 0), (-0.36, 0, -0.40), (1, 1, 1)), "gear_main": ((0, -0.60, 0), (1.0, 4.1, 0), (0.92, 0.92, 0.92)), "arm_l": ((0, -0.50, 0), (0.56, 0, 1.18), (1, 1, 1)), "arm_r": ((0, -0.50, 0), (0.56, 0, -1.18), (1, 1, 1))}),
    ],
  )


def build_enemy_gear_hazard(out_dir: Path) -> tuple[str, int]:
  clear_scene()
  arm = create_armature(
    "Arm_gear_hazard",
    [
      ("root", (0.0, 0.0, 0.0), (0.0, 0.0, 0.65), None),
      ("body", (0.0, 0.0, 0.75), (0.0, 0.0, 1.85), "root"),
      ("head", (0.0, -0.20, 1.40), (0.0, -0.20, 1.95), "body"),
      ("gear_main", (0.0, 0.42, 1.42), (0.0, 0.42, 2.02), "body"),
      ("gear_sub", (0.0, -0.42, 1.76), (0.0, -0.42, 2.16), "body"),
      ("arm_l", (-0.62, -0.05, 1.34), (-0.62, -0.05, 1.94), "body"),
      ("arm_r", (0.62, -0.05, 1.34), (0.62, -0.05, 1.94), "body"),
    ],
  )
  parts = add_outlines_to_parts(_build_parts(), thickness=0.012, skip_substrings=("glow", "eye", "core", "rune", "spark", "ring", "bezel", "trim", "band", "collar", "strut"))
  objects = attach_parts_to_bones(arm, parts)
  objects.append(make_speech_anchor(arm, (0.98, 0.0, 2.46), "body"))
  _author_clips(arm)

  out_path = out_dir / "enemy_gear_hazard.glb"
  size = export_objects_to_glb(objects, out_path, export_animations=True, export_apply=False)
  return (out_path.name, size)
