import bpy, bmesh, math, time, json, gzip, struct, random, sys, os, numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
import kit; from kit import *
import make as M; OUT=M.OUT
FLAT=('cockatoo','kookaburra','magpie','dolphin')   # walls of boards: a wide angle would lay a board's side over its face; everything round stays smoother with one
ANGLE=60
def eyes():
    L=[]
    for v,a in (('ride',.95),('car',.95),('car',2.0),('ride',1.4),('close',1.0),('car',1.4)):
        p,_=M.eye(v,a); L+=[p]
        if v!='close' and a<1.5:
            for s in (-.4,.4): L.append(Vector((.1+math.sin(s)*p.z*.8,p.y-.7,math.cos(s)*p.z*.8)))
    # the show for something new and the silly poses (house-show3d.js) go round the character, low and from both sides
    for tx,tz in ((-1.5,.95),(.1,.4)):
        for yaw,d,y in ((-.42,5.2,.45),(.46,5.2,.7),(.30,3.4,1.25),(-.25,3.4,1.0),(.46,7.4,.6),(-.42,7.4,1.3)): L.append(Vector((max(-3.4,tx+math.sin(yaw)*d),y,tz+math.cos(yaw)*d)))
    L+=around()
    return [C @ p for p in L]
def around():
    """Whoever looks round the garage or walks through it (the owner, 26 Dec 2026: "can even go in the POV of the avatar and move around"): backs of shelves, the inner side of the beam in front, the underside of the roof"""
    A=[]
    for d in (3.2,7,14):
        for q in (0,-35,35,-70,70):
            for h in (.6,2,5): A.append(Vector((math.sin(math.radians(q))*d,h,math.cos(math.radians(q))*d)))
    for h in (.8,1.3,1.9): A+=[Vector((x,h,z)) for x in (-2.8,-1.2,.3,1.8,3.0) for z in (-1.8,-.4,1.0,2.6,4.0)]
    return A+[Vector(p) for p in ((-7,1.3,5),(7,1.3,5),(0,1.3,10),(-9,2.5,2),(9,2.5,2))]
def T_n(c): return (c[1]-c[0]).cross(c[2]-c[1])
def seen(O):
    parts(({g:o for g,o in O.items() if g not in ('far','plate','rug') and not loose(g)})); [parts({g:O[g]}) for g in O if g in ('plate','rug') or loose(g)]   # plate and rug move about: they hide nothing
