"""The shared part of every portrait: head, eyes, lids, mouth, brows, body, fur. Each character's own file (koda.py ...) holds what was measured on its face picture."""
from kit import *
import kit
HERE=os.path.dirname(os.path.abspath(__file__))
pt=lambda L,ox=0,oy=0: np.array([((x+ox-512)/100,(512-y-oy)/100) for x,y in L],float)     # picture pixels to units
def eyepair(axis,lid,white,iris,pupil,sparks,right=None):
    """outlines of the eye on the left of the picture, in pixels; the other one is its mirror round the column `axis` (or traced itself: right=dict)"""
    m=lambda L:[(2*axis-x,y) for x,y in L]; o=lambda q:(X(q[0]),Z(q[1]),q[2]/100,q[3]/100)
    L=dict(lid=pt(lid),white=pt(white),iris=o(iris),pupil=o(pupil),spark=o(sparks[0]))
    if right: R=dict(lid=pt(right['lid']),white=pt(right['white']),iris=o(right['iris']),pupil=o(right['pupil']),spark=o(sparks[1]))
    else: R=dict(lid=pt(m(lid)),white=pt(m(white)),iris=o((2*axis-iris[0],*iris[1:])),pupil=o((2*axis-pupil[0],*pupil[1:])),spark=o(sparks[1]))
    E.update(L=L,R=R)
class A: pass
def defaults(c):
    d=dict(FUR=.05,cx=0.,nf=2.0,nb=2.1,LINES=[],OPEN=None,ENDS=[],BLUSH=[],SMOOTH=140,HEADN=220,shape=lambda x,y,z:0*x,skin=(1.25,1.65,1.75),n_head=520000,n_body=500000,head_keep=None,body_len=lambda p:np.full(len(p),.2),
      BODYPTS=None,arm=None,armR=None,crease=(.32,.12,.14,.34),chin=.34,chinrow=(765,812),neck=(.46,.08),fitrows=(796,1024),fitinset=.06,BROW=None,browR=.10,browcol=None,smooth_fur=True,down=None,belly_edge=None,wearkeep=None,wearlen=None,browshape=[.12,.42,.85,1.0,.75,.02],mouthrows=None,dots=[],bodyn=200,extra=None,noarms=False,line='5A2614',lineR=.0105,bodyskin=.93,bodyshape=None,shoulder=.45,spots=None)
    for k,v in d.items():
        if not hasattr(c,k): setattr(c,k,v)
def headF(c):
    py=sorted({a for t in (c.HW,c.FD,c.BD) for a,_ in t}); g=lambda t:np.maximum(tab(t,py)-c.FUR,0)
    return Tube(py,g(c.HW),g(c.FD),g(c.BD),cx=c.cx,nf=c.nf,nb=c.nb)
def lines(c): return [fine(pt(l)) for l in c.LINES]
def linedist(c,q):
    d=np.full(len(q),9.)
    for l in lines(c): d=np.minimum(d,cKDTree(l).query(q)[0])
    return d
def head(c):
    D,Fc=cubesphere(c.HEADN); V=march(D,np.array([c.cx,0,float(Z(c.MIDROW))]),headF(c)); V=smooth(V,Fc,c.SMOOTH); x,y,z=V.T; fr=ss(-.3,-1.2,y); m=c.shape(x,y,z)
    if c.LINES: m=m-.05*np.exp(-(linedist(c,np.stack([x,z],1))/.03)**2)
    if c.ENDS: dp,_,sw=dimples(x,z,c.ENDS); m=m-.13*dp+.05*sw
    V[:,1]-=m*fr
    V=refit(c,V,Fc)
    if c.OPEN: c._surf0=surface(V,Fc); sd=sdist(V[:,[0,2]],pt(c.OPEN['out'])); V[:,1]+=ss(-.004,-.05,sd)*(V[:,1]<-.8)*1.3
    return V,Fc
def refit(c,V,F):
    """smoothing makes a head a little slimmer: bring its outline back to the measured one"""
    from scipy.ndimage import gaussian_filter1d
    V=V.copy(); z0=float(Z(c.HW[-1][0]))+c.FUR; z1=float(Z(c.HW[0][0]))-c.FUR; z=V[:,2]; V[:,2]=z+(z0-z.min())*ss(z.min()+1.1,z.min(),z)+(z1-z.max())*ss(z.max()-1.1,z.max(),z); z=V[:,2]
    n=70; hz=np.linspace(z0+.10,z1-.10,n); d=(hz[1]-hz[0])*.8; k=np.ones((n,2)); py=512-hz*100; T=np.interp(py,[q[0] for q in c.HW],[q[1] for q in c.HW])-c.FUR
    for i,h in enumerate(hz): b=np.abs(z-h)<d; x=V[b,0]-c.cx; k[i]=np.clip([T[i]/max(-x.min(),.05),T[i]/max(x.max(),.05)],.9,1.15)
    k=gaussian_filter1d(k,2.2,axis=0,mode='nearest'); f=np.where(V[:,0]<c.cx,np.interp(z,hz,k[:,0]),np.interp(z,hz,k[:,1])); V[:,0]=c.cx+(V[:,0]-c.cx)*f; return smooth(V,F,6)
