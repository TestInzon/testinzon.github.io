"""room.py: the hall inside. MODE: wide or tall (on a tall screen the stone and the round window stand higher).
   room.py wide look | room.py wide 128 | room.py wide 128 lite ; writes game/room-MODE and, once, game/floor.webp"""
from stone import *
from carkit import _box,_ball,_cyl,_ring,_tube
from PIL import Image
EXPO=1.0
W='#f1e6d0'; S1='#dcc9a4'; S2='#ead9b8'; G='#e9b23c'; G2='#ffd978'; BLUE='#4b8fc9'; PALE='#bcd9ee'
w,back,front,h,rise=11.,-15.,20.,6.4,.78; N=6; step=(front-back)/N
WALLS={'far':[], 'right':[], 'left':[]} # the plain walls: not lit point by point but painted, like the floor, as pictures seen straight on
def wall(o,side,**k): # o keeps standing there whole, for light and shade; into the file goes only what a picture from the front can't show
    q=o.copy(); q.data=o.data.copy(); bpy.context.scene.collection.objects.link(q); ax=1 if side=='far' else 0; bm=bmesh.new(); bm.from_mesh(q.data); bm.normal_update(); bmesh.ops.delete(bm,geom=[f for f in bm.faces if abs(f.normal[ax])>.99],context='FACES')
    if side=='far': bmesh.ops.delete(bm,geom=[f for f in bm.faces if Vector((f.calc_center_median().x,f.calc_center_median().z-k['ry'])).length>k['rr']+.05],context='FACES')
    else: bmesh.ops.delete(bm,geom=[f for f in bm.faces if abs(f.normal[1])>.99 and abs(((-f.calc_center_median().y-back)%step)-step/2)>step/2-.2 or f.calc_center_median().z<.1 or f.calc_center_median().z>h],context='FACES')
    bm.to_mesh(q.data); bm.free(); put(q,W,fine=.9); o.data.materials.clear(); o.data.materials.append(material(W,'stone')); WALLS[side].append(o)
