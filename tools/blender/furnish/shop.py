"""python shop.py <thing>... [spp]   the things for the garage, one by one: shape and painted light into out/<thing>.thing and .webp
Each is made at 0,0,0, stands where it will stand while its light is painted, and is written in its own measures."""
import sys,os,time,types,json,gzip,struct,math,numpy as np
sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]

import bpy; import bmesh; from mathutils.bvhtree import BVHTree; import kit,make as M; from kit import *
import bake as B, things as t, garage_bits as g
OUT=HERE+'/out'
def eyes():
    L=[]
    for a in (-30,-12,8,28,48):
        for y,r in ((2.4,8.),(1.2,6.),(3.6,6.)): q=math.radians(a); L.append(C @ Vector((-1.6+math.sin(q)*r,y,-.6+math.cos(q)*r)))
    return L
B.eyes=eyes
def sight(o):
    """closed shapes face outwards, open ones (a cloth, the inside of a bowl) face whoever looks; what nobody can see goes"""
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=2e-6) if False else 0; bm.faces.ensure_lookup_table(); mw=o.matrix_world; E=eyes(); done=set(); m0=E[7]
    # corners that touch count as one, or a ball that was poured in pieces would be open
    key=lambda v:tuple(round(c,4) for c in v.co); EF={}
    for f in bm.faces:
        K=[key(v) for v in f.verts]
        for a,b in zip(K,K[1:]+K[:1]): EF.setdefault((min(a,b),max(a,b)),[]).append((f.index,a<b))
    N={f.index:[] for f in bm.faces}; free=set()
    for L in EF.values():
        if len(L)!=2: free.update(i for i,_ in L)
        for i,d in L:
            for j,e in L:
                if j!=i: N[i].append((j,d!=e))
    flip=set()
    for f in bm.faces:
        if f.index in done: continue
        isl=[f.index]; same={f.index:True}; done.add(f.index)
        for i in isl:
            for j,ok in N[i]:
                if j not in done: done.add(j); same[j]=same[i]==ok; isl.append(j)
        nf=sum(1 for i in isl if i in free); op=nf>.09*len(isl)      # a tube left open at its ends is still a tube
        if op:
            for i in isl:
                g_=bm.faces[i]; mid=g_.calc_center_median(); 
                if g_.normal.dot(m0-mw@mid)<0: flip.add(i)
        else:
            vol=0
            for i in isl:
                g_=bm.faces[i]; q=1 if same[i] else -1; V=[v.co for v in g_.verts]
                for k in range(1,len(V)-1): vol+=q*V[0].dot(V[k].cross(V[k+1]))
            for i in isl:
                if (vol>0)!=same[i]: flip.add(i)
    bmesh.ops.reverse_faces(bm,faces=[bm.faces[i] for i in flip]); bm.normal_update(); T=BVHTree.FromBMesh(bm,epsilon=0); inv=mw.inverted(); E=[inv@e for e in E]; gone=[]
    for f in bm.faces:
        mid=f.calc_center_median(); P=[mid]+[mid.lerp(v.co,.85) for v in f.verts]; ok=False
        for e in E:
            if f.normal.dot(e-mid)<=0: continue
            for p in P:
                d=p-e; n=d.length; h=T.ray_cast(e,d/n,n+.01)
                if h[2]==f.index or h[0] is None or h[3]>n-.003: ok=True; break
            if ok: break
        if not ok: gone.append(f)
    n=len(bm.faces); bmesh.ops.delete(bm,geom=gone,context='FACES'); bm.to_mesh(o.data); bm.free(); print('%s: %d of %d stay, %d turned'%(o.name,len(o.data.polygons),n,len(flip)))
# name: (what makes it, place, size, picture, parts that move: name -> pivot)
SPOT=dict(rug=((-1.5,0,.9),0),seat=((-2.6,0,-.2),.8),corner=((-2.6,0,-1.0),.4),wall=((-1.4,2.0,-1.0),0),table=((-2.9,0,1.0),.5),lamp=((-1.6,3.9,-.9),.3),door=((0,3.0,-1.0),0))
THINGS=dict(wave=('rug',lambda:t.rug_wave(),.9,512),cloud=('rug',lambda:t.rug_cloud(),1,512),
 fruit=('table',lambda:g.on_table(t.small_fruit),1,512),books=('table',lambda:g.on_table(t.small_books),1,512),goldfish=('table',lambda:g.on_table(g.goldfish),1,512),finder=('table',lambda:g.on_table(t.small_finder,.8),1,512),
 rainbow=('wall',t.wall_rainbow,1,512),biscuit=('wall',t.wall_biscuit,1,384),australia=('wall',t.wall_australia,1,512),singer=('wall',g.singer,1,512),
 star=('lamp',t.hang_star,1,256),doves=('lamp',t.hang_doves,1,256),lights=('door',g.lights,1,256),flags=('door',g.flags,1,512),
 beanbag=('seat',t.seat_beanbag,1,512),bath=('seat',t.seat_bath,1,640),alarm=('corner',g.alarm,1,640),lampstand=('corner',t.corner_lampstand,1,512))
