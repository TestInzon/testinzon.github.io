"""portraits_site.py NAME LAYDIR [OUTROOT] [piece ...] [--old] : turns the pictures of portraits.py into the site's files, avatars/wear/ID-piece[-colour].webp and
wear/big/, the way tools/blender/faces/assemble.py does it. A layer = the piece itself, in full, and round it only what gets darker or
lighter, as thinly as possible: so the shadow of a necklace falls on a jumper as well as on fur, and any two pieces can be laid on each other.
--old does that last thing for the layers the site already has, where NAME_A.png gives their outline."""
import sys,os; FACES=os.environ.get('FACES','/root/w/faces'); sys.path.insert(0,FACES); os.environ.setdefault('ORIG','/mnt/project-files/13pages/finer-3d/originals/big/')
import numpy as np,re; from PIL import Image; from scipy import ndimage as ni; import relight as RL; from glob import glob
A=[x for x in sys.argv[1:] if not x.startswith('--')]; n,lay=A[:2]; HERE=os.path.realpath(__file__).split('/tools/')[0]; out=A[2] if len(A)>2 else HERE; want=A[3:]
ID=dict(finn='dolphin',wommy='wombat',lumi='turtle',sunny='cockatoo',koda='koala',paddy='platypus',kiki='kookaburra',maggie='magpie',roo='kangaroo',wally='wallaby')[n]
COLS=dict(dolphin='coral navy mint lav',wombat='sun coral sky rose',turtle='sun sky lav cream',cockatoo='coral sun mint navy',koala='sun sky coral navy',platypus='sun coral lav navy',kookaburra='sky sun lav navy',kangaroo='sky mint rose navy',wallaby='rose sky coral cream',magpie='sky sun mint navy')[ID].split()
DYES=dict(sky='4aa8ec',mint='4fcfa0',sun='f7c531',coral='f4695c',rose='f291b8',lav='9d84d8',navy='33508f',cream='f6ead6'); BG=np.array([239,240,244])/255
DETAIL=dict(finn=0,lumi=0,wommy=.4,koda=.6,roo=.8,wally=.8,paddy=.7,maggie=.9,kiki=.7,sunny=.6)[n]; _q=re.search(r'chinrow=\((\d+),(\d+)\)',open(f'{FACES}/{n}.py').read()); ROW=(int(_q[1]),int(_q[2])) if _q else (765,812)
dec=lambda v:np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4); enc=lambda v:np.where(v<=.0031308,v*12.92,1.055*np.clip(v,0,None)**(1/2.4)-.055); G=ni.gaussian_filter
def size(i,s): return np.stack([np.asarray(Image.fromarray(i[...,k].astype(np.float32),'F').resize((s,s),Image.LANCZOS)) for k in range(i.shape[2])],2)
def pre(p): i=np.asarray(Image.open(p).convert('RGBA')).astype(float)/255; return np.concatenate([i[...,:3]*i[...,3:],i[...,3:]],2)
def back(q): a=np.clip(q[...,3:],0,1); return np.concatenate([np.clip(np.where(a>1/255,q[...,:3]/np.maximum(a,1e-4),0),0,1),a],2)
def flat(i): return i[...,:3]*i[...,3:]+BG*(1-i[...,3:])
S=768; bare1=pre(f'{lay}/bare.png'); bare=back(size(bare1,S))
def raw(f):
    """a picture of only a part: the rest is the bare one"""
    q=pre(f'{lay}/{f}.png'); y,x=np.where(q[...,3]>0); o=bare1.copy(); b=(slice(y.min(),y.max()+1),slice(x.min(),x.max()+1))
    if n=='sunny' and ((bare1[b][...,3]>.9)&(q[b][...,3]<.1)).sum()>1500: b=(slice(0,max(420,y.max()+1)),slice(0,1024))      # the crest lies flat under a hat: where it stood up, nothing is left of it, out of the piece's own frame too
    o[b]=q[b]; return back(size(o,S))
def outline(p): f=f'{lay}/{p}_A.png'; return np.clip(size(pre(f),S)[...,3],0,1)
def rgba(L,s):
    q=size(L,s) if L.shape[0]!=s else L; return Image.fromarray((back(q)*255+.5).astype(np.uint8),'RGBA')
