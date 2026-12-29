"""pieces.py : the accessories themselves, one short description each. Measures: the game's (a character is 2 tall). a = degrees round the head or neck
from the front, + = the character's own left. The first ink marked dye=True is the one a bought colour changes."""
from wk import *
ALL={}
def piece(key,bone):
    def f(fn): ALL[key]=(fn,bone); return fn
    return f
def build(key,body,q): fn,bone=ALL[key]; K=Kit(body,q); K.bone=bone; fn(K); return K
# where the hat line (y = 0) and the neck line run
HEAD=dict(finn=([0,1.70,-.03],-.38),wommy=([0,1.70,0],-.40),lumi=([0,1.76,-.02],-.34),sunny=([0,1.22,-.0],-.36),koda=([0,1.61,0],-.42),paddy=([0,1.712,.02],-.43),kiki=([0,1.62,.09],-.36),roo=([0,1.53,.05],-.39),wally=([0,1.34,.03],-.36),maggie=([0,1.73,.09],-.30))
NECK=dict(finn=([0,.95,.02],0),wommy=([0,.98,0],.0),lumi=([0,1.04,.02],0),sunny=([0,.74,0],0),koda=([0,.99,0],0),paddy=([0,1.10,0],0),kiki=([0,.995,.1],.15),roo=([0,1.08,.05],0),wally=([0,.88,.02],0),maggie=([0,1.24,.08],.1))
def H(K,**k): c,t=HEAD[K.b.n]; return K.b.frame('head',c,t,**k)
def Nk(K,**k): c,t=NECK[K.b.n]; return K.b.frame('neck',c,t,**k)
FULL={}
def crown(K,x,z):
    """how high the head is at x, z (a light model stands exactly where the full one does)"""
    b=K.b if K.b.kind!='lite' else FULL.setdefault(K.b.n,None) or FULL.update({K.b.n:Body(K.b.n)}) or FULL[K.b.n]; return b.head.ray_cast(Vector((x,3,z)),Vector((0,-1,0)))[0].y
def shoulders(K,f,a,Y,O,closed=True,room=.006):
    """a necklace or a strap goes over the shoulders, never through them: beside the arms it climbs to where the shoulder is no thicker than the neck"""
    b=K.b
    if b.kind=='face': return Y,O
    if not hasattr(b,'trunk'): b.trunk=BVHTree.FromPolygons(b.P.tolist(),b.F[b.whead[b.F].mean(1)<=.5].tolist())
    def thick(an,y):
        o=Vector(f.c+f.R @ np.array([0,y,0])); d=Vector(f.R @ np.array([np.sin(an*D),0,np.cos(an*D)])); q=b.trunk.ray_cast(o+d*.95,-d,.95); return max(0.,.95-q[3]-float(f.r(an,y))) if q[0] is not None else 0.
    by=lambda x:40<side(x)<150; k=9; n=(len(a)-(0 if closed else 1))*k; w='wrap' if closed else 'nearest'; t=np.arange(n+(0 if closed else 1))/k; at=lambda V:np.interp(t,np.arange(len(V)+closed),np.r_[V,V[:1]] if closed else V)
    u=np.unwrap(np.r_[a,a[:1]] if closed else a,period=360); g=np.interp(t,np.arange(len(u)),u); y0=at(Y); up=np.zeros(len(g)); step=np.abs(np.gradient(g)).mean()
    for i,(an,y) in enumerate(zip(g,y0)):
        if by(an%360):
            while thick(an,y+up[i])>room and up[i]<.12: up[i]+=.005
    if not up.any(): return Y,O
    up=ni.gaussian_filter1d(ni.maximum_filter1d(up,max(1,int(16/step)),mode=w),8/step,mode=w)[::k]; Y=Y+up; th=np.array([thick(x,y) if by(x%360) else 0. for x,y in zip(a,Y)]); return Y,O+ni.gaussian_filter1d(np.minimum(th,.03),1.,mode=w)
def loop(K,f,y=0.,out=.012,r=.012,h=None,ink='cord',n=64,k=8,stripe=None):
    """a cord or a band all the way round, on the skin"""
    a=np.linspace(0,360,K.n(n),endpoint=False); Y=y(a) if callable(y) else np.full(len(a),y); O=out(a) if callable(out) else np.full(len(a),out); Y,O=shoulders(K,f,a,Y,O); P=f.on(a,O,Y); up=nrm(P-f.p(a,0*a,Y)); return K.tube(P,(h or r),ink,K.n(k,5),closed=True,flat=r/(h or r),up=up,stripe=stripe)
def hang(front,back,lo=6,hi=110): return lambda a:mix(front,back,sm(lo,hi,side(a)))
def vhang(front,back,w=60): front+=HIGH[0]; return lambda a:mix(back,front,np.clip(1-side(a)/w,0,1)**1.15)
def strap(K,f,pts,w,th,ink,out=.012,n=40,m=6,stripes=None,edge=None,taper=None,over=False,narrow=None):
    """a strip of cloth that lies on the skin along points (a, y); stripes: a function of the way along (0..1), gives an ink"""
    n=K.n(n); m=K.n(m,3,16); L=spline(np.array([(a/60,y) for a,y in pts]),n); a,y=L[:,0]*60,L[:,1]; out=np.full(n,out,float) if np.ndim(out)==0 else np.interp(np.linspace(0,1,n),np.linspace(0,1,len(out)),out); y,out=shoulders(K,f,a,y,out,False) if over else (y,out); C=f.on(a,out,y); out=out[:,None]; t=nrm(np.gradient(C,axis=0)); up=nrm(C-f.p(a,0*a,y)); s=nrm(np.cross(up,t)); v=np.linspace(-1,1,m+1); W=w/2*narrow(a) if narrow else np.full(n,w/2) if taper is None else w/2*taper(np.linspace(0,1,n))
    # each point across finds the skin for itself, so a wide strip bends round the body
    base=C[:,None]+s[:,None]*(v[None,:,None]*W[:,None,None]); q=(base-f.c)@f.R; aa=np.degrees(np.arctan2(q[...,0],q[...,2])); yy=q[...,1]; lim=f.r(aa,yy)+out; rr=np.maximum(np.hypot(q[...,0],q[...,2]),lim); rr=np.where(rr>lim+.05,lim+.05,rr); P=f.p(aa,rr,yy); o=nrm(P-f.p(aa,0*aa,yy)); P1=P+o*th
    K.rims=(P1[:,0],P1[:,-1]); ring=np.concatenate([P1,(P[:,::-1])],1); F=grid(n,2*(m+1),True); u=(np.arange(n-1)+.5)/(n-1); ik=np.repeat([stripes(x) if stripes else ink for x in u],2*(m+1)).astype(object)
    k=2*(m+1); e0=np.array([[i,i+1,k-2-i,k-1-i] for i in range(m)]); F=np.r_[F[:,::-1],e0,(e0+(n-1)*k)[:,::-1]]; ik=np.r_[ik,[stripes(0) if stripes else ink]*m,[stripes(1) if stripes else ink]*m]; K.add(ring.reshape(-1,3),F,ik,50); return C,t,up,s
