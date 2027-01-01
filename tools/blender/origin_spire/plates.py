"""Sector X. Dawn over a suspended city, seen from a single open terrace."""
from math import cos, pi, sin
from random import Random

import bpy
from mathutils import Vector

from common.materials import hex_to_linear_rgba, make_material
from stone_gallery.plates import block, course, mineral, solid, stage


def sky():
  # The luminous horizon sits beyond the last rank of towers. Use world
  # coordinates to keep the sun circular and the stretched vapour horizontal.
  mat = bpy.data.materials.new('First light')
  mat.use_nodes = True
  tree = mat.node_tree
  new, link = tree.nodes.new, tree.links.new
  point = new('ShaderNodeNewGeometry').outputs['Position']
  scale = new('ShaderNodeVectorMath')
  scale.operation = 'MULTIPLY'
  link(point, scale.inputs[0])
  scale.inputs[1].default_value = (.053,.012,.632)
  mist = new('ShaderNodeTexNoise')
  link(scale.outputs[0],mist.inputs[0])
  mist.inputs['Scale'].default_value = 1.1
  mist.inputs['Detail'].default_value = 6
  z = new('ShaderNodeSeparateXYZ')
  link(point,z.inputs[0])
  variation = new('ShaderNodeMath')
  variation.operation = 'MULTIPLY_ADD'
  link(mist.outputs[0],variation.inputs[0])
  variation.inputs[1].default_value = 5.2
  link(z.outputs['Z'],variation.inputs[2])
  band = new('ShaderNodeMapRange')
  link(variation.outputs[0],band.inputs[0])
  band.inputs[1].default_value,band.inputs[2].default_value = -28,36
  gradient = new('ShaderNodeValToRGB')
  ramp = gradient.color_ramp
  ramp.interpolation = 'EASE'
  ramp.elements[0].color = hex_to_linear_rgba('#263553')
  ramp.elements[1].color = hex_to_linear_rgba('#233655')
  for position,color in [(.26,'#756e97'),(.41,'#f19083'),(.485,'#ffce8f'),
                        (.526,'#ffd8ab'),(.6,'#df9996'),(.73,'#847fa5'),(.91,'#435785')]:
    ramp.elements.new(position).color = hex_to_linear_rgba(color)
  link(band.outputs[0],gradient.inputs[0])
  haze = new('ShaderNodeEmission')
  link(gradient.outputs[0],haze.inputs[0])
  haze.inputs[1].default_value = 1.48
  link(haze.outputs[0],tree.nodes['Material Output'].inputs[0])
  solid('Horizon',[(-48,76,-56),(48,76,-56),(48,76,42),(-48,76,42)],[(0,1,2,3)],mat)
  light = bpy.data.materials.new('Daybreak')
  light.use_nodes = True
  lamp = light.node_tree.nodes.new('ShaderNodeEmission')
  lamp.inputs[0].default_value, lamp.inputs[1].default_value = (1,.64,.275,1),6.5
  light.node_tree.links.new(lamp.outputs[0],light.node_tree.nodes['Material Output'].inputs[0])
  disk = [(3.55*cos(i*pi/48),69,4.15+3.55*sin(i*pi/48)) for i in range(96)]
  solid('Sun',disk,[tuple(range(96))],light)


