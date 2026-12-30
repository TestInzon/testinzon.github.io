"""paths.py [SITE]: the village's paths meet its bridges, its doors and one another. No Blender needed, ten seconds; after a new bake and before trees.py. Run twice it changes nothing.
   The owner, 30 Dec 2026: "This bridge from the castle is misaligned to the path". The path bent past the near end of the stone bridge, behind it it began four metres too late, the one along the river ran into the
   water, the one to the mill stopped in the grass, the one to the castle ran into a tower, and beside the paving a strip of grass showed.
   A path is a ribbon laid over the ground (square.py, ROADS: where the trees keep away from it). What lies near its old line is carried over to the new one; faces and colours stay. `ways` in the file's head, every path's
   middle line, says that it was done; tests/ways.mjs measures them."""
import sys,os,json,struct,gzip,math,base64; H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H,os.path.dirname(H)]
import numpy as np; src=open(os.path.join(H,'trees.py')).read(); exec(src[src.index('import no_blender'):src.index('trees=[]; wood=[]')]); curve=square.curve
BX=9.5; BZ=float(square.river(BX)); BY=square.gy(BX,BZ+14.5)+.12; M_=(BX+math.sin(-.02)*14.32,BZ+14.32); F_=(BX-math.sin(-.02)*13.75,BZ-13.75); P0=square.PLAZA
def line(P,n=10): return curve([tuple(p) for p in P],n)
def bend(a,ta,b,tb,k=1.,n=40): # from a, going ta, to b, going tb
    a,b=np.array(a,float),np.array(b,float); l=np.hypot(*(b-a))*k; ta,tb=[np.array(t,float)/np.hypot(*t)*l for t in (ta,tb)]; t=np.linspace(0,1,n)[:,None]; return (2*t**3-3*t*t+1)*a+(t**3-2*t*t+t)*ta+(-2*t**3+3*t*t)*b+(t**3-t*t)*tb
PATH={False:None,True:None}
OLD=[curve(r) for r in square.ROADS]; A=(3.42,-37.8); q=2.76
""" each new line: (which old one, half its width, [(a point of the old line, the point of the new one it goes to), ...], the new line) """
castle=(30+math.sin(.12)*3.55,-90+math.cos(.12)*3.55); mill=(-50+math.sin(1.07)*3.55,-40+math.cos(1.07)*3.55)
n0=bend(A,(math.sin(q),math.cos(q)),M_,(.02,-1),.95); n1=np.concatenate([bend(F_,(.02,-1),(12.4,-81.6),(.55,-.83),1.),line([(12.4,-81.6),(17.5,-84.2),(23.5,-82.2),(28.6,-82.0)])[1:],bend((28.6,-82.0),(1,-.12),castle,(.12,-1),1.1,16)[1:]])
n4=line([(6.0,-41.4),(5.5,-44.2),(4.7,-46.4),(2.4,-47.5),(-4,-47.5),(-16,-46),(-28,-41),(-39,-35.2),(-44.6,-35.8),mill]); n5=line([(9.3,-41.0),(11.6,-40.9),(13.6,-39.2),(16.2,-37.9),(20,-36.9),(24,-34.5),(28,-34.3),(33,-35),(40,-34),(46,-20),(43.7,-5.2)])
NEW=[(0,1.9,[(A,A),((OLD[0][np.argmin(abs(OLD[0][:,1]+50.6))]),M_)],n0,(-51,-37.8)),(0,1.9,[((OLD[0][np.argmin(abs(OLD[0][:,1]+75.6))]),F_),(OLD[0][-1],castle)],n1,(-99,-74)),(4,1.2,[(OLD[4][0],n4[0]),((-16,-46),(-16,-46)),((-28,-41),(-28,-41)),(OLD[4][-1],mill)],n4,None),(5,1.2,[(OLD[5][0],n5[0]),((40,-34),(40,-34)),((46,-20),(46,-20)),(OLD[5][-1],n5[-1])],n5,None)]
class Line:
    def __init__(s,P): s.P=np.array(P,float); s.S=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(s.P,axis=0).T))]); t=np.gradient(s.P,axis=0); s.T=t/np.linalg.norm(t,axis=1,keepdims=True)
    def of(s,X): # how far along it, how far to its side
        a=s.P[:-1]; d=np.diff(s.P,axis=0); L=(d**2).sum(1); u=np.clip(((X[:,None]-a[None])*d[None]).sum(2)/L[None],0,1); lo=np.zeros(len(X)); u2=((X[:,None]-a[None])*d[None]).sum(2)/L[None]; c=a[None]+d[None]*u[...,None]; D=np.hypot(X[:,None,0]-c[...,0],X[:,None,1]-c[...,1]); k=D.argmin(1); i=np.arange(len(X))
        uu=u[i,k]; uu=np.where((k==0)&(u2[i,k]<0),u2[i,k],uu); uu=np.where((k==len(a)-1)&(u2[i,k]>1),u2[i,k],uu); n=np.stack([-d[k,1],d[k,0]],1)/np.sqrt(L[k])[:,None]; return s.S[k]+uu*np.sqrt(L[k]),((X-a[k])*n).sum(1),D[i,k]
    def at(s,q,d): e=np.clip(q,0,s.S[-1]); x=np.stack([np.interp(e,s.S,s.P[:,i]) for i in (0,1)],1); t=np.stack([np.interp(e,s.S,s.T[:,i]) for i in (0,1)],1); t/=np.linalg.norm(t,axis=1,keepdims=True); return x+t*(q-e)[:,None]+np.stack([-t[:,1],t[:,0]],1)*d[:,None]