def ringof(K,m,R_,r,ink,n=28,k=8,a0=0,a1=360,sq=1.):
    c=a1-a0>=360; a=np.linspace(a0,a1,K.n(n),endpoint=not c)*D; return K.tube(ap(m,np.c_[np.cos(a)*R_,np.sin(a)*R_*sq,0*a]),r,ink,K.n(k,5),closed=c)
gold=lambda K:K.ink('gold','#e8b13a','gold'); silver=lambda K:K.ink('silver','#c9d0d8','silver')

# ---------------------------------------------------------------- head and neck
@piece('dolphin-coral','head')
def coral(K):
    f=H(K); K.ink('coral','#f2776b','shell',True); K.ink('coral2','#d95c55','shell',True); K.ink('pearl','#fff3e8','pearl'); y=lambda a:mix(.045,-.01,sm(40,140,side(a))); loop(K,f,y,.010,.020,.024,'coral2')
    rnd=np.random.default_rng(4)
    def branch(m,L,r,lev,ink):
        w=np.array([[0,0,0],[.10*L*rnd.uniform(-1,1),L*.5,.02],[.12*L*rnd.uniform(-1,1),L,.015]]); P=ap(m,spline(w,K.n(7,4,16))); K.tube(P,np.linspace(r,r*.72,len(P)),ink,K.n(8,5,18)); K.ball(T(*P[-1]),r*.98,ink,10)
        if lev:
            for s,h in ((1,rnd.uniform(.38,.5)),(-1,rnd.uniform(.55,.7))): q=np.eye(4); q[:3,:3]=m[:3,:3]; q[:3,3]=P[int(h*(len(P)-1))]; branch(q@R('z',-s*rnd.uniform(38,52))@R('x',rnd.uniform(-14,14)),L*rnd.uniform(.40,.52),r*.80,lev-1,ink)
    for i,a in enumerate((0,-31,31,-60,60,-92,92,135,-135)): s=side(a); branch(f.M(a,y(a),.012,up=8,roll=-a*.10 if s<120 else 0),mix(.215,.10,sm(0,100,s)),.0235 if s<70 else .019,1 if s<100 else 0,'coral' if i%2==0 else 'coral2')
    for a in (-15.5,15.5,-46,46,-76,76): K.ball(T(*f.on(a,.040,y(a)+.004)),.027,'pearl',14)
@piece('dolphin-fishhat','head')
def fishhat(K):
    """a knitted fish that has swallowed the top of his head; Finn's own fin fills the fish's back fin"""
    f=H(K); K.ink('fish','#f59042','knit',True); K.ink('fish2','#e06f24','knit',True); K.ink('lip','#ffd9a0','knit'); K.ink('white','#fffaf0','plastic'); K.ink('black','#1d1a22','plastic')
    y0=lambda a:mix(.035,-.075,sm(35,130,side(a))); b=K.b
    if b.kind=='face': z=np.load(FACE+'finn-face.npz'); tri=lambda F:np.r_[F[:,[0,1,2]],F[:,[0,2,3]]] if F.shape[1]==4 else F; A=[(b.to(z['head|V']),tri(z['head|F']),0),(b.to(z['fin|V']),tri(z['fin|F']),1)]
    else: ix,F=weld(b.P,b.headF); A=[(b.P[ix],F,0)]
    for V,F,part in A:
        N=vnormals(V,F); N*=np.sign((N*(V-V.mean(0))).sum()); q=(V-f.c)@f.R; a=np.degrees(np.arctan2(q[:,0],q[:,2])); M=dict(V=V,N=N,F=F,J=np.zeros((len(V),4),int),W=np.zeros((len(V),4)))
        if not part: M=cut(M,q[:,1]-y0(a)-.004)
        q=(M['V']-f.c)@f.R; hx=q[:,1]-f.Y[0]; top=f.r(np.degrees(np.arctan2(q[:,0],q[:,2])),q[:,1]); fin=lambda V,M:(lambda q:q[:,1]-(.262-.42*np.clip(-q[:,2],0,.2)+2.2*np.abs(q[:,0])**1.6))((V-f.c)@f.R)
        M=paint(M,fin,'fish2','fish') if not part else dict(M,ink=np.full(len(M['F']),'fish2',object)); wear(K,relax(M,2),.034,inner=.004)
    loop(K,f,lambda a:y0(a)+.004,.030,.032,.036,'lip',72,10)                                                     # the fish's lips are the brim
    for s_ in (1,-1):
        m=f.M(s_*37,.118,.034,up=16); K.ball(m@S(1,1,.60),.088,'white',20); K.ball(m@T(-s_*.014,-.004,.036)@S(1,1,.5),.050,'black',16); K.ball(m@T(-s_*.030,.020,.058),.014,'white',8)
        m=f.M(s_*97,.030,.036,up=30)                                                                             # side fins, knitted ribs
        for i,(d,L) in enumerate(((-30,.17),(0,.21),(30,.18))): K.blade(m@R('z',-s_*(100+d))@R('x',30),L,.047,'fish2' if i%2==0 else 'lip',.05,.0,.1,.42,(7,6))
    m=f.M(180,.0,.050,up=4)                                                                                     # the tail stands up behind
    K.ball(m@S(1,1,.7),.060,'fish',12)
    for d,L in ((-50,.27),(-19,.24),(19,.24),(50,.27)): K.blade(m@R('z',d)@R('x',10),L,.056,'fish2' if abs(d)>20 else 'lip',.03,.0,.1,.40,(7,6))
