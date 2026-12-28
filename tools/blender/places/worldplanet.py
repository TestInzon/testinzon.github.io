"""worldplanet.py OUT.png [width samples] : the world of 13 Pages as a small planet, both sides beside each other (the owner, 28 Dec 2026: "like a
planet almost"). The same places as on worldmap.py's table, taken from there, each at its own spot of the ball, on ONE road all the way round and back.
Beside OUT.png it writes OUT.json: where each place stands in the picture. OUT-spots.json: [lat, lon] of each, for planet3d.js."""
import sys, json, math, time; import world as WD; _put=WD.Piece.put
def put_(s,p,m=None,tint=None,**o): return _put(s,p,m,tint,**({**o,'_g':tuple(m[:3,3])} if m is not None else o)) # which things stand together, and where
WD.Piece.put=put_
from worldmap import *; import worldmap as WM
FRUIT12=['#c5295c','#77c1df','#f7d147','#20237a','#65af48','#da6a34','#3b65a2','#98c6b6','#721d81','#d89735','#48a0e3','#429457']; BR=42.; ORDER=['village','harvest','circuit','beach','outback','camp','bridge','city','study','train','lodge','blossom','library','lake','mountain']; N=len(ORDER) # the climb comes last: the road ends its round at the lake at the Mountain's foot, Stamp's hall stands on the top
#        middle on the table, how far, its ground there, how large here, radius here
FROM=dict(village=(0,0,12.6,4.46,.98,12.4),harvest=(24,11,8.6,None,1.0,9),circuit=(42,-5,8.6,None,1.0,9),beach=(45.5,17.5,8.5,1.1,1.0,9),outback=(5,18.4,14.5,None,.74,10.5),camp=(-12.6,17.4,6.4,2.4,1.15,8.5),city=(-30.5,5.5,9.6,1.0,.92,9.5),study=(-37.5,-7.2,6.6,None,1.15,8),train=(-2.5,-12.6,11.5,3.4,.80,10),lodge=(3.0,-26,3.6,None,1.45,8.5),blossom=(17.8,-25.2,7.0,None,1.1,8.5),library=(33.4,-19.4,4.0,None,1.35,7.5),lake=(20.4,-12.2,.05,None,1.45,7.5))
WIDE={k:v[5] for k,v in FROM.items()}; WIDE.update(mountain=16.6,bridge=9)
unit=lambda v:v/np.linalg.norm(v,axis=-1,keepdims=True); ang=lambda a,b:np.arccos(np.clip(np.sum(a*b,-1),-1,1))
# where everybody stands: the village in front, the Mountain at the upper edge, neighbours on the road near, all others apart
WANT=np.array([[max((WIDE[a]+WIDE[b]+9)/BR,.80) for b in ORDER] for a in ORDER]); WANT[0,14]=WANT[14,0]=.72; WANT[13,14]=WANT[14,13]=.66; WANT[0,13]=WANT[13,0]=.62; IX=np.arange(N); OFF=IX[:,None]!=IX[None]; NEXT=np.isin((IX[:,None]-IX[None])%N,(1,N-1))
def spots():
    el=lambda e,a:np.array([math.sin(a)*math.cos(e),math.sin(e),math.cos(a)*math.cos(e)]); best=None
    for seed in range(400):
        rg=np.random.default_rng(seed); D=unit(rg.normal(size=(N,3))); fix={0:el(math.radians(35),math.radians(8)),14:el(math.radians(74),math.radians(-38)),13:el(math.radians(41),math.radians(-43))}
        for it in range(500):
            for i,v in fix.items(): D[i]=v
            A=ang(D[:,None],D[None]); 
            t=unit(D[None]-D[:,None]*(D@D.T)[...,None]+1e-9); G_=-(t*np.where(OFF,np.maximum(0,WANT-A),0)[...,None]).sum(1)+(t*np.where(NEXT,np.maximum(0,A-WANT*1.08),0)[...,None]).sum(1)*.55
            G_[:,2]+=np.where(np.abs(D[:,2])<.42,np.sign(D[:,2])*.10*(.42-np.abs(D[:,2]))/.42,0) # each looks to one of the two sides
            D=unit(D+G_*.25)
        for i,v in fix.items(): D[i]=v
        A=ang(D[:,None],D[None]); c=0
        c=float((np.where(OFF,np.maximum(0,WANT-A),0)**2).sum()*3+(np.where(NEXT,np.maximum(0,A-WANT*1.12),0)**2).sum()*.5+(np.maximum(0,.44-np.abs(np.delete(D[:,2],[13,14])))**2).sum()*4+(np.maximum(0,-.62-np.delete(D[:,1],[13,14]))**2).sum()*3)+(0 if (D[:,2]>0).sum() in (7,8) else .05)
        if best is None or c<best[0]: best=(c,D)
    print('spots',round(best[0],3)); return {k:best[1][i] for i,k in enumerate(ORDER)}
