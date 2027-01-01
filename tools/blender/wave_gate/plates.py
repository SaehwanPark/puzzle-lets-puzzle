"""A vaulted chamber between banks of resonating pipes. Z up, viewer at -Y."""
from math import cos, pi, sin

import bpy
from mathutils import Vector

from common.materials import make_material
from stone_gallery.plates import course, mineral, solid, stage


def sweep(points, mat, bevel=.014):
  """Take sections of a rectangular flange along a curved path."""
  verts = [v for section in points for v in section]
  last = len(verts)-4
  faces = [(0,1,2,3), (last,last+1,last+2,last+3)]
  for i in range(0,last,4):
    faces.extend((i+j,i+(j+1)%4,i+4+(j+1)%4,i+4+j) for j in range(4))
  solid('Flange', verts, faces, mat, bevel)


def arch(y, gap, height, spring, gauge, depth, mat):
  # Narrow springing towards the back; wide elliptical rafters across the stage.
  def section(t):
    return [((gap+r)*cos(t), y+d, spring+(height+r)*sin(t))
            for r,d in ((0,0),(gauge,0),(gauge,depth),(0,depth))]
  sweep([section(pi*i/36) for i in range(37)], mat, min(.012,gauge*.2))


def pipe(x, y, z, r, face, lip, bore):
  """A polygonal pipe with an angled cut and an open recessed throat."""
  steps = 12
  def wall(radius, base, slope):
    return [(x+radius*cos(2*pi*j/steps), y+radius*sin(2*pi*j/steps),
             base+slope*radius*sin(2*pi*j/steps)) for j in range(steps)]
  def sheath(a,b,mat):
    sides = [(j,(j+1)%steps,(j+1)%steps+steps,j+steps) for j in range(steps)]
    solid('Resonator',a+b,sides,mat)
  sheath(wall(r,-2.1,0),wall(r,z,.79),face)
  sheath(wall(r*1.04,z-.166,.79),wall(r*1.04,z,.79),lip)
  sheath(wall(r*1.04,z,.79),wall(r*.79,z,.79),lip)
  sheath(wall(r*.79,z,.79),wall(r*.79,z-.71,.79),bore)


def organ():
  jade = mineral('Verdigris','#468783','#254951',1.18,.48,True)
  tin = make_material('Hammered tin','#9bb9b6',.29,.59)
  deep = mineral('Gabbro','#2c4048','#132b32',.9,.54,True)
  cloud = mineral('Crown','#a6cbc3','#6b928c',.94,.58,True)
  bronze = make_material('Copper stop','#ac7655',.35,.57)
  # Stagger two ranks along the wall. Through the opening a second, lower
  # wave crosses the silhouette of the distant bank in the other direction.
  course((0,19,-1.4),(25,40,1),deep)
  for j in range(7):
    y = 3.5+j*3.87
    for s in (-1,1):
      x = s*(4.82+j*.23)
      course((x,y,.55),(1.4,2.36,6.7),deep)
      for k in range(5):
        h = 3.24 + 1.51*cos(.63*(k+5*j)+s*.42) + .11*j
        pipe(x-s*1.012,y-1.72+k*.696,h,.295,jade if k!=2 else tin,bronze,deep)
      course((x-s*.872,y-.33,.628),(.982,3.69,.372),deep)
      course((x-s*1.323,y-.33,.842),(.121,3.68,.061),bronze)
    arch(y,4.09+j*.218,3.91+sin(j*.87)*.48,2.84,.39,.948,cloud)
    arch(y-.039,4.078+j*.218,3.896+sin(j*.87)*.48,2.84,.081,.055,bronze)
  for j in range(-17,18):
    x = j*.663
    high = 5.92+2.61*sin(.302*j+.297)
    pipe(x,22.42-.064*j*j/3,high,.296,cloud if j%3 else jade,tin,deep)
    if abs(j)>2:
      pipe(.76*x,14.07-.024*j*j,1.27+.852*cos(.381*j-1.1),.234,jade,bronze,deep)
  # A dark uninterrupted wall behind the lower half of the combatants.
  course((0,13.7,-.713),(13,2,2.68),deep)
  for j in range(3):
    course((0,12.66,.586-.159*j),(13.04,.126,.066),jade)


def ribs():
  obsidian = mineral('Acoustic stone','#203944','#0c1922',1.232,.53)
  blue = mineral('Patina','#47847b','#27525a',1.41,.41)
  steel = make_material('Anodised flanges','#738e9a',.34,.67)
  copper = make_material('Electroformed copper','#c68f65',.32,.72)
  for y in (1.67,-.87):
    arch(y,3.47,2.71,2.39,.64,1.1,obsidian)
    arch(y-.04,3.47,2.71,2.39,.087,.143,copper)
    for s in (-1,1):
      course((s*3.87,y+.53,1.12),(.84,1.08,2.61),obsidian)
      course((s*3.53,y+.53,1.12),(.11,1.21,2.62),steel)
      course((s*3.867,y+.45,2.378),(.95,1.46,.157),blue)
      for j in range(4):
        course((s*3.749,y-.082,2.16-j*.167),(.603,.126,.05),copper)
  # Shallow standing-wave ribs cut through the entire floor. A gap between
  # adjacent plates carries the brass return strip. No per-actor podium.
  course((0,-2,-.462),(12,10,.578),obsidian)
  for i in range(9):
    def band(d, width, h, finish):
      def profile(x):
        v = 1.41-.931*i+d+1.32*(x/3.88)**2
        return [(x,v+t,z) for t,z in ((0,-.18),(width,-.18),(width,h),(0,h))]
      sweep([profile(j*.195) for j in range(-26,27)],finish,.009)
    band(0,.804,-.038,blue if i%4==0 else obsidian)
    band(.821,.04,-.044,steel if i%3 else copper)
  for s in (-1,1):
    for j in range(4):
      x = 2.074+j*.325
      course((s*x,1.238,.136+.106*j),(.264,2.536,.365+j*.213),obsidian)
      course((s*x,1.238,.328+j*.212),(.195,2.316,.041),copper if j==0 else steel,.008)


def render_plates(directory):
  directory.mkdir(parents=True, exist_ok=True)
  for name,build in [('organ',organ),('ribs',ribs)]:
    scene = stage(name=='organ')
    sun = next(o for o in scene.objects if o.type=='LIGHT')
    sun.rotation_euler = Vector((.728,.326,-.916)).to_track_quat('-Z','Y').to_euler()
    sun.data.color,sun.data.energy = (.926,1,.956),4.29
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.396,.583,.623,1)
    bpy.ops.object.light_add(type='AREA',location=(1.6,-2.93,4.33))
    fill = bpy.context.object
    fill.rotation_euler = Vector((-.61,1.47,-1)).to_track_quat('-Z','Y').to_euler()
    fill.data.color,fill.data.size,fill.data.energy = (1,.767,.557),3.16,266
    build()
    scene.render.filepath = str(directory / (name+'.png'))
    bpy.ops.render.render(write_still=True)
