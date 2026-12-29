"""Build enemy_z3_veil_sentinel.glb — Zone 3 (12F/13F mid-boss) sleek titanium/indigo monolith sentinel."""

from __future__ import annotations

import math
from pathlib import Path

from common.anim import add_nla_clip, attach_parts_to_bones, create_armature, make_speech_anchor
from common.export_glb import export_objects_to_glb
from common.hi_poly import (
  make_lathe_profile,
  make_sculpted_plate,
  make_smooth_sphere,
  make_tapered_blade,
)
from common.materials import make_material
from common.outline import add_outlines_to_parts
from common.scene import clear_scene, make_torus_ring


def _build_parts():
  titanium = make_material("Mat_z3s_titanium", "#8e9db2", roughness=0.42, metallic=0.80)
  slate = make_material("Mat_z3s_slate", "#323b52", roughness=0.38, metallic=0.72)
  indigo = make_material("Mat_z3s_indigo", "#1b1d3d", roughness=0.30, metallic=0.74)
  platinum = make_material("Mat_z3s_platinum", "#dbeafe", roughness=0.20, metallic=0.95)
  prism_glass = make_material("Mat_z3s_prism", "#8cb6e0", roughness=0.08, metallic=0.22, alpha=0.82)
  core = make_material(
    "Mat_z3s_core",
    "#67e8f9",
    roughness=0.10,
    metallic=0.14,
    emissive_hex="#67e8f9",
    emissive_strength=1.28,
  )
  violet = make_material(
    "Mat_z3s_violet_spark",
    "#a78bfa",
    roughness=0.16,
    metallic=0.22,
    emissive_hex="#8b5cf6",
    emissive_strength=0.92,
  )

  parts = []
  # Grounded architectural greaves & angled base stabilizers
  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    parts.append((make_sculpted_plate(f"foot_{t}", (0.34, 0.56, 0.13), (side * 0.44, -0.04, 0.065), indigo, bevel_width=0.025, arch_y=-0.03, taper_z=-0.24), "root"))
    parts.append((make_lathe_profile(f"shin_{t}", [(0.13, 0.0), (0.16, 0.22), (0.195, 0.48), (0.15, 0.60)], 12, (side * 0.44, 0.0, 0.16), slate, scale=(0.90, 1.12, 1.0), crease_deg=34.0), "root"))
    parts.append((make_sculpted_plate(f"shin_vane_{t}", (0.12, 0.14, 0.46), (side * 0.44, -0.20, 0.44), platinum, bevel_width=0.015, arch_y=-0.04, taper_z=0.24), "root"))
    parts.append((make_smooth_sphere(f"knee_{t}", 0.13, (side * 0.44, -0.09, 0.78), titanium, segments=20, rings=12), "root"))
    parts.append((make_lathe_profile(f"thigh_{t}", [(0.14, 0.0), (0.18, 0.22), (0.20, 0.38)], 12, (side * 0.42, 0.0, 0.78), indigo, scale=(0.92, 1.06, 1.0), crease_deg=34.0), "root"))

  # Sleek angular monolith torso with central recessed glass prism core
  parts.append((make_lathe_profile("pelvis", [(0.36, 0.0), (0.44, 0.14), (0.38, 0.26)], 12, (0.0, 0.0, 1.08), indigo, scale=(1.14, 0.74, 1.0), crease_deg=34.0), "body"))
  parts.append((make_lathe_profile("waist_core", [(0.26, 0.0), (0.32, 0.18), (0.42, 0.38)], 16, (0.0, 0.0, 1.24), slate, scale=(1.06, 0.76, 1.0), crease_deg=36.0), "body"))
  parts.append((make_torus_ring("waist_trim", 0.38, 0.022, 32, 10, (0.0, 0.0, 1.44), platinum, smooth=True), "body"))
  parts.append((make_sculpted_plate("torso_shell", (1.12, 0.56, 0.72), (0.0, -0.02, 1.84), indigo, bevel_width=0.055, bevel_segments=3, arch_y=-0.10, taper_z=0.34), "body"))
  parts.append((make_sculpted_plate("torso_frame", (0.52, 0.18, 0.58), (0.0, -0.32, 1.84), titanium, bevel_width=0.022, arch_y=-0.06, taper_z=0.22), "body"))
  parts.append((make_tapered_blade("chest_prism", [(0.0, -0.24), (0.14, 0.0), (0.0, 0.28), (-0.14, 0.0)], 0.04, 0.14, (0.0, -0.40, 1.84), prism_glass), "body"))
  parts.append((make_smooth_sphere("chest_core", 0.11, (0.0, -0.42, 1.84), core, segments=18, rings=12, scale=(0.95, 0.65, 1.25)), "body"))
  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    parts.append((make_sculpted_plate(f"torso_rib_{t}", (0.14, 0.12, 0.44), (side * 0.34, -0.31, 1.84), platinum if side > 0 else titanium, bevel_width=0.014, rotation=(0.0, side * -0.20, 0.0)), "body"))
    parts.append((make_sculpted_plate(f"torso_violet_{t}", (0.05, 0.08, 0.32), (side * 0.48, -0.26, 1.84), violet, bevel_width=0.008, rotation=(0.0, side * -0.24, 0.0)), "body"))

  # Swept cathedral-like monolith shoulder armor plates & floating barrier blade wings
  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    bone = f"arm_{t}"
    parts.append((make_sculpted_plate(f"pauldron_{t}", (0.58, 0.56, 0.42), (side * 0.86, -0.02, 2.08), titanium, bevel_width=0.04, arch_y=-0.09, taper_z=-0.28, rotation=(0.0, side * -0.38, 0.0)), "body"))
    parts.append((make_sculpted_plate(f"pauldron_trim_{t}", (0.62, 0.58, 0.06), (side * 0.90, -0.02, 1.92), platinum, bevel_width=0.012, arch_y=-0.07, rotation=(0.0, side * -0.38, 0.0)), "body"))
    # Floating vertical barrier vanes behind shoulders (mid-boss silhouette)
    wing_bone = f"wing_{t}"
    parts.append((make_tapered_blade(f"wing_outer_{t}", [(0.0, -0.78), (0.18, -0.10), (0.0, 0.92), (-0.12, -0.10)], 0.028, 0.085, (side * 1.18, 0.30, 2.16), indigo, rotation=(0.0, side * -0.14, side * 0.10)), wing_bone))
    parts.append((make_tapered_blade(f"wing_inlay_{t}", [(0.0, -0.44), (0.055, -0.08), (0.0, 0.56), (-0.055, -0.08)], 0.036, 0.098, (side * 1.18, 0.30, 2.16), core, rotation=(0.0, side * -0.14, side * 0.10)), wing_bone))
    parts.append((make_tapered_blade(f"wing_sub_{t}", [(0.0, -0.52), (0.12, -0.06), (0.0, 0.62), (-0.08, -0.06)], 0.024, 0.066, (side * 1.48, 0.42, 1.96), titanium, rotation=(0.0, side * -0.22, side * 0.16)), wing_bone))
    # Articulated emitter forearms
    parts.append((make_lathe_profile(f"arm_up_{t}", [(0.13, 0.0), (0.15, 0.24), (0.13, 0.44)], 14, (side * 0.86, -0.04, 1.66), slate, rotation=(0.22, side * -0.24, 0.0)), bone))
    parts.append((make_smooth_sphere(f"elbow_{t}", 0.135, (side * 1.00, -0.14, 1.50), platinum, segments=16, rings=12), bone))
    parts.append((make_lathe_profile(f"arm_fore_{t}", [(0.14, 0.0), (0.19, 0.24), (0.14, 0.46)], 14, (side * 1.08, -0.24, 1.24), indigo, rotation=(0.38, side * 0.10, 0.0)), bone))
    parts.append((make_tapered_blade(f"arm_shield_{t}", [(0.0, -0.22), (0.14, 0.10), (0.0, 0.62), (-0.11, 0.10)], 0.026, 0.072, (side * 1.22, -0.34, 1.08), titanium, rotation=(0.38, side * 0.10, 0.0)), bone))

  # Sleek angular hood-crown monolith head with abstract horizontal optical visor (no face)
  parts.append((make_lathe_profile("neck", [(0.18, 0.0), (0.14, 0.18)], 14, (0.0, -0.04, 2.20), slate), "head"))
  parts.append((make_sculpted_plate("head_helm", (0.48, 0.46, 0.46), (0.0, -0.06, 2.50), indigo, bevel_width=0.05, bevel_segments=3, arch_y=-0.08, taper_z=-0.22), "head"))
  parts.append((make_tapered_blade("head_crest", [(0.0, -0.16), (0.075, 0.06), (0.0, 0.48), (-0.075, 0.06)], 0.03, 0.08, (0.0, -0.08, 2.86), platinum), "head"))
  parts.append((make_tapered_blade("head_slit", [(-0.21, 0.0), (0.0, -0.026), (0.21, 0.0), (0.14, 0.026), (0.0, 0.008), (-0.14, 0.026)], 0.034, 0.052, (0.0, -0.30, 2.50), core), "head"))

  # Rear geometric halo arc
  parts.append((make_torus_ring("halo_ring", 0.94, 0.020, 44, 10, (0.0, 0.40, 2.38), platinum, rotation=(math.radians(90), 0.0, 0.0), smooth=True), "body"))
  parts.append((make_torus_ring("halo_glow", 0.88, 0.011, 40, 8, (0.0, 0.40, 2.38), violet, rotation=(math.radians(90), 0.0, 0.0), smooth=True), "body"))

  return parts