AT=spots(); up=np.array([0,1.,0])
def frame(d,side=0): # columns: east, up, south; north looks up in the picture of the side one sees it on
    n=up-d*np.dot(up,d); n=unit(n) if np.linalg.norm(n)>.05 else np.array([0,0,-1.]); s=-n; e=np.cross(d,s); return np.stack([e,d,s],1)
FR={k:frame(v) for k,v in AT.items()}
def lay(d0,f,x,z): # a point of a place's own flat ground, as a direction
    l=np.hypot(x,z); a=l/BR; k=np.where(l>1e-6,np.sin(a)/np.maximum(l,1e-6),1/BR); return (np.stack([x*k,np.cos(a),z*k],-1))@f.T
def chart(k,d): q=d@FR[k]; a=np.arccos(np.clip(q[...,1],-1,1)); l=np.maximum(np.hypot(q[...,0],q[...,2]),1e-9); return q[...,0]/l*a*BR,q[...,2]/l*a*BR
# the road: past the edge of each place, on whichever side makes it shortest; into the village and out again
ON=ORDER[:-1]; NN=N-1 # the Mountain has a way of its own
def edge():
    pts=[None]*NN; side=[1]*NN
    for it in range(6):
        for i,k in enumerate(ON):
            a=AT[ON[i-1]] if pts[i-1] is None else pts[i-1]; b=AT[ON[(i+1)%NN]] if pts[(i+1)%NN] is None else pts[(i+1)%NN]; bestc=None
            for t in np.linspace(0,TAU,48,endpoint=False):
                r=WIDE[k]+(1.4 if k!='bridge' else -WIDE[k]); q=lay(AT[k],FR[k],np.array(r*math.cos(t)),np.array(r*math.sin(t))); c=float(ang(a,q)+ang(q,b)); 
                if k=='train' and math.sin(t)<.5: c+=.4
                if bestc is None or c<bestc[0]: bestc=(c,q)
            pts[i]=bestc[1]
    return pts
E_=edge(); way=[]; a=AT['village']; h1=lay(a,FR['village'],np.array(9.6),np.array(5.2)); h2=lay(a,FR['village'],np.array(8.2),np.array(-8.4))
def clear(p,q): # bend a stretch round what lies in it
    L=[p,q]
    for it in range(4):
        out=[L[0]]
        for u,v in zip(L[:-1],L[1:]):
            m=unit(u+v); 
            for k in ORDER:
                g=ang(m,AT[k])*BR; w=WIDE[k]+1.2
                if g<w and k!='bridge': t=m-AT[k]*np.dot(m,AT[k]); t=t/max(np.linalg.norm(t),1e-6); m=unit(AT[k]*math.cos(w/BR)+t*math.sin(w/BR))
            out+=[m,v]
        L=out
        if len(L)>12: break
    return L
def catm(C,n):
    o=[]; m=len(C)
    for i in range(m-1):
        p0,p1,p2,p3=C[max(0,i-1)],C[i],C[i+1],C[min(m-1,i+2)]
        for t in np.linspace(0,1,n,endpoint=False): o.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3))
    return unit(np.array(o+[C[-1]]))
def catm0(C,step): q=catm(C,30); l=np.concatenate([[0],np.cumsum(ang(q[:-1],q[1:]))])*BR; m=max(2,int(l[-1]/step)); return unit(np.stack([np.interp(np.linspace(0,l[-1],m+1),l,q[:,u]) for u in range(3)],1))
P_=[h1]+E_[1:]+[h2]
for p,q in zip(P_[:-1],P_[1:]): way+=clear(p,q)[:-1]
way.append(P_[-1]); wy=np.array(way); 
wy=catm0(wy,2.2)
for it in range(14): # soft bends
    w2=wy.copy(); w2[1:-1]=unit(wy[:-2]*.25+wy[1:-1]*.5+wy[2:]*.25); wy=w2
