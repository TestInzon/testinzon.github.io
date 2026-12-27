"""What lies round each home: the ground it stands on out to thirty metres, what grows and stands there, and all the land and sky
beyond as one picture round about. Made for every shape of window, for looking round and for walking about.
   python yards.py <home> look [w h x y z tx ty tz fov]   a quick picture, from anywhere
   python yards.py <home> bake            out/<home>-yard.room(.gz), -yard.webp, -ground.webp, -land.webp
   python yards.py tiles                  the grain of grass and cobbles close by, out/tile-*.webp
The world falls away a little with distance (fall), so that the sky begins low in the doors, as it did."""
import sys, os, math, time, random, gzip, json, struct, numpy as np
sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
import bpy, bmesh
from mathutils import Matrix, Vector
import kit; from kit import *; import make as M
OUT=M.OUT; MID=(0.,4.); REACH=30.; FINE=(17.,.80); EYE=Vector((0,2.4,4)); SLOPE=.17; UNIT=1000
# somebody can walk thirteen metres out (walk3d.js), and there must be land beyond that too. The near part keeps its fine picture: the inner
# seventeen metres take four fifths of its width, the rest what is left. pack: metres out to share of the half width; unpack: back again
def pack(r): r=np.asarray(r,float); a,b=FINE; return np.where(r<a,r/a*b,b+(r-a)/(REACH-a)*(1-b))
def unpack(k): k=np.asarray(k,float); a,b=FINE; return np.where(k<b,k/b*a,a+(k-b)/(1-b)*(REACH-a))
def spot(x,z): x,z=np.asarray(x,float)-MID[0],np.asarray(z,float)-MID[1]; d=np.maximum(np.hypot(x,z),1e-6); k=pack(d)/d; return x*k*.5+.5,.5-z*k*.5      # where on the ground's picture
def fall(d): d=np.asarray(d,float)-7; return SLOPE*np.where(d>0,d*d/(d+5),0)
def away(x,z): return np.hypot(np.asarray(x,float)-MID[0],np.asarray(z,float)-MID[1])
def sm(a,b,x): k=np.clip((np.asarray(x,float)-a)/(b-a),0,1); return k*k*(3-2*k)
def ns(x,z,f=1.,s=0): # soft noise, -1 to 1
    x=np.asarray(x,float)*f+s*7.3; z=np.asarray(z,float)*f-s*3.1
    return (np.sin(x*1.3+1.7*np.sin(z*.9+s))+np.sin(z*1.7+1.3*np.sin(x*1.1+2+s))+.6*np.sin((x+z)*2.9+s)+.6*np.sin((x-z)*2.3+1.1*np.sin(x*3.1)))/3.2
L3=lambda c:np.array(lin(c))
srgb=lambda h:[int(h.lstrip('#')[i:i+2],16) for i in (0,2,4)]
def blend(a,b,k): k=np.asarray(k)[...,None]; return a*(1-k)+b*k
# ---- the ten: h(x,z) the ground's height by the house, col(x,z) its colour, green(x,z) how thick the grass stands, stuff() what stands there, land() far away
H={}
def home(f): H[f.__name__]=f; return f
def path(x,z,w=.75,bend=.5,x0=0): c=x0+bend*np.sin((np.asarray(z,float)-4.4)*.42)*np.minimum(1,(np.asarray(z,float)-4)/3); return sm(w+.10,w-.10,np.abs(np.asarray(x,float)-c)+.06*ns(x,z,3.1))*(np.asarray(z)>3.6)
def under(x,z,x1=4.0,z1=4.25): return sm(1.1,0,np.maximum(np.abs(np.asarray(x,float))-x1,np.maximum(np.asarray(z,float)-z1,-4.6-np.asarray(z,float))))   # beside the house, where nothing grows high
def at(x,z,G): return float(G['h'](x,z))
def bush(x,z,G,r,c,n=70,flower=None,fr=.05,l=.30,w=.13,flat=.8):
    y=at(x,z,G); ball(mat(shade(c,.55),None,.9),r*.78,(x,y+r*flat*.55,z),(1,flat,1),u=12,v=8,vary=0); tuft(mat(c,None,.65),(x,y+r*flat*.6,z),r,n,l*r/.5,w*r/.5,(1,flat,1),up=.35)
    if flower:
        for i in range(int(14*r/.5)): a=rng.random()*TAU; e=.15+1.1*rng.random(); d=Vector((math.cos(a)*math.cos(e),math.sin(e)*flat,math.sin(a)*math.cos(e))); bloom((x+d.x*r*1.02,y+r*flat*.6+d.y*r*1.05,z+d.z*r*1.02),fr*(.8+.5*rng.random()),flower,d)
