"""train.py OUTDIR [samples] : the night train, a grand wide saloon, and the country it runs through. y=0 is the saloon's floor, x the way it goes.
Two worlds are lit one after the other and written into one file: the train, which stands still in the picture, and the land, 360 m long,
which the game lets run past and begin again (parts land0.. to land5.., a stretch of 60 m each)."""
from land import *
W=World(); LX,WZ=13.0,7.2; TOP=6.35; RAIL=-2.95; GROUND=-3.35; L_=360.
WOOD,WOOD2,TRIM,GOLD='#7a3f24','#5f2f1b','#a5643c','#d9a441'; BLUE,CREAM='#23405e','#efe2c4'
CX=(-10.6,-6.4,-2.15,2.15,6.4,10.6); HW=1.55; WY0,WY1=2.05,5.15; PIER=[-12.62]+[(a+b)/2 for a,b in zip(CX,CX[1:])]+[12.62]
gnd,near,_=sectors()
def split(vf,col,by=gnd,**o):
    V,F=np.asarray(vf[0],float),np.asarray(vf[1],int); c=V[F].mean(1); nm=np.array([by(a,b) for a,_,b in c]); [W[q].add((V,F[nm==q]),col,**o) for q in sorted(set(nm))]
def fillet(r=.42,d=.12): # what rounds the corner of a window: between two straight edges and a quarter of a circle
    a=np.linspace(0,HP,6); P=[(0,0)]+[(r-r*math.sin(q),r-r*math.cos(q)) for q in a]; V=[];F=[]
    for z in (d/2,-d/2): V+=[(x,y,z) for x,y in P]
    n=len(P); F+=[(0,i+1,i) for i in range(1,n-1)]+[(n,n+i,n+i+1) for i in range(1,n-1)]
    F=[(f[0],f[2],f[1]) for f in F]; 
    for i in range(1,n-1): F+=[(i,i+1,i+n),(i+1,i+1+n,i+n)]
    V=np.array(V); F=np.array(F); nn=np.cross(V[F[0][1]]-V[F[0][0]],V[F[0][2]]-V[F[0][0]]); F[:2*(n-2)]=F[:2*(n-2)] if nn[2]>0 else F[:2*(n-2)][:,::-1]; q=F[2*(n-2)]; mid=np.cross(V[q[1]]-V[q[0]],V[q[2]]-V[q[0]]); out=np.array([r,r,0])-V[q].mean(0); 
    if mid@out<0: F[2*(n-2):]=F[2*(n-2):][:,::-1]
    return V,F
def curtain(p,x0,k,y0,y1,z,col,w=.62):
    h=y1-y0; V,F=grid(12,7,lambda u,v:(x0-k*(w-.30*math.sin(v*PI)**2)*u,y1-h*v,z+.07*math.sin(u*TAU*2.7)*(1-.35*math.sin(v*PI)))); F=F if k<0 else F[:,::-1]; p.add((V,F[:,::-1]),col,var=.03,low=(y0,y1,.82)); p.add((V-[0,0,.02],F),col,var=0,opt=1); p.add(box(.40,.08,.18,.03),GOLD,M((x0-k*.18,y0+h*.42,z+.02)))
def side(s): # s=-1 the wall at the back, 1 the one in front; made as the back one, its inside towards z
    m=M((0,0,s*WZ),(0,0 if s<0 else PI,0)); P=lambda x:W[near(x if s<0 else x,s*WZ)]
    def at(x,p): wx=x if s<0 else -x; W[near(wx,s*WZ)].put(p,m @ M((x,0,0)))
    edges=[-LX]+[c+e*HW for c in CX for e in (-1,1)]+[LX]
    for i in range(18): # low panels
        x=-LX+(i+.5)*2*LX/18; p=Piece(); p.add(plain(2*LX/18,1.80,.10),WOOD2,M((0,.90,-.05))); p.add(box(1.16,1.18,.09,.04),'#8a4a2c',M((0,.96,.03))); p.add(box(.90,.90,.05,.03),'#96543a',M((0,.96,.08)),opt=1); p.add(plain(2*LX/18,.24,.10),WOOD2,M((0,.12,.03))); p.add(box(2*LX/18+.02,.14,.26,.03),TRIM,M((0,1.84,.08))); p.add(plain(2*LX/18,.16,.10),WOOD,M((0,1.98,-.05))); at(x,p)
    for a,b in zip(edges[::2],edges[1::2]): # between the windows
        w=b-a; p=Piece(); p.add(plain(w,WY1-WY0,.12),WOOD,M((0,(WY0+WY1)/2,-.05))); w>1 and p.add(box(w-.5,WY1-WY0-.6,.07,.04),'#8a4a2c',M((0,(WY0+WY1)/2,.03))); at((a+b)/2,p)
    for i in range(12): x=-LX+(i+.5)*2*LX/12; p=Piece(); p.add(plain(2*LX/12,TOP-WY1,.12),WOOD,M((0,(TOP+WY1)/2,-.05))); p.add(box(2*LX/12+.02,.10,.30,.03),GOLD,M((0,WY1+.22,.10))); p.add(box(2*LX/12+.02,.16,.22,.03),TRIM,M((0,WY1+.36,.06))); p.add(box(2*LX/12+.02,.12,.34,.04),GOLD,M((0,TOP-.03,.10))); at(x,p)
    rod=Piece(); rod.add(tube([(-LX,1.99,.27),(LX,1.99,.27)],.032,6),GOLD); W['near%d'%(9 if s>0 else 3)].put(rod,m)
    for c in CX:
        p=Piece(); cy,h=(WY0+WY1)/2,WY1-WY0
        for e in (1,-1): p.add(box(.14,h+.2,.30,.03),TRIM,M((e*(HW+.03),cy,-.05)))
        for y in (WY0-.02,WY1+.02): p.add(box(2*HW+.2,.14,.30,.03),TRIM,M((0,y,-.05)))
        for ex in (1,-1):
            for ey in (1,-1): p.add(fillet(),TRIM,M((ex*-HW,cy+ey*-h/2,-.05),(0,0,0),(ex,ey,1)))
        p.add(box(2*HW,.07,.08,.02),TRIM,M((0,WY0+h*.72,-.05))); p.add(box(.06,h*.28,.08,.02),TRIM,M((0,WY0+h*.86,-.05)))
        for k in (1,-1): curtain(p,k*(HW+.10),k,WY0-.12,WY1+.08,.22,'#2f5d6b',.70)
        p.add(tube([(-HW-.3,WY1+.10,.24),(HW+.3,WY1+.10,.24)],.035,6),GOLD); at(c,p)
        if s<0: # a small table by the window with a lamp and a cup
            t=Piece(); t.add(box(1.0,.07,.62,.03),TRIM,M((0,1.98,.62))) if False else None
    for i,x in enumerate(PIER): # lamps like tulips
        p=Piece(); p.add(lathe([(.16,0),(.18,.03),(.10,.07),(0,.08)],12),GOLD,M((0,3.62,.04),(HP,0,0))); p.add(tube([(0,3.62,.08),(0,3.52,.26),(0,3.62,.42),(0,3.80,.42)],.026,6),GOLD); p.add(lathe([(.05,0),(.13,.05),(.17,.16),(.14,.28),(.19,.36)],12),'#ffe6b0',M((0,3.80,.42)),glow=('#ffb860',5.5,'#fff0cc',.35),var=0); p.add(lathe([(.19,.36),(.14,.28),(.165,.16),(.12,.06),(0,.04)],12),'#ffe6b0',M((0,3.80,.42)),glow=('#ffc070',7,'#fff0cc',.35),var=0); at(x*.985,p); wx=x*.985 if s<0 else -x*.985; W.glow_.append([round(wx,2),4.02,round(s*(WZ-.42),2),.62])
    r=Piece() # the rack and what lies on it
    for z in (.36,.80): r.add(tube([(-LX,WY1+.62,z),(LX,WY1+.62,z)],.028,5),GOLD)
    up=lambda x,p: W['rack'].put(p,m @ M((x,0,0))) if s>0 else at(x,p) # on the camera's side it can be put away
    W['rack' if s>0 else 'near3'].put(r,m)
    for i in range(10): p=Piece(); p.add(tube([(0,WY1+.30,.06),(0,WY1+.40,.5),(0,WY1+.62,.84),(0,WY1+.72,.84)],.026,5),GOLD); up(-12+i*2.67,p)
    CASE=((-9.8,1.3,.60,'#8a4a2c'),(-8.2,.9,.48,'#4f6e4b'),(-4.7,1.2,.54,'#2f5d8a'),(-.7,1.4,.58,'#c48a3a'),(3.7,1.0,.48,'#8f2a38'),(7.1,1.3,.58,'#5a3d6b'),(8.75,.8,.44,'#c9a06a'))
    for i,(x,w,h,c) in enumerate(CASE):
        p=Piece(); y=WY1+.67; p.add(box(w,h,.52,.06),c,M((0,y+h/2,.55))); [p.add(box(.09,h+.02,.54,.02),'#d9b07a',M((k*w*.30,y+h/2,.55))) for k in (1,-1)]; [p.add(box(.12,.12,.12,.03),GOLD,M((k*(w/2-.05),y+.06,.79)),opt=1) for k in (1,-1)]; p.add(tube([(-.14,y+h*.72,.82),(-.10,y+h*.86,.86),(.10,y+h*.86,.86),(.14,y+h*.72,.82)],.022,5),'#5b3420'); up(x*s*-1,p)
    # its outside: cream above, blue below, gold lines, rivets left out
    o=Piece(); z=-.18
    for i in range(12): x=-LX+(i+.5)*2*LX/12; wd=2*LX/12; o.add(plain(wd,2.35,.10),BLUE,M((x,.85,z))); o.add(plain(wd,.09,.16),GOLD,M((x,1.86,z))); o.add(plain(wd,.07,.16),GOLD,M((x,-.12,z))); o.add(plain(wd,TOP-WY1+.1,.10),CREAM,M((x,(TOP+WY1)/2,z))); o.add(plain(wd,.08,.16),GOLD,M((x,WY1+.30,z)))
    for a,b in zip(edges[::2],edges[1::2]): o.add(plain(b-a,WY1-WY0,.10),CREAM,M(((a+b)/2,(WY0+WY1)/2,z)))
    for c in CX: [o.add(box(.10,WY1-WY0+.2,.10,.02),GOLD,M((c+e*(HW+.02),(WY0+WY1)/2,z-.06))) for e in (1,-1)]; o.add(box(2*HW,.10,.10,.02),GOLD,M((c,WY1+.02,z-.06))); o.add(box(2*HW+.3,.12,.20,.03),GOLD,M((c,WY0-.04,z-.08)))
    W['skin'].put(o,m)
