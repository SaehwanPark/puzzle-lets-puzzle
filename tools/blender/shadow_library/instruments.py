"""A mobile reading table and the reversible index. Blender metres, camera at -Y."""
from common.materials import make_material
from stone_gallery.regulator import export_actor, mirror, pose

SIDES = [(-1, 'west'), (1, 'east')]


def surfaces(a):
  a.lacquer = make_material('Indigo lacquer', '#232a4a', .26, .49)
  a.binding = make_material('Patinated binding', '#317370', .41, .42)
  a.leaf = make_material('Silverpoint', '#a6c5ca', .32, .53)
  a.glass = make_material('Heart_slit', '#d3f5ec', .24, .22)
  a.trim = make_material('Burnished end', '#ac844f', .34, .61)


def folio(a):
  surfaces(a)
  for s,name in SIDES:
    a.bone = name
    # Three superposed leaves differ in length, curvature, thickness and angle.
    # Their feet close around the roller. The outer edge of the top sheet folds
    # away from the viewer, continuing the rake of the open spine.
    jacket = [(.123,.28,.934,-.083,.016),(.174,1.46,1.215,-.145,.089),
              (.181,1.73,1.733,-.11,.155),(.46,1.86,2.014,-.066,.093),
              (1.54,1.89,2.255,.081,.023)]
    a.cast(a.lacquer,s,jacket,depth=.39,bevel=.019)
    a.cast(a.trim,s,jacket,.932,.973,-.035,.098,.004)
    a.cast(a.port,s,jacket,.749,.822,-.064,.08,.004)
    for i in range(2):
      a.rail(a.port,(s*(1.385+.099*i),1.42+i*.038),
             (s*(1.563+.098*i),1.874+i*.042),-.42,.044,.18)
    sheet = [(.18,.41,1.016,-.245,.03),(.196,1.32,1.277,-.29,.151),
             (.175,1.411,2.022,-.153,.202),(.361,1.338,2.408,.014,.132),
             (.985,1.243,2.611,.185,.034)]
    a.cast(a.binding,s,sheet,depth=.171,bevel=.018)
    a.cast(a.leaf,s,sheet,.718,.926,-.039,.081,.006)
    a.cast(a.dark,s,sheet,.119,.159,-.06,.081,.004)
    inner = [(.145,.284,1.108,-.346,.023),(.153,.864,1.331,-.542,.097),
             (.148,.812,1.996,-.46,.106),(.143,.59,2.367,-.218,.047),
             (.167,.274,2.419,-.141,.01)]
    a.cast(a.leaf,s,inner,depth=.094,bevel=.013)
    a.cast(a.trim,s,inner,.865,.918,-.035,.056,.004)
    for i in range(3):
      a.rail(a.lacquer,(s*.237,1.626+i*.105),(s*(.556+.063*(i==0)),1.72+i*.105),
             -.68,.028,.21,.003)
    # Bar of the light gate can slide across the two facing pages.
    a.bone = 'span'
    a.rail(a.iron,(s*.109,1.433),(s*1.19,1.031),-.548,.175,.35,.018)
    a.rail(a.trim,(s*.21,1.378),(s*1.236,.992),-.61,.036,.156)
    a.rail(a.binding,(s*.123,1.2),(s*.096,2.081),-.429,.089,.447)
    a.rail(a.port,(s*.069,1.851),(s*.069,2.212),-.466,.051)
  a.bone = 'scan'
  # Two canted banks of lenses read towards a central engraved stylus.
  # Break the upper rim: a continuous coloured strip resembles a second HP bar.
  for s,_ in SIDES:
    bank = [(.099,1.036),(.949,1.254),(1.173,1.539),(.827,1.531),(.111,1.319)]
    a.relief(a.lacquer,mirror(bank,s),-.742,.322,.022,.927)
    a.rail(a.trim,(s*.18,1.124),(s*.933,1.316),-.774,.042,.134)
    for j in range(4):
      x,z = .248+.157*j,1.236+.043*j
      a.rail(a.gem,(s*x,z-.047),(s*(x+.052),z+.051),-.793,.096,.117,.007)
    a.rail(a.edge,(s*.896,1.395),(s*1.08,1.492),-.775,.043,.094)
  nib = [(-.132,1.524),(-.144,1.062),(-.026,.762),(.077,.892),(.153,1.522)]
  a.relief(a.trim,nib,-.806,.307,.016)
  a.relief(a.dark,nib,-.837,.125,.006,.837)
  a.rail(a.glass,(.002,1.056),(.002,1.389),-.873,.039,.086)
  # Weighted page markers trail behind the roller rather than touching the floor.
  for x,h in [(-.416,.357),(-.277,.681)]:
    a.rail(a.trim,(x,1.2),(x-.119,h),-.223,.053,.109)
    a.rail(a.binding,(x-.12,h+.223),(x-.159,h-.035),-.297,.114,.119,.008)


