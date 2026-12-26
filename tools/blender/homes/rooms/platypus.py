"""Paddy: a stone boathouse by the river, half of it a dive shop. A platypus spends the day under water: here with the full kit."""
from kit import *
def tank(x,y,z,col,s=1):
    m=mat(col,rough=.28,coat=.7); st=mat('#d5dae1',rough=.2,metal=.95); bk=mat('#23262d',None,.6)
    lathe(m,[(0,0),(.13,.01),(.155,.05),(.155,.72),(.13,.82),(.06,.88),(.05,.9)],(x,y,z),scl=s,seg=22); lathe(bk,[(.165,0),(.165,.13),(.158,.14)],(x,y,z),scl=s,seg=22); cyl(st,.035,.035,.1,(x,y+.94*s,z),seg=12,scl=s); rod(bk,(x-.09*s,y+.97*s,z),(x+.09*s,y+.97*s,z),.026*s,8)
    for q in (.28,.58): lathe(bk,[(.16,-.03),(.163,-.02),(.163,.02),(.16,.03)],(x,y+q*s,z),scl=s,seg=22)
    cyl(mat('#fffaf0',None,.5),.16*s,.16*s,.14*s,(x,y+.43*s,z),seg=22,bev=0,cap=False)
def make():
    ST=mat('#a9aaa2','stone',.9); MO=mat('#6f6c62','stone',.95); S=mat('#97988f','stone',.9); WD=mat('#8a5a34','old',.75); F=mat('#a87a4e','old',.75); BL=mat('#3b7fa6','wood',.55); Y=mat('#f2c230',rough=.35,coat=.5)
    floor_boards(F); ar=arch_hole(-.05,1.5,1.35,.92); top=lambda x:4.35
    masonry(ST,-3.6,3.6,-2.62,top,arch_hole(-.05,1.66,1.35,.95),mortar=None,seed=5); boards(MO,-3.6,3.6,-2.7,top,ar,w=.3,gap=0,d=.16,vary=0,behind=True); archstones(mat('#c3bfae','stone',.9),-.05,1.5,1.35,-2.5,13,.32,.4,rise=.92)
    for s in (-1,1): masonry(S,-2.6,.5,0,lambda x:3.3,lambda x:None,M=Matrix.Translation((s*3.6,0,0)) @ Matrix.Rotation(-HP,4,'Y'),seed=8+s); boards(MO,-2.6,.5,0,lambda x:3.3,M=Matrix.Translation((s*3.66,0,0)) @ Matrix.Rotation(-HP,4,'Y'),w=.6,gap=0,vary=0,behind=True)
    # beams and a boarded ceiling
    for x in (-2.9,-1.0,1.0,2.9): rod_box(WD,(x,4.3,-2.75),(x,4.42,-.4),.2,.18)
    rod_box(WD,(-3.8,4.24,-2.5),(3.8,4.24,-2.5),.22,.2); rod_box(BL,(-3.9,4.5,-.45),(3.9,4.5,-.45),.3,.16)
    for i in range(20): box(mat('#9c6b40','old',.8),.37,.06,2.4,(-3.7+.39*i,4.56,-1.6),r=.01)
    # the slipway into the river, with rails for a boat (or a car)
    for i in range(15): box(mat('#b58a5c','old',.75),2.5,.08,.36,(-.05,.0-.055*i,-2.8-.39*i),(.14,0,0),r=.014,vary=.18)
    for s in (-1,1): rod_box(mat('#7d8794',rough=.4,metal=.8),(-.05+s*.8,.07,-2.75),(-.05+s*.8,-.75,-8.4),.05,.07); rod(WD,(-.05+s*1.4,-1.6,-3.6),(-.05+s*1.4,.95,-3.6),.1,10); rod(WD,(-.05+s*1.42,-1.8,-6.2),(-.05+s*1.42,.45,-6.2),.1,10); tube(mat('#d9bf8f','thatch',.95),[(-.05+s*1.4,.8,-3.6),(-.05+s*1.41,.35,-4.9),(-.05+s*1.42,.3,-6.2)],.035,7,5)
    ring(mat('#e8414f',None,.6),.2,.065,(1.36,.5,-3.48),u=26,v=9); [ring(mat('#ffffff',None,.6),.2,.068,(1.36,.5,-3.48),(0,0,a),u=5,v=9,arc=.6) for a in (0,HP,math.pi,-HP)]
    medals(-2.6,2.72,-2.5,mat('#8a5a34','wood',.6),5,1.4)
    # a round window under the water line: fish look in
    x,y,z=-2.62,1.62,-2.5; br=mat('#c98d3a',rough=.3,metal=.9); cyl(mat('#1f8f9f',glow=.75,rough=.3),.4,.4,.02,(x,y,z-.02),(HP,0,0),seg=32); ring(br,.44,.07,(x,y,z+.04),u=34,v=8); [ball(br,.026,(x+math.cos(a)*.44,y+math.sin(a)*.44,z+.105),u=7,v=5) for a in [i/8*TAU+.2 for i in range(8)]]
    for fx,fy,s,c in ((-.13,.08,1,'#ffb038'),(.14,-.10,.8,'#ff7d5c'),(.12,.2,.55,'#ffe27a')): f=mat(c,glow=.5); ball(f,.085*s,(x+fx,y+fy,z+.015),(1.25,.75,.15),u=14,v=9,vary=0); plate(f,[(0,0),(-.07,.05),(-.055,0),(-.07,-.05)],.01,(x+fx-.09*s,y+fy,z+.015),scl=s,vary=0); ball(mat('#1f2a33',None,.5),.013*s,(x+fx+.055*s,y+fy+.015*s,z+.03),u=6,v=5)
    for i in range(4): tube(mat('#2f8f5a',glow=.25),[(x-.3+.2*i,y-.36+.08*abs(i-1.5),z+.0),(x-.26+.2*i,y-.2,z+.012),(x-.3+.2*i,y-.05-.05*(i%2),z+.0)],lambda t:.022*(1-.7*t),5,4)
    # THE KIT: a wet suit on a hanger (with room for a flat tail), two tanks, flippers, a mask, and the helmet of the good old days
    bk=mat('#4b5768','cord',.85); tl=mat('#27a7a0','cord',.8); st=mat('#d5dae1',rough=.2,metal=.95); hx,hz=2.98,-2.42
    rod(WD,(1.86,2.62,-2.36),(3.55,2.62,-2.36),.045,10); [rod(WD,(x,2.62,-2.36),(x,2.72,-2.6),.04,8) for x in (1.92,3.5)]
    tube(st,[(hx,2.7,hz+.06),(hx+.045,2.66,hz+.06),(hx,2.6,hz+.06),(hx,2.5,hz+.03)],.012,6,5); tube(WD,[(hx-.26,2.38,hz),(hx,2.5,hz),(hx+.26,2.38,hz)],.025,7,4)
    lathe(bk,[(.0,1.02),(.09,1.0),(.13,.96),(.27,.86),(.30,.7),(.29,.35),(.33,.12),(.30,.0),(.0,-.02)],(hx,1.42,hz),scl=(1,1,.5),seg=26); lathe(tl,[(.302,.42),(.306,.44),(.306,.62),(.304,.64)],(hx,1.42,hz),scl=(1,1,.52),seg=26)
    for s in (-1,1): tube(bk,[(hx+s*.22,2.26,hz),(hx+s*.36,2.1,hz),(hx+s*.42,1.86,hz+.02)],lambda t:.085-.02*t,10,4,flat=.8); lathe(tl,[(.075,0),(.078,.03),(.075,.06)],(hx+s*.425,1.84,hz+.02),(0,0,s*.2),seg=14); tube(bk,[(hx+s*.15,1.46,hz),(hx+s*.17,1.2,hz),(hx+s*.18,1.05,hz+.01)],lambda t:.12-.02*t,12,3,flat=.8); lathe(tl,[(.103,0),(.106,.03),(.103,.06)],(hx+s*.18,1.03,hz+.01),scl=(1,1,.8),seg=14)
    tube(mat('#f2c230',None,.5),[(hx,1.42+h,hz+d) for h,d in ((.12,.172),(.35,.155),(.42,.163),(.63,.165),(.70,.157),(.86,.142),(.96,.073))],.012,6,1)   # the zip goes over the belly and the belt
    for q,c in ((2.02,'#f2c230'),(2.38,'#e8574d')): tank(q,1.02,-2.32,c,.98)
    sh=mat('#8a5a34','wood',.65); box(sh,1.0,.06,.42,(2.2,.99,-2.36),r=.015); [box(sh,.06,1.0,.36,(q,.48,-2.38),r=.015) for q in (1.76,2.64)]; box(sh,.86,.05,.36,(2.2,.45,-2.38),r=.012)
    tube(mat('#23262d',None,.6),[(2.02,1.93,-2.25),(2.2,2.05,-2.1),(2.24,1.75,-2.08),(2.2,1.5,-2.11)],.018,6,6); lathe(mat('#23262d',None,.5),[(0,-.03),(.055,-.03),(.06,.02),(0,.035)],(2.2,1.45,-2.1),(HP,0,0),seg=16)
    fl=mat('#27a7a0',rough=.5,coat=.3)
    group('x-flippers')   # loose: can be left out (sold as a furnishing)
    for s in (-1,1): plate(fl,[(-.05,0),(.05,0),(.075,.2),(.13,.46),(.06,.5),(0,.47),(-.06,.5),(-.13,.46),(-.075,.2)],.03,(2.2+s*.17,.5,-2.16),(-.12,0,s*.05),sub=3); ball(mat('#1c7f7a',None,.5),.07,(2.2+s*.165,.52,-2.13),(.9,1.1,.8),u=12,v=8)
    group('room')
    # the copper helmet on its barrel
    cx,cz=-2.95,-1.65; WB=mat('#9a6a3c','wood',.7); lathe(WB,[(.26,0),(.33,.24),(.34,.4),(.33,.56),(.26,.8),(0,.8)],(cx,0,cz),seg=22); [lathe(mat('#5b636f',rough=.4,metal=.8),[(r,-.025),(r+.012,-.02),(r+.012,.02),(r,.025)],(cx,h,cz),seg=22) for r,h in ((.297,.13),(.297,.67))]
    cu=mat('#d08a4e',rough=.25,metal=.95); hy=1.18; ball(cu,.25,(cx,hy,cz),(1,1.05,1),u=26,v=16); lathe(cu,[(.24,-.30),(.33,-.34),(.34,-.38),(0,-.38)],(cx,hy+.0,cz),seg=28); lathe(cu,[(.2,-.18),(.24,-.31)],(cx,hy,cz),seg=28)
    q=.25; n_=Vector((math.sin(q),0,math.cos(q))); c=Vector((cx,hy+.02,cz))+n_*.25; ring(br,.115,.03,c-n_*.012,(0,q,0),u=26,v=8); cyl(mat('#17343f',rough=.08,coat=.9),.112,.112,.03,c,(HP,0,-q),seg=24)   # glass and bars stand before the round copper, not in it
    b_=Vector((math.cos(q),0,-math.sin(q))); [rod(br,c+n_*.022+b_*a*.05+Vector((0,-g_,0)),c+n_*.022+b_*a*.05+Vector((0,g_,0)),.008,6) for a,g_ in ((-1,.1),(0,.113),(1,.1))]; [ball(br,.02,(cx+math.sin(a)*.315,hy-.335,cz+math.cos(a)*.315),u=7,v=5) for a in [i/10*TAU for i in range(10)]]; ring(br,.07,.02,(cx-.23,hy+.05,cz+.09),(0,-1.2,0),u=16,v=6)
    # reeds, and a duck of rubber
    for i in range(12): a=-3.42+.05*i; h=.7+.45*rng.random(); g=mat('#6f9a4a',None,.8); tube(g,[(a,0,-.35+.09*(i%3)),(a-.03,h*.6,-.35+.09*(i%3)),(a-.08+.05*(i%4),h,-.33+.09*(i%3))],.012,5,3); i%2 or cyl(mat('#7d5130','knit',.95),.035,.035,.2,(a-.08+.05*(i%4),h+.08,-.33+.09*(i%3)),seg=9,bev=.02)
    lamp=swinging((-1.28,3.2,-1.5),'#3b7fa6',.75); [box(MO,.12,3.6,.22,(s*3.66,1.7,-2.68),r=0) for s in (-1,1)]; lantern((1.95,3.05,-1.2),'#3b7fa6',.8)
    turntable(mat('#b98a5c','old',.7),mat('#3b7fa6','wood',.5),mat('#f2c230',None,.5),True); rug_round('#3b7fa6','#f6ecd2','#27a7a0')
    group('far'); water('#4d9a96',-26,-3.5,-1.05,60,.1); water('#4d9a96',-26,-3.5,-1.05,60,.1) if False else sheet(mat('#6f9d56','grass',.95),lambda u,v:((u-.5)*70,-1.15+.7*v+.25*math.sin(u*37),-24-7*v),50,4,vary=0); hills('#6fa06a',-44,.4,1.0,3,2,90,haze=.2); hills('#8fbab0',-70,2.6,2.2,2.6,3,200,haze=.45); r=random.Random(6)
    for i in range(20): gumtree(-15+30*(i+r.random())/20,-.9,-25.5-4*r.random(),3.4+1.6*r.random(),i+3,r.choice(('#7c9c62','#6b9060','#8dab70')))
    for i in range(60): x=(-1 if i%2 else 1)*(2.6+4*r.random()); rod(mat('#7fa454',None,.8),(x,-1.2,-9-4*r.random()),(x+.2*(r.random()-.5),.1+.8*r.random(),-9-4*r.random()),.03,4)
    puff(-10,14,-70,4); puff(12,16,-74,4.6)
    return dict(floor='#a87a4e',lamps=[(-1.28,3.15,-1.4,13,'#ffd99a'),(1.95,3.0,-1.1,13,'#ffd99a'),(-2.62,1.62,-2.35,2.5,'#8fe8ee')],sun=3.5,air=1.1,pivot=dict(lamp=lamp),move=dict(lamp=dict(sway=.06,pace=1.8,z=1)))
