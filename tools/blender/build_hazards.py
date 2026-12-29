"""Build 3D hazard models (lock intact/cracked, wire post, tape, cloud, poison)."""

from __future__ import annotations

from pathlib import Path

from common.export_glb import export_objects_to_glb
from common.materials import make_material
from common.scene import (
  clear_scene,
  make_beveled_box,
  make_cylinder,
  make_icosphere,
  make_torus_ring,
)


def _build_lock(out_dir: Path, cracked: bool) -> tuple[str, int]:
  clear_scene()
  name = "hazard_lock_cracked" if cracked else "hazard_lock_intact"
  iron_hex = "#b45309" if cracked else "#94a3b8"
  badge_hex = "#fbbf24" if cracked else "#cbd5e1"
  iron_mat = make_material(f"Mat_{name}_iron", iron_hex, roughness=0.42, metallic=0.68)
  badge_mat = make_material(
    f"Mat_{name}_badge",
    badge_hex,
    roughness=0.32,
    metallic=0.72,
    emissive_hex="#fbbf24" if cracked else None,
    emissive_strength=0.25 if cracked else 0.0,
  )

  s = 0.86
  bar = 0.065
  objs = [
    make_beveled_box(f"{name}_top", (s, 0.14, bar), (0.0, -0.10, s * 0.5 - bar * 0.5), iron_mat, 0.01),
    make_beveled_box(f"{name}_bot", (s, 0.14, bar), (0.0, -0.10, -s * 0.5 + bar * 0.5), iron_mat, 0.01),
    make_beveled_box(f"{name}_left", (bar, 0.14, s - bar), (-s * 0.5 + bar * 0.5, -0.10, 0.0), iron_mat, 0.01),
    make_beveled_box(
      f"{name}_right",
      (bar, 0.14, s * (0.68 if cracked else 1.0) - bar),
      (s * 0.5 - bar * 0.5, -0.10, -0.11 if cracked else 0.0),
      iron_mat,
      0.01,
      rotation=(0.0, 0.16 if cracked else 0.0, 0.0),
    ),
  ]

  # Small padlock icon near bottom edge
  lock_body = make_beveled_box(
    f"{name}_padlock",
    (0.24, 0.11, 0.20),
    (0.0, -0.20, -0.34),
    badge_mat,
    0.02,
    rotation=(0.0, 0.18 if cracked else 0.0, 0.0),
  )
  shackle = make_torus_ring(
    f"{name}_shackle",
    0.085,
    0.024,
    12,
    6,
    (0.02 if cracked else 0.0, -0.20, -0.22),
    badge_mat,
    rotation=(0.0, 0.0, 0.0),
  )
  objs.extend([lock_body, shackle])

  out_path = out_dir / f"{name}.glb"
  size = export_objects_to_glb(objs, out_path)
  return (out_path.name, size)


def _build_wire_post(out_dir: Path) -> tuple[str, int]:
  clear_scene()
  steel_mat = make_material("Mat_wire_steel", "#475569", roughness=0.38, metallic=0.75)
  spark_mat = make_material(
    "Mat_wire_spark",
    "#facc15",
    roughness=0.2,
    metallic=0.2,
    emissive_hex="#fef08a",
    emissive_strength=1.1,
  )
  objs = [
    make_cylinder(
      "wire_post_stem",
      0.075,
      0.34,
      10,
      (0.0, -0.12, 0.0),
      steel_mat,
      rotation=(1.5707963, 0.0, 0.0),
    ),
    make_torus_ring("wire_post_ring", 0.095, 0.026, 12, 6, (0.0, -0.26, 0.0), spark_mat),
  ]
  out_path = out_dir / "hazard_wire_post.glb"
  size = export_objects_to_glb(objs, out_path)
  return (out_path.name, size)


