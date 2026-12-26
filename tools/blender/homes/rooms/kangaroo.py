"""Roo: a tin shed in the red centre. A kangaroo boxes: here with gloves, a bag, a bell and the belt."""
from kit import *
def tin(m,x0,x1,y0,top,z,hole=lambda x:None,M=None,p=.13,d=.035,**k):
    """corrugated iron: one long wave"""
    n=round((x1-x0)/p)*6; W_=[]
    for i in range(n+1): x=x0+(x1-x0)*i/n; W_.append((x,z+d*math.sin(i/6*TAU)))
    bm=bmesh.new(); 
    def strip(lo,hi,a,b):
        L=[]; 
        for i in range(a,b+1): x,q=W_[i]; L.append((bm.verts.new((x,lo(x),q)),bm.verts.new((x,hi(x),q))))
        for A,B in zip(L,L[1:]): bm.faces.new((A[0],B[0],B[1],A[1]))
    H=[hole(x) for x,_ in W_]; q=[i for i,h in enumerate(H) if h]
    if not q: strip(lambda x:y0,top,0,n)
    else: strip(lambda x:y0,top,0,min(q)); strip(lambda x:(hole(x) or (0,H[min(q)][1]))[1],top,min(q),max(q)); strip(lambda x:y0,top,max(q),n)
    pour(bm,m,M,smooth=True,along=1,**k)