def dawn():
  sky()
  cloud = mineral('Vapour','#c8add1','#706891',.53,.83,True)
  sunward = make_material('Sunward','#f4bc97',.61,.13)
  basalt = mineral('Cliffs','#53587c','#202743',.86,.62,True)
  marble = mineral('Alabaster','#e8ccad','#9e98a1',1.1,.58,True)
  gold = make_material('Dawn metal','#eab36b',.4,.56)
  random = Random(43100)
  # Detached banks made from low relief facets, higher at the margins.
  for j in range(5):
    y = 10+j*8.72
    for i in range(-7,8):
      x = (i+random.uniform(-.48,.48))*(y+10)*.068
      z = -2.26 + random.uniform(-2.36,.13)+.194*abs(x)
      r = random.uniform(3.4,6.73)
      ridge = [(x+r*cos(t*pi/6), y+2.7*sin(t*pi/6),
                z+random.uniform(-.47,.13)) for t in range(12)]
      faces = [(k,(k+1)%12,12) for k in range(12)]
      solid('Cloudbank',ridge+[(x+.13,y,z+random.uniform(.14,.61))],faces,cloud)
      if j > 1:
        course((x,y,z+.28),(r*1.62,1.16,.048),sunward)
  # Segmented hanging shafts, with a deep reveal between the crown and its keel.
  def tower(x,y,high,r,stone):
    for h,width,depth,slant,finish in [(high-4*r,r,8.21*r,.87,basalt),
                                        (high-.034*r,r*1.12,.183*r,1,gold),
                                        (high+1.18*r,r*.82,2.18*r,.12,stone)]:
      points = [(x+i*width*k,y+j*width*k,h+t*depth + (i*.504*r if t>0 and finish==stone else 0))
                for k,t in [(1,-.5),(slant,.5)]
                for i,j in [(1,0),(0,1),(-1,0),(0,-1)]]
      block(points,finish,.018)
    for s in (-1,1):
      course((x+s*.417*r,y-.575*r,high-2.44*r),(.101*r,.124*r,4.81*r),stone,.009)
    if y < 23:
      for side in (-1,1):
        # Paired lancets jut past the suspended keystone. Edge cuts catch
        # different light even when the shaft is in silhouette.
        a = side*r
        z = high+r*(3.28+.61*side*(1 if x>0 else -1))
        points = [(x+a*(u+.134*i),y+.23*r*j,h)
                  for u,h in [(.84,high-3.42*r),(1.29,high+1.17*r)]
                  for i,j in [(1,0),(0,1),(-1,0),(0,-1)]]
        block(points,marble,.008)
        cap = [(x+a*(u+i*k),y+k*r*j,h)
               for u,k,h in [(1.29,.164,high+1.154*r),(.84,.011,z)]
               for i,j in [(1,0),(0,1),(-1,0),(0,-1)]]
        block(cap,gold,.007)
        for j in range(5):
          course((x+side*.423*r,y-.584*r,high-r*(.51+.218*j)),(.146*r,.191*r,.072*r),gold,.004)
      course((x,y-r*.954,high-1.27*r),(.191*r,.253*r,2.57*r),gold,.008)
      course((x,y-r*1.031,high-1.259*r),(.107*r,.121*r,2.43*r),basalt,.007)
    elif x%2<1:
      course((x,y,high+2.62*r),(.071*r,.092*r,1.21*r),gold,.008)
  for s in (-1,1):
    for i in range(10):
      y = random.uniform(24,55)
      x = (y+10)*random.uniform(.091,.401)
      tower(s*x,y,random.uniform(-2,5.4),random.uniform(.32,1.16),cloud)
    for j,(x,y,h,r) in enumerate([(4.48,4.64,4.06,.91),(6.05,9.32,3.46,.95),
                                  (4.63,12.5,1.24,.44),(7.43,18.6,5.75,1.2),
                                  (4.25,18.36,-.44,.51)]):
      tower(s*x,y,h+.58*s*cos(j),r,marble)
    for j in range(4):
      course((s*7.59,14+j*2.34,.662+j*.349),(6.66,.277,.114),basalt,tilt=-.18*s)
      course((s*7.59,14+j*2.34,.733+j*.349),(6.69,.251,.031),gold,.004,tilt=-.18*s)


def terrace():
  stone = mineral('Volcanic glass','#43445c','#15162b',1.89,.36)
  lip = mineral('Edge','#7f7683','#433e52',1.86,.49)
  metal = make_material('Rose gold','#d59965',.29,.73)
  brass = make_material('Deep brass','#ac644b',.43,.58)
  course((0,-2.58,-.462),(11.8,9.87,.52),stone)
  # The split between the slabs projects all the way to the horizon.
  for sign in (-1,1):
    def paving(left,right,y0,y1,h,mat,bevel=.01):
      vertices = [(sign*(.012+k*(8.1-y)*.156),y,t)
                  for t in (-.225,h) for k,y in [(left,y0),(right,y0),(right,y1),(left,y1)]]
      block(vertices,mat,bevel)
    for i in range(6):
      far = 2.333-1.57*i
      for j in range(5):
        paving(j+.032,j+.987,far-1.552,far,-.024,stone if j!=3 else lip)
      paving(.997,1.022,far-1.566,far,-.037,metal,.004)
      paving(2.995,3.019,far-1.566,far,-.041,brass,.005)
      paving(0,.023,far-1.56,far,-.024,metal,.004)
    for j in range(4):
      x = 2.49+j*.421
      course((sign*x,1.476,.104+j*.107),(.398,2.577,.281+j*.218),stone)
      course((sign*x,1.476,.259+j*.216),(.391,2.595,.036),metal,.008)
    # Crown of the terrace, with interrupted balustrades and open sky above.
    for j,(x,y,h) in enumerate([(3.122,1.968,1.34),(3.498,1.23,2.12),(3.912,.146,3.54)]):
      course((sign*x,y,h/2),(.231,.512,h),lip)
      course((sign*x,y-.264,h*.46),(.061,.053,h*.93),metal,.006)
      course((sign*x,y,h-.13),(.278,.568,.078),brass)
      course((sign*x,y,h+.336),(.074,.186,.774),metal)


def render_plates(directory):
  directory.mkdir(parents=True, exist_ok=True)
  for name,build in [('dawn',dawn),('terrace',terrace)]:
    scene = stage(name=='dawn')
    sun = next(o for o in scene.objects if o.type=='LIGHT')
    sun.rotation_euler = Vector((.517,-.832,-.485)).to_track_quat('-Z','Y').to_euler()
    sun.data.color,sun.data.energy = (1,.617,.368),5.21
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.452,.498,.822,1)
    bpy.ops.object.light_add(type='AREA', location=(-2.11,2.88,4.61))
    light = bpy.context.object
    light.rotation_euler = Vector((.638,-.35,-1)).to_track_quat('-Z','Y').to_euler()
    light.data.color,light.data.size,light.data.energy = (1,.645,.371),3.1,358
    build()
    scene.render.filepath = str(directory / (name+'.png'))
    bpy.ops.render.render(write_still=True)
