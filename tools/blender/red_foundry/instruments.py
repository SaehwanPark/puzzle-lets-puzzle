"""Mobile ladle, overlapping firebrick shield and split die. Metres, Z up, camera -Y."""
from common.materials import make_material
from stone_gallery.regulator import diamond, export_actor, mirror, pose

SIDES = [(-1, 'west'), (1, 'east')]


def finishes(a):
  a.firebrick = make_material('Porcelain', '#dfd5bf', .48, .15)
  a.smoke = make_material('Forged steel', '#212b38', .36, .76)
  a.scale = make_material('Fire scale', '#566271', .45, .46)
  a.liner = make_material('Tarnished copper', '#ac6f45', .33, .68)
  a.light = make_material('Heart_slit', '#d2eee7', .3, .15)


def hearth(a, z, y, w, top, bottom):
  """A small colour-bearing furnace door in a stepped, blackened socket."""
  for i, (mat, k) in enumerate(((a.smoke,1.62), (a.liner,1.39), (a.dark,1.24))):
    a.relief(mat, diamond(0,z,w*k,top*k,bottom*k), y+.16-i*.057, .19, .013)
  a.jewel(z,y,w,top,bottom)
  a.rail(a.light,(0,z-.28*bottom),(0,z+.36*top),y-.145,.022,.047,.003)


def ladle(a):
  finishes(a)
  # The lifting yoke stays upright as the long, rocking pan tips towards the viewer.
  a.bone = 'span'
  a.relief(a.smoke,[(-.28,2.36),(-.13,2.66),(.13,2.66),(.28,2.36),(0,2.15)],0,.43,.023)
  a.rail(a.brass,(-.16,2.57),(.16,2.57),-.043,.048)
  a.rail(a.edge,(0,2.26),(0,2.46),-.05,.061)
  for s,name in SIDES:
    a.bone = 'span'
    a.rail(a.smoke,(s*.11,2.43),(s*1.31,1.52),.081,.16,.22,.017)
    a.rail(a.trim,(s*.21,2.44),(s*1.28,1.63),.029,.049,.06)
    a.rail(a.liner,(s*.17,2.16),(s*.94,1.57),.028,.045,.08)
    a.bone = name
    # A pair of sliding insulated cheeks wrap the pan but leave its spout exposed.
    shell = [(.166,.54,.66,-.354,.048),(.317,1.09,.88,-.385,.121),
             (.554,1.42,1.34,-.331,.171),(.69,1.69,1.602,-.15,.103),
             (.798,1.75,1.715,-.029,.038)]
    a.cast(a.smoke,s,shell,depth=.48,bevel=.022)
    a.cast(a.scale,s,shell,.15,.94,-.048,.16,.01)
    a.cast(a.firebrick,s,shell,.224,.892,-.122,.13,.016)
    a.cast(a.liner,s,shell,.09,.145,-.15,.12,.005)
    a.cast(a.dark,s,shell,.69,.724,-.147,.068,.003)
    a.trunnion(s*1.235,1.46,-.564,.115)
    a.bone = 'pan'
    a.rail(a.liner,(s*.29,.84),(s*.146,.4),-.15,.114,.22)
    a.rail(a.edge,(s*.233,.67),(s*.112,.406),-.181,.036)
    for i in range(3):
      a.rail(a.edge,(s*(.365+i*.054),1.49+i*.087),
             (s*(.68+i*.139),1.49+i*.087),-.472,.031,.082)
  a.relief(a.dark,[(-1.27,1.685),(-.59,.756),(0,.411),(.59,.756),(1.27,1.685)],
           -.38,.784,.046,.89)
  a.rail(a.smoke,(-1.01,1.75),(1.01,1.75),-.18,.098,.424,.015)
  a.rail(a.liner,(-.91,1.813),(.91,1.813),-.207,.04,.344)
  hearth(a,1.374,-.656,.263,.414,.436)


def tip(lean=0., lift=0., open_=0., split=0.):
  state = {'span':pose(lift=lift-.7*split,yaw=-.156+.18*lean,roll=-.068*lean),
           'pan':pose(roll=.531*lean+.91*split,pitch=-.31*lean,depth=.32*lean)}
  for s,name in SIDES:
    state[name] = pose(s*(.124*open_+.71*split),lift=.144*open_-.297*split,
                       roll=s*(.29*open_-.41*split))
  return state


