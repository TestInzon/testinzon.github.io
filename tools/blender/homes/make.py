"""python make.py <home> look [w h view]   a quick picture as the game's camera sees it
   python make.py <home> bake [size spp]     room file, painted light and the view, into out/<home>.*"""
import sys, os, math, time, numpy as np, json, gzip, struct, importlib
sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
import bpy, bmesh
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
import kit
from kit import *; import kit
OUT=HERE+'/out'; os.makedirs(OUT,exist_ok=True)
SHOT=dict(ride=(.15,1.62,5.0,5.1),car=(-.05,1.34,5.9,4.4),close=(-1.35,1.36,3.1,3.4))
def eye(view,asp):
    cx,cy,wide,tall=SHOT[view]; vf=math.tan(math.radians(15)); al=max(wide/2/(vf*asp),tall/2/vf); d=min(al,6.5/2/(vf*asp)); low=(1-d/al)*1.1; return Vector((cx,1.55-low*.6+d*.16,d)),Vector((cx,cy-low,-.4))
def camera(pos,to,fov=30,asp=1,name='cam'):
    c=bpy.data.cameras.new(name); o=bpy.data.objects.new(name,c); bpy.context.collection.objects.link(o); p,t=C @ pos,C @ to; o.location=p; o.rotation_euler=(t-p).to_track_quat('-Z','Y').to_euler(); c.sensor_fit='VERTICAL'; c.angle=math.radians(fov); c.clip_end=400; return o
def build(g,name):
    d=G[g]; me=bpy.data.meshes.new(name); me.from_pydata(d['v'],[],d['f']); ms=[]; ix={}
    for m in d['m']:
        if m.name not in ix: ix[m.name]=len(ms); ms.append(m)
    for m in ms: me.materials.append(m)
    me.polygons.foreach_set('material_index',[ix[m.name] for m in d['m']]); me.polygons.foreach_set('use_smooth',d['s'])
    uv=me.uv_layers.new(name='T'); uv.data.foreach_set('uv',np.array(d['uv'],float).ravel()); q=me.attributes.new('behind','INT','FACE'); q.data.foreach_set('value',[int(b) for b in d['b']]); a=me.attributes.new('tone','FLOAT_COLOR','CORNER'); n=np.array([len(f) for f in d['f']]); t=np.repeat(np.array(d['t'],float),n,0); a.data.foreach_set('color',np.c_[t,np.ones(len(t))].ravel()); me.update(); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); return o
def start(home):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
    group('room'); m=importlib.import_module('rooms.'+home); info=m.make() or {}; S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.device='CPU'; S.view_settings.view_transform='Standard'; S.cycles.use_denoising=True
    S.cycles.max_bounces=6; S.cycles.diffuse_bounces=4; S.cycles.caustics_reflective=S.cycles.caustics_refractive=False; S.cycles.sample_clamp_indirect=3
    W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; bg=W.node_tree.nodes['Background']; sk=info.get('sky',('#8ec7ee','#eef7fb')); nt=W.node_tree; tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); rp=nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(tc.outputs['Generated'],sp.inputs[0]); nt.links.new(sp.outputs[2],rp.inputs[0]); nt.links.new(rp.outputs[0],bg.inputs[0]); rp.color_ramp.elements[0].color=(*lin(sk[1]),1); rp.color_ramp.elements[0].position=0; rp.color_ramp.elements[1].color=(*lin(sk[0]),1); rp.color_ramp.elements[1].position=.42; bg.inputs[1].default_value=info.get('air',1.0)
    s=bpy.data.lights.new('sun','SUN'); s.energy=info.get('sun',3.4); s.color=lin(info.get('suncol','#ffe9c8')); s.angle=.05; o=bpy.data.objects.new('sun',s); bpy.context.collection.objects.link(o); o.rotation_euler=(C @ Vector((3.5,-7.5,-7.5))).to_track_quat('-Z','Y').to_euler()
    f=bpy.data.lights.new('fill','AREA'); f.energy=info.get('fill',160); f.size=6; f.color=lin('#fff4e4'); q=bpy.data.objects.new('fill',f); bpy.context.collection.objects.link(q); q.location=C @ Vector((0,4.6,8)); q.rotation_euler=(C @ Vector((0,1.3,-2)) - q.location).to_track_quat('-Z','Y').to_euler(); q.visible_glossy=False
    for l in info.get('lamps',[]):
        p=bpy.data.lights.new('l','POINT'); p.energy=l[3]; p.color=lin(l[4]); p.shadow_soft_size=.12; q=bpy.data.objects.new('l',p); bpy.context.collection.objects.link(q); q.location=C @ Vector(l[:3])
    O={g:build(g,g) for g in G if G[g]['f']}; return O,info
def look(home,w=560,h=560,view='car',spp=14,car=True):
    O,info=start(home); p,t=eye(view,w/h); S=bpy.context.scene; S.camera=camera(p,t); S.render.resolution_x,S.render.resolution_y=w,h; S.cycles.samples=spp
    if view=='ride' and 'rug' in O: O['rug'].hide_render=True
    at=(.2,0,.35) if view=='ride' else (1.12,0,-.35)
    if 'plate' in O: O['plate'].location=C @ Vector(at)
    if 'rug' in O: O['rug'].location=C @ Vector((-1.55,0,.85))
    for g in O:
        if g in info.get('pivot',{}): O[g].location=C @ Vector(info['pivot'][g])
    S.render.filepath=f'{OUT}/{home}-look-{view}.png'; bpy.ops.render.render(write_still=True); print(home,{g:sum(len(f)-2 for f in G[g]['f']) for g in O})
if __name__=='__main__':
    a=sys.argv[1:]; t=time.time()
    if a[1]=='look': look(a[0],*(int(x) for x in a[2:4]),*(a[4:5] or ['car']))
    else: import bake; bake.bake(a[0],*(int(x) for x in a[2:]))
    print('%.0f s'%(time.time()-t))
