"""Build enemy_golem_stone.glb — 1F basic stone golem with warhammer, ink outlines, 4 NLA clips."""

from __future__ import annotations

import math
from pathlib import Path

from common.anim import add_nla_clip, attach_parts_to_bones, create_armature, make_speech_anchor
from common.export_glb import export_objects_to_glb
from common.materials import make_material
from common.outline import add_outlines_to_parts
from common.scene import clear_scene, make_beveled_box, make_cylinder


def _build_parts():
  armor = make_material("Mat_golem_armor", "#7c7a72", roughness=0.56, metallic=0.22)
  dark = make_material("Mat_golem_dark", "#34373e", roughness=0.66, metallic=0.35)
  brass = make_material("Mat_golem_brass", "#cf8f3e", roughness=0.34, metallic=0.72)
  horn = make_material("Mat_golem_horn", "#ded3bd", roughness=0.5, metallic=0.05)
  cloth = make_material("Mat_golem_cloth", "#6e4c3f", roughness=0.86, metallic=0.0)
  glow = make_material(
    "Mat_golem_core",
    "#fb923c",
    roughness=0.2,
    metallic=0.05,
    emissive_hex="#f97316",
    emissive_strength=1.35,
  )

  parts = []
  # Legs grounded at Z=0
  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    parts.append((make_beveled_box(f"foot_{t}", (0.36, 0.44, 0.16), (side * 0.34, -0.04, 0.08), dark, 0.03), "root"))
    parts.append((make_beveled_box(f"shin_{t}", (0.28, 0.30, 0.42), (side * 0.34, 0.0, 0.34), armor, 0.03), "root"))
    parts.append((make_beveled_box(f"knee_{t}", (0.24, 0.14, 0.16), (side * 0.34, -0.15, 0.50), brass, 0.02), "root"))
    parts.append((make_beveled_box(f"thigh_{t}", (0.26, 0.28, 0.34), (side * 0.32, 0.0, 0.68), dark, 0.03), "root"))

  # Torso & glowing core
  parts.append((make_beveled_box("pelvis", (0.76, 0.46, 0.22), (0.0, 0.0, 0.88), dark, 0.03), "body"))
  parts.append((make_beveled_box("loincloth", (0.34, 0.08, 0.40), (0.0, -0.25, 0.66), cloth, 0.02, rotation=(0.08, 0.0, 0.0)), "body"))
  parts.append((make_beveled_box("torso_lower", (0.72, 0.50, 0.34), (0.0, 0.0, 1.12), dark, 0.04), "body"))
  parts.append((make_beveled_box("torso_chest", (1.02, 0.62, 0.58), (0.0, -0.02, 1.50), armor, 0.07), "body"))
  parts.append((make_beveled_box("chest_core", (0.32, 0.14, 0.28), (0.0, -0.33, 1.50), glow, 0.02), "body"))
  parts.append((make_beveled_box("chest_trim", (0.60, 0.08, 0.12), (0.0, -0.34, 1.72), brass, 0.015), "body"))
  parts.append((make_cylinder("torso_gear", 0.20, 0.08, 8, (0.34, -0.27, 1.76), brass, rotation=(math.radians(90), 0.0, 0.0)), "body"))

  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    parts.append((make_beveled_box(f"pauldron_{t}", (0.50, 0.52, 0.42), (side * 0.72, 0.0, 1.66), armor, 0.06, rotation=(0.0, side * -0.22, 0.0)), "body"))
    parts.append((make_cylinder(f"spike_{t}", 0.09, 0.24, 6, (side * 0.90, 0.0, 1.88), brass, radius_top=0.015, rotation=(0.0, side * 0.48, 0.0)), "body"))

  # Left arm + raised warhammer
  parts.append((make_beveled_box("arm_l_upper", (0.28, 0.28, 0.44), (-0.84, -0.05, 1.44), dark, 0.03, rotation=(0.35, -0.35, 0.0)), "arm_l"))
  parts.append((make_beveled_box("arm_l_fore", (0.34, 0.34, 0.44), (-1.04, -0.20, 1.66), armor, 0.04, rotation=(-0.45, -0.25, 0.0)), "arm_l"))
  parts.append((make_beveled_box("fist_l", (0.32, 0.30, 0.26), (-1.14, -0.32, 1.92), dark, 0.04), "arm_l"))
  parts.append((make_cylinder("hammer_shaft", 0.06, 1.38, 8, (-1.12, -0.32, 2.02), cloth, rotation=(0.12, -0.26, 0.0)), "arm_l"))
  parts.append((make_beveled_box("hammer_head", (0.58, 0.44, 0.42), (-1.26, -0.36, 2.58), brass, 0.05, rotation=(0.12, -0.26, 0.0)), "arm_l"))
  parts.append((make_cylinder("hammer_glow_l", 0.15, 0.08, 8, (-1.53, -0.36, 2.65), glow, rotation=(0.12, math.radians(90) - 0.26, 0.0)), "arm_l"))
  parts.append((make_cylinder("hammer_glow_r", 0.15, 0.08, 8, (-0.98, -0.36, 2.51), glow, rotation=(0.12, math.radians(90) - 0.26, 0.0)), "arm_l"))

  # Right arm
  parts.append((make_beveled_box("arm_r_upper", (0.28, 0.28, 0.44), (0.80, -0.04, 1.36), dark, 0.03, rotation=(0.22, 0.28, 0.0)), "arm_r"))
  parts.append((make_beveled_box("arm_r_fore", (0.34, 0.34, 0.42), (0.94, -0.20, 1.06), armor, 0.04, rotation=(0.48, 0.14, 0.0)), "arm_r"))
  parts.append((make_beveled_box("fist_r", (0.32, 0.30, 0.28), (1.00, -0.36, 0.84), dark, 0.04), "arm_r"))

  # Head & horns
  parts.append((make_beveled_box("head", (0.56, 0.52, 0.48), (0.0, -0.08, 2.02), armor, 0.06), "head"))
  parts.append((make_beveled_box("jaw", (0.44, 0.22, 0.16), (0.0, -0.24, 1.84), dark, 0.02), "head"))
  parts.append((make_beveled_box("eye_l", (0.12, 0.08, 0.08), (-0.13, -0.34, 2.05), glow, 0.01), "head"))
  parts.append((make_beveled_box("eye_r", (0.12, 0.08, 0.08), (0.13, -0.34, 2.05), glow, 0.01), "head"))
  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    parts.append((make_cylinder(f"horn_{t}", 0.09, 0.42, 7, (side * 0.30, -0.06, 2.28), horn, radius_top=0.02, rotation=(0.15, side * 0.56, 0.0)), "head"))

  return parts


