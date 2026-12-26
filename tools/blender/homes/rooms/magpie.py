"""Maggie: a black and white nesting box. A magpie loves what shines: a museum, with a spoon as its great work."""
from kit import *
GOLD=lambda:mat('#e6ab2e',rough=.24,metal=.95)
def spoon(m,x,y,z,s,q=0):
    M=T((x,y,z),(0,0,q),s); bm=None
    ball(m,.16,Vector((x,y,z))+Vector((-math.sin(q)*.24,math.cos(q)*.24,0))*s,(.72*s,1.0*s,.26*s),(0,0,q),u=20,v=12); tube(m,[(0,.1,0),(0,-.05,.015),(0,-.3,.0),(0,-.36,0)],lambda t:.018+.022*max(0,t-.45)*1.6,8,5,flat=.6,M=M)
def key(m,x,y,z,s,q=0):
    P=lambda a,b:(x+(a*math.cos(q)-b*math.sin(q))*s,y+(a*math.sin(q)+b*math.cos(q))*s,z); 
    for a,b in ((-.07,.25),(.07,.25),(0,.34)): ring(m,.065*s,.022*s,P(a,b),u=16,v=7)
    rod(m,P(0,.2),P(0,-.34),.026*s,9); ring(m,.035*s,.018*s,P(0,.17),(HP,0,0),u=12,v=6)
    for b,l in ((-.32,.13),(-.24,.09)): rod(m,P(0,b),P(l,b),.022*s,6)
def easel(x,y,z,wd):
    for s in (-1,1): rod(wd,(x+s*.36,y,z+.14),(x+s*.05,y+1.7,z-.1),.028,8)
    rod(wd,(x,y,z-.45),(x,y+1.55,z-.1),.026,8); box(wd,.9,.05,.12,(x,y+.6,z+.08),r=.012)
