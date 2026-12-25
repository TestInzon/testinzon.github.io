"""The workshop for the cars and the other vehicles, in Blender. Everything is given the way the game uses it: x forwards, y up, z across.
A part has a role (main, dark, trim or a fixed colour) and a stuff (paint, plastic, rubber, metal, glass, cloth, wood)."""
import bpy, bmesh, math, numpy as np
from mathutils import Matrix, Vector, Euler, Quaternion
from mathutils.bvhtree import BVHTree
HP=math.pi/2; C=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
STUFF=dict(paint=(.24,0),plastic=(.5,0),rubber=(.85,0),metal=(.28,.75),glass=(.08,0),cloth=(.95,0),wood=(.55,0),light=(.15,0),chrome=(.14,.95))
PARTS=[]
def reset():
    PARTS.clear()
    for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
def T(pos=(0,0,0),rot=(0,0,0),scl=(1,1,1)): # three's order: x, then y, then z, about the turned axes
    R=Matrix.Rotation(rot[0],4,'X') @ Matrix.Rotation(rot[1],4,'Y') @ Matrix.Rotation(rot[2],4,'Z'); return Matrix.Translation(pos) @ R @ Matrix.Diagonal((*scl,1))
def obj(bm,M=None,name='p'):
    if M is not None:
        bm.transform(C @ M)
        if M.determinant()<0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    for p in me.polygons: p.use_smooth=True
    return o
def paint(o,role,stuff='paint',grp='body',flat=False): o['role']=role; o['stuff']=stuff; o['grp']=grp; PARTS.append(o); return o
# ---- plain shapes (no role: for joining and cutting) ----
def _box(w,h,d,r=.05,M=None,seg=3):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bm.transform(Matrix.Diagonal((w,h,d,1))); r=min(r,w*.49,h*.49,d*.49)
    if r>0: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=r,segments=seg,profile=.5,affect='EDGES')
    return obj(bm,M or T())
def _ball(M=None,u=28,v=18,r=1):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=u,v_segments=v,radius=r); return obj(bm,M or T())
def _cyl(r0,r1,h,M=None,seg=28,bev=0): # along y; r0 below, r1 above
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=max(r0,1e-4),radius2=max(r1,1e-4),depth=h); bm.transform(Matrix.Rotation(-HP,4,'X'))
    if bev:
        e=[e for e in bm.edges if len(e.link_faces)==2 and any(len(f.verts)>4 for f in e.link_faces)]; bmesh.ops.bevel(bm,geom=e,offset=bev,segments=2,profile=.5,affect='EDGES')
    return obj(bm,M or T())
def _ring(R,r,M=None,u=36,v=12,arc=2*math.pi): # in the x y plane
    bm=bmesh.new(); full=arc>6.28; n=u if full else u+1; V=[[bm.verts.new(((R+r*math.cos(b))*math.cos(a),(R+r*math.cos(b))*math.sin(a),r*math.sin(b))) for b in [2*math.pi*j/v for j in range(v)]] for a in [arc*i/u for i in range(n)]]
    for i in range(u):
        A,B=V[i],V[(i+1)%n]
        for j in range(v): bm.faces.new((A[j],B[j],B[(j+1)%v],A[(j+1)%v]))
    if not full: bm.faces.new(V[0]); bm.faces.new(V[-1][::-1])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return obj(bm,M or T())
def _tube(pts,r,seg=10,sub=0,closed=False,r1=None,flat=1): # through the points, softly
    P=[Vector(p) for p in pts]
    if sub:
        Q=[]; n=len(P)
        for i in range(n if closed else n-1):
            g=lambda k:P[k%n] if closed else P[max(0,min(n-1,k))]
            a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
            for s in range(sub): t=s/sub; Q.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
        if not closed: Q.append(P[-1])
        P=Q
    bm=bmesh.new(); n=len(P); rings=[]; up=None
    for i,p in enumerate(P):
        t=(P[(i+1)%n]-P[i-1]) if closed else P[min(n-1,i+1)]-P[max(0,i-1)]; t.normalize()
        if up is None: up=Vector((0,1,0)) if abs(t.y)<.9 else Vector((1,0,0))
        s=t.cross(up).normalized(); up=s.cross(t).normalized(); k=r if r1 is None else r+(r1-r)*i/(n-1); k=k(i/(n-1)) if callable(k) else k
        rings.append([bm.verts.new(p+s*math.cos(a)*k+up*math.sin(a)*k*flat) for a in [2*math.pi*j/seg for j in range(seg)]])
    for i in range(n if closed else n-1):
        A,B=rings[i],rings[(i+1)%n]
        for j in range(seg): bm.faces.new((A[j],B[j],B[(j+1)%seg],A[(j+1)%seg]))
    if not closed: bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return obj(bm,T())