def clover(K,m,r,ink='leaf',ink2='leaf2'):
    for i in range(4):
        t=np.linspace(0,1,K.n(14,8,40)); u=np.linspace(-1,1,len(t)); a=np.linspace(-np.pi,np.pi,K.n(18,10,48),endpoint=False); x=16*np.sin(a)**3/17; y=(13*np.cos(a)-5*np.cos(2*a)-2*np.cos(3*a)-np.cos(4*a)+17)/29.5
        q=m@R('z',45+90*i)@R('x',-10); K.slab(np.c_[x*r*.50,y*r*.95+r*.02],q,.016,ink,.005); 
        if K.q: K.tube(ap(q,np.c_[[0,0],[r*.12,r*.68],[.0095,.0095]]),[.0032,.0012],ink2,4)
@piece('wombat-clover','chest')
def clovers(K):
    f=Nk(K); K.ink('leaf','#63b14b','leaf',True); K.ink('leaf2','#a9dc8a','leaf',True); K.ink('stem','#4b8a3a','leaf'); K.ink('petal','#fff7f2','petal'); K.ink('pink','#f3c3cf','petal'); y=hang(-.075,.01); o=lambda a:mix(.030,.022,sm(30,120,side(a))); loop(K,f,y,o,.011,None,'stem',80)
    A=np.linspace(0,360,K.n(15,11,15),endpoint=False)
    for i,a in enumerate(A):
        if 60<side(a)<118: continue      # an arm is there
        if i%3==2:
            m=f.M(a,y(a)-.012,o(a)+.030,up=10); K.ball(m@S(1,.92,.9),.040,'petal',12)
            if K.q:
                for j in range(26 if K.q==1 else 60): t=j*2.4; q=math.sqrt((j+.5)/(26 if K.q==1 else 60)); K.ball(m@T(math.cos(t)*q*.036,math.sin(t)*q*.034,.036*math.sqrt(max(0,1-q*q*.92))),.0085,'petal' if j%3 else 'pink',6)
        else: clover(K,f.M(a,y(a)-.012,o(a)+.024,up=6,roll=i*23),.088)
@piece('wombat-key','chest')
def key(K):
    f=Nk(K); K.ink('ribbon','#c9453c','cloth',True); gold(K); y=vhang(-.13,.01,62); loop(K,f,y,.016,.007,.020,'ribbon',80,8)
    m=lie(f,0,-.145,-.46,.004,9)
    for x,z in ((0,.0),(-.036,-.052),(.036,-.052)): ringof(K,m@T(x,-.028+z,.012),.034,.0125,'gold',24,8)
    K.lathe([(.001,-.31),(.015,-.31),(.018,-.30),(.018,-.13),(.026,-.125),(.026,-.108),(.018,-.103),(.018,-.092),(.001,-.09)],m@T(0,0,.012),'gold',16); K.ball(m@T(0,-.312,.012),.020,'gold',12)
    K.box(m@T(.038,-.262,.012),.062,.022,.018,'gold',.004); K.box(m@T(.046,-.215,.012),.078,.022,.018,'gold',.004); K.box(m@T(.062,-.238,.012),.024,.026,.018,'gold',.004)
    ringof(K,m@R('z',-9)@T(0,.022,.008)@R('y',60),.019,.006,'gold',16,6)
@piece('turtle-teacup','head')
def teacup(K):
    f=H(K); K.ink('cup','#6fb7e0','shell',True); K.ink('cup2','#4f97c4','shell',True); K.ink('cream','#fffaf0','shell'); K.ink('tea','#a85f24','glass'); gold(K); K.ink('pink','#f08aa2','petal'); K.ink('leaf','#6fb254','leaf'); K.ink('core','#f7c93b','petal')
    p=f.on(0,0,.0); top=K.b.head.ray_cast(Vector((0,3,-.03)),Vector((0,-1,0)))[0]; m=T(0,top.y-.030,-.035)@R('x',-6)@R('z',-3)
    K.lathe([(.001,.0),(.12,.0),(.150,.010),(.205,.034),(.245,.060),(.251,.068),(.246,.071),(.202,.048),(.145,.028),(.115,.024),(.001,.024)],m,['cream']*3+['cup']*3+['cup']+['cream']*3,44)
    K.lathe([(.246,.066),(.2525,.0695),(.247,.0735)],m,'gold',44)
    c=[(.001,.024),(.085,.024),(.092,.034),(.082,.046),(.105,.066),(.150,.110),(.182,.170),(.198,.240),(.203,.262),(.198,.264),(.188,.240),(.174,.198)]; w=np.array(c[4:8]); w=spline(w,K.n(12,5)); c=c[:4]+[tuple(x) for x in w]+c[8:]; K.lathe(c,m,['cream']*2+['cup2']+['cup']*len(w)+['cup']+['cream']*3,44); K.lathe([(.2025,.254),(.2055,.262),(.199,.2675),(.1945,.262)],m,'gold',40); K.lathe([(.001,.222),(.12,.221),(.184,.223)],m,'tea',32)
    K.tube(ap(m,spline(np.array([[-.190,.222,0],[-.225,.236,0],[-.268,.205,0],[-.262,.150,0],[-.215,.108,0],[-.140,.098,0]]),K.n(16,8))),.0165,'cup',K.n(8,6)); 
    for a,h,r in ((-6,.150,.052),(38,.135,.040),(-46,.142,.042)):
        q=m@R('y',a)@T(0,h,.166)@R('x',-24); K.flower(q,r,'pink',5,.36,k=(5,4)); 
        for s in (1,-1): K.blade(q@R('z',s*118)@T(0,.012,-.006),r*1.15,r*.30,'leaf',.0,.6,.1,k=(5,4))
