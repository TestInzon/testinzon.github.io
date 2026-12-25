import bpy,sys,os,time,math,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kitgeo import *
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from scipy.spatial import cKDTree
def lin(h):
    if isinstance(h,str): h=[int(h.lstrip('#')[i:i+2],16)/255 for i in (0,2,4)]
    h=np.asarray(h,float); return np.where(h<=.04045,h/12.92,((h+.055)/1.055)**2.4)
EYES=dict(own=('62351F','200E08'),brown=('62351F','200E08'),light_brown=('9A5E2E','4a2710'),hazel=('8A7A35','453a16'),green=('4F8F5E','1f4a2c'),blue=('4C8FD0','1d4a80'),grey=('8D99AB','454f5e'))
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def mesh(name,V,F,mat=None,smoothf=True):
    m=bpy.data.meshes.new(name); m.from_pydata(V.tolist(),[],F.tolist()); m.update()
    if smoothf: m.shade_smooth()
    o=bpy.data.objects.new(name,m); bpy.context.scene.collection.objects.link(o)
    if mat: m.materials.append(mat)
    return o
def vcol(o,name,col):
    a=o.data.color_attributes.new(name,'FLOAT_COLOR','POINT'); c=np.ones((len(col),4),np.float32); c[:,:3]=col; a.data.foreach_set('color',c.ravel())
class N:
    """small helper for shader nodes"""
    def __init__(s,name):
        s.m=bpy.data.materials.new(name)
        try: s.m.use_nodes=True
        except Exception: pass
        s.t=s.m.node_tree; s.t.nodes.clear(); s.out=s.t.nodes.new('ShaderNodeOutputMaterial')
    def n(s,k,**kw):
        x=s.t.nodes.new('ShaderNode'+k); ins=kw.pop('ins',{})
        for a,b in kw.items(): setattr(x,a,b)
        for a,b in ins.items(): s.set(x.inputs[a],b)
        return x
    def set(s,i,v):
        if hasattr(v,'is_output'): s.t.links.new(v,i)
        elif hasattr(v,'outputs'): s.t.links.new(v.outputs[0],i)
        else:
            if i.type=='RGBA' and len(v)==3: v=(*v,1)
            i.default_value=v
    def math(s,op,a,b=0,c=0):
        x=s.n('Math',operation=op); s.set(x.inputs[0],a); s.set(x.inputs[1],b); s.set(x.inputs[2],c); return x.outputs[0]
    def mix(s,f,a,b,mode='MIX'):
        x=s.n('Mix',data_type='RGBA',blend_type=mode); s.set(x.inputs[0],f); s.set(x.inputs[6],a); s.set(x.inputs[7],b); return x.outputs[2]
    def step(s,a,b,x):
        y=s.n('MapRange',interpolation_type='SMOOTHSTEP'); s.set(y.inputs[0],x); y.inputs[1].default_value=a; y.inputs[2].default_value=b; return y.outputs[0]
    def bsdf(s,**ins):
        b=s.n('BsdfPrincipled')
        for a,v in ins.items(): s.set(b.inputs[a.replace('_',' ')],v)
        s.t.links.new(b.outputs[0],s.out.inputs[0]); return b
def attr(m,name,kind='GEOMETRY'):
    return m.n('Attribute',attribute_name=name,attribute_type=kind)
