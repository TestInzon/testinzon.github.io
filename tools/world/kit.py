"""kit.py: what every piece of open land is made with (homeland.py, later the other places). No Blender: a land is one height for each step of a
grid, one picture that lies on it, and a list of what stands there. What is drawn and what is walked on are the same numbers, so nobody is ever stopped by
something that isn't seen (the owner, 29 Dec 2026: "there's more invisible walls")."""
import numpy as np, math, json, gzip, struct, os, re
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, map_coordinates
ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')); TAU=math.pi*2
lin=lambda v:np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4); srgb=lambda v:np.where(v<=.0031308,v*12.92,1.055*np.maximum(v,0)**(1/2.4)-.055)
def hexc(c): return lin(np.array([int(c[i:i+2],16)/255 for i in (1,3,5)]))
def smooth(a,b,x): k=np.clip((x-a)/(b-a),0,1); return k*k*(3-2*k)
_G=np.random.default_rng(5).random((64,64))
def noise(x,y): # the same soft hills as tools/blender/places/world.py: the lands meet without a step
    x,y=np.asarray(x,float),np.asarray(y,float); i,j=np.floor(x).astype(int),np.floor(y).astype(int); u,v=x-i,y-j; u,v=u*u*(3-2*u),v*v*(3-2*v); g=lambda a,b:_G[a%64,b%64]
    return ((g(i,j)*(1-u)+g(i+1,j)*u)*(1-v)+(g(i,j+1)*(1-u)+g(i+1,j+1)*u)*v)*2-1
def fbm(x,y,n=4,k=.5):
    o=0;a=1;s=0
    for i in range(n): o=o+a*noise(x*2**i+17.3*i,y*2**i-9.1*i); s+=a; a*=k
    return o/s
def curve(P,step=1.): # a line through these points, evenly spaced
    P=[np.array(p,float) for p in P]; o=[]
    for i in range(len(P)-1):
        a,b,c,d=P[max(0,i-1)],P[i],P[i+1],P[min(len(P)-1,i+2)]
        for s in range(24): t=s/24; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return even(np.array(o+[P[-1]]),step)
def even(L,step=1.):
    s=np.concatenate([[0],np.cumsum(np.hypot(*(np.diff(L[:,:2],axis=0).T)))]); n=max(2,int(round(s[-1]/step))+1); t=np.linspace(0,s[-1],n); return np.stack([np.interp(t,s,L[:,k]) for k in range(L.shape[1])],1)
class Line: # a road, a path, a river: how far from it, and what it carries there (height, half its width)
    def __init__(s,L): s.L=np.asarray(L,float); s.t=cKDTree(s.L[:,:2]); d=np.gradient(s.L[:,:2],axis=0); s.d=d/np.maximum(np.hypot(*d.T),1e-9)[:,None]
    def near(s,x,z,far=60.): # distance, side (+ right of the way it runs), place on it
        x,z=np.asarray(x,float),np.asarray(z,float); q=np.stack([x.ravel(),z.ravel()],1); d,i=s.t.query(q,distance_upper_bound=far); ok=np.isfinite(d); i=np.where(ok,i,0); v=q-s.L[i,:2]; T=s.d[i]; al=np.sum(v*T,1); sd=v[:,1]*T[:,0]-v[:,0]*T[:,1]
        e=np.clip(i+al,0,len(s.L)-1); d=np.where(ok,np.where((e>0)&(e<len(s.L)-1),np.abs(sd),d),far*2); return d.reshape(x.shape),sd.reshape(x.shape),e.reshape(x.shape)
    def at(s,e,k): return np.interp(e,np.arange(len(s.L)),s.L[:,k])
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def village_edge(r0=106.,r1=113.,n=72): # the colours of the village's own ground at its rim, by day and by night, for each direction (square.w3d, see read() in impostor-3d/world.js)
    B=open(ROOT+'/places3d/square.w3d','rb').read(); m=struct.unpack('<I',B[4:8])[0]; H=json.loads(B[8:8+m]); at=8+m; fine,tint=H['fine']; X=[];D=[];N=[];b=np.frombuffer(B,np.uint8)
    for p in H['parts']:
        name,nv,nf,core,scale,mid=p[:6]; q=b[at:at+3*nv].astype(np.int64)+(b[at+3*nv:at+6*nv].astype(np.int64)<<8); pos=np.stack([(np.cumsum(q[k*nv:(k+1)*nv])+32768)%65536-32768 for k in range(3)],1)/scale+np.array(mid); at+=nv*6
        def tone(a): g=np.cumsum(b[a:a+nv].astype(int))&255; r=(np.cumsum(b[a+nv:a+2*nv].astype(int))+128)%256-128; l=(np.cumsum(b[a+2*nv:a+3*nv].astype(int))+128)%256-128; v=g*fine; return np.stack([v+r*tint,v,v+l*tint],1)/255
        ni,da=tone(at),tone(at+3*nv); at+=7*nv+nf*6
        if re.match('bare',name): X.append(pos); D.append(da**2); N.append(ni**2)
    X,D,N=map(np.concatenate,(X,D,N)); r=np.hypot(X[:,0],X[:,2]); k=(r>r0)&(r<r1); X,D,N=X[k],D[k],N[k]; k=D[:,1]>D[:,0]*1.18; X,D,N=X[k],D[k],N[k]; a=(np.arctan2(X[:,2],X[:,0])/TAU*n)%n; o=np.zeros((n,6)); 
    for i in range(n): w=np.exp(-(((a-i+n/2)%n-n/2)/1.3)**2); o[i,:3]=(w[:,None]*D).sum(0)/w.sum(); o[i,3:]=(w[:,None]*N).sum(0)/w.sum()
    return o,H