@piece('turtle-watch','chest')
def watch(K):
    f=Nk(K); K.ink('enamel','#2f9c8d','plastic',True); K.ink('dial','#fffaf0','shell'); K.ink('ink','#3b2f2a','plastic'); gold(K); y=vhang(-.115,.050,74); n=K.n(46,26,70); a=np.linspace(0,360,n,endpoint=False); P=f.on(a,.020,y(a))
    if K.q:
        t=nrm(np.roll(P,-1,0)-np.roll(P,1,0)); up=nrm(P-f.p(a,0*a,y(a)))
        for i in range(n): x=t[i]; z=up[i]-(up[i]@x)*x; z/=np.linalg.norm(z); w=np.cross(z,x); q=np.eye(4); q[:3,:3]=np.c_[x,w,z]; q[:3,3]=P[i]; ringof(K,q@R('x',38 if i%2 else -38),.0215,.0052,'gold',10,5,sq=.62)
    else: K.tube(P,.0095,'gold',5,closed=True)
    m=lie(f,0,-.115,-.30,.026,-4)@T(0,-.105,0); q=m@R('x',90); K.lathe([(.001,-.020),(.075,-.020),(.098,-.008),(.104,.006),(.100,.020),(.088,.026),(.083,.020)],q,['gold']*2+['enamel']*2+['gold']*2,40); K.lathe([(.084,.019),(.001,.019)][::1],q,'dial',40)
    for i in range(12): K.box(m@R('z',30*i)@T(0,.070,.0205),.005 if i%3 else .009,.013 if i%3 else .018,.003,'ink',.001)
    K.box(m@R('z',52)@T(0,.018,.0235),.010,.046,.003,'ink',.001); K.box(m@R('z',-62)@T(0,.027,.0265),.0075,.064,.003,'ink',.001); K.ball(m@T(0,0,.0265),.0078,'gold',8)
    K.lathe([(.001,.100),(.014,.100),(.014,.112),(.020,.114),(.020,.128),(.001,.130)],m,'gold',12); ringof(K,m@T(0,.142,0),.020,.0055,'gold',16,6)
def star(m,K,R1,R2,d,ink,n=5,round_=0):
    a=np.pi/2+np.arange(2*n)*np.pi/n; r=np.where(np.arange(2*n)%2==0,R1,R2); V=np.r_[np.c_[np.cos(a)*r,np.sin(a)*r,0*a],[[0,0,d]],[[0,0,-d*.4]]]; i=np.arange(2*n); j=(i+1)%(2*n); return K.add(ap(m,V),np.r_[np.c_[i,j,np.full(2*n,2*n),np.full(2*n,2*n)],np.c_[j,i,np.full(2*n,2*n+1),np.full(2*n,2*n+1)]],ink,8)
@piece('cockatoo-star','head')
def morningstar(K):
    f=H(K); K.ink('band','#3d5fa8','cloth',True); K.ink('band2','#2f4a86','cloth',True); K.ink('star','#ffd34d','gold'); K.ink('glow','#fff3c4','light'); y=lambda a:mix(.020,-.03,sm(30,150,side(a))); loop(K,f,y,.012,.010,.024,'band',64,10); loop(K,f,lambda a:y(a)+.026,.013,.0055,.0055,'star',64,6); loop(K,f,lambda a:y(a)-.026,.013,.0055,.0055,'star',64,6)
    m=f.M(0,.048,.030,up=6); star(m,K,.128,.050,.030,'star',4); star(m@R('z',45)@T(0,0,-.006),K,.080,.040,.022,'star',4); K.ball(m@T(0,0,.024)@S(1,1,.5),.020,'glow',12)
    for a,r in ((-30,.034),(30,.034),(-54,.024),(54,.024)): star(f.M(a,y(a),.026,up=4),K,r,r*.42,.010,'star',4)
@piece('cockatoo-rollers','head')
def rollers(K):
    f=H(K); K.ink('roll','#ee7fae','plastic',True); K.ink('roll2','#cf5c8d','plastic',True); K.ink('down','#fff4ea','petal'); silver(K)
    for a,y,L,s in ((0,.105,.20,1),(-46,.085,.165,.92),(46,.085,.165,.92)):
        m=f.M(a,y,.052*s,up=48)@R('z',(4 if a==0 else 0)-a*.10)@R('z',90); r=.062*s; h=L/2; prof=[(r*.62,-h+.006),(r*.70,-h),(r,-h),(r*1.06,-h+.008)]
        k=[5,9,15][K.q]
        for i in range(k): z=mix(-h+.014,h-.014,i/(k-1)); prof+=[(r*1.02,z-.004),(r*1.075,z),(r*1.02,z+.004)]
        prof+=[(r*1.06,h-.008),(r,h),(r*.70,h),(r*.62,h-.006)]; K.lathe(prof,m,'roll',22,30); K.lathe([(r*.62,h-.006),(r*.60,0),(r*.62,-h+.006)],m,'roll2',22)
        K.lathe([(r*1.05,-h*.46),(r*1.17,-h*.34),(r*1.22,0),(r*1.17,h*.34),(r*1.05,h*.46)],m,'down',22,60)                 # the feathers wound round it
        a_=np.linspace(-85,265,K.n(20,12))*D; P=np.c_[r*1.27*np.cos(a_),np.full(len(a_),.006),r*1.27*np.sin(a_)]; K.tube(ap(m,P),.0052,'silver',K.n(6,4)); K.ball(m@T(*P[-1]),.010,'silver',8)
