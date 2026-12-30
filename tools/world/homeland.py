"""homeland.py OUT [small] : the land round the village (13pages, friends-together/square/WORLD.md): the meadow beyond the village, the lake in the west, the
Mountain with Stamp's hall on its top, the shore of the sea. All in the village's own flat metres (x east, z south). The owner, 28 and 29 Dec 2026: "that mountain should
really feel like a mountain", "a beautiful view. Where you can sit down", "Mountain first", "Navigation must feel as freeing and even less restrictive than super mario 64 and sky".
Writes OUT/homeland.land.gz (heights, kinds, what stands there) and OUT/homeland.webp, homeland-s.webp (the picture on the ground, light and shade in it)."""
import sys; from kit import *
import json, os
from PIL import Image
OUT=sys.argv[1]; SMALL=len(sys.argv)>2; RIM=-4.6; WATER=-6.3; rg=np.random.default_rng(13)
C=np.array([-117.,-250.]); H=164.; F=150.; RT=19.; AV=math.atan2(250,117); LK=np.array([-238.,-92.]); AL=math.atan2(*(LK-C)[::-1])
BOX=(-336.,-456.,186.,186.); S=1.5; NX=int((BOX[2]-BOX[0])/S)+1; NZ=int((BOX[3]-BOX[1])/S)+1
pol=lambda a,r:(C[0]+r*np.cos(a),C[1]+r*np.sin(a))
# ---------- the Mountain's own shape ----------
def bare(r,a): # how high above the meadow, before the road and the river are cut into it
    w=smooth(0,.22,(r-RT)/(F-RT))*smooth(1.05,.7,(r-RT)/(F-RT)); rr=r*(1+w*(.060*np.sin(a*5+.7+r*.012)+.034*np.sin(a*11+2.)+.018*np.sin(a*19+r*.05)))
    u=np.clip((rr-RT)/(F-RT),0,1); return H*(1-u)**1.36
def ledges(h,x,z,a): # here and there the slope goes up in steps one can jump: a shelf, a small cliff, a shelf
    per=4.6; q=(h+1.6*noise(x/13,z/13))/per; f=np.floor(q); t=q-f; s=per*(f+.80*smooth(.52,.96,t)+.20*t)-1.6*noise(x/13,z/13); return s
A0=1.80; TURNS=2; AX=A0-AV+TAU*TURNS; GR=.175 # the road: from the foot, between lake and village, eastwards round, twice, to the hall's front
def road():
    n=2600; da=AX/n
    def run(g,keep=False):
        h=.6; r=F+3.; L=[]
        for i in range(n+1):
            a=A0-da*i
            lo,hi=RT-.5,F+8.
            for _ in range(26):
                m=(lo+hi)/2
                if bare(np.float64(m),np.float64(a))>h: lo=m
                else: hi=m
            r1=(lo+hi)/2; r=r1 if i==0 else r1; 
            if keep: x,z=pol(a,r); L.append((float(x),float(z),h))
            if i: h=min(H,h+g*math.hypot(r*da,r-rp)*min(1,(1.0 if h<H-1 else .5)))
            rp=r
        return (h,np.array(L))
    lo,hi=.05,.6
    for _ in range(18):
        g=(lo+hi)/2; h=run(g)[0]
        if h>=H-.05: hi=g
        else: lo=g
    L=run(hi,True)[1]; L=even(L,1.0); k=9; P=np.pad(L,((k,k),(0,0)),'edge'); L=np.stack([np.convolve(P[:,i],np.ones(2*k+1)/(2*k+1),'valid') for i in range(3)],1); print('road',len(L),'m, rises',round(hi*100,1),'%'); return even(L,1.0)
RD=road(); RD[:,2]+=RIM
VG,_vc,_vh=village_ground(); _ve=[] # the village's own ground as it is drawn: the land lies on it to the hair, and takes over where it ends
for _i in range(360):
    _t=_i/360*TAU; _h=[VG[int(round((math.sin(_t)*r+_vh)/_vc)),int(round((math.cos(_t)*r+_vh)/_vc))] for r in np.arange(110.5,116,.5)]; _h=[h for h in _h if h>-90]; _ve.append(_h[-1] if _h else np.nan)
