"""What stood in the homes of My house and is sold in the shop now (the owner, 26 Dec 2026: "remove more of the existing furnishings from the rooms to encourage customisation
and move those removed furnishings to the shop"). Each keeps the shape it had there; `moved` brings it from its old place to 0,0,0, as things.py has it:
feet on the floor, front to +z; on a wall its middle at 0,0,0 and its back against z=0."""
from kit import *; import kit, garage_bits as g
from contextlib import contextmanager
@contextmanager
def moved(x,y,z,q=0,s=1):
    was=XF[0]; XF[0]=was @ T((0,0,0),(0,q,0),s) @ Matrix.Translation((-x,-y,-z)); yield; XF[0]=was
def fish(m,x,y,z,s,q=0,ey=None):
    P=[(.16,0),(.1,.055),(0,.075),(-.09,.03),(-.17,.075),(-.145,0),(-.17,-.075),(-.09,-.03),(0,-.075),(.1,-.055)]; plate(m,P,.012,(x,y,z),(0,0,q),s,sub=3,vary=0)
def oars():
    """two oars that cross on the wall"""
    O=mat('#d9ab6c','wood',.55)
    with moved(-2.62,1.506,-2.53):
        for s,c in ((1,'#f7c531'),(-1,'#2f7fc2')): rod(O,(-2.62-s*.38,.62,-2.46),(-2.62+s*.27,2.0,-2.46+.02*s),.028,8); ball(mat(c,rough=.4,coat=.4),1,(-2.62+s*.34,2.16,-2.46+.02*s),(.10,.27,.025),(0,0,-s*.44),u=16,v=10)
def lifering():
    """a ring for whoever falls in"""
    with moved(-2.62,1.35,-2.445):
        ring(mat('#e8414f',None,.55),.3,.085,(-2.62,1.35,-2.36),u=34,v=10); [ring(mat('#ffffff',None,.55),.3,.088,(-2.62,1.35,-2.36),(0,0,q),u=7,v=10,arc=.7) for q in (.44,.44+HP,.44+math.pi,.44-HP)]
def tins():
    """a crate of tinned fish"""
    with moved(-2.95,0,-1.7):
        CR=mat('#c79a63','wood',.7); cx,cz=-2.95,-1.7; [box(CR,.74,.17,.05,(cx,.1+.2*k,cz+.31),r=.012) for k in range(3)]; [box(CR,.05,.17,.6,(cx+.35,.1+.2*k,cz),r=.012) for k in range(3)]; [box(mat('#a67c4a','wood',.7),.09,.6,.07,(cx+a_*.33,.3,cz+.32),r=.012) for a_ in (-1,1)]; box(CR,.7,.05,.56,(cx,.5,cz),r=.01)
        tins=('#ee5f52','#f7c531','#35b5a5')
        for i,(a_,b_) in enumerate(((-.2,0),(.02,0),(.24,0),(-.09,1),(.13,1))): c=mat(tins[i%3],rough=.35,coat=.5); st=mat('#d5dae1',rough=.25,metal=.95); y=.525+.17*b_; lathe(st,[(0,.0),(.105,0),(.11,.01),(.11,.02)],(cx+a_,y,cz+.12),seg=20); lathe(c,[(.107,.02),(.107,.14)],(cx+a_,y,cz+.12),seg=20); lathe(st,[(.11,.14),(.11,.155),(.1,.16),(0,.152)],(cx+a_,y,cz+.12),seg=20); fish(mat('#fffaf0',None,.5),cx+a_,y+.08,cz+.12+.108,.42)
def clock(x,y,z,col,h,mi,s=1,q=0):
    m=mat(col,rough=.3,coat=.7); st=mat('#d9dde2',rough=.25,metal=.9); wh=mat('#fffaf0',rough=.5); bk=mat('#2a2f38',rough=.5); M=lambda a,b,c:(x+(a*math.cos(q)+c*math.sin(q))*s,y+b*s,z+(c*math.cos(q)-a*math.sin(q))*s)
    cyl(m,.15*s,.15*s,.1*s,M(0,.19,0),(HP,0,0) if not q else (HP,0,-q),seg=22,bev=.02); cyl(wh,.122*s,.122*s,.01,M(0,.19,.052),(HP,0,0),seg=20)
    for a in (-1,1): ball(st,.062*s,M(a*.1,.35,0),(1,.8,1),(0,0,-a*.6),u=12,v=8,cut=0); rod(m,M(a*.09,.08,0),M(a*.14,0,.01),.016*s,5)
    ring(st,.05*s,.011*s,M(0,.41,0),u=12,v=5,arc=math.pi); rod(st,M(0,.35,0),M(0,.4,0),.012*s,5)
    for a,l,w in ((h/12*TAU+mi/720*TAU,.06,.012),(mi/60*TAU,.095,.008)): rod(bk,M(0,.19,.062),M(math.sin(a)*l,.19+math.cos(a)*l,.062),w*s,4)
    ball(bk,.012*s,M(0,.19,.066),u=8,v=6)
def clocks():
    """four alarm clocks on a shelf, each with its own idea of the time"""
    sh=mat('#a06c3f','wood',.65); box(sh,1.7,.055,.3,(0,-.2,.15),r=.015); [box(sh,.05,.14,.2,(x,-.29,.1),r=.01) for x in (-.6,.6)]
    for x,c,h,mi in ((-.62,'#e8574d',7,0),(-.21,'#f2b632',7,30),(.21,'#3f9fe6',8,15),(.62,'#9279d2',10,40)): clock(x,-.172,.16,c,h,mi,.95)
def jars():
    """gum leaves in three jars, on their shelf"""
    sh=mat('#a06c3f','wood',.65); gl=mat('#cfe5e0',None,.12)
    with moved(-2.38,2.12,-2.39):
        for x in (-2.72,-2.04): box(sh,.05,.16,.2,(x,1.89,-2.29),r=.01)
        box(sh,.92,.055,.3,(-2.38,1.98,-2.24),r=.015)
        for i,x in enumerate((-2.66,-2.38,-2.1)): cyl(gl,.105,.105,.26,(x,2.14,-2.22),seg=18,bev=.03); cyl(mat('#c98a4f','wood',.6),.09,.09,.05,(x,2.29,-2.22),seg=14); cyl(mat(('#5f8a58','#94b57c','#7fa66a')[i],None,.6),.108,.108,.15,(x,2.10,-2.22),seg=18,bev=.02)
def gumleaves():
    """a bucket of gum leaves"""
    lf2=mat('#94b57c',None,.55)
    with moved(-2.95,0,-1.5):
        cyl(mat('#d9dde2',rough=.35,metal=.8),.2,.27,.42,(-2.95,.21,-1.5),seg=20); r=random.Random(7); tw=mat('#8a7a55','bark',.9); ball(mat('#6b4a30','soil',.98),.25,(-2.95,.36,-1.5),(1,.14,1),u=14,v=6)
        for i in range(13): # every leaf grows on a twig, and every twig out of the bucket
            t=(i+.5)/13; e=.12+1.05*t; a=i*2.4; d=Vector((math.cos(a)*math.sin(e),math.cos(e),math.sin(a)*math.sin(e))); p=Vector((-2.95+d.x*.10,.36,-1.5+d.z*.10)); b=p+d*(.36+.10*r.random()); rod(tw,p,b,.008,4)
            for k in range(4): leaf(lf2,p.lerp(b,.34+.22*k),d+Vector((0,.25,0))+Vector((r.random()-.5,r.random()-.5,r.random()-.5))*1.1,.27*(.75+.45*r.random()),.07,.3,r.random()*3,.15)
