"""The twenty accessories and what they need. Positions in picture pixels, from the owner's twenty pictures."""
from animal import *
import kit
def fr(at,tx=0,ty=0):
    """a frame: at = place, tx = lean back (degrees, + = front up), ty = lean to the right of the picture"""
    a,b=math.radians(-tx),math.radians(-ty); Rx=np.array([[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]]); Ry=np.array([[math.cos(b),0,-math.sin(b)],[0,1,0],[math.sin(b),0,math.cos(b)]]); return Rx@Ry,np.array(at,float)
def loc(p,F): return (p-F[1])@F[0]
def turned(name,prof,F,mat,colour,disp=None,n=420,k=360,squash=(1,1),round_=12,warp=None):
    """a turned shape (hats): prof = (radius, height) from the top middle to the end; colour(a,s,r,z,d) ; s = way along the profile"""
    p=np.array(prof,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; t=np.linspace(0,d[-1],n); q=smoothline(np.c_[np.interp(t,d,p[:,0]),np.interp(t,d,p[:,1])],round_); a=np.linspace(0,2*np.pi,k,endpoint=False); T=np.gradient(q,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9; N2=np.c_[-T[:,1],T[:,0]]; A,S=np.meshgrid(a,t); h=disp(A,S,q[:,0][:,None],q[:,1][:,None]) if disp else 0*A
    r=q[:,0][:,None]+N2[:,0][:,None]*h*-1; z=q[:,1][:,None]+N2[:,1][:,None]*h*-1; r=np.maximum(r,1e-4); V=np.stack([r*np.sin(A)*squash[0],-r*np.cos(A)*squash[1],z*np.ones_like(A)],-1)
    if warp: V=warp(V,A,S)
    V=V.reshape(-1,3); I=np.arange(n*k).reshape(n,k); Q=np.stack([I[:-1],np.roll(I[:-1],-1,1),np.roll(I[1:],-1,1),I[1:]],-1).reshape(-1,4); o=mesh(name,V@F[0].T+F[1],Q,mat); vcol(o,'Col',np.clip(colour(A,S,r,z,d).reshape(-1,3),0,1)); return o
def clothmat(name='cloth',rough=.7,bump=.18,scale=40): return mat_plain(name,'',rough=rough,spec=.2,bump=bump,scale=scale,attrn='Col')
def straw(A,S,r,z,w=.085):
    """plaited straw: rows along the profile, slanting stitches in turn"""
    row=np.floor(S/w); u=S/w-row; rr=np.maximum(r,.25); m=np.round(rr*2*np.pi/ (w*1.9)); x=A/(2*np.pi)*m+np.where(row%2>0,.5,0)+np.where(row%2>0,1,-1)*u*.55; f=x-np.floor(x); g=np.clip(np.sin(np.pi*f),0,1)**.55*np.clip(np.sin(np.pi*u),0,1)**.45; return g,np.sin(row*12.9+np.floor(x)*78.2)
def tuckhead(c,F,rcap,hcap,z0=0.):
    """the head gives way inside a stiff hat"""
    q=loc(c.HV,F); r=np.hypot(q[:,0],q[:,1]); k=ss(z0-.25,z0+.15,q[:,2]); s=np.minimum(1,(rcap(q[:,2]) if callable(rcap) else rcap)/np.maximum(r,1e-6)); q[:,:2]*=(1-k+k*s)[:,None]; q[:,2]=np.where(q[:,2]>hcap,hcap+.05*np.tanh((q[:,2]-hcap)),q[:,2]); V=q@F[0].T+F[1]; o=bpy.data.objects['head']; o.data.vertices.foreach_set('co',V.astype(np.float32).ravel()); o.data.update()
def front(c,px,py,head=False,both=False):
    """the point on the body (or head) that shows at this place of the picture"""
    ms=[(c.HV,c.HF)] if head else ([(c.BV,c.BF),(c.HV,c.HF)] if both else [(c.BV,c.BF)]); best=None
    for i,(V,F) in enumerate(ms):
        key='_fb%d%d'%(head,i); b=c.__dict__.get(key) or c.__dict__.setdefault(key,BVHTree.FromPolygons(V.tolist(),F.tolist())); h,n,_,_=b.ray_cast(Vector((X(px),-12,float(Z(py)))),Vector((0,1,0)))
        if h and (best is None or h.y<best[0][1]): best=(np.array(h),np.array(n))
    if best is None: h,n,_,_=b.find_nearest(Vector((X(px),-.3,float(Z(py))))); best=(np.array(h),np.array(n))
    p,n=best; n=n if n @ np.array([p[0],p[1]-.0001,0.])>0 else -n; return p,n
def bloom(name,o,n,r,petals,col,mid,mat,wide=.40,cup=.18,turn=0.,midr=.16,midcol='F2B11E',tipc=None,k=(18,13)):
    """a small open flower"""
    n=np.array(n,float); n/=np.linalg.norm(n); e1=np.cross([.02,0,1],n); e1/=np.linalg.norm(e1); e2=np.cross(n,e1); a,b=k; t=np.linspace(0,1,a); q=np.linspace(-1,1,b); T,Q=np.meshgrid(t,q,indexing='ij'); Vs=[];Fs=[];Cs=[]; I=np.arange(a*b).reshape(a,b); F0=np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,4)
    for i in range(petals):
        th=turn+2*np.pi*i/petals; d=e1*math.cos(th)+e2*math.sin(th); s=np.cross(n,d); W=r*wide*P(np.array([0,.15,.6,.85,.96,1.]),np.array([.25,.38,1,.85,.45,.08]))(T); H=r*(cup*np.sin(T*np.pi*.75)-cup*.6*np.clip(T-.6,0,1)*2+.07*(1-Q**2)*T+.012*(i%2)); Vs.append((np.array(o)+(T*r)[...,None]*d+(Q*W)[...,None]*s+H[...,None]*n).reshape(-1,3)); Fs.append(F0+i*a*b); w=ss(.0,.55,T)[...,None]; tc=lin(tipc or col); Cs.append(((lin(mid)*(1-w)+lin(col)*w)*(1-.10*np.exp(-(Q/.10)**2)*(T<.8))[...,None]).reshape(-1,3))
    ob=mesh(name,np.concatenate(Vs),np.concatenate(Fs),mat); vcol(ob,'Col',np.concatenate(Cs)); md=ob.modifiers.new('t','SOLIDIFY'); md.thickness=.05*r+.008
    pompom(name+'_mid',np.array(o)+n*r*.10,r*midr,midcol,'B86A08',n=60,size=r*midr*.24,mat=mat)
# ---------- Finn ----------
def necklace(c,col='F0907E'):
    m=mat_plain('shells','',rough=.45,spec=.35,bump=.05,scale=20,attrn='Col'); cord=mat_plain('cord','F0DDB4',rough=.6,spec=.2,bump=.3,scale=60)
    pts=[(346,806),(356,820),(380,832),(435,852),(516,862),(596,852),(653,832),(676,820),(686,806)]; L=np.array([front(c,a,b)[0]+np.array([0,-.07,0]) for a,b in pts]); L=np.r_[[L[0]+[.35,1.0,.25]],L,[L[-1]+[-.35,1.0,.25]]]; from scipy.interpolate import CubicSpline; d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]; L=CubicSpline(d,L)(np.linspace(0,d[-1],160)); tubeline('cord',L,np.full(160,.045),cord,res=12)
    for x,y,r in ((380,842,.24),(435,868,.31),(516,888,.45),(596,868,.31),(653,840,.24)):
        p,n=front(c,x,y); n=n*.6+np.array([0,-1,.10])*.6; n/=np.linalg.norm(n); up=np.array([0,0,1.])-n*n[2]; up/=np.linalg.norm(up); s=np.cross(up,n)*1.; a=np.linspace(-1.18,1.18,120); t=np.linspace(0,1,50); A,T=np.meshgrid(a,t); rib=np.abs(np.cos(A*7.2)); R=r*(1.02+.05*rib)*T; o=p-n*0+n*.05+up*r*.62; H=r*(.42*np.sin(np.pi*np.clip(T,0,1)**.8*.96)+.055*rib*ss(.1,.5,T)); V=o+(R*np.sin(A)*1.0)[...,None]*s-(R*np.cos(A)*1.18)[...,None]*up+H[...,None]*n; I=np.arange(50*120).reshape(50,120); F=np.stack([I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]],-1).reshape(-1,4); cl=lin(col)*(.72+.34*rib*ss(.05,.4,T))[...,None]*(1+.16*T)[...,None]; ob=mesh('shell',V.reshape(-1,3),F,m); vcol(ob,'Col',np.clip(cl.reshape(-1,3),0,1)); md=ob.modifiers.new('t','SOLIDIFY'); md.thickness=.05
        D,Q=cubesphere(12); g=np.sign(D)*np.abs(D)**.7; ob=mesh('hinge',o+n*.05+up*r*.05+(g[:,:1]*r*.42*s+g[:,1:2]*r*.14*n+g[:,2:]*r*.17*up),Q,m); vcol(ob,'Col',np.tile(lin(col)*.9,(len(D),1)))
