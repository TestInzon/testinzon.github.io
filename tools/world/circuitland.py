"""circuitland.py OUT [small] : Race day circuit (경주장), the third place on the road: its ground, the track, ways, pits, stands (13pages, friends-together/world/circuit/PLAN.md).
In the village's own flat metres, like harvestland.py; its middle lies at CM. The track has the outline of the circuit in Fast & Victorious (race-shapes.js, LINES.circuit), so whoever knows the
game knows the bends. The road itself is drawn by world-circuit.js as a ribbon on this ground; here it is only level across, and 'road' underfoot.
Writes OUT/circuit.land.gz and OUT/circuit.webp, circuit-s.webp."""
import sys; from kit import *
from PIL import Image
OUT=sys.argv[1]; RIM=-4.6; WATER=-6.3; S=1.5; rg=np.random.default_rng(31); CM=np.array([142.,312.]); V=lambda P:[(CM[0]+p[0],CM[1]+p[1]) for p in P]
INNER=(10.5,192.,274.5,432.) # where things grow
BOX=(10.5,192.,316.5,474.) # and the sea round it: the shore reached the old box's edge, and its shallow water ended there in a straight line (the owner, 2 Jan 2027; tests/seam.mjs, part 6). The north can't grow, the village's land begins there: see `steep`
NX=int(round((BOX[2]-BOX[0])/S))+1; NZ=int(round((BOX[3]-BOX[1])/S))+1
# ---------- the track: corners [x, y, radius] of the game's own outline, turned so that its straight lies in the north and one drives it the same way round ----------
K_=1.1; PTS=[(104,0,15.5),(104,31,15.5),(42,31,12),(58,62,12),(36,92,14),(6,78,12),(2,48,13),(-28,54,14),(-50,34,15),(-52,0,15)]; HALF=5.4
def track():
    P=[(np.array([-(x-26)*K_,(y-46)*K_]),r*K_) for x,y,r in PTS]; o=[]; n=len(P)
    for i in range(n):
        p,r=P[i]; a=P[i-1][0]-p; b=P[(i+1)%n][0]-p; a=a/np.hypot(*a); b=b/np.hypot(*b); th=math.acos(np.clip(a@b,-1,1)); t=r/math.tan(th/2); m=(a+b)/np.hypot(*(a+b)); c=p+m*r/math.sin(th/2); u,v=p+a*t-c,p+b*t-c; A,B=math.atan2(u[1],u[0]),math.atan2(v[1],v[0]); d=(B-A+math.pi)%TAU-math.pi
        o+=[c+r*np.array([math.cos(A+d*k/14),math.sin(A+d*k/14)]) for k in range(15)]
    L=np.array(o+[o[0]]); d=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(L,axis=0).T))]); N=int(round(d[-1])); s=np.linspace(0,d[-1],N+1)[:-1]; L=np.stack([np.interp(s,d,L[:,k]) for k in (0,1)],1)
    j=int(np.argmin(np.hypot(L[:,0]-9,L[:,1]+46*K_))); L=np.roll(L,-j,0); q=np.stack([gaussian_filter(L[:,k],2.2,mode='wrap') for k in (0,1)],1); return q+CM # a metre a step, the first point is the line
TR=track(); LAP=len(TR); TT=cKDTree(TR); td=np.roll(TR,-1,0)-np.roll(TR,1,0); TD=td/np.hypot(*td.T)[:,None]
def tnear(x,z,far=70.): # distance from its middle, side (+ right), place on it
    q=np.stack([np.ravel(x),np.ravel(z)],1).astype(float); d,i=TT.query(q,distance_upper_bound=far); ok=np.isfinite(d); i=np.where(ok,i,0); v=q-TR[i]; T=TD[i]; al=np.sum(v*T,1); sd=v[:,1]*T[:,0]-v[:,0]*T[:,1]; d=np.where(ok,d,far*2); sh=np.shape(x); return np.where(ok,np.abs(sd)*(np.abs(al)<2)+d*(np.abs(al)>=2),far*2).reshape(sh),sd.reshape(sh),np.mod(i+al,LAP).reshape(sh)
