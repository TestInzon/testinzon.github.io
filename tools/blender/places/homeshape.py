"""homeshape.py : the painted houses' own shapes (places3d/homes.gz, tools/painted/homes.py), for whoever plans or bakes the village: plan(kind) says where one walks on them, shape(kind, fineness 1 to 3) gives
points and faces, so that their shade lies on the ground and the grass keeps out of them"""
import os,json,gzip,struct,numpy as np
P=os.path.join(os.environ.get('SITE') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..'),'places3d','homes.gz'); raw=gzip.open(P).read(); n_=struct.unpack('<I',raw[4:8])[0]; HEAD=json.loads(raw[8:8+n_]); B=raw[8+n_:]; PLAN=HEAD['plan']
def shape(kind,l=2):
    m=HEAD['models'][kind]['lods'][l-1]; n,t,at=m['n'],m['t'],m['at']; q=np.cumsum(np.frombuffer(B,'<u2',n*3,at).reshape(3,n).astype(np.int64),1)&65535; V=q.T*np.array(m['s'])+np.array(m['lo'])
    F=np.cumsum(np.frombuffer(B,'<u2',t*3,at+n*27).astype(np.int64)); F=(F&65535 if n<65536 else F).reshape(t,3); return V,F
RIM_={}
def rim(kind,cell=.2): # what of a house reaches out, seen from above, roofs, verandahs and steps: points along its edge, a hand apart
    if kind not in RIM_:
        V,F=shape(kind,2); T=V[F]; T=T[T[:,:,1].max(1)>.15][:,:,[0,2]]; S={}
        for t in T:
            n=max(1,int(max(np.hypot(*(t[i]-t[i-1])) for i in range(3))/.15))
            for i in range(n+1):
                for j in range(n+1-i): p=(t[0]*(n-i-j)+t[1]*i+t[2]*j)/n; S.setdefault((int(p[0]//cell),int(p[1]//cell)),p)
        RIM_[kind]=np.array([p for (a,b),p in S.items() if any((a+u,b+v) not in S for u,v in ((1,0),(-1,0),(0,1),(0,-1)))])
    return RIM_[kind]
def rimat(kind,x,z,ry,mir=0): P=rim(kind); u,v=P[:,0]*(-1 if mir else 1),P[:,1]; c,s=np.cos(ry),np.sin(ry); return np.stack([x+u*c+v*s,z-u*s+v*c],1)
def gap(A,B): return float(np.sqrt(((A[:,None]-B[None])**2).sum(2).min()))
