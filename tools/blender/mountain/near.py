"""near.py : places3d/mountain/temple-near.p3d.gz, the hall for the world on a strong device: light as temple-lite everywhere, and
round where somebody stands close to it: the columns, arches, lamps and rings of its front, the door's wings, the rim of the spring.
Every piece is taken whole, out of the full hall or out of the light one, so nothing has a seam. After a new temple.p3d.gz and
temple-lite.p3d.gz (pack.py): python3 tools/blender/mountain/near.py. Its triangles count in tests/village-light.mjs, "top"."""
import gzip,json,struct,numpy as np,sys
import os; R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../places3d/mountain/')
def dec(n):
    b=gzip.open(R+n+'.p3d.gz').read(); k=struct.unpack('<I',b[4:8])[0]; head=json.loads(b[8:8+k]); at=8+k; B=np.frombuffer(b,np.uint8); out={}
    def two(c):
        nonlocal at; o=B[at:at+c].astype(np.uint16)|(B[at+c:at+2*c].astype(np.uint16)<<8); at+=2*c; return o
    for p,nv,nf in head['parts']:
        q=two(nv*3).astype(np.int16).reshape(3,nv); pos=np.cumsum(q.astype(np.int64),1); pos=((pos+32768)&65535)-32768
        col=np.cumsum(B[at:at+nv*3].reshape(3,nv).astype(np.int64),1)&255; at+=nv*3; sh=B[at:at+nv]; at+=nv
        h=two(nf*3); idx=np.zeros(nf*3,np.int64); top=0
        for i in range(nf*3):
            idx[i]=top-int(h[i]); top+= h[i]==0
        out[p]=dict(pos=pos.T,col=col.T,sh=sh.copy(),f=idx.reshape(-1,3))
    assert at==len(b),(at,len(b)); return b[:4],head,out
def comps(m):
    _,w=np.unique(m['pos'],axis=0,return_inverse=True); w=w.ravel(); par=np.arange(w.max()+1)
    def find(a):
        while par[a]!=a: par[a]=par[par[a]]; a=par[a]
        return a
    for a,b,c in w[m['f']]:
        a,b,c=find(a),find(b),find(c); par[b]=a; par[c]=a
    r=np.array([find(i) for i in range(len(par))]); fc=r[w[m['f'][:,0]]]; L=[]
    for c in np.unique(fc):
        t=np.where(fc==c)[0]; v=m['pos'][np.unique(m['f'][t])]/500; L.append(dict(t=t,lo=v.min(0),hi=v.max(0)))
    return L
_,_,a=dec('temple-lite'); _,_,b=dec('temple'); A,C=comps(a['hall']),comps(b['hall']); ctr=lambda c:(c['lo']+c['hi'])/2; pair={}
for i,c in enumerate(C):      # the same piece in both: the same box
    d,j=min((np.abs(c['lo']-x['lo']).max()+np.abs(c['hi']-x['hi']).max(),j) for j,x in enumerate(A) if j not in pair.values())
    if d<.25: pair[i]=j
near=lambda c:ctr(c)[2]>2.5 and ctr(c)[1]<9.6 and (c['hi']-c['lo'])[0]<=15 and len(c['t'])!=6906      # not the steps, not the wall itself
S=[i for i in pair if near(C[i])]; um=[i for i in range(len(C)) if i not in pair]; gone={pair[i] for i in S}|{j for j in range(len(A)) if j not in pair.values() and (abs(ctr(A[j])[2]-4.9)<.1 or ctr(A[j])[2]>11)}
F=[('l',A[j]['t']) for j in range(len(A)) if j not in gone]+[('f',C[i]['t']) for i in S+um]
pos,col,sh,fs=[],[],[],[]; n=0
for k in 'lf':
    m=(a if k=='l' else b)['hall']; t=np.concatenate([x for q,x in F if q==k]); f=m['f'][t]; pos.append(m['pos']); col.append(m['col']); sh.append(m['sh']); fs.append(f+n); n+=len(m['pos'])
m=b['hall1']; pos.append(m['pos']); col.append(m['col']); sh.append(m['sh']); fs.append(m['f']+n)
m=dict(pos=np.concatenate(pos),col=np.concatenate(col),sh=np.concatenate(sh),f=np.concatenate(fs))
def enc(m):
    f=m['f'].ravel(); new={}; order=[]; h=np.zeros(len(f),np.int64)
    for i,v in enumerate(f):
        top=len(order)
        if v not in new: new[v]=top; order.append(v); h[i]=0
        else: h[i]=top-new[v]
    # a face may reach back at most 65535
    assert h.max()<65536; o=np.array(order); P=m['pos'][o].T; K=m['col'][o].T; two=lambda x:(x&255).astype(np.uint8).tobytes()+((x>>8)&255).astype(np.uint8).tobytes()
    d=lambda X:np.concatenate([np.diff(x,prepend=0) for x in X]); return len(o),len(f)//3,two(d(P)&65535)+(d(K)&255).astype(np.uint8).tobytes()+m['sh'][o].tobytes()+two(h)
parts=[('hall',m),('right',b['right']),('left',b['left'])]; E=[(p,)+enc(x) for p,x in parts]
mag=gzip.open(R+'temple.p3d.gz').read()[:4]; j=json.dumps({"parts":[[p,v,f] for p,v,f,_ in E]},separators=(',',':')).encode()
raw=mag+struct.pack('<I',len(j))+j+b''.join(e[3] for e in E); open(R+'temple-near.p3d.gz','wb').write(gzip.compress(raw,9,mtime=0)); print([e[:3] for e in E],len(raw))
_,_,q=dec('temple-near'); print({p:(q[p]['pos'].min(0)/500,q[p]['pos'].max(0)/500,len(q[p]['f'])) for p in q}, abs(q['left']['pos'][q['left']['f']]-b['left']['pos'][b['left']['f']]).max())