@piece('cockatoo-ruff','chest')
def ruff(K):
    f=Nk(K); K.ink('trim','#e2564c','cloth',True); K.ink('lawn','#fffaf4','cloth'); np_=15; n=K.n(np_*14,np_*6,np_*24); y0=lambda a:mix(-.050,-.005,sm(20,150,side(a)))
    # one long strip folded in eights: every fold is a loop that opens outwards
    m=n*1; a=np.arange(m)*360/m; th=a*D*np_; w=.052*np.sin(th); sh=-3.9*np.sin(2*th)
    def row(t,z=0.): e=sm(.0,.5,t); aa=a+sh*e; q=f.r(aa,y0(a)); return f.p(aa,q+mix(.006,.205,t),y0(a)+w*e*mix(.6,1.12,t)+.030*t+.020*t*t)
    ts=[0,.12,.30,.50,.70,.87,.955,1.] if K.q else [0,.40,.93,1.]; V=np.stack([row(t) for t in ts]); k=len(ts); tg=np.roll(V,-1,1)-np.roll(V,1,1); no=nrm(np.cross(tg,np.gradient(V,axis=0))); d=.0055; V=np.concatenate([V+no*d,(V-no*d)[::-1]]).reshape(-1,3); F=grid(2*k,m,True); F=np.r_[F,np.c_[np.arange(m)+(2*k-1)*m,(np.arange(m)+1)%m+(2*k-1)*m,(np.arange(m)+1)%m,np.arange(m)]]
    ik=np.repeat(np.array(['lawn']*(k-2)+['trim']*3+['lawn']*(k-2)+['lawn'],object),m); K.add(V,F,ik,70); loop(K,f,lambda a:y0(a),.008,.018,.026,'trim',56,8)
@piece('koala-moon','chest')
def moon(K):
    f=Nk(K); K.ink('moon','#f7d46a','shell',True); K.ink('cord','#7a6a9e','cloth'); K.ink('line','#7b5a2b','plastic'); K.ink('blush','#f5a98c','petal'); K.ink('star','#fff1c9','pearl'); y=vhang(-.11,.01,66); loop(K,f,y,.018,.0085,None,'cord',80,8)
    L_=lie(f,0,-.125,-.33,.030); m=L_@T(0,-.098,0)@R('z',-14); k=K.n(26,14,70); a=np.linspace(-128,128,k)*D; R1=.112; o=np.c_[-np.cos(a)*R1,np.sin(a)*R1]; b=np.linspace(118,-118,k)*D; i=np.c_[.044-np.cos(b)*.088,np.sin(b)*.088]; e=np.r_[o,i[1:-1]]
    t=np.linspace(-1,1,k); C=(o+i[::-1])/2; w=(np.linalg.norm(o-i[::-1],axis=1)/2+.004)*np.sqrt(np.clip(1-np.abs(t)**9,0,1)); P=np.c_[C,0*t]; tg=nrm(np.gradient(P,axis=0)); K.tube(ap(m,P),np.maximum(w,.002),'moon',K.n(14,8),up=m[:3,2],flat=.62)
    q=m@T(-.082,.004,.030); an=np.linspace(200,340,K.n(9,6))*D; K.tube(ap(q,np.c_[np.cos(an)*.020+.006,np.sin(an)*.016+.020,0*an+.001]),.0036,'line',5); an=np.linspace(215,325,K.n(8,5))*D; K.tube(ap(q,np.c_[np.cos(an)*.018+.018,np.sin(an)*.014-.020,0*an-.003]),.0032,'line',5); K.ball(q@T(-.012,-.010,-.002)@S(1,.8,.4),.0105,'blush',8)
    ringof(K,L_@T(-.010,.012,.0)@R('y',50),.017,.005,'star',14,6); m2=m@R('z',14)@T(.040,-.012,.004); K.tube(ap(m@R('z',14),np.c_[[.040,.040],[.082,.020],[0,.004]]),.0032,'cord',4); star(m2,K,.036,.017,.013,'star'); star(m2@R('y',180),K,.036,.017,.013,'star')
@piece('koala-pillow','chest')
def pillow(K):
    f=Nk(K); K.ink('pill','#7f93d6','cloth',True); K.ink('pipe','#5a6db4','cloth',True); K.ink('dots','#fff6da','cloth'); g=24; a=np.linspace(g,360-g,K.n(52,28,130)); s=side(a); e=np.minimum(a-g,360-g-a); r=np.where(e<26,np.sqrt(np.clip(1-(1-e/26)**2,0.0,1)),1.)*mix(.112,.128,sm(40,110,s)); r=np.maximum(r,.012); y=mix(-.055,.030,sm(20,130,s)); P=f.on(a,.0,y); out=nrm(P-f.p(a,0*a,y)); P=P+out*(r*.80)[:,None]
    # the head rests in it: flat inside, full outside
    K.tube(P,r,'pill',K.n(18,10),up=out,flat=.86,soft=80)
    for sgn in (1,):
        q=P+out*(r*.88)[:,None]; K.tube(q,.0095,'pipe',K.n(6,4))
    n=K.n(20,0,20)
    if K.q:
        rnd=np.random.default_rng(2)
        for i in range(26): k=int(mix(7,len(a)-8,i/25)); an=(70 if i%2 else -62)*D if i%3 else 12*D; up=np.cross(nrm(np.gradient(P,axis=0))[k],out[k]); d=nrm(out[k]*np.cos(an)*.86+up*np.sin(an)); c=P[k]+out[k]*np.cos(an)*r[k]*.86+up*np.sin(an)*r[k]; m=np.eye(4); z=d; x=nrm(np.cross([0,1,.01],z)); m[:3,:3]=np.c_[x,np.cross(z,x),z]; m[:3,3]=c+z*.002; star(m@R('z',i*31),K,.017,.0085,.0035,'dots')
    for sg,k in ((1,3),(-1,-4)): c=P[k]
    a2=np.linspace(-g-3,g+3,K.n(14,8)); K.tube(f.on(a2,.055+.022*np.cos(a2*D*3),-.060+0*a2),.018,'pipe',K.n(8,6),up=[0,0,1.],flat=.35); K.ball(T(*f.on(0,.086,-.060))@S(1,1,.5),.022,'dots',12)