def tool(x,y,z,kind):
    """the salon's sign: comb, scissors, brush. Never a face: nobody hangs up pictures of themselves here (the owner, 26 Dec 2026)"""
    if kind==0:
        m=mat('#ee5f7c',rough=.4,coat=.4); box(m,.30,.075,.03,(x,y+.075,z),r=.012,seg=2)
        for i in range(8): box(m,.017,.17,.02,(x-.133+.038*i,y-.03,z),r=.004)
    elif kind==1:
        st=mat('#dfe5ec',rough=.25,metal=.7); g=mat('#2D92CE',rough=.45,coat=.3)
        for q in (-1,1):
            d=Vector((q*.30,.95,0)).normalized(); o=Vector((x,y-.015,z+q*.008)); a=o+d*.19; b=o-d*.09; n=Vector((d.y,-d.x,0))*.020
            plate(st,[tuple((o-d*.03-n-Vector((x,y,0)))[:2]),tuple((o-d*.03+n-Vector((x,y,0)))[:2]),tuple((a+n*.15-Vector((x,y,0)))[:2]),tuple((a-n*.15-Vector((x,y,0)))[:2])],.014,(x,y,z+q*.008))
            tube(g,[o-d*.02,b],lambda t:.013,8,3); ring(g,.045,.014,(b.x-q*.018,b.y-.036,z+q*.008),u=18,v=7)
        ball(g,.015,(x,y-.015,z+.022),(1,1,.6),u=10,v=6)
    else:
        m=mat('#35b5a5',rough=.4,coat=.4); w=mat('#fffdf6',rough=.7); ball(m,.105,(x,y+.055,z),(.78,1.05,.22),u=22,v=12); box(m,.034,.17,.028,(x,y-.115,z),r=.014,seg=3)
        for i in range(5):
            for k in range(3): ball(w,.0095,(x-.04+.04*k,y-.005+.03*i,z+.024),(1,1,.8),u=7,v=5)
def signs():
    """the salon signs: comb, scissors, brush"""
    Y=mat('#f2b81f','wood',.5)
    with moved(-2.63,1.95,-2.565):
        for i,x in enumerate((-3.14,-2.63,-2.12)): frame(Y,mat(('#bfe3f5','#cfeede','#ffd9cf')[i],None,.8),x,1.95-.0*i,-2.53,.36,.42,.05); tool(x,1.95,-2.515,i)
def salonstool():
    """the pink stool of the salon"""
    with moved(-2.95,0,-1.5):
        cyl(mat('#e6e9ee',rough=.25,metal=.9),.03,.03,.45,(-2.95,.28,-1.5),seg=10); lathe(mat('#e6e9ee',rough=.25,metal=.9),[(.24,0),(.23,.03),(.05,.06),(0,.06)],(-2.95,.0,-1.5),seg=22); lathe(mat('#ee5f7c','leather',.45,coat=.2),[(.001,-.08),(.24,-.08),(.28,-.02),(.27,.05),(.2,.09),(0,.1)],(-2.95,.55,-1.5),seg=26)
def mask(x,y,z,s,col='#f2bd2c'):
    m=mat(col,rough=.25,metal=.75); bk=mat('#4a1f1a',None,.9)
    out=[(math.cos(a)*(.30-.03*math.cos(2*a)),math.sin(a)*.33+(-.03 if math.sin(a)<0 else 0)) for a in [i/28*TAU for i in range(28)]]
    ball(m,.34*s,(x,y,z-.05*s),(.95,1.1,.42),u=28,v=16)
    for q in (-1,1):
        tube(bk,[(x+q*.05*s,y+.07*s,z+.10*s),(x+q*.12*s,y+.135*s,z+.095*s),(x+q*.20*s,y+.06*s,z+.065*s)],lambda t:(.028-.03*abs(t-.5))*s,7,5); ball(m,.055*s,(x+q*.17*s,y-.04*s,z+.07*s),(1,.8,.6),u=10,v=7)
    P=[(-.17,-.05),(0,-.09),(.17,-.05),(.12,-.19),(0,-.25),(-.12,-.19)]; plate(bk,P,.03*s,(x,y,z+.10*s),(.06,0,0),s,sub=5); plate(mat('#fffaf0',None,.5),[(-.13,-.075),(0,-.105),(.13,-.075),(.11,-.115),(0,-.145),(-.11,-.115)],.03*s,(x,y,z+.112*s),(.06,0,0),s,sub=4)
def mask_():
    """the mask that got the joke"""
    g.part('laughs',(0,0,.22)); mask(0,0,.22,1.1); g.back()
def popcorn():
    """a stool with a tub of popcorn"""
    with moved(-3.0,0,-1.55):
        x,z,h=-3.0,-1.55,.62; [rod(mat('#5e3420','wood',.5),(x+.2*math.cos(a),0,z+.2*math.sin(a)),(x+.12*math.cos(a),h,z+.12*math.sin(a)),.026,7) for a in (.6,2.2,3.7,5.3)]; lathe(mat('#b8262c','leather',.5),[(.2,0),(.235,.03),(.22,.09),(0,.1)],(x,h,z),seg=22)
        px,py,pz=-3.0,.72,-1.55; n=16
        for i in range(n): a0,a1=i/n*TAU,(i+1)/n*TAU; bm=bmesh.new(); V=[bm.verts.new((math.cos(a)*r,y,math.sin(a)*r)) for a,r,y in ((a0,.115,0),(a1,.115,0),(a1,.16,.3),(a0,.16,.3))]; bm.faces.new(V[::-1]); pour(bm,mat('#d6353a' if i%2 else '#fffaf0',None,.7),T((px,py,pz)),vary=0)
        r=random.Random(2); [ball(mat(r.choice(('#fff3cf','#ffe9ac','#fffaf0')),None,.8,glow=.25),.036+.014*r.random(),(px+(a:=r.random()*TAU,r.random()**.5*.14)[1]*math.cos(a),py+.3+.06*r.random(),pz+r.random()*.14*math.sin(a)),u=7,v=5) for _ in range(46)]
def key(m,x,y,z,s,q=0):
    P=lambda a,b:(x+(a*math.cos(q)-b*math.sin(q))*s,y+(a*math.sin(q)+b*math.cos(q))*s,z); 
    for a,b in ((-.07,.25),(.07,.25),(0,.34)): ring(m,.065*s,.022*s,P(a,b),u=16,v=7)
    rod(m,P(0,.2),P(0,-.34),.026*s,9); ring(m,.035*s,.018*s,P(0,.17),(HP,0,0),u=12,v=6)
    for b,l in ((-.32,.13),(-.24,.09)): rod(m,P(0,b),P(l,b),.022*s,6)
def goldkey():
    """a golden key in a golden frame"""
    gold=mat('#e6ab2e',rough=.24,metal=.95); rd=mat('#8f2f3a','cord',.95)
    with moved(3.0,1.86,-2.53): frame(gold,rd,3.0,1.86,-2.5,.56,.92,.085); key(gold,3.0,1.86,-2.44,1.12)
