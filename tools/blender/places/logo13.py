"""logo13.py : the 13, for whoever makes one of stone or gold (square.py, tools/painted/village.py). dove(): its outline, few points; solid(): a whole body with soft faces, cut from the logo's own curves"""
import re,math,os; HERE=os.path.dirname(os.path.abspath(__file__))
def dove(): # the logo's own outline (tools/dove-solid.svg): x to the right, y up, one unit high
    o=[]
    for d in re.findall(r'<path d="([^"]+)"',open(HERE+'/../../dove-solid.svg').read()):
        t=re.findall(r'[MLHVCSZ]|-?\d*\.?\d+',d); P=[]; i=0; c=None; x=y=0.
        while i<len(t):
            if t[i].isalpha(): c=t[i]; i+=1
            if c=='Z': continue
            n=dict(M=2,L=2,H=1,V=1,C=6)[c]; a=[float(q) for q in t[i:i+n]]; i+=n
            if c=='H': x=a[0]; P.append((x,y))
            elif c=='V': y=a[0]; P.append((x,y))
            elif c in 'ML': x,y=a; P.append((x,y))
            else:
                for k in range(1,9): u=k/8; w=1-u; P.append((w**3*x+3*w*w*u*a[0]+3*w*u*u*a[2]+u**3*a[4],w**3*y+3*w*w*u*a[1]+3*w*u*u*a[3]+u**3*a[5]))
                x,y=a[4],a[5]
        Q=[]
        for p in P:
            q=((p[0]-886)/1022,(1318.5-p[1])/1022)
            if not Q or math.hypot(q[0]-Q[-1][0],q[1]-Q[-1][1])>.012: Q.append(q)
        if math.hypot(Q[0][0]-Q[-1][0],Q[0][1]-Q[-1][1])<.012: Q.pop()
        A=sum(Q[i-1][0]*Q[i][1]-Q[i][0]*Q[i-1][1] for i in range(len(Q))); o.append(Q if A>0 else Q[::-1])
    return o
def curves(step=.02,turn=.10): # the same outline from the logo's own curves, as finely as its bends ask for: no piece longer than step (nor much shorter than step/4), no bend sharper than turn between two pieces; its corners stay where they are
    o=[]
    for d in re.findall(r'<path d="([^"]+)"',open(HERE+'/../../dove-solid.svg').read()):
        t=re.findall(r'[MLHVCSZ]|-?\d*\.?\d+',d); L=[]; i=0; c=None; x=y=0.
        while i<len(t):
            if t[i].isalpha(): c=t[i]; i+=1
            if c=='Z': continue
            n=dict(M=2,L=2,H=1,V=1,C=6)[c]; a=[float(q) for q in t[i:i+n]]; i+=n
            e=[(a[0],y)] if c=='H' else [(x,a[0])] if c=='V' else [(a[0],a[1])] if c in 'ML' else [(a[0],a[1]),(a[2],a[3]),(a[4],a[5])]
            if c=='M': first=e[0]
            else: L.append([(x,y)]+e)
            x,y=e[-1]
        if math.hypot(x-first[0],y-first[1])>.5: L.append([(x,y),first])
        P=[]
        for b in L:
            f=(lambda u,b=b:tuple(b[0][k]*(1-u)+b[1][k]*u for k in (0,1))) if len(b)==2 else (lambda u,b=b:tuple((1-u)**3*b[0][k]+3*(1-u)**2*u*b[1][k]+3*(1-u)*u*u*b[2][k]+u**3*b[3][k] for k in (0,1)))
            N=400; q=[f(i/N) for i in range(N+1)]; P.append(q[0]); s=0; h=0; w=None
            for i in range(1,N): # along the curve: a new point when it has gone far enough or turned enough
                dx,dy=q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]; s+=math.hypot(dx,dy); v=math.atan2(dy,dx)
                if w is not None: h+=abs((v-w+math.pi)%(2*math.pi)-math.pi)
                w=v
                if (s>step*1022 or (h>turn and s>step*1022/4)) and math.hypot(q[i][0]-q[N][0],q[i][1]-q[N][1])>step*1022*.35: P.append(q[i]); s=0; h=0
        Q=[((p[0]-886)/1022,(1318.5-p[1])/1022) for p in P]; A=sum(Q[i-1][0]*Q[i][1]-Q[i][0]*Q[i-1][1] for i in range(len(Q))); o.append(Q if A>0 else Q[::-1])
    return o
