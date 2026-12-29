"""out.py OUTDIR [name-piece ...] : the accessories as files for the game: ID-PIECE.w3d.gz (and -lite for phones and races; the plain .w3d for
browsers that can't unsqueeze). A header (json), then points in 1/4000, ways the surface looks, ink, how open to the sky, whose skin it follows, faces."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.realpath(__file__)))
from wk import *
import gzip
def corners(V,F,soft):
    """a way the surface looks for every corner of every face: smooth, but crisp over edges sharper than `soft` degrees"""
    q=np.cross(V[F[:,2]]-V[F[:,0]],V[F[:,3]]-V[F[:,1]]); fn=nrm(q); m=F.ravel(); k=np.round(V*2e4).astype(np.int64); _,w=np.unique(k,axis=0,return_inverse=True); w=w.ravel()[m]; f=np.repeat(np.arange(len(F)),4); o=np.argsort(w,kind='stable'); b=np.r_[0,np.where(np.diff(w[o]))[0]+1,len(o)]; N=np.zeros((len(m),3)); c=math.cos(soft*D)
    size=np.diff(b)
    for s in np.unique(size):      # corners that meet in one point, all points with the same number of them at once
        i=o[b[:-1][size==s][:,None]+np.arange(s)]; g=fn[f[i]]; a=q[f[i]]; ok=(np.einsum('nik,njk->nij',g,g)>=c); N[i.ravel()]=np.einsum('nij,njk->nik',ok.astype(float),a).reshape(-1,3)
    return nrm(N).reshape(len(F),4,3),fn
def gather(K):
    """all parts as one: triangles of corners (P, N, ink number, J, W, and which moving part each belongs to: throne.py)"""
    moves=list(dict.fromkeys(p.get('part') for p in K.parts))
    names=[n for n in K.inks if any((p['ink']==n).any() for p in K.parts)]; num={n:i for i,n in enumerate(names)}; b=K.b; P=[];N=[];I=[];J=[];W=[];O=[]; tree=cKDTree(b.g['P'])
    for p in K.parts:
        V,F=p['V'],p['F']; cn,_=corners(V,F,p['soft']); T=np.r_[np.c_[np.zeros(len(F),int),np.ones(len(F),int),np.full(len(F),2)],np.c_[np.zeros(len(F),int),np.full(len(F),2),np.full(len(F),3)]]; fi=np.tile(np.arange(len(F)),2); ik=np.array([num[x] for x in p['ink']])[fi]; ci=F[fi[:,None],T]; A=V[ci]; ar=np.linalg.norm(np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]),axis=1); ok=ar>1e-9
        P.append(A[ok]); N.append(cn[fi[:,None],T][ok]); I.append(np.repeat(ik[ok][:,None],3,1)); O.append(np.full((ok.sum(),3),moves.index(p.get('part'))))
        if K.bone=='skin':
            if 'J' in p: J.append(p['J'][ci][ok]); W.append(p['W'][ci][ok])
            else:
                fo=p['follow']; at=np.full(len(V),tree.query(np.asarray(fo,float))[1]) if fo is not None and not isinstance(fo,str) else tree.query(V)[1]; J.append(b.g['J'][at][ci][ok]); W.append(b.g['W'][at][ci][ok])
    o=dict(P=np.concatenate(P),N=np.concatenate(N),I=np.concatenate(I),O=np.concatenate(O),moves=moves,names=names); 
    if J: o['J'],o['W']=np.concatenate(J),np.concatenate(W)
    if J and b.n in ('sunny','kiki','maggie'):      # a wing lies along the side: cloth without sleeves must not go up with it, so it follows the nearest skin of the body
        w=np.array([x.startswith(('arm','fore','hand','fan')) for x in b.bones]); a=(o['W']*w[o['J']]).sum(-1); g=np.where((b.g['W']*w[b.g['J']]).sum(1)<.02)[0]; k=a>.02; at=g[cKDTree(b.g['P'][g]).query(o['P'][k])[1]]; o['J']=o['J'].copy(); o['W']=o['W'].copy(); o['J'][k]=b.g['J'][at]; o['W'][k]=b.g['W'][at]
    return o
def sky(P,N,tris,body,n=28,far=.45):
    """how open each point is: rays into the half above it against the accessory itself and the body"""
    own=BVHTree.FromPolygons(tris.reshape(-1,3).tolist(),np.arange(len(tris)*3).reshape(-1,3).tolist()); r=np.random.default_rng(3); a=np.arange(n)*2.39996; z=1-(np.arange(n)+.5)/n; h=np.stack([np.cos(a)*np.sqrt(1-z*z),np.sin(a)*np.sqrt(1-z*z),z],1); o=np.zeros(len(P)); w=z/z.sum()
    for i in range(len(P)):
        q=N[i]; u=np.cross(q,[.3,.9,.2] if abs(q[1])<.9 else [1,0,0]); u/=np.linalg.norm(u); v=np.cross(q,u); st=Vector(P[i]+q*.004); s=0.
        for k in range(n):
            d=Vector(u*h[k,0]+v*h[k,1]+q*h[k,2]); t=own.ray_cast(st,d,far)[3]; t2=body.ray_cast(st,d,far)[3]; t=min(t if t is not None else far,t2 if t2 is not None else far); s+=w[k]*(t/far)**.5
        o[i]=s
    return o
def calm(o,P,N,ok,r=.055,k=40):
    """cloth: the shade of a place is that of the cloth round it, so a single ray that hits or misses leaves no spot"""
    if not ok.any(): return o
    i=np.where(ok)[0]; t=cKDTree(P[i]); d,j=t.query(P[i],k=min(k,len(i)),distance_upper_bound=3*r); far=~np.isfinite(d); j=np.where(far,0,j); w=np.where(far,0,np.exp(-(d/r)**2))*(np.einsum('ij,ikj->ik',N[i],N[i][j])>.4); o=o.copy(); o[i]=(w*o[i][j]).sum(1)/np.maximum(w.sum(1),1e-9); return o
def still(b):
    """the body without its arms: they hang on it here and move in the game, so they throw no shade that stays"""
    if not hasattr(b,'_still'): a=np.array([x.startswith(('arm','fore','hand','fan','finger','thumb')) for x in b.bones]); w=(b.g['W']*a[b.g['J']]).sum(1); T=np.asarray(b.g['F'] if 'F' in b.g else b.T); b._still=BVHTree.FromPolygons(b.g['P'].tolist(),T[(w[T]<.5).all(1)].tolist())
    return b._still
def walk(f):
    E={}; n=len(f)
    for i,t in enumerate(f):
        for k in range(3): E.setdefault((min(t[k],t[k-1]),max(t[k],t[k-1])),[]).append(i)
    seen=np.zeros(n,bool); out=[]
    for s0 in range(n):
        st=[(s0,0)]
        while st:
            i,r=st.pop()
            if seen[i]: continue
            seen[i]=True; t=f[i]; t=(t[r],t[(r+1)%3],t[(r+2)%3]); out.append(t)
            for a,b in ((t[2],t[0]),(t[1],t[2])):
                for j in E[(min(a,b),max(a,b))]:
                    if not seen[j]: q=list(f[j]); st.append((j,q.index(b)))
    return np.array(out,np.int32)
delta=lambda a,t:np.diff(np.asarray(a,np.int64),axis=0,prepend=np.zeros((1,)+np.shape(a)[1:],np.int64)).astype(t)
def planes(a): b=a.astype(a.dtype.newbyteorder('<')).tobytes(); return np.frombuffer(b,np.uint8).reshape(-1,a.dtype.itemsize).T.tobytes()
def octa(n):
    n=n/np.abs(n).sum(1,keepdims=True); x,y=n[:,0],n[:,1]; m=n[:,2]<0; X=np.where(m,(1-np.abs(y))*np.where(x>=0,1,-1),x); Y=np.where(m,(1-np.abs(x))*np.where(y>=0,1,-1),y); return np.round(np.c_[X,Y]*127).astype(int)
def write(K,path,more=None):
    """more: what else the header says"""
    g=gather(K); P,N,I=g['P'].reshape(-1,3),g['N'].reshape(-1,3),g['I'].ravel(); O=g['O'].ravel(); q=np.round(P*4000).astype(int); on=octa(N); key=np.c_[q,on//3,I,O]; _,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); T=inv.ravel().reshape(-1,3); T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]; see=np.array([K.inks[x][1]=='clear' for x in g['names']])[I[ix][T[:,0]]]; of=O[ix][T[:,0]]; F=np.concatenate([walk(t) for t in [T[~see&(of==m)] for m in range(len(g['moves']))]+[T[see]] if len(t)]); solid=int((~see).sum())      # what one can see through comes last
   
    seen=np.full(len(ix),-1); o=[]
    for v in F.ravel():
        if seen[v]<0: seen[v]=len(o); o.append(v)
    o=ix[np.array(o)]; F=seen[F]; h=np.empty(F.size,int); top=0
    for i,v in enumerate(F.ravel()):
        h[i]=top-v
        if v==top: top+=1
    if len(g['moves'])>1: po,fo=O[o],O[o][F[:,0]]; more={**(more or {}),'parts':[[n,int(np.argmax(po==m)),int((po==m).sum()),int(np.argmax(fo==m)),int((fo==m).sum())] for m,n in enumerate(g['moves'])]}; assert (np.diff(po)>=0).all() and (np.diff(fo)>=0).all()
    sk=sky(P[o],N[o],P[F.ravel()*0+o[F.ravel()]].reshape(-1,3,3),(still(K.b) if K.bone=='skin' else K.b.whole) if K.crest is None and len(g['moves'])==1 else BVHTree.FromPolygons([(9,9,9),(9,9.1,9),(9.1,9,9)],[(0,1,2)]) if K.crest is None else K.b.pressed(K.crest)); sk=calm(sk,P[o],N[o],np.array([K.inks[x][1] in('cloth','linen','knit') for x in g['names']])[I[o]]) if K.bone=='skin' else sk; head=dict(v=1,**(more or {}),bone=K.bone,**({} if K.crest is None else dict(crest=K.crest)),**({} if not K.thick else dict(thick=K.thick)),**({'clear':solid} if see.any() else {}),inks=[[K.inks[n][0],K.inks[n][1],int(K.inks[n][2])] for n in g['names']],n=[len(o),len(F)]); B=[planes(delta(q[o],np.int16).T.copy()),delta(on[o],np.int8).T.tobytes(),I[o].astype(np.uint8).tobytes(),delta(np.round(np.clip(sk,0,1)*63),np.int8).tobytes()]
    if 'J' in g: B+=[g['J'].reshape(-1,4)[o].astype(np.uint8).T.tobytes(),np.round(g['W'].reshape(-1,4)[o]*255).astype(np.uint8).T.tobytes()]
    B.append(planes(h.astype(np.uint16))); hd=json.dumps(head,separators=(',',':')).encode(); raw=b'W3D1'+struct.pack('<I',len(hd))+hd+b''.join(B); os.makedirs(os.path.dirname(path),exist_ok=True); open(path+'.w3d','wb').write(raw); z=gzip.compress(raw,9,mtime=0); open(path+'.w3d.gz','wb').write(z); print(os.path.basename(path),len(F),'faces',len(raw)//1024,len(z)//1024,'kB'); return len(F)
if __name__=='__main__':
    import importlib; out=sys.argv[1]; import pieces
    for k in sys.argv[2:] or list(pieces.ALL):
        for q,kind,end in ((1,'full',''),(0,'lite','-lite')): i=k.split('-')[0]; write(pieces.build(k,Body(NAMES[i],kind),q),f'{out}/{k}{end}')