def bowl(c):
    """an open mouth: a real hollow with the tongue in it"""
    o=c.OPEN; ol=closed(pt(o['out'])); ce=ol.mean(0); n=90; k=len(ol); r=np.linspace(0,1,n)[1:]*1.012; q=np.r_[ce[None],(ce+r[:,None,None]*(ol-ce)[None]).reshape(-1,2)]; rr=np.r_[0,np.repeat(r,k)]
    yb=c._surf0(ol[:,0],ol[:,1]); y0=np.nanmean(yb); th=np.r_[0,np.tile(np.arange(k),n-1)]; y=(y0*(1-np.clip(rr,0,1)**2)+yb[th]*np.clip(rr,0,1)**2)-.012; dep=o.get('depth',.5); y=y+dep*(1-np.clip(rr,0,1)**5)
    x,z=q.T; top,bot=ol[:,1].max(),ol[:,1].min(); g=(z-bot)/(top-bot); col=lin(o.get('dark','2A0906'))*(1-.5*g)[:,None]+lin(o.get('low','7A2A24'))*(ss(.6,0,g)*.5)[:,None]
    if o.get('tongue'):
        tx,tz,tw,th_=o['tongue']; e=np.hypot((x-X(tx))/(tw/100),(z-Z(tz))/(th_/100)); t=ss(1.02,.94,e); y=y-(dep*.55*np.sqrt(np.clip(1-e**2,0,1)))*(e<1); tc=lin(o.get('tcol','D9807A'))*(1.12-.5*ss(.4,1.,e)-.12*np.exp(-((x-X(tx))/.03)**2)*ss(-.6,.6,(z-Z(tz))/(th_/100)))[:,None]; col=col*(1-t[:,None])+tc*t[:,None]
    I=np.arange((n-1)*k).reshape(n-1,k)+1; Q=np.stack([I[:-1],np.roll(I[:-1],-1,1),np.roll(I[1:],-1,1),I[1:]],-1).reshape(-1,4); T=[[0,1+(j+1)%k,1+j] for j in range(k)]; V=np.stack([x,y,z],1)
    m=bpy.data.meshes.new('mouth'); m.from_pydata(V.tolist(),[],T+Q.tolist()); m.shade_smooth(); ob=bpy.data.objects.new('mouth',m); bpy.context.scene.collection.objects.link(ob); m.materials.append(mat_plain('mouthin','',rough=.38,spec=.35,attrn='Col')); vcol(ob,'Col',col)
    if o.get('teeth'): o['teeth'](c)
def lips(c,f=1.):
    s=c._surf0 if c.OPEN else c.surf
    for l in c.LINES:
        L=fine(pt(l),90); L=np.c_[L[:,0],s(L[:,0],L[:,1])-.022,L[:,1]]; t=np.linspace(-1,1,90); tubeline('smile',L[~np.isnan(L[:,1])],(c.lineR*f*np.clip(1-np.abs(t)**4,.3,1))[~np.isnan(L[:,1])],mat_plain('line',c.line,rough=.8,spec=.1))
def shaded(c,p,o,pal=None):
    x,y,z=p.T; fr=ss(.2,-.9,y)
    for bx,by,rx,ry,h in c.BLUSH: b=np.hypot((x-X(bx))/(rx/100),(z-Z(by))/(ry/100))+field(p,2.2,5)*.03; w=ss(1.15,.75,b)*fr*.92; o=o*(1-w[:,None])+lin(h)*w[:,None]
    if c.ENDS: o=o*(1-.42*dimples(x,z,c.ENDS)[1]*fr)[:,None]
    for s in (-1,1): e=eyeq(p,s); o=o*(1-.20*ss(1.30,1.0,e)*ss(-.6,-.2,z))[:,None]
    return o*(1-c.chin*ss(Z(c.chinrow[0]),Z(c.chinrow[1]),z))[:,None]
def bodyparts(c):
    py,w,f,b=[np.array(v,float) for v in zip(*c.BODYPTS)]; t=Tube(py,w,f,b,cx=c.cx,nf=2,nb=2)
    def chain(pts):
        q=np.array(pts,float); k=np.linspace(0,1,30); i=np.linspace(0,1,len(q)); cc=np.stack([P(i,q[:,j])(k) for j in range(4)],1)
        def F(p):
            o=np.full(len(p),9.)
            for a in cc: o=np.minimum(o,np.linalg.norm(p-a[:3],axis=1)-a[3])
            return o
        return F
    L=[(X(a),b,Z(d),r) for a,b,d,r in c.arm]; R=[(X(a),b,Z(d),r) for a,b,d,r in (c.armR or [(2*(512+100*c.cx)-a,b,d,r) for a,b,d,r in c.arm])]
    return t,chain(L),chain(R)