def _plate(shape,depth,bev=.02,M=None,sub=8): # a flat outline (x, y), thick along z, soft edges
    P=[Vector((*p,0)) for p in shape]; n=len(P); Q=[]
    for i in range(n):
        a,b,c,d=P[i-1],P[i],P[(i+1)%n],P[(i+2)%n]
        for s in range(sub): t=s/sub; Q.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    bm=bmesh.new(); f=bm.faces.new([bm.verts.new((q.x,q.y,-depth/2)) for q in Q]); r=bmesh.ops.extrude_face_region(bm,geom=[f]); bmesh.ops.translate(bm,verts=[v for v in r['geom'] if isinstance(v,bmesh.types.BMVert)],vec=(0,0,depth)); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if bev:
        e=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z)<1e-6]; bmesh.ops.bevel(bm,geom=e,offset=bev,segments=3,profile=.6,affect='EDGES')
    bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4]); return obj(bm,M or T())
# ---- and with a role ----
def box(role,w,h,d,r=.05,pos=(0,0,0),rot=(0,0,0),stuff='paint',seg=2,**k): return paint(_box(w,h,d,r,T(pos,rot),seg),role,stuff,**k)
def ball(role,s,pos,rot=(0,0,0),stuff='paint',u=24,v=16,**k): return paint(_ball(T(pos,rot,(s,)*3 if not hasattr(s,'__len__') else s),u,v),role,stuff,**k)
def cyl(role,r0,r1,h,pos,rot=(0,0,0),stuff='metal',seg=24,bev=.012,**k): return paint(_cyl(r0,r1,h,T(pos,rot),seg,bev),role,stuff,**k)
def ring(role,R,r,pos,rot=(0,0,0),scl=(1,1,1),stuff='metal',u=36,v=10,arc=2*math.pi,**k): return paint(_ring(R,r,T(pos,rot,scl),u,v,arc),role,stuff,**k)
def rod(role,a,b,r,stuff='metal',seg=10,r1=None,**k): return paint(_tube([a,b],r,seg,r1=r1),role,stuff,**k)
def tube(role,pts,r,stuff='metal',seg=10,sub=6,closed=False,flat=1,**k): return paint(_tube(pts,r,seg,sub,closed,flat=flat),role,stuff,**k)
def plate(role,shape,depth,bev=.02,pos=(0,0,0),rot=(0,0,0),scl=(1,1,1),stuff='paint',sub=8,**k): return paint(_plate(shape,depth,bev,T(pos,rot,scl),sub),role,stuff,**k)
def mods(o,*L):
    for t,kw in L:
        m=o.modifiers.new('m',t)
        for a,b in kw.items(): setattr(m,a,b)
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); old=o.data; o.data=me; bpy.data.meshes.remove(old); return o
def join(L):
    bm=bmesh.new()
    for o in L: bm.from_mesh(o.data); bpy.data.objects.remove(o,do_unlink=True)
    return obj(bm)
def soft(role,add,cut=(),fine=.026,smooth=10,tris=3200,stuff='paint',late=(),grp='body',crisp=()):
    """one moulded piece: the shapes in add melted together, softened, then cut (late: cut after softening, a crisp edge)"""
    o=join(add); mods(o,('REMESH',dict(mode='VOXEL',voxel_size=fine)))
    if cut:
        c=join(list(cut)); mods(o,('BOOLEAN',dict(object=c,operation='DIFFERENCE',solver='MANIFOLD'))); bpy.data.objects.remove(c,do_unlink=True); mods(o,('REMESH',dict(mode='VOXEL',voxel_size=fine)))
    mods(o,('SMOOTH',dict(factor=.5,iterations=smooth)))
    n=sum(len(p.vertices)-2 for p in o.data.polygons)
    if n>tris: mods(o,('DECIMATE',dict(ratio=tris/n,use_collapse_triangulate=True)))
    for p in o.data.polygons: p.use_smooth=True
    return paint(o,role,stuff,grp)