RD=catm(wy,9); print('road',len(RD),'points,',round(float(ang(RD[:-1],RD[1:]).sum()*400)),'m at 400 m radius',flush=True)
# smaller paths between places that aren't neighbours on the road (the owner, 28 Dec: "different paths to different areas as well"); everywhere else one just goes over grass, sand or water
def paths():
    A=ang(np.array([AT[k] for k in ORDER])[:,None],np.array([AT[k] for k in ORDER])[None]); L=sorted((A[i,j],i,j) for i in range(N) for j in range(i) if (i-j)%N not in (1,N-1)); deg=[0]*N; out=[]
    for a,i,j in L:
        if a>1.22 or deg[i]>1 or deg[j]>1: continue
        p,q=ORDER[i],ORDER[j]; t=unit(AT[q]-AT[p]*np.dot(AT[p],AT[q])); u=unit(AT[p]-AT[q]*np.dot(AT[p],AT[q])); c=[AT[p]*math.cos(WIDE[p]*.62/BR)+t*math.sin(WIDE[p]*.62/BR),AT[q]*math.cos(WIDE[q]*.62/BR)+u*math.sin(WIDE[q]*.62/BR)]
        w=catm0(np.array(c),2.4); m=len(w); sd=unit(np.cross(w,np.gradient(w,axis=0))); w=unit(w+sd*(np.sin(np.linspace(0,PI*2,m))*.045*(1 if (i+j)%2 else -1))[:,None])
        for _ in range(6):
            for k in ORDER:
                if k in (p,q): continue
                g=ang(w,AT[k])*BR; z=g<WIDE[k]+1.5
                if z.any(): t_=w-AT[k]*(w@AT[k])[:,None]; t_=unit(t_); w=np.where(z[:,None],unit(AT[k]*math.cos((WIDE[k]+1.5)/BR)+t_*math.sin((WIDE[k]+1.5)/BR)),w)
            w[1:-1]=unit(w[:-2]*.25+w[1:-1]*.5+w[2:]*.25)
        deg[i]+=1; deg[j]+=1; out.append((p,q,catm(w,7)))
    return out
# the climb: from the lake's far shore to where the winding way up begins; the river comes down beside it into the lake
mx,mz=chart('mountain',AT['lake'][None]); LA=math.atan2(float(mz[0]),float(mx[0])); lx,lz=chart('lake',AT['mountain'][None]); LB=math.atan2(float(lz[0]),float(lx[0]))
PATHS=paths(); PATHS=[q for q in PATHS if 'mountain' not in q[:2] or 'lake' in q[:2]]
UP0=LA-.42; c_=[lay(AT['lake'],FR['lake'],np.array(6.6*math.cos(LB+a)),np.array(6.6*math.sin(LB+a))) for a in (1.5,.9)]+[lay(AT['mountain'],FR['mountain'],np.array(16.*math.cos(UP0)),np.array(16.*math.sin(UP0)))]; PATHS.append(('lake','mountain',catm(catm0(np.array(c_),2.4),7)))
print('paths',[(p,q) for p,q,_ in PATHS],round(sum(float(ang(w[:-1],w[1:]).sum()) for _,_,w in PATHS)*400),'m',flush=True)
n3=lambda d,s,o=0:(np.sin(d[...,0]*s*1.7+o+np.sin(d[...,1]*s*1.3+o))*np.cos(d[...,1]*s*1.9+np.sin(d[...,2]*s*1.1+o*2))+np.sin(d[...,2]*s*1.5+1.3*np.sin(d[...,0]*s+o)))*.5
PW_=np.concatenate([w[::3] for _,_,w in PATHS])
def dpath(d):
    b=np.full(len(d),1e9)
    for q in PW_: b=np.minimum(b,np.sum((d-q)**2,-1))
    return np.sqrt(b)*BR
def droad(d):
    b=np.full(len(d),1e9); 
    for q in RD[::2]: b=np.minimum(b,np.sum((d-q)**2,-1))
    return np.sqrt(b)*BR
