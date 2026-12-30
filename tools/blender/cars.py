import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from carkit import *; import carkit as K
def W(**o): d=dict(fx=1.05,fr=.38,rx=-1.,rr=.46,z=.95,knob=False); d.update(o); return d
def wells(w,air=.055,inner=.70): # room for the wheels, also when they steer and the car bobs
    L=[]
    for x,r in ((w['fx'],w['fr']),(w['rx'],w['rr'])):
        for s in (1,-1): L.append(_cyl_(x,r,r+air,s,inner))
    return L
def _cyl_(x,y,r,s,inner): return K._cyl(r,r,1.,T((x,y,s*(inner+.5)),(HP,0,0)),36)
def fender(x,r,z=.93,w=.40,t=.07,a0=.25,a1=2.9,role=None): # a mudguard over a wheel, as a shape to melt in or on its own
    n=18; return K._plate([(x+(r+.055+t)*math.cos(a0+(a1-a0)*i/n),r+(r+.055+t)*math.sin(a0+(a1-a0)*i/n)) for i in range(n+1)]+[(x+(r+.055)*math.cos(a1-(a1-a0)*i/n),r+(r+.055)*math.sin(a1-(a1-a0)*i/n)) for i in range(n+1)],w,.02,T((0,0,z)),1)
def well(y): return K._cyl(.5,.5,1.2,T((.02,y+.38,0),(0,0,0),(1.33,1,1.14)),40)   # the open cockpit
def pods(w,x0,x1,y,h,z,d,role='dark'):
    for s in (1,-1): soft(role,[K._box(x1-x0,h,d,.09,T(((x0+x1)/2,y,z*s)))],[_cyl_(w['fx'],w['fr'],w['fr']+.07,s,.4),_cyl_(w['rx'],w['rr'],w['rr']+.07,s,.4)],fine=.024,smooth=3,tris=700)
def nuts(P,r=.022,col='#dfe4ea',look='z'):
    for p in P: cyl(col,r,r*.8,.02,p,(HP if p[2]>0 else -HP,0,0),'chrome',8,0)
def floor_(w,y=.36,L=2.6): box('#23272e',L,.1,1.3,.04,(0,y,0),stuff='rubber')
def bumper(x,y,z,s=1,col='dark',r=.06,back=.3): # and the two arms that hold it
    tube(col,[(x-.12*s,y,-z),(x-.02*s,y,-z*.72),(x+.04*s,y,0),(x-.02*s,y,z*.72),(x-.12*s,y,z)],r,'plastic',8,4)
    for k in (1,-1): rod('#5b636f',(x-.02*s,y,z*.5*k),(x-back*s,y+.03,z*.42*k),.03,'metal',6)
def grille(x,y,h=.16,z=.24,n=5):
    ball('#14171c',(.05,h*.6,z),(x-.02,y,0),(0,0,0),'rubber',20,8); ring('#dfe4ea',1,.06,(x,y,0),(0,HP,0),(h*0+z,h*.6,.35),'chrome',26,6)
    for i in range(n): q=(i/(n-1)*2-1)*z*.78; k=h*.52*math.sqrt(1-(q/z)**2); X=x+.03*math.sqrt(1-(q/z)**2); rod('#c9ced6',(X,y-k,q),(X,y+k,q),.013,'chrome',5)
def doors(b,y0,y1,x0,x1,z=2):
    for s in (1,-1): seam(b,[(x0,y1,z*s),(x0+.02,y0+.04,z*s),(x0+.08,y0,z*s),(x1-.10,y0,z*s),(x1-.03,y0+.05,z*s),(x1,y1,z*s)],(0,0,-s),.009)
