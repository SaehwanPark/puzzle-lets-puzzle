"""Three rail vehicles in Blender metres. Front faces -Y. No imported geometry."""
from common.materials import make_material
from stone_gallery.regulator import export_actor, mirror, pose

SIDES = [(-1, 'west'), (1, 'east')]


def workshop(a):
  a.enamel = make_material('Blue steel', '#494569', .33, .49)
  a.porcelain = make_material('Blue vitreous slip', '#a6bacd', .29, .31)
  a.copper = make_material('Copper winding', '#ce7853', .32, .62)
  a.slate = make_material('Ferrite', '#201f36', .39, .34)
  a.glass = make_material('Heart_slit', '#d4ecff', .22, .14)


def skiff(a):
  workshop(a)
  # Slim offset airfoil. The underside and two different sprung pickups are
  # visible in three-quarter view. The tall collector only rides the port rail.
  a.relief(a.slate,[(-1.7,1.41),(-.89,1.07),(.41,.936),(1.66,1.321),
                   (1.74,1.47),(-1.321,1.73)],-.074,.65,.027,.956)
  a.rail(a.copper,(-1.49,1.557),(1.532,1.354),-.154,.081,.089)
  for s,name in SIDES:
    a.bone = name
    down = .27 if s==1 else 0
    chine = [(.566,1.109,.95-down,-.07,.066),(.532,1.61,1.207-down,-.285,.21),
             (.64,1.861,1.472-down,-.244,.137),(1.477,1.94,1.658-down,.01,.03)]
    a.cast(a.enamel,s,chine,depth=.683,bevel=.025)
    a.cast(a.porcelain,s,chine,.53,.929,-.047,.091,.009)
    for j in range(3):
      a.rail(a.dark,(s*(.889+.183*j),1.19-down),(s*(1.081+.163*j),1.446-down),
             -.544+j*.053,.087,.211)
    a.rail(a.edge,(s*1.211,1.101-down),(s*1.741,1.361-down),-.402,.067,.239)
    # Runners descend to track level, leaving a clear gap below the hull.
    a.rail(a.iron,(s*.662,1.35),(s*.975,.598-down*.64),-.176,.161,.202)
    a.rail(a.trim,(s*.733,1.16),(s*1.021,.604-down*.64),-.214,.071,.066)
    a.rail(a.copper,(s*.93,.604-down*.64),(s*1.297,.716-down*.64),-.234,.102,.46)
  a.bone = 'west'
  a.relief(a.enamel,[(-1.443,1.419),(-1.187,1.929),(-.64,2.621),
                     (-.641,2.135),(-.904,1.432)],.031,.194,.016)
  a.rail(a.trim,(-1.127,1.622),(-.722,2.412),-.014,.055,.1)
  a.rail(a.copper,(-1.353,1.813),(-.911,2.326),-.022,.083,.078)
  a.bone = 'nose'
  hood = [(-1.05,1.63),(-.67,1.237),(.042,.723),(.672,1.289),
          (1.136,1.466),(.388,1.896),(-.47,2.07)]
  a.relief(a.porcelain,hood,-.581,.762,.033,.78)
  a.relief(a.enamel,[(-.527,1.816),(-.308,1.056),(.028,.804),(.491,1.31),
                     (.656,1.682),(.195,1.998)],-.615,.216,.009)
  a.rail(a.slate,(-.776,1.554),(.563,1.387),-.71,.319,.28,.041)
  a.rail(a.gem,(-.638,1.557),(.383,1.426),-.756,.163,.094,.02)
  a.rail(a.glass,(-.421,1.573),(-.101,1.53),-.781,.032,.053)
  a.rail(a.copper,(.011,.826),(.196,1.236),-.646,.104,.142)


def bank(tilt=0, rise=0, fold=0, split=0):
  state = {'span':pose(lift=rise-.65*split,roll=tilt-.36*split,yaw=.316+.5*tilt,pitch=.08),
           'nose':pose(lift=-.24*fold,depth=.27*fold+.72*split,roll=split*.54)}
  for s,name in SIDES:
    state[name] = pose(x=s*(.91*split-.15*fold),lift=split*.4,
                       roll=s*(.321*fold+.67*split),yaw=s*.34*fold)
  return state


def build_skiff(out_dir):
  rig = [('span',0,0,1.359,None),('nose',0,-.414,1.431,'span')]
  rig.extend((name,.47*s,0,1.452,'span') for s,name in SIDES)
  ready = bank(-.205,.12,-.35)
  return export_actor(out_dir,'enemy_orbit_skiff',rig,skiff,{
    'Idle': [(1,bank(.032)),(36,bank(.157,.137,.135)),(71,bank(.032))],
    'Telegraph': [(1,ready),(16,bank(-.159,.055,-.277)),(31,ready)],
    'Strike': [(1,ready),(5,bank(.235,-.123,1)),(12,bank())],
    'Hit': [(1,bank()),(4,bank(.042,.067,-.7)),(10,bank())],
    'Defeat': [(1,bank()),(6,bank(.267,.102,.51)),(15,bank(-.21,-.125,.05,.57)),
               (26,bank(-.7,-.34,-.194,1))],
  })


