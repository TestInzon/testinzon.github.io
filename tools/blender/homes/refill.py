"""python refill.py <home>...   paints out/<home>.webp again from the raw bake (/tmp/<home>.npy), patch by patch:
what lies hidden in another thing is black in the bake, and takes its colour only from its own patch, never from the one beside it in the picture"""
import sys,struct,json,time,numpy as np,bpy,bake
def patches(p,size):
    """which patch of the unwrapped shapes every point of the picture belongs to"""
    B=open(p,'rb').read(); n=struct.unpack('<H',B[2:4])[0]; hd=json.loads(B[4:4+n]); at=4+n; lab=np.zeros((size,size),'i4'); twice=np.zeros((size,size),bool); base=1; beside={}; todo=[]
    def rd(c):
        nonlocal at; a=np.frombuffer(B,'u1',c,at).astype(int)|np.frombuffer(B,'u1',c,at+c).astype(int)<<8; at+=2*c; return a
    for name,nv,nf,_ in hd['parts']:
        P=[np.cumsum(rd(nv))&65535 for _ in range(5)]; H=rd(nf*3); I=np.empty(nf*3,int); top=0
        for i,h in enumerate(H.tolist()):
            I[i]=top-h; top+= h==0
        T=I.reshape(-1,3); from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
        r=np.r_[T[:,0],T[:,1]]; c=np.r_[T[:,1],T[:,2]]; k,cc=connected_components(coo_matrix((np.ones(len(r)),(r,c)),shape=(nv,nv)),directed=False)
        spot={}
        for i in range(nv): spot.setdefault((P[0][i],P[1][i],P[2][i]),set()).add(base+int(cc[i]))
        for q in spot.values():
            if len(q)>1:
                for k_ in q: beside.setdefault(k_,set()).update(q-{k_})
        U=np.c_[P[3],P[4]]/65535*size-.5
        E1=U[T[:,1]]-U[T[:,0]]; E2=U[T[:,2]]-U[T[:,0]]; area=np.bincount(cc[T[:,0]],np.abs(E1[:,0]*E2[:,1]-E1[:,1]*E2[:,0]),k); todo+=[(area[cc[t[0]]],base+int(cc[t[0]]),U[t]) for t in T]
        base+=k
    # the packer can lay a hair-thin patch across a large one: the large one is drawn last and keeps the place, and what the thin one left there is not its paint
    todo.sort(key=lambda q:q[0])
    for _,me,(A,Q,R) in todo:
        lo=np.maximum(np.floor(np.minimum(np.minimum(A,Q),R)-.6),0).astype(int); hi=np.minimum(np.ceil(np.maximum(np.maximum(A,Q),R)+.6),size-1).astype(int)
        x,y=np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1)); d=(Q[0]-A[0])*(R[1]-A[1])-(R[0]-A[0])*(Q[1]-A[1])
        if abs(d)<1e-6 or abs(d)/max(1e-9,max(np.hypot(*(Q-A)),np.hypot(*(R-Q)),np.hypot(*(A-R))))<.7:   # thinner than a point: a line
            a,b=max(((A,Q),(Q,R),(R,A)),key=lambda e:np.hypot(*(e[1]-e[0]))); e=b-a; l=e@e
            if l<1e-9: continue
            h_=np.clip(((x-a[0])*e[0]+(y-a[1])*e[1])/l,0,1); ins=np.hypot(x-a[0]-h_*e[0],y-a[1]-h_*e[1])<1.0
        else:
            s=1 if d>0 else -1; ins=np.ones(x.shape,bool)
            for a,b in ((A,Q),(Q,R),(R,A)): e=b-a; ins&=((e[0]*(y-a[1])-e[1]*(x-a[0]))*s>=-.6*np.hypot(*e))
        c=np.s_[lo[1]:hi[1]+1,lo[0]:hi[0]+1]; w=lab[c]; twice[c]|=ins&(w>0)&(w!=me); w[ins]=me
    return lab,base,beside,twice
D=((0,1),(0,-1),(1,0),(-1,0)); roll=lambda a,d:np.roll(a,d,(0,1))
def fill(a,ok,lab,n,beside={},flat=False):
    a=a.copy(); own=lab>0; good=ok&own; g=good
    left=np.bincount(lab[good],minlength=n)
    edge=np.zeros_like(g)   # the outermost two points of a patch have taken some of the patch beside it: they get what lies further in
    for step in range(2 if flat else 0):
        e2=edge.copy()
        for d in D: e2|=roll(edge,d)&(roll(lab,d)==lab) if step else roll(lab,d)!=lab
        edge=e2&own
    g2=g&~edge; keep=np.bincount(lab[g2],minlength=n)>.45*left; g=np.where(keep[lab],g2,g)
    for step in range(3):   # a little more than the black, where it blends, as long as the patch keeps most of its paint
        bad=~g&own; grow=np.zeros_like(bad)
        for d in D: grow|=roll(bad,d)&(roll(lab,d)==lab)
        g2=g&~grow; keep=np.bincount(lab[g2],minlength=n)>.45*left; g=np.where(keep[lab],g2,g)
    from scipy import ndimage as N
    dark=np.median(a[good],0)*.35; mean=np.stack([np.bincount(lab[good],a[...,c][good],n)/np.maximum(left,1) for c in range(3)],1); ix=N.distance_transform_edt(~g,return_distances=False,return_indices=True); todo=own&~g; hit=todo&(lab[ix[0],ix[1]]==lab); a[hit]=a[ix[0][hit],ix[1][hit]]; todo&=~hit; box=N.find_objects(lab)
    for k in np.unique(lab[todo]):   # the nearest paint was another patch's: look inside this one alone
        b=box[k-1]; L=lab[b]==k; G=g[b]&L; T=todo[b]&L; A=a[b]
        if G.any(): q=N.distance_transform_edt(~G,return_distances=False,return_indices=True); A[T]=A[q[0][T],q[1][T]]
        else:   # nothing of it was lit: the colour of the patches it touches, or the dark of a joint
            w=[m for m in beside.get(int(k),()) if left[m]>0]; A[T]=np.mean([mean[m] for m in w],0) if w else dark
    q,ix=N.distance_transform_edt(~own,return_indices=True); m=(q>0)&(q<7); a[m]=a[ix[0][m],ix[1][m]]; ok=own|m
    a[~ok]=a[ok].mean(0)
    return a
