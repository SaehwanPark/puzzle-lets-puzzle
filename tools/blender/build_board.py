"""Build board frame (6x5 units inner cavity) and left miniature stone/gear pedestal."""

from __future__ import annotations

import math
from pathlib import Path

from common.export_glb import export_objects_to_glb
from common.materials import make_material
from common.scene import clear_scene, make_beveled_box, make_cylinder, make_torus_ring


def _build_board_frame(out_dir: Path) -> tuple[str, int]:
  """6x5 unit inner opening in XZ plane facing -Y (+Z in glTF).

  Palette follows docs/reference/sheet1-art-bible.png section 03:
  #1C232E recessed inner backing, #2C3545 dark slate frame base,
  #3E4B5E mid slate main bars, #5B6B80 beveled outer highlight rim,
  #52E5F5 glowing cyan inner trim.
  """
  clear_scene()
  dark_slate_mat = make_material("Mat_board_slate_dark", "#2C3545", roughness=0.62, metallic=0.20)
  slate_mat = make_material("Mat_board_slate", "#3E4B5E", roughness=0.56, metallic=0.22)
  highlight_mat = make_material("Mat_board_slate_rim", "#5B6B80", roughness=0.46, metallic=0.24)
  inner_mat = make_material("Mat_board_inner", "#1C232E", roughness=0.72, metallic=0.10)
  glow_mat = make_material(
    "Mat_board_cyan_trim",
    "#52E5F5",
    roughness=0.24,
    metallic=0.08,
    emissive_hex="#52E5F5",
    emissive_strength=0.58,
  )

  w, h = 6.0, 5.0
  thick = 0.28
  depth = 0.34
  objs = []

  # Recessed backing slab behind the 6x5 checkerboard tiles
  objs.append(make_beveled_box("board_back", (w + 0.24, 0.14, h + 0.24), (0.0, 0.26, 0.0), inner_mat, 0.02))

  # 4 beveled slate border bars (#3E4B5E main body)
  objs.append(make_beveled_box("frame_top", (w + thick * 2, depth, thick), (0.0, 0.08, h * 0.5 + thick * 0.5), slate_mat, 0.04))
  objs.append(make_beveled_box("frame_bottom", (w + thick * 2, depth, thick), (0.0, 0.08, -h * 0.5 - thick * 0.5), slate_mat, 0.04))
  objs.append(make_beveled_box("frame_left", (thick, depth, h + 0.04), (-w * 0.5 - thick * 0.5, 0.08, 0.0), slate_mat, 0.04))
  objs.append(make_beveled_box("frame_right", (thick, depth, h + 0.04), (w * 0.5 + thick * 0.5, 0.08, 0.0), slate_mat, 0.04))

  # Outer highlight lip (#5B6B80) echoing sheet1 carved stone bevels
  lip_t = 0.06
  lip_d = 0.08
  lip_y = -0.10
  objs.append(make_beveled_box("lip_top", (w + thick * 2 + 0.04, lip_d, lip_t), (0.0, lip_y, h * 0.5 + thick - 0.02), highlight_mat, 0.015))
  objs.append(make_beveled_box("lip_bottom", (w + thick * 2 + 0.04, lip_d, lip_t), (0.0, lip_y, -h * 0.5 - thick + 0.02), dark_slate_mat, 0.015))
  objs.append(make_beveled_box("lip_left", (lip_t, lip_d, h + thick * 2), (-w * 0.5 - thick + 0.02, lip_y, 0.0), highlight_mat, 0.015))
  objs.append(make_beveled_box("lip_right", (lip_t, lip_d, h + thick * 2), (w * 0.5 + thick - 0.02, lip_y, 0.0), dark_slate_mat, 0.015))

  # Thin cyan glowing inner trim strip (#52E5F5) matching sheet1
  trim_t = 0.06
  trim_d = 0.07
  trim_y = -0.09
  objs.append(make_beveled_box("trim_top", (w + 0.18, trim_d, trim_t), (0.0, trim_y, h * 0.5 + 0.08), glow_mat, 0.01))
  objs.append(make_beveled_box("trim_bottom", (w + 0.18, trim_d, trim_t), (0.0, trim_y, -h * 0.5 - 0.08), glow_mat, 0.01))
  objs.append(make_beveled_box("trim_left", (trim_t, trim_d, h + 0.2), (-w * 0.5 - 0.08, trim_y, 0.0), glow_mat, 0.01))
  objs.append(make_beveled_box("trim_right", (trim_t, trim_d, h + 0.2), (w * 0.5 + 0.08, trim_y, 0.0), glow_mat, 0.01))

  out_path = out_dir / "board_frame.glb"
  size = export_objects_to_glb(objs, out_path)
  return (out_path.name, size)