FURSET=dict(rough=.6,spec=.10,dark=.92,vary=.03,trans=.33,soft=.7,streak=.30)
def mat_fur():
    m=N('fur'); a=attr(m,'Col'); h=m.n('HairInfo'); r=attr(m,'rnd')
    k=m.n('MapRange'); m.set(k.inputs[0],h.outputs['Intercept']); k.inputs[3].default_value=FURSET['dark']; k.inputs[4].default_value=1.12
    v=m.math('MULTIPLY_ADD',r.outputs['Fac'],FURSET['vary']*2,1-FURSET['vary'])
    g=m.math('MULTIPLY',k.outputs[0],v)
    c=m.n('VectorMath',operation='SCALE'); m.set(c.inputs[0],a.outputs['Color']); m.set(c.inputs['Scale'],g)
    if FURSET.get('hair'):
        b=m.n('BsdfHairPrincipled',model='CHIANG',parametrization='COLOR'); m.set(b.inputs['Color'],c.outputs[0]); m.set(b.inputs['Roughness'],.45); m.set(b.inputs['Radial Roughness'],.6); m.set(b.inputs['Coat'],0); m.set(b.inputs['Random Roughness'],.1); m.t.links.new(b.outputs[0],m.out.inputs[0]); return m.m
    ge=m.n('NewGeometry'); na=attr(m,'Nor'); mx=m.n('Mix',data_type='VECTOR'); m.set(mx.inputs[0],FURSET['soft']); m.set(mx.inputs[4],ge.outputs['Normal']); vt=m.n('VectorTransform',vector_type='NORMAL',convert_from='OBJECT',convert_to='WORLD'); m.set(vt.inputs[0],na.outputs['Vector']); m.set(mx.inputs[5],vt.outputs[0]); nn=m.n('VectorMath',operation='NORMALIZE'); m.set(nn.inputs[0],mx.outputs[1])
    b=m.bsdf(Base_Color=c.outputs[0],Roughness=FURSET['rough'],Specular_IOR_Level=FURSET['spec'],Normal=nn.outputs[0],Sheen_Weight=.7,Sheen_Roughness=.4,Sheen_Tint=lin('FFE6D6'))
    tr=m.n('BsdfTranslucent'); m.set(tr.inputs[0],m.mix(FURSET.get('pale',.38),c.outputs[0],lin('F6DDCB'))); ms=m.n('MixShader'); m.set(ms.inputs[0],FURSET['trans']); m.t.links.new(b.outputs[0],ms.inputs[1]); m.t.links.new(tr.outputs[0],ms.inputs[2]); m.t.links.new(ms.outputs[0],m.out.inputs[0]); return m.m
def mat_skin():
    m=N('skin'); a=attr(m,'Col'); m.bsdf(Base_Color=a.outputs['Color'],Roughness=.7,Specular_IOR_Level=.15); return m.m
def mat_plain(name,col,rough=.5,spec=.4,coat=0,bump=0,scale=30,sss=0,attrn=None):
    m=N(name); kw=dict(Base_Color=attr(m,attrn).outputs['Color'] if attrn else lin(col),Roughness=rough,Specular_IOR_Level=spec,Coat_Weight=coat,Coat_Roughness=.08)
    if sss: kw.update(Subsurface_Weight=sss,Subsurface_Radius=(.3,.12,.08),Subsurface_Scale=.25)
    if bump:
        t=m.n('TexCoord'); v=m.n('TexNoise',ins={'Vector':t.outputs['Object'],'Scale':scale,'Detail':3}); b=m.n('Bump',ins={'Strength':bump,'Distance':.02,'Height':v.outputs[0]}); kw['Normal']=b.outputs[0]
    m.bsdf(**kw); return m.m
# ---------- eyes ----------
# Each character fills E with what was measured on the enlarged face picture, both eyes ('L' = on the left of the picture):
#   lid, white: outlines, points round the shape; iris, pupil: (centre x, z, half width, half height); spark: (x, z, radius). All in units.
E={}
def px(points,ox=0,oy=0,k=1.): return [((ox+a/k-512)/100,(512-oy-b/k)/100) for a,b in points]
def pxe(cx,cy,rx,ry,ox=0,oy=0,k=1.): return ((ox+cx/k-512)/100,(512-oy-cy/k)/100,rx/k/100,ry/k/100)
def closed(pts,n=240):
    from scipy.interpolate import CubicSpline
    p=np.array(list(pts)+[pts[0]],float); t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; return CubicSpline(t,p,bc_type='periodic')(np.linspace(0,t[-1],n,endpoint=False))
def sdist(q,pts):
    """how far each point lies outside a closed outline (inside is negative)"""
    c=closed(pts); d=cKDTree(closed(pts,2400)).query(q)[0]; a=c; b=np.roll(c,-1,0); x,z=q[:,0][:,None],q[:,1][:,None]
    h=((a[None,:,1]>z)!=(b[None,:,1]>z))&(x<(b[None,:,0]-a[None,:,0])*(z-a[None,:,1])/(b[None,:,1]-a[None,:,1]+1e-12)+a[None,:,0]); return np.where(h.sum(1)%2==1,-d,d)
