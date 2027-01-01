"""Hollow survey prism and double-pan sky balance. Z up, metres, viewer on -Y."""
from common.materials import make_material
from stone_gallery.regulator import diamond, export_actor, mirror, pose

SIDES = [(-1, 'west'), (1, 'east')]


def finishes(a):
  a.ivory = make_material('Fired opal', '#e4ddcf', .41, .18)
  a.slate = make_material('Blue steel', '#394464', .31, .64)
  a.black = make_material('Hematite', '#16182a', .3, .54)
  a.gilt = make_material('Champagne', '#c69b63', .35, .58)


def survey(a):
  finishes(a)
  # The kite is held at two pivots. Light passes through a long open slot below it.
  a.relief(a.slate, diamond(0, 1.84, .59, 1.09, .97), -.01, .36, .021, .92)
  a.relief(a.black, diamond(0, 1.84, .51, .975, .88), -.14, .29)
  a.relief(a.gilt, diamond(0, 1.86, .353, .596, .654), -.224, .16)
  a.relief(a.dark, diamond(0, 1.86, .303, .54, .59), -.251, .16)
  a.jewel(1.86, -.307, .235, .442, .477)
  for s, name in SIDES:
    a.bone = 'span'
    a.rail(a.gilt, (s*.18, 2.37), (s*.016, 2.81), -.19, .048)
    a.rail(a.trim, (s*.45, 1.25), (s*.014, .41), .013, .051, .12)
    a.rail(a.black, (s*.51, 1.42), (s*.895, 1.84), 0, .173, .16)
    a.bone = name
    # Two hollow reading vanes, rolled back on their outer edges.
    face = [(.092, .56, .71, -.066, .03), (.49, 1.08, 1.43, -.17, .16),
            (.72, 1.27, 2.025, -.092, .18), (1.23, 1.49, 2.543, .094, .122),
            (1.651, 1.693, 2.808, .276, .022)]
    a.cast(a.slate, s, face, depth=.3, bevel=.016)
    a.cast(a.black, s, face, .028, .94, -.055, .14)
    a.cast(a.ivory, s, face[1:], .069, .941, -.119, .147, .014)
    a.cast(a.gilt, s, face, 0, .07, -.114, .11, .005)
    a.cast(a.trim, s, face[:2], .1, .46, -.146, .13)
    a.trunnion(s*.745, 1.552, -.351, .12)
    a.rail(a.edge, (s*.69, 1.712), (s*1.02, 2.277), -.324, .033)
    a.rail(a.gilt, (s*.47, 1.498), (s*.53, 2.256), -.062, .056, .23)
    a.relief(a.trim, mirror([(.465, 2.05), (.504, 2.524), (.785, 2.773), (.557, 2.11)], s),
             -.09, .124)


def bank(angle=0., spread=0., raise_by=0., sweep=0., fall=0.):
  state = {'span': pose(lift=raise_by-fall*.6, depth=sweep*.63,
                        roll=angle, yaw=-.14+sweep*.23, pitch=-.22*sweep)}
  for s, name in SIDES:
    state[name] = pose(s*(.12*spread+.93*fall), .112*spread-.32*fall,
                       -.32*fall, s*(.27*spread+fall*.71), s*.38*sweep, -.28*spread)
  return state


def build_courier(out_dir):
  rig = [('span', 0, 0, 1.84, None)]
  rig.extend((name, s*.745, 0, 1.552, 'span') for s, name in SIDES)
  high = bank(.06, .96, .102)
  return export_actor(out_dir, 'enemy_spire_courier', rig, survey, {
    'Idle': [(1, bank(-.076)), (35, bank(.076, .127, .111)), (69, bank(-.076))],
    'Telegraph': [(1, high), (18, bank(-.06, .79, .153)), (35, high)],
    'Strike': [(1, high), (5, bank(-.282, -.61, -.13, 1)), (11, bank(.039))],
    'Hit': [(1, bank()), (4, bank(.244, -.305, .058, -.56)), (11, bank())],
    'Defeat': [(1, bank()), (7, bank(.089, -.43, .15)),
               (14, bank(-.31, .248, -.11, 0, .45)), (26, bank(-.69, 1, 0, 0, 1))],
  })


