"""After write() run calm.py PLACE once: it takes out light finer than the points can hold (tests/check-v2-places-light.js asks for it).
The workshop for whole places (Impostor's village square and those that follow), in Blender.
A place is one world: the spot itself, the streets out of it, the land around and the mountains behind. Everything is
given the way the game uses it (x right, y up, z towards the viewer) as plain points and faces; Blender's own light
is then worked out once for the night and once for the day and kept in the points, so a phone has no light to work out."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,math,json,gzip,struct,time,numpy as np
from mathutils import Vector
import carkit as K
from carkit import T
from out import delta,planes,walk,high
PI,TAU,HP=math.pi,math.pi*2,math.pi/2
lin=lambda v:np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)
def hexc(c): return lin(np.array([int(c[i:i+2],16)/255 for i in (1,3,5)]))
def rnd(n): x=math.sin(n*127.1+311.7)*43758.5453; return x-math.floor(x)
def smooth(a,b,x): k=np.clip((x-a)/(b-a),0,1); return k*k*(3-2*k)
_G=np.random.default_rng(5).random((64,64))
def noise(x,y): # soft hills, -1 to 1
    x,y=np.asarray(x,float),np.asarray(y,float); i,j=np.floor(x).astype(int),np.floor(y).astype(int); u,v=x-i,y-j; u,v=u*u*(3-2*u),v*v*(3-2*v); g=lambda a,b:_G[a%64,b%64]
    return ((g(i,j)*(1-u)+g(i+1,j)*u)*(1-v)+(g(i,j+1)*(1-u)+g(i+1,j+1)*u)*v)*2-1
def M(pos=(0,0,0),rot=(0,0,0),scl=(1,1,1)):
    if not hasattr(scl,'__len__'): scl=(scl,)*3
    return np.array(T(pos,rot,scl))
# ---- a piece: lists of (points, faces, colour role, options) ----
class Piece(list):
    def add(s,vf,col,m=None,**o):
        V,F=np.asarray(vf[0],float),np.asarray(vf[1],int).reshape(-1,3)
        if m is not None:
            V=V @ m[:3,:3].T+m[:3,3]
            if np.linalg.det(m[:3,:3])<0: F=F[:,::-1]
        s.append((V,F,col,o)); return s
    def put(s,p,m=None,tint=None,**o): # another piece into this one, in its own colours
        for V,F,c,k in p: s.add((V,F),(tint or {}).get(c,c),m,**{**k,**o})
        return s
# ---- shapes. Hard edges have points of their own; everything else is smooth ----
def box(w,h,d,c=.03): # a box with its edges taken off
    c=min(c,w*.45,h*.45,d*.45); e=np.array([w,h,d])/2; V=[];at={}
    for ax in range(3):
        for s in (1,-1):
            for a in (1,-1):
                for b in (1,-1):
                    p=np.zeros(3); p[ax]=s*e[ax]; i,j=(ax+1)%3,(ax+2)%3; p[i]=a*(e[i]-c); p[j]=b*(e[j]-c); at[ax,s,a,b]=len(V); V.append(p)
    F=[]; q=lambda a,b,c,d:F.extend([(a,b,c),(a,c,d)])
    for ax in range(3):
        for s in (1,-1): L=[at[ax,s,1,1],at[ax,s,-1,1],at[ax,s,-1,-1],at[ax,s,1,-1]]; q(*(L if s>0 else L[::-1]))
    # edges between face ax (sign s) and face i=ax+1 (sign a)
    for ax in range(3):
        i=(ax+1)%3
        for s in (1,-1):
            for a in (1,-1):
                # on ax: (a along i, b along j); on i: its first is j=(i+1), its second is ax
                p=[at[ax,s,a,1],at[ax,s,a,-1],at[i,a,-1,s],at[i,a,1,s]]; q(*(p if s*a>0 else p[::-1]))
    for x in (1,-1):
        for y in (1,-1):
            for z in (1,-1): t=(at[0,x,y,z],at[1,y,z,x],at[2,z,x,y]); F.append(t if x*y*z>0 else t[::-1])
    return np.array(V),np.array(F)
def bar(w,h,d,c=.03): # the same against a wall: nothing behind (its front looks along z)
    c=min(c,w*.45,h*.45,d*.9); x,y,z=w/2,h/2,d/2; e=[(1,1),(-1,1),(-1,-1),(1,-1)]; V=[(a*(x-c),b*(y-c),z) for a,b in e]
    for a,b in e: V+=[(a*x,b*(y-c),z-c),(a*(x-c),b*y,z-c),(a*x,b*(y-c),-z),(a*(x-c),b*y,-z)]
    q=lambda i,k:4+i*4+k; F=[(0,1,2),(0,2,3)]
    for i,(a,b) in enumerate(e):
        j=(i+1)%4; side=1 if a*b>0 else 0; p,r=(q(i,1),q(j,1)) if i%2==0 else (q(i,0),q(j,0)); F+=[(i,p,r),(i,r,j)]; p2,r2=p+2,r+2; F+=[(p,p2,r2),(p,r2,r)]; F.append((i,q(i,0),q(i,1)) if a*b>0 else (i,q(i,1),q(i,0)))
        u=(q(i,0),q(i,2),q(i,3),q(i,1)) if a*b>0 else (q(i,1),q(i,3),q(i,2),q(i,0)); F+=[(u[0],u[1],u[2]),(u[0],u[2],u[3])]
    return np.array(V),np.array(F)
def lath(w,h,d): # a thin strip: front and four sides, no edge taken off
    V,F=plain(w,h,d); keep=[f for f in F if not all(V[i][2]<0 for i in f)]; return V,np.array(keep)
def rim(vf): # the open edges of a shape, each once: where one can look into it
    V,F=np.round(np.asarray(vf[0],float),5),np.asarray(vf[1]); at={}; k=[at.setdefault(tuple(p),len(at)) for p in V]; P=list(at); E=[(k[f[i]],k[f[(i+1)%3]]) for f in F for i in range(3) if k[f[i]]!=k[f[(i+1)%3]]]; S=set(E); return np.array([(P[a],P[b]) for a,b in E if (b,a) not in S]).reshape(-1,2,3)
def quad(w,h,z=0): return np.array([(-w/2,-h/2,z),(w/2,-h/2,z),(w/2,h/2,z),(-w/2,h/2,z)]),np.array([(0,1,2),(0,2,3)])
def plain(w,h,d): # a box for far away: 12 triangles
    V=[];F=[]
    for ax in range(3):
        for s in (1,-1):
            n=len(V); i,j=(ax+1)%3,(ax+2)%3
            for a,b in ((1,1),(-1,1),(-1,-1),(1,-1)): p=[0,0,0]; p[ax]=s*.5; p[i]=a*.5; p[j]=b*.5; V.append([p[0]*w,p[1]*h,p[2]*d])
            q=[n,n+1,n+2,n+3]; q=q if s>0 else q[::-1]; F+=[(q[0],q[1],q[2]),(q[0],q[2],q[3])]
    return np.array(V),np.array(F)
assert not len(rim(box(1,.3,.2))) and not len(rim(plain(1,1,1))) and all((rim(q)[...,2]<-.099).all() for q in (bar(1,.3,.2),lath(1,.3,.2))),'one can look into a shape'
def grid(nx,ny,f): # f(u,v) -> a point; seen from the side where u x v points
    u,v=np.meshgrid(np.linspace(0,1,nx+1),np.linspace(0,1,ny+1),indexing='ij'); V=np.array([f(a,b) for a,b in zip(u.ravel(),v.ravel())],float); F=[]
    for i in range(nx):
        for j in range(ny): a=i*(ny+1)+j; b=a+ny+1; F+=[(a,b,b+1),(a,b+1,a+1)]
    return V,np.array(F)
def lathe(prof,n=14,hard=()): # [(r,y)...] from the bottom up; hard: numbers of the points where there is an edge
    R=[]
    for i,p in enumerate(prof): R.append(p); 
    rows=[]; seg=[]
    for i in range(len(R)):
        if i in hard and 0<i<len(R)-1: rows.append(R[i]); seg.append(0); rows.append(R[i]); seg.append(1)
        else: rows.append(R[i]); seg.append(1)
    V=[(r*math.cos(TAU*k/n),y,r*math.sin(TAU*k/n)) for r,y in rows for k in range(n)]; F=[]
    for i in range(len(rows)-1):
        if seg[i]==0: continue
        for k in range(n):
            a,b=i*n+k,i*n+(k+1)%n; c,d=a+n,b+n
            if rows[i][0]>1e-5: F.append((a,c,b))
            if rows[i+1][0]>1e-5: F.append((b,c,d))
    return np.array(V),np.array(F)
def cyl(r0,r1,h,n=12,c=0): # standing on y=0
    return lathe([(0,0),(r0,0),(r1,h),(0,h)] if not c else [(r0,0),(r1,h-c),(r1-c,h),(0,h)],n,(1,2) if not c else ())
def ball(r=1,n=10,m=7):
    return lathe([(math.sin(PI*i/m)*r if 0<i<m else 0,-math.cos(PI*i/m)*r) for i in range(m+1)],n)
def tube(pts,r,n=6,r1=None,caps=True):
    P=np.array(pts,float); V=[];up=None; N=len(P); r1=r if r1 is None else r1
    for i,p in enumerate(P):
        t=P[min(N-1,i+1)]-P[max(0,i-1)]; t/=np.linalg.norm(t)+1e-9
        if up is None: up=np.array([0,1.,0]) if abs(t[1])<.9 else np.array([1.,0,0])
        s=np.cross(t,up); s/=np.linalg.norm(s)+1e-9; up=np.cross(s,t); q=r+(r1-r)*i/(N-1)
        for k in range(n): a=TAU*k/n; V.append(p+(s*math.cos(a)+up*math.sin(a))*q)
    F=[]
    for i in range(N-1):
        for k in range(n): a,b=i*n+k,i*n+(k+1)%n; F+=[(a,a+n,b),(b,a+n,b+n)]
    if caps:
        for i,s in ((0,-1),(N-1,1)): c=len(V); V.append(P[i]); F+=[(c,i*n+(k+1)%n,i*n+k)[::s] for k in range(n)]
    return np.array(V),np.array(F)
def ring(R,r,n=20,m=6): # lying flat
    V=[((R+r*math.cos(TAU*j/m))*math.cos(TAU*i/n),r*math.sin(TAU*j/m),(R+r*math.cos(TAU*j/m))*math.sin(TAU*i/n)) for i in range(n) for j in range(m)]; F=[]
    for i in range(n):
        for j in range(m): a,b=i*m+j,((i+1)%n)*m+j; c,d=i*m+(j+1)%m,((i+1)%n)*m+(j+1)%m; F+=[(a,c,b),(b,c,d)]
    return np.array(V),np.array(F)
def slab(shape,d,c=.02): # a flat outline (x, y), turning left, thick along z, its front edge taken off
    P=np.array(shape,float); n=len(P); mid=P.mean(0); e=[]
    for i in range(n): a=P[i]-P[i-1]; b=P[(i+1)%n]-P[i]; q=np.array([-(a[1]/np.linalg.norm(a)+b[1]/np.linalg.norm(b)),a[0]/np.linalg.norm(a)+b[0]/np.linalg.norm(b)]); e.append(P[i]+q/(np.dot(q,q)**.5+1e-9)*c)
    e=np.array(e); V=[(*p,d/2) for p in e]+[(*p,d/2-c) for p in P]+[(*p,-d/2) for p in P]; F=[]
    for t in tri(e): F.append(t)
    for i in range(n):
        j=(i+1)%n
        for a in (0,n): F+=[(a+i,a+n+i,a+n+j),(a+i,a+n+j,a+j)]
    return np.array(V),np.array(F)
def tri(P,again=False): # an outline into triangles
    from mathutils.geometry import tessellate_polygon
    L=tessellate_polygon([[Vector((*p,0)) for p in P]]); o=[]
    for a,b,c in L: u,v=P[b]-P[a],P[c]-P[a]; o.append((a,b,c) if u[0]*v[1]-u[1]*v[0]>0 else (a,c,b))
    # now and then it leaves a hole (the front of the golden 1 stood open for a day): then the same outline mirrored, which it cuts another way
    size=lambda T:sum(abs((P[b][0]-P[a][0])*(P[c][1]-P[a][1])-(P[c][0]-P[a][0])*(P[b][1]-P[a][1])) for a,b,c in T); x,y=np.array(P)[:,0],np.array(P)[:,1]; want=abs(np.dot(x,np.roll(y,-1))-np.dot(y,np.roll(x,-1)))
    if abs(size(o)-want)>.01*want and not again:
        n=len(P); q=[(n-1-c,n-1-b,n-1-a) for a,b,c in tri(np.array([(-p[0],p[1]) for p in P[::-1]]),True)]; o=min(o,q,key=lambda T:abs(size(T)-want)); assert abs(size(o)-want)<.05*want,('an outline that cannot be filled',size(o),want)
    return o
def blob(balls,fine=.09,tris=400,smoothen=4,rough=0,seed=1): # balls melted into one, a tree's crown, a bush, a cloud
    K.PARTS.clear(); L=[K._ball(T(p,(0,0,0),s if hasattr(s,'__len__') else (s,)*3),16,10) for p,s in balls]; o=K.soft('#fff',L,(),fine,smoothen,tris if not rough else 10**9)
    me=o.data; n=len(me.vertices); V=np.empty(n*3); me.vertices.foreach_get('co',V); V=V.reshape(-1,3)
    if rough:
        N=np.empty(n*3); me.vertex_normals.foreach_get('vector',N); N=N.reshape(-1,3); f=.9/rough; q=V*f/ (fine*6)*1.0
        V+=N*(rough*(noise(q[:,0]+seed*7,q[:,1]+q[:,2]*.7)+noise(q[:,1]+31,q[:,2]-q[:,0]*.7+seed))*.6)[:,None]; me.vertices.foreach_set('co',V.ravel()); me.update(); m=sum(len(p.vertices)-2 for p in me.polygons); K.mods(o,('DECIMATE',dict(ratio=min(1,tris/m),use_collapse_triangulate=True))); me=o.data
    r=frombpy(o); bpy.data.objects.remove(o,do_unlink=True); K.PARTS.clear(); return r
def frombpy(o):
    me=o.data; me.calc_loop_triangles(); V=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',V); V=V.reshape(-1,3); F=np.empty(len(me.loop_triangles)*3,int); me.loop_triangles.foreach_get('vertices',F); return np.stack([V[:,0],V[:,2],-V[:,1]],1),F.reshape(-1,3)
def drape(vf,ground,lift=0): V=vf[0].copy(); V[:,1]+=ground(V[:,0],V[:,2])+lift; return V,vf[1]
# ---- light, worked out by Cycles, and out to the game ----
def normals(V,F): # big faces count for more, so a taken-off edge shades like a real one
    n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); N=np.zeros_like(V)
    for k in range(3): np.add.at(N,F[:,k],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
class World:
    """parts: {name: Piece}. opt: only where there is strength for it; lo: only where there is not, in its place. A part named ground gets the lamp of the game itself (and shadows); far has no lamp at all"""
    def __init__(s,props=False): s.parts={}; s.lamps=[]; s.props=props
    def __getitem__(s,k): return s.parts.setdefault(k,Piece())
    def build(s,shade=None):
        s.data={}
        for name,pc in s.parts.items():
            fine=[p for p in pc if p[3].get('opt') and not p[3].get('lo')]; core=[p for p in pc if not p[3].get('opt') and not p[3].get('lo')]; small=lambda p:not s.props and np.ptp(p[0][np.unique(p[1])],axis=0).max()<.62; core.sort(key=lambda p:0 if small(p) else 1); tiny=sum(len(p[1]) for p in core if small(p)); lo=[p for p in pc if p[3].get('lo') and not p[3].get('opt')]; V=[];F=[];A=[];E=[];S=[];k=0; seg=[0,0,0]
            for i,(v,f,c,o) in enumerate(fine+core+lo):
                used=np.zeros(len(v),bool); used[f.ravel()]=True; ix=np.cumsum(used)-1; f=ix[f]; v=v[used]; col=np.tile(hexc(c) if isinstance(c,str) else np.zeros(3),(len(v),1)) if not callable(c) else c(v)
                if o.get('var',.05): col=col*(1+o.get('var',.05)*(2*rnd(i*3.1+7)-1))
                if 'low' in o: q=o['low']; k2=np.clip((v[:,1]-q[0])/(q[1]-q[0]),0,1)[:,None]; col=col*(q[2]+(1-q[2])*k2) # darker near its foot
                e=np.zeros((len(v),6)); 
                if 'glow' in o: g=o['glow']; e[:,:3]=hexc(g[0])*g[1]; e[:,3:]=hexc(g[2])*g[3]
                sw=o.get('sway'); sw=np.full(len(v),o.get('bone',0)*16+o.get('tint',0)) if s.props else np.zeros(len(v)) if sw is None else np.clip((v[:,1]-sw[0])/(sw[1]-sw[0]),0,1)*sw[2]
                V.append(v);F.append(f+k);A.append(np.clip(col,0,1));E.append(e);S.append(sw);k+=len(v)
                seg[0 if i<len(fine) else 1 if i<len(fine)+len(core) else 2]+=len(f)
            s.data[name]=dict(V=np.concatenate(V),F=np.concatenate(F),A=np.concatenate(A),E=np.concatenate(E),S=np.concatenate(S),seg=seg,tiny=tiny); D=s.data[name]; D['solid']=D['F'][:seg[0]+seg[1]]; lo_=np.zeros(k,bool); lo_[D['F'][seg[0]+seg[1]:].ravel()]=True; D['lo']=lo_
        return s
    def count(s): return {str(k):(len(d['V']),d['seg'][0]+d['seg'][1],d['seg'][1]+d['seg'][2]) for k,d in s.data.items()}
    def scene(s,night):
        K.reset(); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; s.ob={}
        for l in list(bpy.data.lights): bpy.data.lights.remove(l)
        m=bpy.data.materials.get('w') or bpy.data.materials.new('w'); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); out=t.nodes.new('ShaderNodeOutputMaterial'); add=t.nodes.new('ShaderNodeAddShader'); d=t.nodes.new('ShaderNodeBsdfDiffuse'); e=t.nodes.new('ShaderNodeEmission'); a=t.nodes.new('ShaderNodeAttribute'); a.attribute_name='alb'; b=t.nodes.new('ShaderNodeAttribute'); b.attribute_name='em'
        t.links.new(a.outputs['Color'],d.inputs['Color']); t.links.new(b.outputs['Color'],e.inputs['Color']); t.links.new(d.outputs[0],add.inputs[0]); t.links.new(e.outputs[0],add.inputs[1]); t.links.new(add.outputs[0],out.inputs['Surface'])
        for name,D in s.data.items():
            V=D['V']; me=bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co',np.stack([V[:,0],-V[:,2],V[:,1]],1).ravel()); F=D['solid']; me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,3)); me.update(calc_edges=True)
            me.polygons.foreach_set('use_smooth',np.ones(len(F),bool)); N=normals(V,D['F']); me.normals_split_custom_set_from_vertices(np.stack([N[:,0],-N[:,2],N[:,1]],1).tolist())
            E=D['E'][:,:3] if night else D['E'][:,3:]
            for n,c in (('alb',D['A']),('em',E),('lit',np.zeros_like(V))): q=me.color_attributes.new(n,'FLOAT_COLOR','POINT'); q.data.foreach_set('color',np.concatenate([c,np.ones((len(V),1))],1).ravel())
            me.materials.append(m); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); s.ob[name]=o
    def hidden(s):
        """points inside something else, like the end of a beam in a wall, see no light. Each looks out from the open part of its own face instead"""
        from mathutils.bvhtree import BVHTree
        V=np.concatenate([D['V'] for D in s.data.values()]); k=0; F=[]
        for D in s.data.values(): F.append(D['solid']+k); k+=len(D['V'])
        F=np.concatenate(F); t=BVHTree.FromPolygons(V.tolist(),F.tolist()); fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); n=10; Z=1-(np.arange(n)+.5)/n*.92; ph=np.arange(n)*2.4; S=np.stack([np.sqrt(1-Z*Z)*np.cos(ph),np.sqrt(1-Z*Z)*np.sin(ph),Z],1).tolist(); fn=[Vector(v) for v in fn]; ray=t.ray_cast
        def shut(p,n):
            n=Vector(n); u=Vector((0,1,0)) if abs(n.y)<.9 else Vector((1,0,0)); a=u.cross(n).normalized(); b=n.cross(a); o=Vector(p)+n*.006; c=0
            for d in S:
                r=a*d[0]+b*d[1]+n*d[2]; q=ray(o,r,12.)
                if q[0] is not None and fn[q[2]].dot(r)>0:
                    c+=1
                    if c>=6: return True
            return False
        s.probe=[]
        for name,D in s.data.items():
            P,G=D['V'],D['F']; N=normals(P,G); D['hid']=h=np.zeros(len(P),bool)
            if name in ('hills','water','ghost'): continue
            h[:]=[q or shut(p,n) for p,n,q in zip(P,N,D['lo'])]; fan={}
            for i in np.nonzero(D['lo'])[0]:
                if not shut(P[i]+N[i]*.10,N[i]): s.probe.append((name,i,P[i]+N[i]*.10,N[i])) # the plain version stands where the fine one is lit
                else: fan[i]=[]
            m=np.cross(P[G[:,1]]-P[G[:,0]],P[G[:,2]]-P[G[:,0]]); ar=np.linalg.norm(m,axis=1); m/=np.maximum(ar,1e-12)[:,None]; mid=P[G].mean(1); c=0
            for f in np.nonzero(h[G].any(1))[0]:
                for i in G[f]:
                    if h[i] and (not D['lo'][i] or i in fan): fan.setdefault(i,[]).append(f)
            for i,L in fan.items():
                L.sort(key=lambda f:-ar[f]); done=False
                for f in L[:3]:
                    for q in (.15,.4,.75,1.):
                        p=P[i]+(mid[f]-P[i])*q
                        if not shut(p,m[f]): s.probe.append((name,i,p+m[f]*.008,m[f])); done=True; c+=1; break
                    if done: break
            print('  hidden',name,int(h.sum()),'of',len(h),'looked out',c,flush=True)
    def heal(s,name,c):
        D=s.data[name]; h=D['hid'].copy(); F=D['F']; E=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); E=np.concatenate([E,E[:,::-1]]); c=c.copy(); c[h]=0; c[h]=0
        for i,l in s.seen.get(name,()):
            if l.sum()>1e-3: c[i]=l*.82; h[i]=False
        # a point that lies just under a road, a wall or the water gets no light at all, though its face is seen: it takes that of its neighbours
        L=c.sum(1); mx=np.zeros(len(c)); np.maximum.at(mx,E[:,0],np.where(h[E[:,1]],0,L[E[:,1]])); h|=(L<.05*mx)|(L<1e-4)
        for _ in range(10):
            ok=~h[E[:,1]]&h[E[:,0]]; e=E[ok]
            if not len(e): break
            su=np.zeros_like(c); k=np.zeros(len(c)); np.add.at(su,e[:,0],c[e[:,1]]); np.add.at(k,e[:,0],1); g=k>0; c[g]=su[g]/k[g][:,None]*.86; h[g]=False
        return c
    proxy=()
    def stand(s): # what the game itself puts there: it shades the ground, and is taken away before the rest is lit
        s.pr=[]
        for V,F in s.proxy:
            me=bpy.data.meshes.new('proxy'); me.from_pydata(np.stack([V[:,0],-V[:,2],V[:,1]],1).tolist(),[],F.tolist()); a=me.color_attributes.new('alb','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.ones(len(V)*4)*.4); me.materials.append(bpy.data.materials['w']); o=bpy.data.objects.new('proxy',me); bpy.context.collection.objects.link(o); s.pr.append(o)
    def noproxy(s):
        for o in s.pr: bpy.data.objects.remove(o,do_unlink=True)
        s.pr=[]
    def light(s,kind,pos,col,power,size=.1,blend=None):
        l=bpy.data.lights.new('l',kind); l.color=hexc(col); l.energy=power; o=bpy.data.objects.new('l',l); o.location=(pos[0],-pos[2],pos[1])
        if kind=='SUN': l.angle=size; o.rotation_euler=Vector((pos[0],-pos[2],pos[1])).to_track_quat('Z','Y').to_euler()
        elif kind=='AREA': l.size=size
        else: l.shadow_soft_size=size
        bpy.context.collection.objects.link(o); return o
    def sky(s,low,high_,k):
        w=bpy.data.worlds.get('w') or bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; t=w.node_tree; t.nodes.clear(); o=t.nodes.new('ShaderNodeOutputWorld'); b=t.nodes.new('ShaderNodeBackground'); r=t.nodes.new('ShaderNodeValToRGB'); g=t.nodes.new('ShaderNodeTexCoord'); x=t.nodes.new('ShaderNodeSeparateXYZ')
        t.links.new(g.outputs['Generated'],x.inputs[0]); t.links.new(x.outputs['Z'],r.inputs[0]); t.links.new(r.outputs[0],b.inputs[0]); t.links.new(b.outputs[0],o.inputs[0]); r.color_ramp.elements[0].color=(*hexc(low),1); r.color_ramp.elements[1].color=(*hexc(high_),1); r.color_ramp.elements[1].position=.7; b.inputs[1].default_value=k
    def bake(s,names,samples=128):
        sc=bpy.context.scene; sc.cycles.samples=samples; sc.cycles.max_bounces=3; sc.cycles.diffuse_bounces=3; sc.cycles.use_adaptive_sampling=False; sc.cycles.sample_clamp_indirect=4; sc.render.bake.target='VERTEX_COLORS'; sc.render.bake.use_pass_color=False; sc.render.bake.use_pass_direct=True; sc.render.bake.use_pass_indirect=True; sc.render.bake.margin=0; out={}
        s.seen={}; pr=[p for p in s.probe if p[0] in names]; pr=[p for p in pr if np.isfinite(np.array([*p[2],*p[3]])).all() and np.linalg.norm(p[3])>.5] # one face without a size would leave all of them dark
        if pr:
            Q=np.array([p[2] for p in pr]); Nn=np.array([p[3] for p in pr]); u=np.where(np.abs(Nn[:,1:2])<.9,[[0,1.,0]],[[1.,0,0]]); a=np.cross(u,Nn); a/=np.linalg.norm(a,axis=1,keepdims=True); b=np.cross(Nn,a); T3=np.stack([Q+(a*math.cos(k)+b*math.sin(k))*.004 for k in (0,2.0944,4.18879)],1).reshape(-1,3); me=bpy.data.meshes.new('probe'); me.vertices.add(len(T3)); me.vertices.foreach_set('co',np.stack([T3[:,0],-T3[:,2],T3[:,1]],1).ravel()); me.loops.add(len(T3)); me.loops.foreach_set('vertex_index',np.arange(len(T3))); me.polygons.add(len(pr)); me.polygons.foreach_set('loop_start',np.arange(0,len(T3),3)); me.update(calc_edges=True); me.color_attributes.new('lit','FLOAT_COLOR','POINT'); q=me.color_attributes.new('alb','FLOAT_COLOR','POINT'); q.data.foreach_set('color',np.ones(len(T3)*4)*.5); me.materials.append(bpy.data.materials['w']); o=bpy.data.objects.new('probe',me); bpy.context.collection.objects.link(o); o.visible_shadow=o.visible_diffuse=o.visible_glossy=False; s.ob['probe']=o
        for n in (['probe'] if pr else [])+list(names):
            o=s.ob[n]; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; me=o.data; me.color_attributes.active_color=me.color_attributes['lit']
            t=time.time(); bpy.ops.object.bake(type='DIFFUSE'); c=np.empty(len(me.vertices)*4); me.color_attributes['lit'].data.foreach_get('color',c); c=c.reshape(-1,4)[:,:3]
            if n=='probe':
                dk=(c.sum(1)>1e-5).mean(); print('  probes',len(pr),'lit',round(float(dk),2)); assert dk>.02 or len(pr)<50,'the probes came back dark'
                for p,l in zip(pr,c.reshape(-1,3,3).mean(1)): s.seen.setdefault(p[0],[]).append((p[1],l))
                bpy.data.objects.remove(o,do_unlink=True); continue
            out[n]=s.heal(n,c); print('  light',n,len(me.vertices),round(time.time()-t,1),'s',flush=True)
        return out
def film(x,k=1.): # soft in the lights, a little deeper in the shade
    x=np.maximum(x*k,0); y=1-np.exp(-1.35*x); return np.clip(y*(.86+.14*y),0,1)
def write(path,W,night,day,meta,lum=4,tint=8):
    """W3D1, a small header, then for every part (its faces: [0,a) only for strong devices, [a,c1) the smallest pieces, left out from afar on a phone, [c1,b) always, [b,end) the plain ones for a phone): points (1/scale), night and day colours (square roots, green first and the other two beside it), how much it sways, faces"""
    head=dict(v=1,fine=[lum,tint],parts=[],**meta); B=[]
    for name,D in W.data.items():
        V,F=D['V'],D['F']; a,b=D['seg'][0],D['seg'][0]+D['seg'][1]; order=np.full(len(V),-1); c=0; c1=a+D['tiny']; f=np.concatenate([walk(q) for q in (F[:a],F[a:c1],F[c1:b],F[b:]) if len(q)])
        for i in f.ravel():
            if order[i]<0: order[i]=c; c+=1
        inv=np.argsort(np.where(order<0,1<<30,order),kind='stable')[:c]; F=order[f]; P=V[inv]; mid=(P.max(0)+P.min(0))/2; sc=32000/np.abs(P-mid).max(); sc=min(sc,1000 if day else 4000)
        if name.startswith(('ground','far','land')): sc=min(sc,float(2**math.floor(math.log2(sc)))) ; mid=np.round(mid*sc)/sc # neighbours on one grid, so that no light shines through where they meet
        q=np.round((P-mid)*sc).astype(np.int64); B.append(planes(delta(q,np.int16).T.copy()))
        for L in ([night[name],day[name]] if day else [night[name]]):
            if day and L is day[name]: L=L+np.array([.0085,.0105,.0135])*np.clip(1-L.sum(1,keepdims=True)/.09,0,1) # never quite black by day: a little blue-grey sky gets in everywhere
            c8=np.sqrt(np.clip(L[inv],0,1))*252; g=np.round(c8[:,1]/lum).astype(np.int64); B+=[delta(g,np.int8).tobytes()]+[delta(np.round((c8[:,k]-g*lum)/tint).astype(np.int64),np.int8).tobytes() for k in (0,2)]
        B.append(np.round(np.clip(D['S'][inv],0,1)*255).astype(np.uint8).tobytes() if day else D['S'][inv].astype(np.uint8).tobytes())
        h=high(F); assert h.max()<65536,(name,'faces reach too far back'); B.append(planes(h.astype(np.uint16))); head['parts'].append([name,len(P),len(F),[a,b,c1],float(round(sc,3)),[round(float(m),6) for m in mid]])
    h=json.dumps(head,separators=(',',':')).encode(); h+=b' '*(-len(h)%4); raw=b'W3D1'+struct.pack('<I',len(h))+h+b''.join(B); open(path+'.w3d','wb').write(raw); z=gzip.compress(raw,9,mtime=0); open(path+'.w3d.gz','wb').write(z); print(path,len(raw)//1024,'KB, squeezed',len(z)//1024,'KB'); return head
