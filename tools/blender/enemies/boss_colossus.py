"""Build enemy_boss_colossus.glb — 5F sleek high-poly crowned abyssal sovereign boss."""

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
  obsidian = make_material("Mat_boss_armor", "#22293a", roughness=0.28, metallic=0.76)
  iron = make_material("Mat_boss_dark", "#131722", roughness=0.40, metallic=0.72)
  gold = make_material("Mat_boss_gold", "#d4a24c", roughness=0.22, metallic=0.92)
  cape = make_material("Mat_boss_cape", "#4c1d38", roughness=0.68, metallic=0.14)
  horn = make_material("Mat_boss_horn", "#ded7c8", roughness=0.30, metallic=0.18)
  core = make_material(
    "Mat_boss_core",
    "#38bdf8",
    roughness=0.12,
    metallic=0.12,
    emissive_hex="#60a5fa",
    emissive_strength=1.65,
  )

  parts = []
  # Tall athletic armored legs grounded at Z=0
  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    parts.append((make_sculpted_plate(f"foot_{t}", (0.38, 0.54, 0.16), (side * 0.42, -0.05, 0.08), iron, bevel_width=0.03, arch_y=-0.03, taper_z=-0.24), "root"))
    parts.append((make_smooth_sphere(f"ankle_{t}", 0.12, (side * 0.42, 0.0, 0.22), gold, segments=20, rings=12), "root"))
    parts.append((make_lathe_profile(f"greave_{t}", [(0.14, 0.0), (0.175, 0.18), (0.215, 0.42), (0.17, 0.56)], 24, (side * 0.42, 0.0, 0.22), obsidian, scale=(0.94, 1.08, 1.0)), "root"))
    parts.append((make_sculpted_plate(f"greave_ridge_{t}", (0.15, 0.11, 0.44), (side * 0.42, -0.20, 0.48), gold, bevel_width=0.02, arch_y=-0.04, taper_z=0.22), "root"))
    parts.append((make_smooth_sphere(f"knee_{t}", 0.15, (side * 0.42, -0.09, 0.74), iron, segments=20, rings=12), "root"))
    parts.append((make_sculpted_plate(f"knee_plate_{t}", (0.22, 0.13, 0.24), (side * 0.42, -0.20, 0.77), gold, bevel_width=0.025, arch_y=-0.05, taper_z=0.30), "root"))
    parts.append((make_lathe_profile(f"thigh_{t}", [(0.16, 0.0), (0.20, 0.22), (0.215, 0.40)], 22, (side * 0.40, 0.0, 0.76), iron, scale=(0.96, 1.05, 1.0)), "root"))

  # Regal mantle / cape behind + layered waist tassets
  parts.append((make_lathe_profile("pelvis", [(0.40, 0.0), (0.49, 0.14), (0.42, 0.26)], 24, (0.0, 0.0, 1.06), iron, scale=(1.14, 0.72, 1.0)), "body"))
  parts.append((make_sculpted_plate("tabard", (0.34, 0.08, 0.76), (0.0, -0.32, 0.78), cape, bevel_width=0.02, arch_y=-0.05, taper_z=-0.26, rotation=(0.10, 0.0, 0.0)), "body"))
  parts.append((make_sculpted_plate("cape_back", (1.36, 0.12, 1.72), (0.0, 0.42, 1.24), cape, bevel_width=0.03, bevel_segments=3, arch_y=0.14, taper_z=-0.28, rotation=(0.16, 0.0, 0.0)), "body"))
  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    parts.append((make_sculpted_plate(f"tasset_{t}", (0.34, 0.10, 0.42), (side * 0.36, -0.26, 0.94), obsidian, bevel_width=0.025, arch_y=-0.05, taper_z=-0.22, rotation=(0.10, side * -0.20, 0.0)), "body"))

  # Broad sculpted armored cuirass & glowing rift core
  parts.append((make_lathe_profile("torso_abs", [(0.34, 0.0), (0.40, 0.22), (0.46, 0.42)], 24, (0.0, 0.0, 1.24), iron, scale=(1.12, 0.76, 1.0)), "body"))
  parts.append((make_sculpted_plate("torso_chest", (1.16, 0.66, 0.70), (0.0, -0.02, 1.88), obsidian, bevel_width=0.07, bevel_segments=3, arch_y=-0.12, taper_z=0.38), "body"))
  parts.append((make_sculpted_plate("chest_frame", (0.56, 0.18, 0.50), (0.0, -0.37, 1.88), gold, bevel_width=0.03, arch_y=-0.07, taper_z=0.22), "body"))
  parts.append((make_torus_ring("chest_bezel", 0.21, 0.034, 24, 12, (0.0, -0.44, 1.88), gold, rotation=(math.radians(90), 0.0, 0.0), smooth=True), "body"))
  parts.append((make_smooth_sphere("chest_core", 0.175, (0.0, -0.445, 1.88), core, segments=22, rings=16, scale=(1.0, 0.52, 1.18)), "body"))
  parts.append((make_sculpted_plate("collar", (0.90, 0.50, 0.22), (0.0, 0.0, 2.26), gold, bevel_width=0.03, arch_y=-0.08, taper_z=0.20), "body"))

  # Monumental tiered winged pauldrons
  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    parts.append((make_smooth_sphere(f"shoulder_joint_{t}", 0.22, (side * 0.74, -0.02, 1.98), iron, segments=20, rings=14), "body"))
    parts.append((make_sculpted_plate(f"pauldron_{t}", (0.64, 0.64, 0.42), (side * 0.88, -0.02, 2.08), obsidian, bevel_width=0.055, arch_y=-0.10, taper_z=-0.26, rotation=(0.0, side * -0.36, 0.0)), "body"))
    parts.append((make_sculpted_plate(f"pauldron_trim_{t}", (0.68, 0.66, 0.10), (side * 0.92, -0.02, 1.90), gold, bevel_width=0.02, arch_y=-0.09, rotation=(0.0, side * -0.36, 0.0)), "body"))
    parts.append((make_swept_horn(f"pauldron_wing_{t}", [((side * 0.94, 0.04, 2.18), 0.10), ((side * 1.18, 0.10, 2.48), 0.068), ((side * 1.32, 0.14, 2.82), 0.02)], gold, sides=12, flatten_x=0.52), "body"))

  # Precision floating halo ring + beveled diamond rift runes
  parts.append((make_torus_ring("halo_ring", 0.92, 0.048, 36, 12, (0.0, 0.46, 2.38), gold, rotation=(math.radians(90), 0.0, 0.0), smooth=True), "halo"))
  parts.append((make_torus_ring("halo_inner", 0.78, 0.022, 32, 8, (0.0, 0.46, 2.38), core, rotation=(math.radians(90), 0.0, 0.0), smooth=True), "halo"))
  for i in range(6):
    ang = (2.0 * math.pi * i) / 6.0
    rx = math.cos(ang) * 0.92
    rz = 2.38 + math.sin(ang) * 0.92
    parts.append((make_tapered_blade(f"halo_rune_{i}", [(0.0, 0.13), (0.08, 0.0), (0.0, -0.13), (-0.08, 0.0)], 0.03, 0.07, (rx, 0.46, rz), core), "halo"))

  # Left arm + colossal chamfered rift halberd / glaive
  parts.append((make_lathe_profile("arm_l_up", [(0.15, 0.0), (0.175, 0.24), (0.15, 0.48)], 20, (-0.88, -0.05, 1.78), iron, rotation=(0.34, -0.42, 0.0)), "arm_l"))
  parts.append((make_smooth_sphere("elbow_l", 0.15, (-1.08, -0.18, 1.88), gold, segments=18, rings=12), "arm_l"))
  parts.append((make_lathe_profile("arm_l_fore", [(0.15, 0.0), (0.20, 0.24), (0.175, 0.48)], 20, (-1.16, -0.22, 1.92), obsidian, rotation=(-0.48, -0.24, 0.0)), "arm_l"))
  parts.append((make_smooth_sphere("fist_l", 0.18, (-1.34, -0.38, 2.26), gold, segments=18, rings=12), "arm_l"))
  parts.append((make_lathe_profile("halberd_shaft", [(0.048, -1.16), (0.056, 0.0), (0.046, 0.54), (0.072, 0.68)], 18, (-1.34, -0.38, 2.28), iron, rotation=(0.10, -0.22, 0.0)), "arm_l"))
  parts.append((make_tapered_blade("halberd_blade", [(0.0, -0.18), (0.26, -0.04), (0.32, 0.28), (0.14, 0.72), (0.0, 1.04), (-0.12, 0.64), (-0.22, 0.18)], 0.024, 0.09, (-1.49, -0.40, 2.94), obsidian, rotation=(0.10, -0.22, 0.0)), "arm_l"))
  parts.append((make_tapered_blade("halberd_core", [(0.0, -0.08), (0.08, 0.18), (0.0, 0.76), (-0.08, 0.18)], 0.04, 0.105, (-1.49, -0.40, 2.96), core, rotation=(0.10, -0.22, 0.0)), "arm_l"))

  # Right articulated claw/gauntlet
  parts.append((make_lathe_profile("arm_r_up", [(0.15, 0.0), (0.175, 0.24), (0.15, 0.48)], 20, (0.82, -0.05, 1.86), iron, rotation=(0.24, 2.72, 0.0)), "arm_r"))
  parts.append((make_smooth_sphere("elbow_r", 0.15, (1.06, -0.18, 1.48), gold, segments=18, rings=12), "arm_r"))
  parts.append((make_lathe_profile("arm_r_fore", [(0.165, 0.0), (0.21, 0.24), (0.155, 0.46)], 20, (1.14, -0.28, 1.20), obsidian, rotation=(0.50, 0.18, 0.0)), "arm_r"))
  parts.append((make_smooth_sphere("fist_r", 0.19, (1.22, -0.44, 1.02), gold, segments=18, rings=12), "arm_r"))

  # Crowned horned sovereign helm
  parts.append((make_lathe_profile("neck", [(0.19, 0.0), (0.16, 0.16)], 20, (0.0, -0.04, 2.26), iron), "head"))
  parts.append((make_lathe_profile("head_dome", [(0.25, 0.0), (0.31, 0.20), (0.28, 0.40), (0.14, 0.56)], 24, (0.0, -0.06, 2.32), obsidian, scale=(0.98, 1.10, 1.0)), "head"))
  parts.append((make_sculpted_plate("head_visor", (0.48, 0.18, 0.24), (0.0, -0.31, 2.54), iron, bevel_width=0.03, arch_y=-0.07, taper_z=0.18), "head"))
  parts.append((make_tapered_blade("eye_slit", [(-0.20, 0.02), (0.0, -0.045), (0.20, 0.02), (0.14, 0.045), (0.0, 0.008), (-0.14, 0.045)], 0.045, 0.065, (0.0, -0.39, 2.55), core), "head"))
  parts.append((make_torus_ring("crown_band", 0.30, 0.038, 28, 10, (0.0, -0.06, 2.74), gold, smooth=True), "head"))
  for sx, h_sz in ((-0.26, 0.22), (-0.13, 0.29), (0.0, 0.42), (0.13, 0.29), (0.26, 0.22)):
    parts.append((make_tapered_blade(f"crown_pt_{sx}", [(-0.05, 0.0), (0.05, 0.0), (0.0, h_sz)], 0.03, 0.055, (sx, -0.30, 2.76), gold), "head"))
  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    parts.append((make_swept_horn(f"horn_{t}", [((side * 0.22, -0.06, 2.72), 0.088), ((side * 0.44, -0.04, 2.94), 0.065), ((side * 0.58, 0.04, 3.24), 0.038), ((side * 0.50, 0.12, 3.52), 0.014)], horn, sides=14, flatten_x=0.76), "head"))

  return parts


