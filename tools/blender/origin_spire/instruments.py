"""The last terrace. Split vanes, a suspended plumb, a gate and the solar fan."""
from math import cos, pi, sin

from common.materials import make_material
from stone_gallery.regulator import export_actor, mirror, pose

SIDES = ((-1, 'west'), (1, 'east'))
AXIS = 1.77


def finishes(a):
  a.porcelain = make_material('Pearl ceramic','#eee8df',.34,.26)
  a.slate = make_material('Blue enamel','#34345b',.29,.42)
  a.ink = make_material('Burnished iron','#121627',.32,.59)
  a.gold = make_material('Sun metal','#dfa061',.32,.65)
  a.inset = make_material('Gilt shadow','#653e3a',.37,.72)


def spindle(a,mat,rings,facets=8):
  """Turn a fluted weight around its vertical axis, preserving the planar cuts."""
  a.loft(mat,[[(r*sin(j*2*pi/facets),y-r*cos(j*2*pi/facets),z)
               for j in range(facets)] for r,y,z in rings],.009)


def pinion(a):
  finishes(a)
  # A shallow crescent of nested lifting surfaces visible through the gaps.
  for s,bone in SIDES:
    a.bone = bone
    sail = [(.229,.365,1.107,-.211,.024),(.24,1.16,1.482,-.179,.191),
            (.576,1.538,1.851,-.075,.185),(1.377,1.764,2.185,.168,.092),
            (1.964,2.008,2.528,.311,.018)]
    a.cast(a.porcelain,s,sail,depth=.257,bevel=.017)
    a.cast(a.gold,s,sail,.11,.182,-.046,.08,.007)
    a.cast(a.slate,s,sail,.544,.967,-.021,.186,.012)
    for j in range(3):
      x,z = .548+j*.311,1.264+j*.125
      narrow = [(x,z),(x+.201,z+.231),(x+.61,z+.194),(x+.818,z+.135)]
      a.relief(a.ink,mirror(narrow,s),-.234,.266,.009)
      a.rail(a.edge,(s*(x+.142),z+.034),(s*(x+.547),z+.104),-.257,.033)
    a.rail(a.gold,(s*.25,1.371),(s*.71,2.532),.078,.082,.238)
  a.bone = 'lock'
  spindle(a,a.ink,[(.045,-.32,.634),(.414,-.31,1.483),(.453,-.238,1.847),
                   (.182,.116,2.199),(.024,.311,2.466)])
  a.relief(a.gem,[(-.296,1.847),(.296,1.847),(.187,1.419),(0,1.013),(-.187,1.419)],
           -.745,.366,.019,.853)
  a.rail(a.gold,(-.368,1.914),(.368,1.914),-.682,.082,.269)
  a.rail(a.porcelain,(0,.624),(0,1.349),-.611,.097,.367)


def plumb(a):
  finishes(a)
  # The glass weight hangs freely in its two-piece cage. The cage opens on
  # release of the shield, independently of lift and recoil of the spindle.
  a.bone = 'lock'
  spindle(a,a.gem,[(.086,0,.619),(.511,0,1.185),(.448,0,1.781),(.123,0,2.763)])
  for z,r in ((.838,.309),(2.136,.374),(2.33,.28),(2.639,.225)):
    spindle(a,a.gold,[(r,0,z),(r,0,z+.087)])
  spindle(a,a.ink,[(.045,0,.081),(.246,0,.661),(.202,0,.814)])
  spindle(a,a.gold,[(.216,0,2.682),(.163,0,3.065),(.026,0,3.611)])
  for s,bone in SIDES:
    a.bone = bone
    shell = [(.067,.203,.671,-.225,.035),(.294,.737,1.072,-.437,.19),
             (.31,.988,1.514,-.493,.206),(.523,1.057,1.943,-.384,.135),
             (.426,.721,2.483,-.171,.109),(.153,.247,3.243,-.048,.012)]
    a.cast(a.slate,s,shell,depth=.853,bevel=.036)
    a.cast(a.porcelain,s,shell,.031,.297,-.053,.122,.012)
    a.cast(a.port,s,shell,.384,.564,-.049,.165)
    a.cast(a.gold,s,shell,.822,.909,-.027,.172)
    # A visible hinge joins the outer rib to the mass of the weight.
    a.pin(a.ink,s*.794,-.711,1.742,.181,.578)
    a.pin(a.gold,s*.794,-.738,1.742,.132,.166)
    a.pin(a.port,s*.794,-.751,1.742,.086,.072)
    a.rail(a.ink,(s*.782,1.382),(s*1.095,2.633),-.061,.161,.29,.021)
    a.rail(a.edge,(s*.904,1.817),(s*1.095,2.684),-.087,.071,.184)


