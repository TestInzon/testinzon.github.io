"""lodge.py OUTDIR [samples] : a log house in the snow, its great room and the whole white valley round it. y=0 is the floor of the room.
One world: the windows look out on the valley, and from outside one looks in on the room itself."""
from land import *
W=World(); A=8.8; H=8.2; OUT=-.62
LOG=['#9a6a40','#8d5f38','#a87548']; LOGO=['#8a5a34','#7d5130','#95653c']; WOOD,WOOD2,TRIM='#7b4c30','#5f3a24','#a8764a'
def pisteline(): return curve([(66,-62),(58,-44),(63,-30),(49,-16),(50,-2),(35,10),(24,16)],8)
PI_=pisteline(); 
def ground(x,z):
    x,z=np.asarray(x,float),np.asarray(z,float); r=np.hypot(x,z); flat=smooth(16,30,np.hypot(x*.95,z-3)); h=1.5*noise(x/14,z/14)*flat+7*noise(x/52+2,z/52)*smooth(34,95,r)
    h=h-5.0*smooth(-17,-34,z)*smooth(-74,-46,z)+27*smooth(-52,-165,z)+13*smooth(-30,-120,x)+11*smooth(40,150,z)+smooth(20,64,x)*21*np.exp(-((z+20)/46)**2)+14*smooth(90,190,x); return OUT+h*flat
RC=[curve(p) for p in ([(3,12.6),(9,13.4),(20,14.2),(34,16.5),(52,24),(80,34)],[(-7,12.6),(-13,13.6),(-24,13.2),(-38,9),(-56,-6),(-74,-30),(-70,-62)],[(-1.8,15.5),(-2.4,24),(1,38),(-3,56),(8,82)])]; RP=np.concatenate(RC)
def offroad(x,z): return np.min(np.hypot(RP[:,0]-x,RP[:,1]-z))
def offpiste(x,z): return np.min(np.hypot(PI_[:,0]-x,PI_[:,1]-z))
gnd,near,far=sectors(); g=lambda x,z:float(ground(x,z))
def split(vf,col,by=gnd,**o): # faces into their sectors
    V,F=np.asarray(vf[0],float),np.asarray(vf[1],int); c=V[F].mean(1); nm=np.array([by(a,b) for a,_,b in c]); [W[q].add((V,F[nm==q]),col,**o) for q in sorted(set(nm))]
def hs(m,L,r,c,n=5,**o): # half a log against a wall, along x, its round side to z
    k=max(1,int(L/1.6)); V=[];F=[]
    for i in range(k+1):
        for j in range(n+1): a=-HP+PI*j/n; V.append((-L/2+L*i/k,r*math.sin(a),r*math.cos(a)))
    for i in range(k):
        for j in range(n): a=i*(n+1)+j; b=a+n+1; F+=[(a,b,a+1),(a+1,b,b+1)]
    V=np.array(V) @ m[:3,:3].T+m[:3,3]; c0=V.mean(0); return V,np.array(F)
R0=.245; ROWS=int(round((H+.1)/(R0*1.86)))
def logwall(side,holes,inside=True): # side: 0 back (-z), 1 right (+x), 2 front (+z), 3 left (-x). holes: (from, to, low, high) along the wall
    D=A if inside else A+.62; m0=M((0,0,0),(0,[0,-HP,PI,HP][side],0)) @ M((0,0,-D)); 
    if not inside: m0=m0 @ M((0,0,0),(0,PI,0))
    top_=ROWS if inside else ROWS+1; r=R0 if inside else R0
    for i in range(top_):
        y=R0+i*R0*1.86+(0 if inside else -.35); parts=[(-D-(.0 if inside else .45),D+(0 if inside else .45))]
        for a,b,lo,hi in holes:
            if not inside: a,b=-b,-a
            if lo-.1<y<hi+.1: parts=[q for p in parts for q in ((p[0],min(p[1],a)),(max(p[0],b),p[1])) if q[1]-q[0]>.06]
        for a,b in parts:
            V,F=hs(m0 @ M(((a+b)/2,y,0)),b-a,r,'',5 if inside else 4); c=(LOG if inside else LOGO)[int(R(i*7+side*3+a)*3)]; split((V,F),c,(lambda x,z:near(x,z)) if inside else (lambda x,z:'skin'),var=.05)
            if not inside:
                for e in (a,b):
                    if abs(abs(e)-D-.45)<.01: q=m0 @ M((e,y,0),(0,HP*np.sign(e),0)); W['skin'].add(cyl(R0*.94,R0*.94,.03,7),'#dcb47e',q @ M((0,0,0),(HP,0,0)))
WIN={0:[(-7.6,-3.9),(3.9,7.6)],3:[(-3.4,3.0)],2:[(-7.0,-3.0),(5.0,7.9)],1:[(-4.6,-.4)]} # in the wall's own direction, seen from inside
Y0,Y1=1.05,6.2; DOOR=(1.9,4.0) ; HALLR=(5.0,6.9); HALLL=(-6.9,-5.0)
HOLES={0:[(a,b,Y0,Y1) for a,b in WIN[0]],1:[(a,b,Y0,Y1) for a,b in WIN[1]]+[(*HALLR,0,3.0)],2:[(a,b,Y0,Y1) for a,b in WIN[2]]+[(*DOOR,0,3.6)],3:[(a,b,Y0,Y1) for a,b in WIN[3]]+[(*HALLL,0,3.0)]}
def wm(side): return M((0,0,0),(0,[0,-HP,PI,HP][side],0)) @ M((0,0,-A)) # x along the wall, z into the room
def great(side,a,b,cur='#b8483c'): # a great window: frame, bars, a sill with snow outside, curtains
    m=wm(side); p=Piece(); cx,w=(a+b)/2,b-a; cy,h=(Y0+Y1)/2,Y1-Y0; n=max(2,int(round(w/1.35)))
    for x in (a,b): p.add(box(.24,h+.5,.95,.05),WOOD,M((x,cy,-.30)))
    for y in (Y0-.06,Y1+.06): p.add(box(w+.5,.24,.95,.05),WOOD,M((cx,y,-.30)))
    for i in range(1,n): p.add(box(.10,h,.16,.03),WOOD,M((a+w*i/n,cy,-.30)))
    for y in (Y0+h*.36,Y0+h*.68): p.add(box(w,.09,.14,.03),WOOD,M((cx,y,-.30)))
    p.add(box(w+.9,.10,.62,.04),TRIM,M((cx,Y0-.0,.24))); 
    for i in range(int(w/.42)): p.add(ball(1,7,5),'#f2f6fd',M((a+.25+i*.42,Y0+.10,-.62),(0,0,0),(.30,.10+.09*R(i+a),.24)))
    for i in range(1,n): 
        for y in (Y0+h*.36,Y0+h*.68): p.add(ball(1,6,4),'#f2f6fd',M((a+w*(i-.5)/n,y+.06,-.40),(0,0,0),(w/n*.42,.045,.07)),opt=1)
    for k,x0 in ((1,b+.12),(-1,a-.12)): # curtains in folds, gathered in the middle
        V,F=grid(14,7,lambda u,v:(x0-k*(.0+(.86-.40*math.sin(v*PI)**2)*u)+.0,Y1+.42-(h+.85)*v,.34+.085*math.sin(u*TAU*3.2)*(1-.35*math.sin(v*PI)))); F=F if k<0 else F[:,::-1]; p.add((V,F[:,::-1]),cur,var=.03,low=(Y0-.6,Y1,.85)); p.add((V-[0,0,.02],F),cur,var=0,opt=1)
        p.add(box(.52,.09,.20,.03),'#e8c06a',M((x0-k*.24,Y0+h*.42,.36)))
    p.add(tube([(a-.65,Y1+.44,.36),(b+.65,Y1+.44,.36)],.055,7),WOOD2); [p.add(ball(.10,8,6),'#d9a441',M((x,Y1+.44,.36))) for x in (a-.72,b+.72)]
    c=m @ np.array([cx,0,0,1]); W[near(c[0],c[2])].put(p,m)
    # from outside: a frame, shutters, snow on the ledge
    q=Piece(); o=m @ M((0,0,-.62),(0,PI,0)); 
    for x in (a-.18,b+.18): q.add(box(.26,h+.7,.16,.04),TRIM,M((-x,cy,.28)))
    for y in (Y0-.2,Y1+.2): q.add(box(w+.75,.24,.20,.04),TRIM,M((-cx,y,.30)))
    [q.add(box(.72,h+.3,.10,.03),'#4d7a6a',M((-x,cy,.28))) for x in (a-.72,b+.72)]; [q.add(box(.60,.09,.06,.02),TRIM,M((-x,cy+y,.35)),opt=1) for x in (a-.72,b+.72) for y in (-1.3,1.3)]
    q.add(ball(1,12,6),'#f4f8ff',M((-cx,Y0-.02,.42),(0,0,0),(w*.54,.15,.26))); W['skin'].put(q,o)
