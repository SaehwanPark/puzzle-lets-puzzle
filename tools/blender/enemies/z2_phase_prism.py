"""Build enemy_z2_phase_prism.glb — Zone 2 hovering obsidian & brushed-brass gimbal sentinel."""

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
  obsidian = make_material("Mat_z2p_obsidian", "#181d27", roughness=0.22, metallic=0.80)
  steel = make_material("Mat_z2p_steel", "#2a313e", roughness=0.34, metallic=0.78)
  brass = make_material("Mat_z2p_brass", "#9e8758", roughness=0.32, metallic=0.80)
  bronze = make_material("Mat_z2p_bronze", "#645134", roughness=0.38, metallic=0.76)
  core = make_material(
    "Mat_z2p_core",
    "#c99142",
    roughness=0.18,
    metallic=0.12,
    emissive_hex="#b87e32",
    emissive_strength=1.15,
  )

  parts = []
  # Grounded low projection stabilizer disc (anchors silhouette over pedestal)
  parts.append((make_lathe_profile("base_disc", [(0.56, 0.0), (0.60, 0.04), (0.44, 0.09), (0.24, 0.11)], 28, (0.0, 0.0, 0.0), obsidian), "root"))
  parts.append((make_torus_ring("base_trim", 0.54, 0.022, 32, 8, (0.0, 0.0, 0.06), brass, smooth=True), "root"))
  parts.append((make_torus_ring("base_glow_ring", 0.34, 0.014, 28, 8, (0.0, 0.0, 0.095), core, smooth=True), "root"))
  parts.append((make_lathe_profile("base_needle", [(0.08, 0.0), (0.04, 0.24), (0.012, 0.52)], 16, (0.0, 0.0, 0.09), bronze), "root"))

  # Central sculpted octahedral prism reactor body
  parts.append((make_lathe_profile("prism_upper", [(0.42, 0.0), (0.34, 0.22), (0.14, 0.56), (0.015, 0.72)], 8, (0.0, 0.0, 1.56), obsidian, rotation=(0.0, 0.0, math.pi / 8)), "body"))
  parts.append((make_lathe_profile("prism_lower", [(0.015, -0.72), (0.14, -0.56), (0.34, -0.22), (0.42, 0.0)], 8, (0.0, 0.0, 1.56), obsidian, rotation=(0.0, 0.0, math.pi / 8)), "body"))
  parts.append((make_smooth_sphere("core_orb", 0.22, (0.0, 0.0, 1.56), core, segments=20, rings=14, scale=(1.0, 1.0, 1.15)), "body"))
  parts.append((make_torus_ring("core_band", 0.44, 0.030, 32, 10, (0.0, 0.0, 1.56), brass, smooth=True), "body"))
  parts.append((make_torus_ring("core_bezel_front", 0.16, 0.024, 24, 8, (0.0, -0.39, 1.56), brass, rotation=(math.radians(90), 0.0, 0.0), smooth=True), "body"))
  parts.append((make_smooth_sphere("eye_core", 0.115, (0.0, -0.40, 1.56), core, segments=18, rings=12, scale=(1.0, 0.45, 1.0)), "body"))

  # 4 radial machined brass ribs clamping the prism
  for i in range(4):
    ang = (math.pi * 0.5) * i + math.pi * 0.25
    rx = math.cos(ang) * 0.29
    ry = math.sin(ang) * 0.29
    parts.append((make_sculpted_plate(f"prism_rib_{i}", (0.08, 0.14, 0.92), (rx, ry, 1.56), bronze, bevel_width=0.015, arch_y=-0.04, rotation=(0.0, 0.0, ang)), "body"))

  # Outer rotating brushed-brass gimbal ring with degree ticks
  parts.append((make_torus_ring("gimbal_outer_ring", 0.96, 0.042, 44, 12, (0.0, 0.0, 1.56), brass, rotation=(math.radians(74), math.radians(18), 0.0), smooth=True), "ring_outer"))
  parts.append((make_torus_ring("gimbal_outer_inlay", 0.91, 0.014, 40, 8, (0.0, 0.0, 1.56), bronze, rotation=(math.radians(74), math.radians(18), 0.0), smooth=True), "ring_outer"))
  for i in range(12):
    ang = (2.0 * math.pi * i) / 12.0
    r = 0.99
    tx = math.cos(ang) * r
    tz = 1.56 + math.sin(ang) * r
    parts.append((make_sculpted_plate(f"outer_tick_{i}", (0.055 if i % 3 == 0 else 0.032, 0.085, 0.06), (tx, 0.0, tz), brass, bevel_width=0.008, rotation=(0.0, -ang, 0.0)), "ring_outer"))

  # Inner counter-rotating meridian gimbal ring
  parts.append((make_torus_ring("gimbal_inner_ring", 0.72, 0.032, 36, 10, (0.0, 0.0, 1.56), steel, rotation=(math.radians(16), math.radians(-28), 0.0), smooth=True), "ring_inner"))
  parts.append((make_torus_ring("gimbal_inner_trim", 0.755, 0.014, 36, 8, (0.0, 0.0, 1.56), brass, rotation=(math.radians(16), math.radians(-28), 0.0), smooth=True), "ring_inner"))
  for i in range(4):
    ang = (math.pi * 0.5) * i
    nx = math.cos(ang) * 0.72
    nz = 1.56 + math.sin(ang) * 0.72
    parts.append((make_smooth_sphere(f"inner_node_{i}", 0.062, (nx, 0.0, nz), brass, segments=14, rings=10), "ring_inner"))

  # 4 floating obsidian stabilizer blade-vanes orbiting the core
  for i in range(4):
    ang = (math.pi * 0.5) * i + math.radians(22)
    vx = math.cos(ang) * 1.18
    vz = 1.56 + math.sin(ang) * 0.72
    blade = make_tapered_blade(
      f"vane_blade_{i}",
      [(0.0, -0.34), (0.14, 0.0), (0.0, 0.42), (-0.12, 0.0)],
      0.025,
      0.075,
      (vx, 0.06 if i % 2 == 0 else -0.06, vz),
      obsidian,
      rotation=(0.0, -ang + math.pi * 0.5, 0.0),
    )
    parts.append((blade, "vanes"))
    tip = make_tapered_blade(
      f"vane_trim_{i}",
      [(0.0, -0.18), (0.055, 0.0), (0.0, 0.24), (-0.055, 0.0)],
      0.036,
      0.088,
      (vx, 0.06 if i % 2 == 0 else -0.06, vz),
      core,
      rotation=(0.0, -ang + math.pi * 0.5, 0.0),
    )
    parts.append((tip, "vanes"))

  return parts