def surf():
    w=W(); floor_(w)
    b=soft('main',[K._box(2.7,.46,1.30,.2,T((-.05,.68,0))),K._ball(T((1.18,.66,0),(0,0,-.05),(.78,.28,.66))),K._box(1.0,.30,1.02,.14,T((-1.02,.92,0),(0,0,-.10)))]+[fender(1.05,.38,s*.88,.42) for s in (1,-1)]+[fender(-1.,.46,s*.88,.42,.08) for s in (1,-1)],[*wells(w),well(.96)],tris=4200)
    pods(w,-.62,.70,.60,.42,.82,.36); seam(b,[(1.95,1.4,-.02),(1.2,1.4,-.02),(.68,1.4,-.02)],(0,-1,0),.05,'trim','paint',lift=-.03); 
    for s in (1,-1): seam(b,[(1.9,1.4,.2*s),(1.3,1.4,.23*s),(.66,1.4,.30*s)],(0,-1,0),.018,'trim','paint',lift=-.006)
    bumper(1.86,.42,.70); grille(1.93,.66,.18,.25); lamp(1.70,.80,.44,.12,shell='main'); tail(-1.52,.88,.42); cockpit(.96); mirrors(b,.84,1.24,.63)
    # the board on its two struts
    for s in (1,-1): tube('#c9ced6',[(-1.28,.98,.36*s),(-1.36,1.3,.36*s),(-1.47,1.58,.36*s)],.038,'metal',10,5)
    brd=paint(K._ball(T((-1.5,1.64,0),(0,0,.12),(.34,.055,1.18)),36,14),'trim','paint'); 
    for x,c in ((-1.5,'main'),(-1.62,'dark'),(-1.38,'dark')): seam(brd,[(x,2,-1.1),(x,2,0),(x,2,1.1)],(0,-1,0),.022 if c=='main' else .012,c,'paint',10,lift=-.006)
    plate('dark',[(-.02,0),(.20,0),(.02,.20),(-.10,.22)],.03,.008,(-1.62,1.60,.8),(math.pi,0,.12)); plate('dark',[(-.02,0),(.20,0),(.02,.20),(-.10,.22)],.03,.008,(-1.62,1.60,-.8),(math.pi,0,.12))
    pipe(-1.62,.66,.32); pipe(-1.62,.66,-.32); return dict(w=w,ex=[[-1.85,.66,.32],[-1.85,.66,-.32]],decal=[.04,.60,1.006,1.16,.29],cy=.96)
def leaf(role,L,pos,rot,rib,w=.40): # a gum leaf: a thin curved plate with its rib
    plate(role,[(-L,0),(-L*.55,L*w*.62),(0,L*w),(L*.6,L*w*.55),(L*1.02,0),(L*.6,-L*w*.55),(0,-L*w),(-L*.55,-L*w*.62)],.035,.014,pos,rot,sub=5); M=T(pos,rot); tube(rib,[M @ Vector((-L*1.15,0,.018)),M @ Vector((0,0,.03)),M @ Vector((L*.92,0,.018))],.016,'plastic',6,3)
def flower(p,rot,s=1.):
    M=T(p,rot)
    for i in range(5): a=i/5*2*math.pi; paint(K._ball(M @ T((math.cos(a)*.13*s,.03*s,math.sin(a)*.13*s),(0,-a,.32),(.15*s,.026*s,.105*s)),16,10),'#ff5f8f' if i%2 else '#ff7aa2','plastic')
    paint(K._ball(M @ T((0,.04*s,0),(0,0,0),(.05*s,.03*s,.05*s)),12,8),'#d81b60','plastic'); rod('#f2c230',M @ Vector((0,.04*s,0)),M @ Vector((.10*s,.20*s,0)),.014*s,'plastic',6)
    for q in ((.10,.20,0),(.085,.18,.02),(.085,.18,-.02),(.07,.165,0)): ball('#f7d64a',.017*s,M @ (Vector(q)*s),stuff='plastic',u=8,v=6)
