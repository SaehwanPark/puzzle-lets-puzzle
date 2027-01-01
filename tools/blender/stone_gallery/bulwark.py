"""A sliding stone floodgate. The shutters brace the bridge on either side."""

from .regulator import Gallery, diamond, export_actor, mirror, pose


def shutter(a: Gallery, side):
  a.bone = 'west' if side < 0 else 'east'
  # Splayed stepped returns down the turned side of the stone gate.
  for j in (2, 1, 0):
    x, y = j*.359, j*.285-.136
    lean = .139*j
    h = 2.926 - .199*j
    def plate(mat, points, offset, depth=.28, bevel=.014):
      a.relief(mat, mirror([(u+x, v) for u, v in points], side), y+offset, depth, bevel)
    plate(a.dark, [(.434, h-.11), (1.022, h), (1.383, h-.25), (1.33, 1.419),
                   (.91, .488+lean), (.432, .372+lean)], .023, .494, .029)
    plate(a.iron, [(.47, h-.056), (1.036, h+.029), (1.344, h-.26),
                   (1.26, 1.32), (.76, .43+lean), (.514, 1.27)], -.069, .237)
    plate(a.brass, [(.553, h-.124), (1.028, h-.034), (1.291, h-.27),
                    (1.288, h-.345), (1.021, h-.119), (.553, h-.201)], -.115, .111)
    # Each plate has a fold. The opposite side of the gate faces away from the key.
    leaf = [(.638+x, 1.021+x, h-.17, y-.152, .055),
            (.551+x, 1.182+x, h-.363, y-.221, .144),
            (.572+x, 1.228+x, 1.63, y-.277, .269),
            (.668+x, 1.133+x, 1.17+lean*.60, y-.225, .159),
            (.812+x, .895+x, .58+lean, y-.119, .023)]
    a.cast(a.shade if j == 1 else a.stone, side, leaf, 0, 1, 0, .208, .018)
    a.cast(a.iron, side, leaf, .713, .779, -.006, .06, .003)
    a.cast(a.brass, side, leaf[1:], .78, .821, -.006, .04, .002)
    # A transverse joint carries the load from the inner gate to the portal.
    a.cast(a.iron, side, [leaf[2], tuple(u+(v-u)*.25 for u, v in zip(leaf[2], leaf[3]))],
           -.08, 1.037, -.053, .138)
    a.cast(a.port, side, [leaf[2], tuple(u+(v-u)*.104 for u, v in zip(leaf[2], leaf[3]))],
           .092, 1.027, -.059, .05, .003)


def gate(a):
  a.relief(a.dark, [(-1.18, 2.622), (0, 3.244), (1.18, 2.622), (1.087, 1.13),
                    (0, .418), (-1.087, 1.13)], .102, .742, .045)
  for s in (-1, 1):
    a.rail(a.brass, (0, 3.039), (s*1.932, 2.121), .129, .176, .452, .012)
    for j in range(3):
      a.rail(a.iron, (s*.18, 1+j*.357), (s*1.861, 1.09+j*.342), .11, .204, .484)
    shutter(a, s)
    a.bone = 'span'
  # The tapered locking block belongs to the lift mechanism, not the shutters.
  a.bone = 'lock'
  a.relief(a.iron, [(0, 3.32), (.72, 2.884), (.615, .799), (0, .178),
                    (-.615, .799), (-.72, 2.884)], -.692, .811, .051)
  a.relief(a.brass, [(0, 3.21), (.683, 2.83), (.577, .884), (0, .302),
                     (-.577, .884), (-.683, 2.83)], -.727, .152, .016)
  a.relief(a.dark, [(0, 3.153), (.612, 2.81), (.524, .927), (0, .386),
                    (-.524, .927), (-.612, 2.81)], -.768, .14, .022)
  for s in (-1, 1):
    # Two halves of a single thick shield, pitched at the keel.
    def hull(pts):
      return [(s*x, y, z) for x, y, z in pts]
    block = hull([(.041, -1.125, 3.065), (.554, -.805, 2.766),
                  (.504, -.83, 2.108), (.041, -1.158, 2.262)])
    a.loft(a.stone, [block, [(x, -.667, z) for x, _, z in block]], .018)
    base = hull([(.04, -1.153, 1.785), (.496, -.837, 1.996), (.427, -.815, 1),
                 (.04, -1.014, .512)])
    a.loft(a.shade if s > 0 else a.stone, [base, [(x, -.677, z) for x, _, z in base]], .019)
    a.rail(a.trim, (s*.595, 2.66), (s*.532, 1.088), -.784, .032, .13)
    a.rail(a.port, (s*.521, 2.066), (s*.046, 1.939), -.968, .048, .257)
  a.relief(a.iron, diamond(0, 2.01, .284, .548, .72), -1.176, .20, .02)
  a.relief(a.brass, diamond(0, 2.01, .217, .411, .569), -1.223, .128, .011)
  a.relief(a.dark, diamond(0, 2.01, .172, .331, .487), -1.238, .111)
  a.jewel(2.01, -1.274, .131, .252, .38)
  a.rail(a.edge, (0, 1.414), (0, .625), -1.124, .038, .269)
  a.rail(a.edge, (0, 3.029), (0, 2.471), -1.16, .034, .126)


def brace(width=0, lift=0, rise=0, fall=0, turn=0):
  state = {'span': pose(lift=rise, yaw=turn, pitch=fall*.25),
           'lock': pose(lift=lift-fall*.66, depth=.45*fall, roll=.57*fall, yaw=-.47*fall)}
  for s, name in ((-1, 'west'), (1, 'east')):
    state[name] = pose(x=s*(width*.243+.365*fall), lift=.055*width-fall*.32,
                       roll=s*(.052*width-.962*fall), yaw=s*(width*.219+.6*fall))
  return state


def build_bulwark(out_dir):
  rig = [('span', 0, 0, 1.74, None), ('lock', 0, -.68, 1.857, 'span'),
         ('west', -.621, .013, 1.68, 'span'), ('east', .621, .013, 1.68, 'span')]
  engaged = brace(1, .364, .046)
  spent = brace(-.53, -.216, -.086, turn=.105)
  return export_actor(out_dir, 'enemy_bulwark', rig, gate, {
    'Idle': [(1, brace()), (38, brace(.127, .035, .073)), (75, brace())],
    'Telegraph': [(1, brace(.592, .133)), (20, brace(.707, .211, .049)),
                  (39, brace(.592, .133))],
    'Aligned': [(1, engaged), (15, brace(1.063, .39, .074)), (29, engaged)],
    'Strike': [(1, brace()), (4, brace(-.238, -.11, -.041)), (10, brace(.591, .15))],
    'Heavy': [(1, engaged), (4, brace(.762, -.207, -.052)), (7, brace(-.42, -.238, -.093)),
              (18, spent)],
    'Opening': [(1, spent), (25, brace(-.47, -.153, -.06, turn=.077)), (49, spent)],
    'Hit': [(1, brace(.18)), (3, brace(-.23, -.112, .036, turn=-.191)), (10, brace())],
    'Defeat': [(1, brace()), (6, brace(.94, .047, .009, .197)), (13, brace(1, -.119, -.06, .72)),
               (24, brace(.973, -.197, -.506, 1, -.288))],
  })