# ---------- ways ----------
START=(-39.,257.); ROAD=curve([START]+V([(-150,-58),(-122,-61),(-104,-70),(-78,-82),(-40,-88),(0,-90),(30,-86),(46,-79)])); YC=(CM[0]+57,CM[1]-76)
WAYS=[curve(V(p)) for p in ([(68,-75),(84,-71),(99,-60),(112,-47),(122,-36),(132,-29)],[(-108,-67),(-113,-46),(-113,-20),(-108,6),(-99,28),(-84,50),(-58,66),(-30,77),(-4,86),(4,97),(8,107),(10.5,118)],[(100,-58),(108,-38),(108,-10),(99,16),(82,34),(66,50),(48,64),(26,76),(-4,86)],[(77,-73),(80,-79),(84,-87),(89,-95.5)])] # the last: to the bridge to the beach road (beachland.py)
RL=Line(ROAD); WL=[Line(w) for w in WAYS]; WIDER=(.55,0,0); ways=lambda x,z:np.min(np.stack([w.near(x,z)[0]-e for w,e in zip(WL,WIDER)]),0); YARD=15.; POND=(CM[0]-70,CM[1]+31,15.); MOUND=(CM[0]+64,CM[1]+58)
APRON=(CM[0]-34,CM[1]-66.5,CM[0]+58,CM[1]-50) # level tarmac between the pits and the straight
def rect(x,z,R): return np.maximum(np.maximum(R[0]-x,x-R[2]),np.maximum(R[1]-z,z-R[3])) # below 0: inside
CUT=[1] # 0 while the trees and boulders are laid, so that each stays where it is
def steep(x,z): return CUT[0]*smooth(24,3,z-BOX[1])*smooth(216,178,x) # 1 at the northern edge: the shore lies a little farther in there and falls off faster, so that the sea is deep where this land ends
def west(x,z): return CUT[0]*5*smooth(22,3,x-BOX[0])*smooth(3.5,11,RL.near(x,z,900.)[0]) # the same towards Harvest Field, whose own floor rises to meet it (edges.py harvest): no sand lies at the edge but under the bridge
def coast(x,z): # below 0: land
    X,Z=x-CM[0],z-CM[1]; a=np.arctan2(Z/.93,X); r=np.hypot(X,Z/.93); d=r-(127+3*np.sin(2*a+2.2)+4*np.sin(5*a+.4)+2.5*np.sin(9*a+2)); d=smin(d,np.hypot(X+112,(Z+66)*1.1)-19,16); d=smin(d,np.hypot(X-85,Z+88)-10.5,8); # a cape for the bridge to the beach road
    return d+8.5*steep(x,z)+west(x,z)+1.6*noise(x/11+5,z/11)+4*noise(x/37+9,z/37+2)*smooth(18,34,RL.near(x,z,900.)[0])*smooth(16,32,tnear(x,z)[0])
# how high the track runs: up over the hill in the south, down again, and one hump on the back straight
def hill(x,z): return 1.3*noise(x/45+2,z/45+5)+5.0*np.exp(-((x-CM[0]+14)**2+(z-CM[1]-34)**2)/(2*24**2))+2.2*np.exp(-((x-CM[0]-60)**2+(z-CM[1]-4)**2)/(2*16**2))
TY=gaussian_filter(np.maximum(hill(TR[:,0],TR[:,1]),-.35),9,mode='wrap'); s_=np.arange(LAP); flat=smooth(60,34,np.minimum(s_,LAP-s_)); TY=TY*(1-flat)+.05*flat; HUMP=int(np.argmin(np.hypot(TR[:,0]-CM[0]+52,TR[:,1]-CM[1]+16.5*1.0))); TY=RIM+1.45+TY+.95*np.exp(-((s_-HUMP)/3.4)**2)
PADS=[]
LEVEL={}
def level_(a,b):
    if (a,b) not in LEVEL: h=float(land(np.array([a]),np.array([b]),raw=True)[0]); LEVEL[a,b]=max(h,WATER+.6) if h>WATER-.3 else None
    return LEVEL[a,b]
