"""A flooded throat between two curved spillways. Both plates look north."""
from math import cos, pi, sin

import bpy
from mathutils import Vector

from common.materials import hex_to_linear_rgba, make_material
from stone_gallery.plates import course, mineral, solid, stage


def current(name, falling=False):
  """Stretch mineral streaks vertically in the falls and across the wet floor."""
  mat = make_material(name, '#267b85', .26 if falling else .19, .26)
  nodes = mat.node_tree
  new, link = nodes.nodes.new, nodes.links.new
  bsdf = nodes.nodes['Principled BSDF']
  scale = new('ShaderNodeVectorMath')
  scale.operation = 'MULTIPLY'
  scale.inputs[1].default_value = (8, 1, .36) if falling else (.92, 9, 1)
  link(new('ShaderNodeNewGeometry').outputs['Position'], scale.inputs[0])
  noise = new('ShaderNodeTexNoise')
  noise.inputs['Scale'].default_value = 1.3
  noise.inputs['Detail'].default_value = 5
  noise.inputs['Distortion'].default_value = .17
  link(scale.outputs[0], noise.inputs['Vector'])
  colors = new('ShaderNodeValToRGB')
  tones = ('#295562', '#bce4df') if falling else ('#091922', '#27636d')
  for stop, value, tone in zip(colors.color_ramp.elements, (.28, .74), tones):
    stop.position, stop.color = value, hex_to_linear_rgba(tone)
  link(noise.outputs[0], colors.inputs[0])
  link(colors.outputs[0], bsdf.inputs['Base Color'])
  if falling:
    link(colors.outputs[0], bsdf.inputs['Emission Color'])
    bsdf.inputs['Emission Strength'].default_value = .39
  bump = new('ShaderNodeBump')
  bump.inputs['Strength'].default_value = .31
  bump.inputs['Distance'].default_value = .042 if falling else .016
  link(noise.outputs[0], bump.inputs['Height'])
  link(bump.outputs[0], bsdf.inputs['Normal'])
  return mat


def course_arc(mat, radius, width, center, arc, z, height, bevel=.01):
  # Straight masonry joints following the head of the river.
  x, y = center
  a, b = arc
  n = max(3, int((b-a)*18))
  points = []
  faces = [(3, 2, 1, 0)]
  for j in range(n+1):
    theta = a+(b-a)*j/n
    for r, h in [(radius, z), (radius+width, z), (radius+width, z+height), (radius, z+height)]:
      points.append((x+r*sin(theta), y+r*cos(theta), h))
    if j > 0:
      for k in range(4):
        u, v = 4*j+k, 4*j+(k+1)%4
        faces.append((u-4, v-4, v, u))
  faces.append(tuple(range(4*n, 4*n+4)))
  return solid('Coping', points, faces, mat, bevel)


def reservoir():
  rock = mineral('Flood basalt', '#44616a', '#0d222d', scale=.42, distant=True)
  shale = mineral('Slate', '#324454', '#0e2534', scale=.89, distant=True)
  coping = mineral('Wet limestone', '#c6d6cb', '#537279', scale=1.1)
  falls = current('White water', True)
  water = current('Upstream')
  gate = make_material('Penstock', '#182936', .41, .58)
  brass = make_material('Collar', '#b69762', .31, .64)
  foam = make_material('Spindrift', '#87b4ba', .52, .08, '#afdfe7', .43)
  course((0, 14, -.165), (56, 42, .23), water)
  # Tall, tilted river cuts leave a narrow blade of morning sky upstream.
  for s in (-1, 1):
    for i in range(18):
      x = s*(3.8+i*1.45)
      y = 34.5 - i*.68 + 3*sin(i*1.76+s)
      h = 10 + i*.91 + 3*sin(i*1.92)
      course((x, y, h*.5), (4.5, 6, h), rock, .16, .24*s)
  for r, height, shift in [(25, 9.4, .12), (17, 5.4, -.19), (11, 1.86, .13)]:
    dy = -2.8
    course_arc(shale, r, 1.2, (0, dy), (-1.04, 1.04), -.1, height, .05)
    for z in (.07, .18, .8, .94):
      course_arc(rock, r-.097, .13, (0, dy), (-1.04,1.04), height*z, .056, .007)
    for i in range(-4, 5):
      center = i*.218 + shift
      span = (center-.108, center+.108)
      course_arc(rock, r-.22, .51, (0, dy), span, height-.26, .48)
      course_arc(coping, r-.31, .58, (0, dy), span, height+.18, .076)
      if (i+int(r/2))%3 != 0:
        # Lip, flowing curtain, then the broken pale seam at the pool.
        w = .017 + .027*(i%2)
        arc = (center-w, center+w)
        course_arc(falls, r-.39, .055, (0, dy), arc, -.01, height+.25, 0)
        for k in range(4):
          width = w*(1.1+.19*k)
          course_arc(foam, r-.56-k*.17, .075-.013*k, (0, dy),
                     (center-width, center+width), .005, .038/(k+1), 0)
        for s in (-1, 1):
          post = center+s*(w+.008)
          course_arc(rock, r-.54, .44, (0, dy), (post-.006,post+.006), -.06, height+.54)
          course_arc(coping, r-.57, .37, (0, dy), (post-.007,post+.007), height+.39, .063)
        # Run the remaining water over a shallow lip out in front of the wall.
        course_arc(falls, r-.43, .37, (0,dy), arc, height+.21, .11)
      else:
        x, y = sin(center)*r, dy+cos(center)*r
        course((x,y,height*.52), (r*.083, 1.88, height*1.12), rock, .05, -center)
        for z, w, h, mat in [(height*.48,.019,height*.95,gate),
                             (height*.58,.003,height*.69,brass),
                             (height*1.04,.046,.15,coping)]:
          d = r-(1.01 if mat is brass else .96)
          course((sin(center)*d,dy+cos(center)*d,z), (r*w,.12,h), mat, .008, -center)
        for k in range(3):
          course((x, y, height*1.08+.21*k), (r*(.106-.018*k), 2-k*.17, .24),
                 gate if k%2==0 else brass, .025, -center)