def parts(O):
    """only what some camera can see stays: hidden sides cost bytes and paint"""
    dep=bpy.context.evaluated_depsgraph_get(); obs=[(o,o.matrix_world.copy()) for g,o in O.items() if g!='far']; V=[];F=[];own=[]; keep=[]; stay=[]
    for o,mw in obs:
        b=len(V); V+= [mw @ v.co for v in o.data.vertices]; F+=[[i+b for i in p.vertices] for p in o.data.polygons]; own+=[(o,p.index) for p in o.data.polygons]
    for o,_ in obs: stay+=[v.value==2 for v in o.data.attributes['behind'].data]; keep+=[v.value==1 for v in o.data.attributes['behind'].data]
    T=BVHTree.FromPolygons(V,F,epsilon=0); E=eyes(); ok=np.zeros(len(F),bool); back=np.zeros(len(F),bool); r=random.Random(1)
    MID=C @ Vector((-.05,1.3,0))
    # closed shapes (a ring, a box) are only ever seen from outside: a ray that slips through between two faces must not turn one over, or it is painted from within, black
    up=list(range(len(V))); ec={}
    def top_(i):
        while up[i]!=i: up[i]=up[up[i]]; i=up[i]
        return i
    for f in F:
        for a,b in zip(f,f[1:]+f[:1]): up[top_(a)]=top_(b); q=(min(a,b),max(a,b)); ec[q]=ec.get(q,0)+1
    open_={top_(a) for (a,b),n in ec.items() if n!=2}; shut=[top_(f[0]) not in open_ for f in F]
    for k,f in enumerate(F):
        if stay[k]: c=[V[i] for i in f]; mid=sum(c,Vector())/len(c); ok[k]=True; back[k]=T_n(c).dot(MID-mid)<0; continue   # its face is the side that looks into the room
        c=[V[i] for i in f]; mid=sum(c,Vector())/len(c)
        if keep[k]: n_=(c[1]-c[0]).cross(c[2]-c[0]); ok[k]=n_.length>0 and any(n_.normalized().dot((e-mid).normalized())>.12 for e in E[:4]) and (n_.normalized().z>.9 or abs(n_.normalized().z)<.2) and max((a-mid).length for a in c)>.12; continue
        pts=[mid]+[mid.lerp(q,.8) for q in c[:4]]
        big=max((a-mid).length for a in c)
        if big>.5: pts+=[mid.lerp(q,t) for q in c for t in (.12,.3,.45,.6,.92)]
        for e in E:
            for p in pts:
                d=p-e; n=d.length; h=T.ray_cast(e,d/n,n+.02)
                if h[2]==k or h[0] is None or h[3]>n-.012:
                    b_=T_n(c).dot(e-mid)<0
                    if b_ and h[2]!=k and h[0] is not None: continue   # past the rim of a window one comes close to the outer face from behind: that is not seeing it
                    ok[k]=True; back[k]=b_
                    if not b_ or not shut[k]: break
            if ok[k] and not (back[k] and shut[k]): break
    if len(obs)==1 and loose(obs[0][0].name):   # a loose thing is small: all that looks at a camera stays
        for k,f in enumerate(F):
            if not ok[k]: c=[V[i] for i in f]; mid=sum(c,Vector())/len(c); n_=T_n(c); ok[k]=any(n_.dot(e-mid)>0 for e in E)
    # and the small faces beside what is seen: a fold or a chamfer that no ray met would leave a crack
    E_={}
    for k,f in enumerate(F):
        for a,b in zip(f,f[1:]+f[:1]): E_.setdefault((min(a,b),max(a,b)),[]).append(k)
    more=[]
    for L_ in E_.values():
        if len(L_)>1 and any(ok[k] for k in L_):
            for k in L_:
                if not ok[k]:
                    c=[V[i] for i in F[k]]
                    if (c[1]-c[0]).cross(c[2]-c[0]).length<.03: more.append(k)
    ok[more]=True
    i=0
    for o,mw in obs:
        n=len(o.data.polygons); kill=~ok[i:i+n]; turn=back[i:i+n]; i+=n; bm=bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); bmesh.ops.reverse_faces(bm,faces=[f for f in bm.faces if turn[f.index] and not kill[f.index]]); bmesh.ops.delete(bm,geom=[f for f in bm.faces if kill[f.index]],context='FACES'); bm.to_mesh(o.data); bm.free()
    print('faces seen %d of %d, turned %d'%(ok.sum(),len(ok),(back&ok).sum()))
def unwrap(L,size):
    bpy.ops.object.select_all(action='DESELECT')
    for o in L: o.data.uv_layers.new(name='A'); o.data.uv_layers.active=o.data.uv_layers['A']; o.select_set(True)
    bpy.context.view_layer.objects.active=L[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(ANGLE),island_margin=0,area_weight=0,correct_aspect=False,scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT'); less(L); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.pack_islands(rotate=True,rotate_method='AXIS_ALIGNED',scale=True,margin_method='FRACTION',margin=2.2/size,shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
def less(L,k=.22):
    for o in L:
        U=o.data.uv_layers['A'].data; B=o.data.attributes['behind'].data
        for p in o.data.polygons:
            if B[p.index].value==1:
                for l in p.loop_indices: U[l].uv=U[l].uv*k
def denoise(a):
    """the grain of a short bake taken out, by the denoiser that Blender has"""
    h,w=a.shape[:2]; im=bpy.data.images.new('n',w,h,float_buffer=True); im.pixels.foreach_set(np.dstack([a,np.ones((h,w))]).astype('f').ravel()); im.filepath_raw=f'/tmp/n{os.getpid()}.exr'; im.file_format='OPEN_EXR'; im.save(); im2=bpy.data.images.load(f'/tmp/n{os.getpid()}.exr')
    S=bpy.data.scenes.new('dn'); c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); S.collection.objects.link(o); S.camera=o; S.render.resolution_x,S.render.resolution_y=w,h; S.render.engine='CYCLES'; S.cycles.samples=1
    t=bpy.data.node_groups.new('dn','CompositorNodeTree'); S.compositing_node_group=t; t.interface.new_socket('Image',in_out='OUTPUT',socket_type='NodeSocketColor'); i=t.nodes.new('CompositorNodeImage'); i.image=im2; d=t.nodes.new('CompositorNodeDenoise'); q=t.nodes.new('NodeGroupOutput'); t.links.new(i.outputs[0],d.inputs[0]); t.links.new(d.outputs[0],q.inputs[0])
    S.render.image_settings.file_format='OPEN_EXR'; S.render.image_settings.color_depth='32'; S.render.filepath=f'/tmp/dn{os.getpid()}.exr'; S.render.use_compositing=True; S.render.compositor_device='CPU'; bpy.ops.render.render(write_still=True,scene=S.name); r=bpy.data.images.load(f'/tmp/dn{os.getpid()}.exr'); b=np.empty(w*h*4,'f'); r.pixels.foreach_get(b); return b.reshape(h,w,4)[:,:,:3]
