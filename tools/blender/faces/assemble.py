"""assemble.py NAME LAYDIR OUTROOT : turns the pictures of layers.py into the site's files, same names as before: avatars/ID.png, big/, looks/, wear/, wear/big/.
A layer = what a piece changes (itself, its shadow, the fur it presses flat). Any colour = K + (M - K) * colour / grey, in real light."""
import sys,os; import numpy as np; from PIL import Image; from scipy import ndimage as ni
n,lay,out=sys.argv[1:4]; ID=dict(finn='dolphin',wommy='wombat',lumi='turtle',sunny='cockatoo',koda='koala',paddy='platypus',kiki='kookaburra',maggie='magpie',roo='kangaroo',wally='wallaby')[n]
OWN=dict(finn='neckerchief',wommy='leaf',lumi='flower',sunny='bandana',koda='hat',paddy='goggles',kiki='bowtie',roo='headband',wally='wattle',maggie='beret')
COLS=dict(dolphin='coral navy mint lav',wombat='sun coral sky rose',turtle='sun sky lav cream',cockatoo='coral sun mint navy',koala='sun sky coral navy',platypus='sun coral lav navy',kookaburra='sky sun lav navy',kangaroo='sky mint rose navy',wallaby='rose sky coral cream',magpie='sky sun mint navy')[ID].split()
DYES=dict(sky='4aa8ec',mint='4fcfa0',sun='f7c531',coral='f4695c',rose='f291b8',lav='9d84d8',navy='33508f',cream='f6ead6'); BG=np.array([239,240,244])/255
dec=lambda v:np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4); enc=lambda v:np.where(v<=.0031308,v*12.92,1.055*np.clip(v,0,None)**(1/2.4)-.055)
raw=lambda f:np.asarray(Image.open(f'{lay}/{f}.png').convert('RGBA')).astype(float)/255
def flat(i): return i[...,:3]*i[...,3:]+BG*(1-i[...,3:])
def dyed(f,c):
    D,K,M=raw(f),raw(f+'_K'),raw(f+'_M'); on=(K[...,3]>0)|(M[...,3]>0); a=D[...,3:]; l=dec(np.array([int(c[i:i+2],16) for i in (0,2,4)])/255); g=dec(0xBC/255); k,m=dec(K[...,:3]),dec(M[...,:3]); q=enc(np.clip(k+(m-k)*l/g,0,1)); return flat(np.where(on[...,None],np.concatenate([q,a],2),D))
def alpha(W,B,lo=.012,hi=.045):
    d=np.abs(W-B).max(2); d=ni.gaussian_filter(d,.8); d=ni.maximum_filter(d,3); a=np.clip((d-lo)/(hi-lo),0,1); lb,k=ni.label(a>.5)
    if k: s=ni.sum(np.ones_like(a),lb,range(1,k+1)); small=np.isin(lb,[i+1 for i,v in enumerate(s) if v<60]); a=np.where(small,0,a)
    keep=ni.maximum_filter((a>.5).astype(float),9); return ni.gaussian_filter(a*keep,.7)
def layer(W,B,a): L=np.clip(W-(1-a[...,None])*B,0,a[...,None]); return np.concatenate([L,a[...,None]],2)
def size(i,s): return np.stack([np.asarray(Image.fromarray(i[...,k].astype(np.float32),'F').resize((s,s),Image.LANCZOS)) for k in range(i.shape[2])],2)
def rgb(i,s): return Image.fromarray((np.clip(size(i,s),0,1)*255+.5).astype(np.uint8),'RGB')
def rgba(L,s):
    q=size(L,s); a=np.clip(q[...,3:],0,1); c=np.where(a>1/255,q[...,:3]/np.maximum(a,1e-4),0); return Image.fromarray((np.clip(np.concatenate([c,a],2),0,1)*255+.5).astype(np.uint8),'RGBA')
def save(im,f,q=90): p=f'{out}/avatars/{f}'; os.makedirs(os.path.dirname(p),exist_ok=True); im.save(p,'WEBP',quality=q,method=6,use_sharp_yuv=True) if f.endswith('webp') else im.save(p,optimize=True)
B=flat(raw('bare')); own=flat(raw('own')); ao=alpha(own,B); worst=[]
def err(W,L,b,name): e=np.abs(b*(1-L[...,3:])+L[...,:3]-W).max(2); worst.append((round(float(ni.uniform_filter(e,8).max()*255),1),name))
rgb(own,256).save(f'{out}/avatars/{ID}.png',optimize=True); save(rgb(own,768),f'big/{ID}.webp'); save(rgb(B,256),f'wear/{ID}.webp',92); save(rgb(B,768),f'wear/big/{ID}.webp')
eyes={}
base=raw('eye_own'); 
for k,site in (('brown','brown'),('light_brown','light'),('hazel','hazel'),('green','green'),('blue','blue'),('grey','grey')):
    e=raw('eye_'+k); on=(e[...,3]>0)&(base[...,3]>0); W=np.where(on[...,None],flat(e),B); b=np.where(on[...,None],flat(base),B); a=alpha(W,b,.02,.06); L=layer(W,b,a); eyes[site]=L; save(rgba(L,768),f'big/{ID}-e-{site}.webp',88); save(rgba(L,256),f'wear/{ID}-eye-{site}.webp',92)
over=lambda b,L:b*(1-L[...,3:])+L[...,:3]
from glob import glob
P=sorted(os.path.basename(f)[:-4] for f in glob(lay+'/*.png') if not os.path.basename(f).startswith(('bare','eye_')) and not f.endswith(('_K.png','_M.png')))
UNDER=dict(flower2='sunhat',own2=dict(lumi='sunhat').get(n),binoculars2='raincoat',lily2='boater')
for p in P:
    two=p.endswith('2'); b=flat(raw(UNDER[p])) if two else B; W=flat(raw(p)); a=alpha(W,b); big,sm=f'wear/big/{ID}-{p}',f'wear/{ID}-{p}'
    for c in ['']+COLS:
        w=dyed(p,DYES[c]) if c else W; L=layer(w,b,a); err(w,L,b,p+c); s='-'+c if c else ''; save(rgba(L,768),big+s+'.webp',88); save(rgba(L,256),sm+s+'.webp',92)
        if n=='sunny' and p=='raincoat': save(rgba(L,768),f'wear/big/{ID}-raincoat2{s}.webp',88); save(rgba(L,256),f'wear/{ID}-raincoat2{s}.webp',92)
        if p=='own':
            full=w if c else own
            if c: l=layer(w,own,alpha(w,own)); save(rgba(l,768),f'big/{ID}-{c}.webp',88); full=over(own,l); save(rgb(full,256),f'looks/{ID}-{c}.webp',92)
            for e,L2 in eyes.items(): save(rgb(over(full,L2),256),f'looks/{ID}-{c+"-" if c else ""}{e}.webp',92)
print(ID,'recomposed, worst spot',max(worst))