def land(x,z,full=False,raw=False):
    x,z=np.asarray(x,float),np.asarray(z,float); X,Z=x-CM[0],z-CM[1]; c=coast(x,z); dr,_,er=RL.near(x,z); dw=ways(x,z); dt,sd,et=tnear(x,z); yr=np.hypot(x-YC[0],z-YC[1]); ap=rect(x,z,APRON)
    y=RIM+1.45+hill(x,z)+.3*noise(x/13,z/13)*smooth(6,14,dt); m=np.hypot(x-MOUND[0],z-MOUND[1]); y=y+7.5*np.exp(-(np.maximum(0,m-4)/12.)**2)
    st=smooth(-.1,.3,noise(x/17+3,z/17))*smooth(4,8,m)*smooth(20,12,m)*smooth(3,5,dw)*smooth(9,13,dt); t=(y+3)/2.4; f=np.floor(t); y=y*(1-st)+(2.4*(f+smooth(.5,.95,t-f))-3)*st # steps in the mound's side
    k=1-smooth(3.6,7,m); y=y*(1-k)+(RIM+1.45+7.6)*k
    k=1-smooth(-1,9,np.minimum(yr-YARD,ap)); y=y*(1-k)+(RIM+1.5)*k
    k=1-smooth(HALF+1.2,HALF+13,dt); y=y*(1-k)+np.interp(et,np.arange(LAP+1),np.append(TY,TY[0]))*k # level across the road and a step beside it
    p=np.hypot(x-POND[0],z-POND[1])-POND[2]-1.6*np.sin(3*np.arctan2(z-POND[1],x-POND[0])+2.4); wet=p; k=1-smooth(0,8,wet); y=y*(1-k)+np.minimum(y,WATER+.13*np.clip(wet,0,9))*k; y=np.where(wet<0,np.minimum(y,WATER-.10-2.6*smooth(0,-9,p)-.5*smooth(0,-1.6,wet)),y)
    rise=smooth(-15,-1,c); shore=WATER+.115*np.clip(-c,0,40); sea=WATER-.12*np.clip(c,0,3)-6.5*smooth(2,30-7*steep(x,z),c); y=np.where(c<0,y*(1-rise)+np.minimum(y,shore)*rise,np.minimum(y,sea))
    dry=(c<-.6)&(wet>.6); y=np.where(dry,np.maximum(y,WATER+np.minimum(.10*np.minimum(-c,wet),.7)),y)
    for px_,pz_,pr,pf,py_ in PADS: k=1-smooth(pr,pr+pf,np.hypot(x-px_,z-pz_)); k=k*smooth(HALF+.3,HALF+1.6,dt); y=y*(1-k)+py_*k
    lo=np.minimum((dr-1.9),(dw-1.35)); y=y-.13*(1-smooth(-.5,.9,lo))*(c<-1)*(wet>1)*smooth(HALF+1,HALF+4,dt)*smooth(-1,1,np.minimum(yr-YARD,ap))
    if not raw: y=flush(np.asarray(x,float),np.asarray(z,float),y,level_)
    if not full: return y
    return y,dict(c=c,dr=dr,er=er,dw=dw,dt=dt,sd=sd,et=et,wet=wet,yr=yr,ap=ap,m=m)
