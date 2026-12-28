"""even.py : the bare land of the village without smudges, after it was worked out.

The light of a place is kept in its points, and the bare land's stand up to seven metres apart out there. One point that happened to
lie in the shade of something small then drew a dark star ten metres wide on the hill behind the jetty (seen Dec 28, 2026). So a point
that is darker than those around it is lifted to them, the more the wider they stand apart; where they stand close (round the square)
a shadow is a shadow and stays. Points in between, where the land was made finer along the little river, take the light of the grid round them the
same way, or one sees the finer faces as facets. Reads and writes places3d/square.w3d and .gz in place, nothing but the land's colours changes, and
running it again changes next to nothing.
Second, the plain pieces weak devices see in place of fine ones (lo=1 in square.py). They were worked out while the fine ones stood round
them, so what lies inside those came out black: the fountain's wall on Low. Such a point takes the light of the fine points beside it.
Run it once more after every bake.  python3 even.py [look]"""
import json,struct,gzip,sys,os,math
import numpy as np
sys.argv,ARG=[sys.argv[0]],sys.argv[1:]
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../places3d/'); PLAZA,EDGE,NA,LEVEL=17.6,112.,144,-6.3
delta=lambda a: np.diff(a,prepend=0).astype(np.int8)
rs=[PLAZA+.1]
while rs[-1]<EDGE+2: rs.append(min(EDGE+2.01,rs[-1]+max(.8,(rs[-1]-12)*.075)))
rs=np.array(rs); NR=len(rs)
def plain(p,f,core,C):
    fine=np.unique(f[:core[0]]); lo=np.setdiff1d(np.unique(f[core[1]:]),np.unique(f[:core[1]]))
    if not len(fine) or not len(lo): return 0
    nn=np.zeros_like(p); fn=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]]); [np.add.at(nn,f[:,k],fn) for k in range(3)]; nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-12
    got=0
    for a in range(len(lo)):
        if max(c[lo[a]].max() for c in C)>.6: continue
        d=((p[fine]-p[lo[a]])**2).sum(1); ii=np.argsort(d)[:24]; ii=fine[ii[d[ii]<.75**2]]; ii=ii[(nn[ii]@nn[lo[a]])>.5]
        if len(ii)<3: continue
        for c in C:
            m=np.percentile(c[ii],72,axis=0)
            if m.max()>.12 and c[lo[a]].max()<.55*m.max(): c[lo[a]]=m; got+=1
    return got
