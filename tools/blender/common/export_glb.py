"""Deterministic glTF 2.0 (.glb) export helper."""

from __future__ import annotations

from pathlib import Path
import bpy

from .scene import ensure_object_mode


def export_objects_to_glb(objects: list[bpy.types.Object], output_path: Path) -> int:
  """Select the given objects (sorted deterministically by name) and export to GLB."""
  ensure_object_mode()
  output_path.parent.mkdir(parents=True, exist_ok=True)

  bpy.ops.object.select_all(action="DESELECT")
  ordered = sorted(objects, key=lambda o: o.name)
  for obj in ordered:
    obj.select_set(True)
  if ordered:
    bpy.context.view_layer.objects.active = ordered[0]

  bpy.ops.export_scene.gltf(
    filepath=str(output_path),
    export_format="GLB",
    use_selection=True,
    export_yup=True,
    export_apply=True,
    export_normals=True,
    export_texcoords=False,
    export_tangents=False,
    export_materials="EXPORT",
    export_cameras=False,
    export_lights=False,
    export_animations=False,
    export_extras=False,
  )

  return output_path.stat().st_size
