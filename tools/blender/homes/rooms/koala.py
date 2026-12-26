"""Koda: a tree house high in a gum tree. Koalas sleep twenty hours a day: a hammock, and a row of alarm clocks nobody hears."""
from kit import *
def clock(x,y,z,col,h,mi,s=1,q=0):
    m=mat(col,rough=.3,coat=.7); st=mat('#d9dde2',rough=.25,metal=.9); wh=mat('#fffaf0',rough=.5); bk=mat('#2a2f38',rough=.5); M=lambda a,b,c:(x+(a*math.cos(q)+c*math.sin(q))*s,y+b*s,z+(c*math.cos(q)-a*math.sin(q))*s)
    cyl(m,.15*s,.15*s,.1*s,M(0,.19,0),(HP,0,0) if not q else (HP,0,-q),seg=22,bev=.02); cyl(wh,.122*s,.122*s,.01,M(0,.19,.052),(HP,0,0),seg=20)
    for a in (-1,1): ball(st,.062*s,M(a*.1,.35,0),(1,.8,1),(0,0,-a*.6),u=12,v=8,cut=0); rod(m,M(a*.09,.08,0),M(a*.14,0,.01),.016*s,5)
    ring(st,.05*s,.011*s,M(0,.41,0),u=12,v=5,arc=math.pi); rod(st,M(0,.35,0),M(0,.4,0),.012*s,5)
    for a,l,w in ((h/12*TAU+mi/720*TAU,.06,.012),(mi/60*TAU,.095,.008)): rod(bk,M(0,.19,.062),M(math.sin(a)*l,.19+math.cos(a)*l,.062),w*s,4)
    ball(bk,.012*s,M(0,.19,.066),u=8,v=6)