def buggy():
    w=W(fx=1.1,fr=.44,rx=-1.05,rr=.5,z=1.02,knob=True); floor_(w,.48)
    b=soft('main',[K._box(2.6,.46,1.22,.16,T((-.08,.84,0))),K._box(.95,.40,1.05,.16,T((1.28,.82,0),(0,0,-.10))),K._box(.85,.36,.98,.13,T((-1.08,1.08,0)))],[*wells(w,.09,.64),well(1.08)],tris=3600)
    for s in (1,-1):
        for x,r in ((1.1,.44),(-1.05,.5)): paint(fender(x,r+.03,1.0*s,.42,.055,.5,2.65),'dark','plastic')
        soft('dark',[K._box(1.02,.40,.26,.08,T((.02,.80,.80*s)))],fine=.024,smooth=2,tris=500,stuff='wood')
        for i in range(3): rod('#5a3a22',(-.44,.70+i*.10,.934*s),(.48,.70+i*.10,.934*s),.010,'wood',5)
        # the hoop stands behind the driver, clear of any head
        tube('#3a2a1c',[(-1.02,1.10,.52*s),(-1.05,1.7,.52*s),(-1.06,2.12,.46*s),(-1.06,2.26,.32*s),(-1.06,2.29,0)],.05,'metal',10,5)
        rod('#3a2a1c',(-1.05,1.72,.52*s),(-1.42,1.20,.42*s),.038,'metal',8); ball('#c9ced6',.055,(-1.02,1.16,.52*s),stuff='metal',u=10,v=8)
    rod('#3a2a1c',(-1.05,1.86,.52),(-1.05,1.86,-.52),.036,'metal')
    # two lamps low at the hoop's sides, in chrome. (On top of the hoop they stood right before the back of the driver's head and looked like a second pair of eyes from behind.)
    for s in (1,-1): rod('#3a2a1c',(-1.05,1.66,.52*s),(-1.05,1.66,.64*s),.030,'metal',6); ball('#c9ced6',(.115,.105,.105),(-1.00,1.66,.70*s),stuff='metal',u=14,v=10); ball('#fff1a8',(.05,.088,.088),(-.915,1.66,.70*s),stuff='light',u=14,v=8) # few faces: seen small, and check-v23900 counts them
    lamp(1.70,.98,.38,.115,'#fff1a8',shell='dark'); tube('#c9ced6',[(1.62,.60,-.5),(1.86,.60,-.42),(1.88,.60,0),(1.86,.60,.42),(1.62,.60,.5)],.05,'metal',10,4); tube('#c9ced6',[(1.86,.60,-.32),(1.90,.86,-.26),(1.90,.90,0),(1.90,.86,.26),(1.86,.60,.32)],.036,'metal',8,4)
    grille(1.77,.80,.16,.2,4); tail(-1.53,1.10,.36); cockpit(1.08); mirrors(b,.84,1.30,.63)
    rod('#3a2a1c',(-1.34,1.24,0),(-1.46,1.50,0),.04,'metal'); leaf('trim',.58,(-1.52,1.62,0),(HP,HP,.35),'#3f7d3a',.42)
    pipe(-1.60,.82,.38); return dict(w=w,ex=[[-1.83,.82,.38]],decal=[.02,.80,.95,1.0,.27],cy=1.08)
def outrigger():
    w=W(z=.92); floor_(w)
    b=soft('main',[K._ball(T((.05,.74,0),(0,0,0),(1.72,.40,.64)),36,22),K._ball(T((1.50,.84,0),(0,0,.42),(.42,.15,.22))),K._ball(T((-1.45,.92,0),(0,0,-.5),(.45,.16,.24))),K._box(.8,.3,.8,.12,T((-1.05,.92,0)))],[*wells(w),well(.96)],tris=3600)
    for s in (1,-1):
        seam(b,[(1.62,.66,2*s),(1.0,.62,2*s),(0,.60,2*s),(-1.0,.62,2*s),(-1.55,.66,2*s)],(0,0,-s),.045,'trim','paint',6,lift=-.02); 
        for x,r in ((1.05,.38),(-1.,.46)): paint(fender(x,r,.93*s,.38,.05,.35,2.8),'dark','paint')
        # the float, two bent arms and their lashings
        paint(K._tube([(-1.12,1.09,1.42*s),(-.9,1.02,1.42*s),(0,.98,1.42*s),(.95,1.02,1.42*s),(1.30,1.16,1.42*s)],lambda t:.035+.115*math.sin(math.pi*min(1,max(0,t)))**.5,14,5),'#c48a4c','wood')
        for x in (.62,-.52):
            tube('#8a5a3a',[(x,.98,.42*s),(x,1.20,.85*s),(x,1.18,1.2*s),(x,1.06,1.42*s)],.04,'wood',8,5)
            for d in (-.045,0,.045): ring('#f1e3c8',.128,.016,(x+d,1.0,1.42*s),(0,HP,0),stuff='cloth',u=16,v=5)
    flower((1.10,1.075,0),(0,0,-.32),1.25); lamp(1.50,.72,.36,.10,shell='main'); cockpit(.96); mirrors(b,.84,1.22,.63); tail(-1.60,.84,.26)
    for s in (1,-1): tube('#c9ced6',[(-1.28,1.0,.3*s),(-1.36,1.25,.3*s),(-1.47,1.46,.3*s)],.034,'metal',8,4)
    v=paint(K._ball(T((-1.5,1.49,0),(0,0,.12),(.30,.045,.85)),32,12),'trim','paint'); 
    for z in (-.5,-.25,0,.25,.5): seam(v,[(-1.74,2,z),(-1.5,2,z*1.05),(-1.28,2,z)],(0,-1,0),.012,'#fff3d6','paint',4,lift=-.004)
    pipe(-1.72,.66,.28); pipe(-1.72,.66,-.28); return dict(w=w,ex=[[-1.98,.66,.28],[-1.98,.66,-.28]],decal=[.05,.985,1.575,1.1,.22],free=True,cy=.96)