PEAK=25.
def mont(r): return np.minimum(PEAK*np.clip(1-np.minimum(r,16.4)/16.4,0,1)**1.75,17.2)
def Hs(d,rd=None,pd=None):
    d=np.atleast_2d(d); rd=droad(d) if rd is None else rd; pd=dpath(d) if pd is None else pd; land=.9*n3(d,3.2,.6)+1.25*np.exp(-(rd/6.5)**2)-.35; g=np.zeros(len(d))
    for k in ORDER: l=ang(d,AT[k])*BR; w=WIDE[k]; land=np.maximum(land,1.6*(1-smooth(w-1,w+7,l)) if k not in ('beach','bridge') else -9)
    sea=unit(AT['beach']+AT['bridge']+AT['city']*.6+AT['circuit']*.3); land=land-1.0*(1-smooth(14,34,ang(d,sea)*BR))*(1-np.exp(-(rd/4.)**2))
    land=np.maximum(land,.75*np.exp(-(pd/2.6)**4)-.1); x,z=chart('beach',d); l=np.hypot(x,z); land=np.where(l<13,np.maximum(land*smooth(8,13,l),1.4*(1-smooth(1.0,6.0,x*.75+z*.65))-.2*0),land)
    h=1.25+.55*n3(d,9,2)+.3*n3(d,19,1); h=h+2.3*np.clip(n3(d,5.5,4),0,1)**2*(1-np.exp(-(rd/6)**2)); fl=np.zeros(len(d))
    for k in ORDER:
        l=ang(d,AT[k])*BR; w=WIDE[k]
        if k=='mountain': h=h+(1.2-h)*(1-smooth(w-1,w+5,l)); a=ang(d,AT[k])*0; xx,zz=chart(k,d); t=np.arctan2(zz,xx); h=h+mont(l*(1+.045*np.sin(t*5+l*.35)+.03*np.sin(t*11+1)))*(l<16.5)
        elif k!='beach': h=h+(1.3-h)*(1-smooth(w-1.5,w+3.5,l))
    f=np.exp(-(pd/2.0)**4)*.8; l=ang(d,AT['mountain'])*BR; h=h*(1-f*(l>15))+1.25*f*(l>15); f=np.exp(-(rd/2.6)**4); h=h*(1-f*(l>13))+1.25*f*(l>13); q=smooth(-.05,.35,land); y=h*q-1.5*(1-q)
    x,z=chart('bridge',d); i=int(np.argmin(np.sum((RD-AT['bridge'])**2,1))); tx,tz=chart('bridge',RD[[i-2,i+2]]); a=math.atan2(tz[1]-tz[0],tx[1]-tx[0]); u=x*math.cos(a)+z*math.sin(a); v=-x*math.sin(a)+z*math.cos(a); bay=(1-smooth(3.6,5.6,np.abs(u)))*(1-smooth(10,15,np.abs(v))); y=y*(1-bay)-1.5*bay
    x,z=chart('lake',d); l_=np.hypot(x,z)+.5*np.sin(np.arctan2(z,x)*3+1); pool=1-smooth(3.6,5.0,l_); y=y*(1-pool)-1.5*pool; return y,l
G_=Piece(); fine=not(len(sys.argv)>2 and int(sys.argv[2])<1500); nx,ny=(1300,650) if fine else (560,280)
la=np.linspace(.0005,PI-.0005,ny); lo=np.linspace(0,TAU,nx+1); DD=np.stack([np.sin(la)[:,None]*np.cos(lo)[None],np.repeat(np.cos(la)[:,None],nx+1,1),np.sin(la)[:,None]*np.sin(lo)[None]],-1).reshape(-1,3); rdd=np.concatenate([droad(c) for c in np.array_split(DD,40)]); pdd=np.concatenate([dpath(c) for c in np.array_split(DD,40)]); HH,_=Hs(DD,rdd,pdd)
FF=np.array([t for j in range(ny-1) for i in range(nx) for a in (j*(nx+1)+i,) for t in ((a,a+1,a+nx+1),(a+1,a+nx+2,a+nx+1))])
def tone(V):
    r=np.linalg.norm(V,axis=1); d=V/r[:,None]; y=r-BR; mix=lambda c,h,k:c*(1-k[:,None])+hexc(h)*k[:,None]; c=np.tile(hexc('#86b552'),(len(V),1)); c=mix(c,'#a4c95e',smooth(-.2,.7,n3(d,10))); c=mix(c,'#5f9a4c',.8*smooth(.1,.8,n3(d,14,3)))
    L=lambda k:ang(d,AT[k])*BR; w=lambda k,a=1.,s=2.5:1-smooth(WIDE[k]*a-s,WIDE[k]*a+s*.6,L(k)+1.2*n3(d,26,1)); c=mix(c,'#c65f38',w('outback')); c=mix(c,'#e3cf9a',w('beach',1.05)); c=mix(c,'#4a4a7a',w('city')*.9); c=mix(c,'#f1f5fa',w('lodge',1.05)); c=mix(c,'#efc6d2',w('blossom')*.55); 
    l=L('mountain'); m=(l<16.5); x,z=chart('mountain',d); t=np.arctan2(z,x); c=mix(c,'#5f9348',m*smooth(16,10,l)*.7); c=mix(c,'#f4fbf6',m*smooth(8.0,13.5,y+2.2*n3(d,34,2))); c=mix(c,'#c9dfe0',m*smooth(9.0,13.5,y)*smooth(.1,.8,n3(d,30,5))*.55)
    sp=(t/TAU*3.0-(l/16.4)*0)%1; turns=2.6; rr=16.0*(1-np.clip((np.arange(400)/399),0,1)*.80); 
    c=mix(c,'#e9dcae',smooth(.75,.2,y)*(y>-.8)); c=mix(c,'#c9b98e',smooth(-.5,-1.2,y)); return c