def _author_clips(arm):
  z = ((0, 0, 0), (0, 0, 0), (1, 1, 1))
  add_nla_clip(
    arm,
    "Idle",
    [
      (1, {"body": z, "ring_outer": z, "ring_inner": z, "vanes": z}),
      (25, {"body": ((0, 0.12, 0), (0, 0.35, 0), (1.02, 1.02, 1.02)), "ring_outer": ((0, 0.08, 0), (0.25, 3.14159, 0.15), (1, 1, 1)), "ring_inner": ((0, 0.08, 0), (-0.35, -3.14159, 0.2), (1, 1, 1)), "vanes": ((0, 0.14, 0), (0, 1.57, 0), (1.03, 1.03, 1.03))}),
      (49, {"body": z, "ring_outer": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1)), "ring_inner": ((0, 0, 0), (0, -6.28318, 0), (1, 1, 1)), "vanes": ((0, 0, 0), (0, 3.14159, 0), (1, 1, 1))}),
    ],
  )
  add_nla_clip(
    arm,
    "Telegraph",
    [
      (1, {"body": z, "ring_outer": z, "ring_inner": z, "vanes": z}),
      (10, {"body": ((0, 0.20, 0), (-0.12, 0.6, 0), (1.08, 1.08, 1.08)), "ring_outer": ((0, 0.18, 0), (0.6, 2.2, 0.4), (1.14, 1.14, 1.14)), "ring_inner": ((0, 0.18, 0), (-0.8, -2.8, -0.3), (1.12, 1.12, 1.12)), "vanes": ((0, 0.22, 0), (0, 2.4, 0), (1.16, 1.16, 1.16))}),
      (18, {"body": ((0, 0.24, 0), (-0.18, 0.9, 0), (1.12, 1.12, 1.12)), "ring_outer": ((0, 0.22, 0), (0.9, 4.4, 0.5), (1.18, 1.18, 1.18)), "ring_inner": ((0, 0.22, 0), (-1.1, -4.6, -0.4), (1.16, 1.16, 1.16)), "vanes": ((0, 0.26, 0), (0, 4.2, 0), (1.2, 1.2, 1.2))}),
      (25, {"body": z, "ring_outer": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1)), "ring_inner": ((0, 0, 0), (0, -6.28318, 0), (1, 1, 1)), "vanes": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1))}),
    ],
  )
  add_nla_clip(
    arm,
    "Hit",
    [
      (1, {"root": z, "body": z, "ring_outer": z, "ring_inner": z, "vanes": z}),
      (4, {"root": ((-0.20, 0.04, 0), (0, 0, -0.10), (1.06, 0.92, 1.04)), "body": ((-0.08, -0.06, 0), (-0.28, 0, -0.14), (1.04, 0.94, 1.04)), "ring_outer": ((0, -0.08, 0), (0.4, -1.2, 0), (0.92, 0.92, 0.92)), "ring_inner": ((0, -0.04, 0), (-0.4, 1.4, 0), (0.94, 0.94, 0.94)), "vanes": ((0, -0.10, 0), (0, -0.8, 0), (0.88, 0.88, 0.88))}),
      (9, {"root": ((-0.06, 0, 0), (0, 0, -0.03), (0.97, 1.03, 0.98)), "body": ((0, 0.04, 0), (-0.08, 0, -0.04), (1, 1, 1)), "ring_outer": ((0, 0.04, 0), (0, 0.3, 0), (1.02, 1.02, 1.02)), "ring_inner": z, "vanes": z}),
      (17, {"root": z, "body": z, "ring_outer": z, "ring_inner": z, "vanes": z}),
    ],
  )
  add_nla_clip(
    arm,
    "Defeat",
    [
      (1, {"root": z, "body": z, "ring_outer": z, "ring_inner": z, "vanes": z}),
      (12, {"root": ((-0.16, 0.08, 0), (0.12, 0, -0.20), (1.04, 0.94, 1.04)), "body": ((0, -0.18, 0), (-0.36, 0.8, -0.20), (0.96, 0.96, 0.96)), "ring_outer": ((0, -0.32, 0), (0.8, 2.8, 0.4), (1.16, 1.16, 1.16)), "ring_inner": ((0, -0.24, 0), (-0.9, -3.2, -0.5), (0.84, 0.84, 0.84)), "vanes": ((0, -0.28, 0), (0.5, 2.2, 0), (1.26, 1.26, 1.26))}),
      (28, {"root": ((-0.26, -0.64, 0), (0.34, 0, -0.88), (0.92, 0.82, 0.92)), "body": ((0, -0.58, 0), (-0.42, 1.8, -0.35), (0.76, 0.76, 0.76)), "ring_outer": ((0, -0.78, 0), (1.2, 4.4, 0.7), (0.74, 0.74, 0.74)), "ring_inner": ((0, -0.72, 0), (-1.4, -4.6, -0.8), (0.62, 0.62, 0.62)), "vanes": ((0, -0.82, 0), (0.9, 3.8, 0), (0.68, 0.68, 0.68))}),
      (37, {"root": ((-0.30, -0.78, 0), (0.40, 0, -1.02), (0.88, 0.76, 0.88)), "body": ((0, -0.68, 0), (-0.48, 2.1, -0.40), (0.70, 0.70, 0.70)), "ring_outer": ((0, -0.90, 0), (1.35, 4.8, 0.8), (0.66, 0.66, 0.66)), "ring_inner": ((0, -0.84, 0), (-1.55, -5.0, -0.9), (0.56, 0.56, 0.56)), "vanes": ((0, -0.92, 0), (1.05, 4.2, 0), (0.60, 0.60, 0.60))}),
    ],
  )


