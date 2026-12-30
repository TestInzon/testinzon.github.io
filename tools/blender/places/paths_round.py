"""paths_round.py [SITE] [--again]: where two paths of the village meet the corner is round, and no path has a kink at its edge. After paths.py, before trees.py. Needs shapely (pip).
   The owner's helper, 30 Dec 2026, looking at the photo of the castle's bridge: "straight sharp corners". The paths are ribbons laid across one another: their edges cross as they come, and in a bend they are short straight pieces.
   So their outline as seen from above is taken whole, its inner corners are filled with an arc (ROUND metres) and its outer kinks swell a little; what is new of it is one more small part of the file, 'bare8', laid on the grass."""
import sys,os,json,struct,gzip,math,base64; H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H,os.path.dirname(H)]
import numpy as np, shapely; from shapely.geometry import Polygon,Point,box; from shapely.ops import unary_union; from shapely import affinity
src=open(os.path.join(H,'paths.py')).read(); __name__='paths'; exec(src[src.index('import numpy'):src.index("if __name__=='__main__'")]); ROUND=2.2; UP=.032
def cr(a,b): return a[0]*b[1]-a[1]*b[0]
def spline(R,n=5): # through the outline's own corners, so that a row of straight pieces becomes a curve
    P=np.array(R.coords)[:-1]; m=len(P)
    if m<8: return Polygon(R)
    out=[]
    for i in range(m):
        a,b,c,d=P[i-1],P[i],P[(i+1)%m],P[(i+2)%m]; l=np.hypot(*(c-b)); u1,u2=(c-a),(d-b); t1=u1/max(1e-9,np.hypot(*u1))*l; t2=u2/max(1e-9,np.hypot(*u2))*l; e=(c-b)/max(l,1e-9)
        if l>3 or (t1@e)<.8*l or (t2@e)<.8*l: out.append(b[None]); continue # a long straight side or a real corner stays what it is
        t=np.arange(n)[:,None]/n; out.append((2*t**3-3*t*t+1)*b+(t**3-2*t*t+t)*t1+(-2*t**3+3*t*t)*c+(t**3-t*t)*t2)
    q=Polygon(np.concatenate(out)); return q if q.is_valid else q.buffer(0)
