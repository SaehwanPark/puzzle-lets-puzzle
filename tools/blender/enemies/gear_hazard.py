"""Build enemy_gear_hazard.glb — 2F-4F hazard clockwork turret with spinning gears & 4 NLA clips."""

from __future__ import annotations

import math
from pathlib import Path

from common.anim import add_nla_clip, attach_parts_to_bones, create_armature, make_speech_anchor
from common.export_glb import export_objects_to_glb
from common.materials import make_material
from common.outline import add_outlines_to_parts
from common.scene import clear_scene, make_beveled_box, make_cylinder, make_icosphere, make_torus_ring


def _build_gear_ring(prefix: str, radius: float, y: float, z: float, mat, teeth: int, bone: str):
  out = [
    (make_torus_ring(f"{prefix}_rim", radius, 0.075, teeth * 2, 6, (0.0, y, z), mat), bone),
  ]
  for i in range(teeth):
    ang = (2.0 * math.pi * i) / teeth
    tx = math.cos(ang) * (radius + 0.13)
    tz = z + math.sin(ang) * (radius + 0.13)
    out.append(
      (
        make_beveled_box(
          f"{prefix}_t{i}",
          (0.16, 0.12, 0.14),
          (tx, y, tz),
          mat,
          0.015,
          rotation=(0.0, -ang, 0.0),
        ),
        bone,
      )
    )
  return out


def _build_parts():
  slate = make_material("Mat_gear_slate", "#3d4859", roughness=0.52, metallic=0.45)
  iron = make_material("Mat_gear_iron", "#242c38", roughness=0.62, metallic=0.6)
  brass = make_material("Mat_gear_brass", "#d4943a", roughness=0.32, metallic=0.78)
  amber = make_material("Mat_gear_amber", "#f59e0b", roughness=0.35, metallic=0.3)
  spark = make_material(
    "Mat_gear_spark",
    "#38bdf8",
    roughness=0.18,
    metallic=0.1,
    emissive_hex="#22d3ee",
    emissive_strength=1.45,
  )
  warn = make_material(
    "Mat_gear_eye",
    "#facc15",
    roughness=0.18,
    metallic=0.08,
    emissive_hex="#ef4444",
    emissive_strength=1.35,
  )

  parts = []
  # Tripod / mechanical plinth base
  parts.append((make_cylinder("base_hub", 0.56, 0.24, 8, (0.0, 0.0, 0.14), iron), "root"))
  for i in range(3):
    ang = (2.0 * math.pi * i) / 3.0 + math.radians(30)
    lx = math.cos(ang) * 0.58
    ly = math.sin(ang) * 0.58
    parts.append((make_beveled_box(f"leg_{i}", (0.20, 0.42, 0.22), (lx, ly, 0.11), slate, 0.025, rotation=(0.0, 0.0, ang + math.pi / 2)), "root"))
    parts.append((make_cylinder(f"leg_pin_{i}", 0.08, 0.14, 6, (lx, ly, 0.24), brass), "root"))

  # Central armored clockwork drum
  parts.append((make_cylinder("stalk", 0.22, 0.62, 8, (0.0, 0.0, 0.58), iron), "body"))
  parts.append((make_beveled_box("drum_main", (0.98, 0.66, 0.94), (0.0, 0.0, 1.34), slate, 0.09), "body"))
  parts.append((make_beveled_box("drum_cap", (0.80, 0.52, 0.20), (0.0, 0.0, 1.88), brass, 0.03), "body"))
  parts.append((make_beveled_box("warn_band", (1.02, 0.68, 0.14), (0.0, 0.0, 1.04), amber, 0.015), "body"))
  # Central glowing hazard eye/lens facing -Y (front)
  parts.append((make_cylinder("eye_bezel", 0.30, 0.14, 12, (0.0, -0.35, 1.40), brass, rotation=(math.radians(90), 0.0, 0.0)), "head"))
  parts.append((make_icosphere("eye_core", 0.22, 1, (0.0, -0.40, 1.40), warn, scale=(1.0, 0.65, 1.0)), "head"))

  # Rotating outer gear halo behind body
  parts.extend(_build_gear_ring("gear_back", 0.96, 0.36, 1.42, brass, 10, "gear_main"))
  # Smaller rotating shoulder gear on front-upper right
  parts.extend(_build_gear_ring("gear_front", 0.36, -0.38, 1.72, iron, 6, "gear_sub"))

  # Twin high-voltage coil arms
  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    parts.append((make_beveled_box(f"arm_strut_{t}", (0.42, 0.22, 0.22), (side * 0.72, -0.05, 1.34), iron, 0.025), f"arm_{t}"))
    parts.append((make_cylinder(f"coil_body_{t}", 0.14, 0.78, 8, (side * 0.96, -0.10, 1.62), slate), f"arm_{t}"))
    parts.append((make_torus_ring(f"coil_ring_a_{t}", 0.20, 0.04, 10, 5, (side * 0.96, -0.10, 1.50), brass, rotation=(math.radians(90), 0.0, 0.0)), f"arm_{t}"))
    parts.append((make_torus_ring(f"coil_ring_b_{t}", 0.20, 0.04, 10, 5, (side * 0.96, -0.10, 1.76), brass, rotation=(math.radians(90), 0.0, 0.0)), f"arm_{t}"))
    parts.append((make_icosphere(f"coil_spark_{t}", 0.14, 1, (side * 0.96, -0.10, 2.08), spark), f"arm_{t}"))

  # Top antenna spire
  parts.append((make_cylinder("spire", 0.06, 0.48, 6, (0.0, 0.0, 2.18), iron, radius_top=0.02), "head"))
  parts.append((make_icosphere("spire_spark", 0.11, 1, (0.0, 0.0, 2.46), spark), "head"))

  return parts


