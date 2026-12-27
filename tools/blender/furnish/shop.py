"""python shop.py <thing>... [spp]   the things for the garage, one by one: shape and painted light into out/<thing>.thing and .webp
Each is made at 0,0,0, stands where it will stand while its light is painted, and is written in its own measures."""
import sys,os,time,types,json,gzip,struct,math,numpy as np
sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]

import bpy; import bmesh; from mathutils.bvhtree import BVHTree; import kit,make as M; from kit import *
import bake as B, things as t, garage_bits as g, from_homes as f
OUT=HERE+'/out'
def eyes():
    """everywhere one could look at it from. What hangs on a wall or over the door: from all sides in front. Everything else: all the way
    round, wherever it stands and however it turns (the goldfish, the doves and the star turn by themselves: the half that nobody saw while
    they stood still was left out, and one looked through them. The owner saw it on 26 Dec 2026; tests/holes.mjs looks now)"""
    c,q,front=AT; L=[]
    for k in range(17 if front else 24):
        a=q+math.radians(-88+11*k if front else 15*k)
        for up,r in ((-24,5.),(-12,5.),(4,5.),(14,5.),(24,6.),(36,5.),(50,5.),(12,2.4),(34,2.4)): u=math.radians(up); L.append(C @ (c+Vector((math.sin(a)*math.cos(u),math.sin(u),math.cos(a)*math.cos(u)))*r))
    return [e for e in L if e.z>.3]      # never from under the floor
AT=[Vector((0,0,0)),0,False]
B.eyes=eyes
def sight(o):
    """closed shapes face outwards, open ones (a cloth, a leaf, a bowl) get a second face for their other side; what nobody can see goes"""
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=2e-6) if False else 0; bm.faces.ensure_lookup_table(); mw=o.matrix_world; E=eyes(); done=set(); twin=set()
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
        nf=sum(1 for i in isl if i in free); op=nf>.09*len(isl) and o.name!='x-star'      # a tube left open at its ends is still a tube, and so are the star's rays: its heart closes them
        if o.name=='x-cloud': flip.update(i for i in isl if (mw.to_3x3() @ bm.faces[i].normal).z<0)      # one skin that lies on the floor: only its upper side
        elif op:
            twin.update(isl)
        else:
            vol=0; o0=sum((bm.faces[i].calc_center_median() for i in isl),Vector())/len(isl)      # from its own middle: a tube is open at its ends
            for i in isl:
                g_=bm.faces[i]; q=1 if same[i] else -1; V=[v.co-o0 for v in g_.verts]
                for k in range(1,len(V)-1): vol+=q*V[0].dot(V[k].cross(V[k+1]))
            for i in isl:
                if (vol>0)!=same[i]: flip.add(i)
    two=[bm.faces[i] for i in twin]; bmesh.ops.reverse_faces(bm,faces=[bm.faces[i] for i in flip]); bm.normal_update()
    if two:      # a millimetre apart, or the one would lie in the shade of the other while its light is painted
        q=[g for g in bmesh.ops.duplicate(bm,geom=two)['geom'] if isinstance(g,bmesh.types.BMFace)]; bmesh.ops.reverse_faces(bm,faces=q); bm.normal_update(); V={v for g in q for v in g.verts}
        for v in V: v.co+=v.normal*.0012
    bm.faces.ensure_lookup_table(); bm.faces.index_update(); bm.normal_update(); T=BVHTree.FromBMesh(bm,epsilon=0); inv=mw.inverted(); E=[inv@e for e in E]; gone=[]
    for f in bm.faces:
        mid=f.calc_center_median(); V=[v.co for v in f.verts]; P=[mid]+[mid.lerp(v,.88) for v in V]+[mid.lerp((a+b)/2,k) for a,b in zip(V,V[1:]+V[:1]) for k in (.5,.92)]+[mid.lerp(v,.97) for v in V]; P+=[V[0].lerp(b.lerp(c,j/k),i/k) for b,c in zip(V[1:],V[2:]) for k in [min(14,int(max((b-V[0]).length,(c-V[0]).length,(c-b).length)/.03))] if k>2 for i in range(1,k+1) for j in range(k+1) if 0<i<=k]      # a big face may show in one corner only; ok=False
        for e in E:
            if f.normal.dot(e-mid)<=0: continue
            for p in P:
                d=p-e; n=d.length; h=T.ray_cast(e,d/n,n+.01)
                if h[2]==f.index or h[0] is None or h[3]>n-.003: ok=True; break
            if ok: break
        if not ok: gone.append(f)
    n=len(bm.faces); bmesh.ops.delete(bm,geom=gone,context='FACES'); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); bm.to_mesh(o.data); bm.free(); print('%s: %d of %d stay, %d turned'%(o.name,len(o.data.polygons),n,len(flip)))