def ell(p,c,r,m=None): q=(p-np.array(c)); q=q @ np.linalg.inv(np.array(m)).T if m is not None else q; r=np.array(r,float); k=np.linalg.norm(q/r,axis=1); return (k-1)*np.min(r)*np.where(k>0,1,1)
def melt(k,*d):
    o=d[0]
    for e in d[1:]: h=np.clip(.5+.5*(o-e)/k,0,1); o=o*(1-h)+e*h-k*h*(1-h)
    return o
@piece('platypus-duck','head')
def duck(K):
    f=H(K); K.ink('duck','#f8cd35','rubber',True); K.ink('wing','#eab21f','rubber',True); K.ink('beak','#ef7d2b','rubber'); K.ink('black','#1c1a20','plastic'); K.ink('white','#ffffff','plastic'); t=K.b.head.ray_cast(Vector((0,3,0.02)),Vector((0,-1,0)))[0]; m=T(.0,t.y+.075,.0)@R('y',24)@R('x',4)
    fn=lambda p:melt(.055,ell(p,(0,0,0),(.150,.105,.185)),ell(p,(0,.055,-.175),(.050,.052,.060)),melt(.045,ell(p,(0,.180,.085),(.098,.095,.098)),ell(p,(0,.085,.075),(.075,.075,.075)))); fn2=lambda p:np.maximum(fn(p),-(p[:,1]+.088)); K.field(fn2,(-.17,-.12,-.26),(.17,.30,.21),.0125,'duck',m=m)
    for s in (1,-1): K.field(lambda p:melt(.03,ell(p,(s*.138,.014,-.020),(.028,.052,.088)),ell(p,(s*.122,.045,-.105),(.024,.028,.050))),(min(s*.08,s*.18),-.06,-.18),(max(s*.08,s*.18),.10,.08),.011,'wing',m=m); q=m@T(s*.047,.205,.1575); K.ball(q@R('y',s*24)@S(1,1.15,.5),.020,'black',10); K.ball(q@R('y',s*24)@T(-.005,.008,.009),.0062,'white',6)
    K.field(lambda p:melt(.012,ell(p,(0,.171,.196),(.050,.014,.048)),ell(p,(0,.150,.186),(.038,.010,.036))),(-.06,.13,.13),(.06,.20,.26),.008,'beak',m=m)
@piece('platypus-stones','chest')
def stones(K):
    f=Nk(K); K.ink('cord','#8a5a34','cloth',True); C=['#b4c6cf','#efe4d2','#94adc0','#e0cba9','#c6d3d0']; [K.ink('s%d'%i,c,'stone') for i,c in enumerate(C)]; K.ink('vein','#f4efe6','stone'); y=hang(-.085,.012); o=.022; loop(K,f,y,o,.0095,None,'cord',80,8)
    for i,(a,w,h,d) in enumerate(((-39,.050,.042,.030),(-20.5,.058,.049,.028),(0,.068,.058,.032),(20.5,.057,.050,.028),(39,.049,.041,.030))):
        m=f.M(a,y(a)-.010,o+d*.55,up=-4,roll=(-1)**i*10); rn=np.random.default_rng(i); w3=rn.uniform(-.1,.1,3)
        K.field(lambda p:(np.linalg.norm(p/np.array([w,h,d]),axis=1)*(1+.05*np.sin(p[:,0]/w*2.2+i)+.04*np.sin(p[:,1]/h*2.7+2*i))-1)*d,(-w*1.15,-h*1.15,-d*1.15),(w*1.15,h*1.15,d*1.15),[.011,.010,.010][K.q],'s%d'%i,m=m)
        if i in(0,2,4): an=np.linspace(-62,62,K.n(9,5))*D; x=np.sin(an)*w*.93; z=np.sqrt(np.clip(1-(x/w)**2-(.25)**2,0,1))*d*1.0; K.tube(ap(m,np.c_[x,h*.25+.25*x*(-1)**i,z]),.0042,'vein',4)
        for s in (1,-1): an=np.linspace(0,360,K.n(12,7),endpoint=False)*D; K.tube(ap(m,np.c_[np.full(len(an),s*w*.86)+0*an,np.cos(an)*h*.60,np.sin(an)*d*.62]),.0050,'cord',5,closed=True)
    for a in (-30,-10.3,10.3,30,-49,49): K.ball(T(*f.on(a,o+.004,y(a))),.0155,'cord',8)
@piece('platypus-whistle','chest')
def whistle(K):
    f=Nk(K); K.ink('lany','#e0493b','cloth',True); K.ink('lany2','#fff4e8','cloth'); K.ink('body','#f29a2e','plastic'); silver(K); K.ink('dark','#3a2a22','plastic'); y=vhang(-.135,.012,64); loop(K,f,y,.016,.006,.017,'lany',84,8,stripe=lambda u:'lany2' if int(u*42)%6==5 else 'lany')
    L_=lie(f,0,-.14,-.30,.050); m=L_@T(0,-.085,0)@R('z',-24)@R('y',28); K.lathe([(.001,-.036),(.050,-.036),(.058,-.029),(.058,.029),(.050,.036),(.001,.036)],m@R('x',90),'body',32); K.box(m@T(-.066,.036,0),.110,.040,.060,'body',.010); K.box(m@T(-.120,.036,0),.022,.028,.050,'silver',.006); K.box(m@T(-.030,.0585,0),.030,.006,.046,'dark',.002); K.lathe([(.001,.0365),(.026,.0365),(.026,.039),(.001,.040)],m@R('x',90),'silver',20)
    ringof(K,m@T(.050,.046,0),.018,.0055,'silver',16,6); K.lathe([(.010,-.020),(.016,-.018),(.016,.012),(.010,.016)],L_@T(0,.004,-.030),'silver',12); ringof(K,L_@T(.012,-.026,-.018)@R('y',70),.017,.0050,'silver',14,6)