def bloom(p,r,c,d=(0,1,0),mid='#f7c531',n=5):
    d=Vector(d).normalized(); s=d.cross(Vector((.3,.1,1))).normalized(); t=d.cross(s); p=Vector(p)
    for i in range(n): a=i/n*TAU; q=s*math.cos(a)+t*math.sin(a); leaf2(mat(c,None,.6),p,q+d*.35,r*1.5,r*1.15,vary=.1)
    ball(mat(mid,None,.6),r*.34,p+d*r*.2,u=6,v=4)
def flowers(G,n,c,area,h=.26,r=.055,seed=1,mid='#f7c531',ok=None):
    q=random.Random(seed)
    for i in range(n):
        for _ in range(9):
            x=area[0]+(area[1]-area[0])*q.random(); z=area[2]+(area[3]-area[2])*q.random()
            if G['green'](x,z)>.55 and (not ok or ok(x,z)): break
        else: continue
        y=at(x,z,G); k=h*(.7+.6*q.random()); p=Vector((x+.05*q.random(),y+k,z)); rod(mat('#6d9a48',None,.8),(x,y-.02,z),p,.008,3); bloom(p,r*(.8+.5*q.random()),c if isinstance(c,str) else q.choice(c),(.2*(q.random()-.5),1,.45),mid)
        for s in (-1,1): leaf2(mat('#79a94e',None,.8),(x,y,z),(s*.7,1,.3*s),k*.7,.05)
def stone(x,z,G,r,c='#a7a29a',flat=.62,seed=1):
    q=random.Random(seed); bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2,radius=r); f=[q.random()*6 for _ in range(4)]
    for v in bm.verts: n=v.co.normalized(); v.co*=1+.13*math.sin(n.x*3+f[0])*math.cos(n.y*3+f[1])+.09*math.sin(n.z*5+f[2]); v.co.y*=flat
    pour(bm,mat(c,'stone',.9),T((x,at(x,z,G)+r*flat*.42,z),(0,q.random()*6,0)))
def slab(x,z,G,r,c,q,flat=.05): # a stepping stone
    bm=bmesh.new(); n=11; f=[q.random()*6 for _ in range(3)]; P=[(r*(1+.10*math.sin(2*a+f[0])+.06*math.sin(3*a+f[1])),a) for a in [i/n*TAU for i in range(n)]]; y=at(x,z,G)
    A=[bm.verts.new((p*math.sin(a)*1.12,-.04,p*math.cos(a)*.86)) for p,a in P]; B=[bm.verts.new((p*math.sin(a)*1.12,flat*.55,p*math.cos(a)*.86)) for p,a in P]; D=[bm.verts.new((p*.9*math.sin(a)*1.12,flat,p*.9*math.cos(a)*.86)) for p,a in P]
    for X,Y in ((A,B),(B,D)):
        for i in range(n): bm.faces.new((X[i],X[(i+1)%n],Y[(i+1)%n],Y[i]))
    bm.faces.new(D); pour(bm,mat(c,'stone',.9),T((x,y,z),(0,q.random()*.5-.25,0)),smooth=False,vary=.16)
def steps(G,c,x0=0,bend=.5,r=.42,gap=1.0,seed=4,z0=4.95,z1=18):
    q=random.Random(seed); z=z0; i=0
    while z<z1: x=x0+bend*math.sin((z-4.4)*.42)*min(1,(z-4)/3)+(.16 if i%2 else -.16); slab(x,z,G,r*(.88+.25*q.random()),c,q); z+=gap*(.92+.14*q.random()); i+=1
