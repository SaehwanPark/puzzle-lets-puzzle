"""Rigid bevelled masonry shared by the gallery actors."""

from collections import defaultdict
from math import cos, pi, sin

import bmesh
from mathutils import Vector

from .scene import finalize_mesh_object


class Assembly:
  """Accumulate the cut surfaces in one rigid mesh per material and hinge."""

  def __init__(self):
    self.groups = defaultdict(bmesh.new)
    self.bone = 'keystone'

  def loft(self, mat, profiles, bevel=.012):
    mesh = self.groups[self.bone, mat]
    loops = [[mesh.verts.new(v) for v in profile] for profile in profiles]
    faces = [mesh.faces.new(loops[0]), mesh.faces.new(loops[-1][::-1])]
    for a, b in zip(loops, loops[1:]):
      for j in range(len(a)):
        faces.append(mesh.faces.new((a[j-1], b[j-1], b[j], a[j])))
    bmesh.ops.recalc_face_normals(mesh, faces=faces)
    if bevel:
      mesh.normal_update()
      edges = {e for f in faces for e in f.edges if e.calc_face_angle() > .32}
      bmesh.ops.bevel(mesh, geom=list(edges), offset=bevel, segments=2,
                      affect='EDGES', clamp_overlap=True)

  def relief(self, mat, points, y, depth, bevel=.012, inset=1):
    """Bevelled inlay or plate, optionally tapered towards the viewer."""
    center = sum((Vector(p) for p in points), Vector((0, 0))) / len(points)
    front = [center + (Vector(p) - center)*inset for p in points]
    self.loft(mat, [[(x, y+depth, z) for x, z in points],
                    [(x, y, z) for x, z in front]], bevel)

  def pin(self, mat, x, y, z, radius, length):
    self.loft(mat, [[(x+radius*cos(j*pi/6), d, z+radius*sin(j*pi/6))
                     for j in range(12)] for d in (y, y+length)], min(.009, radius*.18))

  def meshes(self):
    for (bone, mat), bm in self.groups.items():
      yield finalize_mesh_object(bone + '_' + mat.name, bm, mat), bone
