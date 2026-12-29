"""Deterministic Principled BSDF material helpers for Blender 5.3.1."""

from __future__ import annotations

import bpy


def hex_to_linear_rgba(hex_color: str, alpha: float = 1.0) -> tuple[float, float, float, float]:
  cleaned = hex_color.lstrip("#")
  if len(cleaned) != 6:
    raise ValueError(f"Expected 6-digit hex color, got: {hex_color}")
  srgb = [int(cleaned[i : i + 2], 16) / 255.0 for i in (0, 2, 4)]
  linear = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
  return (linear[0], linear[1], linear[2], alpha)


def make_material(
  name: str,
  hex_color: str,
  roughness: float = 0.45,
  metallic: float = 0.05,
  emissive_hex: str | None = None,
  emissive_strength: float = 0.0,
  alpha: float = 1.0,
) -> bpy.types.Material:
  existing = bpy.data.materials.get(name)
  if existing is not None:
    return existing

  mat = bpy.data.materials.new(name=name)
  mat.use_nodes = True
  nt = mat.node_tree
  bsdf = nt.nodes.get("Principled BSDF")
  if bsdf is None:
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")

  bsdf.inputs["Base Color"].default_value = hex_to_linear_rgba(hex_color, 1.0)
  bsdf.inputs["Roughness"].default_value = roughness
  bsdf.inputs["Metallic"].default_value = metallic

  if "Alpha" in bsdf.inputs and alpha < 1.0:
    bsdf.inputs["Alpha"].default_value = alpha
    if hasattr(mat, "blend_method"):
      mat.blend_method = "BLEND"

  if emissive_hex is not None and emissive_strength > 0.0:
    if "Emission Color" in bsdf.inputs:
      bsdf.inputs["Emission Color"].default_value = hex_to_linear_rgba(emissive_hex, 1.0)
    if "Emission Strength" in bsdf.inputs:
      bsdf.inputs["Emission Strength"].default_value = emissive_strength

  return mat
