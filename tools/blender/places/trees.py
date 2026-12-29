"""trees.py [SITE]: writes where every tree of the village stands, and how big it is, into the head of places3d/square.w3d and square-light.w3d (walk.trees), read off square.py's own plan.
Needs no Blender (no_blender.py), takes three seconds. After every new bake, before tests/unseen.mjs write. The game stops one at the trunks alone, and draws those the plain firs have none of (square3d.js).
trees: [kind (0 a tree, 1 a fir; 2 more: only where there is strength for it), x, y, z in centimetres, size in hundredths], ... one after the other"""
import sys,os,json,struct,gzip,math; H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H,os.path.dirname(H)]
import no_blender,numpy as np,world,village,land
few=(np.array([[0,0,0],[.1,0,0],[0,.1,0],[0,0,.1]]),np.array([[0,1,2],[0,2,3],[0,3,1],[1,3,2]])) # what only Blender can shape comes out as next to nothing
for m in (world,village,land):
    for n in ('blob','frombpy'):
        if hasattr(m,n): setattr(m,n,lambda *a,**k:few)
    if hasattr(m,'tri'): m.tri=lambda *a,**k:[]
L=[]; put=world.Piece.put; tree,pine=village.tree,village.pine
def tree_(seed,k=1.,lod=0,c=0): p=tree(seed,k,lod,c); p.tree=(0,k); return p
def pine_(seed,k=1.,lod=1): p=pine(seed,k,lod); p.tree=(1,k); return p
def own_(f): # the woods outside the square: a fine and a plain one at the same spot, both with a trunk of their own, so the game grows none (kind 0) and lists them once
    def g(seed,k=1.,*a): p=f(seed,k,*a); p.tree=(0,k,1); return p
    return g
def put_(s,p,m=None,tint=None,**o):
    if hasattr(p,'tree') and m is not None and not ('lo' in o and len(p.tree)>2): L.append((p.tree[0]+(2 if 'opt' in o and len(p.tree)<3 else 0),*[round(float(v)*100) for v in np.array(m)[:3,3]],round(p.tree[1]*100)))
    return put(s,p,m,tint,**o)
world.Piece.put=put_; village.tree=tree_; village.pine=pine_
import square; square.fir_,square.oak_=own_(square.fir_),own_(square.oak_); square.layout(); site=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'../../..')
for f,light in (('square',0),('square-light',1)):
    p=os.path.join(site,'places3d',f+'.w3d'); b=open(p,'rb').read(); n=struct.unpack('<I',b[4:8])[0]; h=json.loads(b[8:8+n]); h['walk']['trees']=[v for t in L if not (light and t[0]>1) for v in t]
    q=json.dumps(h,separators=(',',':')).encode(); q+=b' '*(-len(q)%4); b=b[:4]+struct.pack('<I',len(q))+q+b[8+n:]; open(p,'wb').write(b); open(p+'.gz','wb').write(gzip.compress(b,9,mtime=0)); print(f,len(h['walk']['trees'])//5,'trees')
