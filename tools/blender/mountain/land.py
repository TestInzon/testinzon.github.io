"""land.py: the ground of the Mountain and of the whole country round it, worked out as heights.
x to the right, z towards the lens, y up; one unit is about a metre and a half beside the characters.
Two maps: NEAR (512 units wide, half a unit a point) and FAR (4096 wide, four units a point). Rain runs over both and
carves them, so that valleys, ravines and spurs lie the way they do in nature."""
import numpy as np, os, sys
from scipy.ndimage import gaussian_filter, map_coordinates, zoom
from scipy.spatial import cKDTree
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out')
N=1024; NEAR=336.; ZC=130.; FAR=2048.; WATER=-7.
H0,R,TOP=90.,216.,15.; UP=1.45; H=H0*UP # carved at H0, then drawn UP times as high, the way a great cone steepens towards its top
rng=np.random.default_rng(7)
def grid(S): a=(np.arange(N)+.5)/N*2*S-S; return np.meshgrid(a,a) # x, z
def noise(x,z,f,seed,octs=6,gain=.5,ridge=False):
    r=np.random.default_rng(seed); o=np.zeros_like(x); amp=1.; tot=0; w=1.
    for k in range(octs):
        T=r.random((256,256)).astype(np.float32)*2-1; c=np.cos(k*1.1+.4); s=np.sin(k*1.1+.4); u=(x*c-z*s)*f+r.random()*90; v=(x*s+z*c)*f+r.random()*90
        n=map_coordinates(T,[v%256,u%256],order=3 if x.size<3e6 else 1,mode='grid-wrap',prefilter=True)
        if ridge: n=1-np.abs(n)*1.6; n=n*n*w; w=np.clip(n*1.6,0,1)
        o+=n*amp; tot+=amp; amp*=gain; f*=2.03
    return o/tot
S=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# the flank: steep under the top, running out softly into the plain
def cone(r):
    a=H0*np.power(1-np.clip((r-TOP)/(R-TOP),0,1),2.12); return a+8*np.power(1-np.clip(r/400,0,1),2)*S(60,190,r)
# ---- the river: from the spring before the hall down six falls, through the valley, into the lake
def river():
    P=[(0,10.4),(0,13),(.4,16.5),(3.4,21.5),(8,27.5),(10,34),(7,41.5),(-1,49),(-9.5,57),(-14,66.5),(-11.5,77),(-2,86),(9,95),(17,106),(17.5,119),(8,131),(-8,142),(-20,156),(-22,173),(-11,190),(6,205),(17,221),(14,240),(0,257),(-9,274),(-6,293),(2,315),(4,340)]
    P=np.array(P,float); n=len(P); Q=[]
    for i in range(n-1):
        a,b,c,d=P[max(0,i-1)],P[i],P[i+1],P[min(n-1,i+2)]
        for t in np.arange(0,1,.02): Q.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    Q=np.array(Q+[P[-1]]); L=np.r_[0,np.cumsum(np.hypot(*np.diff(Q,axis=0).T))]; s=np.arange(0,L[-1],.25); Q=np.stack([np.interp(s,L,Q[:,k]) for k in (0,1)],1); return s,Q
RS,RQ=river(); RR=np.hypot(*RQ.T); base=cone(RR)
FALLS=[(5.2,3.4),(15,10.5),(32,12.5),(53,12.5),(78,11),(106,8.5),(134,5)] # where along the river, and how deep it falls
def level():
    y=np.full(len(RS),H0-.45); end=WATER+.05
    for s0,d in FALLS: y-=d*S(s0-.35,s0+.75,RS)
    left=(H0-.45-sum(d for _,d in FALLS))-end; w=np.ones(len(RS))
    for s0,d in FALLS: w*=1-.9*np.exp(-((RS-s0-3)/3.2)**2) # pools under the falls stand still
    w=np.where(RS>290,.35,w); w=np.cumsum(w*np.where(RS<150,1.35,.62)); return y-left*w/w[-1]
