"""Build enemy_z2_circuit_warden.glb — Zone 2 sleek obsidian/brass relay sentinel automaton."""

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
  make_tapered_blade,
)
from common.materials import make_material
from common.outline import add_outlines_to_parts
from common.scene import clear_scene, make_torus_ring


def _build_parts():
  obsidian = make_material("Mat_z2w_obsidian", "#181e28", roughness=0.26, metallic=0.80)
  gunmetal = make_material("Mat_z2w_gunmetal", "#2e3645", roughness=0.36, metallic=0.76)
  brass = make_material("Mat_z2w_brass", "#9e8758", roughness=0.32, metallic=0.80)
  copper = make_material("Mat_z2w_copper", "#8c5c39", roughness=0.36, metallic=0.78)
  core = make_material(
    "Mat_z2w_core",
    "#c99142",
    roughness=0.18,
    metallic=0.12,
    emissive_hex="#b87e32",
    emissive_strength=1.15,
  )

  parts = []
  # Grounded articulated armored legs
  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    parts.append((make_sculpted_plate(f"foot_{t}", (0.36, 0.54, 0.14), (side * 0.42, -0.05, 0.07), obsidian, bevel_width=0.03, arch_y=-0.03, taper_z=-0.22), "root"))
    parts.append((make_smooth_sphere(f"ankle_{t}", 0.115, (side * 0.42, 0.0, 0.20), brass, segments=18, rings=12), "root"))
    parts.append((make_lathe_profile(f"shin_{t}", [(0.135, 0.0), (0.17, 0.18), (0.205, 0.40), (0.16, 0.52)], 20, (side * 0.42, 0.0, 0.20), gunmetal, scale=(0.94, 1.08, 1.0)), "root"))
    parts.append((make_sculpted_plate(f"shin_guard_{t}", (0.16, 0.11, 0.40), (side * 0.42, -0.19, 0.44), brass, bevel_width=0.02, arch_y=-0.04, taper_z=0.20), "root"))
    parts.append((make_smooth_sphere(f"knee_{t}", 0.145, (side * 0.42, -0.09, 0.72), obsidian, segments=18, rings=12), "root"))
    parts.append((make_lathe_profile(f"thigh_{t}", [(0.15, 0.0), (0.19, 0.20), (0.21, 0.36)], 20, (side * 0.40, 0.0, 0.72), obsidian, scale=(0.96, 1.05, 1.0)), "root"))

  # Heavy machined reactor torso & vertical brass ribs
  parts.append((make_lathe_profile("pelvis", [(0.38, 0.0), (0.46, 0.14), (0.40, 0.24)], 22, (0.0, 0.0, 1.02), obsidian, scale=(1.12, 0.76, 1.0)), "body"))
  parts.append((make_lathe_profile("waist_drum", [(0.30, 0.0), (0.36, 0.20), (0.44, 0.38)], 22, (0.0, 0.0, 1.18), gunmetal, scale=(1.08, 0.78, 1.0)), "body"))
  parts.append((make_torus_ring("waist_ring", 0.39, 0.032, 28, 10, (0.0, 0.0, 1.38), brass, smooth=True), "body"))
  parts.append((make_sculpted_plate("torso_shell", (1.06, 0.62, 0.66), (0.0, -0.02, 1.78), obsidian, bevel_width=0.065, bevel_segments=3, arch_y=-0.10, taper_z=0.30), "body"))
  parts.append((make_sculpted_plate("chest_bezel_frame", (0.46, 0.18, 0.50), (0.0, -0.35, 1.78), brass, bevel_width=0.025, arch_y=-0.06, taper_z=0.18), "body"))
  parts.append((make_sculpted_plate("chest_core_slit", (0.14, 0.12, 0.36), (0.0, -0.42, 1.78), core, bevel_width=0.015), "body"))
  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    parts.append((make_sculpted_plate(f"chest_louvre_{t}", (0.16, 0.10, 0.38), (side * 0.32, -0.34, 1.78), copper, bevel_width=0.015, rotation=(0.0, side * -0.18, 0.0)), "body"))

  # Twin rear capacitor rods (compute coil/spark tips via exact Euler transform so zero gap)
  from mathutils import Euler, Vector

  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    base_pt = Vector((side * 0.38, 0.36, 1.72))
    rod_rot = (0.12, side * -0.12, 0.0)
    rot_m = Euler(rod_rot, "XYZ").to_matrix()
    coil_pt = base_pt + rot_m @ Vector((0.0, 0.0, 0.56))
    spark_pt = base_pt + rot_m @ Vector((0.0, 0.0, 1.04))
    parts.append((make_lathe_profile(f"cap_rod_{t}", [(0.085, 0.0), (0.10, 0.42), (0.075, 0.88), (0.115, 0.98)], 18, tuple(base_pt), copper, rotation=rod_rot), "body"))
    parts.append((make_torus_ring(f"cap_coil_{t}", 0.125, 0.022, 20, 8, tuple(coil_pt), brass, rotation=rod_rot, smooth=True), "body"))
    parts.append((make_smooth_sphere(f"cap_spark_{t}", 0.09, tuple(spark_pt), core, segments=16, rings=10), "body"))

  # Twin counter-rotating turbine flywheel shoulder gears
  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    bone = f"gear_{t}"
    gx = side * 0.78
    gz = 1.98
    parts.append((make_precision_gear(f"shoulder_gear_{t}", 0.44, 0.28, 0.11, 10, (gx, 0.26, gz), brass, tooth_depth=0.09, bevel_width=0.012), bone))
    parts.append((make_torus_ring(f"shoulder_ring_{t}", 0.30, 0.025, 24, 8, (gx, 0.26, gz), gunmetal, rotation=(math.radians(90), 0.0, 0.0), smooth=True), bone))

  # Sleek angular shoulder pauldrons & rail-emitter gauntlets
  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    bone = f"arm_{t}"
    parts.append((make_smooth_sphere(f"shoulder_hub_{t}", 0.20, (side * 0.70, -0.02, 1.88), gunmetal, segments=18, rings=12), "body"))
    parts.append((make_sculpted_plate(f"pauldron_{t}", (0.52, 0.56, 0.34), (side * 0.84, -0.02, 1.98), obsidian, bevel_width=0.045, arch_y=-0.08, taper_z=-0.26, rotation=(0.0, side * -0.34, 0.0)), "body"))
    parts.append((make_sculpted_plate(f"pauldron_trim_{t}", (0.56, 0.58, 0.08), (side * 0.88, -0.02, 1.84), brass, bevel_width=0.016, arch_y=-0.07, rotation=(0.0, side * -0.34, 0.0)), "body"))
    parts.append((make_lathe_profile(f"arm_up_{t}", [(0.135, 0.0), (0.16, 0.22), (0.14, 0.42)], 18, (side * 0.84, -0.04, 1.62), gunmetal, rotation=(0.24, side * -0.26, 0.0)), bone))
    parts.append((make_smooth_sphere(f"elbow_{t}", 0.145, (side * 0.98, -0.14, 1.48), brass, segments=16, rings=12), bone))
    parts.append((make_lathe_profile(f"arm_fore_{t}", [(0.15, 0.0), (0.20, 0.24), (0.155, 0.46)], 18, (side * 1.06, -0.24, 1.24), obsidian, rotation=(0.38, side * 0.12, 0.0)), bone))
    parts.append((make_tapered_blade(f"gauntlet_blade_{t}", [(0.0, -0.16), (0.11, 0.10), (0.0, 0.54), (-0.09, 0.10)], 0.025, 0.07, (side * 1.18, -0.34, 1.06), brass, rotation=(0.38, side * 0.12, 0.0)), bone))

  # Low-profile monolith sensor head with horizontal slit (no exaggerated eyes/mouth)
  parts.append((make_lathe_profile("neck", [(0.18, 0.0), (0.15, 0.16)], 18, (0.0, -0.04, 2.12), gunmetal), "head"))
  parts.append((make_sculpted_plate("head_cowl", (0.50, 0.44, 0.40), (0.0, -0.06, 2.40), obsidian, bevel_width=0.055, bevel_segments=3, arch_y=-0.08, taper_z=-0.18), "head"))
  parts.append((make_sculpted_plate("head_crest", (0.12, 0.48, 0.16), (0.0, -0.04, 2.66), brass, bevel_width=0.02, arch_y=-0.05), "head"))
  parts.append((make_tapered_blade("head_slit", [(-0.20, 0.0), (0.0, -0.028), (0.20, 0.0), (0.14, 0.028), (0.0, 0.008), (-0.14, 0.028)], 0.036, 0.055, (0.0, -0.30, 2.40), core), "head"))
  parts.append((make_swept_horn("head_antenna", [((0.0, 0.08, 2.66), 0.042), ((0.0, 0.14, 2.94), 0.024), ((0.0, 0.18, 3.16), 0.010)], brass, sides=10), "head"))

  return parts