def mat_eye(col):
    m=N('eye'); f=lambda n:attr(m,n).outputs['Fac']; W,II,PP,SS,TOP,DX,DZ=[f(n) for n in ('e_white','e_iris','e_pupil','e_spark','e_top','e_dx','e_dz')]
    A=m.n('RGB'); A.name='iris'; A.outputs[0].default_value=(*lin(EYES[col][0]),1); B=m.n('RGB'); B.name='iris2'; B.outputs[0].default_value=(*lin(EYES[col][1]),1)
    # the white: bright, a soft shade right under the lid and at the rim
    c=m.mix(m.math('MULTIPLY',m.step(-.13,.0,W),m.math('MULTIPLY_ADD',TOP,.55,.25)),lin('F6ECE6'),lin('B79C8E'))
    # the iris glows on the side away from the spark: below and outside; dark above; fine rays; a dark ring
    lit=m.step(-.35,.95,m.math('MULTIPLY_ADD',DX,.62,m.math('MULTIPLY',DZ,-.62)))
    cv=m.n('CombineXYZ'); m.set(cv.inputs[0],m.math('MULTIPLY',m.math('ARCTAN2',DZ,DX),5)); m.set(cv.inputs[1],II); ray=m.n('TexNoise',ins={'Vector':cv.outputs[0],'Scale':2.2,'Detail':3})
    ir=m.mix(lit,B.outputs[0],A.outputs[0]); ir=m.mix(m.math('MULTIPLY',m.step(.35,.75,ray.outputs[0]),.22),ir,B.outputs[0])
    ir=m.mix(m.math('MULTIPLY',m.step(-.35,.35,DZ),EYETOP[0]),ir,lin('120907'))
    ir=m.mix(m.step(.90,.965,II),ir,lin('0B0503')); c=m.mix(m.step(1.012,.985,II),c,ir)
    # the pupil: deep black, with a soft low reflection
    low=m.math('MULTIPLY',m.step(-.30,-.62,m.math('MULTIPLY',DZ,1.)),m.step(-.98,-.70,DZ)); pu=m.mix(m.math('MULTIPLY',low,.35),lin('030202'),lin('4A4442'))
    c=m.mix(m.step(1.05,.93,PP),c,m.mix(m.step(.6,.95,PP),pu,lin('030202')))
    # the lid: near black at the white, dark brown above
    ld=m.mix(m.step(.0,.11,W),lin('0D0503'),lin(LID)); c=m.mix(m.step(.006,-.006,W),ld,c)
    em=m.step(1.05,.93,SS); c=m.mix(em,c,lin('FFFFFF')); ins=m.step(.0,-.02,W)
    m.bsdf(Base_Color=c,Roughness=.9,Specular_IOR_Level=0.,Emission_Color=lin('FFFFFF'),Emission_Strength=m.math('MULTIPLY',em,.5)); return m.m