def books(p,x0,x1,y,z,h,seed,m=None,d=.30):
    cs=['#a8432f','#2f5d6b','#c9973f','#4d6b46','#5d4270','#d8c9a4','#7a3b2a','#3f6fa0']; x=x0; i=0
    while x<x1-.06:
        w=.05+.055*R(seed+i); k=h*(.70+.28*R(seed+i*3)); lean=.16 if R(seed+i*5)>.93 else 0; c=cs[int(R(seed+i*7)*8)]; T=(m if m is not None else np.eye(4)) @ M((x+w/2,y+k/2,z),(0,0,lean)); p.add(plain(w*.92,k,d*(.8+.2*R(i+seed*2))),c,T,var=.05); 
        if R(seed+i*9)>.55: p.add(plain(w*.94,k*.07,.01),'#e8c871',T @ M((0,k*.25,d*.5)),opt=1,var=0)
        x+=w+.006+lean*.2; i+=1
        if R(seed+i*11)>.94: x+=.16
def fireplace():
    p=Piece(); S_=['#9a9290','#8a8488','#aaa198','#7d787e']; HH=H+.3
    p.add(plain(4.2,HH,.9),'#6a6468',M((0,HH/2,.35)))
    for r in range(18):
        n=6 if r<6 else 5; w=4.4-(.9 if r>=6 else 0); y=.24+r*.475
        for i in range(n):
            x=-w/2+w*(i+.5)/n+(.10 if r%2 else -.10); 
            if r<5 and abs(x)<1.28: continue
            p.add(box(w/n*(.94+.05*R(i+r)),.45,.30+.12*R(r*7+i),.09),S_[int(R(r*6+i)*4)],M((x,y,.86),(0,(R(i*3+r)-.5)*.08,(R(r+i*5)-.5)*.06)),var=.08)
    if True: # the shaft above gets slimmer
        pass
    p.add(plain(2.6,2.30,.30),'#1d1214',M((0,1.15,.60))); [p.add(quad(2.6,2.3,0),'#4a2a22',M((0,1.15,.76)),glow=('#ff7a30',.9,'#ff8a40',.18),var=0)]
    for i in range(7): a=PI*(i+.5)/7; p.add(box(.50,.46,.52,.08),S_[(i+1)%4],M((math.cos(a)*1.34,1.62+math.sin(a)*.82,.92),(0,0,a+HP)),var=.06) # an arch of cut stones
    for k in (1,-1): [p.add(box(.46,.52,.52,.08),S_[(i+(k>0))%4],M((k*1.36,.42+i*.50,.92)),var=.06) for i in range(3)]
    p.add(box(4.9,.26,1.05,.07),WOOD2,M((0,2.98,.98))); [p.add(box(.26,.42,.72,.05),WOOD2,M((x,2.66,.92))) for x in (-1.95,1.95)]
    for i in range(7): p.add(box(.72,.20,1.5,.05),S_[i%4],M((-2.16+i*.72,.10,1.35)),var=.06)
    for i in range(5): a=(i-2)*.5; p.add(tube([(a*1.2,.32,1.28),(a*.4,.52,.98),(a*.1,.78,.86)],.11,7,.08),'#4a3022',glow=('#ff5a18',.35,'#ff5a18',.05))
    p.add(box(1.6,.10,.7,.03),'#ff8a3a',M((0,.24,1.05)),glow=('#ff6a20',2.4,'#ff8a40',.5),var=0)
    for k in (.72,-.72): p.add(tube([(k,.2,1.55),(k,.72,1.55)],.04,6),'#2a2430'); p.add(ball(.07,7,5),'#d9a441',M((k,.76,1.55))); 
    p.add(tube([(-.72,.44,1.55),(.72,.44,1.55)],.025,5),'#2a2430')
    # on the shelf: jars, a garland with berries, a small ship in a bottle, candles
    for x,c,h in ((-1.95,'#b8483c',.42),(-1.60,'#efe6d2',.30),(1.75,'#2f5d6b',.46),(2.1,'#d9a441',.30)): p.add(lathe([(0,0),(.13,0),(.16,h*.5),(.10,h*.86),(.12,h),(.10,h)],10),c,M((x,3.11,1.05)))
    for i in range(23):
        x=-2.2+i*.2; y=2.95-.30*abs(math.sin(i/22*PI*3)); p.add(ball(1,6,4),['#3f7a52','#35694a','#4b8a58'][i%3],M((x,y,1.52),(0,i,0),(.17,.11,.12)),var=.1); 
        if i%4==2: p.add(ball(.055,6,4),'#d8503c',M((x,y-.05,1.62)))
    for x in (-.55,-.25,.35): h=.22+.12*R(x*9+3); p.add(cyl(.055,.055,h,8),'#f6efdc',M((x,3.11,1.12))); p.add(ball(1,6,5),'#ffd070',M((x,3.11+h+.07,1.12),(0,0,0),(.032,.065,.032)),glow=('#ffc060',9,'#ffd070',.6),var=0)
    for k,c in ((1,'#d8503c'),(-1,'#3f86b0')): # crossed skis
        T=M((0,4.75,1.16+k*.04),(0,0,k*.52)); p.add(slab([(-.12,-1.55),(.12,-1.55),(.12,1.35),(.05,1.62),(-.05,1.62),(-.12,1.35)],.05,.012),c,T); p.add(box(.16,.42,.09,.02),'#efe6d2',T @ M((0,-.1,.04)))
    return p
