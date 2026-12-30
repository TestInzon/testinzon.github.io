"""apron.py [SITE]: the harbour's yard, from its quay to the grass and to the ways that lead there. After paths_round.py, before stones_apart.py.
   What the ways lay down here were ribbons over ribbons, each with its own tone and a rim as if cut with scissors, and at the quay's two ends the bank met the water in large straight pieces (30 Dec 2026).
   Here one cloth of small cells lies over all of it: one tone of trodden sand, which goes over into the grass within half a metre, and a bank that bends. At its own rim it has the colour and the height of what lies beneath, so nobody sees where it ends.
   One part, 'bare9', put before 'bare8' so that paths_round.py still finds its own at the end."""
import sys,os,json,struct,gzip,math,base64; H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H,os.path.dirname(H)]
import numpy as np
src=open(os.path.join(H,'paths.py')).read(); __name__='paths'; exec(src[src.index('import numpy'):src.index("if __name__=='__main__'")])
hb,hbuv,QUAY=square.hb,square.hbuv,square.QUAY
du=.1; U=np.arange(-27,25,du); V=np.arange(-3.4,15.4,du); UU,VV=np.meshgrid(U,V); CELL=.40
def blur(A,s):
    n=int(3*s/du+1); k=np.exp(-.5*(np.arange(-n,n+1)*du/s)**2); k/=k.sum()
    for ax in (0,1): A=np.apply_along_axis(lambda r: np.convolve(np.pad(r,n,'edge'),k,'valid'),ax,A)
    return A
def raster(P): # the topmost of these cloths over the harbour's own metres: height, tone, which
    Y=np.full(UU.shape,-99.); C_=np.zeros(UU.shape+(7,)); who=np.zeros(UU.shape,int)
    for i,(X,T,C) in enumerate(P):
        u,v=hbuv(X[:,0],X[:,2])
        for t in T:
            a,b=u[t],v[t]
            if a.max()<U[0] or a.min()>U[-1] or b.max()<V[0] or b.min()>V[-1]: continue
            i0,i1=max(0,int((a.min()-U[0])/du)),min(len(U),int((a.max()-U[0])/du)+2); j0,j1=max(0,int((b.min()-V[0])/du)),min(len(V),int((b.max()-V[0])/du)+2); D=(b[1]-b[2])*(a[0]-a[2])+(a[2]-a[1])*(b[0]-b[2])
            if abs(D)<1e-9: continue
            x,y=UU[j0:j1,i0:i1],VV[j0:j1,i0:i1]; s=((b[1]-b[2])*(x-a[2])+(a[2]-a[1])*(y-b[2]))/D; r=((b[2]-b[0])*(x-a[2])+(a[0]-a[2])*(y-b[2]))/D; w=1-s-r; h_=s*X[t[0],1]+r*X[t[1],1]+w*X[t[2],1]; q=(s>=-1e-6)&(r>=-1e-6)&(w>=-1e-6)&(h_>Y[j0:j1,i0:i1])
            Y[j0:j1,i0:i1][q]=h_[q]; C_[j0:j1,i0:i1][q]=(s[...,None]*C[t[0]]+r[...,None]*C[t[1]]+w[...,None]*C[t[2]])[q]; who[j0:j1,i0:i1][q]=i
    return Y,C_,who
def soft(a,b,x): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
def at(A,u,v): # between the raster's points
    x=np.clip((u-U[0])/du,0,len(U)-1.001); y=np.clip((v-V[0])/du,0,len(V)-1.001); i,j=x.astype(int),y.astype(int); s,t=x-i,y-j
    if A.ndim>2: s,t=s[...,None],t[...,None]
    return (A[j,i]*(1-s)+A[j,i+1]*s)*(1-t)+(A[j+1,i]*(1-s)+A[j+1,i+1]*s)*t
