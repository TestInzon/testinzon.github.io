"""The workshop for the ten homes, in Blender. Everything is given the way the game uses it: x to the right, y up, z towards whoever looks in.
A thing is poured into one of the groups (room, plate, rug, or something that moves); far() things are only seen through the door."""
import bpy, bmesh, math, numpy as np, random, os, sys, json
from mathutils import Matrix, Vector
HP=math.pi/2; TAU=math.pi*2; HERE=os.path.dirname(os.path.abspath(__file__))
C=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))      # game -> Blender
MATS={}; DEF={}; G={}; CUR=['room']; rng=random.Random(7)
def group(n): CUR[0]=n; G.setdefault(n,dict(v=[],f=[],uv=[],m=[],t=[],s=[],b=[],n=0))
def lin(h):
    if not isinstance(h,str): return h
    h=h.lstrip('#'); return tuple((c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4) for c in [int(h[i:i+2],16)/255 for i in (0,2,4)])
def shade(h,k): return tuple(min(1,c*k) for c in lin(h))
def mix(a,b,k): a,b=lin(a),lin(b); return tuple(x+(y-x)*k for x,y in zip(a,b))
# ---- stuffs: a grain (picture, brought to an even grey) times our own colour ----
GRAIN=dict(wood=('ash_veneer',1.1,1.8,.5),oak=('black_oak_veneer',.9,1.9,.6),old=('brown_planks_09',.9,1.0,.7),bark=('bark_brown_02',.7,1.0,1.2),gum=('bark_bluegum',.45,.30,.35),thatch=('thatch_roof_angled',1.4,1.3,1.2),
  soil=('excavated_soil_wall',.5,1.0,.6),brick=('castle_brick_01',.5,.5,.6),stone=('clay_plaster',.6,1.5,.5),knit=('jersey_melange',5,.55,.6),linen=('rough_linen',3.2,2.6,.5),cord=('ribbed_corduroy',3,2.0,.6),denim=('denim_fabric',2,.6,.4),
  sand=('coast_sand_01',.45,.8,.5),grass=('leafy_grass',.7,.8,.8),red=('red_laterite_soil_stones',.45,1.2,.5),leather=('brown_leather',2.5,1.4,.4),plaster=('clay_plaster',.35,1.2,.25),rust=('rusty_metal_02',.6,.35,.2),palm=('palm_bark',.9,1.0,.9))
IMG={}
def grain(n):
    if n in IMG: return IMG[n]
    f,sc,con,bump=GRAIN[n]; from PIL import Image, ImageFilter
    a=np.asarray(Image.open(f'{HERE}/tex/{f}.jpg').convert('RGB').resize((1024,1024)),float)/255; l=a.dot([.3,.59,.11]); blur=np.asarray(Image.fromarray((l*255).astype('uint8')).filter(ImageFilter.GaussianBlur(170)),float)/255
    d=l/np.maximum(blur,.05); d=.5*np.clip(1+(d-1)*con,.25,1.75); p=f'{HERE}/tex/_{n}.png'; Image.fromarray((np.clip(d,0,1)*255).astype('uint8')).save(p); im=bpy.data.images.load(p); im.colorspace_settings.name='Non-Color'; IMG[n]=im; return im
def mat(col,g=None,rough=.7,metal=0,glow=0,coat=0,bump=1,clear=0):
    key=(lin(col),g,rough,metal,glow,coat,bump,clear)
    if key in MATS: return MATS[key]
    m=bpy.data.materials.new('m%d'%len(MATS)); m.use_nodes=True; N,L=m.node_tree.nodes,m.node_tree.links; B=N['Principled BSDF']
    B.inputs['Roughness'].default_value=rough; B.inputs['Metallic'].default_value=metal; B.inputs['Specular IOR Level'].default_value=.35
    if coat: B.inputs['Coat Weight'].default_value=coat; B.inputs['Coat Roughness'].default_value=.12
    tone=N.new('ShaderNodeAttribute'); tone.attribute_name='tone'; mul=N.new('ShaderNodeMix'); mul.data_type='RGBA'; mul.blend_type='MULTIPLY'; mul.inputs[0].default_value=1; mul.inputs[6].default_value=(*lin(col),1); L.new(tone.outputs['Color'],mul.inputs[7]); out=mul.outputs[2]
    if g:
        t=N.new('ShaderNodeTexImage'); t.image=grain(g); u=N.new('ShaderNodeUVMap'); u.uv_map='T'; mp=N.new('ShaderNodeMapping'); s=GRAIN[g][1]; mp.inputs['Scale'].default_value=(s,s,1); L.new(u.outputs[0],mp.inputs[0]); L.new(mp.outputs[0],t.inputs[0])
        k=N.new('ShaderNodeMath'); k.operation='MULTIPLY'; k.inputs[1].default_value=2; L.new(t.outputs[0],k.inputs[0]); m2=N.new('ShaderNodeMix'); m2.data_type='RGBA'; m2.blend_type='MULTIPLY'; m2.clamp_result=False; m2.inputs[0].default_value=1; L.new(out,m2.inputs[6]); L.new(k.outputs[0],m2.inputs[7]); out=m2.outputs[2]
        b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=min(1,GRAIN[g][3]*bump); b.inputs['Distance'].default_value=.012; L.new(t.outputs[0],b.inputs['Height']); L.new(b.outputs[0],B.inputs['Normal'])
    L.new(out,B.inputs['Base Color'])
    if glow: L.new(out,B.inputs['Emission Color']); B.inputs['Emission Strength'].default_value=glow
    if clear: B.inputs['Transmission Weight'].default_value=clear
    MATS[key]=m; m['i']=len(MATS)-1; return m
