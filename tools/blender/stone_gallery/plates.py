"""The open stone arcade. Render complementary plates through one physical camera."""

from math import cos, pi, sin
from random import Random

import bmesh
import bpy
from mathutils import Vector

from common.materials import hex_to_linear_rgba, make_material
from common.scene import clear_scene

random = Random(3901)


def mineral(name, light, dark, scale=1.3, roughness=.64, distant=False):
  """Pin veins, small inclusions and the air between the courses to world space."""
  mat = make_material(name, light, roughness=roughness, metallic=.04)
  tree = mat.node_tree
  new, link = tree.nodes.new, tree.links.new
  bsdf = tree.nodes['Principled BSDF']
  point = new('ShaderNodeNewGeometry').outputs['Position']
  strata = new('ShaderNodeTexNoise')
  strata.inputs['Scale'].default_value = scale
  strata.inputs['Detail'].default_value = 6
  strata.inputs['Roughness'].default_value = .72
  link(point, strata.inputs['Vector'])
  color = new('ShaderNodeValToRGB')
  for i, (stop, code) in enumerate(((.30, dark), (.67, light))):
    color.color_ramp.elements[i].position = stop
    color.color_ramp.elements[i].color = hex_to_linear_rgba(code)
  link(strata.outputs['Fac'], color.inputs[0])
  link(color.outputs[0], bsdf.inputs['Base Color'])
  if not distant:
    grain = new('ShaderNodeTexNoise')
    grain.inputs['Scale'].default_value = 19
    grain.inputs['Detail'].default_value = 3
    link(point, grain.inputs[0])
    bump = new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = .34
    bump.inputs['Distance'].default_value = .018
    link(grain.outputs[0], bump.inputs['Height'])
    link(bump.outputs[0], bsdf.inputs['Normal'])

  distance = new('ShaderNodeCameraData')
  haze = new('ShaderNodeMapRange')
  for port, value in [('From Min', 10), ('From Max', 80), ('To Min', 0), ('To Max', .92)]:
    haze.inputs[port].default_value = value
  link(distance.outputs['View Distance'], haze.inputs[0])
  air = new('ShaderNodeEmission')
  air.inputs['Color'].default_value = hex_to_linear_rgba('#9bb1c1')
  mix = new('ShaderNodeMixShader')
  link(haze.outputs[0], mix.inputs[0])
  link(bsdf.outputs[0], mix.inputs[1])
  link(air.outputs[0], mix.inputs[2])
  link(mix.outputs[0], tree.nodes['Material Output'].inputs[0])
  return mat


def solid(name, vertices, faces, material, bevel=0):
  mesh = bpy.data.meshes.new(name)
  mesh.from_pydata(vertices, [], faces)
  bm = bmesh.new()
  bm.from_mesh(mesh)
  bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
  if bevel:
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2,
                    affect='EDGES', clamp_overlap=True)
  bm.to_mesh(mesh)
  bm.free()
  obj = bpy.data.objects.new(name, mesh)
  bpy.context.collection.objects.link(obj)
  mesh.materials.append(material)
  return obj


def course(center, size, material, bevel=.016, tilt=0):
  x, y, z = center
  w, d, h = [dim / 2 for dim in size]
  corners = [(-w, -d), (w, -d), (w, d), (-w, d)]
  pts = [(x + a*cos(tilt) - b*sin(tilt), y + b*cos(tilt) + a*sin(tilt), z + k)
         for k in (-h, h) for a, b in corners]
  block(pts, material, bevel)


def block(points, mat, bevel):
  walls = [(i, i+4, (i+1)%4+4, (i+1)%4) for i in range(4)]
  return solid('Masonry', points, [(0, 1, 2, 3), (4, 5, 6, 7), *walls], mat, bevel)


def arch(x, y, spring, inner, depth, width, mat, *, side=False, pieces=21):
  """Cut separate radial blocks, keeping the load-bearing crown slightly proud."""
  step = pi / pieces
  for i in range(pieces):
    a, b = i * step + .002, (i+1) * step - .002
    crown = i == pieces // 2
    r = inner - (width * .36 if crown else 0)
    R = inner + width
    d = depth * (.58 if crown else .5)
    pts = []
    for t in (-d, d):
      for angle, radius in ((a, r), (a, R), (b, R), (b, r)):
        u = radius*cos(angle)
        pts.append((x+t if side else x+u, y+u if side else y+t, spring+radius*sin(angle)))
    block(pts, mat, .012)


