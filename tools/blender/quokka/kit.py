"""kit.py : what the thirteen quokkas share: the body their things are fitted to, hats with room for the ears, what goes round the neck, and the shop on the back with its straps"""
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.realpath(__file__)),'..','wear'))
import body as _b
_b.FILE=lambda n:'merchants/'+n if n in('quokka','dove') else ('koki' if n=='sunny' else n)
from pieces_world import *
EARS=dict(turn=-9.,out=.078,down=.052)      # under a hat the ears go a little out and down (merchants3d.js does the same: ears)
def quokka_body(kind,hat):
    b=Body('quokka',kind); b.hat=hat
    if hat:
        g=b.g; P=g['P'].copy(); n=np.array(b.bones)
        for s,sg in (('L',1),('R',-1)): w=(g['W']*(n=='ear'+s)[g['J']]).sum(1)[:,None]; o=b.rest['ear'+s]; to=(P-o)@R('z',sg*EARS['turn'])[:3,:3].T+o+[sg*EARS['out'],-EARS['down'],0]; P=P+(to-P)*w
        b.P=P; b.whole=BVHTree.FromPolygons(P.tolist(),b.allF.tolist())
    b.ear=[]
    for s,sg in (('L',1),('R',-1)):
        n=np.array(b.bones); w=(b.g['W']*(n=='ear'+s)[b.g['J']]).sum(1); V=b.P[w>.75]; c=(V.min(0)+V.max(0))/2; _,_,A=np.linalg.svd(V-V.mean(0)); q=(V-c)@A.T; mid=(q.max(0)+q.min(0))/2; b.ear.append((c+mid@A,A,(q.max(0)-q.min(0))/2))
    return b
def ears(b,V,air): return np.minimum.reduce([(np.linalg.norm(((V-c)@A.T)/(h+air),axis=1)-1)*(h+air).mean() for c,A,h in b.ear])
Hd=lambda K:K.b.frame('head',[0,1.120,.030],-.30)
Ne=lambda K:K.b.frame('neck',[0,.672,.045],.0)
Bo=lambda K:K.b.frame('body',[0,.45,.0])
def open_(K,parts,hem):
    """a hat keeps the width the head asks for; the ears come through it (as in characters3d-own.js), with a rolled edge round each opening"""
    if not K.b.hat: return
    rim=[]
    for p in parts:
        V,F=p['V'],p['F']; T_=np.r_[F[:,[0,1,2]],F[:,[0,2,3]]]; ik=np.r_[p['ink'],p['ink']]; ok=(T_[:,0]!=T_[:,1])&(T_[:,1]!=T_[:,2])&(T_[:,0]!=T_[:,2]); T_,ik=T_[ok],ik[ok]
        if ears(K.b,V,.10).min()>0: continue
        for _ in range(3 if K.q else 2):      # smaller triangles near an opening
            A=V[T_]; near=np.abs(ears(K.b,A.mean(1),.012))<np.linalg.norm(A[:,0]-A[:,1],axis=1).clip(.0,.2)+.02; big=np.linalg.norm(A-np.roll(A,1,1),axis=2).max(1)>(.030 if K.q else .055)
            if not (near&big).any(): break
            V,T_,ik=split(V,T_,ik,near&big)
        M=dict(V=V,F=T_,ink=ik,N=vnormals(V,T_)); g=ears(K.b,V,.012); M=cut(M,g); 
        if len(M['F'])==0: p['V'],p['F'],p['ink']=np.zeros((3,3)),np.zeros((0,4),int),np.zeros(0,object); continue
        p['V'],p['F'],p['ink']=M['V'],np.c_[M['F'],M['F'][:,2]],M['ink']
        rim.append(M['V'][np.abs(ears(K.b,M['V'],.012))<1.5e-3])
    if not hem or not rim: return
    # one smooth rolled edge round each ear, through all that is cut there: crown, band and brim together
    V=np.concatenate(rim); mid=K.b.P[K.b.whead>.5].mean(0)
    for s in (1,-1):
        Q=V[V[:,0]*s>0]
        if len(Q)<8: continue
        c=Q.mean(0); A=np.linalg.svd(Q-c,full_matrices=False)[2]; q=(Q-c)@A.T; m=K.n(52,26); k=((np.arctan2(q[:,1],q[:,0])/(2*np.pi)%1)*m).astype(int); P=np.full((m,3),np.nan)
        for i in range(m):
            w=Q[k==i]
            if len(w): d=np.linalg.norm(w-mid,axis=1); P[i]=w[d>d.max()-.006].mean(0)
        ok=np.isfinite(P[:,0]); x=np.arange(m); gap=np.diff(np.r_[x[ok],x[ok][0]+m]); open__=gap.max()>m*.16
        P=np.stack([np.interp(x,np.r_[x[ok]-m,x[ok],x[ok]+m],np.tile(P[ok,i],3)) for i in range(3)],1)
        if open__: i=(x[ok][gap.argmax()]+gap.max())%m; P=np.roll(P,-i,0)[:m-gap.max()+1]
        P=ni.gaussian_filter1d(P,1.2,axis=0,mode='nearest' if open__ else 'wrap'); K.tube(P,.0062,hem,K.n(7,4),closed=not open__); K.parts[-1]['part']='hat'