# ---- pouring ----
def T(pos=(0,0,0),rot=(0,0,0),scl=(1,1,1)):
    return Matrix.Translation(pos) @ Matrix.Rotation(rot[0],4,'X') @ Matrix.Rotation(rot[1],4,'Y') @ Matrix.Rotation(rot[2],4,'Z') @ Matrix.Diagonal((*(scl if hasattr(scl,'__len__') else (scl,)*3),1))
BACK=.35
loose=lambda n:n[:2] in ('x-','m-')   # things the game can leave out: x- a furnishing, m- a badge on the shelf
STAY=[False]   # floor_boards lays its boards where they belong, right to the wall that went back
def deeper(P):
    """the back wall and what stands there go .35 further back, so that the plate turns clear of it"""
    z=[-p[1] for p in P]; a,b=min(z),max(z)
    if loose(CUR[0]): g=G[CUR[0]]; d=g.setdefault('back',BACK if b<-2.0 else BACK*min(1,max(0,-1.25-(a+b)/2)/1.35)); return [(x,y+d,h) for x,y,h in P]   # a loose thing moves in one piece
    wall=min(abs(p[0]) for p in P)>3.38   # a side wall's boards and stones stretch, else a slit stays between those that go and those that don't
    if not wall and (b-a<1.25 or b<-2.0): return [(x,y+BACK,h) for x,y,h in P] if (a+b)/2<-1.25 else P
    f=lambda z:z if z>-1.25 else z-BACK if z<-2.6 else z-BACK*(-1.25-z)/1.35
    return [(x,-f(-y),h) for x,y,h in P]
def pour(bm,m,M=None,smooth=True,tone=None,along=0,uv=None,vary=.12,behind=False):
    """along: which of the thing's own axes the grain runs along. behind: only seen through joints, so it always stays and gets little paint. behind=2: a wall that always stays whole."""
    g=G[CUR[0]]; M=C @ (M or Matrix()); off=(rng.random()*9,rng.random()*9); k=(1+vary*(rng.random()*2-1)) if tone is None else tone; tn=k if hasattr(k,'__len__') else (k,k*(1+.02*(rng.random()-.5)),k)
    P=[(M @ v.co)[:] for v in bm.verts]
    if (CUR[0] in ('room','green') or loose(CUR[0])) and not STAY[0]: P=deeper(P)
    flip=M.determinant()<0; bm.verts.ensure_lookup_table(); bm.verts.index_update(); bm.normal_update(); base=g['n']; g['v'].extend(P); g['n']+=len(bm.verts); o1,o2=[a for a in (0,1,2) if a!=along]
    for f in bm.faces:
        n=f.normal; ax=max(range(3),key=lambda a:abs(n[a])); idx=[v.index+base for v in f.verts]; 
        if uv: q=[uv(v.co,f) for v in f.verts]
        elif ax==along: q=[(v.co[o1],v.co[o2]) for v in f.verts]
        else: w=o2 if ax==o1 else o1; q=[(v.co[along],v.co[w]) for v in f.verts]
        q=[(a+off[0],b+off[1]) for a,b in q]
        if flip: idx=idx[::-1]; q=q[::-1]
        g['f'].append(idx); g['uv'].extend(q); g['m'].append(m); g['t'].append(tn); g['s'].append(smooth(f) if callable(smooth) else smooth); g['b'].append(2 if behind==2 else behind and M.to_3x3().determinant()!=0)
    bm.free()
# ---- shapes ----
def box(m,w,h,d,pos,rot=(0,0,0),r=.02,seg=1,along=None,**k):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bm.transform(Matrix.Diagonal((w,h,d,1))); r=min(r,w*.45,h*.45,d*.45)
    if r>0: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=r,segments=seg,profile=.6,affect='EDGES')
    A=[w,h,d]; pour(bm,m,T(pos,rot),smooth=seg>1,along=A.index(max(A)) if along is None else along,**k)
def ball(m,r,pos,scl=(1,1,1),rot=(0,0,0),u=14,v=9,cut=None,**k):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=u,v_segments=v,radius=r); bm.transform(Matrix.Rotation(-HP,4,'X'))
    if cut is not None: bmesh.ops.delete(bm,geom=[x for x in bm.verts if x.co.y<cut*r-1e-5],context='VERTS')
    pour(bm,m,T(pos,rot,scl),**k)
def cyl(m,r0,r1,h,pos,rot=(0,0,0),seg=18,bev=.01,scl=1,cap=True,along=1,**k):
    P=[]; b=min(bev,h*.3,max(r0,r1)*.4)
    prof=([(0,0)] if cap else [])+([(max(r0-b,.0005),0),(r0,b)] if cap and b else [(r0,0)])+([(r1,h-b),(max(r1-b,.0005),h)] if cap and b else [(r1,h)])+([(0,h)] if cap else [])
    lathe(m,[(a,y-h/2) for a,y in prof],pos,rot,seg,scl,along=along,sharp=.5,**k)
def lathe(m,prof,pos=(0,0,0),rot=(0,0,0),seg=20,scl=1,arc=TAU,along=1,sharp=1.0,**k):
    bm=bmesh.new(); n=seg if arc>6.28 else seg+1; R=[]; hi,lo=max(y for _,y in prof),min(y for _,y in prof)
    if hi-lo>.02 and sum((a+c)/2*(d-b) for (a,b),(c,d) in zip(prof,prof[1:]))<-.08*(hi-lo)*max(a for a,_ in prof): prof=prof[::-1]   # always outside out
    for a,y in prof: R.append([bm.verts.new((0,y,0))] if a<1e-6 else [bm.verts.new((a*math.sin(arc*i/seg),y,a*math.cos(arc*i/seg))) for i in range(n)])
    fs=[]
    for A,B in zip(R,R[1:]):
        for i in range(seg):
            j=(i+1)%n
            if len(A)==1 and len(B)==1: continue
            f=(A[0],B[j],B[i]) if len(A)==1 else (A[i],A[j],B[0]) if len(B)==1 else (A[i],A[j],B[j],B[i]); fs.append(bm.faces.new(f))
    bm.normal_update(); rr=max(a for a,_ in prof)
    pour(bm,m,T(pos,rot,scl),uv=None if along!=1 else (lambda c,f,rr=rr:(c.y,math.atan2(c.x,c.z if c.z or c.x else 1)*rr) if abs(f.normal.y)<.8 else (c.x,c.z)),smooth=(lambda f:abs(f.normal.y)<.93) if sharp else True,**k)