def ring(c,col='E0201C'):
    F=fr((.0,-.02,float(Z(842))),-7); a=np.linspace(0,2*np.pi,360,endpoint=False); b=np.linspace(0,2*np.pi,72,endpoint=False); A,B=np.meshgrid(a,b,indexing='ij'); R,r=1.98,.62; rr=R+r*np.cos(B); V=np.stack([rr*np.sin(A)*1.0,-rr*np.cos(A),r*np.sin(B)*.86],-1).reshape(-1,3); I=np.arange(360*72).reshape(360,72); J=np.roll(I,-1,0); Q=np.stack([I,J,np.roll(J,-1,1),np.roll(I,-1,1)],-1).reshape(-1,4); x=(A/(2*np.pi)*12+.5)%2; k=ss(.985,1.015,x)*ss(2.0,1.97,x)+ss(.015,.0,x)*0; seam=np.exp(-((np.abs(np.cos(B))*0+np.abs(B-np.pi*0-0.0)%np.pi)/.02)**2)*.12; ob=mesh('ring',V@F[0].T+F[1],Q,mat_plain('vinyl','',rough=.28,spec=.5,coat=.3,attrn='Col')); cl=(lin(col)*(1-k[...,None])+lin('F4F1EF')*k[...,None])*(1-seam)[...,None]; vcol(ob,'Col',cl.reshape(-1,3))
# ---------- Lumi ----------
def garland(c,col='F2697F'):
    m=mat_plain('blooms','',rough=.55,spec=.25,sss=.1,attrn='Col'); w='FBF3E4'; g=mat_plain('gleaf','',rough=.5,spec=.3,attrn='Col')
    L=[(312,806,.33,1),(343,826,.38,0),(388,846,.41,1),(445,862,.42,0),(509,870,.47,1),(573,862,.42,0),(630,846,.41,1),(675,826,.38,0),(706,806,.33,1)]
    P3=[]
    for x,y,r,p in L:
        q,n=front(c,x,y,both=False); q=q.copy(); 
        if abs(x-509)>150: q[1]=max(q[1],-.9)
        n=np.array([ (x-509)/230.,-1.,.25]); n/=np.linalg.norm(n); P3.append((q+n*.12,n,r,p))
    for i,(q,n,r,p) in enumerate(P3):
        for a in (-1,1): e=np.cross(n,[0,0,1]); blade('gleaf',q-n*.06,q+n*.02+a*e*r*.95+np.array([0,0,-r*1.35]),r*.42,n+np.array([0,0,.3]),'3F8A2E','6CB53E',bend=.05,mat=g,k=(24,10))
        bloom('bloom',q+n*.04,n,r,5,col if p else w,'FFD9A0' if not p else col,m,wide=.50,cup=.20,turn=i*.7,midr=.17,midcol='F7BE2E')
    for s in (-1,1):
        for k,(x,y) in enumerate(((318,786),(338,772))): X_=x if s<0 else 1018-x; q=np.array([X(X_),-.55+.45*k,Z(y)]); n=np.array([s*.8,-.6,.4]); bloom('bloom',q,n,.33,5,[w,col][k],'FFD9A0',m,wide=.5,cup=.2,midr=.17)
