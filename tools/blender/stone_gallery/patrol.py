"""A light surveying shuttle. Z up, -Y toward the player. Two folding stone vanes."""

from .regulator import Gallery, diamond, export_actor, mirror, pose


def vane(a: Gallery, side):
  a.bone = 'west' if side < 0 else 'east'
  # The sweep is cut across the gallery's masonry. Each station describes the
  # section at x, its back-sweep, lower and upper edges and the folded ridge.
  stations = [(.293, -.264, 1.249, 1.764, .112),
              (.571, -.354, 1.226, 2.042, .287),
              (.856, -.238, 1.423, 2.126, .271),
              (1.277, -.027, 1.784, 2.204, .192),
              (1.736, .261, 2.118, 2.312, .076),
              (2.023, .46, 2.356, 2.381, .007)]

  def fold(mat, sections, low, high, y, depth, bevel):
    loops = []
    for x, back, base, crest, ridge in sections:
      def section(t, offset=0):
        camber = ridge * min(t/.37, (1-t)/.63)
        return (side*x, back+y-camber+offset, base+(crest-base)*t)
      peak = .37 if low < .37 < high else (low+high)*.5
      loops.append([section(low), section(peak), section(high),
                    section(high, depth), section(peak, depth), section(low, depth)])
    a.loft(mat, loops, bevel)

  fold(a.dark, stations, -.051, 1.04, .036, .223, .014)
  fold(a.iron, stations, .055, .99, -.003, .137, .011)
  fold(a.stone, stations, .23, .951, -.069, .182, .013)
  fold(a.brass, stations[:5], .145, .208, -.048, .077, .004)
  fold(a.edge, stations[1:5], .303, .343, -.078, .024, .002)
  # An open slot separates the long sail from the dark tracking fin.
  fin = [(.287, -.12, 1.116, 1.319, .037),
         (.634, -.179, .86, 1.141, .12),
         (1.032, -.053, 1.201, 1.461, .143),
         (1.366, .112, 1.643, 1.721, .064),
         (1.498, .239, 1.831, 1.85, .002)]
  fold(a.iron, fin, 0, 1, 0, .186, .009)
  fold(a.trim, fin, 0, .123, -.009, .056, .004)
  fold(a.edge, fin[:4], .74, .87, -.009, .04, .003)
  for i in range(3):
    a.rail(a.brass, (side*(.728+i*.09), 1.183+i*.071),
           (side*(.818+i*.096), 1.412+i*.079), -.102, .032, .09, .004)
  a.trunnion(.365*side, 1.55, -.58, .125)


def shuttle(a: Gallery):
  # A single plumb line under a low stone lintel; no feet or pedestal.
  a.relief(a.dark, diamond(0, 1.576, .479, .558, 1.011), -.436, .903, .023)
  for s in (-1, 1):
    vane(a, s)
    a.bone = 'span'
    a.rail(a.iron, (s*.135, 1.28), (s*.508, 1.743), -.417, .161, .538, .017)
    a.relief(a.iron, mirror([(0, 2.192), (.348, 1.72), (.261, 1.046), (0, .432)], s),
             -.543, .431, .012)
    a.cast(a.stone, s, [(.006, .087, 2.235, -.311, .06),
                        (.021, .303, 1.908, -.484, .111),
                        (.107, .326, 1.758, -.624, .087),
                        (.28, .32, 1.521, -.564, .03)], depth=.27)
    a.facet(a.iron if s < 0 else a.dark,
            [(0, -.73, 1.667), (s*.323, -.598, 1.549), (0, -.799, .434)],
            [(0, -.864, 1.501), (s*.146, -.846, 1.465), (0, -.926, .533)], -.495)
    a.rail(a.brass, (s*.265, 1.29), (s*.026, .496), -.712, .035, .192)
  a.relief(a.brass, diamond(0, 1.485, .264, .391, .52), -.834, .305, .012)
  a.relief(a.dark, diamond(0, 1.485, .229, .344, .465), -.868, .142, .011)
  a.jewel(1.485, -.903, .167, .259, .328)
  a.rail(a.edge, (0, 1.031), (0, .572), -.928, .026, .097, .003)


def glide(bank=0, rise=0, fold=0, dive=0, breakaway=0):
  state = {'span': pose(x=-.32*bank, lift=rise, depth=dive*.541,
                        roll=bank, yaw=-bank*.92, pitch=-.162*dive)}
  for s, name in ((-1, 'west'), (1, 'east')):
    state[name] = pose(s*.648*breakaway, -.263*breakaway, -.253*breakaway,
                       s*(.181*fold-.72*breakaway), s*(.481*fold+.696*breakaway))
  return state


def build_patrol(out_dir):
  rig = [('span', 0, 0, 1.55, None),
         ('west', -.365, -.26, 1.55, 'span'), ('east', .365, -.26, 1.55, 'span')]
  ready = glide(-.116, .013, .856)
  return export_actor(out_dir, 'enemy_gallery_patrol', rig, shuttle, {
    'Idle': [(1, glide(.153)), (28, glide(.041, .113, .163)), (55, glide(.153))],
    'Telegraph': [(1, ready), (17, glide(-.064, .068, 1)), (33, ready)],
    'Strike': [(1, ready), (4, glide(.083, -.183, -.758, 1)), (10, glide(.156))],
    'Hit': [(1, glide()), (4, glide(-.207, .128, .423, -.569)), (11, glide(.116))],
    'Defeat': [(1, glide()), (6, glide(-.148, .121, .639, -.352, .096)),
               (16, glide(.331, -.278, .21, 0, .717)), (26, glide(.979, -.93, 0, 0, 1))],
  })