def ring(m,R,r,pos,rot=(0,0,0),scl=1,u=26,v=7,arc=TAU,flat=1,**k):
    bm=bmesh.new(); full=arc>6.28; n=u if full else u+1; V=[[bm.verts.new(((R+r*math.cos(b))*math.cos(a),(R+r*math.cos(b))*math.sin(a),r*flat*math.sin(b))) for b in [TAU*j/v for j in range(v)]] for a in [arc*i/u for i in range(n)]]
    for i in range(u):
        A,B=V[i],V[(i+1)%n]
        for j in range(v): bm.faces.new((A[j],B[j],B[(j+1)%v],A[(j+1)%v]))
    pour(bm,m,T(pos,rot,scl),uv=lambda c,f:(math.atan2(c.y,c.x)*R,c.z*2),**k)
def soft(P,sub,closed=False):
    P=[Vector(p) for p in P]; n=len(P); Q=[]; g=lambda k:P[k%n] if closed else P[max(0,min(n-1,k))]
    for i in range(n if closed else n-1):
        a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
        for s in range(sub): t=s/sub; Q.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    if not closed: Q.append(P[-1])
    return Q
def tube(m,pts,r,seg=7,sub=5,closed=False,flat=1,caps=True,M=None,**k):
    """r: a number, or a function of how far along (0 to 1)."""
    P=soft(pts,sub,closed) if sub>1 else [Vector(p) for p in pts]; bm=bmesh.new(); n=len(P); rings=[]; up=None; L=[0]
    for a,b in zip(P,P[1:]): L.append(L[-1]+(b-a).length)
    for i,p in enumerate(P):
        t=(P[(i+1)%n]-P[i-1]) if closed else P[min(n-1,i+1)]-P[max(0,i-1)]; t.normalize()
        if up is None: up=Vector((0,1,0)) if abs(t.y)<.9 else Vector((1,0,0))
        s=t.cross(up).normalized(); up=s.cross(t).normalized(); q=r(i/(n-1)) if callable(r) else r
        rings.append([bm.verts.new(p+s*math.cos(a)*q+up*math.sin(a)*q*flat) for a in [TAU*j/seg for j in range(seg)]])
    rr=r(.5) if callable(r) else r; D={v.co.to_tuple(5):(L[i],j/seg*TAU*rr) for i,R in enumerate(rings) for j,v in enumerate(R)}
    for i in range(n if closed else n-1):
        A,B=rings[i],rings[(i+1)%n]
        for j in range(seg): bm.faces.new((A[j],A[(j+1)%seg],B[(j+1)%seg],B[j]))
    if not closed and caps: bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); pour(bm,m,M,uv=lambda c,f:D[c.to_tuple(5)],**k)
def rod(m,a,b,r,seg=7,r1=None,**k): tube(m,[a,b],r if r1 is None else (lambda t:r+(r1-r)*t),seg,1,**k)
def plate(m,shape,depth,pos=(0,0,0),rot=(0,0,0),scl=1,sub=1,bev=.01,holes=(),along=0,**k):
    """a flat outline (x, y) with holes, thick along z."""
    from mathutils.geometry import tessellate_polygon
    S=[[Vector((p.x,p.y,0)) for p in soft([(*q,0) for q in s],sub,True)] if sub>1 else [Vector((*q,0)) for q in s] for s in [shape,*holes]]
    bm=bmesh.new(); tr=tessellate_polygon(S); al=[p for s in S for p in s]; F=[bm.verts.new((p.x,p.y,depth/2)) for p in al]; B=[bm.verts.new((p.x,p.y,-depth/2)) for p in al]
    for a,b,c in tr:
        if len({a,b,c})<3: continue
        n=(al[b]-al[a]).cross(al[c]-al[a]).z
        if abs(n)<1e-9: continue
        if n<0: a,c=c,a
        try: bm.faces.new((F[a],F[b],F[c])); bm.faces.new((B[c],B[b],B[a]))
        except ValueError: pass
    o=0
    for s in S:
        n=len(s)
        for i in range(n):
            try: bm.faces.new((F[o+i],F[o+(i+1)%n],B[o+(i+1)%n],B[o+i]))
            except ValueError: pass
        o+=n
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); pour(bm,m,T(pos,rot,scl),smooth=False,along=along,**k)
def sheet(m,fn,nu,nv,M=None,thick=0,uvs=(1,1),**k):
    """a cloth: fn(u, v) gives the point, both 0 to 1."""
    bm=bmesh.new(); V=[[bm.verts.new(fn(i/nu,j/nv)) for j in range(nv+1)] for i in range(nu+1)]; D={}
    for i in range(nu+1):
        for j in range(nv+1): D[V[i][j].co.to_tuple(5)]=(i/nu*uvs[0],j/nv*uvs[1])
    for i in range(nu):
        for j in range(nv): bm.faces.new((V[i][j],V[i+1][j],V[i+1][j+1],V[i][j+1]))
    pour(bm,m,M,uv=lambda c,f:D[c.to_tuple(5)],**k)