SUN=fr((-.015,.16,.22),25)
def sunhat(c,col='EE6A5C'):
    tuckhead(c,SUN,2.12,3.2,.55)
    prof=[(1e-4,3.62),(.6,3.55),(1.2,3.28),(1.7,2.78),(2.02,2.12),(2.17,1.5),(2.25,.98),(2.33,.86),(2.62,.62),(3.0,.30),(3.35,-.06),(3.55,-.32),(3.60,-.42),(3.57,-.47),(3.50,-.42),(3.30,-.14),(2.95,.22),(2.55,.55),(2.25,.78),(2.15,1.3)]
    def di(A,S,r,z): g,_=straw(A,S,r,z); return .030*g
    def cl(A,S,r,z,d):
        g,v=straw(A,S,r,z); b=ss(.93,.97,z)*ss(1.62,1.58,z)*(S<d[7]); c0=lin('E2B062')*(.45+.62*g+.10*v)[...,None]; bandc=lin(col)*(1-.12*np.exp(-((z-1.28)/.05)**2))[...,None]*np.ones_like(c0); return c0*(1-b[...,None])+bandc*b[...,None]
    def di2(A,S,r,z): b=ss(.93,.97,z)*ss(1.62,1.58,z)*(S<6.5); return di(A,S,r,z)*(1-b)+.045*b
    turned('sunhat',prof,SUN,mat_plain('straw','',rough=.7,spec=.2,attrn='Col'),cl,di2,n=620,k=760,round_=8,warp=lambda V,A,S:V+np.stack([0*A,0*A,.05*np.sin(3*A+.5)*ss(2.6,3.5,np.hypot(V[...,0],V[...,1]))],-1))
# ---------- Sunny ----------
def binoculars(c,col='1F7F92'):
    m=mat_plain('bino','',rough=.42,spec=.4,bump=.10,scale=50,attrn='Col'); st=mat_plain('strap','F1E2BE',rough=.7,spec=.15,bump=.2,scale=40); q,n=front(c,518,930); y0=q[1]-.42; ax=np.array([0,-.86,-.50]); ax/=np.linalg.norm(ax); up=np.array([0,-.50,.86]); up/=np.linalg.norm(up)
    for s in (-1,1):
        o=np.array([X(518+s*53),y0,Z(935)]); pr=np.array([(1e-4,-.72),(.20,-.72),(.235,-.68),(.24,-.50),(.27,-.46),(.29,-.30),(.33,-.10),(.345,.20),(.35,.26),(.40,.28),(.41,.34),(.41,.44),(.385,.50),(.335,.50),(.32,.42),(.30,.36),(1e-4,.40)]); a=np.linspace(0,2*np.pi,72,endpoint=False); t=np.arange(len(pr)); pr=np.stack([np.interp(np.linspace(0,len(pr)-1,120),t,pr[:,i]) for i in (0,1)],1); V=o+np.outer(pr[:,1],ax)[:,None]+pr[:,0][:,None,None]*(np.cos(a)[None,:,None]*np.array([1,0,0])+np.sin(a)[None,:,None]*up); I=np.arange(120*72).reshape(120,72); F=np.stack([I[:-1],np.roll(I[:-1],-1,1),np.roll(I[1:],-1,1),I[1:]],-1).reshape(-1,4); ob=mesh('barrel',V.reshape(-1,3),F,m); j=np.linspace(0,16,120); cr=((j>8.6)&(j<13.4)); le=j>=13.6; ey=j<2.4; g=np.where(cr[:,None],lin('F3E6C6'),np.where(le[:,None],lin('16242C'),np.where(ey[:,None],lin(col)*.45,lin(col)))); vcol(ob,'Col',np.repeat(g,72,0)); 
        rr=np.linspace(1e-4,.31,20); V=o+ax*(.42+.05*np.sqrt(np.clip(1-(rr/.33)**2,0,1)))[:,None,None]+rr[:,None,None]*(np.cos(a)[None,:,None]*np.array([1,0,0])+np.sin(a)[None,:,None]*up); I=np.arange(20*72).reshape(20,72); mesh('lens',V.reshape(-1,3),np.stack([I[:-1],np.roll(I[:-1],-1,1),np.roll(I[1:],-1,1),I[1:]],-1).reshape(-1,4),mat_plain('blens','1B3440',rough=.08,spec=.6,coat=.6))
    D,F=cubesphere(24); g=np.sign(D)*np.abs(D)**.5; ob=mesh('bridge',np.array([X(518),y0,Z(935)])+g[:,:1]*np.array([.24,0,0])+g[:,1:2]*.17*up+g[:,2:]*.34*ax,F,m); vcol(ob,'Col',np.tile(lin(col)*.92,(len(D),1))); D2=D*np.array([.09,.09,.20]); ob=mesh('wheel',np.array([X(518),y0,Z(935)])+up*.20+D2[:,:1]*[1,0,0]+D2[:,1:2]*up+D2[:,2:]*ax,F,m); vcol(ob,'Col',np.tile(lin(col)*.7,(len(D),1)))
    for s in (-1,1):
        pts=[(518+s*100,812),(518+s*106,836),(518+s*100,862),(518+s*86,890)]; L=[front(c,a,b)[0]+np.array([0,-.06,0]) for a,b in pts]; L=np.array([L[0]+np.array([0,.6,.12])]+L+[np.array([X(518+s*62),y0-.0,Z(913)])]); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]; from scipy.interpolate import CubicSpline; L=CubicSpline(d,L)(np.linspace(0,d[-1],80)); tubeline('strap',L,np.full(80,.065),st,flat=.5,res=14)
