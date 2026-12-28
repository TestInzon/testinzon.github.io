"""light.py: the kit's round shapes with only as many sides as their size asks for (import before anything that imports kit), and thin(): fewer faces by a
measured error in metres, piece by piece, borders kept, so that nothing opens up"""
import math,os,numpy as np,bpy,bmesh,kit,meshoptimizer as mo
from kit import XF
E0=float(os.environ.get('E0','.0011'))
def big(): return max(XF[0].to_3x3().col[i].length for i in range(3))
def seg(r,most,least=5,e=E0):
    r=abs(r)*big(); return max(min(most,least),min(most,int(math.ceil(math.pi/math.acos(max(-1,1-e/r))))) if r>e*1.2 else min(most,least))
def top(s): return max(abs(x) for x in s) if hasattr(s,'__len__') else abs(s)
_ball,_lathe,_ring,_tube,_box=kit.ball,kit.lathe,kit.ring,kit.tube,kit.box
def ball(m,r,pos,scl=(1,1,1),rot=(0,0,0),u=14,v=9,cut=None,**k): n=seg(r*top(scl),u,6); _ball(m,r,pos,scl,rot,n,max(4,min(v,round(n*.62))),cut,**k)
def rdp(P,e):
    if len(P)<3: return P
    a,b=np.array(P[0],float),np.array(P[-1],float); d=b-a; n=np.hypot(*d); q=np.array(P[1:-1],float)-a; h=np.abs(q[:,0]*d[1]-q[:,1]*d[0])/n if n>1e-9 else np.hypot(q[:,0],q[:,1]); i=int(h.argmax())
    return [P[0],P[-1]] if h[i]<e else rdp(P[:i+2],e)[:-1]+rdp(P[i+1:],e)
def lathe(m,prof,pos=(0,0,0),rot=(0,0,0),seg_=20,scl=1,arc=math.tau,along=1,sharp=1.0,**k):
    s=k.pop('seg',seg_); prof=list(prof); R=max(a for a,_ in prof)*top(scl); q=rdp(prof,.0009/big()/max(1e-6,top(scl))); n=seg(R*(arc/math.tau)**.5,s,6); _lathe(m,q if len(q)>1 else prof,pos,rot,n,scl,arc,along,sharp,**k)
def ring(m,R,r,pos,rot=(0,0,0),scl=1,u=26,v=7,arc=math.tau,flat=1,**k): n=seg(R*top(scl),max(6,int(u)),7); _ring(m,R,r,pos,rot,scl,max(3,int(math.ceil(n*arc/math.tau))) if arc<6.28 else n,seg(r*top(scl),v,3,.0016),arc,flat,**k)
def tube(m,pts,r,seg=7,sub=5,closed=False,flat=1,caps=True,M=None,**k):
    q=max(r(t) for t in (0,.3,.6,1)) if callable(r) else r; n=globals()['seg'](q,seg,3,.0016)
    if sub>1 and len(pts)>1:
        L=sum((kit.Vector(b)-kit.Vector(a)).length for a,b in zip(pts,pts[1:]))*big()/max(1,len(pts)-1); sub=max(1,min(sub,int(math.ceil(L/.022))+1))
    _tube(m,pts,r,n,sub,closed,flat,caps,M,**k)
def box(m,w,h,d,pos,rot=(0,0,0),r=.02,seg=1,along=None,**k):
    if r*big()<.004: r=0
    _box(m,w,h,d,pos,rot,r,min(seg,1 if r*big()<.008 else seg),along,**k)
