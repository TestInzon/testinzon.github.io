"""chunky.py : the workshop for the village's painted houses (13pages/style-check.md).
Everything is a thick shape with soft bevelled edges. A part keeps: points, faces, what it is made of, its colour, and which faces are bevels ("edge": painted lighter).
Out of it come, point by point: a soft normal (big faces count more), where the shared brush strokes lie on it (uv, metres), its colour, how much sky it sees (ao) and from which of
eight sides the sun reaches it (sun), so a house can be turned any way and still throws its own shade."""
import sys,os,math,json,numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','places')); sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),"shim")); import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
PI,TAU,HP=math.pi,math.pi*2,math.pi/2
WOOD,PLASTER,TILE,STONE,PLAIN,GLASS,LEAF,GOLD=range(8)
LOD=0 # 0: from close by, on strong devices. 1: from close by on weak ones, and from a little way off. 2: from far. The same house each time: its shapes lose bevels first, then parts, never their colour
def lod(n): global LOD; LOD=n
def hard(L): # flat faces, each with points of its own: [(points, edge)]
    V=[];F=[];E=[]
    for P,e in L: n=len(V); V+=[tuple(p) for p in P]; F+=[(n,n+i,n+i+1) for i in range(1,len(P)-1)]; E+=[e]*(len(P)-2)
    return np.array(V,float),np.array(F),np.array(E,float)
def R(n): x=math.sin(n*127.1+311.7)*43758.5453; return x-math.floor(x)
def J(n): return 2*R(n)-1
def hexc(c): v=np.array([int(c[i:i+2],16)/255 for i in (1,3,5)]); return np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)
def M(p=(0,0,0),r=(0,0,0),s=(1,1,1)): # turned round x, then y, then z of its own
    if not hasattr(s,'__len__'): s=(s,)*3
    cx,sx,cy,sy,cz,sz=math.cos(r[0]),math.sin(r[0]),math.cos(r[1]),math.sin(r[1]),math.cos(r[2]),math.sin(r[2])
    X=np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]]); Y=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]]); Z=np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]]); m=np.eye(4); m[:3,:3]=Y @ X@Z @ np.diag(s); m[:3,3]=p; return m
def basis(o,x,y,z): m=np.eye(4); m[:3,0],m[:3,1],m[:3,2],m[:3,3]=x,y,z,o; return m
def unit(v): v=np.asarray(v,float); return v/(np.linalg.norm(v)+1e-12)
class Kit(list):
    def add(s,sh,mat,col,m=None,**o):
        if not len(sh[1]): return s
        V,F,E=np.asarray(sh[0],float),np.asarray(sh[1],int).reshape(-1,3),np.asarray(sh[2],float); L=V.copy()
        if m is not None:
            V=V@m[:3,:3].T+m[:3,3]
            if np.linalg.det(m[:3,:3])<0: F=F[:,::-1]
        s.append(dict(V=V,F=F,E=E,L=L,mat=mat,col=col,uv=sh[3] if len(sh)>3 else None,**o)); return s
    def put(s,k,m=None,**o):
        for p in k:
            q=dict(p,**o); 
            if m is not None:
                q['V']=p['V']@m[:3,:3].T+m[:3,3]
                if np.linalg.det(m[:3,:3])<0: q['F']=p['F'][:,::-1]
            s.append(q)
        return s
    def bend(s,f): # everything bent as one
        for p in s: p['V']=f(p['V'])
        return s
