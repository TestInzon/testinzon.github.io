"""calm.py PLACE [metres]: the light of a place, kept in its points, made calm after it was worked out.

The owner's phone, 26 December 2026: long light and dark streaks over the park. Light that falls through leaves or past a post hits
one point and misses the next, a metre on, and a picture draws a straight ramp between the two: a smear that is no shadow of
anything. A place can only keep light as fine as its points stand. So what is finer than that goes: every point takes on the
light of its neighbours within about one and a half metres, along the surface, never across a corner or from one colour to another.
Pools of light under the lamps, the shade beneath trees and the glow of windows are wider, and stay.
Reads and writes places3d/PLACE.w3d and .w3d.gz in place; nothing but the colours changes, and the size hardly. Run it once, after world.py wrote."""
import json,struct,gzip,sys,os
import numpy as np, scipy.sparse as sp
from scipy.sparse.linalg import cg
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../places3d/')
def delta(a,t): return np.diff(a,prepend=0).astype(t)
def calm(place,sig=1.5,root=ROOT):
    raw=open(root+place+'.w3d','rb').read(); n=struct.unpack('<I',raw[4:8])[0]; head=json.loads(raw[8:8+n]); at=8+n; lum,tint=head['fine']; out=bytearray(raw); P=[];F=[];C=[[],[]];N=[];off=0; assert not head.get('calm'),'already calm'
    for name,nv,nf,core,scale,mid in head['parts']:
        b=np.frombuffer(raw,np.uint8,nv*6,at).reshape(2,3,nv).astype(np.uint16); p=np.cumsum((b[0]|b[1]<<8).astype(np.int16),1,dtype=np.int64); p=((p+32768)%65536-32768).T/scale+np.array(mid); at+=nv*6
        tones=[]
        for k in (0,1):
            g,r,l=(np.cumsum(np.frombuffer(raw,np.int8,nv,at+j*nv).astype(np.int64)) for j in range(3)); g=g%256; tones.append(at); C[k].append(np.stack([g*lum+r*tint,g*lum,g*lum+l*tint],1)/252); at+=3*nv
        at+=nv; b=np.frombuffer(raw,np.uint8,nf*6,at).reshape(2,-1).astype(np.int64); h=b[0]|b[1]<<8; top=np.concatenate([[0],np.cumsum(h==0)[:-1]]); f=(top-h).reshape(-1,3); at+=nf*6
        P.append(p); F.append(f+off); N.append((name,off,nv,tones)); off+=nv
    P=np.concatenate(P); F=np.concatenate(F); C=[np.clip(np.concatenate(c),0,1)**2 for c in C]
    fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); nn=np.zeros_like(P); [np.add.at(nn,F[:,k],fn) for k in range(3)]; nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-12
    E=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); E=np.unique(np.sort(E,1),axis=0)
    key=np.round(P*50).astype(np.int64); _,g=np.unique(key,axis=0,return_inverse=True); g=g.ravel(); o=np.argsort(g,kind='stable'); same=[]
    for s in (1,2,3): m=g[o[s:]]==g[o[:-s]]; same.append(np.stack([o[:-s][m],o[s:][m]],1)) # one place, several points: a seam, or two flat faces
    J=np.concatenate(same); J=J[(nn[J[:,0]]*nn[J[:,1]]).sum(1)>.94]; E=E[(nn[E[:,0]]*nn[E[:,1]]).sum(1)>.6]
    skip=np.zeros(len(P),bool); [skip.__setitem__(slice(a,a+c),True) for name,a,c,_ in N if name in ('water','hills')]
    hue=lambda c: c/(c.sum(1,keepdims=True)+.012); res=[]
    for c in C:
        def w(e,l): d=np.abs(hue(C[1])[e[:,0]]-hue(C[1])[e[:,1]]).sum(1); return np.where(skip[e].any(1),0,np.exp(-(d/.13)**2))*l
        le=np.maximum(np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=1),.25); we=w(E,1/le**2); wj=w(J,16.); e=np.concatenate([E,J]); v=np.concatenate([we,wj]); deg=np.bincount(E.ravel(),minlength=len(P)); k=4/np.maximum(np.minimum(deg[e[:,0]],deg[e[:,1]]),4); v=v*k*sig*sig/2
        W=sp.coo_matrix((v,(e[:,0],e[:,1])),shape=(len(P),)*2); W=(W+W.T).tocsr(); A=sp.eye(len(P))+sp.diags(np.asarray(W.sum(1)).ravel())-W; res.append(np.stack([cg(A,c[:,q],x0=c[:,q],rtol=1e-5)[0] for q in range(3)],1))
    res=[np.maximum(r,np.minimum(c,.03)) for r,c in zip(res,C)] # what was dark already gets no darker
    res[1]=np.maximum(res[1],[.0085,.0105,.0135]) # and by day a little sky gets in everywhere, as in world.py
    for name,a,c,tones in N:
        if name in ('water','hills'): continue
        for r,t in zip(res,tones):
            c8=np.sqrt(np.clip(r[a:a+c],0,1))*252; g=np.round(c8[:,1]/lum).astype(np.int64); b=delta(g,np.int8).tobytes()+b''.join(delta(np.round((c8[:,k]-g*lum)/tint).astype(np.int64),np.int8).tobytes() for k in (0,2)); out[t:t+3*c]=b
    head['calm']=sig; h=json.dumps(head,separators=(',',':')).encode(); h+=b' '*(-len(h)%4); new=b'W3D1'+struct.pack('<I',len(h))+h+bytes(out[8+n:]); open(root+place+'.w3d','wb').write(new); z=gzip.compress(new,9,mtime=0); print(place,'light moved by',round(float(np.abs(np.sqrt(np.clip(res[0],0,1))-np.sqrt(C[0])).mean()*255),2),'of 255 on average,',len(raw)//1024,'KB, squeezed',os.path.getsize(root+place+'.w3d.gz')//1024,'to',len(z)//1024,'KB'); open(root+place+'.w3d.gz','wb').write(z)
if __name__=='__main__': calm(sys.argv[1],float(sys.argv[2]) if len(sys.argv)>2 else 1.5)
