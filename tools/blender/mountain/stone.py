"""stone.py: what the hall's outside and inside share. Game axes: x right, y up, z to the front; one unit as beside the characters.
Every part has a colour and a stuff; put() keeps it. bake() lets Cycles light everything and writes the light into the points;
write() stores points, their lit colour, and how much each part shines."""
import bpy,bmesh,math,os,sys,numpy as np
sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
from mathutils import Matrix,Vector
from mathutils.bvhtree import BVHTree
from carkit import _box,_ball,_cyl,_ring,_tube,T,C,HP,obj,mods,reset,join
from grow import lin
PARTS=[]; PI=math.pi
SHINE=dict(stone=0.,cloth=0.,wood=.12,plank=.18,gold=1.,tile=.22,glass=.5,glow=0.,polish=.30)
def put(o,col,stuff='stone',grp='hall',fine=None): o['col']=col; o['stuff']=stuff; o['grp']=grp; o['fine']=fine or 0.; PARTS.append(o); return o
def box(col,w,h,d,pos,r=.05,rot=(0,0,0),stuff='stone',seg=1,**k): return put(_box(w,h,d,r,T(pos,rot),seg),col,stuff,**k)
def cyl(col,r0,r1,h,pos,rot=(0,0,0),stuff='stone',seg=28,bev=.03,**k): return put(_cyl(r0,r1,h,T(pos,rot),seg,bev),col,stuff,**k)
def ball(col,s,pos,rot=(0,0,0),stuff='gold',u=12,v=8,**k): return put(_ball(T(pos,rot,(s,)*3 if not hasattr(s,'__len__') else s),u,v),col,stuff,**k)
def ring(col,R,r,pos,rot=(0,0,0),scl=(1,1,1),stuff='gold',u=32,v=6,arc=2*PI,**k): return put(_ring(R,r,T(pos,rot,scl),u,v,arc),col,stuff,**k)
def tube(col,pts,r,stuff='gold',seg=8,sub=0,closed=False,**k): return put(_tube(pts,r,seg,sub,closed),col,stuff,**k)
def lathe(col,prof,pos,stuff='stone',seg=32,rot=(0,0,0),**k): # prof: [(radius, height)], a pair with the same point twice makes an edge
    bm=bmesh.new(); V=[[bm.verts.new((r*math.cos(a),y,r*math.sin(a))) for a in [2*PI*i/seg for i in range(seg)]] for r,y in prof]
    for a,b in zip(V,V[1:]):
        for i in range(seg): bm.faces.new((a[i],b[i],b[(i+1)%seg],a[(i+1)%seg]))
    bm.faces.new(V[-1]); bm.faces.new(V[0][::-1]); bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=1e-5); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return put(obj(bm,T(pos,rot)),col,stuff,**k)
def prism(shape,depth,M,bev=0.): # a flat outline (x, y), thick along z from 0 to depth
    bm=bmesh.new(); f=bm.faces.new([bm.verts.new((x,y,0)) for x,y in shape]); r=bmesh.ops.extrude_face_region(bm,geom=[f]); bmesh.ops.translate(bm,verts=[v for v in r['geom'] if isinstance(v,bmesh.types.BMVert)],vec=(0,0,depth)); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if bev: bmesh.ops.bevel(bm,geom=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z)<1e-6],offset=bev,segments=2,profile=.6,affect='EDGES')
    return obj(bm,M)
def arch(w,h,n=14,flat=1.): return [(-w/2,0)]+[(-math.cos(i/n*PI)*w/2,h-w/2*flat+math.sin(i/n*PI)*w/2*flat) for i in range(n+1)]+[(w/2,0)] # an opening: w wide, h high, round on top
def rim(w,h,n=18,flat=1.,foot=0.): return [(-w/2,foot,0)]+[(-math.cos(i/n*PI)*w/2,h-w/2*flat+math.sin(i/n*PI)*w/2*flat,0) for i in range(n+1)]+[(w/2,foot,0)]
def cut(o,L):
    c=join(L); mods(o,('BOOLEAN',dict(object=c,operation='DIFFERENCE',solver='EXACT'))); bpy.data.objects.remove(c,do_unlink=True); return o
