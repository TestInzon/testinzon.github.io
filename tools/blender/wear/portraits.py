"""portraits.py NAME OUTDIR [piece ...] [--samples 40] : the profile pictures of the accessories. The character as tools/blender/faces draws it,
bare, with each piece of pieces*.py laid on in its own shape: once in its own colours, once with what takes a bought colour in black (_K) and
once in grey (_M), from which portraits_site.py works out every other colour. bare.png is the character without anything.
--world: the pieces of the world instead (pieces_world.py, pieces_glory.py), which have one colour, each with its outline (_A)."""
import sys,os,time; FACES=os.environ.get('FACES','/root/w/faces'); sys.path[:0]=[os.path.dirname(os.path.realpath(__file__)),FACES]
import bpy,importlib,numpy as np
from body import *; from wk import *; import out as O_; import pieces; import pieces_old; import pieces_world,pieces_glory,throne; import kit
STUFFS=dict(cloth=(.85,.15,.25,34),linen=(.85,.15,.06,34),knit=(.92,.1,.55,30),straw=(.8,.2,.4,40),leaf=(.5,.35,.12,20),petal=(.6,.25,.12,18),wood=(.55,.3,.25,14),stone=(.55,.3,.35,12),paper=(.8,.15,.10,40),rubber=(.35,.45,.04,20),plastic=(.28,.5,.0,1),shell=(.28,.5,.05,14),pearl=(.15,.6,.0,1),glass=(.06,.6,.0,1),silver=(.22,.5,.0,1),gold=(.25,.5,.0,1),light=(.4,.3,.0,1),clear=(.08,.6,.0,1),glory=(.20,.6,.0,1))
def material(name,col,stuff):
    r,sp,bu,sc=STUFFS[stuff]; m=kit.N(name); kw=dict(Base_Color=tuple(col),Roughness=r,Specular_IOR_Level=sp)
    if stuff in('silver','gold','glory'): kw['Metallic']=.85
    if stuff=='glory': kw.update(Metallic=.6,Emission_Color=tuple(col),Emission_Strength=.22)      # the twelve blessings: lit from within, as in characters3d-wear.js
    if stuff=='linen' and min(col[:3])>.8: kw['Base_Color']=tuple(np.asarray(kw['Base_Color'])*np.array([.83,.815,.79,1][:len(col)]))      # white cloth burned out in this light, its folds were gone
    if stuff=='clear': kw['Alpha']=.22
    if stuff in('pearl','glass','plastic'): kw.update(Coat_Weight=.35,Coat_Roughness=.08)
    if stuff in('cloth','knit','linen'): kw.update(Sheen_Weight=.05 if stuff=='linen' else .25,Sheen_Roughness=.5)
    if stuff in('petal','leaf','pearl','rubber'): kw.update(Subsurface_Weight=.12,Subsurface_Radius=(.3,.2,.15),Subsurface_Scale=.15)
    if bu:
        t=m.n('TexCoord'); v=m.n('TexNoise',ins={'Vector':t.outputs['Object'],'Scale':sc if stuff!='knit' else 16,'Detail':4}); b=m.n('Bump',ins={'Strength':bu,'Distance':.018,'Height':v.outputs[0]}); kw['Normal']=b.outputs[0]
    m.bsdf(**kw); return m.m
lum=lambda c:float(np.asarray(c)@[.3,.55,.15])
def colours(K,dye=None):
    """the inks' colours; dye = what the ones that take a colour are painted with (linear)"""
    base={n:kit.lin(c) for n,(c,s,d) in K.inks.items()}; main=next((base[n] for n,(c,s,d) in K.inks.items() if d),None); return {n:(base[n] if dye is None or not d else np.asarray(dye)*lum(base[n])/lum(main)) for n,(c,s,d) in K.inks.items()}
def model(K):
    """the whole piece as one thing in the picture"""
    names=list(K.inks); num={n:i for i,n in enumerate(names)}; V=[];F=[];M_=[];N_=[];o=0
    for p in K.parts:
        cn,_=O_.corners(p['V'],p['F'],p['soft']); q=p['F']; tri=q[:,2]==q[:,3]; V.append(p['V'])
        for i,f in enumerate(q):
            f=f.tolist(); k=[j for j in range(4) if f[j] not in f[:j]]
            if len(k)<3: continue
            F.append([f[j]+o for j in k]); M_.append(num[p['ink'][i]]); N_.append(cn[i][k])
        o+=len(p['V'])
    V=K.b.back(np.concatenate(V)); N=np.concatenate(N_); N=np.stack([N[:,0],-N[:,2],N[:,1]],1); m=bpy.data.meshes.new('piece'); m.from_pydata(V.tolist(),[],F); C=colours(K)
    for n in names: m.materials.append(material('ink_'+n,C[n],K.inks[n][1]))
    m.polygons.foreach_set('material_index',np.array(M_,np.int32)); m.shade_smooth(); m.normals_split_custom_set(nrm(N).tolist()); ob=bpy.data.objects.new('piece',m); bpy.context.scene.collection.objects.link(ob); ob.parent=bpy.data.objects.get('turn') if False else None; return ob,V,F