G_.add((DD*(BR+HH)[:,None],FF),tone,var=0)
at=lambda k,x,z,ry=0,s=1.,dy=0,h=None:_at(lay(AT[k],FR[k],np.array(float(x)),np.array(float(z))),k,x,z,ry,s,dy,h)
def _at(d,k,x,z,ry,s,dy,h):
    f=np.stack([FR[k][:,0],d,FR[k][:,2]],1); e=unit(np.cross(d,f[:,2])); f=np.stack([e,d,np.cross(e,d)],1); y=float(Hs(d)[0][0]) if h is None else h; m=np.eye(4); m[:3,:3]=f; m[:3,3]=d*(BR+y+dy); return m @ M((0,0,0),(0,ry,0),s)
def on(k,p,y0,s): # bends a piece that lies flat onto the place's spot
    out=Piece()
    for V,F,c,o in p:
        d=lay(AT[k],FR[k],V[:,0]*s,V[:,2]*s); out.append((d*(BR+y0+V[:,1]*s)[:,None],F,c,o))
    return out
ROADC={'#f3ead6','#6b6472','#ffe9a8'}
for k,(cx,cz,r,y0,s,_) in FROM.items():
    y0=hy(cx,cz) if y0 is None else y0; q=Piece(); n=0
    for V,F,c,o in WM.P[1:]:
        m=(V.min(0)+V.max(0))/2; e=V.max(0)-V.min(0); g=o.get('_g'); m=np.array(g) if g else m; o={a:b for a,b in o.items() if a!='_g'}
        if math.hypot(m[0]-cx,m[2]-cz)>r or max(e[0],e[2])>r*1.7 and k!='village' and k!='circuit' or (isinstance(c,str) and c in ROADC and e[0]+e[2]>9): continue
        if k=='village' and m[2]<-11.2: continue
        if k=='train' and (m[1]-e[1]/2<2.0 and e[1]<4 or m[2]>-10): continue
        q.append((V-[cx,g[1] if g and k not in ('village','train','camp') else y0 if k in ('village','city','beach','camp','train') else hy(m[0],m[2]),cz],F,c,o)); n+=1
    G_.extend(on(k,q,{'train':1.3}.get(k,1.3),s)); print(k,n,end='  ',flush=True)
# the road itself
i0=RD; T_=np.gradient(RD,axis=0); Y_=np.maximum(np.array([float(h) for h in Hs(RD)[0]]),1.15); Y_=np.convolve(np.pad(Y_,6,'edge'),np.ones(13)/13,'valid'); S_=unit(np.cross(RD,T_)); bi=int(np.argmin(np.sum((RD-AT['bridge'])**2,1)))
def rib(w0,w1,dy,c,step=1):
    V=[RD[i]*(BR+Y_[i]+dy)+S_[i]*w for i in range(len(RD)) for w in (w0,w1)]; F=[t for i in range(0,len(RD)-1,step) for a in (2*i,) for t in ((a,a+1,a+3),(a,a+3,a+2))]; V=np.array(V); F=np.array(F); s=np.dot(np.cross(V[F[0][1]]-V[F[0][0]],V[F[0][2]]-V[F[0][0]]),RD[0]); G_.add((V,F if s>0 else F[:,::-1]),c,var=0)
rib(-1.05,1.05,.10,'#f3ead6'); rib(-.84,.84,.15,'#6b6472'); rib(-.08,.08,.19,'#ffe9a8',3)
for _,_,w in PATHS:
    t=np.gradient(w,axis=0); sd=unit(np.cross(w,t)); y=np.maximum(Hs(w)[0],.55); y=np.convolve(np.pad(y,4,'edge'),np.ones(9)/9,'valid'); V=np.array([w[i]*(BR+y[i]+.13)+sd[i]*u for i in range(len(w)) for u in (-.46,.46)]); F=np.array([q for i in range(len(w)-1) for a in (2*i,) for q in ((a,a+1,a+3),(a,a+3,a+2))]); s_=np.dot(np.cross(V[F[0][1]]-V[F[0][0]],V[F[0][2]]-V[F[0][0]]),w[0]); G_.add((V,F if s_>0 else F[:,::-1]),'#ecd9ac',var=0)
