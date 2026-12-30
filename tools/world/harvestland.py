"""harvestland.py OUT [small] : Harvest (추수 들판), the second place on the road: its ground, ways and fields, and three islets one crosses to it from the village's south
beach (13pages, friends-together/square/WORLD.md). In the village's own flat metres, like homeland.py; its own middle, the farmyard, lies at HM. What stands there (barn, wagons, windmill,
the corn itself) is made elsewhere: this says where it stands and keeps the ground level for it. Laid out after the village task's harvest.py: the same yard, roads and fields.
Writes OUT/harvest.land.gz and OUT/harvest.webp, harvest-s.webp."""
import sys; from kit import *
from PIL import Image
OUT=sys.argv[1]; RIM=-4.6; WATER=-6.3; S=1.5; rg=np.random.default_rng(29); HM=np.array([-180.,290.]); V=lambda P:[(HM[0]+p[0],HM[1]+p[1]) for p in P]
BOX=(-325.5,135.,10.5,442.5); NX=int((BOX[2]-BOX[0])/S)+1; NZ=int((BOX[3]-BOX[1])/S)+1
ISLES=[(HM[0]+a,HM[1]+b,r) for a,b,r in ((146,-126,10.),(117,-110,11.))]
# ---------- ways: from the beach over the islets, over the rise, to the yard; and four from the yard ----------
START=(-4.4,134.5); ROAD=curve([START,(-17.3,148.15),(-30.2,161.8),(HM[0]+142,HM[1]-125),(HM[0]+117,HM[1]-110)]+V([(88,-96),(70,-99),(50,-101),(28,-104),(12,-98),(4,-82),(5,-58),(3,-38),(0,-15)]))
WAYS=[curve(V(p)) for p in ([(13,-6),(26,-9),(46,-17),(70,-19),(92,-24),(110,-28),(126,-31),(141,-33)],[(-13,2),(-28,8),(-52,14),(-78,30),(-104,45),(-120,50),(-139,55)],[(-6,14),(-14,26),(-28,40),(-36,52),(-41,66),(-51,71),(-60,64),(-58,53),(-51,58)],[(8,13),(16,24),(18,42),(14,62),(20,84),(24,100),(28,116),(30,136)])]
RL=Line(ROAD); WL=[Line(w) for w in WAYS]; WIDER=(.55,0,0,0) # the east way is the road on to the race day circuit; every way ends on the sand of a beach
ways=lambda x,z:np.min(np.stack([w.near(x,z)[0]-e for w,e in zip(WL,WIDER)]),0); YARD=15.5; CREST=(HM[0]+50,HM[1]-99); MILL=(HM[0]-50,HM[1]+60); POND=(HM[0]+84,HM[1]+6,15.); BROOK=Line(curve([(POND[0]+8,POND[1]+2),(POND[0]+20,POND[1]+8),(POND[0]+30,POND[1]+5),(POND[0]+44,POND[1]+14)]))
# the open book: a bed for each verse of Revelation, the road its spine; coming from the village chapters 1 to 11 lie at the left, 12 to 22 at the right, one strip each. Verse v stands
# in the strip's pair (v-1)//2, counted from the road, odd ones in the first row. STRIPS: [chapter, x, z of verse 1, +1 or -1 away from the road, how many verses]
VERSES=[20,29,22,11,14,17,17,13,21,11,19,17,18,20,8,21,18,24,21,15,27,21]; BEDX=2.45; BEDZ=1.62; PITCH=3.95; TOP=-91.2
def strips():
    o=[]
    for c in range(1,23):
        z=HM[1]+TOP+((c-1)%11)*PITCH; k=1 if c<12 else -1; L=np.array(ROAD); m=(np.abs(L[:,1]-z)<3)&(L[:,0]<HM[0]+16); e=L[m][:,0]; x=(e.max()+4.6 if k>0 else e.min()-4.6); o.append([c,round(float(x),2),round(float(z),2),k,VERSES[c-1]])
    return o