def paint(K,C):
    for n,c in C.items(): nd=next(x for x in bpy.data.materials['ink_'+n].node_tree.nodes if x.type=='BSDF_PRINCIPLED'); nd.inputs['Base Color'].default_value=(*[float(v) for v in c],1)
class Hairs:
    """lays aside the hairs a piece covers, and gives them back"""
    def __init__(s): s.o=[o for o in bpy.data.objects if o.type in('CURVES','CURVE') and ('fur' in o.name or 'fuzz' in o.name)]; s.keep={}
    def cover(s,V,F,fh=None):
        T_=[t for f in F for t in ([f] if len(f)==3 else [[f[0],f[1],f[2]],[f[0],f[2],f[3]]])]; b=BVHTree.FromPolygons(V.tolist(),T_); lo,hi=V.min(0)-.3,V.max(0)+.3; gone=0
        for o in s.o:
            c=o.data; n=len(c.points); P=np.empty(n*3,np.float32); c.points.foreach_get('position',P); P=P.reshape(-1,3); r=np.empty(n,np.float32); c.points.foreach_get('radius',r); s.keep[o.name]=(r.copy(),); k=n//len(c.curves); Q=P.reshape(-1,k,3); near=((Q[:,-1]>lo)&(Q[:,-1]<hi)).all(1); R_=r.reshape(-1,k)
            for i in np.where(near)[0]:
                a,e=Vector(Q[i,0]),Vector(Q[i,-1]); d=e-a; L=d.length
                if b.ray_cast(a,d,L*1.15)[0] is not None or b.find_nearest(e,.035)[0] is not None or b.find_nearest(a,.05)[0] is not None: R_[i]=0; gone+=1
                else:
                    u=Vector((a.x-CX,a.y,0)).normalized() if abs(a.y)+abs(a.x)>0 else d
                    if b.ray_cast(a,u,.42)[0] is not None: R_[i]=0; gone+=1
            c.points.foreach_set('radius',R_.ravel()); c.update_tag()
        return gone
    def back(s):
        for o in s.o:
            if o.name in s.keep: o.data.points.foreach_set('radius',s.keep[o.name][0]); o.data.update_tag()
        s.keep={}
CX=0.
def shapes(name):
    """the drawn character's own shapes, for body.py, which fits the pieces to them (WEAR_FACES/NAME-face.npz)"""
    from body import FACE; f=FACE+name+'-face.npz'; d={}
    if os.path.exists(f): return
    for o in bpy.data.objects:
        if o.type=='MESH' and o.name in('head','body','eyeL','eyeR','fin'):
            m=o.data; V=np.empty(len(m.vertices)*3); m.vertices.foreach_get('co',V); W=np.array(o.matrix_world); d[o.name+'|V']=V.reshape(-1,3)@W[:3,:3].T+W[:3,3]; m.calc_loop_triangles(); T=np.empty(len(m.loop_triangles)*3,np.int32); m.loop_triangles.foreach_get('vertices',T); d[o.name+'|F']=T.reshape(-1,3)
    print('shapes',list(d)); os.makedirs(FACE,exist_ok=True); np.savez(f,**d)
def alone(names,on):
    """the picture then holds only these things, cut off where the character or its fur stands in front"""
    for o in bpy.data.objects:
        if o.type in('MESH','CURVES','CURVE'): o.is_holdout=on and o.name not in names
