"""layers.py NAME OUTDIR [--samples 40] [--size 1024] [--only piece,piece] : everything one character needs on the site.
bare.png, one picture with each piece on (own colours), the same piece in black and in grey (K, M: every other colour is worked out from
these two, assemble.py), a piece that lies over another one (NAME2), and the eyes in every colour."""
import sys,os,time,importlib,argparse; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
p=argparse.ArgumentParser(); p.add_argument('name'); p.add_argument('out'); p.add_argument('--samples',type=int,default=40); p.add_argument('--size',type=int,default=1024); p.add_argument('--only',default=''); p.add_argument('--density',type=float,default=1.); a=p.parse_args()
import bpy,numpy as np,kit,animal
from PIL import Image
M=importlib.import_module(a.name); os.makedirs(a.out,exist_ok=True); f=lambda n:f'{os.path.abspath(a.out)}/{n}.png'; S=a.size/1024
OWN=dict(finn='neckerchief',wommy='leaf',lumi='flower',sunny='bandana',koda='hat',paddy='goggles',kiki='bowtie',roo='headband',wally='wattle',maggie='beret')[a.name]
PAIR=dict(lumi=('sunhat',OWN),sunny=('raincoat','binoculars'),paddy=('boater','lily')).get(a.name)
EY=dict(wommy=(296,480,730,620))
def load(n): i=np.asarray(Image.open(f(n)).convert('RGBA')).astype(float)/255; return i[...,:3]*i[...,3:],i[...,3]
def bbox(n,base,m=10):
    A,aa=load(n); B,ba=load(base); d=np.maximum(np.abs(A-B).max(2),np.abs(aa-ba))>.03; y,x=np.where(d); h=np.histogram(x,1024//8,(0,a.size))[0]; return [int(max(0,(x.min()-m*S))/S),int(max(0,(y.min()-m*S))/S),int(min(a.size,x.max()+m*S)/S),int(min(a.size,y.max()+m*S)/S)]
def tones(w,n,base):
    box=bbox(n,base)
    for t,c in (('K','000000'),('M','BCBCBC')):
        recolour(w,c); kit.render(f(n+'_'+t),a.size,a.samples,crop=box)
if a.name=='wommy':
    M.PIECE={}
    def rec(fn,w):
        def g(*k):
            had=set(bpy.data.objects); r=fn(*k); new=[o for o in bpy.data.objects if o not in had]; old=M.PIECE.get(w,[]); M.PIECE[w]=new
            for o in old:
                try: bpy.data.objects.remove(o,do_unlink=True)
                except ReferenceError: pass
            return r
        return g
    M.leaf,M.gumcap,M.lamp=rec(M.leaf,'leaf'),rec(M.gumcap,'cap'),rec(M.lamp,'lamp')
def recolour(w,c): (M.WEAR[w](M,c) if a.name=='wommy' else animal.worn(M,w,c))
t0=time.time(); want=set(a.only.split(',')) if a.only else None; done=lambda n:all(os.path.exists(f(x)) for x in (['bare'] if n=='bare' else ['eye_'+k for k in kit.EYES] if n=='eyes' else [n+t for t in ('','_K','_M')])); do=lambda n:(want is None or n in want) and not (n!='pair' and done(n)) # goes on where it stopped
kw=dict(density=a.density)
if do('bare'): M.build(wear=(),**kw); kit.render(f('bare'),a.size,a.samples)
if do('eyes'):
    if not do('bare'): M.build(wear=(),**kw)
    if a.name in EY: box=EY[a.name]
    else:
        E=[o for o in bpy.data.objects if o.name.startswith('eye')]; V=np.concatenate([np.array([o.matrix_world @ v.co for v in o.data.vertices]) for o in E]); box=[int(512+100*V[:,0].min())-14,int(512-100*V[:,2].max())-14,int(512+100*V[:,0].max())+14,int(512-100*V[:,2].min())+14]
    print('eyes',box); m=bpy.data.materials['eye'].node_tree.nodes
    for k,(x,y) in kit.EYES.items():
        m['iris'].outputs[0].default_value=(*kit.lin(x),1); m['iris2'].outputs[0].default_value=(*kit.lin(y),1); kit.render(f('eye_'+k),a.size,a.samples,crop=box)
for w in list(M.WEAR):
    n='own' if w==OWN else w
    if not do(n): continue
    M.build(wear=(w,),**kw); kit.render(f(n),a.size,a.samples); tones(w,n,'bare')
if PAIR and do('pair') and not done(('own' if PAIR[1]==OWN else PAIR[1])+'2'):
    u,w=PAIR; n=('own' if w==OWN else w)+'2'; M.build(wear=PAIR,**kw); kit.render(f(n),a.size,a.samples); tones(w,n,u)
print('DONE %s %.0f s'%(a.name,time.time()-t0))