def n_of(P): L=Line(P).S[-1]; return max(2,int(L/(.5 if L<40 else 1.5)))
AX=np.array([math.sin(-1.017),math.cos(-1.017)]); MB=(-32.185,-38.593,3.425) # the plank bridge on the way to the mill: half a metre wider than the path, which opens towards it
def rise(x,z): # behind the stone bridge the ground lay up to half a metre over the bridge's end: it is cut down to a gentle slope there
    x,z=np.asarray(x,float),np.asarray(z,float); u,v=np.abs(x-BX),BZ-14.32-z; d=np.hypot(np.maximum(0,u-2.1)*1.9,np.maximum(0,v)); k=(v>-3)&(d<6); out=np.zeros(np.shape(x))
    if k.any(): X_,Z_,d_=np.atleast_1d(x)[np.atleast_1d(k)],np.atleast_1d(z)[np.atleast_1d(k)],np.atleast_1d(d)[np.atleast_1d(k)]; g=LAND(X_,Z_); e=np.minimum(0,BY-.24+.36*np.maximum(0,d_-.7)-g)*smooth_(6,4.5,d_); out=np.atleast_1d(out); out[np.atleast_1d(k)]=e; out=out.reshape(np.shape(x))
    return out
LAND=np.vectorize(lambda x,z:float(square.gy(x,z)))
def smooth_(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
BARY=np.array([[i/5,j/5,1-(i+j)/5] for i in range(6) for j in range(6-i)])
def ours(X): c=X.mean(0); return abs(c[0]-BX)<2.8 and abs(c[2]-BZ)<15.4 # a stone or a lamp of the bridge
class Lie: # how high the ground really lies, by its own triangles: between two of its points it is flat, not round
    def __init__(s): s.t=[]
    def add(s,T): s.t.append(T)
    def ready(s):
        T=np.concatenate(s.t); a,b,c=T[:,0],T[:,1],T[:,2]; s.T=T; s.w=(b[:,2]-c[:,2])*(a[:,0]-c[:,0])+(c[:,0]-b[:,0])*(a[:,2]-c[:,2]); k=np.abs(s.w)>1e-9; s.T,s.w=T[k],s.w[k]; s.lo,s.hi=s.T.min(1),s.T.max(1); s.net={}
        for i in range(len(s.T)):
            for x in range(int(s.lo[i,0]//2),int(s.hi[i,0]//2)+1):
                for z in range(int(s.lo[i,2]//2),int(s.hi[i,2]//2)+1): s.net.setdefault((x,z),[]).append(i)
        return s
    def y(s,x,z,no=-99.):
        L=s.net.get((int(x//2),int(z//2)))
        if not L: return no
        a,b,c=s.T[L,0],s.T[L,1],s.T[L,2]; w=s.w[L]; u=((b[:,2]-c[:,2])*(x-c[:,0])+(c[:,0]-b[:,0])*(z-c[:,2]))/w; v=((c[:,2]-a[:,2])*(x-c[:,0])+(a[:,0]-c[:,0])*(z-c[:,2]))/w; k=(u>-1e-6)&(v>-1e-6)&(u+v<1+1e-6)
        return float((u*a[:,1]+v*b[:,1]+(1-u-v)*c[:,1])[k].max()) if k.any() else no
def points(B,nv,scale,mid): return np.stack([((np.cumsum(B[k*nv:(k+1)*nv].astype(np.int64)+(B[(k+3)*nv:(k+4)*nv].astype(np.int64)<<8))+32768)%65536-32768) for k in range(3)],1)/scale+np.array(mid)
def faces(B,nv,nf,away):
    m=nf*3; I0=B[13*nv:13*nv+m].astype(np.int64)|B[13*nv+m:13*nv+2*m].astype(np.int64)<<8; base=away[0][0]*3 if away else m; idx=np.empty(m,np.int64); z0=I0[:base]==0; top=np.concatenate([[0],np.cumsum(z0)[:-1]]) if base else np.zeros(0,int); idx[:base]=top-I0[:base]; h_=I0[base:]; idx[base:]=np.cumsum(np.where(h_&1,-(h_+1)//2,h_//2)); return idx.reshape(-1,3),base//3
if __name__=='__main__':
    site=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'../../..'); G=np.vectorize(lambda x,z:float(square.gy(x,z))+float(rise(x,z))) ; old=[Line(P) for P in OLD]; new=[Line(n[3]) for n in NEW]
    for f in ('square','square-light','square-park','square-park-light'):
        p=os.path.join(site,'places3d',f+'.w3d'); buf=bytearray(open(p,'rb').read()); n=struct.unpack('<I',buf[4:8])[0]; h=json.loads(buf[8:8+n])
        if 'ways' in h and '--again' not in sys.argv: print(f,'done before'); continue
        at=8+n; fine,tint=h['fine']; moved=0; sunk=0
        if 'walk' in h: # what a path looks like in the open, by night and by day: the middle of all of them
            o=at; got=[]
            for part in h['parts']:
                nv,nf=part[1:3]; B=np.frombuffer(bytes(buf[o:o+nv*13]),np.uint8); o+=nv*13+nf*6
                if not part[0].startswith('bare'): continue
                X=np.stack([((np.cumsum(B[k*nv:(k+1)*nv].astype(np.int64)+(B[(k+3)*nv:(k+4)*nv].astype(np.int64)<<8))+32768)%65536-32768) for k in range(3)],1)/part[4]+np.array(part[5]); q=[(np.cumsum(B[(6+k)*nv:(7+k)*nv].astype(np.int64))%256 if k%3==0 else (np.cumsum(B[(6+k)*nv:(7+k)*nv].astype(np.int64))+128)%256-128) for k in range(6)]
                w=np.nonzero((np.min([old[i].of(X[:,[0,2]])[2] for i in (1,2,3,4)],0)<1.9)&(q[3]*fine+q[4]*tint>=q[3]*fine))[0]; w=[i for i in w if .04<X[i,1]-square.gy(X[i,0],X[i,2])<.5]; got.append(np.stack(q,1)[w])
            PATH[f.endswith('light')]=np.median(np.concatenate(got),0).astype(int).tolist(); print(f,'a path in the open',PATH[f.endswith('light')])
        lies=Lie(); ribbon=Lie(); o=at
        for part in h['parts']:
            nv,nf=part[1:3]; B=np.frombuffer(bytes(buf[o:o+nv*13+nf*6]),np.uint8); o+=nv*13+nf*6
            if part[0].startswith(('ground','bare','near')): X=points(B,nv,part[4],part[5]); X[:,1]+=rise(X[:,0],X[:,2]); T,b=faces(B,nv,nf,part[6] if len(part)>6 else None); T=T[:b]; q=X[T]; g_=np.cumsum(B[9*nv:10*nv].astype(np.int64))%256; r_=(np.cumsum(B[10*nv:11*nv].astype(np.int64))+128)%256-128; earth=(g_*fine+r_*tint<g_*fine*.985)[T].any(1); k=np.zeros(len(q),bool); m=q[:,:,[0,2]].mean(1); k=np.min([L.of(m)[2] for L in new],0)<9; k&=np.abs(np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0])[:,1])>.35*np.linalg.norm(np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]),axis=1); g_=np.stack([LAND(q[k][:,i,0],q[k][:,i,2])+rise(q[k][:,i,0],q[k][:,i,2]) for i in range(3)],1) if k.any() else np.zeros((0,3)); lies.add(q[k][(np.abs(q[k][:,:,1]-g_)<.06).all(1)&earth[k]] if k.any() else q[:0]) # the grass itself, no path and nothing that stands on it
        lies=lies.ready() if lies.t and sum(map(len,lies.t)) else None
        for part in h['parts']:
            name,nv,nf,core,scale,mid=part[:6]; away=part[6] if len(part)>6 else None; o=at; at+=nv*13+nf*6
            if not name.startswith(('bare','near','ground','park')): continue
            B=np.frombuffer(bytes(buf[o:at]),np.uint8); pos=np.stack([((np.cumsum(B[k*nv:(k+1)*nv].astype(np.int64)+(B[(k+3)*nv:(k+4)*nv].astype(np.int64)<<8))+32768)%65536-32768) for k in range(3)],1); X=pos/scale+np.array(mid)
            d0=9*nv; g_=np.cumsum(B[d0:d0+nv].astype(np.int64))%256; r_=(np.cumsum(B[d0+nv:d0+2*nv].astype(np.int64))+128)%256-128; red,green=g_*fine+r_*tint,g_*fine
            m=nf*3; I0=B[13*nv:13*nv+m].astype(np.int64)|B[13*nv+m:13*nv+2*m].astype(np.int64)<<8; base=away[0][0]*3 if away else m; idx=np.empty(m,np.int64); z0=I0[:base]==0; top=np.concatenate([[0],np.cumsum(z0)[:-1]]) if base else np.zeros(0,int); idx[:base]=top-I0[:base]; h_=I0[base:]; idx[base:]=np.cumsum(np.where(h_&1,-(h_+1)//2,h_//2)); T=idx.reshape(-1,3)
            xz=X[:,[0,2]]; near=np.min([L.of(xz)[2] for L in old],0)<2.3
            if not near.any() and not any((L.of(xz)[2]<2.3).any() for L in new): continue
            lie=np.zeros(nv); w=np.nonzero(near)[0]
            if len(w): lie[w]=X[w,1]-np.array([square.gy(*q) for q in xz[w]])
            planes=[(np.cumsum(B[(6+k)*nv:(7+k)*nv].astype(np.int64))%256 if k%3==0 else (np.cumsum(B[(6+k)*nv:(7+k)*nv].astype(np.int64))+128)%256-128) for k in range(6)]; new_=[q.copy() for q in planes]; paint=False
            low=X[:,1]-np.array([square.gy(*q) for q in xz]) if np.hypot(xz[:,0]-BX,xz[:,1]-BZ+14).min()<8 else np.full(nv,9.)
            path=near&(lie>.006)&(lie<.62)&(red>=green*.985)
            # pieces that hang together
            up=np.arange(nv)
            def root(i):
                while up[i]!=i: up[i]=up[up[i]]; i=up[i]
                return i
            for a,b,c in T: ra=root(a); [up.__setitem__(root(j),ra) for j in (b,c)]
            R=np.array([root(i) for i in range(nv)]); Y=X.copy(); touched=np.zeros(nv,bool); R=np.array([root(i) for i in range(nv)]); land_=np.zeros(nv,bool)
            if low.min()<9:
                for g in np.unique(R): v=R==g; m=xz[v].mean(0); land_[v]=np.ptp(X[v,0])>10 or abs(m[0]-BX)>2.7 or m[1]<BZ-15 # the ground and what grows on it, never the bridge's own stones
            e=rise(xz[:,0],xz[:,1])*(np.abs(low)<.9)*~path*land_; Y[:,1]+=e; touched|=np.abs(e)>.002
            CLEAR=PATH[f.endswith('light')] # a path in the open: what was shaded by a bridge or a tower there isn't where it goes now
            gone=[]; small=[]
            for g in np.unique(R):
                v=np.nonzero(R==g)[0]
                if len(v)<400 and np.ptp(X[v],0).max()<1.5 and not ours(X[v]): small.append(v)
                if path[v].mean()>.85 and len(v)>5 and np.ptp(X[v][:,[0,2]],0).max()>1.5:
                    best=min(range(len(old)),key=lambda i:np.mean(old[i].of(xz[v])[2]))
                    if best>5: continue # the harbour's two lie right (square.py)
                    if best in (1,2,3): # to the paving's edge
                        s,d,_=old[best].of(xz[v]); e=v[s<s.min()+.35]; r=np.hypot(X[e,0],X[e,2])
                        if r.min()<19: k=(P0+.12)/r; Y[e,0]*=k; Y[e,2]*=k; touched[e]=True; moved+=len(e)
                        continue
                    for (ri,hw,pairs,_,zone),L in zip(NEW,new):
                        if ri!=best: continue
                        O=old[ri]; so=[float(O.of(np.array([a],float))[0][0]) for a,b in pairs]; sn=[float(L.of(np.array([b],float))[0][0]) for a,b in pairs]; s,d,_=O.of(xz[v]); m_=s>so[0]-.01
                        if zone: m_&=(X[v,2]>zone[0])&(X[v,2]<zone[1])
                        if not m_.any(): continue
                        w=v[m_]; s,d=s[m_],d[m_]; t=np.interp(s,so,sn); t=np.where(s>so[-1],sn[-1]+(s-so[-1])*.2,t); wide=1+(.36*np.exp(-((np.abs(np.hypot(*(L.at(t,0*d)-MB[:2]).T)-MB[2]-.3))/1.8)**2) if ri==4 else 0); q=L.at(t,np.clip(d,-hw-.12,hw+.12)*wide); y=np.array([(lies.y(*c_) if lies else -99.) for c_ in q]); y=np.where(y<-90,G(q[:,0],q[:,1]),y)+np.clip(lie[w],.03,.3)
                        if ri==0: # onto the bridge: as high as its first stones
                            for e in (0 if zone[1]<-60 else sn[-1],): k=np.clip(1-abs(t-e)/1.6,0,1); y=y*(1-k)+(BY+.015)*k
                        else: k=np.clip(1-t/2.2,0,1); y-=.09*k; k=np.clip((t-L.S[-1]+2.2)/1.2,0,1)*(ri==5); y-=.10*k # where it leaves another path it lies under that one
                        far=np.clip((np.hypot(X[w,0]-q[:,0],X[w,2]-q[:,1])-.5)/1.2,0,1); paint|=bool((far>0).any()); [c_.__setitem__(w,np.round(o_[w]*(1-far)+far*(m2+(o_[w]-m2)*.12)).astype(np.int64)) for c_,o_,m2 in zip(new_,planes,CLEAR)]; l_=(q-MB[:2])@AX; k=(ri==4)&(np.abs(l_)<MB[2]+.75)&(np.abs(l_)>MB[2]-1.2); q=q+(np.where(k,np.sign(l_)*(MB[2]-.3)-l_,0))[:,None]*AX; Y[w,0],Y[w,1],Y[w,2]=q[:,0],y,q[:,1]; mine=np.zeros(nv,bool); mine[w]=True; edge=np.zeros(nv,bool); edge[w]=np.abs(d)>hw*.75; F_t=T[mine[T].all(1)]
                        all_=np.zeros(nv)
                        for turn in range(9 if lies else 0): # nowhere does the grass come through
                            up_=np.zeros(nv); 
                            for t_ in F_t:
                                for u_ in BARY:
                                    v_=u_@Y[t_]; g_=lies.y(v_[0],v_[2]); k_=g_+.03-v_[1]
                                    if not 0<k_<.6: continue
                                    if u_.max()<.999 and u_[~edge[t_]].sum()<.55: m_=t_[(u_>.3)&edge[t_]]; up_[m_]=np.maximum(up_[m_],np.minimum(k_,np.maximum(0,.10-all_[m_]))); continue
                                    m_=t_[(u_>.999)|((u_>.05)&~edge[t_])]; up_[m_]=np.maximum(up_[m_],k_ if u_.max()<.999 else k_-.02) # its edges stay on the grass, or one sees under them
                            up_=np.minimum(up_,.3-all_); all_+=up_; Y[:,1]+=up_
                            if up_.max()<.004: break
                        touched[w]=True; moved+=len(w)
                elif not name.startswith('ground') and len(v)<400 and np.ptp(X[v],0).max()<1.5 and not ours(X[v]): # a flower or a tuft that would stand on the new way goes under it
                    c=X[v][:,[0,2]].mean(0)[None]
                    if any(float(L.of(c)[2][0])<n_[1]+.1 for L,n_ in zip(new,NEW)) and -.5<X[v,1].min()-square.gy(*c[0])<1.3: Y[v,1]-=2.2; touched[v]=True; sunk+=1; gone.append(c[0])
            for v in small if gone else []: # a flower goes with its leaves
                if not touched[v].any() and np.hypot(*(np.array(gone)-X[v][:,[0,2]].mean(0)).T).min()<.5: Y[v,1]-=2.2; touched[v]=True
            k=touched[T].all(1)&path[T].all(1); k[faces(B,nv,nf,away)[1]:]=False
            if k.any(): ribbon.add(Y[T[k]])
            if touched.any():
                P=np.round((Y-np.array(mid))*scale).astype(np.int64)
                if abs(P).max()>32767: print('out of the box',name,abs(P).max())
                P[~touched]=pos[~touched]
                for k in range(3): e=np.diff(P[:,k],prepend=0)%65536; buf[o+k*nv:o+(k+1)*nv]=(e&255).astype(np.uint8).tobytes(); buf[o+(k+3)*nv:o+(k+4)*nv]=(e>>8).astype(np.uint8).tobytes()
            if paint:
                for k,q in enumerate(new_): e=np.diff(q,prepend=0)%256; buf[o+(6+k)*nv:o+(7+k)*nv]=e.astype(np.uint8).tobytes()
        if 'walk' not in h: h['ways']=1; q_=json.dumps(h,separators=(',',':')).encode(); q_+=b' '*(-len(q_)%4); out=bytes(buf[:4])+struct.pack('<I',len(q_))+q_+bytes(buf[8+n:]); open(p,'wb').write(out); open(p+'.gz','wb').write(gzip.compress(out,9,mtime=0)); print(f,sunk,'flowers out of the way'); continue
        # the kind of ground, and the lines themselves
        w=h['walk']; k=[]; run=base64.b64decode(w['k']); [k.extend([run[i]]*run[i+1]) for i in range(0,len(run),2)]; K=np.array(k,np.uint8).reshape(w['nz'],w['nx']); x=w['x']+(np.arange(w['nx'])+.5)*w['c']; z=w['z']+(np.arange(w['nz'])+.5)*w['c']; XX,ZZ=np.meshgrid(x,z); C=np.stack([XX.ravel(),ZZ.ravel()],1); C2=C[(abs(C)<104).all(1)]
        lines=[(old[0].P[old[0].P[:,1]>A[1]],1.9),(old[1].P,1.9),(old[2].P,1.9),(old[3].P,1.9)]+[(n_[3],n_[1]) for n_ in NEW]+[(L.P,1.45) for L in old[6:]]; on=np.zeros(K.size,bool); inside=np.nonzero((abs(C)<104).all(1))[0]
        for P,hw in lines: on[inside]|=Line(P).of(C2)[2]<hw+.05
        K=K.ravel(); K[(K==0)&~on]=2; K[on&((K==2)|(K==3))]=0; cut=np.concatenate([[0],np.nonzero(np.diff(K))[0]+1,[len(K)]]); run=[]
        for a,b in zip(cut[:-1],cut[1:]):
            while b>a: m_=min(255,b-a); run+=[int(K[a]),int(m_)]; a+=m_
        D=np.cumsum(np.frombuffer(base64.b64decode(w['d']),np.uint8).reshape(w['nz'],w['nx']),1,dtype=np.int64)&255; D=D.copy(); ribbon.ready(); step=(w['hi']-w['lo'])/254 # one walks on what one sees there: the path, or the grass beside it, and on the bridge its stones
        for j_,i_ in np.argwhere((np.hypot(XX-BX,ZZ-F_[1])<8)&~((np.abs(XX-BX)<2.4)&(ZZ>BZ-14.35))&(D<255)):
            x_,z_=XX[j_,i_],ZZ[j_,i_]; g_=lies.y(x_,z_); y_=max(g_,ribbon.y(x_,z_))
            if g_>-90 and (y_>g_ or float(rise(x_,z_))<0): D[j_,i_]=min(254,max(0,round((y_-w['lo'])/step)))
        w['d']=base64.b64encode(np.diff(D.astype(np.int16),axis=1,prepend=0).astype(np.uint8).tobytes()).decode()
        w['k']=base64.b64encode(bytes(run)).decode(); join=[np.concatenate([lines[0][0],[A]])]+[l[0] for l in lines[1:4]]+[n_[3] for n_ in NEW]+[L.P for L in old[6:]]; hws=[l[1] for l in lines]; h['ways']=[[hw,[[round(float(a),1),round(float(b),1)] for a,b in Line(P).at(np.linspace(0,Line(P).S[-1],n_of(P)),np.zeros(n_of(P)))]] for P,hw in zip(join,hws)]
        W=h.get('wood',[]) # (just baked: trees.py puts them in afterwards) the trees beside the bridge go down with the ground they stand on
        for i in range(0,len(W),7):
            if lies and math.hypot(W[i+1]/100-BX,W[i+3]/100-F_[1])<8: W[i+2]=min(W[i+2],round(100*lies.y(W[i+1]/100,W[i+3]/100,W[i+2]/100+.07)-7))
        q_=json.dumps(h,separators=(',',':')).encode(); q_+=b' '*(-len(q_)%4); out=bytes(buf[:4])+struct.pack('<I',len(q_))+q_+bytes(buf[8+n:]); open(p,'wb').write(out); open(p+'.gz','wb').write(gzip.compress(out,9,mtime=0)); print(f,moved,'points of the paths moved,',sunk,'flowers out of the way')
