"""Lumi: a bamboo hut on a lagoon. A turtle lives for a very long time: tea is always on, and the birthday cake needs room."""
from kit import *
def cup(x,y,z,c,s=1,q=0,sau=True):
    m=mat(c,rough=.25,coat=.8); g=mat('#fffaf0',rough=.25,coat=.8)
    if sau: lathe(g,[(0,.0),(.05,.0),(.11,.018),(.112,.024),(.05,.01),(0,.01)],(x,y,z),seg=20,scl=s)
    lathe(m,[(0,.015),(.035,.015),(.045,.03),(.075,.08),(.08,.12),(.072,.12),(.04,.045),(0,.04)],(x,y,z),seg=18,scl=s); ring(m,.034*s,.01*s,(x+math.cos(q)*.09*s,y+.075*s,z-math.sin(q)*.09*s),(0,q,0),u=14,v=5); cyl(mat('#a9642e',rough=.15,coat=.8),.066*s,.066*s,.004,(x,y+.1*s,z),seg=16,bev=0)
def make():
    BA=mat('#dcb273','wood',.55,coat=.15); BD=mat('#c4965a','wood',.55,coat=.15); NO=mat('#a87c48','wood',.6); TH=mat('#d9b878','thatch',.95); TH2=mat('#c6a263','thatch',.95); SA=mat('#dcc79c','sand',.95); WD=mat('#a4683a','wood',.6)
    def cane(x0,y0,z0,x1,y1,z1,r=.07,m=BA):
        a,b=Vector((x0,y0,z0)),Vector((x1,y1,z1)); rod(m,a,b,r,7,vary=.16,caps=False); n=max(1,int((b-a).length/.62)); d=(b-a).normalized()
        for i in range(1,n+1): p=a+(b-a)*((i-.35+.2*rng.random())/n); rod(NO,p-d*.014,p+d*.014,r*1.14,7,caps=False)
    # floor of sand, with a mat of boards near the door
    sheet(SA,lambda u,v:(-4.6+9.2*u,.012*math.sin(u*31)*math.cos(v*23)-.008,-3.2+7.6*v),46,36,uvs=(9.2,7.6),vary=0)
    # walls of cane round a wide door with a round top corner
    x0,x1=-1.55,1.62; hd=lambda x:2.75-.0*x
    n=0
    for i in range(50):
        x=-3.55+.1435*i
        if x0<x<x1: cane(x,2.98,-2.62,x,3.62,-2.62,.066,BA if i%3 else BD)
        else: cane(x,-.05,-2.62,x,3.62,-2.62,.07,BA if i%3 else BD)
    for x in (x0-.04,x1+.04): cane(x,-.1,-2.5,x,3.1,-2.5,.115,BD)
    cane(x0-.35,2.93,-2.48,x1+.35,2.93,-2.48,.1,BD); [tube(mat('#e8d3a0','thatch',.95),[(x+math.cos(a)*.125,2.93+h,-2.48+math.sin(a)*.125) for a,h in [(k/6*TAU*3,-.1+.2*k/18) for k in range(19)]],.018,5,1) for x in (x0-.04,x1+.04)]
    for s in (-1,1):
        for i in range(21): cane(s*3.56,-.05,-2.55+.147*i,s*3.56,3.1,-2.55+.147*i,.07,BA if i%3 else BD)
        cane(s*3.46,1.7,-2.6,s*3.46,1.7,.55,.06,BD)
    # the thatch: rows of bundles, hanging over
    for j in range(5):
        for i in range(52): x=-4.3+8.6*(i+.5*(j%2))/52; l=.72+.2*rng.random(); z=-2.55+.52*j; y=3.72+.34*j*.55; tube(TH if (i+j)%3 else TH2,[(x,y+.35,z-.3),(x+.02*(rng.random()-.5),y,z),(x+.06*(rng.random()-.5),y-l*.55,z+.16)],lambda t:.088-.07*t*t,5,2,vary=.28)
    cane(-4.2,3.62,-.9,4.2,3.62,-.9,.085,BD)
    medals(-2.58,2.55,-2.52,mat('#a4683a','wood',.6),5,1.4)
    # THE TEA CORNER: a dresser full of cups, the big pot under its knitted cosy, and the cake
    WH=mat('#2fa79b','wood',.5,coat=.2); IN=mat('#f4ead2','wood',.6); dx,dz=2.42,-2.3
    box(WH,1.36,.9,.42,(dx,.45,dz),r=.025,seg=2); box(mat('#c98f58','wood',.45,coat=.3),1.46,.06,.5,(dx,.93,dz+.02),r=.02,seg=2); [box(IN,.58,.62,.03,(dx+s*.32,.44,dz+.215),r=.02,seg=2) for s in (-1,1)]; [ball(mat('#e8b43a',rough=.3,metal=.9),.026,(dx+s*.08,.5,dz+.25),u=9,v=7) for s in (-1,1)]
    [box(WH,.06,1.42,.26,(dx+s*.65,1.66,dz-.08),r=.015) for s in (-1,1)]; box(IN,1.28,1.4,.03,(dx,1.66,dz-.2),r=0); box(WH,1.5,.09,.32,(dx,2.4,dz-.07),r=.02,seg=2)
    for y in (1.74,2.06): box(WH,1.28,.04,.24,(dx,y,dz-.08),r=.01); 
    cs=('#ffb3bf','#ffd166','#8fd3c8','#9cc7f0','#f4a27a')
    for i in range(5): cup(dx-.5+.25*i,1.76,dz-.04,cs[i],.9,0,False)
    for i in range(4): c=mat(('#9cc7f0','#ffb3bf','#8fd3c8','#ffd166')[i],rough=.25,coat=.8); X=dx-.45+.3*i; lathe(mat('#fffaf0',rough=.25,coat=.8),[(0,.02),(.07,.018),(.13,.0),(.132,.01),(.07,.03),(0,.03)],(X,2.21,dz-.13),(HP-.2,0,0),seg=22); lathe(c,[(.078,.0300),(.108,.0205)],(X,2.21,dz-.126),(HP-.2,0,0),seg=22)
    # the pot
    P=mat('#fffaf0',rough=.2,coat=.9); px,py,pz=2.02,.965,-2.2; lathe(P,[(0,0),(.1,0),(.11,.02),(.18,.08),(.205,.17),(.18,.27),(.09,.33),(.09,.345),(.05,.37),(.0,.375)],(px,py,pz),seg=28); ball(P,.032,(px,py+.4,pz),u=10,v=8)
    tube(P,[(px-.17,py+.12,pz),(px-.27,py+.18,pz),(px-.3,py+.28,pz),(px-.35,py+.31,pz)],lambda t:.045-.02*t,10,4); ring(P,.09,.02,(px+.21,py+.18,pz),u=20,v=7)
    ks=[mat(c,'knit',.98) for c in ('#ee6f8c','#fff2d8')]
    for i in range(7): a=.085+.032*i; r=[.195,.212,.213,.205,.188,.155,.105][i]; lathe(ks[i%2],[(r,a-.018),(r+.018,a),(r,a+.018)],(px,py,pz),seg=30)
    cup(2.36,.965,-2.1,'#ffd166',1.05,.5)
    # the cake: three layers, and still too small for the candles
    kx,ky,kz=2.82,.965,-2.22; lathe(P,[(0,.0),(.1,0),(.05,.05),(.05,.07),(.25,.09),(.255,.1),(0,.1)],(kx,ky,kz),seg=28); y=ky+.1; r=random.Random(5)
    for R_,h,c in ((.22,.13,'#f7c6cf'),(.165,.11,'#fff3df'),(.11,.09,'#f7c6cf')):
        lathe(mat(c,rough=.6),[(R_,0),(R_,h-.02),(R_-.02,h),(0,h)],(kx,y,kz),seg=28); [ball(mat('#fffaf0',rough=.5),.021,(kx+math.cos(a)*R_,y+.012,kz+math.sin(a)*R_),u=7,v=5) for a in [i/18*TAU for i in range(18)]]; y+=h; N=int(R_*105)
        for i in range(N): a=i/N*TAU+R_; q=R_-.027; X,Z_=kx+math.cos(a)*q,kz+math.sin(a)*q; rod(mat(r.choice(('#3f9fe6','#f2b632','#35b5a5','#ee5f7c')),None,.5),(X,y,Z_),(X,y+.075,Z_),.0075,5); ball(mat('#ffc55c',glow=7),.0125,(X,y+.095,Z_),(1,1.9,1),u=6,v=5)
    for i in range(5): a=i/5*TAU; X,Z_=kx+math.cos(a)*.05,kz+math.sin(a)*.05; rod(mat(r.choice(('#3f9fe6','#f2b632','#35b5a5','#ee5f7c')),None,.5),(X,y,Z_),(X,y+.075,Z_),.0075,5); ball(mat('#ffc55c',glow=7),.0125,(X,y+.095,Z_),(1,1.9,1),u=6,v=5)
    # the old clock, that has seen it all
    CW=mat('#8a4f2c','wood',.4,coat=.4); cx,cz=-1.98,-2.34
    box(CW,.52,.34,.3,(cx,.17,cz),r=.02,seg=2); box(CW,.4,1.06,.26,(cx,.86,cz),r=.02,seg=2); box(CW,.52,.56,.3,(cx,1.64,cz),r=.025,seg=2); plate(CW,[(-.3,0),(.3,0),(.26,.08),(.1,.12),(0,.24),(-.1,.12),(-.26,.08)],.3,(cx,1.92,cz),sub=3)
    cyl(mat('#fff6df',rough=.4),.19,.19,.02,(cx,1.65,cz+.155),(HP,0,0),seg=28); ring(mat('#e8b43a',rough=.25,metal=.95),.2,.018,(cx,1.65,cz+.165),u=28,v=7); bk=mat('#2f2a26',None,.5); [rod(bk,(cx+math.sin(a)*.155,1.65+math.cos(a)*.155,cz+.168),(cx+math.sin(a)*.175,1.65+math.cos(a)*.175,cz+.168),.006,4) for a in [i/12*TAU for i in range(12)]]; rod(bk,(cx,1.65,cz+.172),(cx+.05,1.72,cz+.172),.009,4); rod(bk,(cx,1.65,cz+.172),(cx-.03,1.79,cz+.172),.006,4)
    box(mat('#3a2418',None,.7),.26,.8,.02,(cx,.86,cz+.128),r=0); group('swing'); rod(mat('#e8b43a',rough=.25,metal=.95),(0,0,0),(0,-.5,0),.009,6); cyl(mat('#e8b43a',rough=.2,metal=.95),.075,.075,.02,(0,-.54,0),(HP,0,0),seg=22); group('room'); [box(CW,.05,.84,.04,(cx+s*.145,.86,cz+.145),r=.008) for s in (-1,1)]; [box(CW,.33,.05,.04,(cx,y,cz+.145),r=.008) for y in (.45,1.27)]
    # an armchair with a crocheted blanket, and slippers beside it
    group('x-armchair')   # loose: can be left out (sold as a furnishing)
    AC=mat('#4f9a86','cord',.95); ax,az=-2.88,-1.55; q=.35; R_=T((ax,0,az),(0,q,0)); bm_=lambda m,b,p,r=.07: box_M2(m,b,R_ @ Matrix.Translation(p),r)
    bm_(AC,(.78,.3,.7),(0,.3,0),.08); bm_(AC,(.72,.86,.2),(0,.82,-.28),.09); [bm_(AC,(.17,.42,.7),(s*.42,.42,.02),.08) for s in (-1,1)]; bm_(mat('#5fae98','cord',.95),(.58,.14,.56),(0,.5,.06),.06); [cyl(WD,.03,.022,.16,(R_ @ Vector((a*.33,.08,b*.28)))[:],seg=8) for a in (-1,1) for b in (-1,1)]
    qc=['#ffd166','#ee6f8c','#fff2d8','#3f9fe6','#f4a27a','#35b5a5']; B0=R_ @ Matrix.Translation((.0,1.27,-.27)); 
    for a in range(5):
        for b in range(5): c=mat(qc[(a*2+b*3)%6],'knit',.98); u0,v0=-.29+.116*a,b*.115; P_=lambda u,v:(u,(.0 if v<.0 else 0)-v+.012*math.sin(u*25),.115+.012*math.cos(u*20)); sheet(c,lambda u,v:P_(u0+.112*u,v0+.111*v),1,1,B0,uvs=(.12,.12),vary=.05)
    sheet(mat('#fff2d8','knit',.98),lambda u,v:(-.29+.58*u,.0+.035*math.sin(math.pi*v),.115-.24*v),4,4,B0)
    group('room')
    # shells, a plant, palm leaves at the sides
    group('x-plant')   # loose: can be left out (sold as a furnishing)
    pot=mat('#ee8a5c','plaster',.8); lathe(pot,[(0,0),(.15,0),(.2,.28),(.22,.3),(.22,.34),(.19,.34),(.18,.3),(0,.3)],(3.3,0,-1.5),seg=22); g=mat('#3fa86a',None,.55)
    for i in range(9): a=i*2.4; d=Vector((math.cos(a)*.55,1,math.sin(a)*.4)); p=Vector((3.3,.3,-1.5)); e=p+d*.42; tube(g,[p,p+d*.2,e],.01,5,2); leaf(g,e,d+Vector((0,-.2,0)),.42,.2,.5,rng.random()*3,.1)
    group('room')
    for cx_,cz_,c,s in ((-3.05,.45,'#ffb7c5',1.3),(3.22,1.2,'#fff0c9',1.1),(-2.65,.62,'#ffd9b0',.8)): [ball(mat(c,rough=.4,coat=.3),.05*s,(cx_+math.sin(i*.34)*.13*s,.05*s+math.cos(i*.34)*.10*s,cz_),(.72,2.0,.7),(0,0,-i*.34),u=10,v=7) for i in range(-3,4)]
    lantern((-1.2,2.9,-1.4),'#c79a4e',1.0); lantern((1.35,3.0,-1.4),'#c79a4e',.9)
    # the way out: a mat of canes down to the water
    for i in range(34): z=-2.75-.15*i; cane(-1.2+.05*rng.random(),-.02-.012*i,z,1.28+.05*rng.random(),-.02-.012*i,z,.068,BA if i%4 else BD)
    turntable(mat('#e6c48e','wood',.55),mat('#2fa79b','wood',.5),mat('#ee6f8c',None,.5),True); rug_round('#2fa79b','#fff2d8','#f4a27a')
    group('far'); Y=seaview('#1fa79c',-.75,-9.0,1.45,rough=.4); sheet(mat('#f2dfb2','sand',.95),lambda u,v:((u-.5)*50,-.35-.54*v,-2.6-8.5*v),20,8,vary=0)
    for x,z,R_,P_ in ((-2.3,-24,2.6,((-.5,3.4,-.7,1),(.7,2.7,.8,.85))),(4.2,-34,3.4,((-.8,4.2,.9,1.15),(.9,3.6,-.6,1))),(-9.5,-30,4,((0,4.2,.8,1.2),(1.4,3.5,.9,1)))):
        y=Y(z); ball(mat('#f2dfb2','sand',.95),R_,(x,y-.12*R_,z),(1,.2,.8),u=24,v=12,vary=0); tuft(mat('#4f9f63',None,.6),(x+.3,y+.35,z+.4),.7,50,.5,.16,(1.6,.6,1)); [palm(x+dx,y+.1*R_,z,h,l,sc,k) for k,(dx,h,l,sc) in enumerate(P_)]
    hills('#5fae93',-70,Y(-70)+1.2,1.5,2,7,150,haze=.4)
    for x in (-9,4,16): puff(x,4+abs(x-2)*.2,-90,3.0,'#fff1e2')
    ball(mat('#fff3c0',glow=3),2.6,(-6.5,2.0,-110),u=24,v=16)
    return dict(floor='#e8d3a2',sky=('#ffb98f','#ffe6c4'),suncol='#ffe6bf',lamps=[(-1.2,2.85,-1.3,12,'#ffe0a8'),(1.35,2.95,-1.3,12,'#ffe0a8'),(2.82,1.75,-2.0,2.2,'#ffc070')],sun=3.2,air=1.05,pivot=dict(swing=(-1.98,1.2,-2.34-.35+.147)),move=dict(swing=dict(sway=.16,pace=3.1)),steam=[(1.67,1.33,-2.55),(2.36,1.12,-2.45)])