def _author_clips(arm):
  add_nla_clip(
    arm,
    "Idle",
    [
      (1, {"body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "gear_main": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "gear_sub": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
      (25, {"body": ((0, 0.09, 0), (0.04, 0, 0), (1.02, 0.98, 1.02)), "gear_main": ((0, 0, 0), (0, 3.14159, 0), (1, 1, 1)), "gear_sub": ((0, 0, 0), (0, -3.14159, 0), (1, 1, 1)), "arm_l": ((0, 0.06, 0), (0, 0, 0.10), (1, 1, 1)), "arm_r": ((0, -0.04, 0), (0, 0, -0.10), (1, 1, 1))}),
      (49, {"body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "gear_main": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1)), "gear_sub": ((0, 0, 0), (0, -6.28318, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
    ],
  )
  add_nla_clip(
    arm,
    "Telegraph",
    [
      (1, {"body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "gear_main": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
      (8, {"body": ((0, 0.16, 0), (0.14, 0, 0), (1.08, 1.06, 1.08)), "gear_main": ((0, 0, 0), (0, 2.2, 0), (1.12, 1.12, 1.12)), "arm_l": ((0, 0.14, 0), (0.32, 0, 0.25), (1.08, 1.14, 1.08)), "arm_r": ((0, 0.14, 0), (0.32, 0, -0.25), (1.08, 1.14, 1.08)), "head": ((0, 0, 0), (0, 0, 0), (1.2, 1.2, 1.2))}),
      (16, {"body": ((0, 0.18, 0), (-0.10, 0, 0.08), (1.10, 1.04, 1.10)), "gear_main": ((0, 0, 0), (0, 4.4, 0), (1.15, 1.15, 1.15)), "arm_l": ((0, 0.16, 0), (0.40, 0, 0.30), (1.1, 1.18, 1.1)), "arm_r": ((0, 0.16, 0), (0.40, 0, -0.30), (1.1, 1.18, 1.1)), "head": ((0, 0, 0), (0, 0, 0), (1.24, 1.24, 1.24))}),
      (25, {"body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "gear_main": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
    ],
  )
  add_nla_clip(
    arm,
    "Hit",
    [
      (1, {"root": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "gear_main": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
      (4, {"root": ((-0.22, 0.05, 0), (0, 0, -0.16), (1.12, 0.86, 1.08)), "body": ((-0.08, -0.06, 0), (-0.28, 0, -0.18), (1.05, 0.90, 1.05)), "gear_main": ((0, 0, 0), (0, -1.6, 0), (0.94, 0.94, 0.94)), "arm_l": ((0, -0.08, 0), (-0.25, 0, 0.40), (1, 1, 1)), "arm_r": ((0, -0.08, 0), (-0.25, 0, -0.40), (1, 1, 1))}),
      (9, {"root": ((-0.08, 0.0, 0), (0, 0, -0.05), (0.95, 1.07, 0.96)), "body": ((0, 0.04, 0), (-0.10, 0, -0.06), (1, 1, 1)), "gear_main": ((0, 0, 0), (0, 0.4, 0), (1.02, 1.02, 1.02)), "arm_l": ((0, 0, 0), (0, 0, 0.14), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, -0.14), (1, 1, 1))}),
      (17, {"root": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "gear_main": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
    ],
  )
  add_nla_clip(
    arm,
    "Defeat",
    [
      (1, {"root": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "gear_main": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
      (12, {"root": ((-0.12, 0.04, 0), (0.12, 0, -0.22), (1.05, 0.94, 1.05)), "body": ((0, -0.18, 0), (-0.42, 0, 0.25), (1, 1, 1)), "gear_main": ((0, -0.2, 0), (0.25, 2.4, 0), (1, 1, 1)), "arm_l": ((0, -0.24, 0), (0.35, 0, 0.72), (1, 1, 1)), "arm_r": ((0, -0.24, 0), (0.35, 0, -0.72), (1, 1, 1))}),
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
      ("gear_main", (0.0, 0.36, 1.42), (0.0, 0.36, 2.02), "body"),
      ("gear_sub", (0.0, -0.38, 1.72), (0.0, -0.38, 2.12), "body"),
      ("arm_l", (-0.62, -0.05, 1.34), (-0.62, -0.05, 1.94), "body"),
      ("arm_r", (0.62, -0.05, 1.34), (0.62, -0.05, 1.94), "body"),
    ],
  )
  parts = add_outlines_to_parts(_build_parts(), thickness=0.028)
  objects = attach_parts_to_bones(arm, parts)
  objects.append(make_speech_anchor(arm, (0.98, 0.0, 2.38), "body"))
  _author_clips(arm)

  out_path = out_dir / "enemy_gear_hazard.glb"
  size = export_objects_to_glb(objects, out_path, export_animations=True, export_apply=False)
  return (out_path.name, size)
