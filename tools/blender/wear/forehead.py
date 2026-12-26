"""forehead.py : Paddy's skin was baked with the goggles on, so their shadow stayed on the forehead of a Paddy who wears something else.
This lifts only that shadow: the picture keeps its fur, its soft light and dark is levelled to that of the head just around it."""
import bpy,sys
from body import *
from PIL import Image
for end in ('','-lite'):
    f=f'{ROOT}/characters3d/paddy{end}.webp'; im=np.asarray(Image.open(f).convert('RGB')).astype(float)/255; h,w=im.shape[:2]; g=glb(f'{ROOT}/characters3d/paddy{end}.glb'); b=open(f'{ROOT}/characters3d/paddy{end}.glb','rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n])
    a=j['accessors'][2]; v=j['bufferViews'][a['bufferView']]; o=28+n+v.get('byteOffset',0)+a.get('byteOffset',0); s=v.get('byteStride',4); uv=np.lib.stride_tricks.as_strided(np.frombuffer(b,np.uint8,offset=o,count=s*(a['count']-1)+4),(a['count'],4),(s,1)).copy().view(np.uint16).reshape(-1,2)/65535.
    P=g['P']; F=g['F']; nm=np.array(g['bones']); hd=(g['W']*np.array([x=='head' for x in nm])[g['J']]).sum(1)>.6; c=P[F].mean(1); T=F[hd[F].all(1)&(c[:,1]>1.5)&(c[:,2]>-.1)&(np.abs(c[:,0])<.42)]
    pos=np.full((h,w,3),np.nan)
    for t in T:
        q=uv[t]*[w,h]; lo=np.floor(q.min(0)-1).astype(int).clip(0); hi=np.ceil(q.max(0)+1).astype(int); x,y=np.meshgrid(np.arange(lo[0],min(hi[0],w-1)+1),np.arange(lo[1],min(hi[1],h-1)+1)); d=(q[1,0]-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(q[1,1]-q[0,1])
        if abs(d)<1e-9: continue
        px,py=x+.5-q[0,0],y+.5-q[0,1]; u=(px*(q[2,1]-q[0,1])-py*(q[2,0]-q[0,0]))/d; r=(py*(q[1,0]-q[0,0])-px*(q[1,1]-q[0,1]))/d; k=(u>-.12)&(r>-.12)&(u+r<1.12); pos[y[k],x[k]]=(P[t[0]]+u[...,None]*(P[t[1]]-P[t[0]])+r[...,None]*(P[t[2]]-P[t[0]]))[k]
    ok=~np.isnan(pos[...,0]); lum=im@[.3,.55,.15]; X=pos[ok]; L=lum[ok]
    # soft light over the forehead, as a small map over (x, y)
    gx=((X[:,0]+.45)/.9*60).astype(int).clip(0,59); gy=((X[:,1]-1.45)/.6*40).astype(int).clip(0,39); S=np.zeros((40,60)); C=S.copy(); np.add.at(S,(gy,gx),L); np.add.at(C,(gy,gx),1); G=ni.gaussian_filter(S,1.2)/np.maximum(ni.gaussian_filter(C,1.2),1e-6)
    if not end: np.set_printoptions(precision=2,linewidth=220); print(G[::-1][::3,::4])
    if len(sys.argv)<2: continue
    x=gx/60*.9-.45; y=X[:,1]; ce=(0,float(sys.argv[1])); m=np.exp(-((((X[:,0]-ce[0])/float(sys.argv[2]))**2+((y-ce[1])/float(sys.argv[3]))**2)**2)); here=ni.map_coordinates(G,[(y-1.45)/.6*40-.5,(X[:,0]+.45)/.9*60-.5],order=1,mode='nearest'); rows=np.array([np.median(np.r_[G[i,8:14],G[i,46:52]]) for i in range(40)]); goal=float(sys.argv[4]); k=np.clip(goal/here,1,1.9); k=1+(k-1)*m
    im[ok]=np.clip(im[ok]*k[:,None],0,1); Image.fromarray((im*255).round().astype(np.uint8)).save(f,quality=88 if not end else 84,method=6); print(end,k.max(),os.path.getsize(f))