def move(pts,M): return [M @ Vector(p) for p in pts]
def column(x,y,z,h,r=.3,col='#fffaf2',gold='#e9b23c',seg=24,flutes=True,**k):
    """a fluted column with a round foot and a head of leaves"""
    b=h*.05+.10; box('#efe3cd',r*2.9,b*.55,r*2.9,(x,y+b*.27,z),.03,**k); lathe(gold,[(r*1.36,0),(r*1.42,b*.20),(r*1.30,b*.42),(r*1.12,b*.5)],(x,y+b*.5,z),'gold',seg,**k)
    s=y+b; H=h-b*1.4-r*1.5; n=seg*2; bm=bmesh.new(); V=[]
    for j in range(6):
        t=j/5; q=r*(1-.13*t**1.4+.02*math.sin(t*PI)); V.append([bm.verts.new((q*(1-(.055 if (i%4 in(1,2) and flutes) else 0))*math.cos(2*PI*i/n),s+H*t,q*(1-(.055 if (i%4 in(1,2) and flutes) else 0))*math.sin(2*PI*i/n))) for i in range(n)])
    for a,c in zip(V,V[1:]):
        for i in range(n): bm.faces.new((a[i],c[i],c[(i+1)%n],a[(i+1)%n]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); put(obj(bm,T((x,0,z))),col,'stone',**k); t=s+H
    ring(gold,r*.93,r*.11,(x,t,z),(HP,0,0),u=seg,v=6,**k); lathe(gold,[(r*.86,0),(r*.92,r*.35),(r*1.10,r*.75),(r*1.42,r*1.12),(r*1.35,r*1.22)],(x,t,z),'gold',seg,**k)
    for i in range(8): a=i/8*2*PI+.39; ball('#ffd978',(r*.20,r*.42,r*.12),(x+math.cos(a)*r*1.06,t+r*.62,z+math.sin(a)*r*1.06),(0,-a+HP,0),'gold',8,6,**k)
    box('#fff6e6',r*2.9,r*.34,r*2.9,(x,t+r*1.38,z),.03,**k); return t+r*1.55
def split(o,L): # no side longer than L, so that light and shade find points to stand on
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3])
    for _ in range(9):
        e=[e for e in bm.edges if e.calc_length()>L]
        if not e: break
        bmesh.ops.subdivide_edges(bm,edges=e,cuts=1); bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3])
    bm.to_mesh(o.data); bm.free()