def prof(i,n=14,z=WZ,y0=TOP,h=1.45): a=PI*i/n; return math.cos(a)*z,y0+math.sin(a)*h
def ceiling():
    n=14
    for q in range(6):
        x0,x1=-LX+q*2*LX/6,-LX+(q+1)*2*LX/6
        for i in range(n):
            f=lambda u,v:(x0+(x1-x0)*u,)+prof(i+v,n)[::-1]; V,F=grid(3,1,lambda u,v:(f(u,v)[0],f(u,v)[1],f(u,v)[2])); N=normals(V,F)[0]; c=V.mean(0); F=F if N@(np.array([c[0],2,0])-c)>0 else F[:,::-1]; W[near(c[0],c[2])].add((V,F),CREAM if i not in (5,8) else '#cfdde0',var=.02)
    for x in PIER: # ribs of gold and wood
        W[near(x,-1)].add(tube([(x,)+prof(i,24,WZ-.05,TOP,1.40)[::-1] for i in range(13)],.075,6),TRIM); W[near(x,1)].add(tube([(x,)+prof(i,24,WZ-.05,TOP,1.40)[::-1] for i in range(12,25)][::-1],.075,6),TRIM)
    for i in (5,9): y,z=prof(i,n,WZ-.06,TOP,1.39)[::-1]; [W[near(x,z)].add(box(4.36,.07,.07,.02),GOLD,M((x,y,z))) for x in np.arange(-10.8,11,4.33)]
    for x in (-8.5,8.5): # glass bowls
        p=Piece(); p.add(lathe([(0,-.42),(.30,-.36),(.50,-.16),(.54,0),(.46,.04)],18),'#ffe6b0',glow=('#ffc070',4.2,'#fff0cc',.4),var=0); p.add(ring(.54,.045,20,6),GOLD); p.add(tube([(0,0,0),(0,.75,0)],.03,5),GOLD); p.add(ball(.07,7,5),GOLD,M((0,-.46,0))); W[near(x,0)].put(p,M((x,7.0,0))); W.glow_.append([x,6.4,0,1.5])