def build_ladle(out_dir):
  rig = [('span',0,0,1.54,None),('pan',0,0,1.49,'span')]
  rig.extend((name,1.23*s,0,1.46,'pan') for s,name in SIDES)
  ready = tip(-.39,.145,.68)
  return export_actor(out_dir,'enemy_foundry_ladle',rig,ladle,{
    'Idle': [(1,tip(.064,-.048)),(31,tip(-.147,.063,.11)),(61,tip(.064,-.048))],
    'Telegraph': [(1,ready),(16,tip(-.48,.197,.86)),(31,ready)],
    'Strike': [(1,ready),(5,tip(.94,-.088,1)),(12,tip())],
    'Hit': [(1,tip()),(4,tip(-.46,.022,.12)),(11,tip())],
    'Defeat': [(1,tip()),(7,tip(.316,.159,.71)),(14,tip(.46,-.08,.5,.48)),
               (26,tip(.77,-.16,.16,1))],
  })


def mantle(a):
  finishes(a)
  # Broad shoulders keyed into sloping skids. The horizontal courses overlap like
  # firebrick shutters, leaving the pneumatic return pistons visible when vented.
  for s,name in SIDES:
    a.bone = 'span'
    rib = [(.61,1.21,.035,-.146,.061),(.55,1.33,.347,-.152,.091),
           (.54,1.258,1.26,-.125,.176),(.39,1.1,2.05,-.01,.152),
           (.16,.71,2.37,.06,.07)]
    a.cast(a.smoke,s,rib,depth=.96,bevel=.025)
    a.cast(a.scale,s,rib,.47,.91,-.057,.13,.011)
    a.rail(a.trim,(s*.78,.14),(s*.718,1.825),-.332,.083,.09)
    a.rail(a.liner,(s*.92,.137),(s*.846,1.714),-.346,.038,.07)
    a.rail(a.iron,(s*.313,2.2),(s*1.62,1.75),-.12,.333,.47,.021)
    # The paired cyan strips sit on the provider, never on the hot central core.
    a.bone = name
    shoulder = [(.41,1.81,1.516,-.299,.193),(.388,1.947,1.85,-.271,.246),
                (.399,1.596,2.326,-.15,.218),(.178,.817,2.73,-.04,.163),
                (.148,.26,2.91,.04,.036)]
    a.cast(a.dark,s,shoulder,depth=.827,bevel=.031)
    a.cast(a.scale,s,shoulder,.014,.929,-.09,.26,.019)
    a.cast(a.firebrick,s,shoulder,.068,.824,-.153,.216,.018)
    a.cast(a.liner,s,shoulder,.826,.899,-.142,.18,.005)
    a.cast(a.dark,s,shoulder,.237,.269,-.188,.075,.003)
    a.trunnion(s*1.373,1.883,-.649,.102)
    for i in range(3):
      # Shingles descend and shorten towards the ground.
      z = .346+i*.481
      w = 1.285+i*.307
      y = -.435-i*.062
      p = [(s*.197,z),(s*(w-.276),z-.128),(s*w,z+.245),
           (s*(w+.019),z+.418),(s*.499,z+.684),(s*.13,z+.407)]
      a.relief(a.smoke,p,y,.368,.021)
      a.relief(a.firebrick if i==2 else a.scale,p,y-.09,.18,.016,.852)
      a.rail(a.iron,(s*.492,z+.451),(s*(w-.156),z+.264),y-.139,.093,.081)
      a.rail(a.port if i else a.liner,(s*.568,z+.426),(s*(w-.199),z+.272),
             y-.151,.053,.06)
      a.rail(a.edge,(s*(w-.211),z+.031),(s*(w-.126),z+.163),y-.136,.046,.06)
  a.bone = 'lock'
  face = [(-.04,.161),(.04,.161),(.603,.842),(.603,1.934),(.061,2.754),
          (-.061,2.754),(-.603,1.934),(-.603,.842)]
  a.relief(a.iron,face,-.763,.439,.033,.92)
  a.relief(a.liner,face,-.812,.13,.017,.88)
  a.relief(a.dark,face,-.842,.11,.012,.814)
  for s,_ in SIDES:
    a.rail(a.edge,(s*.382,1.333),(s*.077,.687),-.91,.044)
    a.rail(a.trim,(s*.36,1.935),(s*.056,2.372),-.91,.04)
  hearth(a,1.616,-1.041,.29,.39,.538)