# name: (what makes it, place, size, picture, parts that move: name -> pivot)
SPOT=dict(rug=((-1.5,0,.9),0),seat=((-2.6,0,-.2),.8),corner=((-2.6,0,-1.0),.4),wall=((-1.4,2.0,-1.0),0),table=((-2.9,0,1.0),.5),lamp=((-1.6,3.9,-.9),.3),door=((0,3.0,-1.0),0))
THINGS=dict(wave=('rug',lambda:t.rug_wave(),.9,512),cloud=('rug',lambda:t.rug_cloud(),1,512),
 fruit=('table',lambda:g.on_table(t.small_fruit),1,512),books=('table',lambda:g.on_table(t.small_books),1,512),goldfish=('table',lambda:g.on_table(g.goldfish),1,512),finder=('table',lambda:g.on_table(t.small_finder,.8),1,512),
 rainbow=('wall',t.wall_rainbow,1,512),biscuit=('wall',t.wall_biscuit,1,384),australia=('wall',t.wall_australia,1,512),singer=('wall',g.singer,1,512),
 star=('lamp',t.hang_star,1,256),doves=('lamp',t.hang_doves,1,256),lights=('door',g.lights,1,256),flags=('door',g.flags,1,512),
 # from the homes themselves (from_homes.py)
 oars=('wall',f.oars,1,384),lifering=('wall',f.lifering,1,256),tins=('table',f.tins,1,512),clocks=('wall',f.clocks,1,512),jars=('wall',f.jars,1,384),gumleaves=('table',f.gumleaves,1,512),signs=('wall',f.signs,1,512),salonstool=('seat',f.salonstool,1,256),
 mask=('wall',f.mask_,1,384),popcorn=('table',f.popcorn,1,512),goldkey=('wall',f.goldkey,1,384),cap=('corner',f.cap,1,384),nest=('table',f.nest_,1,512),bikehelmet=('wall',f.bikehelmet,1,384),mirrorball=('lamp',f.mirrorball,1,384),
 porthole=('wall',f.porthole,1,384),tanks=('corner',f.tanks,1,384),flippers=('wall',f.flippers,1,256),divinghelmet=('corner',f.divinghelmet,1,512),armchair=('seat',f.armchair,1,640),plant=('corner',f.plant,1,384),cake=('table',lambda:g.on_table(f.cake_),1,512),oldclock=('corner',f.oldclock,1,512),
 barrow=('corner',f.barrow,1,512),mushrooms=('table',f.mushrooms,1,384),hardhats=('wall',f.hardhats,1,384),cones=('table',f.cones,1,384),gloves=('wall',f.gloves,1,384),belt=('wall',f.belt,1,384),cornerstool=('seat',f.cornerstool,1,384),weights=('table',f.weights,1,256),ringbell=('wall',f.ringbell,1,256),
 hedge=('corner',f.hedge,1,512),pogo=('wall',f.pogo,1,384),wattle=('table',f.wattle,1,448),wateringcan=('table',f.wateringcan,1,384),flowerpots=('table',f.flowerpots,1,448),basket=('lamp',f.basket,1,448),
 beanbag=('seat',t.seat_beanbag,1,512),bath=('seat',t.seat_bath,1,640),alarm=('corner',g.alarm,1,640),lighthouse=('corner',t.corner_lighthouse,1,768))
def shop(n):
    kind,fn,s,_=THINGS[n]; (x,y,z),q=SPOT[kind]; AT[:]=[Vector((x,y-(.8 if kind=='lamp' else 0),z)),q,kind in ('wall','door')]
    def mk():
        kit.group('room'); fl=mat('#b98a5c','wood',.8); wl=mat('#c39b6d','wood',.9)
        if kind=='wall': box(wl,9,5,.1,(-1,2.2,-1.055),r=0)
        else: box(fl,9,.1,9,(-1,-.052 if kind!='rug' else -.05,0),r=0); box(wl,9,5,.1,(-1,2.5,-2.5),r=0)
        kit.group('x-'+n); XF[0]=T((x,y,z),(0,q,0),s); g.PART[0]='x-'+n; fn(); XF[0]=Matrix(); kit.group('room'); return dict(lamps=[],fill=330,sun=3.0)
    m=types.ModuleType('rooms.'+n); m.make=mk; sys.modules['rooms.'+n]=m; return T((x,y,z),(0,q,0),1)
TURNS=dict(goldfish='x-goldfish-fish',star='x-star',doves='x-doves',mirrorball='x-mirrorball-spins')
def mid_of(n,o): p=o.name.split('-')[2:]; return Vector(g.PIVOT[(n,p[0])]) if p else Vector((0,0,0))
def run(n,spp):
    t0=time.time(); size=THINGS[n][3]; at=shop(n); G.clear(); MATS.clear(); IMGS=[bpy.data.images.remove(i) for i in list(bpy.data.images) if i.name.startswith('bake')]; O,info=M.start(n); S=bpy.context.scene; L=[o for k,o in O.items() if loose(k)]
    full={o.name:len(o.data.polygons) for o in L}; [sight(o) for o in L]; B.unwrap(L,size)
    p,to=M.eye('car',1.2); p=Vector((.6,2.2,8.5)); S.camera=M.camera(p,to); im=bpy.data.images.new('bake',size,size,float_buffer=True)
    for m in MATS.values(): q=m.node_tree.nodes.new('ShaderNodeTexImage'); q.image=im; m.node_tree.nodes.active=q
    S.cycles.samples=spp; S.cycles.use_denoising=False; b=S.render.bake; b.view_from='ACTIVE_CAMERA'; b.margin=0; b.use_clear=False; b.margin_type='EXTEND'
    # what turns by itself has no side that is always in the light: painted once from each quarter, and the four together
    turns=[o for o in L if TURNS.get(n)==o.name]; pic=lambda:(lambda a:(im.pixels.foreach_get(a),a.reshape(size,size,4)[:,:,:3].copy())[1])(np.empty(size*size*4,'f')); parts4=[]
    for k in range(4 if turns else 1):
        for o in L:
            if k and o not in turns: continue
            if o in turns:
                piv=C @ at @ mid_of(n,o); o.matrix_world=Matrix.Translation(piv) @ Matrix.Rotation(k*HP,4,'Z') @ Matrix.Translation(-piv); bpy.context.view_layer.update()
            bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.bake(type='COMBINED',use_clear=False)
        parts4.append(pic())
    for o in turns: o.matrix_world=Matrix(); bpy.context.view_layer.update()
    a=np.mean(parts4,0); ok=a.max(2)>1e-4; a=B.denoise(a); a=B.tone(B.fill(a,ok)); B.save(a,f'{OUT}/{n}.webp',78)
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
