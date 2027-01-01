"""Sector IX. An air reed, a hinged tuning fork and the heavy pressure bell."""
from math import cos, pi, sin

from common.materials import make_material
from stone_gallery.regulator import export_actor, mirror, pose

SIDES = ((-1, 'west'), (1, 'east'))
PIVOT = 1.81


def finishes(a):
  a.skin = make_material('Tarnished titanium', '#b6d6ce', .33, .46)
  a.sea = make_material('Oxidised ribs', '#336b6b', .42, .45)
  a.ink = make_material('Anvil', '#102433', .33, .74)
  a.copper = make_material('Burnished copper', '#c78356', .28, .69)
  a.nickel = make_material('Reed steel', '#becbd1', .26, .74)


def blade(a, mat, x, y, low, high, width, depth, bevel=.008):
  """A machined key with two sloping faces along its length."""
  a.relief(mat, [(x-width*.5,low+width*.55),(x-width*.5,high),
                 (x+width*.5,high-width*.55),(x+width*.5,low)],y,depth,bevel)


def reed(a):
  finishes(a)
  # One tapered reed runs the length of the shuttle. Air enters at the low
  # end, passing over brass stops in order of increasing length.
  a.rail(a.ink,(-1.77,1.354),(1.664,2.107),-.122,.292,.51,.031)
  a.rail(a.copper,(-1.86,1.42),(1.626,2.174),-.162,.047,.26)
  a.rail(a.edge,(-1.65,1.288),(1.471,1.969),-.147,.058,.13)
  for side,bone in SIDES:
    a.bone = bone
    sail = [(.19,1.62,.99,-.13,.05),(.28,1.76,1.27,-.216,.171),
            (.425,1.998,1.46,-.058,.072)]
    # Stagger the vanes vertically; the two halves clip shut on strike.
    profile = [(l,r,z+.36*(side+1)+.09*i*side,y,c) for i,(l,r,z,y,c) in enumerate(sail)]
    a.cast(a.sea,side,profile,depth=.243,bevel=.014)
    a.cast(a.nickel,side,profile,.8,.86,-.031,.092)
    for j in range(3):
      x = side*(.58+.318*j)
      z = 1.788+.223*x
      h = (.76-.191*j) * (1.21 if side==1 else .838)
      a.rail(a.ink,(x,z),(x+.153,z+h),-.092,.273,.22,.024)
      a.rail(a.skin,(x,z+.038),(x+.141,z+h+.047),-.143,.191,.108,.013)
      a.rail(a.edge,(x+.143,z+h-.063),(x+.149,z+h+.019),-.173,.12,.065)
  a.bone = 'lock'
  a.relief(a.ink,[(-.38,2.33),(.186,2.442),(.46,1.758),(.178,.869),
                  (-.263,.694),(-.483,1.658)],-.387,.854,.045,.929)
  blade(a,a.skin,-.146,-.485,.986,2.455,.428,.238)
  blade(a,a.gem,.146,-.468,1.35,2.294,.149,.234)
  blade(a,a.copper,.305,-.452,1.182,2.11,.071,.13)


def resonator(a):
  finishes(a)
  a.bone = 'tuning_fork'
  # U-shaped damper. The stem and both tines rotate as a unit on release,
  # while the striker and charge animations keep their own local axes.
  arc = []
  for i in range(17):
    t = pi + pi*i/16
    arc.append([(.844*cos(t),-.06,1.749+.911*sin(t)),
                (.548*cos(t),-.06,1.749+.547*sin(t)),
                (.548*cos(t),.44,1.749+.547*sin(t)),
                (.844*cos(t),.44,1.749+.911*sin(t))])
  a.loft(a.ink,arc,.034)
  blade(a,a.sea,0,-.144,.128,1.37,.454,.579,.031)
  blade(a,a.port,0,-.179,.251,1.15,.122,.13)
  for s,bone in SIDES:
    a.bone = bone
    # Split contramass and the engraved lines of the resonant cavity.
    tooth = [(.16,.553,.85,-.164,.079),(.372,.849,1.17,-.327,.108),
             (.432,1.034,1.72,-.377,.162),(.46,.944,2.883,-.286,.118),
             (.552,.895,3.354,-.145,.069)]
    a.cast(a.skin,s,tooth,depth=.615,bevel=.031)
    a.cast(a.copper,s,tooth,.13,.2,-.044,.068,.006)
    a.cast(a.port,s,tooth,.658,.782,-.038,.072,.007)
    a.cast(a.ink,s,tooth,.794,.854,-.035,.053,.005)
    a.rail(a.edge,(s*.372,2.033),(s*.376,3.084),-.203,.063,.23)
    a.rail(a.ink,(s*1.017,1.788),(s*1.113,2.365),-.019,.236,.295,.027)
    for j in range(3):
      z = 1.839+j*.158
      a.rail(a.nickel,(s*.99,z),(s*(1.197+.03*j),z+.056),-.051,.054,.158)
    a.pin(a.copper,s*.53,-.541,1.499,.142,.227)
    a.pin(a.ink,s*.53,-.568,1.499,.065,.077)
  a.bone = 'lock'
  blade(a,a.ink,0,-.465,1.02,2.853,.402,.52,.023)
  blade(a,a.gem,0,-.506,1.154,2.754,.219,.177)
  a.rail(a.copper,(-.228,1.38),(.234,1.17),-.552,.076,.112)
  a.rail(a.nickel,(-.195,1.538),(.174,1.376),-.552,.028,.11)


