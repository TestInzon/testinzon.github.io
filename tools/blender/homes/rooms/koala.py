"""Koda: a tree house high in a gum tree. Koalas sleep twenty hours a day: a hammock.
One great piece stays (the owner, 26 Dec 2026: "Allow only 1 major signature piece on the room for each avatar's garage"); the rest is sold in the shop: tools/blender/furnish/from_homes.py"""
from kit import *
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
    # leaves: overhead, and hanging into the picture
    r=random.Random(4)
    for x,y,z,s in ((-3.3,4.5,-1.6,.95),(-2.2,4.75,-1.2,.85),(-1.1,4.9,-1.3,.8),(.1,4.75,-1.4,.85),(1.2,4.75,-1.4,.9),(2.3,4.4,-1.6,.95),(3.3,4.6,-1.5,1.0),(3.4,3.6,-1.3,.55),(-3.5,3.7,-1.3,.6)): tuft(r.choice((lf,lf2,lf3)),(x,y,z),s,70,.44,.10,(1.15,.62,.8),up=-.6)
    for i in range(20):
        x=-3.4+6.9*i/19; y=4.35+.2*r.random()+.15*math.sin(i); z=-1.5+.7*r.random(); z=-1.75-.3*r.random() if abs(x-.2)<1.95 else z; spray(r.choice((lf,lf2,lf3)),stem,(x,y,z),(x+.5*(r.random()-.5),y-.55-.4*r.random(),z+.25*r.random()),9,.38,.085)
    for i in range(9): x=r.random()*6.4-3.2; leaf(lf2,(x,.012,-2.2+4*r.random()),(r.random()-.5,0,r.random()-.5),.3,.08,0,.0)
    lamp=swinging((-1.0,3.2,-1.4),'#5f8a58',1.2); lantern((.35,3.5,-1.7),'#5f8a58',.9)
    turntable(mat('#d9b07a','wood',.7),mat('#8a6340','bark',.9),mat('#7fa66a',None,.6),'slice'); rug_round('#6f9f63','#f6ecd2','#8fb77e')
    return dict(wide=True,floor='#b9834f',lamps=[(-1.0,3.15,-1.35,14,'#ffd99a'),(.35,3.45,-1.6,10,'#ffd99a')],sun=3.6,air=1.05,pivot=dict(lamp=lamp),move=dict(lamp=dict(sway=.055,pace=1.5,z=1)))
