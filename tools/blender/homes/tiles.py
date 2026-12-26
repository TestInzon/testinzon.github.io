"""The grain of the ground close by, seen from above, each tile going on in the next: grass of real blades, cobbles of real stones.
An even grey on the whole: the colour comes from the ground's own picture."""
import numpy as np, math, random, bpy, bmesh
from kit import *; import kit, make as M
from PIL import Image, ImageFilter
def even(a,r=60,con=1.0):
    l=a.astype(float)/255; w=np.pad(l,((r*2,)*2,(r*2,)*2,(0,0)),mode='wrap'); b=np.asarray(Image.fromarray((w*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)),float)[r*2:-r*2,r*2:-r*2]/255; d=l/np.maximum(b,.03); g=d.mean(2,keepdims=True); d=g+(d-g)*.35; return np.clip(.5*(1+(d-1)*con),0,1)
def save(a,n,q=72): Image.fromarray((a*255+.5).astype('uint8')).save(f'{M.OUT}/tile-{n}.webp',quality=q,method=6); print(n,a.mean((0,1)),a.std())
def shoot(n,put,W=1.6,con=1.0):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
    kit.G.clear(); kit.group('t'); put(W); o=M.build('t','t'); S=bpy.context.scene; S.render.engine='CYCLES'; S.view_settings.view_transform='Standard'; S.cycles.samples=48; S.cycles.use_denoising=True; w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.8,.9,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.8
    s=bpy.data.lights.new('sun','SUN'); s.energy=3; s.angle=.3; q=bpy.data.objects.new('sun',s); bpy.context.collection.objects.link(q); q.rotation_euler=(C @ Vector((3.5,-7.5,-7.5))).to_track_quat('-Z','Y').to_euler()
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=W; k=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(k); k.location=(0,0,5); S.camera=k; S.render.resolution_x=S.render.resolution_y=512; S.render.filepath=f'/tmp/tile-{n}.png'; bpy.ops.render.render(write_still=True); save(even(np.asarray(Image.open(S.render.filepath).convert('RGB')),con=con),n)
def grass(W):
    q=random.Random(4); g=[mat(c,None,.8) for c in ('#86b35a','#7ba84f','#94c066','#6f9f4c')]; box(mat('#5f8a40',None,1),W*2,.02,W*2,(0,-.03,0),r=0)
    for i in range(5200):
        x,z=(q.random()-.5)*W,(q.random()-.5)*W; a=q.random()*TAU; d=(math.cos(a),.9+.8*q.random(),math.sin(a)); l=.10+.07*q.random(); m=g[q.randrange(4)]; st=q.random()
        for dx in (-W,0,W):
            for dz in (-W,0,W):
                if abs(x+dx)<W*.62 and abs(z+dz)<W*.62: r_=kit.rng.getstate(); kit.rng.seed(i); leaf2(m,(x+dx,0,z+dz),d,l,.026,vary=.3); kit.rng.setstate(r_)
def cobbles(W):
    q=random.Random(2); n=9; s=W/n; box(mat('#6b655f',None,1),W*2,.02,W*2,(0,-.05,0),r=0)
    for j in range(n+1 if n%2 else n):
        for i in range(n):
            pass
    rows=10; h=W/rows
    for j in range(rows):
        k=7; x=0; ws=[1+.5*q.random() for _ in range(k)]; t=sum(ws); ws=[w*W/t for w in ws]; off=q.random()*W
        for w in ws:
            tn=.82+.36*q.random(); rot=(q.random()-.5)*.05
            for dx in (-W,0,W):
                for dz in (-W,0,W):
                    X=(x+w/2+off)%W-W/2+dx; Z=j*h+h/2-W/2+dz
                    if abs(X)<W*.68 and abs(Z)<W*.62: box(mat('#a59c93','stone',.9),w-.018,.09,h-.018,(X,-.03,Z),(0,rot,0),r=.035,seg=3,tone=tn)
            x+=w
def make():
    shoot('grass',grass,con=.62); shoot('cobble',cobbles,con=.9)
    for n,g,c in (('sand','sand',1.5),('soil','soil',1.5)):
        a=np.asarray(Image.open(kit.grain(g).filepath).convert('RGB').resize((512,512),Image.LANCZOS)); save(even(a,con=c),n)
