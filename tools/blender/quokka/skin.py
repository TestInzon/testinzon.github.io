"""skin.py : what body.py's child paint.py and dove.py share: reading a finished model of the game, and laying what is known at its points over its picture"""
import json,struct,gzip,numpy as np
from scipy import ndimage as ni
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
sst=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); H=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)])/255.
class Model:
    def __init__(s,f):
        b=open(f,'rb').read(); L=struct.unpack('<I',b[12:16])[0]; s.g=g=json.loads(b[20:20+L]); s.B=bytearray(b[28+L:]); s.pr=pr=g['meshes'][0]['primitives'][0]; at=pr['attributes']; s.nodes=g['nodes']; s.jn=g['skins'][0]['joints']
        s.P=s.acc(at['POSITION'])[0][:,:3]/32767*2.2; s.J=s.acc(at['JOINTS_0'])[0]; W=s.acc(at['WEIGHTS_0'])[0]/255.; s.W=W/W.sum(1,keepdims=True); s.I=s.acc(pr['indices'])[0].reshape(-1,3).astype(int); s.U=s.acc(at['TEXCOORD_0'])[0][:,:2]/65535.
        s.par={c:i for i,nd in enumerate(s.nodes) for c in nd.get('children',[])}; s.nm=[s.nodes[i]['name'] for i in s.jn]; s.X={k:s.at(i) for k,i in zip(s.nm,s.jn)}
        s.inv=np.unique(np.round(s.P*5e4).astype(int),axis=0,return_inverse=True)[1].ravel(); T=s.inv[s.I]; e=np.r_[T[:,:2],T[:,1:]]; s.lab=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(s.inv.max()+1,)*2),directed=False)[1][s.inv]
    def acc(s,i):
        a=s.g['accessors'][i]; v=s.g['bufferViews'][a['bufferView']]; T={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5126:'<f4'}[a['componentType']]; w={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]; st=(v.get('byteStride') or w*np.dtype(T).itemsize)//np.dtype(T).itemsize
        return np.frombuffer(bytes(s.B),T,a['count']*st,v['byteOffset']).reshape(-1,st),v['byteOffset']
    def at(s,i): t=np.array(s.nodes[i].get('translation',[0,0,0]),float); return t+(s.at(s.par[i]) if i in s.par else 0)
    def w(s,*b): return sum(((s.J==s.nm.index(x))*s.W).sum(1) for x in b)
    def normals(s,Q):
        f=np.cross(Q[s.I[:,1]]-Q[s.I[:,0]],Q[s.I[:,2]]-Q[s.I[:,0]]); n=np.zeros((s.inv.max()+1,3)); [np.add.at(n,s.inv[s.I[:,k]],f) for k in range(3)]; return (n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12))[s.inv]
    def write(s,f,Q,N,new):
        """the same model with its points at Q and its bones at new"""
        at=s.pr['attributes']; pq,po=s.acc(at['POSITION']); pq=pq.copy(); q=np.round(Q/2.2*32767).astype('<i2'); pq[:,:3]=q; s.B[po:po+pq.nbytes]=pq.tobytes(); nq,no=s.acc(at['NORMAL']); nq=nq.copy(); nq[:,:3]=np.round(N*127); s.B[no:no+nq.nbytes]=nq.tobytes(); a=s.g['accessors'][at['POSITION']]; a['min'],a['max']=q.min(0).tolist(),q.max(0).tolist()
        for x,k in zip(s.jn,s.nm): p=s.par.get(x); s.nodes[x]['translation']=[round(float(t),5) for t in new[k]-(new[s.nodes[p]['name']] if p is not None else 0)]
        ib,o=s.acc(s.g['skins'][0]['inverseBindMatrices']); ib=ib.copy()
        for i,k in enumerate(s.nm): ib[i,12:15]=-new[k]
        s.B[o:o+ib.nbytes]=ib.astype('<f4').tobytes(); js=json.dumps(s.g,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); r=struct.pack('<III',0x46546C67,2,28+len(js)+len(s.B))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(s.B),0x004E4942)+bytes(s.B); open(f,'wb').write(r); open(f+'.gz','wb').write(gzip.compress(r,9,mtime=0))
def lay(U,I,A,tex):
    """the numbers A of every point, spread over the picture tex; also where the picture is really used, and the picture with its gaps filled"""
    h,w=tex.shape[:2]; U=U*[w,h]-.5; out=np.zeros((h,w,A.shape[1])); got=np.zeros((h,w),bool)
    for t in I:
        u=U[t]; a,b=np.floor(u.min(0)-1).astype(int),np.ceil(u.max(0)+1).astype(int); a=np.maximum(a,0); b=np.minimum(b,[w-1,h-1]); X,Y=np.meshgrid(np.arange(a[0],b[0]+1),np.arange(a[1],b[1]+1)); d=(u[1,1]-u[2,1])*(u[0,0]-u[2,0])+(u[2,0]-u[1,0])*(u[0,1]-u[2,1])
        if abs(d)<1e-9 or X.size==0: continue
        l0=((u[1,1]-u[2,1])*(X-u[2,0])+(u[2,0]-u[1,0])*(Y-u[2,1]))/d; l1=((u[2,1]-u[0,1])*(X-u[2,0])+(u[0,0]-u[2,0])*(Y-u[2,1]))/d; l2=1-l0-l1; e=-.02; k=(l0>=e)&(l1>=e)&(l2>=e)
        out[Y[k],X[k]]=l0[k][:,None]*A[t[0]]+l1[k][:,None]*A[t[1]]+l2[k][:,None]*A[t[2]]; got[Y[k],X[k]]=True
    ix=ni.distance_transform_edt(~got,return_indices=True)[1]; return out[ix[0],ix[1]],got,tex[ix[0],ix[1]]
