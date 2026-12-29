"""Build enemy_z3_boss_monolith.glb — 15F final boss: floating titanium monolith & multifaceted prism core."""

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
  titanium = make_material("Mat_z3b_titanium", "#94a3b8", roughness=0.38, metallic=0.84)
  matte_ti = make_material("Mat_z3b_matte_ti", "#5c6b82", roughness=0.46, metallic=0.76)
  indigo = make_material("Mat_z3b_indigo", "#181a38", roughness=0.28, metallic=0.74)
  platinum = make_material("Mat_z3b_platinum", "#e2e8f0", roughness=0.18, metallic=0.96)
  prism_glass = make_material("Mat_z3b_prism_shell", "#9bd0f0", roughness=0.06, metallic=0.24, alpha=0.78)
  # Runtime phase shift in EnemyView3D retints all materials containing "core"
  # from platinum/cyan light (Phase 1) to deep amethyst/dark violet (Phase 2).
  core_inner = make_material(
    "Mat_z3b_core_inner",
    "#e0f2fe",
    roughness=0.08,
    metallic=0.14,
    emissive_hex="#bae6fd",
    emissive_strength=1.45,
  )
  core_seam = make_material(
    "Mat_z3b_core_seam",
    "#67e8f9",
    roughness=0.12,
    metallic=0.16,
    emissive_hex="#67e8f9",
    emissive_strength=1.28,
  )
  violet_accent = make_material(
    "Mat_z3b_violet_node",
    "#a78bfa",
    roughness=0.20,
    metallic=0.24,
    emissive_hex="#8b5cf6",
    emissive_strength=0.65,
  )

  cz = 2.08
  parts = []

  # Architectural deep-indigo cradle plinth with platinum vernier collars
  parts.append((make_lathe_profile("cradle_base", [(0.92, 0.0), (0.96, 0.06), (0.76, 0.16), (0.50, 0.24), (0.30, 0.30)], 8, (0.0, 0.0, 0.0), indigo, rotation=(0.0, 0.0, math.pi / 8.0), crease_deg=34.0), "root"))
  parts.append((make_torus_ring("cradle_rim_a", 0.88, 0.024, 40, 10, (0.0, 0.0, 0.08), platinum, smooth=True), "root"))
  parts.append((make_torus_ring("cradle_rim_b", 0.58, 0.018, 36, 8, (0.0, 0.0, 0.21), titanium, smooth=True), "root"))
  parts.append((make_torus_ring("cradle_glow", 0.44, 0.015, 32, 8, (0.0, 0.0, 0.265), core_seam, smooth=True), "root"))
  for i in range(4):
    ang = (math.pi * 0.5) * i + math.pi * 0.25
    fx = math.cos(ang) * 0.72
    fy = math.sin(ang) * 0.72
    parts.append((make_sculpted_plate(f"cradle_fin_{i}", (0.14, 0.28, 0.42), (fx, fy, 0.28), matte_ti, bevel_width=0.02, arch_y=-0.03, rotation=(0.24, 0.0, ang + math.pi * 0.5)), "root"))

  # Central multifaceted prism core (no eyes, no face, pure crystalline monolith centerpiece)
  parts.append((make_lathe_profile("core_facet_upper", [(0.48, 0.0), (0.40, 0.26), (0.18, 0.64), (0.016, 0.88)], 8, (0.0, 0.0, cz), prism_glass, rotation=(0.0, 0.0, math.pi / 8.0), crease_deg=24.0), "core"))
  parts.append((make_lathe_profile("core_facet_lower", [(0.016, -0.88), (0.18, -0.64), (0.40, -0.26), (0.48, 0.0)], 8, (0.0, 0.0, cz), prism_glass, rotation=(0.0, 0.0, math.pi / 8.0), crease_deg=24.0), "core"))
  parts.append((make_lathe_profile("core_heart_u", [(0.26, 0.0), (0.20, 0.16), (0.014, 0.46)], 6, (0.0, 0.0, cz), core_inner, crease_deg=24.0), "core"))
  parts.append((make_lathe_profile("core_heart_d", [(0.014, -0.46), (0.20, -0.16), (0.26, 0.0)], 6, (0.0, 0.0, cz), core_inner, crease_deg=24.0), "core"))
  parts.append((make_smooth_sphere("core_seam_eq", 0.34, (0.0, 0.0, cz), core_seam, segments=24, rings=14, scale=(1.0, 1.0, 0.22)), "core"))
  # Platinum clamping meridian ribs framing the multifaceted crystal
  parts.append((make_torus_ring("core_clamp_eq", 0.54, 0.028, 40, 12, (0.0, 0.0, cz), platinum, smooth=True), "core"))
  parts.append((make_torus_ring("core_clamp_m1", 0.53, 0.020, 36, 10, (0.0, 0.0, cz), titanium, rotation=(math.radians(90), 0.0, 0.0), smooth=True), "core"))
  parts.append((make_torus_ring("core_clamp_m2", 0.53, 0.020, 36, 10, (0.0, 0.0, cz), titanium, rotation=(math.radians(90), 0.0, math.radians(90)), smooth=True), "core"))
  parts.append((make_lathe_profile("core_spire_t", [(0.072, 0.0), (0.036, 0.44), (0.012, 0.94)], 8, (0.0, 0.0, cz + 0.54), platinum, crease_deg=28.0), "core"))
  parts.append((make_lathe_profile("core_spire_b", [(0.012, -0.94), (0.036, -0.44), (0.072, 0.0)], 8, (0.0, 0.0, cz - 0.54), platinum, crease_deg=28.0), "core"))

  # Twin monumental floating matte-titanium monolith slab towers (primary silhouette)
  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    bone = f"mono_{t}"
    parts.append((make_sculpted_plate(f"monolith_slab_{t}", (0.34, 0.24, 2.34), (side * 1.12, 0.06, cz), matte_ti, bevel_width=0.032, bevel_segments=3, arch_y=-0.04, taper_z=0.14, rotation=(0.0, side * -0.04, side * 0.14)), bone))
    parts.append((make_sculpted_plate(f"monolith_face_{t}", (0.20, 0.12, 1.98), (side * 1.10, -0.05, cz), indigo, bevel_width=0.018, bevel_segments=2, arch_y=-0.02, taper_z=0.16, rotation=(0.0, side * -0.04, side * 0.14)), bone))
    parts.append((make_sculpted_plate(f"monolith_trim_{t}", (0.048, 0.10, 1.88), (side * 0.98, -0.06, cz), platinum, bevel_width=0.008, rotation=(0.0, side * -0.04, side * 0.14)), bone))
    parts.append((make_sculpted_plate(f"monolith_seam_{t}", (0.032, 0.11, 1.48), (side * 1.08, -0.09, cz), core_seam, bevel_width=0.006, rotation=(0.0, side * -0.04, side * 0.14)), bone))
    # Horizontal precision engraved tick bars on each monolith slab
    for idx in range(-3, 4):
      parts.append((make_sculpted_plate(f"monolith_tick_{t}_{idx + 3}", (0.14 if idx == 0 else 0.08, 0.06, 0.024), (side * 1.12, -0.095, cz + idx * 0.24), platinum if idx % 2 == 0 else violet_accent, bevel_width=0.004, rotation=(0.0, side * -0.04, side * 0.14)), bone))

    # Secondary outer balance wing blades (evokes 천칭 / scales)
    parts.append((make_tapered_blade(f"scale_blade_{t}", [(0.0, -1.02), (0.14, -0.08), (0.0, 1.14), (-0.10, -0.08)], 0.028, 0.082, (side * 1.68, 0.18, cz + 0.04), indigo, rotation=(0.0, side * -0.08, 0.0)), "halo"))
    parts.append((make_tapered_blade(f"scale_inlay_{t}", [(0.0, -0.58), (0.044, -0.06), (0.0, 0.72), (-0.044, -0.06)], 0.036, 0.096, (side * 1.68, 0.18, cz + 0.04), core_seam, rotation=(0.0, side * -0.08, 0.0)), "halo"))
    parts.append((make_smooth_sphere(f"scale_node_{t}", 0.072, (side * 1.68, 0.14, cz + 0.04), violet_accent, segments=16, rings=10), "halo"))

  # Sweeping horizontal cross-beam & precision halo rings
  tilt_a = (math.radians(80), math.radians(14), 0.0)
  parts.append((make_torus_ring("ring_outer_main", 1.46, 0.040, 56, 12, (0.0, 0.08, cz), titanium, rotation=tilt_a, smooth=True), "ring_outer"))
  parts.append((make_torus_ring("ring_outer_edge", 1.51, 0.016, 56, 8, (0.0, 0.08, cz), platinum, rotation=tilt_a, smooth=True), "ring_outer"))
  parts.append((make_torus_ring("ring_outer_glow", 1.41, 0.012, 52, 8, (0.0, 0.08, cz), core_seam, rotation=tilt_a, smooth=True), "ring_outer"))
  from mathutils import Euler, Vector

  rot_a = Euler(tilt_a, "XYZ").to_matrix()
  for i in range(16):
    ang = (2.0 * math.pi * i) / 16.0
    is_major = i % 4 == 0
    local = Vector((math.cos(ang) * 1.54, math.sin(ang) * 1.54, 0.0))
    world = rot_a @ local + Vector((0.0, 0.08, cz))
    parts.append((make_sculpted_plate(f"outer_tick_{i}", (0.08 if is_major else 0.032, 0.11, 0.048), (world.x, world.y, world.z), platinum if is_major else violet_accent, bevel_width=0.006, rotation=(tilt_a[0], tilt_a[1], tilt_a[2] + ang)), "ring_outer"))

  # Tilted inner ecliptic ring around the prism core
  tilt_b = (math.radians(48), math.radians(-38), math.radians(16))
  parts.append((make_torus_ring("ring_inner_main", 0.90, 0.030, 44, 10, (0.0, 0.0, cz), indigo, rotation=tilt_b, smooth=True), "ring_inner"))
  parts.append((make_torus_ring("ring_inner_trim", 0.935, 0.013, 44, 8, (0.0, 0.0, cz), platinum, rotation=tilt_b, smooth=True), "ring_inner"))
  parts.append((make_torus_ring("ring_inner_glow", 0.87, 0.010, 40, 8, (0.0, 0.0, cz), core_inner, rotation=tilt_b, smooth=True), "ring_inner"))

  # Zenith architectural halo behind the monolith
  parts.append((make_torus_ring("zenith_halo", 1.62, 0.024, 52, 10, (0.0, 0.36, cz), platinum, rotation=(math.radians(90), 0.0, 0.0), smooth=True), "halo"))
  parts.append((make_torus_ring("zenith_halo_v", 1.54, 0.012, 48, 8, (0.0, 0.36, cz), violet_accent, rotation=(math.radians(90), 0.0, 0.0), smooth=True), "halo"))

  return parts