# the harbour bridge over its bay
k0=bi; k1=bi
while ang(RD[k0],RD[bi])*BR<7: k0-=1
while ang(RD[k1],RD[bi])*BR<7: k1+=1
for s in (1,-1):
    e=[RD[i]*(BR+Y_[i])+S_[i]*s*1.3 for i in range(k0,k1+1)]; u_=[RD[i] for i in range(k0,k1+1)]; L=len(e); arc=lambda t,h:h*4*t*(1-t); hi=[p+u*(.4+arc(i/(L-1),5.2)) for i,(p,u) in enumerate(zip(e,u_))]; lw=[p+u*(.1+arc(i/(L-1),4.0)) for i,(p,u) in enumerate(zip(e,u_))]
    G_.add(tube(hi,.17,6),'#5f6b78'); G_.add(tube(lw,.14,6),'#5f6b78'); G_.add(tube([p+u*.05 for p,u in zip(e,u_)],.16,5),'#76828e')
    for i in range(1,L-1,1): G_.add(tube([hi[i],lw[i]],.06,4),'#6b7784'); G_.add(tube([lw[i],e[i]],.045,4),'#6b7784')
    for i in (0,L-1): m=np.eye(4); t=unit(T_[k0+i]); m[:3,:3]=np.stack([t,u_[i],np.cross(t,u_[i])],1); m[:3,3]=e[i]; G_.add(box(1.2,6.4,1.2,.08),'#d9c6a4',m @ M((0,-1.,0))); G_.add(box(1.5,.3,1.5,.05),'#c7b38f',m @ M((0,2.3,0)))
# the Mountain: its road winds up to the lookout, water falls, fruit trees below, snow firs above
k='mountain'; turns=2.0; pt=[]; S0=math.atan2(FR[k][2,2],FR[k][0,2]) # up the slope in turns, last in front of the hall
TOP=.5*PI+.55; ta=(TOP-UP0)%TAU+TAU*2
for i in range(260):
    t=i/259; q=1-((17.2/25.)**(1/1.75)); r=16.0-(16.0-2.9)*t**.92; a=UP0+ta*t; pt.append((r*math.cos(a),r*math.sin(a)))
pd=lay(AT[k],FR[k],np.array([p[0] for p in pt]),np.array([p[1] for p in pt])); ph=Hs(pd)[0]; tn=np.gradient(pd,axis=0); sd=unit(np.cross(pd,tn))
for w0,w1,dy,c in ((-.62,.62,.12,'#c9a27a'),):
    hs=np.stack([Hs(unit(pd*BR+sd*w))[0] for w in (w0,w1)],1); mid=np.maximum(hs.max(1),ph); V=np.array([pd[i]*(BR+mid[i]+dy)+sd[i]*w for i in range(260) for w in (w0,w1)]); F=np.array([t for i in range(259) for a in (2*i,) for t in ((a,a+1,a+3),(a,a+3,a+2))]); s=np.dot(np.cross(V[F[0][1]]-V[F[0][0]],V[F[0][2]]-V[F[0][0]]),pd[0]); F=F if s>0 else F[:,::-1]; G_.add((V,F),c,var=0)
    for w in (w0,w1): G_.add(([v for i in range(260) for v in (pd[i]*(BR+mid[i]+dy)+sd[i]*w,pd[i]*(BR+mid[i]-1.4)+sd[i]*w*1.05)],[t for i in range(259) for a in (2*i,) for t in ((a,a+1,a+3),(a,a+3,a+2),(a,a+3,a+1),(a,a+2,a+3))]),'#b8a48c',var=0)