def make():
    wood=mat('#b9834f','wood',.7); dark=mat('#7d5433','old',.8); pale=mat('#d6a870','wood',.7); bark=mat('#cfc1ad','gum',.85); lf=mat('#7fa66a',None,.55); lf2=mat('#94b57c',None,.55); lf3=mat('#5f8a58',None,.6); rope=mat('#d9bf8f','thatch',.95); stem=mat('#8a6a4a',None,.8)
    floor_boards(wood,x=4.6,z0=-2.75,z1=4.4)
    box(dark,9.4,.3,.22,(0,-.3,-2.78),r=.03)
    # the two trunks the house hangs in
    tube(bark,[(3.05,-3.5,-2.25),(2.95,0,-2.2),(2.8,2.2,-2.25),(3.0,4.2,-2.2),(3.5,6.2,-2.0)],lambda t:.52-.2*t,16,6); tube(bark,[(2.86,1.7,-2.25),(2.72,2.75,-2.15),(2.2,3.45,-1.9),(1.1,4.15,-1.5),(-.4,4.5,-1.2),(-1.9,4.45,-1.0)],lambda t:min(.05+1.6*t,.29-.19*t),10,6); tube(bark,[(1.2,4.1,-1.5),(.7,4.8,-1.3),(.5,5.8,-1.2)],lambda t:.13-.06*t,8,5)
    tube(bark,[(-3.35,-3.5,-2.0),(-3.3,0,-2.05),(-3.45,2.2,-2.05),(-3.2,4.1,-1.9),(-2.8,6,-1.7)],lambda t:.42-.16*t,14,6); tube(bark,[(-3.42,2.2,-2.05),(-3.2,3.2,-1.95),(-2.8,3.8,-1.6),(-2.0,4.3,-1.2),(-1.2,5.2,-1.0)],lambda t:min(.04+1.4*t,.22-.14*t),9,5)
    # a low roof of bark over the left corner, with the shelf
    planks(mat('#a87446','old',.8),-3.05,-1.72,1.5,3.55,-2.42,up=True,w=.27,d=.07)
    for x in (-3.0,-1.76): rod(dark,(x,0,-2.36),(x,3.62,-2.36),.07,9)
    rod(dark,(-3.2,3.6,-2.3),(-1.5,3.6,-2.3),.065,9); medals(-2.38,2.75,-2.36,mat('#8a5c36','wood',.6),5,1.24)
    # rails: posts and rope; open where the bridge starts
    for x in (.70,1.6,2.5): rod(dark,(x,-.25,-2.55),(x,1.12+.05*(x>0),-2.55),.075,9); ball(dark,.085,(x,1.13,-2.55),(1,.6,1),u=10,v=6)
    for a,b in ((-3.1,-1.78),(.70,1.6),(1.6,2.5)):
        for y,s in ((1.0,.07),(.56,.06)): tube(rope,[(a,y,-2.55),((a+b)/2,y-s,-2.52),(b,y,-2.55)],.026,6,5)
    # the bridge to the next tree: wide enough for a car, going down
    br=lambda t:(-.55-.5*t*t,.0-1.15*t+.9*t*t-.35*math.sin(math.pi*t),-2.7-7.5*t); n=26
    for i in range(n): p=br((i+.5)/n); box(pale,2.3,.07,.23,p,(.02,0,.02*(rng.random()-.5)),r=.015,vary=.2)
    for s in (-1,1):
        tube(rope,[(br(t)[0]+s*1.15,br(t)[1]+.95,br(t)[2]) for t in (0,.25,.5,.75,1)],.035,6,5); tube(rope,[(br(t)[0]+s*1.15,br(t)[1]-.02,br(t)[2]) for t in (0,.25,.5,.75,1)],.04,6,5)
        for i in range(12): p=br((i+.7)/12.4); rod(rope,(p[0]+s*1.15,p[1],p[2]),(p[0]+s*1.15,p[1]+.95,p[2]),.016,5)
    # THE HAMMOCK, right where the eye goes, slung from the trunk to a post
    rod(dark,(.78,-.2,-2.3),(.70,2.85,-2.3),.08,10); A,B=Vector((.74,2.72,-2.25)),Vector((2.66,2.7,-2.05)); cl=[mat(c,'linen',.95) for c in ('#f3e3c3','#4f9a86','#f3e3c3','#e08a5b')]
    P=lambda u,v:(A.x+.36+(B.x-A.x-.66)*u,2.56-.62*math.sin(math.pi*(.08+.84*u))-.30*math.sin(math.pi*v)*(.35+.65*math.sin(math.pi*u))+.05,-2.21+.1*u+(v-.5)*(.2+.66*math.sin(math.pi*u)**.6))
    k=16
    for i in range(k): sheet(cl[i%4],lambda u,v,i=i:P((i+u)/k,v),2,12,uvs=(.12,1.2),vary=.04)
    for e,(q,u) in enumerate(((A,0),(B,1))):
        for j in range(7): rod(rope,q,P(u,j/6),.011,4)
        ring(mat('#c9ced6',rough=.3,metal=.9),.05,.014,q,(0,HP,0),u=12,v=5)
    q=Vector(P(.2,.5)); a_=(Vector(P(.3,.5))-Vector(P(.1,.5))).normalized(); b_=Vector((0,0,1)); n_=b_.cross(a_).normalized(); R_=Matrix((b_,a_,n_)).transposed().to_4x4(); pillow(mat('#fffaf2','linen',.95),.50,.42,.26,None,M=Matrix.Translation(q+n_*.17) @ R_); bl=mat('#5f8fc4','knit',.98)
    def over(u,s):   # a blanket that lies in it and hangs over the front
        u=.42+.42*u; x,y,z=P(u,.18+.82*min(1,s/.6)); d=max(0,s-.6)/.4; return (x+.012*math.sin(d*7+u*9),y+.035-.25*d+.012*math.sin(u*60)*d,z+.05*min(1,s/.6)+.05*math.sin(math.pi*min(1,d))+.012*math.cos(u*70)*d)
    sheet(bl,over,20,16,uvs=(.9,1.2)); [rod(mat('#fff2d8','knit',.95),over((i+.5)/13,1),(Vector(over((i+.5)/13,1))-Vector((0,.08,0)))[:],.012,4) for i in range(13)]
    # the alarm clocks, each with its own idea of the time, on a plank along the rail
    sh=mat('#a06c3f','wood',.65); box(sh,1.86,.055,.34,(1.61,1.2,-2.5),r=.015)
    group('clock'); clock(0,0,0,'#e8574d',7,0,.95); group('room')
    for x,c,h,mi in ((1.38,'#f2b632',7,30),(1.74,'#3f9fe6',8,15),(2.16,'#9279d2',10,40)): clock(x,1.225,-2.44,c,h,mi,.95)
    # snacks for the short time awake: gum leaves in jars
    for x in (-2.72,-2.04): box(sh,.05,.16,.2,(x,1.89,-2.3),r=.01)
    box(sh,.92,.055,.3,(-2.38,1.98,-2.24),r=.015); gl=mat('#cfe5e0',None,.12)
    group('x-jars')   # loose: can be left out (sold as a furnishing)
    for i,x in enumerate((-2.66,-2.38,-2.1)): cyl(gl,.105,.105,.26,(x,2.14,-2.22),seg=18,bev=.03); cyl(mat('#c98a4f','wood',.6),.09,.09,.05,(x,2.29,-2.22),seg=14); cyl(mat(('#5f8a58','#94b57c','#7fa66a')[i],None,.6),.108,.108,.15,(x,2.10,-2.22),seg=18,bev=.02)
    group('room')
    # a bucket of gum leaves for a midnight snack, and slippers
    group('x-bucket')   # loose: can be left out (sold as a furnishing)
    cyl(mat('#d9dde2',rough=.35,metal=.8),.2,.27,.42,(-2.95,.21,-1.5),seg=20); tuft(lf2,(-2.95,.52,-1.5),.26,46,.27,.07,(1,.8,1),up=.5)
    group('room')
    # leaves: overhead, and hanging into the picture
    r=random.Random(4)
    for x,y,z,s in ((-3.3,4.5,-1.6,.95),(-2.2,4.75,-1.2,.85),(-1.1,4.9,-1.3,.8),(.1,4.75,-1.4,.85),(1.2,4.75,-1.4,.9),(2.3,4.4,-1.6,.95),(3.3,4.6,-1.5,1.0),(3.4,3.6,-1.3,.55),(-3.5,3.7,-1.3,.6)): tuft(r.choice((lf,lf2,lf3)),(x,y,z),s,70,.44,.10,(1.15,.62,.8),up=-.6)
    for i in range(20):
        x=-3.4+6.9*i/19; y=4.35+.2*r.random()+.15*math.sin(i); z=-1.5+.7*r.random(); z=-1.75-.3*r.random() if abs(x-.2)<1.95 else z; spray(r.choice((lf,lf2,lf3)),stem,(x,y,z),(x+.5*(r.random()-.5),y-.55-.4*r.random(),z+.25*r.random()),9,.38,.085)
    for i in range(9): x=r.random()*6.4-3.2; leaf(lf2,(x,.012,-2.2+4*r.random()),(r.random()-.5,0,r.random()-.5),.3,.08,0,.0)
    lantern((-1.0,3.2,-1.4),'#5f8a58',1.2); lantern((.35,3.5,-1.7),'#5f8a58',.9)
    # the next tree house, far enough to be small
    turntable(mat('#d9b07a','wood',.7),mat('#8a6340','bark',.9),mat('#7fa66a',None,.6),'slice'); rug_round('#6f9f63','#f6ecd2','#8fb77e')
    group('far'); hills('#4f7f58',-14,-3.2,.5,3,1,60); hills('#6c9c86',-34,.6,1.6,3,2,110,haze=.35); hills('#7ea6b8',-60,4.0,2.6,2.4,3,220,haze=.5); hills('#93b4cc',-90,8,4,2,5,320,haze=.6)
    for i in range(46): d=r.random(); gumtree(-17+34*r.random(),-6.4+2.2*d,-9.5-16*d,4.6+1.6*r.random(),i,r.choice(('#7c9c62','#6b9060','#8dab70','#a2b87c')))
    # the next tree house, where the bridge ends
    x,y,z=-1.75,-.9,-13; tube(bark,[(x+1.3,-8,z-.9),(x+1.2,0,z-.9),(x+1.0,5.5,z-.9)],lambda t:.5-.25*t,10,4); box(wood,3.4,.18,2.4,(x,y,z)); planks(mat('#c08a56','old',.8),x-1.2,x+1.0,y,y+1.7,z-.6,up=True,w=.26); plate(dark,[(-.42,0),(.42,0),(.42,.9),(.2,1.15),(-.2,1.15),(-.42,.9)],.06,(x-.1,y+.1,z-.5))
    for s_ in (-1,1): box(mat('#8a5c36','bark',.9),1.75,.12,2.3,(x-.1+s_*.68,y+2.05,z-.1),(0,0,-s_*.6))
    for q in range(5): tuft(lf,(x+1.0+(q-2)*.8,y+4.3+.5*(q%2),z-.7),1.0,60,.55,.14,(1.2,.7,1),up=-.5)
    puff(-12,15,-70,3.6); puff(18,18,-75,4.4); puff(4,22,-80,3)
    return dict(floor='#b9834f',lamps=[(-1.0,3.15,-1.35,14,'#ffd99a'),(.35,3.45,-1.6,10,'#ffd99a')],sun=3.6,air=1.05,pivot=dict(clock=(1.04,1.2275,-2.79)),move=dict(clock=dict(ring=1)))