def cap():
    """a bottle cap on a white pillar"""
    gold=mat('#e6ab2e',rough=.24,metal=.95); sil=mat('#e9edf2',rough=.12,metal=1)
    with moved(-2.92,0,-1.72):
        wh=mat('#f7f5ef',None,.6); x,z=-2.92,-1.72; box(wh,.5,.86,.5,(x,.43,z),r=.02); box(wh,.58,.07,.58,(x,.88,z),r=.02)
        lathe(mat('#e34b45',rough=.25,metal=.4,coat=.6),[(0,.05),(.13,.05),(.16,.03),(.175,-.05)],(x,1.12,z),(HP-.25,.25,0),seg=26); [ball(sil,.017,(x+math.cos(a)*.17,1.12+math.sin(a)*.165,z+.02),u=6,v=5) for a in [i/20*TAU for i in range(20)]]; star=[(math.sin(k*TAU/10)*(.09 if k%2==0 else .04),math.cos(k*TAU/10)*(.09 if k%2==0 else .04)) for k in range(10)]; plate(wh,star,.012,(x+.012,1.128,z+.056),(-.25,.25,0)); rod(gold,(x,.91,z-.02),(x,1.0,z-.02),.02,7)
def nest_():
    """a nest with everything that shines"""
    gold=mat('#e6ab2e',rough=.24,metal=.95); sil=mat('#e9edf2',rough=.12,metal=1)
    with moved(-3.05,0,-.75):
        nest(-3.05,0,-.75,.36,110); [ball(m_,.05,(-3.05+a,.17,-.75+b),u=10,v=7) for m_,a,b in ((gold,-.08,.05),(sil,.07,.08),(mat('#e34b45',rough=.15,coat=1),.0,-.05),(mat('#3fa7d6',rough=.15,coat=1),.12,-.04))]
def bikehelmet():
    """the helmet people wear when magpies swoop, on its shelf"""
    wh=mat('#f7f5ef',None,.6)
    with moved(-2.36,2.06,-2.65):
        hx,hy,hz=-2.36,2.0,-2.36; hl=mat('#3fa7d6',rough=.3,coat=.7); box(mat('#a9784a','wood',.6),.62,.06,.36,(hx,hy-.17,hz-.02),r=.015); ball(hl,.22,(hx,hy-.14,hz),(1.05,1.05,1.15),cut=0,u=22,v=14); ring(mat('#23262d',None,.7),.226,.02,(hx,hy-.135,hz),(HP,0,0),(1.05,1.15,1),u=24,v=6)
        for a in (-.6,0,.6): tube(mat('#23262d',None,.6),[(hx+math.sin(a)*.14,hy+.03,hz+.19-.02*abs(a)),(hx+math.sin(a)*.1,hy+.082,hz+.07)],.016,6,1)
        for q in (-1,1): ball(wh,.052,(hx+q*.075,hy+.0,hz+.225),(1,1,.5),u=12,v=8); ball(mat('#23262d',None,.4),.026,(hx+q*.07,hy-.004,hz+.25),(1,1,.4),u=8,v=6)
        zt=mat('#f7e04a',rough=.4)
        for i in range(11): a=(i/10-.5)*2.5; b=.35+.5*(i%3)/2; d=Vector((math.sin(a)*math.cos(b*.6),math.cos(a)*.95,math.sin(b)*.35-.1)).normalized(); p=Vector((hx,hy-.14,hz))+d*.225; rod(zt,p,p+d*(.2+.06*(i%2)),.0075,4)
def mirrorball():
    """a ball of mirrors that turns"""
    g.part('spins',(0,-.42,0)); cs=['#ffffff','#dfe9f5','#fdf1d4','#cfe3f7']
    with moved(0,.42,0):
        for j in range(1,10):
            t=j/10*math.pi; n=max(4,round(20*math.sin(t)))
            for i in range(n):
                a=i/n*TAU; d=Vector((math.sin(t)*math.cos(a),math.cos(t),math.sin(t)*math.sin(a))); u=Vector((-math.sin(a),0,math.cos(a))); v=u.cross(d); q=.335; bm=bmesh.new(); hw=.335*math.sin(t)*math.pi/n*.92; hh=.335*math.pi/20*.92; j0=Vector((rng.random()-.5,rng.random()-.5,rng.random()-.5))*.16; o=(d+j0).normalized(); u2=(u-o*u.dot(o)).normalized(); v2=u2.cross(o); V=[bm.verts.new(d*q+u2*a_*hw+v2*b_*hh) for a_,b_ in ((-1,-1),(1,-1),(1,1),(-1,1))]; I_=[bm.verts.new(v.co*.93) for v in V]; bm.faces.new(V); bm.faces.new(I_[::-1]); [bm.faces.new((V[i_],I_[i_],I_[(i_+1)%4],V[(i_+1)%4])) for i_ in range(4)]; k_=rng.random(); pour(bm,mat(cs[(i+j)%4],rough=.3,coat=.4,glow=1.6 if k_>.93 else 0),smooth=False,tone=1 if k_>.93 else .22+.85*k_)
        ball(mat('#8d96a3',rough=.4,metal=.8),.325,(0,0,0),u=20,v=12)
    g.back(); rod(mat('#8d96a3',rough=.4,metal=.8),(0,-.1,0),(0,0,0),.03,10)
def tank(x,y,z,col,s=1):
    m=mat(col,rough=.28,coat=.7); st=mat('#d5dae1',rough=.2,metal=.95); bk=mat('#23262d',None,.6)
    lathe(m,[(0,0),(.13,.01),(.155,.05),(.155,.72),(.13,.82),(.06,.88),(.05,.9)],(x,y,z),scl=s,seg=22); lathe(bk,[(.165,0),(.165,.13),(.158,.14)],(x,y,z),scl=s,seg=22); cyl(st,.035,.035,.1,(x,y+.94*s,z),seg=12,scl=s); rod(bk,(x-.09*s,y+.97*s,z),(x+.09*s,y+.97*s,z),.026*s,8)
    for q in (.28,.58): lathe(bk,[(.16,-.03),(.163,-.02),(.163,.02),(.16,.03)],(x,y+q*s,z),scl=s,seg=22)
    cyl(mat('#fffaf0',None,.5),.16*s,.16*s,.14*s,(x,y+.43*s,z),seg=22,bev=0,cap=False)
def porthole():
    """a round window under the water line"""
    with moved(-2.62,1.62,-2.53):
        x,y,z=-2.62,1.62,-2.5; br=mat('#c98d3a',rough=.3,metal=.9); cyl(mat('#1f8f9f',glow=.75,rough=.3),.4,.4,.02,(x,y,z-.02),(HP,0,0),seg=32); ring(br,.44,.07,(x,y,z+.04),u=34,v=8); [ball(br,.026,(x+math.cos(a)*.44,y+math.sin(a)*.44,z+.105),u=7,v=5) for a in [i/8*TAU+.2 for i in range(8)]]
        for fx,fy,s,c in ((-.13,.08,1,'#ffb038'),(.14,-.10,.8,'#ff7d5c'),(.12,.2,.55,'#ffe27a')): f=mat(c,glow=.5); ball(f,.085*s,(x+fx,y+fy,z+.015),(1.25,.75,.15),u=14,v=9,vary=0); plate(f,[(0,0),(-.07,.05),(-.055,0),(-.07,-.05)],.01,(x+fx-.09*s,y+fy,z+.015),scl=s,vary=0); ball(mat('#1f2a33',None,.5),.013*s,(x+fx+.055*s,y+fy+.015*s,z+.03),u=6,v=5)
        for i in range(4): tube(mat('#2f8f5a',glow=.25),[(x-.3+.2*i,y-.36+.08*abs(i-1.5),z+.0),(x-.26+.2*i,y-.2,z+.012),(x-.3+.2*i,y-.05-.05*(i%2),z+.0)],lambda t:.022*(1-.7*t),5,4)
