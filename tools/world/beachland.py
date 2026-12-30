"""beachland.py OUT [small] : the beach road (해변 도로), the fourth place on the road: its ground, the bay, the road, the promenade, the pier, the headland (13pages, friends-together/world/beach/PLAN.md).
In the village's own flat metres, like harvestland.py; its middle lies at CM. The bay opens to the west: from its sand one looks across to Village Square.
Writes OUT/beach.land.gz and OUT/beach.webp, beach-s.webp."""
import sys; from kit import *
from PIL import Image
OUT=sys.argv[1]; WATER=-6.3; S=1.5; rg=np.random.default_rng(47); CM=np.array([330.,64.]); V=lambda P:[(CM[0]+p[0],CM[1]+p[1]) for p in P]; HP_=math.pi/2
BOX=(192.,-63.,468.,192.); NX=int(round((BOX[2]-BOX[0])/S))+1; NZ=int(round((BOX[3]-BOX[1])/S))+1
# ---------- the bay: a round one, 62 metres; b: metres inland from the water's edge, th: which way from its middle, in degrees (0 east, 90 south) ----------
BM=(-92.,4.); BR_=62.; ZK=1.12
def P(b,th): a=math.radians(th); return (BM[0]+(BR_+b)*math.cos(a),BM[1]+ZK*(BR_+b)*math.sin(a))
def inland(x,z): return np.hypot(x-CM[0]-BM[0],(z-CM[1]-BM[1])/ZK)-BR_
def bow(b,t0,t1,n=9): return [P(b,t0+(t1-t0)*i/(n-1)) for i in range(n)]
face=lambda th:math.atan2(-math.cos(math.radians(th)),-math.sin(math.radians(th))*ZK) # turned so that it looks at the water
HEAD=(-72.,-89.); WALKB=31.; ROADB=53.; WALKW=2.9; ROADW=2.9
def soft(L,s=6.): L=np.array(L); k=np.stack([gaussian_filter(L[:,i],s,mode='nearest') for i in (0,1)],1); w=np.minimum(np.arange(len(L)),np.arange(len(L))[::-1]); w=smooth(0,3*s,w)[:,None]; return even(L*(1-w)+k*w) # no corner in it, its two ends where they were
ROAD=soft(curve(V([(-101,152),(-84,122),(-75,109),(-60,100),(-40,96),(-20,89)]+bow(ROADB,37,-37,9)+[(-20,-86),(-38,-92),(-50,-95)])))
WAYS=[curve(V([(-56,99)]+bow(WALKB,57,-57,13)+[(-55,-88)])), # the promenade
      curve(V([(-52,-93.5),(-60,-97.5),(-70,-100),(-79,-97),(-82.5,-89),(-78,-82),(-71.5,-83.5)])), # round the rocks, up to the lighthouse
      curve(V([P(ROADB,14),(36,40),(52,37),(66,42),(80,38),(92,40)])), # through the dunes to the ocean side
      curve(V([P(WALKB,0),P(42,0),P(ROADB,0)])),curve(V([P(WALKB,30),P(42,31),P(ROADB,31)])),curve(V([P(WALKB,-31),P(42,-32),P(ROADB,-32)]))]
RL=Line(ROAD); RI=Line(ROAD[44:]); WL=[Line(w) for w in WAYS]; WIDER=(WALKW-1.3,0,-.1,.3,0,0); ways=lambda x,z:np.min(np.stack([w.near(x,z)[0]-e for w,e in zip(WL,WIDER)]),0)
PLAZA=P(37.5,0)+(9.5,); SHELF=P(9.5,-24)+(8.5,) # the paved place before the surf club; the flat wet sand one writes on
PIER=dict(th=9.,b0=20.6,b1=-46.,wide=2.0,y=round(WATER+2.0,3)) # a jetty without rails
def pier(): # sixteen lengths of four metres (BAY in tools/painted/beach.py), then its broad head
    a=P(PIER['b0'],PIER['th']); b=P(PIER['b1'],PIER['th']); q=math.atan2(b[0]-a[0],b[1]-a[1]); n=(math.sin(q),math.cos(q)); return dict(x=round(float(CM[0]+a[0]+n[0]*32),2),z=round(float(CM[1]+a[1]+n[1]*32),2),q=round(q,4),half=32.,wide=PIER['wide'],y=PIER['y'],head=[round(float(CM[0]+a[0]+n[0]*68.5),2),round(float(CM[1]+a[1]+n[1]*68.5),2),5.4,4.5])