def fence(G,P,c,h=.62,gap=.26,w=.10): # pickets along a line of points
    m=mat(c,'wood',.7)
    for a,b in zip(P,P[1:]):
        a,b=Vector((a[0],0,a[1])),Vector((b[0],0,b[1])); l=(b-a).length; n=max(1,round(l/gap)); q=-math.atan2(b.z-a.z,b.x-a.x)
        for k in (.32,.68): pa,pb=[p+Vector((0,at(p.x,p.z,G)+h*k,0)) for p in (a,b)]; rod_box(m,pa,pb,.06,.03)
        for i in range(n): p=a+(b-a)*((i+.5)/n); plate(m,[(-w/2,0),(w/2,0),(w/2,h-.07),(0,h),(-w/2,h-.07)],.03,(p.x,at(p.x,p.z,G),p.z),(0,q,0))
def rails(G,P,c='#8a6a4a',h=.95): # posts and two rails
    m=mat(c,'bark',.95)
    for i,p in enumerate(P):
        y=at(*p,G); cyl(m,.085,.075,h+.25,(p[0],y+h/2-.05,p[1]),(0,0,.03*(-1)**i),seg=9)
        if i: a=P[i-1]; [rod(m,(a[0],at(*a,G)+h*k,a[1]),(p[0],y+h*k+.03,p[1]),.045,7) for k in (.45,.82)]
def fern(x,z,G,s=.7,c='#5f9a48',n=9):
    y=at(x,z,G); q=random.Random(int(x*91+z*37)); m=mat(c,None,.65)
    for i in range(n):
        a=i/n*TAU+q.random()*.4; o=Vector((math.cos(a),0,math.sin(a))); Q=[Vector((x,y,z))+o*s*t+Vector((0,s*(1.25*t-1.05*t*t),0)) for t in (.12,.3,.48,.66,.84,1)]
        for k,(p,b) in enumerate(zip(Q,Q[1:])):
            t=(b-p).normalized(); u=t.cross(Vector((0,1,0))).normalized()
            for sg in (-1,1): leaf2(m,p,t*.55+u*sg,s*.34*(1-.13*k),s*.10,vary=.2)
        rod(m,Q[0],Q[-1],.012*s,3)
def spike(x,z,G,r=.4,c='#b3a755',n=46): # a round cushion of thin grass
    y=at(x,z,G); ball(mat(shade(c,.6),None,.9),r*.62,(x,y+.05,z),(1,.6,1),u=10,v=6,vary=0)
    for i in range(n): t=(i+.5)/n; e=math.acos(1-t*.98); a=i*2.4; d=Vector((math.cos(a)*math.sin(e),math.cos(e)+.12,math.sin(a)*math.sin(e))); leaf2(mat(c,None,.8),Vector((x,y+.03,z))+d*r*.35,d,r*(.8+.4*rng.random()),.045,vary=.25)
def shell_(x,z,G,s=.12,c='#ffd3c4',q=0):
    y=at(x,z,G)+.02
    for i in range(-3,4): a=q+i*.30; ball(mat(c,None,.6),s*.5,(x+math.sin(a)*s*.45,y+.025-.004*abs(i),z-math.cos(a)*s*.45),(.30,.32,1.0),(0,-a,0),u=7,v=5,vary=.1)
def star_(x,z,G,s=.2,c='#f08a5d',q=0):
    y=at(x,z,G)+.02; P=[(math.sin(k*TAU/10)*(s if k%2==0 else s*.42),math.cos(k*TAU/10)*(s if k%2==0 else s*.42)) for k in range(10)]; plate(mat(c,'stone',.8),P,.05,(x,y+.02,z),(-HP,0,q)); 
