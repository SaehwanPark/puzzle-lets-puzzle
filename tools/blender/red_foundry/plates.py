"""A tapping floor below a bank of blast stacks, photographed along the mould rails."""
from math import hypot

import bpy
from mathutils import Vector

from common.materials import make_material
from stone_gallery.plates import course, mineral, solid, stage


def girder(start, end, y, width, depth, mat, bevel=.018):
  """Bridge two points in the vertical plane with a mitred rectangular beam."""
  x, z = start
  u, v = end
  t = width*.5/hypot(u-x, v-z)
  a, b = (z-v)*t, (u-x)*t
  profile = [(x+a, z+b), (x-a, z-b), (u-a, v-b), (u+a, v+b)]
  pts = [(i, j, k) for j in (y, y+depth) for i, k in profile]
  faces = [(0,1,2,3), (4,7,6,5)] + [(i-1 if i else 3, i, i+4, (i-1)%4+4) for i in range(4)]
  solid('Braced beam', pts, faces, mat, bevel)


def pour():
  return make_material('Hot seam', '#cf8350', .47, .08, '#ff9c53', 2.35)


def stacks():
  ash = mineral('Ash', '#847e78', '#242b32', 1.1, distant=True)
  steel = mineral('Smoke', '#3c4856', '#111824', .62, distant=True)
  plate = mineral('Mill scale', '#657382', '#192232', 1.8, distant=True)
  hot = pour()
  # A cold clerestory. Daylight enters between the roofs and a distant flue bank.
  for n in range(-5, 6):
    x = n*4.4
    height = [8.2, 13.2, 12.1, 9.7][(n+1)%4]
    course((x,41,height/2-2), (3.38,6,height+4), plate)
    course((x,41,height), (3.84,6.4,.42), steel)
    course((x-1.15,41,height+3.8), (.77,1.64,7.6), steel)
    course((x-1.15,41,height+7.6), (1,1.78,.32), ash)
  course((0,30,1.2), (42,3,10), steel)
  for s in (-1,1):
    # Tapered stacks are seen receding in pairs. Their flanges register the
    # scale of the tiny inspection gantries that bridge them.
    for n, (x,y,h) in enumerate([(5.87,9,8.1), (4.88,17,10.6), (2.94,25,9.2)]):
      x *= s
      h += s*(.42 if n==1 else -.62)
      course((x,y,1.5), (3.17,3.83,7.35), steel)
      for k in (-1,1):
        girder((x+k*1.33,3.48),(x+k*.64,h),y-1.52,.41,3.04,plate)
        girder((x+k*1.47,3.48),(x+k*.78,h),y-1.71,.093,.36,ash)
      course((x,y,(h+4)*.5), (1.32,2.51,h-3.8), plate)
      for z, w in [(2.65,3.49),(3.48,3.6),(h-.64,2.14),(h,2.24)]:
        course((x,y,z), (w,4.31,.22), steel)
        course((x,y,z+.12), (w+.13,4.46,.071), ash)
      # The running tap is inset in a dark masonry reveal.
      course((x,y-2.08,1.27), (1.24,.41,3.99), plate)
      course((x,y-2.35,1.27), (.67,.19,3.91), steel)
      for k in (-1,1):
        course((x+k*.108,y-2.51,1.11), (.139,.086,3.2), hot)
      course((x,y-2.48,2.74), (1.34,.71,.28), steel)
    # Inclined hoist superstructure above the quiet centre.
    for z in (5.32,5.79):
      girder((s*7,z+3.6),(s*.65,z),11,.17,.62,steel)
    for j in range(7):
      x = 1.07+j*.84
      z = 5.55+(x-.65)*3.6/6.35
      girder((s*(x-.39),z-.42),(s*(x+.39),z+.42),11,.074,.2,plate)
    course((s*2.6,12.7,5.36),(5.24,.74,.27),steel)
    # Rear headhouse over the charging floor. The narrow high furnace doors
    # sit behind both actors, far enough apart to keep the horizon dark.
    course((s*3.36,15.5,2.21),(1.84,2.9,5.64),steel)
    course((s*3.36,13.94,2.71),(1.36,.37,4.47),plate)
    course((s*3.36,13.67,2.67),(1.15,.29,4.22),steel)
    course((s*3.36,13.49,2.55),(.78,.18,3.84),hot)
    for k in range(3):
      course((s*3.36,13.36,3.64+k*.32),(1.14,.2,.22),plate)
    for k in range(2):
      course((s*(3.36+(-1)**k*.19),13.14,2.66),(.095,.29,4.13),steel)
    course((s*3.36,13.16,4.91),(2.15,.89,.37),ash)
    # Catch basins, capped by dark bridge plates in perspective.
    course((s*4.16,12,-.12), (3.87,21,.16),hot)
    for j in range(7):
      course((s*4.16,3+j*2.7,.11), (3.92,2.1,.35),steel)
  course((0,14,-.31), (40,38,.44),steel)
  course((0,18,1.88), (10.4,2.12,.33), plate)
  for j in range(-6,7):
    course((j*.709,16.94,2.31), (.055,.063,.64),steel)
  course((0,16.94,2.63), (9.12,.061,.087),steel)


