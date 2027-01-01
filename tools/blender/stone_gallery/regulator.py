"""The gallery regulator. Blender Z up, viewer at -Y. All structures are ours."""

from pathlib import Path

from common.anim import add_nla_clip, attach_parts_to_bones, create_armature, make_speech_anchor
from common.assembly import Assembly
from common.export_glb import export_objects_to_glb
from common.materials import make_material
from common.scene import clear_scene


def diamond(x, z, w, high, low):
  return [(x, z+high), (x+w, z), (x, z-low), (x-w, z)]


def mirror(points, side):
  return [(side*x, z) for x, z in points]


def pose(x=0, lift=0, depth=0, roll=0, yaw=0, pitch=0):
  return ((x, lift, depth), (pitch, yaw, roll), (1, 1, 1))


class Gallery(Assembly):
  """One material per finish. Edge lights are deliberately separate from jade."""
  def __init__(self):
    super().__init__()
    self.stone = make_material('Calcite', '#d6cbb2', .68, .035)
    self.shade = make_material('Ashlar', '#878885', .65, .06)
    self.iron = make_material('Iron', '#394757', .32, .79)
    self.dark = make_material('Basalt', '#15212d', .59, .32)
    self.trim = make_material('Nickel', '#8d9ca5', .28, .65)
    self.brass = make_material('Brass', '#b7874d', .33, .76)
    self.edge = make_material('Witness', '#c59658', .25, .72)
    self.port = make_material('Relay', '#275569', .25, .45)
    self.gem = make_material('Heart_core', '#51c391', .21, .23)
    self.bone = 'span'

  def rail(self, mat, start, end, y, w, depth=.06, bevel=.005):
    x, z = start
    u, v = end
    f = w*.5/((u-x)**2 + (v-z)**2)**.5
    a, b = (z-v)*f, (u-x)*f
    self.relief(mat, [(x+a, z+b), (x-a, z-b), (u-a, v-b), (u+a, v+b)], y, depth, bevel)

  def facet(self, mat, polygon, ridge, back, bevel=.009):
    """Loft the front to a stepped ridge instead of painting broad faces flat."""
    self.loft(mat, [[(x, back, z) for x, _, z in polygon], polygon, ridge], bevel)

  def jewel(self, z, y, w, high, low):
    rim = diamond(0, z, w, high, low)
    for i in range(4):
      x1, z1 = rim[i-1]
      x2, z2 = rim[i]
      self.loft(self.gem, [[(x1, y+.08, z1), (x2, y+.08, z2), (0, y+.08, z)],
                           [(x1, y, z1), (x2, y, z2), (0, y-.15, z+.05)]], .003)

  def trunnion(self, x, z, y, r):
    self.pin(self.iron, x, y, z, r, .32)
    self.pin(self.brass, x, y-.018, z, r*.79, .046)
    self.pin(self.dark, x, y-.037, z, r*.57, .048)
    self.relief(self.trim, diamond(x, z, r*.30, r*.39, r*.39), y-.049, .031, .005)

  def cast(self, mat, side, sections, start=0., end=1., inset=0., depth=.27, bevel=.01):
    """Carve a fluted plate between two rails, preserving the keel through the bend.

    Each section records the projected left/right edges, height, depth and camber.
    The stone tapers and twists toward its free edge.
    """
    profiles = []
    for left, right, z, y, camber in sections:
      middle = .36 if start < .36 < end else (start+end)*.5
      def point(t, offset=0):
        arc = camber*(1-abs(t-.36)*1.65)
        return (side*(left+(right-left)*t), y+inset-arc+offset, z)
      profiles.append([point(start), point(middle), point(end),
                       point(end, depth), point(middle, depth), point(start, depth)])
    self.loft(mat, profiles, bevel)


def export_actor(output: Path, key, rig, sculpt, clips):
  clear_scene()
  arm = create_armature(key, [
    (name, (x, y, z), (x, y, z+.46), parent)
    for name, x, y, z, parent in rig
  ])
  part = Gallery()
  sculpt(part)
  objects = attach_parts_to_bones(arm, list(part.meshes()))
  objects.append(make_speech_anchor(arm, (1.35, 0, 2.42), 'span'))
  for name, frames in clips.items():
    add_nla_clip(arm, name, frames)
  path = output / (key+'.glb')
  return path.name, export_objects_to_glb(objects, path, export_animations=True, export_apply=False)
