"""stream.py : the river that runs through the middle of the village (the owner, 28 Dec 2026: "running river throughout the um the village in the middle as well").
It comes out from under the chapel's south side, crosses the square between the fountain and the tree, drops down its east side and winds back
through the meadow below the stairs into the big river. Twelve trees will stand along it, six on each side (friends-together/tree/RIVER.md).
square.py lays it: carve() cuts its bed out of whatever lies there, lay() builds bed, banks, kerbs and bridges, near() says how far something is from it."""
import math
import numpy as np
from world import *
CH_=(-22.45,-14.08); FX,FZ=.8472,.5312 # the chapel's tower, and where its door looks
SRC=(CH_[0]+FX*.5-FZ*1.95,CH_[1]+FZ*.5+FX*1.95)
COURSE=[SRC,(-21.2,-9.75),(-18.6,-7.75),(-15.2,-6.75),(-12,-6.3),(-6,-6),(0,-5.9),(6,-6),(12,-6.3),(17,-6.75),(20.6,-7.1),(24.2,-8.9),(27.4,-12.6),(28.9,-17.5),(27.2,-24),(21,-29.5),(11,-33),(0,-34.5),(-10,-33),(-20,-31),(-28.6,-33.2),(-34,-40.4),(-35.6,-49),(-35.2,-58.9)]
def curve_(P,n=24):
    P=[np.array(p,float) for p in P]; Q=[2*P[0]-P[1]]+P+[2*P[-1]-P[-2]]; o=[]
    for i in range(1,len(Q)-2):
        for t in np.arange(n)/n: a,b,c,d=Q[i-1:i+3]; o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return np.array(o+[P[-1]])
_c=curve_(COURSE); _s=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(_c,axis=0).T))]); STEP=.5; S=np.arange(0,_s[-1],STEP); P=np.stack([np.interp(S,_s,_c[:,0]),np.interp(S,_s,_c[:,1])],1)
T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); N=np.stack([-T[:,1],T[:,0]],1) # N: to the right, going down it
ONSQ=S[np.argmin(np.hypot(P[:,0]-21.2,P[:,1]+7.3))] # as far as here it runs between kerbs
HW=np.interp(S,[0,ONSQ,ONSQ+12,120,S[-1]],[1.1,1.1,1.4,1.55,2.0]); CUT=np.where(S<ONSQ,HW+.20,HW+.20+np.clip((S-ONSQ)/2.5,0,1)*.75)
def near(x,z): # how far from its middle, and which step of the course
    x,z=np.atleast_1d(np.asarray(x,float)),np.atleast_1d(np.asarray(z,float)); d=np.full(x.size,1e9); k=np.zeros(x.size,int); X=x.ravel(); Z=z.ravel()
    for a in range(0,X.size,4000):
        q=np.hypot(X[a:a+4000,None]-P[None,:,0],Z[a:a+4000,None]-P[None,:,1]); j=q.argmin(1); d[a:a+4000]=q[np.arange(len(j)),j]; k[a:a+4000]=j
    i=np.clip(k,1,len(P)-2); L=np.stack([X,Z],1); best=d.copy() # and exactly, on the line itself
    for a,b in ((i-1,i),(i,i+1)): ab=P[b]-P[a]; t=np.clip(((L-P[a])*ab).sum(1)/(ab**2).sum(1),0,1); best=np.minimum(best,np.hypot(*(L-P[a]-ab*t[:,None]).T))
    return best.reshape(x.shape),k.reshape(x.shape)