def sofa():
    p=Piece(); p.add(box(3.4,.55,1.35,.16),'#41705c',M((0,.45,0))); p.add(box(3.4,1.05,.46,.18),'#4d7f69',M((0,1.0,-.52),(-.10,0,0)))
    for k in (1,-1): p.add(box(.50,.92,1.40,.18),'#4d7f69',M((k*1.72,.62,.02))); p.add(box(1.42,.24,1.12,.10),'#558a73',M((k*.73,.80,.06)))
    for x,c in ((-1.05,'#e8c06a'),(1.05,'#d8503c'),(.55,'#efe6d2')): p.add(box(.66,.60,.24,.11),c,M((x,1.15,-.12),(-.28,0,x*.14)))
    for i in range(6): p.add(box(.74,.05,.17,.015),['#b8483c','#efe6d2'][i%2],M((-1.72,1.10+.0,-.45+i*.17))); p.add(box(.05,.52,.17,.015),['#b8483c','#efe6d2'][i%2],M((-1.35,.86,-.45+i*.17)))
    for x in (-1.5,1.5):
        for z in (-.5,.5): p.add(cyl(.07,.05,.2,7),WOOD2,M((x,0,z)))
    return p
def shelf_(seed,w=2.7):
    p=Piece(); p.add(plain(w,3.7,.08),'#4a2c1c',M((0,1.85,-.22))); 
    for x in (-w/2,w/2): p.add(box(.12,3.8,.56,.03),WOOD2,M((x,1.9,0)))
    for r in range(6): p.add(box(w+.1,.09,.56,.02),WOOD2,M((0,.10+r*.72,0)))
    p.add(box(w+.35,.16,.70,.04),WOOD,M((0,3.86,.02)))
    for r in range(5): 
        if r==2: books(p,-w/2+.1,.1,.15+r*.72,-.02,.60,seed+r*31); p.add(lathe([(0,0),(.14,0),(.19,.12),(.10,.30),(.13,.36)],10),'#c8553d',M((.55,.15+r*.72,.03))); p.add(ball(.15,9,7),'#3f86b0',M((.98,.42+r*.72,.03))); p.add(tube([(.98,.15+r*.72,.03),(.98,.28+r*.72,.03)],.05,6),'#d9a441')
        else: books(p,-w/2+.1,w/2-.08,.15+r*.72,-.02,.60,seed+r*31)
    return p
def clock_(): # the cuckoo's house; bird, hands and weight are the game's
    p=Piece(); p.add(box(.86,.86,.42,.04),WOOD,M((0,0,0))); 
    for k in (1,-1): p.add(box(.84,.09,.66,.02),WOOD2,M((k*.28,.60,.05),(0,0,-k*.70)))
    p.add(slab([(-.43,.42),(.43,.42),(0,.86)],.38,.02),WOOD,M((0,0,0))); p.add(cyl(.27,.27,.03,20),'#f8f1e0',M((0,-.08,.21),(HP,0,0))); p.add(ring(.275,.03,20,5),'#d9a441',M((0,-.08,.235),(HP,0,0)))
    for i in range(12): a=i/12*TAU; p.add(plain(.02,.05,.01),'#3a2114',M((math.sin(a)*.21,-.08+math.cos(a)*.21,.246),(0,0,-a)),var=0)
    p.add(plain(.24,.26,.03),'#1d0f0a',M((0,.36,.205)),var=0); [p.add(ball(1,6,4),'#4b8a58',M((k*.30,.40-.12*j,.24),(0,0,k*.6),(.09,.05,.03))) for k in (1,-1) for j in range(3)]
    for x in (.16,-.16): p.add(tube([(x,-.42,.08),(x,-1.25-x,.08)],.010,3),'#d9a441'); p.add(lathe([(0,-.16),(.05,-.12),(.07,-.02),(.04,.10),(.01,.15)],7),WOOD2,M((x,-1.32-x,.08)))
    return p
def roof(L,w,h,rise,z0,over=1.1,snow=.55): # a gable along z, deep snow on it, icicles at its edge; L along z
    p=Piece(); W2=w/2+over; an=math.atan2(rise,w/2); sl=W2/math.cos(an)
    for k in (1,-1):
        T=M((k*W2/2,h+rise-math.tan(an)*W2/2,0),(0,0,-k*an)); n=int(L/1.1)
        p.add(plain(sl,.16,L+over*2),WOOD2,T)
        f=lambda u,v:(-sl/2+sl*u,.10+snow*(1-.35*abs(2*v-1)**6)*(1-(.55 if k>0 else 0)*u**9-(.55 if k<0 else 0)*(1-u)**9)+.09*math.sin(v*L*.8+u*3)+.06*math.sin(u*9+v*13),(-L/2-over)*(1-2*v)*1.0)
        V,F=grid(9,max(8,int(L*.9)),f); V[:,2]*=1.01; F=F if normals(V,F)[:,1].mean()>0 else F[:,::-1]; p.add((V,F),'#f3f7ff',T,var=.01)
        for e in (0,1): # the snow's own thickness at its ends
            v=e; row=[f(u,v) for u in np.linspace(0,1,10)]; low_=[(x,.05,z) for x,y,z in row]; Q=np.array(row+low_); FF=[t for i in range(9) for t in ((i,i+1,i+11),(i,i+11,i+10))]; FF=np.array(FF); FF=FF if (np.cross(Q[1]-Q[0],Q[11]-Q[0])[2]>0)==(row[0][2]>0) else FF[:,::-1]; p.add((Q,FF),'#e6eefb',T,var=.01)
        u=1 if k>0 else 0; row=[f(u,v) for v in np.linspace(0,1,14)]; low_=[(x,-.05,z) for x,y,z in row]; Q=np.array(row+low_); FF=np.array([t for i in range(13) for t in ((i,i+1,i+15),(i,i+15,i+14))]); nn=np.cross(Q[1]-Q[0],Q[15]-Q[0]); FF=FF if (nn[0]>0)==(k>0) else FF[:,::-1]; p.add((Q,FF),'#e6eefb',T,var=.01)
        for i in range(int(L*1.4)): z=-L/2-over*.8+(L+over*1.6)*(i+R(i)*.6)/(L*1.4); l=.25+.55*R(i*3+k); q=T @ np.array([k*sl/2-.0*k,-.05,z,1]); p.add(lathe([(0,-l),(.055,0)],5),'#cfe4fb',M(q[:3]),opt=1 if i%2 else None) if i%2 else p.add(lathe([(0,-l),(.06,0)],5),'#cfe4fb',M(q[:3]))
    p.add(tube([(0,h+rise+.30,-L/2-over),(0,h+rise+.36,0),(0,h+rise+.30,L/2+over)],.42,8),'#f6f9ff')
    return p