if sys.argv[0].endswith('paths_round.py'):
    site=[a for a in sys.argv[1:] if a[:2]!='--']; site=site[0] if site else os.path.join(H,'../../..')
    lines=[Line(P) for P in OLD]+[Line(n[3]) for n in NEW]
    for f in ('square','square-light')[:1 if '--only' in sys.argv else 2]:
        p=os.path.join(site,'places3d',f+'.w3d'); buf=open(p,'rb').read(); n=struct.unpack('<I',buf[4:8])[0]; h=json.loads(buf[8:8+n]); body=buf[8+n:]; assert h.get('ways'),'paths.py first'
        if h['parts'][-1][0]=='bare8': q=h['parts'].pop(); body=body[:-(q[1]*13+q[2]*6)]
        fine,tint=h['fine']; at=0; tri=[]; pt=[]; tone=[]; lies=Lie()
        for part in h['parts']:
            name,nv,nf,core,scale,mid=part[:6]; B=np.frombuffer(body[at:at+nv*13+nf*6],np.uint8); at+=nv*13+nf*6
            if not name.startswith(('bare','near','ground')): continue
            X=points(B,nv,scale,mid); T,b=faces(B,nv,nf,part[6] if len(part)>6 else None); T=T[:b]; planes=np.stack([(np.cumsum(B[(6+k)*nv:(7+k)*nv].astype(np.int64))%256 if k%3==0 else (np.cumsum(B[(6+k)*nv:(7+k)*nv].astype(np.int64))+128)%256-128) for k in range(6)]+[B[12*nv:13*nv].astype(np.int64)],1); red,green=planes[:,3]*fine+planes[:,4]*tint,planes[:,3]*fine
            xz=X[:,[0,2]]; near=np.min([L.of(xz)[2] for L in lines],0)<2.6; w=np.nonzero(np.min([L.of(xz)[2] for L in lines],0)<9)[0]
            if not len(w): continue
            lie=np.full(nv,9.); lie[w]=X[w,1]-LAND(X[w,0],X[w,2])-rise(X[w,0],X[w,2]); q=X[T]; c=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]); flat=np.abs(c[:,1])>.8*np.linalg.norm(c,axis=1); size=np.hypot(*(q.max(1)-q.min(1))[:,[0,2]].T)
            way=near&(lie>-.12)&(lie<.62)&(red>=green*.985)&(planes[:,3]*fine>40); up_=np.arange(nv); on_=near[T].any(1)
            for a in range(60): # what hangs together, a path is a piece of its own; in a lamp's shade it isn't as yellow as elsewhere
                m=up_[T[on_]].min(1); was=up_.copy(); [np.minimum.at(up_,T[on_][:,j],m) for j in range(3)]; up_=up_[up_]
                if (was==up_).all(): break
            all_=np.bincount(up_,minlength=nv); much=np.bincount(up_,weights=way,minlength=nv)/np.maximum(all_,1); way|=(much[up_]>.5)&(all_[up_]>5)&near&(np.abs(lie)<.7); k=way[T].all(1)&flat; tri.append(q[k]); u=np.unique(T[k]); pt.append(X[u]); tone.append(planes[u])
            g=(np.abs(lie)<.06)[T].all(1)&(red<green*.985)[T].any(1)&(np.abs(c[:,1])>.35*np.linalg.norm(c,axis=1)); lies.add(q[g])
        print(f,'read',len(tri)); lies.ready(); tri=np.concatenate(tri); pt=np.concatenate(pt); tone=np.concatenate(tone)
        U=unary_union([Polygon(t[:,[0,2]]).buffer(.012,join_style=2) for t in tri if abs(cr(t[1,[0,2]]-t[0,[0,2]],t[2,[0,2]]-t[0,[0,2]]))>1e-5]); U=unary_union([g for g in getattr(U,'geoms',[U]) if g.area>3]) # a path, no pebble
        if '--draw' in sys.argv: import pickle; pickle.dump(U,open('/tmp/U.pkl','wb'))
        raw=U; U=U.buffer(.05).buffer(-.05); slit=U.difference(raw).buffer(-.008); slit=unary_union([g.buffer(.03) for g in getattr(slit,'geoms',[slit]) if g.length>.8]) # a blade of grass between two paths that nearly touch
        pave=Point(0,0).buffer(P0+.06,128); W=U.union(pave)
        full=[]
        for g in getattr(W,'geoms',[W]): g=g.simplify(.03); full.append(Polygon(spline(g.exterior).exterior,[spline(r).exterior for r in g.interiors if Polygon(r).area>1.5]).buffer(0))
        S=unary_union(full+[W]); S=S.buffer(ROUND,24).buffer(-ROUND,24); S=S.union(S.buffer(4,32).buffer(-4,32))
        new=S.difference(U.buffer(.002)).difference(pave.buffer(.03)); new=new.buffer(-.022).buffer(.05,8).intersection(S).difference(U.buffer(-.16)).simplify(.012) # nothing narrower than a finger
        new=new.union(slit.simplify(.012))
        best={} # and where the grass itself stands higher than a path that lies in it
        for t in tri:
            e=np.hypot(*(t[[1,2,0]]-t)[:,[0,2]].T).max(); k=max(1,int(math.ceil(e/.11))); i,j=np.meshgrid(np.arange(k+1),np.arange(k+1)); m_=(i+j)<=k; u,v=i[m_]/k,j[m_]/k; q=t[0]+u[:,None]*(t[1]-t[0])+v[:,None]*(t[2]-t[0])
            for x,y_,z in q:
                c=(int(x//.1),int(z//.1))
                if best.get(c,(-9,))[0]<y_: best[c]=(float(y_),float(x),float(z))
        low=[(x,z) for y_,x,z in best.values() if lies.y(x,z)>y_-.003]; print(f,len(best),'spots on paths,',len(low),'where grass comes through')
        if low: over=unary_union([box(x-.075,z-.075,x+.075,z+.075) for x,z in low]).buffer(.06).buffer(-.03); new=new.union(unary_union([g for g in getattr(over,'geoms',[over]) if g.area>.05]).simplify(.03))
        keep_=[box(BX-2.6,BZ-15.1,BX+2.6,BZ+15.4)]+[affinity.translate(affinity.rotate(box(-b[4]-.7,-b[3]-.35,b[4]+.7,b[3]+.35),math.degrees(b[2])*1.,origin=(0,0)),b[0],b[1]) for b in h['stream']['bridges']]
        for k in keep_: new=new.difference(k)
        new=new.difference(box(BX-9,BZ-9.5,BX+16,BZ+9.5)) # the river
        new=new.difference(Polygon([square.hb(u,v) for u,v in ((-15,-3),(15,-3),(15,2.75),(-15,2.75))])) # the harbour's quay
        new=[g for g in getattr(new,'geoms',[new]) if g.geom_type=='Polygon' and g.area>.006]; P_=[]; T_=[]
        dry=lambda x,z: lies.y(x,z)>square.WATER+.5 and min(float(L.of(np.array([[x,z]]))[2][0]) for L in lines)<4.6
        for g in new:
            if g.buffer(-.02).is_empty: continue
            t=shapely.constrained_delaunay_triangles(g.segmentize(.45)); 
            for q in t.geoms:
                c=np.array(q.exterior.coords)[:3]
                if not all(dry(*v) for v in c): continue
                if cr(c[1]-c[0],c[2]-c[0])>0: c=c[::-1]
                T_.append([len(P_)+i for i in range(3)]); P_+=[tuple(np.round(v,3)) for v in c]
        if '--draw' in sys.argv: pickle.dump([U,new],open('/tmp/U-%s.pkl'%f,'wb'))
        if '--only' in sys.argv: print(sum(g.area for g in new),len(new)); continue
        V={}; idx=[V.setdefault(q,len(V)) for q in P_]; P2=np.array(list(V)); T_=np.array(idx).reshape(-1,3); D=np.hypot(P2[:,None,0]-pt[None,:,0],P2[:,None,1]-pt[None,:,2]); i=D.argmin(1); d=D[np.arange(len(P2)),i]
        y=np.array([lies.y(*v) for v in P2])+UP; TOP=np.array([(b_[1],b_[2],b_[0]) for b_ in best.values()]); net={}; [net.setdefault((int(q[0]//.6),int(q[1]//.6)),[]).append(q) for q in TOP]
        for n_,(x,z) in enumerate(P2): # beside a path that swells it lies as high as the path's own edge, or one sees that edge as a green line
            L_=[q for e in (-1,0,1) for g_ in (-1,0,1) for q in net.get((int(x//.6)+e,int(z//.6)+g_),())]
            if L_: L_=np.array(L_); e=np.hypot(L_[:,0]-x,L_[:,1]-z); j=int(e.argmin()); k=max(0.,min(1.,1.15-e[j]/.6)); y[n_]=y[n_]*(1-k)+max(y[n_],L_[j,2]-.006)*k if abs(L_[j,2]-y[n_])<.35 else y[n_]
        for _ in range(6): # nowhere does the grass come through
            up=np.zeros(len(y))
            for t in T_:
                for u in BARY: x,z=u@P2[t]; g=lies.y(x,z)+.022-u@y[t]; up[t[u>.05]]=np.maximum(up[t[u>.05]],g if 0<g<.3 else 0)
            y+=up
            if up.max()<.003: break
        X=np.stack([P2[:,0],y,P2[:,1]],1); mean=np.median(tone[(D<3).any(0)],0); order=np.argsort(D,1)[:,:6]; col=np.round((tone[order].mean(1))).astype(np.int64); nv,nf=len(X),len(T_)
        # in the order the faces first ask for them, as the file wants it
        first={}; [first.setdefault(int(a),len(first)) for a in T_.ravel()]; o=np.array(list(first)); X=X[o]; col=col[o]; T_=np.array([first[int(a)] for a in T_.ravel()]); mid=[round(float(a),4) for a in (X.max(0)+X.min(0))/2]; scale=math.floor(32700/np.abs(X-mid).max()*10)/10; Q=np.round((X-mid)*scale).astype(np.int64); out=b''
        e=np.diff(Q,axis=0,prepend=0)%65536; out+=b''.join((e[:,k]&255).astype(np.uint8).tobytes() for k in range(3))+b''.join((e[:,k]>>8).astype(np.uint8).tobytes() for k in range(3))
        out+=b''.join((np.diff(col[:,k],prepend=0)%256).astype(np.uint8).tobytes() for k in range(6))+col[:,6].astype(np.uint8).tobytes(); top=0; code=[]
        for a in T_: code.append(top-a); top+=a==top
        code=np.array(code,np.int64); out+=(code&255).astype(np.uint8).tobytes()+(code>>8).astype(np.uint8).tobytes(); h['parts'].append(['bare8',nv,nf,[0,nf,0],scale,mid]); print(f,'paths',round(U.area),'square metres,',round(unary_union(new).area,1),'more at',len(new),'corners and bends,',nv,'points',nf,'faces')
        if 'walk' in h: # it is a path for whoever walks there, too: no grass grows on it, and it sounds like one
            w=h['walk']; run=base64.b64decode(w['k']); K=np.repeat(np.frombuffer(run[0::2],np.uint8),np.frombuffer(run[1::2],np.uint8)).copy(); x=w['x']+(np.arange(w['nx'])+.5)*w['c']; z=w['z']+(np.arange(w['nz'])+.5)*w['c']; XX,ZZ=np.meshgrid(x,z); N_=unary_union(new); shapely.prepare(N_); on=shapely.contains_xy(N_,XX.ravel(),ZZ.ravel())&((K==2)|(K==3)); K[on]=0; print(int(on.sum()),'spots to walk on are path now'); cut=np.concatenate([[0],np.nonzero(np.diff(K))[0]+1,[len(K)]]); run=[]
            for a,b in zip(cut[:-1],cut[1:]):
                while b>a: m_=min(255,b-a); run+=[int(K[a]),int(m_)]; a+=m_
            w['k']=base64.b64encode(bytes(run)).decode()
        q_=json.dumps(h,separators=(',',':')).encode(); q_+=b' '*(-len(q_)%4); data=buf[:4]+struct.pack('<I',len(q_))+q_+body+out; open(p,'wb').write(data); open(p+'.gz','wb').write(gzip.compress(data,9,mtime=0))