def tree(x,z,G,h,seed=1,c='#7c9c62',bark='#d9cdbb'): gumtree(x,at(x,z,G)-.1,z,h,seed,c,bark,54,True)
def round_tree(x,z,y,h,c,seed=1,trunk='#8a6a4a',lv=0): # a tree with a round crown, for the middle distance
    q=random.Random(seed); cyl(mat(trunk,'bark',.95),.05*h,.03*h,h*.6,(x,y+h*.28,z),seg=8)
    for i in range(7): a=i/6*TAU; r=h*(.20+.05*q.random()); o=.21*h if i<6 else 0; ball(mat(c,'grass',.95),r,(x+math.cos(a)*o,y+h*(.62+.10*q.random()+(.13 if i==6 else 0)),z+math.sin(a)*o),(1.1,.92,1.1),u=14,v=9,vary=.18)
# ---- far: rings of land round about. d: how far, y: how high its top stands over the ground there
def ringhill(d,y,amp,n,seed,c,haze=0,hz='#cfe6f2',arc=(0,TAU),g='grass',depth=.35,cut=None):
    r=random.Random(seed); ph=[r.random()*6 for _ in range(5)]; m=mat(mix(c,hz,haze),None if haze>.2 else g,.95); full=arc[1]-arc[0]>6.2
    def f(u,v):
        a=arc[0]+(arc[1]-arc[0])*u; e=1 if full else math.sin(math.pi*u)**.4; h=(sum(math.sin(a*(k+2)*n+ph[k])/(k+1.3) for k in range(5))*amp+y)*e; h=max(h,-.5) if not cut else h*cut(a); R=d*(1+depth*(v-1)); q=math.sin(v*HP); return (MID[0]+math.sin(a)*R,-1.5+(1.5+h)*q-0*v,MID[1]-math.cos(a)*R)
    sheet(m,f,140 if full else 60,8,vary=0,uvs=(d*1.2,d*.4))
def around(n,seed,d0,d1,f,arc=(0,TAU)):
    q=random.Random(seed)
    for i in range(n): a=arc[0]+(arc[1]-arc[0])*(i+q.random())/n; d=d0+(d1-d0)*q.random(); f(MID[0]+math.sin(a)*d,MID[1]-math.cos(a)*d,q,i)      # a: 0 behind the house, a quarter to its right, a half in front
def clouds(L,c='#ffffff',d=95):
    for a,e,s in L: a=math.radians(a); x,z=math.sin(a)*d,-math.cos(a)*d; r=random.Random(int(a*90)); m=mat(c,rough=1,glow=.42); [ball(m,s*(.62-.34*abs(t)+.12*r.random()),(x+math.cos(a)*t*s*1.45,d*math.tan(math.radians(e))+.2*s*r.random(),z+math.sin(a)*t*s*1.45),(1,.82,1),u=20,v=14,vary=0) for t in [(i-4)/4 for i in range(9)]]
def sea(c,a0,a1,d0=17,shore=None):
    m=mat(c,rough=1)
    def f(u,v): a=a0+(a1-a0)*u; d=d0+(150-d0)*v**2.2; return (MID[0]+math.sin(a)*d,-.53,MID[1]-math.cos(a)*d)
    sheet(m,f,90,22,vary=0)