def make():
    W=mat('#f3f1ea','wood',.7); K=mat('#2c3139','wood',.6); S=mat('#dfdcd3','wood',.75); R=mat('#3a4049','wood',.7); G_=mat('#d9a441','wood',.4,coat=.3); F=mat('#a5764d','wood',.5,coat=.15)
    floor_boards(F); birdhouse(W,S,R,K,K); gold=GOLD(); sil=mat('#e9edf2',rough=.12,metal=1); bl=mat('#24405f','cord',.95); rd=mat('#8f2f3a','cord',.95)
    medals(-2.55,2.62,-2.57,mat('#a9784a','wood',.6),5,1.4)
    # THE COLLECTION, hung like old masters
    frame(gold,bl,2.32,1.86,-2.5,.56,.92,.085); spoon(sil,2.32,1.86,-2.45,1.12,.0); frame(gold,rd,3.12,1.86,-2.5,.56,.92,.085); key(gold,3.12,1.86,-2.44,1.12)
    for x in (2.32,3.12): rod(gold,(x-.13,2.52,-2.3),(x+.13,2.52,-2.3),.03,8); rod(gold,(x,2.52,-2.3),(x,2.55,-2.52),.012,5); box(mat('#fffaf0',None,.6),.2,.07,.015,(x,1.24,-2.55),r=0)
    # a rope, so that nobody comes too near
    P=(1.95,2.66,3.36); [(lathe(gold,[(.13,0),(.125,.03),(.03,.05),(.022,.09),(.022,.84),(.05,.88),(.05,.93),(.0,.97)],(x,0,-2.04),seg=16)) for x in P]
    for a,b in zip(P,P[1:]): tube(mat('#a8283a','cord',.95),[(a,.84,-2.04),(a+.12,.72,-2.02),((a+b)/2,.6,-2.0),(b-.12,.72,-2.02),(b,.84,-2.04)],.034,9,5)
    # left: the bottle cap under glass, and the helmet people wear when magpies are about
    group('x-cap')   # loose: can be left out (sold as a furnishing)
    wh=mat('#f7f5ef',None,.6); x,z=-2.92,-1.72; box(wh,.5,.86,.5,(x,.43,z),r=.02); box(wh,.58,.07,.58,(x,.88,z),r=.02)
    lathe(mat('#e34b45',rough=.25,metal=.4,coat=.6),[(0,.05),(.13,.05),(.16,.03),(.175,-.05)],(x,1.12,z),(HP-.25,.25,0),seg=26); [ball(sil,.017,(x+math.cos(a)*.17,1.12+math.sin(a)*.165,z+.02),u=6,v=5) for a in [i/20*TAU for i in range(20)]]; star=[(math.sin(k*TAU/10)*(.09 if k%2==0 else .04),math.cos(k*TAU/10)*(.09 if k%2==0 else .04)) for k in range(10)]; plate(wh,star,.012,(x+.012,1.128,z+.056),(-.25,.25,0)); rod(gold,(x,.91,z-.02),(x,1.0,z-.02),.02,7)
    group('room')
    hx,hy,hz=-2.36,2.0,-2.36; hl=mat('#3fa7d6',rough=.3,coat=.7); box(mat('#a9784a','wood',.6),.62,.06,.36,(hx,hy-.17,hz-.02),r=.015); ball(hl,.22,(hx,hy-.14,hz),(1.05,1.05,1.15),cut=0,u=22,v=14); ring(mat('#23262d',None,.7),.226,.02,(hx,hy-.135,hz),(HP,0,0),(1.05,1.15,1),u=24,v=6)
    for a in (-.6,0,.6): tube(mat('#23262d',None,.6),[(hx+math.sin(a)*.14,hy+.03,hz+.19-.02*abs(a)),(hx+math.sin(a)*.1,hy+.082,hz+.07)],.016,6,1)
    for q in (-1,1): ball(wh,.052,(hx+q*.075,hy+.0,hz+.225),(1,1,.5),u=12,v=8); ball(mat('#23262d',None,.4),.026,(hx+q*.07,hy-.004,hz+.25),(1,1,.4),u=8,v=6)
    zt=mat('#f7e04a',rough=.4)
    for i in range(11): a=(i/10-.5)*2.5; b=.35+.5*(i%3)/2; d=Vector((math.sin(a)*math.cos(b*.6),math.cos(a)*.95,math.sin(b)*.35-.1)).normalized(); p=Vector((hx,hy-.14,hz))+d*.225; rod(zt,p,p+d*(.2+.06*(i%2)),.0075,4)
    # everything that sparkles hangs from the ridge: a ball of mirrors
    y=3.62; group('ball'); cs=['#ffffff','#dfe9f5','#fdf1d4','#cfe3f7']
    for j in range(1,10):
        t=j/10*math.pi; n=max(4,round(20*math.sin(t)))
        for i in range(n):
            a=i/n*TAU; d=Vector((math.sin(t)*math.cos(a),math.cos(t),math.sin(t)*math.sin(a))); u=Vector((-math.sin(a),0,math.cos(a))); v=u.cross(d); q=.335; bm=bmesh.new(); hw=.335*math.sin(t)*math.pi/n*.92; hh=.335*math.pi/20*.92; j0=Vector((rng.random()-.5,rng.random()-.5,rng.random()-.5))*.16; o=(d+j0).normalized(); u2=(u-o*u.dot(o)).normalized(); v2=u2.cross(o); V=[bm.verts.new(d*q+u2*a_*hw+v2*b_*hh) for a_,b_ in ((-1,-1),(1,-1),(1,1),(-1,1))]; bm.faces.new(V); k_=rng.random(); pour(bm,mat(cs[(i+j)%4],rough=.3,coat=.4,glow=1.6 if k_>.93 else 0),smooth=False,tone=1 if k_>.93 else .22+.85*k_)
    ball(mat('#8d96a3',rough=.4,metal=.8),.325,(0,0,0),u=20,v=12); group('room'); rod(mat('#23262d',None,.6),(1.1,4.9,-1.55),(1.1,y+.3,-1.55),.012,5)
    group('x-nest')   # loose: can be left out (sold as a furnishing)
    nest(-3.05,0,-.75,.36,110); [ball(m_,.05,(-3.05+a,.17,-.75+b),u=10,v=7) for m_,a,b in ((gold,-.08,.05),(sil,.07,.08),(mat('#e34b45',rough=.15,coat=1),.0,-.05),(mat('#3fa7d6',rough=.15,coat=1),.12,-.04))]
    group('room')
    turntable(mat('#ecebe6','wood',.5),mat('#2c3139','wood',.45),mat('#e6ab2e',rough=.4,metal=.5),True); rug_round('#2c3139','#f6f3ea','#4aa8ec')
    group('far'); r=random.Random(5); cols=['#c98a78','#d9a98a','#a98aa0','#e0b896','#b98f92']; win=mat('#ffe2a0',glow=1.6)
    for z,yy,n,h in ((-46,-3,20,6),(-30,-6,17,6.4),(-19,-7,13,6.2)):
        for i in range(n):
            w=2.6 if z>-40 else 3.4; x=(i-(n-1)/2)*w*1.03; hh=h*(.72+.5*r.random()); c=mix(cols[r.randrange(5)],'#f7cda8',.45 if z<-40 else .22 if z<-25 else 0); box(mat(c,'plaster',.9),w*.96,hh,2,(x,yy+hh/2,z),r=0); a=r.choice(('#8a5560','#7a5a78','#9c5a4c')); plate(mat(mix(a,'#f7cda8',.4 if z<-40 else .15),None,.8),[(-w*.54,0),(w*.54,0),(0,w*.42)],2.1,(x,yy+hh,z))
            for u in range(3):
                for v in range(int(hh/1.25)):
                    if r.random()>.42: box(win,.4,.62,.05,(x+(u-1)*w*.27,yy+hh-.85-v*1.25,z+1.01),r=0,vary=.2)
    small_birdhouse(1.25,1.0,-14,1.2,'#f3f1ea','#2c3139','#2c3139',9); small_birdhouse(-1.5,.2,-12.5,1.15,'#3a4049','#f3f1ea','#e6ab2e',9); puff(-12,13,-70,3.4,'#ffe2cf'); puff(10,15,-72,4,'#ffe2cf')
    return dict(floor='#a5764d',sky=('#f0b48f','#ffe9cf'),lamps=[(2.32,2.35,-2.1,5,'#ffe0a0'),(3.12,2.35,-2.1,5,'#ffe0a0'),(-2.4,3.0,-1.1,14,'#ffe0b0')],sun=3.1,air=1.0,suncol='#ffe3bd',pivot=dict(ball=(1.1,y,-1.9)),move=dict(ball=dict(spin=.35)))