def tanks():
    """two tanks of air"""
    tank(-.19,0,0,'#f2c230',1); tank(.19,0,.02,'#e8574d',1)
def flippers():
    """a pair of flippers on two pegs"""
    fl=mat('#27a7a0',rough=.5,coat=.3); wd=mat('#8a5a34','wood',.65); box(wd,.72,.11,.05,(0,.32,.025),r=.015)
    for s in (-1,1): rod(wd,(s*.18,.3,.03),(s*.18,.34,.16),.02,8); plate(fl,[(-.05,0),(.05,0),(.075,.2),(.13,.46),(.06,.5),(0,.47),(-.06,.5),(-.13,.46),(-.075,.2)],.03,(s*.18,.25,.09),(0,0,math.pi+s*.05),1.1,sub=3); ball(mat('#1c7f7a',None,.5),.08,(s*.18,.23,.10),(.9,1.1,.7),u=12,v=8)
def divinghelmet():
    """the copper helmet of the good old days, on its barrel"""
    br=mat('#c98d3a',rough=.3,metal=.9)
    with moved(-2.95,0,-1.65):
        cx,cz=-2.95,-1.65; WB=mat('#9a6a3c','wood',.7); lathe(WB,[(0,0),(.26,0),(.33,.24),(.34,.4),(.33,.56),(.26,.8),(0,.8)],(cx,0,cz),seg=22); [lathe(mat('#5b636f',rough=.4,metal=.8),[(r-.04,-.025),(r,-.025),(r+.012,-.02),(r+.012,.02),(r,.025),(r-.04,.025),(r-.04,-.025)],(cx,h,cz),seg=22) for r,h in ((.297,.13),(.297,.67))]
        cu=mat('#d08a4e',rough=.25,metal=.95); hy=1.18; ball(cu,.25,(cx,hy,cz),(1,1.05,1),u=26,v=16); lathe(cu,[(0,-.27),(.24,-.30),(.33,-.34),(.34,-.38),(0,-.38)],(cx,hy+.0,cz),seg=28); lathe(cu,[(0,-.12),(.2,-.18),(.252,-.33),(0,-.34)],(cx,hy,cz),seg=28)
        q=.25; n_=Vector((math.sin(q),0,math.cos(q))); c=Vector((cx,hy+.02,cz))+n_*.25; ring(br,.115,.03,c-n_*.012,(0,q,0),u=26,v=8); cyl(mat('#17343f',rough=.08,coat=.9),.112,.112,.03,c,(HP,0,-q),seg=24)   # glass and bars stand before the round copper, not in it
        b_=Vector((math.cos(q),0,-math.sin(q))); [rod(br,c+n_*.022+b_*a*.05+Vector((0,-g_,0)),c+n_*.022+b_*a*.05+Vector((0,g_,0)),.008,6) for a,g_ in ((-1,.1),(0,.113),(1,.1))]; [ball(br,.02,(cx+math.sin(a)*.315,hy-.335,cz+math.cos(a)*.315),u=7,v=5) for a in [i/10*TAU for i in range(10)]]; ring(br,.07,.02,(cx-.23,hy+.05,cz+.09),(0,-1.2,0),u=16,v=6)
def armchair():
    """an armchair with a crocheted blanket"""
    WD=mat('#a4683a','wood',.6)
    with moved(-2.88,0,-1.55,-.35):
        AC=mat('#4f9a86','cord',.95); ax,az=-2.88,-1.55; q=.35; R_=T((ax,0,az),(0,q,0)); bm_=lambda m,b,p,r=.07: box_M2(m,b,R_ @ Matrix.Translation(p),r)
        bm_(AC,(.78,.3,.7),(0,.3,0),.08); bm_(AC,(.72,.86,.2),(0,.82,-.28),.09); [bm_(AC,(.17,.42,.7),(s*.42,.42,.02),.08) for s in (-1,1)]; bm_(mat('#5fae98','cord',.95),(.58,.14,.56),(0,.5,.06),.06); [cyl(WD,.03,.022,.16,(R_ @ Vector((a*.33,.08,b*.28)))[:],seg=8) for a in (-1,1) for b in (-1,1)]
        qc=['#ffd166','#ee6f8c','#fff2d8','#3f9fe6','#f4a27a','#35b5a5']; B0=R_ @ Matrix.Translation((.0,1.27,-.27)); 
        for a in range(5):
            for b in range(5): c=mat(qc[(a*2+b*3)%6],'knit',.98); u0,v0=-.29+.116*a,b*.115; P_=lambda u,v:(u,(.0 if v<.0 else 0)-v+.012*math.sin(u*25),.115+.012*math.cos(u*20)); sheet(c,lambda u,v:P_(u0+.112*u,v0+.111*v),1,1,B0,uvs=(.12,.12),vary=.05)
        sheet(mat('#fff2d8','knit',.98),lambda u,v:(-.29+.58*u,.0+.035*math.sin(math.pi*v),.115-.24*v),4,4,B0)
def plant():
    """a plant in an orange pot"""
    with moved(3.3,0,-1.5):
        pot=mat('#ee8a5c','plaster',.8); lathe(pot,[(0,0),(.15,0),(.2,.28),(.22,.3),(.22,.34),(.19,.34),(.18,.3),(0,.3)],(3.3,0,-1.5),seg=22); g=mat('#3fa86a',None,.55)
        for i in range(9): a=i*2.4; d=Vector((math.cos(a)*.55,1,math.sin(a)*.4)); p=Vector((3.3,.3,-1.5)); e=p+d*.42; tube(g,[p,p+d*.2,e],.01,5,2); leaf(g,e,d+Vector((0,-.2,0)),.42,.2,.5,rng.random()*3,.1)
