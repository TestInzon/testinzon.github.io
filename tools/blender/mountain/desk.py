"""desk.py: a desk with its stool, a stamp, a pencil and an ink pad for everybody in the hall. Their light is the hall's: sun from the left, soft everywhere.
Desk: its top at .97, 1.72 wide, .86 deep, middle at z .80; the stool's cushion at .45, z -.05. Stamp and pencil lie at 0."""
from stone import *
from carkit import _box,_cyl,_tube
from grow import stage
WOOD='#b9743c'; WD='#8f5328'; WL='#d79a5c'; G='#e9b23c'; G2='#ffd978'; RED='#c9302a'
def desk():
    k=dict(grp='desk'); w,d,h,z=1.72,.86,.97,.80
    put(_box(w,.075,d,.032,T((0,h-.0375,z)),3),WL,'plank',**k); put(_box(w-.10,.05,d-.10,.02,T((0,h-.095,z)),1),WD,'wood',**k); tube(G,[(-w/2+.012,h-.038,z+d/2-.04),(-w/2+.05,h-.038,z+d/2+.002),(w/2-.05,h-.038,z+d/2+.002),(w/2-.012,h-.038,z+d/2-.04)],.012,seg=6,**k)
    f=z+d/2-.115 # the front board: a frame round the place for the name
    put(_box(w-.16,.70,.05,.02,T((0,.50,f)),1),WOOD,'plank',fine=.5,**k); 
    for y in (.52+.215,.52-.215): put(_box(1.50,.055,.05,.018,T((0,y,f+.04)),1),WL,'plank',**k)
    for x in (-.735,.735): put(_box(.055,.485,.05,.018,T((x,.52,f+.04)),1),WL,'wood',**k)
    put(_box(w-.20,.09,.07,.02,T((0,.13,f)),1),WD,'wood',**k)
    for x in (-.45,-.15,.15,.45): put(_box(.24,.07,.03,.02,T((x,.225,f+.022)),1),WL,'wood',**k)
    for s in (1,-1):
        x=s*(w/2-.10); put(_box(.045,.62,d-.22,.015,T((x,.56,z)),1),WOOD,'wood',**k)
        for zz in (z+d/2-.10,z-d/2+.10): # turned legs
            lathe(WL,[(.040,0),(.058,.02),(.060,.05),(.038,.09),(.034,.12),(.056,.22),(.060,.30),(.044,.42),(.036,.47),(.052,.50),(.052,.53),(.040,.56),(.052,.60),(.052,h-.11)],(x,0,zz),'wood',14,**k); ring(G,.050,.010,(x,.515,zz),(HP,0,0),u=14,v=5,**k)
        ball(G,(.03,.03,.02),(x,.86,z+d/2-.045),u=10,v=6,**k)
    # the stool
    lathe(RED,[(.02,.0),(.36,.0),(.41,.03),(.42,.07),(.38,.115),(.26,.135),(.02,.14)],(0,.33,-.05),'cloth',28,**k); ring(G,.405,.016,(0,.345,-.05),(HP,0,0),u=32,v=6,**k); lathe(WL,[(.33,0),(.36,.02),(.36,.05),(.30,.06)],(0,.27,-.05),'wood',24,**k)
    lathe(WD,[(.24,0),(.26,.03),(.20,.06),(.07,.09),(.055,.14),(.075,.18),(.05,.22),(.10,.28)],(0,0,-.05),'wood',20,**k)
    # an ink pad: a flat tin with red felt
    put(_box(.30,.035,.24,.014,T((-.56,h+.017,z+.08)),2),G,'gold',**k); put(_box(.245,.02,.185,.008,T((-.56,h+.032,z+.08)),1),'#a3211c','cloth',**k)
def stamp(): # its face at y = 0; the grip, where a hand closes round it, from .15 to .27
    k=dict(grp='stamp'); lathe(RED,[(.090,0),(.100,.008),(.100,.026)],(0,0,0),'cloth',24,**k); lathe(G,[(.106,.024),(.112,.034),(.112,.060),(.098,.074),(.050,.084)],(0,0,0),'gold',28,**k); lathe('#7a3f1f',[(.040,.080),(.034,.10),(.030,.13),(.040,.17),(.050,.21),(.052,.245),(.040,.28),(.018,.297)],(0,0,0),'wood',22,**k); ring(G2,.036,.010,(0,.105,0),(HP,0,0),u=20,v=6,**k); ball(G2,.020,(0,.305,0),u=12,v=8,**k)
def pencil():
    k=dict(grp='pencil'); a=(0,0,-HP); lathe('#f2b51d',[(.024,-.18),(.024,.15)],(0,0,0),'polish',6,a,**k); lathe('#eccb9a',[(.024,.15),(.009,.205)],(0,0,0),'wood',8,a,**k); lathe('#33343c',[(.009,.205),(.002,.225)],(0,0,0),'cloth',6,a,**k); lathe('#c9ced6',[(.0255,-.205),(.0255,-.175)],(0,0,0),'gold',10,a,**k); lathe('#ef7fb0',[(.020,-.238),(.024,-.228),(.024,-.205)],(0,0,0),'cloth',10,a,**k)
def paper(): # a sheet that lies almost flat, one corner up; its writing comes from the game. uv = place
    pass
if __name__=='__main__':
    q=sys.argv[1]; S=stage(16,.95,0); L=bpy.data.objects['sun']; L.data.energy=2.2; L.data.angle=.12; d=Vector((-.50,-.62,.80)).normalized(); L.rotation_euler=d.to_track_quat('Z','Y').to_euler(); bpy.context.scene.world.node_tree.nodes['Background'].inputs[0].default_value=(1,.93,.82,1)
    desk(); stamp(); pencil(); slim(.7 if q!='lite' else .4); ready(.62 if q!='lite' else 1.2); print({g:sum(len(o.data.polygons) for o in PARTS if o['grp']==g) for g in ('desk','stamp','pencil')})
    bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=1,y_segments=1,size=6); f=obj(bm,None,'floor'); f.data.materials.append(material('#cdbb98','cloth'))
    if q=='look':
        for o in PARTS:
            if o['grp']=='stamp': o.location=(-.2,-.75,.975)
            if o['grp']=='pencil': o.location=(.45,-.8,1.0)
        look('out/desk.png',(1.6,2.3,4.0),(0,.55,.5),45,(1100,760),48)
    else:
        for o in PARTS:
            if o['grp']!='desk': o.location=(0,-20 if o['grp']=='stamp' else -25,.03)
        f2=f.copy(); f2.location=(0,-22,0); bpy.context.collection.objects.link(f2)
        light(int(q) if q!='lite' else 128)
        for o in PARTS: o.location=(0,0,0)
        write('game/desk'+('-lite' if q=='lite' else ''),.80)