def shell(ry,rr,lite):
    ww,y0,y1=2.7,1.55,4.45 # windows: half round on top
    for s in (1,-1):
        for i in range(N):
            z=back+(i+.5)*step; M=T((s*(w+.02),0,z),(0,-s*HP,0)) # its own front looks into the hall
            o=_box(step+.02,h+.5,.62,0,M @ T((0,(h+.5)/2,-.31))); hole=prism(arch(ww,y1-y0+ww/2),2,M @ T((0,y0,-1.3))); wall(cut(o,[hole]),'right' if s>0 else 'left')
            put(_tube(move(rim(ww+.14,y1-y0+ww/2+.07,20),M @ T((0,y0,.02))),.10,8),G,'gold'); put(_tube(move(rim(ww+.62,y1-y0+ww/2+.31,20),M @ T((0,y0,.0))),.07,6),S2,fine=2.)
            for x in (-.45,.45): tube(G,move([(x,y0,-.42),(x,y1+ww/2-.12,-.42)],M),.045,seg=6)
            for q in (.0,1.45,2.9): tube(G,move([(-ww/2,y0+q,-.42),(ww/2,y0+q,-.42)],M),.045,seg=6)
            for k in (-1,1): tube(G,move([(k*.45,y1,-.42),(k*.62,y1+.55,-.42),(k*1.0,y1+.85,-.42)],M),.035,seg=5,sub=4)
            put(_box(ww+.9,.16,.62,.05,M @ T((0,y0-.10,.10)),1),S2); put(_box(ww+.6,.07,.66,.02,M @ T((0,y0-.22,.09)),1),G,'gold')
            put(_box(ww+.4,.82,.08,.03,M @ T((0,.82,.05)),1),S2,fine=1.2); put(_box(ww-.0,.50,.10,.05,M @ T((0,.82,.08)),1),W,fine=1.2) # a panel below
            put(_box(step,.34,.16,.04,M @ T((0,.17,.08)),1),S1,fine=1.2)
        for i in range(N+1):
            z=back+i*step; column(s*(w-.42),0,z,h-.12,.36,W,G,14 if lite else 14,not lite)
        box(S2,.95,.34,front-back,(s*(w-.35),h+.02,(front+back)/2),.05,fine=1.4); box(G,1.02,.12,front-back,(s*(w-.36),h+.24,(front+back)/2),.03,stuff='gold'); box(G,.80,.07,front-back,(s*(w-.33),h-.19,(front+back)/2),.02,stuff='gold')
        if not lite:
            for j in range(int((front-back)/.55)): box(W,.20,.14,.20,(s*(w-.78),h-.05,back+.2+j*.55),.02,fine=3.) # small blocks under the cornice
    R=w-.02; arc=lambda r,z,n=44:[(-math.cos(i/n*PI)*r,h+.2+math.sin(i/n*PI)*r*rise,z) for i in range(n+1)]
    n,m=36,int((front-back)/1.5); bm=bmesh.new(); V=[[bm.verts.new((-math.cos(i/n*PI)*(R+.1),h+.2+math.sin(i/n*PI)*(R+.1)*rise,back+(front-back)*j/m)) for i in range(n+1)] for j in range(m+1)]
    for a,b in zip(V,V[1:]):
        for i in range(n): bm.faces.new((a[i],b[i],b[i+1],a[i+1]))
    o=obj(bm,T()); put(o,BLUE,'stone',fine=2.4)
    if sum(p.normal.z for p in o.data.polygons)>0: o.data.flip_normals()
    for i in range(N+1): # ribs: a band of stone between two lines of gold
        z=back+i*step; bm=bmesh.new(); A=[]
        for t in range(33):
            a=t/32*PI; c,s=math.cos(a),math.sin(a); A.append([bm.verts.new((-c*(R-q),h+.2+s*(R-q)*rise,z+e)) for q,e in ((0,-.34),(.24,-.30),(.24,.30),(0,.34))])
        for a,b in zip(A,A[1:]):
            for k in range(3): bm.faces.new((a[k],a[k+1],b[k+1],b[k]))
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces); o=put(obj(bm,T()),W,fine=1.2)
        if sum(p.normal.dot(p.center*-1) for p in o.data.polygons)<0: pass
        for e in (-.32,.32): tube(G,[(x,y,z+e) for x,y,_ in arc(R-.22,0)],.055,seg=5)
        if not lite:
            for t in range(1,12): a=t/12*PI; ball(G2,(.13,.13,.07),(-math.cos(a)*(R-.26),h+.2+math.sin(a)*(R-.26)*rise,z),u=8,v=6)
    for t in range(1,8): a=t/8*PI; tube(G,[(-math.cos(a)*(R-.04),h+.2+math.sin(a)*(R-.04)*rise,back),(-math.cos(a)*(R-.04),h+.2+math.sin(a)*(R-.04)*rise,front)],.06,seg=5)
    for i in range(N): # golden stars on the blue
        for t in range(8):
            for k in range(1 if lite else 3):
                a=(t+.5)/8*PI; z=back+(i+(k+1)/(2 if lite else 4))*step; M=T((-math.cos(a)*(R+.02),h+.2+math.sin(a)*(R+.02)*rise,z)); r=.24 if k==1 or lite else .13; d=Vector((math.cos(a)*rise,-math.sin(a),0)).normalized(); q=d.to_track_quat('Z','X').to_matrix().to_4x4(); st=[(math.cos(j/8*PI)*(r if j%2==0 else r*.42),math.sin(j/8*PI)*(r if j%2==0 else r*.42)) for j in range(16)]; put(prism(st,.03,M @ q),G2,'gold')
    # the far wall and its round window
    n=48; g=[(-w-.1,0),(-w-.1,h+.2)]+[(-math.cos(i/n*PI)*(w+.1),h+.2+math.sin(i/n*PI)*(w+.1)*rise) for i in range(1,n)]+[(w+.1,h+.2),(w+.1,0)]
    wall(cut(prism(g,.7,T((0,0,back-.7))),[_cyl(rr,rr,3,T((0,ry,back),(HP,0,0)),48)]),'far',ry=ry,rr=rr)
    ring(G,rr+.02,.30,(0,ry,back+.06),u=72,v=10); ring(S2,rr+.62,.26,(0,ry,back+.0),stuff='stone',u=72,v=8,fine=2.); ring(G,rr+1.0,.09,(0,ry,back+.04),u=72,v=6)
    for i in range(24): a=i/24*2*PI; ball(G2,.15,(math.cos(a)*(rr+.62),ry+math.sin(a)*(rr+.62),back+.24),u=10,v=7)
    ring(G,.95,.12,(0,ry,back-.30),u=36,v=8); ring(G,rr-1.15,.08,(0,ry,back-.30),u=60,v=6)
    for i in range(12):
        a=i/12*2*PI; c,s=math.cos(a),math.sin(a); tube(G,[(c*.95,ry+s*.95,back-.30),(c*(rr-1.15),ry+s*(rr-1.15),back-.30)],.075,seg=6); b=a+PI/12; ring(G,.80,.07,(math.cos(b)*(rr-.72)*1.0,ry+math.sin(b)*(rr-.72),back-.30),u=24,v=6,scl=(.86,.86,1))
    box(S1,2*w,.4,.3,(0,.2,back+.15),.06,fine=1.2); box(G,2*w,.09,.34,(0,.46,back+.15),.03,stuff='gold')
    for x in (-8.6,8.6): put(_box(2.6,3.6,.10,.05,T((x,2.9,back+.05)),1),S2,fine=1.2); put(_tube(move([(-1.1,-1.6,0),(1.1,-1.6,0),(1.1,1.6,0),(-1.1,1.6,0)],T((x,2.9,back+.12))),.06,6,0,True),G,'gold')
