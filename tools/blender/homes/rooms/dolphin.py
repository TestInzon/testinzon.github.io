"""Finn: a boathouse with its feet in the sea. A dolphin finds lunch by listening: a sonar desk, with knife and fork laid out.
The desk is the one great piece here (the owner, 26 Dec 2026: "Allow only 1 major signature piece on the room for each avatar's garage"). Oars, life ring and the crate
of tinned fish are sold in the shop now (tools/blender/furnish/). What makes the empty room friendly belongs to the house: white boards below, a blue rail, round windows to the sea."""
from kit import *
def fish(m,x,y,z,s,q=0,ey=None):
    P=[(.16,0),(.1,.055),(0,.075),(-.09,.03),(-.17,.075),(-.145,0),(-.17,-.075),(-.09,-.03),(0,-.075),(.1,-.055)]; plate(m,P,.012,(x,y,z),(0,0,q),s,sub=3,vary=0)
def make():
    W=mat('#a9d3ee','wood',.65); S=mat('#93c2e2','wood',.7); WH=mat('#fbfaf4','wood',.5,coat=.2); B=mat('#2f7fc2','wood',.5,coat=.2); F=mat('#d3ae7c','wood',.65); Y=mat('#f7c531',rough=.35,coat=.6); ROOF=mat('#e9f2f6','wood',.6)
    LOW=mat('#f4f7f6','wood',.6)
    floor_boards(F); hw=1.62; sp=1.62; ar=arch_hole(0,hw,sp,.62); eave,ridge=3.1,4.9; top=lambda x:ridge-(ridge-eave)*abs(x)/3.55
    # boards lying down, as on a boat shed
    n=15; h=.33
    xl=lambda y:hw+.05 if y<=sp else (hw+.05)*math.sqrt(max(0,1-((y-sp)/(hw*.62+.05))**2)); xe=lambda y:3.6 if y<=eave else max(.02,(ridge+.02-y)/(ridge-eave)*3.55)
    for i in range(n):
        y=h*i; y1=min(y+h-.010,ridge); tn=1+.09*(rng.random()*2-1)
        if y>=ridge-.05: continue
        if xl(y)<=.01: pc=[[(-xe(y),y),(xe(y),y),(xe(y1),y1),(-xe(y1),y1)]]
        else:
            ys=[y+(y1-y)*k/4 for k in range(5)]; pc=[[(-xe(y),y)]+[(-xl(v),v) for v in ys]+[(-xe(y1),y1)],[(xe(y1),y1)]+[(xl(v),v) for v in ys[::-1]]+[(xe(y),y)]]
        # a darker strip behind every joint, so that no daylight shows between two boards
        jt=mat('#7fb0d4','wood',.8) if i>2 else mat('#c9d3d6','wood',.8); v=y1+.005
        if v<ridge-.1:
            for a,b in ([(-xe(v),-xl(v)-.02),(xl(v)+.02,xe(v))] if xl(v)>.01 else [(-xe(v),xe(v))]): box(jt,b-a,.05,.088,((a+b)/2,v,-2.62),r=0,behind=True)
            if y<eave-.1:
                k=math.sqrt(max(0,.44*.44-(v-1.78)**2)); [box(jt,.088,.05,b-a,(s*3.55,v,-1.05-(a+b)/2),r=0,behind=True) for s in (-1,1) for a,b in ([(-1.54,-.30-k-.02),(-.30+k+.02,1.54)] if k else [(-1.54,1.54)])]
        for q in pc: plate(LOW if i<3 else W,q,.1,(0,0,-2.62),tone=tn)
        if y<eave-.1:
            # the side walls, each with a round window: the boards end where the glass begins
            wu,wv,wr=-.30,1.78,.44; cut=lambda v:math.sqrt(max(0,wr*wr-(v-wv)**2)); ys=[y+(y1-y)*k/6 for k in range(7)]
            sides=[[(-1.55,y),(1.55,y),(1.55,y1),(-1.55,y1)]] if y1<=wv-wr or y>=wv+wr else [[(-1.55,y)]+[(wu-cut(v),v) for v in ys]+[(-1.55,y1)],[(1.55,y1)]+[(wu+cut(v),v) for v in ys[::-1]]+[(1.55,y)]]
            for s in (-1,1):
                for q in sides: plate(LOW if i<3 else S,q,.1,(s*3.55,0,-1.05),(0,HP,0),tone=tn)
    # the rail where white meets blue, flat enough for a picture to hang over it, and the rings round the windows
    for s in (-1,1):
        box(B,1.66,.085,.03,(s*2.72,.99,-2.557),r=.012); box(B,.03,.085,3.08,(s*3.493,.99,-1.05),r=.012); box(B,1.66,.12,.03,(s*2.72,.06,-2.557),r=.012); box(B,.03,.12,3.08,(s*3.493,.06,-1.05),r=.012)
        for t in (3.485,3.615): ring(WH,.465,.05,(s*t,1.78,-.75),(0,HP,0),u=40,v=9)
        for k in range(8): ball(mat('#c98d3a',rough=.3,metal=.9),.02,(s*3.437,1.78+.465*math.sin(k*TAU/8+.39),-.75+.465*math.cos(k*TAU/8+.39)),u=8,v=6)
    # the arch of the boat door
    N=22; Pt=lambda k,r:(-math.cos(math.pi*k/N)*(hw+r),sp+math.sin(math.pi*k/N)*(hw*.62+r))
    for k in range(N): a,b,c,d=Pt(k,-.02),Pt(k+1,-.02),Pt(k+1,.24),Pt(k,.24); plate(WH,[a,b,c,d][::-1],.24,(0,0,-2.56),tone=1)
    for s in (-1,1): box(WH,.26,sp,.24,(s*(hw+.11),sp/2,-2.56),r=.02)
    a=math.atan2(ridge-eave,3.55); L=math.hypot(ridge-eave,3.55)+.35
    for s in (-1,1):
        for i in range(11): u=(i+.5)/11*L; plate_M(ROOF,[(-1.17,-L/22+.006),(1.17,-L/22+.006),(1.17,L/22-.006),(-1.17,L/22-.006)],.09,Matrix.Translation((s*u*math.cos(a),ridge+.06-u*math.sin(a),-1.5)) @ Matrix.Rotation(-s*a,4,'Z') @ Matrix.Rotation(HP,4,'X') @ Matrix.Rotation(HP,4,'Z'),tone=.94+.1*rng.random())
        for z in (-2.45,-.42): rod_box(B,(0,ridge-.02,z),(s*3.75,eave-.15,z),.18,.13)
    sun_tight(ROOF,ridge,eave); rod_box(B,(-3.5,3.12,-2.42),(3.5,3.12,-2.42),.16,.16)
    # the slipway goes down into it
    for i in range(18): box(mat('#c9a06c','old',.7),2.55,.08,.36,(0,-.0-.05*i,-2.8-.39*i),(.13,0,0),r=.014,vary=.16)
    for s in (-1,1):
        for z,d in ((-3.5,0),(-6.3,-.4)): rod(WH,(s*1.5,-2,z),(s*1.5,.75+d,z),.1,12); lathe(B,[(.105,.0),(.108,.02),(.108,.16),(.105,.18)],(s*1.5,.45+d,z),seg=14); ball(WH,.115,(s*1.5,.77+d,z),(1,.55,1),u=12,v=7)
        tube(mat('#f0e0bd','thatch',.95),[(s*1.5,.6,-3.5),(s*1.5,.1,-4.9),(s*1.5,.2,-6.3)],.035,7,5)
    medals(-2.62,2.72,-2.55,mat('#c9975c','wood',.6),5,1.4)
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
    turntable(mat('#eef4f7','wood',.5),mat('#2f7fc2','wood',.45),mat('#f7c531',None,.5),True); rug_round('#2f7fc2','#fffaf0','#f7c531')
    return dict(wide=True,floor='#d3ae7c',sky=('#5fb4ee','#cfeafa'),lamps=[(-1.35,3.10,-1.4,11,'#ffe3ae'),(1.8,2.9,-1.1,11,'#ffe3ae'),(2.42,1.66,-1.75,2.5,'#7dffb8')],sun=3.3,air=1.1,pivot=dict(sweep=(2.42,1.66,-2.28-.35+.125+.012)),move=dict(sweep=dict(turn=-.9)))