def away(x,z): return float(near(x,z)[0][0])
CUTS=np.stack([CUT,CUT]); DROP=np.zeros((2,len(P))) # the bed's edge on the left and on the right bank, and how far the land falls to the water there
def side_(x,z,k): return (((np.asarray(x)-P[k,0])*N[k,0]+(np.asarray(z)-P[k,1])*N[k,1])>0).astype(int)
def edge(x,z,k): return CUTS[side_(x,z,k),k]
def grade(high,water,over): # where the land stands high above the water the bank lies back, or it is a wall. high(x, z): the land; over: the bridges [(x, z)], whose feet keep the narrow bed
    for _ in range(3):
        H=np.stack([[high(*q) for q in P+N*s*CUTS[j][:,None]] for j,s in enumerate((-1,1))]); L=np.minimum.accumulate(np.maximum(H.min(0)-.30,water-.02)); DROP[:]=np.where(S<ONSQ,0,np.maximum(0,H-L))
        w=np.clip((S-ONSQ-1)/4,0,1)*np.clip((S[-1]-S-3)/4,0,1)
        for x,z in over: w=w*np.clip((np.hypot(P[:,0]-x,P[:,1]-z)-2.3)/2.6,0,1)
        k=np.hanning(13); k/=k.sum()
        for j in (0,1): CUTS[j]=CUT+np.convolve(np.pad(np.clip((DROP[j]-.55)*.80,0,1.75)*w,6,'edge'),k,'valid')
    print('banks: the land falls',round(float(DROP.max()),2),'m at most, the bed is cut',round(float(CUTS.max()),2),'m wide on one side')