def stone(top,lite): # what the great stamp comes down on
    z=back+4.6
    for i in range(3): lathe([S1,S2,W][i],[(4.75-i*.55,i*.42),(4.75-i*.55,i*.42+.30),(4.68-i*.55,i*.42+.38),(4.58-i*.55,i*.42+.42)],(0,0,z),seg=64,fine=.9); ring(G,4.755-i*.55,.045,(0,i*.42+.27,z),(HP,0,0),u=72,v=5)
    b=1.26; H=top-b; n=72; bm=bmesh.new(); V=[]
    for t,r0 in ((0,2.92),(.05,2.80),(.10,2.62),(.5,2.55),(.86,2.60),(.93,2.72)):
        V.append([bm.verts.new((r*math.cos(a),b+H*t,r*math.sin(a))) for a,r in [(2*PI*i/n,r0*(1-(.035 if (i%4 in(1,2) and .08<t<.9) else 0))) for i in range(n)]])
    for a,c in zip(V,V[1:]):
        for i in range(n): bm.faces.new((a[i],c[i],c[(i+1)%n],a[(i+1)%n]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); o=put(obj(bm,T((0,0,z))),W,fine=1.)
    if sum(p.normal.x*p.center.x+p.normal.y*(p.center.y+z) for p in o.data.polygons)<0: o.data.flip_normals()
    ring(G,2.90,.12,(0,b+.10,z),(HP,0,0),u=72,v=8); lathe(G,[(2.66,0),(2.98,.10),(3.02,.28),(2.90,.36),(2.62,.40)],(0,top-.42,z),'gold',72); lathe('#f3ead6',[(2.60,0),(2.60,.02)],(0,top-.005,z),'polish',72,fine=.7)
    m=16
    for i in range(m): # a garland
        a=i/m*2*PI; ball(G2,.16,(math.cos(a)*2.66,top-.72,math.sin(a)*2.66+z),u=12,v=8); q=[((math.cos(a+u/m*2*PI)*2.70),top-.76-.30*math.sin(u*PI),math.sin(a+u/m*2*PI)*2.70+z) for u in [j/6 for j in range(7)]]; tube(G,q,.05,seg=6)
def pots(lite):
    for x,z,k in ((-6.6,back+3.2,1.25),(6.6,back+3.2,1.25),(-9.1,back+8.75,1.),(9.1,back+8.75,1.),(-9.1,back+20.4,1.),(9.1,back+20.4,1.)):
        lathe(G,[(.40*k,0),(.46*k,.06*k),(.38*k,.14*k),(.44*k,.24*k),(.60*k,.52*k),(.66*k,.78*k),(.74*k,.84*k),(.74*k,.94*k),(.62*k,.95*k)],(x,0,z),'gold',28); cyl('#5b4632',.62*k,.62*k,.04,(x,.90*k,z),seg=20,bev=0); tube('#94704c',[(x,.85*k,z),(x+.05,1.6*k,z+.02),(x-.02,2.5*k,z)],.10*k,'wood',8,4)
        for a in (.6,2.7,4.8): tube('#94704c',[(x,1.7*k,z),(x+.35*k*math.cos(a),2.15*k,z+.35*k*math.sin(a)),(x+.6*k*math.cos(a),2.6*k,z+.6*k*math.sin(a))],.05*k,'wood',6,3)
def ground(): # the floor, seen from above
    n=1; o=_box(2*w+.8,.2,front-back+1,0,T((0,-.1,(front+back)/2))); im=paint_floor(); m=bpy.data.materials.new('floor'); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=1; b.inputs['Specular IOR Level'].default_value=0; g=t.nodes.new('ShaderNodeNewGeometry'); mp=t.nodes.new('ShaderNodeMapping'); L=front-back; mp.inputs['Scale'].default_value=(1/22.,1/L,0); mp.inputs['Location'].default_value=(.5,front/L,0); x=t.nodes.new('ShaderNodeTexImage'); x.image=im; t.links.new(g.outputs['Position'],mp.inputs[0]); t.links.new(mp.outputs[0],x.inputs[0]); t.links.new(x.outputs[0],b.inputs['Base Color']); o.data.materials.clear(); o.data.materials.append(m); return o
def paint_floor(): # marble: pale squares, blue and gold inlay, a blue runner up the middle
    from land import noise
    R=48; X,Y=int(22*R),int((front-back)*R); x,y=np.meshgrid((np.arange(X)+.5)/R-11,(np.arange(Y)+.5)/R); n=noise(x*1.,y*1.,1/2.6,3,6); v=np.clip(1-np.abs(noise(x+n*1.5,y+n,1/3.2,8,5))*9,0,1)
    u=(x+11)%2.75-1.375; t=y%2.75-1.375; k=((np.floor((x+11)/2.75)+np.floor(y/2.75))%2)[...,None]; c=lin('#e9dcc2')*(1-k)+lin('#d5c19b')*k; c=c*(1+n[...,None]*.16)*(1-.16*v[...,None]); d=np.abs(u)+np.abs(t); e=np.maximum(abs(u),abs(t))
    A=lambda m,col:c.__setitem__(slice(None),np.where(m[...,None],lin(col)*(1+n[...,None]*.2),c)); A(e>1.355,'#b99a62'); A((d<.62),'#c9962f'); A((d<.52),'#3f77ae'); A((d<.24),'#e6c25c'); A((abs(d-1.32)<.035)&(k[...,0]>0),'#c9962f')
    for s in (-9.1,9.1): A(abs(x-s)<.09,'#c9962f'); A((abs(x-s)>.09)&(abs(x-s)<.30),'#4a80b4')
    z=front-y if False else y+back # rows go with z
    rug=(abs(x)<1.72)&(z>1.7); A(rug,'#2f69ad'); A(rug&(abs(x)>1.44)&(abs(x)<1.60),'#e2b03f'); A((abs(x)<1.72)&(abs(z-1.86)<.08),'#e2b03f'); q=(z%1.6)-.8; A(rug&(abs(x)*1.1+abs(q)<.30)&(abs(x)<1.2),'#e2b03f'); A(rug&(abs(x)*1.1+abs(q)<.20),'#2f69ad'); A(rug&(abs(abs(x)-.95)*1.3+abs((z%.8)-.4)<.11),'#7fb0de')
    im=bpy.data.images.new('floor',X,Y,float_buffer=True); im.colorspace_settings.name='Linear Rec.709'; im.pixels.foreach_set(np.concatenate([np.clip(c[::-1],0,1),np.ones((Y,X,1))],-1).astype(np.float32).ravel()); return im
def lamps():
    from grow import stage
    S=stage(16,3.4,0); L=bpy.data.objects['sun']; L.data.energy=15; L.data.angle=.02; L.data.color=(1,.88,.68); d=Vector((-.74,-.36,.57)).normalized(); L.rotation_euler=d.to_track_quat('Z','Y').to_euler(); bpy.context.scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.92,.93,.95,1)
    a=bpy.data.lights.new('win','AREA'); a.shape='DISK'; a.size=7.6; a.energy=900; a.color=(1,.95,.86); o=bpy.data.objects.new('win',a); S.collection.objects.link(o); return S,o