LID='220F08'
EYETOP=[0.]   # how black the upper half of the iris is
def eye(s,surf,mat,bulge=.17,gaze=(0,0)):
    e=E['L' if s<0 else 'R']; o=closed(e['lid']); c=o.mean(0); n=110; k=len(o); r=np.linspace(0,1,n)[1:]*1.035
    q=np.r_[c[None],(c+r[:,None,None]*(o-c)[None]).reshape(-1,2)]; rr=np.r_[0,np.repeat(r/1.035,k)]
    y=surf(q[:,0],q[:,1]); x,z=q.T; X_=x-c[0]; Z_=z-c[1]; ok=~np.isnan(y); A=np.stack([np.ones_like(x),X_,Z_,X_**2,Z_**2,X_*Z_],1); co=np.linalg.lstsq(A[ok],y[ok],rcond=None)[0]; y=A @ co
    y=y-bulge*np.sqrt(np.clip(1-(rr*.97)**2,0,1))+.05
    I=np.arange((n-1)*k).reshape(n-1,k)+1; Q=np.stack([I[:-1],np.roll(I[:-1],-1,1),np.roll(I[1:],-1,1),I[1:]],-1).reshape(-1,4); T=[[0,1+(j+1)%k,1+j] for j in range(k)]; V=np.stack([x,y,z],1)
    t=np.cross(V[Q[0,1]]-V[Q[0,0]],V[Q[0,3]]-V[Q[0,0]]); 
    if t[1]>0: Q=Q[:,::-1]; T=[a[::-1] for a in T]
    me=bpy.data.meshes.new('eye'); me.from_pydata(V.tolist(),[],T+Q.tolist()); me.shade_smooth()
    ell=lambda a,g=0:np.hypot((x-a[0]-g*gaze[0])/a[2],(z-a[1]-g*gaze[1])/a[-1]); w=sdist(q,e['white']); i=e['iris']
    zz=np.array(e['white'])[:,1]; v=dict(e_white=w,e_iris=ell(i,1),e_pupil=ell(e['pupil'],1),e_spark=ell(e['spark'],1),e_top=ss(zz.min()+.4*np.ptp(zz),zz.max(),z),e_dx=(x-i[0]-gaze[0])/i[2]*s,e_dz=(z-i[1]-gaze[1])/i[3])
    for a,b in v.items(): me.attributes.new(a,'FLOAT','POINT').data.foreach_set('value',b.astype(np.float32))
    ob=bpy.data.objects.new('eye'+('L' if s<0 else 'R'),me); bpy.context.scene.collection.objects.link(ob); me.materials.append(mat); return ob
def eyeq(p,s):
    """0 in the middle of an eye, 1 on its rim, more outside"""
    e=E['L' if s<0 else 'R']; o=np.array(e['lid']); c=o.mean(0); sz=np.ptp(o,axis=0).mean()/2; near=(p[:,1]<0)&(np.hypot(p[:,0]-c[0],p[:,2]-c[1])<sz*2.2); q=np.full(len(p),9.)
    if near.any(): q[near]=1+sdist(p[near][:,[0,2]],e['lid'])/sz
    return q
eyec=lambda s:np.r_[np.array(E['L' if s<0 else 'R']['lid']).mean(0)[0],-2.0,np.array(E['L' if s<0 else 'R']['lid']).mean(0)[1]]
def dimples(x,z,ends,size=.085):
    """the ends of a mouth are pushed in: (how deep 0..1, how dark 0..1, the cheek's little swell 0..1). ends: [(x,z,way out x,way out z)]"""
    dp=np.zeros(len(x)); dk=np.zeros(len(x)); sw=np.zeros(len(x))
    for ex,ez,ax,az in ends:
        l=np.hypot(ax,az); ax,az=ax/l,az/l; u=(x-ex)*ax+(z-ez)*az; v=-(x-ex)*az+(z-ez)*ax
        dp=np.maximum(dp,np.exp(-((u-.02)/size)**2-(v/(size*.85))**2)); dk=np.maximum(dk,np.exp(-((u-.05)/(size*.85))**2-(v/(size*.36))**2)); sw=np.maximum(sw,np.exp(-((u-size*2.3)/(size*1.4))**2-(v/(size*2.4))**2))
    return dp,dk,sw
def tubeline(name,L,rad,mat,flat=1.,res=10):
    """a tapering tube along the line L (n,3) with radii rad"""
    n=len(L); T=np.gradient(L,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); up=np.array([0,-1.,0]); B=np.cross(T,up); B/=np.linalg.norm(B,axis=1,keepdims=True); U=np.cross(B,T)
    a=np.linspace(0,2*np.pi,res,endpoint=False); V=(L[:,None]+rad[:,None,None]*(np.cos(a)[None,:,None]*B[:,None]+flat*np.sin(a)[None,:,None]*U[:,None])).reshape(-1,3)
    I=np.arange(n*res).reshape(n,res); q=np.stack([I[:-1],I[1:],np.roll(I[1:],-1,1),np.roll(I[:-1],-1,1)],-1).reshape(-1,4)
    return mesh(name,V,q,mat)