def smax(a,b,k): return -smin(-a,-b,k)
def coast(x,z): # below 0: land
    X,Z=x-CM[0],z-CM[1]; a=np.arctan2(Z/.95,X); r=np.hypot(X,Z/.95); d=r-(106+4*np.sin(3*a+1.1)*smooth(-30,0,X)+3*np.sin(7*a+.4)*smooth(-40,10,X)); e=1.6*noise(x/11+5,z/11)+4*noise(x/37+9,z/37+2)
    d=d+e*smooth(16,34,RL.near(x,z,900.)[0])*smooth(-30,20,X); d=smax(d,-inland(x,z),9.); d=smin(d,np.hypot(X+62,Z-97)-29,10); d=smin(d,RI.near(x,z,900.)[0]-11.5,8); d=smin(d,np.hypot((X-HEAD[0])/1.05,Z-HEAD[1])-(24+2.2*np.sin(5*np.arctan2(Z-HEAD[1],X-HEAD[0])+1)),9); return d+.35*noise(x/5+3,z/5)
def dunes(x,z): # rows of them behind the road, running with the ocean's shore
    X,Z=x-CM[0],z-CM[1]; r=np.hypot(X+30,Z*.8); return smooth(40,52,X+.12*np.abs(Z))*smooth(98,82,np.hypot(X,Z/.95))*(1.7+1.9*np.sin(r/4.6+1.5*noise(x/19,z/19+4))+1.6*noise(x/13+7,z/13))
PADS=[]; LEVEL={}
def level_(a,b):
    if (a,b) not in LEVEL: h=float(land(np.array([a]),np.array([b]),raw=True)[0]); LEVEL[a,b]=max(h,WATER+.6) if h>WATER-.3 else None
    return LEVEL[a,b]
def land(x,z,full=False,raw=False):
    x,z=np.asarray(x,float),np.asarray(z,float); X,Z=x-CM[0],z-CM[1]; c=coast(x,z); b=inland(x,z); dr,_,er=RL.near(x,z); dw=ways(x,z); hd=np.hypot((X-HEAD[0])/1.05,Z-HEAD[1])
    y=WATER+2.75+.55*smooth(28,60,b)+.5*noise(x/31+2,z/31)*smooth(56,75,b)+np.maximum(0,dunes(x,z))
    k=1-smooth(3.0,9.5,np.minimum(dr,dw+1.6)); y=y*(1-k)+(WATER+2.75+.55*smooth(28,60,b)+.45*np.maximum(0,dunes(x,z)))*k # the ways lie level across; through the dunes they climb a little
    # the headland: broad steps of rock up to a flat top
    h=9.6*smooth(25,5.5,hd+2.2*noise(x/7+1,z/7)); t=h/1.9; f=np.floor(t); st=1.9*(f+smooth(.35,.9,t-f)); w1=WL[1].near(x,z)[0]; e1=WL[1].near(x,z)[2]; L1=len(WAYS[1]); climb=WATER+2.9+(9.9-.45)*smooth(0,1,e1/(L1-1))
    r_=smooth(27,20,hd); y=y*(1-r_)+np.maximum(y,WATER+2.4+st)*r_; k=1-smooth(6.0,8.5,hd); y=y*(1-k)+(WATER+12.35)*k; k=(1-smooth(1.5,4.2,w1))*smooth(29,25,hd); y=y*(1-k)+climb*k
    # the sand: a long even slope into the water, on the ocean side a little steeper
    ocean=smooth(54,66,b); sl=.098+.032*ocean; rk=smooth(27.5,23,hd) # on the rocks there is no sand
    shore=WATER+sl*np.clip(-c,0,60); rise=smooth(-27,-20,c)*(1-ocean)+smooth(-15,-6,c)*ocean; y=np.where(c<0,y*(1-rise*(1-rk))+np.minimum(y,shore)*rise*(1-rk),y); y=np.where((c<0)&(rk>0),np.minimum(y,WATER+.2+1.6*np.clip(-c,0,30)+(40*(1-rk))),y)
    s_=np.hypot(X-SHELF[0],Z-SHELF[1]); k=(1-smooth(SHELF[2],SHELF[2]+7,s_))*(b>1); y=y*(1-k)+(WATER+.42+.062*b)*k # the page of sand
    sea=WATER-.10*np.clip(c,0,3)-7.2*smooth(2,30,c)-1.2*smooth(26,46,c); y=np.where(c<0,y,np.minimum(y,sea)); y=np.where(c<-.6,np.maximum(y,WATER+np.minimum(.10*-c,.7)),y)
    for p in POOLS: q=np.hypot(X-p[0],Z-p[1])/p[2]; k=1-smooth(.62,1.12,q+.16*noise(x/1.7,z/1.7)); y=y*(1-k)+(WATER-.42)*k # rock pools at the headland's foot
    for px_,pz_,pr,pf,py_ in PADS: k=1-smooth(pr,pr+pf,np.hypot(x-px_,z-pz_)); y=y*(1-k)+py_*k
    lo=np.minimum(dr-ROADW,dw-1.35); y=y-.07*(1-smooth(-.4,.6,lo))*(c<-1)
    if not raw: y=flush(x,z,y,level_)
    if not full: return y
    return y,dict(c=c,b=b,dr=dr,er=er,dw=dw,hd=hd,rk=rk,X=X,Z=Z,w1=w1)