def _author_clips(arm):
  # Note: bone local Y is world +Z (up), local X is world +X, local Z is world -Y (toward cam)
  add_nla_clip(
    arm,
    "Idle",
    [
      (1, {"body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
      (25, {"body": ((0, 0.07, 0), (0.03, 0, 0), (1.02, 0.98, 1.02)), "arm_l": ((0, 0.04, 0), (0.0, 0, 0.10), (1, 1, 1)), "arm_r": ((0, -0.03, 0), (-0.08, 0, -0.06), (1, 1, 1)), "head": ((0, 0.03, 0), (-0.04, 0.05, 0), (1, 1, 1))}),
      (49, {"body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
    ],
  )
  add_nla_clip(
    arm,
    "Telegraph",
    [
      (1, {"body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
      (10, {"body": ((-0.08, -0.06, 0), (-0.22, 0, 0.08), (1.06, 0.94, 1.04)), "arm_l": ((-0.06, 0.14, 0), (-0.28, 0, 0.42), (1.08, 1.08, 1.08)), "arm_r": ((0, 0.08, 0), (0.35, 0, -0.22), (1, 1, 1)), "head": ((0, 0, 0), (-0.18, 0, 0), (1, 1, 1))}),
      (16, {"body": ((-0.10, -0.04, 0), (-0.25, 0, 0.10), (1.08, 0.92, 1.05)), "arm_l": ((-0.08, 0.16, 0), (-0.34, 0, 0.48), (1.1, 1.1, 1.1)), "arm_r": ((0, 0.10, 0), (0.40, 0, -0.26), (1, 1, 1)), "head": ((0, 0, 0), (-0.20, -0.06, 0), (1, 1, 1))}),
      (25, {"body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
    ],
  )
  add_nla_clip(
    arm,
    "Hit",
    [
      (1, {"root": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
      (4, {"root": ((-0.26, 0.04, 0), (0, 0, -0.14), (1.12, 0.86, 1.08)), "body": ((-0.08, -0.05, 0), (-0.30, 0, -0.12), (1.05, 0.92, 1.04)), "head": ((0, 0, 0), (-0.38, 0.14, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0.25, 0, 0.36), (1, 1, 1))}),
      (9, {"root": ((-0.12, 0.0, 0), (0, 0, -0.05), (0.96, 1.06, 0.98)), "body": ((0, 0.02, 0), (-0.12, 0, -0.05), (1, 1, 1)), "head": ((0, 0, 0), (-0.14, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0.10, 0, 0.14), (1, 1, 1))}),
      (17, {"root": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
    ],
  )
  add_nla_clip(
    arm,
    "Defeat",
    [
      (1, {"root": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
      (10, {"root": ((-0.18, 0.08, 0), (0.08, 0, -0.18), (1.04, 0.95, 1.02)), "body": ((0, -0.10, 0), (-0.36, 0, -0.16), (1, 1, 1)), "arm_l": ((0, -0.14, 0), (0.25, 0, 0.55), (1, 1, 1)), "arm_r": ((0, -0.12, 0), (0.35, 0, -0.45), (1, 1, 1)), "head": ((0, 0, 0), (-0.34, 0.25, 0), (1, 1, 1))}),
      (26, {"root": ((-0.34, -0.78, 0), (0.35, 0, -1.18), (0.96, 0.88, 0.96)), "body": ((0, -0.18, 0), (-0.28, 0, -0.22), (1, 1, 1)), "arm_l": ((0, -0.24, 0), (0.48, 0, 0.72), (1, 1, 1)), "arm_r": ((0, -0.22, 0), (0.42, 0, -0.60), (1, 1, 1)), "head": ((0, -0.08, 0), (-0.25, 0.35, 0), (1, 1, 1))}),
      (37, {"root": ((-0.36, -0.92, 0), (0.42, 0, -1.28), (0.92, 0.82, 0.92)), "body": ((0, -0.20, 0), (-0.30, 0, -0.24), (1, 1, 1)), "arm_l": ((0, -0.28, 0), (0.55, 0, 0.78), (1, 1, 1)), "arm_r": ((0, -0.25, 0), (0.46, 0, -0.65), (1, 1, 1)), "head": ((0, -0.10, 0), (-0.28, 0.40, 0), (1, 1, 1))}),
    ],
  )


def build_enemy_golem_stone(out_dir: Path) -> tuple[str, int]:
  clear_scene()
  arm = create_armature(
    "Arm_golem_stone",
    [
      ("root", (0.0, 0.0, 0.0), (0.0, 0.0, 0.75), None),
      ("body", (0.0, 0.0, 0.85), (0.0, 0.0, 1.75), "root"),
      ("head", (0.0, -0.06, 1.82), (0.0, -0.06, 2.30), "body"),
      ("arm_l", (-0.68, -0.05, 1.56), (-0.68, -0.05, 2.06), "body"),
      ("arm_r", (0.68, -0.05, 1.56), (0.68, -0.05, 1.06), "body"),
    ],
  )
  parts = add_outlines_to_parts(_build_parts(), thickness=0.032)
  objects = attach_parts_to_bones(arm, parts)
  objects.append(make_speech_anchor(arm, (0.95, 0.0, 2.25), "head"))
  _author_clips(arm)

  out_path = out_dir / "enemy_golem_stone.glb"
  size = export_objects_to_glb(objects, out_path, export_animations=True, export_apply=False)
  return (out_path.name, size)