RY=level(); RW=np.interp(RS,[0,4,14,40,100,200,320,420],[1.1,1.3,1.9,2.7,3.6,4.6,6.0,11.0])
for s0,d in FALLS: RW+=1.5*np.exp(-((RS-s0-3.0)/2.4)**2)*min(1,d/7)*1.25 # the pool is wider than the stream
import ctypes
_L=ctypes.CDLL(os.path.join(os.path.dirname(os.path.abspath(__file__)),'rain.so')); _f=np.ctypeslib.ndpointer(np.float32,flags='C'); _b=np.ctypeslib.ndpointer(np.uint8,flags='C')
_L.rivers.argtypes=[_f,_f,_b,_b,ctypes.c_int,ctypes.c_float,ctypes.c_int,ctypes.c_float,ctypes.c_float,ctypes.c_float,_f]
_L.drops.argtypes=[_f,_f,ctypes.c_int,ctypes.c_long,ctypes.c_int]+[ctypes.c_float]*4+[ctypes.c_int,ctypes.c_uint,_f]
def valleys(h,U,base,hold,dx,it,K,m=.45,D=.04):
    h=np.ascontiguousarray(h,np.float32).copy(); A=np.zeros_like(h); _L.rivers(h,np.ascontiguousarray(U,np.float32),base.astype(np.uint8),hold.astype(np.uint8),h.shape[0],dx,it,K,m,D,A); return h,A
def drops(h,soft,count,life=60,cap=5.,ero=.3,dep=.3,evap=.015,rad=3,seed=5):
    h=np.ascontiguousarray(h,np.float32).copy(); F=np.zeros_like(h); _L.drops(h,np.ascontiguousarray(soft,np.float32),h.shape[0],count,life,cap,ero,dep,evap,rad,seed,F); return h,F
def far():
    x,z=grid(FAR); r=np.hypot(x,z); a=np.arctan2(x,z)
    n=noise(x,z,1/480,11); big=noise(x,z,1/1000,5,3); fine=noise(x,z,1/90,12,5)
    front=S(1.15,.45,np.abs(a)) # the open country before the lens
    lake=((x-20)/250)**2+((z-492)/172)**2+.42*noise(x,z,1/170,33,4) # the lake the river runs into
    sea=noise(x,z,1/520,31,4)+.10*front-.75*S(760,520,r) # and others, further off
    base=(lake<1)|((sea>.36)&(r>540)); hold=r<262
    up=S(360,1250,r+260*big-170*front*S(300,800,r))*(.55+.75*big+.35*n)*1.0+.10*S(250,400,r)*(1+n)
    h=cone(r)*(r<400)+2.5+3*fine*S(250,400,r)+9*np.clip(n+.2,0,None)*S(260,480,r); h=h+14*S(320,760,r)*np.clip(noise(x,z,1/210,13,5)+.3,0,None); h=np.where(hold,cone(r)+2.5*S(150,230,r),h); h=np.where(base,WATER-1.,h)
    h,A=valleys(h,np.clip(up,0,None)*3.,base,hold,2*FAR/N,150,.16,.42,.06)
    d=np.minimum(1,np.sqrt(np.clip(1-lake,0,1))*1.4)*(lake<1)*8+np.clip(sea-.36,0,1)*(r>540)*60; h=np.where(base,WATER-.2-d,h)
    return x,z,h,A
def carve(x,z,h,soft=1.):
    """the river's bed, its banks and the rock walls beside the falls"""
    t=cKDTree(RQ); d,i=t.query(np.stack([x.ravel(),z.ravel()],1),workers=-1); d=d.reshape(x.shape); i=i.reshape(x.shape); y=RY[i]; w=RW[i]; s=RS[i]
    wide=np.interp(s,[0,10,60,150,350],[2.2,3.4,5.0,8,24]); bank=y+.35+np.clip(d-w*1.1,0,None)*.42
    k=S(w*1.0,w+wide,d); g=bank*(1-k)+h*k; bed=y-.9*S(w*1.12,w*.45,d)-.12; g=np.where(s>290,np.minimum(g,h),g); g=np.where(d<w*1.15,np.minimum(bed+(bank-bed)*S(w*.86,w*1.15,d),bank),g)
    g=np.where(h<WATER,np.minimum(h,g),g); return g,d,s,w,y