def cake_():
    """a birthday cake that is still too small for the candles"""
    P=mat('#fffaf0',rough=.2,coat=.9)
    with moved(2.82,.965,-2.22):
        kx,ky,kz=2.82,.965,-2.22; lathe(P,[(0,.0),(.1,0),(.05,.05),(.05,.07),(.25,.09),(.255,.1),(0,.1)],(kx,ky,kz),seg=28); y=ky+.1; r=random.Random(5)
        for R_,h,c in ((.22,.13,'#f7c6cf'),(.165,.11,'#fff3df'),(.11,.09,'#f7c6cf')):
            lathe(mat(c,rough=.6),[(R_,0),(R_,h-.02),(R_-.02,h),(0,h)],(kx,y,kz),seg=28); [ball(mat('#fffaf0',rough=.5),.021,(kx+math.cos(a)*R_,y+.012,kz+math.sin(a)*R_),u=6,v=4) for a in [i/18*TAU for i in range(18)]]; y+=h; N=int(R_*74)
            for i in range(N): a=i/N*TAU+R_; q=R_-.027; X,Z_=kx+math.cos(a)*q,kz+math.sin(a)*q; rod(mat(r.choice(('#3f9fe6','#f2b632','#35b5a5','#ee5f7c')),None,.5),(X,y,Z_),(X,y+.075,Z_),.0075,5); ball(mat('#ffc55c',glow=7),.0125,(X,y+.095,Z_),(1,1.9,1),u=5,v=4)
        for i in range(5): a=i/5*TAU; X,Z_=kx+math.cos(a)*.05,kz+math.sin(a)*.05; rod(mat(r.choice(('#3f9fe6','#f2b632','#35b5a5','#ee5f7c')),None,.5),(X,y,Z_),(X,y+.075,Z_),.0075,5); ball(mat('#ffc55c',glow=7),.0125,(X,y+.095,Z_),(1,1.9,1),u=5,v=4)
def oldclock():
    """the old clock that has seen it all"""
    with moved(-1.98,0,-2.34):
        CW=mat('#8a4f2c','wood',.4,coat=.4); cx,cz=-1.98,-2.34
        box(CW,.52,.34,.3,(cx,.17,cz),r=.02,seg=2); box(CW,.4,1.06,.26,(cx,.86,cz),r=.02,seg=2); box(CW,.52,.56,.3,(cx,1.64,cz),r=.025,seg=2); plate(CW,[(-.3,0),(.3,0),(.26,.08),(.1,.12),(0,.24),(-.1,.12),(-.26,.08)],.3,(cx,1.92,cz),sub=3)
        cyl(mat('#fff6df',rough=.4),.19,.19,.02,(cx,1.65,cz+.155),(HP,0,0),seg=28); ring(mat('#e8b43a',rough=.25,metal=.95),.2,.018,(cx,1.65,cz+.165),u=28,v=7); bk=mat('#2f2a26',None,.5); [rod(bk,(cx+math.sin(a)*.155,1.65+math.cos(a)*.155,cz+.168),(cx+math.sin(a)*.175,1.65+math.cos(a)*.175,cz+.168),.006,4) for a in [i/12*TAU for i in range(12)]]; rod(bk,(cx,1.65,cz+.172),(cx+.05,1.72,cz+.172),.009,4); rod(bk,(cx,1.65,cz+.172),(cx-.03,1.79,cz+.172),.006,4)
        box(mat('#3a2418',None,.7),.26,.8,.02,(cx,.86,cz+.128),r=0); g.part('swing',(0,1.2,.147)); X=XF[0]; XF[0]=X @ T((-1.98,1.2,-2.34+.147)); rod(mat('#e8b43a',rough=.25,metal=.95),(0,0,0),(0,-.5,0),.009,6); cyl(mat('#e8b43a',rough=.2,metal=.95),.075,.075,.02,(0,-.54,0),(HP,0,0),seg=22); XF[0]=X; g.back(); [box(CW,.05,.84,.04,(cx+s*.145,.86,cz+.145),r=.008) for s in (-1,1)]; [box(CW,.33,.05,.04,(cx,y,cz+.145),r=.008) for y in (.45,1.27)]
        # an armchair with a crocheted blanket, and slippers beside it
def barrow():
    """a barrow full of earth, and its shovel"""
    r=random.Random(11); E=mat('#a06d45','soil',.98); W2=mat('#b98350','wood',.7); st=mat('#c9d0d8',rough=.3,metal=.9)
    with moved(-2.54,0,-1.6):
        gx,gz=-2.72,-1.55; bw=mat('#3f8f4e',rough=.4,coat=.4); bm=bmesh.new(); T_=[(-.42,.62,-.3),(.48,.62,-.3),(.48,.62,.3),(-.42,.62,.3)]; B_=[(-.2,.28,-.17),(.26,.28,-.17),(.26,.28,.17),(-.2,.28,.17)]; vt=[bm.verts.new(p) for p in T_]; vb=[bm.verts.new(p) for p in B_]; bm.faces.new(vb); [bm.faces.new((vb[i],vb[(i+1)%4],vt[(i+1)%4],vt[i])) for i in range(4)]; pour(bm,bw,T((gx,0,gz),(0,.35,0)),smooth=False,vary=0); M=T((gx,0,gz),(0,.35,0)); rm=lambda p:(M @ Vector(p))[:]
        tube(bw,[rm(p) for p in T_],.022,6,1,closed=True); bm=bmesh.new(); bm.faces.new([bm.verts.new((x*.985+.0005,.606,z*.985)) for x,_,z in T_][::-1]); pour(bm,E,M,smooth=False,vary=0); ball(E,1,rm((.03,.6,0)),(.40,.22,.27),(0,.35,0),u=18,v=10); [ball(mat('#8a5b38','soil',.95),.05+.04*r.random(),rm((.03+.6*(r.random()-.5),.74+.05*r.random(),.36*(r.random()-.5))),u=8,v=6) for _ in range(9)]
        ring(mat('#2b2e33',None,.85),.15,.055,rm((-.38,.2,0)),(0,.35,0),u=24,v=8); cyl(st,.05,.05,.14,rm((-.38,.2,0)),(HP,.35,0),seg=10); [tube(W2,[rm((-.38,.22,s*.1)),rm((.1,.3,s*.2)),rm((.85,.56,s*.27))],.024,7,3) for s in (-1,1)]; [rod(st,rm((.36,.36,s*.23)),rm((.42,.0,s*.25)),.02,6) for s in (-1,1)]
        A,B=Vector(rm((.12,.62,-.04))),Vector(rm((.42,1.62,-.12))); rod(W2,A,B,.022,8); ring(mat('#c0563c',None,.5),.06,.018,B+Vector((.02,.05,0)),u=14,v=6)
def mushrooms():
    """the lodgers"""
    wh=mat('#fffaf0',None,.5)
    for x,z,s in ((0,0,1.35),(.24,.12,.85),(-.22,.10,1.0),(.06,.26,.55)): lathe(mat('#f6ead6',None,.7),[(.05*s,0),(.035*s,.12*s),(.045*s,.2*s)],(x,0,z),seg=12); ball(mat('#cf5a41',rough=.4,coat=.4),.13*s,(x,.18*s,z),(1,.8,1),cut=0,u=18,v=12); [ball(wh,.02*s,(x+math.cos(a)*.085*s,.24*s,z+math.sin(a)*.085*s),(1,.6,1),u=7,v=5) for a in (0.4,1.6,2.8,4.1,5.3)]