def _author_clips(arm):
  z = ((0, 0, 0), (0, 0, 0), (1, 1, 1))
  add_nla_clip(
    arm,
    "Idle",
    [
      (1, {"core": z, "mono_l": z, "mono_r": z, "ring_outer": z, "ring_inner": z, "halo": z}),
      (25, {"core": ((0, 0.12, 0), (0, 1.5708, 0), (1.03, 1.03, 1.03)), "mono_l": ((0, 0.09, 0), (0, 0, -0.025), (1, 1, 1)), "mono_r": ((0, 0.09, 0), (0, 0, 0.025), (1, 1, 1)), "ring_outer": ((0, 0.08, 0), (0.14, 3.14159, 0.08), (1, 1, 1)), "ring_inner": ((0, 0.08, 0), (-0.42, -3.14159, 0.28), (1, 1, 1)), "halo": ((0, 0.10, 0), (0, 0, 0), (1.02, 1.02, 1.02))}),
      (49, {"core": ((0, 0, 0), (0, 3.14159, 0), (1, 1, 1)), "mono_l": z, "mono_r": z, "ring_outer": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1)), "ring_inner": ((0, 0, 0), (0, -6.28318, 0), (1, 1, 1)), "halo": z}),
    ],
  )
  add_nla_clip(
    arm,
    "Telegraph",
    [
      (1, {"core": z, "mono_l": z, "mono_r": z, "ring_outer": z, "ring_inner": z, "halo": z}),
      (10, {"core": ((0, 0.18, 0), (0, 2.2, 0), (1.14, 1.14, 1.14)), "mono_l": ((-0.16, 0.16, 0), (0, -0.10, -0.08), (1.04, 1.04, 1.04)), "mono_r": ((0.16, 0.16, 0), (0, 0.10, 0.08), (1.04, 1.04, 1.04)), "ring_outer": ((0, 0.14, 0), (0.38, 2.6, 0.26), (1.12, 1.12, 1.12)), "ring_inner": ((0, 0.16, 0), (-0.75, -3.2, 0.45), (1.16, 1.16, 1.16)), "halo": ((0, 0.20, 0), (0, 0, 0), (1.10, 1.10, 1.10))}),
      (18, {"core": ((0, 0.22, 0), (0, 4.4, 0), (1.18, 1.18, 1.18)), "mono_l": ((-0.22, 0.20, 0), (0, -0.14, -0.12), (1.06, 1.06, 1.06)), "mono_r": ((0.22, 0.20, 0), (0, 0.14, 0.12), (1.06, 1.06, 1.06)), "ring_outer": ((0, 0.18, 0), (0.62, 4.6, 0.36), (1.16, 1.16, 1.16)), "ring_inner": ((0, 0.20, 0), (-1.10, -4.8, 0.65), (1.20, 1.20, 1.20)), "halo": ((0, 0.24, 0), (0, 0, 0), (1.14, 1.14, 1.14))}),
      (25, {"core": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1)), "mono_l": z, "mono_r": z, "ring_outer": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1)), "ring_inner": ((0, 0, 0), (0, -6.28318, 0), (1, 1, 1)), "halo": z}),
    ],
  )
  add_nla_clip(
    arm,
    "Hit",
    [
      (1, {"root": z, "core": z, "mono_l": z, "mono_r": z, "ring_outer": z, "ring_inner": z, "halo": z}),
      (4, {"root": ((-0.20, 0.03, 0), (0, 0, -0.08), (1.05, 0.94, 1.03)), "core": ((-0.08, -0.05, 0), (-0.18, -0.8, -0.10), (1.08, 0.94, 1.06)), "mono_l": ((-0.08, -0.06, 0), (0.08, 0, -0.10), (1, 1, 1)), "mono_r": ((0.08, -0.06, 0), (0.08, 0, 0.10), (1, 1, 1)), "ring_outer": ((0, -0.06, 0), (0.35, -1.1, 0.20), (0.94, 0.94, 0.94)), "ring_inner": ((0, -0.04, 0), (-0.35, 1.2, -0.22), (0.95, 0.95, 0.95)), "halo": ((0, -0.08, 0), (0, 0, -0.12), (0.96, 0.96, 0.96))}),
      (9, {"root": ((-0.08, 0, 0), (0, 0, -0.02), (0.98, 1.02, 0.98)), "core": ((0, 0.03, 0), (-0.05, 0.2, -0.03), (1.02, 1.02, 1.02)), "mono_l": z, "mono_r": z, "ring_outer": ((0, 0.03, 0), (0, 0.25, 0), (1.02, 1.02, 1.02)), "ring_inner": z, "halo": z}),
      (17, {"root": z, "core": z, "mono_l": z, "mono_r": z, "ring_outer": z, "ring_inner": z, "halo": z}),
    ],
  )
  add_nla_clip(
    arm,
    "Defeat",
    [
      (1, {"root": z, "core": z, "mono_l": z, "mono_r": z, "ring_outer": z, "ring_inner": z, "halo": z}),
      (12, {"root": ((-0.16, 0.08, 0), (0.10, 0, -0.18), (1.04, 0.95, 1.04)), "core": ((0, -0.24, 0), (-0.28, 1.6, -0.18), (0.92, 0.92, 0.92)), "mono_l": ((-0.20, -0.26, 0), (0.20, 0, -0.34), (0.96, 0.96, 0.96)), "mono_r": ((0.20, -0.26, 0), (0.20, 0, 0.34), (0.96, 0.96, 0.96)), "ring_outer": ((0, -0.34, 0), (0.65, 2.4, 0.35), (1.16, 1.16, 1.16)), "ring_inner": ((0, -0.26, 0), (-0.75, -2.8, -0.45), (0.86, 0.86, 0.86)), "halo": ((0, -0.34, 0), (0.35, 0, -0.25), (1.18, 1.18, 1.18))}),
      (28, {"root": ((-0.26, -0.74, 0), (0.34, 0, -0.82), (0.92, 0.84, 0.92)), "core": ((0, -0.68, 0), (-0.42, 3.4, -0.35), (0.66, 0.66, 0.66)), "mono_l": ((-0.38, -0.70, 0), (0.45, 0, -0.78), (0.82, 0.82, 0.82)), "mono_r": ((0.38, -0.70, 0), (0.45, 0, 0.78), (0.82, 0.82, 0.82)), "ring_outer": ((0, -0.84, 0), (1.15, 4.2, 0.65), (0.76, 0.76, 0.76)), "ring_inner": ((0, -0.78, 0), (-1.25, -4.6, -0.75), (0.66, 0.66, 0.66)), "halo": ((0, -0.86, 0), (0.7, 0, -0.65), (0.74, 0.74, 0.74))}),
      (37, {"root": ((-0.30, -0.88, 0), (0.38, 0, -0.94), (0.88, 0.78, 0.88)), "core": ((0, -0.78, 0), (-0.48, 3.8, -0.40), (0.60, 0.60, 0.60)), "mono_l": ((-0.44, -0.80, 0), (0.52, 0, -0.92), (0.76, 0.76, 0.76)), "mono_r": ((0.44, -0.80, 0), (0.52, 0, 0.92), (0.76, 0.76, 0.76)), "ring_outer": ((0, -0.94, 0), (1.28, 4.6, 0.75), (0.68, 0.68, 0.68)), "ring_inner": ((0, -0.88, 0), (-1.40, -5.0, -0.85), (0.60, 0.60, 0.60)), "halo": ((0, -0.96, 0), (0.8, 0, -0.75), (0.66, 0.66, 0.66))}),
    ],
  )