def _author_clips(arm):
  z = ((0, 0, 0), (0, 0, 0), (1, 1, 1))
  add_nla_clip(
    arm,
    "Idle",
    [
      (1, {"body": z, "gear_l": z, "gear_r": z, "arm_l": z, "arm_r": z, "head": z}),
      (25, {"body": ((0, 0.07, 0), (0.025, 0, 0), (1.02, 0.985, 1.02)), "gear_l": ((0, 0, 0), (0, 3.14159, 0), (1, 1, 1)), "gear_r": ((0, 0, 0), (0, -3.14159, 0), (1, 1, 1)), "arm_l": ((0, 0.04, 0), (0.04, 0, 0.05), (1, 1, 1)), "arm_r": ((0, -0.04, 0), (-0.04, 0, -0.05), (1, 1, 1)), "head": ((0, 0.02, 0), (-0.03, 0.04, 0), (1, 1, 1))}),
      (49, {"body": z, "gear_l": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1)), "gear_r": ((0, 0, 0), (0, -6.28318, 0), (1, 1, 1)), "arm_l": z, "arm_r": z, "head": z}),
    ],
  )
  add_nla_clip(
    arm,
    "Telegraph",
    [
      (1, {"body": z, "gear_l": z, "gear_r": z, "arm_l": z, "arm_r": z, "head": z}),
      (9, {"body": ((-0.08, -0.04, 0), (-0.18, 0, 0.06), (1.06, 0.95, 1.04)), "gear_l": ((0, 0, 0), (0, 2.6, 0), (1.08, 1.08, 1.08)), "gear_r": ((0, 0, 0), (0, -2.6, 0), (1.08, 1.08, 1.08)), "arm_l": ((-0.06, 0.14, 0), (-0.24, 0, 0.34), (1.05, 1.05, 1.05)), "arm_r": ((0.06, 0.14, 0), (-0.24, 0, -0.34), (1.05, 1.05, 1.05)), "head": ((0, 0, 0), (-0.14, 0, 0), (1, 1, 1))}),
      (17, {"body": ((-0.10, -0.02, 0), (-0.22, 0, 0.08), (1.08, 0.93, 1.06)), "gear_l": ((0, 0, 0), (0, 4.8, 0), (1.12, 1.12, 1.12)), "gear_r": ((0, 0, 0), (0, -4.8, 0), (1.12, 1.12, 1.12)), "arm_l": ((-0.08, 0.18, 0), (-0.30, 0, 0.40), (1.06, 1.06, 1.06)), "arm_r": ((0.08, 0.18, 0), (-0.30, 0, -0.40), (1.06, 1.06, 1.06)), "head": ((0, 0, 0), (-0.18, -0.05, 0), (1, 1, 1))}),
      (25, {"body": z, "gear_l": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1)), "gear_r": ((0, 0, 0), (0, -6.28318, 0), (1, 1, 1)), "arm_l": z, "arm_r": z, "head": z}),
    ],
  )
  add_nla_clip(
    arm,
    "Hit",
    [
      (1, {"root": z, "body": z, "head": z, "arm_l": z, "arm_r": z}),
      (4, {"root": ((-0.22, 0.03, 0), (0, 0, -0.11), (1.07, 0.91, 1.04)), "body": ((-0.06, -0.04, 0), (-0.24, 0, -0.10), (1.04, 0.94, 1.03)), "head": ((0, 0, 0), (-0.26, 0.12, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0.20, 0, 0.28), (1, 1, 1)), "arm_r": ((0, 0, 0), (0.20, 0, -0.28), (1, 1, 1))}),
      (9, {"root": ((-0.08, 0, 0), (0, 0, -0.03), (0.97, 1.04, 0.98)), "body": ((0, 0.02, 0), (-0.08, 0, -0.03), (1, 1, 1)), "head": ((0, 0, 0), (-0.08, 0, 0), (1, 1, 1)), "arm_l": z, "arm_r": z}),
      (17, {"root": z, "body": z, "head": z, "arm_l": z, "arm_r": z}),
    ],
  )
  add_nla_clip(
    arm,
    "Defeat",
    [
      (1, {"root": z, "body": z, "gear_l": z, "gear_r": z, "arm_l": z, "arm_r": z, "head": z}),
      (12, {"root": ((-0.18, 0.06, 0), (0.10, 0, -0.20), (1.04, 0.95, 1.04)), "body": ((0, -0.12, 0), (-0.34, 0, -0.16), (1, 1, 1)), "gear_l": ((0, -0.16, 0), (0.3, 2.2, 0), (1, 1, 1)), "gear_r": ((0, -0.16, 0), (-0.3, -2.2, 0), (1, 1, 1)), "arm_l": ((0, -0.16, 0), (0.30, 0, 0.56), (1, 1, 1)), "arm_r": ((0, -0.16, 0), (0.30, 0, -0.56), (1, 1, 1)), "head": ((0, 0, 0), (-0.30, 0.22, 0), (1, 1, 1))}),
      (28, {"root": ((-0.34, -0.80, 0), (0.36, 0, -1.14), (0.94, 0.84, 0.94)), "body": ((0, -0.22, 0), (-0.30, 0, -0.24), (1, 1, 1)), "gear_l": ((0, -0.35, 0), (0.6, 3.8, 0), (0.92, 0.92, 0.92)), "gear_r": ((0, -0.35, 0), (-0.6, -3.8, 0), (0.92, 0.92, 0.92)), "arm_l": ((0, -0.28, 0), (0.50, 0, 0.78), (1, 1, 1)), "arm_r": ((0, -0.28, 0), (0.50, 0, -0.78), (1, 1, 1)), "head": ((0, -0.10, 0), (-0.26, 0.36, 0), (1, 1, 1))}),
      (37, {"root": ((-0.38, -0.94, 0), (0.42, 0, -1.26), (0.90, 0.78, 0.90)), "body": ((0, -0.26, 0), (-0.34, 0, -0.26), (1, 1, 1)), "gear_l": ((0, -0.40, 0), (0.7, 4.2, 0), (0.88, 0.88, 0.88)), "gear_r": ((0, -0.40, 0), (-0.7, -4.2, 0), (0.88, 0.88, 0.88)), "arm_l": ((0, -0.32, 0), (0.56, 0, 0.86), (1, 1, 1)), "arm_r": ((0, -0.32, 0), (0.56, 0, -0.86), (1, 1, 1)), "head": ((0, -0.12, 0), (-0.30, 0.42, 0), (1, 1, 1))}),
    ],
  )