def on(o,origin,direction): # where a line meets a part, and which way the skin looks there (game axes)
    bm=bmesh.new(); bm.from_mesh(o.data); t=BVHTree.FromBMesh(bm); bm.free(); c=C.to_3x3(); h=t.ray_cast(c @ Vector(origin),(c @ Vector(direction)).normalized()); ci=c.transposed()
    return (None,None) if h[0] is None else (ci @ h[0],ci @ h[1])
def seam(o,pts,direction,r=.012,role='#20242b',stuff='rubber',sub=5,closed=False,lift=0.,**k):
    """a line that follows the skin of a part: the edge of a door, a strip of trim. pts are thrown at the part along direction"""
    P=[Vector(p) for p in pts]; Q=[]; n=len(P)
    for i in range(n if closed else n-1):
        for s in range(sub): Q.append(P[i].lerp(P[(i+1)%n],s/sub))
    if not closed: Q.append(P[-1])
    bm=bmesh.new(); bm.from_mesh(o.data); t=BVHTree.FromBMesh(bm); bm.free(); c=C.to_3x3(); ci=c.transposed(); d=(c @ Vector(direction)).normalized(); R=[]
    for q in Q:
        h=t.ray_cast(c @ q,d)
        if h[0] is not None: R.append(ci @ h[0]+(ci @ h[1])*lift)
    return paint(_tube(R,r,8,0,closed),role,stuff,**k) if len(R)>2 else None
# ---- things every car has ----
def lamp(x,y,z,r=.13,col='#fff3c4',rim='#dfe4ea',look=(1,0,0),shell=None):
    a=math.atan2(look[1],look[0])
    for k in (1,-1):
        d=Vector((math.cos(a),math.sin(a),0)); p=Vector((x,y,z*k)); R=(0,0,a)
        ball(shell or rim,(r*1.2,r*1.1,r*1.1),p-d*r*1.15,R,'paint' if shell else 'chrome',18,12); M=T(p+d*.02,R) @ T((0,0,0),(0,HP,0)); paint(_ring(r*1.02,r*.15,M,26,7),rim,'chrome')
        ball('#8d949e',(r*.12,r,r),p+d*.03,R,'chrome',18,8); ball(col,(r*.40,r*.94,r*.94),p+d*.035,R,'light',18,12)
def pipe(x,y,z,r=.085,L=.42,tip='#dfe4ea'):
    paint(_tube([(x+L/2,y,z),(x-L/2,y,z)],r*.86,14),'#9aa4b2','metal'); 
    ring(tip,r,r*.24,(x-L/2,y,z),(0,HP,0),(1,1,2.4),'chrome',18,6); cyl('#14171c',r*.84,r*.84,.02,(x-L/2-.012,y,z),(0,0,HP),'rubber',18,0)
def cockpit(y=.96,seat='dark',cloth='#2b2f36',wheel='#23272e'):
    ring('dark',.5,.07,(.02,y,0),(HP,0,0),(1.36,1.20,1),'plastic',32,9)
    # the seat: a shell and three soft pads
    X=-.16 # behind the widest back of the ten
    soft(seat,[_box(.2,.98,.98,.09,T((-.70+X,y+.24,0),(0,0,.10))),_box(.20,.62,.13,.06,T((-.62+X,y+.10,.47),(0,0,.10))),_box(.20,.62,.13,.06,T((-.62+X,y+.10,-.47),(0,0,.10))),_box(.18,.28,.5,.09,T((-.75+X,y+.76,0),(0,0,.10)))],fine=.03,smooth=5,tris=900,stuff='plastic')
    for i,z in enumerate((-.25,0,.25)): box(cloth,.10,.62,.23,.045,(-.605+X,y+.24,z),(0,0,.10),'cloth')
    box(cloth,.07,.18,.36,.03,(-.665+X,y+.76,0),(0,0,.10),'cloth')
    steering(wheel)
