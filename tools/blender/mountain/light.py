"""light.py: trees set out over the land, and the sun and the sky on all of it (Cycles, seen from straight above).
out/near.png (400 wide) and far.png (2800 wide): the ground with its light and the shadows of the trees; out/trees.npz: where they stand."""
import sys,os; sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
import bpy,math,numpy as np
from scipy.ndimage import map_coordinates,gaussian_filter
import grow; from grow import lin,stage
from land import noise,S,NEAR,ZC,FAR,N,WATER,H,RQ,RS,RY,RW
from PIL import Image
L=np.load('out/land.npz'); near=L['near']; far=L['far']
def at(a,x,z,E,o=1): return map_coordinates(a,[(z+E)/(2*E)*N-.5,(x+E)/(2*E)*N-.5],order=o,mode='nearest')
inn=lambda x,z:(abs(x)<NEAR-3)&(abs(z-ZC)<NEAR-3)
def height(x,z): return np.where(inn(x,z),at(near,x,z-ZC,NEAR),at(far,x,z,FAR))
gz,gx=np.gradient(near,2*NEAR/N); steepN=np.hypot(gx,gz); gz,gx=np.gradient(far,4.); steepF=np.hypot(gx,gz)
def steep(x,z): return np.where(inn(x,z),at(steepN,x,z-ZC,NEAR),at(steepF,x,z,FAR))
def rivd(x,z): return np.where(inn(x,z),at(L['d']-L['w'],x,z-ZC,NEAR),99)
def white(x,z,y): # 0 green, 1 white: patchy at first, all of it higher up; the far ranges the same way
    n=noise(x,z,1/14,61,4); r=np.hypot(x,z); a=S(.36,.80,y/H+n*.17); b=S(84,124,y+n*24); return np.where(r<300,a,b)
# ---- the ground's own colours, before light ----
def ground(x,z,far_=False):
    y=height(x,z); s=steep(x,z); d=rivd(x,z); n=noise(x,z,1/40,71,5); m=noise(x,z,1/7,72,4); f=noise(x,z,1/2.2,73,3) if not far_ else m; mix=lambda a,b,t:a*(1-t[...,None])+b*t[...,None]
    c=mix(np.broadcast_to(lin('#4a7f30'),x.shape+(3,)),np.broadcast_to(lin('#83ad48'),x.shape+(3,)),S(-.35,.45,n+m*.4)); c=mix(c,lin('#a8bf5a'),S(.15,.6,m-n*.3)*.45); c=c*(1+f*.22)[...,None]
    w=white(x,z,y); wh=mix(np.broadcast_to(lin('#a9c4ba'),x.shape+(3,)),np.broadcast_to(lin('#cddcd6'),x.shape+(3,)),S(-.3,.4,m)); c=mix(c,lin('#b6dc8c'),S(0,.5,w)*.8); c=mix(c,wh,S(.35,1,w))
    lim=(1.18+.35*w) if not far_ else .85; k=S(lim,lim+.5,s+m*.22); rock=mix(np.broadcast_to(lin('#8f816b'),x.shape+(3,)),np.broadcast_to(lin('#bdae94'),x.shape+(3,)),S(-.5,.5,m+f*.5)); rock=mix(rock,lin('#c3ccca'),w*.65); c=mix(c,rock,k*np.where(np.hypot(x,z)<300,.9,.75))
    c=mix(c,rock,S(1.6,.1,d+m*.6)*S(.45,1.0,s+m*.2)*(z>0)); c=mix(c,lin('#c9ba8c'),S(1.1,.15,d)*S(-1.2,.0,d)*.8*(1-w)) # banks of the river
    bed=mix(np.broadcast_to(lin('#7fe0de'),x.shape+(3,)),np.broadcast_to(lin('#1590ae'),x.shape+(3,)),S(-.1,-2.0,d)); c=mix(c,bed,S(.1,-.25,d)*S(1.1,.6,s)); c=mix(c,rock*.8,S(.1,-.25,d)*S(.6,1.1,s))
    dep=WATER-y; c=mix(c,lin('#cfc091'),S(-1.5,-.3,dep)); lk=mix(np.broadcast_to(lin('#6fd3cf'),x.shape+(3,)),np.broadcast_to(lin('#0f5f8c'),x.shape+(3,)),S(0,6,dep)); c=mix(c,lk,S(-.05,.5,dep)); return np.clip(c,0,1),y