def wob(u,v): return .5*np.sin(u*1.9+np.sin(v*1.3)*1.4)+.3*np.sin(v*3.1-u*2.3)+.2*np.sin(u*4.7+v*3.9)
def cloth(P):
    Y,C,_=raster(P); bare=(C[...,4]*2>=-.015*C[...,3])&(VV>2.2)&(UU<16.6); bare=blur(bare.astype(float),.12)>.5 # what is trodden is told by its colour: ways and grass are one part
    w=blur((~bare).astype(float),1.2)+1e-6; Cg=np.where(bare[...,None],np.stack([blur(C[...,k]*~bare,1.2)/w for k in range(7)],-1),C) # and the grass that would be there without it
    yard=(np.abs(UU)<13.2)&(VV>1.7)&(VV<6.2); B=blur(((bare)|yard).astype(float),.42) # .5 at the rim of what is trodden, less outside
    B=blur((B>.42).astype(float),.42)
    ends=soft(-26.6,-23.5,UU)*(1-soft(12.6,15,VV)) # where the ways go on, it goes over into them
    a=soft(.17,.62,B+.07*wob(UU,VV)*ends); keep=bare.astype(float); a=a*ends+keep*(1-ends)
    sand=bare&(C[...,4]>1.4)&(C[...,3]>44); m=C[sand].mean(0); w=blur(sand.astype(float),1.)+.05; tone=np.stack([(blur(C[...,k]*sand,1.)+.05*m[k])/w for k in range(7)],-1) # the warm ones only: at the ribbons' rims there was grass in the sand
    own=C*bare[...,None]+tone*~bare[...,None]; tone=tone*ends[...,None]+own*(1-ends[...,None]); col=Cg*(1-a[...,None])+tone*a[...,None]
    # the banks beside the quay's two ends: as they are, only bent
    bank=lambda c,l: soft(l[0],l[0]+1.2,UU)*(1-soft(l[1]-1.2,l[1],UU))*soft(-3.2,-2.1,VV)*(1-soft(5.2,7.4,VV)); sh=np.maximum(bank(0,(-25.5,-12.2)),bank(0,(12.4,23.4)))
    S=Y.copy()
    for _ in range(4): S=blur(S,.55); S=S+blur(np.maximum(Y-S,0),.45)*1.3
    Z=Y+sh*np.maximum(S-Y,0); cover=(B>.035)|(sh>.01)
    return Y,Z,col,cover
