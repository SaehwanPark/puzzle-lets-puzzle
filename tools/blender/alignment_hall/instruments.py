"""Sector VIII: a split light guide, a blade and a reversible calibration block."""
from math import cos, pi, sin

from common.materials import make_material
from stone_gallery.regulator import export_actor, mirror, pose

SIDES = ((-1,'west'),(1,'east'))
H = 1.83


def finishes(a):
  a.white = make_material('Opaline', '#e1ecf3', .39, .24)
  a.ink = make_material('BlackGlass', '#171825', .25, .53)
  a.shale = make_material('BlueSteel', '#364053', .39, .61)
  a.foil = make_material('Rhodium', '#b5c3d5', .23, .81)
  a.gilt = make_material('PaleGold', '#d1ae76', .32, .69)


def sun(a, z, y, r):
  # Same four long rays and four short ones as the light drop.
  points = []
  for j in range(16):
    theta = j*pi/8
    radius = r*(1 if j%4==0 else .69 if j%2==0 else .36)
    points.append((radius*cos(theta),z+radius*sin(theta)))
  a.relief(a.ink,points,y,.069,.004)
  a.pin(a.gem,0,y-.012,z,.131*r,.035)


def moon(a, z, y, r, reverse=False):
  # The register turns over and rotates a quarter turn in the image plane.
  # Transpose the engraving on its reverse to keep both crescents upright.
  def point(x,v):
    return (v*r,z+x*r) if reverse else (x*r,z+v*r)
  edge = []
  for i in range(21):
    theta = (i/10-1)*2.303
    edge.append(point(-cos(theta),sin(theta)))
  for i in range(1,16):
    theta = (1-i/8)*1.793
    edge.append(point(.502-.762*cos(theta),.762*sin(theta)))
  if reverse:
    a.relief(a.white,edge,y-.062,.082,.004)
  else:
    a.relief(a.white,edge,y,.082,.004)


def wing(a):
  finishes(a)
  a.relief(a.shale,[(-.736,1.91),(-.47,2.4),(.47,2.4),(.736,1.91),
                    (.273,1.238),(-.273,1.238)],-.343,.998,.045,.91)
  for s,bone in SIDES:
    a.bone = 'span'
    a.rail(a.gilt,(s*.11,1.39),(s*.892,2.043),-.402,.068,.272)
    a.rail(a.port,(s*.21,1.321),(s*.904,1.944),-.399,.058,.223)
    a.bone = bone
    # Three thin offset light guides, held by a single structural spine.
    a.rail(a.ink,(s*.426,1.728),(s*2.014,2.142),.034,.278,.482,.026)
    a.rail(a.foil,(s*.67,1.752),(s*2.018,2.076),-.069,.065,.174)
    upper = [(.382,1.167,1.887,-.309,.073),(.481,1.757,2.215,-.252,.195),
             (.781,2.114,2.433,-.198,.127),(1.746,2.287,2.574,-.013,.075)]
    a.cast(a.white,s,upper,depth=.29,bevel=.017)
    a.cast(a.foil,s,upper,.666,.711,-.044,.072,.004)
    a.cast(a.port,s,upper,.721,.823,-.037,.081,.006)
    a.cast(a.edge,s,upper,.112,.19,-.024,.053,.005)
    for i in (0,1):
      x,z = 1.952-i*.367,1.954-i*.44
      blade = [(.61-i*.124,z-.18),(.8-i*.102,z-.387),(x-.19,z-.176),
               (x+.171,z+.027),(x+.176,z+.115),(1.113,z+.046)]
      a.relief(a.white,mirror(blade,s),-.182+i*.115,.326,.022,.948)
      a.rail(a.ink,(s*1.052,z-.156),(s*(x-.053),z-.034),-.205+i*.115,.033,.064)
      a.rail(a.gilt,(s*(x-.095),z-.079),(s*x,z+.039),-.205+i*.115,.062,.063)
    a.pin(a.shale,s*.743,-.496,2.137,.119,.281)
    a.pin(a.edge,s*.743,-.535,2.137,.066,.06)
  a.bone = 'lock'
  a.relief(a.gilt,[(-.54,2.265),(-.499,1.809),(-.108,.814),(.108,.814),
                    (.499,1.809),(.54,2.265)],-.525,.461,.031)
  a.relief(a.gem,[(-.131,1.496),(-.033,.435),(.033,.435),(.131,1.496)],-.583,.162,.011)
  face = [(-.468,2.317),(-.566,2.013),(-.374,1.563),(0,1.39),
          (.374,1.563),(.566,2.013),(.468,2.317)]
  a.relief(a.white,face,-.682,.28,.038,.88)
  sun(a,1.925,-.709,.383)


