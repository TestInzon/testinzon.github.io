"""python near.py <home> x y z width [w [h]] ...   a piece of a home, enlarged, from the game's side."""
import sys; A=sys.argv[1:]; sys.argv=sys.argv[:1]
import bpy,make as M; from kit import C; from mathutils import Vector
home=A[0]; O,info=M.start(home); S=bpy.context.scene
for g,p in info.get('pivot',{}).items():
    if g in O: O[g].location=C@Vector(p)
P=A[1:]
for n in range(0,len(P),4):
    x,y,z,w=map(float,P[n:n+4]); t=C@Vector((x,y,z)); e=C@Vector((.35*x,1.6,5.2)); d=(e-t).normalized()
    c=bpy.data.cameras.new('n'); o=bpy.data.objects.new('n',c); S.collection.objects.link(o); dist=min(1.6,(e-t).length); o.location=t+d*dist; o.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
    c.lens_unit='FOV'; import math; c.angle=2*math.atan(w/2/dist); c.clip_start=.02; S.camera=o; S.render.resolution_x=S.render.resolution_y=560; S.cycles.samples=24
    S.render.filepath=f'/tmp/near-{home}-{n//4}.png'; bpy.ops.render.render(write_still=True)
