"""relight.py : the soft light and shade of the original pictures, laid over the drawn ones. Only what is broad and soft (over about ten
pixels) is taken: how dark it gets under the chin, in the ears, beside the nose, and how the colour shifts there. Edges, fur, eyes and lines stay the drawing's own."""
import numpy as np,os; from PIL import Image; from scipy import ndimage as ni
BG=np.array([239,240,244])/255; ORIG=os.environ.get('ORIG','originals/')
# where the original bare picture still holds bits of what lay over it
STAINS=dict(koala=('own','beanie','crown'),dolphin=('own','necklace','ring'),cockatoo=('own','binoculars'),platypus=('lily','lily2'),kookaburra=('own','bell','flyscarf'))
def load(p): return np.asarray(Image.open(p).convert('RGBA')).astype(float)/255
def flat(i): return i[...,:3]*i[...,3:]+BG*(1-i[...,3:])
def inside(I): d=np.abs(I-BG).max(2)>.05; d=ni.binary_fill_holes(ni.binary_opening(d,iterations=2)); return ni.binary_erosion(d,iterations=3)
G=ni.gaussian_filter
def ratio(O,D,skip,sig=9.,lo=.5,hi=1.8,far=45.):
    """what to multiply the drawing D by so that its soft light is the original's O; skip (0..1) = left out: eyes, stains"""
    ok=(inside(O)&inside(D)).astype(float)*(1-skip); d=np.abs(G(O,(3,3,0))-G(D,(3,3,0))).max(2); w=ok*np.exp(-(d/.34)**2)+1e-4*ok   # an edge that isn't in the same place counts little
    def R(s): n=G(w,s)+1e-6; return np.stack([(G(O[...,k]*w,s)+.02*n)/(G(D[...,k]*w,s)+.02*n) for k in range(3)],2),n
    a,n=R(sig); b,m=R(far); f=np.clip(n/.16,0,1)[...,None]; q=np.clip(m/.02,0,1)[...,None]; b=1+(b-1)*q*.7; return np.clip(a*f+b*(1-f),lo,hi)
def lit(raw,R,skip,detail=0.):
    """raw = the drawing with its see-through edge; only its colours change"""
    s=skip[...,None]; a=raw[...,3:]; e=np.clip(ni.distance_transform_edt(a[...,0]>.5)/14,0,1)[...,None]; R=np.where(R>1,1+(R-1)*(.25+.75*e),R); X=raw[...,:3]*(R*(1-s)+s)
    if detail: F=X*a; n=G(a[...,0],2.2)[...,None]+1e-4; h=X-G(F,(2.2,2.2,0))/n; X=X+detail*h*(1-s)*(a>.98)
    return np.concatenate([np.clip(X,0,1),a],2)
def eyes(blue,own):
    e=ni.binary_opening(np.abs(flat(blue)-flat(own)).max(2)>.03,iterations=1); e=ni.binary_dilation(ni.binary_fill_holes(ni.binary_closing(e,iterations=6)),iterations=9).astype(float); return np.clip(G(e,2.5),0,1)
def stains(ID):
    m=np.zeros((768,768)); 
    for p in STAINS.get(ID,()):
        f=ORIG+f'{ID}-{p}.webp'
        if os.path.exists(f): m=np.maximum(m,(load(f)[...,3]>.02).astype(float))
    return G(ni.binary_dilation(m>0,iterations=5).astype(float),2) if m.any() else m
def neck(row): y=np.arange(768)[:,None]/.75; return np.repeat(np.clip((y-(row[0]-25))/25,0,1)*np.clip(((row[1]+95)-y)/40,0,1),768,1)
def bare(ID,B,sk,row,detail):
    """the light map of the bare face: once broad, once finer round the neck, where a thin hard line should be a soft shadow"""
    O=flat(load(ORIG+ID+'.webp')); st=np.clip(stains(ID),0,1); s=np.maximum(sk,st); R=ratio(O,flat(B),s); X=lit(B,R,sk); q=ratio(O,flat(X),s,3.5,.72,1.5); n=neck(row)[...,None]; return R*(1+(q-1)*n)
