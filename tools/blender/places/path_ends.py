"""path_ends.py [SITE] [--again] [--look]: a garden path runs out into the road it comes to, and no blade of grass shows between a road and its round corners. After paths_round.py and apron.py, before stones_apart.py; then tests/path-ends.mjs.
   Seen in the pictures of every screen (2 Jan 2027): a garden path of trodden earth ended as a flap that stood up over the road, in a shade of its own; along the road's rim ran a thin green line, where the road's edge dips
   into the grass and the corner laid beside it began only behind that; and a few of those corners had the grey of the stepping stones they lie beside.
   Nothing is added and no face changes: the points near a road move, in and a finger down (the path's end) or in and onto it (the corners). `ends` in the file's head says that it was done. No Blender needed, a minute."""
import sys,os,json,struct,gzip,math; H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H,os.path.dirname(H)]
import numpy as np
src=open(os.path.join(H,'paths.py')).read(); __name__='paths'; exec(src[src.index('import numpy'):src.index("if __name__=='__main__'")])
def colours(B,nv): return np.stack([(np.cumsum(B[(6+k)*nv:(7+k)*nv].astype(np.int64))%256 if k%3==0 else (np.cumsum(B[(6+k)*nv:(7+k)*nv].astype(np.int64))+128)%256-128) for k in range(6)],1)
def hang(X,T): # what hangs together; points in one place are one
    _,w=np.unique(np.round(X*500).astype(np.int64),axis=0,return_inverse=True); w=w.ravel(); up=np.arange(w.max()+1); F=w[T]
    while len(F):
        was=up.copy(); m=up[F].min(1); [np.minimum.at(up,F[:,j],m) for j in range(3)]; up=up[up]
        if (was==up).all(): break
    return up[w]
class Roads: # how deep inside a road a point lies, and which way is further in
    def __init__(s,W): s.L=[(Line(P),hw) for hw,P in W]
    def of(s,Q):
        best=np.full(len(Q),-99.); way=np.zeros((len(Q),2))
        for L,hw in s.L:
            q,d,D=L.of(Q); k=hw-D; c=L.at(np.clip(q,0,L.S[-1]),0*d)-Q; c/=np.maximum(1e-6,np.hypot(*c.T))[:,None]; m=k>best; best[m]=k[m]; way[m]=c[m]
        return best,way