def hardhats():
    """one hat for the day and one for the night"""
    def hat(x,y,z,c,lamp=False,q=0):
        m=mat(c,rough=.3,coat=.7); ball(m,.19,(x,y,z),(1,.82,1.1),(0,q,0),cut=0,u=24,v=14); lathe(m,[(.19,0),(.235,-.012),(.235,.004),(.18,.02)],(x,y,z),scl=(1,1,1.18),seg=26); ring(m,.158,.018,(x,y,z),(0,HP,0),(1.22,1,1),u=22,v=6,arc=math.pi)
        if lamp: cyl(mat('#23262d',None,.5),.05,.055,.06,(x,y+.075,z+.22),(HP,0,0),seg=16); cyl(mat('#fff3c4',glow=7),.042,.042,.012,(x,y+.075,z+.255),(HP,0,0),seg=16)
    sh=mat('#8f5f38','wood',.7); box(sh,1.08,.06,.42,(0,-.12,.27),r=.015); [box(sh,.06,.16,.28,(x,-.22,.20),r=.012) for x in (-.4,.4)]; hat(-.26,-.08,.28,'#f7b718'); hat(.26,-.08,.28,'#ffffff',True)
def cones():
    """two cones"""
    or_=mat('#f0762b',None,.5,coat=.3); wh=mat('#fffaf0',None,.5)
    def cone(x,z,s=1):
        box(or_,.34*s,.035*s,.34*s,(x,.018*s,z),r=.012); lathe(or_,[(.13*s,.03*s),(.04*s,.5*s),(.03*s,.52*s),(0,.52*s)],(x,0,z),seg=20); [lathe(wh,[(.13*s-.09*s*a_+.004,.03*s+.94*a_*.5*s),(.13*s-.09*s*b_+.004,.03*s+.94*b_*.5*s)],(x,0,z),seg=20,vary=0) for a_,b_ in ((.16,.25),(.33,.40))]
    cone(-.17,-.05,1.2); cone(.22,.12,1.0)
def gloves():
    """a pair of gloves on their nail"""
    rd=mat('#d2342f','leather',.38,coat=.4); wh=mat('#fffaf0','leather',.5); st=mat('#c9d0d8',rough=.3,metal=.9)
    def glove(x,y,z,s,q): 
        M=T((x,y,z),(0,0,q),(s,1,1)); P=lambda p:(M @ Vector(p))[:]
        ball(rd,1,P((0,-.17,.02)),(.135,.165,.115),(0,0,q),u=20,v=13); ball(rd,1,P((.115,-.10,.055)),(.052,.10,.06),(0,0,q-s*.35),u=14,v=9); tube(wh,[P((0,.0,0)),P((0,.14,0))],lambda t:.085+.012*t,16,1); [rod(mat('#c9c3b6',None,.8),P((-.035,.03+.035*k,.093)),P((.035,.05+.035*k,.093)),.006,4) for k in range(3)]
    with moved(3.1,1.70,-2.625):
        glove(2.98,1.72,-2.36,1,.18); glove(3.24,1.60,-2.32,-1,-.12); rod(st,(3.1,2.08,-2.62),(3.1,2.08,-2.4),.018,6); [tube(wh,[(3.1,2.08,-2.42),(3.05-.05*(1-k),1.98,-2.4),((2.98,1.86,-2.36) if k==0 else (3.23,1.74,-2.32))],.009,4,4) for k in (0,1)]
def belt():
    """the belt, in gold"""
    with moved(2.98,2.52,-2.475):
        go=mat('#e9b02c',rough=.22,metal=.95); bx,by,bz=2.98,2.52,-2.44; belt=mat('#8f1d22','leather',.5,coat=.3); sheet(belt,lambda u,v:(bx-.52+1.04*u,by-.105+.21*v-.05*(2*u-1)**2,bz+.05-.09*(2*u-1)**2),16,2,vary=0); lathe(go,[(.19,0),(.18,.03),(.15,.03),(.145,.02),(0,.03)],(bx,by,bz+.05),(HP,0,0),seg=28); [lathe(go,[(.085,0),(.08,.022),(0,.028)],(bx+s*.31,by-.018,bz+.035),(HP,0,0),seg=18) for s in (-1,1)]; star=[(math.sin(k*TAU/10)*(.10 if k%2==0 else .045),math.cos(k*TAU/10)*(.10 if k%2==0 else .045)) for k in range(10)]; plate(mat('#c22f2a',rough=.3,coat=.7),star,.02,(bx,by,bz+.09),vary=0)
def cornerstool():
    """the stool from the corner of the ring, with a towel"""
    st=mat('#c9d0d8',rough=.3,metal=.9); bl=mat('#2f6fc2',None,.45,coat=.3)
    with moved(-2.85,0,-1.68):
        cyl(st,.03,.03,.42,(-2.85,.22,-1.68),seg=10); [rod(st,(-2.85,.18,-1.68),(-2.85+math.cos(a)*.2,.01,-1.68+math.sin(a)*.2),.018,6) for a in (.4,1.97,3.54,5.1)]; lathe(bl,[(0,-.04),(.19,-.04),(.21,0),(.2,.04),(0,.05)],(-2.85,.46,-1.68),seg=22); tube(mat('#fffaf0','knit',.95),[(-2.98,.52,-1.56),(-2.85,.55,-1.55),(-2.72,.52,-1.52),(-2.68,.36,-1.47),(-2.69,.2,-1.46)],.05,7,4,flat=.4)
def weights():
    """two dumb-bells"""
    st=mat('#c9d0d8',rough=.3,metal=.9); bk=mat('#23262d',None,.6)
    for x,z,q in ((0,-.2,.3),(.02,.2,-.2)): d=Vector((math.cos(q),0,-math.sin(q))); c=Vector((x,.11,z)); rod(st,c-d*.2,c+d*.2,.022,7); [cyl(bk,.105,.105,.09,(c+d*s*.17)[:],(0,q,HP),seg=8,bev=.015) for s in (-1,1)]
def ringbell():
    """the bell between two rounds"""
    go=mat('#e9b02c',rough=.22,metal=.95); WD=mat('#7f4a2c','old',.8); st=mat('#c9d0d8',rough=.3,metal=.9)
    with moved(-2.62,1.9,-2.565):
        lathe(go,[(0,.06),(.06,.055),(.13,.025),(.15,0),(.14,-.005)],(-2.62,1.92,-2.5),(HP,0,0),seg=24); box(WD,.4,.46,.05,(-2.62,1.95,-2.54),r=.012); ball(go,.03,(-2.62,1.92,-2.43),u=10,v=7); rod(st,(-2.62,2.12,-2.48),(-2.62,1.99,-2.42),.012,5); tube(mat('#e3c38a','thatch',.9),[(-2.62,1.86,-2.44),(-2.6,1.7,-2.42),(-2.64,1.55,-2.42)],.012,5,3)