@piece('kookaburra-tophat','head')
def tophat(K):
    f=H(K); K.crest=.30; K.ink('band','#d8453a','cloth',True); K.ink('felt','#34313d','cloth'); K.ink('felt2','#4a4554','cloth'); K.ink('petal','#fffaf0','petal'); K.ink('core','#f7c93b','petal'); m=T(.040,crown(K,.05,.09)-.082,.088)@R('z',-8)@R('x',-7)@S(1.40,1.20,1.40)
    K.lathe([(.001,.0),(.17,-.004),(.255,-.010),(.315,.006),(.336,.030),(.338,.042),(.326,.044),(.300,.026),(.250,.012),(.205,.010),(.198,.018)],m,['felt2']*3+['felt']*7,52); K.lathe([(.199,.012),(.2045,.016),(.2005,.082),(.196,.086)],m,'band',52); K.lathe([(.196,.080),(.191,.15),(.192,.22),(.204,.30),(.217,.345),(.219,.355),(.212,.364),(.198,.362),(.14,.355),(.001,.354)],m,'felt',52)
    q=m@R('y',38)@T(0,.080,.208); K.flower(q,.064,'petal',8,.20,cr=.30,k=(6,4)); q=q@R('z',0)
    for s_ in (1,-1): K.blade(m@R('y',38+s_*17)@T(0,.045,.206)@R('z',-s_*70),.075,.022,'core',.0,.6,.1,k=(5,4)) if 0 else None