def _add_gear(
  prefix: str,
  radius: float,
  thickness: float,
  teeth: int,
  location: tuple[float, float, float],
  rotation: tuple[float, float, float],
  mat,
  objs: list,
) -> None:
  import bpy

  parent = bpy.data.objects.new(f"{prefix}_root", None)
  bpy.context.collection.objects.link(parent)
  parent.location = location
  parent.rotation_euler = rotation

  hub = make_torus_ring(f"{prefix}_ring", radius * 0.72, radius * 0.18, 12, 6, (0.0, 0.0, 0.0), mat)
  hub.parent = parent
  objs.append(hub)

  center = make_cylinder(f"{prefix}_center", radius * 0.34, thickness, 10, (0.0, 0.0, 0.0), mat)
  center.parent = parent
  objs.append(center)

  for i in range(teeth):
    ang = (2.0 * math.pi * i) / teeth
    tx = math.cos(ang) * (radius * 0.96)
    ty = math.sin(ang) * (radius * 0.96)
    tooth = make_beveled_box(
      f"{prefix}_tooth_{i}",
      (radius * 0.24, radius * 0.24, thickness * 0.92),
      (tx, ty, 0.0),
      mat,
      0.01,
      rotation=(0.0, 0.0, ang),
    )
    tooth.parent = parent
    objs.append(tooth)

  objs.append(parent)


def _build_enemy_pedestal(out_dir: Path) -> tuple[str, int]:
  """Circular stone miniature pedestal with battlements and brass gears (moodboard-inspired)."""
  clear_scene()
  stone_light = make_material("Mat_ped_stone_light", "#a8a291", roughness=0.78, metallic=0.02)
  stone_dark = make_material("Mat_ped_stone_dark", "#6b6a63", roughness=0.84, metallic=0.04)
  stone_floor = make_material("Mat_ped_floor", "#c4b698", roughness=0.72, metallic=0.02)
  brass_mat = make_material("Mat_ped_brass", "#c2863c", roughness=0.38, metallic=0.72)
  wood_mat = make_material("Mat_ped_wood", "#6b472b", roughness=0.74, metallic=0.05)

  objs = []

  # Square wooden miniature diorama tray underneath
  objs.append(make_beveled_box("diorama_base", (3.65, 3.3, 0.20), (0.0, 0.0, -0.78), wood_mat, 0.04))

  # Main circular stone column and deck
  objs.append(make_cylinder("ped_column", 1.38, 0.72, 18, (0.0, 0.0, -0.36), stone_dark, radius_top=1.44))
  objs.append(make_cylinder("ped_ring_mid", 1.50, 0.16, 18, (0.0, 0.0, -0.02), stone_light))
  objs.append(make_cylinder("ped_top_floor", 1.24, 0.10, 18, (0.0, 0.0, 0.03), stone_floor))

  # Decorative inner stone circle ring
  objs.append(make_torus_ring("ped_inlay", 0.90, 0.045, 18, 6, (0.0, 0.0, 0.09), stone_dark))

  # Battlement merlons around the circular rim
  merlon_count = 16
  for i in range(merlon_count):
    ang = (2.0 * math.pi * i) / merlon_count
    mx = math.cos(ang) * 1.40
    my = math.sin(ang) * 1.40
    objs.append(
      make_beveled_box(
        f"ped_merlon_{i}",
        (0.30, 0.24, 0.22),
        (mx, my, 0.16),
        stone_light if i % 2 == 0 else stone_dark,
        0.025,
        rotation=(0.0, 0.0, ang),
      )
    )

  # Brass clockwork gears around the front & sides matching the moodboard
  _add_gear("gear_left", 0.42, 0.12, 8, (-1.45, -0.42, -0.26), (math.radians(82), 0.0, math.radians(28)), brass_mat, objs)
  _add_gear("gear_right", 0.48, 0.12, 10, (1.32, -0.58, -0.22), (math.radians(82), 0.0, math.radians(-22)), brass_mat, objs)
  _add_gear("gear_back", 0.38, 0.10, 8, (-0.52, -1.32, -0.32), (math.radians(86), 0.0, math.radians(10)), brass_mat, objs)

  # Side buttress pillars
  for idx, ang_deg in enumerate((-150, -30, 90)):
    ang = math.radians(ang_deg)
    px = math.cos(ang) * 1.42
    py = math.sin(ang) * 1.42
    objs.append(make_cylinder(f"ped_pillar_{idx}", 0.22, 0.66, 8, (px, py, -0.36), stone_light))

  out_path = out_dir / "enemy_pedestal.glb"
  size = export_objects_to_glb(objs, out_path)
  return (out_path.name, size)


