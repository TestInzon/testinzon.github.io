"""warp.py ROOT(site) OUT(folder for characters3d) drop hips shank : Wally shorter, with a stockier lower half. Moves the points, bones and face numbers of the finished model;
the skin's picture and where each point lies on it stay exactly as they are."""
import sys,json,struct,gzip,numpy as np,os
from scipy.interpolate import PchipInterpolator
root,out,drop,wide,thick=sys.argv[1],sys.argv[2],*map(float,sys.argv[3:6]); os.makedirs(out,exist_ok=True)
sst=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# height: the soles stay, the shin gives most, then the belly; from the neck up only a shift
r=np.array([.36,.12,.28,.24]); K=PchipInterpolator([-.2,.10,.36,.56,.86,1.14,2.4],np.cumsum([0,0,r[0],r[1],r[2],r[3],0])*1.0)
def field(p,leg=None):
    q=p.copy(); y=p[:,1]; q[:,1]=y-drop*K(y)
    b=np.interp(y,[0,.10,.30,.45,.62,.80,.98,1.14],[.35,.38,.62,.97,1,.68,.30,0]); b=np.convolve(np.r_[b],[1],'same')
    q[:,0]=p[:,0]*(1+wide*b); zc=-.06; m=np.where(p[:,2]<zc,.75,.62); reach=1-sst(.30,.55,-(p[:,2]-zc)); q[:,2]=zc+(p[:,2]-zc)*(1+wide*b*m*reach)+(-(1-reach)*wide*b*m*.40)
    return q
