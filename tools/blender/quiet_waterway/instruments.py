"""A pair of hydrofoils and a counterweighted spillway. Z up, metres, camera on -Y."""
from math import cos, pi, sin

from common.materials import make_material
from stone_gallery.regulator import diamond, export_actor, mirror, pose

SIDES = [(-1, 'west'), (1, 'east')]


def finishes(a):
  a.enamel = make_material('Celadon', '#c9ddd6', .37, .16)
  a.grey = make_material('River pewter', '#66808a', .4, .51)
  a.deep = make_material('Blued iron', '#142932', .32, .58)
  a.seal = make_material('Burnished edge', '#bf9365', .34, .72)
  a.slit = make_material('Heart_slit', '#d4f3ef', .22, .19)


def foil(a, s, mat, width, lift, depth, first=0., last=1., offset=0.):
  """A swept, cambered rib follows the waterline, curling up at the tip."""
  sections = []
  for i in range(15):
    t = first+(last-first)*i/14
    z = 1.53 + .55*sin(1.52*pi*t+.14) + .40*t + lift*(1-.58*t)
    x = .18 + 1.61*t + .10*sin(pi*t)
    y = .36*t*t - .17*sin(pi*t) + depth
    half = (.23 + .13*sin(pi*t)) * (1-.936*t**3) * width
    sections.append([(s*(x+dx*half), y+dy*half, z+dz*half+offset) for dx, dy, dz in
                     [(-.26,.13,1), (-.14,-.44,.58), (.13,-.76,-.26), (.31,-.36,-1),
                      (.33,.32,-.94), (0,.71,.51)]])
  a.loft(mat, sections, min(.009, width*.008))


def skimmer(a):
  finishes(a)
  # A sounding lead below a tapered bow. The fins pivot to brake for a short strike.
  a.cast(a.deep, 1, [(-.03,.03,.26,-.23,.018),(-.24,.24,1.07,-.26,.15),
                     (-.46,.46,1.78,-.26,.14),(-.18,.18,2.21,-.14,.08),
                     (-.035,.035,2.55,.06,.027)], depth=.51)
  a.relief(a.seal, diamond(0,1.52,.35,.62,.71), -.44,.14,.01)
  a.relief(a.dark, diamond(0,1.52,.308,.555,.612), -.49,.15,.01)
  a.jewel(1.52,-.514,.225,.428,.457)
  a.rail(a.slit,(0,.39),(0,.77),-.35,.024,.064)
  for s, name in SIDES:
    a.bone = 'span'
    a.rail(a.grey,(.16*s,1.63),(.65*s,1.95),.02,.25,.32)
    a.rail(a.seal,(.09*s,1.98),(.19*s,2.45),-.217,.041)
    a.bone = name
    foil(a,s,a.deep,1.08,0,.04)
    foil(a,s,a.enamel,.84,.05,-.099,.06,.99)
    foil(a,s,a.seal,.091,.3,-.18,.14,.79,.052)
    # The smaller trailing vane is separated by open air, not a painted stripe.
    foil(a,s,a.grey,.31,-.738,.13,.13,.89)
    foil(a,s,a.edge,.074,-.73,.043,.18,.72)
    a.rail(a.deep,(s*.62,1.31),(s*.68,1.93),.105,.092,.153)
    a.trunnion(s*.555,1.86,-.51,.101)


def skim(lift=0., bank=0., brake=0., dart=0., broken=0.):
  state = {'span': pose(lift=lift-.46*broken, roll=bank, yaw=-.11+dart*.16, depth=dart*.4,
                        pitch=-.2*dart)}
  for s, name in SIDES:
    state[name] = pose(s*(.045*brake+.72*broken), lift=.083*brake-.34*broken,
                       roll=s*(.38*brake-.84*broken), yaw=s*(-.29*brake+.26*dart))
  return state


def build_skimmer(out_dir):
  rig = [('span', 0, 0, 1.62, None)]
  rig.extend((name, .555*s, 0, 1.86, 'span') for s, name in SIDES)
  folded = skim(.085,.114,.95)
  return export_actor(out_dir, 'enemy_waterway_skimmer', rig, skimmer, {
    'Idle': [(1, skim(.072,-.131)), (27, skim(-.025,.135,.14)), (53, skim(.072,-.131))],
    'Telegraph': [(1, folded), (15, skim(.19,.065,1.12)), (29, folded)],
    'Strike': [(1, folded), (5, skim(-.084,-.32,-.59,1)), (11, skim())],
    'Hit': [(1, skim()), (4, skim(.087,.265,-.35,-.67)), (11, skim())],
    'Defeat': [(1, skim()), (7, skim(.14,-.14,.94)), (16, skim(-.07,.21,.11,0,.53)),
               (26, skim(-.36,.61,0,0,1))],
  })


