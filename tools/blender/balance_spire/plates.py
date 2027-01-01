"""The last rays on a bank of suspended scales above a valley of gnomons."""
from math import cos, pi, sin
import bpy
from mathutils import Vector

from common.materials import hex_to_linear_rgba, make_material
from stone_gallery.plates import course, solid, stage
from engine_room.plates import beam


def needle(x, y, levels, material, bevel=.01):
  """Octagonal spires, broad north/south planes, fine edges that catch the sunset."""
  v, faces = [], []
  for z, r in levels:
    start = len(v)
    for i in range(8):
      a = (i+.5)*pi/4
      v.append((x+r*cos(a), y+.78*r*sin(a), z))
    if start:
      for i in range(8):
        j = (i+1)%8
        faces.append((start-8+i, start-8+j, start+j, start+i))
  solid('Obelisk', v, [tuple(range(8)), *faces, tuple(range(start, start+8))], material, bevel)


def sky():
  # A self-lit cloud bank. Height comes from the physical Z axis of the far canvas.
  mat = make_material('Sunset', '#455274')
  tree = mat.node_tree
  add, link = tree.nodes.new, tree.links.new
  point = add('ShaderNodeNewGeometry').outputs['Position']
  separate = add('ShaderNodeSeparateXYZ')
  link(point, separate.inputs[0])
  field = add('ShaderNodeVectorMath')
  field.operation = 'MULTIPLY'
  field.inputs[1].default_value = (.042, .05, .2)
  link(point, field.inputs[0])
  noise = add('ShaderNodeTexNoise')
  link(field.outputs[0], noise.inputs['Vector'])
  noise.inputs['Scale'].default_value = 1.32
  noise.inputs['Detail'].default_value = 7
  noise.inputs['Roughness'].default_value = .58
  distort = add('ShaderNodeMath')
  distort.operation = 'MULTIPLY_ADD'
  link(noise.outputs['Fac'], distort.inputs[0])
  distort.inputs[1].default_value = 11
  link(separate.outputs['Z'], distort.inputs[2])
  height = add('ShaderNodeMapRange')
  height.inputs['From Min'].default_value = -22
  height.inputs['From Max'].default_value = 28
  link(distort.outputs[0], height.inputs[0])
  ramp = add('ShaderNodeValToRGB')
  link(height.outputs[0], ramp.inputs[0])
  ramp.color_ramp.interpolation = 'EASE'
  stops = ramp.color_ramp.elements
  stops[0].color = hex_to_linear_rgba('#29304c')
  stops[1].color = hex_to_linear_rgba('#36466e')
  for u, color in [(.28, '#606386'), (.39, '#aa9eab'), (.46, '#f1c795'),
                   (.49, '#ffdcac'), (.6, '#bb9f9d'), (.81, '#686e98')]:
    stops.new(u).color = hex_to_linear_rgba(color)
  glow = add('ShaderNodeEmission')
  link(ramp.outputs[0], glow.inputs[0])
  glow.inputs[1].default_value = 1.24
  link(glow.outputs[0], tree.nodes['Material Output'].inputs[0])
  solid('Clouds', [(-65, 77, -60), (65, 77, -60), (65, 77, 54), (-65, 77, 54)],
        [(0, 1, 2, 3)], mat)


def mist(name, base):
  mat = make_material(name, base, .52, .33)
  nt = mat.node_tree
  add, link = nt.nodes.new, nt.links.new
  depth = add('ShaderNodeMapRange')
  depth.inputs['From Min'].default_value = 15
  depth.inputs['From Max'].default_value = 66
  depth.inputs['To Min'].default_value = .04
  depth.inputs['To Max'].default_value = .78
  link(add('ShaderNodeCameraData').outputs['View Distance'], depth.inputs[0])
  air = add('ShaderNodeEmission')
  air.inputs[0].default_value = hex_to_linear_rgba('#aaa0b3')
  mix = add('ShaderNodeMixShader')
  link(depth.outputs[0], mix.inputs[0])
  link(nt.nodes['Principled BSDF'].outputs[0], mix.inputs[1])
  link(air.outputs[0], mix.inputs[2])
  link(mix.outputs[0], nt.nodes['Material Output'].inputs[0])
  return mat