def ends():
    for s in (1,-1):
        m=M((s*LX,0,0),(0,-s*HP,0)); D0,D1=(-6.25,-4.15); d0,d1=(D0,D1) if s>0 else (-D1,-D0) # along the wall x runs to +z at the right end, to -z at the left
        at=lambda x,p,k=None:W[k or near(s*LX,x*s)].put(p,m)
        for a,b in ((-WZ,d0),(d1,WZ)):
            n=max(1,int((b-a)/1.6)); 
            for i in range(n):
                x=a+(b-a)*(i+.5)/n; w=(b-a)/n; p=Piece(); p.add(plain(w,TOP,.14),WOOD,M((x,TOP/2,-.07))); 
                if w>.9: p.add(box(w-.34,1.35,.08,.04),'#8a4a2c',M((x,1.0,.02))); p.add(box(w-.34,3.6,.08,.04),'#8a4a2c',M((x,3.95,.02)))
                p.add(box(w+.02,.12,.18,.03),TRIM,M((x,1.86,.06))); p.add(box(w+.02,.12,.26,.03),GOLD,M((x,TOP-.03,.08))); at(x,p)
        p=Piece(); dc=(d0+d1)/2; p.add(plain(d1-d0,TOP-4.6,.14),WOOD,M((dc,(TOP+4.6)/2,-.07))); [p.add(box(.20,4.7,.30,.04),TRIM,M((x,2.35,0))) for x in (d0,d1)]; p.add(box(d1-d0+.4,.22,.32,.04),TRIM,M((dc,4.66,0))); p.add(box(1.5,.40,.10,.04),GOLD,M((dc,5.2,.06))); at(dc,p)
        V=[];n=14 # the half round above
        P=[prof(i,n) for i in range(n+1)]; V=[(z,y,-.02) for z,y in P]; F=[(0,i,i+1) for i in range(1,n)]; V=np.array(V); F=np.array(F); F=F if np.cross(V[1]-V[0],V[2]-V[0])[2]>0 else F[:,::-1]; at(0,Piece([(V,F,CREAM,{})]),near(s*LX,1)); 
        f=Piece(); f.add(ring(.62,.07,24,6),GOLD,M((0,TOP+.62,.05),(HP,0,0),(1.25,1,1))); f.add(lathe([(.60,0),(0,.0)],20),'#23405e',M((0,TOP+.62,.02),(HP,0,0),(1.25,1,1)),var=0); [f.add(ball(1,6,4),'#ffe8a8',M((math.cos(q*2.4)*.13*q**.6,TOP+.62+math.sin(q*2.4)*.10*q**.6,.05),(0,0,0),(.035,.035,.012)),glow=('#ffe8a8',1.6,'#ffffff',.1),var=0) for q in range(1,10)]; at(0,f,near(s*LX,1))
        # the vestibule: floor, walls, a door with a round pane
        z0,z1=D0-.1,D1+.1; zc=(z0+z1)/2; q=near(s*13.2,zc); X0,X1=LX,LX+2.9
        V,F=grid(4,3,lambda u,v:(s*(X0-.02+(X1-X0)*u),0,z0+(z1-z0)*v)); W[gnd(s*13,zc)].add((V,F if s<0 else F[:,::-1]),'#6b4a35')
        for z,k in ((z0,1),(z1,-1)): W[q].add(plain(X1-X0,4.7,.10),WOOD2,M((s*(X0+X1)/2,2.35,z-k*.05))); W[q].add(box(X1-X0-.5,1.5,.06,.03),'#8a4a2c',M((s*(X0+X1)/2,1.0,z+k*.02)))
        W[q].add(plain(X1-X0,.10,z1-z0),CREAM,M((s*(X0+X1)/2,4.72,zc))); dd=Piece(); dd.add(box(z1-z0,4.7,.14,.03),WOOD,M((0,2.35,0))); dd.add(box(1.5,1.6,.08,.04),'#8a4a2c',M((0,1.1,.09))); dd.add(ring(.52,.08,22,6),GOLD,M((0,3.2,.10),(HP,0,0))); dd.add(lathe([(.50,0),(0,0)],20),'#6f8fc0',M((0,3.2,.09),(HP,0,0)),glow=('#ffd98a',1.4,'#cfe4f4',.3),var=0); dd.add(ball(.08,8,6),GOLD,M((.75,2.0,.14))); W[q].put(dd,M((s*X1,0,zc),(0,-s*HP,0))); W.glow_.append([s*(X0+1.5),4.1,zc,.6]); bl=Piece(); bl.add(lathe([(0,-.16),(.14,-.10),(.17,0)],12),'#ffe6b0',glow=('#ffc070',5,'#fff0cc',.4),var=0); W[q].put(bl,M((s*(X0+1.5),4.66,zc)))
        # a side-board, a mirror, flowers, a clock
        z=2.0; b=Piece(); b.add(box(4.6,1.75,.80,.05),WOOD2,M((0,.88,.42))); [b.add(box(1.0,1.2,.06,.04),'#8a4a2c',M((-1.62+i*1.08,.92,.84))) for i in range(4)]; [b.add(ball(.05,6,4),GOLD,M((-1.62+i*1.08+.36*(1 if i%2==0 else -1),.95,.90))) for i in range(4)]; b.add(box(4.8,.10,.95,.03),'#e9e2d2',M((0,1.80,.44)))
        if s>0:
            b.add(box(3.2,2.3,.12,.06),GOLD,M((0,3.55,.06))); b.add(quad(2.9,2.0,.13),'#8fa6c0',M((0,3.55,0)),glow=('#c79a68',.35,'#cfe0ea',.15),var=0)
        else:
            b.add(ring(.62,.10,26,7),GOLD,M((0,3.7,.10),(HP,0,0))); b.add(lathe([(.60,0),(0,0)],24),'#f8f1e0',M((0,3.7,.10),(HP,0,0)),var=0); [b.add(plain(.035,.10,.01),'#3a2114',M((math.sin(a)*.50,3.7+math.cos(a)*.50,.11),(0,0,-a)),var=0) for a in np.arange(12)*TAU/12]
            [b.add(box(.9,1.2,.08,.04),GOLD,M((k*1.55,3.65,.06))) for k in (1,-1)]; [b.add(quad(.72,1.02,.11),['#3f7a8a','#c9803c'][k>0],M((k*1.55,3.65,0)),var=0) for k in (1,-1)]; [b.add(([(-.36,-.3,.12),(-.05,.25,.12),(.36,-.3,.12)],[(0,2,1)]),'#efe2c4',M((k*1.55,3.65,0)),var=0) for k in (1,-1)]
        for i,x in enumerate((-1.6,-.9,.9,1.5)): b.add(lathe([(0,0),(.16,.0),(.20,.16),(.12,.36),(.15,.42),(.12,.42)],12),['#2f6472','#e9e2d2','#b8483c','#d9a441'][i],M((x,1.85,.40))); [b.add(ball(1,6,4),['#e98a8a','#ffd76a','#f3f1ea'][k%3],M((x+math.cos(k*1.3)*.16,2.46+.1*(k%3),.40+math.sin(k*1.3)*.16),(0,0,0),(.09,.08,.09))) for k in range(6) if i in (0,3)]
        W[near(s*LX,z)].put(b,M((s*(LX-.02),0,z),(0,-s*HP,0)))
def seat(): # a wide armchair for two, its front to z
    p=Piece(); p.add(box(2.2,.34,1.05,.05),WOOD2,M((0,.24,0))); p.add(box(1.94,.34,1.12,.12),'#a03444',M((0,.60,.04))); p.add(box(2.1,1.55,.34,.13),'#8f2a38',M((0,1.42,-.46),(-.09,0,0)))
    for i in range(4):
        for j in range(3): p.add(ball(.036,5,4),GOLD,M((-.66+i*.44,1.05+j*.42,-.285-(j-1)*.038)),opt=1)
    for e in (1,-1): p.add(box(.20,1.0,1.12,.08),WOOD,M((e*1.10,.62,.02))); p.add(box(.26,.12,1.1,.05),'#8f2a38',M((e*1.10,1.16,.02)))
    p.add(box(1.7,.42,.10,.04),'#efe2c4',M((0,2.02,-.36),(-.09,0,0))); return p
