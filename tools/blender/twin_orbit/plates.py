"""Twilight above two diverging maglev lines. Same camera for both plates."""
from random import Random

import bpy
from mathutils import Vector

from common.materials import make_material
from stone_gallery.plates import course, mineral, solid, stage


def ribbon(route, width, height, material):
  """Sweep a rectangular section along a curved rail, including its underside."""
  pts, faces = [], [(0, 1, 2, 3)]
  for i, (x,y,z) in enumerate(route):
    before, after = route[max(i-1,0)], route[min(i+1,len(route)-1)]
    normal = Vector((after[1]-before[1],before[0]-after[0])).normalized()
    for s,h in [(-1,-1), (1,-1), (1,1), (-1,1)]:
      pts.append((x+s*normal.x*width/2,y+s*normal.y*width/2,z+h*height/2))
    if i:
      j = i*4
      for a in range(4):
        b = (a+1) % 4
        faces.append((j+a,j+b,j+b-4,j+a-4))
  faces.append(tuple(range(len(pts)-4,len(pts))))
  solid('Conductor',pts,faces,material)


def horizon(scene):
  # Colour the sky seen between the piers without flooding the steel with pink.
  tree = scene.world.node_tree
  sky = next(n for n in tree.nodes if n.type=='BACKGROUND' and n.name!='Background')
  axis = tree.nodes.new('ShaderNodeSeparateXYZ')
  tree.links.new(tree.nodes.new('ShaderNodeTexCoord').outputs['Generated'],axis.inputs[0])
  rng = tree.nodes.new('ShaderNodeMapRange')
  rng.inputs[1].default_value, rng.inputs[2].default_value = -.26,.165
  tree.links.new(axis.outputs['Z'],rng.inputs[0])
  ramp = tree.nodes.new('ShaderNodeValToRGB')
  stops = ramp.color_ramp.elements
  stops[0].color,stops[1].color = (.089,.11,.279,1),(.191,.17,.358,1)
  stops.new(.38).color = (.64,.418,.48,1)
  stops.new(.62).color = (1.45,.71,.311,1)
  tree.links.new(rng.outputs[0],ramp.inputs[0])
  tree.links.new(ramp.outputs[0],sky.inputs[0])
  sky.inputs[1].default_value = 1.12


def viaduct():
  # Two different spans carry the returning trains above and below the skyline.
  rng = Random(907)
  concrete = mineral('Lavender haze','#79758a','#4f4868',.53,distant=True)
  pier = mineral('Casting','#473f5a','#252337',.62,distant=True)
  steel = make_material('Anodised webs','#514f67',.46,.32)
  window = make_material('Station lights','#ffd7af',.38,.11,'#ffb687',1.38)
  for j in range(44):
    x,y = rng.uniform(-21,21),rng.uniform(30,51)
    z = rng.uniform(.25,3.24)+abs(x)*.145
    course((x,y,z-6),(rng.uniform(.37,2.1),2.8,12),concrete)
  for s in (-1,1):
    for j in range(3):
      x,y = s*(3.43+1.34*j),18-1.75*j
      z = 5.74+1.88*j+.74*s
      course((x,y,z-6.1),(1.27,1.8,12.2),pier)
      course((x-.61*s,y,z-5.63),(.25,2.14,10.83),steel)
      for k in range(3):
        course((x,y-1,z-1.79-k*.174),(.89,.14,.054),window,.006)
      course((x+s*.48,y,z),(.087,.16,2.57),steel)
  for j in range(2):
    def bridge(x,dy=0,dz=0):
      return (x, 14.5-6*j-.062*x*x+dy, 1.64+3.89*j+(.18-.38*j)*x+.022*x*x+dz)
    for dy,dz,w,h,mat in [(0,0,1.65,.41,pier),(-.83,.11,.055,.047,window),
                           (-.75,.37,.073,.134,steel),(-.82,-.169,.25,.135,steel)]:
      ribbon([bridge(x*.2,dy,dz) for x in range(-49,50)],w,h,mat)
    for i in range(-13,14):
      x,y,z = bridge(i*.67)
      course((x,y-.721,z+.246),(.054,.08,.358),steel,.003)
      if i in (-10,-6,5,10):
        course((x,y,z-5),(.578,1.37,9.72),pier)
        course((x,y,z-.58),(1.11,1.448,.37),steel)


