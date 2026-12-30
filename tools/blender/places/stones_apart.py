"""stones_apart.py [SITE] [--look]: no two pieces of the village's ground have their tops in one plane. After paths_round.py. Needs shapely (pip).
   Where two paving stones lay over each other at the very same height the picture could not tell which is in front, and a patch flickered as one turned (found by tests/shimmer.mjs, 30 Dec 2026).
   Every flat top is looked at, whatever part it belongs to; of two that lie over each other within 5 mm the smaller piece is lifted a little, as a whole."""
import sys,os,json,struct,gzip,math; H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H,os.path.dirname(H)]
import numpy as np, shapely; from shapely.geometry import Polygon; from shapely.ops import unary_union; from shapely.strtree import STRtree
src=open(os.path.join(H,'paths.py')).read(); __name__='paths'; exec(src[src.index('import numpy'):src.index("if __name__=='__main__'")])
NEAR=.005; LIFT=.009
if sys.argv[0].endswith('stones_apart.py'):
    site=[a for a in sys.argv[1:] if a[:2]!='--']; site=site[0] if site else os.path.join(H,'../../..')
    for f in ('square','square-light'):
        p=os.path.join(site,'places3d',f+'.w3d'); buf=open(p,'rb').read(); n=struct.unpack('<I',buf[4:8])[0]; h=json.loads(buf[8:8+n]); body=bytearray(buf[8+n:]); at=0; PT=[]
        for part in h['parts']:
            name,nv,nf,core,scale,mid=part[:6]; a0=at; B=np.frombuffer(bytes(body[at:at+nv*13+nf*6]),np.uint8); at+=nv*13+nf*6
            if not name.startswith(('bare','ground')): continue # the ground, and the paving of the square
            X=points(B,nv,scale,mid); T,b=faces(B,nv,nf,part[6] if len(part)>6 else None); PT.append((name,a0,nv,scale,mid,X,T,b,B))
        for turn in range(7):
            K=[]; # pieces: what hangs together, points in one place are one
            for pi,(name,a0,nv,scale,mid,X,T,b,B) in enumerate(PT):
                _,w=np.unique(np.round(X*500).astype(np.int64),axis=0,return_inverse=True); w=w.ravel(); up=np.arange(w.max()+1); F=w[T[:b]]
                for a in range(200):
                    was=up.copy(); m=up[F].min(1); [np.minimum.at(up,F[:,j],m) for j in range(3)]; up=up[up]
                    if (was==up).all(): break
                own=up[w]; q=X[T[:b]]; c=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]); flat=np.nonzero((c[:,1]>.97*np.linalg.norm(c,axis=1))&(c[:,1]>1e-5))[0]
                size=np.bincount(own[T[flat,0]],weights=c[flat,1]/2,minlength=len(up))
                for i in flat: K.append((Polygon(q[i][:,[0,2]]),q[i],pi,own[T[i,0]],size[own[T[i,0]]],own))
            G=[k[0] for k in K]; S=STRtree(G); I,J=S.query(G,predicate='intersects'); m=I<J; I,J=I[m],J[m]; much={}
            for i,j in zip(I,J):
                a,b_=K[i],K[j]
                if (a[2],a[3])==(b_[2],b_[3]) or min(a[1][:,1].max(),b_[1][:,1].max())+NEAR<max(a[1][:,1].min(),b_[1][:,1].min()): continue
                o=a[0].intersection(b_[0])
                if o.area<.0004: continue
                x,z=o.centroid.x,o.centroid.y
                def y(t): A=np.array([[t[0,0],t[0,2],1],[t[1,0],t[1,2],1],[t[2,0],t[2,2],1]]); return float(np.array([x,z,1])@np.linalg.solve(A,t[:,1]))
                if abs(y(a[1])-y(b_[1]))>NEAR: continue
                k=tuple(sorted([(a[2],a[3]),(b_[2],b_[3])])); r=much.setdefault(k,[0,x,z,{},0]); r[0]+=o.area; r[3][(a[2],a[3])]=a; r[3][(b_[2],b_[3])]=b_
            bad={k:r for k,r in much.items() if r[0]>.004}; print(f,'round',turn,len(bad),'pairs of tops in one plane,',round(sum(r[0] for r in bad.values()),2),'square metres; the largest',[(round(r[0],3),round(r[1],1),round(r[2],1)) for r in sorted(bad.values(),key=lambda r:-r[0])[:6]])
            if not bad or '--look' in sys.argv: break
            done=set()
            for k,r in sorted(bad.items(),key=lambda q:-q[1][0]):
                s,g=sorted(r[3].values(),key=lambda a:a[4])
                if (s[2],s[3]) in done or (g[2],g[3]) in done: continue
                if s[4]>6: continue # two paths that cross on a slope meet in a line, that is no patch
                done.add((s[2],s[3])); PT[s[2]][5][s[5]==s[3],1]+=LIFT
        if '--look' in sys.argv: continue
        for name,a0,nv,scale,mid,X,T,b,B in PT:
            Q=np.round((X-mid)*scale).astype(np.int64); old=np.round((points(B,nv,scale,mid)-mid)*scale).astype(np.int64)
            if (Q==old).all(): continue
            e=np.diff(Q,axis=0,prepend=0)%65536; body[a0:a0+6*nv]=b''.join((e[:,k]&255).astype(np.uint8).tobytes() for k in range(3))+b''.join((e[:,k]>>8).astype(np.uint8).tobytes() for k in range(3))
        data=buf[:8+n]+bytes(body); assert len(data)==len(buf); open(p,'wb').write(data); open(p+'.gz','wb').write(gzip.compress(data,9,mtime=0))