tall=lambda y,r:np.where(y>0,y*(1+(UP-1)*S(250,150,r)),y)
if __name__!='__main__': RY=tall(RY,RR) # what the others read
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True)
    x,z,h,A=far(); r=np.hypot(x,z); top=np.percentile(h[4:-4,4:-4],99.9); h1=np.where(r>262,np.where(h>10,10+(h-10)*min(1,150/(top-10)),h),h); print('peak',top); fl=cone(r)*(r<400)+2.2+2.2*noise(x,z,1/70,14,4)*S(220,330,r); dry=S(-7.1,-3.,h1+6*S(400,310,r)*(z<220)); h1=np.where(r>262,np.where(h1<=WATER,h1,h1+(np.maximum(h1,fl)-h1)*S(560,370,r)*S(0,9,h1-WATER+S(400,340,r)*(z<260)*9)),h1); h1,_=drops(h1/4,S(230,300,r),500000,50,4.,.25,.3,.02,2); h1*=4
    b=gaussian_filter(h1,2.2); q=S(262,290,r)*S(620,420,r)*(h1>WATER+.5); h1=h1*(1-q)+b*q
    F1,df,sf,wf,yf=carve(x,z,h1)
    # near: from the far map, with a finer skin and its own rain
    X,Zz=grid(NEAR); Zz=Zz+ZC; rr=np.hypot(X,Zz); pick=lambda a,x,z:map_coordinates(a,[(z+FAR)/(2*FAR)*N-.5,(x+FAR)/(2*FAR)*N-.5],order=3)
    c=cone(rr)+2.5*S(150,230,rr); f=pick(h1,X,Zz); k=S(190,262,rr); a=np.arctan2(X,Zz)
    dome=S(16,34,rr)*S(320,190,rr)
    h2=c*(1-k)+f*k+dome*(noise(X,Zz,1/52,43,5)*10+noise(X,Zz,1/21,44,4)*2.6)+noise(X,Zz,1/11,47,4)*.5*S(15,30,rr)
    h2,_=valleys(h2,0*h2,h2<WATER,rr<16.5,2*NEAR/N,26,.034,.40,.05)
    h2,wet=drops(h2*2,S(15.5,24,rr)*(1-.6*S(270,320,rr)),500000,110,4.,.22,.25,.012,4,9); h2/=2; wet=gaussian_filter(wet,1)
    q=S(230,170,rr); lo=c-5.*S(18,70,rr)-.4; h2=h2*(1-q)+np.maximum(h2,lo)*q
    flat=S(18,14.6,rr); h2=h2*(1-flat)+(H0-.05)*flat
    G,d,s,w,y=carve(X,Zz,h2)
    gz,gx=np.gradient(G,2*NEAR/N); st=S(.95,1.9,np.hypot(gx,gz))*(d>w*1.0); led=np.abs(((G/2.1+noise(X,Zz,1/9,91,3)*.8)%1)-.5)*2; G=G+gaussian_filter(st,1.2)*((led-.5)*.9+noise(X,Zz,1/3.4,92,3)*1.0)
    G=np.maximum(G,WATER-6); F1=np.maximum(F1,WATER-9)
    G=tall(G,rr); y=tall(y,rr); F1=tall(F1,np.hypot(x,z)); RY=tall(RY,RR)
    np.savez_compressed(OUT+'/land.npz',far=F1.astype(np.float32),near=G.astype(np.float32),d=d.astype(np.float32),s=s.astype(np.float32),w=w.astype(np.float32),wy=y.astype(np.float32),fd=df.astype(np.float32),wet=wet.astype(np.float32),RS=RS,RQ=RQ,RY=RY,RW=RW)
    from PIL import Image
    def hill(h,c,name,water):
        gy,gx=np.gradient(h,c); n=np.stack([-gx,np.ones_like(h),-gy],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True); l=np.clip(n@(np.array([.46,.60,.58])/.955),0,1); im=np.stack([l*.8+.1]*3,-1); im[h<water]=[.2,.5,.8]; im*= (0.75+.25*np.clip((h-water)/90,0,1))[...,None]; Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8)).save(f'{OUT}/{name}.png')
    hill(F1,4,'far',WATER); hill(G,2*NEAR/N,'near',WATER); print('far',F1.min(),F1.max(),'near',G.min(),G.max(), 'river',RS[-1],RY[0],RY[-1])