def coastal():
    w=W(); floor_(w)
    b=soft('main',[K._box(2.7,.38,1.26,.17,T((-.06,.62,0))),K._ball(T((1.22,.60,0),(0,0,-.04),(.86,.26,.66))),K._box(.95,.26,1.05,.12,T((-1.05,.82,0),(0,0,.06)))]+[K._ball(T((1.05,.70,.87*s),(0,0,0),(.66,.22,.24))) for s in (1,-1)]+[K._ball(T((-1.0,.80,.87*s),(0,0,0),(.74,.26,.25))) for s in (1,-1)],[*wells(w,.05,.70),well(.9)],tris=4600)
    pods(w,-.60,.70,.54,.32,.84,.28,'dark')
    for s in (1,-1): seam(b,[(1.6,.60,2*s),(.8,.70,2*s),(0,.71,2*s),(-.6,.74,2*s)],(0,0,-s),.013,'#dfe4ea','chrome',5)
    seam(b,[(2.0,1.4,0),(1.3,1.4,0),(.68,1.4,0)],(0,-1,0),.016,'#dfe4ea','chrome')
    lamp(1.78,.72,.44,.125,shell='main'); grille(2.045,.575,.17,.25,6); tube('#dfe4ea',[(1.72,.40,-.80),(1.92,.40,-.55),(2.02,.40,0),(1.92,.40,.55),(1.72,.40,.80)],.045,'chrome',8,4)
    for k in (1,-1): rod('#5b636f',(1.95,.40,.4*k),(1.6,.44,.36*k),.03)
    # a low glass and the crest: two rows of feathers for fins
    for s in (1,-1):
        for i in range(3): plate('trim',[(0,0),(.20,.02),(.10,.34),(-.30,.62),(-.06,.28)],.05,.02,(-1.22-.13*i,.93-.02*i,.42*s),(0,0,.18+.30*i),(1.15-.15*i,)*2+(1,),sub=5)
    cockpit(.90); tail(-1.44,.74,.46); mirrors(b,.84,1.15,.63)
    pipe(-1.65,.56,.3); pipe(-1.65,.56,-.3); return dict(w=w,ex=[[-1.88,.56,.3],[-1.88,.56,-.3]],decal=[.05,.54,.986,1.12,.24],cy=.9)
def bubble():
    w=W(fr=.40,rr=.44); floor_(w)
    b=soft('main',[K._box(2.4,.42,1.28,.2,T((0,.70,0))),K._ball(T((.98,.82,0),(0,0,0),(.76,.40,.68))),K._ball(T((-1.02,.88,0),(0,0,0),(.66,.44,.68)))],[*wells(w),well(.98)],tris=4000)
    for x,r in ((1.05,.40),(-1.,.44)):
        for s in (1,-1): soft('dark',[K._ball(T((x,.70,.93*s),(0,0,0),(.60,.46,.25)))],[K._cyl(r+.055,r+.055,.8,T((x,r,.93*s),(HP,0,0)),30),K._box(2,.8,1,0,T((x,-.04,.93*s)))],fine=.024,smooth=4,tris=650)
    lamp(1.62,.98,.32,.165,'#fffbe0',shell='main')
    for k in (1,-1): ball('#2b2b2b',(.022,.062,.062),(1.705,.98,.32*k),stuff='light',u=14,v=8)
    seam(b,[(1.72,.70,-.26),(1.72,.63,-.13),(1.72,.61,0),(1.72,.63,.13),(1.72,.70,.26)],(-1,0,0),.018,'#4d6e4b') or 0
    bumper(1.86,.46,.62,r=.05); cockpit(.98); mirrors(b,.84,1.26,.63); tail(-1.62,.84,.30)
    for i in range(3): leaf('#9cbf8c' if i!=1 else '#86b076',.40,(-1.48-.05*abs(i-1),1.50+.05*(i==1),(i-1)*.25),(HP,(i-1)*.18,.30),'#6a8f5c',.34)
    tube('#6a5236',[(-1.26,1.20,0),(-1.32,1.36,0),(-1.28,1.48,0)],.03,'wood',8,4)
    for i in range(3): p=(-1.46-.05*i,1.34,(i-1)*.14); ball('#7a5a3a',.07,p,stuff='wood',u=12,v=8); cyl('#5d4329',.05,.03,.05,(p[0],p[1]+.07,p[2]),stuff='wood',seg=10,bev=0); rod('#6a5236',(p[0],p[1]+.07,p[2]),(-1.30,1.44,0),.012,'wood',5)
    doors(b,.62,.95,-.40,.52); pipe(-1.62,.62,.35); return dict(w=w,ex=[[-1.85,.62,.35]],decal=[.05,.70,.655,1.0,.25],cy=.98)