def _cyl(m,r0,r1,h,pos,rot=(0,0,0),seg=18,bev=.01,scl=1,cap=True,along=1,**k): _cy(m,r0,r1,h,pos,rot,seg,0 if bev and bev*big()<.004 else bev,scl,cap,along,**k)
_cy=kit.cyl
for n,f in dict(ball=ball,lathe=lathe,ring=ring,tube=tube,box=box,cyl=_cyl).items(): setattr(kit,n,f)
K=1; TINY=.0032      # what is smaller than three millimetres isn't seen in a room
def comps(n,F):
    p=np.arange(n)
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    a=np.r_[F[:,0],F[:,1]]; b=np.r_[F[:,1],F[:,2]]; return connected_components(coo_matrix((np.ones(len(a)),(a,b)),(n,n)),False)[1]
def thin(o,most,e=E0,hold=()):
    """o: the poured piece. Welds what lies on one spot inside each pour, thins every connected bit within e metres, then by a larger e until most is reached"""
    me=o.data; me.calc_loop_triangles(); nt=len(me.loop_triangles); V=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',V); V=V.reshape(-1,3); T=np.empty(nt*3,int); me.loop_triangles.foreach_get('vertices',T); T=T.reshape(-1,3); TL=np.empty(nt*3,int); me.loop_triangles.foreach_get('loops',TL); TL=TL.reshape(-1,3); TP=np.empty(nt,int); me.loop_triangles.foreach_get('polygon_index',TP)
    np_=len(me.polygons); mi=np.empty(np_,int); me.polygons.foreach_get('material_index',mi); be=np.empty(np_,int); me.attributes['behind'].data.foreach_get('value',be); sm=np.empty(np_,bool); me.polygons.foreach_get('use_smooth',sm); nl=len(me.loops); uv=np.empty(nl*2); me.uv_layers['T'].data.foreach_get('uv',uv); uv=uv.reshape(-1,2); tn=np.empty(nl*4); me.attributes['tone'].data.foreach_get('color',tn); tn=tn.reshape(-1,4)
    if 'N0' in me.attributes: N0=np.empty(nl*3); me.attributes['N0'].data.foreach_get('vector',N0)
    else: N0=np.empty(nl*3); me.corner_normals.foreach_get('vector',N0)
    N0=N0.reshape(-1,3)
    # weld: the same spot and the same stuff
    key=np.c_[np.round(V*2e4).astype(int)]; vm=np.zeros(len(V),int); vm[T.ravel()]=np.repeat(mi[TP],3); _,first,inv=np.unique(np.c_[key,vm],axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); W=V[first]; F=inv[T]; ok=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2]); F,TL,TP=F[ok],TL[ok],TP[ok]
    # a face twice (a sheet with two sides): once is enough, the site shows both sides
    _,i=np.unique(np.sort(F,1),axis=0,return_index=True); i.sort(); F,TL,TP=F[i],TL[i],TP[i]
    lab=comps(len(W),F)[F[:,0]]; N=np.cross(W[F[:,1]]-W[F[:,0]],W[F[:,2]]-W[F[:,0]]); N/=np.maximum(np.linalg.norm(N,axis=1),1e-12)[:,None]
    order=np.argsort(lab,kind='stable'); cut=np.flatnonzero(np.diff(lab[order]))+1; groups=np.split(order,cut); P32=W.astype('f4')
    def go(e):
        out=[]
        for g in groups:
            f=F[g]
            if len(g)<=16: out.append((g,f)); continue
            u,loc=np.unique(f,return_inverse=True); loc=loc.reshape(-1).astype('u4'); p=np.ascontiguousarray(P32[u]-P32[u].mean(0),dtype='f4'); size=float(np.ptp(p,axis=0).max()); d=np.zeros(len(loc),'u4'); err=min(e,K*max(size*.13,min(.0016,size*.22)) if size<.05 else min(.0055,max(size*.045,.0016)) if size<.2 else .0021)
            if size<TINY: continue
            for _ in range(7):
                n=mo.simplify(d,loc,p,target_index_count=0,target_error=err,options=mo.SIMPLIFY_ERROR_ABSOLUTE|(0 if size<.045 and e>.0016 else mo.SIMPLIFY_LOCK_BORDER))
                if n>=min(18,len(loc)): break      # it fell together to nothing: a little less then
                err*=.55
            h=u[d[:n].astype(int).reshape(-1,3)] if n>=3 else f; out.append((g,h))
        return out
    while True:
        R=go(e); n=sum(len(h) for _,h in R)
        if n<=most or e>.0068: break
        e*=1.18
    fv=[];src=[];lo=[]
    for g,h in R:
        if len(h)==len(g) and np.array_equal(h,F[g]): fv.append(h); src.append(TP[g]); lo.append(TL[g]); continue
        at={}
        for j in g:
            for a in range(3): at.setdefault(F[j,a],[]).append((j,a))
        nn=np.cross(W[h[:,1]]-W[h[:,0]],W[h[:,2]]-W[h[:,0]]); nn/=np.maximum(np.linalg.norm(nn,axis=1),1e-12)[:,None]; L=np.empty((len(h),3),int); S=np.empty(len(h),int)
        for k,t in enumerate(h):
            q=[max(at[v],key=lambda ja:N[ja[0]].dot(nn[k])) for v in t]; L[k]=[TL[j,a] for j,a in q]; S[k]=TP[q[0][0]]
        fv.append(h); src.append(S); lo.append(L)
    H=np.concatenate(fv); S=np.concatenate(src); L=np.concatenate(lo); used,ix=np.unique(H,return_inverse=True); H=ix.reshape(-1,3); q=bpy.data.meshes.new(o.name); q.from_pydata(W[used].tolist(),[],H.tolist())
    for m in me.materials: q.materials.append(m)
    q.polygons.foreach_set('material_index',mi[S]); q.polygons.foreach_set('use_smooth',np.ones(len(S),bool)); a=q.uv_layers.new(name='T'); a.data.foreach_set('uv',uv[L.ravel()].ravel()); b=q.attributes.new('behind','INT','FACE'); b.data.foreach_set('value',be[S]); c=q.attributes.new('tone','FLOAT_COLOR','CORNER'); c.data.foreach_set('color',tn[L.ravel()].ravel()); z=q.attributes.new('N0','FLOAT_VECTOR','CORNER'); z.data.foreach_set('vector',N0[L.ravel()].ravel()); q.update(); o.data=q
    print('  thin %s: %d faces, %d after %.1f mm'%(o.name,nt,len(H),e*1000),flush=True); return len(H)
