"""farland.py OUT : the other lands of our small world as one sees them from the Mountain and from the shore: where each place lies (planet-spots.json, in the village's flat
metres, see chart()), its colours, hills, sea between them. Nobody walks here: a place that is ready brings its own land, and this one steps back there."""
import sys; from kit import *; from PIL import Image
OUT=sys.argv[1]; NEAR=True # Harvest brings its own land (harvestland.py), and so does the race day circuit (circuitland.py) and the beach road (beachland.py)
S=9.; BOX=(-756.,-900.,702.,540.); NX=int((BOX[2]-BOX[0])/S)+1; NZ=int((BOX[3]-BOX[1])/S)+1
AT=dict(harvest=(-169,272,95),circuit=(181,315,95),beach=(412,32,90),camp=(339,-476,95),library=(-514,203,90),lodge=(-564,-396,95),train=(-102,-660,100),outback=(690,-160,100),blossom=(-800,79,95),bridge=(471,-770,80))
COL=dict(harvest='#dcb64e',circuit='#7fb45a',beach='#ecd9a2',camp='#4f8a4c',library='#8fc07a',lodge='#eef4fa',train='#6f9a62',outback='#c8683c',blossom='#e9b3c4',bridge='#86b266'); RISE=dict(harvest=5,circuit=3,beach=1.5,camp=12,library=9,lodge=34,train=26,outback=16,blossom=14,bridge=6)
LINK=[('harvest','circuit'),('circuit','beach'),('beach','outback'),('camp','outback'),('camp','bridge'),('library','harvest'),('library','blossom'),('blossom','lodge'),('lodge','train'),('train','bridge')]
def seg(x,z,a,b): dx,dz=b[0]-a[0],b[1]-a[1]; t=np.clip(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1); return np.hypot(x-a[0]-dx*t,z-a[1]-dz*t)
def land(x,z):
    d=np.full(x.shape,1e9); 
    for k,(a,b,r) in AT.items(): d=np.minimum(d,np.hypot(x-a,z-b)-r)
    for p,q in LINK: d=smin(d,seg(x,z,AT[p],AT[q])-30,40)
    d=d+26*fbm(x/90+3,z/90,3)+9*noise(x/24,z/24); home=np.minimum(np.minimum(np.hypot(x,z)-215,np.hypot(x+117,z+250)-240),np.hypot(x+238,z+92)-135); home=np.minimum(home,np.minimum(np.hypot(x+180,z-290)-190,np.minimum(np.hypot(x-142,z-312)-185,np.hypot(x-330,z-64)-190))) if NEAR else home; d=np.maximum(d,-home) # a sound of open water between them and us
    y=-6.3-10*smooth(0,60,d)+smooth(2,-30,d)*(2.6+3.5*(1+fbm(x/55,z/55+9,3)))
    for k,(a,b,r) in AT.items(): q=np.hypot(x-a,z-b); y=y+smooth(2,-30,d)*RISE[k]*np.exp(-(q/(r*.62))**2)*(1+.5*noise(x/31,z/31))
    return y,d
xs=BOX[0]+np.arange(NX)*S; zs=BOX[1]+np.arange(NZ)*S; X,Z=np.meshgrid(xs,zs); Y,_=land(X,Z); lo=float(Y.min())-.01; q=np.round((Y-lo)/.02).astype(np.int64); dd=np.diff(np.diff(q,axis=1,prepend=0),axis=0,prepend=0)&65535
W=512; HH=round(W*(BOX[3]-BOX[1])/(BOX[2]-BOX[0])); px=(BOX[2]-BOX[0])/W; sx=BOX[0]+(np.arange(W)+.5)*px; sz=BOX[1]+(np.arange(HH)+.5)*(BOX[3]-BOX[1])/HH; x,z=np.meshgrid(sx,sz); y,d=land(x,z); mix=lambda c,h,k:c*(1-k[...,None])+hexc(h)*k[...,None]; n=fbm(x/40,z/40,4)
g=np.broadcast_to(hexc('#86b85a'),x.shape+(3,)).copy(); g=mix(g,'#5f9a4c',smooth(-.1,.5,n)); g=mix(g,'#4c8746',.8*smooth(.35,.6,noise(x/13,z/13)+.6*n))
for k,(a,b,r) in AT.items(): g=mix(g,COL[k],smooth(r*1.05,r*.62,np.hypot(x-a,z-b)+22*n)*(.92 if k!='circuit' else .5))
c=smooth(r*.5,r*.4,np.hypot(x-181,z-315)); ring=np.exp(-((np.hypot((x-181),(z-315)*1.5)-46)/6.)**2); g=mix(g,'#5d5a66',.9*ring); rows=smooth(.2,.6,np.sin(x/3.2+z/9))*smooth(80,60,np.hypot(x+169,z-272)); g=mix(g,'#a9c25a',.35*rows)
g=mix(g,'#ecdcae',smooth(-7,-1,d)); e=2.; gx=(land(x+e,z)[0]-land(x-e,z)[0])/(2*e); gz=(land(x,z+e)[0]-land(x,z-e)[0])/(2*e); s=np.array([-10,12,7.5]); s=s/np.linalg.norm(s); L=(-gx*s[0]+s[1]-gz*s[2])/np.sqrt(1+gx*gx+gz*gz); g=g*np.clip(.55+.5*L/s[1],.4,1.15)[...,None]
Image.fromarray((srgb(np.clip(g,0,1))*255+.5).astype(np.uint8)).save(OUT+'/farland.webp',quality=70,method=6)
print(write(OUT+'/farland.land',dict(v=1,box=BOX,s=S,nx=NX,nz=NZ,lo=round(lo,4),unit=.02,water=-6.3,places={k:list(v) for k,v in AT.items()}),[('h',np.concatenate([(dd&255).astype(np.uint8).ravel(),(dd>>8).astype(np.uint8).ravel()]))]),os.path.getsize(OUT+'/farland.webp'),NX,NZ)