def body(c):
    D,F=cubesphere(c.bodyn); t,a,b=c._bp=bodyparts(c)
    def U(p,k=.10 if c.smooth_fur else .24):
        x=np.clip(t(p)*1.6,-3,3)
        if c.noarms: return x
        y=np.minimum(a(p),b(p)); k=k+c.shoulder*ss(Z(c.chinrow[1]+75),Z(c.chinrow[1]+10),p[:,2]); h=np.clip(.5+.5*(y-x)/k,0,1); return y*(1-h)+x*h-k*h*(1-h)
    V=smooth(march(D,np.array([c.cx,0,float(Z(960))]),U),F,35); V=fitx(V,edges(HERE+'/ref/%s.png'%(getattr(c,'BODYREF',None) or c.NAME),*c.fitrows),c.fitinset)
    if getattr(c,'taper',None): r,am,h=c.taper; V[:,0]=c.cx+(V[:,0]-c.cx)*(1-am*ss(Z(r),Z(r-h),V[:,2]))   # the shoulders go in under the chin
    return smooth(V,F,12 if c.smooth_fur else 28),F
def bodyshade(c,p):
    t,a,b=c._bp; hf=c._hf; k,w=c.neck; o=1-k*np.exp(-np.clip(hf(p),0,9)/w)
    if c.noarms: return o[:,None]
    d=np.minimum(a(p),b(p))-np.clip(t(p)*1.6,-3,3)+field(p,3,4)*.02; q=c.crease; return (o*(1-(q[0]*np.exp(-(d/q[1])**2)+q[2]*np.exp(-(d/q[3])**2))*ss(Z(c.chinrow[1]-25),Z(c.chinrow[1]+45),p[:,2])))[:,None]
def worn(c,w,*col):
    """puts one piece on and remembers which objects are its own; col = another colour. A piece over another one comes forward (OVER)"""
    had=set(bpy.data.objects); c.WEAR[w](c,*col); new=[o for o in bpy.data.objects if o not in had]
    for o in c.__dict__.setdefault('PIECE',{}).get(w,[]):
        try: bpy.data.objects.remove(o,do_unlink=True)
        except ReferenceError: pass
    c.PIECE[w]=new; off=getattr(c,'OVER',{}).get(w)
    if off and off[0] in c.wear:
        for o in new: o.location.y+=off[1]
def build(c,eyes='own',density=1.,pal=None,wear=(),look='smile'):
    defaults(c); clear(); c.wear=wear; c.pal=pal or {}; mf=mat_fur(); ms=mat_skin(); c.mf,c.ms=mf,ms; c._hf=headF(c); n=lambda k:int(k*density); c.n=n
    HV,HF=head(c); c.surf=surface(HV,HF); c.HV,c.HF=HV,HF; hc=shaded(c,HV,c.colour(HV)); hcol=hc**np.array(c.skin)
    if c.LINES: ln=np.where(HV[:,1]<0,ss(.024,.004,linedist(c,HV[:,[0,2]]))*.6,0)[:,None]; hcol=hcol*(1-ln)+lin(c.line)*ln
    vcol(mesh('head',HV,HF,ms if c.smooth_fur else c.skinmat()),'Col',hcol); me=mat_eye(eyes)
    esurf=c.surf if not c.OPEN else c._surf0
    for s in (-1,1): eye(s,esurf,me)
    if c.OPEN: bowl(c)
    lips(c)
    if c.BROW:
        mb=mat_plain('brow',c.browcol,rough=.6,spec=.25,bump=.2,scale=40); 
        for s,B in ((-1,c.BROW[0]),(1,c.BROW[1])): L=fine(pt(B),40); y=esurf(L[:,0],L[:,1]); r=c.browR*np.interp(np.linspace(0,1,40),[0,.12,.45,.86,.95,1],c.browshape); tubeline('brow',np.c_[L[:,0],y-c.browR*.95,L[:,1]],r,mb,flat=.8,res=16)
    c.own(c)
    BV,BF=body(c); BV=c.bodyshape(BV,BF) if c.bodyshape else BV; bc=lambda p,q=None:c.bodycolour(p)*bodyshade(c,p)**np.array([1,1.06,1.1]); vcol(mesh('body',BV,BF,ms if c.smooth_fur else c.skinmat()),'Col',bc(BV)*c.bodyskin); c.BV,c.BF=BV,BF
    for w in wear: worn(c,w)
    if c.smooth_fur:
        def keep(p):
            k=np.ones(len(p),bool)
            for s in (-1,1): k&=eyeq(p,s)>1.0
            if c.LINES: k&=~((linedist(c,p[:,[0,2]])<.024)&(p[:,1]<-1))
            if c.OPEN: k&=~((sdist(p[:,[0,2]],pt(c.OPEN['out']))<.015)&(p[:,1]<-.8))
            if c.head_keep: k&=c.head_keep(p)
            for w in wear:
                if c.WEARKEEP.get(w): k&=c.WEARKEEP[w](p)
            return k
        def comb(p,q):
            v=c.comb(p,q)
            for s in (-1,1): e=eyeq(p,s); v=v+((p-eyec(s))/1.0)*(ss(1.5,1.0,e)*2.2)[:,None]
            return v
        def ln(p):
            L=c.hair(p)
            for s in (-1,1): L=L*(1-.40*ss(1.6,1.05,eyeq(p,s)))
            if c.LINES: L=L*np.where(p[:,1]<-1,.35+.65*ss(.04,.22,linedist(c,p[:,[0,2]])),1)
            if c.OPEN: L=L*np.where(p[:,1]<-.8,.35+.65*ss(.0,.2,sdist(p[:,[0,2]],pt(c.OPEN['out']))),1)
            for w in wear:
                if c.WEARLEN.get(w): L=L*c.WEARLEN[w](p)
            return L
        fur('fur_head',HV,HF,n(c.n_head),comb,ln,lambda p,q:shaded(c,p,c.colour(p)),mf,keep,seed=1)
        down=c.down or (lambda p,q:np.array([0,-.1,-1.])+np.c_[p[:,0]*.22,p[:,1]*.1,np.zeros(len(p))])
        bk=lambda p:(c._hf(p)>-.03)&(p[:,2]>-6.2)&np.all([c.WEARKEEP[w](p) if c.WEARKEEP.get(w) else np.ones(len(p),bool) for w in wear]+[np.ones(len(p),bool)],axis=0)
        fur('fur_body',BV,BF,n(c.n_body),down,c.body_len,bc,mf,bk,seed=20)
    stage()
