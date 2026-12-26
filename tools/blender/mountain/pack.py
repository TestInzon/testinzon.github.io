"""pack.py OUTDIR: the land as a mesh that is fine where the lens passes and coarse far away, the trees' places, the pictures."""
import sys,os; sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
import numpy as np,json,struct,gzip
from scipy.spatial import Delaunay,cKDTree
from PIL import Image
from light import height,rivd,ground,white
from land import S,NEAR,FAR,WATER,RS,RQ,RY,RW,H
EYE=np.array([(0,620),(0,560),(0,500),(0,430),(0,360),(-5,290),(10,215),(-18,165),(10,115),(-10,68),(5,35),(0,18),(0,0)],float); e=np.concatenate([EYE[i]+(EYE[i+1]-EYE[i])*np.linspace(0,1,9)[:,None] for i in range(len(EYE)-1)]); TE=cKDTree(e)
def mesh(n,seed=1):
    r=np.random.default_rng(seed); E=1900.; m=1500000
    # candidates: many near the lens' way, fewer far off; then the ones the mesh gets most wrong, round by round
    a=r.uniform(-math_pi,math_pi,m); q=np.exp(r.uniform(np.log(6),np.log(E*1.35),m)); k=r.integers(0,len(e),m); x=np.where(r.random(m)<.55,e[k,0]+np.sin(a)*q*.6,np.sin(a)*q); z=np.where(r.random(m)<.55,e[k,1]+np.cos(a)*q*.6,np.cos(a)*q); ok=(abs(x)<E)&(abs(z)<E); x,z=x[ok],z[ok]
    i=r.integers(0,len(RQ),60000); o=r.uniform(-1.8,1.8,60000)*RW[i]; x=np.r_[x,RQ[i,0]+o]; z=np.r_[z,RQ[i,1]+r.uniform(-1,1,60000)]
    x=np.round(x*16)/16; z=np.round(z*16)/16; y=height(x,z); y=np.where(y<WATER-2.2,WATER-2.2,y); d=TE.query(np.stack([x,z],1))[0]; back=np.where(z<-40,2.2,1)*np.where(z>650,3.,1); w=1/(26+d*back)
    g=np.linspace(-E,E,15); gx,gz=np.meshgrid(g,g); P=np.stack([gx.ravel(),gz.ravel()],1); ang=np.arange(0,6.283,6.283/40); P=np.r_[P,np.stack([np.sin(ang)*15.4,np.cos(ang)*15.4],1)]; P=np.round(P*16)/16
    for step in range(60):
        P=np.unique(P,axis=0); Y=np.maximum(height(P[:,0],P[:,1]),WATER-2.2); D=Delaunay(P); t=D.find_simplex(np.stack([x,z],1)); T=D.transform[t]; b=np.einsum('ijk,ik->ij',T[:,:2],np.stack([x,z],1)-T[:,2]); b=np.c_[b,1-b.sum(1)]; yy=(Y[D.simplices[t]]*b).sum(1); err=abs(yy-y)*w*np.where((y<WATER-1.2),.25,1); err[t<0]=0
        if len(P)>=n: break
        o=np.lexsort((-err,t)); f=np.r_[True,t[o][1:]!=t[o][:-1]]; best=o[f]; best=best[np.argsort(-err[best])]; add=best[:max(200,min(int(len(P)*.35),n-len(P)))]; add=add[err[add]>0]; P=np.r_[P,np.stack([x[add],z[add]],1)]
    print('mesh',len(P),len(D.simplices),'worst',np.sort(err)[-20:][::5],'mean',err.mean()); return P,Y,D.simplices