def scales(a):
  finishes(a)
  # These bones are reserved for the phase signal. The viewer tilts the beam
  # and counter-rotates its pans. The shrouds and blade have their own charge clips.
  for s, name in SIDES:
    a.bone = 'balance_axis'
    rail = mirror([(.048, 2.61), (1.75, 2.47), (2.306, 2.692), (2.21, 2.302),
                   (1.86, 2.051), (.54, 2.002), (.07, 2.178)], s)
    a.relief(a.black, rail, .04, .394, .023)
    a.relief(a.slate, rail, -.016, .113, .013, .887)
    a.relief(a.ivory, mirror([(.15, 2.553), (1.754, 2.42), (2.249, 2.612),
                                (2.062, 2.349), (1.775, 2.213), (.22, 2.23)], s),
             -.092, .117, .009)
    a.rail(a.gilt, (.214*s, 2.168), (1.85*s, 2.128), -.092, .048, .12)
    for j in range(8):
      x = s*(.66+j*.12)
      a.rail(a.iron, (x, 2.237), (x, 2.355 if j%4==0 else 2.289), -.104, .024, .025, .002)
    x = s*1.79
    a.trunnion(x, 2.276, -.211, .151)
    a.bone = 'pan_'+name
    # Slender slings above a dense, faceted weight. The light weight is on the west.
    bright, shade = (a.ivory, a.trim) if s < 0 else (a.slate, a.black)
    for d in (-1, 1):
      a.rail(a.gilt, (x, 2.274), (x+d*.426, 1.142), -.012, .042, .128)
      a.rail(a.trim, (x, 2.274), (x+d*.321, 1.142), .142, .026)
    a.relief(a.gilt, diamond(x, 1.514, .084, .199, .147), -.16, .207, .006)
    a.relief(a.black, [(x-.484, 1.29), (x+.484, 1.29), (x+.426, .942),
                       (x, .664), (x-.426, .942)], -.148, .47, .023)
    a.relief(a.gilt, [(x-.534, 1.297), (x+.534, 1.297), (x+.49, 1.224),
                      (x-.49, 1.224)], -.21, .62)
    for d, mat in ((-1, bright), (1, shade)):
      a.facet(mat, [(x, -.211, 1.198), (x+.483*d, -.209, 1.198),
                    (x+.373*d, -.154, .886), (x, -.132, .546)],
              [(x, -.377, 1.151), (x+.39*d, -.23, 1.141),
               (x+.24*d, -.275, .93), (x, -.243, .681)], .218)
    a.rail(a.edge, (x, .7), (x, 1.115), -.346, .042)
    a.bone = name
    # Paired raised cheeks cover the striker at rest and pull apart to cock it.
    profile = [(.08, .16, .536, -.22, .025), (.37, .81, 1.261, -.249, .19),
               (.52, .923, 2.03, -.32, .25), (.414, .782, 2.554, -.275, .24),
               (.63, .704, 3.154, -.06, .038)]
    a.cast(a.black, s, profile, depth=.56, bevel=.022)
    a.cast(a.trim, s, profile, .008, .126, -.075, .12)
    a.cast(a.ivory, s, profile[1:], .161, .881, -.111, .162, .017)
    a.cast(a.gilt, s, profile[:2], .125, .68, -.095, .16)
    a.cast(a.edge, s, profile[1:4], .073, .102, -.138, .107, .002)

  a.bone = 'span'
  a.relief(a.slate, diamond(0, 2.245, .702, 1.215, 1.571), -.019, .462, .028)
  a.relief(a.gilt, diamond(0, 2.643, .306, .893, .567), -.085, .17)
  a.relief(a.black, diamond(0, 2.68, .251, .729, .34), -.128, .126)
  a.bone = 'lock'
  a.relief(a.black, diamond(0, 2.038, .593, 1.034, 1.779), -.581, .418, .024)
  for s in (-1, 1):
    a.rail(a.trim, (s*.392, 1.59), (s*.017, .291), -.641, .071, .129)
    a.relief(a.slate, mirror([(.022, 1.412), (.254, 1.49), (.021, .373)], s), -.639, .19)
  a.relief(a.gilt, diamond(0, 2.076, .511, .827, .841), -.64, .125)
  a.relief(a.dark, diamond(0, 2.076, .458, .731, .731), -.711, .135)
  a.jewel(2.076, -.785, .329, .548, .546)
  a.rail(a.edge, (0, .493), (0, 1.169), -.711, .036, .139)


def weigh(draw=0., open_by=0., rise=0., strike=0., release=0.):
  state = {'span': pose(lift=rise-.63*release, yaw=-.111+strike*.134, pitch=-.12*strike),
           'lock': pose(lift=draw-.31*strike-.46*release, depth=.21*strike, roll=.76*release)}
  for s, name in SIDES:
    state[name] = pose(s*(open_by*.28+.84*release), lift=open_by*.136-.43*release,
                       roll=s*(-.33*open_by-.93*release), yaw=s*.254*open_by)
  return state


def build_balance(out_dir):
  rig = [('span', 0, 0, 2.16, None), ('lock', 0, -.41, 2.076, 'span'),
         ('balance_axis', 0, 0, 2.276, 'span')]
  for s, name in SIDES:
    rig.append(('pan_'+name, 1.79*s, 0, 2.276, 'balance_axis'))
    rig.append((name, s*.57, -.12, 1.75, 'span'))
  armed, slack = weigh(.423, 1, .036), weigh(.021, -.42, -.082)
  return export_actor(out_dir, 'enemy_spire_balance', rig, scales, {
    'Idle': [(1, weigh()), (39, weigh(.04, .1, .053)), (77, weigh())],
    'Telegraph': [(1, weigh(.23, .58)), (22, weigh(.305, .72, .041)), (43, weigh(.23, .58))],
    'Aligned': [(1, armed), (16, weigh(.431, 1.02, .049)), (31, armed)],
    'Strike': [(1, weigh()), (5, weigh(.044, .209, 0, .76)), (11, weigh(.23, .58))],
    'Heavy': [(1, armed), (4, weigh(.036, .873, .01, 1)), (9, weigh(0, .43)), (18, slack)],
    'Opening': [(1, slack), (29, weigh(.04, -.338, -.044)), (57, slack)],
    'Hit': [(1, weigh()), (4, weigh(.132, -.14, .076, -.86)), (11, weigh())],
    'Defeat': [(1, weigh()), (6, weigh(.28, .37, .121)), (14, weigh(.12, .55, 0, 0, .51)),
               (26, weigh(0, 0, -.58, 0, 1))],
  })