def read(travel=0., lift=0., fold=0., scatter=0.):
  state = {'span':pose(lift=lift-.69*scatter,roll=.077*travel-.337*scatter,
                       pitch=-.033+.13*fold,yaw=-.204-.094*travel),
           'scan':pose(x=travel*.086,lift=.32*travel,depth=fold*.235+.51*scatter)}
  for s,name in SIDES:
    state[name] = pose(x=s*.75*scatter,lift=.28*scatter,
                       roll=s*(.256*fold+.65*scatter),yaw=s*(.231*fold-.37*scatter))
  return state


def build_folio(out_dir):
  rig = [('span',0,0,1.46,None),('scan',0,-.561,1.365,'span')]
  rig.extend((name,.178*s,0,1.124,'span') for s,name in SIDES)
  up = read(.88,.106,-.34)
  return export_actor(out_dir,'enemy_library_folio',rig,folio,{
    'Idle': [(1,read(-.29,-.047)),(36,read(.45,.071,.146)),(71,read(-.29,-.047))],
    'Telegraph': [(1,up),(15,read(1,.16,-.458)),(29,up)],
    'Strike': [(1,up),(5,read(-.77,-.172,1)),(12,read())],
    'Hit': [(1,read()),(4,read(.271,.023,-.56)),(10,read())],
    'Defeat': [(1,read()),(7,read(.6,.124,.48)),(14,read(-.51,-.123,.08,.65)),
               (26,read(-1,-.41,-.26,1))],
  })