def split(V,T_,ik,which):
    """each edge of the chosen triangles halved, neighbours follow"""
    e={}; V=list(V); out=[]; oi=[]
    for t in T_[which]:
        for i in range(3): e.setdefault((min(t[i],t[(i+1)%3]),max(t[i],t[(i+1)%3])),None)
    for k in e: V.append((V[k[0]]+V[k[1]])/2); e[k]=len(V)-1
    for t,c in zip(T_,ik):
        m=[e.get((min(t[i],t[(i+1)%3]),max(t[i],t[(i+1)%3]))) for i in range(3)]; k=sum(x is not None for x in m)
        if k==0: q=[t]
        elif k==3: q=[(t[0],m[0],m[2]),(m[0],t[1],m[1]),(m[2],m[1],t[2]),(m[0],m[1],m[2])]
        else:
            q=[]
            for i in range(3):
                j,h=(i+1)%3,(i+2)%3
                if k==1 and m[i] is not None: q+=[(t[i],m[i],t[h]),(m[i],t[j],t[h])]
                if k==2 and m[i] is None: q+=[(t[i],t[j],m[j]),(t[i],m[j],m[h]),(m[h],m[j],t[h])]
        out+=q; oi+=[c]*len(q)
    return np.array(V),np.array(out,int),np.array(oi,object)