def stage(far):
  clear_scene()
  s = bpy.context.scene
  s.render.engine = 'CYCLES'
  s.cycles.samples = 12
  s.cycles.use_denoising = True
  s.cycles.max_bounces = 3
  s.cycles.seed = 39
  s.render.resolution_x, s.render.resolution_y = 1000, 1200
  s.render.resolution_percentage = 100
  s.render.film_transparent = not far
  s.render.image_settings.file_format = 'PNG'
  s.render.image_settings.color_mode = 'RGBA' if not far else 'RGB'
  s.view_settings.view_transform = 'AgX'
  s.view_settings.look = 'AgX - Medium High Contrast'
  s.world = bpy.data.worlds.new('Overcast')
  s.world.use_nodes = True
  tree = s.world.node_tree
  sky = tree.nodes['Background']
  sky.inputs['Color'].default_value = (.49, .64, .86, 1)
  sky.inputs['Strength'].default_value = .54
  if far:
    # Separate pale sky for camera rays, still lighting stone with blue skylight.
    beam = tree.nodes.new('ShaderNodeBackground')
    beam.inputs[0].default_value = (.82, .91, 1, 1)
    beam.inputs[1].default_value = 2.0
    mix = tree.nodes.new('ShaderNodeMixShader')
    tree.links.new(tree.nodes.new('ShaderNodeLightPath').outputs[0], mix.inputs[0])
    tree.links.new(sky.outputs[0], mix.inputs[1])
    tree.links.new(beam.outputs[0], mix.inputs[2])
    tree.links.new(mix.outputs[0], tree.nodes['World Output'].inputs[0])
  bpy.ops.object.camera_add(location=(0, -10, 2.65))
  cam = bpy.context.object
  cam.data.sensor_fit = 'VERTICAL'
  cam.data.sensor_height, cam.data.lens = 36, 38
  cam.rotation_euler = Vector((0, 1, -.108)).to_track_quat('-Z', 'Y').to_euler()
  s.camera = cam
  bpy.ops.object.light_add(type='SUN')
  key = bpy.context.object
  key.rotation_euler = Vector((1, -.48, -.82)).to_track_quat('-Z', 'Y').to_euler()
  key.data.color = (1, .87, .65)
  key.data.energy = 4.8
  key.data.angle = .075
  return s


def valley():
  distant = mineral('Mountain', '#77858d', '#374555', distant=True)
  wall = mineral('Fortress', '#a89e86', '#424955', distant=True)
  # Terraces and clipped peaks well beyond the open end of the gallery.
  for layer in range(3):
    pts = []
    for j in range(-55, 56):
      x = j * .7
      z = 8 + 5*layer + 5*sin(j*.19+layer*1.8) + 1.7*sin(j*.61) + random.uniform(-1, 1)
      pts.extend([(x, 47+layer*8, -12), (x, 47+layer*8+random.random(), z)])
    faces = [(i, i+1, i+3, i+2) for i in range(0, len(pts)-2, 2)]
    solid('Escarpment', pts, faces, distant)
  for j in range(-6, 7):
    x = 3.6*j - 1
    h = random.uniform(4, 10) if abs(j) > 1 else 3.4
    course((x, 34, h*.5-1), (2.2, 5, h+2), wall)
    course((x, 34, h), (2.6, 5.3, .29), wall)
    if j in (-3, 2, 3):
      course((x, 34, h+3.8), (1.28, 1.35, 7.6), wall)
      course((x, 34, h+6.6), (1.7, 2, .2), wall)
  for j in range(-4, 5):
    x = j*4.8
    course((x-2.4, 23, -.75), (.67, .93, 9.5), wall)
    course((x-2.4, 23, 3.9), (.91, 1.1, .25), wall)
    arch(x, 23, 4, 2.12, .87, .28, wall, pieces=15)
    course((x, 23, 6.72), (4.8, 1, .77), wall)
    course((x, 23, 7.16), (4.8, 1.18, .13), wall)
  course((0, 23, -.6), (90, 50, .5), distant)


