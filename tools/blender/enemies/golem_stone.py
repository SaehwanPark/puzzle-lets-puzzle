"""Build enemy_golem_stone.glb — 1F sleek high-poly basalt/titanium armored vanguard golem."""

from __future__ import annotations

import math
from pathlib import Path

from common.anim import add_nla_clip, attach_parts_to_bones, create_armature, make_speech_anchor
from common.export_glb import export_objects_to_glb
from common.hi_poly import (
  make_lathe_profile,
  make_sculpted_plate,
  make_smooth_sphere,
  make_swept_horn,
  make_tapered_blade,
)
from common.materials import make_material
from common.outline import add_outlines_to_parts
from common.scene import clear_scene, make_torus_ring


def _build_parts():
  armor = make_material("Mat_golem_armor", "#3e4552", roughness=0.46, metallic=0.58)
  slate = make_material("Mat_golem_dark", "#1a1f28", roughness=0.56, metallic=0.54)
  trim = make_material("Mat_golem_brass", "#9e8758", roughness=0.35, metallic=0.76)
  ceramic = make_material("Mat_golem_horn", "#b8bec8", roughness=0.40, metallic=0.20)
  grip = make_material("Mat_golem_cloth", "#262324", roughness=0.74, metallic=0.14)
  glow = make_material(
    "Mat_golem_core",
    "#d98245",
    roughness=0.20,
    metallic=0.10,
    emissive_hex="#c96f34",
    emissive_strength=1.15,
  )

  parts = []
  # Articulated sculpted legs grounded at Z=0
  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    parts.append((make_sculpted_plate(f"foot_{t}", (0.34, 0.48, 0.14), (side * 0.34, -0.05, 0.07), slate, bevel_width=0.03, arch_y=-0.03, taper_z=-0.22), "root"))
    parts.append((make_smooth_sphere(f"ankle_{t}", 0.11, (side * 0.34, 0.0, 0.18), trim, segments=20, rings=12), "root"))
    parts.append((make_lathe_profile(f"shin_{t}", [(0.13, 0.0), (0.155, 0.14), (0.185, 0.34), (0.15, 0.46)], 20, (side * 0.34, 0.0, 0.18), armor, scale=(0.95, 1.08, 1.0)), "root"))
    parts.append((make_sculpted_plate(f"shin_ridge_{t}", (0.14, 0.10, 0.34), (side * 0.34, -0.17, 0.39), trim, bevel_width=0.02, arch_y=-0.04, taper_z=0.18), "root"))
    parts.append((make_smooth_sphere(f"knee_{t}", 0.135, (side * 0.34, -0.09, 0.62), slate, segments=20, rings=12), "root"))
    parts.append((make_sculpted_plate(f"knee_cap_{t}", (0.20, 0.12, 0.18), (side * 0.34, -0.18, 0.64), trim, bevel_width=0.025, arch_y=-0.04, taper_z=0.25), "root"))
    parts.append((make_lathe_profile(f"thigh_{t}", [(0.145, 0.0), (0.175, 0.16), (0.19, 0.32), (0.15, 0.38)], 20, (side * 0.33, 0.0, 0.64), slate, scale=(0.96, 1.05, 1.0)), "root"))

  # Pelvis, waist piston core, sculpted V-taper torso
  parts.append((make_lathe_profile("pelvis", [(0.34, 0.0), (0.42, 0.11), (0.38, 0.22)], 24, (0.0, 0.0, 0.90), slate, scale=(1.12, 0.72, 1.0)), "body"))
  parts.append((make_sculpted_plate("fauld_c", (0.26, 0.10, 0.36), (0.0, -0.27, 0.80), armor, bevel_width=0.025, arch_y=-0.04, taper_z=0.35, rotation=(0.12, 0.0, 0.0)), "body"))
  parts.append((make_lathe_profile("waist_core", [(0.29, 0.0), (0.34, 0.18), (0.40, 0.34)], 24, (0.0, 0.0, 1.06), slate, scale=(1.12, 0.78, 1.0)), "body"))
  parts.append((make_sculpted_plate("torso_chest", (0.98, 0.56, 0.58), (0.0, -0.02, 1.56), armor, bevel_width=0.06, bevel_segments=3, arch_y=-0.10, taper_z=0.34), "body"))
  parts.append((make_sculpted_plate("chest_sternum", (0.48, 0.18, 0.42), (0.0, -0.32, 1.56), slate, bevel_width=0.03, arch_y=-0.06, taper_z=0.22), "body"))
  parts.append((make_torus_ring("chest_bezel", 0.18, 0.034, 24, 12, (0.0, -0.40, 1.56), trim, rotation=(math.radians(90), 0.0, 0.0), smooth=True), "body"))
  parts.append((make_smooth_sphere("chest_core", 0.145, (0.0, -0.405, 1.56), glow, segments=20, rings=14, scale=(1.0, 0.55, 1.0)), "body"))
  parts.append((make_sculpted_plate("collar_guard", (0.72, 0.42, 0.16), (0.0, 0.0, 1.88), trim, bevel_width=0.025, arch_y=-0.06, taper_z=0.14), "body"))

  # Swept dorsal vents & multi-layer curved pauldrons
  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    parts.append((make_swept_horn(f"dorsal_fin_{t}", [((side * 0.28, 0.24, 1.62), 0.11), ((side * 0.42, 0.34, 1.94), 0.08), ((side * 0.48, 0.40, 2.22), 0.025)], armor, sides=12, flatten_x=0.55), "body"))
    parts.append((make_smooth_sphere(f"shoulder_joint_{t}", 0.19, (side * 0.62, -0.02, 1.68), slate, segments=20, rings=14), "body"))
    parts.append((make_sculpted_plate(f"pauldron_a_{t}", (0.50, 0.52, 0.32), (side * 0.72, -0.01, 1.79), armor, bevel_width=0.05, arch_y=-0.09, taper_z=-0.26, rotation=(0.0, side * -0.34, 0.0)), "body"))
    parts.append((make_sculpted_plate(f"pauldron_trim_{t}", (0.54, 0.54, 0.09), (side * 0.76, -0.02, 1.65), trim, bevel_width=0.02, arch_y=-0.08, rotation=(0.0, side * -0.34, 0.0)), "body"))
    parts.append((make_swept_horn(f"pauldron_crest_{t}", [((side * 0.80, -0.02, 1.88), 0.075), ((side * 0.94, 0.02, 2.08), 0.045), ((side * 1.02, 0.05, 2.22), 0.015)], trim, sides=10, flatten_x=0.65), "body"))

  # Left arm + precision monolith war-mace
  parts.append((make_lathe_profile("arm_l_upper", [(0.125, 0.0), (0.145, 0.22), (0.125, 0.40)], 18, (-0.72, -0.04, 1.48), slate, rotation=(0.35, -0.45, 0.0)), "arm_l"))
  parts.append((make_smooth_sphere("elbow_l", 0.135, (-0.90, -0.14, 1.56), trim, segments=18, rings=12), "arm_l"))
  parts.append((make_lathe_profile("arm_l_fore", [(0.13, 0.0), (0.175, 0.22), (0.155, 0.44)], 20, (-0.96, -0.18, 1.58), armor, rotation=(-0.48, -0.26, 0.0)), "arm_l"))
  parts.append((make_smooth_sphere("fist_l", 0.16, (-1.12, -0.34, 1.94), slate, segments=18, rings=12, scale=(1.05, 1.0, 0.92)), "arm_l"))
  parts.append((make_lathe_profile("hammer_shaft", [(0.045, -0.78), (0.052, -0.40), (0.042, 0.20), (0.068, 0.56)], 16, (-1.12, -0.34, 2.02), grip, rotation=(0.12, -0.24, 0.0)), "arm_l"))
  parts.append((make_lathe_profile("hammer_head", [(0.20, -0.28), (0.28, -0.16), (0.28, 0.16), (0.20, 0.28)], 12, (-1.27, -0.38, 2.60), armor, rotation=(0.12, math.radians(90) - 0.24, 0.0)), "arm_l"))
  parts.append((make_torus_ring("hammer_glow_l", 0.19, 0.032, 20, 10, (-1.49, -0.38, 2.65), glow, rotation=(0.12, math.radians(90) - 0.24, 0.0), smooth=True), "arm_l"))
  parts.append((make_torus_ring("hammer_glow_r", 0.19, 0.032, 20, 10, (-1.05, -0.38, 2.55), glow, rotation=(0.12, math.radians(90) - 0.24, 0.0), smooth=True), "arm_l"))

  # Right articulated arm
  parts.append((make_lathe_profile("arm_r_upper", [(0.125, 0.0), (0.145, 0.22), (0.125, 0.40)], 18, (0.68, -0.04, 1.56), slate, rotation=(0.24, 2.75, 0.0)), "arm_r"))
  parts.append((make_smooth_sphere("elbow_r", 0.135, (0.88, -0.14, 1.24), trim, segments=18, rings=12), "arm_r"))
  parts.append((make_lathe_profile("arm_r_fore", [(0.145, 0.0), (0.18, 0.20), (0.135, 0.40)], 20, (0.94, -0.22, 1.00), armor, rotation=(0.48, 0.16, 0.0)), "arm_r"))
  parts.append((make_smooth_sphere("fist_r", 0.17, (1.02, -0.38, 0.88), slate, segments=18, rings=12, scale=(1.05, 1.0, 0.94)), "arm_r"))

  # Sculpted angular visor helm + swept curved ceramic horns
  parts.append((make_lathe_profile("neck", [(0.17, 0.0), (0.15, 0.14)], 18, (0.0, -0.04, 1.88), slate), "head"))
  parts.append((make_lathe_profile("head_dome", [(0.23, 0.0), (0.28, 0.18), (0.25, 0.36), (0.12, 0.48)], 24, (0.0, -0.06, 1.92), armor, scale=(0.98, 1.08, 1.0)), "head"))
  parts.append((make_sculpted_plate("head_visor", (0.44, 0.16, 0.20), (0.0, -0.28, 2.13), slate, bevel_width=0.028, arch_y=-0.06, taper_z=0.18), "head"))
  parts.append((make_tapered_blade("eye_slit", [(-0.17, 0.0), (0.0, -0.032), (0.17, 0.0), (0.12, 0.036), (0.0, 0.012), (-0.12, 0.036)], 0.04, 0.06, (0.0, -0.355, 2.13), glow), "head"))
  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    parts.append((make_swept_horn(f"horn_{t}", [((side * 0.20, -0.06, 2.26), 0.075), ((side * 0.36, -0.04, 2.42), 0.055), ((side * 0.46, 0.02, 2.66), 0.032), ((side * 0.42, 0.06, 2.86), 0.012)], ceramic, sides=12, flatten_x=0.78), "head"))

  return parts