def run():
    raw=open(ROOT+'square.w3d','rb').read(); n=struct.unpack('<I',raw[4:8])[0]; head=json.loads(raw[8:8+n]); at=8+n; lum,tint=head['fine']; out=bytearray(raw); L=[np.zeros((NR,NA,3)),np.zeros((NR,NA,3))]; cnt=np.zeros((NR,NA)); LY=np.zeros((NR,NA)); todo=[]
    for name,nv,nf,core,scale,mid in head['parts']:
        b=np.frombuffer(raw,np.uint8,nv*6,at).reshape(2,3,nv).astype(np.uint16); p=np.cumsum((b[0]|b[1]<<8).astype(np.int16),1,dtype=np.int64); p=((p+32768)%65536-32768).T/scale+np.array(mid); at+=nv*6; t=at; at+=6*nv+nv; b=np.frombuffer(raw,np.uint8,nf*6,at).reshape(2,-1).astype(np.int64); h=b[0]|b[1]<<8; tri=(np.concatenate([[0],np.cumsum(h==0)[:-1]])-h).reshape(-1,3); at+=nf*6
        C=[]
        for k in (0,1): g,r,l=(np.cumsum(np.frombuffer(raw,np.int8,nv,t+(k*3+j)*nv).astype(np.int64)) for j in range(3)); g=g%256; C.append(np.stack([g*lum+r*tint,g*lum,g*lum+l*tint],1)/252)
        got=plain(p,tri,core,C); print(name,'plain points lit again:',got) if got else 0; m=[]
        if not name.startswith('bare'):
            if got: todo.append((nv,t,C)+(None,)*10)
            continue
        # a path that runs on under the water was worked out in the dark beneath it; one sees down to it now: sand
        low=p[:,1]<LEVEL+.04; sand=low&(C[1].max(1)>.55)
        if sand.sum()>20:
            for c,w in zip(C,(.40,.62)): bad=low&(c.max(1)<w*np.median(c[sand].max(1))+.0); c[bad]=np.median(c[sand],0)
        r=np.hypot(p[:,0],p[:,2]); a=np.arctan2(p[:,2],p[:,0])/math.tau*NA; i=np.abs(r[:,None]-rs).argmin(1); j=np.round(a).astype(int)%NA; near=np.hypot(p[:,0]-rs[i]*np.cos(j*math.tau/NA),p[:,2]-rs[i]*np.sin(j*math.tau/NA))<.03
        lab=np.arange(nv) # what hangs together with the grid is land too; paths and the river's bed are pieces of their own, and a point of theirs that happens to lie on the grid isn't one of it
        while True:
            q=lab[tri].min(1); was=lab.copy(); [np.minimum.at(lab,tri[:,k],q) for k in range(3)]; lab=lab[lab]
            if (lab==was).all(): break
        many=np.bincount(lab[near],minlength=nv)>=10; on=many[lab]; near=near&on
        m=np.nonzero(near)[0]
        for k in (0,1): np.add.at(L[k],(i[m],j[m]),C[k][m])
        np.add.at(cnt,(i[m],j[m]),1);
        mid=np.nonzero(on&~near)[0]
        if len(mid) and 'stream' in head: # the little river's banks keep their own colours: sand, earth and stones
            Q=np.array(head['stream']['p']); dd=np.full(len(mid),1e9)
            for u in range(0,len(mid),2000): z=np.hypot(p[mid[u:u+2000],0][:,None]-Q[None,:,0],p[mid[u:u+2000],2][:,None]-Q[None,:,1]); q=z.argmin(1); dd[u:u+2000]=z[np.arange(len(q)),q]-Q[q,3]
            mid=mid[dd>1.0]
        lip=np.nonzero(~on)[0]
        if 'stream' in head:
            Q=np.array(head['stream']['p']); dd=np.concatenate([np.hypot(p[lip[u:u+2000],0][:,None]-Q[None,:,0],p[lip[u:u+2000],2][:,None]-Q[None,:,1]).min(1) for u in range(0,max(1,len(lip)),2000)]); lip=lip[(dd>1.9)&(dd<5.2)]
        else: lip=lip[:0]
        lj=np.zeros(len(lip),int); ly=np.full(len(lip),9.); sub=np.nonzero(on)[0] # the grass right above: which point of it, how far away
        for u in range(0,len(lip),800): z=((p[lip[u:u+800]][:,None]-p[sub][None])**2).sum(2); lj[u:u+800]=sub[z.argmin(1)]; ly[u:u+800]=np.sqrt(z.min(1))
        yy=p[mid,1]; np.add.at(LY,(i[m],j[m]),p[m,1]); fi=np.interp(r[mid],rs,np.arange(NR)); fj=a[mid]%NA; todo.append((nv,t,C,m,i[m],j[m],mid,fi,fj,yy,lip,lj,ly))
    print('points of the land',int((cnt>0).sum()),'of',NR*NA,'more than once',int((cnt>4).sum()))
    step=np.maximum(np.gradient(rs),rs*math.tau/NA)[:,None]; how=np.clip((step-1.7)/2.2,0,1); how=how*how*(3-2*how); K=[]
    full=[]
    for k in (0,1):
        c=L[k]/np.maximum(cnt,1)[...,None]; hole=cnt<1 # cut away for the little river: what its neighbours have
        for _ in range(60):
            if not hole.any(): break
            g=(~hole).astype(float)[...,None]; u=lambda a:np.concatenate([a[1:],a[-1:]])+np.concatenate([a[:1],a[:-1]])+np.roll(a,1,1)+np.roll(a,-1,1); q,z=u(c*g),u(g); new=hole&(z[...,0]>0); c[new]=(q/np.maximum(z,1))[new]; hole&=~new
        y=c@[.3,.59,.11]; y0=y.copy()
        for _ in range(6):
            q=np.stack([np.roll(np.vstack([y[:1]]*max(0,-di)+[y[max(0,di):NR+min(0,di)]]+[y[-1:]]*max(0,di)),-dj,1) for di in (-1,0,1) for dj in (-1,0,1) if di or dj]); mid=np.median(q,0); y=y+how*np.maximum(0,mid*.97-y)
        for _ in range(2): q=np.vstack([y[:1],y,y[-1:]]); y=y+how*.5*((q[:-2]+q[2:]+np.roll(y,1,1)+np.roll(y,-1,1))/4-y)
        # what was nearly black has lost its colour too: it takes that of its neighbours, the more the darker it was
        h=c/np.maximum(y0,.004)[...,None]; f=y/np.maximum(y0,.004); w=(1/np.maximum(f,1)**4)[...,None]; H,Wt=h*w,w
        for _ in range(8): u=lambda a:(lambda q:a+.5*(q[:-2]+q[2:]+np.roll(a,1,1)+np.roll(a,-1,1)))(np.concatenate([a[:1],a,a[-1:]])); H,Wt=u(H)/3,u(Wt)/3
        t=np.clip((f-1.04)/.25,0,1)[...,None]; h=h*(1-t)+H/np.maximum(Wt,1e-9)*t; K.append(np.where((f>1.01)|(f<.99),y/np.maximum(h@[.3,.59,.11],1e-6),-1)[...,None]*h); full.append(np.where(K[-1]>=0,K[-1],c)); red=np.argwhere((full[-1][...,0]>full[-1][...,1]*.85)&(full[-1][...,1]>.02)); print('  reddish points',[(int(q),int(z),round(float(rs[q]*math.cos(z*math.tau/NA)),1),round(float(rs[q]*math.sin(z*math.tau/NA)),1),[round(float(x),2) for x in full[-1][q,z]],[round(float(x),3) for x in c[q,z]]) for q,z in red if -45<rs[q]*math.cos(z*math.tau/NA)<-15 and -45<rs[q]*math.sin(z*math.tau/NA)<-15][:12]) if 'red' in ARG else 0; print(['night','day'][k],'lifted by more than a tenth:',int((f>1.1).sum()),'most',round(float(f.max()),2))
    for nv,t,C,m,i,j,mid,fi,fj,yy,lip,lj,ly in todo:
        for k in (0,1):
            c8=C[k]*252
            if m is not None: z=K[k][i,j]; c8[m]=np.where(z>=0,np.clip(z*252,0,252),c8[m])
            if m is not None and len(mid): i0=np.floor(fi).astype(int).clip(0,NR-2); j0=np.floor(fj).astype(int); u,v=(fi-i0)[:,None],(fj-j0)[:,None]; A=full[k]; T=(A[i0,j0%NA]*(1-u)+A[i0+1,j0%NA]*u)*(1-v)+(A[i0,(j0+1)%NA]*(1-u)+A[i0+1,(j0+1)%NA]*u)*v; w=(how[i0,0]*(1-u[:,0])+how[i0+1,0]*u[:,0])[:,None]; B=lambda A:(A[i0,j0%NA]*(1-u[:,0])+A[i0+1,j0%NA]*u[:,0])*(1-v[:,0])+(A[i0,(j0+1)%NA]*(1-u[:,0])+A[i0+1,(j0+1)%NA]*u[:,0])*v[:,0]; got=B((cnt>0)*1.); dy=np.abs(yy-B(LY/np.maximum(cnt,1))/np.maximum(got,1e-6)); q=np.clip((dy-.12)/.3,0,1); w=w*(1-q*q*(3-2*q))[:,None]*(got>.99)[:,None]; c8[mid]=c8[mid]*(1-w)+np.clip(T*252,0,252)*w
            if m is not None and len(lip): # where the bank ends a hand's breadth under the grass it was worked out in the dark: it takes the light of the grass over it, less and less down the slope
                q=np.clip((ly-.12)/.75,0,1); q=1-q*q*(3-2*q); T=c8[lj]; W3=np.array([.3,.59,.11]); q=q*np.clip((T@W3-c8[lip]@W3)/np.maximum(T@W3,1)/.15,0,1); c8[lip]=c8[lip]*(1-q[:,None])+T*q[:,None]
            g=np.round(c8[:,1]/lum).astype(np.int64); out[t+k*3*nv:t+(k+1)*3*nv]=delta(g).tobytes()+b''.join(delta(np.round((c8[:,q]-g*lum)/tint).astype(np.int64)).tobytes() for q in (0,2))
    if 'look' in ARG: return
    open(ROOT+'square.w3d','wb').write(out); z=gzip.compress(bytes(out),9,mtime=0); open(ROOT+'square.w3d.gz','wb').write(z); print('written',len(out)//1024,'KB, squeezed',len(z)//1024)
if __name__=='__main__': run()