def paddle():
    w=W(fr=.34,rr=.38,rx=-.95); floor_(w,.34)
    b=soft('main',[K._box(2.7,.46,1.26,.16,T((-.08,.66,0))),K._ball(T((1.28,.66,0),(0,0,0),(.82,.25,.60))),K._ball(T((1.75,.80,0),(0,0,.7),(.32,.12,.14)))],[*wells(w),well(.98)],tris=3400)
    d=soft('dark',[K._box(2.7,.07,1.40,.03,T((-.10,.94,0))),K._ball(T((1.22,.94,0),(0,0,0),(.55,.035,.68)))],[K._cyl(.52,.52,1,T((.02,.94,0),(0,0,0),(1.32,1,1.12)),40)],fine=.022,smooth=2,tris=1100,stuff='wood')
    for i in range(13):
        z=-.60+i*.10
        if abs(z)>.52 or True:
            for x0,x1 in ((-1.42,-.96),(.78,1.45-.4*abs(z))): rod('#4a321f',(x0,.977,z),(x1,.977,z),.006,'wood',4)
    for s in (1,-1):
        for i in range(6): x=-1.3+i*.5; cyl('#ffffff',.022,.022,.26,(x,1.09,.66*s),stuff='paint',seg=8,bev=0); ball('#ffffff',.034,(x,1.1,.66*s),stuff='paint',u=8,v=6)
        tube('#ffffff',[(-1.36,1.23,.66*s),(0,1.23,.66*s),(1.2,1.23,.66*s),(1.42,1.20,.50*s)],.028,'paint',8,3)
        paint(fender(1.05,.34,.93*s,.38,.05,.35,2.8),'dark','paint'); paint(fender(-.95,.38,.93*s,.38,.05,.45,2.7),'dark','paint')
        ring('trim',.115,.034,(.42,1.10,.71*s),stuff='plastic',u=20,v=8)
        ring('dark',.58,.045,(-1.78,.68,.60*s),(0,0,.25),(1,1,1),'wood',26,8,2.35); ball('#dfe4ea',(.07,.07,.03),(-1.78,.68,.64*s),stuff='chrome',u=12,v=8); rod('dark',(-1.78,.68,.62*s),(-1.32,.72,.60*s),.045,'wood')
    cyl('#b8372a',.19,.165,.86,(-1.26,1.40,0),stuff='paint',seg=26); cyl('trim',.183,.178,.11,(-1.26,1.60,0),stuff='paint',seg=26,bev=.006); ring('#22262d',.165,.032,(-1.26,1.84,0),(HP,0,0),stuff='metal',u=26,v=8); cyl('#0d0f12',.15,.15,.02,(-1.26,1.83,0),stuff='rubber',seg=20,bev=0); ring('#22262d',.20,.025,(-1.26,.98,0),(HP,0,0),stuff='metal',u=26,v=7)
    lamp(1.80,.80,.32,.12,shell='main'); cockpit(.98); mirrors(b,.84,1.26,.63)
    seam(b,[(1.9,.56,2),(1.0,.54,2),(0,.53,2),(-1.3,.55,2)],(0,0,-1),.018,'trim','paint'); seam(b,[(1.9,.56,-2),(1.0,.54,-2),(0,.53,-2),(-1.3,.55,-2)],(0,0,1),.018,'trim','paint')
    return dict(w=w,ex=[],chimney=[-1.26,1.98,0],decal=[.08,.70,.652,1.2,.27],cy=.98,paddle=[-1.78,.68,.55])