_ve=np.array(_ve); _ok=np.isfinite(_ve); _ve=np.interp(np.arange(360),np.arange(360)[_ok],_ve[_ok],period=360); _ve=np.convolve(np.r_[_ve[-2:],_ve,_ve[:2]],[.1,.2,.4,.2,.1],'valid')
def village(x,z): # its height, -99 where it has none
    i,j=np.clip((x+_vh)/_vc,0,len(VG)-1.001),np.clip((z+_vh)/_vc,0,len(VG)-1.001); i0,j0=i.astype(int),j.astype(int); u,v=i-i0,j-j0; q=np.stack([VG[j0,i0],VG[j0,i0+1],VG[j0+1,i0],VG[j0+1,i0+1]]); w=np.stack([(1-u)*(1-v),u*(1-v),(1-u)*v,u*v])*(q>-90); t=w.sum(0); return np.where((t>.4)&(np.abs(x)<_vh)&(np.abs(z)<_vh),(q*w).sum(0)/np.maximum(t,1e-6),-99.)
def meadow(x,z): # the village's own ground, then from its edge over into softer hills
    r=np.hypot(x,z); t=(np.arctan2(z,x)/TAU*360)%360; e=np.interp(t,np.arange(361),np.r_[_ve,_ve[0]]); out=RIM+.35+.5*noise(x/9,z/9)*.4+1.7*noise(x/37+2,z/37)+2.2*noise(x/83,z/83+4); k=smooth(113.5,142,r); o=e*(1-k)+out*k; h=village(x,z); return np.where((r<114.5)&(h>-90),h,o)
# the way from the village's west gate past the lake to where the climb begins, and a smaller one from the bridge over the river
WAY=curve([(-100,-10.6),(-112,-14),(-126,-22),(-144,-38),(-166,-55),(-183,-72),(-186,-92),(-172,-104),(RD[0][0],RD[0][1])]); SOUTH=curve([(4,104),(4,112),(1,124),(-5,137),(-6,147)]); EAST=curve([(102,-10.4),(112,-8),(126,-5),(139,-4),(149,-6)]); PATH=curve([(9.8,-76),(6,-88),(-6,-99),(-22,-106),(-44,-104),(-70,-100),(-100,-98),(-128,-99),(RD[6][0],RD[6][1])])
# the river from the spring at the top down to the lake: pools and falls
def river():
    n=170; L=[]
    for i in range(n+1):
        t=i/n; r=RT-3+(F+4-RT)*t; a=AV+.62+(AL-AV-.62)*smooth(.0,.9,t)+.085*math.sin(r*.105)*smooth(0,.15,t)*(1-.6*t); L.append(pol(a,r))
    e=pol(AL,F+4.); d=LK-np.array(e); q=LK-d/np.hypot(*d)*33; L+= [tuple(np.array(e)*(1-k)+q*k+np.array([4*math.sin(k*3.1),0])) for k in (.35,.7,1.)]; return even(np.array(L),1.0)
RV=river(); rh=np.array([float(bare(np.hypot(x-C[0],z-C[1]),math.atan2(z-C[1],x-C[0])))+RIM for x,z in RV]); rh=np.minimum.accumulate(rh)
lv=rh.copy(); i=0; FALLS=[] # a stair of pools: each fall drops into a basin cut back into the slope, never a wall of water above the ground beside it
while i<len(rh)-1:
    j=i; drop=5+3.2*rg.random()
    while j<len(rh)-1 and rh[i]-rh[j]<drop: j+=1
    if rh[i]-rh[j]>3.5 and j-i<16: lv[i]=rh[i]; lv[i+1:j+1]=rh[j]+.05*np.arange(j-i-1,-1,-1); FALLS.append((i,j)); i=j
    else: i+=1
lv=np.minimum.accumulate(np.minimum(lv,rh))-.45
end=len(lv)-16; lv[end:]=np.minimum(lv[end:],np.linspace(lv[end],WATER+.02,len(lv)-end)); lv=np.minimum(lv,rh-.3); lv[-14:]=np.minimum(lv[-14:],np.linspace(lv[-14],WATER+.02,14)); hw=1.25+1.1*np.linspace(0,1,len(lv))**1.2; hw[:12]=np.linspace(.8,1.25,12); RVL=Line(np.stack([RV[:,0],RV[:,1],lv,hw],1)); print('river',len(lv),'m,',len(FALLS),'falls')
RDL,WYL,PTL=Line(RD),Line(WAY),Line(PATH); STL,ETL=Line(SOUTH),Line(EAST)
# bridges: where road or path cross the river
def cross(A,name):
    d,sd,e=RVL.near(A.L[:,0],A.L[:,1]); o=[]; i=0
    while i<len(d):
        if d[i]<3.2:
            j=i
            while j<len(d) and d[j]<3.2: j+=1
            m=i+int(np.argmin(d[i:j])); o.append((m,name)); i=j
        else: i+=1
    return o
