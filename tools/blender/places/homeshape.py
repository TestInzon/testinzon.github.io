"""homeshape.py : the painted houses' own shapes (places3d/homes.gz, tools/painted/homes.py), for whoever plans or bakes the village: plan(kind) says where one walks on them, shape(kind, fineness 1 to 3) gives
points and faces, so that their shade lies on the ground and the grass keeps out of them"""
import os,json,gzip,struct,numpy as np
P=os.path.join(os.environ.get('SITE') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..'),'places3d','homes.gz'); raw=gzip.open(P).read(); n_=struct.unpack('<I',raw[4:8])[0]; HEAD=json.loads(raw[8:8+n_]); B=raw[8+n_:]; PLAN=HEAD['plan']
def shape(kind,l=2):
    m=HEAD['models'][kind]['lods'][l-1]; n,t,at=m['n'],m['t'],m['at']; q=np.cumsum(np.frombuffer(B,'<u2',n*3,at).reshape(3,n).astype(np.int64),1)&65535; V=q.T*np.array(m['s'])+np.array(m['lo'])
    F=np.cumsum(np.frombuffer(B,'<u2',t*3,at+n*27).astype(np.int64)); F=(F&65535 if n<65536 else F).reshape(t,3); return V,F