STRIPS=strips(); BEDS=[(c,v+1,x+k*BEDX*(v//2),z+BEDZ*(v%2)) for c,x,z,k,n in STRIPS for v in range(n)]
FIELDS=[(k,V(P)) for k,P in (('book',[(-43,-93.5),(-3,-93.5),(-1,-46.5),(-43,-46.5)]),('book',[(9,-93.5),(49.5,-93.5),(49.5,-46.8),(8.5,-46.5)]),('wheat',[(-88,-62),(-66,-88),(-47,-93),(-46,-49)]),('sun',[(16,-42),(74,-52),(80,-28),(40,-24)]),('wheat',[(-98,-8),(-84,-48),(-36,-44),(-34,-2)]),('stub',[(-104,12),(-98,-3),(-60,2),(-62,9)]),('wheat',[(-104,54),(-78,38),(-66,58),(-82,80)]),('pump',[(-8,30),(11,28),(11,54),(-10,54)]),('stub',[(-28,58),(9,60),(14,88),(-22,102)]),('wheat',[(26,58),(72,44),(88,62),(30,98)]))]
def infield(x,z,P): # how far inside (metres to the nearest edge, below 0 outside)
    P=np.array(P); a=0
    for i in range(4): p,q=P[i],P[(i+1)%4]; a+=p[0]*q[1]-q[0]*p[1]
    if a<0: P=P[::-1]
    d=np.full(np.shape(x),1e9)
    for i in range(4): p,q=P[i],P[(i+1)%4]; e=q-p; d=np.minimum(d,(e[0]*(z-p[1])-e[1]*(x-p[0]))/np.hypot(*e))
    return d
def coast(x,z): # below 0: land
    X,Z=x-HM[0],z-HM[1]; a=np.arctan2(Z,X); r=np.hypot(X,Z); d=r-(124+6*np.sin(2*a+.6)+4.5*np.sin(5*a+1.)+2.5*np.sin(9*a))
    d=smin(d,np.hypot(X-66,(Z+100)*1.05)-31,22); d=smin(d,np.hypot((X-122)*.82,(Z+31)*1.1)-19,16) # and a cape in the east, from which the bridge to the race day circuit goes over
    w=1.6*noise(x/11,z/11)+4*noise(x/37+1,z/37+6)*smooth(60,110,r)*smooth(24,40,RL.near(x,z,900.)[0]); d=d+w
    for a_,b_,q in ISLES: d=np.minimum(d,np.hypot(x-a_,z-b_)-q+.7*noise(x/5,z/5))
    return d
PADS=[]
LEVEL={}
def level_(a,b):
    if (a,b) not in LEVEL: h=float(land(np.array([a]),np.array([b]),raw=True)[0]); LEVEL[a,b]=max(h,WATER+.6) if h>WATER-.3 else None
    return LEVEL[a,b]
def land(x,z,full=False,raw=False):
    x,z=np.asarray(x,float),np.asarray(z,float); X,Z=x-HM[0],z-HM[1]; r=np.hypot(X,Z); c=coast(x,z); dr,_,er=RL.near(x,z); dw=ways(x,z); fld=np.max(np.stack([infield(x,z,P) for _,P in FIELDS]),0)
    y=RIM+1.3+1.5*noise(x/41+4,z/41+8)+.35*noise(x/13,z/13)*(1-smooth(-1,3,fld))
    n=.45*(x-CREST[0])+.89*(z-CREST[1]); s=-.89*(x-CREST[0])+.45*(z-CREST[1]); y=y+5.2*np.exp(-(n/15)**2)*np.exp(-(s/34)**2) # the rise one comes over: only there the fields open up
    m=np.hypot(x-MILL[0],z-MILL[1]); y=y+11.5*np.exp(-(np.maximum(0,m-6)/15.)**2)                                             # the windmill's hill
    q=np.hypot((X+20)/1.7,(Z-104)); y=y+6.5*np.exp(-(q/15)**2)                                                                  # a back of land in the south, over the last field
    st=smooth(-.1,.3,noise(x/19+3,z/19))*smooth(5,9,m)*smooth(24,14,m)*smooth(3,5,dw); t=(y+3)/2.6; f=np.floor(t); y=y*(1-st)+(2.6*(f+smooth(.5,.95,t-f))-3)*st # steps in its side to jump up
    k=1-smooth(YARD-1,YARD+9,r); Y0=RIM+1.5; y=y*(1-k)+Y0*k; k=1-smooth(4.6,8.5,m); y=y*(1-k)+(RIM+1.3+11.5)*k
    p=np.hypot(x-POND[0],z-POND[1])-POND[2]-1.6*np.sin(3*np.arctan2(z-POND[1],x-POND[0])+1); db=BROOK.near(x,z)[0]; wet=np.minimum(p,db-2.0+.4*noise(x/4,z/4)); k=1-smooth(0,9,wet); y=y*(1-k)+np.minimum(y,WATER+.13*np.clip(wet,0,9))*k; y=np.where(wet<0,np.minimum(y,WATER-.10-2.6*smooth(0,-9,p)-.5*smooth(0,-1.6,wet)),y)
    # the shore
    rise=smooth(-16,-1,c); shore=WATER+.115*np.clip(-c,0,40); isl=np.min(np.stack([np.hypot(x-a,z-b)-q for a,b,q in ISLES]),0); y=np.where(isl<4,WATER+1.35*smooth(1,-6,isl)+.3*noise(x/6,z/6)*smooth(0,-5,isl),y); sea=WATER-.12*np.clip(c,0,3)-6.5*smooth(2,30,c); y=np.where(c<0,y*(1-rise)+np.minimum(y,shore)*rise,np.minimum(y,sea))
    dry=(c<-.6)&(wet>.6); y=np.where(dry,np.maximum(y,WATER+np.minimum(.10*np.minimum(-c,wet),.7)),y)
    for px_,pz_,pr,pf,py_ in PADS: k=1-smooth(pr,pr+pf,np.hypot(x-px_,z-pz_)); y=y*(1-k)+py_*k # level under whatever stands there with a wide foot
    # the ways lie a hand lower than the grass
    lo=np.minimum((dr-1.9),(dw-1.35)); y=y-.13*(1-smooth(-.5,.9,lo))*(c<-1)*(wet>1)
    y=strait(x,z,y)
    if not raw: y=flush(np.asarray(x,float),np.asarray(z,float),y,level_)
    if not full: return y
    return y,dict(c=c,dr=dr,er=er,dw=dw,fld=fld,wet=wet,r=r,m=m,isl=isl)
def slope(x,z,d=.75): return np.hypot(land(x+d,z)-land(x-d,z),land(x,z+d)-land(x,z-d))/(2*d)
SUN=np.array([-10,12,7.5]); SUN=SUN/np.linalg.norm(SUN); FLAT=np.array([-SUN[0],-SUN[2]])/SUN[1]
# ---------- what stands there: places for what is made elsewhere [what, x, z, turned, room] ----------
at=lambda x,z,q=0,r=0:[round(float(HM[0]+x),2),round(float(HM[1]+z),2),round(q,3),r]
REST=[at(-14,-17,1.9)[:3]+['billy']] # where one rests and is refreshed: [x, z, turned, what] (rest-core.js knows the kinds)
STAND=dict(barn=at(-23.5,-13.5,.9,9),house=at(21.5,-21.5,-.7,8),silo=at(-32.5,-3.5,0,4.5),pump=at(66,-6,0,4),tank=at(60,-2,0,2.5),mill=at(-50,60,2.2,7),stall=at(7.6,-10.6,-.62,3),tree=at(-1.5,-1,0,1.2),jetty=at(72,3,1.2,3),wagons=[at(11.4*math.cos(a),11.4*math.sin(a),math.atan2(-math.cos(a),-math.sin(a)),2.4) for a in (.35,.98,1.62,2.34,2.98)],scarecrow=at(1,41,.4,1))
BE=[at(*p) for p in ((-43.6,55.5,2.2),(-38.5,60.5,1.2),(54,-93,-2.9),(26.2,20.5,-1.9),(74,-8,.7),(106,-34.5,1.9),(-106,39,-1.5),(117+4,-110+5.8,.6))]
# ---------- the farm: what stands where, for world-farm.js. [x, z, turned, how large, how far off the ground]; a fence's piece reaches from x, z along its own x ----------
def farm():
    fr=lambda x,z,q=0.,s=1.,up=0.:[round(float(HM[0]+x),2),round(float(HM[1]+z),2),round(float(q)%TAU,3),round(float(s),3)]+([round(float(up),2)] if up else []); g2=np.random.default_rng(7)
    i=int(np.argmin(np.abs(ROAD[:,1]-(HM[1]-94.6))+100*(ROAD[:,0]<HM[0]-20))); d=RL.d[i]; GX,GZ=ROAD[i]-HM; GQ=math.atan2(d[0],d[1]); o=dict(barn=[fr(-23.5,-13.5,.9)],silo=[fr(-32.5,-3.5,.4)],pump=[fr(66,-6,.6),fr(-48.3,62.6,-.6,1.55)],cart=[fr(11.4*math.cos(.98),11.4*math.sin(.98),2.5),fr(-14.5,70,.7)],gate=[fr(GX,GZ,GQ)],scarecrow=[fr(1,41,.4),fr(-61,-50,1.9)])
    B=[]; [B.append(fr(x,z,q)) for x,z,q in ((-22,66,.3),(-18.9,67.6,1.1),(-15.6,66.2,.2),(-12.2,67.8,2.0),(-8.9,69.9,.9),(-6.6,73.0,.1),(-6.0,76.6,1.4),(-7.6,80.0,.6),(-10.8,81.9,2.2),(-14.4,83.2,.4),(-17.2,86.0,1.7),(4,66,.8),(7.6,74.5,.2),(1.5,85,1.5),(-3,92,.5),(-88,4.5,.6),(-81,2.6,1.3),(-73.5,5.2,.1))]
    for x,z,q in ((-20.6,90.5,.5),(-95,4.2,1.2)): # two below, one on top: one climbs on it
        c,n=math.cos(q),math.sin(q); B+=[fr(x+c*.62,z-n*.62,q),fr(x-c*.62,z+n*.62,q),fr(x,z,q,1,1.02)]
    o['bale']=B
    def rows(P,per,step,j,edge):
        P=np.array(P); e=P[1]-P[0]; e2=P[2]-P[1]; e=e if np.hypot(*e)>np.hypot(*e2) else e2; e=e/np.hypot(*e); m=np.array([-e[1],e[0]]); c=P.mean(0); L=[]
        for a in np.arange(-60,60,per):
            for b in np.arange(-60,60,step):
                q=c+m*a+e*(b+step*.5*(round(a/per)%2))+g2.uniform(-j,j,2)
                if infield(q[0],q[1],P)>edge and ways(q[0],q[1])>2.2 and float(RL.near(*q)[0])>2.6: L.append(q-HM)
        return L
    for k,P in FIELDS:
        if k=='sun': o['sunflower']=[fr(x,z,.9+g2.uniform(-.35,.35),g2.uniform(.86,1.16)) for x,z in rows(P,1.9,1.45,.16,.7)]
        if k=='pump': o['pumpkin']=[fr(x,z,g2.uniform(0,6.2),g2.uniform(.75,1.5)) for x,z in rows(P,2.4,2.0,.35,.9) if math.hypot(x-1,z-41)>1.6]
    f=[]; c,n=math.cos(GQ),math.sin(GQ)
    for run in ([(GX-c*3.1,GZ+n*3.1),(-6,-95),(-44.6,-95),(-44.6,-46)],[(GX+c*3.1,GZ-n*3.1),(15.5,-95.2),(51,-95),(51,-46)],[(-12,29),(-12,55.3),(12.6,55.3),(12.6,27)],[(-34.2,-.6),(-97.6,-6.6)],[(40,-22.5),(81.5,-26.4),(75.4,-53.4)],[(25,56.6),(73,42.4),(89.5,62)]):
        for p,q in zip(run[:-1],run[1:]):
            p,q=np.array(p),np.array(q); l=float(np.hypot(*(q-p))); m=max(1,round(l/2.35)); e=(q-p)/l; a=math.atan2(-e[1],e[0]); ok=[]
            for t in range(m): x,z=p+e*l*(t+.5)/m; w=HM+(x,z); ok.append(float(ways(*w))>3.0 and (float(RL.near(*w)[0])>3.2 or (math.hypot(x-GX,z-GZ)<6)) and float(coast(*w))<-7)
            for t in range(m): # the last piece of a run stands turned round, so that it ends with a post too
                if not ok[t]: continue
                last=t+1==m or not ok[t+1]; u=p+e*l*(t+1 if last and t and ok[t-1] else t)/m; f.append(fr(u[0],u[1],a+(math.pi if last and t and ok[t-1] else 0),l/m/2.35))
    o['fence']=f; return o
FARM=farm(); PADS=[(p[0]+(ox*math.cos(p[2]))*p[3],p[1]-(ox*math.sin(p[2]))*p[3],r*p[3],f,float(land(np.array([p[0]]),np.array([p[1]]))[0])) for n,ox,r,f in (('barn',-.6,6.4,6),('silo',0,2.2,4),('pump',.9,3.2,4),('gate',0,4.0,4),('cart',.6,2.4,3)) for p in FARM[n]]; BOXES=dict(barn=(-.6,0,3.9,2.9,4.0,.5),silo=(0,0,1.3,1.3,4.4,.45),cart=(0,0,1.2,.7,1.3,.4),bale=(0,0,.5,.55,1.1,.45),scarecrow=(0,0,.5,.1,1.4,.3),fence=(1.17,0,1.2,.05,1.0,.24))
def lamps():
    o=[]
    for L,w,st in ((ROAD,2.5,24),)+tuple((w,1.9,26) for w in WAYS):
        LL=Line(L)
        for k,i in enumerate(range(10,len(L)-6,st)):
            t=LL.d[i]; q=L[i]+np.array([-t[1],t[0]])*w*(1 if k%2 else -1)
            if float(coast(q[0],q[1]))<-2.2 and np.hypot(*(q-HM))>YARD+1.5 and min(float(RL.near(*q)[0]),*[float(v.near(*q)[0]) for v in WL])>1.6 and all(math.hypot(q[0]-b[0],q[1]-b[1])>2 for b in BE): o.append(q)
    return o
LA=lamps(); ORCH=[(HM[0]+28+i*6.2+(j%2)*2,HM[1]+13.+j*6.6+i*.6) for i in range(6) for j in range(4)]
def grow():
    T=[];K=[];cell={}
    def room(x,z,d): i,j=int(x//5),int(z//5); return all(math.hypot(x-p,z-q)>=max(d,e) for a in (-1,0,1) for b in (-1,0,1) for p,q,e in cell.get((i+a,j+b),()))
    def set_(x,z,d): cell.setdefault((int(x//5),int(z//5)),[]).append((x,z,d))
    keep=[(v[0],v[1],4.6) for v in REST]+[(v[0],v[1],v[3]) for v in STAND.values() if not isinstance(v[0],list)]+[(v[0],v[1],v[3]) for v in STAND['wagons']]+[(b[0],b[1],2.4) for b in BE]+[(q[0],q[1],1.4) for q in LA]+[(p[0]+1.2*math.cos(p[2]),p[1]-1.2*math.sin(p[2]),1.5) for p in FARM['fence']]+[(p[0],p[1],4) for k in ('gate','cart','pump') for p in FARM[k]]+[(p[0],p[1],1) for p in FARM['bale']]
    ok=lambda x,z,m:all(math.hypot(x-a,z-b)>r+m for a,b,r in keep) and all(not ((x-b[0])*math.sin(b[2])+(z-b[1])*math.cos(b[2])>0 and abs((x-b[0])*math.cos(b[2])-(z-b[1])*math.sin(b[2]))<2+.4*((x-b[0])*math.sin(b[2])+(z-b[1])*math.cos(b[2])) and math.hypot(x-b[0],z-b[1])<24) for b in BE)
    for i,(x,z) in enumerate(ORCH):
        if float(RL.near(x,z)[0])>3 and min(float(v.near(x,z)[0]) for v in WL)>3 and math.hypot(x-HM[0],z-HM[1])>YARD+3 and ok(x,z,1): T.append((x,z,2,.92+.2*rg.random(),rg.random()*TAU)); set_(x,z,4)
    N=26000; X=rg.uniform(BOX[0],BOX[2],N); Z=rg.uniform(BOX[1],BOX[3],N); Y,I=land(X,Z,True); sl=slope(X,Z); w=noise(X/21+5,Z/21)+.5*noise(X/8,Z/8+3); u=rg.random((N,4))
    for i in range(N):
        x,z=X[i],Z[i]; on_isle=I['isl'][i]<-3.2
        if I['c'][i]>(-3 if on_isle else -9) or I['dr'][i]<3.5 or I['dw'][i]<3.2 or I['fld'][i]>-2.6 or I['wet'][i]<4 or I['r'][i]<YARD+5 or I['m'][i]<13 or sl[i]>1.2 or not ok(x,z,2.6): continue
        by=min(I['dr'][i],I['dw'][i])<8; dens=.5*smooth(.0,.75,w[i])+(.16 if by else .0)+.30*smooth(-34,-14,I['c'][i])*smooth(-.4,.5,w[i])+(.3 if on_isle else 0)
        if u[i,0]>dens or not room(x,z,4.6): continue
        T.append((x,z,1 if u[i,1]<.03 else 0,.86+.5*u[i,2],u[i,3]*TAU)); set_(x,z,4.6)
        if len(T)>330: break
    for i in range(N):
        x,z=X[i],Z[i]; c=I['c'][i]
        if c>1 or I['dr'][i]<3 or I['dw'][i]<2.8 or I['fld'][i]>-1.6 or I['wet'][i]<.6 or I['r'][i]<YARD+3 or not ok(x,z,1.4) or u[i,1]>(.05 if c>-7 else .06 if 0<I['wet'][i]<5 else .03 if I['m'][i]<26 else .003) or not room(x,z,2.8): continue
        K.append((x,z,.4+.9*u[i,2]**2,.6+.5*u[i,3],u[i,0]*40%TAU)); set_(x,z,2.8)
        if len(K)>90: break
    return T,K
def paint(W,HH,T,K,Y):
    px=(BOX[2]-BOX[0])/W; sx=BOX[0]+(np.arange(W)+.5)*px; sz=BOX[1]+(np.arange(HH)+.5)*(BOX[3]-BOX[1])/HH; X,Z=np.meshgrid(sx,sz); y,I=land(X,Z,True); ao=np.clip(1-.055*(gaussian_filter(Y,5)-Y),.75,1.06); sh=np.ones((HH,W),np.float32)
    def blot(x,z,rx,k,ex=0.,ez=0.):
        n=3 if ex or ez else 1
        for s in range(n):
            f=s/max(1,n-1); cx,cz=(x+ex*f-BOX[0])/px,(z+ez*f-BOX[1])/px; R=rx*(1-.15*f)/px; i0,i1,j0,j1=[int(v) for v in (max(0,cx-R-1),min(W,cx+R+2),max(0,cz-R-1),min(HH,cz+R+2))]
            if i1<=i0 or j1<=j0: continue
            q=np.hypot(np.arange(i0,i1)[None]+.5-cx,np.arange(j0,j1)[:,None]+.5-cz)/max(R,.5); sh[j0:j1,i0:i1]=np.minimum(sh[j0:j1,i0:i1],1-k*(1-smooth(.45,1.,q)))
    for x,z,kind,s,q in T: h=(3.6 if kind!=1 else 3.0)*s; blot(x+FLAT[0]*h*.45,z+FLAT[1]*h*.45,(1.9 if kind!=1 else 1.5)*s,.42,FLAT[0]*h*.6,FLAT[1]*h*.6); blot(x,z,.9*s,.40)
    for x,z,R,h,q in K: blot(x+FLAT[0]*R*.4,z+FLAT[1]*R*.4,R*1.25,.5)
    for q in LA: blot(q[0],q[1],.5,.4)
    for b in BE: blot(b[0],b[1],1.1,.4)
    def box(x,z,q,hw,hd,h,k,h0=0.): # the shadow of a box that stands turned by q
        r=max(hw,hd)+1; i0,i1=[int(np.clip((v-BOX[0])/px,0,W)) for v in (x-r,x+r+FLAT[0]*h)]; j0,j1=[int(np.clip((v-BOX[1])/px,0,HH)) for v in (z-r+FLAT[1]*h,z+r)]
        if i1<=i0 or j1<=j0: return
        a=sx[i0:i1][None]-x; b=sz[j0:j1][:,None]-z; D=np.full((j1-j0,i1-i0),9.); c,n=math.cos(q),math.sin(q)
        for f in np.linspace(h0,h,max(2,int((h-h0)/.35))): u=a-FLAT[0]*f; v=b-FLAT[1]*f; D=np.minimum(D,np.maximum(np.abs(u*c-v*n)-hw,np.abs(u*n+v*c)-hd))
        sh[j0:j1,i0:i1]=np.minimum(sh[j0:j1,i0:i1],1-k*(1-smooth(-.12,.22,D)))
    for name,(cx,cz,hw,hd,h,k) in BOXES.items():
        for p in FARM[name]: c,n=math.cos(p[2]),math.sin(p[2]); box(p[0]+(cx*c+cz*n)*p[3],p[1]+(-cx*n+cz*c)*p[3],p[2],hw*p[3],hd*p[3],h*p[3]+(p[4] if len(p)>4 else 0),k,p[4] if len(p)>4 else 0.)
    for p in FARM['pump']: c,n=math.cos(p[2]),math.sin(p[2]); box(p[0],p[1],p[2],.8*p[3],.8*p[3],5*p[3],.16); box(p[0]+(1.95*c-.35*n)*p[3],p[1]+(-1.95*n-.35*c)*p[3],p[2],.75*p[3],.75*p[3],2.1*p[3],.4)
    for p in FARM['gate']: c,n=math.cos(p[2]),math.sin(p[2]); box(p[0],p[1],p[2],3.3,.35,3.5,.4,3.1); [box(p[0]+e*2.6*c,p[1]-e*2.6*n,p[2],.18,.18,3.2,.4) for e in (1,-1)]
    for p in FARM['sunflower']: blot(p[0]+.3,p[1]-.25,.55,.34,FLAT[0]*1.1,FLAT[1]*1.1)
    for p in FARM['pumpkin']: blot(p[0]+.12*p[3],p[1]-.09*p[3],.5*p[3],.45)
    mix=lambda c,h,k:c*(1-k[...,None])+(hexc(h) if isinstance(h,str) else h)*k[...,None]
    d=px; gx=(land(X+d,Z)-land(X-d,Z))/(2*d); gz=(land(X,Z+d)-land(X,Z-d))/(2*d); st=np.hypot(gx,gz); n1=noise(X/7,Z/7); n2=fbm(X/2.1,Z/2.1,3); n3=fbm(X/27+4,Z/27,3)
    g=np.broadcast_to(hexc('#93bd57'),X.shape+(3,)).copy(); g=mix(g,'#b9cc62',.75*smooth(.0,.7,n3+.2*n1)); g=mix(g,'#77a84b',.75*smooth(.05,.7,-n3+.25*n1)); g=mix(g,'#d3c86a',.45*smooth(.2,.8,n2)*smooth(0,.6,n3)); g=mix(g,'#c9c47a',.5*smooth(4,11,y-RIM)*smooth(-.3,.5,n1))
    fl=(noise(X/.33+9,Z/.33)>.84)*smooth(.2,.5,noise(X/9+3,Z/9)); hue=noise(X/5,Z/5+7); g=mix(g,'#f6f3e4',.8*fl*(hue>.1)); g=mix(g,'#e8574a',.85*fl*(hue<=.1)*(hue>-.4)); g=mix(g,'#f3cf57',.8*fl*(hue<=-.4))
    # the fields' floors: rows as they are ploughed, along each field's longer side
    COL=dict(book=('#93bd57','#86b34f'),wheat=('#c99b45','#dcb45a'),stub=('#e2bf6a','#cda553'),sun=('#8f7d4c','#7b8b46'),pump=('#8f6a48','#7b8a48'))
    for kd,P in FIELDS:
        f=infield(X,Z,P)+.7*n2+.4*noise(X/1.7,Z/1.7); k=smooth(-.15,.35,f); e=np.array(P[1])-np.array(P[0]); e2=np.array(P[2])-np.array(P[1]); e=e if np.hypot(*e)>np.hypot(*e2) else e2; e=e/np.hypot(*e); s=X*-e[1]+Z*e[0]; per=dict(book=PITCH,wheat=1.5,stub=1.25,sun=1.9,pump=2.4)[kd]
        row=.5+.5*np.sin(s*TAU/per+.5*noise(X/6,Z/6)); c=mix(np.broadcast_to(hexc(COL[kd][0]),X.shape+(3,)).copy(),COL[kd][1],row); c=c*(1+.10*n1+.10*n2)[...,None]; 
        if kd=='book': # a meadow with a mown lane between two chapters
            zz=np.mod(Z-(HM[1]+TOP)+.8+.25*noise(X/3,Z/3),PITCH); lane=smooth(3.1,3.35,zz)*smooth(-1.,.8,f); g=mix(g,'#7fb04e',.35*k); g=mix(g,'#c3d277',.75*lane); fl=(noise(X/.31+3,Z/.31)>.80)*(1-lane)*k; hue=noise(X/4,Z/4+3); g=mix(g,'#fbf6e6',.75*fl*(hue>0)); g=mix(g,'#f3cf57',.75*fl*(hue<=0)*(hue>-.35)); g=mix(g,'#c98ad0',.7*fl*(hue<=-.35)); continue
        g=g*(1-k[...,None])+c*k[...,None]; g=mix(g,'#8a7446',.35*np.exp(-((f+.1)/.5)**2))
    rk=smooth(1.0,1.5,st+.2*n2)*(y>WATER+1.5); rc=mix(np.broadcast_to(hexc('#cbb48f'),X.shape+(3,)).copy(),'#a88f6a',smooth(-.2,.6,noise(X/3.1,y/.9))); g=g*(1-rk[...,None])+rc*rk[...,None]
    sd=np.maximum(smooth(-9.5,-5.5,I['c']+1.8*n1),smooth(3.2,1.2,I['wet']+.8*n1)); sd=np.maximum(sd,smooth(-3.,-1.,I['isl']+.8*n1)*(I['isl']<5)); sd=np.where((I['isl']<-3),0,sd); g=mix(g,'#ecdcae',sd); wet=np.maximum(smooth(-1.6,.2,I['c']),smooth(1.0,-.2,I['wet'])); g=mix(g,'#c8b685',.8*wet)
    near_end=ends_(X,Z)
    for q,w,on in ((I['dr'],1.95,(I['er']>4)),(I['dw'],1.3,np.ones_like(X,bool))):
        m=smooth(w+.28,w-.28,q-.55*near_end*(w>1.5)+.34*n2+.2*noise(X/1.3,Z/1.3))*on*np.maximum(smooth(-2.5,-5.5,I['c']+.8*n1),near_end*(w>1.5)); c=mix(np.broadcast_to(hexc('#d6b888'),X.shape+(3,)).copy(),'#bf9c6e',smooth(-.1,.7,n2)); c=mix(c,'#e3cda4',.55*np.exp(-((q-w*.48)/(w*.2))**2)); c=mix(c,'#94784f',.35*smooth(w-.5,w,q)); g=g*(1-m[...,None])+c*m[...,None]
    k=smooth(YARD+.6,YARD-.6,I['r']+.6*n1+.5*n2); c=mix(np.broadcast_to(hexc('#dcbd8f'),X.shape+(3,)).copy(),'#c4a173',.6*smooth(-.1,.7,n2)); g=g*(1-k[...,None])+c*k[...,None]
    L=(-gx*SUN[0]+SUN[1]-gz*SUN[2])/np.sqrt(1+gx*gx+gz*gz); A=map_coordinates(ao,[(Z-BOX[1])/S,(X-BOX[0])/S],order=1,mode='nearest'); dark=np.array([.64,.68,.77]); sun=(np.maximum(0,L+.08)/(SUN[1]+.08))*sh; l=dark*.92+(1.07-dark*.92)*sun[...,None]; return np.clip(g*l*A[...,None],0,1)
if __name__=='__main__':
    X,Z=np.meshgrid(BOX[0]+np.arange(NX)*S,BOX[1]+np.arange(NZ)*S); Y,I=land(X,Z,True); T,K=grow(); print('grid',NX,NZ,'heights',Y.min().round(1),Y.max().round(1),'road',len(ROAD),'m',len(T),'trees',len(K),'boulders',len(BE),'benches',len(LA),'lamps')
    st=slope(X,Z); kd=np.full(X.shape,2,np.uint8); kd[st>1.5]=1; kd[(I['c']>-7.5)|(I['wet']<2.2)]=3; kd[((I['dr']<2)&(I['er']>4))|(I['dw']<1.4)|(I['r']<YARD)]=0; kd[(I['wet']<0)|(I['c']>0)]=6
    lo=float(Y.min())-.01; q=np.round((Y-lo)/.02).astype(np.int64); dd=np.diff(np.diff(q,axis=1,prepend=0),axis=0,prepend=0)&65535; hb=np.concatenate([(dd&255).astype(np.uint8).ravel(),(dd>>8).astype(np.uint8).ravel()]); f=kd.ravel(); cut=np.concatenate([[0],np.nonzero(np.diff(f))[0]+1,[len(f)]]); run=[]
    for a,b in zip(cut[:-1],cut[1:]):
        while b>a: m=min(255,b-a); run+=[int(f[a]),int(m)]; a+=m
    B2=lambda R:np.frombuffer(R[:,:2].astype('<u2').T.tobytes()+R[:,2:].astype(np.uint8).T.tobytes(),np.uint8); xz=lambda x,z:[round((x-BOX[0])*64),round((z-BOX[1])*64)]
    tr=np.array([xz(x,z)+[k,round(s*100),round(q/TAU*255)%256,255,0] for x,z,k,s,q in T]); bl=np.array([xz(x,z)+[round(R*100),round(h*100),round(q/TAU*255)%256,255,0] for x,z,R,h,q in K]); r2=lambda L:[[round(float(v),2) for v in p] for p in L]
    # the bridges: from shore to shore where the road leaves the land
    BR=[]; s=np.array([float(coast(*p)) if i>2 else -5 for i,p in enumerate(ROAD)]); home=np.hypot(*ROAD.T)-147.5; dry=(s<-1.6)|(home<0); i=0
    while i<len(ROAD):
        if not dry[i]:
            j=i
            while j<len(ROAD) and not dry[j]: j+=1
            p,q=ROAD[max(0,i-1)],ROAD[min(len(ROAD)-1,j)]; l=float(np.hypot(*(q-p))); BR.append(dict(x=round(float(p[0]+q[0])/2,2),z=round(float(p[1]+q[1])/2,2),q=round(math.atan2(q[0]-p[0],q[1]-p[1]),4),half=round(l/2,2),wide=2.3)); i=j
        i+=1
    a,b=(-4.4,134.5),(-30.2,161.8); BR[0]=dict(x=round((a[0]+b[0])/2,2),z=round((a[1]+b[1])/2,2),q=round(math.atan2(b[0]-a[0],b[1]-a[1]),4),half=round(math.hypot(b[0]-a[0],b[1]-a[1])/2,2),wide=2.3) # the first one goes from where the village's path meets its beach to the islet; it lay eight metres beside the path, its end in the water
    print('bridges',BR)
    for b in BR:
        for t in [*BE,*LA]:
            u,v=t[0]-b['x'],t[1]-b['z']; l=u*math.sin(b['q'])+v*math.cos(b['q']); m=u*math.cos(b['q'])-v*math.sin(b['q']); assert abs(l)>b['half']+3 or abs(m)>(3.2 if len(t)>2 else 2.4),('stands on a bridge',t[:2],b)
    head=dict(v=1,name='harvest',mid=[float(v) for v in HM],box=BOX,s=S,nx=NX,nz=NZ,lo=round(lo,4),unit=.02,water=WATER,pond=list(POND),bridges=BR,benches=[b[:3] for b in BE],lamps=r2(LA),road=r2(ROAD[::6]),ways=[r2(w[::5]) for w in WAYS],fields=[[k,r2(P)] for k,P in FIELDS],book=dict(strips=STRIPS,x=BEDX,z=BEDZ),stand=dict(STAND,rest=REST),farm=FARM,isles=r2(ISLES),yard=YARD)
    print('file',write(OUT+'/harvest.land',head,[('h',hb),('k',np.array(run,np.uint8)),('trees',B2(tr)),('rocks',B2(bl))])); W=1024 if len(sys.argv)>2 else 2048; HH=round(W*(BOX[3]-BOX[1])/(BOX[2]-BOX[0])); P=paint(W,HH,T,K,Y); im=Image.fromarray((srgb(P)*255+.5).astype(np.uint8))
    im.save(OUT+'/harvest-look.png')
    for w,n in ((1024,'harvest'),(512,'harvest-s')): im.resize((w,round(w*HH/W)),Image.LANCZOS).save(OUT+'/'+n+'.webp',quality=80,method=6)
    print({f:os.path.getsize(OUT+'/'+f) for f in ('harvest.webp','harvest-s.webp','harvest.land.gz')})
