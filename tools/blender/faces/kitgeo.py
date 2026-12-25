"""Shape kit for the faces. 1 unit = 100 px of the 1024 face picture; x right, z up, the front is -y."""
import numpy as np
from scipy.interpolate import PchipInterpolator as P
X=lambda px:(np.asarray(px,float)-512)/100
Z=lambda py:(512-np.asarray(py,float))/100
def ss(a,b,x):
    t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def cubesphere(n):
    a=np.tan(np.linspace(-np.pi/4,np.pi/4,n+1)); V=[];F=[];o=0
    u,v=np.meshgrid(a,a,indexing='ij'); w=np.ones_like(u)
    for ax,s in [(0,1),(0,-1),(1,1),(1,-1),(2,1),(2,-1)]:
        c=[None]*3; c[ax]=w*s; c[(ax+1)%3]=u if s>0 else v; c[(ax+2)%3]=v if s>0 else u
        p=np.stack(c,-1).reshape(-1,3); V.append(p/np.linalg.norm(p,axis=1,keepdims=True))
        i=np.arange(n*(n+1)).reshape(n,n+1)[:,:-1].ravel()+o
        F.append(np.stack([i,i+n+1,i+n+2,i+1],1)); o+=(n+1)**2
    V=np.concatenate(V);F=np.concatenate(F)
    k=np.round(V*1e5).astype(np.int64); _,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True)
    return V[ix],inv.ravel()[F]
def neighbours(F,n):
    from scipy.sparse import coo_matrix,diags
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]]) if F.shape[1]==4 else np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]])
    e=np.concatenate([e,e[:,::-1]]); A=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)).tocsr(); A.data[:]=1
    return diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1)) @ A
def smooth(V,F,it,lam=.5):
    A=neighbours(F,len(V))
    for _ in range(it): V=V+lam*(A @ V-V)
    return V
def normals(V,F):
    n=np.zeros_like(V)
    q=np.cross(V[F[:,2]]-V[F[:,0]],V[F[:,-1]]-V[F[:,1]])
    for i in range(F.shape[1]): np.add.at(n,F[:,i],q)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def march(D,c,F,rmax=6):
    """radius along each direction where F crosses 0 (F<0 inside)"""
    lo=np.zeros(len(D)); hi=np.full(len(D),rmax)
    for _ in range(34):
        m=(lo+hi)/2; inside=F(c+D*m[:,None])<0
        lo=np.where(inside,m,lo); hi=np.where(inside,hi,m)
    return c+D*((lo+hi)/2)[:,None]
class Tube:
    """a closed form given by half width, front depth, back depth at each height"""
    def __init__(s,py,w,f,b,cx=0,nf=2,nb=2.2,cy=0):
        z=Z(py)[::-1]; s.lo,s.hi=z[0],z[-1]
        s.w=P(z,np.asarray(w,float)[::-1]); s.f=P(z,np.asarray(f,float)[::-1]); s.b=P(z,np.asarray(b,float)[::-1])
        s.cx,s.cy=cx,cy; s.nf=nf if callable(nf) else (lambda z:nf); s.nb=nb
    def __call__(s,p):
        z=np.clip(p[:,2],s.lo,s.hi); w=np.maximum(s.w(z),1e-3); y=-(p[:,1]-s.cy)
        d=np.where(y>0,np.maximum(s.f(z),1e-3),np.maximum(s.b(z),1e-3)); n=np.where(y>0,s.nf(z),s.nb)
        r=(np.abs((p[:,0]-s.cx)/w)**n+np.abs(y/d)**n)-1
        return np.where((p[:,2]>s.hi)|(p[:,2]<s.lo),1,r)
def tab(t,py): a=np.array(t,float); return np.interp(py,a[:,0],a[:,1])
def fine(L,n=200):
    t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]
    from scipy.interpolate import CubicSpline
    return CubicSpline(t,L)(np.linspace(0,t[-1],n))
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def spheres(C,R,sq=(1,1,1)):
    """an arm or a tail: many balls along a path"""
    def F(p):
        o=np.full(len(p),9.)
        for q,r in zip(C,R): o=np.minimum(o,np.linalg.norm((p-q)/np.array(sq),axis=1)-r)
        return o
    return F
def ball(c,r,n=60,power=1.,rot=None):
    """a rounded form: power 1 = ellipsoid, .5 = soft box"""
    D,F=cubesphere(n); q=np.sign(D)*np.abs(D)**power*np.array(r)
    if rot is not None: q=q @ np.asarray(rot).T
    return q+np.array(c),F
def rot(rx=0,ry=0,rz=0):
    cx,sx,cy,sy,cz,sz=np.cos(rx),np.sin(rx),np.cos(ry),np.sin(ry),np.cos(rz),np.sin(rz)
    return np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]]) @ np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]]) @ np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])
# ---------- the outline of the owner's picture ----------
def edges(path,y0,y1,tol=36):
    """left and right edge of the character, row by row, in units; path = a 1024 face picture on its flat ground"""
    from PIL import Image; from scipy import ndimage as ni
    f=np.asarray(Image.open(path).convert('RGB')).astype(float); m=np.abs(f-f[5,5]).sum(2)>tol; m=ni.binary_fill_holes(ni.binary_opening(m,iterations=2)); lb,_=ni.label(m); m=lb==np.argmax(np.bincount(lb.ravel())[1:])+1
    r=np.arange(y0,y1); e=np.array([(lambda p:(p[0],p[-1]))(np.where(m[y])[0]) for y in r],float); e=ni.gaussian_filter1d(e,10,axis=0,mode='nearest'); return (512-r)/100,(e[:,0]-512)/100,(e[:,1]-511)/100
def fitx(V,table,inset,soft=.35,n=60):
    """stretch a body sideways, height by height, until its outline is that of the picture (inset = what the fur adds)"""
    from scipy.ndimage import gaussian_filter1d
    z,l,r=table; o=np.argsort(z); z,l,r=z[o],l[o]+inset,r[o]-inset; c=(l+r)/2; hz=np.linspace(z[0],z[-1],n); L=np.zeros(n); R=np.zeros(n); d=(hz[1]-hz[0])*.75
    for i,a in enumerate(hz): b=np.abs(V[:,2]-a)<d; L[i]=V[b,0].min(); R[i]=V[b,0].max()
    kl=np.interp(hz,z,l)/L; kr=np.interp(hz,z,r)/R; kl=gaussian_filter1d(kl,1,mode='nearest'); kr=gaussian_filter1d(kr,1,mode='nearest')
    s=np.where(V[:,0]<0,np.interp(V[:,2],hz,kl),np.interp(V[:,2],hz,kr)); V=V.copy(); V[:,0]*=s; return V