@piece('kookaburra-partyhat','head')
def partyhat(K):
    f=H(K); K.crest=.30; K.ink('hat','#4aa3df','paper',True); K.ink('stripe','#ffd54a','paper'); K.ink('dot','#f4695c','paper'); K.ink('pom','#fff1d6','cloth'); K.ink('pom2','#ffd54a','cloth'); m=T(-.045,crown(K,-.04,.06)-.050,.055)@R('z',9)@R('x',-9); h,r0=.50,.225; n=K.n(48,24,120); k=K.n(24,12,64)
    # the lines of the model run along the stripes, so their edges are clean
    t=np.linspace(0,1,k+1); a=np.arange(n)*2*np.pi/n; A_=a[None]+t[:,None]*2.6; V=np.stack([np.sin(A_)*(1-t[:,None]*.985)*r0,np.repeat((t*h)[:,None],n,1),np.cos(A_)*(1-t[:,None]*.985)*r0],-1).reshape(-1,3); ik=np.tile(np.where((np.arange(n)*4//n*1.+(np.arange(n)*4/n%1)>=0)&((np.arange(n)*4/n)%1<.34),'stripe','hat').astype(object),k); K.add(ap(m,V),grid(k+1,n,True),ik,60); K.lathe([(r0*.985,.006),(r0*.99,-.008),(r0*1.03,-.010),(r0*1.045,.004),(r0*1.02,.020),(r0*.97,.022)],m,'dot',48)
    c=m@T(0,h+.012,0); rn=np.random.default_rng(1); q_=[14,40,110][K.q]
    for i in range(q_): z=1-2*(i+.5)/q_; an=i*2.39996; d=np.array([math.sqrt(1-z*z)*math.cos(an),z,math.sqrt(1-z*z)*math.sin(an)]); x=nrm(np.cross([.3,1,.1],d)); q=c @ np.block([[np.c_[x,d,np.cross(x,d)],np.zeros((3,1))],[0,0,0,1]]); K.blade(q,.084*rn.uniform(.85,1.1),.018,'pom' if i%3 else 'pom2',.0,.4,.0,.6,(3,3))
@piece('kangaroo-laurel','head')
def laurel(K):
    f=H(K); K.ink('leaf','#8fae45','leaf',True); K.ink('leaf2','#6f9136','leaf',True); K.ink('stem','#7a6a34','wood'); gold(K); y=lambda a:mix(.052,.012,sm(20,120,side(a)))
    for s in (1,-1):
        a=np.linspace(9,172,K.n(36,18)); K.tube(f.on(s*a,.014,y(a)),np.linspace(.006,.011,len(a)),'stem',K.n(6,4)); L=np.linspace(12,160,K.n(12,9,12))
        for i,b in enumerate(L):
            k=mix(.75,1.05,min(1,i/4)); ear=60<b<112; m=f.M(s*b,y(b),.018,up=8)
            K.blade(m@R('z',s*(90-(28 if not ear else 14)))@R('x',14),.150*k,.031*k,'leaf' if i%2 else 'leaf2',.012,.65,.25,.16,(7,5)); K.blade(m@R('z',s*(90+(32 if not ear else 30)))@R('x',12),.135*k,.029*k,'leaf2' if i%2 else 'leaf',.012,.65,.25,.16,(7,5))
            if i%3==1: K.ball(T(*f.on(s*(b+5),.032,y(b)+.004)),.0135,'gold',10)
@piece('kangaroo-towel','chest')
def towel(K):
    f=Nk(K,ymin=-.55); K.ink('stripe','#3f8fd6','knit',True); K.ink('towel','#fffaf2','knit'); st=lambda u:'stripe' if .80<u<.835 or .855<u<.925 or .945<u<.965 else 'towel'
    for s in (1,-1): strap(K,f,[(181*s,.052),(140*s,.055),(100*s,.036),(68*s,-.025),(45*s,-.13),(36*s,-.23),(33*s,-.33)],.135,.022,'towel',.010,46,6,stripes=st,taper=lambda t:mix(.86,1.12,sm(.35,.8,t)))
@piece('magpie-helmet','head')
def helmet(K):
    f=H(K); K.ink('shell','#36a3d9','plastic',True); K.ink('shell2','#2580b3','plastic',True); K.ink('dark','#2b2f38','rubber'); K.ink('foam','#4a505c','rubber'); K.ink('strap','#343842','cloth'); [K.ink('z%d'%i,c,'plastic') for i,c in enumerate(('#fff8ea','#ffd54a','#f4695c'))]
    n=K.n(72,30,200); y0=lambda a:mix(.030,-.075,sm(30,140,side(a))); r0=lambda a:f.r(a,np.clip(y0(a),-.1,.1)); Hh=.335; rb=lambda a:np.maximum(r0(a),mix(.30,.335,sm(60,150,side(a))))
    ts=np.linspace(0,1,K.n(14,7,44)); u=np.arange(n)*360/n
    def P(t): k=np.cos(t*np.pi/2)**.72; return f.p(u,np.maximum((rb(u)+.045)*k,0),y0(u)+(Hh-y0(u))*np.sin(t*np.pi/2)**.95)
    rows=[(P(t),) for t in ts]; V=np.concatenate([r[0] for r in rows]); F=grid(len(ts),n,True); K.add(V,F,'shell',70); dome=BVHTree.FromPolygons(V.tolist(),F.tolist())
    def onto(x,z):      # a place on the dome, seen from its middle
        c=f.p(0,0,0); d=nrm(np.stack([x,np.full_like(x,.30),z],-1)@f.R.T); o=[dome.ray_cast(Vector(c+q*1.2),Vector(-q),1.2) for q in d.reshape(-1,3)]; return np.array([h[0][:] for h in o]).reshape(d.shape),d
    e=K.n(28,14,60); w=np.arange(e)*2*np.pi/e
    for x0,za,zb,hw in ((0,.60,.05,.042),(.16,.50,.0,.040),(-.16,.50,.0,.040),(0,-.12,-.55,.042),(.16,-.17,-.50,.040),(-.16,-.17,-.50,.040)):      # the air holes, with a rim
        zc,zh=(za+zb)/2,(za-zb)/2; sx=np.sign(np.cos(w))*np.abs(np.cos(w))**.8*hw; sz=np.sign(np.sin(w))*np.abs(np.sin(w))**.55*zh; rr=[onto(x0+sx*q,zc+sz*q) for q in (1,.75,.45,.02)]; K.add(np.concatenate([p+d*.006 for p,d in rr]),grid(4,e,True),'dark',80); K.tube(rr[0][0]+rr[0][1]*.003,.0085,'shell2',K.n(6,4),closed=True)
    K.rows([(lambda u_:f.p(u_*360,rb(u_*360)+.004,y0(u_*360)-.006),'foam'),(lambda u_:f.p(u_*360,rb(u_*360)+.036,y0(u_*360)-.014),'foam'),(lambda u_:f.p(u_*360,rb(u_*360)+.047,y0(u_*360)-.004),'foam'),(lambda u_:f.p(u_*360,rb(u_*360)+.045,y0(u_*360)+.004),'foam')],n)
    for i,(a,t,L,b) in enumerate(((13,.42,.20,20),(-40,.46,.19,-30),(46,.44,.18,40),(-13,.72,.22,-10),(100,.52,.17,60),(-96,.50,.18,-60),(165,.55,.19,10),(28,.78,.20,25))):      # what people do against magpies in spring
        p=P(t)[int(round(((a%360)/360)*n))%n]; c=f.p(0,0,.02); d=nrm(p-c); s=nrm(np.cross(d,[.2,0,1])); q=np.array([p-d*.02,p+d*L*.5+s*.010*np.sign(b),p+d*L*.93+s*(.03+abs(b)*.0009)*np.sign(b)]); C=spline(q,K.n(9,5,24)); K.tube(C,np.linspace(.0125,.0080,len(C)),'z%d'%(i%3),K.n(6,4),flat=.45); K.box(T(*(p+d*.008)),.028,.022,.028,'z%d'%(i%3),.004)
@piece('magpie-spoon','chest')
def spoon(K):
    f=Nk(K); K.ink('ribbon','#2f8fa8','cloth',True); silver(K); K.ink('silver2','#aab3bd','silver'); fc=K.b.kind=='face'; y=vhang(-.075 if fc else -.11,.0,62); loop(K,f,y,.022,.0065,.018,'ribbon',80,8)
    m=lie(f,0,-.09,-.46,.022,7)@T(0,-.030,0) if not fc else lie(f,0,-.055,-.30,.022,7)@T(0,-.020,0)@S(.66); n=K.n(30,14,90); k=K.n(16,10,44); t=np.linspace(0,1,n); W=np.interp(t,[0,.03,.10,.16,.22,.50,.60,.66,.74,.84,.93,.985,1.],[.010,.022,.026,.020,.013,.010,.013,.030,.052,.060,.050,.020,.002]); W=ni.gaussian_filter1d(W,n/60.,mode='nearest'); Y=.055-t*.375; b=sm(.62,.74,t); dep=lambda x:-.018*b[:,None]*np.clip(1-x**2,0,1)*np.sin(np.pi*np.clip((t-.60)/.40,0,1))[:,None]**.7; x=np.linspace(-1,1,k); X=x[None]*W[:,None]; bow=.012*np.sin(t*np.pi)[:,None]; fr=np.stack([X,np.repeat(Y[:,None],k,1),dep(x[None])+bow+.0055],-1); ba=np.stack([X,np.repeat(Y[:,None],k,1),dep(x[None])+bow-.0055],-1)[:,::-1]; V=np.concatenate([fr,ba],1); K.add(ap(m,V.reshape(-1,3)),grid(n,2*k,True)[:,::-1],'silver',60)
    q=m@T(0,.012,.012)
    for s in (1,-1): K.blade(q@R('z',s*-72)@R('x',-14),.088,.034,'ribbon',.018,-.2,.35,.30,(8,6)); K.blade(q@R('z',s*-152)@R('x',-6),.115,.019,'ribbon',.006,.1,.2,.22,(7,5))
    K.ball(q@T(0,0,.008)@S(1,1,.7),.021,'ribbon',12)

import importlib; [importlib.import_module(m) for m in ('pieces_body','pieces_ear','pieces_twin','pieces_wally')]      # the other two places
