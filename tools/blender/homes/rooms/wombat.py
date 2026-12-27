"""Wommy: a burrow under the bush. A wombat digs all night: a building site, with a plan for far more rooms than anyone needs.
One great piece stays (the owner, 26 Dec 2026: "Allow only 1 major signature piece on the room for each avatar's garage"); the rest is sold in the shop: tools/blender/furnish/from_homes.py"""
from kit import *
def make():
    E=mat('#a06d45','soil',.98); E2=mat('#8a5b38','soil',.98); WD=mat('#8f5f38','old',.8); W2=mat('#b98350','wood',.7); F=mat('#b07c50','soil',.95); ROOT=mat('#6f4a2e','bark',.95); ye=mat('#f7b718',rough=.35,coat=.5); st=mat('#c9d0d8',rough=.3,metal=.9); or_=mat('#f0762b',None,.5,coat=.3); wh=mat('#fffaf0',None,.5)
    r=random.Random(11)
    sheet(F,lambda u,v:(-4.6+9.2*u,.018*math.sin(u*37)*math.sin(v*21)-.012,-3.3+7.7*v),50,40,uvs=(9.2,7.7),vary=0)
    # the back wall of earth, lumpy, with a round tunnel; the ceiling comes over like a cave
    cx,cy,R=-.05,1.20,1.60; bump=lambda x,y:.09*math.sin(x*2.3+y*1.7)+.07*math.sin(x*4.1-y*3.2+1)+.035*math.sin(x*9+y*7)
    def back(u,v): # a ring from the tunnel's mouth outwards
        a=u*TAU; q=v**1.15; x0,y0=cx+math.sin(a)*R,cy-math.cos(a)*R; k=min(3.75/max(1e-6,abs(math.sin(a))),(5.2-cy if math.cos(a)<0 else cy+.12)/max(1e-6,abs(math.cos(a)))); x1,y1=cx+math.sin(a)*k,cy-math.cos(a)*k; x,y=x0+(x1-x0)*q,y0+(y1-y0)*q; return (x,y,-2.5+(bump(x,y)-.25*min(1,q*4))*min(1,q*6))
    sheet(E,back,96,16,uvs=(12,3.2),vary=0,behind=2)
    def vault(u,v): # sides and roof
        a=-.12+(math.pi+.24)*u; w,h=3.62,4.55; x=-math.cos(a)*w; y=max(-.1,math.sin(a)**.62*h if math.sin(a)>0 else -.1); z=-3.0+3.6*v; k=1+.030*math.sin(a*9+z*2)+.022*math.sin(a*17-z*4)+.02*v; return (x*k,y*k,z)
    sheet(E2,vault,80,16,uvs=(9,3.4),vary=0,behind=2)
    # stones and lumps in the earth
    for i in range(46):
        a=r.random()*TAU; k=R+.35+1.9*r.random(); x,y=cx+math.sin(a)*k*1.15,cy-math.cos(a)*k
        if abs(x)<3.4 and .1<y<4.3 and not(1.6<x<3.5 and .9<y<2.75) and not(-3.4<x<-1.6 and 2.3<y<3.3): ball(mat(r.choice(('#b9a48c','#a08a72','#c7b59b')),'stone',.9),.07+.10*r.random(),(x,y,-2.5+bump(x,y)-.2),(1.2,.8,.6),(0,0,r.random()),u=10,v=7)
    # roots through the roof
    f=lambda P,q:tube(ROOT,P,lambda t:q*(1-.7*t),8,5)
    f([(-3.2,4.9,-2.0),(-2.2,4.0,-1.9),(-1.4,3.75,-1.9),(-.6,3.3,-2.1),(-.3,3.45,-2.2)],.15); f([(.2,5.0,-1.9),(.8,4.1,-1.8),(1.7,3.75,-1.9),(2.6,3.2,-2.2),(3.2,3.3,-2.4)],.16); f([(-2.0,3.9,-1.9),(-2.1,3.6,-1.8),(-2.35,3.42,-1.9)],.07); f([(1.5,3.8,-1.8),(1.35,3.45,-1.75),(1.5,3.2,-1.8)],.06); f([(-1.0,3.55,-1.95),(-.95,3.3,-1.85),(-1.1,3.12,-1.9)],.05); f([(2.4,3.35,-2.1),(2.55,3.05,-2.05),(2.4,2.86,-2.1)],.05)
    # the tunnel: earth, props of timber, a string of bulbs, daylight at the end
    ax=lambda t:(cx+.55*t*t,cy+.0-.10*t+1.0*t*t,-2.45-6.6*t)
    def tun(u,v): a=u*TAU; x,y,z=ax(v); q=R*(1.02-.06*v)*(1+.02*math.sin(a*7+v*30)); return (x+math.sin(a)*q,max(y-math.cos(a)*q,y-1.19+.02*math.sin(v*50)),z)
    sheet(E2,tun,44,26,uvs=(9.5,6.6),vary=0,behind=2)
    for t in (.0,.16,.33,.5,.68):
        x,y,z=ax(t); z-=.1; [rod_box(WD,(x+s*1.42,y-1.21,z),(x+s*1.16,y+1.12,z),.2,.2) for s in (-1,1)]; rod_box(WD,(x-1.36,y+1.2,z),(x+1.36,y+1.2,z),.22,.22)
    for i in range(15): x,y,z=ax((i+.4)/15); box(W2,2.0,.06,.3,(x,y-1.175,z),(-.12*(i/15),0,0),r=.012,vary=.2)
    bl=mat('#ffd98a',glow=8); wr=mat('#23262d',None,.7); P=[]; 
    for t in (.02,.1,.18,.26,.34,.42,.5,.58,.66): x,y,z=ax(t); P.append((x+.95,y+.72,z-.1))
    tube(wr,P,.012,5,3); [ball(bl,.055,(p[0],p[1]-.08,p[2]),u=10,v=7) for p in P[::2]]
    # the ring at its mouth, of short logs
    for i in range(26):
        a=i/26*TAU; x,y=cx+math.sin(a)*(R+.08),cy-math.cos(a)*(R+.08)
        if y>.06: cyl(mat('#c48f5a','wood',.7),.19,.18,.34,(x,y,-2.36),(HP,0,0),seg=14,bev=.02,vary=.2)
    medals(-2.44,2.52,-2.42,mat('#8f5f38','wood',.6),5,1.4); [rod(WD,(-2.44+s*.55,2.5,-2.5),(-2.44+s*.55,2.5,-2.1),.03,7) for s in (-1,1)]
    # THE PLAN: a blueprint with bedrooms, a pool, a garage, one more garage
    bx,by,bz=2.62,1.90,-2.18; box(W2,1.62,1.26,.06,(bx,by,bz),r=.015); box(mat('#2563a8','linen',.8),1.5,1.14,.02,(bx,by,bz+.035),r=0,vary=0); ln=mat('#eaf4ff',None,.7); dk=mat('#4d8fd6',None,.8); z=bz+.05
    [rod(dk,(bx-.75+.15*i,by-.56,z-.0028),(bx-.75+.15*i,by+.56,z-.0028),.0022,3,vary=0) for i in range(1,10)]; [rod(dk,(bx-.74,by-.57+.143*i,z-.0028),(bx+.74,by-.57+.143*i,z-.0028),.0022,3,vary=0) for i in range(1,8)]
    Q=[(-.50,.33,.19,.14),(-.02,.37,.19,.13),(.50,.33,.19,.14),(.50,-.03,.18,.13),(.02,.02,.20,.14),(-.50,-.05,.18,.13),(-.44,-.39,.20,.13),(.04,-.37,.17,.12),(.50,-.39,.20,.13)]
    for a,b in ((0,1),(1,2),(2,3),(3,4),(4,5),(5,6),(1,4),(6,7),(7,8),(4,7)):
        A,B=Vector((bx+Q[a][0],by+Q[a][1],z)),Vector((bx+Q[b][0],by+Q[b][1],z)); m_=(A+B)/2+Vector((.03,.05,0)); e_=lambda P_,i:P_+(m_-P_)*(.97/math.hypot((m_-P_).x/Q[i][2],(m_-P_).y/Q[i][3])); tube(ln,[e_(A,a),m_,e_(B,b)],.017,5,4,vary=0,flat=.3)
    for x,y,a,b in Q: ball(ln,1,(bx+x,by+y,z),(a,b,.008),u=22,v=8,vary=0); ball(mat('#2563a8',None,.8),1,(bx+x,by+y,z+.004),(a-.016,b-.016,.009),u=22,v=8,vary=0)
    ic=lambda i:(bx+Q[i][0],by+Q[i][1],z+.012)
    for i in (0,2,5): x,y,q=ic(i); box(ln,.2,.035,.006,(x,y-.035,q),r=0,vary=0); box(ln,.024,.11,.006,(x-.1,y-.01,q+.002),r=0,vary=0); box(ln,.055,.032,.006,(x-.055,y,q),r=0,vary=0); [box(ln,.02,.03,.006,(x+s*.08,y-.065,q),r=0,vary=0) for s in (-1,1)]
    for i in (4,6,8): x,y,q=ic(i); plate(ln,[(-.13,-.03),(.13,-.03),(.12,.015),(.065,.022),(.03,.065),(-.065,.065),(-.09,.018),(-.13,.012)],.006,(x,y-.0,q),vary=0); [ball(ln,.028,(x+s*.072,y-.038,q),(1,1,.3),u=8,v=5,vary=0) for s in (-1,1)]
    x,y,q=ic(1); [tube(ln,[(x-.12+.06*k,y+j,q+.003*(k%2)+.012*(k%2)) for k in range(5)],.008,4,1,vary=0) for j in (-.045,0,.045)]; x,y,q=ic(3); cyl(ln,.055,.04,.08,(x-.01,y-.01,q),seg=10,scl=(1,1,.2)); ring(ln,.028,.009,(x+.058,y-.005,q+.006),u=14,v=5); x,y,q=ic(7); star=[(math.sin(k*TAU/10)*(.085 if k%2==0 else .036),math.cos(k*TAU/10)*(.085 if k%2==0 else .036)) for k in range(10)]; plate(ln,star,.006,(x,y,q),vary=0)
    [cyl(mat('#e8574d',rough=.4,coat=.5),.02,.02,.03,(bx+a_*.7,by+b_*.52,bz+.055),(HP,0,0),seg=10) for a_ in (-1,1) for b_ in (-1,1)]
    lamp=swinging((-1.95,2.95,-1.1),'#6b8f3e',1.0); lantern((1.95,3.0,-1.3),'#6b8f3e',.9)
    turntable(mat('#c69460','wood',.65),mat('#6d4a2d','bark',.95),mat('#f7b718',None,.5),'slice'); rug_round('#6b8f3e','#f3e3c3','#c46a4a')
    return dict(wide=True,floor='#b07c50',lamps=[(-1.95,2.9,-1.0,26,'#ffd08a'),(1.95,2.95,-1.2,26,'#ffd08a'),(2.62,2.5,-1.4,8,'#ffe6bf'),(-.05,1.9,-4.6,16,'#ffd08a'),(.2,2.3,-7.0,14,'#fff0c8')],sun=3.8,air=1.5,fill=430,pivot=dict(lamp=lamp),move=dict(lamp=dict(sway=.06,pace=1.6,z=1)))