def sluice(a):
  finishes(a)
  # Two fixed buttresses carry an arched lintel. A central gate slides up the guides,
  # counterweights descend in the side wells and the paired outfalls flare open.
  for s, name in SIDES:
    a.bone = 'span'
    wall = [(.89,1.42,.09,-.23,.13), (.79,1.74,.64,-.26,.18),
            (.81,1.91,1.57,-.19,.27), (.79,1.75,2.33,-.12,.24),
            (.78,1.43,2.86,.03,.16), (.76,1.18,3.02,.09,.081)]
    a.cast(a.deep,s,wall,depth=.91,bevel=.024)
    a.cast(a.grey,s,wall,.29,.98,-.09,.19,.018)
    a.cast(a.enamel,s,wall[1:],.427,.946,-.18,.195,.017)
    a.cast(a.seal,s,wall,.93,.99,-.187,.09,.006)
    a.cast(a.deep,s,wall[1:-1],.48,.533,-.215,.074,.003)
    a.rail(a.iron,(s*.77,.39),(s*.77,2.88),-.353,.16,.43)
    a.rail(a.seal,(s*.75,.44),(s*.75,2.93),-.402,.049,.11)
    for j in range(7):
      # Copper water-level marks, at the same pitch as those on the basin walls.
      a.rail(a.trim,(s*1.022,.72+j*.24),(s*(1.168 if j%3==0 else 1.10),.72+j*.24),-.613,.024)
    # The suspended mass has a visible bearing and a narrow cable above it.
    a.trunnion(s*.966,2.654,-.421,.151)
    a.bone = 'mass_'+name
    a.rail(a.seal,(s*.966,1.72),(s*.966,2.73),-.452,.036)
    a.relief(a.iron,mirror([(.826,2.11),(1.115,2.11),(1.114,1.55),(.963,1.26),(.831,1.56)],s),
             -.647,.26,.023,.84)
    a.rail(a.edge,(s*.966,1.57),(s*.966,1.96),-.663,.058)
    a.bone = name
    lip = [(.22,1.27,.27,-.49,.097),(.42,1.66,.56,-.55,.166),
           (.69,1.91,.97,-.471,.19),(1.39,2.03,1.411,-.178,.13),(1.92,2.05,1.78,-.03,.03)]
    a.cast(a.deep,s,lip,depth=.49,bevel=.022)
    a.cast(a.grey,s,lip,.08,.94,-.119,.15,.012)
    a.cast(a.enamel,s,lip,.19,.83,-.169,.134,.014)
    a.cast(a.edge,s,lip,.011,.089,-.20,.12,.005)
    a.cast(a.iron,s,lip,.855,.89,-.21,.08,.003)
    a.trunnion(s*1.32,.736,-.948,.127)
  a.bone = 'span'
  # Vault built in interlocked wedge sections over the spillway.
  for j in range(9):
    start = pi*(.066+.868*j/9)+.006
    end = pi*(.066+.868*(j+1)/9)-.006
    def arch(p, r):
      return r*cos(p), 2.32 + r*.62*sin(p)
    shell = [arch(start,1.016), arch(end,1.016), arch(end,1.386), arch(start,1.386)]
    a.relief(a.enamel if j!=4 else a.seal,shell,-.218,.79,.01)
    a.rail(a.seal, arch(start,1.),arch(end,1.),-.24,.044)
  # Fixed face in shadow, seen through the opening only while the blade is raised.
  a.relief(a.deep,[(-.76,.37),(.76,.37),(.76,2.74),(-.76,2.74)],-.056,.363)
  for j in range(-3,4):
    a.rail(a.edge,(j*.167,.43),(j*.167,1.27),-.103,.049,.17)
  a.bone = 'lock'
  gate = [(-.07,.29),(.07,.29),(.65,.96),(.65,2.114),(.326,2.43),
          (-.326,2.43),(-.65,2.114),(-.65,.96)]
  a.relief(a.iron,gate,-.494,.31,.032,.96)
  a.relief(a.seal,gate,-.536,.14,.014,.914)
  a.relief(a.deep,gate,-.562,.096,.016,.88)
  for s, _ in SIDES:
    a.rail(a.grey,(s*.515,1.376),(s*.515,2.08),-.617,.058)
    a.rail(a.edge,(s*.07,.639),(s*.506,1.16),-.608,.051)
    a.rail(a.trim,(s*.045,2.12),(s*.41,1.61),-.621,.102)
  a.relief(a.iron,diamond(0,1.563,.465,.586,.67),-.674,.19,.026)
  a.relief(a.seal,diamond(0,1.563,.387,.503,.579),-.721,.12,.012)
  a.jewel(1.563,-.764,.323,.431,.51)
  a.rail(a.slit,(0,1.404),(0,1.721),-.918,.029)


def lift(head=0., flare=0., recoil=0., split=0.):
  state = {'span': pose(lift=-.49*split, yaw=-.072, pitch=-.075*recoil, depth=.24*recoil),
           'lock': pose(lift=.814*head-.62*split, depth=.13*recoil, roll=.71*split)}
  for s,name in SIDES:
    state['mass_'+name] = pose(s*.25*split, lift=-.732*head-.41*split)
    state[name] = pose(s*(.27*flare+.91*split), lift=.10*flare-.27*split,
                       roll=s*(.235*flare-.94*split), yaw=s*.19*flare)
  return state


def build_sluice(out_dir):
  rig = [('span',0,0,1.58,None),('lock',0,-.39,1.62,'span')]
  for s, name in SIDES:
    rig.append((name,s*1.32,-.48,.736,'span'))
    rig.append(('mass_'+name,s*.966,-.52,2.11,'span'))
  primed, high, vent = lift(.53,.31), lift(1.,.57), lift(-.18,1.18)
  return export_actor(out_dir, 'enemy_waterway_sluice', rig, sluice, {
    'Idle': [(1,lift()), (46,lift(.046,.065)), (91,lift())],
    'Telegraph': [(1,primed), (25,lift(.73,.45)), (49,primed)],
    'Aligned': [(1,high), (13,lift(.979,.669)), (25,high)],
    'Strike': [(1,lift()), (5,lift(-.12,.18,.81)), (11,primed)],
    'Heavy': [(1,high), (5,lift(-.24,.76,1)), (9,lift(.12,1.05,-.12)), (18,vent)],
    'Opening': [(1,vent), (30,lift(-.153,1.03)), (59,vent)],
    'Hit': [(1,lift()), (4,lift(.112,-.13,-.65)), (11,lift())],
    'Defeat': [(1,lift()), (8,lift(.55,.74)), (14,lift(.16,.53,0,.56)),
               (26,lift(0,0,0,1))],
  })