def slope(x,z,d=.75): return np.hypot(land(x+d,z)-land(x-d,z),land(x,z+d)-land(x,z-d))/(2*d)
SUN=np.array([-10,12,7.5]); SUN=SUN/np.linalg.norm(SUN); FLAT=np.array([-SUN[0],-SUN[2]])/SUN[1]
at=lambda x,z,q=0,r=0:[round(float(CM[0]+x),2),round(float(CM[1]+z),2),round(q,3),r]
fr=lambda x,z,q=0.,s=1.,up=0.:[round(float(CM[0]+x),2),round(float(CM[1]+z),2),round(float(q)%TAU,3),round(float(s),3)]+([round(float(up),2)] if up else [])
REST=[at(16.5,-61.5,0)[:3]+['pitstop']] # where one rests and is refreshed: [x, z, turned, what] (rest-core.js knows the kinds)
STAND=dict(stall=at(66,-84,-.7,3),board=at(27,-58.6,0,2),flag=at(4.4,-43.4,0,1.4))
BE=[at(*p) for p in ((64,58,.6),(61,62,-2.6),(-86,38,1.9),(-56,48.6,-2.9),(-114,-14,-1.57),(112,-24,-1.57),(6,92,3.0),(103,-60,1.7))]
def off(s,side,far): i=int(round(s))%LAP; t=TD[i]; q=TR[i]+np.array([-t[1],t[0]])*side*far; return q[0]-CM[0],q[1]-CM[1],math.atan2(t[0],t[1]) # beside the track: side +1 is its right
def park(): # what stands where, for world-circuit.js: [x, z, turned (its front looks along +z when 0), how large, how far off the ground]
    o=dict(gantry=[fr(9,-50.6,-HP_)],pits=[fr(-4,-73.4,0)],stand=[fr(x,-38.6,math.pi) for x in (-21.5,-10,1.5,13)],wheel=[fr(-96,6,1.95)],board=[fr(-34,-39.6,math.pi+.35)],desk=[fr(27,-58.6,math.pi)],rostrum=[fr(4.4,-43.2,math.pi)])
    o['tent']=[fr(70.5,-82.5,-.75),fr(73.5,-77.2,-1.35),fr(60,-88.6,-.15),fr(-101,-6,1.2)]
    F=[];T=[];H=[];C=[]
    for x in np.arange(-32,46,6.5): F.append(fr(x,-66.4,0,1)) if abs(x+4)>10 else None
    for i,x in enumerate(np.linspace(-27.5,19.5,9)): F.append(fr(x,-34.9,math.pi,1.15))
    for a in np.linspace(0,TAU,9)[:-1]: F.append(fr(57+15.6*math.cos(a+.4),-76+15.6*math.sin(a+.4),0,1.1)) if ways(YC[0]+15.6*math.cos(a+.4),YC[1]+15.6*math.sin(a+.4))>2.6 and float(RL.near(YC[0]+15.6*math.cos(a+.4),YC[1]+15.6*math.sin(a+.4))[0])>2.8 and -76+15.6*math.sin(a+.4)<-68 else None
    # tyres in rows on the outside of the tight bends, bales on the gentler ones
    kv=np.unwrap(np.arctan2(TD[:,1],TD[:,0])); cv=gaussian_filter(np.gradient(np.concatenate([kv,kv[:1]+(kv[-1]-kv[0]+0)]))[:LAP],3,mode='wrap'); s=0
    cv=gaussian_filter((np.roll(kv,-1)-np.roll(kv,1)+math.pi)%TAU-math.pi,3,mode='wrap')/2
    while s<LAP:
        k=cv[s]
        if abs(k)>.045:
            x,z,q=off(s,-np.sign(k),HALF+3.1); W=(CM[0]+x,CM[1]+z)
            if rect(W[0],W[1],APRON)>1 and ways(*W)>2.4: (T if (s//17)%2 else H).append(fr(x,z,q+(0 if (s//17)%2 else 0),1)); s+=2; continue
        s+=1
    for s in range(12,LAP,37): # marshals' posts with a flag of their own
        for side in (1,-1):
            x,z,q=off(s+side*7,side,HALF+2.4); W=(CM[0]+x,CM[1]+z)
            if rect(W[0],W[1],APRON)>1 and not(-30<x<22 and -46<z<-32) and all(math.hypot(x+CM[0]-t[0],z+CM[1]-t[1])>1.6 for t in T+H): F.append(fr(x,z,q,.8)); break
    for x in (36,40,44,48): C.append(fr(x,-57.4,0))
    for x in (-30,-26,-22): C.append(fr(x,-57.4,0))
    o.update(flag=F,tyres=T,bale=H,cone=C); return o
HP_=math.pi/2; PARK=park(); SIZE=dict(gantry=(0,0,7.0,.5,5.6,.4,4.4),pits=(0,-.4,8.2,3.0,4.0,.5,0),stand=(0,0,5.3,2.7,4.4,.42,0),board=(0,0,3.2,.3,4.4,.4,1.6),desk=(0,0,.9,.25,2.1,.4,.7),rostrum=(0,0,.8,.8,1.0,.45,0),tent=(0,0,1.5,1.5,2.4,.42,0),tyres=(0,0,.36,.95,.9,.45,0),bale=(0,0,.5,.55,1.1,.45,0),cone=(0,0,.16,.16,.5,.4,0))
PADS=[(p[0],p[1],r,f,float(land(np.array([p[0]]),np.array([p[1]]))[0])) for n,r,f in (('stand',6.2,2.5),('wheel',7,6),('tent',2.2,2.5),('board',3.4,2),('rostrum',1.5,1.2)) for p in PARK[n]]
def lamps():
    o=[]
    for L,w,st in ((ROAD,2.5,24),)+tuple((w,1.9,26) for w in WAYS):
        LL=Line(L)
        for k,i in enumerate(range(10,len(L)-6,st)):
            t=LL.d[i]; q=L[i]+np.array([-t[1],t[0]])*w*(1 if k%2 else -1)
            if float(coast(q[0],q[1]))<-2.2 and math.hypot(q[0]-YC[0],q[1]-YC[1])>YARD+1.5 and float(tnear(q[0],q[1])[0])>HALF+3 and min(float(RL.near(*q)[0]),*[float(v.near(*q)[0]) for v in WL])>1.6 and all(math.hypot(q[0]-b[0],q[1]-b[1])>2 for b in BE): o.append(q)
    for x,z in ((-16,-67.4),(12,-67.4),(38,-67.6),(-27.6,-45.2),(-4,-45.2),(19,-45.2)): o.append(np.array([CM[0]+x,CM[1]+z]))
    return o
LA=lamps()
def grow():
    T=[];K=[];cell={}
    def room(x,z,d): i,j=int(x//5),int(z//5); return all(math.hypot(x-p,z-q)>=max(d,e) for a in (-1,0,1) for b in (-1,0,1) for p,q,e in cell.get((i+a,j+b),()))
    def set_(x,z,d): cell.setdefault((int(x//5),int(z//5)),[]).append((x,z,d))
    keep=[(v[0],v[1],4.6) for v in REST]+[(v[0],v[1],v[3]) for v in STAND.values()]+[(b[0],b[1],2.4) for b in BE]+[(q[0],q[1],1.4) for q in LA]+[(p[0],p[1],r) for n,r in (('stand',7.5),('pits',11),('wheel',11),('board',5),('tent',3.2),('flag',1),('tyres',1.6),('bale',1.6),('rostrum',2)) for p in PARK[n]]
    ok=lambda x,z,m:all(math.hypot(x-a,z-b)>r+m for a,b,r in keep) and all(not ((x-b[0])*math.sin(b[2])+(z-b[1])*math.cos(b[2])>0 and abs((x-b[0])*math.cos(b[2])-(z-b[1])*math.sin(b[2]))<2+.4*((x-b[0])*math.sin(b[2])+(z-b[1])*math.cos(b[2])) and math.hypot(x-b[0],z-b[1])<24) for b in BE)
    N=26000; X=rg.uniform(INNER[0],INNER[2],N); Z=rg.uniform(INNER[1],INNER[3],N); Y,I=land(X,Z,True); sl=slope(X,Z); w=noise(X/21+5,Z/21)+.5*noise(X/8,Z/8+3); u=rg.random((N,4))
    for i in range(N):
        x,z=X[i],Z[i]
        if I['c'][i]>-8 or I['dr'][i]<3.5 or I['dw'][i]<3.2 or I['dt'][i]<HALF+6.5 or I['wet'][i]<4 or I['yr'][i]<YARD+5 or I['ap'][i]<4 or I['m'][i]<11 or sl[i]>1.2 or not ok(x,z,2.6): continue
        by=min(I['dr'][i],I['dw'][i])<8; dens=.55*smooth(.0,.75,w[i])+(.16 if by else .02)+.34*smooth(-34,-12,I['c'][i])*smooth(-.5,.5,w[i])
        if u[i,0]>dens or not room(x,z,4.6): continue
        T.append((x,z,1 if u[i,1]<.10 else 2 if u[i,1]<.17 else 0,.86+.5*u[i,2],u[i,3]*TAU)); set_(x,z,4.6)
        if len(T)>300: break
    for i in range(N):
        x,z=X[i],Z[i]; c=I['c'][i]
        if c>1 or I['dr'][i]<3 or I['dw'][i]<2.8 or I['dt'][i]<HALF+9 or I['wet'][i]<.6 or I['yr'][i]<YARD+3 or I['ap'][i]<3 or not ok(x,z,1.4) or u[i,1]>(.05 if c>-7 else .06 if 0<I['wet'][i]<5 else .03 if I['m'][i]<22 else .003) or not room(x,z,2.8): continue
        K.append((x,z,.4+.9*u[i,2]**2,.6+.5*u[i,3],u[i,0]*40%TAU)); set_(x,z,2.8)
        if len(K)>70: break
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
    for name,(cx,cz,hw,hd,h,k,h0) in SIZE.items():
        for p in PARK[name]: c,n=math.cos(p[2]),math.sin(p[2]); box(p[0]+(cx*c+cz*n)*p[3],p[1]+(-cx*n+cz*c)*p[3],p[2],hw*p[3],hd*p[3],h*p[3]+(p[4] if len(p)>4 else 0),k,h0+(p[4] if len(p)>4 else 0.))
    for p in PARK['flag']: blot(p[0],p[1],.4,.35)
    for p in PARK['wheel']: c,n=math.cos(p[2]),math.sin(p[2]); [box(p[0]+e*3*c,p[1]-e*3*n,p[2],.4,1.6,1.,.4) for e in (1,-1)]; box(p[0],p[1],p[2],8.2,.8,18,.20,2.)
    mix=lambda c,h,k:c*(1-k[...,None])+(hexc(h) if isinstance(h,str) else h)*k[...,None]
    d=px; gx=(land(X+d,Z)-land(X-d,Z))/(2*d); gz=(land(X,Z+d)-land(X,Z-d))/(2*d); st=np.hypot(gx,gz); n1=noise(X/7,Z/7); n2=fbm(X/2.1,Z/2.1,3); n3=fbm(X/27+4,Z/27,3)
    g=np.broadcast_to(hexc('#93bd57'),X.shape+(3,)).copy(); g=mix(g,'#b9cc62',.75*smooth(.0,.7,n3+.2*n1)); g=mix(g,'#77a84b',.75*smooth(.05,.7,-n3+.25*n1)); g=mix(g,'#d3c86a',.45*smooth(.2,.8,n2)*smooth(0,.6,n3)); g=mix(g,'#c9c47a',.5*smooth(4,11,y-RIM)*smooth(-.3,.5,n1))
    fl=(noise(X/.33+9,Z/.33)>.84)*smooth(.2,.5,noise(X/9+3,Z/9)); hue=noise(X/5,Z/5+7); g=mix(g,'#f6f3e4',.8*fl*(hue>.1)); g=mix(g,'#e8574a',.85*fl*(hue<=.1)*(hue>-.4)); g=mix(g,'#f3cf57',.8*fl*(hue<=-.4))
    mow=.5+.5*np.sin(I['dt']*TAU/5.2); near_=smooth(HALF+15,HALF+9,I['dt']); g=mix(g,'#8cc257',.55*near_); g=mix(g,'#a6d06a',.6*near_*smooth(.45,.55,mow)) # mown in stripes along the track
    rk=smooth(1.0,1.5,st+.2*n2)*(y>WATER+1.5); rc=mix(np.broadcast_to(hexc('#cbb48f'),X.shape+(3,)).copy(),'#a88f6a',smooth(-.2,.6,noise(X/3.1,y/.9))); g=g*(1-rk[...,None])+rc*rk[...,None]
    sd=np.maximum(smooth(-9.5,-5.5,I['c']+1.8*n1),smooth(3.2,1.2,I['wet']+.8*n1)); g=mix(g,'#ecdcae',sd); wet=np.maximum(smooth(-1.6,.2,I['c']),smooth(1.0,-.2,I['wet'])); g=mix(g,'#c8b685',.8*wet)
    near_end=ends_(X,Z)
    for q,w,on in ((I['dr'],1.95,(I['er']>4)),(I['dw'],1.3,np.ones_like(X,bool))):
        m=smooth(w+.28,w-.28,q-.55*near_end*(w>1.5)+.34*n2+.2*noise(X/1.3,Z/1.3))*on*np.maximum(smooth(-2.5,-5.5,I['c']+.8*n1),near_end*(w>1.5)); c=mix(np.broadcast_to(hexc('#d6b888'),X.shape+(3,)).copy(),'#bf9c6e',smooth(-.1,.7,n2)); c=mix(c,'#e3cda4',.55*np.exp(-((q-w*.48)/(w*.2))**2)); c=mix(c,'#94784f',.35*smooth(w-.5,w,q)); g=g*(1-m[...,None])+c*m[...,None]
    k=smooth(YARD+.6,YARD-.6,I['yr']+.6*n1+.5*n2); c=mix(np.broadcast_to(hexc('#dcbd8f'),X.shape+(3,)).copy(),'#c4a173',.6*smooth(-.1,.7,n2)); g=g*(1-k[...,None])+c*k[...,None]
    k=smooth(.35,-.25,I['ap']+.12*n2); c=mix(np.broadcast_to(hexc('#8d8f98'),X.shape+(3,)).copy(),'#7c7e88',smooth(-.2,.6,n2)); c=mix(c,'#a3a4aa',.4*smooth(.2,.7,noise(X/2.6,Z/2.6))); g=g*(1-k[...,None])+c*k[...,None]
    k=smooth(HALF+.5,HALF+.1,I['dt']); g=mix(g,'#6b6e7a',k); k=smooth(HALF+2.2,HALF+.4,I['dt']+.5*n2)*(1-k)*smooth(-.2,.4,I['ap']); g=mix(g,'#d9c79a',.55*k)
    L=(-gx*SUN[0]+SUN[1]-gz*SUN[2])/np.sqrt(1+gx*gx+gz*gz); A=map_coordinates(ao,[(Z-BOX[1])/S,(X-BOX[0])/S],order=1,mode='nearest'); dark=np.array([.64,.68,.77]); sun=(np.maximum(0,L+.08)/(SUN[1]+.08))*sh; l=dark*.92+(1.07-dark*.92)*sun[...,None]; return np.clip(g*l*A[...,None],0,1)
if __name__=='__main__':
    X,Z=np.meshgrid(BOX[0]+np.arange(NX)*S,BOX[1]+np.arange(NZ)*S); Y,I=land(X,Z,True); CUT[0]=0; LEVEL.clear(); T,K=grow(); CUT[0]=1; LEVEL.clear(); T=[(216.5,222.)+tuple(t[2:]) if math.hypot(t[0]-225.66,t[1]-225.61)<.1 else t for t in T] # one stood on the way to the bridge to the beach road
    print('grid',NX,NZ,'heights',Y.min().round(1),Y.max().round(1),'road',len(ROAD),'m',len(T),'trees',len(K),'boulders',len(BE),'benches',len(LA),'lamps')
    st=slope(X,Z); kd=np.full(X.shape,2,np.uint8); kd[st>1.5]=1; kd[(I['c']>-7.5)|(I['wet']<2.2)]=3; kd[((I['dr']<2)&(I['er']>4))|(I['dw']<1.4)|(I['yr']<YARD)|(I['ap']<0)|(I['dt']<HALF+.3)]=0; kd[(I['wet']<0)|(I['c']>0)]=6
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
    print('bridges',BR)
    head=dict(v=1,name='circuit',mid=[float(v) for v in CM],box=BOX,s=S,nx=NX,nz=NZ,lo=round(lo,4),unit=.02,water=WATER,pond=list(POND),bridges=BR,benches=[b[:3] for b in BE],lamps=r2(LA),road=r2(ROAD[::6]),ways=[r2(np.vstack([w[::5],w[-1:]])) for w in WAYS],track=dict(line=r2(TR),half=HALF),stand=dict(STAND,rest=REST),park=PARK,yard=[YC[0],YC[1],YARD],apron=APRON,isles=[])
    for b in BE:      # a bench stands dry, its feet and the ground before it (a new shore had put one into the sea, 2 Jan 2027)
        f=(b[0]+.9*math.sin(b[2]),b[1]+.9*math.cos(b[2])); h=min(Y[int(round((z-BOX[1])/S)),int(round((x-BOX[0])/S))] for x,z in (b[:2],f)); assert h>WATER+.3,('a bench in the water',b,h)
    print('file',write(OUT+'/circuit.land',head,[('h',hb),('k',np.array(run,np.uint8)),('trees',B2(tr)),('rocks',B2(bl))])); W=1184 if len(sys.argv)>2 else 2376; HH=round(W*(BOX[3]-BOX[1])/(BOX[2]-BOX[0])); P=paint(W,HH,T,K,Y); im=Image.fromarray((srgb(P)*255+.5).astype(np.uint8))
    im.save(OUT+'/circuit-look.png')
    for w,n in ((1188,"circuit"),(594,"circuit-s")): im.resize((w,round(w*HH/W)),Image.LANCZOS).save(OUT+'/'+n+'.webp',quality=80,method=6)
    print({f:os.path.getsize(OUT+'/'+f) for f in ('circuit.webp','circuit-s.webp','circuit.land.gz')})