onroad=lambda x,z:min(math.hypot(x-a,z-b) for a,b in pt[::3])
fa=[]; 
A0=PI*.5; da=(LA+.12-A0+PI)%TAU-PI
for i in range(60): t=i/59; r=2.7+15.2*t; a=A0+da*smooth(0,.55,t)+.05*math.sin(r*.9); fa.append((r*math.cos(a),r*math.sin(a)))
fd=lay(AT[k],FR[k],np.array([p[0] for p in fa]),np.array([p[1] for p in fa])); fh=Hs(fd)[0]; fs=unit(np.cross(fd,np.gradient(fd,axis=0))); V=np.array([fd[i]*(BR+fh[i]+.10)+fs[i]*w*(.40+.5*i/59) for i in range(60) for w in (-1,1)]); F=np.array([t for i in range(59) for a in (2*i,) for t in ((a,a+1,a+3),(a,a+3,a+2),(a,a+3,a+1),(a,a+2,a+3))]); G_.add((V,F),'#bfe6f6',var=0,glow=('#cfeefc',.25,'#cfeefc',.2))
def white(i): return Piece([(v,f,'#6b5240' if np.ptp(v[:,0])<.7 and v[:,1].min()<.5 else ['#f2f8f4','#dfeee9','#e8f3f4'][i%3],o) for v,f,c,o in tree(i,1.05,2,i%5)]) # the same trees, only white (finer-3d/MOUNTAIN.md)
nt=0
for i in range(900):
    r=16.6*math.sqrt(R(i+.7)); a=TAU*R(i+300.3); x,z=r*math.cos(a),r*math.sin(a)
    if r<3.9 or onroad(x,z)<1.0 or min(math.hypot(x-p,z-q) for p,q in fa[::3])<1.2: continue
    h=mont(np.array(r)); G_.put((white(i) if h+1.6*math.sin(i*2.3)>8.5 else WM.fruit(i,['#e8414f','#f2c14e','#f08a3a'][i%3]) if i%5==0 else pine(i,1.15,2) if i%2 else tree(i,1.05,2,i%5)),at(k,x,z,i,.44+.14*R(i+2),-.05)); nt+=1
    if nt>270: break
G_.put(WM.hall(),at(k,.25,-.9,0,.56,.02)); life=Piece(); life.add(tube([(0,0,0),(.12,1.0,0),(-.08,2.0,0)],.34,7),'#8a6644'); [life.add(ball(q,12,8),'#eef8f3',M((x,y,z)),var=.02) for x,y,z,q in ((0,3.5,-.2,1.5),(-1.25,3.0,-.1,1.05),(1.25,3.0,-.1,1.05),(-.6,4.3,-.2,1.0),(.7,4.25,-.2,1.0))]
[life.add(ball(.27,8,6),FRUIT12[i],M((x,y,1.30+.12*math.cos(x*2)-.18*abs(x)*.6)),var=0) for i,(x,y) in enumerate(((-.7,4.35),(.1,4.55),(.8,4.3),(-1.5,3.5),(-.7,3.45),(.1,3.7),(.9,3.4),(1.6,3.45),(-1.1,2.7),(-.3,2.75),(.5,2.7),(1.2,2.75)))]
G_.put(life,at(k,-2.15,1.25,.1,.46,-.02)); G_.add(cyl(.62,.62,.12,20),'#f6f3ec',at(k,0,1.75,0,1,.02)); G_.add(cyl(.5,.5,.14,20),'#7fd3ea',at(k,0,1.75,0,1,.03),glow=('#7fd3ea',.2,'#7fd3ea',.2),var=0)
[G_.add(cyl(.05,.05,.55,6),'#e0a93a',at(k,2.72*math.cos(a),2.72*math.sin(a),0,.8,.22)) for a in np.linspace(-.9,.75,7)]; G_.add(box(.9,.09,.32,.02),'#9a6a3e',at(k,2.15,.55,-1.2,.8,.26)); G_.add(box(.9,.30,.07,.02),'#9a6a3e',at(k,1.98,.50,-1.2,.8,.42))
# woods and sails wherever nothing stands
nt=0
for i in range(2600):
    u=R(i+.13)*2-1; t=TAU*R(i+700.9); s=math.sqrt(1-u*u); d=np.array([s*math.cos(t),u,s*math.sin(t)]); y,_=Hs(d); y=float(y[0]); rd=float(droad(d[None])[0])
    if any(ang(d,AT[k])*BR<WIDE[k]+.6 for k in ORDER) or rd<1.9 or float(dpath(d[None])[0])<1.3: continue
    m=np.eye(4); f=frame(d); m[:3,:3]=f; m[:3,3]=d*(BR+max(y,0))
    if y<-.9:
        if nt>=0 and R(i+5)<.045: G_.put(WM.sail(['#f5b83d','#2f6fb5','#d8503c'][i%3]),m @ M((0,-.05,0),(0,i,0),1.0))
        continue
    if y<.7 or float(n3(d[None],8,3)[0])<-.05 or nt>620: continue
    G_.put(pine(i,1.15,2) if n3(d[None],6,1)[0]>.1 else tree(i,1.05,2,i%5),m @ M((0,-.1,0),(0,i,0),.62+.2*R(i+4))); nt+=1