def build_enemy_z3_boss_monolith(out_dir: Path) -> tuple[str, int]:
  clear_scene()
  arm = create_armature(
    "Arm_z3_boss_monolith",
    [
      ("root", (0.0, 0.0, 0.0), (0.0, 0.0, 0.72), None),
      ("core", (0.0, 0.0, 2.08), (0.0, 0.0, 2.94), "root"),
      ("mono_l", (-1.12, 0.06, 2.08), (-1.12, 0.06, 3.22), "root"),
      ("mono_r", (1.12, 0.06, 2.08), (1.12, 0.06, 3.22), "root"),
      ("ring_outer", (0.0, 0.08, 2.08), (0.0, 0.08, 3.52), "root"),
      ("ring_inner", (0.0, 0.0, 2.08), (0.0, 0.0, 3.00), "root"),
      ("halo", (0.0, 0.36, 2.08), (0.0, 0.36, 3.68), "root"),
    ],
  )
  parts = add_outlines_to_parts(
    _build_parts(),
    thickness=0.010,
    skip_substrings=("glow", "core", "prism", "ring", "trim", "tick", "inlay", "node", "spire", "seam", "halo"),
  )
  objects = attach_parts_to_bones(arm, parts)
  objects.append(make_speech_anchor(arm, (1.42, 0.0, 3.44), "root"))
  _author_clips(arm)

  out_path = out_dir / "enemy_z3_boss_monolith.glb"
  size = export_objects_to_glb(objects, out_path, export_animations=True, export_apply=False)
  return (out_path.name, size)