def furniture():
    for x in (-10.6,-6.6,6.6,10.6):
        for k in (1,-1): W[near(x+k*1.45,5.7)].put(seat(),M((x+k*1.45,0,5.95),(0,-k*HP,0)))
    for x in (-8.6,8.6): # palms in brass pots
        p=Piece(); p.add(lathe([(0,0),(.26,0),(.34,.34),(.30,.40),(.28,.34)],14,(1,)),GOLD); p.put(fern(3,2.1),M((0,.34,0))); p.put(fern(5,1.6),M((0,.5,0),(0,.4,0))); W[near(x,6.2)].put(p,M((x,0,6.3)))
def layout():
    meta=dict(glow=[],bulb=[],chim=[]); W.glow_=meta['glow']
    for i in range(16): # boards
        z0=-WZ+i*2*WZ/16; w=2*WZ/16; cuts=[-LX]+sorted(-LX+2*LX*R(i*5+k) for k in range(3))+[LX]
        for a,b in zip(cuts,cuts[1:]):
            if b-a>.3: n=max(2,int((b-a)/.8)); V,F=grid(n,1,lambda u,v:(a+.01+(b-a-.02)*u,0,z0+.01+(w-.02)*v)); split((V,F[:,::-1]),['#8a5636','#7d4c2f','#94603d'][int(R(i*3+a)*3)],var=.04)
    split((lambda q:(q[0],q[1][:,::-1]))(grid(16,9,lambda u,v:(-LX+2*LX*u,-.02,-WZ+2*WZ*v))),'#3a2114',var=0)
    for z0,z1,c,y in ((-6.25,-4.15,GOLD,.012),(-6.15,-4.25,BLUE,.018),(-6.02,-5.94,GOLD,.022),(-4.46,-4.38,GOLD,.022)): V,F=grid(30,2 if z1-z0>1 else 1,lambda u,v:(-LX+2*LX*u,y,z0+(z1-z0)*v)); split((V,F[:,::-1]),c,var=0)
    RUG=((4.62,GOLD),(4.50,BLUE),(4.18,GOLD),(4.10,'#8f2a38'),(3.45,GOLD),(3.36,'#7d2230'),(0,''))
    for i,((r1,c),(r0,_)) in enumerate(zip(RUG,RUG[1:])): n=max(1,int((r1-r0)/.45)); V,F=grid(n,60,lambda u,v:((r0+(r1-r0)*u)*math.cos(v*TAU),.034,(r0+(r1-r0)*u)*math.sin(v*TAU))); split((V,F[:,::-1]),c,var=0)
    for k in range(20): a=k/20*TAU; T=M((math.cos(a)*3.78,.040,math.sin(a)*3.78),(0,-a+HP,0)); q=.20 if k%2 else .13; W[gnd(math.cos(a),math.sin(a))].add((np.array([(-q,0,0),(0,0,q),(q,0,0),(0,0,-q)]),[(0,1,2),(0,2,3)]),GOLD,T,var=0)
    side(-1); side(1); ceiling(); ends(); furniture(); outside(meta)
    meta['roads']=[[c for x in (12.4,13.6,14.6,15.4) for c in (s*x,0.,-5.2)] for s in (1,-1)]; return meta
