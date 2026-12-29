"""wk.py : the workshop for accessories. Kit(body, q): q 0 = light model, 1 = full model, 2 = profile picture. Every part is points, faces, an ink
for each face and, for what bends with the body, whose skin it follows. Inks: name -> (colour, stuff, takes the bought colour)."""
from body import *
import math
from scipy.spatial import cKDTree
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
mix=lambda a,b,t:a+(b-a)*t
side=lambda a:np.abs(((np.asarray(a,float)+180)%360+360)%360-180)
def T(x=0,y=0,z=0): m=np.eye(4); m[:3,3]=x,y,z; return m
def S(x=1,y=None,z=None): return np.diag([x,x if y is None else y,x if z is None else z,1.])
def R(ax,d):
    c,s=math.cos(d*D),math.sin(d*D); m=np.eye(4); i,j=dict(x=(1,2),y=(2,0),z=(0,1))[ax]; m[i,i]=c; m[j,j]=c; m[i,j]=-s; m[j,i]=s; return m
def ap(m,V): return V@m[:3,:3].T+m[:3,3]
def spline(P,n,closed=False):
    from scipy.interpolate import CubicSpline
    P=np.asarray(P,float); P=np.r_[P,P[:1]] if closed else P; t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; u=np.linspace(0,t[-1],n+1)[:-1] if closed else np.linspace(0,t[-1],n); return CubicSpline(t,P,bc_type='periodic' if closed else 'not-a-knot')(u)
def grid(n,m,wrap=False,capped=False):
    I=np.arange(n*m).reshape(n,m); J=np.roll(I,-1,1) if wrap else I[:,1:]; I0=I if wrap else I[:,:-1]; return np.stack([I0[:-1],J[:-1],J[1:],I0[1:]],-1).reshape(-1,4)
HIGH=[0.,1.]      # in the profile picture a long neck leaves no room below: a pendant hangs that much higher there, and is that much smaller (world() in pieces_world.py)
def lie(f,a,y0,y1,out,roll=0.):
    """where a pendant hangs: from height y0 down to y1 it lies along the skin, no point of it nearer than out; +y up, +z away"""
    y0,y1=y0+HIGH[0],y1+HIGH[0]; ys=np.linspace(y0,y1,9); r=f.r(np.full(9,a),ys); t=(ys-y0)/(y1-y0); k=(r[-1]-r[0]); r0=r[0]+max(0,(r-(r[0]+k*t)).max())+out; A=f.p(a,r0,y0); B=f.p(a,r0+k,y1); y=nrm(A-B); z=f.p(a,r0+1,y0)-A; z=nrm(z-(z@y)*y); m=np.eye(4); m[:3,:3]=np.c_[np.cross(y,z),y,z]; m[:3,3]=A; return m@R('z',roll)@S(HIGH[1])