def slope(x,z,d=.75): return np.hypot(land(x+d,z)-land(x-d,z),land(x,z+d)-land(x,z-d))/(2*d)
POOLS=[(-50.5,-73.0,2.3),(-57.5,-67.8,1.9),(-65.,-63.6,2.2)]
SUN=np.array([-10,12,7.5]); SUN=SUN/np.linalg.norm(SUN); FLAT=np.array([-SUN[0],-SUN[2]])/SUN[1]
at=lambda x,z,q=0,r=0:[round(float(CM[0]+x),2),round(float(CM[1]+z),2),round(q,3),r]
fr=lambda x,z,q=0.,s=1.,up=0.:[round(float(CM[0]+x),2),round(float(CM[1]+z),2),round(float(q)%TAU,3),round(float(s),3)]+([round(float(up),2)] if up else [])
on=lambda b,th,q=0.,s=1.,up=0.:fr(*P(b,th),face(th)+q,s,up); sit=lambda b,th,q=0.:at(*P(b,th),(face(th)+q)%TAU)
REST=[at(*P(15,38),0)[:3]+['campfire']]; TOP=(HEAD[0],HEAD[1])
STAND=dict(stall=at(-4.6,52.5,4.25,3),board=at(*P(36.2,-8.5),face(-8.5)%TAU,2),flag=at(*P(12.5,-3),0,1.4),dive=at(*P(-58,9),0,0))
BE=[sit(34.6,21),sit(34.6,-15),sit(34.6,-26),sit(34.6,36),at(TOP[0]-4.2,TOP[1]+3.6,-2.2),at(88,46,1.45),at(-66,84,-2.6),at(-56,-104,-2.9),at(56,-40,1.2)]
def park(): # what stands where, for world-beach.js: [x, z, turned (its front looks along +z when 0), how large, how far off the ground]
    o=dict(club=[on(41.5,0)],kiosk=[on(37.6,-19)],tower=[on(13.5,-3)],light=[fr(*TOP,math.radians(200))],huts=[on(24.6,27.5),on(24.6,42)],shower=[on(28.0,7.5),on(28.0,-13)],desk=[on(18.6,-17.2,math.pi-.45)],tent=[on(37.5,24)],buoy=[on(26.8,-31),on(17.2,12.2)],
        shack=[fr(33,17,-HP_-.1),fr(34.5,-6,-HP_),fr(31,-28,-HP_+.25),fr(17,-58,-HP_+.55),fr(24,62,-HP_-.4)],pine=[],umba=[],umbb=[],umbc=[],boarda=[],boardb=[],boardc=[],castle=[],boat=[on(9.5,22,HP_-.25)],rack=[on(26.6,15)],table=[],flag=[],sign=[on(23.5,3)],tuft=[],ball=[])
    for th in (47,34.5,20.5,-8,-13.5,-26.5,-35.5,-45): o['pine'].append(on(40.5+1.5*math.sin(th*3),th,th,.92+.16*abs(math.sin(th*1.7))))
    for th in (50,41,24,8,-10,-22,-40): o['pine'].append(on(47.5,th,th*2,.8+.3*abs(math.sin(th*2.3))))
    U=[(15,31.5,'a'),(11.8,27.5,'b'),(16.4,23.6,'c'),(12.4,19.2,'a'),(18.0,-7.6,'b'),(12.6,-9.6,'c'),(17.8,-41,'a'),(12.5,-45,'b'),(18.4,-49.5,'c'),(17.5,49,'b')]
    for b,th,c in U: o['umb'+c].append(on(b,th,.4*math.sin(th),1))
    for b,th,c in ((24.2,17.2,'a'),(24.4,18.4,'b'),(12.0,-7.0,'c'),(20.5,33,'c'),(20.8,-38,'a'),(14.3,-47.6,'b')): o['board'+c].append(on(b,th,.35*math.sin(b*7)))
    for b,th in ((7.5,34),(6.8,-12.0),(7.4,-42)): o['castle'].append(on(b,th,th,1))
    for b,th in ((40.5,-28),(40.5,-34),(40.5,38)): o['table'].append(on(b,th,HP_))
    for b,th in ((6.5,4.2),(6.5,-10.2)): o['flag'].append(on(b,th,0,.72)) # one swims between the two
    for x in (-1,1): o['flag'].append(on(35.6,x*5.6,0,1.15))
    for b,th in ((21,-12.5),(10,45)): o['ball'].append(on(b,th))
    return o
