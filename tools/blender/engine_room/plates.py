"""An open service platform between two counter-wound pressure columns."""
from math import cos, pi, sin, tau

import bpy
from mathutils import Vector

from common.materials import hex_to_linear_rgba, make_material
from stone_gallery.plates import course, solid, stage


def metal(name, color, polish=.39, distant=False):
  mat = make_material(name, color, polish, .68)
  tree = mat.node_tree
  node, link = tree.nodes.new, tree.links.new
  surface = tree.nodes['Principled BSDF']
  if distant:
    air = node('ShaderNodeEmission')
    air.inputs['Color'].default_value = hex_to_linear_rgba('#81a3b5')
    depth = node('ShaderNodeMapRange')
    for key, value in [('From Min', 13), ('From Max', 58), ('To Min', .04), ('To Max', .77)]:
      depth.inputs[key].default_value = value
    link(node('ShaderNodeCameraData').outputs['View Distance'], depth.inputs[0])
    haze = node('ShaderNodeMixShader')
    link(depth.outputs[0], haze.inputs[0])
    link(surface.outputs[0], haze.inputs[1])
    link(air.outputs[0], haze.inputs[2])
    link(haze.outputs[0], tree.nodes['Material Output'].inputs[0])
  else:
    brush = node('ShaderNodeVectorMath')
    brush.operation = 'MULTIPLY'
    brush.inputs[1].default_value = (24., 1.2, 17.)
    link(node('ShaderNodeNewGeometry').outputs['Position'], brush.inputs[0])
    grain = node('ShaderNodeTexNoise')
    link(brush.outputs[0], grain.inputs['Vector'])
    grain.inputs['Scale'].default_value = 2.3
    bump = node('ShaderNodeBump')
    bump.inputs['Strength'].default_value = .23
    bump.inputs['Distance'].default_value = .009
    link(grain.outputs['Fac'], bump.inputs['Height'])
    link(bump.outputs[0], surface.inputs['Normal'])
  return mat