# ---- where the trees stand ----
def plant():
    r=np.random.default_rng(5); T=[]
    def lay(n,fx,keep,big=1.):
        x,z=fx(n); y=height(x,z); s=steep(x,z); rr=np.hypot(x,z); g=noise(x,z,1/46,81,4)+.35*noise(x,z,1/13,82,3)+.45*S(46,24,rr); w=white(x,z,y); keep_=keep
        p=S(-.30,.12,g)*S(1.9,1.35,s)*(y>WATER+.9)*(rivd(x,z)>1.0)*keep(x,z,rr,y); ok=r.random(n)<p; x,z,y,w,g,rr,s=[q[ok] for q in(x,z,y,w,g,rr,s)]
        h=r.random(len(x)); fir=S(-.1,.35,noise(x,z,1/60,83,3)+.35*S(20,60,y)+.25*(rr>420)-.12); k=np.where(r.random(len(x))<fir,np.where(h<.55,6,7),np.select([h<.30,h<.55,h<.76,h<.86,h<.93],[0,1,2,3,4],5)); sz=r.uniform(.78,1.28,len(x))*big*np.where(k==5,1.2,1); T.append(np.stack([x,y,z,k,sz,w,r.random(len(x))*6.283],1))
    ring=lambda a,b:lambda n:(lambda q,t:(np.sin(t)*q,np.cos(t)*q))(np.sqrt(r.uniform(a*a,b*b,n)),r.uniform(-math.pi,math.pi,n))
    lay(9000,ring(17.2,60),lambda x,z,rr,y:np.where((z>0)&(abs(x)<7)&(rr<30),.4,.9)*(np.hypot(x+7.6,z-7.4)>6),.78); lay(64000,ring(60,300),lambda x,z,rr,y:1,.92)
    lay(36000,ring(300,640),lambda x,z,rr,y:1,1.35); lay(150000,ring(640,1600),lambda x,z,rr,y:(y<118),2.5)
    T=np.concatenate(T); # none inside another
    from scipy.spatial import cKDTree
    q=cKDTree(T[:,[0,2]]); gone=np.zeros(len(T),bool); R=np.where(T[:,3]>5,.80,np.where(T[:,3]==5,.7,1.25))*T[:,4]
    for i,nb in enumerate(q.query_ball_point(T[:,[0,2]],R*1.35)):
        if gone[i]: continue
        for j in nb:
            if j>i and np.hypot(T[i,0]-T[j,0],T[i,2]-T[j,2])<(R[i]+R[j])*.62: gone[j]=True
    return T[~gone].astype(np.float32)