def wing():
    w=W(); floor_(w)
    b=soft('main',[K._box(2.7,.38,1.24,.17,T((-.06,.62,0))),K._ball(T((1.15,.66,0),(0,0,-.05),(.80,.28,.60))),K._box(.95,.28,1.02,.13,T((-1.05,.84,0)))]+[fender(1.05,.38,.9*s,.40,.06) for s in (1,-1)]+[fender(-1.,.46,.9*s,.40,.06) for s in (1,-1)],[*wells(w),well(.9)],tris=4400)
    # the beak: two halves with a line between
    paint(K._tube([(1.62,.70,0),(1.85,.69,0),(2.10,.65,0),(2.38,.58,0)],lambda t:.30*(1-t)**.75+.012,20,5,flat=.55),'#33373e','paint'); paint(K._tube([(1.60,.55,0),(1.85,.545,0),(2.08,.545,0),(2.26,.55,0)],lambda t:.26*(1-t)**.75+.012,18,5,flat=.42),'#23262b','paint')
    for s in (1,-1): # the wing on each side: three layers of feathers, blue at the tips
        for j,(n,x0,L,y,c) in enumerate(((5,-.30,.62,.88,'dark'),(5,-.05,.5,.905,'main'),(4,.18,.4,.93,'dark'))):
            for i in range(n): z=(.60+.115*i); plate('trim' if j==0 else c,[(0,-.07),(-L*.6,-.075),(-L,0),(-L*.6,.075),(0,.07)],.028,.010,(x0+.05*i*(-1),y-.006*i,z*s),(HP,0,0),sub=4)
        soft('main',[K._ball(T((.30,.93,.82*s),(0,-.10*s,0),(.32,.06,.28)))],fine=.024,smooth=2,tris=300)
    lamp(1.44,.86,.44,.115,shell='main'); cockpit(.90); mirrors(b,.84,1.16,.63); tail(-1.50,.82,.40)
    for s in (1,-1): tube('#c9ced6',[(-1.26,.95,.32*s),(-1.36,1.2,.32*s),(-1.48,1.42,.32*s)],.036,'metal',8,4)
    paint(K._ball(T((-1.52,1.46,0),(0,0,.12),(.32,.05,1.12)),36,12),'main','paint')
    for s in (1,-1): paint(K._ball(T((-1.52,1.462,.90*s),(0,0,.12),(.255,.054,.225)),20,12),'trim','paint')
    pipe(-1.65,.56,.3); pipe(-1.65,.56,-.3); return dict(w=w,ex=[[-1.88,.56,.3],[-1.88,.56,-.3]],decal=[.06,.60,.632,1.1,.24],cy=.9)
def ute():
    w=W(fx=1.12,fr=.46,rx=-1.05,rr=.5,z=1.02,knob=True); floor_(w,.50,2.8)
    b=soft('main',[K._box(3.0,.50,1.34,.10,T((0,.86,0))),K._box(1.0,.32,1.28,.10,T((1.06,1.14,0),(0,0,-.04)))]+[fender(1.12,.46,.96*s,.42,.07,.35,2.8) for s in (1,-1)]+[fender(-1.05,.5,.96*s,.42,.07,.35,2.8) for s in (1,-1)],[*wells(w,.075,.68),well(1.12),K._box(.62,.5,1.16,.05,T((-1.28,1.30,0)))],fine=.024,smooth=5,tris=5000)
    for s in (1,-1): box('dark',.70,.22,.07,.025,(-1.29,1.20,.63*s)); rod('#c9ced6',(-1.6,1.34,.63*s),(-.98,1.34,.63*s),.022,'chrome')
    box('dark',.07,.22,1.30,.025,(-1.62,1.20,0)); [box('main',.03,.14,.03,.008,(-1.665,1.20,z)) for z in (-.4,-.2,0,.2,.4)]
    ring('#23262c',.20,.09,(-1.29,1.22,0),(HP,0,0),stuff='rubber',u=28,v=10); cyl('#c9ced6',.14,.14,.08,(-1.29,1.22,0),stuff='chrome',seg=20); cyl('dark',.05,.04,.12,(-1.29,1.22,0),stuff='paint',seg=12)
    C_='#d3d8df'
    for s in (1,-1): tube(C_,[(1.52,.52,.46*s),(1.76,.54,.46*s),(1.80,.9,.46*s),(1.76,1.28,.44*s)],.05,'chrome',10,4); ball('#23262c',(.08,.11,.11),(1.77,1.42,.26*s),stuff='plastic',u=16,v=10); ball('#ffe066',(.05,.095,.095),(1.82,1.42,.26*s),stuff='light',u=16,v=10)
    for y,z in ((.60,.72),(.90,.58),(1.28,.44)): tube(C_,[(1.74 if y<.7 else 1.79,y,-z),(1.80,y,0),(1.74 if y<.7 else 1.79,y,z)],.042,'chrome',8,3)
    tube('#2b2f36',[(.70,1.0,.70),(.70,1.18,.74),(.62,1.5,.74),(.60,1.86,.74),(.70,1.96,.74)],.058,'plastic',10,5); cyl('#2b2f36',.085,.075,.16,(.74,1.97,.74),(0,0,HP),'plastic',14)
    lamp(1.56,1.02,.46,.115,shell='main'); grille(1.55,.86,.18,.24,6); cockpit(1.12); tail(-1.53,.90,.52,(.04,.09,.07)); mirrors(b,.84,1.48,.63)
    doors(b,.70,1.02,-.42,.50); pipe(-1.70,.64,.42); return dict(w=w,ex=[[-1.93,.64,.42]],decal=[.05,.86,.685,1.05,.27],cy=1.12)