def yoke(a):
  workshop(a)
  # Two bent pole shoes surround an empty flux gap. Split the crown on the
  # carriage seam. The contacts pull together to fire and recoil outwards.
  for s,name in SIDES:
    a.bone = name
    shoe = [(.666,1.189,.187,-.226,.085),(.718,1.613,.801,-.434,.169),
            (.956,1.827,1.68,-.349,.244),(.781,1.764,2.362,-.182,.222),
            (.456,1.326,2.939,.031,.206),(.025,.68,3.226,.111,.058)]
    a.cast(a.enamel,s,shoe,depth=.71,bevel=.034)
    a.cast(a.copper,s,shoe,.025,.086,-.038,.103,.005)
    a.cast(a.porcelain,s,shoe,.358,.89,-.051,.18,.017)
    a.cast(a.trim,s,shoe,.926,.967,-.025,.078,.007)
    # Ceramic bands bridge the brass windings without obscuring the aperture.
    for j in range(5):
      z = 1.319+j*.159
      a.rail(a.dark,(s*.898,z+.097),(s*1.352,z-.089),-.64,.12,.49,.01)
      a.rail(a.copper,(s*.918,z+.079),(s*1.316,z-.084),-.669,.065,.127,.006)
    cap = [(.551,.204),(.805,.016),(1.291,.124),(1.549,.731),
           (1.092,.963),(.601,.805)]
    a.relief(a.slate,mirror(cap,s),-.659,.81,.035,.935)
    a.rail(a.trim,(s*.637,.221),(s*.665,.682),-.698,.073,.128)
    a.rail(a.port,(s*.849,.211),(s*1.039,.686),-.712,.136,.162,.015)
    a.rail(a.port,(s*1.066,.218),(s*1.241,.633),-.708,.057,.168)
    a.rail(a.edge,(s*.791,.979),(s*1.382,.741),-.683,.069,.181)
    # Rear guideway constrains each travelling shoe around the crown.
    a.bone = 'span'
    a.rail(a.slate,(s*1.099,2.124),(s*.51,3.22),.32,.449,.29,.018)
    a.rail(a.trim,(s*1.117,2.35),(s*.378,3.199),.248,.133,.189)
    a.rail(a.iron,(s*.18,3.186),(s*1.467,2.451),-.194,.224,.37,.011)
    a.rail(a.copper,(s*.531,3.036),(s*1.473,2.533),-.273,.04,.182)
  a.bone = 'lock'
  carriage = [(-.69,3.18),(-.564,2.785),(-.248,2.45),(.31,2.45),
              (.601,2.809),(.69,3.18),(.496,3.37),(-.496,3.37)]
  a.relief(a.slate,carriage,-.455,.739,.034,.882)
  a.rail(a.porcelain,(-.518,3.212),(.537,3.212),-.57,.187,.283,.021)
  a.rail(a.gem,(-.394,2.952),(.394,2.952),-.572,.212,.284,.029)
  for s,_ in SIDES:
    a.rail(a.copper,(s*.137,2.493),(s*.285,2.752),-.543,.086,.141)
  # Suspended contact stays on axis as the cheeks fan apart.
  a.rail(a.trim,(0,2.589),(0,1.502),-.067,.207,.254,.016)
  a.rail(a.gem,(0,2.309),(0,1.782),-.11,.091,.144,.009)
  a.rail(a.slate,(-.34,1.48),(.34,1.48),-.229,.261,.418,.037)
  a.rail(a.edge,(-.258,1.471),(.258,1.471),-.26,.11,.071)


def clamp(power=0, vent=0, strike=0, split=0):
  state = {'span':pose(lift=.053*power-.617*split,yaw=-.215+.137*power,
                       depth=.237*strike,roll=-.347*split),
           'lock':pose(lift=.24*power-.482*vent-.574*strike,
                       depth=.123*power+.46*split,roll=.43*split)}
  for s,name in SIDES:
    state[name] = pose(x=s*(.163*vent-.126*power+.68*split),lift=.131*power-.08*vent,
                       roll=s*(.34*vent-.215*power+.69*split),yaw=s*.31*vent)
  return state


