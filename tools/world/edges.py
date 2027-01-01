"""edges.py : the sea's floor of a new place runs on into its neighbours'. A land file ends in a straight line, and where the next piece of land lies higher or lower one swam into a wall under
the water (tests/dive.mjs: "no wall under the water where one piece of land ends"). Only what lies well under the water moves, over the last 24 metres; the land and its beaches stay as they are.
    node tools/world/edges.mjs beach /tmp/edge.json       how high the ground lies on both sides, all round
    python3 tools/world/edges.py places3d/beyond/beach.land.gz /tmp/edge.json [north-,east]      after every new build of the place; only the sides named, else all four.
A side with a minus (harvest: north-,south,west,east) is never lifted out of the water: the village's beach is drawn over that border already, and Harvest's bottom rose into it as a dark strip
of wet sand with a straight edge (2 January 2027). Beside the bridge to the circuit the beach does go on over the border.
"""
import gzip,json,struct,sys; import numpy as np
p,e=sys.argv[1:3]; SIDES=sys.argv[3].split(',') if len(sys.argv)>3 else ['north','south','west','east']; b=gzip.open(p).read(); n=struct.unpack('<I',b[4:8])[0]; h=json.loads(b[8:8+n]); o=8+n; P=[]
for k,l in h['parts']: P.append([k,b[o:o+l]]); o+=l
nx,nz=h['nx'],h['nz']; r=np.frombuffer(P[0][1],np.uint8).astype(np.int64); m=nx*nz; q=(r[:m]|r[m:]<<8).reshape(nz,nx); q=np.cumsum(np.cumsum(q,0),1)&65535; Y=q*h['unit']+h['lo']; E=json.load(open(e)); sm=lambda a,c,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(c-a),0,1))
s=h['s']; ix=np.arange(nx)*s; iz=np.arange(nz)*s; R=24.; W=np.zeros((nz,nx)); D=np.zeros((nz,nx)); soft=lambda v:np.convolve(np.pad(v,3,'edge'),np.ones(7)/7,'valid')
for side,edge in (('north',Y[0]),('south',Y[-1]),('west',Y[:,0]),('east',Y[:,-1])):
    if side not in SIDES and side+'-' not in SIDES: continue
    d=np.array([v[0] for v in E[side]][:len(edge)])-edge; d=np.pad(d,(0,len(edge)-len(d)),'edge'); far=dict(north=iz[:,None],south=(iz[-1]-iz)[:,None],west=ix[None],east=(ix[-1]-ix)[None])[side]; w=1-sm(0,R,far); d=d[None] if side in('north','south') else d[:,None]; to=(edge[None] if side in('north','south') else edge[:,None])+d; D+=w*w*np.clip(to-Y,np.minimum(d,0),np.maximum(d,0)) # never past the height it is to meet: a shallow bottom beside a deep edge rose out of the sea as an islet
    W+=w*w
N=Y+(D/np.maximum(W,1e-9)*np.minimum(1,np.sqrt(W)))*(1-sm(-8.2,-6.6,Y)); LOW=np.zeros((nz,nx),bool)
for k in SIDES:
    if k.endswith('-'): LOW|=dict(north=iz[:,None]<R+6,south=(iz[-1]-iz)[:,None]<R+6,west=ix[None]<R+6,east=(ix[-1]-ix)[None]<R+6)[k[:-1]]
N=np.where(LOW&(Y<-6.55),np.minimum(N,np.maximum(Y,-7.)),N)
lo=float(N.min())-.01; Q=np.round((N-lo)/h['unit']).astype(np.int64); dd=np.diff(np.diff(Q,axis=1,prepend=0),axis=0,prepend=0)&65535; P[0][1]=np.concatenate([(dd&255).astype(np.uint8).ravel(),(dd>>8).astype(np.uint8).ravel()]).tobytes(); h['lo']=round(lo,4)
t=json.dumps(h,separators=(',',':')).encode(); t+=b' '*(-len(t)%4); open(p,'wb').write(gzip.compress(b[:4]+struct.pack('<I',len(t))+t+b''.join(v for _,v in P),9,mtime=0)); print(p,'moved at most',round(float(np.abs(N-Y).max()),2),'m, dry land moved',round(float(np.abs(N-Y)[Y>-6.6].max()),3))