WALLY=[(-0.181,0.5),(-0.146,0.485),(-0.125,0.45),(-0.112,0.412),(-0.107,0.372),(-0.108,0.331),(-0.101,0.298),(-0.061,0.305),(-0.02,0.301),(0.017,0.302),(0.026,0.341),(0.043,0.378),(0.065,0.412),(0.093,0.441),(0.128,0.461),(0.164,0.451),(0.172,0.412),(0.165,0.372),(0.149,0.335),(0.127,0.3),(0.1,0.271),(0.073,0.243),(0.084,0.204),(0.08,0.164),(0.061,0.129),(0.056,0.104),(0.095,0.114),(0.13,0.133),(0.164,0.155),(0.196,0.18),(0.219,0.214),(0.255,0.229),(0.286,0.206),(0.283,0.168),(0.251,0.143),(0.217,0.12),(0.186,0.095),(0.153,0.07),(0.119,0.048),(0.083,0.03),(0.046,0.013),(0.027,-0.016),(0.037,-0.055),(0.046,-0.095),(0.078,-0.118),(0.105,-0.148),(0.125,-0.183),(0.145,-0.218),(0.168,-0.251),(0.194,-0.283),(0.221,-0.313),(0.254,-0.336),(0.289,-0.357),(0.327,-0.37),(0.366,-0.38),(0.352,-0.405),(0.312,-0.408),(0.271,-0.406),(0.232,-0.396),(0.193,-0.384),(0.156,-0.367),(0.121,-0.347),(0.087,-0.325),(0.053,-0.322),(0.043,-0.362),(0.025,-0.398),(0.007,-0.434),(-0.007,-0.472),(-0.034,-0.5),(-0.072,-0.49),(-0.081,-0.453),(-0.064,-0.416),(-0.045,-0.38),(-0.028,-0.344),(-0.045,-0.308),(-0.085,-0.309),(-0.12,-0.317),(-0.129,-0.357),(-0.15,-0.391),(-0.167,-0.428),(-0.183,-0.465),(-0.219,-0.481),(-0.249,-0.457),(-0.243,-0.418),(-0.224,-0.382),(-0.203,-0.348),(-0.213,-0.312),(-0.239,-0.281),(-0.256,-0.244),(-0.259,-0.204),(-0.25,-0.165),(-0.228,-0.13),(-0.205,-0.098),(-0.19,-0.06),(-0.172,-0.024),(-0.158,0.013),(-0.19,0.037),(-0.224,0.059),(-0.254,0.086),(-0.28,0.118),(-0.305,0.15),(-0.331,0.181),(-0.358,0.211),(-0.366,0.249),(-0.338,0.275),(-0.301,0.265),(-0.284,0.228),(-0.264,0.194),(-0.236,0.164),(-0.208,0.135),(-0.177,0.131),(-0.188,0.17),(-0.189,0.21),(-0.174,0.247),(-0.178,0.281),(-0.2,0.314),(-0.213,0.353),(-0.219,0.393),(-0.219,0.433),(-0.209,0.472)]      # one who jumps: tall ears, arms up, long feet, a long tail (after the character sheet of 27 Dec 2026). One metre from ear to toe
def hedge():
    """a hedge that was in the way: the hole has just the shape of the one who hopped through"""
    r=random.Random(9); BX=mat('#fff6e0','wood',.6); core=mat('#3f6e33','grass',.95); hd=[mat(c,None,.65) for c in ('#5f9a48','#4f893d','#74ad56','#6aa14f')]; w,y0,y1,d,s,cy=.475,.26,1.56,.080,1.02,.905; H=[(x*s-.045,y*s+cy) for x,y in WALLY]
    box(BX,1.04,.222,.36,(0,.180,0),r=.006); [box(BX,1.10,.05,.42,(0,y,0),r=.015) for y in (.045,.315)]; [ball(BX,.05,(a*.5,.03,b*.16),(1,.7,1),u=10,v=6) for a in (-1,1) for b in (-1,1)]
    from mathutils.geometry import tessellate_polygon
    O=[(-w,y0),(w,y0),(w,y1-.06),(w-.06,y1),(-w+.06,y1),(-w,y1-.06)]; F=tessellate_polygon([[Vector((x,y,0)) for x,y in O],[Vector((x,y,0)) for x,y in H]]); A=O+H; bm=bmesh.new(); f=[bm.verts.new((x,y,d)) for x,y in A]; b=[bm.verts.new((x,y,-d)) for x,y in A]
    for t in F: bm.faces.new([f[i] for i in t]); bm.faces.new([b[i] for i in t[::-1]])
    L=list(range(len(O))); [bm.faces.new((f[i],f[k],b[k],b[i])) for i,k in zip(L,L[1:]+L[:1])]
    pour(bm,core,smooth=False,vary=0); bm=bmesh.new(); f=[bm.verts.new((x,y,d)) for x,y in H]; b=[bm.verts.new((x,y,-d)) for x,y in H]; [bm.faces.new((b[i],b[k],f[k],f[i])) for i,k in [(i,(i+1)%len(H)) for i in range(len(H))]]; pour(bm,mat('#8fc266','grass',.95),smooth=False,vary=0)      # the cut edge is lighter, so that the shape stands out
    def near(x,y):      # how far from the hole's edge, and whether inside it
        ins=False; best=9; c=None
        for (ax,ay),(bx,by) in zip(H,H[1:]+H[:1]):
            if (ay>y)!=(by>y) and x<(bx-ax)*(y-ay)/(by-ay)+ax: ins=not ins
            k=max(0,min(1,((x-ax)*(bx-ax)+(y-ay)*(by-ay))/((bx-ax)**2+(by-ay)**2+1e-9))); px,py=ax+k*(bx-ax),ay+k*(by-ay); q=math.hypot(x-px,y-py)
            if q<best: best,c=q,(px,py)
        return -best if ins else best,c
    for side in (1,-1):
        for i in range(330 if side>0 else 250):
            x=-w+2*w*r.random(); y=y0+.06+(y1-y0-.05)*r.random(); q,c=near(x,y)
            if q<.022: continue
            k=min(1,q/.10); l=.065+.085*k; v=Vector((x-c[0],y-c[1],0)).normalized()*(1-k)*1.4+Vector(((r.random()-.5)*1.3,(r.random()-.3)*1.3,0))*(.25+.75*k); v.z=side*(.30+.35*r.random()); leaf2(r.choice(hd),(x,y,side*(d-.004)),v,l,l*.62,vary=.4)
    for i in range(64): x=-w+2*w*r.random(); leaf2(r.choice(hd),(x,y1-.01,-d+2*d*r.random()),((r.random()-.5),.8,(r.random()-.5)),.11,.068,vary=.4)
    for i in range(84): e=1 if i%2 else -1; leaf2(r.choice(hd),(e*(w-.005),y0+.05+(y1-y0-.08)*r.random(),-d+2*d*r.random()),(e*.7,(r.random()-.3),(r.random()-.5)),.11,.068,vary=.4)
def pogo():
    """three pogo sticks on their rail"""
    st=mat('#cfd6dd',rough=.2,metal=.95); bk=mat('#23262d',None,.6); WD=mat('#a5703f','wood',.65); box(WD,1.06,.12,.045,(0,.34,.024),r=.015); box(WD,1.06,.08,.045,(0,-.22,.024),r=.015)
    for i,(c,q) in enumerate((('#ee5f52',.04),('#4aa8ec',-.03),('#f7c531',.05))):
        m=mat(c,rough=.3,coat=.6); x=-.34+.34*i; M=T((x,-.62,.145),(0,0,q)); P=lambda a,b,d=0:(M @ Vector((a,b,d)))[:]; [rod(bk,(x+e*.045,.34,.04),(x+e*.045,.36,.175),.011,6) for e in (-1,1)]
        rod(st,P(0,.05),P(0,.52),.016,8); ball(bk,.036,P(0,.03),(1,.8,1),u=12,v=8); tube(st,[P(math.cos(a)*.034,.14+.30*k/60,math.sin(a)*.034) for k,a in [(k,k/60*TAU*6) for k in range(61)]],.0065,4,1); rod(m,P(0,.44),P(0,1.12),.032,12); ball(m,.034,P(0,1.12),u=12,v=8)
        rod(m,P(-.135,1.06),P(.135,1.06),.017,8); [rod(bk,P(e*.075,1.06),P(e*.15,1.06),.026,10) for e in (-1,1)]; [box_M2(bk,(.10,.03,.09),M @ Matrix.Translation((e*.075,.46,0)),.01) for e in (-1,1)]