def basin():
  ink = mineral('Bluestone', '#284452', '#0c151d', 2.5, .36)
  salt = mineral('Salt ceramic', '#bfcec0', '#567682', 1.8, .41)
  bronze = make_material('Weathered copper', '#af8857', .29, .73)
  lamp = make_material('Flowline', '#ffdc98', emissive_hex='#ffc682', emissive_strength=1.36)
  water = current('Afterpool')
  course((0, -.75, -.11), (13, 10.8, .18), water)
  # Sunken concentric weirs. The surface at centre receives the live contact shadow.
  for s in (-1, 1):
    for r in (2.85, 3.91):
      for i in range(6):
        a, b = .46+i*.339, .46+(i+1)*.339-.009
        span = (a, b) if s > 0 else (-b, -a)
        course_arc(ink, r, .57, (0, 0), span, -.18, .29)
        course_arc(salt, r+.02, .12, (0, 0), span, .11, .034, .004)
        course_arc(bronze, r+.47, .031, (0, 0), span, .106, .017, .002)
    # Pointed abutments carry a pale waterline gauge that runs below the channel.
    for x, y, h in [(3.74, .44, 6.68), (4.26, 3.33, 4.88), (4.72, 5.87, 3.54)]:
      x *= s
      for dx, off, w, high, mat in [(0,0,.75,h,ink), (-.23,-.37,.21,h*.87,salt),
                                    (.04,-.43,.08,h*.93,bronze), (.37,0,.52,h*.72,ink)]:
        course((x+s*dx, y+off, high*.5-.07), (w,.86,high), mat, .027, s*.095)
      for j in range(13):
        course((x-s*.246,y-.825,.31+j*.212), (.185 if j%4==0 else .094,.048,.025),
               lamp if j==4 else bronze, .003)
      for j in range(3):
        course((x,y-.15,.18+j*.18), (1.41-j*.22,1.45-j*.14,.196), ink, .036, s*.11)
    # Broad water measuring steps stop short of the silhouette.
    for n in range(5):
      course((s*3.58, 2.71+n*.36, n*.111), (2.62,.37,.18), ink, .015)
      course((s*3.58, 2.55+n*.36, .091+n*.111), (2.62,.043,.01), salt, .002)


def render_plates(directory):
  directory.mkdir(parents=True, exist_ok=True)
  for name, build in [('reservoir', reservoir), ('basin', basin)]:
    scene = stage(name == 'reservoir')
    sun = next(o for o in scene.objects if o.type == 'LIGHT')
    sun.rotation_euler = Vector((1, .35, -.61)).to_track_quat('-Z', 'Y').to_euler()
    sun.data.color, sun.data.energy = (.9, 1, .94), 4.12
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.25, .46, .59, 1)
    bpy.ops.object.light_add(type='AREA', location=(-2.75, 3, 4.4))
    light = bpy.context.object
    light.rotation_euler = Vector((1.2,-3,-4)).to_track_quat('-Z', 'Y').to_euler()
    light.data.size, light.data.energy, light.data.color = 4.87, 450, (.58,.84,.93)
    build()
    scene.render.filepath = str(directory / (name+'.png'))
    bpy.ops.render.render(write_still=True)
