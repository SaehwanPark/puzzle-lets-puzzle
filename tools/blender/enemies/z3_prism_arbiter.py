"""Build enemy_z3_prism_arbiter.glb — Zone 3 (11F/14F) hovering titanium & glass prism arbiter."""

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
  titanium = make_material("Mat_z3a_titanium", "#8e9db2", roughness=0.40, metallic=0.80)
  indigo = make_material("Mat_z3a_indigo", "#1b1d3d", roughness=0.34, metallic=0.68)
  platinum = make_material("Mat_z3a_platinum", "#dbeafe", roughness=0.20, metallic=0.95)
  prism_glass = make_material("Mat_z3a_prism", "#7aa7d6", roughness=0.08, metallic=0.22, alpha=0.82)
  core = make_material(
    "Mat_z3a_core",
    "#67e8f9",
    roughness=0.10,
    metallic=0.14,
    emissive_hex="#67e8f9",
    emissive_strength=1.28,
  )
  violet = make_material(
    "Mat_z3a_violet_spark",
    "#a78bfa",
    roughness=0.18,
    metallic=0.20,
    emissive_hex="#8b5cf6",
    emissive_strength=0.92,
  )

  cz = 1.72
  parts = []

  # Low floating magnetic anchor plate over the pedestal (no gears)
  parts.append((make_lathe_profile("base_anchor", [(0.52, 0.0), (0.60, 0.05), (0.42, 0.11), (0.18, 0.13)], 6, (0.0, 0.0, 0.0), indigo, crease_deg=35.0), "root"))
  parts.append((make_torus_ring("base_trim", 0.56, 0.018, 36, 8, (0.0, 0.0, 0.06), platinum, smooth=True), "root"))
  parts.append((make_torus_ring("base_glow_ring", 0.34, 0.013, 30, 8, (0.0, 0.0, 0.105), core, smooth=True), "root"))
  parts.append((make_lathe_profile("base_needle", [(0.075, 0.0), (0.04, 0.28), (0.012, 0.58)], 6, (0.0, 0.0, 0.10), titanium, crease_deg=32.0), "root"))

  # Central faceted glass prism diamond housing & glowing optical core
  parts.append((make_lathe_profile("prism_upper", [(0.44, 0.0), (0.36, 0.24), (0.16, 0.62), (0.016, 0.84)], 6, (0.0, 0.0, cz), prism_glass, rotation=(0.0, 0.0, math.pi / 6.0), crease_deg=28.0), "body"))
  parts.append((make_lathe_profile("prism_lower", [(0.016, -0.84), (0.16, -0.62), (0.36, -0.24), (0.44, 0.0)], 6, (0.0, 0.0, cz), prism_glass, rotation=(0.0, 0.0, math.pi / 6.0), crease_deg=28.0), "body"))
  parts.append((make_smooth_sphere("core_orb", 0.23, (0.0, 0.0, cz), core, segments=24, rings=16, scale=(1.0, 1.0, 1.24)), "body"))
  parts.append((make_torus_ring("core_band", 0.46, 0.024, 36, 10, (0.0, 0.0, cz), platinum, smooth=True), "body"))
  parts.append((make_torus_ring("core_band_v", 0.46, 0.014, 36, 8, (0.0, 0.0, cz + 0.20), violet, smooth=True), "body"))
  parts.append((make_torus_ring("core_band_v2", 0.46, 0.014, 36, 8, (0.0, 0.0, cz - 0.20), violet, smooth=True), "body"))

  # 6 angular deep-indigo & titanium caliper ribs gripping the crystal core
  for i in range(6):
    ang = (2.0 * math.pi * i) / 6.0
    rx = math.cos(ang) * 0.42
    ry = math.sin(ang) * 0.42
    mat = titanium if i % 2 == 0 else indigo
    parts.append((make_sculpted_plate(f"caliper_rib_{i}", (0.065, 0.14, 1.04), (rx, ry, cz), mat, bevel_width=0.012, arch_y=-0.04, rotation=(0.0, 0.0, ang)), "body"))

  # Outer brushed-platinum precision optical ring with engraved ticks
  tilt_out = (math.radians(78), math.radians(16), 0.0)
  parts.append((make_torus_ring("ring_outer_main", 1.04, 0.036, 52, 12, (0.0, 0.0, cz), titanium, rotation=tilt_out, smooth=True), "ring_outer"))
  parts.append((make_torus_ring("ring_outer_edge", 1.08, 0.014, 52, 8, (0.0, 0.0, cz), platinum, rotation=tilt_out, smooth=True), "ring_outer"))
  parts.append((make_torus_ring("ring_outer_glow", 0.995, 0.010, 48, 8, (0.0, 0.0, cz), core, rotation=tilt_out, smooth=True), "ring_outer"))
  from mathutils import Euler, Vector

  rot_out = Euler(tilt_out, "XYZ").to_matrix()
  for i in range(16):
    ang = (2.0 * math.pi * i) / 16.0
    is_major = i % 4 == 0
    local = Vector((math.cos(ang) * 1.11, math.sin(ang) * 1.11, 0.0))
    world = rot_out @ local + Vector((0.0, 0.0, cz))
    parts.append((make_sculpted_plate(f"ring_tick_{i}", (0.075 if is_major else 0.032, 0.09, 0.042), (world.x, world.y, world.z), platinum if is_major else violet, bevel_width=0.006, rotation=(tilt_out[0], tilt_out[1], tilt_out[2] + ang)), "ring_outer"))

  # Inner counter-rotating meridian arc frame
  tilt_in = (math.radians(18), math.radians(-32), 0.0)
  parts.append((make_torus_ring("ring_inner_main", 0.76, 0.028, 44, 10, (0.0, 0.0, cz), indigo, rotation=tilt_in, smooth=True), "ring_inner"))
  parts.append((make_torus_ring("ring_inner_trim", 0.79, 0.012, 44, 8, (0.0, 0.0, cz), platinum, rotation=tilt_in, smooth=True), "ring_inner"))

  # 6 sleek orbiting glass/titanium refraction blades
  for i in range(6):
    ang = (2.0 * math.pi * i) / 6.0 + math.radians(15)
    bx = math.cos(ang) * 1.24
    bz = cz + math.sin(ang) * 0.80
    by = 0.08 if i % 2 == 0 else -0.08
    parts.append((make_tapered_blade(f"shard_blade_{i}", [(0.0, -0.34), (0.12, 0.0), (0.0, 0.44), (-0.10, 0.0)], 0.022, 0.068, (bx, by, bz), indigo if i % 2 == 0 else titanium, rotation=(0.0, -ang + math.pi * 0.5, 0.0)), "vanes"))
    parts.append((make_tapered_blade(f"shard_inlay_{i}", [(0.0, -0.18), (0.048, 0.0), (0.0, 0.24), (-0.048, 0.0)], 0.032, 0.082, (bx, by, bz), core if i % 2 == 0 else violet, rotation=(0.0, -ang + math.pi * 0.5, 0.0)), "vanes"))

  return parts