def hopper():
    w=W(fx=1.02,rx=-.98,rr=.44); floor_(w,.44,2.3)
    b=soft('main',[K._box(2.3,.46,1.36,.2,T((0,.78,0))),K._ball(T((1.02,.80,0),(0,0,-.03),(.74,.34,.58))),K._ball(T((-1.0,.94,0),(0,0,0),(.56,.32,.54)))],[*wells(w,.10,.66),well(.98)],tris=3800)
    for x,r in ((1.02,.38),(-.98,.44)):
        for s in (1,-1):
            top=.90 if x>0 else .98; tube('#d3d8df',[(x+math.cos(a)*.085,r+.16+(top-r-.16)*i/40,.74*s+math.sin(a)*.085) for i,a in enumerate([i/40*2*math.pi*4.5 for i in range(41)])],.020,'chrome',6,1); rod('#5b636f',(x,r,.74*s),(x,top+.02,.74*s),.035,'metal',8)
            rod('#5b636f',(x,r,.80*s),(x,r,.3*s),.045,'metal',8); cyl('#3a4048',.11,.11,.03,(x,r+.14,.74*s),seg=16,bev=0); cyl('dark',.12,.12,.05,(x,top+.02,.74*s),stuff='paint',seg=16); rod('dark',(x,top+.02,.74*s),(x,top-.02,.42*s),.06,'paint',8)
            paint(fender(x,r,.95*s,.36,.05,.55,2.6),'dark','paint'); rod('#5b636f',(x,r+r+.08,.95*s),(x,top+.04,.76*s),.022,'metal',6)
    lamp(1.62,.90,.32,.125,shell='main'); bumper(1.80,.56,.56,r=.05); grille(1.735,.72,.13,.18,4); cockpit(.98); mirrors(b,.84,1.26,.63)
    tube('dark',[(-1.30,1.10,0),(-1.52,1.28,0),(-1.70,1.60,0),(-1.60,1.88,0)],.045,'wood',10,5)
    import random; R=random.Random(4); P=[]
    for i in range(16):
        a=i*2.4; q=(-1.56+math.cos(a)*(.06+.012*i),1.52+.028*i,math.sin(a)*(.10+.010*i)); ball('#f6d32d' if i%3 else '#ffe15a',.062+.012*R.random(),q,stuff='cloth',u=10,v=7)
    for i in range(3): leaf('#7fa05a',.26,(-1.42-.05*i,1.26+.10*i,(.22 if i%2 else -.22)),(HP,.7*(1 if i%2 else -1),.3),'#5d7a40',.26)
    doors(b,.68,.98,-.36,.50); tail(-1.48,.92,.26); pipe(-1.48,.66,.32); return dict(w=w,ex=[[-1.71,.66,.32]],decal=[.05,.78,.695,1.0,.25],cy=.98,springy=True)