def mesh(Y,Z,col,cover,fine=(1.3,.010)):
    """cells of CELL metres, four or sixteen of them in one where one tone lies level; the seams between large and small ones share every point"""
    nu,nv=int((U[-1]-U[0])/CELL)//4*4+1,int((V[-1]-V[0])/CELL)//4*4+1; gu,gv=np.meshgrid(U[0]+.05+np.arange(nu)*CELL,V[0]+.05+np.arange(nv)*CELL); under=lambda u,v: (np.abs(u)<13.5)&(v<2.62); yard=(np.abs(gu)<13.3)&(gv>1.6)
    y0=np.minimum(np.maximum(at(Z,gu,gv),np.where(yard&(gv<3),QUAY-.16,-99)),np.where(under(gu,gv),QUAY-.13,99.)); c0=at(col,gu,gv); on=at(cover.astype(float),gu,gv)>.5; on|=yard&(gv<3)
    cell=on[:-1,:-1]|on[:-1,1:]|on[1:,1:]|on[1:,:-1]; mu,mv=gu[:-1,:-1]+CELL/2,gv[:-1,:-1]+CELL/2; cell&=~((np.abs(mu)<13.5)&(mv<1.7)) # the water beneath the quay
    done=~cell; L=[]
    for k in (4,2,1):
        for j in range(0,nv-1,k):
            for i in range(0,nu-1,k):
                if done[j:j+k,i:i+k].any(): continue
                if k>1:
                    s,t=np.meshgrid(np.arange(k+1)/k,np.arange(k+1)/k); q=lambda A: (A[j,i][...,None,None]*(1-s-t)+A[j,i+k][...,None,None]*s+A[j+k,i][...,None,None]*t)*(s+t<=1)+(A[j+k,i+k][...,None,None]*(s+t-1)+A[j,i+k][...,None,None]*(1-t)+A[j+k,i][...,None,None]*(1-s))*(s+t>1)
                    if np.abs(q(y0)-y0[j:j+k+1,i:i+k+1]).max()>fine[1] or np.abs(np.moveaxis(q(c0),0,-1)-c0[j:j+k+1,i:i+k+1]).max()>fine[0]: continue
                done[j:j+k,i:i+k]=True; L.append((j,i,k))
    used={p for j,i,k in L for p in ((j,i),(j,i+k),(j+k,i+k),(j+k,i))}; idx={}; T=[]; area=lambda a,b,c: (b[1]-a[1])*(c[0]-a[0])-(c[1]-a[1])*(b[0]-a[0])
    for j,i,k in L:
        q=[(j,i+m) for m in range(k)]+[(j+m,i+k) for m in range(k)]+[(j+k,i+k-m) for m in range(k)]+[(j+k-m,i) for m in range(k)]; q=[p for p in q if p in used]
        if len(q)==4 and (i//k+j//k)%2: q=q[1:]+q[:1]
        while len(q)>3: # the ear whose cut is the shortest
            E=[(math.dist(q[m-1],q[(m+1)%len(q)]),m) for m in range(len(q)) if area(q[m-1],q[m],q[(m+1)%len(q)])>0 and sum(area(q[m-1],w,q[(m+1)%len(q)])<0 for w in q)>0]; m=min(E)[1]; T.append((q[m-1],q[m],q[(m+1)%len(q)])); q.pop(m)
        T.append(tuple(q))
    T=np.array([[idx.setdefault(p,len(idx)) for p in t] for t in T]); p=np.array(list(idx)); u,v=gu[p[:,0],p[:,1]],gv[p[:,0],p[:,1]]
    e={}; [e.__setitem__(k,e.get(k,0)+1) for t in T for k in (tuple(sorted((t[0],t[1]))),tuple(sorted((t[1],t[2]))),tuple(sorted((t[2],t[0]))))]; rim=np.zeros(len(p),bool); [rim.__setitem__(list(k),True) for k,c in e.items() if c==1]
    roof=np.where(under(u,v),QUAY-.13,99.); y=np.minimum(y0[p[:,0],p[:,1]]+np.where(rim,.002,.016),roof)
    BARY=np.array([(i/12,j/12,1-i/12-j/12) for i in range(13) for j in range(13-i)]); su,sv=BARY@u[T].T,BARY@v[T].T; low=np.where(under(su,sv),-99,at(Y,su,sv)+.010).T
    for n in range(80): # nothing of what lies there comes through
        g=low-np.einsum('bk,tk->tb',BARY,y[T]); g=np.where((g>0)&(g<.6),g,0); g[rim[T].any(1)]*=n<60; up=np.zeros(len(y)); [np.maximum.at(up,T[:,k],np.where(BARY[:,k]>.05,g,0).max(1)) for k in range(3)]
        y=np.minimum(y+np.where(rim,np.minimum(up,.004),up)*.7,roof)
        if up.max()<.002: break
    x,z=hb(u,v); X=np.stack([x,y,z],1); n_=np.cross(X[T[:,1]]-X[T[:,0]],X[T[:,2]]-X[T[:,0]]); T=T if n_[:,1].mean()>0 else T[:,::-1]
    return X,T,np.round(c0[p[:,0],p[:,1]]).astype(np.int64),float(up.max())
if sys.argv[0].endswith('apron.py'):
    site=[a for a in sys.argv[1:] if a[:2]!='--']; site=site[0] if site else os.path.join(H,'../../..')
    for f in ('square','square-light'):
        p=os.path.join(site,'places3d',f+'.w3d'); buf=open(p,'rb').read(); n=struct.unpack('<I',buf[4:8])[0]; h=json.loads(buf[8:8+n]); body=buf[8+n:]; at_=0; keep=[]; parts=[]; P=[]
        for q in h['parts']:
            l=q[1]*13+q[2]*6; b=body[at_:at_+l]; at_+=l
            if q[0]!='bare9': parts.append(q); keep.append(b)
        rest=body[at_:]; h['parts']=parts
        for q,b in zip(parts,keep):
            name,nv,nf,core,scale,mid=q[:6]
            if not name.startswith(('bare','ground')): continue
            B=np.frombuffer(b,np.uint8); X=points(B,nv,scale,mid); T,e=faces(B,nv,nf,q[6] if len(q)>6 else None); T=T[:e]; C=np.stack([(np.cumsum(B[(6+k_)*nv:(7+k_)*nv].astype(np.int64))%256 if k_%3==0 else (np.cumsum(B[(6+k_)*nv:(7+k_)*nv].astype(np.int64))+128)%256-128) for k_ in range(6)]+[B[12*nv:13*nv].astype(np.int64)],1); P.append((X,T,C))
        X,T,col,left=mesh(*cloth(P),**({'fine':(2.6,.022)} if 'light' in f else {})); nv,nf=len(X),len(T)
        L=T[np.lexsort((T.min(1),))]
        first={}; [first.setdefault(int(q),len(first)) for q in L.ravel()]; o=np.array(list(first)); X=X[o]; col=col[o]; T=np.array([first[int(q)] for q in L.ravel()]); mid=[round(float(q),4) for q in (X.max(0)+X.min(0))/2]; scale=math.floor(32700/np.abs(X-mid).max()*10)/10; Q=np.round((X-mid)*scale).astype(np.int64)
        e=np.diff(Q,axis=0,prepend=0)%65536; out=b''.join((e[:,k]&255).astype(np.uint8).tobytes() for k in range(3))+b''.join((e[:,k]>>8).astype(np.uint8).tobytes() for k in range(3)); out+=b''.join((np.diff(col[:,k],prepend=0)%256).astype(np.uint8).tobytes() for k in range(6))+col[:,6].astype(np.uint8).tobytes(); hi=0; code=[]
        for q in T: code.append(hi-q); hi+=q==hi
        code=np.array(code,np.int64); out+=(code&255).astype(np.uint8).tobytes()+(code>>8).astype(np.uint8).tobytes(); i=len(parts)-(parts[-1][0]=='bare8'); parts.insert(i,['bare9',nv,nf,[0,nf,0],scale,mid]); keep.insert(i,out)
        w=h.get('walk'); 
        if w: # trodden ground for whoever walks there, too; and the quay's boards carry one (unseen.mjs had let the ground beneath them pass for the floor)
            run=base64.b64decode(w['k']); K=np.repeat(np.frombuffer(run[0::2],np.uint8),np.frombuffer(run[1::2],np.uint8)).copy(); x=w['x']+(np.arange(w['nx'])+.5)*w['c']; z=w['z']+(np.arange(w['nz'])+.5)*w['c']; XX,ZZ=np.meshgrid(x,z); u,v=hbuv(XX,ZZ); on=((np.abs(u)<13.3)&(v>2.4)&(v<5.4)).ravel()&((K==2)|(K==3)); K[on]=0; cut=np.concatenate([[0],np.nonzero(np.diff(K))[0]+1,[len(K)]]); run=[]
            for s,t in zip(cut[:-1],cut[1:]):
                while t>s: m_=min(255,t-s); run+=[int(K[s]),int(m_)]; s+=m_
            w['k']=base64.b64encode(bytes(run)).decode(); D_=np.cumsum(np.frombuffer(base64.b64decode(w['d']),np.uint8).reshape(w['nz'],w['nx']),1,dtype=np.int64)&255; deck=(np.abs(u)<13.5)&(v>.05)&(v<2.87)&(D_<255); D_[deck]=round((square.QUAY-w['lo'])/(w['hi']-w['lo'])*254); [D_.__setitem__(np.hypot(XX-hb(u_,v_)[0],ZZ-hb(u_,v_)[1])<.37,255) for q,u_,v_,t in square.HARBOUR if q=='buoy']; w['d']=base64.b64encode(np.diff(D_.astype(np.int16),axis=1,prepend=0).astype(np.uint8).tobytes()).decode(); print(int(on.sum()),'spots are path now,',int(deck.sum()),'on the boards')
        HB=h.get("harbour")
        if HB: # where the flagpoles stand and what lies there: as square.py has it now
            gy=lambda u,v: float(square.ground(np.array([hb(u,v)[0]]),np.array([hb(u,v)[1]]))[0]); HB["things"]=[[q,round(hb(u,v)[0],2),round(square.QUAY if q=='quay' else gy(u,v),2),round(hb(u,v)[1],2),round(square.HQ+t,3)] for q,u,v,t in square.HARBOUR]
        q_=json.dumps(h,separators=(',',':')).encode(); q_+=b' '*(-len(q_)%4); data=buf[:4]+struct.pack('<I',len(q_))+q_+b''.join(keep)+rest; open(p,'wb').write(data); open(p+'.gz','wb').write(gzip.compress(data,9,mtime=0)); print(f,nv,'points',nf,'faces', 'lift left',round(left,3))