def gable(w,h,rise,z,face,glow=1): # the wall under a gable with a window in it
    p=Piece(); n=9
    for i in range(int(rise/.42)): y=h+.2+i*.42; ww=w*(1-(y-h)/rise)-.1; p.add(hs(M((0,y,0),(0,0 if face>0 else PI,0)),max(.3,ww),.23,'',4),LOGO[i%3],M((0,0,z)))
    p.add(([(-w/2,h,z-.05*face),(w/2,h,z-.05*face),(0,h+rise,z-.05*face)],[(0,1,2) if face>0 else (0,2,1)]),'#6b4226',var=0)
    if glow:
        s=.52; T=[(-w*.5*s,h+.55),(w*.5*s,h+.55),(w*.5*s*.12,h+.45+rise*.80*s*1.28),(-w*.5*s*.12,h+.45+rise*.80*s*1.28)]; p.add(([(x,y,z+.27*face) for x,y in T],[(0,1,2),(0,2,3)] if face>0 else [(0,2,1),(0,3,2)]),'#4a5a72',glow=('#ffc46a',2.2,'#a9c4d8',.25),var=0)
        for x in (-w*.13,0,w*.13): p.add(plain(.16,rise*.55-abs(x)*.45,.12),TRIM,M((x,h+.5+(rise*.55-abs(x)*.45)/2,z+.32*face)))
        p.add(plain(w*.40,.16,.12),TRIM,M((0,h+1.5,z+.32*face))); p.add(plain(w*.56,.2,.2),TRIM,M((0,h+.45,z+.34*face)))
    return p