def save(im,f,q): p=f'{out}/avatars/{f}'; os.makedirs(os.path.dirname(p),exist_ok=True); im.save(p,'WEBP',quality=q,method=6,use_sharp_yuv=True)
def both(L,p,c): s='-'+c if c else ''; save(rgba(L,768),f'wear/big/{ID}-{p}{s}.webp',88); save(rgba(L,256),f'wear/{ID}-{p}{s}.webp',92)
def thin(W,B,cov,lo=.010,hi=.035):
    """W = what is to be seen, B = the bare face: the piece in full where cov says so, else the thinnest darkening or lightening that gives W"""
    c3=np.clip(ni.maximum_filter(G(cov,.6),3),0,1)[...,None]; w=1-(cov>.05)[...,None].astype(float); g=lambda I:np.stack([G(I[...,i]*w[...,0],2.6) for i in range(3)],2)
    r=np.clip((g(W)+1e-4)/(g(B)+1e-4),0,1); W=W*c3+B*r*(1-c3)      # beyond the piece only its shadow counts: single hairs that lie another way there would show as a fringe on clothes
    D=W-B; m=np.where(D<0,-D/np.maximum(B,.02),D/np.maximum(1-B,.02)).max(2); d=G(np.abs(D).max(2),.8); k=np.clip((d-lo)/(hi-lo),0,1); s=ni.gaussian_filter(np.abs(np.stack([G(D[...,i],3.) for i in range(3)],2)).max(2),1.)
    k*=np.clip((s-.010)/.02,0,1); lb,c=ni.label(ni.binary_dilation((k>.3)|(cov>.02),iterations=2)); hit=np.unique(lb[cov>.2]); k*=G(np.isin(lb,hit[hit>0]).astype(float),1.2)      # what has nothing to do with the piece is only fur that fell differently
    a=np.clip(np.maximum(cov,np.clip(m,0,1)*k),0,1); L=np.clip(W-(1-a[...,None])*B,0,a[...,None]); return np.concatenate([L,a[...,None]],2)
site=lambda f:np.asarray(Image.open(f'{HERE}/avatars/{f}.webp').convert('RGBA')).astype(float)/255
def main():
    e=site(f'big/{ID}-e-blue')[...,3]>.25; e=ni.binary_opening(e,iterations=1); e=ni.binary_dilation(ni.binary_fill_holes(ni.binary_closing(e,iterations=5)),iterations=7).astype(float); SK=np.clip(G(e,2.),0,1); RB=RL.bare(ID,bare,SK,ROW,0)
    lum=(RB @ np.array([.3,.59,.11]))[...,None]; RP=lum*(RB/lum)**.15      # on a piece the light keeps its brightness, not the colour of the fur beside it
    if n=='maggie': q=np.stack([G(RP[...,i],22.) for i in range(3)],2).mean(2,keepdims=True)*np.ones(3); RP=1+(np.clip(q/np.median(q[bare[...,3]>.9]),.8,1.12)-1)*.6      # on black feathers the light can't be read finely: only its broad course counts
    def shine(W,cov=None): I=flat(RL.lit(W,RB if cov is None else RB*(1-cov[...,None])+RP*cov[...,None],SK,DETAIL)); return RL.calm(I,SK) if n in('maggie','kiki','sunny') else I
    B=shine(bare); T=site(f'wear/big/{ID}')[...,:3]; print(ID,'bare against the site\'s: mean %.1f, worst %.1f'%(np.abs(B-T).mean()*255,ni.uniform_filter(np.abs(B-T).max(2),8).max()*255))
    P=sorted({os.path.basename(f)[:-6] for f in glob(lay+'/*_[MA].png') if os.path.exists(f[:-6]+'.png')}); g=dec(0xBC/255)
    for p in P:
        if want and p not in want: continue
        dyed=os.path.exists(f'{lay}/{p}_M.png'); D=raw(p); k,m=(dec(raw(p+t)[...,:3]) for t in ('_K','_M')) if dyed else (0,0); cov=cov0=outline(p); gone=ni.binary_opening((bare[...,3]>.6)&(D[...,3]<.4),iterations=2); cov=np.maximum(cov,np.clip(G((ni.binary_dilation(gone,iterations=9)&(D[...,3]<.6)).astype(float),1.),0,1)) if gone.sum()>300 else cov      # a crest that a hat lies on: background stands there now, whatever stood out before
        near=np.clip(G((ni.maximum_filter(cov,31)>.1).astype(float),6),0,1)[...,None]      # the light that a coloured thing throws on the fur beside it stays beside it
        for c in ['']+(COLS if dyed else []):      # the pieces of the world have one colour
            X=D
            if c: l=dec(np.array([int(DYES[c][i:i+2],16) for i in (0,2,4)])/255); X=np.concatenate([enc(np.clip(k+(m-k)*l/g,0,1))*near+D[...,:3]*(1-near),D[...,3:]],2)
            W=shine(X,cov0); both(thin(W,B,cov),p,c)
        print(ID,p,'%.0f dots'%(cov>.5).sum(),flush=True)
def old():
    """the layers that are there already, in the same thin way"""
    B=site(f'wear/big/{ID}')[...,:3]
    for f in sorted(glob(lay+'/*_A.png')):
        p=os.path.basename(f)[:-6]
        if (want and p not in want) or not os.path.exists(f'{HERE}/avatars/wear/big/{ID}-{p}.webp'): continue
        cov=outline(p)
        for c in ['']+COLS: q=site(f'wear/big/{ID}-{p}'+('-'+c if c else '')); both(thin(B*(1-q[...,3:])+q[...,:3]*q[...,3:],B,np.minimum(cov,q[...,3])),p,c)
        print(ID,p,'thinned',flush=True)
old() if '--old' in sys.argv else main()