# ---- shapes: (points, faces, edge) ----
def box(w,h,d,c=.035,back=True):
    if LOD:
        x,y,z=w/2,h/2,d/2; Q=[([(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)],0)]
        if not back and min(w,h)<.06: return hard(Q)
        Q+=[([(x,-y,z),(x,-y,-z),(x,y,-z),(x,y,z)],0),([(-x,-y,-z),(-x,-y,z),(-x,y,z),(-x,y,-z)],0),([(-x,y,z),(x,y,z),(x,y,-z),(-x,y,-z)],.6)]
        if LOD==1 or h>.4: Q+=[([(-x,-y,-z),(x,-y,-z),(x,-y,z),(-x,-y,z)],0)]+([([(x,-y,-z),(-x,-y,-z),(-x,y,-z),(x,y,-z)],0)] if back else [])
        return hard(Q)
    c=min(c,w*.42,h*.42,d*.42); e=np.array([w,h,d])/2; V=[];at={}
    for ax in range(3):
        for s in (1,-1):
            for a in (1,-1):
                for b in (1,-1): p=np.zeros(3); p[ax]=s*e[ax]; i,j=(ax+1)%3,(ax+2)%3; p[i]=a*(e[i]-c); p[j]=b*(e[j]-c); at[ax,s,a,b]=len(V); V.append(p)
    F=[];E=[]; q=lambda k,a,b,c,d:(F.extend([(a,b,c),(a,c,d)]),E.extend([k,k]))
    for ax in range(3):
        for s in (1,-1): L=[at[ax,s,1,1],at[ax,s,-1,1],at[ax,s,-1,-1],at[ax,s,1,-1]]; q(0,*(L if s>0 else L[::-1])) if back or (ax,s)!=(2,-1) else None
    for ax in range(3):
        i=(ax+1)%3
        for s in (1,-1):
            for a in (1,-1):
                if not back and ((ax,s)==(2,-1) or (i,a)==(2,-1)): continue
                p=[at[ax,s,a,1],at[ax,s,a,-1],at[i,a,-1,s],at[i,a,1,s]]; q(1,*(p if s*a>0 else p[::-1]))
    for x in (1,-1):
        for y in (1,-1):
            for z in (1,-1):
                if not back and z<0: continue
                t=(at[0,x,y,z],at[1,y,z,x],at[2,z,x,y]); F.append(t if x*y*z>0 else t[::-1]); E.append(1)
    return np.array(V),np.array(F),np.array(E)
def tri(P):
    from mathutils.geometry import tessellate_polygon
    o=[]
    for a,b,c in tessellate_polygon([[Vector((*p,0)) for p in P]]): u,v=P[b]-P[a],P[c]-P[a]; o.append((a,b,c) if u[0]*v[1]-u[1]*v[0]>0 else (a,c,b))
    return o
def inset(P,c):
    n=len(P); e=[]
    for i in range(n): a,b=unit(P[i]-P[i-1]),unit(P[(i+1)%n]-P[i]); q=np.array([-(a[1]+b[1]),a[0]+b[0]]); q=q/max(1e-6,np.linalg.norm(q)); k=max(.45,-a[1]*q[0]+a[0]*q[1]); e.append(P[i]+q*c/k)
    return np.array(e)
def slab(P,d,c=.03,dome=0): # an outline (x, y) turning left, d thick, its front edge bevelled; open behind. dome: its middle stands out
    P=np.array(P,float); n=len(P)
    if LOD: # front and sides, no bevel
        f=tri(P); V=[(*p,d) for p in P]; F=list(f); E=[0]*len(f)
        for i in range(n): j=(i+1)%n; k=len(V); V+=[(*P[i],d),(*P[i],0),(*P[j],0),(*P[j],d)]; F+=[(k,k+1,k+2),(k,k+2,k+3)]; E+=[.5]*2
        return np.array(V,float),np.array(F),np.array(E,float)
    e=inset(P,c); V=[(*p,d) for p in e]+[(*p,d-c) for p in P]+[(*p,0) for p in P]; F=[];E=[]
    if dome: V.append((*e.mean(0),d+dome)); F+=[(i,(i+1)%n,3*n) for i in range(n)]
    else: F+=tri(e)
    E+=[0]*len(F)
    for i in range(n):
        j=(i+1)%n
        for a,k in ((0,1),(n,0)): F+=[(a+i,a+n+i,a+n+j),(a+i,a+n+j,a+j)]; E+=[k,k]
    return np.array(V),np.array(F),np.array(E)
