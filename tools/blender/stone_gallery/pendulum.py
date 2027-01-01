"""A hanging seismometer. The bob sweeps a graduated sector behind the drop."""

from math import cos, sin

from .regulator import Gallery, diamond, export_actor, mirror, pose


def beam(a: Gallery):
  # The arch in the distance becomes a deep lintel here. A single seam ties
  # the voussoirs together. Two independent side rails hang from its journals.
  a.relief(a.dark, [(-2.21, 2.71), (-1.44, 3.13), (0, 3.42), (1.44, 3.13),
                    (2.21, 2.71), (1.71, 2.17), (.48, 2.65), (0, 2.42),
                    (-.48, 2.65), (-1.71, 2.17)], -.09, .69, .036)
  for s in (-1, 1):
    def plate(mat, pts, y, d, bevel=.012):
      a.relief(mat, mirror(pts, s), y, d, bevel)
    plate(a.iron, [(.09, 3.28), (1.59, 3.02), (2.49, 2.54), (1.48, 2.58),
                   (.20, 2.7)], -.28, .51, .02)
    plate(a.brass, [(.15, 3.17), (1.63, 2.92), (2.21, 2.65),
                    (1.48, 2.81), (.15, 3.08)], -.359, .13)
    for j in range(6):
      x = .36+.188*j
      a.rail(a.trim, (s*x, 2.97-.18*x), (s*(x-.044), 2.71-.077*x), -.31, .048, .08)
    # Dressed cap: one sloped stone face and a thinner dark return.
    a.facet(a.stone, [(s*x, y, z) for x, y, z in [
      (.21, -.33, 3.39), (1.46, -.17, 3.17), (2.28, .055, 2.77),
      (1.50, -.18, 2.94), (.27, -.34, 3.12)]], [
      (s*x, y, z) for x, y, z in [
        (.23, -.49, 3.24), (1.47, -.27, 3.05), (2.26, .002, 2.77),
        (1.49, -.26, 3.034), (.25, -.49, 3.21)]], .32)
    # The gauge is a short piece of a circle centred on the bearing.
    for r, w, y, mat in ((2.29, .146, -.012, a.iron), (2.31, .023, -.032, a.brass)):
      def point(t, dr, dy):
        return s*(r+dr)*sin(t), y+dy, 2.927-(r+dr)*cos(t)
      a.loft(mat, [[point(j*.042, dr, dy) for dr, dy in
                    [(-w/2, 0), (w/2, 0), (w/2, .085), (-w/2, .085)]]
                   for j in range(19)], .003)
    for i in range(1, 12):
      t = i*.06
      a.rail(a.trim, (s*2.31*sin(t), 2.927-2.31*cos(t)),
             (s*2.18*sin(t), 2.927-2.18*cos(t)) if i%3 == 0 else
             (s*2.25*sin(t), 2.927-2.25*cos(t)), -.049, .017, .04, .002)
  # Suspended pivot. Its shoulders run into the hollow abutments.
  for mat, w, z, up, low, y in (
      (a.iron, .47, 3.08, .44, .62, -.49), (a.brass, .39, 3.1, .38, .61, -.53),
      (a.dark, .35, 3.08, .342, .58, -.554)):
    a.relief(mat, diamond(0, z, w, up, low), y, .32, .012)
  a.trunnion(0, 2.927, -.61, .194)
  a.relief(a.stone, [(0, 3.48), (.268, 3.19), (0, 3.11), (-.268, 3.19)], -.62, .27, .014, .84)