def _author_clips(arm):
  add_nla_clip(
    arm,
    "Idle",
    [
      (1, {"body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "halo": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
      (25, {"body": ((0, 0.09, 0), (0.035, 0, 0), (1.02, 0.985, 1.02)), "halo": ((0, 0.08, 0), (0, 3.14159, 0), (1.04, 1.04, 1.04)), "arm_l": ((0, 0.05, 0), (0, 0, 0.08), (1, 1, 1)), "arm_r": ((0, -0.04, 0), (-0.07, 0, -0.05), (1, 1, 1)), "head": ((0, 0.035, 0), (-0.04, 0.04, 0), (1, 1, 1))}),
      (49, {"body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "halo": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
    ],
  )
  add_nla_clip(
    arm,
    "Telegraph",
    [
      (1, {"body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "halo": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
      (10, {"body": ((-0.09, -0.04, 0), (-0.22, 0, 0.09), (1.06, 0.96, 1.05)), "halo": ((0, 0.14, 0), (0, 2.2, 0), (1.18, 1.18, 1.18)), "arm_l": ((-0.07, 0.20, 0), (-0.22, 0, 0.42), (1.06, 1.06, 1.06)), "arm_r": ((0, 0.12, 0), (0.42, 0, -0.26), (1.05, 1.05, 1.05)), "head": ((0, 0, 0), (-0.18, 0, 0), (1, 1, 1))}),
      (18, {"body": ((-0.11, -0.02, 0), (-0.26, 0, 0.11), (1.08, 0.94, 1.06)), "halo": ((0, 0.18, 0), (0, 4.4, 0), (1.24, 1.24, 1.24)), "arm_l": ((-0.09, 0.24, 0), (-0.28, 0, 0.46), (1.08, 1.08, 1.08)), "arm_r": ((0, 0.16, 0), (0.46, 0, -0.30), (1.06, 1.06, 1.06)), "head": ((0, 0, 0), (-0.22, -0.07, 0), (1, 1, 1))}),
      (25, {"body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "halo": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
    ],
  )
  add_nla_clip(
    arm,
    "Hit",
    [
      (1, {"root": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "halo": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
      (4, {"root": ((-0.24, 0.04, 0), (0, 0, -0.13), (1.08, 0.90, 1.05)), "body": ((-0.08, -0.05, 0), (-0.28, 0, -0.12), (1.04, 0.94, 1.03)), "halo": ((0, -0.10, 0), (0, -0.8, 0), (0.92, 0.92, 0.92)), "head": ((0, 0, 0), (-0.30, 0.14, 0), (1, 1, 1))}),
      (9, {"root": ((-0.10, 0, 0), (0, 0, -0.04), (0.97, 1.04, 0.98)), "body": ((0, 0.03, 0), (-0.10, 0, -0.04), (1, 1, 1)), "halo": ((0, 0.04, 0), (0, 0.3, 0), (1.03, 1.03, 1.03)), "head": ((0, 0, 0), (-0.10, 0, 0), (1, 1, 1))}),
      (17, {"root": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "halo": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
    ],
  )
  add_nla_clip(
    arm,
    "Defeat",
    [
      (1, {"root": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "halo": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
      (12, {"root": ((-0.20, 0.10, 0), (0.10, 0, -0.22), (1.05, 0.94, 1.04)), "body": ((0, -0.14, 0), (-0.38, 0, -0.18), (1, 1, 1)), "halo": ((0, 0.35, 0), (0.4, 2.2, 0), (1.25, 1.25, 1.25)), "arm_l": ((0, -0.20, 0), (0.30, 0, 0.65), (1, 1, 1)), "arm_r": ((0, -0.16, 0), (0.40, 0, -0.55), (1, 1, 1)), "head": ((0, 0, 0), (-0.35, 0.25, 0), (1, 1, 1))}),
      (28, {"root": ((-0.38, -0.88, 0), (0.38, 0, -1.20), (0.94, 0.84, 0.94)), "body": ((0, -0.24, 0), (-0.30, 0, -0.26), (1, 1, 1)), "halo": ((0, -0.75, 0), (1.0, 4.0, 0), (0.68, 0.68, 0.68)), "arm_l": ((0, -0.30, 0), (0.55, 0, 0.82), (1, 1, 1)), "arm_r": ((0, -0.28, 0), (0.50, 0, -0.72), (1, 1, 1)), "head": ((0, -0.10, 0), (-0.28, 0.38, 0), (1, 1, 1))}),
      (37, {"root": ((-0.42, -1.04, 0), (0.44, 0, -1.32), (0.90, 0.78, 0.90)), "body": ((0, -0.26, 0), (-0.34, 0, -0.28), (1, 1, 1)), "halo": ((0, -0.90, 0), (1.1, 4.3, 0), (0.58, 0.58, 0.58)), "arm_l": ((0, -0.34, 0), (0.62, 0, 0.88), (1, 1, 1)), "arm_r": ((0, -0.32, 0), (0.56, 0, -0.78), (1, 1, 1)), "head": ((0, -0.12, 0), (-0.32, 0.44, 0), (1, 1, 1))}),
    ],
  )


def build_enemy_boss_colossus(out_dir: Path) -> tuple[str, int]:
  clear_scene()
  arm = create_armature(
    "Arm_boss_colossus",
    [
      ("root", (0.0, 0.0, 0.0), (0.0, 0.0, 0.90), None),
      ("body", (0.0, 0.0, 1.04), (0.0, 0.0, 2.22), "root"),
      ("head", (0.0, -0.06, 2.28), (0.0, -0.06, 2.94), "body"),
      ("halo", (0.0, 0.46, 2.38), (0.0, 0.46, 2.98), "body"),
      ("arm_l", (-0.82, -0.05, 1.92), (-0.82, -0.05, 2.48), "body"),
      ("arm_r", (0.82, -0.05, 1.92), (0.82, -0.05, 1.32), "body"),
    ],
  )
  parts = add_outlines_to_parts(_build_parts(), thickness=0.014, skip_substrings=("glow", "eye", "core", "rune", "spark", "slit", "ring", "bezel", "trim", "band", "collar", "inner"))
  objects = attach_parts_to_bones(arm, parts)
  objects.append(make_speech_anchor(arm, (1.14, 0.0, 2.90), "head"))
  _author_clips(arm)

  out_path = out_dir / "enemy_boss_colossus.glb"
  size = export_objects_to_glb(objects, out_path, export_animations=True, export_apply=False)
  return (out_path.name, size)
