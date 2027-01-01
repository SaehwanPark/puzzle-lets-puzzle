"""A hanging keystone, two hinged voussoirs and a plumb. Blender Z up, -Y front."""

from collections import defaultdict
from math import cos, pi, sin
from pathlib import Path

import bmesh
from mathutils import Vector

from common.anim import add_nla_clip, attach_parts_to_bones, create_armature, make_speech_anchor
from common.export_glb import export_objects_to_glb
from common.materials import make_material
from common.scene import clear_scene, finalize_mesh_object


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


def mantle(a, side, ivory, ash, iron, bronze, black):
  # The front ridge and both edges sweep along different cubics. The two ends
  # converge to a thin blade. Channels share this surface, even through the bend.
  def surface(t, v, offset):
    u = 1-t
    def bez(start, p, q, end):
      return u**3*start + 3*t*u*u*p + 3*t*t*u*q + t**3*end
    outer = Vector((bez(.24, 1.47, 2.13, 1.89), bez(2.35, 2.30, 1.72, .24)))
    inner = Vector((bez(.18, .82, 1.20, 1.86), bez(1.63, 1.37, 1.20, .22)))
    x, z = outer.lerp(inner, v)
    depth = -.35 + .49*t - (.157 - .105*t) * (1-abs(v-.39)*1.8)
    return side*x, depth+offset, z

  def sweep(mat, t0, t1, lo, hi, y, width, edge=.008):
    steps = max(2, int(31*(t1-t0)))
    mid = .39 if lo < .39 < hi else (lo+hi)*.5
    section = [(lo, y), (mid, y), (hi, y),
               (hi, y+width), (mid, y+width), (lo, y+width)]
    a.loft(mat, [[surface(t0+(t1-t0)*i/steps, v, offset)
                  for v, offset in section] for i in range(steps+1)], edge)

  a.bone = 'west' if side < 0 else 'east'
  sweep(black, .01, .972, -.024, 1.04, .13, .32, .018)
  sweep(iron, .005, .89, -.018, 1.02, .038, .14)
  sweep(bronze, .064, .86, .957, .994, -.006, .08)
  # Three large cut stones, a bronze repair on just the western slab.
  for start, end, mat in ((.02, .255, ivory), (.272, .59, ivory), (.603, .87, ash)):
    sweep(mat, start, end, .025, .914, -.055, .14, .014)
    sweep(black, start, end, .122, .158, -.059, .008, 0)
    sweep(bronze, start, end, .165, .184, -.061, .01, 0)
    sweep(iron, start, end, .762, .783, -.06, .008, 0)
  if side < 0:
    sweep(bronze, .438, .466, -.012, .977, -.085, .31)
  sweep(bronze, .257, .268, .04, .96, -.032, .17)
  sweep(iron, .884, .999, .0, 1., -.036, .17)
  for t in (.212, .308, .55, .646):
    x, y, z = surface(t, .602, -.082)
    a.pin(iron, x, y, z, .038, .07)
    a.pin(bronze, x, y-.006, z, .021, .025)

  def mirror(points):
    return [(side*x, z) for x, z in points]
  # Exposed drive strut, with a shadow gap and a second, shorter stone edge.
  a.relief(iron, mirror([(.31, 1.99), (1.26, 1.54), (1.27, 1.20),
                         (.60, 1.42), (.24, 1.75)]), -.115, .40, .026)
  a.relief(bronze, mirror([(.52, 1.59), (1.18, 1.36), (1.17, 1.32),
                           (.52, 1.53)]), -.142, .04, .006)
  a.relief(black, mirror([(.71, 1.45), (1.09, 1.38), (1.31, .93),
                          (1.39, .08), (1.08, .51)]), .011, .26, .015)
  a.relief(ash, mirror([(.82, 1.33), (1.07, 1.22), (1.28, .76),
                        (1.37, .15), (1.14, .56)]), -.068, .155, .009, .94)
  a.relief(bronze, mirror([(.77, 1.24), (.84, 1.20), (1.13, .48),
                           (1.02, .67)]), -.02, .04, .006)
  for i in range(4):
    x, z = .55+.128*i, 1.40-.057*i
    a.relief(iron, mirror([(x, z), (x+.078, z-.03), (x+.19, z-.38+i*.041),
                           (x+.11, z-.30+i*.04)]), .07, .18, .008)
  a.pin(iron, side*.506, -.345, 1.52, .13, .37)
  a.pin(bronze, side*.506, -.369, 1.52, .091, .044)
  a.pin(black, side*.506, -.385, 1.52, .051, .034)


