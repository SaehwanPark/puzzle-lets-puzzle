"""Build prototype miniature clockwork stone golem enemy GLB (moodboard-inspired)."""

from __future__ import annotations

import math
from pathlib import Path

from common.export_glb import export_objects_to_glb
from common.materials import make_material
from common.scene import clear_scene, make_beveled_box, make_cylinder


def build_enemy_golem(out_dir: Path) -> list[tuple[str, int]]:
  clear_scene()
  armor_mat = make_material("Mat_golem_armor", "#787670", roughness=0.58, metallic=0.28)
  dark_mat = make_material("Mat_golem_dark", "#36383d", roughness=0.68, metallic=0.35)
  brass_mat = make_material("Mat_golem_brass", "#c98b3f", roughness=0.35, metallic=0.72)
  horn_mat = make_material("Mat_golem_horn", "#d6cbb5", roughness=0.52, metallic=0.05)
  cloth_mat = make_material("Mat_golem_cloth", "#6e4c3f", roughness=0.86, metallic=0.0)
  glow_mat = make_material(
    "Mat_golem_core",
    "#fb923c",
    roughness=0.22,
    metallic=0.05,
    emissive_hex="#f97316",
    emissive_strength=1.25,
  )

  objs = []

  # Legs & feet grounded near Z=0.0
  for side in (-1.0, 1.0):
    tag = "l" if side < 0 else "r"
    objs.append(make_beveled_box(f"foot_{tag}", (0.36, 0.44, 0.16), (side * 0.34, -0.05, 0.08), dark_mat, 0.03))
    objs.append(make_beveled_box(f"shin_{tag}", (0.28, 0.30, 0.42), (side * 0.34, 0.0, 0.34), armor_mat, 0.03))
    objs.append(make_beveled_box(f"knee_{tag}", (0.24, 0.14, 0.16), (side * 0.34, -0.15, 0.50), brass_mat, 0.02))
    objs.append(make_beveled_box(f"thigh_{tag}", (0.26, 0.28, 0.34), (side * 0.32, 0.0, 0.68), dark_mat, 0.03))

  # Pelvis & loincloth
  objs.append(make_beveled_box("pelvis", (0.76, 0.46, 0.22), (0.0, 0.0, 0.88), dark_mat, 0.03))
  objs.append(make_beveled_box("loincloth", (0.34, 0.08, 0.42), (0.0, -0.25, 0.66), cloth_mat, 0.02, rotation=(0.08, 0.0, 0.0)))

  # Chunky torso with glowing magma/core cracks
  objs.append(make_beveled_box("torso_lower", (0.70, 0.50, 0.34), (0.0, 0.0, 1.12), dark_mat, 0.04))
  objs.append(make_beveled_box("torso_chest", (1.02, 0.62, 0.58), (0.0, -0.02, 1.50), armor_mat, 0.07))
  objs.append(make_beveled_box("chest_core", (0.32, 0.14, 0.28), (0.0, -0.32, 1.50), glow_mat, 0.02))
  objs.append(make_beveled_box("chest_plate_trim", (0.58, 0.08, 0.12), (0.0, -0.33, 1.72), brass_mat, 0.015))
  objs.append(make_cylinder("shoulder_gear", 0.20, 0.08, 8, (0.32, -0.26, 1.76), brass_mat, rotation=(math.radians(90), 0.0, 0.0)))

  # Heavy shoulder pauldrons & spikes
  for side in (-1.0, 1.0):
    tag = "l" if side < 0 else "r"
    objs.append(
      make_beveled_box(
        f"pauldron_{tag}",
        (0.50, 0.54, 0.42),
        (side * 0.72, 0.0, 1.66),
        armor_mat,
        0.06,
        rotation=(0.0, side * -0.22, 0.0),
      )
    )
    objs.append(
      make_cylinder(
        f"pauldron_spike_{tag}",
        0.09,
        0.24,
        6,
        (side * 0.90, 0.0, 1.88),
        brass_mat,
        radius_top=0.015,
        rotation=(0.0, side * 0.48, 0.0),
      )
    )

  # Arms (left raised slightly holding warhammer; right braced forward)
  # Left side (-X in Blender) holds hammer up just like moodboard-a-25d.png
  objs.append(make_beveled_box("arm_l_upper", (0.28, 0.28, 0.44), (-0.84, -0.05, 1.44), dark_mat, 0.03, rotation=(0.35, -0.35, 0.0)))
  objs.append(make_beveled_box("arm_l_fore", (0.34, 0.34, 0.44), (-1.06, -0.20, 1.66), armor_mat, 0.04, rotation=(-0.45, -0.25, 0.0)))
  objs.append(make_beveled_box("fist_l", (0.32, 0.30, 0.26), (-1.16, -0.32, 1.92), dark_mat, 0.04))

  # Warhammer held in raised hand
  objs.append(make_cylinder("hammer_shaft", 0.06, 1.38, 8, (-1.12, -0.32, 2.02), cloth_mat, rotation=(0.12, -0.26, 0.0)))
  objs.append(
    make_beveled_box(
      "hammer_head",
      (0.58, 0.44, 0.42),
      (-1.26, -0.36, 2.58),
      brass_mat,
      0.05,
      rotation=(0.12, -0.26, 0.0),
    )
  )
  objs.append(
    make_cylinder(
      "hammer_glow_l",
      0.16,
      0.08,
      8,
      (-1.54, -0.36, 2.65),
      glow_mat,
      rotation=(0.12, math.radians(90) - 0.26, 0.0),
    )
  )
  objs.append(
    make_cylinder(
      "hammer_glow_r",
      0.16,
      0.08,
      8,
      (-0.98, -0.36, 2.51),
      glow_mat,
      rotation=(0.12, math.radians(90) - 0.26, 0.0),
    )
  )

  # Right arm (+X in Blender, reaching slightly toward board)
  objs.append(make_beveled_box("arm_r_upper", (0.28, 0.28, 0.44), (0.80, -0.04, 1.36), dark_mat, 0.03, rotation=(0.22, 0.28, 0.0)))
  objs.append(make_beveled_box("arm_r_fore", (0.34, 0.34, 0.42), (0.94, -0.20, 1.06), armor_mat, 0.04, rotation=(0.48, 0.14, 0.0)))
  objs.append(make_beveled_box("fist_r", (0.32, 0.30, 0.28), (1.00, -0.36, 0.84), dark_mat, 0.04))

  # Horned helmet head
  objs.append(make_beveled_box("head", (0.56, 0.52, 0.48), (0.0, -0.08, 2.02), armor_mat, 0.06))
  objs.append(make_beveled_box("jaw", (0.44, 0.22, 0.16), (0.0, -0.24, 1.84), dark_mat, 0.02))
  objs.append(make_beveled_box("eye_l", (0.12, 0.08, 0.08), (-0.13, -0.34, 2.05), glow_mat, 0.01))
  objs.append(make_beveled_box("eye_r", (0.12, 0.08, 0.08), (0.13, -0.34, 2.05), glow_mat, 0.01))

  for side in (-1.0, 1.0):
    tag = "l" if side < 0 else "r"
    objs.append(
      make_cylinder(
        f"horn_{tag}",
        0.09,
        0.42,
        7,
        (side * 0.30, -0.06, 2.28),
        horn_mat,
        radius_top=0.02,
        rotation=(0.15, side * 0.56, 0.0),
      )
    )

  out_path = out_dir / "enemy_golem_proto.glb"
  size = export_objects_to_glb(objs, out_path)
  return [(out_path.name, size)]


if __name__ == "__main__":
  out = Path(__file__).resolve().parents[2] / "public" / "assets" / "models"
  for fname, sz in build_enemy_golem(out):
    print(f"BUILT {fname} ({sz} bytes)")