def indexer(a):
  surfaces(a)
  # A row of upright movable type: the middle remains empty until a heavy
  # stroke. Four ranks step away from the platen in depth and in height.
  a.bone = 'span'
  a.rail(a.iron,(-1.367,1.437),(1.367,1.437),.247,.364,.46,.048)
  a.rail(a.trim,(-1.291,1.431),(1.291,1.431),.206,.059,.22)
  a.rail(a.lacquer,(0,.348),(0,3.214),.015,.438,.573,.028)
  for s,name in SIDES:
    a.bone = 'span'
    a.rail(a.trim,(s*.237,.544),(s*.237,3.106),-.031,.063,.17,.011)
    # A recessed pair of running feet on the archive tracks.
    foot = [(.413,.961,.03,-.218,.062),(.42,.941,.144,-.222,.054),
            (.518,.832,.416,-.179,.056),(.569,.704,1.409,.09,.03)]
    a.cast(a.lacquer,s,foot,depth=.69,bevel=.019)
    a.cast(a.trim,s,foot,.14,.26,-.04,.102,.005)
    a.bone = name
    for j in range(4):
      x = .442+j*.381
      w = .348 if j<3 else .263
      y = .076-j*.119
      base = .511+.139*j
      crown = [3.51,3.31,2.932,2.321][j]
      p = [(x,base),(x+w,base+.263),(x+w,crown-.152),(x,crown)]
      a.relief(a.lacquer,mirror(p,s),y,.653,.021)
      a.relief(a.binding,mirror(p,s),y-.073,.177,.011,.827)
      a.rail(a.leaf,(s*(x+.079),base+.199),(s*(x+.079),crown-.146),y-.103,.071,.089)
      a.rail(a.trim,(s*(x+w),base+.345),(s*(x+w),crown-.17),y-.134,.047,.117,.005)
      a.rail(a.edge,(s*(x+.183),crown-.59),(s*(x+.183),crown-.212),y-.14,.055,.112)
      a.rail(a.dark,(s*x,crown-.619),(s*(x+w),crown-.772),y-.17,.056,.12)
    # Reversible tablets on independent pivots. Pale in the first exposure,
    # deep indigo with bright incisions when read from the other side.
    a.bone = 'shutter_'+name
    p = [(.489,.647),(1.162,.805),(1.374,1.013),(1.374,2.122),
         (.586,2.697),(.489,2.601)]
    a.relief(a.lacquer,mirror(p,s),-.566,.218,.022,.96)
    a.relief(a.leaf,mirror(p,s),-.626,.108,.011,.909)
    a.relief(a.lacquer,mirror(p,s),-.391,.111,.011,.921)
    for i in range(4):
      z = 1.017+.114*i
      a.rail(a.binding,(s*.687,z),(s*(1.167-.07*(i%2)),z+.116),-.657,.038,.062)
      a.rail(a.trim,(s*.664,z),(s*1.227,z+.42),-.316,.042,.097)
    a.rail(a.binding,(s*.604,1.636),(s*.604,2.531),-.673,.069,.091)
    a.rail(a.gem,(s*.765,1.736),(s*.765,2.352),-.325,.126,.133)
    a.rail(a.glass,(s*.993,1.861),(s*.993,2.222),-.306,.04,.14)
    a.rail(a.trim,(s*.612,2.618),(s*1.298,2.117),-.672,.062,.457,.007)
    a.bone = 'lock'
    a.rail(a.iron,(s*.24,.389),(s*.24,2.916),-.782,.112,.324,.012)
    a.rail(a.edge,(s*.24,.825),(s*.24,2.648),-.81,.042,.058,.004)
    for k in range(3):
      a.rail(a.leaf,(s*.168,.482+k*.081),(s*.348,.482+k*.081),-.839,.028,.177)
  # A sliding optical slit. The short horizontal hairline travels with the
  # vertical shutter on a separate carrier, through the centre of the wings.
  a.bone = 'lock'
  a.rail(a.lacquer,(0,.216),(0,3.112),-.787,.369,.489,.026)
  a.rail(a.trim,(0,.672),(0,2.949),-.857,.319,.14,.017)
  a.rail(a.dark,(0,.725),(0,2.879),-.904,.251,.103,.012)
  a.rail(a.gem,(0,.848),(0,2.78),-.962,.163,.091,.009)
  a.rail(a.glass,(0,1.422),(0,2.548),-.986,.027,.063,.003)
  a.rail(a.iron,(-.396,1.267),(.396,1.267),-1.02,.137,.426,.012)
  a.rail(a.edge,(-.287,1.267),(.287,1.267),-1.06,.04,.065)


def expose(head=0., spread=0., recoil=0., scatter=0.):
  state = {'span':pose(yaw=-.208,depth=.264*recoil,lift=-.52*scatter,pitch=-.063*recoil),
           'lock':pose(lift=.359*head-.554*scatter,roll=.621*scatter,depth=.131*head)}
  for s,name in SIDES:
    state[name] = pose(x=s*(spread*.214+.667*scatter),lift=-.094*spread-.264*scatter,
                       roll=s*(.306*spread+.75*scatter),yaw=s*.242*spread)
  return state


def build_indexer(out_dir):
  rig = [('span',0,0,1.638,None),('lock',0,-.641,1.37,'span')]
  for s,name in SIDES:
    rig.append((name,.54*s,0,1.389,'span'))
    rig.append(('shutter_'+name,.932*s,-.471,1.65,name))
  ready, lock, vent = expose(.65,-.181),expose(1,-.315),expose(-.217,1)
  return export_actor(out_dir,'enemy_library_indexer',rig,indexer,{
    'Idle': [(1,expose()),(37,expose(.27,.104)),(73,expose())],
    'Telegraph': [(1,ready),(18,expose(.741,-.2)),(35,ready)],
    'Aligned': [(1,lock),(13,expose(.942,-.294)),(25,lock)],
    'Strike': [(1,expose()),(4,expose(-.34,.34,.63)),(12,ready)],
    'Heavy': [(1,lock),(5,expose(-.511,.38,1)),(10,expose(-.334,.86,.26)),(18,vent)],
    'Opening': [(1,vent),(31,expose(-.1,.902)),(61,vent)],
    'Hit': [(1,expose()),(4,expose(.133,.293,-.74)),(10,expose())],
    'Defeat': [(1,expose()),(7,expose(.735,.27)),(15,expose(.13,.52,0,.54)),
               (26,expose(0,0,0,1))],
  })
