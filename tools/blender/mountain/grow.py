"""grow.py: the trees of the Mountain, leaf by leaf. Blender's axes here: z up. A tree stands at the origin and is about 3 high."""
import bpy,math,numpy as np
from mathutils import Vector
GREEN=dict(oak=('#2f7a1e','#8fc43a'),oak2=('#2a7424','#79b935'),linden=('#3c8a22','#a5d247'),fir=('#1d5a2c','#4f9440'),fir2=('#1a5230','#5a9b48'),bush=('#357f22','#9ccb45'),fruit=('#2f7f22','#86c43c'),birch=('#5a9a2a','#c0dc58'))
def lin(h): h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return np.array([x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c])
def leafmesh(P,N,L,W,col,name,seed=1,droop=.45,along=None):
    """a leaf at every point P, hanging out along N: four points, folded a little"""
    r=np.random.default_rng(seed); n=len(P); up=np.array([0,0,1.]); rnd=r.normal(size=(n,3)); d=N*.55+rnd*.55-up*droop if along is None else along+rnd*.16; d/=np.linalg.norm(d,axis=1,keepdims=True)
    s=np.cross(d,N+rnd*.25); s/=np.linalg.norm(s,axis=1,keepdims=True)+1e-9; f=np.cross(s,d); L=L*(.7+.6*r.random((n,1))); W=L*W
    v=np.stack([P,P+d*L*.45+s*W-f*L*.05,P+d*L-f*L*.12,P+d*L*.45-s*W-f*L*.05],1).reshape(-1,3); q=np.arange(n*4).reshape(-1,4)
    me=bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co',v.astype(np.float32).ravel()); me.loops.add(n*4); me.loops.foreach_set('vertex_index',q.ravel()); me.polygons.add(n); me.polygons.foreach_set('loop_start',np.arange(n)*4); me.update()
    a=me.color_attributes.new('col','FLOAT_COLOR','POINT'); c=np.repeat(np.c_[col,np.ones(n)],4,0).astype(np.float32); a.data.foreach_set('color',c.ravel()); return me
def tubes(L,name,col,seg=9):
    V=[];F=[];b=0
    for pts,r0,r1 in L:
        p=np.array(pts,float); t=np.linspace(0,len(p)-1,len(p)*5); k=np.minimum(t.astype(int),len(p)-2); u=(t-k)[:,None]; g=lambda i:p[np.clip(i,0,len(p)-1)]; a,bb,c,d=g(k-1),g(k),g(k+1),g(k+2); q=.5*((2*bb)+(c-a)*u+(2*a-5*bb+4*c-d)*u*u+(3*bb-a-3*c+d)*u**3)
        for i in range(len(q)):
            dr=q[min(i+1,len(q)-1)]-q[max(i-1,0)]; dr/=np.linalg.norm(dr); s=np.cross(dr,[0,1,.2]); s/=np.linalg.norm(s); w=np.cross(s,dr); r=r0+(r1-r0)*(i/(len(q)-1))**.8
            for j in range(seg): A=j/seg*2*math.pi; V.append(q[i]+(s*math.cos(A)+w*math.sin(A))*r*(1+.10*math.sin(A*3+i*.4)))
            if i: 
                for j in range(seg): F.append((b+(i-1)*seg+j,b+(i-1)*seg+(j+1)%seg,b+i*seg+(j+1)%seg,b+i*seg+j))
        b+=len(q)*seg
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V],[],F); me.update(); [setattr(p,'use_smooth',True) for p in me.polygons]
    a=me.color_attributes.new('col','FLOAT_COLOR','POINT'); c=np.tile(np.r_[lin(col),1.].astype(np.float32),(len(V),1)); c[:,:3]*=np.random.default_rng(2).uniform(.75,1.2,(len(V),1)); a.data.foreach_set('color',c.astype(np.float32).ravel()); return me