# ---------- ears ----------
def cup(c,s,at,turn,lean=.10,prof=None,size=(1,1),fold=(.27,.12),n=110,rounds=4,roll=0.,point=0.,bend=0.):
    """an ear as a cup that opens along its own axis. at = (px, depth, py) of the ear on the left, turn = how far it opens outwards (degrees). Returns V, F, t (0 bowl .. 1 back), local coordinates"""
    D,F=cubesphere(n); th=np.arccos(np.clip(D[:,2],-1,1)); ph=np.arctan2(D[:,1],D[:,0]); t=th/np.pi
    k,r,h=prof or ([0,.10,.22,.32,.40,.47,.55,.65,.78,.90,1.],[0,.20,.42,.58,.70,.80,.86,.84,.66,.35,0],[-.16,-.14,-.05,.10,.21,.23,.13,-.08,-.33,-.45,-.48])
    R=P(np.array(k),np.array(r))(t); H=P(np.array(k),np.array(h))(t); lat=np.cos(ph); up=np.sin(ph); fo=np.exp(-((t-.40)/.13)**2); tw=ss(-.2,1,lat*.85+up*.55); R=R-fo*tw*fold[0]; H=H+fo*tw*fold[1]
    a_=lat*size[0]; b_=up*size[1]
    if point: b_=np.where(up>0,b_*(1+point*np.abs(up)**3),b_); a_=a_*(1-.55*point*np.clip(up,0,1)**2)
    L=np.stack([R*a_,R*b_,H],1); L[:,2]-=bend*(L[:,1]/size[1])**2; L=smooth(L,F,rounds); a=np.radians(turn); f=np.array([s*np.sin(a),-np.cos(a),lean]); f/=np.linalg.norm(f)
    e1=np.cross([0,0,1],f); e1/=np.linalg.norm(e1); e1=e1*(1 if e1[0]*s<0 else -1); e2=np.cross(f,e1); e2=e2 if e2[2]>0 else -e2
    if roll: q=roll; e1,e2=e1*np.cos(q)+e2*np.sin(q),-e1*np.sin(q)+e2*np.cos(q)
    ax=512+100*c.cx; o=np.array([X(at[0]) if s<0 else X(2*ax-at[0]+getattr(c,'eardx',0)),at[1],Z(at[2])])
    if np.dot(np.cross(e1,e2),f)<0: F=F[:,::-1]
    return o+L[:,:1]*e1+L[:,1:2]*e2+L[:,2:]*f,F,t,L
# ---------- things that several characters wear ----------
def band(HV,HF,BZ,BK,half,thick,mat,center=(0,0),name='band',lift=0.,edge=.35,tilt=0.):
    """a strap round the head where the plane z = BZ - BK*y + tilt*x cuts it. half = half its height. Returns its line and normals"""
    b=BVHTree.FromPolygons(HV.tolist(),HF.tolist()); n=260; c=Vector((center[0],center[1],BZ-BK*center[1]+tilt*center[0])); P_=[];N_=[]
    for a in np.linspace(0,2*np.pi,n,endpoint=False):
        d=Vector((math.sin(a),-math.cos(a),BK*math.cos(a)+tilt*math.sin(a))).normalized(); h,nn,_,_=b.ray_cast(c+d*8,-d); P_.append(h); N_.append(nn)
    P_=np.array(P_); N_=np.array(N_); ker=lambda v:sum(np.roll(v,k,0) for k in range(-4,5))/9; P_=ker(P_); N_=ker(N_); N_/=np.linalg.norm(N_,axis=1,keepdims=True); T=np.roll(P_,-1,0)-np.roll(P_,1,0); T/=np.linalg.norm(T,axis=1,keepdims=True); W=np.cross(N_,T); W/=np.linalg.norm(W,axis=1,keepdims=True)
    q=np.linspace(0,2*np.pi,128,endpoint=False); q=q+.0*q; u=np.sign(np.cos(q))*np.abs(np.cos(q))**edge*half; v=np.sign(np.sin(q))*np.abs(np.sin(q))**.6*thick+thick*1.6+lift
    V=(P_[:,None]+u[None,:,None]*W[:,None]+v[None,:,None]*N_[:,None]).reshape(-1,3); I=np.arange(n*128).reshape(n,128); J=np.roll(I,-1,0); o=None
    if mat: o=mesh(name,V,np.stack([I,np.roll(I,-1,1),np.roll(J,-1,1),J],-1).reshape(-1,4),mat)
    return P_,N_,W,o