def raincoat(c,col='D3241F'):
    m=mat_plain('rain','',rough=.46,spec=.35,coat=.08,bump=.05,scale=6,attrn='Col'); Nn=normals(c.BV,c.BF); 
    if ((c.BV-c.BV.mean(0))*Nn).sum()<0: Nn=-Nn
    V=smooth(c.BV+Nn*.11,c.BF,60); fold=.012*np.sin(V[:,0]*9+np.sin(V[:,2]*4)*1.5)*ss(Z(900),Z(1000),V[:,2]); V=V+Nn*fold[:,None]; x=V[:,0]-X(517); pl=np.exp(-((x+.30)/.018)**2)*(V[:,1]<-.5); V=V-Nn*(pl*.03)[:,None]; ob=mesh('coat',V,c.BF,m); vcol(ob,'Col',lin(col)*(1-.45*pl)[:,None]*bodyshade(c,c.BV)**.5)
    for y in (918,996): q,n=front(c,517,y); n=n*np.array([1,1,.5]); n/=np.linalg.norm(n); e1=np.cross([0,0,1],n); e1/=np.linalg.norm(e1); e2=np.cross(n,e1); a=np.linspace(0,2*np.pi,64,endpoint=False); pr=np.array([(1e-4,.05),(.15,.05),(.185,.06),(.20,.095),(.235,.10),(.262,.07),(.27,.02),(.265,-.05)]); W=q+n*.13+pr[:,1][:,None,None]*n+pr[:,0][:,None,None]*(np.cos(a)[None,:,None]*e1+np.sin(a)[None,:,None]*e2); I=np.arange(8*64).reshape(8,64); mesh('button',W.reshape(-1,3),np.stack([I[:-1],np.roll(I[:-1],-1,1),np.roll(I[1:],-1,1),I[1:]],-1).reshape(-1,4),mat_plain('button','F2E3BC',rough=.45,spec=.35))
    top=lambda a:P(np.array([0,.12,.5,1.,1.7,3.2]),np.array([872,862,832,822,820,820.]))(abs(a)); bot=lambda a:P(np.array([0,.10,.35,.62,.95,1.4,2.2,3.2]),np.array([878,888,908,922,906,892,900,905.]))(abs(a)); drape(c,'collar',top,bot,.16,m,lambda V,A,v:lin(col)*(1-.18*np.exp(-((v-.90)/.02)**2))[:,None]*np.ones((len(V),1)),flare=.24,thick=.07,center=(.03,0),soft=6,folds=lambda a,v:.09*np.exp(-(v/.22)**2))
# ---------- Koda ----------
def hair_tw(c,A,B,n=40): return np.linspace(A,B,n)
def crown(c,bloomcol='FFF6DC',col='44702C'):
    m=mat_plain('gum','',rough=.5,spec=.3,bump=.12,scale=30,attrn='Col'); tw=mat_plain('twig','8A6B34',rough=.7,spec=.2)
    def at(x,y,o=.10): p,n=front(c,x,y,head=True); return p+n*o if 230<x<790 and y>300 else np.array([X(x),-.75-.35*np.cos((x-511)/300),Z(y)])
    arc=[(300,406),(345,368),(400,344),(455,330),(512,326),(570,332),(625,346),(680,372),(722,412)]; L=np.array([at(*q,.08) for q in arc]); L=fine(L,120) if L.shape[1]==2 else L; from scipy.interpolate import CubicSpline; d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]; L=CubicSpline(d,L)(np.linspace(0,d[-1],140)); tubeline('twig',L,np.full(140,.045),tw,res=10)
    for a,b,w,nn in (((425,312),(218,218),.24,(-.1,-1,.5)),((420,308),(371,186),.20,(.4,-1,.2)),((560,302),(474,122),.25,(.4,-1,.2)),((618,306),(612,179),.17,(-.3,-1,.2)),((640,322),(800,233),.23,(.1,-1,.5)),((372,330),(198,442),.23,(-.3,-1,.3)),((440,318),(290,408),.21,(-.2,-1,.4)),((602,318),(742,425),.23,(.2,-1,.4)),((680,344),(819,454),.23,(.3,-1,.3)),((520,312),(626,330),.17,(.0,-1,.6)),((470,310),(300,335),.17,(-.1,-1,.7)),((590,314),(652,250),.14,(.2,-1,.3))):
        p=at(*a,.08); q=np.array([X(b[0]),min(p[1]-.10,-.2) if b[1]<330 else at(*b,.14)[1]-.05,Z(b[1])]); blade('gum',p,q,w,nn,col,'78A247',bend=.06,fold=.18,mat=m)
    fl=mat_plain('stamens','',rough=.7,spec=.15,attrn='Col')
    for x,y,r in ((454,288,.27),(512,292,.21),(549,298,.20)): p=at(x,310,.16); o=np.array([X(x),p[1]-.10,Z(y)]); R=np.random.default_rng(int(x)); N_=fib(150); Vs=[];
    for x,y,r in ((454,296,.32),(512,302,.25),(549,307,.23)):
        p=at(x,322,.16); o=np.array([X(x),p[1]-.16,Z(y)]); D,F=cubesphere(16); fake=type('q',(),{})(); f2=mat_fur(); fur('blossom',D*r*.45+o,F,c.n(2600),lambda p,n:np.tile([0,0,1.],(len(p),1)),lambda p,r=r:np.full(len(p),r*.72),lambda p,q:np.tile(lin(bloomcol),(len(p),1)),f2,None,tilt=.18,rad=.010,clump=.0,seed=int(x)); pompom('pollen',o,r*1.02,'F2D26A','D9A83A',n=70,size=.022,mat=fl) if False else None; mesh('cup',D*r*.42+o,F,mat_plain('cup','E9DDB0',rough=.6))