def pillow(m,w,h,d,pos,rot=(0,0,0),M=None,**k):
    bm=bmesh.new(); n=9
    for s in (1,-1):
        V=[[bm.verts.new((w/2*(a:=2*i/n-1)*(1-.06*(1-b_*b_)),h/2*b_*(1-.06*(1-a*a)),s*d/2*((1-a**4)*(1-b_**4))**.5)) for b_ in [2*j/n-1 for j in range(n+1)]] for i in range(n+1)]
        for i in range(n):
            for j in range(n): q=(V[i][j],V[i+1][j],V[i+1][j+1],V[i][j+1]); bm.faces.new(q if s>0 else q[::-1])
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4); pour(bm,m,M or T(pos,rot),**k)
# ---- green things ----
def leaf(m,p,d,l,w,bend=.3,roll=0,curl=.25,**k):
    """one leaf from p along d; bend: hangs down; curl: sickle, as gum leaves are."""
    d=Vector(d).normalized(); s=d.cross(Vector((0,1,0))); s=s.normalized() if s.length>.05 else Vector((1,0,0)); n=s.cross(d); s,n=s*math.cos(roll)+n*math.sin(roll),n*math.cos(roll)-s*math.sin(roll)
    bm=bmesh.new(); p=Vector(p); R=[]
    for i,(t,q) in enumerate(((0,.12),(.28,.92),(.62,.8),(1,0))):
        c=p+d*l*t+s*curl*l*t*t*.6-Vector((0,bend*l*t*t,0)); R.append([bm.verts.new(c)] if q==0 else [bm.verts.new(c-s*w*q/2+n*w*.12*q),bm.verts.new(c),bm.verts.new(c+s*w*q/2+n*w*.12*q)])
    for A,B in zip(R,R[1:]):
        for j in range(2):
            bm.faces.new((A[j],A[j+1],B[0]) if len(B)==1 else (A[j],A[j+1],B[j+1],B[j]))
    pour(bm,m,vary=k.pop('vary',.3),**k)
def spray(m,stem,a,b,n,l,w,sag=.2,**k):
    """a twig from a to b with n leaves hanging off it."""
    a,b=Vector(a),Vector(b); c=(a+b)/2+Vector((0,sag*.5,0)); tube(stem,[a,c,b],lambda t:.014*(1-.6*t),5,3); Q=soft([a,c,b],10)
    for i in range(n):
        t=(i+.6)/n; p=Q[min(len(Q)-1,int(t*(len(Q)-1)))]; side=1 if i%2 else -1; d=(b-a).normalized(); o=d.cross(Vector((0,1,0))).normalized() if abs(d.y)<.95 else Vector((1,0,0)); q=d*.5+o*side*(.5+.5*rng.random())+Vector((0,-.55-.5*rng.random(),.5*rng.random()-.2)); leaf(m,p,q,l*(.7+.55*rng.random()),w*(.8+.4*rng.random()),.35,rng.random()*3,side*.35,**k)
def tuft(m,pos,r,n,l,w,scl=(1,1,1),up=.2,**k):
    """a round bush or a cloud of leaves."""
    for i in range(n):
        y=1-2*(i+.5)/n; q=math.sqrt(max(0,1-y*y)); a=i*2.399963; d=Vector((math.cos(a)*q,y,math.sin(a)*q)); p=Vector(pos)+Vector((d.x*scl[0],d.y*scl[1],d.z*scl[2]))*r*(.62+.3*rng.random()); leaf(m,p,d+Vector((0,up,0))+Vector((rng.random()-.5,rng.random()-.5,rng.random()-.5))*.9,l*(.7+.6*rng.random()),w,.3,rng.random()*3,.15,**k)
# ---- things several homes share ----
def planks(m,x0,x1,y0,y1,z,up=False,w=.28,d=.1,gap=.012,axis='z',inside=None,M=None,**k):
    """a boarded wall in the x y plane; inside(x, y) False leaves a hole (boards are cut in short pieces there)."""
    n=max(1,round((x1-x0 if up else y1-y0)/w))
    for i in range(n):
        if up: ww=(x1-x0)/n; a=(x0+ww*(i+.5),(y0+y1)/2,z); b=(ww-gap,y1-y0,d)
        else: ww=(y1-y0)/n; a=((x0+x1)/2,y0+ww*(i+.5),z); b=(x1-x0,ww-gap,d)
        if M is None: box(m,*b,a,r=.012,**k)
        else: box_M(m,b,M @ Matrix.Translation(a),**k)
def box_M(m,b,M,r=.012,**k):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bm.transform(Matrix.Diagonal((*b,1))); bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(r,min(b)*.4),segments=1,affect='EDGES'); pour(bm,m,M,smooth=False,along=b.index(max(b)),**k)
def floor_boards(m,w=.34,x=3.7,z0=-2.7,z1=4.2,y=-.09,d=.18,split=True,**k):
    """right to the back wall, which stands BACK further back than the rest (deeper): boards moved with it left one missing (Dec 26)"""
    STAY[0]=True; z0-=BACK; n=round((z1-z0)/w); w=(z1-z0)/n
    for i in range(n):
        z=z0+w*(i+.5); cut=-x+2*x*(.25+.5*rng.random()) if split else x
        if i: box(m,2*x,.02,.05,(0,y-d/2+.03,z-w/2),r=0,tone=.40,behind=True)
        for a,b in ((-x,cut),(cut,x)):
            if b-a>.05: box(m,b-a-.0005,d,w-.012,((a+b)/2,y,z),r=.012,vary=.14,**k)
    STAY[0]=False