def build_enemy_z2_circuit_warden(out_dir: Path) -> tuple[str, int]:
  clear_scene()
  arm = create_armature(
    "Arm_z2_circuit_warden",
    [
      ("root", (0.0, 0.0, 0.0), (0.0, 0.0, 0.84), None),
      ("body", (0.0, 0.0, 1.02), (0.0, 0.0, 2.08), "root"),
      ("head", (0.0, -0.06, 2.18), (0.0, -0.06, 2.86), "body"),
      ("gear_l", (-0.78, 0.26, 1.98), (-0.78, 0.26, 2.42), "body"),
      ("gear_r", (0.78, 0.26, 1.98), (0.78, 0.26, 2.42), "body"),
      ("arm_l", (-0.82, -0.04, 1.72), (-0.82, -0.04, 1.18), "body"),
      ("arm_r", (0.82, -0.04, 1.72), (0.82, -0.04, 1.18), "body"),
    ],
  )
  parts = add_outlines_to_parts(
    _build_parts(),
    thickness=0.012,
    skip_substrings=("glow", "core", "slit", "spark", "ring", "trim", "bezel", "coil", "louvre", "antenna", "crest"),
  )
  objects = attach_parts_to_bones(arm, parts)
  objects.append(make_speech_anchor(arm, (1.06, 0.0, 2.74), "head"))
  _author_clips(arm)

  out_path = out_dir / "enemy_z2_circuit_warden.glb"
  size = export_objects_to_glb(objects, out_path, export_animations=True, export_apply=False)
  return (out_path.name, size)