def rim(p,b):
    """the plate turns, so its edge must look the same all round: the side that lay in the shade while it was painted takes the light of the front"""
    size=b.shape[0]; B=open(p,'rb').read(); n=struct.unpack('<H',B[2:4])[0]; hd=json.loads(B[4:4+n]); at=4+n
    for name,nv,nf,_ in hd['parts']:
        if name!='plate': at+=10*nv+6*nf; continue
        def rd(c):
            nonlocal at; a=np.frombuffer(B,'u1',c,at).astype(int)|np.frombuffer(B,'u1',c,at+c).astype(int)<<8; at+=2*c; return a
        P=[np.cumsum(rd(nv))&65535 for _ in range(5)]; H=rd(nf*3); T=np.empty(nf*3,int); top=0
        for i,h in enumerate(H.tolist()): T[i]=top-h; top+= h==0
        X=np.stack([np.where(q>32767,q-65536,q)/2000 for q in P[:3]],1); U=np.stack(P[3:],1)/65535*size-.5; W=np.zeros((size,size,3),'f'); on=np.zeros((size,size),bool)
        for t in T.reshape(-1,3):
            Y=X[t]; r=np.hypot(Y[:,0],Y[:,2])
            if r.min()<1.7: continue
            N_=np.cross(Y[1]-Y[0],Y[2]-Y[0]); N_/=max(1e-9,np.linalg.norm(N_)); 
            if abs(N_[1])>.93: continue   # what looks up has the same light all round
            out_=abs(N_[1])
            A,Q,R=U[t]; lo=np.maximum(np.floor(U[t].min(0)-1.6),0).astype(int); hi=np.minimum(np.ceil(U[t].max(0)+1.6),size-1).astype(int); x,y=np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1)); d=(Q[0]-A[0])*(R[1]-A[1])-(R[0]-A[0])*(Q[1]-A[1])
            if abs(d)<1e-6: continue
            v=((x-A[0])*(R[1]-A[1])-(R[0]-A[0])*(y-A[1]))/d; w=((Q[0]-A[0])*(y-A[1])-(x-A[0])*(Q[1]-A[1]))/d; e=2.2/max(1,abs(d)**.5); k=(v>-e)&(w>-e)&(v+w<1+e); s=np.s_[lo[1]:hi[1]+1,lo[0]:hi[0]+1]; W[s][k]=np.dstack([np.full(v.shape,Y[:,0].mean()),np.full(v.shape,out_),np.full(v.shape,Y[:,2].mean())])[k]; on[s]|=k
        lum=b.mean(2); band=np.clip((W[...,1]*6).astype(int),0,5); band=band+(np.hypot(W[...,0],W[...,2])>1.93)*6
        for q in range(12):
            z=on&(band==q); f=z&(W[...,2]>.6)
            if f.sum()<30 or not z.any(): continue
            goal=np.median(lum[f]); g=z&(lum<goal*.8); c=np.median(b[f],0); k=np.minimum(goal*.86/np.maximum(lum[g],1e-4),4)[...,None]; new=b[g]*k; m=np.clip(goal*.86/np.maximum(new.mean(1),1e-4)-1,0,1)[...,None]; b[g]=new*(1-m)+c*.86*m
        break
    return b
def soft(a,ok):
    """the gaps between the patches take a smooth mix of what is round them, or the denoiser darkens every edge (a copy of the grain would fool it)"""
    from scipy import ndimage as N
    w=N.gaussian_filter(ok.astype('f'),2.5); g=np.stack([N.gaussian_filter(a[...,k]*ok,2.5) for k in range(3)],2)/np.maximum(w,1e-6)[...,None]; return np.where(ok[...,None],a,np.where(w[...,None]>1e-3,g,0)).astype('f')
if __name__=='__main__':
    for h in sys.argv[1:]:
        t=time.time(); a=np.load(f'/tmp/{h}.npy'); ok=a.max(2)>1e-4; lab,n,near_,twice=patches(f'{bake.OUT}/{h}.room',a.shape[0]); ok&=~twice; print('points claimed twice',twice.sum()); b=bake.tone(rim(f'{bake.OUT}/{h}.room',fill(bake.denoise(soft(a,ok&(lab>0))),ok,lab,n,near_,h in bake.FLAT))); bake.save(b,f'{bake.OUT}/{h}.webp',62 if h=='wallaby' else 74); import os; print(h,'patches',n,'%.0f s'%(time.time()-t),os.path.getsize(f'{bake.OUT}/{h}.webp'))
