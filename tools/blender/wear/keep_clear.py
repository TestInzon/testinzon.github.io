"""keep_clear.py MARGIN piece ... : the largest size and the smallest step forwards at which ears, and Finn's fin, stay out of what stands on the head. Its answers
stand in FITS (pieces_world.py). The crests of Sunny and Kiki are folded under a hat instead (K.crest). Ears move: tests/clip.mjs has the last word."""
import os, sys; sys.path.insert(0,os.path.dirname(os.path.realpath(__file__))); mg=float(sys.argv[1]); names=sys.argv[2:]
import pieces, pieces_world as W, pieces_glory; from body import *; from wk import *
IDS={v:k for k,v in NAMES.items()}; W.FITS={}
for i,n in NAMES.items():
    if n in('sunny','kiki','lumi','maggie'): continue
    b=Body(n); nm=np.array(b.bones); g=b.g; f=lambda m:(g['W']*m[g['J']]).sum(1); wc=f(nm=='crest'); own=(b.wear>.45)|(wc>.45)|((b.P[:,2]<-.1)&(b.P[:,1]>1.909) if n=='finn' else False); cr=None
    cr=b.rest['crest']*(2.2 if np.abs(b.P).max()>2.2*np.abs(b.rest['crest']).max() else 1) if 'crest' in b.bones else None
    for p in names:
        K=pieces.build(f'{i}-{p}',b,1); V=np.concatenate([q['V'] for q in K.parts]); inv=np.linalg.inv(K.seat); Q=ap(inv,V); s0=np.linalg.norm(K.seat[:3,0]); c_=getattr(K,'crest',None); E=b.P.copy(); E=E if c_ is None else E+wc[:,None]*(c_-1)*(E-cr); E=E[own]
        nb=36; ys=np.linspace(Q[:,1].min(),Q[:,1].max()+1e-6,25); R=np.zeros((24,nb)); a=((np.arctan2(Q[:,0],Q[:,2])/np.pi*nb/2)%nb).astype(int)%nb; y=np.clip(np.searchsorted(ys,Q[:,1])-1,0,23); np.maximum.at(R,(y,a),np.hypot(Q[:,0],Q[:,2])); R=ni.maximum_filter(R,(3,3),mode=('nearest','wrap'))
        def depth(k,dz):
            z=K.seat[2,3]+dz; S_=K.seat.copy(); S_[:3,:3]*=k; S_[1,3]+=W.crown(K,0,z)-W.crown(K,0,K.seat[2,3]); S_[2,3]=z; q=ap(np.linalg.inv(S_),E); m=(q[:,1]>ys[0])&(q[:,1]<ys[-1]); q=q[m]
            if not len(q): return -1
            r=np.hypot(q[:,0],q[:,2]); d=R[np.clip(np.searchsorted(ys,q[:,1])-1,0,23),((np.arctan2(q[:,0],q[:,2])/np.pi*nb/2)%nb).astype(int)%nb]-r; return float(np.minimum(d,ys[-1]-q[:,1]).max()*s0*k)
        d0=depth(1,0); best=None
        for k in np.arange(1,.58,-.02):
            for dz in ((0,.02,.04,.05) if n in ("finn","wommy") else (0,.02,.04,.06,.08,.10)):
                if depth(k,dz)<=mg:
                    c=(1-k)+dz*2
                    if best is None or c<best[0]: best=(c,round(float(k),2),dz)
        print(f'{n:7}{p:12} now {d0:.3f}  ->',best and best[1:],flush=True)