BR=[]
for m,_ in cross(RDL,'road'):
    a=RDL; p=a.L[m]; t=a.d[m]; BR.append(dict(x=p[0],z=p[1],q=math.atan2(t[0],t[1]),y=p[2],half=4.6,wide=2.5))
print('bridges',[(round(b['x']),round(b['z']),round(b['y'])) for b in BR])
# the shore
def lake(x,z): dx,dz=x-LK[0],z-LK[1]; t=np.arctan2(dz,dx); return np.hypot(dx,dz)-(40+3.6*np.sin(3*t+.4)+2.2*np.sin(5*t+1.))
def coast(x,z): # below 0: land
    a=np.arctan2(z,x); v=np.hypot(x,z)-(150+7*np.sin(3*a+1)+4*np.sin(7*a)+2.2*np.sin(13*a+2)); b=np.arctan2(z-C[1],x-C[0]); m=np.hypot(x-C[0],z-C[1])-(177+6*np.sin(4*b)+3.5*np.sin(9*b+1)); l=np.hypot(x-LK[0],z-LK[1])-(72+4*np.sin(4*b*2)); n=np.hypot(x+172,z+52)-44; return smin(smin(smin(v,m,26),l,22),n,20)+1.6*noise(x/11,z/11)+7*noise(x/43+1,z/43+6)*smooth(118,150,np.hypot(x,z))
# where one sails out (the owner, 30 Dec 2026: "Add more boats near the village square? As if going out exploring!"): the village's river runs on in the east to the sea, and the lake has a way out in the south.
# Until then both were closed all round, and no boat ever came to the open water. vriver: the same line as river() in tools/blender/places/square.py
def vriver(x): return -63+7*np.sin(x/38+.4)+3*np.sin(x/15)
OUTL=Line(curve([(-238,-64),(-236,-46),(-239,-31),(-242,-10)]))
def mouths(x,z): # how much of the bed there is, and how far from the water's edge (below 0: in it)
    w=11.5+5*smooth(100,128,x); d=np.abs(z-vriver(x)); k=np.exp(-(d/w)**4)*smooth(56,68,x); do,_,_=OUTL.near(x,z); return np.maximum(k,np.exp(-(do/8.)**4)),np.minimum(np.where(x>64,d-.944*w,99),do-7.5)