def steering(col='#23272e',r=.29):
    """the wheel by itself, round the middle, its face to the driver (-x); the game puts it where this driver's hands reach. sc: the column, one metre along x"""
    g=dict(grp='st'); tube(col,[(0,r*math.sin(a),r*math.cos(a)) for a in [i/20*2*math.pi for i in range(20)]],.031,'rubber',6,1,True,**g)
    for a in (math.pi*1.5,.12,math.pi-.12): tube('#c9ced6',[(.03,.05*math.sin(a),.05*math.cos(a)),(.035,r*.55*math.sin(a),r*.55*math.cos(a)),(.0,(r-.01)*math.sin(a),(r-.01)*math.cos(a))],.019,'metal',6,2,**g)
    ball('#2b2f36',(.05,.085,.085),(.03,0,0),(0,0,0),'plastic',12,8,**g); ball('trim',(.02,.045,.045),(-.012,0,0),(0,0,0),'plastic',10,6,**g)
    rod('#2b2f36',(0,0,0),(1,0,0),.030,'plastic',10,grp='sc')
def mirrors(b,x,y,z,col='main'):
    for k in (1,-1):
        p,n=on(b,(x,3,z*k*.9),(0,-1,0)); p=p or Vector((x,y-.2,z*k*.9)); tube('#2b2f36',[p-Vector((0,.03,0)),(x+.02,(p.y+y)/2,z*k*.97),(x,y,z*k)],.02,'plastic',6,3); ball(col,(.06,.085,.11),(x,y,z*k*1.03),(0,0,0),'paint',14,10); cyl('#dfeaf4',.072,.072,.012,(x-.055,y,z*k*1.03),(0,0,HP),'chrome',14,0)
def tail(x,y,z,s=(.05,.07,.13)):
    for k in (1,-1): ball('#b9141f',s,(x,y,z*k),(0,0,0),'light',16,10)
