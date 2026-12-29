"""keep_clear.py MARGIN piece ... [--only roo,wally] : the largest size and the smallest step at which ears, and Finn's fin, stay out of what stands on the head,
and the brows stay free. Its answers stand in FITS (pieces_world.py); each try is built as the game bends it. The crests of Sunny and Kiki are folded under a hat
instead (K.crest). Ears move: tests/clip.mjs has the last word."""
import os, sys; sys.path.insert(0,os.path.dirname(os.path.realpath(__file__))); A=sys.argv[1:]; only=A[A.index('--only')+1].split(',') if '--only' in A else None; mg=float(A[0]); names=[a for i,a in enumerate(A[1:],1) if a!='--only' and A[i-1]!='--only']
import pieces, pieces_world as W, pieces_glory; from body import *; from wk import *
BROW=('daystar',)      # a thin ring may sit on the brow; the crown of life may touch it
nb=36
for i,n in NAMES.items():
    if only and n not in only: continue
    b=Body(n); E=b.P[(b.wear>.45)|((b.P[:,2]<-.1)&(b.P[:,1]>1.909) if n=='finn' else False)]; br=b.info['face'].get('brow') or dict(x=b.info['face']['eye']['x'],y=b.info['face']['eye']['y']+.13,w=.06)
    def look(p,k,dz):
        W.FITS.setdefault(n,{})[p]=(k,dz); K=pieces.build(f'{i}-{p}',b,1); V=np.concatenate([q['V'] for q in K.parts]); s0=np.linalg.norm(K.seat[:3,0]); inv=np.linalg.inv(K.seat); Q=ap(inv,V); d=-1.
        if len(E):
            ys=np.linspace(Q[:,1].min(),Q[:,1].max()+1e-6,25); R=np.zeros((24,nb)); a=((np.arctan2(Q[:,0],Q[:,2])/np.pi*nb/2)%nb).astype(int)%nb; np.maximum.at(R,(np.clip(np.searchsorted(ys,Q[:,1])-1,0,23),a),np.hypot(Q[:,0],Q[:,2])); R=ni.maximum_filter(R,(3,3),mode=('nearest','wrap')); q=ap(inv,E); q=q[(q[:,1]>ys[0])&(q[:,1]<ys[-1])]
            if len(q): d=float(np.minimum(R[np.clip(np.searchsorted(ys,q[:,1])-1,0,23),((np.arctan2(q[:,0],q[:,2])/np.pi*nb/2)%nb).astype(int)%nb]-np.hypot(q[:,0],q[:,2]),ys[-1]-q[:,1]).max()*s0)
        f=V[(V[:,2]>0)&(np.abs(np.abs(V[:,0])-br['x'])<br['w']*1.2)]; return d,(float(f[:,1].min()-br['y']) if len(f) and p not in BROW else 9.)
    for p in names:
        now=W.FITS.get(n,{}).get(p); d0=look(p,1,0); T=sorted(((1-k)+abs(dz)*2,round(float(k),2),dz) for k in np.arange(1,.62,-.03) for dz in ((-.08,-.05,-.02,0,.02,.04,.05) if n in('finn','wommy','lumi','koda','paddy') else (-.04,0,.02,.04,.06,.08,.10))); ans=None
        for c,k,dz in T:
            d,h=look(p,k,dz)
            if d<=mg and h>=(-.02 if p=='lifecrown' else .03): ans=(k,dz); break
        W.FITS[n].pop(p); 
        if now: W.FITS[n][p]=now
        print(f'{n:7}{p:12} plain: ears {d0[0]:.3f} brows {d0[1]:.3f}  ->',ans,' had',now,flush=True)
