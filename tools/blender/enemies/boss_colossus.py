"""Build enemy_boss_colossus.glb — 5F crowned abyssal clockwork boss with 4 NLA clips."""

from __future__ import annotations

import math
from pathlib import Path

from common.anim import add_nla_clip, attach_parts_to_bones, create_armature, make_speech_anchor
from common.export_glb import export_objects_to_glb
from common.materials import make_material
from common.outline import add_outlines_to_parts
from common.scene import clear_scene, make_beveled_box, make_cylinder, make_icosphere, make_torus_ring


def _build_parts():
  obsidian = make_material("Mat_boss_armor", "#2a3142", roughness=0.45, metallic=0.42)
  iron = make_material("Mat_boss_dark", "#191e2b", roughness=0.58, metallic=0.52)
  gold = make_material("Mat_boss_gold", "#e5a942", roughness=0.28, metallic=0.82)
  cape = make_material("Mat_boss_cape", "#5c2640", roughness=0.82, metallic=0.0)
  horn = make_material("Mat_boss_horn", "#e8dcc4", roughness=0.44, metallic=0.08)
  core = make_material(
    "Mat_boss_core",
    "#38bdf8",
    roughness=0.18,
    metallic=0.1,
    emissive_hex="#60a5fa",
    emissive_strength=1.55,
  )

  parts = []
  # Heavy grounded legs
  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    parts.append((make_beveled_box(f"foot_{t}", (0.42, 0.50, 0.20), (side * 0.42, -0.04, 0.10), iron, 0.03), "root"))
    parts.append((make_beveled_box(f"greave_{t}", (0.34, 0.36, 0.50), (side * 0.42, 0.0, 0.40), obsidian, 0.04), "root"))
    parts.append((make_beveled_box(f"knee_{t}", (0.28, 0.16, 0.20), (side * 0.42, -0.18, 0.62), gold, 0.025), "root"))
    parts.append((make_beveled_box(f"thigh_{t}", (0.32, 0.34, 0.40), (side * 0.40, 0.0, 0.84), iron, 0.03), "root"))

  # Regal mantle / cape behind body
  parts.append((make_beveled_box("pelvis", (0.94, 0.54, 0.26), (0.0, 0.0, 1.06), iron, 0.04), "body"))
  parts.append((make_beveled_box("tabard", (0.40, 0.09, 0.62), (0.0, -0.30, 0.72), cape, 0.02, rotation=(0.06, 0.0, 0.0)), "body"))
  parts.append((make_beveled_box("cape_back", (1.28, 0.12, 1.48), (0.0, 0.38, 1.16), cape, 0.03, rotation=(0.14, 0.0, 0.0)), "body"))

  # Broad armored torso & glowing abyss rift core
  parts.append((make_beveled_box("torso_abs", (0.86, 0.58, 0.42), (0.0, 0.0, 1.34), iron, 0.05), "body"))
  parts.append((make_beveled_box("torso_chest", (1.26, 0.74, 0.70), (0.0, -0.02, 1.78), obsidian, 0.08), "body"))
  parts.append((make_beveled_box("chest_frame", (0.58, 0.16, 0.48), (0.0, -0.38, 1.78), gold, 0.03), "body"))
  parts.append((make_icosphere("chest_core", 0.20, 1, (0.0, -0.44, 1.78), core, scale=(1.05, 0.55, 1.18)), "body"))
  parts.append((make_beveled_box("collar", (0.96, 0.58, 0.20), (0.0, -0.02, 2.16), gold, 0.03), "body"))

  # Twin monumental shoulder pauldrons & floating sigil rings
  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    parts.append((make_beveled_box(f"pauldron_{t}", (0.64, 0.66, 0.52), (side * 0.88, 0.0, 1.96), obsidian, 0.07, rotation=(0.0, side * -0.25, 0.0)), "body"))
    parts.append((make_beveled_box(f"pauldron_trim_{t}", (0.68, 0.70, 0.12), (side * 0.88, 0.0, 1.74), gold, 0.02, rotation=(0.0, side * -0.25, 0.0)), "body"))
    parts.append((make_cylinder(f"spike_{t}", 0.11, 0.38, 6, (side * 1.08, 0.0, 2.28), gold, radius_top=0.015, rotation=(0.0, side * 0.52, 0.0)), "body"))

  # Floating halo crown behind boss
  parts.append((make_torus_ring("halo_ring", 0.86, 0.06, 16, 6, (0.0, 0.44, 2.24), gold), "halo"))
  for i in range(6):
    ang = (2.0 * math.pi * i) / 6.0
    parts.append((make_icosphere(f"halo_rune_{i}", 0.10, 0, (math.cos(ang) * 0.86, 0.44, 2.24 + math.sin(ang) * 0.86), core), "halo"))

  # Left arm + colossal rift greatsword/halberd raised high
  parts.append((make_beveled_box("arm_l_up", (0.34, 0.34, 0.52), (-1.02, -0.06, 1.70), iron, 0.04, rotation=(0.35, -0.35, 0.0)), "arm_l"))
  parts.append((make_beveled_box("arm_l_fore", (0.40, 0.40, 0.52), (-1.24, -0.22, 1.94), obsidian, 0.05, rotation=(-0.45, -0.22, 0.0)), "arm_l"))
  parts.append((make_beveled_box("fist_l", (0.36, 0.34, 0.30), (-1.34, -0.36, 2.22), gold, 0.04), "arm_l"))
  parts.append((make_cylinder("halberd_shaft", 0.065, 2.08, 8, (-1.32, -0.36, 2.20), iron, rotation=(0.10, -0.22, 0.0)), "arm_l"))
  parts.append((make_beveled_box("halberd_guard", (0.42, 0.24, 0.16), (-1.44, -0.38, 2.74), gold, 0.025, rotation=(0.10, -0.22, 0.0)), "arm_l"))
  parts.append((make_beveled_box("halberd_blade", (0.36, 0.12, 0.92), (-1.52, -0.40, 3.16), obsidian, 0.03, rotation=(0.10, -0.22, 0.0)), "arm_l"))
  parts.append((make_beveled_box("halberd_core", (0.14, 0.14, 0.72), (-1.52, -0.40, 3.16), core, 0.015, rotation=(0.10, -0.22, 0.0)), "arm_l"))

  # Right claw/gauntlet reaching toward puzzle board
  parts.append((make_beveled_box("arm_r_up", (0.34, 0.34, 0.52), (0.98, -0.05, 1.62), iron, 0.04, rotation=(0.24, 0.30, 0.0)), "arm_r"))
  parts.append((make_beveled_box("arm_r_fore", (0.40, 0.40, 0.50), (1.16, -0.24, 1.26), obsidian, 0.05, rotation=(0.52, 0.18, 0.0)), "arm_r"))
  parts.append((make_beveled_box("fist_r", (0.40, 0.36, 0.34), (1.22, -0.44, 0.98), gold, 0.05), "arm_r"))

  # Crowned horned helm
  parts.append((make_beveled_box("head", (0.62, 0.56, 0.54), (0.0, -0.08, 2.40), obsidian, 0.06), "head"))
  parts.append((make_beveled_box("crown_base", (0.68, 0.60, 0.16), (0.0, -0.08, 2.66), gold, 0.02), "head"))
  for sx in (-0.22, 0.0, 0.22):
    h_sz = 0.32 if sx == 0.0 else 0.22
    parts.append((make_cylinder(f"crown_pt_{sx}", 0.08, h_sz, 5, (sx, -0.26, 2.84), gold, radius_top=0.012), "head"))
  parts.append((make_beveled_box("eye_l", (0.15, 0.08, 0.09), (-0.15, -0.37, 2.44), core, 0.01), "head"))
  parts.append((make_beveled_box("eye_r", (0.15, 0.08, 0.09), (0.15, -0.37, 2.44), core, 0.01), "head"))
  for side in (-1.0, 1.0):
    t = "l" if side < 0 else "r"
    parts.append((make_cylinder(f"horn_{t}", 0.11, 0.62, 7, (side * 0.38, -0.04, 2.68), horn, radius_top=0.02, rotation=(0.18, side * 0.64, 0.0)), "head"))

  return parts