BEA=fr((-.02,.05,.38),28)
def beanie(c,col='58A2DA'):
    prof=[(1e-4,3.12),(.5,3.08),(1.05,2.92),(1.6,2.58),(2.05,2.12),(2.36,1.58),(2.56,1.02),(2.63,.78),(2.76,.80),(2.92,.76),(3.05,.60),(3.12,.20),(3.12,-.20),(3.05,-.50),(2.92,-.66),(2.76,-.70),(2.64,-.58),(2.58,-.30),(2.56,.2)]
    def rib(A,S): m=76; u=A/(2*np.pi)*m; f=np.abs(np.sin(np.pi*u)); st=S/.09; v=np.abs(np.sin(np.pi*(st+.5*np.abs(np.cos(np.pi*u))))); return f**.6*(.70+.30*v**.5)
    turned('beanie',prof,BEA,mat_plain('knit','',rough=.85,spec=.1,attrn='Col'),lambda A,S,r,z,d:lin(col)*(.66+.40*rib(A,S))[...,None],lambda A,S,r,z:.075*rib(A,S)*ss(.15,.7,r),n=560,k=1024,round_=6)
    o=np.array([X(509),.30,Z(128)]); D,F=cubesphere(40); mesh('pomin',D*.62+o,F,mat_plain('pomin','D9CDB8',rough=.9)); fur('pom',D*.60+o,F,c.n(60000),lambda p,n:np.tile([0,0,-1.],(len(p),1)),lambda p:np.full(len(p),.66),lambda p,q:np.tile(lin('F6EEDF'),(len(p),1)),c.mf,None,tilt=.22,rad=.011,clump=.75,clumps=c.n(2200),seed=77)
# ---------- Paddy ----------
BOA=fr((.035,.05,float(Z(398))),5)
def boater(c,col='1F4FA8'):
    tuckhead(c,BOA,1.72,1.45,-.30); prof=[(1e-4,1.74),(.8,1.75),(1.6,1.74),(1.95,1.70),(2.03,1.60),(2.05,1.2),(2.09,.6),(2.13,.12),(2.20,.04),(2.6,.03),(3.05,.02),(3.14,.0),(3.16,-.05),(3.12,-.10),(2.6,-.09),(2.15,-.08),(2.02,.0),(2.0,.4)]
    def b(S,r,z): return ss(.13,.16,z)*ss(.86,.83,z)*(S>2.2)*(S<3.9)
    def di(A,S,r,z): g,_=straw(A,S,r,z,.07); k=b(S,r,z); return .024*g*(1-k)+.045*k
    def cl(A,S,r,z,d): g,v=straw(A,S,r,z,.07); k=b(S,r,z)[...,None]*np.ones_like(g)[...,None]; rb=1-.10*np.abs(np.sin(A*260)); return lin('DDAA58')*(.45+.62*g+.08*v)[...,None]*(1-k)+lin(col)*rb[...,None]*k
    turned('boater',prof,BOA,mat_plain('straw','',rough=.65,spec=.2,attrn='Col'),cl,di,n=620,k=900,round_=4)
def lily(c,col='F29BB2'):
    p,n=front(c,622,300,head=True); n=np.array([.20,-.72,.66]); n/=np.linalg.norm(n); o=np.array([X(626),p[1]-.02,Z(322)])+n*.16; e1=np.cross([0,1,0],n); e1/=np.linalg.norm(e1); e1*=np.sign(e1[0]); e2=np.cross(n,e1); g=mat_plain('pad','',rough=.45,spec=.35,bump=.10,scale=16,attrn='Col')
    for ctr,R,ang,rot in ((o+e1*-.42+e2*-.02,.60,.35,2.4),(o+e1*.32-e2*.30,.78,.35,4.6)):
        a=np.linspace(ang/2,2*np.pi-ang/2,140)+rot; t=np.linspace(0,1,40); A,T=np.meshgrid(a,t); V=ctr+(T*R*np.cos(A))[...,None]*e1+(T*R*np.sin(A))[...,None]*e2+(.10*T**3*(1+.4*np.sin(A*5))-.05*np.exp(-((np.abs(np.sin(A*6.5)))/.08)**2)*T)[...,None]*n; I=np.arange(40*140).reshape(40,140); F=np.stack([I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]],-1).reshape(-1,4); v=np.exp(-((np.abs(np.sin(A*6.5)))/.10)**2); cl=(lin('4F9A2E')*(1-.30*v)[...,None])*(.80+.35*T)[...,None]; ob=mesh('pad',V.reshape(-1,3),F,g); vcol(ob,'Col',cl.reshape(-1,3)); md=ob.modifiers.new('t','SOLIDIFY'); md.thickness=.05
    m=mat_plain('lotus','',rough=.5,spec=.25,sss=.15,attrn='Col'); ce=o+n*.16+e2*.22+e1*.10; R=np.random.default_rng(2)
    for k,(num,el,Ln,w) in enumerate(((9,.30,.92,.21),(9,.72,.86,.20),(7,1.08,.74,.17))):
        for i in range(num):
            th=2*np.pi*(i+.5*(k%2))/num+.2; d=e1*math.cos(th)+e2*math.sin(th); dd=d*math.cos(el)+n*math.sin(el); petal('lotus',ce+d*.05,ce+dd*Ln,w,.22,n*math.cos(el)-d*math.sin(el),'FBE3E4',col,mat=m,bend=-.10,full=.52,point=.85,k=(30,20))
    pompom('lotusmid',ce+n*.30,.20,'F7C93A','D8961A',n=110,size=.045,mat=m)
