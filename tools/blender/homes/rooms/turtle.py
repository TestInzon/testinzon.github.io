"""Lumi: a bamboo hut on a lagoon. A turtle lives for a very long time: tea is always on.
One great piece stays (the owner, 26 Dec 2026: "Allow only 1 major signature piece on the room for each avatar's garage"); the rest is sold in the shop: tools/blender/furnish/from_homes.py"""
from kit import *
def cup(x,y,z,c,s=1,q=0,sau=True):
    m=mat(c,rough=.25,coat=.8); g=mat('#fffaf0',rough=.25,coat=.8)
    if sau: lathe(g,[(0,.0),(.05,.0),(.11,.018),(.112,.024),(.05,.01),(0,.01)],(x,y,z),seg=20,scl=s)
    lathe(m,[(0,.015),(.035,.015),(.045,.03),(.075,.08),(.08,.12),(.072,.12),(.04,.045),(0,.04)],(x,y,z),seg=18,scl=s); ring(m,.034*s,.01*s,(x+math.cos(q)*.09*s,y+.075*s,z-math.sin(q)*.09*s),(0,q,0),u=14,v=5); cyl(mat('#a9642e',rough=.15,coat=.8),.066*s,.066*s,.004,(x,y+.1*s,z),seg=16,bev=0)
def make():
    BA=mat('#dcb273','wood',.55,coat=.15); BD=mat('#c4965a','wood',.55,coat=.15); NO=mat('#a87c48','wood',.6); TH=mat('#d9b878','thatch',.95); TH2=mat('#c6a263','thatch',.95); SA=mat('#dcc79c','sand',.95); WD=mat('#a4683a','wood',.6)
    def cane(x0,y0,z0,x1,y1,z1,r=.07,m=BA):
        a,b=Vector((x0,y0,z0)),Vector((x1,y1,z1)); rod(m,a,b,r,7,vary=.16); n=max(1,int((b-a).length/.62)); d=(b-a).normalized()
        for i in range(1,n+1): p=a+(b-a)*((i-.35+.2*rng.random())/n); rod(NO,p-d*.014,p+d*.014,r*1.14,7)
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
    # THE TEA CORNER: a dresser full of cups and the big pot under its knitted cosy
    WH=mat('#2fa79b','wood',.5,coat=.2); IN=mat('#f4ead2','wood',.6); dx,dz=2.42,-2.3
    box(WH,1.36,.9,.42,(dx,.45,dz),r=.025,seg=2); box(mat('#c98f58','wood',.45,coat=.3),1.46,.06,.5,(dx,.93,dz+.02),r=.02,seg=2); [box(IN,.58,.62,.03,(dx+s*.32,.44,dz+.215),r=.02,seg=2) for s in (-1,1)]; [ball(mat('#e8b43a',rough=.3,metal=.9),.026,(dx+s*.08,.5,dz+.25),u=9,v=7) for s in (-1,1)]
    [box(WH,.06,1.42,.26,(dx+s*.65,1.66,dz-.08),r=.015) for s in (-1,1)]; box(IN,1.28,1.4,.03,(dx,1.66,dz-.2),r=0); box(WH,1.5,.09,.32,(dx,2.4,dz-.07),r=.02,seg=2)
    for y in (1.74,2.06): box(WH,1.28,.04,.24,(dx,y,dz-.08),r=.01); 
    cs=('#ffb3bf','#ffd166','#8fd3c8','#9cc7f0','#f4a27a')
    for i in range(5): cup(dx-.5+.25*i,1.76,dz-.04,cs[i],.9,0,False)
    for i in range(4): c=mat(('#9cc7f0','#ffb3bf','#8fd3c8','#ffd166')[i],rough=.25,coat=.8); X=dx-.45+.3*i; lathe(mat('#fffaf0',rough=.25,coat=.8),[(0,.02),(.07,.018),(.13,.0),(.132,.01),(.07,.03),(0,.03)],(X,2.21,dz-.13),(HP-.2,0,0),seg=22); lathe(c,[(.078,.0300),(.108,.0205)],(X,2.21,dz-.126),(HP-.2,0,0),seg=22)
    # THE POT, in the middle of it all, large enough for a long life
    P=mat('#fffaf0',rough=.2,coat=.9); K=1.42; px,py,pz=2.36,.965,-2.2; k_=lambda L:[(a*K,b*K) for a,b in L]
    lathe(P,k_([(0,0),(.1,0),(.11,.02),(.18,.08),(.205,.17),(.18,.27),(.09,.33),(.09,.345),(.05,.37),(.0,.375)]),(px,py,pz),seg=34); ball(P,.032*K,(px,py+.4*K,pz),u=12,v=9)
    tube(P,[(px-.17*K,py+.12*K,pz),(px-.27*K,py+.18*K,pz),(px-.3*K,py+.28*K,pz),(px-.35*K,py+.31*K,pz)],lambda t:(.045-.02*t)*K,12,4); ring(P,.09*K,.02*K,(px+.21*K,py+.18*K,pz),u=22,v=8)
    ks=[mat(c,'knit',.98) for c in ('#ee6f8c','#fff2d8')]
    for i in range(7): a=.085+.032*i; r=[.195,.212,.213,.205,.188,.155,.105][i]; lathe(ks[i%2],k_([(r,a-.018),(r+.018,a),(r,a+.018)]),(px,py,pz),seg=36)
    cup(2.92,.965,-2.1,'#ffd166',1.15,.5)
    lantern((-1.2,2.9,-1.4),'#c79a4e',1.0); lantern((1.35,3.0,-1.4),'#c79a4e',.9)
    # the way out: a mat of canes down to the water
    for i in range(34): z=-2.75-.15*i; cane(-1.2+.05*rng.random(),-.022,z,1.28+.05*rng.random(),-.022,z,.068,BA if i%4 else BD)
    turntable(mat('#e6c48e','wood',.55),mat('#2fa79b','wood',.5),mat('#ee6f8c',None,.5),True); rug_round('#2fa79b','#fff2d8','#f4a27a')
    return dict(wide=True,floor='#e8d3a2',sky=('#ffb98f','#ffe6c4'),suncol='#ffe6bf',lamps=[(-1.2,2.85,-1.3,12,'#ffe0a8'),(1.35,2.95,-1.3,12,'#ffe0a8')],sun=3.2,air=1.05,steam=[(1.86,1.46,-2.55),(2.92,1.13,-2.45)])