def points():
  rail = make_material('Cold steel','#97aacb',.31,.67)
  lamp = make_material('Track signal','#c9edff',.17,.51,'#a2ddff',1.06)
  enamel = make_material('Direction marker','#de9564',.32,.34,'#ffa673',1.63)
  trough = mineral('Oil-dark trough','#252335','#0c1223',1.35,.52)
  sleeper = mineral('Blue grey slate','#5d6174','#292e46',1.6,.38)
  brass = make_material('Power bus','#b58051',.34,.55)
  # Leave the middle open. Lines race out to opposite sides, rising towards
  # the viaduct instead of converging on a pedestal under either vehicle.
  for j in range(23):
    course((0,-6.56+j*.54,-.143),(8.9,.53,.23),trough,.009)
  for s in (-1,1):
    def track(y,x=0,z=0):
      bend = max(y-1,0)
      return (s*(1.39+.057*y+.086*bend*bend+x),y,.095+.033*bend*bend+z)
    for x,z,w,h,mat in [(0,-.24,1.87,.49,trough),(0,.012,.57,.115,sleeper),
                         (0,.081,.058,.024,brass)]:
      ribbon([track(-7+i*.19,x,z) for i in range(88)],w,h,mat)
    for side in (-1,1):
      for x,z,w,h,mat in [(.571,.039,.224,.152,sleeper),(.577,.132,.127,.052,rail),
                           (.505,.122,.034,.075,lamp),(.816,-.012,.064,.123,brass)]:
        ribbon([track(-7+i*.19,x*side,z) for i in range(88)],w,h,mat)
    for j in range(25):
      y = -6.34+j*.5
      course(track(y), (1.74,.198,.123),sleeper,.011,-s*.075)
      if j%3==0:
        course(track(y,-.72,.102),(.088,.185,.027),enamel,.003)
    # Track-side points, suspended contact lines and paired signal vanes.
    for x,y in [(3.27,.13),(4.37,3.94)]:
      course((s*x,y,2.26),(.76,.82,8.75),trough)
      course((s*(x-.403),y,2.33),(.145,.842,8.11),sleeper)
      for j in range(4):
        course((s*x,y-.485,.79+j*1.23),(.876,.224,.244),sleeper)
      for j in range(3):
        course((s*(x-.18+j*.154),y-.42,2.05),(.079,.16,1.17-.25*j),enamel,.005)
      course((s*(x-.81),y,4.886),(2.14,.58,.283),trough)
      course((s*(x-.81),y-.32,4.875),(1.62,.072,.058),rail)
    for k in range(2):
      span = [(s*(1.77+.33*k+.11*y),y,4.796-.28*k+.065*y*y-.192*y)
              for y in [-6+j*.25 for j in range(52)]]
      ribbon(span,.036,.055,brass)
    for j in range(7):
      x,y,z = track(4.15+j*.456,.865)
      course((x,y,z-.39),(.321,.226,2.26),trough)
      course((x,y,z+.673),(.373,.245,.102),lamp,.009)


def render_plates(directory):
  directory.mkdir(parents=True,exist_ok=True)
  for name,build in [('viaduct',viaduct),('points',points)]:
    scene = stage(name=='viaduct')
    if name=='viaduct':
      horizon(scene)
    sun = next(o for o in scene.objects if o.type=='LIGHT')
    sun.rotation_euler = Vector((.77,-.34,-.64)).to_track_quat('-Z','Y').to_euler()
    sun.data.color,sun.data.energy = (1,.66,.512),3.38
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.37,.352,.65,1)
    bpy.ops.object.light_add(type='AREA',location=(2.2,-.71,5.4))
    key = bpy.context.object
    key.rotation_euler = Vector((-.52,.46,-1)).to_track_quat('-Z','Y').to_euler()
    key.data.color,key.data.size,key.data.energy = (.507,.713,1),4.46,358
    build()
    scene.render.filepath = str(directory / (name+'.png'))
    bpy.ops.render.render(write_still=True)