def land(x,z,full=False):
    """how high the ground is; full: also everything one needs to colour it"""
    x,z=np.asarray(x,float),np.asarray(z,float); rv=np.hypot(x,z); r=np.hypot(x-C[0],z-C[1]); a=np.arctan2(z-C[1],x-C[0]); m=meadow(x,z); b=bare(r,a); on=smooth(0,3,b)
    dr,sr,er=RDL.near(x,z); dw,_,ew=WYL.near(x,z); dw=np.minimum(dw,np.minimum(STL.near(x,z)[0],ETL.near(x,z)[0])); dp,_,ep=PTL.near(x,z); dv,sv,ev=RVL.near(x,z); top=smooth(RT+3,RT-1.5,r)
    rough=(2.1*fbm(x/19,z/19,3)+.55*noise(x/4.3,z/4.3))*smooth(2,14,b)*(1-top); step=smooth(-.05,.35,noise(a*2.3+3,r/42+1))*smooth(8,18,b)*smooth(H-3,H-12,b)*smooth(3.5,8,dr); h1=b+rough; h1=h1*(1-step)+ledges(h1,x,z,a)*step
    base=m*(1-smooth(0,16,b))+(RIM+.35)*smooth(0,16,b)+h1; base=base*(1-top)+(RIM+H+.05*noise(x/5,z/5))*top
    # the road, cut into the slope
    rh=RDL.at(er,2); w=2.7; gap=np.abs(base-rh); k=1-smooth(w,w+2.2+.45*np.minimum(gap,9),dr); k=k*(er>0.5); base=base*(1-k)+rh*k
    for d,e,P,w in ((dw,ew,WYL,2.3),(dp,ep,PTL,1.35)): # paths lie a hand lower than the grass
        q=(1-smooth(w*.7,w+1.2,d))*smooth(103,111,rv)*(1-smooth(4,14,b)); base=base-.16*q*smooth(114,122,rv)
    # the river's bed
    wl=RVL.at(ev,2); hw_=RVL.at(ev,3); c=(1-smooth(hw_*.55,hw_+.9+.35*np.clip(base-wl,0,6),dv)); base=np.where(dv<30,base*(1-c)+np.minimum(base,wl-.62)*c,base)
    pool=smooth(hw_+4.,hw_+.7,dv)*(dv<30)*(base<wl+.28)*(dv>hw_); base=base+pool*np.maximum(0,wl+.30-base)*(rv>112) # its banks hold it
    l=lake(x,z); lk=1-smooth(-1.,13,l); bed=WATER+.05*np.clip(l,0,4)*1.6-4.6*smooth(0,-19,l)-.25*smooth(1,-1,l); base=np.where(l<14,base*(1-lk)+np.minimum(base,np.where(l>0,WATER+.17*l,bed))*lk,base)
    c_=coast(x,z); sea=WATER-.12*np.clip(c_,0,3)-6.5*smooth(2,34,c_); rise=smooth(-15,-1,c_); shore=WATER+.115*np.clip(-c_,0,40); cl=smooth(-.05,.35,noise(a*4,3.3))*smooth(1.2,3,b)
    base=np.where(c_<0,base*(1-rise)+np.minimum(base,shore)*rise,np.minimum(base,sea))
    mk,md=mouths(x,z); base=np.minimum(base,base*(1-mk)-8.6*mk); dry=(c_<-.5)&(l>.5)&(dv>hw_+1.2)&(md>1.4); base=np.where(dry,np.maximum(base,WATER+np.minimum(.10*np.minimum(-c_,l),.9)),base); base=strait(x,z,base) # no puddles
    if not full: return base
    return base,dict(r=r,a=a,b=b,dr=dr,er=er,dw=dw,dp=dp,dv=dv,ev=ev,wl=wl,hw=hw_,l=l,c=c_,top=top,rv=rv,step=step,m=md)

# ---------- what stands there ----------
def slope(x,z,d=.75): return np.hypot(land(x+d,z)-land(x-d,z),land(x,z+d)-land(x,z-d))/(2*d)
SUN=np.array([-10,12,7.5]); SUN=SUN/np.linalg.norm(SUN); FLAT=np.array([-SUN[0],-SUN[2]])/SUN[1] # how far a shadow falls for each metre of height
front=np.array([math.cos(AV),math.sin(AV)])
def benches(): # places to sit and look, on the outer side of the road, always where the view is open: about every 75 metres, and at the lake
    o=[]
    for i in range(62,len(RD)-40,76):
        p=RD[i]; v=p[:2]-C; v=v/np.hypot(*v); q=p[:2]+v*2.15; 
        if RVL.near(q[0],q[1])[0]<5: continue
        o.append([q[0],q[1],math.atan2(v[0],v[1]),0])
    for a in (.35,-.6,2.6): 
        t=np.array([math.cos(a),math.sin(a)]); r=40.
        while lake(*(LK+t*r))<3.6: r+=.2
        q=LK+t*r; o.append([q[0],q[1],math.atan2(-t[0],-t[1]),1])
    for w in (-1.05,.57,.03): # on the top, at the rim: towards the lake, the village and Harvest. Farther round the long slide stands before one (tests/stands.mjs)
        r=18.0 if w==.57 else 15.4; o.append([C[0]+math.sin(w)*r,C[1]+math.cos(w)*r,w,2])
    return o
BE=benches()
def lamps():
    o=[]
    for i in range(6,len(RD)-6,27): p=RD[i]; v=p[:2]-C; v=v/np.hypot(*v); q=p[:2]+v*2.35; o.append(q)
    for L,w in ((WAY,2.5),):
        LL=Line(L)
        for k,i in enumerate(range(18,len(L)-8,24)): t=LL.d[i]; o.append(L[i,:2]+np.array([-t[1],t[0]])*w*(1 if k%2 else -1))
    return [q for q in o if min(math.hypot(q[0]-b[0],q[1]-b[1]) for b in BE)>1.6 and RVL.near(*q)[0]>3.6]