def abutment(a: Gallery, s):
  # The load fans out from one cantilever into three receding piers. The
  # flutes on the innermost rib face the arc. No paired bearings on the face.
  a.bone = 'west' if s < 0 else 'east'
  def plate(mat, pts, y, d, bevel=.013):
    a.relief(mat, mirror(pts, s), y, d, bevel)
  # A deep backing cut away where the three leaf springs return.
  plate(a.dark, [(.344, 2.968), (1.736, 2.888), (2.389, 2.589),
                 (2.219, 1.687), (1.908, 1.194), (1.287, 1.843), (.72, 2.061)],
        -.11, .633, .025)
  plate(a.iron, [(.324, 2.937), (1.769, 2.864), (2.371, 2.609),
                 (2.148, 2.302), (.974, 2.479)], -.198, .292)
  # The outer corner is a folded metal heel, hollow along its diagonal.
  for j in range(3):
    u = .168*j
    a.rail(a.brass, (s*(1.312+u), 1.85+u), (s*(1.593+u), 1.364+u),
           -.124, .052, .28)
  outer = [(1.812, 2.324, 2.689, -.136, .084),
           (1.693, 2.419, 2.428, -.213, .121),
           (1.728, 2.301, 1.886, -.208, .171),
           (1.688, 2.044, 1.411, -.08, .157),
           (1.519, 1.671, .963, .066, .089),
           (1.328, 1.351, .752, .081, .009)]
  a.cast(a.dark, s, outer, -.116, 1.064, .02, .462, .018)
  a.cast(a.iron, s, outer, -.02, .973, -.044, .207, .016)
  a.cast(a.trim, s, outer, .814, .863, -.069, .047, .003)
  a.cast(a.brass, s, outer[:4], .137, .188, -.061, .064, .004)
  # The thick top stone forks diagonally into fluted, dark counterweights.
  body = [(.36, .48, 3.098, -.424, .013),
          (.445, 1.533, 2.904, -.477, .105),
          (.591, 2.119, 2.583, -.522, .174),
          (.736, 2.015, 2.331, -.556, .231),
          (1.004, 1.827, 1.841, -.561, .275),
          (1.079, 1.576, 1.358, -.429, .231),
          (1.018, 1.266, .937, -.262, .132),
          (.934, .994, .683, -.19, .041)]
  a.cast(a.dark, s, body, -.051, 1.037, .063, .315, .018)
  a.cast(a.iron, s, body, -.015, 1., .016, .159, .012)
  a.cast(a.brass, s, body, .078, .115, -.009, .042, .004)
  a.cast(a.edge, s, body[1:7], -.043, -.003, -.02, .069, .005)
  a.cast(a.stone, s, body[:4], .146, .955, -.037, .107, .012)
  a.cast(a.shade, s, body[3:5], .15, .959, -.043, .129, .012)
  a.cast(a.stone, s, body[4:7], .166, .388, -.033, .096)
  a.cast(a.brass, s, body[2:7], .404, .438, -.061, .099, .003)
  a.cast(a.iron, s, body[3:7], .542, .762, -.086, .106)
  a.cast(a.trim, s, body[3:7], .754, .781, -.096, .148, .002)
  # Overlapping flying arch stones sweep outward in front of the hinges.
  for j in range(3):
    x, y, z = .241*j, .085*j, .081*j
    feather = [(.314+x, .359+x, 3.041-z, -.572+y, .028),
               (.432+x, .718+x, 2.736-z, -.616+y, .087),
               (.603+x, .989+x, 2.413-z, -.666+y, .135),
               (.723+x, 1.123+x, 2.136-z, -.716+y, .154),
               (.991+x, 1.136+x, 1.735-z, -.731+y, .076),
               (1.132+x, 1.17+x, 1.568-z, -.639+y, .019)]
    a.cast(a.iron if j < 2 else a.dark, s, feather, 0, 1, -.03, .142)
    a.cast(a.brass if j == 0 else a.trim, s, feather, .109, .181, -.044, .04, .002)
    if j == 0:
      a.cast(a.edge, s, feather[:5], .021, .068, -.052, .041, .002)