def solid(step=.02,turn=.10,thick=.095,cut=.027,high=.027,swell=3.2,rows=1,area=.0012): # [(points, faces, how far each lies from the edge 0..1)], one closed body for each figure, looking both to +z and -z
    """cut as from a plate of gold: upright sides, one clean slanting edge (`cut` broad, `high`) all round, and a face that swells by a hair, so that the light runs over it. The slanting edge is laid by true
    distances from the outline (shapely), not by moving its points: at a point its two sides meet in a ridge that runs out into the point, where two feathers part it goes round the notch, and nothing folds or crosses.
    Corners sharper than 35 degrees stay sharp (crisp). Needs: pip install triangle shapely"""
    import numpy as np,triangle; from shapely.geometry import Polygon,Point; from shapely.ops import unary_union; o=[]
    for Q in curves(step,turn):
        poly=Polygon(Q); V=[]; S=[]; at={}; Z=np.array(Q); M_=len(Q); bend=np.array([(lambda a,b:math.atan2(a[0]*b[1]-a[1]*b[0],a@b))(Z[i]-Z[i-1],Z[(i+1)%M_]-Z[i]) for i in range(M_)]); notch=Z[bend<-1.2] # where two feathers part
        near=np.min([np.hypot(*(Z-q).T) for q in notch],0) if len(notch) else np.full(M_,9.); k_=np.clip(near/.15,0,1); broad=cut*np.maximum(k_*k_*(3-2*k_),.02) # there the slanting edge runs out to nothing, on both sides of the narrow join too: the face goes through whole
        def cutaway(k): # the figure without all that lies nearer to its outline than k times the slanting edge there
            return poly.difference(unary_union([unary_union([Point(Z[a]).buffer(broad[a]*k,quad_segs=6),Point(Z[(a+1)%M_]).buffer(broad[(a+1)%M_]*k,quad_segs=6)]).convex_hull for a in range(M_)])).simplify(cut*.005)
        def add(p): # points that are the same are one
            k=(round(p[0],5),round(p[1],5))
            if k not in at: at[k]=len(V); V.append((float(p[0]),float(p[1])))
            return at[k]
        def ring(R): i=[add(p) for p in R]; S.extend((a,b) for a,b in zip(i,i[1:]+i[:1]) if a!=b)
        ring(Q); n=len(V); inner=[cutaway((j+1)/rows) for j in range(rows)]; L=[]
        for g in inner:
            for r in (g.geoms if hasattr(g,'geoms') else [g]):
                R=np.array(r.exterior.coords)[:-1]; keep=[] # thin out what the offset crowds together, never a corner
                for i in range(len(R)):
                    a,b=R[i]-R[i-1],R[(i+1)%len(R)]-R[i]; c=abs(math.atan2(a[0]*b[1]-a[1]*b[0],a@b))
                    if c>.6 or not keep or np.hypot(*(R[i]-keep[-1]))>step*.45: keep.append(R[i])
                if g is inner[-1]: ring(keep); L.append(keep)
                else: [add(p) for p in keep]
        sharp=[] # from every point of the outline a ridge to the corner of the face
        for i in range(len(Q)):
            a,b=np.subtract(Q[i],Q[i-1]),np.subtract(Q[(i+1)%len(Q)],Q[i]); c=math.atan2(a[0]*b[1]-a[1]*b[0],a@b)
            if c>.6: sharp.append(np.array(Q[i]))
        m=8; levels=[cutaway((j+1)/m) for j in range(m)]
        for p in sharp:
            line=[add(p)]; q=p
            for j in range(1,m+1):
                g=levels[j-1]; best=None
                for r in (g.geoms if hasattr(g,'geoms') else [g]):
                    R=np.array(r.exterior.coords)[:-1]
                    for i in range(len(R)):
                        a,b=R[i]-R[i-1],R[(i+1)%len(R)]-R[i]; c=math.atan2(a[0]*b[1]-a[1]*b[0],a@b)*(-1 if not r.exterior.is_ccw else 1)
                        if c>.45 and (best is None or np.hypot(*(R[i]-q))<np.hypot(*(best-q))): best=R[i]
                if best is None or np.hypot(*(best-q))>.14: break
                q=best
                if j%4==0: line.append(add(q))
            S.extend((a,b) for a,b in zip(line,line[1:]) if a!=b)
        T=triangle.triangulate(dict(vertices=np.array(V),segments=np.array(S)),'pYYq10a%.6f'%area); P=T['vertices']; F=T['triangles']; N=len(P); a,b,c=(P[F[:,k]] for k in range(3)); C=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(c[:,0]-a[:,0])*(b[:,1]-a[:,1]); F=np.where((C<0)[:,None],F[:,::-1],F)
        A,B=np.array(Q),np.roll(np.array(Q),-1,0); AB=B-A; t=np.clip(((P[:,None]-A)*AB).sum(2)/(AB**2).sum(1),0,1); w=broad+t*(np.roll(broad,-1)-broad); e=(np.sqrt((((A+t[:,:,None]*AB)-P[:,None])**2).sum(2))/w).min(1)*cut; e[:n]=0; inn=e>cut*1.02
        K=np.zeros((N,N)); m=np.zeros(N)
        for f in F: p=P[f]; d=np.array([p[2]-p[1],p[0]-p[2],p[1]-p[0]]); a_=.5*abs(d[2][0]*d[1][1]-d[2][1]*d[1][0]); K[np.ix_(f,f)]+=(d@d.T)/(4*max(a_,1e-12)); m[f]+=a_/3
        u=np.zeros(N); u[inn]=np.linalg.solve(K[np.ix_(inn,inn)],m[inn]); z=thick+high*np.clip(e/cut,0,1)+swell*u; i=np.arange(n); j=(i+1)%n
        V3=np.concatenate([np.c_[P,z],np.c_[P,-z]]); o.append((*crisp(V3,np.concatenate([F,F[:,::-1]+N,np.stack([i,i+N,j+N],1),np.stack([i,j+N,j],1)])),))
    return o
def crisp(V,F,angle=.61): # every corner sharper than `angle` gets points of its own, so that both sides keep their own light; smooth elsewhere
    import numpy as np; n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-15); E={}
    for t,f in enumerate(F):
        for k in range(3): E.setdefault((min(f[k],f[(k+1)%3]),max(f[k],f[(k+1)%3])),[]).append(t)
    up=list(range(len(F)*3)) # corners of triangles, joined over every edge that is soft
    def root(a):
        while up[a]!=a: up[a]=up[up[a]]; a=up[a]
        return a
    at=lambda t,v:t*3+list(F[t]).index(v)
    for (a,b),ts in E.items():
        for s,t in zip(ts,ts[1:]):
            if n[s]@n[t]>math.cos(angle): up[root(at(s,a))]=root(at(t,a)); up[root(at(s,b))]=root(at(t,b))
    new={}; W=[]; G=np.zeros_like(F)
    for t in range(len(F)):
        for k in range(3):
            r=root(t*3+k)
            if r not in new: new[r]=len(W); W.append(V[F[t,k]])
            G[t,k]=new[r]
    return np.array(W),G