PARK=park(); PI_=pier(); SIZE=dict(club=(0,0,6.4,4.2,4.9,.44,0),kiosk=(0,0,1.9,1.5,2.7,.42,0),tower=(0,0,1.5,1.5,4.6,.38,1.7),light=(0,0,1.9,1.9,14.5,.40,0),huts=(0,0,4.6,1.2,2.6,.42,0),shower=(0,0,.5,.5,2.2,.3,0),desk=(0,0,.9,.25,2.1,.4,.7),tent=(0,0,1.5,1.5,2.4,.42,0),shack=(0,0,3.6,2.9,3.4,.42,0),umba=(0,0,1.2,1.2,2.1,.36,1.75),umbb=(0,0,1.2,1.2,2.1,.36,1.75),umbc=(0,0,1.2,1.2,2.1,.36,1.75),boat=(0,0,1.0,2.6,1.0,.42,0),rack=(0,0,1.5,.5,1.8,.36,0),table=(0,0,.9,.9,.8,.38,0),castle=(0,0,.7,.7,.6,.36,0),sign=(0,0,.5,.12,2,.3,1.2),buoy=(0,0,.35,.15,1.8,.34,0))
PADS=[(p[0],p[1],r,f,float(land(np.array([p[0]]),np.array([p[1]]))[0])) for n,r,f in (('club',7.6,2.5),('kiosk',2.6,2),('huts',4.8,2.0),('shack',5.0,3.0),('tent',2.2,2),('tower',2.2,2),('light',3.4,2)) for p in PARK[n]]
def lamps():
    o=[]
    for L,w,st in ((ROAD,ROADW+.7,26),(WAYS[0],-(WALKW+.6),18),(WAYS[1],1.9,17),(WAYS[2],1.9,21)):
        LL=Line(L)
        for k,i in enumerate(range(9,len(L)-4,st)):
            t=LL.d[i]; q=L[i]+np.array([-t[1],t[0]])*w*((1 if k%2 else -1) if w>0 else 1)
            if float(coast(q[0],q[1]))<-2.2 and min(float(RL.near(*q)[0])-ROADW+1.7,float(ways(*q)))>1.55 and all(math.hypot(q[0]-b[0],q[1]-b[1])>2 for b in BE) and all(math.hypot(q[0]-p[0],q[1]-p[1])>r for n,r in (('club',14.5),('kiosk',3.6),('huts',6),('shack',6),('tent',3),('pine',1.6),('table',2),('shower',1.5),('desk',2),('buoy',1.2),('rack',2.5)) for p in PARK[n]) and all(math.hypot(q[0]-v[0],q[1]-v[1])>2.6 for v in STAND.values()): o.append(q)
    return o