if __name__=='__main__':
    mode,q=sys.argv[1:3]; lite='lite' in sys.argv; top,ry=(3.6,7.5) if mode=='wide' else (5.9,9.8); S,win=lamps(); win.location=(0,-(back-.75),ry); win.rotation_euler=(HP,0,0); win.visible_camera=False
    shell(ry,4.3,lite); stone(top,lite); pots(lite); f=ground(); slim(.40 if not lite else .24); ready(1.8 if not lite else 4.,1. if not lite else 2.6); print('parts',len(PARTS),'triangles',sum(len(o.data.polygons) for o in PARTS))
    from life import _ball as B_
    for x,z,k in ((-6.6,back+3.2,1.25),(6.6,back+3.2,1.25),(-9.1,back+8.75,1.),(9.1,back+8.75,1.),(-9.1,back+20.4,1.),(9.1,back+20.4,1.)): o=_ball(T((x,3.05*k,z),(0,0,0),(1.05*k,.95*k,1.05*k)),16,12); o.data.materials.append(material('#e8f2ea','cloth')); o.visible_camera=False
    S.view_settings.exposure=0
    if q=='look': look('out/room.png',(3.4,8.2,17),(0,3.4,-3.5),24 if mode=='wide' else 18,(1280,720) if mode=='wide' else (720,1280),24); look('out/room2.png',(1.9,3.0,8.4),(0,4.4,-6),24,(1280,720),24)
    else:
        if 'floor' in sys.argv:
            for o in PARTS: o.visible_camera=False
            c=bpy.data.cameras.new('c'); c.type='ORTHO'; L=front-back; c.ortho_scale=L; co=bpy.data.objects.new('c',c); S.collection.objects.link(co); co.location=(0,-(front+back)/2,5); S.camera=co; S.render.resolution_x,S.render.resolution_y=int(22*1536/L),1536; S.cycles.samples=160; S.render.image_settings.color_depth='16'; S.render.filepath=os.path.abspath('out/floor.png'); bpy.ops.render.render(write_still=True)
            a=np.array(Image.open('out/floor.png').convert('RGB')).astype(float)/255; Image.fromarray((a*255).astype(np.uint8)).save('game/floor.webp',quality=72,method=6)
        if 'walls' in sys.argv: # seen straight on, each by itself, with the whole room's light and shade on it
            for o in PARTS: o.visible_camera=False
            f.visible_camera=False; V={o.name:o for L in WALLS.values() for o in L}
            for o in V.values(): o.visible_camera=False
            c=bpy.data.cameras.new('c'); c.type='ORTHO'; co=bpy.data.objects.new('c',c); S.collection.objects.link(co); S.camera=co; S.cycles.samples=220; S.cycles.use_denoising=True; S.render.image_settings.file_format='OPEN_EXR'; S.render.image_settings.color_depth='32'; S.render.film_transparent=True
            hi=h+.2+(w+.1)*rise
            for side,(W_,H_) in dict(far=(22.2,hi),right=(front-back,h+.5),left=(front-back,h+.5)).items():
                for o in WALLS[side]: o.visible_camera=True
                y=H_/2; c.ortho_scale=max(W_,H_); d=3.; co.location,co.rotation_euler={'far':((0,-(back+d),y),(HP,0,0)),'right':((w-d,-(front+back)/2,y),(HP,0,-HP)),'left':((-w+d,-(front+back)/2,y),(HP,0,HP))}[side]
                R=44 if side=='far' else 36; S.render.resolution_x,S.render.resolution_y=int(W_*R),int(H_*R); p=os.path.abspath(f'out/wall-{mode}-{side}.exr'); S.render.filepath=p; bpy.ops.render.render(write_still=True)
                for o in WALLS[side]: o.visible_camera=False
                im=bpy.data.images.load(p); X,Y=im.size; a=np.empty(X*Y*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(Y,X,4)[::-1]; ok=a[...,3]>.98; a=np.clip(tone(a[...,:3]/np.maximum(a[...,3:],1e-3),EXPO),0,1); a=np.where(a<=.0031308,a*12.92,1.055*a**(1/2.4)-.055)
                from scipy.ndimage import distance_transform_edt as near # behind a hole's edge the wall's own colour goes on
                i=near(~ok,return_distances=False,return_indices=True); a=a[i[0],i[1]]; Image.fromarray((a*255+.5).astype(np.uint8)).save(f'game/wall-{mode}-{side}.webp',quality=74,method=6)
            if q=='0': sys.exit()
        light(int(q)); write(f'game/room-{mode}'+('-lite' if lite else ''),EXPO)