def _build_board_frame_z2(out_dir: Path) -> tuple[str, int]:
  """Zone 2 (6-10F) precision engine board frame: obsidian slate + brushed brass hairline bezel."""
  clear_scene()
  obsidian_mat = make_material("Mat_board_z2_obsidian", "#1c2029", roughness=0.42, metallic=0.58)
  steel_mat = make_material("Mat_board_z2_steel", "#2a303c", roughness=0.38, metallic=0.68)
  brass_mat = make_material("Mat_board_z2_brass", "#c99b52", roughness=0.24, metallic=0.92)
  bronze_mat = make_material("Mat_board_z2_bronze", "#7c5c32", roughness=0.34, metallic=0.84)
  inner_mat = make_material("Mat_board_z2_inner", "#171b23", roughness=0.68, metallic=0.16)
  amber_trim = make_material(
    "Mat_board_z2_amber_trim",
    "#f59e0b",
    roughness=0.24,
    metallic=0.22,
    emissive_hex="#d97706",
    emissive_strength=0.42,
  )

  w, h = 6.0, 5.0
  thick = 0.28
  depth = 0.34
  objs = []

  objs.append(make_beveled_box("board_back", (w + 0.24, 0.14, h + 0.24), (0.0, 0.26, 0.0), inner_mat, 0.02))

  # Stepped obsidian-steel outer frame bars
  objs.append(make_beveled_box("frame_top", (w + thick * 2, depth, thick), (0.0, 0.08, h * 0.5 + thick * 0.5), steel_mat, 0.03))
  objs.append(make_beveled_box("frame_bottom", (w + thick * 2, depth, thick), (0.0, 0.08, -h * 0.5 - thick * 0.5), obsidian_mat, 0.03))
  objs.append(make_beveled_box("frame_left", (thick, depth, h + 0.04), (-w * 0.5 - thick * 0.5, 0.08, 0.0), steel_mat, 0.03))
  objs.append(make_beveled_box("frame_right", (thick, depth, h + 0.04), (w * 0.5 + thick * 0.5, 0.08, 0.0), obsidian_mat, 0.03))

  # Sleek brushed-brass hairline outer bezel lip
  lip_t = 0.042
  lip_d = 0.075
  lip_y = -0.105
  objs.append(make_beveled_box("lip_top", (w + thick * 2 + 0.04, lip_d, lip_t), (0.0, lip_y, h * 0.5 + thick - 0.015), brass_mat, 0.01))
  objs.append(make_beveled_box("lip_bottom", (w + thick * 2 + 0.04, lip_d, lip_t), (0.0, lip_y, -h * 0.5 - thick + 0.015), bronze_mat, 0.01))
  objs.append(make_beveled_box("lip_left", (lip_t, lip_d, h + thick * 2), (-w * 0.5 - thick + 0.015, lip_y, 0.0), brass_mat, 0.01))
  objs.append(make_beveled_box("lip_right", (lip_t, lip_d, h + thick * 2), (w * 0.5 + thick - 0.015, lip_y, 0.0), bronze_mat, 0.01))

  # Thin warm amber hairline inner trim (subtle so gems keep maximum contrast)
  trim_t = 0.036
  trim_d = 0.065
  trim_y = -0.095
  objs.append(make_beveled_box("trim_top", (w + 0.16, trim_d, trim_t), (0.0, trim_y, h * 0.5 + 0.072), amber_trim, 0.008))
  objs.append(make_beveled_box("trim_bottom", (w + 0.16, trim_d, trim_t), (0.0, trim_y, -h * 0.5 - 0.072), amber_trim, 0.008))
  objs.append(make_beveled_box("trim_left", (trim_t, trim_d, h + 0.18), (-w * 0.5 - 0.072, trim_y, 0.0), amber_trim, 0.008))
  objs.append(make_beveled_box("trim_right", (trim_t, trim_d, h + 0.18), (w * 0.5 + 0.072, trim_y, 0.0), amber_trim, 0.008))

  # Machined brass corner bracket rivets
  for sx in (-1.0, 1.0):
    for sz in (-1.0, 1.0):
      objs.append(
        make_beveled_box(
          f"corner_cap_{'r' if sx > 0 else 'l'}_{'t' if sz > 0 else 'b'}",
          (0.24, 0.09, 0.24),
          (sx * (w * 0.5 + thick * 0.5), -0.09, sz * (h * 0.5 + thick * 0.5)),
          brass_mat,
          0.014,
        )
      )

  out_path = out_dir / "board_frame_z2.glb"
  size = export_objects_to_glb(objs, out_path)
  return (out_path.name, size)


