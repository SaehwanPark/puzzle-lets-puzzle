"""Deterministic glTF 2.0 (.glb) export helper."""

from __future__ import annotations

from pathlib import Path
import bpy

from .scene import ensure_object_mode


def export_objects_to_glb(
  objects: list[bpy.types.Object],
  output_path: Path,
  *,
  export_animations: bool = False,
  export_apply: bool = True,
) -> int:
  """Select the given objects (sorted deterministically by name) and export to GLB."""
  ensure_object_mode()
  output_path.parent.mkdir(parents=True, exist_ok=True)

  bpy.ops.object.select_all(action="DESELECT")
  ordered = sorted(objects, key=lambda o: o.name)
  for obj in ordered:
    obj.select_set(True)
  if ordered:
    bpy.context.view_layer.objects.active = ordered[0]

  kwargs = {
    "filepath": str(output_path),
    "export_format": "GLB",
    "use_selection": True,
    "export_yup": True,
    "export_apply": export_apply,
    "export_normals": True,
    "export_texcoords": False,
    "export_tangents": False,
    "export_materials": "EXPORT",
    "export_cameras": False,
    "export_lights": False,
    "export_animations": export_animations,
    "export_extras": False,
  }
  if export_animations:
    kwargs["export_animation_mode"] = "NLA_TRACKS"
    kwargs["export_nla_strips"] = True
    kwargs["export_force_sampling"] = True
    kwargs["export_bake_animation"] = False
    kwargs["export_frame_range"] = False

  bpy.ops.export_scene.gltf(**kwargs)
  return output_path.stat().st_size