def sweep(P,w,d,c=.035,up=(0,0,1),caps=True,wide=None): # a squared timber along a path; w across, d along `up`; its corners bevelled. wide(t): how its width changes
    P=np.array(P,float); W0=len(P)
    ring=W0>4 and np.allclose(P[1],P[-1]); 
    if LOD==2 and ring: P=P if W0<14 else np.concatenate([P[:-2][::2],P[:-2][::2][:2]])
    elif LOD and W0>3 and not ring: ix=np.unique(np.round(np.linspace(0,W0-1,max(2 if W0<6 else 5,(W0+1)//2 if LOD==1 else (W0+2)//3))).astype(int)); f0=up; P=P[ix]; up=(lambda i:f0(ix[i])) if callable(f0) else f0
    n=len(P); V=[];uv=[]; c=0 if LOD else c
    for i in range(n):
        t=unit(P[min(n-1,i+1)]-P[max(0,i-1)]); u=np.asarray(up(i) if callable(up) else up,float); u=unit(u if abs(unit(u)@t)<.995 else (0,1,.01) if abs(t[1])<.9 else (1,0,.01)); u=unit(u-t*(u@t)); s=np.cross(u,t); k=wide(i/(n-1)) if wide else 1; a,b=w/2*k,d/2
        # at a bend the timber keeps its thickness
        if 0<i<n-1: q=unit(P[i+1]-P[i]); a=a/max(.5,abs(t@q))
        if LOD: 
            for x,y in ((a,-b),(a,b),(a,b),(-a,b),(-a,b),(-a,-b),(-a,-b),(a,-b)): V.append(P[i]+s*x+u*y)
            continue
        S=[(a,-b+c),(a,b-c),(a-c,b),(-a+c,b),(-a,b-c),(-a,-b+c),(-a+c,-b),(a-c,-b)]
        for x,y in S: V.append(P[i]+s*x+u*y)
    F=[];E=[]
    if LOD:
        for i in range(n-1):
            for k in range(4): a,b=i*8+k*2,i*8+k*2+1; F+=[(a,b,b+8),(a,b+8,a+8)]; E+=[0,0]
        if caps:
            for i,g in ((0,1),(n-1,-1)): m=len(V); V+=[V[i*8+k] for k in (0,1,3,5)]; f=[(m,m+2,m+1),(m,m+3,m+2)]; F+=[t[::-1] if g<0 else t for t in f]; E+=[0,0]
        return np.array(V),np.array(F),np.array(E,float)
    for i in range(n-1):
        for k in range(8): a,b=i*8+k,i*8+(k+1)%8; F+=[(a,b,b+8),(a,b+8,a+8)]; e=k%2; E+=[e,e]
    V=np.array(V)
    if caps:
        for i,s in ((0,1),(n-1,-1)):
            t=unit(P[1]-P[0]) if i==0 else unit(P[-1]-P[-2]); m=len(V); ring=V[i*8:i*8+8]; mid=ring.mean(0); q=mid+(ring-mid)*(1-c/(min(w,d)/2)*.8)+(-t*c if i==0 else t*c); V=np.concatenate([V,q])
            for k in range(8): a,b=i*8+k,i*8+(k+1)%8; f=[(a,m+k,m+(k+1)%8),(a,m+(k+1)%8,b)]; F+=f if s>0 else [g[::-1] for g in f]; E+=[1,1]
            for k in range(1,7): f=(m,m+k+1,m+k); F.append(f if s>0 else f[::-1]); E.append(0)
    return V,np.array(F),np.array(E)
def lathe(prof,n=16,edge=(),a0=0,a1=TAU): # [(r, y)] from the bottom up; edge: numbers of the bands that are bevels
    n=max(5,round(n*(1,.6,.4)[LOD])); full=abs(a1-a0-TAU)<1e-6; k=n if full else n+1; A=[a0+(a1-a0)*i/n for i in range(k)]; V=[(r*math.sin(a),y,r*math.cos(a)) for r,y in prof for a in A]; F=[];E=[]
    for i in range(len(prof)-1):
        for j in range(n):
            a,b=i*k+j,i*k+(j+1)%k; e=1 if i in edge else 0
            if prof[i][0]>1e-5: F.append((a,b,b+k)); E.append(e)
            if prof[i+1][0]>1e-5: F.append((a,b+k,a+k)); E.append(e)
    return np.array(V),np.array(F),np.array(E)
def tube(P,r,n=7,r1=None):
    if LOD: P=[P[i] for i in np.unique(np.linspace(0,len(P)-1,max(2,len(P)//2)).astype(int))]; n=4 if LOD==1 else 3
    P=np.array(P,float); N=len(P); r1=r if r1 is None else r1; V=[];u=None
    for i,p in enumerate(P):
        t=unit(P[min(N-1,i+1)]-P[max(0,i-1)]); u=(np.array([0,1.,0]) if abs(t[1])<.9 else np.array([1.,0,0])) if u is None else u; s=unit(np.cross(t,u)); u=np.cross(s,t); q=r+(r1-r)*i/(N-1)
        for k in range(n): a=TAU*k/n; V.append(p+(s*math.cos(a)+u*math.sin(a))*q)
    F=[]
    for i in range(N-1):
        for k in range(n): a,b=i*n+k,i*n+(k+1)%n; F+=[(a,a+n,b),(b,a+n,b+n)]
    for i,s in ((0,-1),(N-1,1)): c=len(V); V.append(P[i]); F+=[(c,i*n+(k+1)%n,i*n+k)[::s] for k in range(n)]
    return np.array(V),np.array(F),np.zeros(len(F))
def ball(r=1,n=9,m=6): m=(m,4,3)[LOD]; return lathe([(math.sin(PI*i/m)*r if 0<i<m else 0,-math.cos(PI*i/m)*r) for i in range(m+1)],n)
def sheet(nx,ny,f): # f(u,v): a point; seen from where u x v points
    if LOD: q=(1,.45,.2)[LOD]; nx,ny=max(1,round(nx*q)),max(1,round(ny*q))
    V=np.array([f(i/nx,j/ny) for i in range(nx+1) for j in range(ny+1)],float); F=[]
    for i in range(nx):
        for j in range(ny): a=i*(ny+1)+j; b=a+ny+1; F+=[(a,b,b+1),(a,b+1,a+1)]
    return V,np.array(F),np.zeros(len(F))
def flip(s): return (s[0],np.asarray(s[1])[:,::-1],*s[2:])
def arc(w,h,rise,n=9,y0=0): # an opening with a round head: outline turning left, from the lower left
    a=np.linspace(0,PI,n); return [(-w/2,y0),(w/2,y0)]+[(math.cos(t)*w/2,y0+h-rise+math.sin(t)*rise) for t in a]
# ---- out: points with all they need ----
UVM={WOOD:1.6,PLASTER:3.2,TILE:1.3,STONE:1.8,PLAIN:2.,GLASS:2.,LEAF:1.5,GOLD:1.4} # metres that the shared picture covers
def build(kit,rays=72,seed=1,sun=.72,cull=False,pull=0): # pull: big plain faces ask for their light that far (metres) inside their own edge, for the ends of a post stand in the floor and in the beam, where it is dark
    if LOD: small=(0,.05,.17)[LOD]; kit[:]=[p for p in kit if np.ptp(p['V'],axis=0).max()>small]
    apart(kit)
    if cull: hidden(kit)
    P=[];N=[];UV=[];C=[];X=[];F=[];SL=[];n0=0
    for i,p in enumerate(kit):
        V,f,L=p['V'],p['F'],p['L']; n=np.cross(V[f[:,1]]-V[f[:,0]],V[f[:,2]]-V[f[:,0]]); a=np.linalg.norm(n,axis=1); ok=a>1e-9; f,n,a,E=f[ok],n[ok],a[ok],p['E'][ok]
        if not len(f): continue
        # big faces lead: a bevel turns softly from one to the other, the faces themselves stay flat
        vn=np.zeros_like(V); key={}
        for k in range(3): np.add.at(vn,f[:,k],n*(np.where(E>0,.02,1.))[:,None]*a[:,None]**.5)
        vn/=np.maximum(np.linalg.norm(vn,axis=1,keepdims=True),1e-12)
        ln=np.cross(L[f[:,1]]-L[f[:,0]],L[f[:,2]]-L[f[:,0]]); ax=np.abs(ln).argmax(1); size=np.ptp(L,axis=0); grain=int(size.argmax()); sc=UVM[p['mat']]; off=(R(i*3.1+seed),R(i*7.7+seed)); idx={}; g=[]
        for t in range(len(f)):
            r=[]
            for v in f[t]:
                q=(v,ax[t],E[t])
                if q not in idx: idx[q]=len(idx)
                r.append(idx[q])
            g.append(r)
        q=list(idx); vi=np.array([a_[0] for a_ in q]); axx=np.array([a_[1] for a_ in q]); e=np.array([a_[2] for a_ in q]); l=L[vi]; o1,o2=(axx+1)%3,(axx+2)%3; ii=np.arange(len(q)); u,w=l[ii,o1],l[ii,o2]
        if p['mat'] in (WOOD,): sw=o2==grain; u,w=np.where(sw,w,u),np.where(sw,u,w)
        uv=p['uv'][vi] if p['uv'] is not None else np.stack([u,w],1); UV.append(uv/sc+off)
        c=p['col']; c=hexc(c) if isinstance(c,str) else np.asarray(c,float); c=np.tile(c,(len(q),1)) if c.ndim==1 else c[vi]; c=c*(1+p.get('var',.06)*J(i*3.3+seed)); 
        P.append(V[vi]); N.append(vn[vi]); SL.append(np.full(len(q),p.get('slot',0),np.uint8)); C.append(np.clip(c,0,1)); X.append(np.stack([e,np.full(len(q),p['mat'],float)],1)); F.append(np.array(g)+n0); n0+=len(q)
    P,N,UV,C,X,F=(np.concatenate(a) for a in (P,N,UV,C,X,F))
    Q=P
    if pull: c=P[F].mean(1); m=np.zeros_like(P); w=np.zeros(len(P)); [(np.add.at(m,F[:,k],c),np.add.at(w,F[:,k],1)) for k in range(3)]; d=m/np.maximum(w,1)[:,None]-P; l=np.linalg.norm(d,axis=1,keepdims=True); Q=P+d*np.minimum(.45,pull/np.maximum(l,1e-6))
    ao,vis=light(Q,N,F,rays,sun,P)
    return dict(P=P,N=N,UV=UV,C=C,E=X[:,0],K=X[:,1],AO=ao,S=vis,F=F,T=np.concatenate(SL))
def apart(kit,near=.0065,out=.009): # two parts of different colours with a face in one plane: from afar the picture can't tell which is in front and shimmers (the owner at the circuit, 30 Dec 2026). The smaller one is lifted a few millimetres; tests/two-faces.mjs measures it
    for turn in range(8):
        B={}; A=[]
        for i,p in enumerate(kit):
            T=p['V'][p['F']]; n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); a=np.linalg.norm(n,axis=1); A.append(a.sum()/2)
            for f in np.nonzero(a>8e-5)[0]:
                m=n[f]/a[f]; d=float(m@T[f,0]); [B.setdefault((g,*np.floor(m*16+g/2+.25).astype(int).tolist(),math.floor(d/.08+g/2)),[]).append((i,m,d,T[f])) for g in (0,1)]
        C=[np.array(matplotlib_rgb(p['col'])) for p in kit]; hit={}
        for L in B.values():
            for x in range(len(L)):
                i,m,d,T=L[x]; u=T[1]-T[0]; u=u/np.linalg.norm(u); w=np.cross(m,u); P=np.stack([(T-T[0])@u,(T-T[0])@w],1); lo,hi=P.min(0),P.max(0)
                for j,m2,d2,T2 in L[x+1:]:
                    if i==j or abs(d-d2)>.08 or m@m2<.9995 or abs(C[i]-C[j]).sum()<.004 and not (kit[i].get('var',1) or kit[j].get('var',1)): continue
                    Q=np.stack([(T2-T[0])@u,(T2-T[0])@w],1)
                    if (Q.min(0)>hi-1e-4).any() or (Q.max(0)<lo+1e-4).any() or abs(float(((T2-T[0])@m).mean()))>near: continue
                    if common(P,Q)>8e-5: k=(i,j) if A[i]<=A[j] else (j,i); h=hit.setdefault(k[0],[0,m]); h[0]+=1
        for i,(_,m) in hit.items(): kit[i]['V']=kit[i]['V']+m*out*(1+.7*turn+LOD+.17*(i%5))
        if not hit: break
def matplotlib_rgb(c): return [int(c[i:i+2],16)/255 for i in (1,3,5)] if isinstance(c,str) else list(np.asarray(c,float).reshape(-1,3).mean(0))
def common(P,Q): # how much of two triangles lies over each other
    R=[tuple(p) for p in P]; s=np.sign((Q[1][0]-Q[0][0])*(Q[2][1]-Q[0][1])-(Q[1][1]-Q[0][1])*(Q[2][0]-Q[0][0]))
    for i in range(3):
        a,b=Q[i],Q[(i+1)%3]; f=lambda p:s*((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])); O=[]
        for k,p in enumerate(R):
            q=R[(k+1)%len(R)]; u,v=f(p),f(q)
            if u>=0: O.append(p)
            if u*v<0: t=u/(u-v); O.append((p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t))
        R=O
        if len(R)<3: return 0.
    return abs(sum(p[0]*q[1]-p[1]*q[0] for p,q in zip(R,R[1:]+R[:1])))/2
def hidden(kit): # faces nobody can ever see (inside a wall, between two stones) go
    import multiprocessing as mp; global _job,_tree; V=np.concatenate([p['V'] for p in kit]); n=0; F=[]
    for p in kit: F.append(p['F']+n); n+=len(p['V'])
    F=np.concatenate(F); _job=(V,F); _tree=None
    with mp.get_context('fork').Pool(max(1,min(3,os.cpu_count()-1))) as q: ok=np.concatenate(q.map(_seen,np.array_split(np.arange(len(F)),48),chunksize=1))
    i=0; b=len(F)
    for p in kit: m=len(p['F']); k=ok[i:i+m]; i+=m; p['F'],p['E']=p['F'][k],p['E'][k]
    kit[:]=[p for p in kit if len(p['F'])]; print('hidden faces taken out:',b-int(ok.sum()),'left',int(ok.sum()),flush=True)
def _seen(ids):
    global _tree; V,F=_job
    if _tree is None: _tree=BVHTree.FromPolygons(V.tolist(),F.tolist())
    n_=64; Z=1-(np.arange(n_)+.5)/n_*.97; ph=np.arange(n_)*(3-5**.5)*PI; S=np.stack([np.sqrt(1-Z*Z)*np.cos(ph),np.sqrt(1-Z*Z)*np.sin(ph),Z],1); o=np.zeros(len(ids),bool)
    for m,i in enumerate(ids):
        T=V[F[i]]; n=np.cross(T[1]-T[0],T[2]-T[0]); l=np.linalg.norm(n)
        if l<1e-9: continue
        if l>.05: o[m]=True; continue # beds and walls stay: they show through every joint
        n/=l; u=np.array([0,1.,0]) if abs(n[1])<.9 else np.array([1.,0,0]); a=unit(np.cross(u,n)); b=np.cross(n,a); r=(S[:,:1]*a+S[:,1:2]*b+S[:,2:]*n)
        for w in ((.34,.33,.33),(.94,.03,.03),(.03,.94,.03),(.03,.03,.94),(.49,.49,.02),(.02,.49,.49),(.49,.02,.49)):
            c=T[0]*w[0]+T[1]*w[1]+T[2]*w[2]
            if c[1]<-.02 : continue
            c=Vector(c+n*.004)
            for q in r:
                if q[1]<0 and c[1]+q[1]*30<-1.5 and c[1]/-q[1]<.6: continue
                if _tree.ray_cast(c,q,30.)[0] is None: o[m]=True; break
            if o[m]: break
    return o
def light(P,N,F,rays,sun,at=None): # how much sky each point sees, and which of eight suns; shared out over the processors
    import multiprocessing as mp; global _job; k=np.concatenate([np.round(P,2),np.round(N,1)],1); _,first,back=np.unique(k,axis=0,return_index=True,return_inverse=True); back=back.ravel(); _job=(P,N,F,rays,sun,P if at is None else at); parts=np.array_split(first,64)
    with mp.get_context('fork').Pool(max(1,min(3,os.cpu_count()-1))) as p: out=p.map(_light,parts,chunksize=1)
    ao=np.concatenate([o[0] for o in out])[back]; vis=np.concatenate([o[1] for o in out])[back]; return ao,vis
_tree=None
def _light(ids):
    global _tree; P,N,F,rays,sun,at=_job
    if _tree is None or not getattr(light,'on',0):
        light.on=1; n0=len(P); _tree=BVHTree.FromPolygons(np.concatenate([at,[(-40,0,-40),(40,0,-40),(40,0,40),(-40,0,40)]]).tolist(),F.tolist()+[(n0,n0+2,n0+1),(n0,n0+3,n0+2)])
    cast=_tree.ray_cast; ga=(3-5**.5)*PI; Z=1-(np.arange(rays)+.5)/rays; ph=np.arange(rays)*ga; S=np.stack([np.sqrt(1-Z*Z)*np.cos(ph),np.sqrt(1-Z*Z)*np.sin(ph),Z],1); D=[np.array((math.sin(k*TAU/8)*math.cos(sun),math.sin(sun),math.cos(k*TAU/8)*math.cos(sun))) for k in range(8)]; DV=[[Vector(d+np.array(q)).normalized() for q in ((0,0,0),(.13,.05,-.08),(-.10,-.13,.10),(.08,-.09,.13),(-.13,.10,-.08))] for d in D]; ao=np.ones(len(ids)); vis=np.zeros((len(ids),8))
    for m,i in enumerate(ids):
        n=N[i]; u=np.array([0,1.,0]) if abs(n[1])<.9 else np.array([1.,0,0]); a=np.cross(u,n); a/=np.linalg.norm(a)+1e-12; b=np.cross(n,a); r=S[:,:1]*a+S[:,1:2]*b+S[:,2:]*n; w=np.maximum(S[:,2]*np.where(r[:,1]>0,.55+.45*r[:,1],.35),.02); o=Vector(P[i]+n*.012); s=0
        for q,g in zip(r.tolist(),w):
            h=cast(o,q,6.); s+=g if h[0] is None else g*min(1,h[3]/2.2)**.8*.75
        ao[m]=s/w.sum(); o=Vector(P[i]+n*.03)
        for j in range(8):
            if n@D[j]>-.12: vis[m,j]=sum(cast(o,q,30.)[0] is None for q in DV[j])/5
    return ao,vis
def save(d,path): json.dump({k:np.round(v,4).ravel().tolist() if k!='F' else v.ravel().tolist() for k,v in d.items()},open(path,'w'))