def _build_enemy_pedestal_z2(out_dir: Path) -> tuple[str, int]:
  """Zone 2 (6-10F) precision engine diorama pedestal: obsidian & brushed brass with amber conduit."""
  clear_scene()
  obsidian = make_material("Mat_ped_z2_obsidian", "#181d26", roughness=0.28, metallic=0.78)
  steel = make_material("Mat_ped_z2_steel", "#262d3a", roughness=0.38, metallic=0.72)
  brass = make_material("Mat_ped_z2_brass", "#c99b52", roughness=0.24, metallic=0.92)
  bronze = make_material("Mat_ped_z2_bronze", "#7a5b32", roughness=0.34, metallic=0.84)
  amber = make_material(
    "Mat_ped_z2_amber",
    "#f59e0b",
    roughness=0.22,
    metallic=0.18,
    emissive_hex="#d97706",
    emissive_strength=0.92,
  )

  objs = []
  # Precision chamfered obsidian base tray
  objs.append(make_beveled_box("diorama_base_z2", (3.56, 3.24, 0.16), (0.0, 0.0, -0.78), obsidian, 0.04))
  objs.append(make_beveled_box("diorama_trim_z2", (3.62, 3.30, 0.036), (0.0, 0.0, -0.70), bronze, 0.012))

  # Stepped octagonal/circular machined obsidian plinth & brushed-brass rings
  objs.append(make_cylinder("ped_z2_core", 1.34, 0.68, 28, (0.0, 0.0, -0.36), obsidian, radius_top=1.42, smooth=True))
  objs.append(make_cylinder("ped_z2_collar", 1.50, 0.12, 32, (0.0, 0.0, -0.02), steel, smooth=True))
  objs.append(make_cylinder("ped_z2_deck", 1.28, 0.09, 32, (0.0, 0.0, 0.04), obsidian, smooth=True))
  objs.append(make_torus_ring("ped_z2_rim_outer", 1.50, 0.034, 40, 10, (0.0, 0.0, 0.04), brass, smooth=True))
  objs.append(make_torus_ring("ped_z2_rim_lower", 1.39, 0.028, 36, 10, (0.0, 0.0, -0.60), bronze, smooth=True))
  objs.append(make_torus_ring("ped_z2_inlay_brass", 1.06, 0.022, 36, 8, (0.0, 0.0, 0.092), brass, smooth=True))
  objs.append(make_torus_ring("ped_z2_conduit_amber", 0.78, 0.014, 36, 8, (0.0, 0.0, 0.090), amber, smooth=True))

  # 12 precision machined bronze collar fins & brass vernier lugs around the rim
  for i in range(12):
    ang = (2.0 * math.pi * i) / 12.0
    rx = math.cos(ang) * 1.46
    ry = math.sin(ang) * 1.46
    objs.append(
      make_beveled_box(
        f"ped_z2_fin_{i}",
        (0.16, 0.10, 0.56),
        (rx, ry, -0.32),
        brass if i % 3 == 0 else bronze,
        0.015,
        rotation=(0.0, 0.0, ang),
      )
    )
    lx = math.cos(ang) * 1.34
    ly = math.sin(ang) * 1.34
    objs.append(
      make_beveled_box(
        f"ped_z2_lug_{i}",
        (0.18 if i % 3 == 0 else 0.10, 0.06, 0.06),
        (lx, ly, 0.105),
        brass,
        0.008,
        rotation=(0.0, 0.0, ang),
      )
    )

  # Recessed clockwork gears integrated flush into the side of the plinth
  _add_gear("z2_gear_left", 0.44, 0.09, 10, (-1.42, -0.44, -0.30), (math.radians(84), 0.0, math.radians(24)), brass, objs)
  _add_gear("z2_gear_right", 0.50, 0.09, 12, (1.30, -0.56, -0.24), (math.radians(84), 0.0, math.radians(-20)), bronze, objs)

  out_path = out_dir / "enemy_pedestal_z2.glb"
  size = export_objects_to_glb(objs, out_path)
  return (out_path.name, size)