def portal(a):
  finishes(a)
  # An inverted gate. The daylight between both hanging piers and the central
  # lintel remains visible even in a three-enemy formation.
  a.rail(a.ink,(-1.557,2.498),(1.557,2.498),-.116,.416,.719,.033)
  for s,bone in SIDES:
    a.bone = bone
    course = [(.801,1.129,.262,-.198,.11),(.781,1.386,.489,-.323,.178),
              (.851,1.218,1.638,-.145,.112),(.572,1.564,2.414,-.357,.159),
              (.415,1.826,2.753,-.471,.226),(.476,1.997,3.009,-.322,.13)]
    a.cast(a.ink,s,course,depth=.739,bevel=.033)
    a.cast(a.porcelain,s,course,.132,.536,-.033,.342,.022)
    a.cast(a.inset,s,course,.642,.935,-.061,.242,.021)
    a.cast(a.gold,s,course,.648,.731,-.093,.202,.009)
    for j in range(3):
      z = 2.441+j*.235
      a.rail(a.gold if j==2 else a.slate,(s*.241,z),(s*(1.711+j*.135),z+.05*j),
             -.746,.153,.383,.015)
    for j in range(4):
      z = .676+j*.201
      a.rail(a.edge,(s*1.081,z),(s*(1.601-.065*j),z+.161),-.244,.074,.275)
  a.bone = 'lock'
  a.relief(a.slate,[(-.291,1.251),(-.588,2.399),(-.472,3.159),(0,3.461),
                    (.472,3.159),(.588,2.399),(.291,1.251)],-.873,.962,.028,.922)
  a.relief(a.gem,[(-.174,1.419),(-.319,2.579),(0,2.937),(.319,2.579),(.174,1.419)],
           -.919,.132,.024)
  a.rail(a.gold,(-.398,1.783),(.398,1.783),-.971,.084,.256)
  a.rail(a.gold,(0,.841),(0,1.665),-.783,.083,.187)


def zenith(a):
  finishes(a)
  # Each fan consists of four folded vanes on a single axle. Light falls
  # through the aperture between vanes, and their ribs face the source.
  for s,bone in SIDES:
    a.bone = bone
    for k,(angle,radius,width) in enumerate([(1.06,1.86,.344),(.56,2.067,.422),
                                             (.155,1.944,.269),(-.34,1.501,.182)]):
      def ray(u,v,d):
        x = .237+cos(angle)*u-sin(angle)*v
        z = AXIS+sin(angle)*u+cos(angle)*v
        return (s*x,d,z)
      def vane(l,r,mat,depth,thickness):
        sections = []
        for u,spread,camber in [(.276,.37,.04),(.861,.984,.149),
                                (radius*.761,1,.168),(radius,.024,.013)]:
          def v(t,back=0):
            return ray(u,width*spread*t,depth+back-camber*(1-abs(t))+.18*(u-.42))
          mid = (l+r)/2
          sections.append([v(l),v(mid),v(r),v(r,thickness),v(mid,thickness),v(l,thickness)])
        a.loft(mat,sections,.009)
      vane(-1,1,a.porcelain if k<2 else a.slate,-.179,.279)
      vane(-.884,-.302,a.ink,-.203,.104)
      vane(-.112,.057,a.gold,-.219,.114)
      vane(.658,.756,a.edge,-.214,.083)
    # A mechanical iris at the base of the leaves. On the second phase
    # the two axles pivot apart, exposing the etched lower blades.
    plate = [(.091,.613),(.311,.331),(.784,.892),(.899,1.631),(.483,2.106),(.143,1.889)]
    a.relief(a.slate,mirror(plate,s),-.456,.687,.042,.876)
    a.rail(a.gold,(s*.344,.499),(s*.811,1.338),-.463,.069,.128)
    a.pin(a.gold,s*.582,-.521,1.765,.269,.453)
    a.pin(a.ink,s*.582,-.558,1.765,.204,.109)
    a.pin(a.edge,s*.582,-.586,1.765,.101,.086)
    for j in range(3):
      x = .271+.172*j
      a.rail(a.gold,(s*x,1.691),(s*(x+.177),.164+j*.213),.174,.052,.121)
  a.bone = 'lock'
  # The mobile gnomon travels in front of the fan. Its sun is held between
  # two enamelled jaws, with a long point over the shadow on the floor.
  spindle(a,a.ink,[(.034,-.604,.073),(.37,-.611,1.27),(.513,-.632,1.861),
                    (.254,-.593,2.691),(.048,-.573,3.379)])
  for s,_ in SIDES:
    keel = [(.041,.083,.135,-.627,.028),(.231,.477,1.207,-.921,.104),
            (.433,.546,1.868,-.901,.125),(.104,.38,2.524,-.763,.087),
            (.031,.13,3.513,-.658,.072)]
    a.cast(a.gold,s,keel,depth=.316,bevel=.012)
    a.cast(a.porcelain,s,keel,.305,.687,-.048,.132,.012)
    a.rail(a.edge,(s*.113,2.233),(s*.062,2.927),-.99,.057,.221)
    a.rail(a.inset,(s*.223,.802),(s*.129,1.571),-.976,.09,.116)
  a.pin(a.gold,0,-1.151,1.842,.416,.377)
  a.pin(a.ink,0,-1.196,1.842,.351,.133)
  a.pin(a.gem,0,-1.257,1.842,.277,.195)
  a.rail(a.gem,(0,.489),(0,1.582),-1.019,.062,.205)