def skyline():
  sky()
  slate = mist('Distant basalt', '#424461')
  bone = mist('Distant porcelain', '#bcb3b2')
  gold = mist('Finial', '#dbad6c')
  # Each gnomon has two buttresses terminating below the measuring tip.
  sites = [(-5.1, 10, 6.1, .69), (6.5, 12, 9.3, .96), (-10.6, 23, 14, 1.3),
           (5.5, 24, 4.5, .74), (-2.8, 31, -1.4, 1.1), (11.7, 37, 10.5, 1.16)]
  sites.extend((i*3.5+.8, 51+8*cos(i*3.7), 6*sin(i*1.4)+2.1, .67+.43*cos(i))
               for i in range(-8, 9))
  for x, y, h, r in sites:
    needle(x, y, [(-29, r*1.51), (h-3*r, r), (h-2.56*r, .7*r),
                  (h, .62*r), (h+2.91*r, .023)], slate)
    needle(x, y, [(h-.41*r, .73*r), (h, .72*r), (h+.04*r, .61*r)], gold)
    for s in (-1, 1):
      needle(x+s*r*.86, y-.38*r, [(-24, .43*r), (h-4*r, .31*r),
                                   (h-2*r, .26*r), (h+.2*r, .018)], bone)
    for k in range(3):
      course((x, y-.77*r, h-(3.8+.42*k)*r), (.38*r, .061, .123*r), gold)
  for x, y, z, r in [(-6.1, 9, -2.08, .7), (7, 12, -.92, .9)]:
    course((x, y, z), (9, 1.04, .31), slate)
    beam((x, y, z-2.7), (x*.37, y, z), (.23, .35), bone)
    for j in range(13):
      course((x-4+j*.7, y, z+.41), (.054, .14, .76), slate, .006)
    course((x, y, z+.79), (9, .14, .066), gold)


def terrace():
  dark = make_material('Indigo stone', '#22243d', .46, .24)
  stone = make_material('Star slate', '#535776', .36, .33)
  inlay = make_material('Sun brass', '#bf9762', .29, .63)
  ash = make_material('Opal strut', '#c6b9ad', .38, .43)
  glint = make_material('Inlay', '#fed39a', emissive_hex='#ffbd71', emissive_strength=1.24)
  # Unbroken walk, divided along the meridian. Repeated cuts form a graduated rule.
  course((0, 0, -.26), (10, 9, .43), dark)
  for s in (-1, 1):
    for i in range(6):
      y = -3.93 + i*1.5
      for x, w, mat in [(.7, 1.36, stone), (1.48, .13, dark), (2.06, .99, stone),
                        (2.85, .55, dark), (3.65, .98, stone)]:
        course((s*x, y, -.052), (w, 1.475, .1), mat, .012)
    for x in (1.41, 1.56, 2.58):
      course((x*s, -.15, -.013), (.023, 8.6, .04), inlay, .004)
    for k in range(28):
      w = .297 if k%4 == 0 else .118
      course(((2.598+w*.5)*s, -4+k*.305, .008), (w, .039, .021), inlay, .003)
    # Suspended diagonal braces; the plumb wires end at the rail height.
    for x, y, r in [(3.97, 1.21, .56), (4.88, 4.8, .49)]:
      needle(x*s, y, [(-.4, r*1.84), (.56, r*1.35), (2.26, r), (9.6, r*.81)], dark)
      for z, h in [(.41, .19), (.7, .054), (4.93, .13)]:
        needle(x*s, y, [(z, r*1.5), (z+h, r*1.5)], inlay)
      for t, m, w in [(.2, dark, .67), (-.06, ash, .22), (-.16, inlay, .062)]:
        beam((x*s, y+t, 2.2), (1.31*s, y+t, 6.76), (w, .37), m)
      course((x*s, y-r*.87, 2.93), (.18, .144, 4.37), ash)
    x = 3.235*s
    course((x, 2.13, 4.44), (.026, .026, 5.98), inlay, .003)
    needle(x, 2.13, [(1.07, .01), (1.68, .164), (2.05, .078)], inlay)
    needle(x, 2.13, [(1.62, .17), (1.68, .17)], glint, .004)
    for i in range(3):
      x = s*(2.77+i*.49)
      needle(x, 4.09, [(0, .21), (.8+i*.41, .17), (1.43+i*.41, .012)], dark)
      needle(x, 4.09, [(.73+i*.41, .185), (.82+i*.41, .185)], glint)


def render_plates(directory):
  directory.mkdir(parents=True, exist_ok=True)
  for name, build in [('dusk', skyline), ('meridian', terrace)]:
    scene = stage(name == 'dusk')
    sun = next(o for o in scene.objects if o.type == 'LIGHT')
    sun.rotation_euler = Vector((1, -.32, -.38)).to_track_quat('-Z', 'Y').to_euler()
    sun.data.energy = 5.8
    sun.data.color = (1, .68, .47)
    scene.world.node_tree.nodes['Background'].inputs['Color'].default_value = (.33, .36, .64, 1)
    bpy.ops.object.light_add(type='AREA', location=(-3, 1, 6))
    key = bpy.context.object
    key.rotation_euler = Vector((2, -.5, -5)).to_track_quat('-Z', 'Y').to_euler()
    key.data.size, key.data.energy, key.data.color = 4, 540, (.84, .78, 1)
    build()
    scene.render.filepath = str(directory / (name+'.png'))
    bpy.ops.render.render(write_still=True)
