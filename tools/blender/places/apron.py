"""apron.py [SITE] [--again]: the harbour's yard reaches its quay. After paths_round.py, before stones_apart.py.
   The yard is a ribbon laid along the river, the quay a row of boards: between them a strip of grass, bank and foam was left, with sharp corners (30 Dec 2026). Here it is trodden ground up to the boards and a little under them.
   One small part more, 'bare9', put before 'bare8' so that paths_round.py still finds its own at the end. It takes its colours and its light from the yard beside it."""
import sys,os,json,struct,gzip,math,base64; H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H,os.path.dirname(H)]
import numpy as np
src=open(os.path.join(H,'paths.py')).read(); __name__='paths'; exec(src[src.index('import numpy'):src.index("if __name__=='__main__'")])
hb,hbuv=square.hb,square.hbuv; 
if sys.argv[0].endswith('apron.py'):
    site=[a for a in sys.argv[1:] if a[:2]!='--']; site=site[0] if site else os.path.join(H,'../../..')
    for f in ('square','square-light'):
        p=os.path.join(site,'places3d',f+'.w3d'); buf=open(p,'rb').read(); n=struct.unpack('<I',buf[4:8])[0]; h=json.loads(buf[8:8+n]); body=buf[8+n:]; at=0; keep=[]; A=[]; pt=[]; tone=[]
        parts=[]
        for q in h['parts']:
            l=q[1]*13+q[2]*6; b=body[at:at+l]; at+=l
            if q[0]!='bare9': parts.append(q); keep.append(b)
        rest=body[at:]; h['parts']=parts
        for q,b in zip(parts,keep):
            name,nv,nf,core,scale,mid=q[:6]
            if not name.startswith(('bare','ground')): continue
            B=np.frombuffer(b,np.uint8); X=points(B,nv,scale,mid); u,v=hbuv(X[:,0],X[:,2]); w=(np.abs(u)<18)&(v>-1)&(v<9)
            if not w.any(): continue
            T,e=faces(B,nv,nf,q[6] if len(q)>6 else None); T=T[:e]; q3=X[T]; c=np.cross(q3[:,1]-q3[:,0],q3[:,2]-q3[:,0]); k=w[T].any(1)&(np.abs(c[:,1])>.3*np.linalg.norm(c,axis=1))&(q3[:,:,1].max(1)<square.QUAY+.5); A.append(q3[k])
            fine,tint=h['fine']; C=np.stack([(np.cumsum(B[(6+k_)*nv:(7+k_)*nv].astype(np.int64))%256 if k_%3==0 else (np.cumsum(B[(6+k_)*nv:(7+k_)*nv].astype(np.int64))+128)%256-128) for k_ in range(6)]+[B[12*nv:13*nv].astype(np.int64)],1); red,green=C[:,3]*fine+C[:,4]*tint,C[:,3]*fine
            s=w&(red>=green*.985)&(green>40)&(v>3)&(v<7); pt.append(X[s]); tone.append(C[s])
        A=np.concatenate(A); pt=np.concatenate(pt); tone=np.concatenate(tone); a,b,c=A[:,0],A[:,1],A[:,2]; D=(b[:,2]-c[:,2])*(a[:,0]-c[:,0])+(c[:,0]-b[:,0])*(a[:,2]-c[:,2]); k=np.abs(D)>1e-7; a,b,c,D=a[k],b[k],c[k],D[k]
        def top(x,z): s=((b[:,2]-c[:,2])*(x-c[:,0])+(c[:,0]-b[:,0])*(z-c[:,2]))/D; t=((c[:,2]-a[:,2])*(x-c[:,0])+(a[:,0]-c[:,0])*(z-c[:,2]))/D; q=(s>-1e-4)&(t>-1e-4)&(s+t<1.0001); return float((s*a[:,1]+t*b[:,1]+(1-s-t)*c[:,1])[q].max()) if q.any() else square.QUAY-.1
        # row by row along the quay; both ends run in one bow from the quay's corner out into the yard's own edge
        NU=73; ROWS=np.array([1.9,2.25,2.6,2.8,3.0,3.2,3.45,3.7,4.0,4.3,4.6,4.9,5.2,5.5]); E_=lambda v: 13.42+.40*max(0.,min(1.,(v-2.62)/1.5))**1.8; P=[(E_(v)*(2*i/(NU-1)-1),v) for v in ROWS for i in range(NU)]; T=[]
        for j in range(len(ROWS)-1):
            for i in range(NU-1): q=(j*NU+i,j*NU+i+1,(j+1)*NU+i+1,(j+1)*NU+i); T+=[(q[0],q[2],q[1]),(q[0],q[3],q[2])]
        T=np.array(T); XZ=np.array([hb(*q) for q in P]); y=np.array([max(top(*q),square.QUAY-.16 if v<2.8 else -99)+.014 for q,(u,v) in zip(XZ,P)]); roof=np.array([square.QUAY-.13 if v<2.65 else 9 for u,v in P]); y=np.minimum(y,roof)
        BARY=np.array([(i/11,j/11,1-i/11-j/11) for i in range(12) for j in range(12-i)]); S=np.einsum('bk,tkc->tbc',BARY,XZ[T]); low=np.array([[top(*q) if hbuv(*q)[1]>2.84 else -99 for q in t] for t in S])+.009 # under the boards nobody sees it
        for _ in range(60): # nothing of what lies there comes through
            g=low-np.einsum('bk,tk->tb',BARY,y[T]); g=np.where((g>0)&(g<.5),g,0); up=np.zeros(len(y)); [np.maximum.at(up,T[:,k],np.where(BARY[:,k]>.05,g,0).max(1)) for k in range(3)]
            y=np.minimum(y+up*.8,roof)
            if up.max()<.002: break
        X=np.stack([XZ[:,0],y,XZ[:,1]],1); c_=np.cross(X[T[:,1]]-X[T[:,0]],X[T[:,2]]-X[T[:,0]]); T=T if c_[:,1].mean()>0 else T[:,::-1]
        E=np.hypot(X[:,None,0]-pt[None,:,0],X[:,None,2]-pt[None,:,2]); o6=np.argsort(E,1)[:,:40]; col=np.round(tone[o6].mean(1)).astype(np.int64); nv,nf=len(X),len(T)
        first={}; [first.setdefault(int(q),len(first)) for q in T.ravel()]; o=np.array(list(first)); X=X[o]; col=col[o]; T=np.array([first[int(q)] for q in T.ravel()]); mid=[round(float(q),4) for q in (X.max(0)+X.min(0))/2]; scale=math.floor(32700/np.abs(X-mid).max()*10)/10; Q=np.round((X-mid)*scale).astype(np.int64)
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
        q_=json.dumps(h,separators=(',',':')).encode(); q_+=b' '*(-len(q_)%4); data=buf[:4]+struct.pack('<I',len(q_))+q_+b''.join(keep)+rest; open(p,'wb').write(data); open(p+'.gz','wb').write(gzip.compress(data,9,mtime=0)); print(f,nv,'points',nf,'faces', 'lift left',round(float(up.max()),3))
