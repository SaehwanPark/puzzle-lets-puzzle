"""Aisle of sliding folios below a roof lantern. Original 5:6 matte pair."""
from random import Random

import bpy
from mathutils import Vector

from common.materials import make_material
from stone_gallery.plates import course, mineral, stage


def desk_light():
  return make_material('Reader lamp', '#ac865c', .28, .43, '#ffcb74', 2.45)


def clerestory():
  # The tall stacks curve around an empty central shaft. The split skylight
  # between two mezzanines remains visible through the ribs in the near plate.
  blue = mineral('Prussian blue', '#466377', '#101928', .8, distant=True)
  glass = make_material('Opal', '#afcdd2', .34, .23, '#96e3e6', 1.18)
  cove = mineral('Slate', '#294256', '#0e1624', 1.6, distant=True)
  metal = mineral('Verdigris', '#779a98', '#243537', .71, distant=True)
  lamp = desk_light()
  course((0,27,6), (38,1,28), cove)
  course((0,23,6), (9,1,19), blue)
  course((0,20,-1.4), (29,23,2.6), cove)
  for s in (-1,1):
    for j in range(4):
      x, y = s*(.41+j*.84), 21.3-j*.77
      top = 14-j*1.86
      course((x,y,(top+1)/2), (.74,.29,top-1), glass)
      course((x+s*.4,y-.3,5.7), (.12,.93,13.5), cove)
      for i in range(3):
        course((x,y-.19,2.49+i*3.22), (.79,.25,.098), blue)
    for x,y in [(4,16.5),(5.83,11.4),(6.63,8.05)]:
      x *= s
      course((x,y,3.34), (2.55,3.15,15), cove)
      for i in range(5):
        z = i*2.11-.19
        course((x,y-1.66,z), (2.71,.44,.16), metal)
        for j in range(6):
          course((x+s*(j*.386-.95),y-1.65,z+1.03), (.329,.22,1.81), blue,.012)
        course((x,y-1.92,z+.22), (2.48,.043,.045), lamp,.005)
        course((x,y-1.75,z+.26), (2.8,.51,.066), cove)
    # Floating bronze lift rails punctuate the upper air, off the actor's axis.
    for j in range(2):
      x = s*(2.94+.328*j)
      course((x,10,5.45), (.089,.11,12), metal)
    course((s*3.1,9.72,4.22+s*1.39), (.59,.69,1.56), cove)
    course((s*3.1,9.32,4.31+s*1.39), (.18,.24,1.03), lamp)
    for j in range(7):
      course((s*(1.92+j*.544),10.9,.28+j*.246), (.585,1.6,.26), blue)
  for y,z in [(16,1.7),(12.87,5.5)]:
    course((0,y,z), (11,1.13,.32), blue)
    course((0,y-.58,z+.058), (11,.07,.047), metal)
    course((0,y-.54,z+.96), (11,.078,.074), metal)
    for j in range(-11,12):
      course((j*.44,y-.54,z+.55), (.045,.074,.76), cove,.005)


def catalogue():
  # The drawers face into the aisle. Strips of reflected window light and
  # irregular tablet sizes keep a readable shelf rhythm at battlefield scale.
  rng = Random(906)
  ink = mineral('Ink stone', '#293e48', '#0d131d', .84, .38)
  floor = mineral('Worn zinc', '#517078', '#192638', 1.67, .43)
  felt = make_material('Deep linen', '#141c27', .78, .08)
  bronze = make_material('Bronze', '#a28158', .34, .69)
  edge = make_material('Shelf ends', '#638488', .38, .53)
  lamp = desk_light()
  books = [make_material('Binding '+str(i), rgb, .46, .26) for i,rgb in enumerate(
    ['#56747a', '#314958', '#293544', '#67584a', '#304454', '#617b82'])]
  for j in range(12):
    y = j*1.018-4.96
    # A sliding double track guides the shelves. Nothing interrupts the landing.
    course((0,y,-.122),(3.8,1.007,.244),floor,.014)
    for s in (-1,1):
      course((s*2.47,y,-.123),(1.12,1.006,.246),ink,.011)
      course((s*1.832,y,.005),(.034,.992,.012),bronze,.003)
      course((s*2.087,y,.013),(.109,1.014,.022),edge,.005)
  for s in (-1,1):
    for i in range(4):
      # Three levels of cases per bay. A front edge emerges from every jamb.
      y = -.87+2.22*i
      x = 3.37+.39*(i==3)
      course((s*(x+.273),y,3.64),(1.07,2.14,7.39),felt)
      for j in range(3):
        z = j*2.13
        course((s*(x-.23),y,z+.243),(.85,2.21,.46),ink,.03)
        course((s*(x-.244),y,z+.42),(.883,2.23,.042),bronze,.005)
        course((s*(x-.36),y-1.013,z+1.23),(.589,.232,1.59),edge,.023)
        course((s*(x-.34),y-1.147,z+1.23),(.399,.077,1.53),felt,.007)
        course((s*(x-.34),y-1.197,z+1.23),(.058,.04,1.18),bronze,.005)
        for n in range(3):
          h = z+.5+n*.521
          course((s*(x-.193),y,h),(.731,2,.072),ink,.008)
          for k in range(9):
            height = rng.uniform(.293,.439)
            course((s*(x-.343),y-.759+k*.192,h+.042+height/2),
                   (rng.uniform(.28,.41),.171,height),rng.choice(books),.008)
        course((s*(x-.197),y,z+2.057),(.976,2.218,.121),ink)
        course((s*(x-.68),y,z+2.003),(.05,1.97,.037),lamp,.005)
        # An index tab cantilevers out over the floor, backlit on one edge.
        if j==1:
          course((s*(x-.855),y-.771,z+.73),(.58,.117,1.293),ink,.018)
          for k in range(1+i%3):
            course((s*(x-.92),y-.844,z+.42+.13*k),(.278,.043,.043),lamp,.004)
          course((s*(x-1.154),y-.771,z+1.03),(.045,.126,.89),edge,.005)
      course((s*2.74,y,6.09),(1.8,1.77,.368),ink,.04)
      course((s*2.21,y,5.844),(.664,1.34,.096),bronze)
      course((s*1.54,y-.31,5.89),(2.23,.2,.198),edge)
    for j in range(4):
      course((s*1.55,6.78+j*.598,-.11+j*.133),(3.06,.609,.244),ink,.01)
    bpy.ops.object.light_add(type='AREA', location=(s*1.57,-1.4,2.76))
    glow = bpy.context.object
    glow.rotation_euler = Vector((s,1.1,-.9)).to_track_quat('-Z','Y').to_euler()
    glow.data.size, glow.data.energy, glow.data.color = 2.2, 54, (1,.65,.37)


def render_plates(directory):
  directory.mkdir(parents=True, exist_ok=True)
  for name,build in [('clerestory',clerestory),('catalogue',catalogue)]:
    scene = stage(name=='clerestory')
    sun = next(o for o in scene.objects if o.type=='LIGHT')
    sun.rotation_euler = Vector((-.7,.38,-1)).to_track_quat('-Z','Y').to_euler()
    sun.data.color, sun.data.energy = (.75,.89,1),2.88
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.18,.243,.43,1)
    bpy.ops.object.light_add(type='AREA',location=(1.2,2.81,5.67))
    key = bpy.context.object
    key.rotation_euler = Vector((-.41,-.77,-1)).to_track_quat('-Z','Y').to_euler()
    key.data.color,key.data.size,key.data.energy = (.59,.91,1),3.16,424
    build()
    scene.render.filepath = str(directory / (name+'.png'))
    bpy.ops.render.render(write_still=True)