def roofout(p,L,n=12,hl=0): # the roof from outside
    V,F=grid(max(2,int(L/3)),n,lambda u,v:(-L/2+L*u,)+(lambda q:(q[1],q[0]))(prof(v*n,n,WZ+.38,TOP-.02,1.75))); N=normals(V,F); F=F if N[len(V)//2][1]>0 else F[:,::-1]; p.add((V,F),'#3f4a62',var=.02)
    for k in (1,-1): p.add(plain(L,.16,.22),GOLD,M((0,TOP-.02,k*(WZ+.36)))); P=[prof(i,n,WZ+.38,TOP-.02,1.75) for i in range(n+1)]; V=np.array([(k*L/2,y,z) for z,y in P]); F=np.array([(0,i,i+1) for i in range(1,n)]); F=F if np.cross(V[1]-V[0],V[2]-V[0])[0]*k>0 else F[:,::-1]; p.add((V,F),CREAM)
    for x in np.arange(-L/2+2.6,L/2-1,5.2): p.add(cyl(.42,.42,.34,10),'#2f384c',M((x,TOP+1.62,0))); p.add(lathe([(.62,.34),(.30,.56),(0,.60)],10),'#3f4a62',M((x,TOP+1.62,0)))
def under(p,L): # frame, bogies without their wheels, steps
    p.add(plain(L,.55,9.4),'#2a2a38',M((0,-.55,0))); p.add(plain(L,.40,.4),'#3a3a4a',M((0,-.55,WZ))); p.add(plain(L,.40,.4),'#3a3a4a',M((0,-.55,-WZ)))
    for x in (-L/2+4.4,L/2-4.4):
        for k in (1,-1): p.add(box(5.2,.55,.35,.06),'#36364a',M((x,-1.55,k*4.75))); [p.add(box(.7,.7,.42,.08),'#46465c',M((x+e*1.75,-1.75,k*4.85))) for e in (1,-1)]; [p.add(tube([(x+e*.9,-1.15,k*4.9),(x+e*.45,-1.45,k*4.9)],.12,5),GOLD) for e in (1,-1)]
    for k in (1,-1): p.add(box(6.0,1.0,1.4,.1),'#30303f',M((0,-1.35,k*4.4))); [p.add(cyl(.42,.42,2.6,10),'#4a4a60',M((-6.2+e*1.0,-1.5,k*4.6),(0,0,-HP))) for e in (0,)]
def coach(L=26.4,tail=0): # the other carriages, from outside only
    p=Piece(); 
    for s in (1,-1):
        m=M((0,0,s*(WZ+.18)),(0,0 if s>0 else PI,0)); p.add(plain(L,2.35,.12),BLUE,m @ M((0,.85,0))); p.add(plain(L,TOP-1.95,.12),CREAM,m @ M((0,(TOP+1.95)/2,0))); [p.add(plain(L,.09,.2),GOLD,m @ M((0,y,0))) for y in (1.86,-.12,WY1+.30)]
        for i in range(8):
            x=-L/2+L*(i+.5)/8; p.add(quad(1.9,2.6,.09),'#4a4a60',m @ M((x,3.65,0)),glow=('#ffc46a',1.7+.6*R(i*3+s),'#9fc0d4',.25),var=0); [p.add(box(.10,2.7,.10,.02),GOLD,m @ M((x+e*.96,3.65,.08))) for e in (1,-1)]; [p.add(plain(1.95,.10,.10),GOLD,m @ M((x,y,.08))) for y in (2.33,4.97)]; [p.add(([(e*.92,-1.3,.10),(e*.92,1.3,.10),(e*.30,1.3,.10),(e*.62,-.2,.10)],[(0,1,2),(0,2,3)] if e<0 else [(0,2,1),(0,3,2)]),'#2f5d6b',m @ M((x,3.65,0)),glow=('#2f5d6b',.7,'#2f5d6b',0),var=0) for e in (1,-1)]
    for e in (1,-1): p.add(plain(.14,TOP+.4,2*WZ+.3),BLUE,M((e*L/2,(TOP-.4)/2,0)))
    roofout(p,L); under(p,L)
    if tail: [p.add(ball(.30,9,6),'#ff5a4a',M((-L/2-.25,1.2,k*5.6)),glow=('#ff3a30',5,'#ff6a5a',.3),var=0) for k in (1,-1)]; p.add(quad(1.8,3.6,.1),WOOD2,M((-L/2,2.4,0),(0,-HP,0)))
    return p
def engine(): # x from 0 (the back of its cab) to 21
    p=Piece(); RED,RED2,DK='#a8303c','#8f2a38','#2f2b38'; ax=lambda x,y=3.3,z=0:M((x,y,z),(0,0,-HP))
    p.add(lathe([(3.25,0),(3.25,11.2)],30),RED,ax(6.2)); [p.add(ring(3.28,.12,32,6),GOLD,ax(x)) for x in (6.4,9.4,12.4,15.2,17.3)]; p.add(lathe([(3.45,0),(3.45,2.3),(3.2,2.5),(0,2.55)],30,(1,2)),DK,ax(17.3)); p.add(ring(2.5,.10,28,6),'#4a4658',ax(19.9)); p.add(lathe([(.5,0),(.4,.25),(0,.3)],14),GOLD,ax(19.85)); 
    st=[(math.cos(i*PI/5+HP)*(1.5 if i%2==0 else .66),math.sin(i*PI/5+HP)*(1.5 if i%2==0 else .66)) for i in range(10)]; p.add(slab(st,.12,.03),GOLD,M((19.98,3.3,0),(0,HP,0)))
    p.add(lathe([(1.35,0),(1.05,.5),(.95,2.1),(1.25,2.6),(1.55,2.9),(1.60,3.3),(1.35,3.35),(1.2,3.0)],20,(4,5)),DK,M((18.4,6.2,0))); p.add(ring(1.58,.12,22,6),GOLD,M((18.4,9.35,0))); p.add(lathe([(1.5,0),(1.4,.5),(1.35,1.0),(.95,1.55),(0,1.75)],20),GOLD,M((13.6,6.2,0))); p.add(lathe([(.9,0),(.8,.9),(.95,1.0),(.5,1.4),(0,1.45)],16),RED2,M((9.6,6.3,0))); p.add(ball(.35,10,7),GOLD,M((9.6,7.85,0)))
    for k in (1,-1): # running boards, pipes, tanks
        p.add(box(15.5,.24,2.2,.06),DK,M((12.6,.55,k*4.6))); p.add(plain(15.5,.10,.1),GOLD,M((12.6,.70,k*5.72))); p.add(tube([(6.5,5.0,k*3.0),(17,5.0,k*3.0)],.09,6),GOLD); p.add(box(3.4,1.5,1.7,.15),DK,M((17.2,-1.0,k*4.6))); p.add(ring(.62,.08,16,5),GOLD,ax(18.95,-1.0,k*4.6)); p.add(box(4.2,2.2,.9,.12),RED2,M((8.8,1.8,k*4.6))); [p.add(plain(1.0,.12,1.0),GOLD,M((6.0-.0,-1.9+i*.8,k*5.6)),opt=1) for i in range(3)]
        p.add(lathe([(0,0),(.55,0),(.62,.5),(.45,.8),(0,.85)],14),GOLD,ax(20.0,1.5,k*3.3)); p.add(ball(.42,10,7),'#fff6cf',M((20.95,1.5,k*3.3),(0,0,0),(.5,1,1)),glow=('#fff0b0',9,'#fff6d8',.6),var=0)
    p.add(plain(21,1.1,3.4),DK,M((10.5,-.4,0))); p.add(box(.7,1.3,10.6,.08),RED,M((20.3,-.5,0))); [p.add(lathe([(.35,0),(.35,.7),(.75,.75),(.7,.95),(0,1.0)],14),GOLD,ax(20.6,-.5,k*3.4)) for k in (1,-1)]
    for i in range(9): z=-4.0+i; p.add(tube([(20.5,-1.1,z),(22.4-.10*abs(z)**1.3,-2.75,z*.9)],.13,5),GOLD if i%2 else '#4a4658')
    # the cab: windows with light, a roof
    p.add(plain(.2,6.6,11.6),RED2,M((6.1,3.1,0))); 
    for k in (1,-1): p.add(box(5.8,2.6,.24,.05),RED,M((3.1,1.0,k*5.7))); [p.add(box(.5,3.4,.24,.05),RED,M((x,3.9,k*5.7))) for x in (.45,3.1,5.75)]; p.add(box(5.8,.9,.24,.05),RED,M((3.1,5.9,k*5.7))); [p.add(quad(2.2,2.7,0),'#ffd98a',M((x,3.75,k*5.62),(0,0 if k>0 else PI,0)),glow=('#ffb860',2.2,'#b9cad4',.25),var=0) for x in (1.78,4.42)]; p.add(plain(5.8,.10,.1),GOLD,M((3.1,2.36,k*5.84))); p.add(ring(.62,.07,18,5),GOLD,M((3.1,1.0,k*5.86),(HP,0,0)))
    V,F=grid(4,10,lambda u,v:(-.9+8.2*u,)+(lambda q:(q[1],q[0]))(prof(v*10,10,6.3,6.35,1.3))); N=normals(V,F); F=F if N[len(V)//2][1]>0 else F[:,::-1]; p.add((V,F),DK); p.add((V-[0,.1,0],F[:,::-1]),GOLD,var=0)
    return p
def tender():
    p=Piece(); p.add(box(9.0,4.2,10.8,.2),'#8f2a38',M((0,2.1,0))); p.add(plain(9.1,.12,11.0),GOLD,M((0,3.7,0))); p.add(plain(9.1,.12,11.0),GOLD,M((0,.5,0))); p.add(blob([((-2+R(i)*4.6,4.0+.5*R(i+3),-3.6+7.2*R(i+7)),1.2+.4*R(i)) for i in range(12)],.35,500,1,.35,4),'#2a2836'); p.add(plain(9.4,.7,9),'#2a2a38',M((0,-.4,0)))
    for k in (1,-1): p.add(box(6.4,.6,.35,.06),'#36364a',M((0,-1.55,k*4.75)))
    return p
def bellows(L): 
    p=Piece(); n=int(L/.36)
    for i in range(n): p.add(plain(.22,5.3,9.0-.5*(i%2)),['#2a2836','#38364a'][i%2],M((-L/2+(i+.5)*L/n,2.35-.12*(i%2),0)))
    p.add(plain(L+.6,.5,1.2),'#2a2a38',M((0,-1.0,0))); return p
def outside(meta):
    p=Piece(); roofout(p,2*LX+.5); under(p,2*LX+.3)
    for s in (1,-1): p.add(plain(.14,TOP+.4,2*WZ+.3),BLUE,M((s*(LX+.22),(TOP-.4)/2,0)))
    W['skin'].put(p); c=W['cars']; g=3.0
    for s in (1,-1): c.put(bellows(g),M((s*(LX+.25+g/2),0,0)))
    c.put(coach(),M((-(LX+.25+g+13.2),0,0))); c.put(bellows(g),M((-(LX+.25+g*1.5+26.4),0,0))); c.put(coach(tail=1),M((-(LX+.25+g*2+13.2+26.4),0,0)))
    x0=LX+.25+g; c.put(tender(),M((x0+4.6,0,0))); c.put(bellows(1.0),M((x0+9.6,0,0))); c.put(engine(),M((x0+10.0,0,0)))
    big=[x0+10.0+x for x in (8.0,11.9,15.8)]; meta['wheels']=[[round(x,2),RAIL+1.75,1.75] for x in big]+[[round(x0+10.0+19.3,2),RAIL+1.0,1.0],[round(x0+12.0,2),RAIL+1.15,1.15],[round(x0+2.2,2),RAIL+1.0,1.0],[round(x0+7.0,2),RAIL+1.0,1.0]]
    for q in (0,-(LX+.25+g+13.2),-(LX+.25+g*2+13.2+26.4)):
        for e in (1,-1): meta['wheels']+=[[round(q+e*(13.1-4.4)+k*1.75,2),RAIL+.95,.95] for k in (1,-1)]
    meta['steam']=[round(x0+28.4,2),9.6,0.]; meta['beam']=[round(x0+31.0,2),1.5,3.3]
# ---------------------------------------------------------------- the land
Q_=World(); 
def pn(x,z,s=1.): # like noise, but the same again after 360 m
    a=np.asarray(x,float)/L_*TAU; r=L_/TAU; return noise(np.cos(a)*r/s+np.asarray(z,float)/s*.83+7.3,np.sin(a)*r/s+np.asarray(z,float)/s*.57)
def riv(z): return 282+13*np.sin(np.asarray(z,float)/34.)+.0009*np.asarray(z,float)**2
def wrapd(x,c): return (np.asarray(x,float)-c+L_/2)%L_-L_/2
SEA=-25.5
def land_(x,z):
    x,z=np.asarray(x,float),np.asarray(z,float); a=np.abs(z+4); h=-7.2+3.2*pn(x,z,30)*smooth(26,60,a)+9*pn(x+90,z,66)*smooth(46,120,a)+30*smooth(70,195,a)*(.75+.35*pn(x,z,52)); d=np.abs(wrapd(x,riv(z))); h=h*smooth(16,62,d)+(SEA-2.6)*(1-smooth(16,62,d))+(-7.2)*0; return h
def emb(x,z): # with the bank that carries the rails, but for the valley
    h=land_(x,z); d=np.abs(wrapd(x,282)); t=np.asarray(z,float); e=GROUND-np.maximum(0,np.maximum(t-10.5,-29.5-t))*.62; k=smooth(50,60,d); e=e-.45*smooth(11.2,9.0,np.abs(t+9.5)-9.5); return np.where(d>50,np.maximum(h,e*k+(-60)*(1-k)),h) # a little lower under the stones, which are a sheet of their own (bed)
def seg(x): return int((x%L_)//60)
def S_(x,z): return Q_['land%d%s'%(seg(x),'n' if abs(z+4)<44 else 'f')]
def terrain():
    zs=[0]; 
    while zs[-1]<196: zs.append(zs[-1]+max(2.2,(zs[-1]-20)*.13))
    zs=np.array(zs); zs=np.concatenate([-zs[:0:-1],zs])-4
    def col(V):
        x,z=V[:,0],V[:,2]; n=(pn(x,z,9)*.5+.5)[:,None]; o=hexc('#5f9a50')*(1-n)+hexc('#7db35a')*n; f=pn(x+40,z,38); fld=(np.floor((x+z*.3)/22)%3); wheat=((f>.18)&(np.abs(z+4)>40))[:,None]; o=np.where(wheat,hexc('#d8b95a')*(.92+.12*(fld[:,None]==1)),o); bank=smooth(2.6,.4,np.abs(z+9.5)-20.6)[:,None]*.55; d=np.abs(wrapd(x,282)); bank=bank*(d>49)[:,None]; o=o*(1-bank)+hexc('#a39a92')*bank; sh=smooth(3.4,.4,V[:,1]-SEA)[:,None]; o=o*(1-sh)+hexc('#cdb98a')*sh; return o
    for i in range(6):
        for far_ in (0,1):
            cx=60*i; Z=zs; nx=30 if far_ else 42
            V,F=grid(nx,len(Z)-1,lambda u,v:(cx+60*u,0,Z[int(round(v*(len(Z)-1)))])); F=F[:,::-1]; V[:,1]=emb(V[:,0],V[:,2]); c=V[F].mean(1); m=(np.abs(c[:,2]+4)<44) if far_==0 else (np.abs(c[:,2]+4)>=44); Q_['land%d%s'%(i,'nf'[far_])].add((V,F[m]),col,var=0)
def bed(): # the stones under the rails: rows between the sleepers, so that no point lies in the dark under one
    zz=[11.0,10.1,7.6,5.8,2.6,0,-2.6,-5.8,-9.8,-13.8,-17,-19.6,-22.2,-25.4,-27.2,-29.1,-30.0]; xx=[0]+[60/26*j+1.1-60/52 for j in range(1,26)]+[60]
    for i in range(6):
        V=np.array([(60*i+x,GROUND+(.05 if 0<k<len(zz)-1 else -.75),z) for k,z in enumerate(zz) for x in xx],float); n=len(xx); F=[]; on=np.abs(wrapd(V[:,0],282))<60.1; V[on,2]=np.minimum(V[on,2],10.45) # between the walls of the stone bridge
        for a in range(len(zz)-1):
            for b in range(n-1): k=a*n+b; F+=[(k,k+1,k+n),(k+1,k+n+1,k+n)]
        def col(V): x,z=V[:,0],V[:,2]; t=(pn(x*3,z,3.)*.5+.5)[:,None]; o=hexc('#8f857e')*(1-t)+hexc('#ada39a')*t; e=np.minimum(np.abs(z),np.abs(z+19.6))[:,None]; return o*(1-.14*(e<5.4))
        F=np.array(F); F=F if np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])[:,1].sum()>0 else F[:,::-1]; Q_['land%dn'%i].add((V,F),col,var=0)
def rails():
    for i in range(6):
        for t in (0,-19.6):
            for k in (1,-1): Q_['land%dn'%i].add(plain(60,.22,.22),'#b9b6c0',M((60*i+30,RAIL-.11,t+k*4.2)))
            for j in range(26): Q_['land%dn'%i].add(plain(.75,.20,10.6),'#5a4338',M((60*i+j*60/26+1.1,GROUND+.12,t)),opt=j%2)
def viaduct():
    x0,x1=222.,342.; n=7; w=(x1-x0)/n; Zc,ZW_=-9.8,19.6
    for i in range(n):
        cx=x0+(i+.5)*w; r=w/2-1.5; H=GROUND-.9; c=['#b3a79f','#a89c96','#bdb1a8'][i%3]; q=S_(cx,0); a=np.linspace(0,PI,13)
        for s in (1,-1): # the face with its arch
            z=Zc+s*ZW_; ys=H-r-1.2; V=[];F=[]
            for k,t in enumerate(a): X=cx-math.cos(t)*r; V+=[(X,ys+math.sin(t)*r,z),(X,H,z)]
            for k in range(12): b=k*2; F+=[(b,b+2,b+1),(b+1,b+2,b+3)]
            q.add((V,[f if s>0 else f[::-1] for f in F]),c,var=.03); [q.add(box(.95,.95,.5,.1),'#cfc4ba',M((cx-math.cos(t)*(r+.35),ys+math.sin(t)*(r+.35),z+s*.05),(0,0,PI-t+HP) if False else (0,0,-(t-HP))),var=.05) for t in np.linspace(.12,PI-.12,11)]
        V,F=grid(12,3,lambda u,v:(cx-math.cos(u*PI)*r,H-r-1.2+math.sin(u*PI)*r,Zc-ZW_+2*ZW_*v)); N=normals(V,F)[0]; F=F if N@(np.array([cx,V[0][1]-1,Zc])-V[0])>0 else F[:,::-1]; q.add((V,F),'#8f8580',var=0)
    for i in range(n+1):
        px=x0+i*w; b=min(float(land_(px,Zc+dz)) for dz in (-18,0,18))-1.5; h=GROUND-.9-b; q=S_(px-.1 if i==n else px,0); q.add(plain(3.0,h,2*ZW_+.02),'#a89c96',M((px,b+h/2,Zc)),var=.04); [q.add(plain(3.7,h,1.6),'#bdb1a8',M((px,b+h/2,Zc+s*(ZW_+.4)))) for s in (1,-1)]; q.add(box(4.2,.6,2*ZW_+2.6,.12),'#cfc4ba',M((px,GROUND-6.6 if h>9 else GROUND-1.4,Zc)))
    for i in range(12):
        cx=x0+5+i*10; q=S_(cx,0); q.add(plain(10.02,.95,2*ZW_+1.6),'#b3a79f',M((cx,GROUND-.55,Zc)),var=.03); [q.add(box(10,.5,1.1,.1),'#cfc4ba',M((cx,GROUND+.35,Zc+s*(ZW_+.4)))) for s in (1,-1)]; [q.add(plain(.8,1.2,.8),'#cfc4ba',M((cx-4,GROUND+.9,Zc+s*(ZW_+.4)))) for s in (1,-1)]
def lamp_(run,x,y,z,h=4.2,k=.9):
    q=S_(x,z); q.add(tube([(x,y,z),(x,y+h,z)],.11,6,.08),'#36404e'); q.add(lathe([(.12,0),(.26,.5),(.26,.54)],7),'#ffe0a0',M((x,y+h,z)),glow=('#ffb95a',7,'#fff2d0',.4),var=0); q.add(lathe([(.34,.54),(.10,.82),(0,.84)],7),'#36404e',M((x,y+h,z))); run['glow'].append([x,y+h-.2,z,1.6]); run['bulb'].append([round(x,1),round(y+h+.28,2),round(z,1),k])
def country(run):
    pine_=pine
    T=[]; ok=lambda x,z,r:all(math.hypot(float(wrapd(x,a)),z-b)>r+c for a,b,c in T); g=lambda x,z:float(emb(x,z))
    # a village with a church on either side, its station in front
    c=Piece(); c.add(plain(5,16,5),'#e8dcc4',M((0,8,0))); c.add(lathe([(3.7,16),(0,27)],4),'#5f7a8a',M((0,0,0),(0,PI/4,0))); c.add(plain(7,9,15),'#e8dcc4',M((0,4.5,-9.8))); c.add(([(-4.2,8.6,-17.6),(-4.2,8.6,-2),(0,14,-2),(0,14,-17.6),(4.2,8.6,-2),(4.2,8.6,-17.6)],[(0,1,2),(0,2,3),(3,2,4),(3,4,5),(1,4,2),(0,3,5)]),'#8a463c'); [c.add(quad(1.0,2.6,z),'#ffcf6a',M((0,y,0)),glow=('#ffc46a',2.4,'#9fb8c8',.25),var=0) for y,z in ((11,2.53),(5,2.53))]; [c.add(quad(1.0,3.2,3.53),'#ffcf6a',M((0,5,-6-i*4),(0,s*HP,0)),glow=('#ffc46a',2.4,'#9fb8c8',.25),var=0) for i in range(3) for s in (1,-1)]
    for x,z in ((66,-66),(24,72)): S_(x,z).put(c,M((x,g(x,z)-.4,z),(0,.3 if z<0 else 2.8,0),1.15)); T.append((x,z,11))
    P0,P1=30,96; y=GROUND+1.7 # platform in front
    for i in range(6): cx=P0+5.5+i*11; q=S_(cx,15); q.add(plain(11.02,5.0,8.4),'#a89c96',M((cx,y-2.5,15.4)),var=.03); q.add(box(11,.3,8.8,.05),'#cfc4ba',M((cx,y,15.4)))
    st=Piece(); st.add(plain(20,6,7),'#d8b98a',M((0,3,0))); st.add(([(-11,5.8,-4.6),(-11,5.8,4.6),(11,5.8,4.6),(11,5.8,-4.6),(-8,9.4,0),(8,9.4,0)],[(1,2,5),(1,5,4),(3,0,4),(3,4,5),(0,1,4),(2,3,5)]),'#8a463c'); [st.add(quad(1.5,2.4,3.53),'#ffcf6a',M((-8+i*3.2,3.0,0),(0,PI,0)) if False else M((0,0,0),(0,PI,0)) @ M((-8+i*3.2,3.0,0)),glow=('#ffc46a',2.6,'#9fb8c8',.25),var=0) for i in range(6)]; st.add(plain(22,.25,5),'#5f7a8a',M((0,4.9,-5.6),(.12,0,0))); [st.add(tube([(-9.6+i*4.8,0,-7.6),(-9.6+i*4.8,4.6,-7.6)],.13,6),'#5f7a8a') for i in range(5)]; st.add(ring(.8,.12,16,5),GOLD,M((0,7.2,-3.9),(HP-.5,0,0))); S_(64,24).put(st,M((64,y,23.2))); T.append((64,24,14))
    for x in (34,48,80,93): lamp_(run,x,y,18.6)
    for x,k in ((40,1),(86,-1)): q=S_(x,18); q.add(box(3.2,.16,.9,.04),'#8a5a34',M((x,y+.7,18.2))); q.add(box(3.2,.7,.12,.04),'#8a5a34',M((x,y+1.2,18.6))); [q.add(plain(.14,.7,.8),'#36404e',M((x+e,y+.35,18.2))) for e in (1.2,-1.2)]
    # a crossing with its keeper's house, a lane over the fields
    for z0,z1 in ((11,190),(-31,-190)):
        zz=np.arange(z0,z1,5. if z1>0 else -5.); V=[]
        for z in zz: x=132+6*math.sin(z/30); V+=[(x-2.4,g(x-2.4,z)+.16,z),(x+2.4,g(x+2.4,z)+.16,z)]
        F=np.array([t for i in range(len(zz)-1) for t in ((i*2,i*2+1,i*2+2),(i*2+1,i*2+3,i*2+2))]); V=np.array(V); N=normals(V,F); F=F if N[4][1]>0 else F[:,::-1]; cz=V[F].mean(1)
        for q in ('n','f'): m=(np.abs(cz[:,2]+4)<44)==(q=='n'); m.any() and Q_['land2%s'%q].add((V,F[m]),'#c9ae84',var=0)
    for z in (12.6,-32): q=S_(132,z); [q.add(plain(.5,3.2,.5),'#e9e2d2',M((132+e*3.6,g(132,z)+1.6,z))) for e in (1,-1)]; [q.add(plain(1.1,.34,.3),['#d8503c','#f3f1ea'][i%2],M((129+i*1.1,g(132,z)+2.7,z))) for i in range(7)]; lamp_(run,137.5,g(137.5,z),z,3.6)
    for i in range(260): # houses near the village, the crossing and by the river
        a=(((40+60*R(i),(-1 if R(i+5)>.45 else 1)*(38+50*R(i+9)))) if i%3 else ((112+46*R(i),(-1 if R(i+5)>.5 else 1)*(36+44*R(i+9))) if i%2 else (180+30*R(i),(-1 if R(i+5)>.5 else 1)*(40+90*R(i+9))))); x,z=a[0],a[1]-4
        if len(T)>74 or not ok(x,z,6.2) or abs(float(wrapd(x,132)))<7: continue
        S_(x,z).put(hut(i),M((x,g(x,z)-.3,z),(0,math.atan2(0,-z)+.6*(R(i)-.5),0),2.0+.5*R(i+2)),paints(i),**(dict(opt=1) if abs(z)>70 and i%2 else {})); T.append((x,z,5.2))
    for i,(x,z) in enumerate(((52,-38),(84,-44),(112,34),(150,-40),(196,36),(18,34),(330,40),(306,-46))): y_=g(x,z); y_>SEA+1 and lamp_(run,x,y_,z,4.6)
    for x in np.arange(6,360,30): # poles with their wires, on both sides
        if abs(float(wrapd(x,282)))<62: continue
        for z in (12.4,-31.4): 
            y=g(x,z); q=S_(x,z); q.add(tube([(x,y-.5,z),(x,y+11,z)],.20,6,.14),'#4a362c'); [q.add(plain(.16,.18,2.6),'#4a362c',M((x,y+h,z))) for h in (10.2,9.2)]; [q.add(ball(.13,5,4),'#dfe8ea',M((x,y+h+.18,z+e)),opt=1) for h in (10.2,9.2) for e in (1.1,-1.1)]
            if abs(float(wrapd(x+30,282)))>=62:
                y2=g(x+30,z)
                for e in (1.1,-1.1): f=lambda t:(x+30*t,(y+10.4)*(1-t)+(y2+10.4)*t-1.5*4*t*(1-t),z+e); q.add(tube([f(t) for t in np.linspace(0,1,9)],.035,3,caps=False),'#2a2436',var=0)
    n=0
    for i in range(3600):
        x=R(i+3)*L_; z=-4+(-1 if R(i+77)>.5 else 1)*(32+155*R(i+501)**1.25); d=abs(float(wrapd(x,riv(z)))); y=g(x,z); a=abs(z+4)
        if d<24 or not ok(x,z,2.2) or abs(float(wrapd(x,132+6*math.sin(z/30))))<5: continue
        dens=float(pn(x,z,34))+.55*(130<x<225)+.35*(a>90)
        if float(pn(x+40,z,38))>.14 and a>40 and dens<.7 or dens<.10: continue
        k=(1.7+1.0*R(i+5)); S_(x,z).put(tree(i,k*1.15,2,1+i%4) if (i%3 and not 150<x<225) else pine_(i,k*1.1,2),M((x,y-.3,z),(0,i,0)),**(dict(opt=1) if (a>60 and i%3) or i%5==0 else {})); n+=1
        if n>620: break
    print('trees',n,'houses',len(T))
    for i in range(26): # reeds of rock at the river, hay on the fields
        z=-170+13*i; e=1 if i%2 else -1; x=float(riv(z))+e*(20+4*R(i)); S_(x,z).add(rock(i),'#9b958c',M((x,g(x,z)+.4,z),(0,i,0),(3+2*R(i),2.4,2.6)))
    for i in range(40):
        x,z=R(i+900)*L_,-4+(1 if i%2 else -1)*(44+60*R(i+950)); 
        if float(pn(x+40,z,38))>.2 and ok(x,z,2) and abs(float(wrapd(x,riv(z))))>30: S_(x,z).put(Piece([(*lathe([(1.5,0),(1.6,.8),(1.1,1.9),(0,2.5)],10),'#e8c86a',{})]),M((x,g(x,z),z)))
    # the river, and boats on it
    V,F=grid(22,40,lambda u,v:(float(riv(-198+394*v))-34+68*u,SEA,-198+394*v)); Q_['water'].add((V,F[:,::-1] if normals(V,F)[0][1]<0 else F),'#3b6f9c',var=0)
    for z,e in ((44,1),(-52,-1),(86,-1)): x=float(riv(z))+e*13; q=S_(x,z); q.add(box(9,.3,2.2,.05),'#8a5a34',M((x+e*3,SEA+.8,z))); [q.add(tube([(x+e*k,SEA-2,z),(x+e*k,SEA+1.4,z)],.2,6),'#6b4226') for k in (-1,3,7)]; lamp_(run,x-e*1.0,SEA+.9,z,3.0,1.2)
def layland():
    run=dict(glow=[],bulb=[]); terrain(); bed(); rails(); viaduct(); country(run)
    mountains(Q_,((244,64,96,'#5f8f7a','#7fa0a8',40),(312,112,110,'#6f86ac','#8fa3c6',52)),base=-6); return run
if __name__=='__main__':
    out=sys.argv[1]; smp=int(sys.argv[2]) if len(sys.argv)>2 else 16; meta=layout(); run=layland(); nl=dict(sky=('#7a6aa6','#24357a',1.05),sun=((4,9,-8),'#a9bcff',2.6,.06)); dl=dict(sky=('#ffe9cc','#8ec5f2',1.0),sun=((-8,11,9),'#ffecc8',4.2,.03))
    inn=[('POINT',(x,4.9,0),'#ffcf94',300,1.0) for x in (-5.5,0,5.5)]
    a=finish(None,'train',W,meta,dict(lamp=('#ffb866',150),night=dict(**nl,up=-.1,extra=inn),day=dict(**dl,up=-.1,lamps=.3,extra=[(k,p,'#fff0dc',e*1.7,r) for k,p,_,e,r in inn])),smp)
    G0=[list(g) for g in meta['glow']]
    b=finish(None,'train',Q_,run,dict(lamp=('#ffb866',620),night=nl,day=dl),max(3,smp//2),proxy=(),after=lambda res:mirror(Q_,res,'water',(300,14,70),('#8a78a8','#24357a','#ffe6c0','#6fb6ea')))
    W.data.update(Q_.data)
    for n in (0,1): a[n].update(b[n])
    meta['glow']=[g[:4] for g in G0]; meta['run']=run['bulb']; meta['rail']=RAIL
    write(out+'/train',W,a[1],a[0],meta)
