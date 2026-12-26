import sys,struct,json,numpy as np
# faces of one patch that lie over each other in the picture: found by drawing each patch's faces and counting points drawn twice
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
for h in sys.argv[1:]:
    B=open(f'out/{h}.room','rb').read(); m=struct.unpack('<H',B[2:4])[0]; hd=json.loads(B[4:4+m]); at=4+m; tot=0; bad=[]; own=np.full((2048,2048),-1); 
    def rd(c):
        global at; q=np.frombuffer(B,'u1',c,at).astype(int)|np.frombuffer(B,'u1',c,at+c).astype(int)<<8; at+=2*c; return q
    for name,nv,nf,_ in hd['parts']:
        P=[np.cumsum(rd(nv))&65535 for _ in range(5)]; H=rd(nf*3); T=np.empty(nf*3,int); top=0
        for i,x in enumerate(H.tolist()): T[i]=top-x; top+= x==0
        T=T.reshape(-1,3); X=np.stack([np.where(p>32767,p-65536,p)/2000 for p in P[:3]],1); U=np.stack(P[3:],1)/65535*2048-.5
        own[:]=-1
        for j,t in enumerate(T):
            A,Q,R=U[t]; d=(Q[0]-A[0])*(R[1]-A[1])-(R[0]-A[0])*(Q[1]-A[1])
            if abs(d)<4: continue
            lo=np.maximum(np.floor(U[t].min(0)),0).astype(int); hi=np.ceil(U[t].max(0)).astype(int); x,y=np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1)); v=((x-A[0])*(R[1]-A[1])-(R[0]-A[0])*(y-A[1]))/d; w=((Q[0]-A[0])*(y-A[1])-(x-A[0])*(Q[1]-A[1]))/d; e=.03+.6/abs(d)**.5; k=(v>e)&(w>e)&(v+w<1-e); s=own[lo[1]:hi[1]+1,lo[0]:hi[0]+1]
            if k.shape!=s.shape: continue
            n=int((s[k]>=0).sum())
            if n>3: tot+=n; bad.append((n,name,X[t].mean(0).round(2).tolist()))
            s[k]=j
    print(h,'points drawn twice',tot,'faces',len(bad),sorted(bad,key=lambda q:-q[0])[:4])
