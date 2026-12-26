"""sky.py: the half of the sky that lies away from the sun, from the horizon up to 72 degrees, as a picture. Poly Haven, kloofendal_48d_partly_cloudy_puresky, CC0."""
import bpy,numpy as np,sys
import os; POLY=os.environ.get('POLY','poly') # the folder with Poly Haven's free files (CC0), see README.md
from PIL import Image
im=bpy.data.images.load(POLY+'/hdri/kloofendal_48d_partly_cloudy_puresky_4k.hdr'); w,h=im.size; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(h,w,4)[::-1,:,:3]
c=float(sys.argv[1]) if len(sys.argv)>1 else .12; x0=int((c-.25)*w)%w; a=np.roll(a,-x0,1)[:h//2,:w//2]; a=a[int(h/2*(1-72/90)):] # rows: 72 degrees .. horizon
H,W=a.shape[:2]; lum=a.mean(-1,keepdims=True); base=np.percentile(lum,30); y=a/base
# cloudiness: how grey a point is; the blue is painted fresh and warm, the clouds keep their own light
sat=(a[...,2:3]-a[...,0:1])/(a[...,2:3]+1e-6); cl=np.clip((.46-sat)/.40,0,1); cl=cl*cl*(3-2*cl); e=np.linspace(1,0,H)[:,None,None]
hexc=lambda s:np.array([int(s[i:i+2],16) for i in (1,3,5)])/255.; ramp=lambda t,S:np.stack([np.interp(t[...,0],[p for p,_ in S],[hexc(c)[k] for _,c in S]) for k in range(3)],-1)
blue=ramp(np.broadcast_to(e,(H,W,1)),[(0,'#d3e6f5'),(.06,'#bcdcf5'),(.18,'#8fc6f1'),(.42,'#58a5e6'),(1,'#2f7fd0')])
l=lum/np.percentile(lum[cl[...,0]>.6],80); l=np.clip(l,0,1.25)[...,0:1]; cloud=ramp(l,[(0,'#9db6d2'),(.35,'#c3d3e4'),(.7,'#eef2f6'),(1,'#ffffff'),(1.25,'#fffdf6')])
o=blue*(1-cl)+cloud*cl; hz=np.exp(-e*13)*.92; o=o*(1-hz)+hexc('#d3e6f5')*hz
Image.fromarray((np.clip(o,0,1)*255).astype(np.uint8)).resize((2048,int(2048*72/180)),Image.LANCZOS).save('out/sky.png'); Image.open('out/sky.png').save('game/sky.webp',quality=72,method=6)