def tapping():
  refractory = mineral('Refractory', '#897866', '#303744', 2.14, .57)
  bluesteel = mineral('Scale', '#455065', '#171d27', 1.47, .45)
  iron = make_material('Chilled iron', '#273242', .46, .52)
  brass = make_material('Brazed joint', '#a38563', .36, .63)
  hot = pour()
  # Level, uninterrupted floor for the contact shadows. Each recessed trough
  # passes beneath a series of offset baffles, cooling towards the viewer.
  for j in range(11):
    y = j*1.27-5
    for k in (-1,0,1):
      course((k*1.487,y,-.142), (1.46,1.256,.274), bluesteel,.025)
    for s in (-1,1):
      course((s*1.983,y,.008),(.07,1.235,.027),brass,.004)
      course((s*2.55,y,-.202),(.69,1.27,.17),hot,.009)
      course((s*2.89,y,-.07),(.144,1.24,.36),iron)
      course((s*2.29,y,-.04),(.137,1.24,.28),iron)
      course((s*2.586,y+.41,.069),(.604,.192,.13),refractory,.014,s*.21)
      course((s*4.1,y,-.18),(2.4,1.24,.48),refractory)
  for y in (-1.05,2.07,5.31):
    # A pitched transfer bridge carries the skip, supported by the two knees.
    course((0,y,6.42),(3.38,.68,.39),iron)
    course((0,y,6.23),(3.14,.78,.096),brass)
    course((0,y,6.11),(2.8,.48,.115),bluesteel)
    for s in (-1,1):
      course((s*1.32,y,6.34),(.397,.84,.56),bluesteel,.02)
      girder((s*1.39,6.05),(s*1.88,5.53),y-.3,.11,.58,iron)
  course((0,2.42,6.02),(.51,8.1,.14),iron)
  for s in (-1,1):
    # Large struts of the tilting mould. Copper appears only at mating surfaces.
    for y in (-1.05,2.07,5.31):
      x = s*3.82
      for z,w,d,h,mat in [(.14,1.85,1.9,.29,iron),(.42,1.6,1.6,.33,refractory),
                            (.64,1.47,1.3,.115,brass),(2.24,1.39,1.13,3.13,iron),
                            (4.05,1.68,1.47,.48,refractory),(6.82,1.19,1.09,5.12,iron)]:
        course((x,y,z),(w,d,h),mat,.028)
      for n in range(5):
        course((x,y-.49,.98+n*.603),(1.25,.347,.57),bluesteel,.035)
      girder((s*3.09,.6),(s*3.36,3.87),y-.49,.312,1.25,refractory)
      girder((s*2.92,.62),(s*3.17,3.84),y-.45,.053,1.12,brass)
      girder((s*3.61,3.97),(s*1.36,6.39),y-.32,.39,.66,iron)
      girder((s*3.6,4.33),(s*1.6,6.48),y-.336,.068,.67,brass)
      for n in range(3):
        girder((s*3.07,2.96+n*.106),(s*3.49,2.96+n*.106),y-.742,.033,.081,brass,.004)
      # A small open grille at ankle height.
      course((s*2.958,y-.29,.87),(.119,.88,.46),hot)
      for n in range(3):
        course((s*2.943,y-.75,.682+n*.193),(.221,.067,.066),iron,.01)
      for n in range(4):
        course((s*2.844,y-.627+n*.207,.87),(.14,.108,.52),iron)
    for i in range(3):
      course((s*2.96,5.4+i*.58,.12+i*.19),(2.4,.59,.2),bluesteel,.018)
    bpy.ops.object.light_add(type='AREA',location=(s*2.56,.1,.54))
    glow = bpy.context.object
    glow.rotation_euler = Vector((-s,0,-.38)).to_track_quat('-Z','Y').to_euler()
    glow.data.size, glow.data.energy, glow.data.color = 2.35, 42, (1,.314,.085)


def render_plates(directory):
  directory.mkdir(parents=True,exist_ok=True)
  for name,build in [('stacks',stacks),('tapping',tapping)]:
    scene = stage(name=='stacks')
    sun = next(o for o in scene.objects if o.type=='LIGHT')
    sun.rotation_euler = Vector((.76,.14,-1)).to_track_quat('-Z','Y').to_euler()
    sun.data.color, sun.data.energy = (1,.87,.73),3.44
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.28,.405,.58,1)
    bpy.ops.object.light_add(type='AREA',location=(-2.7,2.4,5.15))
    key = bpy.context.object
    key.rotation_euler = Vector((1.3,-1,-3)).to_track_quat('-Z','Y').to_euler()
    key.data.color,key.data.size,key.data.energy = (.68,.87,1),4.8,385
    build()
    scene.render.filepath = str(directory / (name+'.png'))
    bpy.ops.render.render(write_still=True)