def instrument(out, name, sculpt):
  rig = [('span',0,0,AXIS,None),('lock',0,0,AXIS,'span')]
  for s,bone in SIDES:
    # The phase transition is a parent of the attack joint. It is held
    # through telegraph, strike, stagger and recovery by GalleryActor.
    pivot = s*(.782 if name=='plumb' else .546)
    parent = 'span'
    if name!='pinion':
      parent = 'seam_'+bone
      rig.append((parent,pivot,0,AXIS,'span'))
    rig.append((bone,pivot,0,AXIS,parent))

  def move(charge=0, vent=0, hit=0, lost=0):
    frames = {
      'span':pose(lift=.124*charge-.479*lost, depth=.362*hit, yaw=.207-.14*charge+.334*lost,
                  pitch=-.136*hit, roll=.063*hit),
      'lock':pose(depth=.476*hit-.247*charge, lift=.156*charge-.235*hit-.143*vent,
                  roll=-.611*lost),
    }
    for s,bone in SIDES:
      if name=='zenith':
        frames[bone] = pose(x=s*(.165*vent+.815*lost),lift=.109*charge-.117*vent,
                            roll=s*(.304*charge-.195*vent-.249*hit-.914*lost),
                            yaw=s*(.614*charge-.149*vent))
      elif name=='portal':
        frames[bone] = pose(x=s*(.315*vent+.731*lost),lift=.284*charge-.196*vent,
                            roll=s*(.112*charge-.104*vent+.255*hit+.757*lost))
      elif name=='plumb':
        frames[bone] = pose(lift=.263*charge-.135*vent,x=s*(.204*vent+.734*lost),
                            roll=s*(.125*charge-.173*vent-.226*hit-.762*lost))
      else:
        frames[bone] = pose(lift=.163*charge, x=s*(.318*vent+.748*lost),
                            roll=s*(.338*charge-.286*vent-.528*hit-.879*lost))
    return frames

  ready,aligned,open_ = move(.52),move(1),move(0,1)
  return export_actor(out,'enemy_origin_'+name,rig,sculpt,{
    'Idle': [(1,move()),(40,move(.108,.052)),(79,move())],
    'Telegraph': [(1,ready),(19,move(.651)),(37,ready)],
    'Aligned': [(1,aligned),(11,move(.946)),(21,aligned)],
    'Strike': [(1,move()),(5,move(.06,.236,.769)),(13,ready)],
    'Heavy': [(1,aligned),(6,move(0,.412,1)),(13,move(0,.933,.156)),(21,open_)],
    'Opening': [(1,open_),(38,move(0,.819)),(75,open_)],
    'Hit': [(1,move()),(5,move(.156,.19,-.591)),(11,move())],
    'Defeat': [(1,move()),(8,move(.414)),(17,move(0,.468,0,.722)),(26,move(0,0,0,1))],
  })


def build_pinion(out_dir):
  return instrument(out_dir, 'pinion', pinion)


def build_plumb(out_dir):
  return instrument(out_dir, 'plumb', plumb)


def build_portal(out_dir):
  return instrument(out_dir, 'portal', portal)


def build_zenith(out_dir):
  return instrument(out_dir, 'zenith', zenith)