LITE=[False]      # a light model is being made
class Kit:
    def __init__(s,b,q): s.b,s.q=b,q; LITE[0]=q==0; s.parts=[]; s.inks={}; s.anchor=None; s.bone='head'; s.crest=None; s.thick=0; s.cord=1.; s.thrift=False      # thrift: hundreds of petals, each as plain as can be in the light version
    def n(s,k,lite=None,face=None): return int([lite or max(4,round(k*.5)),k,face or k*3][s.q])
    def ink(s,name,col,stuff='cloth',dye=False): s.inks[name]=(col,stuff,dye); return name
    def add(s,V,F,ink,soft=42,follow=None,flip=False):
        """ink: one name or one for each face. soft: edges sharper than this many degrees stay crisp. follow: None = moves with the piece's bone, 'skin' = every point follows the skin beside it, a point = all of it follows the skin there"""
        V=np.asarray(V,float); F=np.asarray(F,int); F=np.c_[F,F[:,-1]] if F.shape[1]==3 else F; F=F[:,::-1] if flip else F
        e=np.sort(np.c_[F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]].reshape(-1,2),1); e=e[e[:,0]!=e[:,1]]; c=np.unique(e[:,0]*len(V)+e[:,1],return_counts=True)[1]
        if len(c) and (c==2).mean()>.97:      # a closed part always looks outwards, whichever way it was drawn
            q=V-V.mean(0); vol=np.einsum('ij,ij->i',q[F[:,0]],np.cross(q[F[:,1]],q[F[:,2]])+np.cross(q[F[:,2]],q[F[:,3]])).sum(); F=F[:,::-1] if vol<0 else F
        fi=np.full(len(F),ink,object) if isinstance(ink,str) else np.asarray(ink,object); s.parts.append(dict(V=V,F=F,ink=fi,soft=soft,follow=s.anchor if follow is None else follow)); return s.parts[-1]
    # ---- shapes ----
    def rows(s,rows,n,wrap=True,soft=42,follow=None,flip=False):
        """a skin over rows: each (f(u) -> points, ink); the ink of a row colours the strip up to the next one"""
        u=np.arange(n)/n if wrap else np.linspace(0,1,n+1); V=np.concatenate([r[0](u) for r in rows]); m=len(u); F=grid(len(rows),m,wrap); k=n; ink=np.concatenate([np.full(k,r[1],object) for r in rows[:-1]]); return s.add(V,F,ink,soft,follow,flip)
    def tube(s,P,r,ink,k=8,closed=False,flat=1.,up=None,soft=60,follow=None,stripe=None):
        P=np.asarray(P,float); r=np.broadcast_to(np.asarray(r,float)*s.cord,(len(P),)); go=np.r_[True,np.linalg.norm(np.diff(P,axis=0),axis=1)>1e-6]
        if not go.all(): P,r=P[go],r[go]; up=up[go] if up is not None and np.ndim(up)==2 else up
        n=len(P); t=nrm(np.roll(P,-1,0)-np.roll(P,1,0)) if closed else nrm(np.gradient(P,axis=0))
        if up is not None: u=nrm(np.cross(t,np.broadcast_to(up,t.shape))); w=np.cross(u,t)      # w = the way 'up' looks
        else:
            u=np.zeros_like(P); v=np.cross(t[0],[0.31,1,.17]); u[0]=nrm(v)
            for i in range(1,n): v=u[i-1]-(u[i-1]@t[i])*t[i]; u[i]=v/np.linalg.norm(v)
            if closed:      # share out the twist
                e=math.atan2(np.cross(u[-1],u[0])@t[0],u[-1]@u[0]); w=np.cross(t,u); a=np.linspace(0,e,n); u=u*np.cos(a)[:,None]+w*np.sin(a)[:,None]
            w=np.cross(t,u)
        a=np.linspace(0,2*np.pi,k,endpoint=False); V=(P[:,None]+r[:,None,None]*(np.cos(a)[None,:,None]*u[:,None]+flat*np.sin(a)[None,:,None]*w[:,None]))
        if closed: V=np.concatenate([V,V[:1]]); 
        F=grid(len(V),k,True); V=V.reshape(-1,3); fi=ink if stripe is None else np.repeat([stripe((i+.5)/(len(V)//k-1)) for i in range(len(V)//k-1)],k)
        if closed: F=F%(n*k); V=V[:n*k]
        else: V=np.r_[V,P[:1],P[-1:]]; a0=np.arange(k); m=(n-1)*k; F=np.r_[F,np.c_[a0,np.full(k,n*k),(a0+1)%k,(a0+1)%k][:,[0,1,2,2]],np.c_[m+a0,m+(a0+1)%k,np.full(k,n*k+1),np.full(k,n*k+1)]]; fi=fi if isinstance(fi,str) else np.r_[fi,[fi[0]]*k,[fi[-1]]*k]
        return s.add(V,F[:,::-1] if up is None else F,fi,soft,follow)
    def lathe(s,prof,m,ink,k=24,soft=38,follow=None,squash=1.):
        """turned round y: (radius, height) from the bottom up, outside on the right"""
        p=np.asarray(prof,float); k=s.n(k); a=np.linspace(0,2*np.pi,k,endpoint=False); V=np.stack([np.outer(p[:,0],np.sin(a)),np.repeat(p[:,1:2],k,1),np.outer(p[:,0],np.cos(a))*squash],-1).reshape(-1,3); fi=ink if isinstance(ink,str) else np.repeat(ink,k); return s.add(ap(m,V),grid(len(p),k,True),fi,soft,follow)
    def ball(s,m,r,ink,k=14,follow=None,soft=80):
        k=s.n(k,max(6,k//2)); h=max(4,k*2//3); t=np.linspace(-90,90,h+1)*D; return s.lathe_(np.c_[np.cos(t)*r,np.sin(t)*r],m,ink,k,soft,follow)
    def lathe_(s,p,m,ink,k,soft,follow): a=np.linspace(0,2*np.pi,k,endpoint=False); V=np.stack([np.outer(p[:,0],np.sin(a)),np.repeat(p[:,1:2],k,1),np.outer(p[:,0],np.cos(a))],-1).reshape(-1,3); return s.add(ap(m,V),grid(len(p),k,True),ink,soft,follow)
    def slab(s,out,m,d,ink,r=.006,back=None,follow=None,soft=30,hole=None):
        """a flat thing cut out along an outline (n,2), d thick, edges rounded by r; lies in x,y and looks along +z"""
        o=np.asarray(out,float); area=.5*np.sum(o[:,0]*np.roll(o[:,1],-1)-np.roll(o[:,0],-1)*o[:,1]); o=o if area>0 else o[::-1]; n=len(o); t=nrm(np.roll(o,-1,0)-np.roll(o,1,0)); no=np.c_[t[:,1],-t[:,0]]; L=[(-d/2,r),(-d/2+r*.3,r*.3),(-d/2+r,0),(d/2-r,0),(d/2-r*.3,r*.3),(d/2,r)] if s.q else [(-d/2,r),(-d/2+r,0),(d/2-r,0),(d/2,r)]
        V=np.concatenate([np.c_[o-no*i,np.full(n,z)] for z,i in L]); F=grid(len(L),n,True); from mathutils.geometry import tessellate_polygon; k=len(L)-1; cap=np.array(tessellate_polygon([[Vector((x,y,0)) for x,y in o-no*r]]),int); w=V[cap]; e1,e2=(w[:,1]-w[:,0])[:,:2],(w[:,2]-w[:,0])[:,:2]; ar=e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0]; cap=np.where((ar>0)[:,None],cap,cap[:,::-1])
        full=o-no*r; full=abs(.5*np.sum(full[:,0]*np.roll(full[:,1],-1)-np.roll(full[:,0],-1)*full[:,1])); assert abs(np.abs(ar).sum()/2-full)<.1*full, 'an outline that crosses itself: %.2f of it is filled'%(np.abs(ar).sum()/2/full)
        F=np.r_[F,np.c_[cap,cap[:,2]]+k*n,np.c_[cap[:,::-1],cap[:,0]]]; ink_=[ink]*(k*n+len(cap))+[back or ink]*len(cap); return s.add(ap(m,V),F,np.array(ink_,object),soft,follow)
    def box(s,m,x,y,z,ink,r=.008,follow=None):
        if s.q==0: r=min(r,min(x,y)*.3)      # a light corner is a single cut: a wide one would cross itself
        e=np.array([(1,1),(-1,1),(-1,-1),(1,-1)]); c=[]; k=3 if s.q==1 else 6 if s.q==2 else 2
        for i,(a,b) in enumerate(e): t=(np.linspace(0,90,k)+i*90)*D; c+=list(np.c_[a*(x/2-r)+np.cos(t)*r,b*(y/2-r)+np.sin(t)*r])
        return s.slab(c,m,z,ink,min(r,z*.45),follow=follow)
    def blade(s,m,L,w,ink,bend=0.,tip=.5,cup=.3,thick=.12,k=(8,7),follow=None,wave=0.,vein=None):
        """a petal, a leaf: a soft solid from the middle along +y; w half its width, tip how pointed, bend how far its end curls to +z"""
        a,b=[s.n(x,max(4,x//2+1),x*2) for x in k]; a,b=(3,2) if s.thrift and s.q==0 else (a,b); t=np.linspace(0,1,a+1); u=np.linspace(0,2*np.pi,b*2,endpoint=False); W=w*np.sin(np.pi*np.clip(t,.0,1)**(.75+.25*tip))**(.55+.4*tip)*(1-0*t); W[0]=w*.22; W[-1]=w*.03
        x=np.cos(u)[None]*W[:,None]; z=np.sin(u)[None]*W[:,None]*thick+bend*(t**2)[:,None]+cup*x**2/w+wave*w*np.sin(t*9)[:,None]*np.abs(np.cos(u))[None]; y=np.repeat(t[:,None]*L,len(u),1); return s.add(ap(m,np.stack([x,y,z],-1).reshape(-1,3)),grid(a+1,len(u),True)[:,::-1],ink,85,follow)
    def flower(s,m,r,ink,n=5,w=.30,core='core',cr=.2,bend=.12,cup=.3,tip=.0,follow=None,k=(6,5),core_h=.7):
        for i in range(n): s.blade(m@R('z',360*i/n)@T(0,r*.05,0),r*.96,r*w,ink,bend*r,tip,cup,k=k,follow=follow)
        s.ball(m@T(0,0,r*.10)@S(1,1,core_h),r*cr,core,10,follow)
    def field(s,fn,lo,hi,h,ink,ratio=None,follow=None,soft=70,m=None,relax=2):
        """a melted shape: fn(points) < 0 inside. ink: a name, or a function of the faces' middles"""
        import sys; sys.path.insert(0,HERE); from surfnets import surfnets
        h=h*[1.35,1.,.6][s.q]; ax=[np.arange(a-2*h,b+2.5*h,h) for a,b in zip(lo,hi)]; G=np.stack(np.meshgrid(*ax,indexing='ij'),-1); g=fn(G.reshape(-1,3)).reshape(G.shape[:3]); V,Q=surfnets(g,h,[a[0] for a in ax])
        for _ in range(3):      # onto the surface itself
            e=h*.2; d=np.stack([fn(V+np.eye(3)[i]*e)-fn(V-np.eye(3)[i]*e) for i in range(3)],1)/(2*e); V=V-d*(fn(V)/np.maximum((d**2).sum(1),1e-6))[:,None].clip(-h,h)
        ks=[.30,.55,1.][s.q] if ratio is None else ratio[s.q]
        if ks<1: V,Q=decimate(V,Q,ks)
        fi=ink if isinstance(ink,str) else np.array(ink(V[Q].mean(1)),object); return s.add(V if m is None else ap(m,V),Q,fi,soft,follow)
    # ---- cloth that is the body's own skin, pushed out ----
    def skin(s,area='body'):
        """the body's surface with what each point follows: V, N, F, J, W, arm (how much a point belongs to an arm)"""
        b=s.b
        if b.kind=='face': V,N,F=b.P,b.N,b.F; F=np.r_[F[:,[0,1,2]],F[:,[0,2,3]]] if F.shape[1]==4 else F; return dict(V=V,N=N,F=F,J=np.zeros((len(V),4),int),W=np.zeros((len(V),4)),arm=b.armf(V) if hasattr(b,'armf') else np.zeros(len(V)))
        g=b.g; ix,F=weld(g['P'],g['F']); keep=(b.whead[ix][F].mean(1)<.5); F=F[keep&(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]; lab=comps(len(ix),F); F=F[lab[F[:,0]]==np.bincount(lab[F[:,0]]).argmax()]; V=g['P'][ix]; return dict(V=V,N=vnormals(V,F),F=F,J=g['J'][ix],W=g['W'][ix],arm=b.warm[ix])
def decimate(V,F,ratio):
    m=bpy.data.meshes.new('d'); m.from_pydata(V.tolist(),[],F.tolist()); o=bpy.data.objects.new('d',m); bpy.context.scene.collection.objects.link(o); d=o.modifiers.new('d','DECIMATE'); d.ratio=ratio; d.use_collapse_triangulate=True; e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V=np.array([v.co[:] for v in e.vertices]); e.calc_loop_triangles(); F=np.array([t.vertices[:] for t in e.loop_triangles]); bpy.data.objects.remove(o,do_unlink=True); return V,F
def cut(M,f,ink=None):
    """the part of a skin where f (one number a point) > 0, with a clean edge along f = 0"""
    V,F=M['V'],M['F']; k=(f[F]>0).sum(1); keep=[F[k==3]]; ids=[np.where(k==3)[0]]; A={q:[M[q]] for q in ('V','N','J','W','arm') if q in M}; fs=[f]; n=len(V); new={}
    def mid(i,j):
        q=(min(i,j),max(i,j))
        if q not in new:
            t=f[i]/(f[i]-f[j]); new[q]=(n+len(new),i,j,t)
        return new[q][0]
    tri=[];tid=[]
    for x in np.where((k==1)|(k==2))[0]:
        a=F[x]; p=f[a]>0
        while not (p[0] and not p[2] and (k[x]==1 or p[1])) : a=np.roll(a,-1); p=f[a]>0
        a=[int(v) for v in a]
        if k[x]==1: tri.append([a[0],mid(a[0],a[1]),mid(a[0],a[2])]); tid.append(x)
        else: u,v=mid(a[1],a[2]),mid(a[0],a[2]); tri+=[[a[0],a[1],u],[a[0],u,v]]; tid+=[x,x]
    if new:
        L=sorted(new.values()); I=np.array([l[1] for l in L]); J=np.array([l[2] for l in L]); t=np.array([l[3] for l in L]); near=np.where(t<.5,I,J)
        for q in A: A[q].append(M[q][near] if q=='J' or q=='W' else M[q][I]*(1-t).reshape((-1,)+(1,)*(M[q].ndim-1))+M[q][J]*t.reshape((-1,)+(1,)*(M[q].ndim-1)))
    out={q:np.concatenate(v) for q,v in A.items()}; out['N']=nrm(out['N']); out['F']=np.concatenate([keep[0],np.array(tri,int).reshape(-1,3)]); src=np.concatenate([ids[0],np.array(tid,int)])
    if 'ink' in M: out['ink']=M['ink'][src]
    return tidy(out)
def tidy(M):
    u=np.unique(M['F']); r=np.full(len(M['V']),-1); r[u]=np.arange(len(u)); return {k:(r[v] if k=='F' else v if k in('ink','kept') else v[u]) for k,v in M.items()}
def paint(M,f,a,b=None):
    """splits the skin along f = 0 and colours the side f > 0 with ink a, the other with b (None = as it was)"""
    if 'ink' not in M: M=dict(M,ink=np.full(len(M['F']),b,object))
    P=cut(M,f(M['V'],M)); Q=cut(M,-f(M['V'],M)); P['ink'][:]=a
    if b is not None: Q['ink'][:]=b
    n=len(P['V']); o={k:np.concatenate([P[k],Q[k]+n if k=='F' else Q[k]]) for k in P}; k=np.round(o['V']*1e5).astype(np.int64); _,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True); o={q:(inv.ravel()[v] if q=='F' else v if q=='ink' else v[ix]) for q,v in o.items()}; ok=(o['F'][:,0]!=o['F'][:,1])&(o['F'][:,1]!=o['F'][:,2])&(o['F'][:,0]!=o['F'][:,2]); o['F'],o['ink']=o['F'][ok],o['ink'][ok]; return o
def lighten(M,most):
    """a cloth for the light models: fewer faces, its edges and the lines between two colours keep their points"""
    V,F=M['V'],M['F']; ik=M['ink'] if 'ink' in M else np.zeros(len(F),int); e=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); fi=np.tile(np.arange(len(F)),3); key=e[:,0]*len(V)+e[:,1]; o=np.argsort(key,kind='stable'); k=key[o]; E=e[o]; I=np.unique(ik,return_inverse=True)[1].ravel()[fi][o]; same=np.r_[k[1:]==k[:-1],False]; prev=np.r_[False,same[:-1]]; edge=~same&~prev; seam=same&np.r_[I[1:]!=I[:-1],False]; keep=np.unique(E[edge|seam])
    m=bpy.data.meshes.new('l'); m.from_pydata(V.tolist(),[],F.tolist()); ob=bpy.data.objects.new('l',m); bpy.context.scene.collection.objects.link(ob); g=ob.vertex_groups.new(name='keep'); g.add([int(i) for i in np.setdiff1d(np.arange(len(V)),keep)],0.,'REPLACE'); g.add([int(i) for i in keep],1.,'REPLACE'); d=ob.modifiers.new('d','DECIMATE'); d.ratio=most/len(F); d.use_collapse_triangulate=True; d.vertex_group='keep'; d.vertex_group_factor=1000.
    q=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); W=np.array([v.co[:] for v in q.vertices]); q.calc_loop_triangles(); G=np.array([t.vertices[:] for t in q.loop_triangles]); bpy.data.objects.remove(ob,do_unlink=True)
    n=cKDTree(V).query(W)[1]; out={k:M[k][n] for k in M if k not in('V','F','ink')}; out.update(V=W,F=G,N=vnormals(W,G))
    if (out['N']*M['N'][n]).sum()<0: out['N']=-out['N']
    b=BVHTree.FromPolygons(W.tolist(),G.tolist()); need=np.zeros(len(W))      # no point of the skin may look through
    for v,nn in zip(V,M['N']):
        h=b.find_nearest(Vector(v))
        if h[0] is not None: d=float((v-np.array(h[0]))@nn); t=G[h[2]]; need[t]=np.maximum(need[t],d) if d>0 else need[t]
    out['V']=W+out['N']*np.minimum(need*1.15,.03)[:,None]
    if 'ink' in M: out['ink']=M['ink'][cKDTree(V[F].mean(1)).query(W[G].mean(1))[1]]
    return out
def relax(M,it=6,lam=.5):
    from scipy.sparse import coo_matrix,diags
    F=M['F']; n=len(M['V']); e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); A=coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr(); A.data[:]=1; A=diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A; V=M['V'].copy(); N=M['N'].copy(); k=np.sort(e,1); _,iv,c=np.unique(k[:,0]*n+k[:,1],return_inverse=True,return_counts=True); fix=np.unique(e[c[iv.ravel()]==1]); V0=V[fix].copy()
    for _ in range(it): V+=lam*(A@V-V); V[fix]=V0; N+=lam*(A@N-N)      # an edge stays the line it was cut along
    return dict(M,V=V,N=nrm(N))
def wear(K,M,off,ink=None,hem=None,soft=75,inner=.0):
    """puts the cut skin on the body: pushed out by off, with a turned-in edge (hem = the ink of the edge)"""
    if K.q==0 and len(M['F'])>1300 and not M.get('kept'): M=lighten(M,1300)
    V,N,F=M['V'],M['N'],M['F']; o=off(V,M) if callable(off) else np.full(len(V),off); o=np.minimum(o+.004,np.maximum(o,.027)) if K.q==0 else o;      # the light body has fewer points: closer than this it comes through
    U=V+N*o[:,None]; ik=M['ink'] if 'ink' in M else np.full(len(F),ink,object); e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); fe=np.tile(np.arange(len(F)),3); key=np.sort(e,1); _,inv,cnt=np.unique(key[:,0]*len(V)+key[:,1],return_inverse=True,return_counts=True); bd=cnt[inv]==1; E=e[bd]; fe=fe[bd]; n=len(V); I=V+N*inner
    VV=np.concatenate([U,I]); Q=np.c_[E[:,1],E[:,0],E[:,0]+n,E[:,1]+n]; p=K.add(VV,np.r_[np.c_[F,F[:,2]],Q],np.r_[ik,np.full(len(Q),hem,object) if hem else ik[fe]],soft); p['J']=np.r_[M['J'],M['J']]; p['W']=np.r_[M['W'],M['W']]; p['edge']=(U,E); return p
