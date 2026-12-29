"""dove.py ROOT OUT : the white dove of the Mountain's lake, a character like the others, out of Maggie: bones, wings with their feathers, a tail, eyes that look and blink. Every point goes
where a dove has it: a small round head on a full breast, short pink legs, a small bill, a short tail; and it gets a coat of its own, white with soft rows of feathers.
Writes OUT/dove.glb(.gz), OUT/dove-lite.glb(.gz) and their pictures"""
import os,sys,numpy as np
from PIL import Image
from scipy import ndimage as ni
from scipy.interpolate import PchipInterpolator as Pc
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from skin import *
R,O=sys.argv[1:3]; os.makedirs(O,exist_ok=True)
Y=Pc([-.1,0,.06,.30,.50,.90,1.20,1.42,1.65,1.95],[-.06,0,.042,.125,.270,.560,.735,.865,1.015,1.165]); K=[0,.30,.50,.70,.95,1.15,1.30,1.45,1.70,1.95]
SX,SZ,ZO=Pc(K,[.60,.60,.66,.70,.68,.61,.56,.585,.61,.56]),Pc(K,[.62,.60,.62,.66,.66,.60,.56,.575,.60,.58]),Pc(K,[.02,.02,.02,.03,.03,.02,.015,.01,.005,.0])
def shape(p): p=np.asarray(p,float); y=np.clip(p[...,1],-.1,1.95); return np.stack([p[...,0]*SX(np.clip(y,0,1.95)),Y(y),p[...,2]*SZ(np.clip(y,0,1.95))+ZO(np.clip(y,0,1.95))],-1)
WHITE,COOL,WARM,EDGE,BILL,CERE,LEG,BLUSH=map(H,('#FBF8F3','#C3CEDF','#F3E7DC','#A9B9D0','#D98F82','#F1DCD2','#D97F78','#F0A596'))
def go(src,name):
    m=Model(f'{R}/characters3d/{src}.glb'); P=m.P; C=np.bincount(m.lab); body=m.lab==C.argmax(); hd=m.w('head','jaw','neck'); foot=m.w('footL','footR'); tail=m.w('tail1')
    bill=np.zeros(len(P),bool); part=np.zeros(len(P)); along=np.zeros(len(P)); wing=m.w(*[b for b in m.nm if b[:-1] in('arm','fore','hand') or b.startswith('fan')])
    p=P.copy(); new={k:v.copy() for k,v in m.X.items()}
    root=np.array([0,1.445,.40]); small=lambda q:root+(q-root)*[.72,.78,.58]+[0,-.012,0]
    t0=np.array([0,.50,-.27]); short=lambda q:t0+(q-t0)*[1.05,.80,.74]
    for k in range(len(C)):
        i=m.lab==k
        if body[i].any(): continue
        if P[i][:,2].min()>.3 and P[i][:,1].min()>1.2: bill|=i; p[i]=small(P[i])
        else:
            q=P[i]; c=q.mean(0); u=np.linalg.svd(q-c,full_matrices=False)[2][0]; u=u*(1 if u[1]<0 else -1); s=(q-c)@u; along[i]=(s-s.min())/np.ptp(s); part[i]=1
            if tail[i].mean()>.5: p[i]=short(q)
    new['jaw']=small(new['jaw']); Q=shape(p); new={k:shape(v) for k,v in new.items()}; new['root']=m.X['root']*0
    N=m.normals(Q); print(name,'size',Q.min(0).round(3),Q.max(0).round(3)); X=m.g['extras']; f=X['face']; e=f['eye']; ey=float(Y(e['y'])); k=.60
    X.update(id='dove',name='Dove',height=1.16,sitDrop=.08); X['neckR']=[.21,.22]; X['head']=dict(w=float(np.abs(Q[body&(hd>.9)][:,0]).max()),front=float(Q[body&(hd>.9)][:,2].max()),back=float(Q[body&(hd>.9)][:,2].min()),top=float(Q[:,1].max()))
    e.update(x=e['x']*.60,y=ey,rx=.050,ry=.060,iris='#2E1A10',irisLow='#6B4326',ir=.046,ia=1.16,ix=-.008,iy=-.002,pr=.62,glint=[.004,.022,.0135],lash='#2A211D'); f['z']=.06; f['rim']='#e9e6e4'; f['brow'].update(x=e['x']+.006,y=ey+.092,w=.036,h=.014,t=.0055,col='#9AA6B8')
    for q in X['sockets'].values():
        if q[1]: q[1]=[round(float(t),4) for t in shape(q[1])]
    m.write(f'{O}/{name}.glb',Q,N,new); np.savez(f'{O}/{name}.npz',P=P,Q=Q,U=m.U,I=m.I,N=N,bill=bill,part=part,along=along,wing=wing,tail=tail,head=hd,foot=foot,lab=m.lab)
    # ---- the coat
    tex=np.asarray(Image.open(f'{R}/characters3d/{src}.webp').convert('RGB')).astype(float)/255; h,w=tex.shape[:2]; o,got,tex=lay(m.U,m.I,np.c_[Q,N,bill,part,along,wing,tail,hd,foot,m.w('legL','legR'),P[:,1]],tex)
    Q,N=o[...,:3],o[...,3:6]; bill,part,along,wing,tail,hd,foot,leg,py=[o[...,6+i] for i in range(9)]; N=N/np.maximum(np.linalg.norm(N,axis=-1,keepdims=True),1e-6); x,y,z=np.abs(Q[...,0]),Q[...,1],Q[...,2]
    lum=tex@[.3,.55,.15]; s=w/1024*4; g=got*1.; dark=sst(.38,.22,ni.gaussian_filter(lum,s*.5)); so=lambda M:ni.gaussian_filter(lum*M*g,s)/np.maximum(ni.gaussian_filter(M*g,s),1e-4); base=so(dark+1e-3)*dark+so(1-dark+1e-3)*(1-dark); det=np.clip(lum/np.maximum(base,.06),.9,1.1); rim=ni.gaussian_filter(dark,s)*(1-ni.gaussian_filter(dark,s))*4; det=1+(det-1)*(1-sst(.03,.4,rim))*sst(2,9,ni.distance_transform_edt(got)*1024/w)
    rng=np.random.default_rng(5); G=rng.random((40,40,40)); no=lambda f:ni.map_coordinates(G,[(Q[...,i]*f)%39 for i in range(3)],order=1)-.5; wob=no(40)*.5+no(90)*.5; mix=lambda c,to,a:c*(1-a[...,None])+to*a[...,None]
    c=np.ones((h,w,3))*WHITE; c=mix(c,WARM,.55*sst(.0,.9,N[...,2])*(1-part)*sst(.80,.55,y)); c=mix(c,COOL,.42*sst(.1,-.8,N[...,2])*(1-hd*.6)); c=mix(c,COOL,.40*sst(.0,-.9,N[...,1])*(1-bill))
    # rows of soft feathers on breast, back and nape, each a small arch with a light edge and a cool shade under it, like Sunny's
    skin=(1-part)*(1-bill)*(1-sst(.2,.6,foot)); a=np.arctan2(Q[...,0],Q[...,2]-.03)/np.pi
    n=13; st=.066; V=(y+wob*.004)/st; t=np.full((h,w),9.); near=np.full((h,w),9.)
    for j in range(3,-2,-1):       # the higher feather lies over the lower one
        i=np.floor(V)+j; u=(a*n/2*2+.5*(i%2))%1-.5; r_=np.hypot(u/.60,(i-V)/1.18); r_=np.where(V>i+.35,9.,r_); free=t>8; hit=free&(r_<1); t=np.where(hit,r_,t); near=np.where(free&~hit,np.minimum(near,r_-1),near)
    on=skin*np.maximum(sst(.75,.67,y),sst(.10,-.40,N[...,2])*sst(1.06,.95,y))*sst(.150,.20,y); near=np.where(near<8,near,1.)
    c=mix(c,EDGE,on*(.30*np.exp(-(near/.16)**2)+.10*sst(.7,.1,t))); c=mix(c,np.ones(3),.55*on*sst(.72,.92,t)*sst(1.02,.97,t))
    # the feathers of wings and tail: white, cooler to the root, a soft line down the middle, the long ones with a hint of blue grey at the tip
    c=mix(c,COOL,part*(.40*sst(.45,.0,along)+.30*sst(.62,1.,along)*np.maximum(tail,sst(.62,.40,y)*wing)))
    c=mix(c,COOL,.18*wing*(1-part)); bl=np.exp(-(((x-.172)/.042)**2+((y-.835)/.032)**2+((z-.13)/.055)**2))*hd*(1-bill); c=mix(c,BLUSH,.70*bl)
    c=mix(c,LEG,sst(.55,.9,np.maximum(foot,sst(.118,.085,y)*(1-part)*(1-bill)))); c=np.where((bill>.5)[...,None],mix(np.ones((h,w,3))*BILL,CERE,sst(.255,.215,z)*sst(.838,.862,y))*(1-.10*sst(.0,-.8,N[...,1]))[...,None],c)
    sh=1-.10*(1-hd)*(1-part)*sst(.62,.76,y)*sst(-.2,.5,N[...,2]); c=c*sh[...,None]*(1+(ni.gaussian_filter(det,.7)-1)*np.where(bill+foot>.5,.6,.45*part)+.012*no(9))[...,None]
    im=Image.fromarray((np.clip(c,0,1)*255).round().astype('u1')); im.save(f'{O}/{name}.webp',quality=88 if 'lite' not in name else 84,method=6)
for a,b in (('maggie','dove'),('maggie-lite','dove-lite')): go(a,b)