def _author_clips(arm):
  z = ((0, 0, 0), (0, 0, 0), (1, 1, 1))
  add_nla_clip(
    arm,
    "Idle",
    [
      (1, {"body": z, "head": z, "arm_l": z, "arm_r": z, "wing_l": z, "wing_r": z}),
      (25, {"body": ((0, 0.08, 0), (0.022, 0, 0), (1.02, 0.985, 1.02)), "head": ((0, 0.03, 0), (-0.03, 0.04, 0), (1, 1, 1)), "arm_l": ((0, 0.05, 0), (0.04, 0, 0.04), (1, 1, 1)), "arm_r": ((0, -0.04, 0), (-0.04, 0, -0.04), (1, 1, 1)), "wing_l": ((0, 0.12, 0), (0, 0.08, -0.06), (1.02, 1.02, 1.02)), "wing_r": ((0, 0.12, 0), (0, -0.08, 0.06), (1.02, 1.02, 1.02))}),
      (49, {"body": z, "head": z, "arm_l": z, "arm_r": z, "wing_l": z, "wing_r": z}),
    ],
  )
  add_nla_clip(
    arm,
    "Telegraph",
    [
      (1, {"body": z, "head": z, "arm_l": z, "arm_r": z, "wing_l": z, "wing_r": z}),
      (9, {"body": ((-0.08, -0.04, 0), (-0.18, 0, 0.06), (1.06, 0.95, 1.04)), "head": ((0, 0, 0), (-0.16, 0, 0), (1, 1, 1)), "arm_l": ((-0.06, 0.16, 0), (-0.26, 0, 0.36), (1.06, 1.06, 1.06)), "arm_r": ((0.06, 0.16, 0), (-0.26, 0, -0.36), (1.06, 1.06, 1.06)), "wing_l": ((0.08, 0.20, 0), (0, -0.22, -0.24), (1.12, 1.12, 1.12)), "wing_r": ((-0.08, 0.20, 0), (0, 0.22, 0.24), (1.12, 1.12, 1.12))}),
      (17, {"body": ((-0.10, -0.02, 0), (-0.22, 0, 0.08), (1.08, 0.93, 1.06)), "head": ((0, 0, 0), (-0.20, -0.05, 0), (1, 1, 1)), "arm_l": ((-0.08, 0.20, 0), (-0.32, 0, 0.42), (1.08, 1.08, 1.08)), "arm_r": ((0.08, 0.20, 0), (-0.32, 0, -0.42), (1.08, 1.08, 1.08)), "wing_l": ((0.12, 0.24, 0), (0, -0.28, -0.30), (1.16, 1.16, 1.16)), "wing_r": ((-0.12, 0.24, 0), (0, 0.28, 0.30), (1.16, 1.16, 1.16))}),
      (25, {"body": z, "head": z, "arm_l": z, "arm_r": z, "wing_l": z, "wing_r": z}),
    ],
  )
  add_nla_clip(
    arm,
    "Hit",
    [
      (1, {"root": z, "body": z, "head": z, "arm_l": z, "arm_r": z, "wing_l": z, "wing_r": z}),
      (4, {"root": ((-0.22, 0.03, 0), (0, 0, -0.10), (1.07, 0.91, 1.04)), "body": ((-0.06, -0.04, 0), (-0.24, 0, -0.10), (1.04, 0.94, 1.03)), "head": ((0, 0, 0), (-0.26, 0.12, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0.20, 0, 0.28), (1, 1, 1)), "arm_r": ((0, 0, 0), (0.20, 0, -0.28), (1, 1, 1)), "wing_l": ((0, -0.10, 0), (0.18, 0, 0.22), (0.94, 0.94, 0.94)), "wing_r": ((0, -0.10, 0), (0.18, 0, -0.22), (0.94, 0.94, 0.94))}),
      (9, {"root": ((-0.08, 0, 0), (0, 0, -0.03), (0.97, 1.04, 0.98)), "body": ((0, 0.02, 0), (-0.08, 0, -0.03), (1, 1, 1)), "head": ((0, 0, 0), (-0.08, 0, 0), (1, 1, 1)), "arm_l": z, "arm_r": z, "wing_l": z, "wing_r": z}),
      (17, {"root": z, "body": z, "head": z, "arm_l": z, "arm_r": z, "wing_l": z, "wing_r": z}),
    ],
  )
  add_nla_clip(
    arm,
    "Defeat",
    [
      (1, {"root": z, "body": z, "head": z, "arm_l": z, "arm_r": z, "wing_l": z, "wing_r": z}),
      (12, {"root": ((-0.18, 0.06, 0), (0.10, 0, -0.20), (1.04, 0.95, 1.04)), "body": ((0, -0.12, 0), (-0.34, 0, -0.16), (1, 1, 1)), "head": ((0, 0, 0), (-0.30, 0.22, 0), (1, 1, 1)), "arm_l": ((0, -0.16, 0), (0.30, 0, 0.56), (1, 1, 1)), "arm_r": ((0, -0.16, 0), (0.30, 0, -0.56), (1, 1, 1)), "wing_l": ((0, -0.24, 0), (0.4, 0, 0.42), (0.90, 0.90, 0.90)), "wing_r": ((0, -0.24, 0), (0.4, 0, -0.42), (0.90, 0.90, 0.90))}),
      (28, {"root": ((-0.34, -0.80, 0), (0.36, 0, -1.14), (0.94, 0.84, 0.94)), "body": ((0, -0.22, 0), (-0.30, 0, -0.24), (1, 1, 1)), "head": ((0, -0.10, 0), (-0.26, 0.36, 0), (1, 1, 1)), "arm_l": ((0, -0.28, 0), (0.50, 0, 0.78), (1, 1, 1)), "arm_r": ((0, -0.28, 0), (0.50, 0, -0.78), (1, 1, 1)), "wing_l": ((0, -0.44, 0), (0.7, 0, 0.72), (0.78, 0.78, 0.78)), "wing_r": ((0, -0.44, 0), (0.7, 0, -0.72), (0.78, 0.78, 0.78))}),
      (37, {"root": ((-0.38, -0.94, 0), (0.42, 0, -1.26), (0.90, 0.78, 0.90)), "body": ((0, -0.26, 0), (-0.34, 0, -0.26), (1, 1, 1)), "head": ((0, -0.12, 0), (-0.30, 0.42, 0), (1, 1, 1)), "arm_l": ((0, -0.32, 0), (0.56, 0, 0.86), (1, 1, 1)), "arm_r": ((0, -0.32, 0), (0.56, 0, -0.86), (1, 1, 1)), "wing_l": ((0, -0.52, 0), (0.8, 0, 0.85), (0.72, 0.72, 0.72)), "wing_r": ((0, -0.52, 0), (0.8, 0, -0.85), (0.72, 0.72, 0.72))}),
    ],
  )