def needle(a):
  finishes(a)
  # A tall slit flanked by a polished edge and a recessed micrometer.
  a.relief(a.ink,[(-.117,.811),(-.423,2.381),(-.116,3.155),
                  (.188,3.427),(.374,2.317),(.231,.831)],-.106,.696,.025)
  a.rail(a.gilt,(-.256,2.32),(-.052,2.998),-.145,.086,.169)
  a.rail(a.gem,(.058,2.171),(.113,3.281),-.166,.149,.301)
  for s,bone in SIDES:
    a.bone = bone
    top = 3.186+s*.388
    vane = [(.156,.217,.23,-.117,.032),(.201,.531,1.158,-.243,.138),
            (.224,.728,1.94,-.37,.223),(.391,.837,top-.471,-.124,.191),
            (.783,.864,top,.027,.026)]
    a.cast(a.ink,s,vane,depth=.552,bevel=.018)
    a.cast(a.shale,s,vane,.35,.77,-.047,.173,.015)
    a.cast(a.white,s,vane,.814,.91,-.062,.102,.007)
    a.cast(a.edge,s,vane,.096,.182,-.066,.128,.008)
    a.rail(a.foil,(s*.69,1.492),(s*1.163,2.355),.111,.115,.257)
    a.rail(a.ink,(s*.74,1.337),(s*1.219,2.322),.15,.076,.236)
    for i in range(3):
      a.rail(a.gilt,(s*.659,2.33+i*.108),(s*.77,2.43+i*.108),-.46,.03,.246)
    a.pin(a.gilt,s*.648,-.647,1.873,.078,.317)
  a.bone = 'lock'
  knife = [(-.031,.031,.044,-.21,.034),(-.211,.211,.811,-.416,.121),
           (-.305,.305,1.697,-.459,.123)]
  a.cast(a.foil,1,knife,depth=.297)
  a.cast(a.ink,1,knife,.09,.814,-.046,.201)
  a.cast(a.gem,1,knife,.412,.525,-.075,.108,.005)
  face = [(-.225,2.59),(-.48,2.287),(-.467,1.656),(-.152,1.275),
          (.287,1.529),(.482,1.928),(.362,2.425)]
  a.relief(a.ink,face,-.715,.344,.033,.865)
  moon(a,1.971,-.752,.386)