def cover(head=0., gaps=0., recoil=0., split=0.):
  state = {'span':pose(lift=-.394*split,yaw=.11,pitch=-.044*recoil,depth=.23*recoil),
           'lock':pose(lift=.38*head-.42*split,depth=.17*head,roll=-.71*split)}
  for s,name in SIDES:
    state[name] = pose(s*(.226*gaps+.734*split),lift=-.224*gaps-.376*split,
                       roll=s*(.165*head-.306*gaps-.442*split),yaw=s*.239*gaps)
  return state


def build_mantle(out_dir):
  rig = [('span',0,0,1.44,None),('lock',0,-.72,1.46,'span')]
  rig.extend((name,s*1.373,-.214,1.883,'span') for s,name in SIDES)
  ready, closed, vent = cover(.58,-.21),cover(1,-.40),cover(-.253,1)
  return export_actor(out_dir,'enemy_foundry_mantle',rig,mantle,{
    'Idle': [(1,cover()),(39,cover(.1,.066)),(77,cover())],
    'Telegraph': [(1,ready),(20,cover(.72,-.31)),(39,ready)],
    'Aligned': [(1,closed),(11,cover(.932,-.36)),(21,closed)],
    'Strike': [(1,cover()),(5,cover(.29,-.14,.8)),(11,ready)],
    'Heavy': [(1,closed),(5,cover(-.29,.21,1)),(10,cover(-.11,.81,-.17)),(18,vent)],
    'Opening': [(1,vent),(32,cover(-.237,.92)),(63,vent)],
    'Hit': [(1,cover()),(4,cover(.061,.168,-.76)),(11,cover())],
    'Defeat': [(1,cover()),(8,cover(.53,.49)),(15,cover(.12,.64,0,.49)),(25,cover(0,0,0,1))],
  })


