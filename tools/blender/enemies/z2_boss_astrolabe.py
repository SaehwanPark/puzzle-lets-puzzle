"""Build enemy_z2_boss_astrolabe.glb — 10F Zone 2 boss: nested brass astrolabe & obsidian core."""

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


def _add_ring_ticks(parts: list, prefix: str, radius: float, count: int, center_z: float, major_mat, minor_mat, bone: str, tilt: tuple[float, float, float]) -> None:
  from mathutils import Euler, Vector

  rot = Euler(tilt, "XYZ").to_matrix()
  for i in range(count):
    ang = (2.0 * math.pi * i) / count
    is_major = i % (count // 4) == 0
    local = Vector((math.cos(ang) * radius, math.sin(ang) * radius, 0.0))
    world = rot @ local + Vector((0.0, 0.0, center_z))
    size = (0.085, 0.14, 0.07) if is_major else (0.036, 0.075, 0.048)
    mat = major_mat if is_major else minor_mat
    tick = make_sculpted_plate(
      f"{prefix}_tick_{i}",
      size,
      (world.x, world.y, world.z),
      mat,
      bevel_width=0.008,
      rotation=(tilt[0], tilt[1], tilt[2] + ang),
    )
    parts.append((tick, bone))


def _build_parts():
  obsidian = make_material("Mat_z2b_obsidian", "#12161f", roughness=0.18, metallic=0.84)
  dark_steel = make_material("Mat_z2b_steel", "#232a36", roughness=0.30, metallic=0.82)
  brass = make_material("Mat_z2b_brass", "#d4a657", roughness=0.20, metallic=0.94)
  brushed = make_material("Mat_z2b_brushed", "#a87e3c", roughness=0.30, metallic=0.90)
  copper = make_material("Mat_z2b_copper", "#8f542c", roughness=0.32, metallic=0.88)
  amber_core = make_material(
    "Mat_z2b_core",
    "#f59e0b",
    roughness=0.14,
    metallic=0.14,
    emissive_hex="#f59e0b",
    emissive_strength=1.22,
  )

  cz = 1.98
  parts = []

  # Monumental grounded plinth / gravitational anchor cradle
  parts.append((make_lathe_profile("anchor_base", [(0.84, 0.0), (0.88, 0.07), (0.68, 0.18), (0.48, 0.24), (0.34, 0.30)], 32, (0.0, 0.0, 0.0), obsidian), "root"))
  parts.append((make_torus_ring("anchor_trim_a", 0.80, 0.026, 36, 10, (0.0, 0.0, 0.09), brass, smooth=True), "root"))
  parts.append((make_torus_ring("anchor_trim_b", 0.56, 0.018, 32, 8, (0.0, 0.0, 0.20), brushed, smooth=True), "root"))
  parts.append((make_torus_ring("anchor_glow_ring", 0.42, 0.015, 28, 8, (0.0, 0.0, 0.26), amber_core, smooth=True), "root"))
  for i in range(4):
    ang = (math.pi * 0.5) * i + math.pi * 0.25
    fx = math.cos(ang) * 0.72
    fy = math.sin(ang) * 0.72
    parts.append((make_sculpted_plate(f"anchor_claw_{i}", (0.14, 0.26, 0.42), (fx, fy, 0.28), dark_steel, bevel_width=0.02, arch_y=-0.04, rotation=(0.24, 0.0, ang + math.pi * 0.5)), "root"))
    parts.append((make_lathe_profile(f"anchor_strut_{i}", [(0.055, 0.0), (0.042, 0.30), (0.024, 0.56)], 14, (fx * 0.74, fy * 0.74, 0.20), brass, rotation=(0.0, 0.0, ang)), "root"))

  # Central obsidian core — dual armored hemispheres separated by a recessed amber seam (no eyes/mouth)
  parts.append((make_smooth_sphere("core_obsidian_inner", 0.52, (0.0, 0.0, cz), obsidian, segments=32, rings=20), "core"))
  parts.append((make_smooth_sphere("core_amber_seam", 0.535, (0.0, 0.0, cz), amber_core, segments=28, rings=16, scale=(1.0, 1.0, 0.20)), "core"))
  parts.append((make_smooth_sphere("core_amber_polar_t", 0.16, (0.0, 0.0, cz + 0.48), amber_core, segments=20, rings=12, scale=(1.0, 1.0, 0.55)), "core"))
  parts.append((make_smooth_sphere("core_amber_polar_b", 0.16, (0.0, 0.0, cz - 0.48), amber_core, segments=20, rings=12, scale=(1.0, 1.0, 0.55)), "core"))
  # Brushed-brass clamping meridian ribs around the obsidian core
  parts.append((make_torus_ring("core_clamp_eq", 0.56, 0.036, 40, 12, (0.0, 0.0, cz), brass, smooth=True), "core"))
  parts.append((make_torus_ring("core_clamp_a", 0.55, 0.026, 36, 10, (0.0, 0.0, cz), brushed, rotation=(math.radians(90), 0.0, 0.0), smooth=True), "core"))
  parts.append((make_torus_ring("core_clamp_b", 0.55, 0.026, 36, 10, (0.0, 0.0, cz), brushed, rotation=(math.radians(90), 0.0, math.radians(90)), smooth=True), "core"))
  for sz in (-0.34, 0.34):
    parts.append((make_torus_ring(f"core_lat_{'n' if sz > 0 else 's'}", 0.44, 0.018, 32, 8, (0.0, 0.0, cz + sz), copper, smooth=True), "core"))

  # Ring 1: Outer monumental meridian astrolabe ring (upright facing viewer slightly tilted)
  tilt_out = (math.radians(82), math.radians(12), 0.0)
  parts.append((make_torus_ring("astro_outer_ring", 1.38, 0.056, 56, 14, (0.0, 0.0, cz), brass, rotation=tilt_out, smooth=True), "ring_outer"))
  parts.append((make_torus_ring("astro_outer_inner_band", 1.29, 0.022, 52, 10, (0.0, 0.0, cz), dark_steel, rotation=tilt_out, smooth=True), "ring_outer"))
  parts.append((make_torus_ring("astro_outer_groove", 1.41, 0.014, 52, 8, (0.0, 0.0, cz), copper, rotation=tilt_out, smooth=True), "ring_outer"))
  _add_ring_ticks(parts, "outer", 1.44, 16, cz, brass, brushed, "ring_outer", tilt_out)

  # Ring 2: Tilted ecliptic band with heavy vernier bridges
  tilt_mid = (math.radians(52), math.radians(-38), math.radians(18))
  parts.append((make_torus_ring("astro_mid_ring", 1.12, 0.044, 48, 12, (0.0, 0.0, cz), brushed, rotation=tilt_mid, smooth=True), "ring_mid"))
  parts.append((make_torus_ring("astro_mid_trim", 1.05, 0.018, 44, 8, (0.0, 0.0, cz), brass, rotation=tilt_mid, smooth=True), "ring_mid"))
  _add_ring_ticks(parts, "mid", 1.17, 12, cz, brass, copper, "ring_mid", tilt_mid)

  # Ring 3: Counter-rotating equatorial precision gimbal
  tilt_in = (math.radians(22), math.radians(48), math.radians(-16))
  parts.append((make_torus_ring("astro_inner_ring", 0.86, 0.036, 44, 12, (0.0, 0.0, cz), brass, rotation=tilt_in, smooth=True), "ring_inner"))
  parts.append((make_torus_ring("astro_inner_steel", 0.81, 0.016, 40, 8, (0.0, 0.0, cz), obsidian, rotation=tilt_in, smooth=True), "ring_inner"))
  parts.append((make_torus_ring("astro_inner_glow", 0.835, 0.011, 36, 8, (0.0, 0.0, cz), amber_core, rotation=tilt_in, smooth=True), "ring_inner"))

  # Ring 4: Zenith halo arc behind the core
  parts.append((make_torus_ring("astro_zenith_ring", 1.56, 0.024, 48, 10, (0.0, 0.34, cz), brushed, rotation=(math.radians(90), 0.0, 0.0), smooth=True), "ring_zenith"))
  for i in range(8):
    ang = (2.0 * math.pi * i) / 8.0
    nx = math.cos(ang) * 1.56
    nz = cz + math.sin(ang) * 1.56
    parts.append((make_tapered_blade(f"zenith_needle_{i}", [(0.0, -0.14), (0.055, 0.0), (0.0, 0.22), (-0.055, 0.0)], 0.022, 0.05, (nx, 0.34, nz), brass if i % 2 == 0 else amber_core, rotation=(0.0, -ang + math.pi * 0.5, 0.0)), "ring_zenith"))

  # Twin vertical meridian needle pylons framing the boss silhouette
  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    parts.append((make_tapered_blade(f"pylon_blade_{t}", [(0.0, -1.04), (0.14, -0.10), (0.0, 1.18), (-0.11, -0.10)], 0.032, 0.088, (side * 1.66, 0.0, cz), obsidian, rotation=(0.0, side * -0.06, 0.0)), "pylons"))
    parts.append((make_tapered_blade(f"pylon_inlay_{t}", [(0.0, -0.58), (0.048, -0.06), (0.0, 0.72), (-0.048, -0.06)], 0.042, 0.10, (side * 1.66, 0.0, cz), brass, rotation=(0.0, side * -0.06, 0.0)), "pylons"))
    parts.append((make_smooth_sphere(f"pylon_node_{t}", 0.085, (side * 1.66, 0.0, cz), amber_core, segments=16, rings=10), "pylons"))

  # Polar spindle axis piercing vertically
  parts.append((make_lathe_profile("spindle_top", [(0.075, 0.0), (0.042, 0.42), (0.014, 0.96)], 16, (0.0, 0.0, cz + 0.54), brass), "core"))
  parts.append((make_lathe_profile("spindle_bot", [(0.014, -0.96), (0.042, -0.42), (0.075, 0.0)], 16, (0.0, 0.0, cz - 0.54), brass), "core"))

  return parts


def _author_clips(arm):
  z = ((0, 0, 0), (0, 0, 0), (1, 1, 1))
  add_nla_clip(
    arm,
    "Idle",
    [
      (1, {"core": z, "ring_outer": z, "ring_mid": z, "ring_inner": z, "ring_zenith": z, "pylons": z}),
      (25, {"core": ((0, 0.08, 0), (0, 1.5708, 0), (1.03, 1.03, 1.03)), "ring_outer": ((0, 0.08, 0), (0.14, 3.14159, 0.08), (1, 1, 1)), "ring_mid": ((0, 0.08, 0), (-0.42, -3.14159, 0.30), (1, 1, 1)), "ring_inner": ((0, 0.08, 0), (0.65, 3.14159, -0.42), (1, 1, 1)), "ring_zenith": ((0, 0.08, 0), (0, 1.5708, 0), (1.02, 1.02, 1.02)), "pylons": ((0, 0.12, 0), (0, 0, 0), (1, 1, 1))}),
      (49, {"core": ((0, 0, 0), (0, 3.14159, 0), (1, 1, 1)), "ring_outer": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1)), "ring_mid": ((0, 0, 0), (0, -6.28318, 0), (1, 1, 1)), "ring_inner": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1)), "ring_zenith": ((0, 0, 0), (0, 3.14159, 0), (1, 1, 1)), "pylons": z}),
    ],
  )
  add_nla_clip(
    arm,
    "Telegraph",
    [
      (1, {"core": z, "ring_outer": z, "ring_mid": z, "ring_inner": z, "ring_zenith": z, "pylons": z}),
      (10, {"core": ((0, 0.16, 0), (0, 2.2, 0), (1.12, 1.12, 1.12)), "ring_outer": ((0, 0.14, 0), (0.4, 2.6, 0.25), (1.10, 1.10, 1.10)), "ring_mid": ((0, 0.14, 0), (-0.7, -3.2, 0.5), (1.12, 1.12, 1.12)), "ring_inner": ((0, 0.14, 0), (0.9, 3.8, -0.6), (1.16, 1.16, 1.16)), "ring_zenith": ((0, 0.16, 0), (0, 2.4, 0), (1.14, 1.14, 1.14)), "pylons": ((0, 0.20, 0), (0, 0, 0), (1.06, 1.08, 1.06))}),
      (18, {"core": ((0, 0.20, 0), (0, 4.4, 0), (1.16, 1.16, 1.16)), "ring_outer": ((0, 0.18, 0), (0.65, 4.6, 0.35), (1.14, 1.14, 1.14)), "ring_mid": ((0, 0.18, 0), (-1.1, -4.8, 0.7), (1.16, 1.16, 1.16)), "ring_inner": ((0, 0.18, 0), (1.2, 5.1, -0.8), (1.20, 1.20, 1.20)), "ring_zenith": ((0, 0.20, 0), (0, 4.5, 0), (1.18, 1.18, 1.18)), "pylons": ((0, 0.24, 0), (0, 0, 0), (1.08, 1.12, 1.08))}),
      (25, {"core": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1)), "ring_outer": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1)), "ring_mid": ((0, 0, 0), (0, -6.28318, 0), (1, 1, 1)), "ring_inner": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1)), "ring_zenith": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1)), "pylons": z}),
    ],
  )
  add_nla_clip(
    arm,
    "Hit",
    [
      (1, {"root": z, "core": z, "ring_outer": z, "ring_mid": z, "ring_inner": z, "pylons": z}),
      (4, {"root": ((-0.20, 0.03, 0), (0, 0, -0.09), (1.05, 0.93, 1.03)), "core": ((-0.08, -0.05, 0), (-0.18, -0.8, -0.10), (1.08, 0.94, 1.06)), "ring_outer": ((0, -0.06, 0), (0.35, -1.1, 0.20), (0.94, 0.94, 0.94)), "ring_mid": ((0, -0.04, 0), (-0.35, 1.2, -0.22), (0.95, 0.95, 0.95)), "ring_inner": ((0, -0.04, 0), (0.45, -1.4, 0.18), (0.92, 0.92, 0.92)), "pylons": ((0, -0.08, 0), (0, 0, -0.14), (1, 1, 1))}),
      (9, {"root": ((-0.08, 0, 0), (0, 0, -0.02), (0.98, 1.02, 0.98)), "core": ((0, 0.03, 0), (-0.05, 0.2, -0.03), (1.02, 1.02, 1.02)), "ring_outer": ((0, 0.03, 0), (0, 0.25, 0), (1.02, 1.02, 1.02)), "ring_mid": z, "ring_inner": z, "pylons": z}),
      (17, {"root": z, "core": z, "ring_outer": z, "ring_mid": z, "ring_inner": z, "pylons": z}),
    ],
  )
  add_nla_clip(
    arm,
    "Defeat",
    [
      (1, {"root": z, "core": z, "ring_outer": z, "ring_mid": z, "ring_inner": z, "ring_zenith": z, "pylons": z}),
      (12, {"root": ((-0.16, 0.08, 0), (0.10, 0, -0.18), (1.04, 0.95, 1.04)), "core": ((0, -0.22, 0), (-0.28, 1.6, -0.18), (0.92, 0.92, 0.92)), "ring_outer": ((0, -0.34, 0), (0.65, 2.4, 0.35), (1.16, 1.16, 1.16)), "ring_mid": ((0, -0.26, 0), (-0.75, -2.8, -0.45), (0.86, 0.86, 0.86)), "ring_inner": ((0, -0.24, 0), (0.85, 3.2, 0.50), (0.78, 0.78, 0.78)), "ring_zenith": ((0, -0.36, 0), (0.4, 2.0, -0.2), (1.22, 1.22, 1.22)), "pylons": ((0, -0.30, 0), (0.3, 0, -0.45), (1, 1, 1))}),
      (28, {"root": ((-0.26, -0.72, 0), (0.34, 0, -0.82), (0.92, 0.84, 0.92)), "core": ((0, -0.66, 0), (-0.42, 3.4, -0.35), (0.68, 0.68, 0.68)), "ring_outer": ((0, -0.84, 0), (1.15, 4.2, 0.65), (0.76, 0.76, 0.76)), "ring_mid": ((0, -0.78, 0), (-1.25, -4.6, -0.75), (0.66, 0.66, 0.66)), "ring_inner": ((0, -0.72, 0), (1.35, 5.0, 0.85), (0.58, 0.58, 0.58)), "ring_zenith": ((0, -0.88, 0), (0.8, 3.8, -0.4), (0.72, 0.72, 0.72)), "pylons": ((0, -0.76, 0), (0.65, 0, -0.85), (0.84, 0.84, 0.84))}),
      (37, {"root": ((-0.30, -0.86, 0), (0.38, 0, -0.94), (0.88, 0.78, 0.88)), "core": ((0, -0.76, 0), (-0.48, 3.8, -0.40), (0.62, 0.62, 0.62)), "ring_outer": ((0, -0.94, 0), (1.28, 4.6, 0.75), (0.68, 0.68, 0.68)), "ring_mid": ((0, -0.88, 0), (-1.40, -5.0, -0.85), (0.60, 0.60, 0.60)), "ring_inner": ((0, -0.82, 0), (1.50, 5.4, 0.95), (0.52, 0.52, 0.52)), "ring_zenith": ((0, -0.98, 0), (0.95, 4.2, -0.45), (0.64, 0.64, 0.64)), "pylons": ((0, -0.86, 0), (0.75, 0, -0.95), (0.78, 0.78, 0.78))}),
    ],
  )