SEA=('#1a78c2','#5fb4ee','#cfeafa')
exec(open(HERE+'/yard_homes.py').read())
# ---- building it
def warp(g): d=G[g]; P=np.array(d['v']); s=fall(np.hypot(P[:,0]-MID[0],-P[:,1]-MID[1])); P[:,2]-=s; d['v']=[tuple(p) for p in P]
GROUND=1280
def ground(D,size=GROUND):
    """a round net, finer near the middle, and its colour as a picture"""
    nr,na=54,132; R=[17.*(i/42)**1.25 for i in range(43)]+[17.+(REACH-17.)*(i/12)**1.1 for i in range(1,13)]; V=[];F=[];U=[]
    pt=lambda r,a:(MID[0]+math.sin(a)*r,MID[1]-math.cos(a)*r)
    V.append(pt(0,0)); [V.append(pt(r,j/na*TAU)) for r in R[1:] for j in range(na)]
    V=np.array(V); F=[(0,1+j,1+(j+1)%na) for j in range(na)]+[(1+i*na+j,1+(i+1)*na+j,1+(i+1)*na+(j+1)%na,1+i*na+(j+1)%na) for i in range(nr-1) for j in range(na)]
    y=D['h'](V[:,0],V[:,1])-fall(away(V[:,0],V[:,1])); co=np.c_[V[:,0],-V[:,1],y]; me=bpy.data.meshes.new('ground'); me.from_pydata([tuple(c) for c in co],[],[f[::-1] for f in F]); uv=me.uv_layers.new(name='A'); q=np.empty(len(me.loops),int); me.loops.foreach_get('vertex_index',q)
    uv.data.foreach_set('uv',np.c_[spot(V[q,0],V[q,1])].ravel()); me.polygons.foreach_set('use_smooth',[True]*len(F)); me.update(); 
    if sum(p.normal.z for p in me.polygons)<0: me.flip_normals()
    o=bpy.data.objects.new('ground',me); bpy.context.collection.objects.link(o)
    g=(np.arange(size)+.5)/size; a,b=np.meshgrid((g-.5)*2,(.5-g)*2); d=np.maximum(np.hypot(a,b),1e-6); k=unpack(np.minimum(d,1.2))/d; X,Z=MID[0]+a*k,MID[1]+b*k; A=np.clip(D['col'](X,Z),0,1); im=bpy.data.images.new('albedo',size,size,float_buffer=True); im.colorspace_settings.name='Linear Rec.709'; im.pixels.foreach_set(np.dstack([A,np.ones((size,size))]).astype('f').ravel()); im.update()
    m=bpy.data.materials.new('ground'); m.use_nodes=True; N,L=m.node_tree.nodes,m.node_tree.links; t=N.new('ShaderNodeTexImage'); t.image=im; B=N['Principled BSDF']; B.inputs['Roughness'].default_value=1; B.inputs['Specular IOR Level'].default_value=0; L.new(t.outputs[0],B.inputs['Base Color']); me.materials.append(m); return o,m,V,F,y
def scene(name):
    try: O,info=M.start(name)
    except ModuleNotFoundError: O,info=M.start('dolphin'); 
    S=bpy.context.scene
    for k in ('far',):
        if k in O: bpy.data.objects.remove(O[k],do_unlink=True); del O[k]; G.pop(k)
    if 'rug' in O: O['rug'].location=C @ Vector((-1.55,0,.85))
    if 'plate' in O: O['plate'].location=C @ Vector((1.12,0,-.35))
    for g in O:
        if g in info.get('pivot',{}): O[g].location=C @ Vector(info['pivot'][g])
    for o in bpy.data.objects:
        if o.type=='LIGHT' and o.name.startswith('fill'): o.hide_render=True
    D=H[name](); rng.seed(5); group('yard'); D['stuff'](D); warp('yard'); group('land'); D['land'](D); warp('land'); Y=M.build('yard','yard'); N=M.build('land','land'); gr=ground(D)
    bg=S.world.node_tree.nodes; rp=[n for n in bg if n.type=='VALTORGB'][0]; sk=D.get('sky'); 
    if sk: rp.color_ramp.elements[0].color=(*lin(sk[1]),1); rp.color_ramp.elements[1].color=(*lin(sk[0]),1)
    rp.color_ramp.elements[1].position=.55; return S,O,D,Y,N,gr,info