def _build_board_frame_z3(out_dir: Path) -> tuple[str, int]:
  """Zone 3 (11-15F) brushed titanium & deep indigo board frame with engraved vernier ticks."""
  clear_scene()
  indigo_mat = make_material("Mat_board_z3_indigo", "#181a38", roughness=0.40, metallic=0.66)
  titanium_mat = make_material("Mat_board_z3_titanium", "#697990", roughness=0.38, metallic=0.82)
  platinum_mat = make_material("Mat_board_z3_platinum", "#dbeafe", roughness=0.20, metallic=0.95)
  inner_mat = make_material("Mat_board_z3_inner", "#141825", roughness=0.72, metallic=0.14)
  cyan_trim = make_material(
    "Mat_board_z3_cyan_trim",
    "#67e8f9",
    roughness=0.20,
    metallic=0.22,
    emissive_hex="#67e8f9",
    emissive_strength=0.42,
  )
  violet_accent = make_material(
    "Mat_board_z3_violet",
    "#a78bfa",
    roughness=0.24,
    metallic=0.30,
    emissive_hex="#8b5cf6",
    emissive_strength=0.34,
  )

  w, h = 6.0, 5.0
  thick = 0.28
  depth = 0.34
  objs = []

  objs.append(make_beveled_box("board_back", (w + 0.24, 0.14, h + 0.24), (0.0, 0.26, 0.0), inner_mat, 0.02))

  # Brushed matte titanium outer frame bars over deep indigo inner bevels
  objs.append(make_beveled_box("frame_top", (w + thick * 2, depth, thick), (0.0, 0.08, h * 0.5 + thick * 0.5), titanium_mat, 0.026))
  objs.append(make_beveled_box("frame_bottom", (w + thick * 2, depth, thick), (0.0, 0.08, -h * 0.5 - thick * 0.5), indigo_mat, 0.026))
  objs.append(make_beveled_box("frame_left", (thick, depth, h + 0.04), (-w * 0.5 - thick * 0.5, 0.08, 0.0), titanium_mat, 0.026))
  objs.append(make_beveled_box("frame_right", (thick, depth, h + 0.04), (w * 0.5 + thick * 0.5, 0.08, 0.0), indigo_mat, 0.026))

  # Platinum hairline outer bezel lip
  lip_t = 0.040
  lip_d = 0.075
  lip_y = -0.106
  objs.append(make_beveled_box("lip_top", (w + thick * 2 + 0.04, lip_d, lip_t), (0.0, lip_y, h * 0.5 + thick - 0.014), platinum_mat, 0.008))
  objs.append(make_beveled_box("lip_bottom", (w + thick * 2 + 0.04, lip_d, lip_t), (0.0, lip_y, -h * 0.5 - thick + 0.014), titanium_mat, 0.008))
  objs.append(make_beveled_box("lip_left", (lip_t, lip_d, h + thick * 2), (-w * 0.5 - thick + 0.014, lip_y, 0.0), platinum_mat, 0.008))
  objs.append(make_beveled_box("lip_right", (lip_t, lip_d, h + thick * 2), (w * 0.5 + thick - 0.014, lip_y, 0.0), titanium_mat, 0.008))

  # Cold ice-cyan hairline inner trim
  trim_t = 0.032
  trim_d = 0.065
  trim_y = -0.095
  objs.append(make_beveled_box("trim_top", (w + 0.16, trim_d, trim_t), (0.0, trim_y, h * 0.5 + 0.072), cyan_trim, 0.006))
  objs.append(make_beveled_box("trim_bottom", (w + 0.16, trim_d, trim_t), (0.0, trim_y, -h * 0.5 - 0.072), cyan_trim, 0.006))
  objs.append(make_beveled_box("trim_left", (trim_t, trim_d, h + 0.18), (-w * 0.5 - 0.072, trim_y, 0.0), cyan_trim, 0.006))
  objs.append(make_beveled_box("trim_right", (trim_t, trim_d, h + 0.18), (w * 0.5 + 0.072, trim_y, 0.0), cyan_trim, 0.006))

  # Precision engraved vernier scale ticks aligned with column/row divisions
  tick_y = -0.098
  for i in range(13):
    x = -w * 0.5 + (w * i) / 12.0
    is_major = i % 2 == 0
    th = 0.11 if is_major else 0.065
    tw = 0.024 if is_major else 0.015
    mat = platinum_mat if is_major else indigo_mat
    objs.append(make_beveled_box(f"tick_t_{i}", (tw, 0.04, th), (x, tick_y, h * 0.5 + 0.165), mat, 0.003))
    objs.append(make_beveled_box(f"tick_b_{i}", (tw, 0.04, th), (x, tick_y, -h * 0.5 - 0.165), mat, 0.003))
  for j in range(11):
    z = -h * 0.5 + (h * j) / 10.0
    is_major = j % 2 == 0
    tw = 0.11 if is_major else 0.065
    th = 0.024 if is_major else 0.015
    mat = platinum_mat if is_major else indigo_mat
    objs.append(make_beveled_box(f"tick_l_{j}", (tw, 0.04, th), (-w * 0.5 - 0.165, tick_y, z), mat, 0.003))
    objs.append(make_beveled_box(f"tick_r_{j}", (tw, 0.04, th), (w * 0.5 + 0.165, tick_y, z), mat, 0.003))

  # Machined platinum corner brackets with subtle violet inlay
  for sx in (-1.0, 1.0):
    for sz in (-1.0, 1.0):
      tag = f"{'r' if sx > 0 else 'l'}_{'t' if sz > 0 else 'b'}"
      objs.append(
        make_beveled_box(
          f"corner_cap_{tag}",
          (0.24, 0.09, 0.24),
          (sx * (w * 0.5 + thick * 0.5), -0.09, sz * (h * 0.5 + thick * 0.5)),
          platinum_mat,
          0.012,
        )
      )
      objs.append(
        make_beveled_box(
          f"corner_inlay_{tag}",
          (0.08, 0.098, 0.08),
          (sx * (w * 0.5 + thick * 0.5), -0.095, sz * (h * 0.5 + thick * 0.5)),
          violet_accent,
          0.008,
        )
      )

  out_path = out_dir / "board_frame_z3.glb"
  size = export_objects_to_glb(objs, out_path)
  return (out_path.name, size)