def axis(a):
  finishes(a)
  a.bone = 'register_axis'
  # A thin through-spindle between the two balances. The entire assembly turns,
  # while its arms remain free to clamp during charge and open after the strike.
  for s,_ in SIDES:
    a.rail(a.shale,(s*.137,H-.273),(s*1.283,H-.105),-.164,.224,.328,.018)
    a.rail(a.gilt,(s*.117,H+.206),(s*1.341,H+.206),-.12,.122,.24,.016)
    a.rail(a.gem,(s*.215,H),(s*1.251,H),-.128,.112,.256,.012)
  for s,bone in SIDES:
    a.bone = bone
    # A dark reverse with an exposed scale and two asymmetrical knife edges.
    shoulder = [(.512,H-.438),(.496,H+.529),(.71,H+.79),(1.114,H+.68),
                (1.568,H+.454),(1.71,H-.131),(1.247,H-.66),(.894,H-.646)]
    a.relief(a.shale,mirror(shoulder,s),-.236,.462,.049)
    flange = [(.625,H-.353),(.593,H+.561),(.796,H+.687),(1.591,H+.352),
              (1.712,H+.191),(1.276,H-.154),(.79,H-.47)]
    a.relief(a.white,mirror(flange,s),-.512,.39,.028,.91)
    a.rail(a.gilt,(s*.904,H+.516),(s*1.493,H+.267),-.543,.04,.106)
    a.rail(a.edge,(s*.846,H+.411),(s*1.376,H+.179),-.542,.074,.096)
    for i in range(4):
      x = .913+.114*i
      a.rail(a.ink,(s*x,H-.17+i*.064),(s*(x+.08),H+.003+i*.038),-.541,.042,.078)
    a.rail(a.foil,(s*.714,H-.572),(s*1.473,H-.313),-.321,.118,.27)
    a.rail(a.ink,(s*1.382,H-.531),(s*1.802,H-.146),-.194,.584,.332)
    a.rail(a.edge,(s*1.383,H-.486),(s*1.764,H-.152),-.241,.048,.482)
    reverse = [(.578,H-.409),(.632,H+.466),(.827,H+.629),(1.288,H+.524),
               (1.658,H+.316),(1.743,H-.176),(1.32,H-.425),(.963,H-.744)]
    a.relief(a.ink,mirror(reverse,s),.199,.327,.039)
    for i in range(3):
      a.rail(a.shale,(s*(.691+.198*i),H-.222-i*.067),
             (s*(1.034+.263*i),H+.514-i*.119),.501,.131,.112,.013)
    a.rail(a.white,(s*.948,H-.66),(s*1.685,H-.135),.529,.069,.064)
    a.rail(a.edge,(s*.812,H+.365),(s*1.529,H+.135),.563,.092,.121)
    for face in (-1,1):
      a.pin(a.gilt,s*.71,.53 if face==1 else -.605,H,.099,.104)
      a.pin(a.ink,s*.71,.581 if face==1 else -.614,H,.05,.077)
  a.bone = 'lock'
  core = [(-.582,H-.545),(-.582,H+.502),(-.38,H+.783),(.263,H+.816),
          (.583,H+.561),(.583,H-.526),(.368,H-.811),(-.309,H-.753)]
  a.relief(a.foil,core,-.586,1.152,.054)
  a.relief(a.white,core,-.692,.181,.027,.915)
  a.relief(a.ink,core,.529,.173,.027)
  sun(a,H,-.731,.511)
  moon(a,H,.716,.503,True)
  for s,_ in SIDES:
    a.rail(a.gem,(-.249,H+s*.635),(.249,H+s*.635),-.732,.058,1.469)


def articulate(out, name, sculpt):
  joint = 'register_axis' if name=='axis' else 'span'
  rig = [('span',0,0,H,None)]
  if name=='axis':
    rig.append((joint,0,0,H,'span'))
  rig.append(('lock',0,0,H,joint))
  rig.extend((bone,s*.512,0,H,joint) for s,bone in SIDES)

  def move(charge=0, open_=0, strike=0, split=0):
    state = {'span':pose(lift=.095*charge-.436*split, depth=.416*strike,
                         pitch=-.169*strike, yaw=.187-.139*charge+.25*split),
             'lock':pose(depth=.226*strike-.121*charge, lift=.145*charge-.266*strike,
                         roll=-.629*split)}
    for s,bone in SIDES:
      if name=='wing':
        state[bone] = pose(lift=.18*charge-.512*split,x=s*(.111*open_+.712*split),
                           roll=s*(.51*charge-.32*open_-.6*strike+.612*split))
      elif name=='needle':
        state[bone] = pose(lift=.217*charge-.314*open_, x=s*(.268*open_+.699*split),
                           roll=s*(.133*charge-.398*open_-.26*strike-.814*split))
      else:
        state[bone] = pose(x=s*(.284*open_-.082*charge+.664*split),
                           roll=s*(.296*charge-.19*open_-.311*strike-.736*split),
                           pitch=s*(.342*charge-.527*open_))
    return state

  ready,closed,vent = move(.56),move(1),move(0,1)
  return export_actor(out,'enemy_alignment_'+name,rig,sculpt,{
    'Idle': [(1,move()),(43,move(.116,.058)),(85,move())],
    'Telegraph': [(1,ready),(19,move(.67)),(37,ready)],
    'Aligned': [(1,closed),(12,move(.933)),(23,closed)],
    'Strike': [(1,move()),(5,move(.086,.26,.697)),(12,ready)],
    'Heavy': [(1,closed),(5,move(.09,.373,1)),(11,move(0,.744,.146)),(19,vent)],
    'Opening': [(1,vent),(30,move(0,.875)),(59,vent)],
    'Hit': [(1,move()),(4,move(.145,.226,-.534)),(10,move())],
    'Defeat': [(1,move()),(7,move(.52)),(15,move(.113,.47,0,.668)),(26,move(0,0,0,1))],
  })


def build_wing(out_dir):
  return articulate(out_dir,'wing',wing)


def build_needle(out_dir):
  return articulate(out_dir,'needle',needle)


def build_axis(out_dir):
  return articulate(out_dir,'axis',axis)