def build_parts():
  ivory = make_material('Calcite', '#e6dcc1', .64, .04)
  ash = make_material('Ashlar', '#969b98', .62, .09)
  iron = make_material('Blued_iron', '#425367', .35, .74)
  black = make_material('Basalt', '#17232e', .62, .22)
  bronze = make_material('Clasp', '#be955f', .32, .72)
  vitreous = make_material('Jade', '#15423c', .22, .38)
  core = make_material('Heart_core', '#54cfa7', .21, .15)
  a = Assembly()
  for side in (-1, 1):
    mantle(a, side, ivory, ash, iron, bronze, black)

  a.bone = 'keystone'
  a.relief(black, [(-.41, 2.47), (.41, 2.47), (.54, 1.65), (.30, .8),
                   (0, .51), (-.30, .8), (-.54, 1.65)], -.50, .91, .037, .86)
  # A pitched lock enters the crown along a bronze guide.
  a.relief(bronze, [(0, 2.79), (.40, 2.46), (.31, 2.28), (-.31, 2.28), (-.4, 2.46)],
           -.41, .51, .019)
  a.relief(iron, [(0, 2.73), (.35, 2.44), (0, 1.86), (-.35, 2.44)],
           -.61, .47, .013)
  a.relief(bronze, [(0, 2.7), (.042, 2.57), (.022, 2.18), (-.022, 2.18), (-.042, 2.57)],
           -.753, .16, .005)
  # A pointed lintel behind the inset gem; the body remains dark around it.
  a.relief(iron, [(0, 2.44), (.48, 1.64), (0, .60), (-.48, 1.64)],
           -.575, .28, .015, .92)
  for side in (-1, 1):
    def wing(points):
      return [(side*x, z) for x, z in points]
    # One uninterrupted axial channel. Paired studs here read as a face at play size.
    a.loft(ivory, [
      [(side*x, y, z) for x, y, z in ((.046, -.737, 2.685), (.475, -.551, 2.395),
                                       (.363, -.551, 2.093), (.087, -.737, 1.885))],
      [(side*x, -.294, z) for x, z in ((.046, 2.685), (.475, 2.395),
                                        (.363, 2.093), (.087, 1.885))]], .017)
    a.relief(iron, wing([(.39, 1.61), (.52, 1.77), (.39, 1.1),
                         (.16, .59), (.20, 1.18)]), -.466, .41, .014)
    a.relief(bronze, wing([(.42, 1.33), (.45, 1.45), (.36, 1.04),
                           (.23, .77)]), -.492, .045, .005)

  a.bone = 'plumb'
  def lozenge(w, up, mid, low):
    return [(0, up), (w, mid), (0, low), (-w, mid)]
  a.relief(black, lozenge(.35, 1.87, .91, -.237), -.383, .60, .017)
  a.relief(bronze, lozenge(.30, 1.50, .855, -.19), -.455, .14, .011)
  # Split the white point down its arris, with a real change of plane.
  for side in (-1, 1):
    a.loft(ivory if side < 0 else ash, [
      [(0, -.60, 1.18), (side*.255, -.47, .84), (0, -.53, -.115)],
      [(0, -.42, 1.18), (side*.255, -.42, .84), (0, -.42, -.115)]], .007)
  a.relief(iron, lozenge(.062, 1.05, .70, .11), -.62, .098, .005)
  a.relief(bronze, lozenge(.026, .857, .665, .32), -.632, .02, .003)
  a.bone = 'iris'
  for mat, size, top, bottom, front in (
      (black, .386, 2.08, .89, -.654), (bronze, .328, 2.007, .965, -.69),
      (iron, .304, 1.968, 1.015, -.74), (vitreous, .235, 1.89, 1.08, -.798)):
    a.relief(mat, lozenge(size, top, 1.52, bottom), front, .122, .008, .91)
  # Four facets meet at a raised ridge, with a narrow independently lit heart.
  for side in (-1, 1):
    for end in (1.843, 1.139):
      a.loft(core, [
        [(0, -.865, end), (side*.185, -.828, 1.52), (0, -1.007, 1.52)],
        [(0, -.767, end), (side*.185, -.767, 1.52), (0, -.767, 1.52)]], .003)
  a.relief(make_material('Heart_slit', '#d9fff7', .14, .21),
           lozenge(.026, 1.674, 1.52, 1.334), -1.015, .11, .003)
  return list(a.meshes())


