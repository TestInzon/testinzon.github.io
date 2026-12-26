"""Finn: a boathouse with its feet in the sea. A dolphin finds lunch by listening: a sonar desk, with knife and fork laid out."""
from kit import *
def fish(m,x,y,z,s,q=0,ey=None):
    P=[(.16,0),(.1,.055),(0,.075),(-.09,.03),(-.17,.075),(-.145,0),(-.17,-.075),(-.09,-.03),(0,-.075),(.1,-.055)]; plate(m,P,.012,(x,y,z),(0,0,q),s,sub=3,vary=0)
def make():
    W=mat('#a9d3ee','wood',.65); S=mat('#93c2e2','wood',.7); WH=mat('#fbfaf4','wood',.5,coat=.2); B=mat('#2f7fc2','wood',.5,coat=.2); F=mat('#d3ae7c','wood',.65); Y=mat('#f7c531',rough=.35,coat=.6); ROOF=mat('#e9f2f6','wood',.6)
    floor_boards(F); hw=1.62; sp=1.62; ar=arch_hole(0,hw,sp,.62); eave,ridge=3.1,4.9; top=lambda x:ridge-(ridge-eave)*abs(x)/3.55
    # boards lying down, as on a boat shed
    n=15; h=.33
    xl=lambda y:hw+.05 if y<=sp else (hw+.05)*math.sqrt(max(0,1-((y-sp)/(hw*.62+.05))**2)); xe=lambda y:3.6 if y<=eave else max(.02,(ridge+.02-y)/(ridge-eave)*3.55)
    for i in range(n):
        y=h*i; y1=min(y+h-.012,ridge); tn=1+.09*(rng.random()*2-1)
        if y>=ridge-.05: continue
        if xl(y)<=.01: pc=[[(-xe(y),y),(xe(y),y),(xe(y1),y1),(-xe(y1),y1)]]
        else:
            ys=[y+(y1-y)*k/4 for k in range(5)]; pc=[[(-xe(y),y)]+[(-xl(v),v) for v in ys]+[(-xe(y1),y1)],[(xe(y1),y1)]+[(xl(v),v) for v in ys[::-1]]+[(xe(y),y)]]
        for q in pc: plate(W,q,.1,(0,0,-2.62),tone=tn)
        if y<eave-.1: [box_M(S,(3.1,h-.012,.1),Matrix.Translation((s*3.55,y+h/2,-1.05)) @ Matrix.Rotation(HP,4,'Y'),tone=tn) for s in (-1,1)]
    # the arch of the boat door
    N=22; Pt=lambda k,r:(-math.cos(math.pi*k/N)*(hw+r),sp+math.sin(math.pi*k/N)*(hw*.62+r))
    for k in range(N): a,b,c,d=Pt(k,-.02),Pt(k+1,-.02),Pt(k+1,.24),Pt(k,.24); plate(WH,[a,b,c,d][::-1],.24,(0,0,-2.56),tone=1)
    for s in (-1,1): box(WH,.26,sp,.24,(s*(hw+.11),sp/2,-2.56),r=.02)
    a=math.atan2(ridge-eave,3.55); L=math.hypot(ridge-eave,3.55)+.35
    for s in (-1,1):
        for i in range(11): u=(i+.5)/11*L; plate_M(ROOF,[(-1.17,-L/22+.006),(1.17,-L/22+.006),(1.17,L/22-.006),(-1.17,L/22-.006)],.09,Matrix.Translation((s*u*math.cos(a),ridge+.06-u*math.sin(a),-1.5)) @ Matrix.Rotation(-s*a,4,'Z') @ Matrix.Rotation(HP,4,'X') @ Matrix.Rotation(HP,4,'Z'),tone=.94+.1*rng.random())
        for z in (-2.45,-.42): rod_box(B,(0,ridge-.02,z),(s*3.75,eave-.15,z),.18,.13)
    sun_tight(ROOF,ridge,eave); rod_box(B,(-3.5,3.12,-2.42),(3.5,3.12,-2.42),.16,.16)
    # a ring to jump through hangs in the door, over the water; the slipway goes down into it
    for i in range(18): box(mat('#c9a06c','old',.7),2.55,.08,.36,(0,-.0-.05*i,-2.8-.39*i),(.13,0,0),r=.014,vary=.16)
    for s in (-1,1):
        for z,d in ((-3.5,0),(-6.3,-.4)): rod(WH,(s*1.5,-2,z),(s*1.5,.75+d,z),.1,12); lathe(B,[(.105,.0),(.108,.02),(.108,.16),(.105,.18)],(s*1.5,.45+d,z),seg=14); ball(WH,.115,(s*1.5,.77+d,z),(1,.55,1),u=12,v=7)
        tube(mat('#f0e0bd','thatch',.95),[(s*1.5,.6,-3.5),(s*1.5,.1,-4.9),(s*1.5,.2,-6.3)],.035,7,5)
    medals(-2.62,2.72,-2.55,mat('#c9975c','wood',.6),5,1.4)
    # left: oars, a ring, and a crate of tinned fish
    O=mat('#d9ab6c','wood',.55)
    group('x-oars')   # loose: can be left out (sold as a furnishing)
    for s,c in ((1,'#f7c531'),(-1,'#2f7fc2')): rod(O,(-2.62-s*.38,.62,-2.46),(-2.62+s*.27,2.0,-2.46+.02*s),.028,8); ball(mat(c,rough=.4,coat=.4),1,(-2.62+s*.34,2.16,-2.46+.02*s),(.10,.27,.025),(0,0,-s*.44),u=16,v=10)
    group('room')
    ring(mat('#e8414f',None,.55),.3,.085,(-2.62,1.35,-2.36),u=34,v=10); [ring(mat('#ffffff',None,.55),.3,.088,(-2.62,1.35,-2.36),(0,0,q),u=7,v=10,arc=.7) for q in (.44,.44+HP,.44+math.pi,.44-HP)]
    group('x-tins')   # loose: can be left out (sold as a furnishing)
    CR=mat('#c79a63','wood',.7); cx,cz=-2.95,-1.7; [box(CR,.74,.17,.05,(cx,.1+.2*k,cz+.31),r=.012) for k in range(3)]; [box(CR,.05,.17,.6,(cx+.35,.1+.2*k,cz),r=.012) for k in range(3)]; [box(mat('#a67c4a','wood',.7),.09,.6,.07,(cx+a_*.33,.3,cz+.32),r=.012) for a_ in (-1,1)]; box(CR,.7,.05,.56,(cx,.5,cz),r=.01)
    tins=('#ee5f52','#f7c531','#35b5a5')
    for i,(a_,b_) in enumerate(((-.2,0),(.02,0),(.24,0),(-.09,1),(.13,1))): c=mat(tins[i%3],rough=.35,coat=.5); st=mat('#d5dae1',rough=.25,metal=.95); y=.525+.17*b_; lathe(st,[(0,.0),(.105,0),(.11,.01),(.11,.02)],(cx+a_,y,cz+.12),seg=20); lathe(c,[(.107,.02),(.107,.14)],(cx+a_,y,cz+.12),seg=20); lathe(st,[(.11,.14),(.11,.155),(.1,.16),(0,.152)],(cx+a_,y,cz+.12),seg=20); fish(mat('#fffaf0',None,.5),cx+a_,y+.08,cz+.12+.108,.42)
    group('room')
    # THE SONAR DESK: a round green screen that has found lunch, headphones, and a table laid
    M_=mat('#33536f',rough=.4,coat=.35); M2=mat('#e6ecef',rough=.35,coat=.4); dx,dz=2.55,-2.28
    # the screen stands upright, and what is drawn on it lies in front of the glass, one thin layer after another: glass, sweep, rings and lines, fish.
    # (It leaned once, and the lines sank into it below the middle; python sunk.py finds that kind.)
    box(M_,1.5,.92,.5,(dx,.46,dz),r=.05,seg=3); box(M2,1.6,.07,.6,(dx,.95,dz+.03),r=.025,seg=2); box(M_,1.08,1.20,.34,(dx-.13,1.58,dz-.06),r=.09,seg=3)
    sx,sy,sz=dx-.13,1.66,dz+.125; ring(M2,.45,.055,(sx,sy,sz),u=44,v=9); cyl(mat('#0c3a2c',rough=.2,glow=.5),.44,.44,.02,(sx,sy,sz-.005),(HP,0,0),seg=44,vary=0); g1=mat('#39c98a',glow=.9); R_=.392
    [ring(g1,r_,.007,(sx,sy,sz+.017),u=40,v=6,flat=.5,vary=0) for r_ in (.13,.255,.38)]; [rod(g1,(sx-a_*R_,sy-b_*R_,sz+.017),(sx+a_*R_,sy+b_*R_,sz+.017),.005,6,vary=0) for a_,b_ in ((1,0),(0,1))]
    g2=mat('#c9ffd9',glow=2.2); fish(g2,sx+.17,sy+.17,sz+.027,.9,.25); fish(g2,sx-.2,sy+.08,sz+.027,.7,-.3); fish(g2,sx+.06,sy-.2,sz+.027,.75,math.pi+.2)
    # (the sweep turns)
    group('sweep'); m=mat('#7dffb8',glow=1.3)
    for i in range(7): a0=HP-.09*i; a1=a0-.092; bm=bmesh.new(); bm.faces.new([bm.verts.new((0,0,0)),bm.verts.new((math.cos(a1)*.392,math.sin(a1)*.392,0)),bm.verts.new((math.cos(a0)*.392,math.sin(a0)*.392,0))]); pour(bm,mat(mix('#7dffb8','#0f4a37',i/7),glow=1.3-1.0*i/7),smooth=False,vary=0)
    group('room')
    kn=mat('#23303c',rough=.45); [ (cyl(kn,.045,.05,.05,(sx-.33+.165*i,1.078,dz+.13),(HP,0,0),seg=16),box(M2,.008,.035,.008,(sx-.33+.165*i+.012*(i-1),1.086,dz+.16),(0,0,.5*(i-2)),r=0)) for i in range(5)]; [ball(mat(c,glow=2),.022,(sx+(.43,.365,.43)[i],(2.09,2.09,2.02)[i],dz+.113),u=9,v=7) for i,c in enumerate(('#ff6a5c','#ffd54a','#6be58f'))]
    # headphones on a hook, big enough for a melon
    hx,hy,hz=3.24,1.92,-2.42; rod(WH,(hx,hy+.3,-2.6),(hx,hy+.3,-2.34),.03,8); ring(kn,.25,.03,(hx,hy,hz),u=24,v=8,arc=math.pi,flat=1.6); [ (lathe(kn,[(0,-.05),(.12,-.05),(.135,-.02),(.135,.03),(.1,.06),(0,.06)],(hx+s*.25,hy-.08,hz),(0,0,-s*HP),seg=22),lathe(Y,[(.0,.062),(.075,.062),(.08,.05)],(hx+s*.25,hy-.08,hz),(0,0,-s*HP),seg=20)) for s in (-1,1)]; tube(kn,[(hx-.25,hy-.2,hz),(hx-.19,hy-.42,hz+.02),(hx-.12,hy-.66,hz+.04),(hx-.18,hy-.77,hz+.05),(hx-.3,hy-.74,hz+.05)],.013,6,6)
    # lunch: plate, knife, fork, a napkin, half a lemon
    st=mat('#dfe5ea',rough=.18,metal=.95); X,Z_=3.02,-2.12; lathe(mat('#ffffff',rough=.2,coat=.8),[(0,.006),(.09,.004),(.155,.03),(.16,.036),(.09,.016),(0,.018)],(X,.985,Z_),seg=28); lathe(mat('#2f7fc2',rough=.3,coat=.6),[(.128,.031),(.14,.034)],(X,.985,Z_),seg=28)
    lathe(mat('#ffd633',rough=.5),[(0,-.045),(.04,-.03),(.055,0),(0,0)],(X,1.05,Z_),(.5,0,0),seg=16); rod(st,(X+.21,.995,Z_+.1),(X+.21,.995,Z_-.12),.010,5); [rod(st,(X-.2+.016*q,.995,Z_+.03),(X-.2+.016*q,.995,Z_-.035),.0045,4) for q in (-1,0,1)]; rod(st,(X-.2,.995,Z_+.14),(X-.2,.995,Z_+.03),.009,5)
    lantern((-1.35,3.15,-1.5),'#2f7fc2',1.0); lantern((1.8,2.95,-1.2),'#2f7fc2',1.0)
    [ball(mat('#ffd9c7',rough=.4,coat=.3),.055,(3.05+math.sin(i*.34)*.14,.05+math.cos(i*.34)*.11,.75),(.72,2.0,.7),(0,0,-i*.34),u=10,v=7) for i in range(-3,4)]
    turntable(mat('#eef4f7','wood',.5),mat('#2f7fc2','wood',.45),mat('#f7c531',None,.5),True); rug_round('#2f7fc2','#fffaf0','#f7c531')
    group('far'); Yy=seaview('#1a78c2',-.95,-8,1.45,rough=.4); hills('#4f9f70',-72,Yy(-72)+.4,1.4,2,4,150,haze=.15)
    # the hoop out at sea, and a ball for the nose
    z=-15; y=Yy(z); [rod(WH,(q,y-1,z),(q,y+3.9,z),.09,9) for q in (-1.55,1.15)]; rod(WH,(-1.7,y+3.9,z),(1.3,y+3.9,z),.08,9); ring(Y,.78,.1,(-.2,y+2.75,z),u=36,v=9); [ring(mat('#ee5f52',None,.5),.78,.104,(-.2,y+2.75,z),(0,0,q),u=6,v=9,arc=.52) for q in [k*TAU/6 for k in range(6)]]; rod(WH,(-.2,y+3.5,z),(-.2,y+3.9,z),.03,6)
    for k in range(6): lathe(mat(('#ffffff','#ee5f52','#f7c531')[k%3],None,.4),[(.42*math.sin(t),-.42*math.cos(t)) for t in [i/8*math.pi for i in range(9)]],(2.1,Yy(-13)+.3,-13),(.3,k*TAU/6,.4),seg=4,arc=TAU/6)
    puff(-4,2.2,-78,3.2); puff(6,5,-79,4); puff(-14,13,-78,4); puff(17,14,-78,5)
    return dict(floor='#d3ae7c',sky=('#5fb4ee','#cfeafa'),lamps=[(-1.35,3.10,-1.4,11,'#ffe3ae'),(1.8,2.9,-1.1,11,'#ffe3ae'),(2.42,1.66,-1.75,2.5,'#7dffb8')],sun=3.3,air=1.1,pivot=dict(sweep=(2.42,1.66,-2.28-.35+.125+.012)),move=dict(sweep=dict(turn=-.9)))