def _build_enemy_pedestal_z3(out_dir: Path) -> tuple[str, int]:
  """Zone 3 (11-15F) matte titanium, deep indigo & glass prism monolith pedestal."""
  clear_scene()
  indigo = make_material("Mat_ped_z3_indigo", "#161834", roughness=0.28, metallic=0.74)
  matte_ti = make_material("Mat_ped_z3_titanium", "#5e6e86", roughness=0.44, metallic=0.78)
  platinum = make_material("Mat_ped_z3_platinum", "#dbeafe", roughness=0.20, metallic=0.95)
  prism_glass = make_material("Mat_ped_z3_prism", "#8cb6e0", roughness=0.08, metallic=0.24, alpha=0.80)
  cyan = make_material(
    "Mat_ped_z3_cyan",
    "#67e8f9",
    roughness=0.18,
    metallic=0.20,
    emissive_hex="#67e8f9",
    emissive_strength=0.85,
  )
  violet = make_material(
    "Mat_ped_z3_violet",
    "#a78bfa",
    roughness=0.22,
    metallic=0.22,
    emissive_hex="#8b5cf6",
    emissive_strength=0.62,
  )

  objs = []
  # Octagonal architectural base tray (distinguished from Z1 wood square and Z2 brass tray)
  objs.append(make_cylinder("diorama_base_z3", 1.98, 0.16, 8, (0.0, 0.0, -0.78), indigo, radius_top=1.90, smooth=False))
  objs.append(make_torus_ring("diorama_trim_z3", 1.93, 0.024, 8, 8, (0.0, 0.0, -0.70), platinum, smooth=False))

  # Stepped matte-titanium & deep-indigo plinth with precision vernier collars
  objs.append(make_cylinder("ped_z3_core", 1.32, 0.68, 16, (0.0, 0.0, -0.36), indigo, radius_top=1.42, smooth=False))
  objs.append(make_cylinder("ped_z3_collar", 1.50, 0.12, 32, (0.0, 0.0, -0.02), matte_ti, smooth=True))
  objs.append(make_cylinder("ped_z3_deck", 1.28, 0.09, 32, (0.0, 0.0, 0.04), indigo, smooth=True))
  objs.append(make_torus_ring("ped_z3_rim_outer", 1.50, 0.032, 48, 10, (0.0, 0.0, 0.04), platinum, smooth=True))
  objs.append(make_torus_ring("ped_z3_rim_lower", 1.39, 0.024, 40, 10, (0.0, 0.0, -0.60), matte_ti, smooth=True))
  objs.append(make_torus_ring("ped_z3_inlay_plat", 1.08, 0.018, 40, 8, (0.0, 0.0, 0.092), platinum, smooth=True))
  objs.append(make_torus_ring("ped_z3_conduit_cyan", 0.80, 0.014, 36, 8, (0.0, 0.0, 0.090), cyan, smooth=True))
  objs.append(make_torus_ring("ped_z3_conduit_violet", 0.54, 0.010, 32, 8, (0.0, 0.0, 0.090), violet, smooth=True))

  # 8 faceted glass prism buttresses + platinum vernier lugs (no gears)
  for i in range(8):
    ang = (2.0 * math.pi * i) / 8.0 + math.pi / 8.0
    rx = math.cos(ang) * 1.46
    ry = math.sin(ang) * 1.46
    objs.append(
      make_beveled_box(
        f"ped_z3_fin_{i}",
        (0.14, 0.12, 0.54),
        (rx, ry, -0.32),
        platinum if i % 2 == 0 else prism_glass,
        0.012,
        rotation=(0.0, 0.0, ang),
      )
    )
    lx = math.cos(ang) * 1.34
    ly = math.sin(ang) * 1.34
    objs.append(
      make_beveled_box(
        f"ped_z3_lug_{i}",
        (0.16 if i % 2 == 0 else 0.09, 0.055, 0.05),
        (lx, ly, 0.102),
        platinum if i % 2 == 0 else violet,
        0.006,
        rotation=(0.0, 0.0, ang),
      )
    )

  # 4 floating crystal scale markers positioned cleanly around the perimeter
  for i in range(4):
    ang = (math.pi * 0.5) * i + math.pi * 0.25
    mx = math.cos(ang) * 1.72
    my = math.sin(ang) * 1.72
    objs.append(
      make_beveled_box(
        f"ped_z3_prism_node_{i}",
        (0.12, 0.12, 0.34),
        (mx, my, -0.44),
        prism_glass,
        0.014,
        rotation=(0.12, 0.12, ang),
      )
    )

  out_path = out_dir / "enemy_pedestal_z3.glb"
  size = export_objects_to_glb(objs, out_path)
  return (out_path.name, size)


def build_board_and_pedestal(out_dir: Path) -> list[tuple[str, int]]:
  return [
    _build_board_frame(out_dir),
    _build_enemy_pedestal(out_dir),
    _build_board_frame_z2(out_dir),
    _build_enemy_pedestal_z2(out_dir),
    _build_board_frame_z3(out_dir),
    _build_enemy_pedestal_z3(out_dir),
  ]


if __name__ == "__main__":
  out = Path(__file__).resolve().parents[2] / "public" / "assets" / "models"
  for fname, sz in build_board_and_pedestal(out):
    print(f"BUILT {fname} ({sz} bytes)")