def material(col,stuff):
    k=col+stuff; m=bpy.data.materials.get(k)
    if m: return m
    m=bpy.data.materials.new(k); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; c=lin(col); b.inputs['Roughness'].default_value=.8; b.inputs['Specular IOR Level'].default_value=.0
    if stuff=='glow':
        t.nodes.remove(b); e=t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(*c,1); e.inputs[1].default_value=1.; t.links.new(e.outputs[0],t.nodes['Material Output'].inputs[0]); return m
    if stuff in('stone','wood','plank'): # not one flat colour: soft clouds in the stone, long grain in the wood
        n=t.nodes.new('ShaderNodeTexNoise'); g=t.nodes.new('ShaderNodeNewGeometry'); mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=dict(stone=(1,1,1),wood=(9,9,1.2),plank=(1.1,13,13))[stuff]; n.inputs['Scale'].default_value=.9 if stuff=='stone' else 1.6; n.inputs['Detail'].default_value=5; t.links.new(g.outputs['Position'],mp.inputs[0]); t.links.new(mp.outputs[0],n.inputs[0]); r=t.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value=.3; r.inputs[2].default_value=.7; r.inputs[3].default_value=.90 if stuff=='stone' else .72; r.inputs[4].default_value=1.05 if stuff=='stone' else 1.15; t.links.new(n.outputs[0],r.inputs[0]); x=t.nodes.new('ShaderNodeVectorMath'); x.operation='SCALE'; x.inputs[0].default_value=c; t.links.new(r.outputs[0],x.inputs['Scale']); t.links.new(x.outputs[0],b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value=(*c,1)
    return m
def slim(k):
    for o in PARTS:
        n=len(o.data.polygons)
        if o['stuff']=='gold' and n>40 or k<.7 and n>60: mods(o,('DECIMATE',dict(ratio=k if o['stuff']=='gold' else min(1,k*1.5),use_collapse_triangulate=True)))
def ready(fine,k=1.):
    for o in PARTS:
        split(o,(o['fine']*k) or (fine if o['stuff'] in('stone','tile','wood','plank','cloth') else 4.)); me=o.data; bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.split_edges(bm,edges=[e for e in bm.edges if len(e.link_faces)==2 and e.calc_face_angle(0)>.62]); bm.to_mesh(me); bm.free(); me.materials.clear(); me.materials.append(material(o['col'],o['stuff'])); me.update()
        for p in me.polygons: p.use_smooth=True
def light(samples=96):
    """Cycles puts the light of the sun, the sky and everything round about into every point. It is measured a little inside each
    face and not on the corner itself, because corners often stand inside a neighbour, where it is black"""
    S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.samples=samples; S.cycles.max_bounces=8; S.cycles.diffuse_bounces=6; S.render.bake.use_pass_direct=S.render.bake.use_pass_indirect=S.render.bake.use_pass_color=True; S.render.bake.target='VERTEX_COLORS'; bpy.context.view_layer.update()
    V=[];F=[];k=0; probes={}
    for o in PARTS:
        me=o.data; n=len(me.vertices); P=np.empty(n*3,np.float32); me.vertices.foreach_get('co',P); P=P.reshape(-1,3)+np.array(o.location,np.float32); Q=np.empty(len(me.polygons)*3,np.int32); me.polygons.foreach_get('vertices',Q); Q=Q.reshape(-1,3); V.append(P);F.append(Q+k);k+=n
        t=P[Q]; c=t.mean(1,keepdims=True); N=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); A=np.linalg.norm(N,axis=1); N/=np.maximum(A,1e-12)[:,None]; p=(t+(c-t)*.30+N[:,None]*.004).reshape(-1,3)
        m=bpy.data.meshes.new('probe'); m.vertices.add(len(p)); m.vertices.foreach_set('co',p.astype(np.float32).ravel()); m.loops.add(len(p)); m.loops.foreach_set('vertex_index',np.arange(len(p),dtype=np.int32)); m.polygons.add(len(p)//3); m.polygons.foreach_set('loop_start',np.arange(0,len(p),3,dtype=np.int32)); m.update(); m.materials.append(me.materials[0]); probes[o.name]=(m,Q,p,np.repeat(N,3,0),np.repeat(A,3),o['stuff']=='glow')
    tree=BVHTree.FromPolygons(np.concatenate(V).tolist(),np.concatenate(F).tolist())
    for glow in (False,True):
        L=[o for o in PARTS if probes[o.name][5]==glow]
        if not L: continue
        # one mesh for each material, so that the baking goes in few passes
        G={}
        for o in L: G.setdefault(o.data.materials[0].name,[]).append(o)
        for mn,ob in G.items():
            pts=np.concatenate([probes[o.name][2] for o in ob]); m=bpy.data.meshes.new('all'); n=len(pts); m.vertices.add(n); m.vertices.foreach_set('co',pts.astype(np.float32).ravel()); m.loops.add(n); m.loops.foreach_set('vertex_index',np.arange(n,dtype=np.int32)); m.polygons.add(n//3); m.polygons.foreach_set('loop_start',np.arange(0,n,3,dtype=np.int32)); m.update(); m.materials.append(bpy.data.materials[mn]); po=bpy.data.objects.new('all',m); bpy.context.collection.objects.link(po)
            for v in ('visible_diffuse','visible_shadow','visible_glossy','visible_transmission'): setattr(po,v,False)
            a=m.color_attributes.new('lit','FLOAT_COLOR','POINT'); m.color_attributes.active_color=a; bpy.ops.object.select_all(action='DESELECT'); po.select_set(True); bpy.context.view_layer.objects.active=po; bpy.ops.object.bake(type='EMIT' if glow else 'DIFFUSE')
            c=np.empty(n*4,np.float32); a.data.foreach_get('color',c); c=c.reshape(-1,4)[:,:3]; at=0
            for o in ob:
                _,Q,p,N,A,_g=probes[o.name]; q=c[at:at+len(p)].copy(); at+=len(p); ok=np.ones(len(p))
                if not glow:
                    for i in np.where(q.max(1)<.12)[0]:
                        h=tree.ray_cast(Vector(p[i]),Vector(N[i]),6.)
                        if h[0] is not None and h[1].dot(Vector(N[i]))>.02: ok[i]=0 # behind the skin of something else: it stands inside
                nv=len(o.data.vertices); I=Q.ravel(); w=ok*(A+1e-6); W=np.bincount(I,w,nv); C_=np.stack([np.bincount(I,w*q[:,j],nv) for j in range(3)],1); good=W>0; C_[good]/=W[good][:,None]
                for _ in range(12): # hidden points take the colour of the seen ones beside them
                    if good.all(): break
                    T_=C_[Q]; g=good[Q]; s=(T_*g[...,None]).sum(1); k_=g.sum(1); I2=Q.ravel(); s3=np.repeat(s,3,0); k3=np.repeat(k_,3); a_=np.bincount(I2,k3,nv); b_=np.stack([np.bincount(I2,s3[:,j],nv) for j in range(3)],1); new=(~good)&(a_>0); C_[new]=b_[new]/a_[new][:,None]; good=good|new
                l=o.data.color_attributes.get('lit') or o.data.color_attributes.new('lit','FLOAT_COLOR','POINT'); l.data.foreach_set('color',np.c_[C_,np.ones(nv)].astype(np.float32).ravel())
            bpy.data.objects.remove(po,do_unlink=True)
def tone(c,k): c=c*k; return c*(1+c/ (2.6*2.6))/(1+c*.62)*1.30 # bright places lose a little, none burns out
from walk import walk,high
def write(path,expo=1.):
    import json,struct,gzip
    from pack import delta,planes,save
    G={}; CH={}
    for o in PARTS:
        me=o.data; n=len(me.vertices); P=np.empty(n*3,np.float32); me.vertices.foreach_get('co',P); P=P.reshape(-1,3); Q=np.stack([P[:,0],P[:,2],-P[:,1]],1); c=np.empty(n*4,np.float32); me.color_attributes['lit'].data.foreach_get('color',c); c=c.reshape(-1,4)[:,:3]; F=np.empty(len(me.polygons)*3,np.int32); me.polygons.foreach_get('vertices',F)
        c=np.clip(c,0,1) if o['stuff']=='glow' else np.clip(tone(c,expo),0,1); g=o['grp']; g+=str(CH.get(g,0)//60000 or ''); CH[o['grp']]=CH.get(o['grp'],0)+n; G.setdefault(g,[]).append((Q,np.sqrt(c),np.full(n,SHINE[o['stuff']]),F.reshape(-1,3)))
    head=dict(parts=[]); B=[]
    for g,L in G.items():
        k=0;Q=[];Cc=[];S=[];F=[]
        for q,c,s,f in L:
            f=walk(f); order=np.full(len(q),-1); m=0
            for i in f.ravel():
                if order[i]<0: order[i]=m; m+=1
            inv=np.argsort(np.where(order<0,1<<30,order),kind='stable')[:m]; Q.append(q[inv]);Cc.append(c[inv]);S.append(s[inv]);F.append(order[f]+k);k+=m
        Q=np.concatenate(Q);Cc=np.round(np.concatenate(Cc)*127).astype(np.int64);S=np.concatenate(S);F=np.concatenate(F)
        B+=[planes(delta(np.round(Q*500),np.int16).T.copy()),delta(Cc,np.int8).T.tobytes(),np.round(S*100).astype(np.uint8).tobytes(),planes(high(F).astype(np.uint32).view(np.uint16).reshape(-1,2)[:,0].copy()) if len(Q)<65536 else 1/0]; head['parts'].append([g,len(Q),len(F)])
    print(head); save(path,head,B)
def look(path,eye,at,lens=35,size=(1280,720),samples=32):
    S=bpy.context.scene; c=bpy.data.cameras.get('look') or bpy.data.cameras.new('look'); c.lens=lens; co=bpy.data.objects.get('look') or bpy.data.objects.new('look',c)
    if co.name not in S.collection.objects: S.collection.objects.link(co)
    b=lambda p:Vector((p[0],-p[2],p[1])); co.location=b(eye); co.rotation_euler=(b(at)-b(eye)).to_track_quat('-Z','Y').to_euler(); S.camera=co; S.render.resolution_x,S.render.resolution_y=size; S.cycles.samples=samples; S.cycles.use_denoising=True; S.render.filepath=os.path.abspath(path); bpy.ops.render.render(write_still=True)