def build_enemy_z3_veil_sentinel(out_dir: Path) -> tuple[str, int]:
  clear_scene()
  arm = create_armature(
    "Arm_z3_veil_sentinel",
    [
      ("root", (0.0, 0.0, 0.0), (0.0, 0.0, 0.84), None),
      ("body", (0.0, 0.0, 1.08), (0.0, 0.0, 2.18), "root"),
      ("head", (0.0, -0.06, 2.24), (0.0, -0.06, 2.94), "body"),
      ("arm_l", (-0.86, -0.04, 1.76), (-0.86, -0.04, 1.18), "body"),
      ("arm_r", (0.86, -0.04, 1.76), (0.86, -0.04, 1.18), "body"),
      ("wing_l", (-1.18, 0.30, 2.16), (-1.18, 0.30, 2.86), "body"),
      ("wing_r", (1.18, 0.30, 2.16), (1.18, 0.30, 2.86), "body"),
    ],
  )
  parts = add_outlines_to_parts(
    _build_parts(),
    thickness=0.011,
    skip_substrings=("glow", "core", "slit", "prism", "ring", "trim", "inlay", "violet", "halo", "crest"),
  )
  objects = attach_parts_to_bones(arm, parts)
  objects.append(make_speech_anchor(arm, (1.12, 0.0, 2.86), "head"))
  _author_clips(arm)

  out_path = out_dir / "enemy_z3_veil_sentinel.glb"
  size = export_objects_to_glb(objects, out_path, export_animations=True, export_apply=False)
  return (out_path.name, size)