def hat(K,ink,h=.165,shape=((0,1),(.35,.99),(.7,.93),(.9,.76),(1,.45)),brim=0.,droop=.03,curl=0.,brimink=None,band=None,bh=(.012,.050),out=.014,hem=None,y0=0.,front=1.,back=1.,dent=0.,thick=.010,stripe=None):
    """a hat that sits: its lower edge goes round the head on the skin, the crown rises from there and stays clear of the skull. brim: how wide; band: an ink"""
    f=Hd(K); n=K.n(64,30); a=np.arange(n)*360/n; r0=f.r(a,y0)+out; first=len(K.parts); cs=np.cos(a*D); sn=np.abs(np.sin(a*D))
    lim=lambda y:np.where(y<.115,f.r(a,np.full(n,min(y,.115)))+.008,0)
    rad=lambda y,k:np.maximum(r0*k,lim(y)); rows=[(y0+h*u,k) for u,k in shape]; R_=[f.p(a,rad(y,k),y-(dent*np.maximum(0,1-abs(k-.45)*3)*(sn<.9)*0)) for y,k in rows]; topc=f.p(0,0,y0+h*1.0+(.006 if not dent else -dent)); V=np.concatenate(R_+[topc[None]]); F=grid(len(R_),n,True); i=np.arange(n)+(len(R_)-1)*n; F=np.r_[F,np.c_[i,np.roll(i,-1),0*i+len(V)-1,0*i+len(V)-1]]; K.add(V,F,ink if stripe is None else np.array([stripe(j//n,(j%n)/n) if j<(len(R_)-1)*n else ink for j in range(len(F))],object),60)
    if brim:
        w=brim*np.where(cs>0,1+(front-1)*cs,1+(back-1)*-cs); q=[]
        for t,o in ((0.,0),(.5,0),(1.,0),(1.,1),(.5,1),(0.,1)): q.append(f.p(a,r0-.004+w*t+(.004 if t==1 and o==0 else 0),y0+(-droop*t*t+curl*(t**2)*sn**4)*1.+(thick if o else 0)))
        K.add(np.concatenate(q),grid(6,n,True),brimink or ink,70)
    if band:
        P=[f.p(a,np.maximum(rad(y0+y,np.interp(y/h,[u for u,_ in shape],[k for _,k in shape])),0)+o,y0+y) for y,o in ((bh[0],.001),(bh[0],.008),(bh[1],.008),(bh[1],.001))]; K.add(np.concatenate(P),grid(4,n,True),band,60)
    for p in K.parts[first:]: p['part']='hat'
    if K.b.hat: open_(K,K.parts[first:],ink)
    return f
def neck_r(K,f,a,y):
    """how far the neck's own skin is from the middle, met from within: from outside a sloping shoulder comes first, and what is tied on it would stand off the neck"""
    o=f.p(a,0.,y); h=K.b.whole.ray_cast(Vector(o),Vector(nrm(f.p(a,1.,y)-o)),.5); return min(h[3],.232) if h[0] is not None else min(float(f.r(a,y)),.232)
def round_neck(K,inks,r=.034,out=.0,n=12,dip=.030,flat=.52,lift=0.,fold=.16,seed=0.):
    """a scarf, a kerchief: soft cloth in the fold between head and shoulders, lower in front, never a plain ring"""
    f=Ne(K); a=np.linspace(0,360,K.n(72,34),endpoint=False); w=lambda k,p:np.sin(a*D*k+p+seed); q=lift+.018-(dip+.028)*(.5+.5*np.cos(a*D))**1.6+.0045*w(3,.6)+.003*w(7,2.); rr=ni.gaussian_filter1d(np.array([neck_r(K,f,x,y) for x,y in zip(a,q)]),len(a)/40,mode='wrap'); R_=r*(1+fold*.6*w(5,1.1)+fold*.5*w(9,.3)); th=np.maximum(R_*flat,.006); P=f.p(a,rr+out+.011*sm(48,75,side(a))+th*.80,q); up=nrm(P-f.p(a,0*a,q)+f.p(0,0,1)*0); V=[]
    k=K.n(12,7); e=nrm(np.roll(P,-1,0)-np.roll(P,1,0)); u=nrm(np.cross(e,up)); b_=np.arange(k)*2*np.pi/k
    for i in range(len(a)): wr=1+.10*np.sin(b_*3+a[i]*D*4+seed)*fold/.16; V.append(P[i]+(np.cos(b_)*R_[i]*wr)[:,None]*u[i]+(np.sin(b_)*th[i]*wr)[:,None]*up[i])
    ik=np.repeat([inks[int((i+.5)/len(a)*n*len(inks))%len(inks)] for i in range(len(a))],k).astype(object); F=grid(len(a)+1,k,True)%(len(a)*k); K.band=(a,P); return K.add(np.concatenate(V),F,ik,75),f
def kerchief(K,ink,dots=None,L=.140,w=.122):
    """a cloth tied round the neck: rolled behind, open over the chest in soft folds, with its corner down"""
    round_neck(K,[ink],.028,.0,dip=.052,fold=.22); f=Bo(K); ny,nx=K.n(12,7),K.n(20,11); V=[]; a,B=K.band; at=lambda g:np.array([np.interp(g%360,np.r_[a,360],np.r_[B[:,k],B[0,k]]) for k in range(3)]); G=math.degrees(math.asin(min(1,w/.235))); y0=at(0)[1]-.45
    # the cloth begins inside the roll itself, all along, so no corner of it can look out above the roll
    for i in range(ny+1):
        t=i/ny; W=(1-t)**.80
        for j in range(nx+1):
            u=j/nx*2-1; top=at(G*u); yt=top[1]-.45; x=(w*W+.003)*u; y=yt*(1-t)+(y0-L)*t if t else yt; y=min(y,yt-.012*sm(0,.12,t)); r=float(f.r(0,y)); g=math.degrees(math.asin(max(-1,min(1,x/max(r,.16))))); q=f.on(g,.010+.014*(1-t)*(1-u*u)+.0045*math.sin(u*7+t*2)*(1-t*.6),y); V.append(mix(top-[0,.004,0],q,sm(0,.22,t)))
    K.add(np.array(V),grid(ny+1,nx+1),ink,80,flip=True)
    if dots: [K.ball(f.M(a,y,.024-.05*(.150-y)*2)@S(1,1,.35),.0095,dots,7) for a,y in ((-10,.150),(10,.150),(0,.118),(-6,.088),(6.5,.092),(0,.058))]
def trunk(b):
    if not hasattr(b,'trunk_'): b.trunk_=BVHTree.FromPolygons(b.P.tolist(),[t for t in b.allF.tolist() if b.warm[t].mean()<.5 and b.whead[t].mean()<.5])
    return b.trunk_
def flank(b):
    if not hasattr(b,'flank_'): b.flank_=BVHTree.FromPolygons(b.P.tolist(),[t for t in b.allF.tolist() if b.warm[t].max()<.06 and b.whead[t].mean()<.5])      # the side of the body itself, without the skin that goes up with an arm
    return b.flank_
def cling(K,p,m,lo,hi,over=0.):
    """a strip of rings (m points outside, m within) laid on the very skin: no gap under it, no point of it in the fur; over: what lies between strap and skin on the shoulders, a collar or a cord"""
    V=p['V'].reshape(-1,2*m,3).copy()
    for i in range(len(V)):
        up=over*sm(.475,.535,V[i,:,1].mean())
        for j in range(2*m):
            h=(flank if V[i,j,1]<.545 else trunk)(K.b).find_nearest(Vector(V[i,j]),.3)
            if h[0] is not None: V[i,j]=np.array(h[0])+np.array(h[1])*((hi if j<m else lo)+up)
    p['V']=ni.gaussian_filter1d(V,1.3,axis=0,mode='nearest').reshape(-1,3)
def laid(K,P,out,n=40,rounds=4,tree=None):
    """a cord or strap through the points P that touches the skin all the way: each point goes to the nearest skin, out above it"""
    P=spline(np.array(P,float),K.n(n,n//2)); 
    for k in range(rounds):
        for i,p in enumerate(P):
            h=(tree or (flank if p[1]<.545 else trunk)(K.b)).find_nearest(Vector(p),.4)
            if h[0] is not None: P[i]=np.array(h[0])+np.array(h[1])*out
        P[1:-1]=ni.gaussian_filter1d(P,1.2 if k<rounds-1 else 2.,axis=0,mode='nearest')[1:-1]
    return P
def pad(K):
    """a leather cushion between the back and the shop: in front it is the back's own shape, behind the shop's, so nothing hangs in the air"""
    b=K.b; K.ink('pad','#633a20','cloth'); K.ink('seam','#e0b070','cloth'); L=[p for p in K.parts if p.get('part')=='pack']; own=BVHTree.FromPolygons(np.concatenate([p['V'] for p in L]).tolist(),np.concatenate([p['F']+o for p,o in zip(L,np.r_[0,np.cumsum([len(p['V']) for p in L])])]).tolist()); nx,ny=K.n(12,7),K.n(12,7); A=[];B=[]
    lo,hi=.300,.640; dn=nrm(np.array([0,.35,-1.]))
    for i in range(ny+1):
        for j in range(nx+1):
            u,v=j/nx*2-1,i/ny*2-1; c=math.sqrt(1-.32*v*v*u*u*2); x=.165*u*c; y=(lo+hi)/2+(hi-lo)/2*v*c; h=trunk(b).ray_cast(Vector((x,y,-2)),Vector((0,0,1)))[0]; q=np.array(h) if h else np.array([x,y,-.2]); A.append(q); g=own.ray_cast(Vector(q-dn*.02),Vector(dn),.6); B.append(g[3]-.02 if g[0] is not None else np.nan)
    A=np.array(A); B=np.array(B); m=np.nanmedian(B) if np.isfinite(B).any() else .05; B=np.where(np.isfinite(B),B,m).reshape(ny+1,nx+1); B=ni.gaussian_filter(np.clip(B,.02,.26),1.7); e=np.minimum.reduce([np.minimum(np.arange(ny+1),ny-np.arange(ny+1))[:,None]+0*B,np.minimum(np.arange(nx+1),nx-np.arange(nx+1))[None]+0*B]); B=(B+.012*np.minimum(e,1)-.006*(e==0)).ravel(); f=A+dn*.003*1.; g=A+dn*B[:,None]
    ed=[i for i in range(nx+1)]+[(i+1)*(nx+1)-1 for i in range(1,ny+1)]+[ny*(nx+1)+nx-1-i for i in range(nx)]+[(ny-1-i)*(nx+1) for i in range(ny-1)]; n=len(A); F=grid(ny+1,nx+1); E=np.array(ed); K.add(np.r_[f,g],np.r_[F,F[:,::-1]+n,np.c_[E,np.roll(E,-1),np.roll(E,-1)+n,E+n]],'pad',50); K.parts[-1]['part']='pack'; K.tube((f[ed]+g[ed])/2+nrm((f[ed]+g[ed])/2-[0,.47,-.3])*.004,.0065,'seam',5,closed=True); K.parts[-1]['part']='pack'
def straps(K,ink='#633a20',out=0.):
    """two shoulder straps: from the shop over the shoulder, down the chest, under the arm and back to it. Both ends lie inside the shop"""
    K.ink('strap',ink,'cloth'); K.ink('buckle','#e8b13a','gold'); f=Bo(K)
    for s in (1,-1): strap(K,f,[(s*x,y-.45) for x,y in ((160,.585),(138,.632),(100,.655),(62,.640),(42,.580),(37,.515),(46,.462),(72,.440),(108,.430),(140,.415),(158,.405))],.029,.009,'strap',.010,56,3); m=K.n(3,3,16)+1; cling(K,K.parts[-1],m,0.,.014,out); K.parts[-1]['part']='strap'; q=f.M(s*38,.535-.45,.019); h=trunk(K.b).find_nearest(Vector(q[:3,3])); q[:3,3]=np.array(h[0])+np.array(h[1])*(.018+out); K.slab(np.array([[-.026,-.019],[.026,-.019],[.026,.019],[-.026,.019]]),q,.010,'buckle',.005); K.parts[-1]['part']='strap'
SMALL=dict(camp=.60,lodge=.60,bridge=.60,outback=.62,village=.62,harvest=.64)
def shop(K,scale=0,tilt=33.,y=.07):
    """the shop: built anywhere behind, made smaller, leaned towards the back, and brought up until it only just touches its owner, whose head may turn"""
    scale=scale or SMALL.get(K.name,.68); L=[p for p in K.parts if p.get('part')=='pack']; V=np.concatenate([np.r_[p['V'],p['V'][p['F']].mean(1)] for p in L]); c=np.array([0,V[:,1].min(),(V[:,2].min()+V[:,2].max())/2]); M=T(0,.235+y,-.62)@R('x',tilt)@S(scale)@T(*-c); V=ap(M,V); b=K.b; hd=BVHTree.FromPolygons(b.P.tolist(),[t for t in b.allF.tolist() if b.whead[t].mean()>.5]); tr=BVHTree.FromPolygons(b.P.tolist(),[t for t in b.allF.tolist() if b.whead[t].mean()<=.5]); own=BVHTree.FromPolygons(np.concatenate([ap(M,p['V']) for p in L]).tolist(),np.concatenate([p['F']+o for p,o in zip(L,np.r_[0,np.cumsum([len(p['V']) for p in L])])]).tolist())
    J=b.rest['head']; Vs=V[::max(1,len(V)//2500)]; hats=[p for p in K.parts if p.get('part')=='hat' and len(p['F'])]; ht=BVHTree.FromPolygons(np.concatenate([p['V'] for p in hats]).tolist(),np.concatenate([p['F']+o for p,o in zip(hats,np.r_[0,np.cumsum([len(p['V']) for p in hats])])]).tolist()) if hats else None
    turns=[np.linalg.inv(T(*J)@R('y',a)@R('x',x)) for a in (-28,0,28) for x in (-9,8)]
    def free(dz,air=.004):
        for tree,ys in ((tr,[np.eye(4)]),(hd,[T(*J)@m for m in turns]),(ht,[T(*J)@m for m in turns])):
            for a in ys if tree else ():
                W=ap(a,Vs+[0,0,dz]); W=W[np.abs(W-(J+[0,.3,0])).max(1)<.62] if tree is not tr else W
                for v in W:
                    if tree is ht:
                        if ht.find_nearest(Vector(v),.016)[0] is not None: return False
                        continue
                    h=tree.find_nearest(Vector(v),.12)
                    if h[0] is not None and (Vector(v)-h[0]).dot(h[1])<air and (h[3]<.10): return False
        for t in b.P[::3]:      # nor does the owner reach into it
            h=own.find_nearest(Vector(t-[0,0,dz]),.05)
            if h[0] is not None and h[3]<air: return False
        return True
    lo,hi=-.6,.45
    dz=hi
    while dz>lo and not free(dz): dz-=.02
    dz=dz+.01 if free(dz+.01) else dz
    for p in L: p['V']=ap(T(0,0,dz-.012)@M,p['V'])
    pad(K)
    return dz
def bind(K):
    """whose skin everything follows: the hat the head, the shop the chest, the clothes the skin beside them"""
    b=K.b; n=list(b.bones)
    for p in K.parts:
        k=p.pop('part','dress')
        if k in('hat','pack'): p['J']=np.tile([n.index('head' if k=='hat' else 'chest'),0,0,0],(len(p['V']),1)); p['W']=np.tile([1.,0,0,0],(len(p['V']),1))
        else:      # an arm that waves leaves the straps where they are
            w=(b.g['W']*np.array([x[:-1] in('arm','fore','hand','thumb','index','fingers') or x.startswith('fan') for x in n])[b.g['J']]).sum(1); g=np.where((w<.02)&(b.whead<.02))[0]; at=g[cKDTree(b.g['P'][g]).query(p['V'])[1]]; p['J'],p['W']=b.g['J'][at],b.g['W'][at]
    K.parts=[p for p in K.parts if len(p['F'])]