def round_(o):
    """the light falls on the thin shape as it fell on the full one"""
    me=o.data; n=len(me.loops); a=np.empty(n*3); me.attributes['N0'].data.foreach_get('vector',a); a=a.reshape(-1,3); f=np.empty(len(me.polygons)*3); me.polygons.foreach_get('normal',f); f=np.repeat(f.reshape(-1,3),3,0); d=(a*f).sum(1); a=np.where(d[:,None]<0,-a,a); a=np.where(np.abs(d)[:,None]<.25,a*.5+f*.8,a); a/=np.maximum(np.linalg.norm(a,axis=1),1e-9)[:,None]; me.normals_split_custom_set(a.tolist())
def stat(o,k=14):
    me=o.data; F=np.array([p.vertices[:] for p in me.polygons]); V=np.array([v.co[:] for v in me.vertices]); mi=np.array([p.material_index for p in me.polygons]); lab=comps(len(V),F)[F[:,0]]; D={}
    for l in np.unique(lab):
        q=lab==l; s=np.ptp(V[F[q]].reshape(-1,3),axis=0); D.setdefault((me.materials[mi[q][0]].name,int(q.sum())//10*10,tuple(np.round(np.sort(s),2))),[0,0]); d=D[(me.materials[mi[q][0]].name,int(q.sum())//10*10,tuple(np.round(np.sort(s),2)))]; d[0]+=1; d[1]+=int(q.sum())
    for a,b in sorted(D.items(),key=lambda x:-x[1][1])[:k]: print('   ',b[1],'faces in',b[0],a)
