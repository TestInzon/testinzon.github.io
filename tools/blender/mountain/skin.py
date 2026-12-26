"""skin.py: one small picture that repeats and gives the land its skin close by: red grass, green layered rock, blue rough rock (how light, never a colour).
Rock: Poly Haven cliff_side and rock_face_03, CC0."""
from grow import *
from PIL import Image
S=stage(32,.7,4.2); S.render.resolution_x=S.render.resolution_y=512; r=np.random.default_rng(4); n=5200; W=5.
p=np.c_[r.random((n,2))*W,np.zeros(n)]; k=r.integers(0,420,n); c=np.c_[r.random((420,2))*W,np.zeros(420)]; m=r.random(n)<.62; p[m]=c[k[m]]+np.c_[r.normal(size=(m.sum(),2))*.10,np.zeros(m.sum())]
d=np.c_[r.normal(size=(n,2))*.75,np.full(n,.75)]; d[m,:2]=(p[m]-c[k[m]])[:,:2]*5; d/=np.linalg.norm(d,axis=1,keepdims=True); g=.30+.45*r.random((n,1)); col=np.repeat(g,3,1); P=[];D=[];K=[]
for a in (-W,0,W):
    for b in (-W,0,W): q=p+np.array([a,b,0]); ok=(q[:,0]>-1)&(q[:,0]<W+1)&(q[:,1]>-1)&(q[:,1]<W+1); P.append(q[ok]);D.append(d[ok]);K.append(col[ok])
P=np.concatenate(P);D=np.concatenate(D);K=np.concatenate(K); me=leafmesh(P,np.tile([0,0,1.],(len(P),1)),.42,.13,K,'g',3,along=D); me.materials.append(mat('gr',.2)); S.collection.objects.link(bpy.data.objects.new('g',me))
import bmesh; bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=1,y_segments=1,size=20); f=bpy.data.meshes.new('f'); bm.to_mesh(f); bm.free(); f.color_attributes.new('col','FLOAT_COLOR','POINT').data.foreach_set('color',np.tile([.25,.25,.25,1.],4).astype(np.float32)); f.materials.append(mat('fl')); S.collection.objects.link(bpy.data.objects.new('f',f))
import os; POLY=os.environ.get('POLY','poly') # the folder with Poly Haven's free files (CC0), see README.md
c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=W; co=bpy.data.objects.new('c',c); S.collection.objects.link(co); S.camera=co; co.location=(W/2,W/2,8); S.render.filepath='out/grass.png'; bpy.ops.render.render(write_still=True)
from scipy.ndimage import gaussian_filter
def even(a,s): a=a.astype(float); a=a/np.maximum(gaussian_filter(a,s,mode='wrap'),1); return np.clip((a-1)*1.15+1,0,2)/2*255 # the same brightness all over
G=even(np.array(Image.open('out/grass.png').convert('L')),60); R=even(np.array(Image.open(POLY+'/tex/cliff_side_Diffuse_1k.jpg').convert('L').resize((512,512),Image.LANCZOS)),90); F=even(np.array(Image.open(POLY+'/tex/rock_face_03_Diffuse_1k.jpg').convert('L').resize((512,512),Image.LANCZOS)),60)
im=Image.fromarray(np.stack([G,R,F],-1).clip(0,255).astype(np.uint8)); im.save('game/skin.webp',quality=70,method=6); im.save('out/skin.png'); W_=Image.new('L',(1536,512)); [W_.paste(im.getchannel(i),(i*512,0)) for i in range(3)]; W_.save('out/skin-look.png')