def swooper():
    w=W(); floor_(w,.34,2.8)
    b=soft('main',[K._box(2.9,.34,1.16,.15,T((-.05,.58,0))),K._ball(T((1.35,.58,0),(0,0,-.03),(.98,.22,.50))),K._box(1.0,.26,.98,.12,T((-1.08,.76,0),(0,0,.05)))]+[K._ball(T((1.05,.66,.88*s),(0,0,0),(.64,.21,.22))) for s in (1,-1)]+[K._ball(T((-1.0,.76,.88*s),(0,0,.05),(.78,.25,.23))) for s in (1,-1)],[*wells(w,.05,.70),well(.88)],tris=4600)
    paint(K._tube([(2.02,.62,0),(2.16,.62,0),(2.32,.605,0),(2.50,.57,0)],lambda t:.20*(1-t)**.8+.012,18,5,flat=.62),'#E9B83B','paint'); paint(K._tube([(2.02,.52,0),(2.16,.525,0),(2.30,.535,0),(2.42,.55,0)],lambda t:.165*(1-t)**.8+.01,16,5,flat=.45),'#cf9a28','paint'); ball('#1F2226',(.07,.03,.035),(2.46,.578,0),(0,0,-.2),u=12,v=8)
    pods(w,-.60,.70,.52,.30,.84,.26,'trim')
    for s in (1,-1):
        seam(b,[(1.95,1.2,.10*s),(1.4,1.2,.24*s),(.70,1.2,.30*s)],(0,-1,0),.05,'trim','paint',lift=-.03)
        plate('trim',[(.5,-.06),(-.45,-.10),(-.75,0),(-.45,.10),(.5,.06)],.03,.01,(-1.1,1.018,.40*s),(HP,0,0),sub=5)
        tube('#c9ced6',[(-1.36,.88,.3*s),(-1.48,1.05,.3*s),(-1.62,1.20,.3*s)],.036,'metal',8,4)
    lamp(1.46,.74,.42,.11,shell='main'); cockpit(.88); mirrors(b,.84,1.13,.63); tail(-1.52,.72,.42)
    for i,(z,c) in enumerate(((-.30,'main'),(-.15,'trim'),(0,'main'),(.15,'trim'),(.30,'main'))): plate(c,[(.35,-.09),(-.42,-.10),(-.62-.10*(2-abs(i-2)),0),(-.42,.10),(.35,.09)],.035,.012,(-1.58,1.225+.012*(2-abs(i-2)),z),(HP,z*.5,.12),sub=5)
    pipe(-1.70,.52,.3); pipe(-1.70,.52,-.3); return dict(w=w,ex=[[-1.93,.52,.3],[-1.93,.52,-.3]],decal=[.05,.52,.976,1.12,.23],cy=.88)
CARS=dict(finn=surf,wommy=buggy,lumi=outrigger,koki=coastal,koda=bubble,paddy=paddle,kiki=wing,roo=ute,wally=hopper,maggie=swooper)
TH=dict(finn=('#2FA8EC','#1874B4','#ffffff'),wommy=('#3f7d3a','#8A5530','#7cc35a'),lumi=('#27b3a6','#16756d','#ff6f91'),koki=('#2D92CE','#1b5f8c','#FEE23D'),koda=('#7aa37a','#4d6e4b','#E8E8E8'),paddy=('#3b7fa6','#6b4a2f','#f2c230'),kiki=('#A0522D','#5e2f17','#4A90E2'),roo=('#c8552b','#7a3218','#f2c230'),wally=('#e2a33b','#8a5a1e','#F8EDE2'),maggie=('#1F2226','#3a3f4b','#F7F7F0'))
def paddlewheel(r=.5,w=1.02):
    g=dict(grp='paddle'); cyl('#3a2a1c',.09,.09,w+.08,(0,0,0),(HP,0,0),'wood',14,0,**g)
    for s in (1,-1): ring('#b8372a',r-.04,.032,(0,0,w/2*s),stuff='paint',u=28,v=7,**g)
    for i in range(8):
        a=i/8*2*math.pi; box('#8a5a3a',r*.50,.045,w-.03,.012,(math.cos(a)*r*.70,math.sin(a)*r*.70,0),(0,0,a),'wood',**g)
        for s in (1,-1): rod('#b8372a',(0,0,(w/2-.02)*s),(math.cos(a)*(r-.05),math.sin(a)*(r-.05),(w/2-.02)*s),.02,'paint',6,**g)
def make(n):
    reset(); s=CARS[n](); w=s['w']; wheelset(w['fr'],'wf',w['knob']); wheelset(w['rr'],'wr',w['knob'])
    if s.get('paddle'): paddlewheel()
    return s
def tris(): return {g:sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in PARTS if o['grp']==g) for g in dict.fromkeys(o['grp'] for o in PARTS)}
if __name__=='__main__':
    import time
    for n in sys.argv[1:]:
        t=time.time(); s=make(n); w=s['w']; print(n,tris(),round(time.time()-t,1))
        for o in list(PARTS):
            if o['grp']=='body': continue
            for x,y,z in {'wf':[(w['fx'],w['fr'],k*w['z']) for k in (1,-1)],'wr':[(w['rx'],w['rr'],k*w['z']) for k in (1,-1)],'paddle':[(*(s.get('paddle') or [0,0])[:2],0)],'st':[(.5,s['cy']+.3,0)],'sc':[]}[o['grp']]:
                c=o.copy(); bpy.context.collection.objects.link(c); c.matrix_world=C @ Matrix.Translation((x,y,z)) @ C.inverted(); PARTS.append(c)
            o.hide_render=True
        pal=dict(zip(('main','dark','trim'),TH[n])); S=int(os.environ.get('S','620'))
        for k,az in (('a',38),('b',148)): shot(f'/tmp/{n}_{k}.png',az,17,S,pal=pal,samples=16)
