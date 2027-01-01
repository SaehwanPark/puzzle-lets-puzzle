"""An optical bench at architectural scale, seen from the low end of the aisle."""
import bpy
from mathutils import Vector

from common.materials import make_material
from stone_gallery.plates import block, course, mineral, stage


def fin(x, y, z, width, depth, height, rake, material, bevel=.025):
  # Parallel planes, displaced at the top to make a louvre, not a staircase.
  block([(x+i*width/2+k*rake, y+j*depth/2, z+k*height)
         for k in (0,1) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))], material, bevel)


def meridian():
  chalk = mineral('Opal', '#dbe1e1', '#9aabb2', .7, .42, True)
  lead = mineral('Lead', '#475263', '#303340', .8, .61, True)
  nickel = make_material('Sight', '#988a70', .45, .72)
  # A sliver of sky at the vanishing point. Darker plates face the west side.
  for s in (-1,1):
    for j in range(10):
      step = 2.6+j*3.15
      x = s*(4.37+.11*j)
      z = -.32-j*.044
      fin(x,step,z,1.12,2.16,11,-s*2.48,chalk if s == 1 else lead)
      fin(x-s*.613,step-.89,z,.081,.52,11,-s*2.48,nickel,.012)
      fin(x-s*.981,step+.87,z,.37,.41,11,-s*2.48,lead)
      course((x,step,.304),(3.31,2.63,.597),lead)
      course((s*1.86,step+.26,.42),(2.084,1.532,.071),chalk)
      # Suspended beam splitters. A recessed gap breaks each silver face.
      t = s*(1.33+j*.037)
      high = 5.49+j*.158
      fin(t,step,high,.628,1.12,6,-s*1.322,lead)
      fin(t-s*.359,step-.11,high,.071,.771,6,-s*1.322,chalk)
      course((t,step,high-.085),(.746,1.181,.15),nickel)
    course((s*1.448,32,4.79),(2.62,5.64,22),chalk)
    course((s*1.712,21,-.54),(2.891,46,1.35),lead)
    for j in range(5):
      fin(s*(2.714-.343*j),10+j*4.33,.1,.263,.619,3.078+.552*j,s*.525,chalk)
  course((0,16,-1.1),(17,34,1),lead)


def baffles():
  carbon = mineral('Carbon', '#313445', '#10161f', 1.55, .49)
  slate = mineral('Slate', '#606978', '#343844', 1.43, .32)
  silver = make_material('Aluminium', '#b8c6d4', .283, .72)
  chalk = mineral('Silvered porcelain', '#d5dadd', '#969caa', 2.49, .48)
  mark = make_material('Ruling', '#dbbd8c', .314, .62)
  course((0,-1.938,-.456),(12,7.66,.491),carbon)
  for s in (-1,1):
    # Surrounding knife edges frame the far opening. Leave both targets in air.
    for j in range(3):
      x = s*(3.811-.162*j)
      y = 1.241-j*1.943
      fin(x,y,-1,1.13,1.41,9,-s*1.97,carbon)
      fin(x-s*.516,y-.733,-1,.206,.17,9,-s*1.97,slate)
      fin(x-s*.642,y-.733,-1,.027,.19,9,-s*1.97,mark,.008)
      for k in range(4):
        h = 3.581-k*.266
        course((x-s*(h+1)*.219,y-.724,h),(.816,.092,.039),silver,.004)
    # The floor is a measuring table, not a circular pedestal under each figure.
    for j in range(6):
      y = .819-j*1.04
      course((s*1.104,y,-.12),(2.139,1.024,.24),slate,.017)
      course((s*2.738,y-.28,-.114),(1.021,1.024,.228),carbon)
      course((s*2.176,y,.005),(.056,1.024,.03),silver,.004)
      course((s*1.983,y,.011),(.035,1.024,.015),mark,.003)
      course((s*.079,y,.01),(.045,1.024,.012),chalk,.003)
      for k in range(5):
        course((s*1.849,y+.416-k*.208,.013),(.21 if k==0 else .082,.021,.014),silver,.003)
    course((s*1.289,1.439,-.33),(2.513,.211,.615),carbon)
    course((s*1.199,1.493,-.034),(2.343,.035,.101),silver,.006)
    for j in range(4):
      course((s*(2.181+.361*j),1.47-j*.617,.121+j*.132),
             (.33,.895,.284+j*.264),chalk if j==0 else carbon)


def render_plates(directory):
  directory.mkdir(parents=True,exist_ok=True)
  for name,build in [('meridian',meridian),('baffles',baffles)]:
    scene = stage(name=='meridian')
    sun = next(o for o in scene.objects if o.type=='LIGHT')
    sun.rotation_euler = Vector((.83,-.51,-.84)).to_track_quat('-Z','Y').to_euler()
    sun.data.color,sun.data.energy = (1,.944,.851),4.63
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.49,.566,.722,1)
    bpy.ops.object.light_add(type='AREA',location=(.99,1.55,4.29))
    key = bpy.context.object
    key.rotation_euler = Vector((-.62,-.77,-1)).to_track_quat('-Z','Y').to_euler()
    key.data.color,key.data.size,key.data.energy = (.859,.919,1),3.18,318
    build()
    scene.render.filepath = str(directory / (name+'.png'))
    bpy.ops.render.render(write_still=True)