def terrain(E,h,n,col,name,zc=0.): # game x,y,z -> Blender x,-z,y
    a=np.linspace(-E,E,n); x,z=np.meshgrid(a,a); z=z+zc; y=h(x,z); v=np.stack([x,-z,y],-1).reshape(-1,3).astype(np.float32); i=np.arange(n*n).reshape(n,n); f=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4)
    me=bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co',v.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index',f.ravel().astype(np.int32)); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start',(np.arange(len(f))*4).astype(np.int32)); me.polygons.foreach_set('use_smooth',np.ones(len(f),bool)); me.update()
    im=bpy.data.images.new(name,col.shape[1],col.shape[0],float_buffer=True); im.colorspace_settings.name='Linear Rec.709'; im.pixels.foreach_set(np.concatenate([col[::-1],np.ones(col.shape[:2]+(1,))],-1).astype(np.float32).ravel())
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=1; b.inputs['Specular IOR Level'].default_value=0; g=t.nodes.new('ShaderNodeNewGeometry'); mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Location'].default_value=(.5,.5+zc/(2*E),0); mp.inputs['Scale'].default_value=(1/(2*E),1/(2*E),0); tx=t.nodes.new('ShaderNodeTexImage'); tx.image=im; tx.extension='EXTEND'; t.links.new(g.outputs['Position'],mp.inputs[0]); t.links.new(mp.outputs[0],tx.inputs[0]); t.links.new(tx.outputs[0],b.inputs['Base Color']); me.materials.append(m)
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); return o
def inst(T,name,tints=True): # every tree as an instance of one of eight, by the white of its place
    S_=bpy.context.scene; obs=[]
    for k,kind in enumerate(grow.KINDS):
        src=grow.tree(kind,2600 if kind!='bush' else 900,11+k)
        for wq in range(3):
            q=T[(T[:,3]==k)&(np.clip((T[:,5]*3).astype(int),0,2)==wq)]
            if not len(q): continue
            for s in src:
                me=s.data.copy(); ca=me.color_attributes['col']; c=np.empty(len(me.vertices)*4,np.float32); ca.data.foreach_get('color',c); c=c.reshape(-1,4); c[:,:3]=c[:,:3]*[1,.45,0][wq]+np.array([.86,.92,.89])*[0,.55,1][wq]*(.82+.18*np.random.default_rng(1).random((len(c),1))); ca.data.foreach_set('color',c.ravel())
                if 'leaf' in me.materials[0].name or 'needle' in me.materials[0].name: # larger leaves, fewer of them
                    v=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',v); v=v.reshape(-1,4,3); v=v[:,:1]+(v-v[:,:1])*2.6; me.vertices.foreach_set('co',v.ravel())
                p=bpy.data.meshes.new('pts'); n=len(q); a=q[:,6]; sz=q[:,4]*.5; cx,cz=q[:,0],-q[:,2]; quad=np.array([[-1,-1],[1,-1],[1,1],[-1,1]])
                V=np.stack([np.stack([cx+(u*np.cos(a)-w*np.sin(a))*sz,cz+(u*np.sin(a)+w*np.cos(a))*sz,q[:,1]-.05],1) for u,w in quad],1).reshape(-1,3); p.from_pydata(V.tolist(),[],np.arange(n*4).reshape(-1,4).tolist()); po=bpy.data.objects.new('pts',p); S_.collection.objects.link(po); po.instance_type='FACES'; po.use_instance_faces_scale=True; po.instance_faces_scale=1; po.show_instancer_for_render=False
                o=bpy.data.objects.new(name,me); S_.collection.objects.link(o); o.parent=po; obs.append((o,q))
        for s in src: bpy.data.objects.remove(s,do_unlink=True)
    return obs
if __name__=='__main__':
    S_=stage(int(sys.argv[1]),.55,4.4); R_=int(sys.argv[2]); T=plant(); np.savez_compressed('out/trees.npz',T=T); rr=np.hypot(T[:,0],T[:,2]); print('trees',len(T),(rr<300).sum(),((rr>=300)&(rr<640)).sum())
    def col(E,n,f,zc=0.): a=(np.arange(n)+.5)/n*2*E-E; x,z=np.meshgrid(a,a); z=z+zc; return ground(x,z,f)[0]
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.clip_end=2000; co=bpy.data.objects.new('c',c); S_.collection.objects.link(co); S_.camera=co; co.location=(0,0,900); S_.render.resolution_x=S_.render.resolution_y=R_
    A=inst(T,'tree'); big=terrain(FAR,lambda x,z:height(x,z)-np.where((abs(x)<NEAR-8)&(abs(z-ZC)<NEAR-8),6,0),1200,col(FAR,2048,True),'far'); small=terrain(NEAR-3,height,1500,col(NEAR-3,4096,False,ZC),'near',ZC)
    for name,E in(('near',300),('far',1500)):
        for o,q in A: o.visible_camera=name=='far'
        c.ortho_scale=2*E; co.location=(0,-ZC if name=='near' else 0,900); S_.render.filepath=os.path.abspath(f'out/{name}-lit.png'); S_.render.image_settings.color_depth='8'; bpy.ops.render.render(write_still=True)
