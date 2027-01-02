"""far.py FILE.gz … : the tyre piles of the race day circuit as one sees them from forty metres on, in the place of their coarsest fineness (Jan 2, 2027). There are thirty piles round the track, and each was still
drawn with 461 faces for a dozen dots on the screen: together more than the whole road. Now a tyre is a drum of seven sides, its colour, its shade and its suns are those of the finer pile at the same spot, so the
change can't be seen; 122 faces. It changes the packed file itself (pack.py's own form) and needs numpy alone. Doing it twice changes nothing"""
import sys,gzip,json,struct,os,numpy as np
SIZE=lambda q:27*q['n']+6*q['t']; N_=7; FACES=122
def read(path): raw=gzip.open(path).read(); assert raw[:4]==b'PNT1'; n=struct.unpack('<I',raw[4:8])[0]; return json.loads(raw[8:8+n]),raw[8+n:]
def open_(b,q): # one fineness: places, normals, colours, marks, suns, strokes, faces
    v,o=q['n'],q['at']; g=lambda at,c,t,w:np.frombuffer(b[o+at*v:o+at*v+c*v*w],t).reshape(c,v); d=lambda a,m:np.cumsum(a.astype(np.int64),1)&m; s=lambda a,h:np.where(a>=h,a-2*h,a)
    return dict(P=d(g(0,3,'<u2',2),65535).T*np.array(q['s'])+q['lo'],N=s(d(g(6,3,np.uint8,1),255),128).T/127,C=d(g(9,3,np.uint8,1),255).T,M=g(12,3,np.uint8,1).T,S=g(15,8,np.uint8,1).T,U=s(d(g(23,2,'<u2',2),65535),32768).T,
        F=(np.cumsum(np.frombuffer(b[o+27*v:o+27*v+6*q['t']],'<u2').astype(np.int64))&65535).reshape(-1,3))
def shut(d): # the other way round
    P=d['P']; lo,hi=P.min(0),P.max(0); s=np.maximum(np.maximum(hi-lo,1e-3)/65535,.0015); n=len(P); dl=lambda a,m,t:(np.diff(a.astype(np.int64),axis=0,prepend=0)&m).astype(t).T.tobytes()
    b=b''.join([dl(np.round((P-lo)/s/2)*2,65535,'<u2'),dl(np.round(d['N']*127/6)*6,255,np.uint8),dl(d['C'],255,np.uint8),d['M'].astype(np.uint8).T.tobytes(),d['S'].astype(np.uint8).T.tobytes(),dl(d['U'],65535,'<u2'),dl(d['F'].reshape(-1,1),65535,'<u2')])
    return dict(n=n,t=len(d['F']),lo=[round(float(v),4) for v in lo],s=[float('%.6g'%v) for v in s]),b
def tyres(fine): # fine: the pile one level finer, whose colours and shade it takes
    P,N=fine['P'],fine['N']; dark=fine['C'].sum(1)<fine['C'].sum(1).max()*.45; V=[];W=[];F=[];H=[];Y=[]
    def add(p,n,hint,y): V.append(p); W.append(n); H.append(hint); Y.append(y); return len(V)-1
    for side in (-1,1):
        pile=np.sign(P[:,2])==side; R=.45
        for j in range(3):
            y=.10+.245*j; k=pile&(abs(P[:,1]-y)<.10)&(abs(N[:,1])<.3)&~dark; cx,cz=[float(np.median(P[k,i]-R*N[k,i])) for i in (0,2)]; a=np.arange(N_+1)*2*np.pi/N_+j; out=np.stack([np.cos(a),0*a,np.sin(a)],1); y0,y1=y-.118,y+.118; ring=lambda r,y_,n,h=0:[add([cx+r*o[0],y_,cz+r*o[2]],n(o),h,y) for o in out]
            lo=ring(R*.985,y0,lambda o:o); hi=ring(R*.985,y1,lambda o:o)
            for i in range(N_): F+=[[lo[i],hi[i],hi[i+1]],[lo[i],hi[i+1],lo[i+1]]]
            if j<2: continue
            up=lambda o:np.array([0,1.,0]); e=ring(R*.985,y1,up); m=ring(R*.56,y1,up)
            for i in range(N_): F+=[[e[i],m[i],m[i+1]],[e[i],m[i+1],e[i+1]]]
            inn=ring(R*.56,y1-.02,up,1); F+=[[inn[0],inn[i+1],inn[i]] for i in range(1,N_-1)]
    V=np.array(V,float); W=np.array(W,float); F=np.array(F); n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); f=(n*W[F[:,0]]).sum(1)<0; F[f]=F[f][:,[0,2,1]]
    pick=[]
    for v,w,h,y in zip(V,W,H,Y): # the spots of the finer pile round about that look the same way
        d=((P-v)**2).sum(1)*60+(1-N@w)*1.2+(dark if not h else ~dark)*9+(abs(P[:,1]-y)>.122)*9; pick.append(np.argsort(d)[:3])
    pick=np.array(pick); mean=lambda a:np.round(a[pick].mean(1)).astype(int); M=mean(fine['M']); M[:,0]=0; M[:,1]=fine['M'][pick[:,0],1]; return dict(P=V,N=W,C=mean(fine['C']),M=M,S=mean(fine['S']),U=fine['U'][pick[:,0]],F=F)
if __name__=='__main__':
    for path in sys.argv[1:]:
        h,b=read(path); L=h['models']['tyres']['lods']
        if L[-1]['t']<=FACES: print(path,'has them already'); continue
        new,body=shut(tyres(open_(b,L[-2]))); rows=sorted([(q['at'],SIZE(q),q) for m in h['models'].values() for q in m['lods']]+[(w['at'],2*w['nx']*w['nz'],w) for m in h['models'].values() for w in [m.get('walls')] if w],key=lambda r:r[0]); out=b''
        for at,size,q in rows:
            part=b[at:at+size]; assert len(part)==size
            if q is L[-1]: q.clear(); q.update(new); part=body
            q['at']=len(out); out+=part
        assert sum(r[1] for r in rows)==len(b); j=json.dumps(h,separators=(',',':')).encode(); z=gzip.compress(b'PNT1'+struct.pack('<I',len(j))+j+out,9,mtime=0); print(path,os.path.getsize(path),'to',len(z),'bytes, tyres',[q['t'] for q in L]); open(path,'wb').write(z)