math_pi=np.pi
def delta(a,t): a=np.asarray(a,np.int64); return np.diff(a,axis=0,prepend=np.zeros((1,)+a.shape[1:],np.int64)).astype(t)
def planes(a): b=a.astype(a.dtype.newbyteorder('<')).tobytes(); k=a.dtype.itemsize; return np.frombuffer(b,np.uint8).reshape(-1,k).T.tobytes()
from walk import walk,high
def save(path,head,B): h=json.dumps(head,separators=(',',':')).encode(); h+=b' '*(-len(h)%4); raw=b'P3D1'+struct.pack('<I',len(h))+h+b''.join(B); z=gzip.compress(raw,9,mtime=0); open(path+'.p3d.gz','wb').write(z); open(path+'.p3d','wb').write(raw); print(os.path.basename(path),len(raw)//1024,len(z)//1024,'kB')
def land(path,n):
    P,Y,F=mesh(n); a=np.stack([P[:,0],P[:,1]],1); u=a[F[:,1]]-a[F[:,0]]; v=a[F[:,2]]-a[F[:,0]]; c=u[:,0]*v[:,1]-u[:,1]*v[:,0]; F=np.where((c>0)[:,None],F[:,[0,2,1]],F) # up is up
    f=walk(F); order=np.full(len(P),-1); k=0
    for i in f.ravel():
        if order[i]<0: order[i]=k; k+=1
    inv=np.argsort(np.where(order<0,1<<30,order),kind='stable')[:k]; Q=np.stack([np.round(P[inv,0]*16),np.round(Y[inv]*100),np.round(P[inv,1]*16)],1)
    save(path,dict(n=len(Q),f=len(f)),[planes(delta(Q,np.int16).T.copy()),planes(high(order[f]).astype(np.uint16))])
def sunny(x,z,e=3.): # how squarely the sun stands on this piece of land
    a=(height(x+e,z)-height(x-e,z))/(2*e); b=(height(x,z+e)-height(x,z-e))/(2*e); n=np.stack([-a,np.ones_like(a),-b],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True); return np.clip(n@(np.array([.46,.60,.58])/.9539)*1.18,0,1)
def pictures(O):
    for n in ('near','far'):
        a=np.array(Image.open(f'out/{n}-lit.png').convert('RGB')).astype(float)/255; q=np.clip((a.min(-1)/np.maximum(a.max(-1),.01)-.68)/.16,0,1)*np.clip((a.min(-1)-.18)/.25,0,1); a=a*(1+q[...,None]*np.array([.13,.055,.045])); im=Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)); im.save(f'{O}/{n}.webp',quality=54,method=6); im.resize((1024,1024),Image.LANCZOS).save(f'{O}/{n}-half.webp',quality=62,method=6)
    im=Image.open('out/atlas.png'); a=np.array(im).astype(float); A=a[...,3:]/255 # colour goes on under the edges, so that no dark rim shows
    from scipy.ndimage import gaussian_filter
    c=a[...,:3]*A; o=np.where(A>.02,a[...,:3],0); 
    for s in (3,12,40): g=np.stack([gaussian_filter(c[...,k],s) for k in range(3)],-1); w=gaussian_filter(A[...,0],s)[...,None]; o=np.where((o.sum(-1,keepdims=True)==0)&(w>1e-3),g/np.maximum(w,1e-3),o)
    im=Image.fromarray(np.concatenate([o,a[...,3:]],-1).clip(0,255).astype(np.uint8)); im.save(f'{O}/trees.webp',quality=74,alpha_quality=80,method=6,exact=True); im.resize((1024,512),Image.LANCZOS).save(f'{O}/trees-half.webp',quality=74,alpha_quality=80,method=6,exact=True)
def trees(path,lite):
    T=np.load('out/trees.npz')['T']; x,y,z=T[:,0],T[:,1],T[:,2]; r=np.hypot(x,z); d=TE.query(np.stack([x,z],1))[0]
    b_=(z<-70)&(z>-620)&(abs(x)<460); see=(z>-26)|(r<40)|b_; far=(r<760)&(z<720); T=T[see&far]; d=np.where(b_,np.maximum(d,330.),d)[see&far]; rn=np.random.default_rng(3).random(len(T)); keep=rn<np.interp(d,[0,60,140,260,600],[1,1,.85,.55,.30] if not lite else [1,.75,.42,.2,.08]); T=T[keep]; grow=1+.18*(1-np.interp(d[keep],[0,60,140,260,600],[1,1,.85,.55,.30])); T[:,4]*=grow
    o=np.lexsort((T[:,0],np.floor(T[:,2]/12))); T=T[o]; Q=np.stack([np.round(T[:,0]*16),np.round(T[:,1]*50),np.round(T[:,2]*16)],1); save(path,dict(n=len(T)),[planes(delta(Q,np.int16).T.copy()),T[:,3].astype(np.uint8).tobytes(),np.round(T[:,4]*80).astype(np.uint8).tobytes(),np.round(np.clip(T[:,5],0,1)*255).astype(np.uint8).tobytes(),np.round(sunny(T[:,0],T[:,2])*255).astype(np.uint8).tobytes()]); print('trees',len(T))
if __name__=='__main__':
    if len(sys.argv)>2: pictures(sys.argv[1]); sys.exit()
    O=sys.argv[1]; os.makedirs(O,exist_ok=True)
    land(O+'/land',21000); land(O+'/land-lite',8000); trees(O+'/trees',0); trees(O+'/trees-lite',1)
    pictures(O)
    i=np.r_[0:len(RS):4]; save(O+'/river',dict(n=len(i)),[np.stack([np.round(RQ[i,0]*100),np.round(RY[i]*100),np.round(RQ[i,1]*100),np.round(RW[i]*100)],0).astype('<i2').tobytes()])