def make():
    TIN=mat('#c4705a','rust',.55,metal=.25); T2=mat('#b5624d','rust',.55,metal=.25); F=mat('#c97b4e','red',.95); WD=mat('#7f4a2c','old',.8); st=mat('#c9d0d8',rough=.3,metal=.9); gal=mat('#aeb8c2','rust',.4,metal=.6); rd=mat('#d2342f','leather',.38,coat=.4); rdd=mat('#b0231f','leather',.4,coat=.4); wh=mat('#fffaf0','leather',.5); bk=mat('#23262d',None,.6); bl=mat('#2f6fc2',None,.45,coat=.3)
    sheet(F,lambda u,v:(-4.6+9.2*u,.012*math.sin(u*37)*math.sin(v*21)-.01,-3.2+7.6*v),40,30,uvs=(9.2,7.6),vary=0)
    # the shed: iron walls, a skillion roof, a door that rolls up
    top=lambda x:4.3-.16*(x+3.6); hw0,hw1,dh=-1.62,1.62,2.72
    tin(TIN,-3.6,3.6,0,top,-2.62,lambda x:(0,dh) if hw0<x<hw1 else None,vary=0)
    for s in (-1,1): tin(T2,-2.6,.5,0,lambda x:3.55 if s<0 else 2.7,0,M=Matrix.Translation((s*3.56,0,0)) @ Matrix.Rotation(-HP,4,'Y'),vary=0)
    [box(WD,.2,dh+.1,.2,(x,dh/2,-2.5),r=.02) for x in (hw0-.05,hw1+.05)]; box(WD,hw1-hw0+.6,.24,.22,(0,dh+.12,-2.5),r=.02); cyl(gal,.24,.24,3.3,(0,dh+.38,-2.36),(0,0,HP),seg=20); [cyl(st,.27,.27,.05,(s*1.68,dh+.38,-2.36),(0,0,HP),seg=20) for s in (-1,1)]; sheet(gal,lambda u,v:(-1.52+3.04*u,dh+.14-.26*v+.0,-2.13-.03*math.sin(v*18)),2,14,vary=0); box(bk,3.06,.05,.05,(0,dh-.13,-2.13),r=.01)
    for x in (-3.4,-1.2,1.2,3.4): rod_box(WD,(x,top(x)+.02,-2.7),(x,top(x)+.1,-.35),.18,.14)
    tin(gal,-3.9,3.9,0,lambda x:2.5,0,M=Matrix.Translation((0,4.42,-.3)) @ Matrix.Rotation(-math.atan(.16),4,'Z') @ Matrix.Rotation(-HP-.03,4,'X'),vary=0); rod_box(WD,(-3.8,top(-3.8)+.06,-.42),(3.8,top(3.8)+.06,-.42),.2,.12)
    medals(-2.6,2.72,-2.5,mat('#a5673c','wood',.6),5,1.4)
    # THE GYM: the heavy bag
    group('bag'); lathe(rd,[(0,-1.62),(.2,-1.6),(.26,-1.54),(.265,-.55),(.24,-.5),(0,-.48)],(0,0,0),seg=28); [lathe(rdd,[(.268,y-.03),(.274,y-.02),(.274,y+.02),(.268,y+.03)],(0,0,0),seg=28) for y in (-.68,-1.44)]; lathe(wh,[(.268,-1.18),(.272,-1.17),(.272,-.95),(.268,-.94)],(0,0,0),seg=28); [box(mat('#d9dde2',None,.6),.15,.045,.012,(.05,-1.10+.0*q,.272),(0,.18,q),r=.004) for q in (.7,-.7)]
    [rod(st,(math.cos(a)*.2,-.5,math.sin(a)*.2),(0,-.16,0),.011,5) for a in (.5,2.1,3.7,5.2)]; ring(st,.045,.014,(0,-.12,0),u=14,v=6); rod(st,(0,-.08,0),(0,0,0),.014,6); group('room'); rod_box(WD,(2.36,top(2.36)-.12,-2.72),(2.36,top(2.36)-.05,-1.4),.16,.14); cyl(st,.05,.05,.05,(2.36,3.06,-1.93),seg=12)
    # gloves on their nail, a towel
    def glove(x,y,z,s,q): 
        M=T((x,y,z),(0,0,q),(s,1,1)); P=lambda p:(M @ Vector(p))[:]
        ball(rd,1,P((0,-.17,.02)),(.135,.165,.115),(0,0,q),u=20,v=13); ball(rd,1,P((.115,-.10,.055)),(.052,.10,.06),(0,0,q-s*.35),u=14,v=9); tube(wh,[P((0,.0,0)),P((0,.14,0))],lambda t:.085+.012*t,16,1); [rod(mat('#c9c3b6',None,.8),P((-.035,.03+.035*k,.093)),P((.035,.05+.035*k,.093)),.006,4) for k in range(3)]
    glove(2.98,1.72,-2.36,1,.18); glove(3.24,1.60,-2.32,-1,-.12); rod(st,(3.1,2.08,-2.62),(3.1,2.08,-2.4),.018,6); [tube(wh,[(3.1,2.08,-2.42),(3.05-.05*(1-k),1.98,-2.4),((2.98,1.86,-2.36) if k==0 else (3.23,1.74,-2.32))],.009,4,4) for k in (0,1)]
    # the belt, in gold, over it all
    g=mat('#e9b02c',rough=.22,metal=.95); bx,by,bz=2.98,2.52,-2.44; belt=mat('#8f1d22','leather',.5,coat=.3); sheet(belt,lambda u,v:(bx-.52+1.04*u,by-.105+.21*v-.05*(2*u-1)**2,bz+.05-.09*(2*u-1)**2),16,2,vary=0); lathe(g,[(.19,0),(.18,.03),(.15,.03),(.145,.02),(0,.03)],(bx,by,bz+.05),(HP,0,0),seg=28); [lathe(g,[(.085,0),(.08,.022),(0,.028)],(bx+s*.31,by-.018,bz+.035),(HP,0,0),seg=18) for s in (-1,1)]; star=[(math.sin(k*TAU/10)*(.10 if k%2==0 else .045),math.cos(k*TAU/10)*(.10 if k%2==0 else .045)) for k in range(10)]; plate(mat('#c22f2a',rough=.3,coat=.7),star,.02,(bx,by,bz+.09),vary=0)
    # one corner of the ring: post, pads, three ropes, a stool and the bell
    px,pz=-2.02,-2.2; cyl(bk,.055,.055,1.62,(px,.81,pz),seg=14); ball(g,.07,(px,1.66,pz),u=14,v=9)
    for y,c in ((.5,'#ffffff'),(.92,'#d2342f'),(1.34,'#2f6fc2')): m=mat(c,'cord',.85); tube(m,[(px,y,pz),(px-.75,y-.02,pz+.05),(-3.5,y,pz+.02)],.034,8,4); tube(m,[(px-.02,y,pz),(-2.4,y-.015,-1.6),(-3.05,y,-.75),(-3.5,y,-.3)],.034,8,4); box(rd if c!='#ffffff' else wh,.17,.2,.17,(px-.05,y,pz+.05),(0,.785,0),r=.04,seg=2)
    group('x-stool')   # loose: can be left out (sold as a furnishing)
    cyl(st,.03,.03,.42,(-2.85,.22,-1.68),seg=10); [rod(st,(-2.85,.18,-1.68),(-2.85+math.cos(a)*.2,.01,-1.68+math.sin(a)*.2),.018,6) for a in (.4,1.97,3.54,5.1)]; lathe(bl,[(0,-.04),(.19,-.04),(.21,0),(.2,.04),(0,.05)],(-2.85,.46,-1.68),seg=22); tube(mat('#fffaf0','knit',.95),[(-2.98,.52,-1.56),(-2.85,.55,-1.55),(-2.72,.52,-1.52),(-2.68,.36,-1.47),(-2.69,.2,-1.46)],.05,7,4,flat=.4)
    group('room')
    lathe(g,[(0,.06),(.06,.055),(.13,.025),(.15,0),(.14,-.005)],(-2.62,1.92,-2.5),(HP,0,0),seg=24); box(WD,.4,.46,.05,(-2.62,1.95,-2.54),r=.012); ball(g,.03,(-2.62,1.92,-2.43),u=10,v=7); rod(st,(-2.62,2.12,-2.48),(-2.62,1.99,-2.42),.012,5); tube(mat('#e3c38a','thatch',.9),[(-2.62,1.86,-2.44),(-2.6,1.7,-2.42),(-2.64,1.55,-2.42)],.012,5,3)
    # weights
    group('x-weights')   # loose: can be left out (sold as a furnishing)
    for x,z,q in ((3.28,-1.2,.3),(-3.2,-.05,-.3)): d=Vector((math.cos(q),0,-math.sin(q))); c=Vector((x,.11,z)); rod(st,c-d*.2,c+d*.2,.022,7); [cyl(bk,.105,.105,.09,(c+d*s*.17)[:],(0,q,HP),seg=8,bev=.015) for s in (-1,1)]
    group('room')
    lantern((-1.4,3.15,-1.5),'#7a3218',1.1); lantern((1.85,3.1,-1.5),'#7a3218',1.0)
    turntable(mat('#d99b6b','wood',.6),mat('#7a3218','wood',.55),mat('#f2c230',None,.5),True); rug_round('#c8552b','#fbeedd','#2f6fc2')
    # the way out: red earth, a track, posts
    sheet(F,lambda u,v:(-9+18*u,-.012-.22*v+.03*math.sin(u*60)*math.sin(v*25),-3.1-6.4*v),50,16,uvs=(18,7.6),vary=0); [sheet(mat('#b0613a','red',.95),lambda u,v,s=s:(s*.55+(-.16+.32*u)+.5*v*v,.035-.22*v,-2.75-6.7*v),2,18,uvs=(.3,7),vary=0) for s in (-1,1)]
    for i in range(16): x=(1 if i%2 else -1)*(1.5+3.4*rng.random()); z=-4.2-5.5*rng.random(); [leaf(mat(('#b3a552','#9d9a50')[i%2],None,.8),(x,-.1,z),(math.cos(a)*.6,1,math.sin(a)*.6),.34+.2*rng.random(),.035,.3) for a in [q*TAU/11 for q in range(11)]]
    group('far'); Y=lambda z:-.25-5.2*(-z-10)/60; sheet(mat('#c4683c','red',.95),lambda u,v:((u-.5)*170,Y(-10-60*v),-10-60*v),30,8,vary=0)
    m1=mat(mix('#c4562f','#ffd9b5',.18),'soil',.95); lathe(m1,[(9.5,-3),(8.8,-.2),(8.0,1.1),(7.4,1.9),(6.2,2.35),(0,2.5)],(6.5,Y(-62)+.3,-62),seg=40,scl=(1.2,1.5,.7),vary=0,sharp=0); hills(mix('#b5664a','#ffd9b5',.3),-76,Y(-70)+.8,.7,3,4,170)
    # a windmill for the bore, and its tank
    x,z=-1.35,-17; y=Y(z)-.1; k0=.78; tw=mat('#8b94a1',rough=.5,metal=.6); [rod(tw,(x+a*.5,y,z+b*.4),(x+a*.07,y+2.2,z+b*.06),.05,5) for a in (-1,1) for b in (-1,1)]; [rod(tw,(x-.38+.1*k,y+.6+.5*k,z+.3),(x+.38-.1*k,y+.6+.5*k,z+.3),.035,5) for k in range(3)]
    for i in range(14): a=i/14*TAU; box(mat('#e3e7ec' if i%2 else '#c8552b',rough=.5),.22,.66,.03,(x+math.sin(a)*.54,y+2.3+math.cos(a)*.54,z+.35),(0,.4,-a),r=0)
    plate(mat('#c8552b',rough=.5),[(.2,-.05),(1.1,-.27),(1.1,.27),(.2,.05)],.04,(x,y+2.3,z-.2)); [ring(gal,.8,.105,(1.55,Y(-15)+.08+.2*k,-15),(HP,0,0),u=30,v=7) for k in range(5)]; lathe(gal,[(.8,0),(.8,1.0),(0,1.28)],(1.55,Y(-15),-15),seg=30); r=random.Random(4)
    for i in range(56): x=-16+32*r.random(); z=-12-26*r.random(); tuft(mat(r.choice(('#a9a24e','#8d9a4a','#b8b069')),None,.8),(x,Y(z)+.1,z),.34,26,.34,.06,(1.2,.7,1),up=.8)
    puff(-5,1.4,-90,2.4); puff(9,3.5,-90,3)
    return dict(floor='#c97b4e',sky=('#5fb2ea','#ffe9cf'),suncol='#ffe2b8',lamps=[(-1.4,3.10,-1.4,12,'#ffe0b0'),(1.85,3.05,-1.4,12,'#ffe0b0')],sun=3.5,air=1.1,pivot=dict(bag=(2.36,3.02,-2.28)),move=dict(bag=dict(sway=.05,pace=2.4,z=1)))
