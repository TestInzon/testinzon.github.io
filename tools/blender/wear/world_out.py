"""world_out.py OUTDIR [piece ...] : the pieces of the world (pieces_world.py, pieces_glory.py) as files for the game, for all ten characters and
both sizes. What stands on the head and has the same shape for everybody is written once, 'world-pumpkin', with a seat for each character in its
header (fit: three rows of a matrix) and the shape of the head under it (lay, in thousandths: see settle in pieces_world.py); what follows a body is written for each. Prints which is which: WORLD in characters3d-wear.js holds it."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.realpath(__file__)))
from wk import *
import pieces, pieces_world as W, pieces_glory; from out import write; from body import *; import json
def same(A,B): return len(A)==len(B) and all(len(a['V'])==len(b['V']) and cKDTree(a['V']).query(b['V'])[0].max()<.03 for a,b in zip(A,B))      # a cord may be turned round itself
_b={}
def body(i,kind): return _b.setdefault((i,kind),None) or _b.update({(i,kind):Body(NAMES[i],kind)}) or _b[(i,kind)]
def one(name,out):
    build=lambda:{kind:{i:pieces.build(f'{i}-{name}',body(i,kind),q) for i in NAMES} for q,kind in ((1,'full'),(0,'lite'))}
    W.FLAT[0]=True; KK=build(); W.FLAT[0]=False
    def fits(K): back={i:[dict(V=ap(np.linalg.inv(k.seat),p['V'])) for p in k.parts] for i,k in K.items()}; return all(same(back['koala'],b) for b in back.values())
    shared=all(hasattr(k,'seat') and k.bone=='head' for K in KK.values() for k in K.values()) and all(fits(K) for K in KK.values())
    if not shared and name in W.SIT: KK=build()
    for kind,end in (('full',''),('lite','-lite')):
        K=KK[kind]
        if shared:
            fit={i:[round(float(x),5) for x in k.seat[:3].ravel()]+([k.crest] if k.crest is not None else []) for i,k in K.items()}; more=dict(seat=[round(float(x),5) for x in np.linalg.inv(K['koala'].seat)[:3].ravel()],fit=fit)
            if name in W.SIT: more.update(sit=W.SIT[name],lay={i:[int(round(x*1000)) for x in W.lay(k).ravel()] for i,k in K.items()})
            k=K['koala']; k.crest=None; write(k,f'{out}/world-{name}{end}',more)
        else: [write(k,f'{out}/{i}-{name}{end}') for i,k in K.items()]
    print('@@',name,W.WORLD[name],'shared' if shared else 'own',flush=True)
if __name__=='__main__':
    for n in sys.argv[2:]:
        if n=='throneseat': import subprocess; subprocess.run([sys.executable,os.path.join(os.path.dirname(os.path.realpath(__file__)),'throne.py'),sys.argv[1]],check=True); continue      # it is made of moving parts, in a file of its own (it was once lost because this list left it out)
        try: one(n,sys.argv[1])
        except Exception as e: import traceback; print('FAILED',n); traceback.print_exc(limit=-4)