def go(name):
    b=open(f'{root}/characters3d/{name}.glb','rb').read(); L=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+L]); o=28+L; B=bytearray(b[o:]); pr=g['meshes'][0]['primitives'][0]; N=g['nodes']; jn=g['skins'][0]['joints']
    def acc(i):
        a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; T={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5126:'<f4'}[a['componentType']]; w={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]; st=(v.get('byteStride') or w*np.dtype(T).itemsize)//np.dtype(T).itemsize
        return np.frombuffer(B,T,a['count']*st,v['byteOffset']).reshape(-1,st),v['byteOffset'],T,w
    Pq,po,_,_=acc(pr['attributes']['POSITION']); P=Pq[:,:3]/32767*2.2; Nq,no,_,_=acc(pr['attributes']['NORMAL']); n0=Nq[:,:3]/127.; J=acc(pr['attributes']['JOINTS_0'])[0]; W=acc(pr['attributes']['WEIGHTS_0'])[0]/255.; I=acc(pr['indices'])[0].reshape(-1,3).astype(int); ib,ibo,_,_=acc(g['skins'][0]['inverseBindMatrices'])
    par={c:i for i,nd in enumerate(N) for c in nd.get('children',[])}
    def at(i): t=np.array(N[i].get('translation',[0,0,0]),float); return t+(at(par[i]) if i in par else 0)
    nm=[N[i]['name'] for i in jn]; X={k:at(i) for k,i in zip(nm,jn)}; F=lambda p:field(np.array([p],float))[0]
    S={}                                             # parts that keep their own shape and only move along
    S['head']=np.array([0,-drop*float(K(1.3)),0]);
    for k in ('jaw','earL','earR'): S[k]=S['head']
    for s in 'LR':
        a=F(X['arm'+s])-X['arm'+s]; a[2]+=wide*.17; a[0]+=np.sign(X['arm'+s][0])*wide*.03
        for k in ('arm','fore','hand','thumb','index','fingers'): S[k+s]=a
        f=F(X['foot'+s])-X['foot'+s]; f[1]=0; S['foot'+s]=f
    D=field(P)-P
    # the lower leg gets a little thicker round its own middle line
    for s,sg in (('L',1),('R',-1)):
        i=nm.index('leg'+s); w=((J==i)*W).sum(1); c=np.c_[np.full(len(P),sg*.205),np.zeros(len(P)),np.full(len(P),-.085)]; k=thick*np.interp(P[:,1],[.10,.18,.30,.42],[.25,1,.7,0]); e=(P-c)*k[:,None]; e[:,1]=0; D+=e*w[:,None]
    M=np.zeros_like(P); wf=np.zeros(len(P))
    for i,k in enumerate(nm):
        w=((J==i)*W).sum(1)
        if k in S: M+=w[:,None]*S[k]
        else: wf+=w
    Q=P+M+wf[:,None]*D
    # points that lie on each other stay together; the light on the skin turns with it
    key,inv=np.unique(np.round(P/2e-5).astype(int),axis=0,return_inverse=True); inv=inv.ravel(); c=np.bincount(inv); Q=np.stack([np.bincount(inv,Q[:,k])/c for k in range(3)],1)[inv]
    def nor(V):
        a=np.cross(V[I[:,1]]-V[I[:,0]],V[I[:,2]]-V[I[:,0]]); m=np.zeros((len(c),3)); [np.add.at(m,inv[I[:,k]],a) for k in range(3)]; m/=np.maximum(np.linalg.norm(m,axis=1,keepdims=True),1e-12); return m[inv]
    a,b_=nor(P),nor(Q); v=np.cross(a,b_); co=(a*b_).sum(1)[:,None]; n1=n0*co+np.cross(v,n0)+v*(v*n0).sum(1)[:,None]/np.maximum(1+co,.1); n1/=np.linalg.norm(n1,axis=1,keepdims=True)
    q=np.round(Q/2.2*32767).astype('<i2'); pq=Pq.copy(); pq[:,:3]=q; B[po:po+pq.nbytes]=pq.tobytes(); nq=Nq.copy(); nq[:,:3]=np.round(n1*127); B[no:no+nq.nbytes]=nq.tobytes(); ac=g['accessors'][pr['attributes']['POSITION']]; ac['min'],ac['max']=q.min(0).tolist(),q.max(0).tolist()
    Y={k:(X[k]+S[k] if k in S else F(X[k])) for k in nm}; Y['root']=X['root']
    for x,k in zip(jn,nm): p=par.get(x); N[x]['translation']=[round(float(t),5) for t in Y[k]-(Y[N[p]['name']] if p is not None else 0)]
    ib=ib.copy()
    for i,k in enumerate(nm): ib[i,12:15]=-Y[k]
    B[ibo:ibo+ib.nbytes]=ib.astype('<f4').tobytes()
    E=g['extras']; d=S['head'][1]
    for k in ('eye','brow','mouth'): E['face'][k]['y']=round(E['face'][k]['y']+d,4)
    for k,(bn,p) in E['sockets'].items():
        if p: E['sockets'][k]=[bn,[round(float(t),4) for t in (np.array(p)+S['head'] if bn=='head' else F(p))]]
    E['height']=round(E['height']+d,3); E['head']['top']=round(E['head']['top']+d,4)
    js=json.dumps(g,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); r_=struct.pack('<III',0x46546C67,2,28+len(js)+len(B))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(B),0x004E4942)+bytes(B); open(f'{out}/{name}.glb','wb').write(r_); open(f'{out}/{name}.glb.gz','wb').write(gzip.compress(r_,9,mtime=0))
    fl=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); gl=np.cross(Q[I[:,1]]-Q[I[:,0]],Q[I[:,2]]-Q[I[:,0]]); print(name,'head top %.3f'%E['head']['top'],'ear tip %.3f'%Q[:,1].max(),'turned over',int(((fl*gl).sum(1)<0).sum()),'shift %.3f'%d,'hip width %.3f -> %.3f'%tuple(2*np.abs(V[(np.abs(V[:,1]-h)<.02)&(wf>.9),0]).max() for V,h in ((P,.50),(Q,.50-drop*float(K(.5))))))
for n in ('wally','wally-lite'): go(n)