def medals(x,y,z,wood,n=5,w=1.55):
    """the shelf with the badges: as many as somebody has, so each is a thing of its own"""
    box(wood,w,.07,.32,(x,y,z+.17),r=.02); gold=mat('#e8ae2a',rough=.28,metal=.85); cs=['#f7c531','#3f9fe6','#ee5f52','#3fc394','#9279d2']
    for s in (-1,1): box(wood,.06,.2,.24,(x+s*w*.38,y-.12,z+.13),r=.015)
    was=CUR[0]
    for i in range(n):
        group('m-%d'%(i+1)); a=x-w/2+w*(i+.5)/n; cyl(gold,.135,.135,.05,(a,y+.2,z+.18),(HP-.12,0,0),seg=22); cyl(mat(cs[i],rough=.35,coat=.6),.098,.098,.03,(a,y+.203,z+.208),(HP-.12,0,0),seg=20); star=[(math.sin(k*TAU/10)*(.055 if k%2==0 else .024),math.cos(k*TAU/10)*(.055 if k%2==0 else .024)) for k in range(10)]; plate(mat('#fff8e6',rough=.4),star,.014,(a,y+.205,z+.228),(-.12,0,0)); box(wood,.13,.05,.1,(a,y+.055,z+.18),r=.01)
    group(was)
def lantern(pos,col='#3a2f28',cord=.5,glow=9):
    x,y,z=pos; rod(mat('#2b2622',rough=.6),(x,y+cord,z),(x,y+.2,z),.01,5); lathe(mat(col,rough=.45,coat=.3),[(.03,.22),(.06,.19),(.2,.04),(.19,.035),(.05,.17)],(x,y,z)); ball(mat('#ffdf9a',glow=glow),.085,(x,y+.03,z),u=12,v=8)
def archstones(m,cx,hw,spring,z,n=13,t=.34,d=.34,low=0,rise=1.0,**k):
    """the wedge stones round an arch; rise 1: half round"""
    for i in range(n):
        a0,a1=math.pi*i/n+.015,math.pi*(i+1)/n-.015; P=lambda a,r:(cx-math.cos(a)*(hw+r),spring+math.sin(a)*(hw*rise+r)); plate(m,[P(a0,0),P((a0+a1)/2,0),P(a1,0),P(a1,t),P((a0+a1)/2,t),P(a0,t)][::-1],d,(0,0,z),vary=.16)
    for s in (-1,1):
        y=low; i=0
        while y<spring-.05: h=min(spring-y,.36+.08*(i%2)); box(m,t+.05*(i%2),h-.02,d,(cx+s*(hw+t/2+.025*(i%2)),y+h/2,z),r=.03,vary=.16); y+=h; i+=1
def arch_hole(cx,hw,spring,rise=1.0): return lambda x:None if abs(x-cx)>=hw else (0,spring+hw*rise*math.sqrt(max(0,1-((x-cx)/hw)**2)))
def masonry(m,x0,x1,z,top,hole,h=.33,wmin=.36,wmax=.66,d=.2,low=0,r=.05,vary=.16,M=None,mortar=None,seed=3):
    """rough stones in rows round an opening"""
    q=random.Random(seed); y=low; i=0; hi=max(top(x0+(x1-x0)*j/20) for j in range(21))
    if mortar is not None: boards(mortar,x0,x1,z-.05 if M is None else -.05,top,hole,w=(x1-x0)/16,d=d*.7,gap=0,low=low,vary=0,M=M,behind=True)
    while y<hi-.02:
        x=x0-(.2 if i%2 else 0)
        while x<x1-.02:
            w=wmin+(wmax-wmin)*q.random(); a,b=max(x,x0),min(x+w,x1); x+=w
            if b-a<.09: continue
            c=(a+b)/2; hh=min(h,min(top(a+.02),top(b-.02))-y)
            if hh<.08: continue
            Hs=[hole(a+(b-a)*k/6) for k in range(7)]; 
            if any(H and H[0]<y+hh*.7 and H[1]>y+hh*.3 for H in Hs):
                free=[a+(b-a)*k/6 for k,H in enumerate(Hs) if not(H and H[0]<y+hh*.7 and H[1]>y+hh*.3)]
                if not free: continue
                a,b=min(free),max(free); c=(a+b)/2
                if b-a<.1: continue
            if M is None: box(m,b-a-.025,hh-.025,d*(.85+.3*q.random()),(c,y+hh/2,z),r=r,seg=2,vary=vary)
            else: box_M(m,(b-a-.025,hh-.025,d*(.85+.3*q.random())),M @ Matrix.Translation((c,y+hh/2,0)),r=r,vary=vary)
        y+=h; i+=1
def swinging(pos,col='#3a2f28',cord=.5):
    """a lantern that sways a little: returns where it hangs (pivot)"""
    group('lamp'); lantern((0,-cord,0),col,cord); group('room'); return (pos[0],pos[1]+cord,pos[2])
def turntable(top,rim,mark,wooden=False):
    """the round plate the vehicle turns on (1.95 across the middle, .1 high)"""
    group('plate')
    if wooden=='slice':
        lathe(rim,[(2.0,0),(1.98,.05),(1.95,.085),(1.9,.1)],seg=48); R=[1.9,1.62,1.32,1.02,.72,.42,.16]
        for i,r in enumerate(R):
            q=R[i+1] if i+1<len(R) else 0; lathe(top,[(r,.1),(q+.012,.101),(q,.0985)],seg=48 if r>1 else 28,tone=.92+.12*(i%2),along=0)
    elif wooden:
        lathe(rim,[(2.0,0),(1.99,.06),(1.95,.088),(1.86,.088),(1.86,.06)],seg=56); n=11
        for i in range(n):
            z0,z1=-1.85+3.7*i/n,-1.85+3.7*(i+1)/n-.012; e=lambda z:math.sqrt(max(0,1.85**2-z*z)); a=[(z0+(z1-z0)*k/4) for k in range(5)]; bm=bmesh.new(); P=[bm.verts.new((-e(z),.1,z)) for z in a]; Q=[bm.verts.new((e(z),.1,z)) for z in a]
            for j in range(4): bm.faces.new((P[j],P[j+1],Q[j+1],Q[j]))
            pour(bm,top,smooth=False,vary=.12)
    else:
        lathe(rim,[(2.0,0),(1.99,.06),(1.95,.09),(1.9,.092)],seg=56); lathe(top,[(1.9,.092),(1.87,.1),(.6,.1),(0,.1)],seg=56)
    for i in range(16):
        a=i/16*TAU; box(mark,.17,.008,.05,(math.cos(a)*1.76,.103,math.sin(a)*1.76),(0,-a,0),r=0,vary=0)
    group('room')
