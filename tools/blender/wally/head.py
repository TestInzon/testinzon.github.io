"""head.py ROOT OUT [k] [bridge] : Wally's head in the shape of Roo's. Every point of his head goes along its own ray from the middle of the head to
where Roo's skin is (his eyes laid on Wally's); ears, neck, paint and the order of the points stay. bridge: how much of Wally's own bridge of the nose stays"""
import sys,json,struct,gzip,numpy as np,os
from scipy.interpolate import RBFInterpolator
R,O=sys.argv[1:3]; K=float(sys.argv[3]) if len(sys.argv)>3 else 1.; BR=float(sys.argv[4]) if len(sys.argv)>4 else 1.; UP=.014; MY=1.266; OPEN=.086      # nose and mouth a little higher, as on Roo: an open mouth ends above the chin
os.makedirs(O,exist_ok=True)
sst=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def rd(n):
    b=open(f'{R}/characters3d/{n}.glb','rb').read(); L=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+L]); o=28+L; pr=g['meshes'][0]['primitives'][0]
    def acc(i,T,w):
        a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; st=(v.get('byteStride') or w*np.dtype(T).itemsize)//np.dtype(T).itemsize; return np.frombuffer(b,T,a['count']*st,o+v['byteOffset']).reshape(-1,st).copy(),o+v['byteOffset']
    Pq,po=acc(pr['attributes']['POSITION'],'<i2',3); Nq,no=acc(pr['attributes']['NORMAL'],'i1',3); I=acc(pr['indices'],'<u2',1)[0].reshape(-1,3).astype(int); J=acc(pr['attributes']['JOINTS_0'],'u1',4)[0]; W=acc(pr['attributes']['WEIGHTS_0'],'u1',4)[0]/255.; nm=[g['nodes'][q]['name'] for q in g['skins'][0]['joints']]
    w=lambda *s:sum(((J==nm.index(x))*W).sum(1) for x in s); return dict(b=b,g=g,Pq=Pq,po=po,Nq=Nq,no=no,I=I,P=Pq[:,:3]/32767*2.2,hd=w('head','jaw'),ear=w('earL','earR'),L=L)
def part(P,I):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    u,inv=np.unique(P.round(4),axis=0,return_inverse=True); inv=inv.ravel(); T=inv[I]; e=np.r_[T[:,:2],T[:,1:]]; lab=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(u),)*2),directed=False)[1]; return lab[inv]
def cast(P,I,c,D):
    A=P[I[:,0]]-c; E1=P[I[:,1]]-c-A; E2=P[I[:,2]]-c-A; out=np.full(len(D),np.nan)
    for i,d in enumerate(D):
        h=np.cross(d,E2); a=(E1*h).sum(1); ok=np.abs(a)>1e-12; f=1/np.where(ok,a,1); s=-A; u=f*(s*h).sum(1); q=np.cross(s,E1); v=f*(q@d); t=f*(E2*q).sum(1); m=ok&(u>=-1e-5)&(v>=-1e-5)&(u+v<=1+1e-5)&(t>0)
        if m.any(): out[i]=t[m].max()
    return out