def surface(V,F):
    b=BVHTree.FromPolygons(V.tolist(),F.tolist())
    def f(x,z):
        out=np.full(len(x),np.nan)
        for i,(a,c) in enumerate(zip(x,z)):
            h=b.ray_cast(Vector((a,-9,c)),Vector((0,1,0)))[0]
            if h: out[i]=h.y
        return out
    return f
def revolve(name,prof,mat,k=96,at=(0,0,0),rot=(0,0,0),scale=(1,1,1)):
    prof=np.asarray(prof,float); a=np.linspace(0,2*np.pi,k,endpoint=False); V=np.stack([np.outer(prof[:,0],np.cos(a)),np.outer(prof[:,0],np.sin(a)),np.repeat(prof[:,1:2],k,1)],-1).reshape(-1,3)
    I=np.arange(len(prof)*k).reshape(-1,k); F=np.stack([I[:-1],np.roll(I[:-1],-1,1),np.roll(I[1:],-1,1),I[1:]],-1).reshape(-1,4)
    o=mesh(name,V*np.array(scale),F,mat); o.location=at; o.rotation_euler=rot; return o
def smoothline(p,it):
    for _ in range(it): q=p.copy(); q[1:-1]=p[1:-1]*.5+(p[:-2]+p[2:])*.25; p=q
    return p
# ---------- fur ----------
rng=np.random.default_rng(7)
_k=rng.normal(size=(24,3)); _p=rng.uniform(0,2*np.pi,(24,)); 
def field(p,scale,seed=0):
    r=np.random.default_rng(100+seed); k=r.normal(size=(18,3))*scale; q=r.uniform(0,6.28,18); return np.sin(p @ k.T+q).sum(1)/3
def tang(v,n): v=v-(v*n).sum(1,keepdims=True)*n; return v/np.maximum(np.linalg.norm(v,axis=1,keepdims=True),1e-6)
def fur(name,V,F,count,comb,length,colour,mat,keep=None,tilt=1.24,rad=.0047,clump=.38,clumps=None,pts=6,curl=.35,seed=1):
    r=np.random.default_rng(seed); Nn=normals(V,F); cen=V.mean(0)
    if ((V-cen)*Nn).sum()<0: Nn=-Nn
    T=np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]]); A=np.linalg.norm(np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]),axis=1)/2
    ix=r.choice(len(T),count,p=A/A.sum()); u=r.random((count,2)); f=u.sum(1)>1; u[f]=1-u[f]; w=np.c_[1-u.sum(1),u]
    p=(V[T[ix]]*w[...,None]).sum(1); n=(Nn[T[ix]]*w[...,None]).sum(1); n/=np.linalg.norm(n,axis=1,keepdims=True)
    if keep is not None: k=keep(p); p,n=p[k],n[k]
    d=tang(comb(p,n),n); s=np.cross(n,d)
    j=field(p,1.3,seed)*.10+field(p,5,seed+1)*.10+r.normal(0,.10,len(p)); d=d*np.cos(j)[:,None]+s*np.sin(j)[:,None]
    L=length(p)*r.uniform(.65,1.15,len(p)); fly=(r.random(len(p))<.025)*r.uniform(.15,.5,len(p)); a0=tilt-.32+r.normal(0,.08,len(p))-fly; a1=tilt+.24+r.normal(0,.08,len(p))-fly
    t=np.linspace(0,1,pts); P_=np.zeros((len(p),pts,3)); P_[:,0]=p-n*.012; 
    for i in range(1,pts):
        a=(a0+(a1-a0)*(t[i]))[:,None]; P_[:,i]=P_[:,i-1]+(n*np.cos(a)+d*np.sin(a))*(L/(pts-1))[:,None]
    if clump:
        nc=clumps or len(p)//13; g=r.choice(len(p),nc,replace=False); di,wh=cKDTree(p[g]).query(p); G=P_[g][wh]
        off=G-G[:,:1]+p[:,None]   # keep own root, follow the leader's shape, ends drawn to the leader's tip
        c=clump*(t**1.5)[None,:,None]*r.uniform(.4,1.2,len(p))[:,None,None]; near=(di<.14)[:,None,None]; P_=P_*(1-c*near)+(G)*(c*near)
    hc=bpy.data.hair_curves.new(name); hc.add_curves([pts]*len(p)); hc.attributes['position'].data.foreach_set('vector',P_.astype(np.float32).ravel())
    ra=hc.attributes.get('radius') or hc.attributes.new('radius','FLOAT','POINT'); taper=np.interp(t,[0,.4,1],[1,.85,.15]); R=(rad*r.uniform(.7,1.25,len(p)))[:,None]*taper; ra.data.foreach_set('value',R.astype(np.float32).ravel())
    ca=hc.attributes.new('Col','FLOAT_COLOR','CURVE'); cc=np.ones((len(p),4),np.float32); rv=r.random(len(p)); rv=.55*rv+.45*(r.random(nc)[wh] if clump else rv); cc[:,:3]=colour(p,n)*(1+(rv-.52)*FURSET['streak'])[:,None]**np.array([1,1.45,1.8]); ca.data.foreach_set('color',cc.ravel())
    na=hc.attributes.new('Nor','FLOAT_VECTOR','CURVE'); na.data.foreach_set('vector',n.astype(np.float32).ravel())
    q=hc.attributes.new('rnd','FLOAT','CURVE'); 
    q.data.foreach_set('value',rv.astype(np.float32))
    o=bpy.data.objects.new(name,hc); bpy.context.scene.collection.objects.link(o); hc.materials.append(mat); return o