def rug_round(a,b,c,r=1.05,g='knit',edge=0):
    group('rug'); y=0
    for i,(k0,k1,col) in enumerate([(1,.8,a),(.8,.62,b),(.62,.4,c),(.4,.2,b),(.2,0,a)]):
        lathe(mat(col,g,.95),[(r*k0,.012),(r*k0-.02,.022),(r*k1,.022)],seg=40,scl=(1,1,.66),along=0,sharp=0)
    if edge:
        for i in range(44):
            q=i/44*TAU; rod(mat(b,g,.95),(math.cos(q)*r,.012,math.sin(q)*r*.66),(math.cos(q)*(r+.09),.008,math.sin(q)*(r+.09)*.66),.012,4)
    group('room')
# ---- far away ----
def hills(col,z,y,amp,n,seed,w=60,rough=.9,g='grass',haze=0,hz='#cfe6f2'):
    r=random.Random(seed); ph=[r.random()*6 for _ in range(5)]; m=mat(mix(col,hz,haze),None,rough)
    def f(u,v):
        x=(u-.5)*w; h=sum(math.sin(x*(k+1)*n/w*TAU/2+ph[k])/(k+1.3) for k in range(5))*amp; q=math.sin(v*HP); return (x,-6+(y+6+h)*q,z+(1-v)*w*.22)
    sheet(m,f,70,10,vary=0)
def puff(x,y,z,s,col='#ffffff'):
    m=mat(col,rough=1,glow=.35); r=random.Random(int(x*31+y*7)); 
    for i in range(9): a=(i-4)/4; ball(m,s*(.62-.34*abs(a)+.12*r.random()),(x+a*s*1.45,y+.2*s*r.random()-.05*s,z+r.random()*s*.3),(1,.82,.8),u=18,v=12,vary=0)
def water(col,z0,z1,y,w=120,rough=.12,draw=True):
    m=mat(col,rough=rough); nt=m.node_tree
    if 'wave' not in m:
        m['wave']=1; n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.4; n.inputs['Detail'].default_value=3; tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.35,1.6,1); nt.links.new(tc.outputs['Object'],mp.inputs[0]); nt.links.new(mp.outputs[0],n.inputs[0]); b=nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.5; b.inputs['Distance'].default_value=.25; nt.links.new(n.outputs[0],b.inputs['Height']); nt.links.new(b.outputs[0],nt.nodes['Principled BSDF'].inputs['Normal'])
    if draw: sheet(m,lambda u,v:((u-.5)*w,y,z0+(z1-z0)*v),2,2,vary=0)