def bandd(p,BZ,BK,tilt=0.): return (p[:,2]-(BZ-BK*p[:,1]+tilt*p[:,0]))/math.sqrt(1+BK*BK)
def loft(name,rings,mat,closed_ends=True):
    """a skin over a row of rings (each m points)"""
    R=np.array(rings); n,m=R.shape[:2]; V=R.reshape(-1,3); I=np.arange(n*m).reshape(n,m); F=np.stack([I[:-1],np.roll(I[:-1],-1,1),np.roll(I[1:],-1,1),I[1:]],-1).reshape(-1,4); o=mesh(name,V,F,mat); return o,V,F
def sweep(name,L,U,W,sec,mat,closed_=False):
    """a cross section (k,2) carried along the line L with side directions U, W"""
    V=(L[:,None]+sec[None,:,:1]*U[:,None]+sec[None,:,1:]*W[:,None]).reshape(-1,3); n,k=len(L),len(sec); I=np.arange(n*k).reshape(n,k); J=np.roll(I,-1,0); 
    if not closed_: I,J=I[:-1],J[:-1]
    return mesh(name,V,np.stack([I,J,np.roll(J,-1,1),np.roll(I,-1,1)],-1).reshape(-1,4),mat)
def bigear(c,at,turn,size,roll,inner,outer,prof=([0,.10,.20,.30,.38,.45,.53,.63,.78,.90,1.],[0,.24,.46,.64,.78,.87,.92,.86,.62,.32,0],[-.62,-.58,-.44,-.20,.02,.12,.06,-.16,-.55,-.76,-.80]),fold=(.16,.36),point=.30,lean=.02,shift=.12,deep=.42,s0=-1.,n=(110000,50000),length=(.16,.12)):
    """tall upright ears, open to the outside (wallaby, kangaroo)"""
    hf=c._hf
    for s in (-1,1):
        V,F,t,L=cup(c,s,at,turn,lean=lean,prof=prof,size=size,fold=fold,roll=roll,point=point,rounds=6); T_=t+shift*np.clip((L[:,0]+.15)/(.8*size[0]),-1,1.2)*ss(.12,.3,t); inn=ss(.405,.335,T_)[:,None]; dp=ss(-.75,.55,L[:,1]*.35-L[:,0]*s0)*ss(.40,.30,T_)**.0; e=lin(inner)*(deep+(1.06-deep)*dp)[:,None]*(np.array([1,.80,.72])*(1-dp[:,None])+np.array([1,.97,.95])*dp[:,None]); vcol(mesh('ear',V,F,c.ms),'Col',e*inn+lin(outer)*.85*(1-inn)); tr=cKDTree(V)
        G=lambda p,tr=tr,t=T_:t[tr.query(p)[1]]; E_=lambda p,q=None,tr=tr,e=e:e[tr.query(p)[1]]; up=np.array([s*.45,.1,1.])
        fur('fur_ear',V,F,c.n(n[0]),lambda p,q,up=up:np.tile(up,(len(p),1)),lambda p,G=G:np.where(G(p)<.46,*length),lambda p,q,G=G:lin(outer)*(.62+.38*ss(.38,.47,G(p)))[:,None],c.mf,lambda p,G=G:(hf(p)>-.05)&(G(p)>.385),seed=3+s)
        fur('fuzz_ear',V,F,c.n(n[1]),lambda p,q,up=up:np.tile(up,(len(p),1)),lambda p:np.full(len(p),.05),E_,c.mf,lambda p,G=G:(hf(p)>0)&(G(p)<=.385),seed=9+s,rad=.005)
def smallnose(c,py,w,f,at,col,light,tilt=.18,out=.10):
    D,F=cubesphere(70); zc=float(Z(at[1])); T=Tube(py,w,f,[v*.8 for v in w],nf=2.1,nb=2); V=smooth(march(D,np.array([0,0,zc]),T),F,getattr(c,'nosesoft',8)); yy=c.surf(np.array([X(at[0])]),np.array([zc]))[0]; V=V+np.array([X(at[0]),yy+out,0]); V[:,1]+=tilt*(V[:,2]-zc)
    h=np.ptp(V[:,2]); g=np.exp(-((V[:,0]-X(at[0])+.12)/.30)**2-((V[:,2]-V[:,2].max()+h*.26)/(h*.17))**2); vcol(mesh('nose',V,F,mat_plain('nose','',rough=.5,spec=.25,bump=.3,scale=50,attrn='Col')),'Col',lin(col)*(1-.45*ss(zc,V[:,2].min(),V[:,2]))[:,None]*(1-g[:,None])+lin(light)*g[:,None])