# ---------- Kiki ----------
def stripes(A,period,phase=0.,soft=.06): x=((A+phase)/period)%1; return ss(.5-soft/2,.5+soft/2,x)*ss(1.,1-soft,x)+0*x
def flyscarf(c,col='4AA3DC'):
    m=clothmat('fscarf',rough=.8,bump=.3,scale=60); w='F6EBD6'
    top=lambda a:P(np.array([0,.6,1.2,1.8,3.2]),np.array([790,770,742,730,728.]))(abs(a)); bot=lambda a:P(np.array([0,.6,1.2,1.8,3.2]),np.array([914,898,852,822,815.]))(abs(a))
    def cl(V,A,v): k=stripes(A+.18*v,.60,.13)[:,None]; g=1-.22*np.exp(-((v-.38-.05*np.sin(A*2))/.05)**2)-.20*np.exp(-((v-.70+.05*np.sin(A*3))/.05)**2); return (lin(w)*(1-k)+lin(col)*k)*g[:,None]
    drape(c,'scarf',top,bot,.12,m,cl,folds=lambda a,v:.12*np.sin(np.pi*v)**.6+.05*np.cos(v*15+np.sin(a*2)*.9),center=(-.02,0),also_head=True,flare=.03,thick=.06,n=420,m=70)
    n,q=120,50; t=np.linspace(0,1,n); v=np.linspace(-1,1,q); T,Q=np.meshgrid(t,v,indexing='ij'); X0=X(735)+T*2.25; mid=Z(790)+.0*T+.32*np.sin(T*3.6-.3)*T-.10; h=.20+.42*T**1.1; Y=-.15+.35*np.sin(T*4.2+Q*.8)*T+.10*np.sin(Q*4+T*6)*T; Zz=mid+Q*h+.10*np.sin(T*7+Q*2)*T; X0=X0+.16*np.cos(Q*np.pi*.5)*-T**6*1.2; V=np.stack([X0,Y,Zz],-1).reshape(-1,3); I=np.arange(n*q).reshape(n,q); F=np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,4); ob=mesh('tail',V,F,m); k=stripes(Q+.25*T,.92,.3)[...,None]; vcol(ob,'Col',((lin(w)*(1-k)+lin(col)*k)*(1-.15*np.sin(Q*5+T*8)**2)[...,None]).reshape(-1,3)); md=ob.modifiers.new('t','SOLIDIFY'); md.thickness=.05
def bell(c,ribboncol='BE1E18',col='E0A21E'):
    P_,N_,W,o=c.ribbon(c); vcol(o,'Col',np.tile(lin(ribboncol),(len(o.data.vertices),1))); g=mat_plain('gold','',rough=.22,spec=.6,attrn='Col'); g.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=.75; y=P_[0][1]-.46; ce=np.array([X(509),y,Z(880)]); D,F=cubesphere(60); r=.46*(1+.05*np.exp(-((D[:,2]-.02)/.05)**2)-.03*np.exp(-((np.abs(D[:,2]-.02)-.10)/.03)**2)); V=D*r[:,None]; sl=np.maximum(np.exp(-((D[:,0])/.05)**2)*(D[:,2]<-.25)*(D[:,1]<.2),ss(.17,.13,np.hypot(D[:,0],D[:,2]+.36))*(D[:,1]<0)); V=V-D*(sl*.10)[:,None]; ob=mesh('bell',V+ce,F,g); vcol(ob,'Col',lin(col)*(1-.92*sl)[:,None]); a=np.linspace(-.2,np.pi+.2,40); tubeline('loop',np.stack([ce[0]+.13*np.cos(a),np.full(40,ce[1]),ce[2]+.46+.14*np.sin(a)],1),np.full(40,.045),mat_plain('loop',col,rough=.25,spec=.6),res=14)
# ---------- Roo ----------
BUS=fr((-.02,.05,float(Z(596))),8)
def bushhat(c,col='1F6B3C'):
    tuckhead(c,BUS,lambda z:np.interp(z,[0,.6,1.2,1.8,2.4],[2.0,1.92,1.62,1.3,1.0]),2.2,-.05)
    prof=[(1e-4,3.02),(.4,3.05),(.85,3.12),(1.15,3.05),(1.35,2.80),(1.58,2.2),(1.85,1.5),(2.12,.85),(2.27,.40),(2.33,.18),(2.42,.10),(2.9,.02),(3.5,-.05),(3.95,-.07),(4.05,-.09),(4.08,-.14),(4.03,-.19),(3.5,-.16),(2.8,-.08),(2.35,.0),(2.2,.12),(2.15,.6)]
    def b(S,z,d): return ss(.24,.27,z)*ss(.86,.83,z)*(S<d[9]+.02)*(S>1.)
    def cl(A,S,r,z,d): k=b(S,z,d)[...,None]*np.ones_like(A)[...,None]; return lin(col)*np.ones(A.shape+(3,))*(1-k)+lin('E8DCBC')*(1-.10*np.abs(np.sin(A*300)))[...,None]*k
    def di(A,S,r,z): return .045*(ss(.24,.27,z)*ss(.86,.83,z)*(r>1.8)*(r<2.36)*(S<5.4))
    def wp(V,A,S):
        r=np.hypot(V[...,0],V[...,1]); up=ss(1.6,3.0,V[...,2]); V=V.copy(); pin=np.exp(-((np.abs(np.sin(A))-.75)/.35)**2)*(np.cos(A)>-.2); V[...,0]*=1-.20*up*pin*.8; V[...,2]-=.28*up*np.exp(-(V[...,0]/.35)**2)*ss(1.3,.3,r); V[...,2]+=(.16*np.cos(2*A+np.pi)+.05*np.sin(3*A+1))*ss(2.6,4.0,r)*-1.0; return V
    turned('bushhat',prof,BUS,felt('bushfelt',40,.10),cl,di,n=460,k=420,squash=(1,.96),warp=wp)
