"""portraits_over.py : the four layers that are cut another way where they lie over another piece (OVER in shells.js, files with a 2). They were drawn over that
piece in its usual colour, so its colour stuck to them and showed as a patch once the piece underneath had another one. Here only the piece itself stays in
full; round it nothing but shadow. Works on the files in avatars/wear/big/; OUT= another folder to look first."""
import os
import numpy as np; from PIL import Image; from scipy import ndimage as ni; from glob import glob
HERE=os.path.realpath(__file__).split('/tools/')[0]; R=HERE+'/avatars/wear/'; OUT=os.environ.get('OUT',R); G=ni.gaussian_filter
src=open(HERE+'/tools/blender/wear/portraits_site.py').read(); s=src.index('def thin'); e=src.index('site=lambda'); exec(src[s:e])
op=lambda f:np.asarray(Image.open(R+f+'.webp').convert('RGBA')).astype(float)/255
lay=lambda B,q:B*(1-q[...,3:])+q[...,:3]*q[...,3:]
def back(q): a=np.clip(q[...,3:],0,1); return np.concatenate([np.clip(np.where(a>1/255,q[...,:3]/np.maximum(a,1e-4),0),0,1),a],2)
for ID,p,b in (('platypus','lily','boater'),('turtle','own','sunhat'),('cockatoo','binoculars','raincoat'),('cockatoo','raincoat','binoculars')):
    B0=op(f'big/{ID}')[...,:3]; B=lay(B0,op(f"big/{ID}-{b}"+("2" if p=="binoculars" else "")))
    cols=[os.path.basename(f)[len(f'{ID}-{p}2'):-5] for f in glob(R+f'big/{ID}-{p}2*.webp')]
    covs=[]
    for c in cols:
        q=op(f'big/{ID}-{p}2{c}'); W=lay(B,q); k=np.clip((W*B).sum(2)/np.maximum((B*B).sum(2),1e-3),0,1.02); r=G(np.abs(W-k[...,None]*B).max(2),.8); covs.append(np.where(q[...,3]>.05,r,0))
    r=np.max(covs,0)
    if p=='binoculars':      # a red coat under it: what isn't red is the piece
        q=op(f'big/{ID}-{p}2'); W=lay(B,q); red=(W[...,0]-W[...,1:].max(2))/np.maximum(W[...,0],.05); r=np.where((q[...,3]>.3)&(red<.42)&(np.arange(768)[:,None]>622),1.,0)
    hard=ni.binary_opening(r>.055,iterations=1); hard=ni.binary_fill_holes(ni.binary_closing(hard,iterations=4)) if p!='binoculars' else ni.binary_erosion(r>.5,iterations=1)|(ni.binary_fill_holes(r>.5)&~ni.binary_opening(ni.binary_fill_holes(r>.5)&~(r>.5),iterations=6)&~(r>.5)); lb,n=ni.label(hard); sz=ni.sum(hard,lb,range(1,n+1)); hard=np.isin(lb,1+np.where(sz>400)[0]); cov=np.clip(G(hard.astype(float),1.),0,1)
    os.makedirs(OUT+'big',exist_ok=True)
    for c in cols:
        q=op(f'big/{ID}-{p}2{c}'); L=thin(lay(B,q),B,np.minimum(cov,q[...,3]))
        if p=='binoculars':
            W=lay(B,q); a=np.minimum(cov,q[...,3])[...,None]; k=np.clip((G(W.sum(2),1.5)+.02)/(G(B.sum(2),1.5)+.02),0,1); n=ni.distance_transform_edt(~hard); k=np.where(W.sum(2)>0,1-(1-k)*np.clip(1-(n-6)/18,0,1),1); k=1-np.clip(1-k-.04,0,.45); sh=G(k,1.2)[...,None]
            L=np.concatenate([W*a,a+(1-a)*(1-sh)],2)
        im=Image.fromarray((back(L)*255+.5).astype(np.uint8),'RGBA'); im.save(f'{OUT}big/{ID}-{p}2{c}.webp','WEBP',quality=88,method=6,use_sharp_yuv=True)
        s=np.stack([np.asarray(Image.fromarray(L[...,i].astype(np.float32),'F').resize((256,256),Image.LANCZOS)) for i in range(4)],2)
        Image.fromarray((back(s)*255+.5).astype(np.uint8),'RGBA').save(f'{OUT}{ID}-{p}2{c}.webp','WEBP',quality=92,method=6,use_sharp_yuv=True)
    print(ID,p,cols)