def build_enemy_z2_boss_astrolabe(out_dir: Path) -> tuple[str, int]:
  clear_scene()
  arm = create_armature(
    "Arm_z2_boss_astrolabe",
    [
      ("root", (0.0, 0.0, 0.0), (0.0, 0.0, 0.72), None),
      ("core", (0.0, 0.0, 1.98), (0.0, 0.0, 2.78), "root"),
      ("ring_outer", (0.0, 0.0, 1.98), (0.0, 0.0, 3.36), "root"),
      ("ring_mid", (0.0, 0.0, 1.98), (0.0, 0.0, 3.10), "root"),
      ("ring_inner", (0.0, 0.0, 1.98), (0.0, 0.0, 2.84), "root"),
      ("ring_zenith", (0.0, 0.34, 1.98), (0.0, 0.34, 3.48), "root"),
      ("pylons", (0.0, 0.0, 1.98), (0.0, 0.0, 3.00), "root"),
    ],
  )
  parts = add_outlines_to_parts(
    _build_parts(),
    thickness=0.011,
    skip_substrings=("glow", "core", "ring", "trim", "band", "clamp", "lat", "groove", "tick", "needle", "inlay", "node", "strut", "spindle"),
  )
  objects = attach_parts_to_bones(arm, parts)
  objects.append(make_speech_anchor(arm, (1.36, 0.0, 3.36), "root"))
  _author_clips(arm)

  out_path = out_dir / "enemy_z2_boss_astrolabe.glb"
  size = export_objects_to_glb(objects, out_path, export_animations=True, export_apply=False)
  return (out_path.name, size)