def rbandana(c,col='D21F22'):
    m=clothmat('rcloth',rough=.7,bump=.15,scale=60); B=lambda a:P(np.array([0,.25,.7,1.15,1.7,3.2]),np.array([1022,990,925,898,890,890.]))(np.abs(a)); top=lambda a:856+4*np.cos(a)
    def cl(V,A,v): s=.25; u=A*1.45/s; w=V[:,2]/s; r=np.round(w); u=u+(r%2)*.5; d=np.hypot(u-np.round(u),w-r); k=ss(.25,.19,d)[:,None]; g=1-.25*np.exp(-((v-.30)/.03)**2)*(np.abs(A)>.35)-.16*np.exp(-((v-.16)/.03)**2); return (lin(col)*(1-k)+lin('FBEFEA')*k)*g[:,None]
    drape(c,'rbandana',top,B,.09,m,cl,folds=lambda a,v:.08*np.exp(-((v-.16)/.10)**2)+.05*np.sin(v*10+a*2.4)*v*np.exp(-(a/1.3)**2),center=(-.02,0),flare=.16,n=420,m=90)
# ---------- Wally ----------
def bottlebrush(c,col='F0568C'):
    g=mat_plain('bleaf','',rough=.5,spec=.3,attrn='Col'); tw=mat_plain('btwig','7A5A2A',rough=.7); f=mat_fur()
    W=lambda x,y:(512+(x-516)*.90,(y-294)*.92+346)   # his head since December 27: smaller, a little lower
    def at(x,y,o=.10): p,n=front(c,*W(x,y),head=True); return p+n*o
    arc=[(372,345),(420,325),(470,314),(520,312),(570,316),(620,328),(660,345)]; L=np.array([at(*q,.07) for q in arc]); from scipy.interpolate import CubicSpline; d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]; L=CubicSpline(d,L)(np.linspace(0,d[-1],90)); tubeline('btwig',L,np.full(90,.05),tw,res=10)
    for i,(a,b) in enumerate((((432,322),(399,211)),((492,316),(480,186)),((546,316),(572,189)),((604,328),(659,237)))):
        p=at(*a,.12); b=W(*b); q=np.array([X(b[0]),p[1]-.10,Z(b[1])]); D,F=cubesphere(30); ax=q-p; Ln=np.linalg.norm(ax); ax/=Ln; e1=np.cross(ax,[0,-1,0]); e1/=np.linalg.norm(e1); e2=np.cross(ax,e1); V=p+ax*Ln*.5+D[:,:1]*e1*.07+D[:,1:2]*e2*.07+D[:,2:]*ax*Ln*.46; vcol(mesh('core',V,F,mat_plain('core','',rough=.8,attrn='Col')),'Col',np.tile(lin('B8406A'),(len(V),1)))
        fur('brush',V,F,c.n(15000),lambda p,n,ax=ax:np.tile(ax,(len(p),1)),lambda p:np.full(len(p),.27),lambda p,n:np.tile(lin(col),(len(p),1)),f,None,tilt=.42,rad=.0085,clump=.0,seed=40+i); fur('brushtip',V,F,c.n(1300),lambda p,n,ax=ax:np.tile(ax,(len(p),1)),lambda p:np.full(len(p),.32),lambda p,n:np.tile(lin('FFE27A'),(len(p),1)),f,None,tilt=.42,rad=.010,clump=.0,seed=50+i); petal('bud',q-ax*.02,q+ax*.16,.06,.8,(0,-1,0),'EBD36A','F6E89A',k=(16,12))
    for a,b,w in (((430,326),(352,305),.09),((440,326),(358,342),.10),((470,320),(395,352),.10),((520,316),(436,340),.08),((540,316),(560,248),.09),((478,316),(440,200),.08),((520,314),(516,250),.08),((560,320),(612,352),.10),((590,322),(676,335),.10),((600,330),(668,306),.09),((548,318),(496,345),.08)):
        p=at(*a,.10); b=W(*b); e=np.array([X(b[0]),p[1]-.16,Z(b[1])]); blade('bleaf',p,e,w,(0,-1,.35),'3F7A2C','6FA33E',bend=.05,mat=g,k=(26,10))
def daisy(c,col='FBF7EE'):
    m=mat_plain('daisy','',rough=.55,spec=.25,attrn='Col'); v=mat_plain('vine','5C8A34',rough=.6); D=[(378,822,.18),(402,848,.24),(450,869,.28),(512,880,.33),(574,869,.28),(622,848,.24),(646,822,.18)]; pts=[]
    for x,y,r in D: p,n=front(c,x,y,both=False); n=n*.5+np.array([(x-512)/420.,-1,.25])*.7; n/=np.linalg.norm(n); pts.append((p+n*.10,n,r))
    L=np.array([p for p,_,_ in pts]); L=np.r_[[L[0]+[0,.8,.15]],L,[L[-1]+[0,.8,.15]]]; from scipy.interpolate import CubicSpline; d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]; t=np.linspace(0,d[-1],200); Q=CubicSpline(d,L)(t); Q[:,2]+=.03*np.sin(t*14); Q[:,1]+=.0; tubeline('vine',Q,np.full(200,.035),v,res=10)
    for i,(p,n,r) in enumerate(pts): bloom('daisy',p+n*.05,n,r,9,col,'F3EDDC',m,wide=.24,cup=.06,turn=i*.5,midr=.27,midcol='F4B81E',k=(20,9))
    for i in range(14,190,13): p=Q[i]; blade('dleaf',p,p+np.array([.10*(-1)**i,-.04,-.12+.2*(i%2)]),.05,(0,-1,.2),'4C8A2C','7AB24A',mat=mat_plain('dleaf','',rough=.5,attrn='Col'),k=(14,8))