def mat(name,trans=.0,rough=.6,spec=.25):
    m=bpy.data.materials.get(name)
    if m: return m
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; N=t.nodes; b=N['Principled BSDF']; a=N.new('ShaderNodeVertexColor'); a.layer_name='col'; t.links.new(a.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough; b.inputs['Specular IOR Level'].default_value=spec
    if trans:
        T=N.new('ShaderNodeBsdfTranslucent'); g=N.new('ShaderNodeMix'); g.data_type='RGBA'; g.blend_type='MULTIPLY'; g.inputs[0].default_value=1; g.inputs[7].default_value=(1.25,1.2,.55,1); t.links.new(a.outputs[0],g.inputs[6]); t.links.new(g.outputs[2],T.inputs[0]); x=N.new('ShaderNodeMixShader'); x.inputs[0].default_value=trans; t.links.new(b.outputs[0],x.inputs[1]); t.links.new(T.outputs[0],x.inputs[2]); t.links.new(x.outputs[0],N['Material Output'].inputs[0])
    return m
def blobs(B,n,seed,flat=.86):
    """points all over a crown made of balls, thick on its skin, thinner inside"""
    r=np.random.default_rng(seed); B=np.array(B,float); w=B[:,3]**2; w/=w.sum(); i=r.choice(len(B),n*2,p=w); d=r.normal(size=(n*2,3)); d/=np.linalg.norm(d,axis=1,keepdims=True); d[:,2]=np.where(d[:,2]<-.55,-d[:,2],d[:,2]); k=1-.38*r.random(n*2)**2.2; P=B[i,:3]+d*B[i,3:4]*k[:,None]*np.array([1,1,flat])
    dist=np.min(np.stack([np.where(i==j,9,np.linalg.norm((P-b[:3])/np.array([1,1,flat]),axis=1)/b[3]) for j,b in enumerate(B)]),0); ok=dist>.80; P,d,k=P[ok][:n],d[ok][:n],k[ok][:n]; return P,d,k
def tint(P,d,k,a,b,seed):
    r=np.random.default_rng(seed+50); h=(P[:,2]-P[:,2].min())/np.ptp(P[:,2]); t=np.clip(.12+.45*h+.30*d[:,2]+.9*(k-.8)+r.normal(size=len(P))*.13,0,1)[:,None]; c=lin(a)*(1-t)+lin(b)*t; return c*(.85+.3*r.random((len(P),1)))
def crown(seed,H,W,n,low,k=9):
    r=np.random.default_rng(seed); B=[]
    for i in range(k): a=i/k*2*math.pi+r.random()*.6; q=r.uniform(.40,.62)*W; z=low+(H-low)*r.uniform(.22,.62); B.append((math.cos(a)*q,math.sin(a)*q,z,r.uniform(.24,.38)*W))
    B+=[(0,0,low+(H-low)*.45,W*.55),(r.uniform(-.15,.15)*W,r.uniform(-.15,.15)*W,H-W*.42,W*.42)]; 
    for i in range(k): a=r.random()*6.28; q=r.uniform(.2,.5)*W; B.append((math.cos(a)*q,math.sin(a)*q,low+(H-low)*r.uniform(.5,.85),r.uniform(.2,.32)*W))
    return B
def tree(kind,n=15000,seed=1,size=1.):
    a,b=GREEN[kind]; r=np.random.default_rng(seed); out=[]
    if kind in('fir','fir2'):
        H=3.6 if kind=='fir' else 3.9; W=1.0 if kind=='fir' else .78; P=[];N=[];A=[];K=[]; L=17 if kind=='fir' else 19
        for i in range(L):
            t=i/(L-1); z=.32+(H-.42)*t; R=W*(1-t)**.86*(1+.10*math.sin(i*2.1))+.03; m=max(5,int(12*(1-t)+5))
            for j in range(m):
                q=j/m*6.283+i*2.4+r.random()*.35; RR=R*r.uniform(.82,1.08); c=max(8,int(n/L/m*(.6+1.2*(1-t)))); u=r.random(c)**.7; dr=np.array([math.cos(q),math.sin(q),0]); sd=np.array([-math.sin(q),math.cos(q),0]); side=(r.random(c)*2-1)*(.30*RR*(1-u*.72)+.02); p=dr*(u*RR)[:,None]+sd*side[:,None]; p[:,2]=z+.16*R-u*u*RR*.50+.10*u*RR-np.abs(side)*.34-r.random(c)**2*.07*(1.2-t)+r.normal(size=c)*.010; P.append(p); g=dr*.75+sd*np.sign(side)[:,None]*.65+np.array([0,0,-.42]); A.append(g/np.linalg.norm(g,axis=1,keepdims=True)); N.append(np.tile([0,0,1.],(c,1))+dr*.4); K.append(np.clip(-.10+.85*u+.16*t-.9*np.abs(side)/(RR*.3)*.35+r.normal(size=c)*.13,0,1))
        P=np.concatenate(P);N=np.concatenate(N);N/=np.linalg.norm(N,axis=1,keepdims=True);A=np.concatenate(A);K=np.concatenate(K)[:,None]; c=(lin(a)*(1-K)+lin(b)*K)*(.82+.36*r.random((len(P),1)))
        out.append((leafmesh(P,N,.085,.17,c,kind,seed,along=A),mat('needle',.22))); out.append((tubes([([(0,0,-.1),(0,0,H*.5),(0,0,H*.97)],.075,.008)],kind+'t','#6b5138'),mat('bark',0,.9,.1)))
    else:
        H,W,low,ll,ww={'oak':(3.1,1.50,.70,.070,.34),'oak2':(2.9,1.65,.62,.070,.34),'linden':(3.7,1.25,.70,.066,.34),'bush':(1.0,.62,.05,.052,.34),'fruit':(2.5,1.15,.66,.068,.30),'birch':(3.6,1.0,.80,.058,.36)}[kind]
        B=crown(seed,H,W,n,low,15 if kind!='bush' else 7); P,d,k=blobs(B,n,seed); c=tint(P,d,k,a,b,seed); out.append((leafmesh(P,d,ll,ww,c,kind,seed),mat('leaf',.34)))
        if kind!='bush':
            T=[([(0,0,-.12),(.03,.02,low*.55),(-.02,0,low*1.15),(0,0,H*.62)],.15 if kind!='birch' else .085,.05)]
            for i in range(6): q=i*1.05+.4; T.append(([(0,0,low*.62+i*.06),(math.cos(q)*W*.22,math.sin(q)*W*.22,low*1.15),(math.cos(q)*W*.48,math.sin(q)*W*.48,low+(H-low)*.42)],.06,.02))
            out.append((tubes(T,kind+'t','#7a5c40' if kind!='birch' else '#d9d2c4'),mat('bark',0,.9,.1)))
        if kind=='fruit':
            m=46; i=r.choice(len(P),m*4,replace=False); i=i[(d[i,2]<.75)&(k[i]>.9)][:m]; q=P[i]+d[i]*.05; import bmesh; bm=bmesh.new()
            for p in q: bmesh.ops.create_uvsphere(bm,u_segments=12,v_segments=8,radius=.068,matrix=__import__('mathutils').Matrix.Translation(p))
            me=bpy.data.meshes.new('fr'); bm.to_mesh(me); bm.free(); [setattr(p,'use_smooth',True) for p in me.polygons]; C=np.tile(np.r_[lin('#f0521e'),1].astype(np.float32),(len(me.vertices),1)); nv=len(me.vertices)//len(q); 
            for t in range(len(q)): C[t*nv:(t+1)*nv,:3]=lin(['#ee3a1c','#ff8a1e','#f4b51f'][t%3])
            me.color_attributes.new('col','FLOAT_COLOR','POINT').data.foreach_set('color',C.ravel()); out.append((me,mat('skin',0,.35,.5)))
    O=[]
    for me,m in out: me.materials.append(m); o=bpy.data.objects.new(me.name,me); O.append(o)
    return O
KINDS=['oak','oak2','linden','birch','fruit','bush','fir','fir2']
SUN=Vector((.46,-.58,.60)).normalized()
def stage(samples=48,sky=1.,sun=4.6,exp=0.):
    S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=samples; S.cycles.use_denoising=True; S.view_settings.view_transform='Standard'; S.view_settings.exposure=exp; S.render.image_settings.file_format='PNG'; S.cycles.max_bounces=6; S.cycles.transparent_max_bounces=8
    for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; t=w.node_tree; g=t.nodes['Background']; g.inputs[0].default_value=(.50,.70,1,1); g.inputs[1].default_value=sky
    l=bpy.data.lights.new('sun','SUN'); l.energy=sun; l.angle=.03; l.color=(1,.90,.74); o=bpy.data.objects.new('sun',l); S.collection.objects.link(o); o.rotation_euler=SUN.to_track_quat('Z','Y').to_euler(); return S
if __name__=='__main__':
    import sys,os; size=int(sys.argv[1]); S=stage(int(sys.argv[2]),.62,5.2); S.render.film_transparent=True; S.render.resolution_x=S.render.resolution_y=size
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; co=bpy.data.objects.new('c',c); S.collection.objects.link(co); S.camera=co; e=math.radians(14)
    for i,k in enumerate(KINDS):
        O=tree(k,(62000 if i<5 else 48000) if k!='bush' else 16000,11+i)
        for o in O: S.collection.objects.link(o)
        sc=1.75 if k=='bush' else 4.2; c.ortho_scale=sc; m=Vector((0,0,sc*.47)); co.location=m+Vector((0,-20*math.cos(e),20*math.sin(e))); co.rotation_euler=(math.pi/2-e,0,0); S.render.filepath=os.path.abspath(f'out/t{i}.png'); bpy.ops.render.render(write_still=True)
        for o in O: bpy.data.objects.remove(o,do_unlink=True)
    from PIL import Image
    W=Image.new('RGBA',(size*4,size*2))
    for i in range(8): W.paste(Image.open(f'out/t{i}.png').convert('RGBA'),(i%4*size,i//4*size))
    W.save('out/atlas.png'); b=Image.new('RGBA',W.size,'#9fb98a'); b.alpha_composite(W); b.convert('RGB').save('out/atlas-look.jpg',quality=90)