def _build_tape(out_dir: Path) -> tuple[str, int]:
  clear_scene()
  amber_mat = make_material("Mat_tape_amber", "#f59e0b", roughness=0.45, metallic=0.1)
  dark_mat = make_material("Mat_tape_dark", "#1e293b", roughness=0.65, metallic=0.2)
  clip_mat = make_material("Mat_tape_clip", "#cbd5e1", roughness=0.34, metallic=0.78)

  objs = [
    make_beveled_box("tape_base", (0.94, 0.04, 0.94), (0.0, 0.04, 0.0), dark_mat, 0.01),
    make_beveled_box("tape_stripe_1", (0.98, 0.03, 0.14), (0.0, 0.01, 0.20), amber_mat, 0.008, rotation=(0.0, 0.55, 0.0)),
    make_beveled_box("tape_stripe_2", (0.98, 0.03, 0.14), (0.0, 0.01, -0.20), amber_mat, 0.008, rotation=(0.0, 0.55, 0.0)),
    make_beveled_box("tape_clip_l", (0.08, 0.09, 0.24), (-0.46, -0.01, 0.0), clip_mat, 0.01),
    make_beveled_box("tape_clip_r", (0.08, 0.09, 0.24), (0.46, -0.01, 0.0), clip_mat, 0.01),
  ]
  out_path = out_dir / "hazard_tape.glb"
  size = export_objects_to_glb(objs, out_path)
  return (out_path.name, size)


def _build_cloud(out_dir: Path) -> tuple[str, int]:
  clear_scene()
  cloud_mat = make_material("Mat_cloud_puff", "#e2e8f0", roughness=0.92, metallic=0.0)
  objs = [
    make_icosphere("cloud_center", 0.34, 1, (0.0, -0.06, 0.06), cloud_mat, scale=(1.15, 0.48, 0.95)),
    make_icosphere("cloud_left", 0.27, 1, (-0.23, -0.05, -0.08), cloud_mat, scale=(1.05, 0.44, 0.92)),
    make_icosphere("cloud_right", 0.25, 1, (0.24, -0.05, -0.06), cloud_mat, scale=(1.05, 0.44, 0.92)),
    make_icosphere("cloud_top", 0.21, 1, (-0.06, -0.10, 0.22), cloud_mat, scale=(1.1, 0.4, 0.85)),
  ]
  out_path = out_dir / "hazard_cloud.glb"
  size = export_objects_to_glb(objs, out_path)
  return (out_path.name, size)


def _build_poison(out_dir: Path) -> tuple[str, int]:
  clear_scene()
  purple_mat = make_material(
    "Mat_poison_basin",
    "#7e22ce",
    roughness=0.35,
    metallic=0.05,
    emissive_hex="#6b21a8",
    emissive_strength=0.25,
  )
  lime_mat = make_material(
    "Mat_poison_lime",
    "#a3e635",
    roughness=0.25,
    metallic=0.02,
    emissive_hex="#84cc16",
    emissive_strength=0.45,
  )
  objs = [
    make_beveled_box("poison_slab", (0.90, 0.04, 0.90), (0.0, 0.05, 0.0), purple_mat, 0.015),
    make_torus_ring("poison_rim", 0.36, 0.036, 16, 6, (0.0, 0.01, 0.0), lime_mat),
    make_icosphere("poison_b1", 0.065, 1, (-0.30, -0.02, 0.28), lime_mat),
    make_icosphere("poison_b2", 0.052, 1, (0.31, -0.02, -0.26), lime_mat),
    make_icosphere("poison_b3", 0.045, 1, (-0.28, -0.02, -0.29), lime_mat),
  ]
  out_path = out_dir / "hazard_poison.glb"
  size = export_objects_to_glb(objs, out_path)
  return (out_path.name, size)


def build_hazards(out_dir: Path) -> list[tuple[str, int]]:
  return [
    _build_lock(out_dir, cracked=False),
    _build_lock(out_dir, cracked=True),
    _build_wire_post(out_dir),
    _build_tape(out_dir),
    _build_cloud(out_dir),
    _build_poison(out_dir),
  ]


if __name__ == "__main__":
  out = Path(__file__).resolve().parents[2] / "public" / "assets" / "models"
  for fname, sz in build_hazards(out):
    print(f"BUILT {fname} ({sz} bytes)")