def field(V): d,k=near(V[:,0],V[:,2]); c=edge(V[:,0],V[:,2],k)-np.where(S[k]>ONSQ+1.5,.09,0); on=((V[:,0]-P[-1,0])*T[-1,0]+(V[:,2]-P[-1,1])*T[-1,1]); return np.where((k>len(P)-6)&(on>0),np.maximum(d-c,on+.7),d-c) # where it ends in the big river, that one's bed goes on
def carve(vf,extra=0): # what lies in its way is cut along its edge
    V,F=np.asarray(vf[0],float),np.asarray(vf[1],int); f=field(V)-extra
    for _ in range(9): # finer faces near the edge first, so that the cut follows the bend. A face is cut wherever its neighbour is: a point in the middle of somebody else's edge is a crack one sees the sky through
        a,b=F[:,[0,1,2]],F[:,[1,2,0]]; e=np.hypot(*(V[a]-V[b])[...,[0,2]].transpose(2,0,1)); m=e.max(1); go=(m>.6)&(f[F].min(1)<m); want=go[:,None]&(e>.62*m[:,None])
        if not go.any(): break
        n=len(V); key=np.minimum(a,b).astype(np.int64)*n+np.maximum(a,b); u=np.unique(key[want]); at=np.searchsorted(u,key).clip(0,len(u)-1); hit=u[at]==key; M_=(V[u//n]+V[u%n])/2; V=np.concatenate([V,M_]); f=np.concatenate([f,field(M_)-extra]); G=[F[~hit.any(1)]]
        for t,h,q in zip(F[hit.any(1)],hit[hit.any(1)],at[hit.any(1)]+n):
            c=h.sum()
            if c==3: G.append([(t[0],q[0],q[2]),(q[0],t[1],q[1]),(q[2],q[1],t[2]),(q[0],q[1],q[2])]); continue
            z=int(np.argmax(h)) if c==1 else (int(np.argmin(h))+1)%3; t=np.roll(t,-z); q=np.roll(q,-z) # one: the first edge; two: the first and the second
            G.append([(t[0],q[0],t[2]),(q[0],t[1],t[2])] if c==1 else [(q[0],t[1],q[1]),(t[0],q[0],q[1]),(t[0],q[1],t[2])])
        F=np.concatenate([np.asarray(g,int).reshape(-1,3) for g in G])
    out=[];V=list(V)
    for t in F:
        g=f[t]
        if (g>=0).all(): out.append(t); continue
        if (g<0).all(): continue
        poly=[]
        for i in range(3):
            a,b=t[i],t[(i+1)%3]
            if f[a]>=0: poly.append(a)
            if (f[a]>=0)!=(f[b]>=0): q=f[a]/(f[a]-f[b]); V.append(V[a]+(V[b]-V[a])*q); poly.append(len(V)-1)
        out+=[(poly[0],poly[i],poly[i+1]) for i in range(1,len(poly)-1)]
    return np.array(V),np.array(out,int).reshape(-1,3)
def heights(vf,Q): # how high a shape is under these points
    V,F=vf; A,B,C=V[F[:,0]],V[F[:,1]],V[F[:,2]]; D=(B[:,0]-A[:,0])*(C[:,2]-A[:,2])-(C[:,0]-A[:,0])*(B[:,2]-A[:,2]); o=np.full(len(Q),np.nan)
    for i,(x,z) in enumerate(Q):
        with np.errstate(all='ignore'): u=((x-A[:,0])*(C[:,2]-A[:,2])-(C[:,0]-A[:,0])*(z-A[:,2]))/D; v=((B[:,0]-A[:,0])*(z-A[:,2])-(x-A[:,0])*(B[:,2]-A[:,2]))/D
        m=np.nonzero((np.abs(D)>1e-9)&(u>=-1e-6)&(v>=-1e-6)&(u+v<=1.000001))[0]
        if len(m): o[i]=(A[m,1]+(B[m,1]-A[m,1])*u[m]+(C[m,1]-A[m,1])*v[m]).max()
    return o
BRIDGES=[] # (x, z, which way one walks over it, half its length, half its width, its height in the middle, y at one end, y at the other)
def lay(W,part,land,water,landc,cobble,bar,box,rnd):
    """W: the world, part(x, z): the name of the piece there, land: the bare land as it was, before carving. Gives back the table for the game"""
    n=len(P); side=[P+N*s*(CUTS[j][:,None]) for j,s in enumerate((-1,1))]; sq=S<ONSQ; H=[np.where(sq,-.03,np.nan_to_num(heights(land,q),nan=-9)) for q in side]; OUT=[np.nan_to_num(heights(land,P+N*s*(CUTS[j][:,None]+.34)),nan=-9) for j,s in enumerate((-1,1))]; lo=np.minimum(*H)-np.where(sq,.13,.30)
    lo=np.maximum(lo,water-.02); L=np.minimum.accumulate(lo); k=np.hanning(9); k/=k.sum(); L=np.minimum(L,np.convolve(np.pad(L,4,'edge'),k,'valid')+.05); L=np.minimum.accumulate(L); slope=-np.gradient(L)/STEP
    # the cross-section: land, lip, water's edge, bed ... and back. Between kerbs a flat bed with walls of stone
    U=[-1.2,-1,-.94,-.87,-.80,-.62,-.30,0,.30,.62,.80,.87,.94,1,1.2]; V=[] # the outermost lies a little under the land, so that no crack can open
    for i in range(n):
        for j,u in enumerate(U):
            a=abs(u); s=0 if u<0 else 1; h=H[s][i]; wob=.10*math.sin(i*.9+j*2.1)+.06*math.sin(i*2.3+j)
            if sq[i]: off={1.2:0,1:CUT[i],.94:HW[i]+.17,.87:HW[i]+.13,.80:HW[i]+.10,.62:HW[i]+.04}.get(a,HW[i]*a/.62*.98); y={1.2:0,1:-.03,.94:-.04,.87:-.05,.80:-.05,.62:L[i]-.44}.get(a,L[i]-.47)
            else:
                foot=min(h+.02,L[i]+.16+.45*max(0,h-L[i]-.3)*max(0,1-DROP[s][i]*.6)); off={1.2:0,1:CUTS[s][i],.80:HW[i]+.32+wob,.62:HW[i]*.94+wob*.6}.get(a,HW[i]*a/.62*.9); y={1.2:0,1:h,.80:foot,.62:L[i]-.07}.get(a,L[i]-(.36 if a>.1 else .46))
                if .80<a<1: t=(a-.80)/.20; b_=min(1,DROP[s][i]/1.2); off=(HW[i]+.32)*(1-t)+CUTS[s][i]*t+b_*(.20*math.sin(i*.71+a*9)+.13*math.sin(i*1.63+a*31+s*2)); y=foot+(h-foot)*(t+b_*({.87:.46,.94:.86}[a]-t))
            if a>1: off=CUTS[s][i]+.34; y=h-.07 if sq[i] else OUT[s][i]-.10
            q=P[i]+N[i]*off*(1 if u>0 else -1 if u<0 else 0); V.append((q[0],y,q[1]))
    V=np.array(V); m=len(U); w=np.repeat(np.clip((S[-1]-S)/1.0,0,1),m); g=np.nan_to_num(heights(land,V[:,[0,2]][w<1]),nan=-9); y=V[:,1]; y[w<1]=(y*w)[w<1]+(1-w[w<1])*(g+.02); F=np.array([t for i in range(n-1) for j in range(m-1) for a in (i*m+j,) for t in ((a,a+m,a+1),(a+1,a+m,a+m+1))]); a,b,c=V[F[0]]; F=F if np.cross(b-a,c-a)[1]>0 else F[:,::-1]
    def col(X):
        d,k=near(X[:,0],X[:,2]); r=d/HW[k]; stone=(S[k]<ONSQ+.3)[:,None]; g=landc(X); sand,peb,bed,wall=[hexc(q) for q in ('#cdb98a','#a9a08f','#8f9a86','#a89c94')]; u=noise(X[:,0]*1.7,X[:,2]*1.7)[:,None]; t=np.clip((r-1.02)/.32,0,1)[:,None]; e=sand*(1-t)+g*t; q=np.clip((1.0-r)/.35,0,1)[:,None]; e=e*(1-q)+(bed*(.9+.12*u))*q; w=np.where(r[:,None]>.98,wall,peb*(.92+.10*u))
        j=side_(X[:,0],X[:,2],k); D=DROP[j,k]; h=np.clip((X[:,1]-L[k])/np.maximum(D,.3),0,1.2)[:,None]; v=noise(X[:,0]*1.3+X[:,1]*2.3,X[:,2]*1.3-X[:,1]*1.7)[:,None]; ea,eb,moss=[hexc(q) for q in ('#b08d62','#8d6d4b','#7f9a55')]; soil=ea*(.5+.5*v)+eb*(.5-.5*v); soil=soil*(1-.35*np.clip(.25-h,0,.25)/.25)+sand*.35*np.clip(.25-h,0,.25)/.25
        up_=np.clip((h-.56-.16*v)/.24,0,1); soil=soil*(1-up_)+(moss*.35+g*.65*1.0)*up_; soil=soil*(1-np.clip((h-.86)/.12,0,1))+g*np.clip((h-.86)/.12,0,1); b_=np.clip((D-.55)/.7,0,1)[:,None]*(r[:,None]>1.0); return np.where(stone,w,e*(1-b_)+soil*b_)
    ce=V[F].mean(1); nm=np.array([part(a,b) for a,_,b in ce])
    for q in sorted(set(nm)): W[q].add((V,F[nm==q]),col,var=0)
    # kerbs of stone on the square, as deep as the bed; a post at each end
    i=0;c=0
    while S[i]<ONSQ-.3:
        for s in (-1,1):
            p=P[i]+T[i]*.24+N[i]*s*(HW[i]+.17); l=.98*(1+s*-.0); ry=math.atan2(-T[i,1],T[i,0]); W[part(*p)].add(box(l,.72,.34,.045),['#d9ccc0','#cfc1b6','#e2d6ca','#c8bab0'][int(rnd(c)*4)],M((p[0],.10-.36+.012*rnd(c+9),p[1]),(0,ry,0)),var=.05); c+=1
        i+=2
    # where it comes from: out from under a great flat stone at the chapel's foot
    ry=math.atan2(-T[0,1],T[0,0]); m0=M((P[0,0]+T[0,0]*.45,0,P[0,1]+T[0,1]*.45),(0,ry,0)); q=part(*P[0])
    for s in (-1,1): W[q].add(box(1.3,.95,.46,.05),'#c3b6ac',m0@M((-.15,.10,s*1.28)))
    W[q].add(box(1.5,.26,3.2,.06),'#ddd0c4',m0@M((-.12,.70,0))); W[q].add(box(.30,1.1,2.3,.02),'#2b3345',m0@M((-.20,.05,0)),var=0)
    # stones and pebbles along the banks and in the rapids
    for i in range(int(ONSQ/STEP)+3,n-6):
        for s in (-1,1):
            if rnd(i*2+s+50)<.30+min(.35,slope[i]*1.2): r=.12+.24*rnd(i*3+s); p=P[i]+N[i]*s*(HW[i]*(.93+.22*rnd(i+s+7))); W[part(*p)].add(ball(r,7,4),['#b8b0ac','#a49c9a','#c9c1bb'][(i+s)%3],M((p[0],L[i]+.02,p[1]),(0,i,0),(1.25,.62,1)),opt=i%2)
        for s in (0,1): # and where the bank is high, rocks that hold the earth
            if DROP[s][i]>.95 and rnd(i*5+s+900)<.62: D=DROP[s][i]; r=.26+.34*rnd(i*7+s); t=.08+.62*rnd(i*11+s+3); o=(HW[i]+.32)*(1-t)+CUTS[s][i]*t; p=P[i]+N[i]*(2*s-1)*(o+.10); y=L[i]+D*(t+min(1,D/1.2)*.10); W[part(*p)].add(ball(r,7,4),['#aaa29c','#978f8b','#bcb4ac'][(i+s)%3],M((p[0],y-.10*r,p[1]),(rnd(i)*.5,i*1.3,rnd(i+4)*.5),(1.35,.85,1.05)),opt=i%2)
        if slope[i]>.16 and rnd(i+300)<.5: p=P[i]+N[i]*(rnd(i+12)-.5)*1.3; r=.20+.16*rnd(i+4); W[part(*p)].add(ball(r,7,4),'#a49c9a',M((p[0],L[i]-.02,p[1]),(0,i,0),(1.2,.7,1)))
    return dict(p=[[round(float(v),2) for v in (P[i,0],P[i,1],L[i],HW[i])] for i in range(0,n,2)],stone=round(float(ONSQ),1),bridges=[[round(float(v),3) for v in b] for b in BRIDGES]),L
def bridge(W,part,box,x,z,q,half,wide,high,y0,y1,c='#ddd0c4'):
    """a small stone bridge from one bank to the other. q: which way one walks. Its floor: y0 to y1 with an arch over it"""
    d=np.array([math.sin(q),math.cos(q)]); BRIDGES.append((x,z,q,half,wide,high,y0,y1)); up=lambda u:y0+(y1-y0)*u+high*(1-(2*u-1)**2); k=max(8,int(half*2/.42)); n=part(x,z); D='#c3b6ac'
    for i in range(k):
        u0,u1=i/k,(i+1)/k; a,b=up(u0),up(u1); l=half*2/k; t=math.atan2(b-a,l); u=(u0+u1)/2; p=np.array([x,z])+d*(u-.5)*2*half; m=M((p[0],(a+b)/2-.09,p[1]),(0,q,0))@M((0,0,0),(-t,0,0)); W[n].add(box(wide*2,.18,l/math.cos(t)+.02,.03),[c,'#d2c4b8','#e4d8cc'][i%3],m,var=.05)
        for s in (-1,1): W[n].add(box(.24,.40,l/math.cos(t)+.015,.04),D,M((p[0],(a+b)/2+.10,p[1]),(0,q,0))@M((s*(wide+.10),0,0),(-t,0,0)),var=.05)
    # the arch under it, seen from the water: a side wall that leaves the middle open
    for s in (-1,1):
        V=[];F=[]
        for i in range(k+1): u=i/k; w=abs(2*u-1); low=up(u)-.14-(.0 if w<.62 else 1.1*((w-.62)/.38)**.7); p=np.array([x,z])+d*(u-.5)*2*half+np.array([d[1],-d[0]])*s*(wide+.10); V+=[(p[0],up(u)-.05,p[1]),(p[0],low,p[1])]
        for i in range(k): a=i*2; F+=[(a,a+1,a+2),(a+1,a+3,a+2)]
        F+=[f[::-1] for f in F]; W[n].add((np.array(V),np.array(F)),D,var=0)
    for e in (0,1):
        for s in (-1,1): p=np.array([x,z])+d*(e-.5)*2*half+np.array([d[1],-d[0]])*s*(wide+.10); W[n].add(box(.36,.62,.36,.05),'#e2d9d6',M((p[0],up(e)+.24,p[1]),(0,q,0)))