def pendulum(a):
  beam(a)
  for s in (-1, 1):
    abutment(a, s)
  a.bone = 'axle'
  for s in (-1, 1):
    a.rail(a.iron, (s*.094, 2.97), (s*.152, 1.016), -.355, .112, .266, .012)
    a.rail(a.brass, (s*.088, 2.97), (s*.138, 1.372), -.413, .041, .128)
  a.rail(a.edge, (0, 2.69), (0, .89), -.306, .026, .075)
  # A telescopic bob with a bright arris and deep, dark returns. A small
  # counter-cut window in the brass reveals a faceted attribute stone.
  a.bone = 'drop'
  a.relief(a.dark, diamond(0, 1.16, .545, 1.026, 1.067), -.454, .559, .027)
  for s in (-1, 1):
    for mat, ridge, y in [(a.iron, .544, -.491), (a.brass, .497, -.529)]:
      a.relief(mat, mirror([(.0, 2.17), (ridge, 1.16), (0, .094), (.101, 1.18)], s),
               y, .20, .013)
    a.facet(a.brass if s < 0 else a.iron,
            [(0, -.684, 2.16), (s*.406, -.54, 1.162), (0, -.615, .114)],
            [(0, -.795, 1.981), (s*.164, -.820, 1.145), (0, -.737, .255)], -.486)
    a.rail(a.edge, (s*.447, 1.11), (s*.052, .24), -.59, .027, .055, .003)
  a.relief(a.dark, diamond(0, 1.224, .323, .621, .571), -.847, .33, .014)
  a.relief(a.trim, diamond(0, 1.224, .229, .483, .439), -.88, .12, .006)
  a.relief(a.iron, diamond(0, 1.224, .204, .431, .383), -.923, .12, .006)
  a.jewel(1.224, -.946, .159, .331, .305)
  a.rail(a.edge, (0, .663), (0, .218), -.831, .027, .27)


def swing(angle=0, sweep=0, raise_bob=0, rise=0, fall=0, twist=0):
  state = {
    'span': pose(lift=rise, yaw=twist, pitch=-fall*.26),
    'axle': pose(roll=angle, lift=-fall*.25),
    'drop': pose(lift=raise_bob, depth=fall*.16, yaw=fall*1.43),
  }
  for side, name in ((-1, 'west'), (1, 'east')):
    state[name] = pose(side*(.055*sweep+.71*fall), .063*sweep-.743*fall,
                       -.26*fall, side*(sweep*.296-fall*.64), side*(.135*sweep+fall*.74))
  return state


def build_pendulum(out_dir):
  rig = [('span', 0, 0, 2.35, None), ('axle', 0, -.31, 2.927, 'span'),
         ('drop', 0, -.31, 1.154, 'axle'),
         ('west', -1.203, -.285, 2.636, 'span'), ('east', 1.203, -.285, 2.636, 'span')]
  ready = swing(0, 1.06, .596, .037)
  open_left = swing(-.39, -.46, .06, -.095, twist=-.09)
  return export_actor(out_dir, 'enemy_pendulum', rig, pendulum, {
    'Idle': [(1, swing(-.272)), (31, swing(.272, .081, rise=.044)), (61, swing(-.272))],
    'Telegraph': [(1, swing(-.116, .811, .36)), (19, swing(.116, .908, .486, .044)),
                  (37, swing(-.116, .811, .36))],
    'Aligned': [(1, ready), (15, swing(0, 1.122, .652, .053)), (29, ready)],
    'Strike': [(1, swing(.18)), (4, swing(-.196, .24, -.12, -.037)),
               (10, swing(-.112, .71, .33))],
    'Heavy': [(1, ready), (3, swing(0, .963, -.172, -.081)),
              (6, swing(0, .18, -.069, -.127)), (11, swing(-.295, -.226, .043)),
              (18, open_left)],
    'Opening': [(1, open_left), (28, swing(-.335, -.407, .02, -.148, twist=-.13)),
                (55, open_left)],
    'Hit': [(1, swing()), (4, swing(.214, -.249, .15, .037, twist=.204)), (12, swing())],
    'Defeat': [(1, swing()), (5, swing(.197, .391, .216, .054, .083)),
               (14, swing(.5, .65, -.197, -.122, .82, -.12)), (25, swing(.89, 1, -.47, -.85, 1, -.28))],
  })