r=rd('roo'); er=r['g']['extras']['face']['eye']; lr=part(r['P'],r['I']); body=np.bincount(lr).argmax()
def go(n):
    w=rd(n); P,I=w['P'],w['I']; ew=w['g']['extras']['face']['eye']; dy=ew['y']-er['y']; RP=r['P']+[0,dy,0]; keep=(lr[r['I']]==body).all(1)&(r['ear'][r['I']].max(1)<.05); RI=r['I'][keep]
    c=np.array([0,1.45,.03]); lab=part(P,I); skin=lab==np.bincount(lab).argmax(); V=P-c; ln=np.linalg.norm(V,axis=1); D=V/ln[:,None]
    m=skin&(w['hd']+w['ear']>.02)&(w['ear']<.05)&(P[:,1]>1.1); idx=np.nonzero(m)[0]; t=cast(RP,RI,c,D[idx]); d=np.full(len(P),np.nan); d[idx]=t-ln[idx]
    d[np.abs(d)>.09]=np.nan
    # the bridge of the nose: where Wally's own skin is further out, it stays (his longer muzzle on the sheet)
    x,y=np.abs(P[:,0]),P[:,1]; f=np.isfinite(d)&(P[:,2]>.22)&(x<.13)&(y>1.27)&(y<1.53); g=BR*sst(.125,.06,x[f])*sst(1.53,1.47,y[f])*sst(1.27,1.31,y[f]); sm=(d[f]+np.sqrt(d[f]**2+.030**2))/2; d[f]=d[f]*(1-g)+sm*g
    ok=np.isfinite(d); u,i=np.unique(D[ok].round(4),axis=0,return_index=True); F=RBFInterpolator(u,d[ok][i],neighbors=60,kernel='thin_plate_spline',smoothing=1e-4)
    hd=np.clip(w['hd']+w['ear'],0,1); M=skin&(hd>0); q=np.zeros(len(P)); q[M]=F(D[M]); e=w['ear']; root=[]
    mv=D*q[:,None]*(hd*sst(1.13,1.27,P[:,1]))[:,None]
    for s in (1,-1):                                   # an ear goes as one piece, with the skin at its root
        z=skin&(e>.02)&(e<.5)&(P[:,0]*s>0); a=mv[z].mean(0); a[0]=a[0]; root.append(a.round(4)); b=skin&(P[:,0]*s>0); g=sst(0,.6,e[b])[:,None]; mv[b]=mv[b]*(1-g)+a*g
    nose=(lab!=np.bincount(lab).argmax())&(P[:,1]>1.2)&(P[:,2]>.35); nc=P[nose].mean(0); near=skin&(np.linalg.norm(P-nc-[0,0,-.03],axis=1)<.07); mv[nose]=[0,UP,mv[near,2].mean()] ; 
    print(n,'ears',root,'nose',mv[nose][0].round(4),'d %.3f %.3f'%(np.nanmin(q),np.nanmax(q)))
    # a last smoothing of the way itself, so that Roo's own points leave no facets
    _,iv=np.unique(w['Pq'][:,:3],axis=0,return_inverse=True); iv=iv.ravel(); N=iv.max()+1; E=np.r_[I[:,:2],I[:,1:],I[:,[2,0]]]; E=np.r_[E,E[:,::-1]]; E=iv[E]
    c0=np.maximum(np.bincount(iv,minlength=N),1)[:,None]; m_=np.zeros((N,3)); np.add.at(m_,iv,mv); m_/=c0; dg=np.maximum(np.bincount(E[:,0],minlength=N),1)[:,None]
    fr=np.zeros(N,bool); fr[iv[nose|(e>.3)]]=True
    for _k in range(3): t_=np.zeros((N,3)); np.add.at(t_,E[:,0],m_[E[:,1]]); t_/=dg; m_=np.where(fr[:,None],m_,.5*m_+.5*t_)
    mv=m_[iv]
    Pq,Nq=w['Pq'],w['Nq']; Q=P+mv*K; _,inv=np.unique(Pq[:,:3],axis=0,return_inverse=True); inv=inv.ravel(); nn=inv.max()+1
    def nor(X):
        a=np.cross(X[I[:,1]]-X[I[:,0]],X[I[:,2]]-X[I[:,0]]); t=np.zeros((nn,3)); [np.add.at(t,inv[I[:,k]],a) for k in range(3)]; t/=np.maximum(np.linalg.norm(t,axis=1,keepdims=True),1e-12); return t[inv]
    n0=Nq[:,:3]/127.; a,b=nor(P),nor(Q); v=np.cross(a,b); co=(a*b).sum(1)[:,None]; n1=n0*co+np.cross(v,n0)+v*(v*n0).sum(1)[:,None]/np.maximum(1+co,.1); n1/=np.linalg.norm(n1,axis=1,keepdims=True)
    B=bytearray(w['b']); Pq[:,:3]=np.round(Q/2.2*32767); B[w['po']:w['po']+Pq.nbytes]=Pq.tobytes(); Nq[:,:3]=np.round(n1*127); B[w['no']:w['no']+Nq.nbytes]=Nq.tobytes(); L=w['L']; j=B[20:20+L]; import re
    j,a1=re.subn(rb'("mouth": ?\{"y": ?)1\.242',lambda q:q[1]+b'%.3f'%MY,bytes(j)); j,a2=re.subn(rb'("open": ?)0\.105',lambda q:q[1]+b'%.3f'%OPEN,j); assert a1==a2==1 and len(j)==L,(a1,a2,len(j),L); B[20:20+L]=j; x=bytes(B); open(f'{O}/{n}.glb','wb').write(x); open(f'{O}/{n}.glb.gz','wb').write(gzip.compress(x,9,mtime=0))
for n in ('wally','wally-lite'): go(n)