def _author_clips(arm):
  z = ((0, 0, 0), (0, 0, 0), (1, 1, 1))
  add_nla_clip(
    arm,
    "Idle",
    [
      (1, {"body": z, "ring_outer": z, "ring_inner": z, "vanes": z}),
      (25, {"body": ((0, 0.14, 0), (0, 0.42, 0), (1.02, 1.02, 1.02)), "ring_outer": ((0, 0.10, 0), (0.28, 3.14159, 0.16), (1, 1, 1)), "ring_inner": ((0, 0.10, 0), (-0.36, -3.14159, 0.18), (1, 1, 1)), "vanes": ((0, 0.16, 0), (0, 1.5708, 0), (1.03, 1.03, 1.03))}),
      (49, {"body": z, "ring_outer": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1)), "ring_inner": ((0, 0, 0), (0, -6.28318, 0), (1, 1, 1)), "vanes": ((0, 0, 0), (0, 3.14159, 0), (1, 1, 1))}),
    ],
  )
  add_nla_clip(
    arm,
    "Telegraph",
    [
      (1, {"body": z, "ring_outer": z, "ring_inner": z, "vanes": z}),
      (10, {"body": ((0, 0.22, 0), (-0.12, 0.7, 0), (1.09, 1.09, 1.09)), "ring_outer": ((0, 0.20, 0), (0.65, 2.3, 0.42), (1.15, 1.15, 1.15)), "ring_inner": ((0, 0.20, 0), (-0.85, -2.9, -0.34), (1.14, 1.14, 1.14)), "vanes": ((0, 0.24, 0), (0, 2.4, 0), (1.18, 1.18, 1.18))}),
      (18, {"body": ((0, 0.26, 0), (-0.16, 1.1, 0), (1.13, 1.13, 1.13)), "ring_outer": ((0, 0.24, 0), (0.95, 4.6, 0.55), (1.19, 1.19, 1.19)), "ring_inner": ((0, 0.24, 0), (-1.15, -4.8, -0.45), (1.17, 1.17, 1.17)), "vanes": ((0, 0.28, 0), (0, 4.3, 0), (1.22, 1.22, 1.22))}),
      (25, {"body": z, "ring_outer": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1)), "ring_inner": ((0, 0, 0), (0, -6.28318, 0), (1, 1, 1)), "vanes": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1))}),
    ],
  )
  add_nla_clip(
    arm,
    "Hit",
    [
      (1, {"root": z, "body": z, "ring_outer": z, "ring_inner": z, "vanes": z}),
      (4, {"root": ((-0.20, 0.04, 0), (0, 0, -0.10), (1.06, 0.92, 1.04)), "body": ((-0.08, -0.06, 0), (-0.26, 0, -0.14), (1.04, 0.94, 1.04)), "ring_outer": ((0, -0.08, 0), (0.4, -1.2, 0), (0.92, 0.92, 0.92)), "ring_inner": ((0, -0.04, 0), (-0.4, 1.4, 0), (0.94, 0.94, 0.94)), "vanes": ((0, -0.10, 0), (0, -0.8, 0), (0.88, 0.88, 0.88))}),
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


def build_enemy_z3_prism_arbiter(out_dir: Path) -> tuple[str, int]:
  clear_scene()
  arm = create_armature(
    "Arm_z3_prism_arbiter",
    [
      ("root", (0.0, 0.0, 0.0), (0.0, 0.0, 0.68), None),
      ("body", (0.0, 0.0, 1.72), (0.0, 0.0, 2.48), "root"),
      ("ring_outer", (0.0, 0.0, 1.72), (0.0, 0.0, 2.74), "body"),
      ("ring_inner", (0.0, 0.0, 1.72), (0.0, 0.0, 2.48), "body"),
      ("vanes", (0.0, 0.0, 1.72), (0.0, 0.0, 2.60), "body"),
    ],
  )
  parts = add_outlines_to_parts(
    _build_parts(),
    thickness=0.010,
    skip_substrings=("glow", "core", "prism", "ring", "trim", "band", "tick", "needle", "inlay", "spark"),
  )
  objects = attach_parts_to_bones(arm, parts)
  objects.append(make_speech_anchor(arm, (1.08, 0.0, 2.86), "body"))
  _author_clips(arm)

  out_path = out_dir / "enemy_z3_prism_arbiter.glb"
  size = export_objects_to_glb(objects, out_path, export_animations=True, export_apply=False)
  return (out_path.name, size)