# ---------- Maggie ----------
PAP=fr((.12,.0,float(Z(430))),4,7)
def paperhat(c,col='86A8BA'):
    tuckhead(c,PAP,2.2,2.2,z0=.1); m=mat_plain('paper','',rough=.75,spec=.15,bump=.10,scale=7,attrn='Col'); H=3.95; k=400; n=200; a=np.linspace(0,2*np.pi,k,endpoint=False)
    def sheet(z0,z1,off,name,shade):
        t=np.linspace(0,1,n); z=z0+(z1-z0)*t; R=[]
        for h in z: f=max(0.,1-h/H); w=2.42*f**.92; dp=1.95*f**.80; x=np.sin(a); lens=np.sign(np.cos(a))*np.abs(np.cos(a))**1.25; R.append(np.stack([x*(w+off),-(dp+off)*lens*(1-.10*np.exp(-(x/.05)**2)*0),np.full(k,h)-.32*(1-np.abs(x))**1.1*0+.34*np.exp(-(x/.55)**2)*(1-t[0])*max(0,1-h/1.2)*(np.cos(a)>0)],1))
        V=np.array(R); A=np.tile(a,(n,1)); X_=V[...,0]; Zz=V[...,2]; g=shade(X_,Zz,np.cos(A)); ob=mesh(name,V.reshape(-1,3)@PAP[0].T+PAP[1],(lambda I:np.stack([I[:-1],np.roll(I[:-1],-1,1),np.roll(I[1:],-1,1),I[1:]],-1).reshape(-1,4))(np.arange(n*k).reshape(n,k)),m); vcol(ob,'Col',lin(col)*g.reshape(-1,1)); md=ob.modifiers.new('t','SOLIDIFY'); md.thickness=.035; return ob
    cr=lambda d,w=.018:np.exp(-(d/w)**2)
    sheet(.15,H-.02,0.,'cone',lambda x,z,f:1-.28*cr(x)*(z>1.)-.22*cr(np.abs(x)-.78+.30*(z-1.2),.02)*(z<2.3)*(z>1.1)+.05*(x<0))
    sheet(-.12,1.18,.085,'fold',lambda x,z,f:1-.20*cr(x)-.35*ss(1.10,1.19,z)*0+.06*cr(z-1.14,.03))
def scarf(c,col='F0AE2C'):
    m=mat_plain('wool','',rough=.88,spec=.1,attrn='Col'); w='F7ECD6'
    kn=lambda u,v:np.abs(np.sin(np.pi*u))**.6*(.65+.35*np.abs(np.sin(np.pi*(v+.5*np.abs(np.cos(np.pi*u)))))**.5)
    top=lambda a:P(np.array([0,.6,1.2,1.8,3.2]),np.array([770,752,728,722,722.]))(abs(a)); bot=lambda a:P(np.array([0,.6,1.2,1.8,3.2]),np.array([878,872,850,835,830.]))(abs(a))
    def cl(V,A,v): k=stripes(A,.36,.09,.05)[:,None]; g=(.80+.22*kn(A*2.6/.075,v*13))*(1-.30*np.exp(-((v-.45-.05*np.sin(A*2))/.05)**2)); return (lin(w)*(1-k)+lin(col)*k)*g[:,None]
    drape(c,'scarf',top,bot,.14,m,cl,folds=lambda a,v:.13*np.sin(np.pi*v)**.6-.11*np.exp(-((v-.45-.05*np.sin(a*2))/.07)**2)+.02*kn(a*2.6/.075,v*13),center=(-.01,0),also_head=True,flare=.0,thick=.06,n=1100,m=120,soft=26)
    y=min(front(c,512,820,both=True)[0][1],front(c,512,860)[0][1])-.42
    for (x0,y0,x1,y1,wd,dy,ph) in ((478,850,420,1003,.50,.0,.25),(540,800,543,1016,.60,-.16,.0)):
        n,q=180,90; t=np.linspace(0,1,n); u=np.linspace(-1,1,q); T,U=np.meshgrid(t,u,indexing='ij'); d=np.array([X(x1)-X(x0),Z(y1)-Z(y0)]); L_=np.hypot(*d); d/=L_; s=np.array([-d[1],d[0]]); s*=np.sign(s[0]); ww=wd*(.86+.16*T); kk=kn(U*wd/.075,T*L_/.085); Y=y+dy-.10*np.cos(U*4.2)*(1-.3*T)-.03*kk-.10*np.sqrt(np.clip(1-U**2,0,1)); V=np.stack([X(x0)+d[0]*T*L_+s[0]*U*ww,Y,Z(y0)+d[1]*T*L_+s[1]*U*ww],-1); I=np.arange(n*q).reshape(n,q); F=np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,4); ob=mesh('end',V.reshape(-1,3),F,m); k=stripes(T*L_,.72,ph,.05)[...,None]; vcol(ob,'Col',((lin(w)*(1-k)+lin(col)*k)*(.80+.22*kk)[...,None]*(1-.18*np.exp(-((np.abs(U)-.38)/.05)**2))[...,None]).reshape(-1,3)); md=ob.modifiers.new('t','SOLIDIFY'); md.thickness=.09; md.offset=-1
def inside_hat(F,r,z0): return lambda p:(lambda q:~((q[:,2]>z0)&(np.hypot(q[:,0],q[:,1])<r)))(loc(p,F))
def covered(rows,pad=.0): return None