def _author_clips(arm):
  add_nla_clip(
    arm,
    "Idle",
    [
      (1, {"body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
      (25, {"body": ((0, 0.06, 0), (0.025, 0, 0), (1.015, 0.985, 1.015)), "arm_l": ((0, 0.04, 0), (0.0, 0, 0.08), (1, 1, 1)), "arm_r": ((0, -0.03, 0), (-0.07, 0, -0.05), (1, 1, 1)), "head": ((0, 0.025, 0), (-0.035, 0.04, 0), (1, 1, 1))}),
      (49, {"body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
    ],
  )
  add_nla_clip(
    arm,
    "Telegraph",
    [
      (1, {"body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
      (10, {"body": ((-0.08, -0.05, 0), (-0.20, 0, 0.07), (1.05, 0.95, 1.03)), "arm_l": ((-0.06, 0.14, 0), (-0.26, 0, 0.38), (1.06, 1.06, 1.06)), "arm_r": ((0, 0.08, 0), (0.34, 0, -0.20), (1, 1, 1)), "head": ((0, 0, 0), (-0.16, 0, 0), (1, 1, 1))}),
      (16, {"body": ((-0.10, -0.04, 0), (-0.24, 0, 0.09), (1.07, 0.93, 1.04)), "arm_l": ((-0.08, 0.16, 0), (-0.32, 0, 0.44), (1.08, 1.08, 1.08)), "arm_r": ((0, 0.10, 0), (0.38, 0, -0.24), (1, 1, 1)), "head": ((0, 0, 0), (-0.18, -0.05, 0), (1, 1, 1))}),
      (25, {"body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
    ],
  )
  add_nla_clip(
    arm,
    "Hit",
    [
      (1, {"root": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
      (4, {"root": ((-0.22, 0.03, 0), (0, 0, -0.12), (1.08, 0.90, 1.05)), "body": ((-0.07, -0.04, 0), (-0.26, 0, -0.10), (1.04, 0.94, 1.03)), "head": ((0, 0, 0), (-0.32, 0.12, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0.22, 0, 0.30), (1, 1, 1))}),
      (9, {"root": ((-0.10, 0.0, 0), (0, 0, -0.04), (0.97, 1.04, 0.98)), "body": ((0, 0.02, 0), (-0.10, 0, -0.04), (1, 1, 1)), "head": ((0, 0, 0), (-0.12, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0.08, 0, 0.12), (1, 1, 1))}),
      (17, {"root": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
    ],
  )
  add_nla_clip(
    arm,
    "Defeat",
    [
      (1, {"root": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
      (10, {"root": ((-0.18, 0.06, 0), (0.08, 0, -0.18), (1.03, 0.96, 1.02)), "body": ((0, -0.10, 0), (-0.34, 0, -0.16), (1, 1, 1)), "arm_l": ((0, -0.14, 0), (0.24, 0, 0.52), (1, 1, 1)), "arm_r": ((0, -0.12, 0), (0.34, 0, -0.44), (1, 1, 1)), "head": ((0, 0, 0), (-0.32, 0.24, 0), (1, 1, 1))}),
      (26, {"root": ((-0.34, -0.78, 0), (0.35, 0, -1.16), (0.96, 0.88, 0.96)), "body": ((0, -0.18, 0), (-0.28, 0, -0.22), (1, 1, 1)), "arm_l": ((0, -0.24, 0), (0.48, 0, 0.72), (1, 1, 1)), "arm_r": ((0, -0.22, 0), (0.42, 0, -0.60), (1, 1, 1)), "head": ((0, -0.08, 0), (-0.25, 0.35, 0), (1, 1, 1))}),
      (37, {"root": ((-0.36, -0.92, 0), (0.42, 0, -1.26), (0.92, 0.82, 0.92)), "body": ((0, -0.20, 0), (-0.30, 0, -0.24), (1, 1, 1)), "arm_l": ((0, -0.28, 0), (0.55, 0, 0.78), (1, 1, 1)), "arm_r": ((0, -0.25, 0), (0.46, 0, -0.65), (1, 1, 1)), "head": ((0, -0.10, 0), (-0.28, 0.40, 0), (1, 1, 1))}),
    ],
  )


def build_enemy_golem_stone(out_dir: Path) -> tuple[str, int]:
  clear_scene()
  arm = create_armature(
    "Arm_golem_stone",
    [
      ("root", (0.0, 0.0, 0.0), (0.0, 0.0, 0.75), None),
      ("body", (0.0, 0.0, 0.88), (0.0, 0.0, 1.82), "root"),
      ("head", (0.0, -0.06, 1.88), (0.0, -0.06, 2.38), "body"),
      ("arm_l", (-0.64, -0.04, 1.62), (-0.64, -0.04, 2.12), "body"),
      ("arm_r", (0.64, -0.04, 1.62), (0.64, -0.04, 1.12), "body"),
    ],
  )
  parts = add_outlines_to_parts(_build_parts(), thickness=0.013, skip_substrings=("glow", "eye", "core", "rune", "spark", "slit", "ring", "bezel", "trim", "band", "collar"))
  objects = attach_parts_to_bones(arm, parts)
  objects.append(make_speech_anchor(arm, (0.95, 0.0, 2.36), "head"))
  _author_clips(arm)

  out_path = out_dir / "enemy_golem_stone.glb"
  size = export_objects_to_glb(objects, out_path, export_animations=True, export_apply=False)
  return (out_path.name, size)