class Tone(Lie): # the road as it lies, and its colour at any spot, by its own triangles: a house's shade that falls across it goes on over whatever is laid beside it
    def __init__(s): super().__init__(); s.c=[]
    def paint(s): s.C=np.concatenate(s.c)[np.abs(s.w0)>1e-9]
    def ready(s): T=np.concatenate(s.t); a,b,c=T[:,0],T[:,1],T[:,2]; s.w0=(b[:,2]-c[:,2])*(a[:,0]-c[:,0])+(c[:,0]-b[:,0])*(a[:,2]-c[:,2]); super().ready(); s.paint(); return s
    def tone(s,x,z):
        L=s.net.get((int(x//2),int(z//2)))
        if not L: return None
        L=np.array(L); a,b,c=s.T[L,0],s.T[L,1],s.T[L,2]; w=s.w[L]; u=((b[:,2]-c[:,2])*(x-c[:,0])+(c[:,0]-b[:,0])*(z-c[:,2]))/w; v=((c[:,2]-a[:,2])*(x-c[:,0])+(a[:,0]-c[:,0])*(z-c[:,2]))/w; k=np.nonzero((u>-1e-6)&(v>-1e-6)&(u+v<1+1e-6))[0]
        if not len(k): return None
        y=(u*a[:,1]+v*b[:,1]+(1-u-v)*c[:,1])[k]; i=k[y.argmax()]; return np.array([u[i],v[i],1-u[i]-v[i]])@s.C[L[i]]
def run(site,f,look=False,again=False):
    p=os.path.join(site,'places3d',f+'.w3d'); buf=open(p,'rb').read(); n=struct.unpack('<I',buf[4:8])[0]; h=json.loads(buf[8:8+n]); body=bytearray(buf[8+n:]); assert h.get('ways'),'paths.py first'
    if h.get('ends') and not (look or again): print(f,'done before'); return
    fine,tint=h['fine']; at=0; PT=[]; R=Roads(h['ways']); G=[[(l[i],l[i+1]) for i in range(1,len(l),2)] for l in h['garden']]; GL=[Line(g) for g in G if len(g)>1]
    for part in h['parts']:
        name,nv,nf,core,scale,mid=part[:6]; a0=at; B=np.frombuffer(bytes(body[at:at+nv*13+nf*6]),np.uint8); at+=nv*13+nf*6
        if name.startswith('bare'): T,b=faces(B,nv,nf,part[6] if len(part)>6 else None); X=points(B,nv,scale,mid); PT.append(dict(name=name,a0=a0,nv=nv,scale=scale,mid=mid,X=X,T=T[:b],C=colours(B,nv),own=hang(X,T[:b]),was=X.copy()))
    def rgb(C): return C[:,3]*fine+C[:,4]*tint,C[:,3]*fine,C[:,3]*fine+C[:,5]*tint
    small=[]; corner=[]; road=Tone(); pts=[]; tone=[]
    for P in PT:
        if P['name'] in ('bare8','bare9'): corner.append(P) if P['name']=='bare8' else None; continue
        X,T=P['X'],P['T']; r,g,bl=rgb(P['C']); earth=(r>=g*.94)&(g>24)&(np.hypot(X[:,0],X[:,2])>19); deep,_=R.of(X[:,[0,2]]); k=earth[T].all(1); q=X[T]; c=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]); k&=c[:,1]>.8*np.linalg.norm(c,axis=1); mine=np.zeros(len(X),bool)
        for g_ in np.unique(P['own'][T[k].ravel()]):
            v=np.nonzero(P['own']==g_)[0]; x=X[v][:,[0,2]]
            span=np.hypot(*np.ptp(x,0))
            if span<1.25: k&=~(P['own'][T[:,0]]==g_); continue # a stepping stone
            if len(v)>260 or earth[v].mean()<.8: continue
            if len(v)>260 or not GL: continue
            D=np.stack([L.of(x)[2] for L in GL]) # two houses' paths may have grown together
            if D.min(0).max()<1.35: small.append((P,v)); mine[v]=True
        m=k&~mine[T].any(1)&(deep[T]>-.45).all(1); road.add(X[T[m]]); road.c.append(P['C'][T[m]].astype(float)); u=np.unique(T[m]); pts.append(X[u]); tone.append(P['C'][u])
    road.ready(); pts=np.concatenate(pts); tone=np.concatenate(tone); deep_,_=R.of(pts[:,[0,2]]); k=deep_>.25; pts,tone=pts[k],tone[k]
    def like(q,way=None,d=0):
        if way is not None:
            for e in (.0,.15,.3): # right there, or a step further in
                c=road.tone(*(q+way*max(0,.12-d+e if d<.12 else e)))
                if c is not None: return c
        D=np.hypot(pts[:,0]-q[0],pts[:,2]-q[1]); i=np.argsort(D)[:5]; w=1/(D[i]+.15); return (tone[i]*w[:,None]).sum(0)/w.sum()
    stood=[]; n1=n2=n3=0
    for P,v in small:
        x=P['X'][v][:,[0,2]]; d,w=R.of(x); k=d>-.05; E=min(GL,key=lambda L:float(L.of(x)[2].mean())); E=Line(np.concatenate([E.P,[E.P[-1]+E.T[-1]*2]]))
        def out(q,m): _,s_,D=E.of(q[None]); c=E.at(_,0*_)[0]; e=q-c; return e/max(1e-6,np.hypot(*e))*m*min(1,np.hypot(*e)/.3)
        if not k.any() : continue
        if look:
            y=np.array([road.y(*q) for q in x[d>.3]]); y=P['X'][v[d>.3],1][y>-90]-y[y>-90]; stood+=[(round(float(a),3),)+tuple(x[d>.3][0].round(1)) for a in ([y.max()] if len(y) else [])]; continue
        for i,dd,ww,q in zip(v[k],d[k],w[k],x[k]):
            q2=q+ww*(max(.58,dd+.3)-dd); q2+=out(q2,.20); y=road.y(*q2); 
            if y<-90: continue
            P['X'][i]=[q2[0],y-.075,q2[1]]; P['C'][i]=np.round(like(q2,ww,1)); n1+=1
        for i,dd,ww,q in zip(v[~k],d[~k],w[~k],x[~k]): # the step before it is a little wider, so that it meets the corners on both sides
            if dd>-.75: q2=q+out(q,.12); P['X'][i,0]=q2[0]; P['X'][i,2]=q2[1]; P['C'][i]=np.round(P['C'][i]*.5+like(q,ww,dd)*.5)
    for P,v in ([] if look else small): # where a road rises or lies aslant: lower still, till nothing of the end stands over it
        t=P['T'][np.isin(P['T'][:,0],v)]; D,_=R.of(P['X'][:,[0,2]][v]); deep={int(i):d for i,d in zip(v,D)}
        if D.max()<.1: continue
        for turn in range(8):
            much={}
            for f_ in t:
                if max(deep[int(i)] for i in f_)<.1: continue
                Q=BARY@P['X'][f_]; d_,_=R.of(Q[:,[0,2]])
                for u,q,dd in zip(BARY,Q,d_):
                    if dd<.28: continue
                    y=road.y(q[0],q[2]); up=q[1]-y-.02
                    if y>-90 and .0<up<.6:
                        for i,uu in zip(f_,u):
                            if deep[int(i)]>-.35 and uu>.05: much[int(i)]=max(much.get(int(i),0),up)
            if not much: break
            for i,m in much.items(): P['X'][i,1]-=m*1.1
    for P in corner:
        x=P['X'][:,[0,2]]; d,w=R.of(x); k=(d>-.03)&(d<.30)
        if look: continue
        P['X'][(d<0)&(np.min([L.of(x)[2] for L in GL],0)<.42),1]-=.05 # under the garden path, not over it
        for i in np.nonzero(k)[0]:
            q2=x[i]+w[i]*(.44-d[i]); y=road.y(*q2)
            if y<-90: continue
            P['X'][i]=[q2[0],y+.006,q2[1]]; P['C'][i]=np.round(like(q2,w[i],1)); n2+=1
        for i in np.nonzero((d>-2.5)&~k&(np.hypot(x[:,0],x[:,1])>20))[0]: P['C'][i]=np.round(like(x[i],w[i],d[i])*min(1,max(0,d[i]+2.5)/1.5)+P['C'][i]*(1-min(1,max(0,d[i]+2.5)/1.5))); n3+=1
    if look: stood.sort(reverse=True); print(f,len(small),'garden paths of earth; how high the ends stand over the road:',stood[:6]); return stood
    for P in PT:
        nv,a0=P['nv'],P['a0']; Q=np.round((P['X']-np.array(P['mid']))*P['scale']).astype(np.int64); old=np.round((P['was']-np.array(P['mid']))*P['scale']).astype(np.int64); assert abs(Q).max()<32768,P['name']
        e=np.diff(Q,axis=0,prepend=0)%65536; body[a0:a0+6*nv]=b''.join((e[:,k]&255).astype(np.uint8).tobytes() for k in range(3))+b''.join((e[:,k]>>8).astype(np.uint8).tobytes() for k in range(3))
        body[a0+6*nv:a0+12*nv]=b''.join((np.diff(P['C'][:,k],prepend=0)%256).astype(np.uint8).tobytes() for k in range(6))
    h['ends']=1; H_=json.dumps(h,separators=(',',':')).encode(); H_+=b' '*((-len(H_)-8)%4); data=buf[:4]+struct.pack('<I',len(H_))+H_+bytes(body); open(p,'wb').write(data); open(p+'.gz','wb').write(gzip.compress(data,9,mtime=0)); print(f,len(small),'garden paths of earth,',n1,'points of their ends,',n2,'points of the corners,',n3,'recoloured')
if sys.argv[0].endswith('path_ends.py'):
    site=[a for a in sys.argv[1:] if a[:2]!='--']; site=site[0] if site else os.path.join(H,'../../..')
    for f in ('square','square-light'): run(site,f,'--look' in sys.argv,'--again' in sys.argv)