def layout():
    meta=dict(glow=[],bulb=[],chim=[]); pl=lambda p,x,z,ry=0,k=1.,dy=None,**o:W[near(x,z) if math.hypot(x,z)<11 and abs(x)<A and abs(z)<A else far(x,z)].put(p,M((x,(0 if dy is None else dy) if abs(x)<A and abs(z)<A else g(x,z)+(dy or 0),z),(0,ry,0),k),**o)
    # the floor: broad boards, and the round rug
    for i in range(20):
        z0=-A+i*2*A/20; w=2*A/20; cuts=[-A]+sorted(-A+2*A*R(i*5+k) for k in range(2))+[A]
        for a,b in zip(cuts,cuts[1:]):
            if b-a<.3: continue
            n=max(2,int((b-a)/.8)); V,F=grid(n,1,lambda u,v:(a+.012+(b-a-.024)*u,0,z0+.012+(w-.024)*v)); split((V,F[:,::-1]),['#b07c46','#a57140','#bb884f','#9a6839'][int(R(i*3+a)*4)],var=.04)
    split((lambda q:(q[0],q[1][:,::-1]))(grid(12,12,lambda u,v:(-A+2*A*u,-.02,-A+2*A*v))),'#4a2c18',var=0)
    RUG=((5.05,'#efe6d2'),(4.80,'#2f6472'),(4.45,'#efe6d2'),(4.34,'#b8483c'),(3.62,'#efe6d2'),(3.50,'#2f6472'),(2.2,'#efe6d2'),(2.1,'#c9973f'),(0,''))
    for i,((r1,c),(r0,_)) in enumerate(zip(RUG,RUG[1:])): n=max(1,int((r1-r0)/.45)); V,F=grid(n,64,lambda u,v:((r0+(r1-r0)*u)*math.cos(v*TAU),.030+.004*(i==0),(r0+(r1-r0)*u)*math.sin(v*TAU))); split((V,F[:,::-1]),c,var=0)
    for k in range(64): a=k/64*TAU; W[gnd(math.cos(a),math.sin(a))].add(grid(1,1,lambda u,v:(math.cos(a+(v-.5)*.05)*(5.05+.20*u),.018,math.sin(a+(v-.5)*.05)*(5.05+.20*u))) if False else (np.array([(math.cos(a-.03)*5.04,.02,math.sin(a-.03)*5.04),(math.cos(a+.03)*5.04,.02,math.sin(a+.03)*5.04),(math.cos(a)*5.26,.012,math.sin(a)*5.26)]),[(0,1,2),(0,2,1)]),'#efe6d2',var=0)
    for k in range(24): # snow stars and little firs in the red ring
        a=k/24*TAU; T=M((math.cos(a)*3.98,.036,math.sin(a)*3.98),(0,-a+HP,0)); q='#efe6d2'
        P=[(np.array([(-.20,0,.20),(.20,0,.20),(0,0,-.10)]),[(0,1,2)]),(np.array([(-.15,0,.02),(.15,0,.02),(0,0,-.26)]),[(0,1,2)])] if k%2 else [(np.array([(-.24,0,-.022),(.24,0,-.022),(.24,0,.022),(-.24,0,.022)]) @ M((0,0,0),(0,j*PI/3,0))[:3,:3].T,[(0,2,1),(0,3,2)]) for j in range(3)]
        for p in P: W[gnd(math.cos(a),math.sin(a))].add((p[0]+[0,.002*0,0],p[1]),q,T,var=0)
    for s in range(4): logwall(s,HOLES[s]); logwall(s,HOLES[s],False)
    for s in WIN: [great(s,a,b) for a,b in WIN[s]]
    for sx in (1,-1): # corner posts, beams, boards of the ceiling
        for sz in (1,-1): W[near(sx,sz)].add(tube([(sx*(A-.12),0,sz*(A-.12)),(sx*(A-.12),H,sz*(A-.12))],.26,8),WOOD)
    for i in range(18): z=-A+(i+.5)*2*A/18; [W[near(x,z)].add(grid(1,1,lambda u,v:(x+2.2*(.5-u) if False else x-2.2+4.4*u,H+.28,z-.48+.955*v)),['#7d5130','#74492b','#865a37'][i%3],var=.05) for x in (-6.6,-2.2,2.2,6.6)]
    for x in (-5.8,0,5.8):
        for z in (-6.6,-2.2,2.2,6.6): W[near(x,z)].add(girder_(4.4,.46,.40),WOOD,M((x,H,z),(0,HP,0)))
    for z in (-4.4,4.4):
        for x in (-6.6,-2.2,2.2,6.6): W[near(x,z)].add(girder_(4.4,.38,.34),WOOD2,M((x,H-.32,z)))
    W[near(0,-1)].put(fireplace(),M((0,0,-A+.15))); meta['fire']=[0,.34,-A+1.18]; meta['glow'].append([0,.9,-A+2.3,2.6,'#ff8a3c']); meta['glow'].append([0,1.6,-A+1.6,1.0,'#ff8a3c'])
    W[near(2.9,-8)].put(clock_(),M((3.0,4.95,-A+.42))); meta['clock']=[3.0,4.95,-A+.42]
    # furniture along the walls
    F_=lambda p,x,z,ry=0,k=1.,y=0.:W[near(x,z)].put(p,M((x,y,z),(0,ry,0),k))
    F_(sofa(),-5.0,7.55,PI); F_(shelf_(11),8.38,2.45,-HP); F_(shelf_(57),-8.38,-5.7,HP)
    lp=Piece()
    for r in range(5):
        for i in range(6-r%2): x,y=-.95+i*.36+(r%2)*.18,.18+r*.31; lp.add(cyl(.17,.17,.95,8),LOG[(i+r)%3],M((x,y,-.45),(HP,0,0)),var=.1); lp.add(cyl(.145,.145,.012,8),'#dcb47e',M((x,y,.50),(HP,0,0)),var=.08); lp.add(ring(.075,.006,8,3),'#b0804a',M((x,y,.515),(HP,0,0)),opt=1)
    F_(lp,-3.0,-8.05)
    d=Piece(); d.add(box(2.2,3.6,.20,.04),'#b8483c',M((0,1.8,0))); [d.add(box(.04,3.4,.03,.01),'#8a3329',M((-.88+i*.44,1.8,.105))) for i in range(5)]; [d.add(box(1.9,.12,.05,.02),'#2a2430',M((-.1,y,.12))) for y in (.7,2.9)]; d.add(ball(.09,8,6),'#d9a441',M((.86,1.75,.20)))
    for i in range(16): a=i/16*TAU; d.add(ball(1,6,4),['#3f7a52','#35694a','#4b8a58'][i%3],M((math.cos(a)*.40,2.55+math.sin(a)*.40,.18),(0,0,a),(.13,.09,.09)),var=.1); d.add(ball(.05,5,4),'#ffd35c' if i%4==0 else '#d8503c',M((math.cos(a)*.42,2.55+math.sin(a)*.42,.27))) if i%2==0 else 0
    d.add(box(.36,.18,.08,.03),'#ffffff' if False else '#e8c06a',M((0,2.12,.22)))
    cx=-(DOOR[0]+DOOR[1])/2; W[near(cx,8.7)].put(d,M((cx,0,A-.02),(0,PI,0))); W['skin'].put(d,M((cx,0,A+.72)));
    for x in (cx-1.25,cx+1.25): W[near(cx,8.7)].add(box(.26,3.8,.9,.04),WOOD,M((x,1.9,A+.30)))
    W[near(cx,8.7)].add(box(2.8,.28,.9,.04),WOOD,M((cx,3.75,A+.30)))
    for i,c in enumerate(('#b8483c','#2f6472','#c9973f')):
        for k in (0,.26): b=Piece(); b.add(box(.20,.50,.24,.08),c,M((0,.30,0))); b.add(box(.20,.17,.42,.08),c,M((0,.09,.09))); b.add(box(.23,.09,.27,.03),'#efe6d2',M((0,.54,0))); F_(b,-.2-i*.75+k-.0,8.25,PI+.1*i)
    k=Piece(); [k.add(tube([(-1.0+i*.5,0,0),(-1.0+i*.5,-.10,.14),(-1.0+i*.5,0,.20)],.025,5),'#d9a441') for i in range(5)]; k.add(box(2.4,.16,.06,.02),WOOD2,M((0,.04,-.02))); k.add(grid(5,5,lambda u,v:(-.75+.5*u,-.05-1.25*v,.13+.05*math.sin(u*9))),'#2f6472',var=0); k.add(tube([(.0,-.02,.14),(-.08,-.6,.16),(-.02,-1.1,.15)],.07,6),'#d8503c'); k.add(tube([(.06,-.02,.14),(.12,-.5,.16),(.09,-.95,.15)],.07,6),'#d8503c'); k.add(lathe([(.17,-.05),(.18,.02),(.12,.15),(0,.18)],10),'#e8c06a',M((.5,-.12,.14))); k.add(ball(.06,6,4),'#ffffff',M((.5,.08,.14))); W[near(-.6,8.6)].put(k,M((.05,2.5,A-.28),(0,PI,0)))
    pt=Piece(); pt.add(box(2.0,1.35,.08,.03),'#d9a441',M((0,0,0))); pt.add(quad(1.78,1.13,.045),'#8fc4e0',var=0); pt.add(([(-.89,-.2,.05),(-.35,.36,.05),(.0,-.02,.05),(.42,.42,.05),(.89,-.12,.05),(.89,-.56,.05),(-.89,-.56,.05)],[(0,6,1),(1,6,2),(2,6,5),(2,5,3),(3,5,4)]),'#6f86ac',var=0); pt.add(([(-.51,.19,.055),(-.35,.36,.055),(-.20,.19,.055),(-.35,.12,.055)],[(1,0,3),(1,3,2)]),'#ffffff',var=0); pt.add(([(.24,.24,.055),(.42,.42,.055),(.60,.22,.055),(.42,.14,.055)],[(1,0,3),(1,3,2)]),'#ffffff',var=0); pt.add(([(-.89,-.3,.06),(-.1,-.16,.06),(.89,-.34,.06),(.89,-.565,.06),(-.89,-.565,.06)],[(1,0,4),(1,4,3),(1,3,2)]),'#4d8a5a',var=0); W[near(8.7,-6)].put(pt,M((A-.27,3.3,-6.5),(0,-HP,0)))
    lt=Piece(); lt.add(lathe([(0,0),(.55,0),(.58,.05),(.10,.08),(.07,.62),(.52,.66),(.55,.70),(0,.72)],16),WOOD2); lt.add(lathe([(.16,.72),(.18,.78),(.05,.84),(.04,1.10)],10),'#d9a441'); lt.add(lathe([(.36,1.05),(.22,1.52)],14),'#ffe3b0',glow=('#ffb860',2.2,'#fff0d0',.25),var=0); lt.add(lathe([(.355,1.06),(.215,1.51)][::-1],14),'#ffe3b0',glow=('#ffb860',3.2,'#fff0d0',.3),var=0); F_(lt,-7.75,7.75); meta['glow'].append([-7.75,1.0,7.75,.55]); F_(lt,7.7,-7.75); meta['glow'].append([7.7,1.0,-7.75,.55])
    for i,(x,z) in enumerate(((7.75,7.75),)): b=Piece(); b.add(lathe([(.42,0),(.50,.55),(.46,.60),(.42,.52)],12,(1,)),'#c49a5e'); [b.add(tube([(math.cos(q)*.2,.3,math.sin(q)*.2),(math.cos(q)*.42,1.25+.2*R(q),math.sin(q)*.42)],.022,4),'#6b4a30') for q in np.arange(7)*.9]; [b.add(fir(3+j,.24,1),'x') if False else b.put(pine(3+j,.34,1),M((math.cos(j*2.1)*.18,.45,math.sin(j*2.1)*.18),(.12*math.sin(j),0,.12*math.cos(j)))) for j in range(3)]; F_(b,x,z)
    # strings of lights under the beams
    Yw=7.35
    for a,b in (((-A+.4,Yw,-A+.75),(-2.7,Yw,-A+.75)),((3.75,Yw,-A+.75),(A-.4,Yw,-A+.75)),((A-.45,Yw,-A+.6),(A-.45,Yw,-.2)),((-A+.45,Yw,-A+.6),(-A+.45,Yw,-.2)),((-A+.45,Yw,-.2),(-A+.45,Yw,A-.6)),((A-.45,Yw,-.2),(A-.45,Yw,A-.6))): wire(W,meta,near,a,b,.45,9,('#ffd76a','#ff9d7a','#a8e0ff','#ffe9b0'),.075,.30)
    # two wings: where somebody goes who leaves the room
    for sx in (1,-1):
        z0,z1=4.55,7.35; X0,X1=A+.0,A+5.2; q=lambda V,F,c,**o:split((V,F),c,lambda x,z:near(sx*8.5,5.5),**o)
        V,F=grid(10,5,lambda u,v:(sx*(X0-.02+(X1-X0)*u),.0,z0+(z1-z0)*v)); split((V,F if sx<0 else F[:,::-1]),'#a57140',var=.05)
        n=near(sx*8.6,5.9)
        for z,ry in ((z0,0),(z1,PI)): 
            for i in range(6): W[n].add(hs(M((sx*(X0+X1)/2,R0+i*.5,z),(0,ry,0)),X1-X0,.24,'',4),LOG[i%3],var=.05)
        for i in range(6): W[n].add(hs(M((sx*X1,R0+i*.5,(z0+z1)/2),(0,-sx*HP,0)),z1-z0,.24,'',4),LOG[(i+1)%3],var=.05)
        V,F=grid(4,2,lambda u,v:(sx*(X0+(X1-X0)*u),3.1,z0+(z1-z0)*v)); W[n].add((V,F if sx>0 else F[:,::-1]),'#7d5130'); meta['glow'].append([sx*(X0+3.0),1.9,5.95,.8])
        fr=Piece(); [fr.add(box(.22,3.1,.9,.04),WOOD,M((x,1.55,0))) for x in (-1.0,1.0)]; fr.add(box(2.3,.26,.9,.04),WOOD,M((0,3.12,0))); W[n].put(fr,M((sx*(A+.28),0,5.95),(0,HP,0)))
        pc=Piece(); pc.add(box(.9,.7,.06,.02),'#d9a441'); pc.add(quad(.76,.56,.035),['#e8c06a','#8fc4e0'][sx>0],var=0); pc.add(ball(1,8,5),'#d8503c',M((0,0,.03),(0,0,0),(.18,.18,.02)),var=0); W[n].put(pc,M((sx*(X1-.28),1.9,5.95),(0,-sx*HP,0)))
        # its outside
        for z,ry in ((z0-.35,PI),(z1+.35,0)):
            for i in range(8): W['skin'].add(hs(M((sx*(X0+X1)/2+sx*.3,-.35+R0+i*.47,z),(0,ry,0)),X1-X0+.5,.24,'',4),LOGO[i%3],var=.05)
        for i in range(8): W['skin'].add(hs(M((sx*(X1+.35),-.35+R0+i*.47,5.95),(0,sx*HP,0)),z1-z0+.7,.24,'',4),LOGO[(i+1)%3],var=.05)
        rf=roof(z1-z0+.9 if False else 5.0,3.7,3.35,1.5,0,.6,.42); W['skin'].put(rf,M((sx*(A+3.1),0,5.95),(0,HP,0))); W['skin'].put(gable(3.7,3.35,1.5,0,1,0),M((sx*(X1+.35),0,5.95),(0,sx*HP,0)))
        wn=Piece(); wn.add(quad(1.0,1.0,0),'#4a5a72',glow=('#ffc46a',2.2,'#a9c4d8',.25),var=0); [wn.add(box(.09,1.15,.08,.02),TRIM,M((x,0,.02))) for x in (-.55,0,.55)]; [wn.add(box(1.2,.09,.08,.02),TRIM,M((0,y,.02))) for y in (-.55,0,.55)]; wn.add(ball(1,8,5),'#f4f8ff',M((0,-.58,.1),(0,0,0),(.7,.10,.16))); W['skin'].put(wn,M((sx*(A+3.2),1.7,z1+.62))); W['skin'].put(wn,M((sx*(A+3.2),1.7,z0-.62),(0,PI,0)))
    # the great roof, its gables, the chimney, a porch
    RH=6.6; W[far(1,-20)].put(roof(2*A+1.2,2*A+1.4,H+.45,RH,0,1.5,.62)) if False else None
    rr=roof(2*A+1.2,2*A+1.4,H+.45,RH,0,1.5,.62)
    for V,F,c,o in rr: c0=np.asarray(V).mean(0); W['skin'].add((V,F),c,**o)
    W['skin'].put(gable(2*A+1.3,H+.35,RH,A+.62,1)); W['skin'].put(gable(2*A+1.3,H+.35,RH,-A-.62,-1))
    ch=Piece(); 
    for i in range(28): y=-.5+i*.62; k=1 if y<7.5 else .72; ch.add(box(2.5*k,.60,1.4*k,.10),['#9a9290','#8a8488','#aaa198'][i%3],M((0,y,-A-1.0+(0 if k==1 else .15)),(0,(i%2)*.03,0)),var=.08)
    ch.add(box(2.2,.24,1.4,.06),'#7d787e',M((0,16.9,-A-.85))); ch.add(ball(1,12,6),'#f4f8ff',M((0,17.05,-A-.85),(0,0,0),(1.1,.22,.72))); W['skin'].put(ch); meta['chim'].append([0,17.2,-A-.85])
    po=Piece() # the porch before the door
    for i in range(7): po.add(box(.62,.12,3.2,.03),LOGO[i%3],M((cx-1.95+i*.65,-.12,A+2.2)),var=.06)
    for x in (cx-2.1,cx+2.1): po.add(tube([(x,-.7,A+3.7),(x,3.55,A+3.7)],.15,8),WOOD); po.add(tube([(x,3.1,A+3.7),(x+(.6 if x<cx else -.6),3.6,A+3.7)],.08,5),WOOD); po.add(ball(1,8,5),'#f4f8ff',M((x,-.45,A+3.8),(0,0,0),(.45,.22,.4)))
    po.put(roof(3.0,4.2,3.6,1.7,0,.55,.45),M((cx,0,A+2.2))); po.put(gable(4.2,3.6,1.6,0,1,0),M((cx,0,A+3.72)))
    for i in range(2): po.add(box(2.6,.2,.6,.05),'#eef3fc',M((cx,-.28-i*.18,A+4.05+i*.5)))
    po.add(lathe([(.12,-.32),(.16,-.24),(.16,.02),(.06,.14)],8),'#ffd98a',M((cx,3.15,A+3.4)),glow=('#ffb95a',7,'#fff2d0',.4),var=0); W['skin'].put(po); meta['glow'].append([cx,2.4,A+3.4,1.2])
    # the land under snow
    def lc(V):
        x,z=V[:,0],V[:,2]; r=np.hypot(x,z); a,b=hexc('#eef3fd'),hexc('#d9e4f7'); n=(noise(x/11,z/11)*.5+.5)[:,None]; o=a*(1-n)+b*n; d=np.array([offroad(p,q) if r_<130 else 9 for p,q,r_ in zip(x,z,r)]); k=smooth(2.2,1.2,d)[:,None]; o=o*(1-k)+hexc('#cfd9ea')*k; return o*(1+.03*noise(x/2.1,z/2.1)[:,None])
    rings(W,ground,lc,far,r0=7.0,r1=262,na=132)
    mountains(W,((262,66,120,'#7f9ac4','#a9bfe0',26),(338,120,132,'#7c90bd','#a5b6da',30)),arc=lambda a:1.05+.25*math.sin(a*3+1.2))
    meta['roads']=tracks(RC,ground,0.,99)+[[c for x in (9.3,10.5,11.7,13.2) for c in (sx*x,0.,5.95)] for sx in (1,-1)]; meta['piste']=[[round(float(x),2),round(g(x,z),2),round(float(z),2)] for x,z in PI_[::2]]
    for i in range(int(len(PI_)/3)): # gates of the piste, and a lift beside it
        x,z=PI_[i*3]; e=1 if i%2 else -1; x+=e*3.0; q=Piece(); q.add(tube([(0,-.2,0),(0,1.7,0)],.05,4),['#d8503c','#3f86b0'][i%2]); q.add(plain(.8,.5,.05),['#d8503c','#3f86b0'][i%2],M((.42,1.4,0))); W[far(x,z)].put(q,M((x,g(x,z),z)))
    lift=[(27,4),(40,-14),(53,-34),(66,-56)]; tops=[]
    for x,z in lift: y=g(x,z); q=Piece(); q.add(tube([(0,-1,0),(0,7.2,0)],.28,6,.18),'#5b6472'); q.add(plain(3.4,.22,.3),'#5b6472',M((0,7.2,0),(0,.62,0))); q.add(ball(1,7,4),'#f4f8ff',M((0,7.4,0),(0,0,0),(1.6,.18,.4))); W[far(x,z)].put(q,M((x,y,z))); tops.append((x,y+7.0,z))
    for (a,b) in zip(tops,tops[1:]):
        for s in (1.35,-1.35): f=lambda t:np.array(a)+(np.array(b)-np.array(a))*t-np.array([0,2.2*4*t*(1-t)*.5,0])+np.array([s*.81,0,s*.58]); W[far(*(f(.5)[[0,2]]))].add(tube([f(t) for t in np.linspace(0,1,7)],.035,3,caps=False),'#3a3f4d',var=0); [W[far(*(f(t)[[0,2]]))].put((lambda p:(p.add(tube([(0,0,0),(0,-1.5,0)],.035,3),'#3a3f4d'),p.add(plain(1.0,.12,.5),'#d8503c',M((0,-1.6,0))),p.add(plain(1.0,.6,.08),'#d8503c',M((0,-1.3,-.24)))) and p)(Piece()),M(f(t),(0,.6,0))) for t in (.25,.6,.88)]
    for x,z in ((-6.6,14.6),(4.2,14.8),(-15,15.6),(14,16.0),(-13.5,-11.5),(12.8,-12.4),(-1,27),(16.8,18.4),(-28,14.6)):
        q=Piece(); q.add(tube([(0,-.4,0),(0,2.7,0)],.09,7,.065),'#36404e'); q.add(lathe([(.10,2.7),(.20,3.18),(.20,3.2)],6),'#ffe0a0',glow=('#ffb95a',7,'#fff2d0',.4),var=0); q.add(lathe([(.27,3.2),(.08,3.42),(0,3.44)],7),'#36404e'); q.add(ball(1,7,5),'#f4f8ff',M((0,3.46,0),(0,0,0),(.27,.12,.27))); q.add(ball(1,8,5),'#f4f8ff',M((0,-.02,0),(0,0,0),(.5,.2,.5))); W[far(x,z)].put(q,M((x,g(x,z),z))); meta['glow'].append([x,g(x,z)+2.75,z,1.3])
    sm=Piece()
    for y,r in ((.60,.74),(1.62,.54),(2.40,.40)): V,F=ball(r,14,10); sm.add((V*[1,.93,1],F),'#fbfdff',M((0,y,0)))
    sm.add(tube([(0,2.42,.34),(0,2.38,.80)],.075,7,.015),'#f08a3a'); [sm.add(ball(.045,6,4),'#17121c',M(p)) for p in ((.14,2.53,.35),(-.14,2.53,.35),(0,1.45,.52),(0,1.66,.53),(0,1.87,.47))]; [sm.add(ball(.026,5,3),'#17121c',M((math.sin(a)*.24,2.30-.05*math.cos(a*2.2),.31+.02*math.cos(a)))) for a in (-.8,-.4,0,.4,.8)]
    for k in (1,-1): sm.add(tube([(k*.44,1.72,0),(k*.85,2.02,.06),(k*1.2,2.30,.05)],.045,5,.025),'#5b3a24'); sm.add(tube([(k*1.0,2.13,.06),(k*1.22,2.10,.14)],.022,4),'#5b3a24'); sm.add(ball(.12,7,5),'#d8503c',M((k*1.22,2.33,.05)))
    sm.add(ring(.40,.11,16,6),'#d8503c',M((0,2.05,0))); sm.add(box(.22,.62,.12,.04),'#d8503c',M((.22,1.76,.46),(-.15,0,.12))); sm.add(lathe([(.52,2.70),(.50,2.76),(.32,2.76),(.30,3.18),(0,3.20)],14,(2,3)),'#2a2f3a'); sm.add(ring(.32,.035,14,4),'#d8503c',M((0,2.84,0))); pl(sm,.35,11.1,-.35)
    for i in range(13): x=-31+i*1.7; z=17.4+.3*math.sin(i); q=Piece(); q.add(plain(.18,1.3,.18),WOOD,M((0,.4,0))); q.add(plain(1.75,.12,.09),LOGO[i%3],M((.85,.78,0),(0,0,.02))); q.add(plain(1.75,.12,.09),LOGO[i%3],M((.85,.38,0))); q.add(ball(1,6,4),'#f4f8ff',M((0,1.08,0),(0,0,0),(.17,.11,.17))); q.add(ball(1,6,4),'#f4f8ff',M((.85,.88,0),(0,0,0),(.75,.07,.10))); W[far(x,z)].put(q,M((x,g(x,z),z)))
    # firs under snow; near the house the fine ones
    NT=[(-13.6,-14.5,1.9),(-17.5,-9.0,1.6),(-10.4,-16.8,1.4),(13.4,-15.2,1.8),(17.6,-10.4,2.0),(9.4,-18.6,1.5),(-17.4,1.5,2.2),(-16.2,8.2,1.5),(18.6,-1.6,1.9),(20.4,7.5,1.7),(-19.5,-3.5,1.5),(3.0,-19.5,1.2),(-4.4,-20.6,1.6),(-20,20.5,2.0),(11.4,20.5,1.7),(14.5,28,2.2),(-21.5,27,1.6),(22,-6,1.4)]
    for i,(x,z,k) in enumerate(NT): firs(W,far(x,z),x,g(x,z)-.15,z,i,k,.75)
    taken=[(x,z) for x,z,_ in NT]; nt=0
    HM=[(-26+13*((i*7)%9)+5*R(i),-98-(i%5)*13-6*R(i+4)) for i in range(20)]+[(-84+R(i)*30,-20+i*9) for i in range(5)]+[(70+R(i)*22,30+i*11) for i in range(4)]
    for i,(x,z) in enumerate(HM):
        y=g(x,z); q=Piece()
        for V,F,c,o in hut(i): q.append((V,F,c,o))
        q.add(slab([(-1.95,1.7),(1.95,1.7),(0,3.25)],3.3,.05) if False else ([(-2.1,1.55,-1.8),(-2.1,1.55,1.8),(0,3.2,1.8),(0,3.2,-1.8),(2.1,1.55,1.8),(2.1,1.55,-1.8)],[(0,1,2),(0,2,3),(3,2,4),(3,4,5)]),'#f3f7ff',var=0); W[far(x,z)].put(q,M((x,y-.2,z),(0,(R(i+7)-.5)*1.2,0),1.7),paints(i)); taken.append((x,z))
    x,z=8,-112; y=g(x,z); q=Piece(); q.add(plain(3,9,3),'#e8dcc4',M((0,4.5,0))); q.add(lathe([(2.3,9),(0,15)],4),'#5f7a8a',M((0,0,0),(0,PI/4,0))); q.add(plain(4,5,8),'#e8dcc4',M((0,2.5,-5))); q.add(([(-2.6,4.8,-9.4),(-2.6,4.8,-1),(0,8,-1),(0,8,-9.4),(2.6,4.8,-1),(2.6,4.8,-9.4)],[(0,1,2),(0,2,3),(3,2,4),(3,4,5)]),'#f3f7ff'); [q.add(quad(.7,1.5,0),'#4a5a72',M((dx,dy,1.52)),glow=('#ffc46a',3,'#a9c4d8',.25),var=0) for dx,dy in ((-.7,6.6),(.7,6.6),(0,3))]; W[far(x,z)].put(q,M((x,y-.4,z),(0,.15,0),1.15))
    for i in range(9000):
        a=R(i+3)*TAU; r=17+(R(i+7001)**.62)*200; x,z=r*math.cos(a),r*math.sin(a)
        if offroad(x,z)<2.8 or offpiste(x,z)<6.5 or abs(x)<17 and abs(z)<19 or 19<z<34 and -13<x<10 or math.hypot(x+2,z-30)<9 or any(math.hypot(x-p,z-q)<2.6 for p,q in taken) or any(math.hypot(x-40*t-27*(1-t) if False else 99,0)<0 for t in ()): continue
        f=float(noise(x/36+5,z/36+2)); 
        if f<-.12 and R(i+11)>.12: continue
        if nt>1500: break
        k=(1.2+R(i+5)*.9)*(1.2 if r>60 else 1); W[far(x,z)].put(fir(i,k,1 if r<44 else 2,.8),M((x,g(x,z)-.15,z),(0,i,0)),**(dict(opt=1) if r>48 and nt%5<3 else {})); nt+=1
    print('trees',nt)
    for i in range(46): a=R(i+31)*TAU; r=50+R(i+32)*120; x,z=r*math.cos(a),r*math.sin(a); q=1.4+2.6*R(i); (offroad(x,z)>5 and offpiste(x,z)>9) and (W[far(x,z)].add(rock(i),'#8d95a8',M((x,g(x,z)+.2*q,z),(0,i,0),(q*1.6,q*1.4,q*1.3))),W[far(x,z)].add(rock(i),'#f3f7ff',M((x,g(x,z)+.52*q,z),(0,i,0),(q*1.35,q*1.1,q*1.1))))
    W['water'].add(grid(2,2,lambda u,v:(-300+.1*u,-60,-300-.1*v)),'#3b6f8c',var=0) # there is no open water here
    return meta
def girder_(L,h,w):
    from bridge import girder as G_
    return G_(L,h,w,max(2,int(L/1.5)))
if __name__=='__main__':
    out=sys.argv[1]; smp=int(sys.argv[2]) if len(sys.argv)>2 else 16; meta=layout(); LAMP=lambda y,k:('SPOT',(0,y,.4),'#ffca80',k,.3)
    cfg=dict(lamp=('#ffb060',170),night=dict(sky=('#7a8cc8','#2a3f86',1.0),sun=((5,9,-9),'#a9c4ff',2.2,.06),extra=[('POINT',(0,6.0,0),'#ffc27a',360,1.2)]+[('POINT',(x,3.4,z),'#ffb070',130,1.4) for x in (-5.4,5.4) for z in (-4.6,4.6)]),day=dict(sky=('#fff0dc','#9ccaf0',1.25),sun=((-10,9,-9.5),'#ffecc8',3.8,.03),lamps=.25,extra=[('POINT',(0,6.0,0),'#fff0dc',640,1.4)]+[('POINT',(x,3.4,z),'#fff0dc',230,1.4) for x in (-5.4,5.4) for z in (-4.6,4.6)]))
    finish(out,'lodge',W,meta,cfg,smp)