def blade(name,base,tip,width,nrm,col,col2=None,bend=.12,mat=None,fold=.25,k=(60,18),vein=True):
    """a long leaf from base to tip; nrm = the way it faces"""
    base,tip,nn=[np.array(v,float) for v in (base,tip,nrm)]; d=tip-base; Ln=np.linalg.norm(d); d/=Ln; nn-=d*(nn @ d); nn/=np.linalg.norm(nn); s=np.cross(d,nn); a,b=k; t=np.linspace(0,1,a); q=np.linspace(-1,1,b); T,Q=np.meshgrid(t,q,indexing='ij'); W=width*np.sin(np.pi*np.clip(T,1e-3,1-1e-3)**.85)**.8
    H=bend*Ln*np.sin(T*np.pi*.9)+fold*W*np.abs(Q)**1.5; V=base+(T*Ln)[...,None]*d+(Q*W)[...,None]*s+H[...,None]*nn; I=np.arange(a*b).reshape(a,b); F=np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,4)
    o=mesh(name,V.reshape(-1,3),F,mat or mat_plain(name,'',rough=.5,spec=.3,bump=.15,scale=30,attrn='Col')); v=np.exp(-(Q/.09)**2)*(1 if vein else 0); c1,c2=lin(col),lin(col2 or col); cc=c1*(1-T)[...,None]+c2*T[...,None]; cc=cc*(1-.12*np.sin(Q*W/width*22+T*60)**2)[...,None]; cc=cc*(1-v[...,None])+c2*1.25*v[...,None]; vcol(o,'Col',cc.reshape(-1,3)); md=o.modifiers.new('t','SOLIDIFY'); md.thickness=.025; return o
def fib(n): i=np.arange(n)+.5; ph=np.arccos(1-2*i/n); th=np.pi*(1+5**.5)*i; return np.stack([np.cos(th)*np.sin(ph),np.sin(th)*np.sin(ph),np.cos(ph)],1)
def pompom(name,o,r,col,dark,n=340,size=.085,mat=None):
    """a flower ball of many small florets"""
    D,F=cubesphere(5); N_=fib(n); R=np.random.default_rng(5); Vs=[];Fs=[];Cs=[]
    for i,d in enumerate(N_):
        l=r*R.uniform(.92,1.08); a=np.cross(d,[.3,.5,.8]); a/=np.linalg.norm(a); b=np.cross(d,a); w=size*R.uniform(.8,1.15); tl=R.normal(0,.12,2); dd=d+a*tl[0]+b*tl[1]; V=(D[:,:1]*a+D[:,1:2]*b)*w+D[:,2:]*dd*w*1.5+d*(l-w); Vs.append(V+np.array(o)); Fs.append(F+i*len(D)); h=ss(-.6,.9,D[:,2])[:,None]; Cs.append(lin(dark)*(1-h)+lin(col)*h*R.uniform(.88,1.05))
    D2,F2=cubesphere(12); k=sum(len(v) for v in Vs); Vs.append(D2*r*.84+np.array(o)); Fs.append(F2+k); Cs.append(np.tile(lin(dark)*.6,(len(D2),1))); ob=mesh(name,np.concatenate(Vs),np.concatenate(Fs),mat or mat_plain(name,'',rough=.7,spec=.2,attrn='Col')); vcol(ob,'Col',np.concatenate(Cs)); return ob
def inside(p,pts,soft=.06,rough=0.,seed=0):
    """1 inside a closed outline (picture pixels), soft edge; rough makes the edge ragged like fur"""
    q=p[:,[0,2]]; d=sdist(q,pt(pts))
    if rough: d=d+rough*(field(p,7,seed+3)*.6+field(p,16,seed+4)*.4)
    return ss(soft,-soft,d)*(p[:,1]<.2)