def village_ground(c=.5,half=125): # how high the village's own ground lies as it is drawn, a step of c metres, -99 where it has ended: the land has to meet it exactly
    n=int(2*half/c)+1; Y=np.full((n,n),-99.); 
    for f in ('square','square-park','square-far'):
        B=open(ROOT+'/places3d/'+f+'.w3d','rb').read(); m=struct.unpack('<I',B[4:8])[0]; H=json.loads(B[8:8+m]); at=8+m; b=np.frombuffer(B,np.uint8)
        for p in H['parts']:
            name,nv,nf,core,scale,mid=p[:6]; away=p[6] if len(p)>6 and p[6] else None; q=b[at:at+3*nv].astype(np.int64)+(b[at+3*nv:at+6*nv].astype(np.int64)<<8); pos=np.stack([(np.cumsum(q[k*nv:(k+1)*nv])+32768)%65536-32768 for k in range(3)],1)/scale+np.array(mid); at+=nv*13; fi=at; at+=nf*6
            if not re.match('bare|ground',name): continue
            M=nf*3; h=b[fi:fi+M].astype(np.int64)|(b[fi+M:fi+2*M].astype(np.int64)<<8); base=(away[0][0]*3 if away else M); h=h[:base]; top=np.concatenate([[0],np.cumsum(h==0)[:-1]]); I=(top-h).reshape(-1,3); T=pos[I]; r=np.hypot(T[:,:,0],T[:,:,2]).max(1); T=T[r>84]
            for A,D,E in T:
                d=(D[0]-A[0])*(E[2]-A[2])-(E[0]-A[0])*(D[2]-A[2])
                if abs(d)<1e-9: continue
                x0,x1=min(A[0],D[0],E[0]),max(A[0],D[0],E[0]); z0,z1=min(A[2],D[2],E[2]),max(A[2],D[2],E[2]); i=np.arange(max(0,math.ceil((x0+half)/c)),min(n-1,math.floor((x1+half)/c))+1); j=np.arange(max(0,math.ceil((z0+half)/c)),min(n-1,math.floor((z1+half)/c))+1)
                if not len(i) or not len(j): continue
                X,Z=np.meshgrid(i*c-half,j*c-half); u=((X-A[0])*(E[2]-A[2])-(E[0]-A[0])*(Z-A[2]))/d; v=((D[0]-A[0])*(Z-A[2])-(X-A[0])*(D[2]-A[2]))/d; ok=(u>-1e-6)&(v>-1e-6)&(u+v<1.000001); y=A[1]+(D[1]-A[1])*u+(E[1]-A[1])*v; W=Y[j[0]:j[-1]+1,i[0]:i[-1]+1]; W[ok&(y>W)]=y[ok&(y>W)]
    return Y,c,half
def write(out,head,parts): # parts: [(name, array)]; heights go as the difference of differences, two planes of bytes
    H=dict(head); H['parts']=[[n,len(a)] for n,a in parts]; q=json.dumps(H,separators=(',',':')).encode(); q+=b' '*(-len(q)%4); b=b'L1  '+struct.pack('<I',len(q))+q+b''.join(a.tobytes() for n,a in parts); open(out+'.gz','wb').write(gzip.compress(b,9,mtime=0)); return len(b),os.path.getsize(out+'.gz')
# ---------- where a bridge ends on a land: the path is as wide as the bridge there and runs right up to it, over the beach too, and the ground is level across, or a corner of the first plank lay under the sand (30 Dec 2026) ----------
ENDS=[(-30.2,161.8,-.7572),(-41.41,167.0,2.1237),(-55.89,175.94,-1.0179),(-70.76,184.26,2.0464),(-84.10,191.14,-1.0952),(-34.02,256.52,1.6608+math.pi),(12.7,252.32,1.6608),(248.15,182.33,2.6238),(229.97,214.24,2.6238+math.pi)] # x, z, the way one leaves the bridge
def ends_(x,z): # 1 where a bridge ends and four metres on, 0 from nine on: along the way one leaves it
    k=np.zeros(np.shape(x))
    for a,b,q in ENDS: u,v=x-a,z-b; l=u*math.sin(q)+v*math.cos(q); k=np.maximum(k,smooth(9,4,l)*smooth(-2.5,-1.5,l)*smooth(7,5,np.abs(u*math.cos(q)-v*math.sin(q))))
    return k
def flush(x,z,y,at): # level across at the bridge's end; at(x, z) says how high the land is, nothing where it is another land's end
    for a,b,q in ENDS:
        h=np.hypot(x-a,z-b)
        if np.min(h)<6 and at(a,b) is not None: k=1-smooth(2.7,5.5,h); y=y*(1-k)+at(a,b)*k
    return y
# the strait between the village's south beach and the first islet: deep enough for a boat under the tall bridge (world-beyond.js, TALL), so that one sails round to the lake. Both lands lie there, both are cut alike
STRAIT=[(26,172),(6,163),(-5,155),(-16,149.6),(-29,148.6),(-42,148.8),(-58,145),(-80,141)]
def strait(x,z,y):
    x,z=np.asarray(x,float),np.asarray(z,float); d=np.full(np.shape(x),1e9)
    for (a,b),(p,q) in zip(STRAIT[:-1],STRAIT[1:]): t=np.clip(((x-a)*(p-a)+(z-b)*(q-b))/((p-a)**2+(q-b)**2),0,1); d=np.minimum(d,np.hypot(x-a-t*(p-a),z-b-t*(q-b)))
    k=np.exp(-(d/5.4)**4); return np.minimum(y,y*(1-k)-8.5*k)