def gumtree(x,y,z,h,seed=1,leafcol='#7c9c62',bark='#d9cdbb',leaves=60,near=False,s=1):
    r=random.Random(seed); b=mat(bark,'gum',.8); lf=mat(leafcol,None,.6); lean=(r.random()-.5)*.25*h; top=Vector((x+lean,y+h*.62,z)); tube(b,[(x,y,z),(x+lean*.3,y+h*.3,z),top],lambda t:.045*h*s*(1-.55*t),8,3)
    for i in range(5):
        a=i/5*TAU+r.random(); e=top+Vector((math.cos(a)*h*.27,h*(.12+.22*r.random()),math.sin(a)*h*.2)); s0=top-Vector((lean*.3,h*.2*r.random(),0)); tube(b,[s0,(s0+e)/2+Vector((0,-.02*h,0)),e],lambda t:.018*h*s*(1-.6*t),5,3)
        for j in range(3): c=e+Vector(((r.random()-.5)*h*.25,(r.random()-.2)*h*.14,(r.random()-.5)*h*.2)); (tuft(lf,c,h*.12,leaves//3,h*.055,h*.016,(1.25,.7,1),up=-.5) if near else ball(lf,h*.115,c,(1.3,.72,1),u=12,v=8,vary=.25))
# ---- walls made of standing boards, with any top line and any opening ----
def skirting(m,h,line=None,x=1.8,z=-2.57,side=3.47,d=.03,z1=.5):
    """along the foot of the walls, with a rail on top of it if there is a stuff for one: flat enough for a picture to hang over it"""
    w=side+.02-x
    for s in (-1,1):
        box(m,w,h,d,(s*(x+w/2),h/2,z+d/2-.002),r=.006); box(m,d,h,z1-z-.01,(s*(side-d/2+.002),h/2,(z1+z)/2),r=.006)
        if line: box(line,w,.05,d+.012,(s*(x+w/2),h+.02,z+d/2),r=.012); box(line,d+.012,.05,z1-z-.01,(s*(side-d/2),h+.02,(z1+z)/2),r=.012)
def boards(m,x0,x1,z,top,hole=lambda x:None,w=.34,d=.1,gap=.012,low=0,n=6,vary=.1,M=None,behind=False,**k):
    """top(x): how high; hole(x): (from, to) or None. M turns the wall (a side wall)."""
    N=max(1,round((x1-x0)/w)); ww=(x1-x0)/N
    for i in range(N):
        a,b=x0+ww*i,x0+ww*(i+1)-gap; xs=[a+(b-a)*j/n for j in range(n+1)]; H=[hole(x) for x in xs]; tn=1+vary*(rng.random()*2-1); pcs=[]
        if not any(H): pcs=[[(x,low) for x in xs]+[(x,top(x)) for x in xs[::-1]]]
        else:
            q=[x for x,h in zip(xs,H) if h]; lo,hi=min(q),max(q)
            for side,cond in ((0,lambda h:h[0]>low+.02),(1,lambda h:True)):
                pt=[(x,(h[side] if h else sum(H[xs.index(q[0])] if x<lo else H[xs.index(q[-1])])/2)) for x,h in zip(xs,H)]
                if side==0:
                    if any(y>low+.02 for _,y in pt): pcs.append([(x,low) for x in xs]+[(x,max(low+.001,y)) for x,y in pt[::-1]])
                else: pcs.append(pt+[(x,top(x)) for x in xs[::-1]])
        if i and gap>.004:   # a dark strip within the joint, so that no daylight shows through, from neither side
            h=hole(a-gap/2); t=top(a)-.03
            for y0,y1 in ([(low,t)] if not h else [(low,h[0]-.03),(h[1]+.03,t)]):
                if y1-y0>.05: box_M(m,(.05,y1-y0,d*.88),(M or Matrix()) @ Matrix.Translation((a-gap/2,(y1+y0)/2,z)),r=0,tone=.42,behind=True)
        for s in pcs: plate_M(m,s,d,(M or Matrix()) @ Matrix.Translation((0,0,z)),tone=tn,behind=behind)
def plate_M(m,s,d,M,**k):
    bm=bmesh.new(); F=[bm.verts.new((*p,d/2)) for p in s]; B=[bm.verts.new((*p,-d/2)) for p in s]
    bm.faces.new(F); bm.faces.new(B[::-1]); n=len(s)
    for i in range(n): bm.faces.new((F[i],B[i],B[(i+1)%n],F[(i+1)%n]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4]); pour(bm,m,M,smooth=False,along=1,**k)
def side_wall(m,s,top,z1=.5,**k): # from the back (-2.6) towards us
    boards(m,-2.6,z1,0,(lambda x:top) if not callable(top) else top,M=Matrix.Translation((s*3.52,0,0)) @ Matrix.Rotation(-HP,4,'Y'),**k)
def round_hole(cx,cy,r):
    return lambda x:None if abs(x-cx)>=r else (cy-math.sqrt(r*r-(x-cx)**2),cy+math.sqrt(r*r-(x-cx)**2))
SIDE=lambda s:T((s*3.52,0,0),(0,s*HP,0))      # a wall's x runs along the room's depth: x = 2.6 is the back
def sun_tight(m,ridge,eave):   # one sheet over the roof boards, so that no thin streaks of sun fall on the wall
    a=math.atan2(ridge-eave,3.55); L=math.hypot(ridge-eave,3.55)+.3
    for s in (-1,1): plate_M(m,[(-1.6,-L/2),(1.12,-L/2),(1.12,L/2),(-1.6,L/2)],.02,Matrix.Translation((s*L/2*math.cos(a),ridge+.13-L/2*math.sin(a),-1.5)) @ Matrix.Rotation(-s*a,4,'Z') @ Matrix.Rotation(HP,4,'X') @ Matrix.Rotation(HP,4,'Z'))
def birdhouse(wall,side,roof,trim,rim,cx=-.05,cy=1.30,r=1.62,eave=2.75,ridge=5.05,floor=None,win=None):
    """the inside of a nesting box: boards, a steep roof, and the round hole with its perch"""
    top=lambda x:ridge-(ridge-eave)*abs(x)/3.55; hole=round_hole(cx,cy,r)
    boards(wall,-3.55,3.55,-2.62,top,hole)
    for s in (-1,1):
        side_wall(side,s,eave,hole=round_hole(*win) if win else (lambda x:None))
        if win:   # a round window in each side wall: its middle (depth, height) and how large
            for t in (3.455,3.585): ring(rim,win[2]+.02,.05,(s*t,win[1],win[0]),(0,HP,0),u=40,v=9)
    a=math.atan2(ridge-eave,3.55); L=math.hypot(ridge-eave,3.55)+.35
    for s in (-1,1):
        n=11
        for i in range(n): u=(i+.5)/n*L; box(roof,2.35,.09,L/n-.012,(s*(u*math.cos(a)),ridge+.06-u*math.sin(a),-1.5),(0,HP,0) if False else (0,0,0),r=0) if False else plate_M(roof,[(-1.17,-L/n/2+.006),(1.17,-L/n/2+.006),(1.17,L/n/2-.006),(-1.17,L/n/2-.006)],.09,Matrix.Translation((s*u*math.cos(a),ridge+.06-u*math.sin(a),-1.5)) @ Matrix.Rotation(-s*a,4,'Z') @ Matrix.Rotation(HP,4,'X') @ Matrix.Rotation(HP,4,'Z'),tone=.92+.16*rng.random())
        for z in (-2.45,-.42): rod_box(trim,(s*.0,ridge-.02,z),(s*(3.55+.2),eave-.02-.13,z),.16,.12)
    sun_tight(roof,ridge,eave)
    rod_box(trim,(0,ridge-.05,-2.6),(0,ridge-.05,-.35),.2,.16)
    ring(rim,r+.06,.13,(cx,cy,-2.56),u=56,v=8,flat=1.1); ring(trim,r+.21,.05,(cx,cy,-2.56),u=56,v=6)
    # the landing board: out through the hole, with a round perch along each side
    y=.15; w=1.06; b=mat('#d8b07a','wood',.7) if floor is None else floor
    plate_M(b,[(-w,0),(w,0),(w,.42),(-w,.42)],.05,Matrix.Translation((cx,y,-2.5)) @ Matrix.Rotation(HP+math.atan2(y-.02,.42),4,'X'))
    for i in range(2): rod(rim,(cx-w,y-.03-.06*i,-2.40+.18*i),(cx+w,y-.03-.06*i,-2.40+.18*i),.018,6)
    for i in range(16): box(b,2*w,.08,.42,(cx,y-.01-.05*i,-2.75-.44*i),(.11,0,0),r=.012,vary=.16)
    for s in (-1,1): rod(rim,(cx+s*w,y+.06,-2.7),(cx+s*w,y+.06-.8,-9.7),.06,9); [ball(mat('#ffe2a0',glow=5),.05,(cx+s*w,y+.15-.05*(i*1.7),-2.95-.75*i),u=8,v=6) for i in range(8)]
def rod_box(m,a,b,h,d,**k):
    a,b=Vector(a),Vector(b); l=(b-a).length; q=(b-a).normalized(); y=Vector((0,1,0)); y=(y-q*y.dot(q)).normalized() if abs(q.y)<.98 else Vector((1,0,0)); z=q.cross(y); R=Matrix((q,y,z)).transposed().to_4x4(); box_M(m,(l,h,d),Matrix.Translation((a+b)/2) @ R,r=.015,**k)
def frame(gold,back,x,y,z,w,h,b=.06,tilt=0):
    for s in (-1,1): box(gold,w+b*2,b,.07,(x,y+s*(h+b)/2,z),r=.02,seg=2); box(gold,b-.002,h+b*2-.002,.074,(x+s*(w+b)/2,y,z),r=.02,seg=2)
    box(back,w,h,.02,(x,y,z-.02),r=0,vary=0)
def small_birdhouse(x,y,z,s,wall,roof,rim,pole=5):
    wm,rm,tm=mat(wall,'wood',.7),mat(roof,'wood',.7),mat(rim,None,.6); cyl(mat('#a8794e','wood',.8),.09*s,.09*s,pole,(x,y-pole/2,z),seg=10)
    plate(wm,[(-.5*s,0),(.5*s,0),(.5*s,.8*s),(0,1.35*s),(-.5*s,.8*s)],.9*s,(x,y,z)); cyl(mat('#2b2320',None,.9),.2*s,.2*s,.02,(x,y+.68*s,z+.455*s),(HP,0,0)); ring(tm,.21*s,.04*s,(x,y+.68*s,z+.46*s)); rod(tm,(x,y+.36*s,z+.45*s),(x,y+.36*s,z+.72*s),.035*s,7)
    for q in (-1,1): box(rm,.86*s,.07*s,1.15*s,(x+q*.3*s,y+1.12*s,z+.05*s),(0,0,-q*.832),r=.01)
def nest(x,y,z,r,n=150,egg=None):
    st=[mat(c,None,.9) for c in ('#cfa868','#b98d50','#dfc184')]
    for i in range(n): a=rng.random()*TAU; q=r*(.72+.32*rng.random()); h=.26*r*(rng.random()+.1)*(1.5-abs(q/r-.9)*2); d=a+HP+.5*(rng.random()-.5); l=r*.5; c=Vector((x+math.cos(a)*q,y+h,z+math.sin(a)*q)); o=Vector((math.cos(d)*l/2,.12*r*(rng.random()-.5),math.sin(d)*l/2)); rod(st[i%3],c-o,c+o,.012*r/.5,4)
    lathe(st[1],[(r*.95,.02),(r*1.0,.12*r),(r*.8,.36*r),(r*.55,.16*r),(0,.1*r)],(x,y,z),seg=20)
def box_M2(m,b,M,r=.07,**k):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bm.transform(Matrix.Diagonal((*b,1))); bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(r,min(b)*.46),segments=3,profile=.5,affect='EDGES'); pour(bm,m,M,smooth=True,along=b.index(max(b)),**k)

def seaview(col,y0,z0,low=1.35,z1=-75,w=170,rough=.12):
    """water that falls away a little with distance, so that the sky begins low in the door (as pictures of the sea do)"""
    y1=2.7-(2.7-low)*(8-z1)/10.95; m=mat(col,rough=rough); water(col,z0,z1,y0,1,rough,False)
    sheet(m,lambda u,v:((u-.5)*w,y0+(y1-y0)*v,z0+(z1-z0)*v),2,8,vary=0); return lambda z:y0+(y1-y0)*(z-z0)/(z1-z0)
def palm(x,y,z,h,lean,s=1,seed=1):
    r=random.Random(seed); top=Vector((x+lean,y+h,z)); tube(mat('#b08a5e','palm',.9),[(x,y-.2,z),(x+lean*.15,y+h*.35,z),(x+lean*.55,y+h*.72,z),top],lambda t:(.15-.07*t)*s,9,5)
    for i in range(12):
        a=i/12*TAU+r.random()*.3; d=Vector((math.cos(a),.35+.3*r.random(),math.sin(a)*.7))*s; Q=soft([top,top+d*.7,top+d*1.35+Vector((0,-.4*s,0)),top+d*1.8+Vector((0,-1.1*s,0))],5)
        for k,p in enumerate(Q[1:-1]):
            t=(Q[k+2]-p).normalized(); s_=t.cross(Vector((0,1,0))).normalized()
            for sg in (-1,1): leaf(mat('#4aa564' if k%2 else '#3f9458',None,.55),p,t*.6+s_*sg+Vector((0,-.35,0)),.62*s*(1-.45*k/len(Q)),.13*s,.4,0,0)

def leaf2(m,p,d,l,w,**k):
    """a very small leaf: two faces, folded in the middle"""
    d=Vector(d).normalized(); s=d.cross(Vector((0,1,0))); s=s.normalized() if s.length>.05 else Vector((1,0,0)); n=s.cross(d); q=rng.random()*3; s,n=s*math.cos(q)+n*math.sin(q),n*math.cos(q)-s*math.sin(q); p=Vector(p); bm=bmesh.new(); a,b,c,e=[bm.verts.new(x) for x in (p,p+d*l*.5+s*w*.5+n*w*.16,p+d*l-Vector((0,.15*l,0)),p+d*l*.5-s*w*.5+n*w*.16)]; bm.faces.new((a,b,c)); bm.faces.new((a,c,e)); pour(bm,m,smooth=False,**k)