for i,(la_,lo_,s_) in enumerate(((52,38,1.5),(38,-36,1.2),(-6,-34,1.35),(-38,14,1.3),(8,52,1.0),(30,166,1.4),(-14,196,1.5),(-44,160,1.2),(12,140,1.1),(48,214,1.1),(-30,228,1.1))):
    a,b=math.radians(la_),math.radians(lo_); d=np.array([math.sin(b)*math.cos(a),math.sin(a),math.cos(b)*math.cos(a)])
    if any(ang(d,AT[k])*BR<15 for k in ORDER): continue
    m=np.eye(4); m[:3,:3]=frame(d); m[:3,3]=d*(BR+13+R(i)*4); w=Piece(); [w.add(ball(1.5-.24*abs(k-2)-.1*(k%2),14,9),'#ffffff',M(((k-2)*1.25,.25*(k%2),.35*math.sin(k*2.2)),(0,0,0),(1,.72,.9)),var=0) for k in range(5)]; G_.put(w,m @ M((0,0,0),(0,.3*math.sin(i*2),0),s_))
print('\nwoods',nt)
if __name__=='__main__':
    out=sys.argv[1]; wpx=int(sys.argv[2]) if len(sys.argv)>2 else 960; smp=int(sys.argv[3]) if len(sys.argv)>3 else 16; t0=time.time(); W2=World(); G_=Piece([(a,b,c,{x:y for x,y in o.items() if x!='_g' and y is not None}) for a,b,c,o in G_]); W2['map'].put(G_); W2.build(); print('triangles',W2.count()); W2.scene(0); o=W2.ob['map']
    json.dump({k:[round(math.degrees(math.asin(d[1])),2),round(math.degrees(math.atan2(d[0],d[2])),2)] for k,d in AT.items()},open(out[:-4]+'-spots.json','w')); sc=bpy.context.scene; sc.render.resolution_x=wpx; sc.render.resolution_y=int(wpx*.56); sc.cycles.samples=smp; sc.cycles.use_denoising=True; sc.render.film_transparent=True; sc.view_settings.view_transform='Standard'
    sea_=bpy.data.materials.new('sea'); sea_.use_nodes=True; b=sea_.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*hexc('#3f9fc4'),1); b.inputs['Roughness'].default_value=.16; b.inputs['Alpha'].default_value=.80
    from mathutils import Matrix
    GAP=54.; tilt=Matrix.Rotation(math.radians(3),4,'X'); obs=[]
    for s,tn in ((-1,0),(1,PI)): # blender: x right, z up, towards the camera -y. ours (x, y up, z towards us) is already turned to that by World
        q=o if s<0 else o.copy(); 
        if s>0: bpy.context.collection.objects.link(q)
        q.matrix_world=Matrix.Translation((s*GAP,0,0)) @ tilt @ Matrix.Rotation(tn,4,'Z'); obs.append(q); bpy.ops.mesh.primitive_uv_sphere_add(segments=128,ring_count=64,radius=BR,location=(s*GAP,0,0)); w=bpy.context.object; w.data.materials.append(sea_); bpy.ops.object.shade_smooth()
    w=sc.world or bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; b=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value=(*hexc('#dfeaf8'),1); b.inputs[1].default_value=.8
    def light(k,at_,c,e): L=bpy.data.lights.new(k,k); L.color=tuple(hexc(c)); L.energy=e; q=bpy.data.objects.new(k,L); q.location=at_; bpy.context.collection.objects.link(q); return q,L
    q,L=light('SUN',(0,0,0),'#fff0d2',3.6); L.angle=.03; q.rotation_euler=Vector((.55,.80,-.62)).to_track_quat('-Z','Y').to_euler()
    cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); sc.camera=co; cam.lens=92; cam.clip_end=2000; co.location=(0,-545,16); co.rotation_euler=(Vector((0,0,6))-co.location).to_track_quat('-Z','Y').to_euler(); bpy.context.view_layer.update(); L_={}
    for n_,q in zip(('front','back'),obs):
        L_[n_]={}
        for k,d in AT.items():
            tip=dict(mountain=23,city=13,village=11).get(k,7); p=q.matrix_world @ Vector((d[0]*(BR+tip),-d[2]*(BR+tip),d[1]*(BR+tip))); g=q.matrix_world.to_3x3() @ Vector((d[0],-d[2],d[1])); v=world_to_camera_view(sc,co,p); L_[n_][k]=[round(v.x,4),round(1-v.y,4),round(-g.y,3)]
    json.dump(L_,open(out[:-4]+'.json','w')); sc.render.filepath=out; bpy.ops.render.render(write_still=True); print(round(time.time()-t0),'s')