def arcade():
  ashlar = mineral('Gneiss', '#686c70', '#202838', 1.6)
  light = mineral('Weathered edge', '#a29682', '#404454', 2.1)
  foot = mineral('Footing', '#50545d', '#1d2330', 1.2)
  floor = mineral('Wet slate', '#727278', '#242936', 1.05, .29)
  bronze = make_material('Inlay', '#ad8962', roughness=.46, metallic=.72)
  # A continuous floor. Long inlaid channels carry the eye past the dark contact area.
  course((0, 5, -.26), (25, 22, .31), foot)
  for j in range(14):
    y = j*1.38 - 5
    for i in range(-5, 6):
      x = i*1.59 + (j%2)*.795
      course((x, y, -.05 + random.uniform(-.003, .002)), (1.57, 1.354, .098), floor, .013)
  for side in (-1, 1):
    for x in (1.81, 1.94):
      for i in range(6):
        course((side*x, i*2.76-4.31, .005), (.028, 2.733, .014), bronze, .003)
    for y in (-1.5, 2.64, 6.78, 10.92):
      for k in range(4):
        course((side*(3.14+k*.32), y, k*.077), (.38, 4.10, .14), ashlar, .012)
    for j in range(5):
      x, y = side * 3.79, -.15 + j*4.45
      for z, w, h, mat in ((.17, 1.92, .34, foot), (.40, 1.72, .11, light),
                           (.75, 1.48, .59, ashlar), (1.1, 1.65, .13, light),
                           (1.24, 1.45, .15, foot), (4.82, 1.57, .25, light),
                           (5.04, 1.84, .18, foot), (5.20, 1.94, .14, light)):
        course((x, y, z), (w, w, h), mat, .024)
      for k in range(5):
        course((x, y, 1.65 + k*.68), (1.26, 1.34, .669), ashlar, .012)
      # Recessed reeds down the face and the intrados.
      for k in (-1, 0, 1):
        course((x + k*.29, y-.69, 3), (.205, .085, 3.37), ashlar, .024)
        course((x - side*.645, y+k*.27, 3), (.115, .174, 3.37), ashlar, .024)
      for z in (1.19, 4.67, 4.99):
        course((x, y, z), (1.51, 1.51, .033), bronze, .006)
      if j < 4:
        arch(x, y+2.225, 5.28, 1.6, 1.39, .5, ashlar, side=True)
        arch(x-side*.67, y+2.225, 5.28, 1.52, .14, .15, light, side=True)
        course((x, y+2.225, 8.32), (1.26, 4.45, 1.98), foot)
      # Narrow windows into parallel aisles, so even the edges have real depth.
      course((side*6.8, y, 4), (.95, 1.62, 9), ashlar)
      if side > 0:
        course((9.4, y, 3.9), (1.23, 4.45, 10), foot)
  for y in (8.75, 17.65):
    arch(0, y, 5.26, 3.13, 1.28, .8, ashlar, pieces=25)
    arch(0, y-.60, 5.26, 3.04, .21, .22, light, pieces=25)
    arch(0, y-.65, 5.26, 3.66, .20, .17, light, pieces=25)
  for i in range(6):
    course((0, 13.7+i*.43, .066+i*.138), (7.59, .427, .148), light)
  course((0, 18, .39), (21, 4, .8), ashlar)
  for side in (-1, 1):
    for j in range(60):
      x, y = side*random.uniform(2.52, 3.35), random.uniform(-2, 11)
      w = random.uniform(.04, .26)
      course((x, y, .12*w), (w, .66*w, .36*w), foot, .004, random.random()*pi)


def render_plates(directory):
  directory.mkdir(parents=True, exist_ok=True)
  for layer, build in [('valley', valley), ('arcade', arcade)]:
    scene = stage(layer == 'valley')
    build()
    scene.render.filepath = str(directory / (layer + '.png'))
    bpy.ops.render.render(write_still=True)
