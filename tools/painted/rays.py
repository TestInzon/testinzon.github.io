"""rays.py : light() and hidden() of chunky.py with Embree in batches, for a computer without Blender. Same sums. Usage: import rays (after chunky)."""
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'shim'))
import numpy as np, math, trimesh, chunky as K
from trimesh.ray.ray_pyembree import RayMeshIntersector
TAU,PI=math.tau,math.pi
def caster(V,F):
    import embreex.rtcore_scene as rs
    from embreex.mesh_construction import TriangleMesh
    from embreex import rtcore as rc
    dev=rc.EmbreeDevice(); sc=rs.EmbreeScene(dev); TriangleMesh(sc,np.asarray(V,np.float32)[np.asarray(F)])
    def dist(o,d,far): r=sc.run(np.asarray(o,np.float32),np.asarray(d,np.float32),query='DISTANCE'); r=np.asarray(r,float); return np.where(r<far,r,np.inf)
    dist.keep=(dev,sc); return dist
def frame(N): u=np.where(np.abs(N[:,1:2])<.9,[[0,1.,0]],[[1.,0,0]]); a=np.cross(u,N); a/=np.linalg.norm(a,axis=1,keepdims=True)+1e-12; return a,np.cross(N,a)
def hemi(n,g=1.): Z=1-(np.arange(n)+.5)/n*g; ph=np.arange(n)*(3-5**.5)*PI; return np.stack([np.sqrt(1-Z*Z)*np.cos(ph),np.sqrt(1-Z*Z)*np.sin(ph),Z],1)

def light(P,N,F,rays,sun,at=None): # at: where the shape itself stands, if the points asked for were pulled a little inward (build(pull=) in chunky.py)
    k=np.concatenate([np.round(P,2),np.round(N,1)],1); _,first,back=np.unique(k,axis=0,return_index=True,return_inverse=True); back=back.ravel(); n0=len(P); cast=caster(np.concatenate([P if at is None else at,[(-40,0,-40),(40,0,-40),(40,0,40),(-40,0,40)]]),np.concatenate([F,[(n0,n0+2,n0+1),(n0,n0+3,n0+2)]]))
    p,n=P[first],N[first]; a,b=frame(n); s=np.zeros(len(p)); W=np.zeros(len(p))
    for x,y,z in hemi(rays): q=x*a+y*b+z*n; g=np.maximum(z*np.where(q[:,1]>0,.55+.45*q[:,1],.35),.02); h=cast(p+n*.012,q,6.); s+=np.where(np.isfinite(h),g*np.minimum(1,np.where(np.isfinite(h),h,1)/2.2)**.8*.75,g); W+=g
    vis=np.zeros((len(p),8))
    for j in range(8):
        d=np.array((math.sin(j*TAU/8)*math.cos(sun),math.sin(sun),math.cos(j*TAU/8)*math.cos(sun))); on=n@d>-.12
        for q in ((0,0,0),(.13,.05,-.08),(-.10,-.13,.10),(.08,-.09,.13),(-.13,.10,-.08)): e=d+np.array(q); e/=np.linalg.norm(e); vis[:,j]+=np.where(on,~np.isfinite(cast(p+n*.03,np.tile(e,(len(p),1)),30.)),0)/5
    return (s/W)[back],vis[back]
def hidden(kit):
    n=0;F=[]; V=np.concatenate([p['V'] for p in kit])
    for p in kit: F.append(p['F']+n); n+=len(p['V'])
    F=np.concatenate(F); cast=caster(V,F); T=V[F]; c=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); l=np.linalg.norm(c,axis=1); ok=l>.05; test=np.nonzero((l>=1e-9)&~ok)[0]; nn=c/np.maximum(l,1e-12)[:,None]; S=hemi(48,.97)
    for w in ((.34,.33,.33),(.94,.03,.03),(.03,.94,.03),(.03,.03,.94),(.49,.49,.02),(.02,.49,.49),(.49,.02,.49)):
        for x,y,z in S:
            t=test[~ok[test]]
            if not len(t): break
            m=nn[t]; a,b=frame(m); q=x*a+y*b+z*m; o=(T[t]*np.array(w)[None,:,None]).sum(1); h=~np.isfinite(cast(o+m*.004,q,30.)); low=(q[:,1]<0)&(o[:,1]+q[:,1]*30<-1.5)&(o[:,1]/np.maximum(-q[:,1],1e-9)<.6); ok[t[h&~low&(o[:,1]>-.02)]]=True
    i=0; print('hidden faces taken out:',len(F)-int(ok.sum()),'left',int(ok.sum()),flush=True)
    for p in kit: m=len(p['F']); k=ok[i:i+m]; i+=m; p['F'],p['E']=p['F'][k],p['E'][k]
    kit[:]=[p for p in kit if len(p['F'])]
K.light=light; K.hidden=hidden