def fill(a,ok,n=12):
    """paint that lies inside another thing is black: take the colour beside it, or a dark line shows where the two meet"""
    a=a.copy(); near=lambda m:m|np.roll(m,1,0)|np.roll(m,-1,0)|np.roll(m,1,1)|np.roll(m,-1,1); less=lambda m:~near(~m)
    one=less(ok); three=less(less(one)); wide=three
    for _ in range(4): wide=near(wide)
    ok=three|(one&~wide)|(ok&~near(near(one)))   # a little more where it blends; a thin strip keeps its own paint
    for _ in range(n):
        s=np.zeros_like(a); c=np.zeros(ok.shape)
        for dy,dx in ((0,1),(0,-1),(1,0),(-1,0)): q=np.roll(ok,(dy,dx),(0,1)); s+=np.roll(a,(dy,dx),(0,1))*q[...,None]; c+=q
        new=(~ok)&(c>0); a[new]=s[new]/c[new][...,None]; ok|=new
    return a
def tone(a):
    """linear light to the screen's colours, bright ends rounded off"""
    a=np.maximum(a,0); k=.80; a=np.where(a>k,k+(1-k)*(1-np.exp(-(a-k)/(1-k))),a); return np.clip(np.where(a<=.0031308,a*12.92,1.055*a**(1/2.4)-.055),0,1)
def save(a,p,q):
    from PIL import Image; Image.fromarray((a[::-1]*255+.5).astype('uint8')).save(p,quality=q,method=6)