LA=lamps()
def grow():
    T=[];K=[];G=[];cell={}
    def room(x,z,d): i,j=int(x//5),int(z//5); return all(math.hypot(x-p,z-q)>=max(d,e) for a in (-1,0,1) for b in (-1,0,1) for p,q,e in cell.get((i+a,j+b),()))
    def set_(x,z,d): cell.setdefault((int(x//5),int(z//5)),[]).append((x,z,d))
    keep=[(v[0],v[1],4.6) for v in REST]+[(v[0],v[1],v[3]) for v in STAND.values()]+[(b[0],b[1],2.4) for b in BE]+[(q[0],q[1],1.4) for q in LA]+[(p[0],p[1],r) for n,r in (('club',10),('kiosk',4),('huts',6),('shack',6.4),('tent',3.2),('pine',2.4),('tower',3.4),('light',5),('table',2),('desk',2.5),('boat',3),('rack',2.5),('sign',1),('shower',1.5)) for p in PARK[n]]
    ok=lambda x,z,m:all(math.hypot(x-a,z-b)>r+m for a,b,r in keep) and all(not ((x-b[0])*math.sin(b[2])+(z-b[1])*math.cos(b[2])>0 and abs((x-b[0])*math.cos(b[2])-(z-b[1])*math.sin(b[2]))<2+.4*((x-b[0])*math.sin(b[2])+(z-b[1])*math.cos(b[2])) and math.hypot(x-b[0],z-b[1])<24) for b in BE)
    N=26000; X=rg.uniform(BOX[0],BOX[2],N); Z=rg.uniform(BOX[1],BOX[3],N); Y,I=land(X,Z,True); sl=slope(X,Z); w=noise(X/21+5,Z/21)+.5*noise(X/8,Z/8+3); u=rg.random((N,4))
    for i in range(N): # gums behind the shacks, thinner over the dunes, none on the sand nor before anybody's view of the sea
        x,z=X[i],Z[i]
        if I['c'][i]>-13 or I['b'][i]<58 or I['dr'][i]<4.6 or I['dw'][i]<3.2 or I['hd'][i]<30 or sl[i]>1.2 or not ok(x,z,2.6): continue
        d=float(dunes(np.array([x]),np.array([z]))[0]); dens=(.50*smooth(-.1,.7,w[i])+.05)*(1-.8*smooth(.2,1.6,d))
        if u[i,0]>dens or not room(x,z,4.8): continue
        T.append((x,z,0,.80+.45*u[i,2],u[i,3]*TAU)); set_(x,z,4.8)
        if len(T)>170: break
    for i in range(N):
        x,z=X[i],Z[i]; c=I['c'][i]; rocky=I['hd'][i]<27
        if c>2.2 or I['dr'][i]<4 or I['dw'][i]<2.4 or I['hd'][i]<8.5 or not ok(x,z,1.4) or (not rocky and I['b'][i]<57) or u[i,1]>(.30 if rocky and c>-5 else .06 if rocky else .035 if c>-8 else .002) or not room(x,z,2.6) or any(math.hypot(x-CM[0]-p[0],z-CM[1]-p[1])<p[2]+1.0 for p in POOLS): continue
        K.append((x,z,.4+1.0*u[i,2]**2,.6+.5*u[i,3],u[i,0]*40%TAU)); set_(x,z,2.6)
        if len(K)>84: break
    for i in range(N): # long pale grass on the dunes and where the sand ends
        x,z=X[i],Z[i]; c=I['c'][i]
        if c>-6 or I['dr'][i]<3.9 or I['dw'][i]<1.9 or I['b'][i]<21 or 27<I['b'][i]<56 or I['hd'][i]<27 or not ok(x,z,.6): continue
        d=float(dunes(np.array([x]),np.array([z]))[0]); e=.75*smooth(.3,2.2,d) if I['b'][i]>56 else (.55 if I['b'][i]>24.6 else .16)
        if u[i,1]>e or not room(x,z,1.9): continue
        G.append((x,z,.75+.6*u[i,2],u[i,3]*TAU)); set_(x,z,1.9)
        if len(G)>260: break
    return T,K,G
def paint(W,HH,T,K,Y):
    px=(BOX[2]-BOX[0])/W; sx=BOX[0]+(np.arange(W)+.5)*px; sz=BOX[1]+(np.arange(HH)+.5)*(BOX[3]-BOX[1])/HH; X,Z=np.meshgrid(sx,sz); y,I=land(X,Z,True); ao=np.clip(1-.055*(gaussian_filter(Y,5)-Y),.75,1.06); sh=np.ones((HH,W),np.float32)
    def blot(x,z,rx,k,ex=0.,ez=0.):
        n=3 if ex or ez else 1
        for s in range(n):
            f=s/max(1,n-1); cx,cz=(x+ex*f-BOX[0])/px,(z+ez*f-BOX[1])/px; R=rx*(1-.15*f)/px; i0,i1,j0,j1=[int(v) for v in (max(0,cx-R-1),min(W,cx+R+2),max(0,cz-R-1),min(HH,cz+R+2))]
            if i1<=i0 or j1<=j0: continue
            q=np.hypot(np.arange(i0,i1)[None]+.5-cx,np.arange(j0,j1)[:,None]+.5-cz)/max(R,.5); sh[j0:j1,i0:i1]=np.minimum(sh[j0:j1,i0:i1],1-k*(1-smooth(.45,1.,q)))
    for x,z,kind,s,q in T: h=3.8*s; blot(x+FLAT[0]*h*.45,z+FLAT[1]*h*.45,1.9*s,.40,FLAT[0]*h*.6,FLAT[1]*h*.6); blot(x,z,.9*s,.38)
    for x,z,R,h,q in K: blot(x+FLAT[0]*R*.4,z+FLAT[1]*R*.4,R*1.25,.5)
    for p in PARK['pine']: h=9.0*p[3]; blot(p[0]+FLAT[0]*1.0,p[1]+FLAT[1]*1.0,1.9*p[3],.42,FLAT[0]*h*.85,FLAT[1]*h*.85); blot(p[0],p[1],1.1,.4)
    for q in LA: blot(q[0],q[1],.5,.4)
    for b in BE: blot(b[0],b[1],1.1,.4)
    def box(x,z,q,hw,hd,h,k,h0=0.): # the shadow of a box that stands turned by q
        r=max(hw,hd)+1; i0,i1=[int(np.clip((v-BOX[0])/px,0,W)) for v in (x-r,x+r+FLAT[0]*h)]; j0,j1=[int(np.clip((v-BOX[1])/px,0,HH)) for v in (z-r+FLAT[1]*h,z+r)]
        if i1<=i0 or j1<=j0: return
        a=sx[i0:i1][None]-x; b=sz[j0:j1][:,None]-z; D=np.full((j1-j0,i1-i0),9.); c,n=math.cos(q),math.sin(q)
        for f in np.linspace(h0,h,max(2,int((h-h0)/.35))): u=a-FLAT[0]*f; v=b-FLAT[1]*f; D=np.minimum(D,np.maximum(np.abs(u*c-v*n)-hw,np.abs(u*n+v*c)-hd))
        sh[j0:j1,i0:i1]=np.minimum(sh[j0:j1,i0:i1],1-k*(1-smooth(-.12,.22,D)))
    for name,(cx,cz,hw,hd,h,k,h0) in SIZE.items():
        for p in PARK[name]: c,n=math.cos(p[2]),math.sin(p[2]); box(p[0]+(cx*c+cz*n)*p[3],p[1]+(-cx*n+cz*c)*p[3],p[2],hw*p[3],hd*p[3],h*p[3]+(p[4] if len(p)>4 else 0),k,h0+(p[4] if len(p)>4 else 0.))
    for p in PARK['flag']+PARK['boarda']+PARK['boardb']+PARK['boardc']+PARK['ball']: blot(p[0],p[1],.4,.35)
    q=PI_['q']; box(PI_['x'],PI_['z'],q,PI_['wide'],PI_['half'],2.0,.30,1.6); box(PI_['head'][0],PI_['head'][1],q,PI_['head'][2],PI_['head'][3],2.0,.30,1.6)
    mix=lambda c,h,k:c*(1-k[...,None])+(hexc(h) if isinstance(h,str) else h)*k[...,None]; full=lambda h:np.broadcast_to(hexc(h),X.shape+(3,)).copy()
    d=px; gx=(land(X+d,Z)-land(X-d,Z))/(2*d); gz=(land(X,Z+d)-land(X,Z-d))/(2*d); st=np.hypot(gx,gz); n1=noise(X/7,Z/7); n2=fbm(X/2.1,Z/2.1,3); n3=fbm(X/27+4,Z/27,3); b=I['b']; du=np.maximum(0,dunes(X,Z)); hd=I['hd']
    g=full('#a9c069'); g=mix(g,'#c3cb74',.75*smooth(.0,.7,n3+.2*n1)); g=mix(g,'#8bb05a',.75*smooth(.05,.7,-n3+.25*n1)); g=mix(g,'#d9cd86',.5*smooth(.2,.8,n2)*smooth(-.1,.6,n3))
    lawn=smooth(33.5,34.5,b)*smooth(59,55,b)*smooth(25,29,hd); g=mix(g,'#8fc25c',.8*lawn); g=mix(g,'#a4cf6a',.5*lawn*smooth(.4,.6,.5+.5*np.sin(b*TAU/4.4))) # mown between the promenade and the road
    fl=(noise(X/.33+9,Z/.33)>.84)*smooth(.2,.5,noise(X/9+3,Z/9))*(b>56); hue=noise(X/5,Z/5+7); g=mix(g,'#f6f3e4',.8*fl*(hue>.0)); g=mix(g,'#f3cf57',.8*fl*(hue<=.0)*(hue>-.4)); g=mix(g,'#d884b4',.8*fl*(hue<=-.4))
    # sand: warm and pale, long soft ripples, finer grass going out over it
    s1=np.maximum(smooth(27.2,25.6,b+.8*n2),np.maximum(smooth(-13,-8.5,I['c']+2.2*n1+1.2*n2),smooth(.25,1.2,du+.9*n2+.4*n1))); s1=np.maximum(s1,smooth(3.4,1.9,I['dw']+.7*n2)*(b>57)); s1=s1*(1-smooth(26,23,hd+1.5*n1))
    sd=full('#f0dfb0'); sd=mix(sd,'#e3cd98',.7*smooth(-.2,.6,n3+.5*n1)); sd=mix(sd,'#f8ecc8',.6*smooth(.1,.7,n2)); rip=.5+.5*np.sin((I['c']+1.4*noise(X/6,Z/6)+.5*noise(X/2,Z/2))*TAU/1.15); sd=mix(sd,'#d9c18a',.16*smooth(.55,.95,rip)*smooth(-24,-12,I['c'])); g=g*(1-s1[...,None])+sd*s1[...,None]
    wet=smooth(-3.0,-.2,I['c']+.6*n1); g=mix(g,'#cdb888',.85*wet); page=smooth(SHELF[2]+3,SHELF[2]-1,np.hypot(I['X']-SHELF[0],I['Z']-SHELF[1])+.8*n1)*(b>0); g=mix(g,'#dcc895',.8*page)
    line=np.exp(-((I['c']+6.2+.9*noise(X/4,Z/4))/.30)**2)*(noise(X/.9,Z/.9)>-.1)*(b<30); g=mix(g,'#8d7b58',.45*line) # what the last high tide left
    # the headland's stone, warm like Sydney's: layers, dark where it is wet
    rk=np.maximum(smooth(25.5,23,hd+1.5*n1)*smooth(7.0,9.6,hd+1.2*n1+.8*n2)*(1-.85*smooth(.35,.75,n1+.5*n2)*smooth(.5,.2,st)),smooth(1.1,1.6,st+.2*n2)*(y>WATER+1.5)*(b>54)); rc=mix(full('#d9b98a'),'#b98f62',smooth(-.2,.6,noise(X/3.1,y/.9))); rc=mix(rc,'#8f7257',.7*smooth(.3,.8,noise(X/1.4+4,y/.32))); rc=mix(rc,'#7f7264',smooth(WATER+1.1,WATER+.1,y)); g=g*(1-rk[...,None])+rc*rk[...,None]
    for p in POOLS: q=np.hypot(I['X']-p[0],I['Z']-p[1])/p[2]; g=mix(g,'#6f6a55',.8*smooth(1.35,.95,q+.2*n2)); g=mix(g,'#4d8f86',.75*smooth(.8,.3,q))
    near_end=ends_(X,Z)
    # the ways: tarmac bleached by the sun with a pale edge, the promenade in broad pale slabs, boards through the dunes
    m=smooth(ROADW+.25,ROADW-.1,I['dr']-.5*near_end+.10*n2)*np.maximum(smooth(-1.5,-3.5,I['c']+.4*n1),near_end); c=mix(full('#8b8d95'),'#7b7d87',smooth(-.2,.6,n2)); c=mix(c,'#9d9ea2',.5*smooth(.2,.7,noise(X/2.6,Z/2.6))); c=mix(c,'#efe9d8',.9*np.exp(-((I['dr']-ROADW+.42)/.13)**4)); c=mix(c,'#efe9d8',.9*np.exp(-(I['dr']/.10)**4)*(np.mod(I['er'],4.6)<2.3)); g=g*(1-m[...,None])+c*m[...,None]
    e=smooth(ROADW+1.0,ROADW+.1,I['dr']+.4*n2)*(1-m)*smooth(-3,-6,I['c']); g=mix(g,'#dcc99a',.65*e)
    w0,_,a0=WL[0].near(X,Z); m=smooth(WALKW+.12,WALKW-.12,w0)*smooth(-1.5,-3,I['c']); q1=np.abs((a0/1.9)%1-.5)*1.9; q2=np.abs(((w0*np.sign(b-WALKB))/1.45+.5)%1-.5)*1.45; j=np.maximum(smooth(.10,.03,.95-q1),smooth(.10,.03,.725-q2)); tone=noise(np.floor(a0/1.9)*3.1,np.floor(((w0*np.sign(b-WALKB))/1.45+.5))*5.7); c=mix(full('#e6d3b0'),'#d8bf97',smooth(-.3,.6,tone+.3*n2)); c=mix(c,'#c9a87c',.5*(np.abs(w0-WALKW+.25)<.22)); c=mix(c,'#a98f6c',.55*j); g=g*(1-m[...,None])+c*m[...,None]
    pz=np.hypot(I['X']-PLAZA[0],I['Z']-PLAZA[1]); k=smooth(PLAZA[2]+.2,PLAZA[2]-.2,pz+.25*n2)*(1-m)*(b>WALKB); c=mix(full('#e6d3b0'),'#cfb48b',smooth(-.2,.6,noise(X/1.5,Z/1.5))); g=g*(1-k[...,None])+c*k[...,None]
    for i_ in (1,2,3,4,5):
        w_,_,a_=WL[i_].near(X,Z); m=smooth(1.55,1.15,w_+.22*n2)*smooth(-2,-4,I['c']+.4*n1)*(I['dr']>ROADW)
        if i_==2: c=mix(full('#b99468'),'#a07c54',smooth(-.4,.5,noise(np.floor(a_/.42)*7.3,3.))); c=mix(c,'#6f573c',.6*smooth(.14,.05,np.abs((a_/.42)%1-.5)*-.42+.21)) # boards
        else: c=mix(full('#e0c79c'),'#c9ab7c',smooth(-.1,.7,n2)); c=mix(c,'#a88d64',.35*smooth(.9,1.4,w_))
        g=g*(1-m[...,None])+c*m[...,None]
    L=(-gx*SUN[0]+SUN[1]-gz*SUN[2])/np.sqrt(1+gx*gx+gz*gz); A=map_coordinates(ao,[(Z-BOX[1])/S,(X-BOX[0])/S],order=1,mode='nearest'); dark=np.array([.64,.68,.77]); sun=(np.maximum(0,L+.08)/(SUN[1]+.08))*sh; l=dark*.92+(1.07-dark*.92)*sun[...,None]; return np.clip(g*l*A[...,None],0,1)
if __name__=='__main__':
    X,Z=np.meshgrid(BOX[0]+np.arange(NX)*S,BOX[1]+np.arange(NZ)*S); Y,I=land(X,Z,True); T,K,G=grow(); PARK['tuft']=[[round(x,2),round(z,2),round(q,2),round(s,2)] for x,z,s,q in G]; print('grid',NX,NZ,'heights',Y.min().round(1),Y.max().round(1),'road',len(ROAD),'m',len(T),'trees',len(K),'boulders',len(G),'tufts',len(BE),'benches',len(LA),'lamps')
    st=slope(X,Z); kd=np.full(X.shape,2,np.uint8); kd[(st>1.5)|(I['hd']<23)]=1; du=dunes(X,Z); kd[(I['b']<27)&(I['c']<0)&(I['hd']>25)]=3; kd[(I['c']>-9)&(I['hd']>25)&(I['b']>27)]=3; kd[(I['b']>57)&(du>.7)]=3; w0=WL[0].near(X,Z)[0]; kd[((I['dr']<ROADW)&(I['er']>4))|(I['dw']<1.4)|(w0<WALKW)|(np.hypot(I['X']-PLAZA[0],I['Z']-PLAZA[1])<PLAZA[2])]=0; kd[WL[2].near(X,Z)[0]<1.3]=4; kd[(I['c']>0)]=6
    lo=float(Y.min())-.01; q=np.round((Y-lo)/.02).astype(np.int64); dd=np.diff(np.diff(q,axis=1,prepend=0),axis=0,prepend=0)&65535; hb=np.concatenate([(dd&255).astype(np.uint8).ravel(),(dd>>8).astype(np.uint8).ravel()]); f=kd.ravel(); cut=np.concatenate([[0],np.nonzero(np.diff(f))[0]+1,[len(f)]]); run=[]
    for a,b in zip(cut[:-1],cut[1:]):
        while b>a: m=min(255,b-a); run+=[int(f[a]),int(m)]; a+=m
    B2=lambda R:np.frombuffer(R[:,:2].astype('<u2').T.tobytes()+R[:,2:].astype(np.uint8).T.tobytes(),np.uint8); xz=lambda x,z:[round((x-BOX[0])*64),round((z-BOX[1])*64)]
    tr=np.array([xz(x,z)+[k,round(s*100),round(q/TAU*255)%256,255,0] for x,z,k,s,q in T]); bl=np.array([xz(x,z)+[round(R*100),round(h*100),round(q/TAU*255)%256,255,0] for x,z,R,h,q in K]); r2=lambda L:[[round(float(v),2) for v in p] for p in L]
    # the bridges: from shore to shore where the road leaves the land
    BR=[]; s=np.array([float(coast(*p)) if i>5 else -5 for i,p in enumerate(ROAD)]); dry=s<-1.6; i=0
    while i<len(ROAD):
        if not dry[i]:
            j=i
            while j<len(ROAD) and not dry[j]: j+=1
            p,q=ROAD[max(0,i-1)],ROAD[min(len(ROAD)-1,j)]; l=float(np.hypot(*(q-p))); BR.append(dict(x=round(float(p[0]+q[0])/2,2),z=round(float(p[1]+q[1])/2,2),q=round(math.atan2(q[0]-p[0],q[1]-p[1]),4),half=round(l/2,2),wide=2.3)); i=j
        i+=1
    print('bridges',BR,'pier',PI_)
    head=dict(v=1,name='beach',mid=[float(v) for v in CM],box=BOX,s=S,nx=NX,nz=NZ,lo=round(lo,4),unit=.02,water=WATER,bridges=BR,benches=[b[:3] for b in BE],lamps=r2(LA),road=r2(ROAD[::6]),ways=[r2(np.vstack([w[::5],w[-1:]])) for w in WAYS],bay=[round(float(CM[0]+BM[0]),2),round(float(CM[1]+BM[1]),2),BR_,ZK],pier=PI_,page=[round(float(CM[0]+SHELF[0]),2),round(float(CM[1]+SHELF[1]),2),round(face(-24)%TAU,4),SHELF[2]],pools=[[round(float(CM[0]+p[0]),2),round(float(CM[1]+p[1]),2),p[2]] for p in POOLS],stand=dict(STAND,rest=REST),park=PARK,isles=[])
    print('file',write(OUT+'/beach.land',head,[('h',hb),('k',np.array(run,np.uint8)),('trees',B2(tr)),('rocks',B2(bl))])); W=1024 if len(sys.argv)>2 else 2048; HH=round(W*(BOX[3]-BOX[1])/(BOX[2]-BOX[0])); P_=paint(W,HH,T,K,Y); im=Image.fromarray((srgb(P_)*255+.5).astype(np.uint8))
    im.save(OUT+'/beach-look.png')
    for w,n in ((1024,'beach'),(512,'beach-s')): im.resize((w,round(w*HH/W)),Image.LANCZOS).save(OUT+'/'+n+'.webp',quality=80,method=6)
    print({f:os.path.getsize(OUT+'/'+f) for f in ('beach.webp','beach-s.webp','beach.land.gz')})