def view(name,w=560,h=700,*p,spp=20,to=None):
    S,O,D,Y,N,gr,info=scene(name); p=[float(x) for x in p] or [0,5.0,13.5,0,1.5,-.4,30]; S.camera=M.camera(Vector(p[:3]),Vector(p[3:6]),p[6] if len(p)>6 else 30,w/h); S.render.resolution_x,S.render.resolution_y=w,h; S.cycles.samples=spp; S.render.film_transparent=True; S.render.image_settings.color_mode='RGBA'; S.render.filepath=to or f'{OUT}/{name}-yard-look.png'; bpy.ops.render.render(write_still=True); from PIL import Image; i_=Image.open(S.render.filepath); a_=np.array([[(1-t)*np.array(srgb(D['sky'][0]))+t*np.array(srgb(D['sky'][1])) for t in np.clip(np.linspace(0,2.4,h),0,1)]]).transpose(1,0,2).repeat(w,1); q_=Image.fromarray(a_.astype('uint8')); q_.paste(i_,(0,0),i_); q_.save(S.render.filepath); print(name,'yard',sum(len(f)-2 for f in G['yard']['f']),'land',sum(len(f)-2 for f in G['land']['f']))
SEEN=[(x,y,z) for x,y,z in ((0,3.2,9),(0,5,14),(-5,3,10),(5,3,10),(-7,2.2,5),(7,2.2,5),(-3,1.2,3),(3,1.2,3),(0,1.2,7),(0,1.4,0),(-6,1.3,8),(6,1.3,8),(0,7,18),(-3,1.5,12),(3,1.5,12))]
SEEN+=[(MID[0]+d*math.sin(a),1.45,MID[1]-d*math.cos(a)) for d,n in ((8.5,9),(12.8,11)) for a in [HP*.92+(2*math.pi-HP*1.84)*i/(n-1) for i in range(n)]]      # and from all the land somebody walks on
def joins(a): # where the near ground ends under the far one there's a thin dark line all along the horizon: the rows above and below close it
    from scipy.ndimage import grey_closing; B=slice(812,850); q=a[B].astype(float); l=q.sum(2)/3; c=grey_closing(l,size=(13,1)); bad=c-l>7; out=q.copy()
    for x in np.where(bad.any(0))[0]:
        k=np.where(bad[:,x])[0]; g=np.where(~bad[:,x])[0]
        for i in range(3): out[k,x,i]=np.interp(k,g,q[g,x,i])
    a=a.copy(); a[B]=(out+.5).clip(0,255).astype('uint8'); return a