def mirror(pts,axis): return [(2*axis-x,y) for x,y in pts]
def mandible(name,u,y,w,ztop,zedge,power,mat,colour,n=130,m=150,cx=0.,upper=True,roundness=.5,rounds=3,drop=None,groove=None,bell=0.):
    """half a beak: sections from the root (first) to the tip (last). ztop = ridge (or keel), zedge = the biting edge, both in picture rows; power = how pointed the section is"""
    t=np.linspace(0,1,n); f=lambda v:P(np.array(u,float),np.array(v,float))(t); Y,W_=f(y),np.maximum(f(w),.004); T_,E_=Z(f(ztop)),Z(f(zedge)); pw=f(power) if np.ndim(power) else np.full(n,power); a=np.linspace(0,1,m//2); s=np.sin((a*2-1)*np.pi/2); R=[]
    for i in range(n):
        o=np.stack([cx+s*W_[i],np.full(len(s),Y[i]),E_[i]+(T_[i]-E_[i])*((1-np.abs(s)**pw[i])*(1-bell*(1-t[i]))+bell*(1-t[i])*(.5+.5*np.cos(np.pi*s)))],1); q=np.stack([cx+s[::-1]*W_[i]*.97,np.full(len(s),Y[i]),E_[i]+(E_[i]-T_[i])*.10*(1-np.abs(s)**2)],1); 
        if drop is not None: dz=drop(o[:,0]-cx,t[i]); o[:,2]+=dz*(np.abs(s)**2); q[:,2]+=dz[::-1]*(np.abs(s)**2)
        R.append(np.r_[o,q])
    R=np.array(R); k=R.shape[1]; V=np.r_[R.reshape(-1,3),R[0].mean(0)[None],R[-1].mean(0)[None]]; I=np.arange(n*k).reshape(n,k); F=np.stack([I[:-1],np.roll(I[:-1],-1,1),np.roll(I[1:],-1,1),I[1:]],-1).reshape(-1,4); e=len(V)-1; F=np.r_[F,np.stack([I[-1],np.roll(I[-1],-1),np.full(k,e),np.full(k,e)],1)]; 
    G=[tuple(q) if q[2]!=q[3] else tuple(q[:3]) for q in F]
    B=R.reshape(-1,3); 
    for _ in range(rounds): r=B.reshape(n,k,3); g=r.copy(); g[1:-1]=.5*r[1:-1]+.25*(r[:-2]+r[2:]); g=.5*g+.25*(np.roll(g,1,1)+np.roll(g,-1,1)); B=g.reshape(-1,3)
    V[:n*k]=B; V[e]=B.reshape(n,k,3)[-1].mean(0)
    if groove is not None: V=groove(V)
    me=bpy.data.meshes.new(name); me.from_pydata(V.tolist(),[],G); me.shade_smooth(); ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob); me.materials.append(mat); vcol(ob,'Col',colour(V,np.r_[np.repeat(t,k),0,1])); return ob,V
def felt(name,scale=26,sheen=.3): 
    m=N(name); tc=m.n('TexCoord'); w1=m.n('TexNoise',ins={'Vector':tc.outputs['Object'],'Scale':scale,'Detail':4}); w2=m.n('TexNoise',ins={'Vector':tc.outputs['Object'],'Scale':2.6,'Detail':3}); a=attr(m,'Col').outputs['Color']; c1=m.mix(m.math('MULTIPLY',m.step(.35,.65,w1.outputs[0]),.22),a,m.mix(1.,a,(.6,.55,.55),'MULTIPLY')); c1=m.mix(m.math('MULTIPLY',m.step(.4,.7,w2.outputs[0]),.25),c1,m.mix(1.,c1,(.75,.7,.7),'MULTIPLY')); b=m.n('Bump',ins={'Strength':.5,'Distance':.02,'Height':w1.outputs[0]}); m.bsdf(Base_Color=c1,Roughness=.9,Specular_IOR_Level=.1,Sheen_Weight=sheen,Normal=b.outputs[0]); return m.m
def petal(name,base,tip,width,thick,nrm,col,tipcol,mat=None,bend=.10,full=.62,groove=.0,k=(46,36),point=.5,lines=.03):
    """a plump feather: round tip, thin root; nrm = the way its flat side faces"""
    base,tip,nn=[np.array(v,float) for v in (base,tip,nrm)]; d=tip-base; Ln=np.linalg.norm(d); d/=Ln; nn-=d*(nn @ d); nn/=np.linalg.norm(nn); s=np.cross(d,nn); n,m=k; t=np.linspace(0,1,n); q=t**(np.log(.5)/np.log(full)); W=width*np.sin(np.pi*np.clip(q,0,1))**point*(.30+.70*ss(0,.5,t)); W[0]=width*.12; W[-1]=width*.02; a=np.linspace(0,2*np.pi,m,endpoint=False)
    c_=base+np.outer(t*Ln,d)+np.outer(np.sin(t*np.pi*.8)*bend*Ln,nn); V=c_[:,None]+np.cos(a)[None,:,None]*W[:,None,None]*s+(np.sin(a)*(1-groove*np.exp(-(np.cos(a)/.12)**2)*(np.sin(a)>0)))[None,:,None]*(W*thick)[:,None,None]*nn; V=V.reshape(-1,3); I=np.arange(n*m).reshape(n,m); F=np.stack([I[:-1],np.roll(I[:-1],-1,1),np.roll(I[1:],-1,1),I[1:]],-1).reshape(-1,4); V=np.r_[V,base[None],c_[-1:]+d*.0]; e=len(V)-1; F=F.tolist()+[[j,(j+1)%m,e-1] for j in range(m)][::-1]+[[I[-1,j],I[-1,(j+1)%m],e] for j in range(m)]
    me=bpy.data.meshes.new(name); me.from_pydata(V.tolist(),[],F); me.shade_smooth(); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat or mat_plain(name,'',rough=.6,spec=.25,bump=.12,scale=20,attrn='Col')); w=np.r_[np.repeat(ss(.35,1.,t),m),0,1][:,None]; fine_=1-lines*np.r_[(np.sin(np.cos(a)[None]*18+t[:,None]*26)**2).ravel(),0,0]; vcol(o,'Col',(lin(col)*(1-w)+lin(tipcol)*w)*fine_[:,None]); return o