def animate(arm):
  # Vertical bones: local Y raises the part. Local Z turns in the picture plane.
  def pose(rise=0, opening=0, tilt=0, fall=0, twist=0):
    def rigid(dx=0, dy=0, dz=0, roll=0, yaw=0, pitch=0):
      return ((dx, dy, dz), (pitch, yaw, roll), (1, 1, 1))

    return {
      'keystone': rigid(dy=rise, roll=tilt, yaw=twist, pitch=-.16*fall),
      'west': rigid(-opening*.28-fall*.56, -.48*fall, -.48*fall,
                    -opening*.44+fall*.80, .21*opening),
      'east': rigid(opening*.28+fall*.79, -.36*fall, -.29*fall,
                    opening*.44-fall*.41, -.21*opening),
      'plumb': rigid(dy=.32*opening-.44*fall, roll=-.4*fall),
      'iris': rigid(dy=.04*opening-.20*fall, dz=.15*opening+.47*fall, yaw=fall*1.7),
    }

  add_nla_clip(arm, 'Idle', [(1, pose(-.033)), (43, pose(.052, .054, .012, twist=.043)),
                             (85, pose(-.033))])
  add_nla_clip(arm, 'Telegraph', [(1, pose(.084, .84)), (15, pose(.14, 1)),
                                  (36, pose(.084, .84))])
  add_nla_clip(arm, 'Hit', [(1, pose()), (3, pose(.11, -.11, .10, twist=-.19)),
                           (7, pose(-.025, .16, -.04)), (13, pose())])
  add_nla_clip(arm, 'Defeat', [(1, pose()), (5, pose(.11, .36, -.02, .08)),
                              (12, pose(-.08, .59, .07, .71, .20)),
                              (23, pose(-.63, .60, -.12, 1, .55))])


def build_enemy_golem_stone(out_dir: Path) -> tuple[str, int]:
  """Retain the existing lookup key and speech socket of the 1F actor."""
  clear_scene()
  pivots = [('keystone', 0, 0, 1.48), ('west', -.48, -.04, 1.53),
            ('east', .48, -.04, 1.53), ('plumb', 0, 0, 1.22), ('iris', 0, -.69, 1.52)]
  arm = create_armature('Gallery_keeper', [
    (name, (x, y, z), (x, y, z+.4), None if name == 'keystone' else 'keystone')
    for name, x, y, z in pivots
  ])
  objects = attach_parts_to_bones(arm, build_parts())
  objects.append(make_speech_anchor(arm, (1.06, 0, 2.41), 'keystone'))
  animate(arm)
  path = out_dir / 'enemy_golem_stone.glb'
  return path.name, export_objects_to_glb(objects, path, export_animations=True, export_apply=False)