def bake(name,size=1536,spp=18):
    import bake as K; from PIL import Image, ImageFilter
    t0=time.time(); S,O,D,Y,N,(gr,gm,V,F,gy),info=scene(name); S.render.image_settings.file_format='OPEN_EXR'; S.render.image_settings.color_depth='32'
    # 1. the land round about: without the house and what stands near
    keep=[o for o in list(O.values())+[Y]]; [setattr(o,'hide_render',True) for o in keep]
    c=bpy.data.cameras.new('pano'); o=bpy.data.objects.new('pano',c); bpy.context.collection.objects.link(o); o.location=C @ EYE; o.rotation_euler=(HP,0,0); c.type='PANO'
    try: P=c; P.panorama_type='EQUIRECTANGULAR'
    except Exception: P=c.cycles; P.panorama_type='EQUIRECTANGULAR'
    if not os.environ.get('NOLAND'):      # the far picture hardly changes when only what stands near does
        P.latitude_min=math.radians(-30); P.latitude_max=math.radians(60); P.longitude_min=-math.pi; P.longitude_max=math.pi; c.clip_end=600; S.camera=o; w,h=4096,1024; S.render.resolution_x,S.render.resolution_y=w,h; S.cycles.samples=12; S.render.film_transparent=True; S.render.image_settings.color_mode='RGBA'; S.render.filepath='/tmp/%s-pano.exr'%name; bpy.ops.render.render(write_still=True)
        r=bpy.data.images.load(S.render.filepath); b=np.empty(w*h*4,'f'); r.pixels.foreach_get(b); b=b.reshape(h,w,4)[::-1]; e=np.linspace(60,-30,h); lo,hi=np.array(srgb(D['sky'][1])),np.array(srgb(D['sky'][0])); g=sm(-8,42,e)[:,None,None]; g=lo*(1-g)+hi*g; al=np.clip(b[:,:,3:],0,1); T0=K.tone(np.where(al>1e-3,b[:,:,:3]/np.maximum(al,1e-3),0))*255
        Image.fromarray((joins if name!='koala' else np.asarray)((T0*al+g*(1-al)+.5).clip(0,255).astype('uint8'))).filter(ImageFilter.GaussianBlur(1.1)).save(f'{OUT}/{name}-land.webp',quality=72,method=6); print('land %.0f s'%(time.time()-t0),flush=True)
    [setattr(o,'hide_render',False) for o in keep]
    # 2. the ground's light; the far land lies over it from sixteen metres on and would shade it
    N.visible_shadow=False; N.hide_render=True; p,t=Vector((0,5,14)),Vector((0,1,0)); S.camera=M.camera(p,t); im=bpy.data.images.new('gb',GROUND,GROUND,float_buffer=True); n=gm.node_tree.nodes.new('ShaderNodeTexImage'); n.image=im; gm.node_tree.nodes.active=n
    S.cycles.use_denoising=False; S.cycles.samples=spp; B=S.render.bake; B.use_clear=False; B.margin=4; B.view_from='ABOVE_SURFACE'; bpy.ops.object.select_all(action='DESELECT'); gr.select_set(True); bpy.context.view_layer.objects.active=gr; bpy.ops.object.bake(type='COMBINED',use_clear=False)
    a=np.empty(GROUND*GROUND*4,'f'); im.pixels.foreach_get(a); a=a.reshape(GROUND,GROUND,4)[:,:,:3]; ok=a.max(2)>1e-4; a=K.fill(K.denoise(a),ok); K.save(K.tone(a),f'{OUT}/{name}-ground.webp',80); N.hide_render=False; print('ground %.0f s'%(time.time()-t0),flush=True)
    # 3. what stands near: only what somebody can see, unwrapped and painted
    from mathutils.bvhtree import BVHTree
    dep=bpy.context.evaluated_depsgraph_get(); VV=[];FF=[];own=0
    for ob in [Y,O['room']]:
        b_=len(VV); VV+=[ob.matrix_world @ v.co for v in ob.data.vertices]; FF+=[[i+b_ for i in p.vertices] for p in ob.data.polygons]
        if ob is Y: own=len(FF)
    T_=BVHTree.FromPolygons(VV,FF); E=[C @ Vector((x,y-float(fall(away(x,z)))*.5,z)) for x,y,z in SEEN]; ok=np.zeros(own,bool)
    for k in range(own):
        q=[VV[i] for i in FF[k]]; mid=sum(q,Vector())/len(q)
        for e in E:
            hit=False
            for p in [mid]+[mid.lerp(u,.75) for u in q[:3]]:
                d=p-e; n=d.length; h=T_.ray_cast(e,d/n,n+.02)
                if h[2]==k or h[0] is None or h[3]>n-.02: hit=True; break
            if hit: ok[k]=True; break
    bm=bmesh.new(); bm.from_mesh(Y.data); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[f for f in bm.faces if not ok[f.index]],context='FACES'); bm.to_mesh(Y.data); bm.free(); print('seen %d of %d, %.0f s'%(ok.sum(),own,time.time()-t0),flush=True)
    K.ANGLE=60; K.unwrap([Y],size); im=bpy.data.images.new('yb',size,size,float_buffer=True)
    for m in MATS.values(): n=m.node_tree.nodes.new('ShaderNodeTexImage'); n.image=im; m.node_tree.nodes.active=n
    bpy.ops.object.select_all(action='DESELECT'); Y.select_set(True); bpy.context.view_layer.objects.active=Y; bpy.ops.object.bake(type='COMBINED',use_clear=False); a=np.empty(size*size*4,'f'); im.pixels.foreach_get(a); a=a.reshape(size,size,4)[:,:,:3]; ok=a.max(2)>1e-4; a=K.fill(K.denoise(a),ok); K.save(K.tone(a),f'{OUT}/{name}-yard.webp',48 if name=='wallaby' else 70); print('yard %.0f s'%(time.time()-t0),flush=True)
    # 4. the file: same way of writing as a room's, in millimetres
    parts=[];body=b''
    def two(a): a=np.asarray(a).astype('int64')&65535; return bytes((a&255).astype('uint8'))+bytes((a>>8).astype('uint8'))
    def part(n,P,I):
        nonlocal body; P=np.array(P); nv=len(P); assert nv<65536,(n,nv); top=0; Hh=[]
        for i in I: Hh.append(top-i); top=max(top,i+1)
        body+=b''.join(two(np.diff(P[:,k],prepend=0)) for k in range(5))+two(Hh); parts.append([n,nv,len(I)//3,None])
    def order(P,I): # indices so that each new point is the next one
        m={};Q=[];J=[]
        for i in I:
            if i not in m: m[i]=len(Q); Q.append(P[i])
            J.append(m[i])
        return Q,J
    me=Y.data; me.calc_loop_triangles(); uv=np.empty(len(me.loops)*2,'f'); me.uv_layers['A'].data.foreach_get('uv',uv); uv=np.clip(np.round(uv.reshape(-1,2)*65535),0,65535).astype(int); co=np.empty(len(me.vertices)*3,'f'); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); co=np.round(np.c_[co[:,0],co[:,2],-co[:,1]]*UNIT).astype(int); see={};P=[];I=[]
    for tr in me.loop_triangles:
        for l in tr.loops:
            k=(*co[me.loops[l].vertex_index],*uv[l])
            if k not in see: see[k]=len(P); P.append(k)
            I.append(see[k])
    part('yard',P,I); al=D.get('fade',lambda x,z:1+0*x)(V[:,0],V[:,1])*sm(REACH-.3,REACH-6,away(V[:,0],V[:,1])); hide=D.get('hide',lambda x,z:(np.abs(x)<3.4)&(z>-2.2)&(z<3.6))(V[:,0],V[:,1])
    GP=np.c_[np.round(np.c_[V[:,0],gy,V[:,1]]*UNIT),np.round(np.clip(al,0,1)*65535),np.round(np.clip(D.get('grain',D['green'])(V[:,0],V[:,1]),0,1)*65535)].astype(int); GI=[i for f in F for t in ([(f[0],f[1],f[2])] if len(f)==3 else [(f[0],f[1],f[2]),(f[0],f[2],f[3])]) if not all(hide[j] for j in t) for i in t[::-1]]; part('ground',*order([tuple(p) for p in GP],GI))
    q=random.Random(9); B_=[]      # the grass that stands up: where, how high, how thick
    for i in range(D.get('blades',1500)*4):
        r=16.5*math.sqrt(q.random()); a=HP*.8+(TAU-HP*1.6)*q.random(); x,z=MID[0]+math.sin(a)*r,MID[1]-math.cos(a)*r; k=float(D['green'](x,z))
        if q.random()<k: B_.append([round(x,2),round(float(D['h'](x,z)-fall(away(x,z))),3),round(z,2),round((.75+.5*q.random())*(.5+.5*k),2)])
        if len(B_)>=D.get('blades',1500): break
    hd=json.dumps(dict(sky=D['sky'],move={},parts=parts,unit=UNIT,reach=REACH,fine=FINE,mid=MID,eye=list(EYE),tile=D['bare'],size=D.get('tilesize',1.6),blade=D.get('blade',[.16,.03]),blades=B_),separators=(',',':')).encode(); hd+=b' '*(-len(hd)%2); assert len(hd)<65536; raw=b'R1'+struct.pack('<H',len(hd))+hd+body; open(f'{OUT}/{name}-yard.room','wb').write(raw); open(f'{OUT}/{name}-yard.room.gz','wb').write(gzip.compress(raw,9,mtime=0))
    print(name,parts,len(B_),{f:os.path.getsize(f'{OUT}/{name}-{f}') for f in ('yard.room.gz','yard.webp','ground.webp')},'%.0f s'%(time.time()-t0))
if __name__=='__main__':
    a=sys.argv[1:]
    if a[0]=='tiles': import tiles; tiles.make()
    elif a[1]=='look': view(a[0],*(int(x) for x in a[2:4]),*a[4:])
    else: bake(a[0])