if __name__=='__main__':
    A=sys.argv[1:]; name,lay=A[0],A[1]; sm_=int(A[A.index('--samples')+1]) if '--samples' in A else 40; want=[x for i,x in enumerate(A[2:]) if not x.startswith('--') and A[1+i]!='--samples']; os.makedirs(lay,exist_ok=True); f=lambda n:os.path.abspath(f'{lay}/{n}.png'); ID={v:k for k,v in NAMES.items()}[name]
    world='--world' in A; quick='--quick' in A; SZ=512 if quick else 1024
    M=importlib.import_module(name); t0=time.time(); M.build(wear=(),density=.25 if quick else 1.); print('built %.0f s'%(time.time()-t0),flush=True); shapes(name); B=Body(name,'face'); CX=B.cx; H_=Hairs(); print([ (o.name,o.type) for o in H_.o])
    mask='--mask' in A
    if not mask and not os.path.exists(f('bare')): kit.render(f('bare'),SZ,sm_)
    for key in [k for k in pieces.ALL if k.startswith(ID+'-') and (not want or k.split('-')[1] in want) and (k.split('-')[1] in pieces_world.WORLD)==world]:
        p=key.split('-')[1]; t0=time.time()
        if not want and not quick and os.path.exists(f(p+('_A' if mask or world else '_M'))): continue      # goes on where it stopped
        try: K=pieces.build(key,B,2)
        except Exception as e: import traceback; traceback.print_exc(); print('FAILED',key); continue
        ob,V,F=model(K); top_=float(V[:,2].max())
        if world and K.bone=='head' and p in pieces_world.TALL and 512-100*top_<14:      # taller than the picture: a little smaller there, so that all of it can be seen
            low_=float(V[:,2].min()); was=pieces_world.FITS.setdefault(name,{}).get(p); f0=was or (1,0); k_=max(.72,(4.98-low_)/(top_-low_)); k_=max(k_,.92) if p=='daystar' else k_; B.low=1; pieces_world.FITS[name][p]=(f0[0]*k_,f0[1]); bpy.data.objects.remove(ob,do_unlink=True); K=pieces.build(key,B,2); B.low=0; ob,V,F=model(K); print('smaller',key,'%.2f'%k_,'top',int(512-100*V[:,2].max()),flush=True)
            pieces_world.FITS[name].pop(p) if was is None else pieces_world.FITS[name].__setitem__(p,was)
        g=H_.cover(V,F); cr=[o for o in bpy.data.objects if o.name.startswith('crest')] if K.crest else []; co=B.back(np.array([B.rest['crest']]))[0] if cr else None
        for o in cr: o.scale=(K.crest,)*3; o.location=Vector(co*(1-K.crest))
        x0,x1,z0,z1=V[:,0].min(),V[:,0].max(),V[:,2].min(),V[:,2].max(); m=100 if K.bone!='head' else 60; box=[int(max(0,512+100*x0-m)),int(max(0,512-100*z1-m)),int(min(1024,512+100*x1+m)),int(min(1024,512-100*z0+m))]
        if cr: box=[0,0,1024,max(box[3],420)]
        if box[2]-box[0]<4 or box[3]-box[1]<4: print('OUT OF SIGHT',key)
        elif mask: alone([ob.name],True); kit.render(f(p+'_A'),SZ,sm_,crop=box,denoise=False); alone([],False)
        elif world: kit.render(f(p),SZ,sm_,crop=box); alone([ob.name],True); kit.render(f(p+'_A'),SZ,16,crop=box,denoise=False); alone([],False)      # no other colours, so its outline can come at once
        else:
            for t,d in (('',None),('_K',(0,0,0)),('_M',kit.lin('BCBCBC')))[:1 if quick else 3]: paint(K,colours(K,d)); kit.render(f(p+t),SZ,sm_,crop=box)
        H_.back(); bpy.data.objects.remove(ob,do_unlink=True)
        for o in cr: o.scale=(1,1,1); o.location=(0,0,0)
        for m_ in [x for x in bpy.data.materials if x.name.startswith('ink_')]: bpy.data.materials.remove(m_)
        print(key,'hairs aside',g,'%.0f s'%(time.time()-t0),box,flush=True)
    if mask and '--old' in A:      # the same outline for what tools/blender/faces draws: the first twenty and what a character always wore
        OWN=dict(finn='neckerchief',wommy='leaf',lumi='flower',sunny='bandana',koda='hat',paddy='goggles',kiki='bowtie',roo='headband',maggie='beret',wally='wattle')[name]; sig=lambda o:(o.name.split('.')[0],len(o.data.vertices) if o.type=='MESH' else len(o.data.points) if o.type=='CURVES' else 0)
        from collections import Counter; bare=Counter(sig(o) for o in bpy.data.objects if o.type in('MESH','CURVES','CURVE'))
        for w in M.WEAR:
            M.build(wear=(w,),density=1.); L=[]; c=Counter(bare)
            for o in bpy.data.objects:
                if o.type in('MESH','CURVES','CURVE'):
                    if c[sig(o)]>0: c[sig(o)]-=1
                    elif not any(k in o.name for k in('fur','fuzz','body','head','skin','coat')): L.append(o.name)
            print(w,L,flush=True); alone(L,True); kit.render(f(('own' if w==OWN else w)+'_A'),SZ,sm_,denoise=False)