def beam(start, end, size, mat, bevel=.012):
  a, b = Vector(start), Vector(end)
  normal = (b-a).normalized()
  right = normal.cross(Vector((0, 1, 0))).normalized()
  rear = right.cross(normal)
  pts = [p + right*u*size[0]/2 + rear*v*size[1]/2
         for p in (a, b) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
  walls = [(i, (i+1)%4, (i+1)%4+4, i+4) for i in range(4)]
  solid('Brace', pts, [(0, 1, 2, 3), (4, 5, 6, 7), *walls], mat, bevel)


def shaft(x, y, bottom, top, r, mat, n=32):
  pts = [(x+r*cos(i*tau/n), y+r*sin(i*tau/n), z) for z in (bottom, top) for i in range(n)]
  faces = [(i, (i+1)%n, (i+1)%n+n, i+n) for i in range(n)]
  solid('Spindle', pts, [*faces, tuple(range(n)), tuple(range(n, 2*n))], mat, .013)


def spindle():
  hull = metal('Casing', '#223040', .44, True)
  edge = metal('Sleeve', '#9aafbb', .28, True)
  stator = metal('Heat exchanger', '#4c626c', .41, True)
  slit = make_material('Diffuse intake', '#78929e', emissive_hex='#99c9d5', emissive_strength=1.45)
  # Silos down in the shaft, separated by a bank of opal glass.
  for j in range(-7, 8):
    x = j*3.6 + 1.9
    course((x, 38, 1), (3.52, .26, 45), slit)
    shaft(x-1.7, 36, -23, 24, .51, hull)
    if j%3:
      shaft(x-.47, 31, -20, 23, 1.08, stator)
      for z in range(-15, 21, 4):
        shaft(x-.47, 31, z, z+.49, 1.38, hull)
  # Vanes sit on a helical carrier inside two separate service collars.
  for x, y, z, sign in [(-5.1, 13, 2.24, -1), (5.24, 16, .31, 1), (-1.9, 26, 5.42, 1)]:
    shaft(x, y, -16, 20, 2.24, hull)
    for k in (-1, 0, 1):
      base = z+k*7.3
      for i in range(36):
        yaw = i*tau/36
        u, v = cos(yaw), sin(yaw)
        # Cant the individual slats along the motion of the shaft.
        beam((x+2.39*u, y+2.39*v, base+.31),
             (x+2.39*u-.88*v*sign, y+2.39*v+.88*u*sign, base+5.6),
             (.27, .34), edge if i%6==0 else stator)
      for dz, h, r, material in [(0, .39, 2.98, stator), (.39, .11, 2.85, edge),
                                  (5.48, .28, 2.82, edge), (5.76, 1.09, 3.11, hull),
                                  (6.85, .08, 2.65, slit), (6.93, .21, 2.66, stator)]:
        shaft(x, y, base+dz, base+dz+h, r, material, 24)
      for i in range(12):
        a = tau*i/12
        course((x+3.09*cos(a), y+3.09*sin(a), base+6.25),
               (.29, .85, .95), stator, .03, a)
  for z, y in [(-1.65, 9), (5.31, 19), (10.1, 12)]:
    course((0, y, z), (23, 1.55, .32), hull)
    course((0, y-.8, z+.1), (23, .11, .082), edge)
    for x in range(-10, 11):
      course((x, y-.65, z+.59), (.044, .044, .86), hull, .005)
      beam((x, y-.41, z-.14), (x+.93, y-.41, z-.89), (.07, .08), stator)
    for d in (-.91, .59, 1.02):
      course((0, y-.65, z+d), (22, .062, .065), hull)


def gantry():
  black = metal('Graphite', '#1b2430', .46)
  rail = metal('Rail', '#889eab', .28)
  deck = metal('Deck', '#516576', .34)
  gasket = metal('Seal', '#273947')
  amber = make_material('Sodium', '#edaa66', emissive_hex='#ff943b', emissive_strength=2.7)
  strip = make_material('Opal', '#bbdde9', emissive_hex='#8dcde8', emissive_strength=2.6)
  # Central lift. Long steel tongues flank the path of its runners.
  course((0, -.32, -.26), (10, 10.1, .31), black)
  for s in (-1, 1):
    for i in range(6):
      y = -4.42 + i*1.62
      for x, width, finish in [(.83, 1.635, deck), (1.76, .166, gasket), (2.42, .84, deck),
                              (3.31, .87, gasket), (4.21, .86, black)]:
        course((x*s, y, -.05), (width, 1.594, .10), finish, .012)
      for x in (1.46, 2.18):
        for d in (-.61, .61):
          shaft(x*s, y+d, .001, .012, .046, black, 8)
      course((s*1.915, y, -.004), (.087, 1.6, .053), rail, .006)
      course((s*2.917, y, .004), (.041, .84, .021), strip, .003)
    # Piston guides carry the overhead carriage. The inner struts terminate
    # just beyond the active silhouettes, leaving a view down into the well.
    for j in range(2):
      x, y = (3.8 + j*.62)*s, .31 + j*4.18
      course((x, y, 3.3), (.82, 1.09, 7.65), black, .042)
      for dx in (-.48, -.22, .12):
        shaft(x+s*dx, y-.47, .24, 7.12, .091 if dx<0 else .151, rail, 16)
      for z, h in [(.38, .63), (1.17, .12), (3.61, .16), (4.03, .31), (5.51, .96)]:
        course((x, y, z), (1.29, 1.44, h), gasket, .035)
        course((x, y-.76, z), (.942, .095, h*.72), deck, .014)
      for k in range(3):
        course((x-s*.29, y-.82, .26+k*.103), (.16, .04, .039), amber, .005)
      for dy, w, d, mat in [(.54, .66, .73, black), (.12, .453, .23, deck),
                             (-.03, .101, .114, rail)]:
        beam((x-s*.051, y+dy, 3.56), (s*1.11, y+dy, 6.34), (w, d), mat)
      beam((x-s*.46, y+.39, 3.16), (s*.93, y+.39, 6.07), (.077, .13), strip)
      beam((x-s*.42, y+.41, .23), (s*2.36, y+.41, -.25), (.24, .42), rail)
      course((0, y+.12, 6.31), (10, 1.33, .58), black)
      course((0, y-.59, 6.13), (10, .11, .14), deck)
    for k in range(6):
      course((s*(2.55+k*.24), 4.53, .021), (.14, .23, .043), rail, .005, s*.42)
    course((s*2.37, 4.49, .058), (.15, .29, .075), amber)
  course((0, 4.78, -.11), (10.3, .42, .36), black)


def render_plates(directory):
  directory.mkdir(parents=True, exist_ok=True)
  for name, build in [('spindle', spindle), ('gantry', gantry)]:
    # Match the existing actor projection and ground; light an interior.
    scene = stage(False)
    scene.render.film_transparent = name == 'gantry'
    scene.world.node_tree.nodes['Background'].inputs[1].default_value = .37
    key = bpy.context.object
    key.data.color = (.73, .89, 1)
    key.data.energy = 2.4
    for pos, target, size, power, color in [
        ((-3, 6, 8), (0, 0, 0), 5, 940, (.61, .87, 1)),
        ((3, -4, 4), (0, 2, 2), 4, 510, (1, .81, .64)),
        ((0, 17, -4), (-4, 16, 6), 7, 2350, (.39, .78, 1))]:
      bpy.ops.object.light_add(type='AREA', location=pos)
      lamp = bpy.context.object
      lamp.rotation_euler = (Vector(target)-Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
      lamp.data.size, lamp.data.energy, lamp.data.color = size, power, color
    build()
    scene.render.filepath = str(directory / (name+'.png'))
    bpy.ops.render.render(write_still=True)