LA=lamps()
def grow(): # trees and boulders: never on a road, in the river, on the lake's shore or where one sits and looks
    T=[]; K=[]; cell={}; 
    def room(x,z,d):
        i,j=int(x//5),int(z//5)
        return all(math.hypot(x-p,z-q)>=max(d,e) for a in (-1,0,1) for b in (-1,0,1) for p,q,e in cell.get((i+a,j+b),()))
    N=60000; X=rg.uniform(BOX[0],BOX[2],N); Z=rg.uniform(BOX[1],BOX[3],N); Y,I=land(X,Z,True); sl=slope(X,Z); w=noise(X/24+5,Z/24)+.5*noise(X/9,Z/9+3); u=rg.random((N,4)); inb=np.array([[b[0],b[1],math.sin(b[2]),math.cos(b[2])] for b in BE])
    for i in range(N):
        x,z=X[i],Z[i]; b=I['b'][i]
        if I['c'][i]>-13 or I['rv'][i]<116 or I['dr'][i]<4.0 or I['dw'][i]<4 or I['dp'][i]<3.2 or I['dv'][i]<I['hw'][i]+1.9 or I['l'][i]<6 or I['m'][i]<5 or I['r'][i]<RT+4 or sl[i]>1.75: continue
        v=np.stack([x-inb[:,0],z-inb[:,1]],1); al=v[:,0]*inb[:,2]+v[:,1]*inb[:,3]; ac=np.abs(v[:,0]*inb[:,3]-v[:,1]*inb[:,2])
        if ((al>-1.5)&(al<26)&(ac<2.2+al*.42)).any() or (np.hypot(*v.T)<2.4).any(): continue
        m=b>4; dens=(.62 if m else .16)*smooth(-.55,.55,w[i])*(1-.45*smooth(.5*H,H,b)); d=3.7 if m else 5.2
        if u[i,0]>dens or not room(x,z,d): continue
        if len(T)>=(1500): break
        kind=1 if (w[i]>.35 and u[i,1]<.75) or u[i,1]<.12 else 2 if u[i,1]>.80 else 0; s=(.78+.55*u[i,2])*(1.12 if m else 1); T.append((x,z,kind,s,u[i,3]*TAU,b)); cell.setdefault((int(x//5),int(z//5)),[]).append((x,z,d))
    # boulders: beside the river, at the foot of small cliffs, on the shore
    X=rg.uniform(BOX[0],BOX[2],N); Z=rg.uniform(BOX[1],BOX[3],N); Y,I=land(X,Z,True); sl=slope(X,Z); u=rg.random((N,4))
    for i in range(N):
        x,z=X[i],Z[i]; dv=I['dv'][i]-I['hw'][i]; c=I['c'][i]; l=I['l'][i]; near=.30 if .5<dv<3.2 else .05 if -9<c<1 else .07 if 0<l<6 else .012 if I['b'][i]>8 else .002
        if c>2 or l<-1 or I['m'][i]<1.5 or dv<.4 or I['rv'][i]<118 or I['dr'][i]<3.9 or I['dw'][i]<3.6 or I['dp'][i]<2.6 or I['r'][i]<RT+3 or sl[i]>1.6 or u[i,0]>near or not room(x,z,3.0): continue
        if (np.hypot(x-inb[:,0],z-inb[:,1])<2.6).any(): continue
        R=.45+1.15*u[i,1]**2; K.append((x,z,R,.62+.5*u[i,2],u[i,3]*TAU)); cell.setdefault((int(x//5),int(z//5)),[]).append((x,z,3.0))
        if len(K)>=230: break
    return T,K
# ---------- the picture on the ground ----------
def sunlit(Y): # what the Mountain itself keeps the sun from
    dx,dz=SUN[0]/S,SUN[2]/S; k=np.ones_like(Y); J,I=np.mgrid[0:NZ,0:NX].astype(float)
    for t in np.concatenate([np.arange(2.5,40,2.5),np.arange(40,190,6)]):
        h=map_coordinates(Y,[J+dz*t,I+dx*t],order=1,mode='nearest'); k=np.minimum(k,1-smooth(-.02*t-.2,.03*t+.35,h-(Y+SUN[1]*t+.25)))
    return gaussian_filter(k,.8)
def paint(W,HH,T,K,Y,lit):
    ed,_=village_edge(); out=np.zeros((HH,W,3),np.float32); px=(BOX[2]-BOX[0])/W; sx=BOX[0]+(np.arange(W)+.5)*px; ao=np.clip(1-.055*(gaussian_filter(Y,5)-Y),.72,1.06)*np.clip(1-.05*(gaussian_filter(Y,1.6)-Y),.8,1.05)
    sh=np.ones((HH,W),np.float32) # under trees and boulders, and where they throw their shadow
    def blot(x,z,rx,k,ex=0.,ez=0.):
        n=3 if ex or ez else 1
        for s in range(n):
            f=s/max(1,n-1); cx,cz=(x+ex*f-BOX[0])/px,(z+ez*f-BOX[1])/px; R=rx*(1-.15*f)/px; i0,i1,j0,j1=[int(v) for v in (max(0,cx-R-1),min(W,cx+R+2),max(0,cz-R-1),min(HH,cz+R+2))]
            if i1<=i0 or j1<=j0: continue
            q=np.hypot(np.arange(i0,i1)[None]+.5-cx,np.arange(j0,j1)[:,None]+.5-cz)/max(R,.5); sh[j0:j1,i0:i1]=np.minimum(sh[j0:j1,i0:i1],1-k*(1-smooth(.45,1.,q)))
    for x,z,kind,s,q,b in T:
        h=(3.6 if kind!=1 else 3.0)*s; g=land(np.array([x+FLAT[0]*h]),np.array([z+FLAT[1]*h]))[0]-land(np.array([x]),np.array([z]))[0]; k=max(.25,min(1.7,h/max(.6,h+g))); blot(x+FLAT[0]*h*k*.45,z+FLAT[1]*h*k*.45,(1.9 if kind!=1 else 1.5)*s,.42,FLAT[0]*h*k*.6,FLAT[1]*h*k*.6); blot(x,z,.9*s,.40)
    for x,z,R,h,q in K: blot(x+FLAT[0]*R*.4,z+FLAT[1]*R*.4,R*1.25,.5)
    for x,z in LA: blot(x,z,.5,.4)
    for x,z,q,w in BE: blot(x,z,1.1,.4)
    for j0 in range(0,HH,128):
        sz=BOX[1]+(np.arange(j0,min(HH,j0+128))+.5)*(BOX[3]-BOX[1])/HH; X,Z=np.meshgrid(sx,sz); y,I=land(X,Z,True); d=px; gx=(land(X+d,Z)-land(X-d,Z))/(2*d); gz=(land(X,Z+d)-land(X,Z-d))/(2*d); st=np.hypot(gx,gz); b=I['b']; n1=noise(X/7,Z/7); n2=fbm(X/2.1,Z/2.1,3); n3=fbm(X/27+4,Z/27,3)
        mix=lambda c,h,k:c*(1-k[...,None])+(hexc(h) if isinstance(h,str) else h)*k[...,None]
        a=(np.arctan2(Z,X)/TAU*len(ed))%len(ed); i=a.astype(int); f=(a-i)[...,None]; e=ed[i%len(ed),:3]*(1-f)+ed[(i+1)%len(ed),:3]*f
        g=np.broadcast_to(hexc('#8cbc5c'),X.shape+(3,)).copy(); g=mix(g,'#a6cc68',.75*smooth(.0,.75,n3+.2*n1)); g=mix(g,'#6fa64c',.8*smooth(.05,.7,-n3+.25*n1)); g=mix(g,'#5b9348',.55*smooth(4,60,b)); g=mix(g,'#7fb457',.5*smooth(.1,.7,n1)*smooth(4,20,b)); g=mix(g,'#c3cf6a',.35*smooth(.35,.8,n2)*smooth(.1,.6,n3))
        g=e*(1-smooth(112,146,I['rv']))[...,None]+g*smooth(112,146,I['rv'])[...,None]
        # flowers in patches, small dots of colour
        fl=(noise(X/.33+9,Z/.33)>.86)*smooth(.25,.55,noise(X/9+3,Z/9))*(I['rv']>116)*(st<.9); hue=noise(X/5,Z/5+7); g=mix(g,'#f6f3e4',.8*fl*(hue>.15)); g=mix(g,'#f3cf57',.8*fl*(hue<=.15)*(hue>-.35)); g=mix(g,'#e79ab5',.8*fl*(hue<=-.35))
        sn=smooth(.40,.74,b/H+.13*n3+.07*n1); g=mix(g,'#fbfefc',sn); g=mix(g,'#dcefe9',.5*sn*smooth(.0,.7,-n1+.3*n2))
        rk=smooth(1.35,1.95,st+.22*n2)*smooth(2,7,b); rc=mix(np.broadcast_to(hexc('#c9bda6'),X.shape+(3,)).copy(),'#a59c8f',smooth(-.2,.6,noise(X/3.1,y/1.1))); rc=mix(rc,'#eef1ee',.8*sn); rc=mix(rc,'#8f9a72',.4*smooth(.1,.7,n1)*(1-sn)); g=g*(1-rk[...,None])+rc*rk[...,None]
        rk2=smooth(.8,1.3,st)*(1-rk)*smooth(2,7,b); g=mix(g,'#b7ad8f',.22*rk2*smooth(-.2,.5,n2))
        # sand at the lake and the sea, and what one sees through the water
        sd=np.maximum(np.maximum(smooth(-10.5,-6.5,I['c']+1.8*n1),smooth(4.6,2.2,I['l']+.9*n1)),smooth(4.2,1.8,I['m']+.9*n1)); g=mix(g,'#ecdcae',sd); wet=np.maximum(np.maximum(smooth(-1.6,.2,I['c']),smooth(1.0,-.2,I['l'])),smooth(1.0,-.2,I['m'])); g=mix(g,'#c8b685',.8*wet)
        dv=I['dv']-I['hw']; g=mix(g,'#b9b39c',.8*smooth(1.1,.25,dv+.4*n2)*(I['dv']<20)); g=mix(g,'#7fa39b',.7*smooth(.1,-.5,dv)*(I['dv']<20))
        # the ways: trodden earth, two lighter tracks, a crumbled edge
        for q,w,on in ((I['dr'],2.35,I['er']>.5),(I['dw'],1.95,I['rv']>100),(I['dp'],1.0,I['rv']>100)):
            m=smooth(w+.28,w-.28,q+.34*n2+.2*noise(X/1.3,Z/1.3))*on*(I['r']>14); c=mix(np.broadcast_to(hexc('#cdb58c'),X.shape+(3,)).copy(),'#b99c72',smooth(-.1,.7,n2)); c=mix(c,'#dcc8a1',.55*np.exp(-((q-w*.48)/(w*.2))**2)); c=mix(c,'#d6c6a2',(1-smooth(114,138,I['rv']))); c=mix(c,'#e9ebe4',.62*sn); c=mix(c,'#94784f',.35*smooth(w-.5,w,q)*(1-sn)); g=g*(1-m[...,None])+c*m[...,None]
        # the top: white grass, and paving round the hall
        tp=smooth(RT+1,RT-1,I['r']); 
        L=(-gx*SUN[0]+SUN[1]-gz*SUN[2])/np.sqrt(1+gx*gx+gz*gz); q=[(Z-BOX[1])/S,(X-BOX[0])/S]; li=map_coordinates(lit,q,order=1,mode='nearest'); A=map_coordinates(ao,q,order=1,mode='nearest'); t=sh[j0:j0+len(sz)]
        dark=np.array([.60,.68,.80]); sw=sn[...,None]*.85; dark=dark*(1-sw)+np.array([.84,.905,.965])*sw; li=li*(1-sn)+(.25+.75*li)*sn; A=A*(1-.6*sn)+.6*sn; sun=(np.maximum(0,L+.08)/(SUN[1]+.08))*li*t; near=(1-smooth(112,126,I['rv']))*(b<1); sun=sun*(1-near)+near*t*1.; l=dark*.92+(1.05-dark*.92)*sun[...,None]; out[j0:j0+len(sz)]=np.clip(g*l*A[...,None],0,1)
    return out
if __name__=='__main__':
    xs=BOX[0]+np.arange(NX)*S; zs=BOX[1]+np.arange(NZ)*S; X,Z=np.meshgrid(xs,zs); Y,I=land(X,Z,True); T,K=grow(); print('grid',NX,NZ,'heights',Y.min().round(1),Y.max().round(1),len(T),'trees',len(K),'boulders',len(BE),'benches',len(LA),'lamps')
    # what one stands on: 0 road 1 stone 2 grass 3 sand 4 wood 5 snow 6 water
    st=slope(X,Z); kd=np.full(X.shape,2,np.uint8); kd[I['b']/H>.62]=5; kd[(st>1.6)&(I['b']>4)]=1; kd[(I['c']>-8.5)|(I['l']<3.4)|(I['m']<3.)]=3; kd[(I['dr']<2.4)|((I['dw']<2)&(I['rv']>100))|((I['dp']<1.1)&(I['rv']>100))]=0; kd[(I['dv']<I['hw'])]=6; kd[(I['l']<0)|(I['c']>0)|((I['m']<0)&(Y<WATER))]=6
    lo=float(Y.min())-.01; q=np.round((Y-lo)/.02).astype(np.int64); dd=np.diff(np.diff(q,axis=1,prepend=0),axis=0,prepend=0)&65535; hb=np.concatenate([(dd&255).astype(np.uint8).ravel(),(dd>>8).astype(np.uint8).ravel()])
    f=kd.ravel(); cut=np.concatenate([[0],np.nonzero(np.diff(f))[0]+1,[len(f)]]); run=[]
    for a,b in zip(cut[:-1],cut[1:]):
        while b>a: m=min(255,b-a); run+=[int(f[a]),int(m)]; a+=m
    lit=sunlit(Y); up=lambda x,z:float(map_coordinates(lit,[[(z-BOX[1])/S],[(x-BOX[0])/S]],order=1,mode='nearest')[0])
    tr=np.array([[round((x-BOX[0])*64),round((z-BOX[1])*64),kind,round(s*100),round(q/TAU*255)%256,round(255*up(x,z)),round(255*min(1,max(0,b/H)))] for x,z,kind,s,q,b in T]); bl=np.array([[round((x-BOX[0])*64),round((z-BOX[1])*64),round(R*100),round(h*100),round(q/TAU*255)%256,round(255*up(x,z)),round(255*min(1,max(0,float(bare(np.hypot(x-C[0],z-C[1]),math.atan2(z-C[1],x-C[0])))/H)))] for x,z,R,h,q in K])
    r2=lambda L:[[round(float(v),2) for v in p] for p in L]
    head=dict(v=1,box=BOX,s=S,nx=NX,nz=NZ,lo=round(lo,4),unit=.02,water=WATER,mountain=dict(x=float(C[0]),z=float(C[1]),top=RIM+H,flat=RT-1.5,q=round(math.atan2(front[0],front[1]),4),foot=F),lake=dict(x=float(LK[0]),z=float(LK[1]),r=46),river=r2(np.stack([RV[:,0],RV[:,1],lv,hw],1)),bridges=[{k:round(float(v),3) for k,v in b.items()} for b in BR],benches=r2(BE),lamps=r2(LA),road=r2(RD[::6]),way=r2(WAY[::6]),path=r2(PATH[::6]),ways=[r2(np.vstack([w[::6],w[-1:]])) for w in (SOUTH,EAST)])
    hl=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'hall.json'))) # Stamp's hall as heights (from its own model, hall.mjs)
    head['hall']={k:hl[k] for k in ('c','x0','z0','nx','nz','life')}
    n=write(OUT+'/homeland.land',head,[('hall',np.array(hl['H'],np.uint8)),('h',hb),('k',np.array(run,np.uint8)),('trees',np.concatenate([tr[:,:2].astype('<u2').tobytes(),]) if False else np.frombuffer(tr[:,:2].astype('<u2').T.tobytes()+tr[:,2:].astype(np.uint8).T.tobytes(),np.uint8)),('rocks',np.frombuffer(bl[:,:2].astype('<u2').T.tobytes()+bl[:,2:].astype(np.uint8).T.tobytes(),np.uint8))]); print('file',n)
    W=1024 if SMALL else 2048; HH=round(W*(BOX[3]-BOX[1])/(BOX[2]-BOX[0])); P=paint(W,HH,T,K,Y,lit); im=Image.fromarray((srgb(P)*255+.5).astype(np.uint8))
    if not SMALL: im.resize((1664,round(1664*HH/W)),Image.LANCZOS).save(OUT+'/homeland.webp',quality=80,method=6) # as large as a computer's share of the chip allows (tests/light.json)
    im.resize((832,round(832*HH/W)),Image.LANCZOS).save(OUT+'/homeland-s.webp',quality=78,method=6); print({f:os.path.getsize(OUT+'/'+f) for f in ('homeland.webp','homeland-s.webp','homeland.land.gz') if os.path.exists(OUT+'/'+f)})