def arch(x,r,z,w=.5,k=1): return _cyl(r,r,w,T((x,r*.0+k,z),(HP,0,0)),32)
def wheelset(r,name,knob=False,w=.36):
    """one wheel round the middle, axle along z, the outer face on both sides"""
    g=dict(grp=name); v=lambda z:[(r,z-.016),(r-.014,z),(r,z+.016)]
    prof=[(r*.60,-w*.44),(r*.64,-w*.50),(r*.86,-w*.52),(r*.96,-w*.44),(r*.997,-w*.32)]+([] if knob else v(-w*.18)+v(0)+v(w*.18))+[(r*.997,w*.32),(r*.96,w*.44),(r*.86,w*.52),(r*.64,w*.50),(r*.60,w*.44)]
    bm=bmesh.new(); n=28; V=[[bm.verts.new((q*math.cos(a),q*math.sin(a),z)) for q,z in prof] for a in [2*math.pi*i/n for i in range(n)]]
    for i in range(n):
        for j in range(len(prof)-1): bm.faces.new((V[i][j],V[i-1][j],V[i-1][j+1],V[i][j+1]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if sum(f.normal.dot(f.calc_center_median()) for f in bm.faces if abs(f.normal.z)<.3)<0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
    paint(obj(bm,T()),'#23262c','rubber',**g)
    if knob:
        for i in range(18):
            a=i/18*2*math.pi
            for s in (1,-1): b=a+(.087 if s>0 else -.0); box('#2b2f36',.075,.075,w*.4,.018,(math.cos(b)*r*.995,math.sin(b)*r*.995,s*w*.24),(0,0,b),'rubber',seg=1,**g)
    for s in (1,-1):
        z=s*w*.47; ring('#e9edf2',r*.60,.032,(0,0,z),stuff='chrome',u=26,v=6,**g)
        cyl('#3a4048',r*.585,r*.585,.03,(0,0,z*.62),(HP,0,0),'metal',22,0,**g)
        for i in range(5): a=i/5*2*math.pi+.31; paint(_box(r*.56,.10*r/.4,.05,.018,T((math.cos(a)*r*.34,math.sin(a)*r*.34,z*.84),(0,0,a)),1),'main','paint',**g)
        cyl('dark',r*.17,r*.13,.07,(0,0,z*.98),(HP*(1 if s>0 else -1),0,0),'paint',14,0,**g)
# ---- shade in the corners, and out to the game ----
def bake(rays=48,far=.9,floor=True):
    """how much sky each point sees (1 all, 0 none), and the points ready to write"""
    dg=bpy.context.evaluated_depsgraph_get(); D={}; rng=np.random.default_rng(7); Z=1-2*(np.arange(rays)+.5)/rays; ph=np.arange(rays)*2.399963; S=np.stack([np.sqrt(1-Z*Z)*np.cos(ph),np.sqrt(1-Z*Z)*np.sin(ph),Z],1)
    for o in PARTS:
        me=o.data; bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm,faces=bm.faces); bmesh.ops.split_edges(bm,edges=[e for e in bm.edges if len(e.link_faces)==2 and e.calc_face_angle(0)>.75]); bm.to_mesh(me); bm.free(); me.update()
        n=len(me.vertices); P=np.empty(n*3,np.float32); me.vertices.foreach_get('co',P); N=np.empty(n*3,np.float32); me.vertex_normals.foreach_get('vector',N); F=np.empty(len(me.polygons)*3,np.int32); me.polygons.foreach_get('vertices',F); D.setdefault(o['grp'],[]).append([o,P.reshape(-1,3),N.reshape(-1,3),F.reshape(-1,3)])
    out={}
    for g,L in D.items():
        V=[];F=[];k=0
        for o,P,N,f in L: V.append(P); F.append(f+k); k+=len(P)
        t=BVHTree.FromPolygons([tuple(map(float,v)) for v in np.concatenate(V)],[tuple(map(int,f)) for f in np.concatenate(F)]); A=[]
        for o,P,N,f in L:
            a=np.zeros(len(P))
            for i in range(len(P)):
                nn=N[i]; d=S+nn; d/=np.maximum(np.linalg.norm(d,axis=1,keepdims=True),1e-6); q=Vector(P[i]+nn*.006); s=0.
                for r in d:
                    h=t.ray_cast(q,Vector(r),far)
                    if h[0] is None: s+=1 if (r[2]>-.05 or g!='body' or not floor) else .55
                    else: s+=min(1,(h[3]/far))**1.0*.75
                a[i]=s/rays
            A.append(a)
        out[g]=[(o['role'],o['stuff'],P,N,f,a) for (o,P,N,f),a in zip(L,A)]
    return out
def shot(path,az=35,el=16,size=900,w=5.2,at=(0,.8,0),pal=None,samples=24):
    """a quick look at it"""
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=samples; s.cycles.use_denoising=True; s.render.resolution_x=size; s.render.resolution_y=int(size*.68); s.view_settings.view_transform='Standard'
    pal=pal or dict(main='#2FA8EC',dark='#1874B4',trim='#ffffff'); lin=lambda v:v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4; hexc=lambda c:[lin(int(c[i:i+2],16)/255) for i in (1,3,5)]
    for o in PARTS:
        c=pal.get(o['role'],o['role']); k=c+o['stuff']; m=bpy.data.materials.get(k) or bpy.data.materials.new(k); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*hexc(c),1); r,mt=STUFF[o['stuff']]; b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=mt
        if o['stuff']=='paint': b.inputs['Coat Weight'].default_value=.6
        o.data.materials.clear(); o.data.materials.append(m)
    w_=bpy.data.worlds.get('w') or bpy.data.worlds.new('w'); s.world=w_; w_.use_nodes=True; w_.node_tree.nodes['Background'].inputs[0].default_value=(.75,.86,1,1); w_.node_tree.nodes['Background'].inputs[1].default_value=.75
    ex=[]; l=bpy.data.lights.new('s','SUN'); l.energy=3; l.angle=.15; lo=bpy.data.objects.new('s',l); lo.rotation_euler=(.6,.35,.5); bpy.context.collection.objects.link(lo); ex.append(lo)
    bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=1,y_segments=1,size=30); f=obj(bm,None,'floor'); ex.append(f); fm=bpy.data.materials.get('fl') or bpy.data.materials.new('fl'); fm.use_nodes=True; fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.32,.35,.38,1); f.data.materials.append(fm)
    c=bpy.data.cameras.new('c'); c.lens=70; co=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(co); ex.append(co); a,e=math.radians(az),math.radians(el); d=Vector((math.cos(a)*math.cos(e),-math.sin(a)*math.cos(e),math.sin(e))); tgt=C.to_3x3() @ Vector(at); co.location=tgt+d*(w*70/36); co.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); s.camera=co; s.render.filepath=path; bpy.ops.render.render(write_still=True)
    for o in ex: bpy.data.objects.remove(o,do_unlink=True)
def count(): return sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in PARTS)