def drape(c,name,top,bot,off,mat,colour,n=300,m=48,folds=None,thick=.05,soft=10,center=(0,0),also_head=False,flare=0.,hug=.25):
    """cloth laid round the neck: top(a), bot(a) = its edges in picture rows at the angle a (0 = front, positive = right of the picture)"""
    from scipy.ndimage import gaussian_filter
    b=BVHTree.FromPolygons(c.BV.tolist(),c.BF.tolist()); h=BVHTree.FromPolygons(c.HV.tolist(),c.HF.tolist()) if also_head else None; a=np.linspace(-np.pi,np.pi,n,endpoint=False); v=np.linspace(0,1,m); R_=np.zeros((n,m)); Zz=np.zeros((n,m))
    for i,x in enumerate(a):
        zt,zb=Z(top(x)),Z(bot(x))
        for j,t in enumerate(v):
            z=zt+(zb-zt)*t; Zz[i,j]=z; d=Vector((math.sin(x),-math.cos(x),0)); o=Vector((center[0],center[1],z)); r=0
            for q in ((b,h) if h else (b,)):
                k=q.ray_cast(o+d*8,-d)[0]
                if k: r=max(r,(k-o).length)
            R_[i,j]=r
    R_=np.maximum(R_,np.percentile(R_[R_>0],2)); P3=np.concatenate([R_]*3,0); P3=gaussian_filter(P3,(soft,soft*.35),mode='nearest')[n:2*n]; r=np.maximum(P3,R_-hug*0)+off+flare*v[None]**2
    if folds is not None: r=r+folds(a[:,None],v[None])
    V=np.stack([center[0]+np.sin(a)[:,None]*r,center[1]-np.cos(a)[:,None]*r,Zz],-1).reshape(-1,3); I=np.arange(n*m).reshape(n,m); J=np.roll(I,-1,0); F=np.stack([I[:,:-1],J[:,:-1],J[:,1:],I[:,1:]],-1).reshape(-1,4)
    o=mesh(name,V,F,mat); A,V2=np.meshgrid(a,v,indexing='ij'); vcol(o,'Col',colour(V,A.ravel(),V2.ravel())); md=o.modifiers.new('t','SOLIDIFY'); md.thickness=thick; md.offset=1; return o,V.reshape(n,m,3)
def horn(name,pts,width,mat,col,flat=.5,n=90,tipc=None,prof=((0,.12,.45,.75,.93,1),(.62,.80,1.,.74,.30,.03))):
    p=np.array(pts,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; from scipy.interpolate import CubicSpline
    t=np.linspace(0,1,n); L=CubicSpline(d/d[-1],p)(t); r=width*P(np.array(prof[0]),np.array(prof[1]))(t); o=tubeline(name,L,r,mat,flat=flat,res=44); a=np.linspace(0,2*np.pi,44,endpoint=False); q=(1-.10*np.exp(-((np.cos(a)[None]*r[:,None]/width-.25-.0*t[:,None])/.035)**2)-.10*np.exp(-((np.cos(a)[None]*r[:,None]/width+.35)/.03)**2)).ravel(); w=np.repeat(t,44)[:,None]; vcol(o,'Col',(lin(col)*(1-w)+lin(tipc or col)*w)*q[:,None]); return o
def gape(c,y,w,zedge,cx,r=.016,col='1E1614',n=60):
    """the dark line where a beak closes, from corner to corner along the upper edge"""
    t=np.linspace(0,1,n); u=np.linspace(0,1,len(y)); f=lambda v:P(u,np.array(v,float))(t); 
    for s in (-1,1): L=np.c_[cx+s*(f(w)+.004),f(y)-.004,Z(f(zedge))-.004]; tubeline('gape',L,np.full(n,r),mat_plain('gape',col,rough=.7,spec=.1))
def skinmat_():
    """smooth skin: soft, a little light goes in"""
    m=N('smooth'); a=attr(m,'Col').outputs['Color']; tc=m.n('TexCoord'); w=m.n('TexNoise',ins={'Vector':tc.outputs['Object'],'Scale':30,'Detail':3}); b=m.n('Bump',ins={'Strength':.05,'Distance':.01,'Height':w.outputs[0]}); m.bsdf(Base_Color=a,Roughness=.42,Specular_IOR_Level=.38,Subsurface_Weight=.18,Subsurface_Radius=(.4,.3,.2),Subsurface_Scale=.25,Sheen_Weight=.25,Sheen_Roughness=.4,Normal=b.outputs[0]); return m.m
def hole(c,x,z,rx,rz,tilt,col='1C2414'):
    y=c.surf(np.array([X(x)]),np.array([float(Z(z))]))[0]; D,F=cubesphere(12); V=D*np.array([rx/100,.012,rz/100]); a=tilt; V=np.c_[V[:,0]*math.cos(a)-V[:,2]*math.sin(a),V[:,1],V[:,0]*math.sin(a)+V[:,2]*math.cos(a)]; mesh('hole',V+np.array([X(x),y-.004,float(Z(z))]),F,mat_plain('hole',col,rough=.7,spec=.1))