def lance(a):
  workshop(a)
  # The second line stores energy in a vertical driver. Long runners
  # retract into the barrel, leaving two canted vanes to show recoil.
  a.relief(a.slate,[(-.22,3.146),(-.473,2.39),(-.249,.732),(.194,.763),
                    (.49,2.199),(.311,3.263)],-.14,.772,.052,.83)
  for s,name in SIDES:
    a.bone = 'span'
    a.rail(a.trim,(s*.261,.823),(s*.34,2.859),-.297,.092,.342)
    a.rail(a.copper,(s*.34,1.303),(s*.42,2.89),-.131,.052,.145)
    a.bone = name
    vane = [(.322,.399,.591,-.088,.036),(.412,.672,.97,-.243,.106),
            (.495,.965,2.161,-.161,.131),(.547,1.286,2.926,.089,.122),
            (1.151,1.392,3.406,.319,.063)]
    a.cast(a.slate,s,vane,depth=.427,bevel=.018)
    a.cast(a.copper,s,vane,.079,.622,-.058,.146,.012)
    a.cast(a.trim,s,vane,.783,.916,-.04,.081,.007)
    a.cast(a.edge,s,vane,.661,.74,-.05,.104,.005)
    # Off-axis brake callipers sit behind the capacitors when closed.
    blade = [(.974,1.657),(1.467,2.468),(1.478,2.941),(1.269,2.626),(.868,2.114)]
    a.relief(a.enamel,mirror(blade,s),.135,.249,.013)
    a.rail(a.porcelain,(s*1.082,1.995),(s*1.439,2.716),.106,.103,.141)
    for i in range(3):
      a.rail(a.slate,(s*(.54+i*.021),1.703+.137*i),
             (s*(.837+i*.033),1.92+.137*i),-.36,.112,.321)
    a.rail(a.port,(s*.61,1.492),(s*.791,1.627),-.403,.103,.216)
  a.bone = 'lock'
  tip = [(-.015,.047,.064,-.26,.005),(-.217,.269,.96,-.458,.169),
         (-.323,.251,1.657,-.419,.127),(-.196,.103,2.344,-.32,.056)]
  a.cast(a.porcelain,1,tip,depth=.41,bevel=.018)
  a.cast(a.enamel,1,tip,.082,.366,-.021,.163,.009)
  a.cast(a.edge,1,tip,.472,.567,-.048,.14,.005)
  a.relief(a.slate,[(-.272,1.52),(-.346,2.379),(-.154,3.349),
                    (.185,3.227),(.373,2.476),(.298,1.441)],-.62,.47,.039,.962)
  # Exposed staggered ceramic cells rather than a shared faceted centre.
  for i in range(4):
    a.rail(a.gem,(-.186,1.798+i*.216),(.185,1.965+i*.216),-.679,.134,.152,.016)
  a.rail(a.copper,(-.097,2.724),(-.021,3.219),-.654,.163,.109)
  a.rail(a.port,(.093,2.78),(.137,3.079),-.654,.067,.094)
  for s,_ in SIDES:
    a.rail(a.iron,(s*.238,1.63),(s*.752,1.408),-.431,.273,.624,.018)
    a.rail(a.copper,(s*.467,1.571),(s*.787,1.444),-.469,.093,.107,.01)


def prime(power=0, vent=0, strike=0, split=0):
  state = {'span':pose(lift=.131*power-.564*split,yaw=.25-.18*power,
                       pitch=-.12*strike,depth=.52*strike),
           'lock':pose(lift=.368*power-.469*strike-.049*vent,
                       depth=.39*split,roll=-.782*split)}
  for s,name in SIDES:
    state[name] = pose(x=s*(.294*vent-.192*power+.52*split),
                       lift=.123*power-.338*vent-.298*split,
                       roll=s*(-.604*vent+.298*power-.791*split),yaw=-s*.33*vent)
  return state


def build_driver(out_dir, name, sculpt, move, pivot):
  rig = [('span',0,0,1.648,None),('lock',0,-.581,1.725,'span')]
  rig.extend((bone,.52*s,0,pivot,'span') for s,bone in SIDES)
  ready,aligned,opened = move(.52),move(1),move(0,1)
  return export_actor(out_dir,'enemy_orbit_'+name,rig,sculpt,{
    'Idle': [(1,move()),(36,move(.164,.096)),(71,move())],
    'Telegraph': [(1,ready),(18,move(.666)),(35,ready)],
    'Aligned': [(1,aligned),(14,move(.956)),(27,aligned)],
    'Strike': [(1,move()),(5,move(.02,.262,.54)),(12,ready)],
    'Heavy': [(1,aligned),(5,move(.149,.242,1)),(10,move(0,.694,.186)),(18,opened)],
    'Opening': [(1,opened),(29,move(0,.867)),(57,opened)],
    'Hit': [(1,move()),(4,move(.09,.217,-.67)),(10,move())],
    'Defeat': [(1,move()),(7,move(.54)),(15,move(.18,.452,0,.64)),(26,move(0,0,0,1))],
  })


def build_yoke(out_dir):
  return build_driver(out_dir,'yoke',yoke,clamp,2.451)


def build_lance(out_dir):
  return build_driver(out_dir,'lance',lance,prime,1.577)
