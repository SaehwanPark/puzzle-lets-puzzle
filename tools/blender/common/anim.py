"""Deterministic armature, rigid bone parenting, and NLA clip helpers (Blender 5.3.1)."""

from __future__ import annotations

import bpy
from mathutils import Euler, Matrix, Vector

BoneSpec = tuple[str, tuple[float, float, float], tuple[float, float, float], str | None]
PoseKeyframe = dict[str, tuple[tuple[float, float, float], tuple[float, float, float], tuple[float, float, float]]]


def create_armature(name: str, bone_specs: list[BoneSpec]) -> bpy.types.Object:
  """Create an armature from (bone_name, head, tail, parent_name) tuples."""
  arm_data = bpy.data.armatures.new(name)
  arm_obj = bpy.data.objects.new(name, arm_data)
  bpy.context.collection.objects.link(arm_obj)
  bpy.context.view_layer.objects.active = arm_obj
  bpy.ops.object.mode_set(mode="EDIT")

  created: dict[str, bpy.types.EditBone] = {}
  for bone_name, head, tail, parent_name in bone_specs:
    eb = arm_data.edit_bones.new(bone_name)
    eb.head = Vector(head)
    eb.tail = Vector(tail)
    eb.use_connect = False
    if parent_name is not None:
      eb.parent = created[parent_name]
    created[bone_name] = eb

  bpy.ops.object.mode_set(mode="OBJECT")
  for pb in arm_obj.pose.bones:
    pb.rotation_mode = "XYZ"
  return arm_obj


def attach_parts_to_bones(
  arm_obj: bpy.types.Object,
  parts: list[tuple[bpy.types.Object, str]],
) -> list[bpy.types.Object]:
  """Rigidly parent mesh objects to armature bones while preserving world transforms."""
  bpy.context.view_layer.update()
  objects: list[bpy.types.Object] = [arm_obj]
  for obj, bone_name in parts:
    # Bake object transform into vertices? Keep simple via exact matrix_parent_inverse.
    world_mat = obj.matrix_world.copy()
    bone = arm_obj.data.bones[bone_name]
    bone_tail_world = (
      arm_obj.matrix_world @ bone.matrix_local @ Matrix.Translation((0.0, bone.length, 0.0))
    )
    obj.parent = arm_obj
    obj.parent_type = "BONE"
    obj.parent_bone = bone_name
    obj.matrix_parent_inverse = bone_tail_world.inverted()
    obj.matrix_world = world_mat
    objects.append(obj)
  return objects


def _reset_pose(arm_obj: bpy.types.Object) -> None:
  for pb in arm_obj.pose.bones:
    pb.location = (0.0, 0.0, 0.0)
    pb.rotation_euler = Euler((0.0, 0.0, 0.0), "XYZ")
    pb.scale = (1.0, 1.0, 1.0)


def add_nla_clip(
  arm_obj: bpy.types.Object,
  clip_name: str,
  keyframes: list[tuple[int, PoseKeyframe]],
  *,
  fps: int = 24,
) -> None:
  """Author a deterministic NLA track clip compatible with Blender 5.3.1 slotted Actions.

  Each keyframe entry is (frame, {bone_name: (loc, rot_xyz_rad, scale)}).
  """
  scene = bpy.context.scene
  scene.render.fps = fps
  if arm_obj.animation_data is None:
    arm_obj.animation_data_create()

  action = bpy.data.actions.new(name=clip_name)
  arm_obj.animation_data.action = action
  _reset_pose(arm_obj)

  start_frame = keyframes[0][0]
  end_frame = keyframes[-1][0]

  animated_bones: set[str] = set()
  for _, pose in keyframes:
    animated_bones.update(pose.keys())

  for frame, pose in keyframes:
    scene.frame_set(frame)
    _reset_pose(arm_obj)
    for bone_name in sorted(animated_bones):
      pb = arm_obj.pose.bones[bone_name]
      if bone_name in pose:
        loc, rot, scl = pose[bone_name]
        pb.location = Vector(loc)
        pb.rotation_euler = Euler(rot, "XYZ")
        pb.scale = Vector(scl)
      pb.keyframe_insert(data_path="location", frame=frame)
      pb.keyframe_insert(data_path="rotation_euler", frame=frame)
      pb.keyframe_insert(data_path="scale", frame=frame)

  track = arm_obj.animation_data.nla_tracks.new()
  track.name = clip_name
  strip = track.strips.new(name=clip_name, start=start_frame, action=action)
  strip.frame_end = end_frame
  strip.use_auto_blend = False
  arm_obj.animation_data.action = None
  _reset_pose(arm_obj)
  scene.frame_set(1)


def make_speech_anchor(arm_obj: bpy.types.Object, location: tuple[float, float, float], bone_name: str) -> bpy.types.Object:
  """Create an empty marker node exported as `speech_anchor` for 2D comic bubbles."""
  anchor = bpy.data.objects.new("speech_anchor", None)
  anchor.empty_display_size = 0.1
  anchor.location = Vector(location)
  bpy.context.collection.objects.link(anchor)
  bpy.context.view_layer.update()
  world_mat = anchor.matrix_world.copy()
  bone = arm_obj.data.bones[bone_name]
  bone_tail_world = (
    arm_obj.matrix_world @ bone.matrix_local @ Matrix.Translation((0.0, bone.length, 0.0))
  )
  anchor.parent = arm_obj
  anchor.parent_type = "BONE"
  anchor.parent_bone = bone_name
  anchor.matrix_parent_inverse = bone_tail_world.inverted()
  anchor.matrix_world = world_mat
  return anchor