def view(home,O,L,far,info,spp):
    S=bpy.context.scene
    VW,VH=19.,12.; zp=-10.; e=Vector((0,2.7,8)); cy=1.5
    for o in L: o.hide_render=True
    cam=M.camera(e,Vector((0,2.7,zp)),2*math.degrees(math.atan(VH/2/(e.z-zp))),VW/VH,'far'); cam.data.shift_y=(cy-e.y)/VW if VW>VH else 0; cam.data.sensor_fit='VERTICAL'; cam.data.shift_y=(cy-e.y)/VH; S.camera=cam; S.render.resolution_x,S.render.resolution_y=1216,768; O['far'].hide_render=bool(os.environ.get('FAST')); S.cycles.samples=max(24,spp//2); S.render.image_settings.file_format='OPEN_EXR'; S.render.filepath='/tmp/far.exr'; S.render.resolution_percentage=100; bpy.ops.render.render(write_still=True)
    r=bpy.data.images.load('/tmp/far.exr'); b=np.empty(1216*768*4,'f'); r.pixels.foreach_get(b); from PIL import Image, ImageFilter
    v=Image.fromarray((tone(b.reshape(768,1216,4)[:,:,:3])[::-1]*255+.5).astype('uint8')).filter(ImageFilter.GaussianBlur(info.get('blur',1.6))); v.save(f'{OUT}/{home}-view.webp',quality=70,method=6)
def bake(home,size=2048,spp=48,q=74):
    if home=='wallaby': q=55   # so many leaves: the picture would be twice the others'
    global ANGLE; ANGLE=44 if home in FLAT else 60
    t0=time.time(); O,info=M.start(home); S=bpy.context.scene; pv=info.get('pivot',{}); O['plate'].location=C @ Vector((1.12,0,-.35)); O['rug'].location=C @ Vector((-1.55,0,.85))
    for g in O:
        if g in pv: O[g].location=C @ Vector(pv[g])
    bpy.context.view_layer.update(); far=O.get('far'); seen(O); L=[o for g,o in O.items() if g!='far' and len(o.data.polygons)]; unwrap(L,size); print('unwrapped %.0f s'%(time.time()-t0))
    # the view first: what is seen through the door
    VW,VH,zp,cy=19.,12.,-10.,1.5
    if far: view(home,O,L,far,info,spp); print('view %.0f s'%(time.time()-t0))   # homes with a yard of their own (yards.py) need none
    # then the room's own light
    for o in L: o.hide_render=False
    p,t=M.eye('car',1.2); S.camera=M.camera(p,t); im=bpy.data.images.new('bake',size,size,float_buffer=True)
    for m in MATS.values(): n=m.node_tree.nodes.new('ShaderNodeTexImage'); n.image=im; m.node_tree.nodes.active=n
    S.cycles.samples=spp; S.cycles.use_denoising=False; B=S.render.bake; B.view_from='ACTIVE_CAMERA'; B.margin=0; B.use_clear=False; B.margin_type='EXTEND'
    for o in L:
        for g in ('plate','rug'):
            if g in O: O[g].hide_render=(o.name!=g)
        for g in O:
            if loose(g): O[g].hide_render=not loose(o.name)   # a loose thing leaves no shade in the room's own paint
        bpy.ops.object.select_all(action='DESELECT'); o.hide_render=False; o.select_set(True); bpy.context.view_layer.objects.active=o; B.view_from='ABOVE_SURFACE' if o.name in ('plate','ball') else 'ACTIVE_CAMERA'; bpy.ops.object.bake(type='COMBINED',use_clear=False); print('baked',o.name,'%.0f s'%(time.time()-t0))
    a=np.empty(size*size*4,'f'); im.pixels.foreach_get(a); a=a.reshape(size,size,4)[:,:,:3]; np.save(f'/tmp/{home}.npy',a); ok=a.max(2)>1e-4; a=denoise(a); a=fill(a,ok); a=tone(a); save(a,f'{OUT}/{home}.webp',q)
    # the shapes
    parts=[];body=b''
    for o in L:
        me=o.data; me.calc_loop_triangles(); uv=np.empty(len(me.loops)*2,'f'); me.uv_layers['A'].data.foreach_get('uv',uv); uv=np.clip(np.round(uv.reshape(-1,2)*65535),0,65535).astype(int); co=np.empty(len(me.vertices)*3,'f'); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); co=np.c_[co[:,0],co[:,2],-co[:,1]]; co=np.round(co*2000).astype(int)
        seenv={};P=[];I=[]
        for tr in me.loop_triangles:
            for l in tr.loops:
                k=(*co[me.loops[l].vertex_index],*uv[l])
                if k not in seenv: seenv[k]=len(P); P.append(k)
                I.append(seenv[k])
        P=np.array(P); nv=len(P); assert nv<65536,(o.name,nv); nf=len(I)//3; top=0; H=[]
        for i in I: H.append(top-i); top=max(top,i+1)
        def two(a): a=np.asarray(a).astype('int64')&65535; return bytes((a&255).astype('uint8'))+bytes((a>>8).astype('uint8'))
        pc=b''.join(two(np.diff(P[:,k],prepend=0)) for k in range(5))+two(H); body+=pc; parts.append([o.name,nv,nf,pv.get(o.name)])
    hd=json.dumps(dict(parts=parts,view=[VW,VH,0,cy,zp],floor=info.get('floor','#caa'),move=info.get('move',{}),steam=info.get('steam',[]),**(dict(wide=True) if info.get('wide') else {}))).encode(); hd+=b' '*(-len(hd)%2); raw=b'R1'+struct.pack('<H',len(hd))+hd+body; open(f'{OUT}/{home}.room','wb').write(raw); open(f'{OUT}/{home}.room.gz','wb').write(gzip.compress(raw,9,mtime=0))
    print('faces',{o.name:len(o.data.polygons) for o in L}); print(home,parts,{f.split('/')[-1]:os.path.getsize(f) for f in (f'{OUT}/{home}.webp',f'{OUT}/{home}.room.gz',f'{OUT}/{home}.room')})