def bloom(r,ye,p,q,n=5):
    for k in range(n): ball(ye[k%3],q*(.8+.5*r.random()),Vector(p)+Vector((r.random()-.5,r.random()-.5,r.random()-.5))*q*3.2,u=6,v=4,vary=.18)
YE=lambda:[mat(c,None,.8,glow=.10) for c in ('#ffcf2e','#f6b51b','#ffdc55')]
def wattle():
    """a pot of golden wattle in full bloom"""
    r=random.Random(4); ye=YE(); lf=[mat(c,None,.55) for c in ('#6fa348','#5c9040','#86b558')]; TC=mat('#d07f52','plaster',.8); s=1.0
    lathe(TC,[(0,0),(.155,0),(.205,.27),(.235,.27),(.235,.34),(.195,.34),(.19,.30),(0,.30)],seg=26); ball(mat('#6b4a30','soil',.98),.19,(0,.29,0),(1,.16,1),u=14,v=6); tube(mat('#7d6248','bark',.95),[(0,.28,0),(.02,.46,.01),(-.01,.66,0)],lambda t:.026-.010*t,7,3)
    for i in range(20):
        t=(i+.5)/20; e=.25+1.45*t; a=i*2.4; d=Vector((math.cos(a)*math.sin(e),math.cos(e)*.9+.12,math.sin(a)*math.sin(e))); p=Vector((0,.60,0)); c=p+d*.17; b=p+d*(.36+.05*r.random()); rod(lf[0],p,b,.007,4)
        for k in range(3): leaf2(lf[k%3],c.lerp(b,.25+.28*k),d+Vector((r.random()-.5,r.random()-.5,r.random()-.5))*1.3,.18,.060,vary=.25)
        bloom(r,ye,c.lerp(b,.62+.38*r.random()),.034,7)
def wateringcan():
    """a blue watering can"""
    m=mat('#4aa8ec',rough=.3,coat=.7); k_=mat('#fffaf0',rough=.35,coat=.5); lathe(m,[(0,0),(.17,0),(.178,.02),(.165,.16),(.155,.30),(.14,.315),(.135,.30),(.145,.16),(0,.05)],seg=30); lathe(k_,[(.172,.19),(.1735,.195),(.1665,.235),(.165,.235)],seg=30,vary=0)
    tube(m,[(.14,.08,0),(.29,.17,0),(.40,.36,0)],lambda t:.036-.012*t,12,5); q=Vector((.11,.19,0)).normalized(); lathe(k_,[(.022,-.01),(.066,.05),(.066,.062),(0,.075)],(.40,.36,0),(0,0,-math.atan2(q.x,q.y)),seg=20); [ball(mat('#3a7fb5',None,.6),.006,(.40+q.x*.076+c*q.y*.6,.36+q.y*.076-c*q.x*.6,e),u=6,v=4) for c,e in ((0,0),(.06,0),(-.06,0),(0,.038),(0,-.038),(.045,.028),(-.045,.028),(.045,-.028),(-.045,-.028))]
    tube(m,[(-.155,.07,0),(-.30,.17,0),(-.24,.33,0),(-.145,.29,0)],.018,9,6); tube(m,[(-.12,.31,0),(-.05,.44,0),(.06,.43,0),(.12,.31,0)],.017,9,6)
def flowerpots():
    """two pots with a flower for every day"""
    lf=[mat(c,None,.6) for c in ('#6fa857','#5b9449','#86bb63')]
    def pot(x,z,s,c,fl,mid,seed):
        r=random.Random(seed); m=mat(c,'plaster',.8); lathe(m,[(0,0),(.14*s,0),(.185*s,.25*s),(.21*s,.25*s),(.21*s,.31*s),(.175*s,.31*s),(.17*s,.27*s),(0,.27*s)],(x,0,z),seg=24); C0=Vector((x,.46*s,z)); ball(mat('#4f8544',None,.9),.17*s,C0,(1,.85,1),u=12,v=8,vary=0)
        for i in range(37): t=(i+.5)/37; e=math.acos(1-1.55*t); a=i*2.4; d=Vector((math.cos(a)*math.sin(e),math.cos(e)*.85,math.sin(a)*math.sin(e))); leaf2(lf[i%3],C0+d*.13*s,d+Vector((0,.25,0)),.18*s,.095*s,vary=.25)
        for i in range(11):
            t=(i+.4)/11; e=math.acos(1-1.15*t); a=i*2.4+.6; d=Vector((math.cos(a)*math.sin(e),math.cos(e)*.9,math.sin(a)*math.sin(e))).normalized(); u=d.cross(Vector((.3,.1,1))).normalized(); v=d.cross(u); p=C0+d*.285*s; rod(lf[0],C0+d*.12*s,p,.006,4)
            for k in range(5): b=k/5*TAU; o=u*math.cos(b)+v*math.sin(b); ball(fl,.031*s,p+o*.034*s,(1,1,.75),u=6,v=3)
            ball(mid,.018*s,p+d*.022*s,u=8,v=5)
    pot(-.16,-.05,1.15,'#e8b06a',mat('#f4695c',None,.6),mat('#ffd23f',None,.6),2); pot(.23,.11,.86,'#7fb3c8',mat('#fffaf0',None,.6),mat('#f7b81c',None,.6),5)
def basket():
    """a hanging basket full of wattle"""
    r=random.Random(7); ye=YE(); lf=[mat(c,None,.55) for c in ('#6fa348','#5c9040','#86b558')]; bk=mat('#6b4a2f',None,.7); W=mat('#c9975c','thatch',.9); y=-.62
    ball(bk,.02,(0,-.01,0),u=8,v=6); [rod(bk,(0,-.01,0),(math.cos(a)*.24,y+.10,math.sin(a)*.24),.007,5) for a in (.5,.5+TAU/3,.5+2*TAU/3)]; lathe(W,[(0,-.15),(.10,-.145),(.19,-.08),(.24,.04),(.25,.09),(.235,.10),(.22,.05),(0,.05)],(0,y,0),seg=26); ring(W,.245,.02,(0,y+.09,0),(HP,0,0),u=30,v=7); ball(mat('#4f8544',None,.9),.20,(0,y+.09,0),(1,.6,1),u=12,v=7,vary=0)
    for i in range(26):
        t=(i+.5)/26; a=i*2.4; e=.2+1.5*t; d=Vector((math.cos(a)*math.sin(e),math.cos(e)*.55+.10,math.sin(a)*math.sin(e))); c=Vector((0,y+.11,0))+d*.16; b=c+d*.17+Vector((0,-.20*max(0,t-.45),0)); rod(lf[0],c,b,.006,4)
        for k in range(3): leaf2(lf[k],c.lerp(b,.3+.3*k),d+Vector((r.random()-.5,r.random()-.8,r.random()-.5))*1.2,.18,.060,vary=.25)
        bloom(r,ye,c.lerp(b,.8+.2*r.random()),.028,5)
