"""Roo: a tin shed in the red centre. A kangaroo boxes: here the bag hangs, and there is room.
One great piece stays (the owner, 26 Dec 2026: "Allow only 1 major signature piece on the room for each avatar's garage"); the rest is sold in the shop: tools/blender/furnish/from_homes.py"""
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
    for s in (-1,1): box(WD,1.6,.14,.05,(s*2.68,.07,-2.555),r=.015); box(WD,1.6,.09,.05,(s*2.68,1.02,-2.555),r=.015); box(WD,.05,.14,3.0,(s*3.49,.07,-1.05),r=.015); box(WD,.05,.09,3.0,(s*3.49,1.02,-1.05),r=.015)
    medals(-2.6,2.72,-2.5,mat('#a5673c','wood',.6),5,1.4)
    # THE GYM: the heavy bag
    group('bag'); lathe(rd,[(0,-1.62),(.2,-1.6),(.26,-1.54),(.265,-.55),(.24,-.5),(0,-.48)],(0,0,0),seg=28); [lathe(rdd,[(.268,y-.03),(.274,y-.02),(.274,y+.02),(.268,y+.03)],(0,0,0),seg=28) for y in (-.68,-1.44)]; lathe(wh,[(.268,-1.18),(.272,-1.17),(.272,-.95),(.268,-.94)],(0,0,0),seg=28); [box(mat('#d9dde2',None,.6),.15,.045,.012,(.05,-1.10+.0*q,.272),(0,.18,q),r=.004) for q in (.7,-.7)]
    [rod(st,(math.cos(a)*.2,-.5,math.sin(a)*.2),(0,-.16,0),.011,5) for a in (.5,2.1,3.7,5.2)]; ring(st,.045,.014,(0,-.12,0),u=14,v=6); rod(st,(0,-.08,0),(0,0,0),.014,6); group('room'); rod_box(WD,(2.36,top(2.36)-.12,-2.72),(2.36,top(2.36)-.05,-1.4),.16,.14); cyl(st,.05,.05,.05,(2.36,3.06,-1.93),seg=12)
    lantern((-1.4,3.15,-1.5),'#7a3218',1.42); lantern((1.85,3.1,-1.5),'#7a3218',1.0)
    turntable(mat('#d99b6b','wood',.6),mat('#7a3218','wood',.55),mat('#f2c230',None,.5),True); rug_round('#c8552b','#fbeedd','#2f6fc2')
    # the way out: a low bank of red earth with a track. It lies over the yard's own ground (yards.py), which is up to 8 cm high here and dark beneath it, and goes under it further out
    st=lambda a,b,x:(lambda k:k*k*(3-2*k))(min(1,max(0,(x-a)/(b-a)))); up=lambda x,z:-.05+.155*st(2.27,2.56,-z-.42*st(1.36,1.56,abs(x)))-.33*st(5.4,8.6,-z)+.012*math.sin(x*1.9)*math.sin(z*2.3)*st(2.7,3.4,-z)
    sheet(F,lambda u,v:(-9+18*u,up(-9+18*u,-2.27-7*v*v**.35),-2.27-7*v*v**.35),90,34,uvs=(18,7.6),vary=0)
    [sheet(mat('#b0613a','red',.95),lambda u,v,s=s:(s*.55+(-.16+.32*u)+.5*v*v,up(s*.55+.5*v*v,-2.75-5*v)+.006+.008*math.sin(math.pi*u),-2.75-5*v),4,26,uvs=(.3,7),vary=0) for s in (-1,1)]
    for i in range(16): x=(1 if i%2 else -1)*(1.5+3.4*rng.random()); z=-4.2-5.5*rng.random(); [leaf(mat(('#b3a552','#9d9a50')[i%2],None,.8),(x,up(x,z)-.03 if z>-6.4 else -.06,z),(math.cos(a)*.6,1,math.sin(a)*.6),.34+.2*rng.random(),.035,.3) for a in [q*TAU/11 for q in range(11)]]
    return dict(wide=True,floor='#c97b4e',sky=('#5fb2ea','#ffe9cf'),suncol='#ffe2b8',lamps=[(-1.4,3.10,-1.4,12,'#ffe0b0'),(1.85,3.05,-1.4,12,'#ffe0b0')],sun=3.5,air=1.1,pivot=dict(bag=(2.36,3.02,-2.28)),move=dict(bag=dict(sway=.05,pace=2.4,z=1)))