def build_enemy_z2_phase_prism(out_dir: Path) -> tuple[str, int]:
  clear_scene()
  arm = create_armature(
    "Arm_z2_phase_prism",
    [
      ("root", (0.0, 0.0, 0.0), (0.0, 0.0, 0.65), None),
      ("body", (0.0, 0.0, 1.56), (0.0, 0.0, 2.28), "root"),
      ("ring_outer", (0.0, 0.0, 1.56), (0.0, 0.0, 2.52), "body"),
      ("ring_inner", (0.0, 0.0, 1.56), (0.0, 0.0, 2.28), "body"),
      ("vanes", (0.0, 0.0, 1.56), (0.0, 0.0, 2.40), "body"),
    ],
  )
  parts = add_outlines_to_parts(
    _build_parts(),
    thickness=0.011,
    skip_substrings=("glow", "eye", "core", "ring", "trim", "band", "bezel", "inlay", "tick", "needle", "node"),
  )
  objects = attach_parts_to_bones(arm, parts)
  objects.append(make_speech_anchor(arm, (1.02, 0.0, 2.66), "body"))
  _author_clips(arm)

  out_path = out_dir / "enemy_z2_phase_prism.glb"
  size = export_objects_to_glb(objects, out_path, export_animations=True, export_apply=False)
  return (out_path.name, size)
