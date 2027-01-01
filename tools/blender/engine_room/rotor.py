"""Skewed three-vane governor. A fixed plumb needle reads the spinning carrier."""
from math import cos, pi, sin, tau

from common.materials import make_material
from stone_gallery.regulator import diamond, export_actor, pose

CENTER = 1.69
BLADES = [('west', pi*.91), ('lower', pi*.91+tau/3), ('high', pi*.91+2*tau/3)]


def vane(a, angle, mat, sections, start=0., end=1., shift=0., thickness=.14, bevel=.008):
  """Loft a pitched blade using radius, leading/trailing angles, depth and twist."""
  rings = []
  for r, left, right, depth, twist in sections:
    def point(t, y):
      theta = angle + left + t*(right-left)
      return r*cos(theta), depth+shift+y+t*twist, CENTER+r*sin(theta)
    mid = start+(end-start)*.62
    rings.append([point(start, 0), point(mid, -.065), point(end, 0),
                  point(end, thickness), point(mid, thickness-.065), point(start, thickness)])
  a.loft(mat, rings, bevel)


def governor(a):
  enamel = make_material('Porcelain steel', '#c3d6d7', .35, .29)
  a.bone = 'carrier'
  a.pin(a.dark, 0, -.22, CENTER, .57, .57)
  a.pin(a.trim, 0, -.28, CENTER, .49, .11)
  # A short counterweight and a hollow slot expose the dark carrier under each blade.
  for bone, angle in BLADES:
    vane(a, angle, a.iron, [(.34, .53, .91, .06, -.12), (.73, .51, 1.18, .03, -.19),
                            (1.14, .76, 1.18, .10, -.21), (1.27, 1.14, 1.19, .27, -.08)])
    vane(a, angle, a.trim, [(.65, .56, .66, -.12, 0), (1.11, .79, .85, -.06, 0)],
         thickness=.074)
    a.bone = bone
    profile = [(.38, -.47, .29, -.06, -.10), (.79, -.59, .42, -.01, -.32),
               (1.22, -.37, .53, .11, -.49), (1.45, -.12, .59, .17, -.51),
               (1.62, .34, .58, .21, -.49)]
    vane(a, angle, a.dark, profile, thickness=.205)
    vane(a, angle, a.trim, profile, .06, .291, -.044, .064)
    vane(a, angle, enamel, profile[1:], .36, .94, -.132, .139, .012)
    vane(a, angle, a.brass, profile[1:], .94, 1., -.148, .126, .004)
    vane(a, angle, a.edge, profile[2:4], .31, .344, -.078, .053, .003)
    a.trunnion(.629*cos(angle), CENTER+.629*sin(angle), -.351, .111)
    a.bone = 'carrier'
  a.bone = 'span'
  a.pin(a.iron, 0, -.528, CENTER, .405, .26)
  a.pin(a.brass, 0, -.584, CENTER, .34, .097)
  a.relief(a.dark, diamond(0, CENTER, .336, .714, 1.04), -.702, .183, .015)
  for s in (-1, 1):
    a.facet(enamel, [(0, -.669, CENTER+.71), (s*.39, -.65, CENTER+.142),
                     (s*.255, -.669, CENTER-.063)],
            [(0, -.767, CENTER+.637), (s*.293, -.78, CENTER+.142),
             (s*.27, -.75, CENTER+.06)], -.461)
    a.rail(a.trim, (s*.265, CENTER-.178), (0, CENTER-1.04), -.736, .036, .15)
  a.relief(a.brass, diamond(0, CENTER, .251, .392, .51), -.775, .127)
  a.relief(a.dark, diamond(0, CENTER, .221, .346, .463), -.797, .062)
  a.jewel(CENTER, -.835, .161, .27, .326)
  a.rail(a.edge, (0, CENTER-.548), (0, CENTER-.926), -.753, .027, .086)


def speed(turn, lift=0., pitch=0., dive=0., flare=0.):
  state = {'span': pose(lift=lift, pitch=-.21*dive, depth=.66*dive, yaw=-.185+.24*flare),
           'carrier': pose(roll=tau*turn)}
  for name, angle in BLADES:
    reach = .062*pitch+.84*flare
    state[name] = pose(reach*cos(angle), reach*sin(angle), -.39*flare,
                       -.088*pitch+.61*flare, -.46*pitch*sin(angle), .46*pitch*cos(angle))
  return state


def build_rotor(out_dir):
  rig = [('span', 0, 0, CENTER, None), ('carrier', 0, 0, CENTER, 'span')]
  rig.extend((name, .53*cos(angle), 0, CENTER+.53*sin(angle), 'carrier')
             for name, angle in BLADES)
  charged = speed(0, .084, 1)
  return export_actor(out_dir, 'enemy_engine_rotor', rig, governor, {
    'Idle': [(1+i*24, speed(i/6, .053*(1-cos(i*tau/3)))) for i in range(7)],
    'Telegraph': [(1+i*8, speed(i/6, .084+.041*sin(i*tau/3), 1)) for i in range(7)],
    'Strike': [(1, charged), (5, speed(.21, -.094, -.48, 1)), (11, speed(.34))],
    'Hit': [(1, speed(0)), (4, speed(-.093, .087, .51, -.64)), (10, speed(0))],
    'Defeat': [(1, speed(0)), (6, speed(.1, .121, .55, -.21, .069)),
               (14, speed(.22, -.168, .41, 0, .672)), (26, speed(.38, -.91, 0, 0, 1))],
  })