def crucible(a):
  finishes(a)
  # The body is a split refractory mould, open to a tall sliding die. The ram
  # rides in a pair of exposed guides behind the mouth, with a visible gap below.
  a.bone = 'span'
  a.rail(a.smoke,(-.89,2.875),(.89,2.875),.037,.335,.611,.032)
  a.rail(a.liner,(-.82,2.827),(.82,2.827),-.04,.054,.112)
  for s,name in SIDES:
    a.bone = 'span'
    a.rail(a.iron,(s*.63,.674),(s*.63,3.297),.054,.261,.518,.023)
    a.rail(a.trim,(s*.586,.774),(s*.586,3.144),-.081,.077,.181)
    a.rail(a.edge,(s*.714,1.703),(s*.714,2.838),-.098,.038,.116)
    leg = [(.41,.962,.045,-.26,.114),(.337,1.039,.237,-.35,.149),
           (.279,.901,.57,-.212,.137),(.32,.78,.936,-.12,.087)]
    a.cast(a.smoke,s,leg,depth=.821,bevel=.023)
    a.cast(a.scale,s,leg,.473,.917,-.093,.213,.013)
    a.cast(a.liner,s,leg,.19,.249,-.14,.092,.005)
    # Side castings pivot on the actual bearing at the waist. A flared top lip
    # narrows into an oblique shear edge which points towards the die.
    a.bone = name
    tong = [(.251,.396,.444,-.34,.044),(.39,.852,.85,-.42,.181),
            (.564,1.13,1.375,-.37,.218),(.588,1.257,2.021,-.33,.227),
            (.587,1.391,2.841,-.17,.173),(.631,1.494,3.127,-.11,.123)]
    a.cast(a.smoke,s,tong,depth=.77,bevel=.024)
    a.cast(a.scale,s,tong,.13,.915,-.078,.241,.016)
    a.cast(a.firebrick,s,tong,.236,.836,-.145,.217,.021)
    a.cast(a.liner,s,tong,.86,.895,-.131,.106,.006)
    a.cast(a.edge,s,tong,.022,.091,-.168,.124,.004)
    a.cast(a.dark,s,tong[1:],.47,.517,-.176,.119,.004)
    lip = [(.556,1.385,2.717,-.275,.132),(.602,1.571,2.977,-.261,.144),
           (.614,1.613,3.214,-.234,.165),(.61,1.519,3.284,-.218,.131)]
    a.cast(a.iron,s,lip,depth=.87,bevel=.024)
    a.cast(a.liner,s,lip[1:],.061,.953,-.042,.132,.011)
    a.rail(a.dark,(s*.661,2.971),(s*1.53,2.971),-.491,.123,.247)
    a.rail(a.port,(s*.722,2.963),(s*1.47,2.963),-.505,.064,.126)
    a.trunnion(s*.916,1.574,-.809,.145)
    for j in range(3):
      a.rail(a.iron,(s*1.108,2.158+.164*j),(s*1.364,2.281+.164*j),-.516,.072,.236)
  a.bone = 'lock'
  # A sharpened metal head runs above the tap. Bottom facets point to the mould
  # outlet. The pale upper spindle emerges when both cheeks clamp the charge.
  billet = [(-.026,.026,.411,-.412,.025),(-.351,.351,1.19,-.56,.089),
            (-.593,.593,1.929,-.58,.179),(-.427,.427,2.431,-.389,.092),
            (-.248,.248,2.656,-.245,.079),(-.251,.251,3.222,-.192,.081)]
  a.cast(a.smoke,1,billet,depth=.64,bevel=.02)
  for s,_ in SIDES:
    a.rail(a.liner,(s*.036,.596),(s*.279,1.287),-.712,.061,.161)
    a.rail(a.edge,(s*.166,2.514),(s*.166,3.18),-.416,.076,.298)
  crown = [(-.407,3.095),(-.613,3.348),(-.57,3.522),(.57,3.522),(.613,3.348),(.407,3.095)]
  a.relief(a.iron,crown,-.316,.821,.028,.91)
  a.relief(a.firebrick,crown,-.357,.153,.016,.781)
  a.rail(a.liner,(-.354,3.327),(.354,3.327),-.39,.056,.115)
  hearth(a,1.902,-.938,.352,.506,.637)


def drive(head=0., vent=0., recoil=0., split=0.):
  state = {'span':pose(lift=-.49*split,yaw=-.128,pitch=-.083*recoil,depth=.32*recoil),
           'lock':pose(lift=.654*head-.58*split,depth=.132*recoil,roll=.939*split)}
  for s,name in SIDES:
    state[name] = pose(s*(.166*vent+.878*split),lift=.135*head-.112*vent-.229*split,
                       roll=s*(.226*head-.322*vent-.84*split),yaw=s*.194*vent)
  return state


def build_crucible(out_dir):
  rig = [('span',0,0,1.69,None),('lock',0,-.448,1.902,'span')]
  rig.extend((name,s*.916,-.29,1.574,'span') for s,name in SIDES)
  ready, top, vent = drive(.56),drive(1),drive(-.22,.94)
  return export_actor(out_dir,'enemy_foundry_crucible',rig,crucible,{
    'Idle': [(1,drive()),(41,drive(.065,.046)),(81,drive())],
    'Telegraph': [(1,ready),(18,drive(.694,-.11)),(35,ready)],
    'Aligned': [(1,top),(12,drive(.956,-.066)),(23,top)],
    'Strike': [(1,drive()),(5,drive(-.292,.08,.68)),(11,ready)],
    'Heavy': [(1,top),(5,drive(-.471,.02,1)),(9,drive(.017,.606,-.09)),(18,vent)],
    'Opening': [(1,vent),(29,drive(-.174,.869)),(57,vent)],
    'Hit': [(1,drive()),(4,drive(.124,.09,-.59)),(11,drive())],
    'Defeat': [(1,drive()),(9,drive(.62,.631)),(16,drive(.1,.4,0,.45)),(26,drive(0,0,0,1))],
  })