def area(name,loc,size,power,col=(1,1,1),target=(0,0,0)):
    l=bpy.data.lights.new(name,'AREA'); l.shape='DISK'; l.size=size; l.energy=power; l.color=col; o=bpy.data.objects.new(name,l); bpy.context.scene.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def stage():
    sc=bpy.context.scene; w=bpy.data.worlds.new('w'); sc.world=w
    try: w.use_nodes=True
    except Exception: pass
    bg=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); q=LIGHT.get('warm',1.); W=lambda r,g,b:tuple(1-(1-v)*q for v in (r,g,b)); bg.inputs[0].default_value=(*W(1,.97,.95),1); bg.inputs[1].default_value=LIGHT['world']
    area('key',(-5,-11,8),7,LIGHT['key'],W(1,.96,.91)); area('fill',(8,-10,1),9,LIGHT['fill'],W(1,.95,.93))
    area('rimL',(-9,6,4),5,LIGHT['rim'],W(1,.95,.92)); area('rimR',(9,6,4),5,LIGHT.get('rimr',LIGHT['rim']),W(1,.95,.92)); area('top',(0,3,11),6,LIGHT['top'],W(1,.96,.92))
    c=bpy.data.cameras.new('cam'); c.type='ORTHO'; c.ortho_scale=10.24; o=bpy.data.objects.new('cam',c); sc.collection.objects.link(o); o.location=(0,-25,0); o.rotation_euler=(math.pi/2,0,0); sc.camera=o
    piv=bpy.data.objects.new('turn',None); sc.collection.objects.link(piv)
    for q in list(sc.objects):
        if q.type in('MESH','CURVES'): q.parent=piv
LIGHT=dict(world=.55,key=870,fill=470,rim=2450,rimr=1550,top=820)
def render(path,size=1024,samples=96,crop=None,denoise=True,turn=0):
    sc=bpy.context.scene; r=sc.render; r.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=samples; c.use_denoising=denoise
    if denoise:
        try: c.denoiser='OPENIMAGEDENOISE'
        except Exception as e: print(e)
    c.max_bounces=5; c.diffuse_bounces=3; c.glossy_bounces=2; c.transparent_max_bounces=4; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.caustics_reflective=False
    r.film_transparent=True; r.resolution_x=r.resolution_y=size; r.resolution_percentage=100; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'
    sc.view_settings.view_transform='Standard'; r.filepath=path; r.use_persistent_data=True
    sc.objects['turn'].rotation_euler=(0,0,turn)
    r.use_border=bool(crop); r.use_crop_to_border=False
    if crop: r.border_min_x,r.border_max_x=crop[0]/1024,crop[2]/1024; r.border_min_y,r.border_max_y=1-crop[3]/1024,1-crop[1]/1024
    t=time.time(); bpy.ops.render.render(write_still=True); print('render %.1fs'%(time.time()-t),path)