def _author_clips(arm):
  add_nla_clip(
    arm,
    "Idle",
    [
      (1, {"body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "halo": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
      (25, {"body": ((0, 0.10, 0), (0.04, 0, 0), (1.03, 0.98, 1.03)), "halo": ((0, 0.08, 0), (0, 3.14159, 0), (1.05, 1.05, 1.05)), "arm_l": ((0, 0.05, 0), (0, 0, 0.09), (1, 1, 1)), "arm_r": ((0, -0.04, 0), (-0.08, 0, -0.06), (1, 1, 1)), "head": ((0, 0.04, 0), (-0.05, 0.05, 0), (1, 1, 1))}),
      (49, {"body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "halo": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
    ],
  )
  add_nla_clip(
    arm,
    "Telegraph",
    [
      (1, {"body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "halo": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
      (10, {"body": ((-0.10, -0.04, 0), (-0.24, 0, 0.10), (1.08, 0.96, 1.06)), "halo": ((0, 0.16, 0), (0, 2.2, 0), (1.22, 1.22, 1.22)), "arm_l": ((-0.08, 0.22, 0), (-0.24, 0, 0.45), (1.08, 1.08, 1.08)), "arm_r": ((0, 0.14, 0), (0.45, 0, -0.28), (1.06, 1.06, 1.06)), "head": ((0, 0, 0), (-0.20, 0, 0), (1, 1, 1))}),
      (18, {"body": ((-0.12, -0.02, 0), (-0.28, 0, 0.12), (1.10, 0.94, 1.08)), "halo": ((0, 0.20, 0), (0, 4.4, 0), (1.28, 1.28, 1.28)), "arm_l": ((-0.10, 0.26, 0), (-0.30, 0, 0.50), (1.1, 1.1, 1.1)), "arm_r": ((0, 0.18, 0), (0.50, 0, -0.32), (1.08, 1.08, 1.08)), "head": ((0, 0, 0), (-0.24, -0.08, 0), (1, 1, 1))}),
      (25, {"body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "halo": ((0, 0, 0), (0, 6.28318, 0), (1, 1, 1)), "arm_l": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "arm_r": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
    ],
  )
  add_nla_clip(
    arm,
    "Hit",
    [
      (1, {"root": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "body": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "halo": ((0, 0, 0), (0, 0, 0), (1, 1, 1)), "head": ((0, 0, 0), (0, 0, 0), (1, 1, 1))}),
      (4, {"root": ((-0.28, 0.04, 0), (0, 0, -0.15), (1.12, 0.86, 1.08)), "body": ((-0.10, -0.06, 0), (-0.32, 0, -0.14), (1.05, 0.92, 1.04)), "halo": ((0, -0.12, 0), (0, -0.9, 0), (0.90, 0.90, 0.90)), "head": ((0, 0, 0), (-0.36, 0.16, 0), (1, 1, 1))}),
      (9, {"root": ((-0.12, 0, 0), (0, 0, -0.04), (0.96, 1.06, 0.98)), "body": ((0, 0.03, 0), (-0.12, 0, -0.05), (1, 1, 1)), "halo": ((0, 0.04, 0), (0, 0.3, 0), (1.04, 1.04, 1.04)), "head": ((0, 0, 0), (-0.12, 0, 0), (1, 1, 1))}),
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
      ("body", (0.0, 0.0, 1.02), (0.0, 0.0, 2.15), "root"),
      ("head", (0.0, -0.06, 2.22), (0.0, -0.06, 2.86), "body"),
      ("halo", (0.0, 0.44, 2.24), (0.0, 0.44, 2.84), "body"),
      ("arm_l", (-0.86, -0.06, 1.84), (-0.86, -0.06, 2.40), "body"),
      ("arm_r", (0.86, -0.06, 1.84), (0.86, -0.06, 1.24), "body"),
    ],
  )
  parts = add_outlines_to_parts(_build_parts(), thickness=0.036)
  objects = attach_parts_to_bones(arm, parts)
  objects.append(make_speech_anchor(arm, (1.12, 0.0, 2.75), "head"))
  _author_clips(arm)

  out_path = out_dir / "enemy_boss_colossus.glb"
  size = export_objects_to_glb(objects, out_path, export_animations=True, export_apply=False)
  return (out_path.name, size)