def shop(n):
    kind,fn,s,_=THINGS[n]; (x,y,z),q=SPOT[kind]
    def mk():
        kit.group('room'); fl=mat('#b98a5c','wood',.8); wl=mat('#c39b6d','wood',.9)
        if kind=='wall': box(wl,9,5,.1,(-1,2.2,-1.055),r=0)
        else: box(fl,9,.1,9,(-1,-.052 if kind!='rug' else -.05,0),r=0); box(wl,9,5,.1,(-1,2.5,-2.5),r=0)
        kit.group('x-'+n); XF[0]=T((x,y,z),(0,q,0),s); g.PART[0]='x-'+n; fn(); XF[0]=Matrix(); kit.group('room'); return dict(lamps=[],fill=330,sun=3.0)
    m=types.ModuleType('rooms.'+n); m.make=mk; sys.modules['rooms.'+n]=m; return T((x,y,z),(0,q,0),1)
def run(n,spp):
    t0=time.time(); size=THINGS[n][3]; at=shop(n); G.clear(); MATS.clear(); IMGS=[bpy.data.images.remove(i) for i in list(bpy.data.images) if i.name.startswith('bake')]; O,info=M.start(n); S=bpy.context.scene; L=[o for k,o in O.items() if loose(k)]
    full={o.name:len(o.data.polygons) for o in L}; [sight(o) for o in L]; B.unwrap(L,size)
    p,to=M.eye('car',1.2); p=Vector((.6,2.2,8.5)); S.camera=M.camera(p,to); im=bpy.data.images.new('bake',size,size,float_buffer=True)
    for m in MATS.values(): q=m.node_tree.nodes.new('ShaderNodeTexImage'); q.image=im; m.node_tree.nodes.active=q
    S.cycles.samples=spp; S.cycles.use_denoising=False; b=S.render.bake; b.view_from='ACTIVE_CAMERA'; b.margin=0; b.use_clear=False; b.margin_type='EXTEND'
    for o in L: bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.bake(type='COMBINED',use_clear=False)
    a=np.empty(size*size*4,'f'); im.pixels.foreach_get(a); a=a.reshape(size,size,4)[:,:,:3]; ok=a.max(2)>1e-4; a=B.denoise(a); a=B.tone(B.fill(a,ok)); B.save(a,f'{OUT}/{n}.webp',78)
    inv=(C @ at).inverted(); parts=[]; body=b''; two=lambda a:(lambda a:bytes((a&255).astype('uint8'))+bytes((a>>8).astype('uint8')))(np.asarray(a).astype('int64')&65535); lo=np.array([9.]*3); hi=-lo
    for o in L:
        me=o.data; me.calc_loop_triangles(); uv=np.empty(len(me.loops)*2,'f'); me.uv_layers['A'].data.foreach_get('uv',uv); uv=np.clip(np.round(uv.reshape(-1,2)*65535/16)*16,0,65535).astype(int); w=inv @ o.matrix_world
        co=np.array([(w @ v.co)[:] for v in me.vertices]); q=np.round(co*1000).astype(int); lo=np.minimum(lo,co.min(0)); hi=np.maximum(hi,co.max(0)); seen={}; P=[]; I=[]
        for tr in me.loop_triangles:
            for l in tr.loops:
                k=(*q[me.loops[l].vertex_index],*uv[l])
                if k not in seen: seen[k]=len(P); P.append(k)
                I.append(seen[k])
        P=np.array(P); H=[]; top=0
        for i in I: H.append(top-i); top=max(top,i+1)
        body+=b''.join(two(np.diff(P[:,k],prepend=0)) for k in range(5))+two(H); nm=o.name.split('-')[2] if o.name.count('-')>1 else ''; parts.append([nm,len(P),len(I)//3,g.PIVOT.get((n,nm))])
    hd=json.dumps(dict(parts=parts,box=[[round(float(v),3) for v in lo],[round(float(v),3) for v in hi]])).encode(); hd+=b' '*(-len(hd)%2); raw=b'T1'+struct.pack('<H',len(hd))+hd+body
    open(f'{OUT}/{n}.thing','wb').write(raw); open(f'{OUT}/{n}.thing.gz','wb').write(gzip.compress(raw,9,mtime=0))
    print('%-10s faces %s of %s, box %s, shape %.1f KB, picture %.1f KB, %.0f s'%(n,[p[:3] for p in parts],full,json.loads(hd)['box'],os.path.getsize(f'{OUT}/{n}.thing.gz')/1e3,os.path.getsize(f'{OUT}/{n}.webp')/1e3,time.time()-t0),flush=True)
if __name__=='__main__':
    a=sys.argv[1:]; spp=int(a.pop()) if a[-1].isdigit() else 24
    for n in (THINGS if a==['all'] else a): run(n,spp)