def crest(a):
  finishes(a)
  # A squat bell. A heavy centre carries the striker; cross-sections of the
  # wave guides flare wider as they descend. Dampers separate during venting.
  a.relief(a.ink,[(-.563,.683),(-1.179,1.194),(-1.298,1.963),(-.76,2.61),
                  (.76,2.61),(1.298,1.963),(1.179,1.194),(.563,.683)],-.24,1.26,.065,.89)
  for s,bone in SIDES:
    a.bone = 'span'
    for j in range(4):
      x = s*(.206+j*.224)
      blade(a,a.copper if j==0 else a.sea,x,-.087,2.29,3.152-.118*j,.163,.573)
      blade(a,a.nickel,x,-.113,2.653,3.074-.118*j,.073,.087)
    a.bone = bone
    shell = [(.35,1.912,.884,-.251,.126),(.477,2.011,1.072,-.321,.18),
             (.481,1.674,1.889,-.513,.306),(.415,1.451,2.551,-.377,.204),
             (.261,.994,2.904,-.154,.097)]
    a.cast(a.sea,s,shell,depth=.69,bevel=.051)
    a.cast(a.skin,s,shell,.05,.351,-.061,.161,.019)
    a.cast(a.ink,s,shell,.359,.432,-.043,.087,.011)
    a.cast(a.edge,s,shell,.447,.493,-.052,.106,.007)
    a.cast(a.nickel,s,shell,.888,.925,-.042,.146,.009)
    # An array of staggered baffles opens as the two wings unwind.
    for j in range(4):
      x = 1.87-j*.115
      z = 1.151+j*.334
      lip = [(x-.838,z-.142),(x-.568,z+.034),(x+.13,z+.219),
             (x-.027,z-.026),(x-.685,z-.251)]
      a.relief(a.ink,mirror(lip,s),-.686,.579,.021)
      a.rail(a.copper,(s*(x-.611),z-.174),(s*(x+.046),z+.065),-.712,.062,.125)
    a.pin(a.ink,s*.751,-.902,1.75,.193,.563)
    a.pin(a.nickel,s*.751,-.936,1.75,.132,.069)
    a.pin(a.sea,s*.751,-.949,1.75,.072,.056)
  a.bone = 'lock'
  block = [(-.386,.475),(-.62,1.158),(-.487,2.364),(-.353,2.743),
           (.353,2.743),(.487,2.364),(.62,1.158),(.386,.475)]
  a.relief(a.ink,block,-.882,.972,.055,.877)
  # The pressure gauge is made of unequal slats, not another circular ring.
  for i in range(-2,3):
    x = i*.174
    h = [1.441,.865,.453][abs(i)]
    blade(a,a.gem if i==0 else a.edge,x,-1.041,1.807-h/2,1.807+h/2,.104,.34)
  for s,_ in SIDES:
    a.rail(a.copper,(s*.052,.684),(s*.466,.969),-.911,.142,.273,.015)
    a.rail(a.skin,(s*.053,.524),(s*.493,.798),-.871,.087,.329,.014)


def instrument(out, name, sculpt):
  root = 'tuning_fork' if name == 'resonator' else 'span'
  rig = [('span',0,0,PIVOT,None)]
  if root != 'span':
    rig.append((root,0,0,PIVOT,'span'))
  rig.append(('lock',0,0,PIVOT,root))
  rig.extend((bone,s*.45,0,PIVOT,root) for s,bone in SIDES)

  def move(load=0, vent=0, hit=0, lost=0):
    frames = {
      'span':pose(lift=.079*load-.425*lost, depth=.423*hit, yaw=.194-.132*load+.294*lost,
                  pitch=-.151*hit, roll=.099*hit),
      'lock':pose(depth=.367*hit-.161*load, lift=.18*load-.258*hit-.178*vent,
                  roll=-.765*lost),
    }
    for s,bone in SIDES:
      if name == 'resonator':
        frames[bone] = pose(x=s*(.096*vent+.716*lost),
                            roll=s*(.191*load-.436*vent-.447*hit-.716*lost))
      elif name == 'crest':
        frames[bone] = pose(lift=.185*load-.313*vent, x=s*(.404*vent+.727*lost),
                            roll=s*(.255*load-.332*vent-.334*hit-.61*lost),
                            yaw=s*(.268*load-.396*vent))
      else:
        frames[bone] = pose(lift=.31*load-.21*vent, x=s*(.44*vent+.85*lost),
                            roll=s*(.35*load-.29*vent-.284*hit-.847*lost))
    return frames

  ready,aligned,open_ = move(.57),move(1),move(0,1)
  return export_actor(out,'enemy_wave_'+name,rig,sculpt,{
    'Idle': [(1,move()),(39,move(.112,.063)),(77,move())],
    'Telegraph': [(1,ready),(16,move(.686)),(31,ready)],
    'Aligned': [(1,aligned),(11,move(.914)),(21,aligned)],
    'Strike': [(1,move()),(5,move(.092,.28,.69)),(12,ready)],
    'Heavy': [(1,aligned),(5,move(.05,.366,1)),(12,move(0,.742,.109)),(19,open_)],
    'Opening': [(1,open_),(34,move(0,.86)),(67,open_)],
    'Hit': [(1,move()),(4,move(.203,.233,-.584)),(10,move())],
    'Defeat': [(1,move()),(8,move(.524)),(15,move(.113,.417,0,.702)),(26,move(0,0,0,1))],
  })


def build_reed(out_dir):
  return instrument(out_dir, 'reed', reed)


def build_resonator(out_dir):
  return instrument(out_dir, 'resonator', resonator)


def build_crest(out_dir):
  return instrument(out_dir, 'crest', crest)
