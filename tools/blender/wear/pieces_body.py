"""pieces_body.py : what is worn on the body. Cloth is the body's own skin, cut out and pushed out a little, so it bends with whoever wears it."""
from pieces import *
import pieces as _p
# where each one's own neck piece ends and the legs begin: neck line, hem, arms
def skin(K,tail=False):
    """the body's skin to cut from; the tail is left out, how much a point belongs to an arm is evened out"""
    M=K.skin(); b=K.b; F=M['F']
    if b.kind!='face':
        t=(M['W']*np.array([x.startswith('tail') for x in b.bones])[M['J']]).sum(1)
        if not tail and (t>.5).sum()>10: F=F[(t[F].mean(1)<.45)]; M=tidy(dict(M,F=F))
    from scipy.sparse import coo_matrix,diags
    F=M['F']; n=len(M['V']); e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); A=coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr(); A.data[:]=1; A=diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A; a=M['arm'].copy()
    for _ in range(4): a=.5*a+.5*(A@a)
    M['arm']=a; return M
def cuts(M,*fs):
    """cuts along each line by itself, so corners stay corners"""
    k=M.get('kept')
    for f in fs: M=cut(M,f(M['V'],M))
    return dict(M,kept=True) if k else M
def split(M,*gs):
    """new points along the lines g = 0, nothing taken away. A light model's cloth is made light before its first line is cut in: done after (wear), the
    lines of two colours went ragged (29 Dec 2026: the builder's vest, the wetsuit, the sailor's collar)"""
    kept=M.get('kept')
    if LITE[0] and not kept:
        kept=True
        if len(M['F'])>1300: M=lighten(M,1300)
    for g in gs:
        v=g(M['V'],M); P,Q=cut(M,v),cut(M,-v); n=len(P['V']); o={k:np.concatenate([P[k],Q[k]+n if k=='F' else Q[k]]) for k in P}; k=np.round(o['V']*1e5).astype(np.int64); _,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); o={q:(inv[v_] if q=='F' else v_ if q=='ink' else v_[ix]) for q,v_ in o.items()}; F=o['F']; ok=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2]); o['F']=F[ok]
        if 'ink' in o: o['ink']=o['ink'][ok]
        M=o
    return dict(M,kept=True) if kept else M
def tint(M,where,ink):
    """a colour for the faces whose middle is where(points) says"""
    M=dict(M,ink=(M['ink'].copy() if 'ink' in M else np.full(len(M['F']),ink,object))); M['ink'][where(M['V'][M['F']].mean(1))]=ink; return M
at=lambda h:(lambda V,M:V[:,1]-h)
def bands(M,ink,hs,w):
    """level bands of colour, each 2w high"""
    M=split(M,*[at(h+s*w) for h in hs for s in (1,-1)]); return tint(M,lambda c:np.min([np.abs(c[:,1]-h) for h in hs],axis=0)<w,ink)
def plain(M,ink): return dict(M,ink=np.full(len(M['F']),ink,object))
def armhole(t): return lambda V,M:(t-M['arm'])*.3
def under(K,scoop=0.,w=.2,neck=None,up=.7): nl=NL[K.b.n] if neck is None else neck; up=0 if up<.5 and K.b.kind=='face' else up; return lambda V,M:nl+up*np.clip(M['arm']-.1,0,1)-scoop*np.exp(-(V[:,0]/w)**2)*(V[:,2]>Z0[K.b.n])-V[:,1]
def trim(K,p,r,ink,keep=None,out=.0,k=6,step=.03,flat=1.,soft=1.):
    """a cord along the edges of a worn cloth; keep(points) -> which edges get one"""
    U,E=p['edge']; q=np.round(U*1e4).astype(np.int64); _,ix,inv=np.unique(q,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); P=U[ix]; E=inv[E]; E=E[E[:,0]!=E[:,1]]
    if keep is not None: E=E[keep(P[E].mean(1))]
    nx={}; 
    for a,b in E: nx.setdefault(a,[]).append(b)
    has=set(E[:,1].tolist()); starts=[a for a in nx if a not in has]+list(nx); used=set(); 
    for a in starts:
        if not nx.get(a): continue
        c=[a]
        while nx.get(c[-1]): c.append(nx[c[-1]].pop())
        L=P[c]; closed=c[0]==c[-1]; d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]
        if d[-1]<.05: continue
        n=max(6,int(d[-1]/(step*[1.9,1.,.4][K.q]))); u=np.linspace(0,d[-1],n,endpoint=not closed); L=np.stack([np.interp(u,d,L[:,i]) for i in range(3)],1); L=ni.gaussian_filter1d(L,soft,axis=0,mode='wrap' if closed else 'nearest'); K.tube(L,r,ink,K.n(k,4),closed=closed,flat=flat)
def cord(K,h,r,ink,out=.012,n=64):
    """a round collar at height h: one even ring just outside the neck, over whatever the shoulders do"""
    a=np.linspace(-np.pi,np.pi,K.n(n,n//2),endpoint=False); L=[]
    for t in a:
        d=Vector((math.sin(t),0,math.cos(t))); q=K.b.body.ray_cast(Vector((0,h,0))+d*2,-d)[0]; L.append(math.hypot(q.x,q.z) if q else np.nan)
    L=np.array(L); g=np.isfinite(L); L=np.interp(a,a[g],L[g]); L=ni.gaussian_filter1d(np.minimum(L,np.median(L)*1.25),2.,mode='wrap')+out; K.tube(np.c_[np.sin(a)*L,0*a+h,np.cos(a)*L],r,ink,K.n(8,5),closed=True)
def Ft(K,x,y,out=0.,roll=0.,up=None,back=False,e=.035):
    """a place on the front of the body: +z looks away from it, +y up"""
    s=-1 if back else 1; z=[]
    if K.b.kind=='face': y=max(y,K.b.P[:,1].min()+.06)      # the picture's body ends below its edge
    for dx,dy in ((0,0),(e,0),(-e,0),(0,e),(0,-e)):
        h=K.b.body.ray_cast(Vector((x+dx,y+dy,2*s)),Vector((0,0,-s)))[0]; z.append(h.z if h else np.nan)
    z=np.array(z); z=np.where(np.isnan(z),np.nanmean(z),z); n=nrm(np.array([-(z[1]-z[2])/(2*e),-(z[3]-z[4])/(2*e),1.])*s) if s>0 else nrm(np.array([(z[1]-z[2])/(2*e),(z[3]-z[4])/(2*e),-1.])); yv=nrm(np.array([0,1,0])-n[1]*n); m=np.eye(4); m[:3,:3]=np.c_[np.cross(yv,n),yv,n]; m[:3,3]=np.array([x,y,z[0]])+n*out; return m@R('z',roll)
class on:
    """what is added inside follows the skin at one point, all of it together"""
    def __init__(s,K,m): s.K=K; s.p=(m[:3,3] if np.shape(m)==(4,4) else np.asarray(m,float))
    def __enter__(s): s.K.anchor=s.p
    def __exit__(s,*a): s.K.anchor=None
def button(K,m,r,ink,rim=None,holes=None):
    with on(K,m):
        K.lathe([(.001,-.004),(r*.92,-.004),(r,.002),(r*.96,.009),(r*.78,.010),(r*.70,.006),(.001,.006)],m@R('x',90),ink if rim is None else [ink,rim,rim,rim,ink,ink],14)
        if holes and K.q: [K.ball(m@T(a*r*.26,b*r*.26,.007),r*.13,holes,6) for a in (1,-1) for b in (1,-1)]
def AX(V,z0=0.): return np.degrees(np.arctan2(V[:,0],V[:,2]-z0))
low=lambda *f:np.minimum.reduce(f)
NL=dict(finn=.86,wommy=.93,lumi=.98,sunny=.70,koda=.93,paddy=1.0,kiki=.95,roo=1.0,wally=.818,maggie=1.18)      # cloth starts here, under what is worn round the neck
Z0=dict(finn=.02,wommy=0,lumi=0,sunny=0,koda=0,paddy=0,kiki=.1,roo=0,wally=0,maggie=.08)
def torso(K,hem,arm=.30,neck=None,scoop=0.,w=.2,legs=None):
    """a sleeveless top: from the hem up to the neck line, which dips by scoop in front"""
    nl=NL[K.b.n] if neck is None else neck
    def f(V,M): top=nl-scoop*np.exp(-(V[:,0]/w)**2)*(V[:,2]>Z0[K.b.n]); return low(top-V[:,1],V[:,1]-hem,(arm-M['arm'])*.3)
    return f
def front(x0,x1=None): return lambda V,M:np.where(V[:,2]>0,np.abs(V[:,0])-x0,1.)

@piece('dolphin-net','skin')
def net(K):
    """a fisher's net, carried over the shoulder like a bag, with the morning's catch in it"""
    fc=K.b.kind=='face'; K.ink('net','#4fbfa8','knit',True); K.ink('rope','#e8c98f','straw'); K.ink('rope2','#cfa765','straw'); K.ink('cork','#e08a4c','wood'); [K.ink(n,c,'shell') for n,c in (('f0','#ffb347'),('f1','#ff7f6b'),('f2','#ffe07a'),('fin0','#f0912a'),('fin1','#e4604c'),('fin2','#efc23f'))]; K.ink('eye','#2a2f3c','plastic'); K.ink('wh','#ffffff','plastic')
    y_=.56 if not fc else .705; m=Ft(K,.03,y_,.112,-5); F_=Nk(K); q=lambda x,y,o=.017:Ft(K,x,y,o)[:3,3]; e=lambda s:ap(m,np.array([[s*.060,.150,.0]]))[0]
    L=np.array([e(-1),q(-.115,y_+.215,.030),q(-.175,.865),F_.on(-66,.016,-.01),F_.on(-104,.016,.035),F_.on(-145,.016,.045),F_.on(180,.016,.045),F_.on(145,.016,.045),F_.on(104,.016,.035),F_.on(66,.016,-.01),q(.175,.865),q(.130,y_+.215,.030),e(1)]); P=spline(L,K.n(64,32,180)); K.tube(P,.0165,'rope',K.n(8,5),stripe=lambda u:'rope2' if int(u*46)%2 else 'rope')
    with on(K,m):
        R_=.160; ry=lambda t:R_*(.30+.78*np.sin(np.pi*np.clip(t,0,1)**.62))      # t 0 at the mouth .. 1 at the bottom
        Y=lambda t:.145-.300*t
        def at_(a,t): a,t=np.broadcast_arrays(np.asarray(a,float),np.asarray(t,float)); r=np.where(t<1,ry(t)*np.sqrt(np.clip(1-np.clip((t-.72)/.28,0,1)**2,0,1)),0); return np.stack([np.sin(a*D)*r,Y(t),np.cos(a*D)*r*.62],-1)
        N=10; k=K.n(15,8,36)
        for i in range(N):
            for s in (1,-1): t=np.linspace(.0,.985,k); K.tube(ap(m,at_(i*360/N+s*t*125,t)),.0060,'net',K.n(5,3,8))
        a=np.linspace(0,360,K.n(26,14,60),endpoint=False); K.tube(ap(m,at_(a,.0)),.0135,'rope',K.n(7,4),closed=True)
        for i in range(5): K.ball(m@T(*at_(np.array([-72+i*36.]),np.array([.0]))[0])@S(1,1.25,1),.0225,'cork',K.n(10,7))
        for i,(x,y,z,r,c) in enumerate(((-.050,-.040,.028,24,0),(.046,-.062,.030,152,1),(.004,.034,.026,-12,2),(-.030,-.108,.012,-20,1),(.050,.026,-.005,70,0))):      # little fish
            g=m@T(x,y,z)@R('z',r); K.ball(g@S(1.45,.86,.62),.050,'f%d'%c,K.n(14,9)); [K.blade(g@T(-.052,0,0)@R('z',90+q),.050,.017,'fin%d'%c,.002,.0,.0,.4,(5,4)) for q in (-26,26)]; K.blade(g@T(.0,.030,0)@R('z',20),.028,.014,'fin%d'%c,.002,.0,.0,.4,(4,3))
            K.ball(g@T(.032,.010,.0215),.0098,'wh',7); K.ball(g@T(.034,.010,.0285),.0058,'eye',6)

@piece('dolphin-lifevest','skin')
def lifevest(K):
    K.ink('vest','#ff8a34','cloth',True); K.ink('vest2','#e8701f','cloth',True); K.ink('belt','#33435c','cloth'); K.ink('buckle','#f3f5f7','plastic'); K.ink('tape','#e9eef2','silver'); M=cuts(skin(K),under(K,.10,.10,.885,.2),at(.40),armhole(.22)); M=relax(M,3); M=split(M,*[at(h+d) for h in (.52,.64,.76) for d in (-.03,0,.03)])
    seam=lambda V:np.minimum.reduce([np.abs(V[:,1]-h) for h in (.52,.64,.76)]); K.thick=.040; puff=lambda V,M:.024+(.022-.010*sm(.72,.78,V[:,1]))*sm(.0,.03,seam(V))
    p=wear(K,M,puff,'vest','vest2'); trim(K,p,.011,'vest2',step=.028)
    hh=lambda h:.046
    for h in (.52,.64) if K.b.kind!='face' else (): 
        a=np.linspace(-172,172,K.n(56,26,140)); f=K.b.frame('body',[0,h,.02],0); K.tube(f.on(np.linspace(0,360,K.n(60,30,150),endpoint=False),hh(h),0*np.linspace(0,360,K.n(60,30,150),endpoint=False)),.021,'belt',K.n(8,5),closed=True,up=nrm(f.on(np.linspace(0,360,K.n(60,30,150),endpoint=False),.05,0.)-np.array([0,h,.02])),flat=.35)
        m=f.M(0,0.,.056); 
        with on(K,m): K.box(m,.092,.052,.018,'buckle',.010); K.box(m@T(0,0,.010),.030,.034,.012,'belt',.006)
    K.tube(np.array([Ft(K,0,y,.044 if min(abs(y-h) for h in (.52,.64,.76))>.02 else .034)[:3,3] for y in np.linspace(.775,.405,K.n(18,9,50))]),.0085,'vest2',K.n(6,4))
    for s in (1,-1):
        m=Ft(K,s*.135,.80,.052)
        with on(K,m): K.box(m,.075,.026,.006,'tape',.003)

def dome_pocket(K,M,f,off,ink,hem=None,tr=None,r=.006):
    p=wear(K,relax(cut(M,f),1),off,ink,hem); 
    if tr: trim(K,p,r,tr,step=.022)
    return p
@piece('wombat-dungarees','skin')
def dungarees(K):
    K.ink('denim','#5b86c4','cloth',True); K.ink('denim2','#4a71aa','cloth',True); K.ink('stitch','#f1b45c','straw'); gold(K); K.ink('biscuit','#e0a45c','straw'); K.ink('choc','#6b4128','wood'); S0=skin(K); 
    def f(V,M):
        x=np.abs(V[:,0]); fr=V[:,2]>0; bib=low(.215-x+.0*V[:,1],.80-V[:,1]); bibb=low(.17-x,.70-V[:,1]); pants=.545-V[:,1]; return low(np.maximum(pants,np.where(fr,bib,bibb)),V[:,1]-.155,(.25-M['arm'])*.3)
    g=lambda V,M:(lambda x,fr:np.where(V[:,1]<.545,1.,np.where(fr,low(.215-x,.80-V[:,1]),low(.17-x,.70-V[:,1]))))(np.abs(V[:,0]),V[:,2]>0); M=split(S0,at(.545)); bad=M['V'][M['F']].mean(1); x_=np.abs(bad[:,0]); M=split(M,lambda V,M:np.abs(V[:,0])-np.where(V[:,2]>0,.215,.17),lambda V,M:V[:,1]-np.where(V[:,2]>0,.80,.70)); c=M['V'][M['F']].mean(1); x_=np.abs(c[:,0]); fr=c[:,2]>0; ok=(c[:,1]<.545)|np.where(fr,(x_<.215)&(c[:,1]<.80),(x_<.17)&(c[:,1]<.70)); M=tidy(dict(M,F=M['F'][ok])); M=relax(cuts(M,at(.155),armhole(.25)),2); p=wear(K,M,.017,'denim','denim2'); trim(K,p,.0085,'denim2',step=.026)
    for s in (1,-1):      # straps, over the shoulder and crossed a little behind
        pts=[Ft(K,s*.165,.775,.030)[:3,3],Ft(K,s*.180,.86,.024)[:3,3]]+[None]; F_=K.b.frame('body' if K.b.kind=='face' else 'neck',[0,.80,0],0); A=[(s*24,.0),(s*27,.075),(s*30,.135),(s*33,.19),(s*37,.25)] if K.b.kind=='face' else [(s*24,.0),(s*27,.075),(s*32,.150),(s*52,.205),(s*98,.232),(s*142,.15),(s*160,.0),(s*166,-.11)]; strap(K,F_,A,.070,.012,'denim',.020,34,3,over=True)
        m=Ft(K,s*.168,.775,.034); button(K,m,.027,'gold')
    fp=lambda V,M:np.where(V[:,2]>0,low(.125-np.abs(V[:,0]),.70-V[:,1],V[:,1]-.565+.0*V[:,0]),-1.); dome_pocket(K,S0,fp(S0['V'],S0),.029,'denim2','denim','stitch',.0045)
    m=Ft(K,.045,.700,.022,-14)
    with on(K,m): K.lathe([(.001,-.010),(.055,-.010),(.062,-.004),(.062,.004),(.055,.010),(.001,.011)],m@R('x',90),'biscuit',18); [K.ball(m@T(x,y,.010),.010,'choc',6) for x,y in ((.02,.03),(-.028,.028),(.0,.045))]
    for h in (.545,): pass

@piece('wombat-builder','skin')
def builder(K):
    K.ink('vest','#f6e04a','cloth',True); K.ink('vest2','#e3c92f','cloth',True); K.ink('tape','#dfe6ec','silver'); K.ink('orange','#f58233','cloth'); S0=skin(K); o=lambda V,M:np.where(V[:,2]>0,np.abs(V[:,0])-mix(.055,.13,sm(.55,.93,V[:,1])),1.); M=relax(cuts(S0,under(K,0,.2,.935,.2),at(.36),armhole(.24),o),2)
    band=lambda V,h,w:w-np.abs(V[:,1]-h); vert=lambda V:low(.028-np.abs(np.abs(V[:,0])-.235),V[:,1]-.60)
    M=plain(split(M,*[(lambda V,M,q=q:np.abs(V[:,0])-q) for q in (.207,.263)]),'vest'); M=split(M,at(.60)); M=tint(M,lambda c:(np.abs(np.abs(c[:,0])-.235)<.028)&(c[:,1]>.6),'orange'); M=bands(M,'orange',(.50,),.054); M=bands(M,'tape',(.50,),.030)
    p=wear(K,M,.019,None,'vest2'); trim(K,p,.0095,'orange',step=.026)
    for h in (.44,.62):
        m=Ft(K,0,h,.026)
        with on(K,m): K.box(m,.13,.030,.010,'vest2',.004); K.box(m@T(0,0,.006),.045,.040,.012,'orange',.005)

@piece('turtle-apron','skin')
def apron(K):
    K.ink('cloth','#f7a8b8','cloth',True); K.ink('cloth2','#ee8ba0','cloth',True); K.ink('white','#fffaf4','cloth'); K.ink('tea','#6fb7e0','cloth'); S0=skin(K)
    def f(V,M): x=np.abs(V[:,0]); y=V[:,1]; w=np.where(y>.60,mix(.27,.17,sm(.60,.84,y)),mix(.30,.27,sm(.3,.6,y))); return np.where(V[:,2]>.0,low(w-x,.86-y,y-(.30-.05*np.cos(np.clip(x/.3,0,1)*np.pi/2))),-1.)
    M=relax(cut(S0,f(S0['V'],S0)),2); M=dict(M,ink=np.full(len(M['F']),'cloth',object))
    p=wear(K,M,.020,None,'cloth2')
    L=[Ft(K,x,y,.026)[:3,3] for x,y in edge_apron(40 if K.q else 20)]; L=np.array(L); n=len(L); t=nrm(np.gradient(L,axis=0)); w=np.arange(n)
    # a frill: a strip that waves up and down
    k=K.n(110,44,260); u=np.linspace(0,n-1,k); C=np.stack([np.interp(u,w,L[:,i]) for i in range(3)],1); tt=nrm(np.gradient(C,axis=0)); no=np.array([Ft(K,c[0],c[1],0)[:3,2] for c in C[:: max(1,k//40)]]); no=nrm(np.stack([np.interp(np.arange(k),np.arange(len(no))*max(1,k//40),no[:,i]) for i in range(3)],1)); s=nrm(np.cross(tt,no)); wv=np.sin(np.arange(k)*2*np.pi*22/k)
    rows=[C-s*.004+no*.000,C+s*.026+no*(.004+.007*wv)[:,None],C+s*.052+no*(.004+.016*wv)[:,None]]; V=np.concatenate(rows+[r-no*.006 for r in rows[::-1]]); K.add(V,grid(6,k)[:,::-1],'white',70)
    F_=Nk(K); a=np.linspace(-38,38,K.n(8,6))*0; 
    for s_ in (1,-1): L=np.array([Ft(K,s_*.150,.835,.026)[:3,3],F_.on(s_*38,.018,-.075),F_.on(s_*62,.016,-.005),F_.on(s_*100,.016,.045),F_.on(s_*140,.016,.055),F_.on(s_*180,.016,.055)]); K.tube(spline(L,K.n(26,13,70)),.016,'cloth2',K.n(8,5),up=[0,.4,1.],flat=.40)
    if K.b.kind!='face':      # the ribbons round the waist, tied in a bow behind the shell
        W_=K.b.frame('body',[0,.585,0],0)
        for s_ in (1,-1): p0=Ft(K,s_*.262,.585,.022)[:3,3]; a0=math.degrees(math.atan2(abs(p0[0]),p0[2])); a=np.linspace(a0,180,K.n(40,20)); P=W_.p(s_*a,ni.gaussian_filter1d(np.maximum.reduce([W_.r(s_*(a+q),mix(0,.03,(a-a0)/(180-a0))) for q in (-9,-6,-3,0,3,6,9)]),1.)*sm(a0,a0+12,a)+W_.r(s_*a,0*a)*(1-sm(a0,a0+12,a))+.014,mix(0,.03,(a-a0)/(180-a0))); P[0]=p0; K.tube(P,.020,'cloth2',K.n(8,5),up=nrm(P-W_.p(s_*a,0*a,0*a)),flat=.34)
        m=W_.M(180,.03,.030)
        for s_ in (1,-1):
            t=np.linspace(0,2*np.pi,K.n(16,10),endpoint=False); K.tube(ap(m,np.c_[s_*(.062-.056*np.cos(t)),.012+.034*np.sin(t),.018-.018*np.cos(t)]),.013,'cloth2',K.n(8,5),closed=True,up=m[:3,2],flat=.55)
            K.tube(ap(m,np.c_[[0,s_*.030,s_*.050],[-.004,-.060,-.125],[.0,.010,.004]]),[.012,.016,.018],'cloth2',K.n(8,5),up=m[:3,2],flat=.40)
        K.ball(m@T(0,.004,.012)@S(1,1.1,.8),.022,'cloth2',10)
    g=lambda V,M:np.where(V[:,2]>0,low(.135-np.abs(V[:,0]),.56-V[:,1],V[:,1]-.40),-1.); dome_pocket(K,S0,g(S0['V'],S0),.034,'cloth2','cloth','white',.0055)
    m=Ft(K,0,.70,.026)      # a little cup, sewn on
    with on(K,m):
        t=np.linspace(0,np.pi,K.n(12,8)); K.slab(np.r_[np.c_[-np.cos(t)*.062,-np.sin(t)*.062+.022]],m,.012,'white',.004); ringof(K,m@T(.066,.004,0),.021,.0060,'white',14,5); K.slab(np.c_[np.cos(t*2)*.052,np.sin(t*2)*.009-.052][:-1],m,.010,'tea',.003)
        for x in (-.024,.012): a=np.linspace(0,1,K.n(8,5)); K.tube(ap(m,np.c_[x+.010*np.sin(a*6),.034+a*.045,0*a+.004]),.0045,'tea',5)
def edge_apron(n):
    y=np.linspace(.845,.30,n); w=np.where(y>.60,mix(.27,.17,sm(.60,.84,y)),mix(.30,.27,sm(.3,.6,y)))-.006; R_=np.c_[w,y]; x=np.linspace(w[-1],-w[-1],n)[1:-1]; B=np.c_[x,.30-.05*np.cos(np.clip(np.abs(x)/.3,0,1)*np.pi/2)+.004]; L=R_[::-1]*[-1,1]; return np.r_[R_,B,L]

def cross(K,s,hi,lo,w,arm=.25):
    """a band from the shoulder on side s to the other hip, round the back too"""
    a=math.atan2(hi-lo,1.); n=np.array([-s*math.sin(a),math.cos(a),0.]); d=lambda V:V@n-n[1]*(hi+lo)/2; return cuts(skin(K),lambda V,M:w-d(V),lambda V,M:w+d(V),armhole(arm))
def bag(K,m,w,h,d,ink,flap,edge,ear=None):
    """a small bag with a flap; m = its middle, +z away from the body"""
    e=np.linspace(0,2*np.pi,K.n(28,14,70),endpoint=False); se=lambda a,p:np.sign(np.cos(a))*np.abs(np.cos(a))**p; sf=lambda a,p:np.sign(np.sin(a))*np.abs(np.sin(a))**p; rows=[]
    for t,z in ((.86,-d/2),(.98,-d*.30),(1.,0),(.97,d*.30),(.86,d*.5),(.50,d*.56),(.02,d*.57)): rows.append(np.c_[se(e,.42)*w/2*t,sf(e,.42)*h/2*t,0*e+z])
    V=np.concatenate(rows+[[]] if 0 else rows); F=grid(len(rows),len(e),True); F=np.r_[F,[[0]*4]][:len(F)]; K.add(ap(m,V),F,ink,60)
    q=np.linspace(0,np.pi,K.n(18,10,44)); o=np.r_[[[-w*.49,h*.50],[-w*.49,h*.12]],np.c_[-np.cos(q)*w*.49,h*.12-np.sin(q)*h*.34],[[w*.49,h*.12],[w*.49,h*.50]]]; g=m@T(0,.004,d*.585); K.slab(o,g,.014,flap,.005); K.tube(ap(g@T(0,0,.008),np.c_[o[1:-1]*.93,0*o[1:-1,0]]),.0038,edge,4); K.tube(ap(m,np.c_[[-w*.47,w*.47],[h*.50]*2,[d*.2]*2]),d*.44,flap,K.n(10,6),flat=.55,up=m[:3,1])
@piece('turtle-satchel','skin')
def satchel(K):
    K.ink('bag','#c98a4e','plastic',True); K.ink('flap','#b67539','plastic',True); K.ink('edge','#f6d9a8','straw'); gold(K); K.ink('biscuit','#edbd77','straw'); K.ink('choc','#7a4a2b','wood'); K.ink('cloth','#fff4e2','cloth'); F_=Nk(K); y_=.70 if K.b.kind=='face' else .545; m=Ft(K,.11 if y_<.6 else .06,y_,.066,-6)
    # the strap lies round the neck and comes down over the plate on both sides
    q=lambda x,y,o=.018:Ft(K,x,y,o)[:3,3]
    L=np.array([ap(m,np.array([[-.115,.075,-.010]]))[0],q(-.075,.70) if y_<.6 else q(-.125,.80),q(-.165,.80) if y_<.6 else q(-.175,.85),q(-.235,.905),F_.on(-66,.016,.0),F_.on(-104,.016,.045),F_.on(-145,.016,.055),F_.on(180,.016,.055),F_.on(145,.016,.055),F_.on(104,.016,.045),F_.on(64,.016,.0),q(.262,.90),q(.262,.78) if y_<.6 else q(.235,.84),ap(m,np.array([[.115,.075,-.010]]))[0]]); P=spline(L,K.n(70,34,190)); K.tube(P,.021,'flap',K.n(8,5),up=nrm(P-np.array([0,.80,-.05])),flat=.34)
    with on(K,Ft(K,.11,y_,0)):
        bag(K,m,.27,.215,.085,'bag','flap','edge'); K.box(m@T(0,-.045,.064),.034,.034,.014,'gold',.006)
        b_=m@T(-.035,.118,.010)@R('z',12); 
        for i,(x,y,r) in enumerate(((-.030,.012,.056),(.050,.020,.050))):
            g=m@T(x,.105+y,.000+.016*i)@R('z',20*i); K.lathe([(.001,-.009),(r*.9,-.009),(r,-.003),(r,.004),(r*.9,.010),(.001,.011)],g@R('x',90),'biscuit',18); [K.ball(g@T(math.cos(t)*r*.5,math.sin(t)*r*.55,.010),.0085,'choc',6) for t in (.6,1.7,2.7)]

@piece('cockatoo-jumper','skin')
def jumper(K):
    K.ink('wool','#3f5f96','knit',True); K.ink('wool2','#324c7c','knit',True); K.ink('white','#fffaf2','knit'); K.ink('red','#e9584c','knit'); K.ink('dark','#26385c','knit'); K.ink('lamp','#ffd44f','light'); K.ink('beam','#ffeeb0','light'); up_=.075 if K.b.kind=='face' else 0.; S0=skin(K); M=relax(cuts(S0,under(K,0,.2,.705,.2),at(.235),armhole(.30)),2); M=plain(M,'wool'); wv=lambda V:.018*np.cos(AX(V)*D*12)
    M=split(M,*[(lambda V,M,h=h:V[:,1]-h-wv(V)) for h in (.292,.322)]); M=tint(M,lambda c:(c[:,1]>.292+wv(c))&(c[:,1]<.322+wv(c)),'white'); p=wear(K,M,.018,None,'wool2'); trim(K,p,.015,'wool2',step=.026,flat=.8)
    for s in (1,-1) if K.b.kind!='face' else (): patch(K,[(s*a,b+up_) for a,b in ((.02,.545),(.08,.537),(.140,.527),(.165,.525),(.172,.545),(.174,.590),(.158,.612),(.08,.580),(.02,.560))],.023,'beam',None)
    m=Ft(K,0,.440+up_,.024)@S(1.05)      # the lighthouse, with its light on
    with on(K,m):
        w=lambda t:mix(.056,.032,t); y=lambda t:mix(-.135,.055,t)
        for i in range(5): t0,t1=i/5,(i+1)/5; K.slab(np.array([[-w(t0),y(t0)],[w(t0),y(t0)],[w(t1),y(t1)],[-w(t1),y(t1)]]),m@T(0,0,.002),.018,'white' if i%2 else 'red',.0015)
        K.box(m@T(0,-.142,.002),.150,.018,.020,'dark',.006); K.box(m@T(0,.064,.004),.092,.014,.022,'dark',.003); K.box(m@T(0,.093,.004),.046,.042,.020,'lamp',.006); K.slab(np.array([[-.040,.114],[.040,.114],[0,.152]]),m@T(0,0,.004),.020,'red',.003); K.ball(m@T(0,.156,.004),.008,'dark',8)
@piece('koala-blanket','skin')
def cape(K):
    cols=[('a','#6fa8d6'),('b','#f4b860'),('c','#e98a8f'),('d','#8cc49a'),('e','#b59ad6'),('f','#fff1d9')]; [K.ink(n,c,'cloth',n=='a') for n,c in cols]; K.ink('hem','#5b86b8','cloth',True); K.ink('thread','#fffaf0','straw'); gold(K); S0=skin(K); V=S0['V']; a=AX(V)
    fc=K.b.kind=='face'; lo=lambda V,M:V[:,1]+.25*fc-np.where(M['arm']>.5,-9,mix(.60,.52,sm(120,175,side(AX(V))))); M=relax(cuts(S0,under(K,0,.2,.945),lo,wrist_(K,9 if fc else .46),lambda V,M:np.where(V[:,2]>0,np.abs(V[:,0])-mix(.20,.055,sm(.60,.93,V[:,1])),1.)),4); names='abcdef'
    ys=[.50,.66,.80,1.2]; As=np.arange(-180,181,30); M=plain(split(M,at(.66),at(.80),*[(lambda V,M,q=q:np.sin((AX(V)-q)*D)) for q in As[:6]]),'a'); c=M['V'][M['F']].mean(1); i=np.digitize(c[:,1],ys[1:3]); j=((AX(c)+180)//30).astype(int)%12; M['ink']=np.array([names[(2*a_+5*b_+(a_*b_)%3)%6] for a_,b_ in zip(i,j)],object)
    p=wear(K,M,.026,None,'hem'); trim(K,p,.016,'hem',step=.03)
    m=Ft(K,0,.905,.050); 
    with on(K,m): K.tube(np.array([Ft(K,x,.905,.040)[:3,3] for x in np.linspace(-.075,.075,K.n(7,4))]),.011,'hem',K.n(6,4)); 
    button(K,m,.036,'gold',None,'hem')
def sleeves(V,M,b,to): 
    """how far down the arm, 0 at the shoulder .. 1 at the wrist, by where the arm hangs at rest"""
    return None
@piece('koala-pyjamas','skin')
def pyjamas(K):
    K.ink('cloth','#a9c8f0','cloth',True); K.ink('pipe','#fffaf4','cloth'); K.ink('star','#ffe08a','cloth'); K.ink('moon','#fffaf0','cloth'); K.ink('but','#fffaf4','shell'); S0=skin(K); V=S0['V']; M=relax(cuts(S0,under(K,.10,.09,.945),at(.125),wrist_(K,.74)),2); p=wear(K,M,.020,'cloth','pipe'); trim(K,p,.010,'pipe',step=.028)
    y=np.linspace(.845,.31,K.n(16,8,40)); K.tube(np.array([Ft(K,.018,q,.024)[:3,3] for q in y]),.0055,'pipe',5)
    for q in (.78,.64,.50,.37): button(K,Ft(K,-.012,q,.026),.021,'but',None,'cloth')
    collar(K,.0,.875,.115,.10,'cloth','pipe',.030); specks(K,p,46 if K.q==1 else 22 if K.q==0 else 46,lambda K,m,i:(star(m@R('z',i*37),K,.030,.013,.006,'star') if i%3 else crescent(K,m@R('z',i*50),.027,'moon')),.16,3)
def crescent(K,m,r,ink): a=np.linspace(-110,110,K.n(9,6))*D; o=np.c_[-np.cos(a)*r,np.sin(a)*r]; b=a[::-1]; i=np.c_[r*.45-np.cos(b)*r*.95,np.sin(b)*r*.90]; o=np.r_[o,i[1:-1]]; n=len(o); V=ap(m,np.r_[np.c_[o,np.full(n,.004)]]); from mathutils.geometry import tessellate_polygon; F=np.array(tessellate_polygon([[Vector((x,y,0)) for x,y in o]]),int); w=o[F]; ar=(w[:,1,0]-w[:,0,0])*(w[:,2,1]-w[:,0,1])-(w[:,2,0]-w[:,0,0])*(w[:,1,1]-w[:,0,1]); F=np.where((ar>0)[:,None],F,F[:,::-1]); K.add(V,F,ink,40)
def specks(K,p,n,draw,gap,seed=1,keep=None):
    """little things sewn all over a worn cloth, no two closer than gap"""
    V,F=p['V'],p['F']; m=len(F); T_=F[:,:3]; n_=np.cross(V[T_[:,1]]-V[T_[:,0]],V[T_[:,2]]-V[T_[:,0]]); ar=np.linalg.norm(n_,axis=1); c=V[T_].mean(1); lim=len(p['J'])//2 if 'J' in p else len(V); ok=(T_<lim).all(1)
    if keep is not None: ok&=keep(c)
    r=np.random.default_rng(seed); pr=ar*ok; pr/=pr.sum(); got=[]; E=p['edge'][0][np.unique(p['edge'][1])]; tr=cKDTree(E); i=0
    for k in r.choice(m,4000,p=pr):
        if len(got)>=n: break
        q=c[k]
        if tr.query(q)[0]<gap*.30 or any(np.linalg.norm(q-g)<gap for g in got): continue
        got.append(q); z=nrm(n_[k]); y=nrm(np.array([0,1,.01])-z*(z @ np.array([0,1,.01]))); mm=np.eye(4); mm[:3,:3]=np.c_[np.cross(y,z),y,z]; mm[:3,3]=q+z*.001
        with on(K,q): draw(K,mm,i)
        i+=1
def wrist_(K,t): return lambda V,M:wrist(K,M,t)
def wrist(K,M,t):
    """> 0 on the body and down the arm as far as t (0 shoulder, 1 fingertips)"""
    if K.b.kind=='face': return np.where(M['arm']>.5,(t-(K.b.armtop-M['V'][:,1])/.50)*.5,1.)
    r=K.b.rest; V=M['V']; o=np.full(len(V),1.)
    for s in 'LR':
        a,h=np.array(r['arm'+s]),np.array(r['hand'+s]); d=h-a; L=np.linalg.norm(d); u=((V-a)@d)/L/L; sd=np.sign(a[0])*V[:,0]>0; k=sd&(M['arm']>.45); o=np.where(k,np.minimum(o,(t-u)*L),o)
    return o
def collar(K,x0,y,w,h,ink,edge,out=.03,spread=.0,tip=0.):
    """two pointed collar halves on the chest"""
    for s in (1,-1):
        o=[(s*.006,y-.045),(s*(w*.55),y-h),(s*(w+.055),y-.02),(s*(w+.03),y+.055),(s*.05,y+.025)]; P=[]
        for (a,b),(c,d) in zip(o,o[1:]+o[:1]):
            for t in np.linspace(0,1,K.n(5,3,10),endpoint=False): P.append((mix(a,c,t),mix(b,d,t)))
        patch(K,P,out,ink,edge)
def patch(K,P,out,ink,edge=None,th=.008,r=.0045,rings=3):
    """a flat piece of cloth laid on the front along an outline of (x, y)"""
    P=np.array(P,float); d=np.linalg.norm(np.roll(P,-1,0)-P,axis=1); k=np.maximum(1,np.round(d/(.020*[2.4,1.,.5][K.q]))).astype(int); P=np.array([p+(q-p)*t/n for p,q,n in zip(P,np.roll(P,-1,0),k) for t in range(n)]); c=P.mean(0); L=[c+(P-c)*t for t in [1.,.6,.2][:rings]]; m=len(P); V=np.array([Ft(K,x,y,out)[:3,3] for q in L for x,y in q]+[Ft(K,c[0],c[1],out)[:3,3]]); F=grid(rings,m,True); i=np.arange(m)+(rings-1)*m; F=np.r_[F,np.c_[i,np.roll(i,-1),np.full(m,rings*m),np.full(m,rings*m)]]; n=np.cross(V[F[0,1]]-V[F[0,0]],V[F[0,2]]-V[F[0,0]]); F=F if n[2]>0 else F[:,::-1]; K.add(V,F,ink,60)
    if edge: K.tube(V[:m],r,edge,K.n(6,4),closed=True)
@piece('platypus-fishvest','skin')
def fishvest(K):
    K.ink('cloth','#b9a36c','cloth',True); K.ink('cloth2','#97834f','cloth',True); K.ink('pocket','#cdb981','cloth',True); K.ink('red','#ef5b4a','plastic'); K.ink('white','#fffaf2','plastic'); K.ink('lure','#38b6c4','shell'); K.ink('lure2','#ffd54a','shell'); gold(K); silver(K); S0,M=waistcoat(K,0,0,.36,.34,.15,.0,.018,.22,1.0,.0); p=wear(K,M,.020,'cloth','cloth2'); trim(K,p,.0115,'cloth2',step=.026)
    def pocket(x,y,w,h,s):
        m=Ft(K,s*x,y,.026); o=[(s*x+a*w/2,y+c*h/2) for a,c in ((-1,1),(-1,-.8),(-.8,-1),(.8,-1),(1,-.8),(1,1))]; patch(K,o,.034,'pocket','cloth2',r=.005); patch(K,[(s*x+a*w*.54,y+h*.5+c) for a,c in ((-1,.022),(-1,-.045),(-.2,-.062),(.2,-.062),(1,-.045),(1,.022))],.043,'pocket','cloth2',r=.005); button(K,Ft(K,s*x,y+h*.5-.036,.050),.015,'gold')
    for s in (1,-1): pocket(.255,.525,.205,.165,s); pocket(.250,.775,.150,.120,s)
    y=np.linspace(.655,.375,K.n(14,8,40)); K.tube(np.array([Ft(K,0,q,.024)[:3,3] for q in y]),.0085,'silver',K.n(6,4),flat=.6)
    m=Ft(K,.255,.900,.030)      # a float and two lures, pinned where they can be found
    with on(K,m): K.ball(m@T(0,-.012,.022),.030,'red',12); K.ball(m@T(0,.004,.022)@S(1.02,.62,1.02),.0296,'white',12); K.tube(ap(m,np.array([[0,.014,.022],[0,.050,.022]])),.0045,'red',5)
    for x,y_,c,r in ((-.225,.905,'lure',14),(-.300,.880,'lure2',-10)):
        m=Ft(K,x,y_,.030,r)
        with on(K,m): K.ball(m@S(.55,1.3,.5),.024,c,10); K.ball(m@T(0,.018,.010),.0062,'white',6); [K.blade(m@T(0,-.028,.0)@R('z',180+a),.034,.007,'red',.002,.0,.0,.3,(4,3)) for a in (-16,16)]
@piece('platypus-wetsuit','skin')
def wetsuit(K):
    K.ink('black','#3a4150','rubber'); K.ink('teal','#22b8a6','rubber',True); K.ink('teal2','#1a978a','rubber',True); silver(K); K.ink('seam','#2a303c','rubber'); S0=skin(K); M=plain(relax(cuts(S0,under(K,0,.2,1.05,.3),at(.115),wrist_(K,.98)),0),'black'); sl=lambda V:.10*np.minimum(np.abs(V[:,0])/.3,1.); M=split(M,lambda V,M:V[:,1]-.72-sl(V),lambda V,M:V[:,1]-.86-sl(V)); M=tint(M,lambda c:(c[:,1]>.72+sl(c))&(c[:,1]<.86+sl(c)),'teal'); M=split(M,*[(lambda V,M,q=q:(np.abs(AX(V))-q)*.005) for q in (64,106)]); M=tint(M,lambda c:(np.abs(AX(c))>64)&(np.abs(AX(c))<106)&(c[:,1]<.72+sl(c)),'teal')
    p=wear(K,M,lambda V,M:.015+.022*np.clip(1-np.abs(M['arm']-.35)/.35,0,1)*sm(1.0,.9,V[:,1]),None,'seam'); trim(K,p,.0105,'teal2',keep=lambda c:(np.abs(c[:,0])>.57)|(c[:,1]<.9),step=.028); cord(K,1.035,.020,'teal2')
    y=np.linspace(1.03,.42,K.n(20,10,60)); K.tube(np.array([Ft(K,0,q,.017)[:3,3] for q in y]),.0085,'silver',K.n(6,4),flat=.6); m=Ft(K,0,.99,.026)
    with on(K,m): K.box(m@T(0,-.030,0),.020,.052,.010,'silver',.004)
def waistcoat(K,ink,ink2,hem=.40,vee=.24,w=.16,gap=.0,off=.018,arm=.22,neck=None,point=.05):
    S0=skin(K); nl=NL[K.b.n] if neck is None else neck; z=Z0[K.b.n]; vv=lambda V,M:np.where((V[:,2]>z)&(V[:,1]>nl-vee-.02),np.abs(V[:,0])-(V[:,1]-(nl-vee))/vee*w,1.); lo=lambda V,M:V[:,1]-hem+point*np.exp(-((np.abs(V[:,0])-.10)/.07)**2)*(V[:,2]>z); return S0,relax(cuts(S0,under(K,0,.2,nl,.1),lo,armhole(arm),vv),2)
@piece('kookaburra-waistcoat','skin')
def kwaist(K):
    K.ink('satin','#7d4fb0','cloth',True); K.ink('satin2','#63399a','cloth',True); K.ink('lapel','#f3c64c','cloth'); gold(K); K.ink('spark','#ffe9a8','gold'); S0,M=waistcoat(K,0,0,.42,.27,.17,.0,neck=.945); p=wear(K,M,.018,'satin','satin2'); trim(K,p,.0095,'lapel',step=.026)
    for q in (.62,.53,.455): button(K,Ft(K,.0,q,.028),.026,'gold')
    for s in (1,-1): patch(K,[(s*a,b) for a,b in ((.012,.690),(.090,.812),(.158,.925),(.250,.905),(.212,.845),(.248,.815),(.170,.755),(.085,.700))],.027,'satin2','lapel',r=.005)
    [patch(K,[(s*a,b) for a,b in ((.125,.585),(.235,.605),(.235,.575),(.125,.555))],.026,'satin2','lapel',r=.0045) for s in (1,-1)]
    specks(K,p,34 if K.q else 14,lambda K,m,i:star(m@R('z',i*31),K,.016,.007,.005,'spark',4),.11,4)
@piece('kookaburra-sash','skin')
def sash(K):
    K.ink('silk','#f8c640','cloth',True); K.ink('silk2','#e5ab1f','cloth',True); K.ink('face','#fff6dc','shell'); K.ink('dark','#4a3320','plastic'); K.ink('red','#e2564c','cloth'); K.ink('white','#fffaf2','cloth'); 
    if K.b.kind=='face': M=relax(cross(K,-1,.98,.50,.072),2); p=wear(K,M,.022,'silk','silk2'); trim(K,p,.0075,'silk2',step=.026)
    else:
        F_=Nk(K); at_=lambda p:(lambda q:(math.degrees(math.atan2(q[0],q[2])),q[1]))((p-F_.c)@F_.R)
        A=[(108,-.45),(80,-.445)]+[at_(Ft(K,x,.74-.48*x)[:3,3]) for x in (.30,.20,.08,-.04,-.15,-.24)]+[(-62,.005),(-90,.035),(-122,.025),(-152,-.07),(-180,-.20),(-212,-.33),(-240,-.42)]      # over the shoulder, beside the neck
        strap(K,F_,A,.150,.012,'silk',.020,90,6,narrow=lambda a:1-.60*np.exp(-((a+92)/42)**2))
        for e in K.rims: K.tube(e,.0075,'silk2',K.n(6,4))
    ang=math.atan2(.48,1.)
    for i,x in enumerate((-.165,.0,.165)):      # three faces that can't stop laughing
        y=.74-math.tan(ang)*x*1.0; m=Ft(K,x,y,.030)@R('z',[8,-6,10][i])
        with on(K,m):
            K.lathe([(.001,-.006),(.050,-.006),(.056,.0),(.050,.008),(.001,.012)],m@R('x',90),'face',22)
            for s in (1,-1): a=np.linspace(20,160,K.n(6,4))*D; K.tube(ap(m,np.c_[s*.020+np.cos(a)*.0095,.012+np.sin(a)*.009,0*a+.011]),.0033,'dark',5)
            a=np.linspace(np.pi,2*np.pi,K.n(10,6)); K.slab(np.c_[np.cos(a)*.027,np.sin(a)*.026-.006],m@T(0,0,.010),.004,'dark',.001)
    m=Ft(K,.245,.74-math.tan(ang)*.245-.02,.040)      # and a rosette for the winner
    with on(K,m):
        for s in (1,-1): K.slab(np.array([[-.022,0],[.022,0],[.026,-.115],[0,-.098],[-.026,-.115]]),m@R('z',s*16)@T(0,-.02,-.004),.006,'red',.002)
        for i in range(12): K.blade(m@R('z',30*i),.066,.019,'red',.0,-.3,.2,.3,(4,3))
        K.lathe([(.001,.0),(.036,.0),(.040,.008),(.034,.014),(.001,.016)],m@R('x',90),'white',18); star(m@T(0,0,.015),K,.026,.012,.006,'silk')
@piece('kangaroo-robe','skin')
def robe(K):
    K.thick=.050; K.ink('satin','#d9443c','cloth',True); K.ink('satin2','#b9332d','cloth',True); K.ink('trim','#f6c84d','cloth'); S0=skin(K); M=relax(cuts(S0,under(K,0,.2,1.075),at(.40),wrist_(K,.62),lambda V,M:np.where(V[:,2]>-.02,np.abs(V[:,0])-np.clip((V[:,1]-.60)/.46,0,1.2)*.135-.004,1.)),3); p=wear(K,M,.024,'satin','satin2'); trim(K,p,.017,'trim',step=.03,flat=.8)
    F_=K.b.frame('body',[0,.60,-.02],0); a=np.linspace(0,360,K.n(48,24,120),endpoint=False); K.tube(F_.on(a,.034,0*a),.026,'trim',K.n(8,5),closed=True,up=nrm(F_.on(a,.05,0*a)-np.array([0,.60,-.02])),flat=.35)
    m=Ft(K,.03,.60,.050)
    with on(K,m):
        K.ball(m@S(1,.9,.7),.030,'trim',10)
        for s,L in ((1,.17),(-1,.15)): strip=np.array([[-.018,0],[.018,0],[.022,-L],[-.022,-L]]); K.slab(strip,m@R('z',s*17)@R('x',-6),.012,'trim',.004)
    m=Ft(K,.120,.86,.030)
    with on(K,m): star(m,K,.040,.018,.012,'trim')
@piece('kangaroo-pouch','skin')
def pouch(K):
    K.ink('strap','#7c5a3c','cloth'); K.ink('bag','#57b38c','cloth',True); K.ink('flap','#46987a','cloth',True); K.ink('edge','#fff1d2','straw'); gold(K); K.ink('carrot','#f58a3c','petal'); K.ink('leaf','#6fb254','leaf'); u_=.20 if K.b.kind=='face' else 0.; F_=K.b.frame('body',[0,.80,.03],0)      # over the shoulder beside the neck, across the back to the other hip, and in under the bag
    A=[(5,-.02+u_),(20,.06+u_),(38,.17+u_*.8),(62,.262+u_*.6),(95,.285+u_*.6),(138,.235+u_*.6),(180,.09),(222,-.09),(255,-.215),(290,-.245),(325,-.15+u_),(353,-.045+u_)] if not u_ else [(5,-.02+u_),(20,.09+u_),(34,.20+u_),(50,.30+u_)]
    strap(K,F_,A,.058,.012,'strap',.018,70,3,over=True)
    if u_: strap(K,F_,[(-70,-.02),(-45,.03),(-25,.09),(-5,.16)],.058,.012,'strap',.018,30,3)
    m=Ft(K,.0,.765+u_,.060,0)
    with on(K,Ft(K,0,.765+u_,0)):
        bag(K,m,.235,.20,.075,'bag','flap','edge'); K.box(m@T(0,-.040,.058),.032,.032,.014,'gold',.006)
        for i,(x,r) in enumerate(((-.045,14),(.035,-12))):
            g=m@T(x,.125,-.004)@R('z',r); K.lathe([(.001,-.075),(.016,-.055),(.026,.0),(.024,.018),(.001,.026)],g,'carrot',10)
            for d_ in (-26,0,26): K.blade(g@T(0,.018,0)@R('z',d_),.062,.013,'leaf',.0,.5,.1,.4,(4,3))
@piece('magpie-smock','skin')
def smock(K):
    K.ink('linen','#f6ead6','cloth',True); K.ink('linen2','#e4d3b8','cloth',True); cs=['#f4695c','#4aa8ec','#f7c531','#57b38c','#9d84d8']; [K.ink('p%d'%i,c,'plastic') for i,c in enumerate(cs)]; K.ink('wood','#c98f55','wood'); K.ink('hair','#5a4030','wood'); silver(K); K.ink('bow','#4aa8ec','cloth'); S0=skin(K); M=relax(cuts(S0,under(K,0,.2,1.19,.1),at(.46),armhole(.20)),3); p=wear(K,M,lambda V,M:.020+.004*np.sin(AX(V,.08)*D*13)*sm(.95,.55,V[:,1]),'linen','linen2'); trim(K,p,.011,'linen2',step=.028)
    patch(K,[(-.105,.80),(-.035,.795),(.035,.795),(.105,.80),(.105,.69),(.085,.655),(.03,.648),(-.03,.648),(-.085,.655),(-.105,.69)],.034,'linen2','linen',th=.01,r=.0055)
    for x,r,c in ((-.045,10,0),(.0,-4,1),(.050,-14,2)):
        m=Ft(K,x,.80,.024,r)
        with on(K,Ft(K,0,.74,0)): K.tube(ap(m,np.array([[0,-.05,0],[0,.040,0]])),.0085,'wood',K.n(8,5)); K.tube(ap(m,np.array([[0,.038,0],[0,.062,0]])),.0105,'silver',K.n(8,5)); K.blade(m@T(0,.056,0),.058,.014,'p%d'%c,.0,.5,.0,.8,(6,4))
    def splash(K,m,i):
        r=np.random.default_rng(i); n=K.n(16,10,34); a=np.arange(n)*2*np.pi/n; R_=.030*r.uniform(.6,1.25)*(1+.13*np.sin(a*2+i)+.05*np.sin(a*3+2*i)); V=np.r_[np.c_[np.cos(a)*R_,np.sin(a)*R_,0*a+.001],np.c_[np.cos(a)*R_*.6,np.sin(a)*R_*.6,0*a+.006],[[0,0,.007]]]; F=grid(2,n,True); j=np.arange(n)+n; K.add(ap(m,V),np.r_[F,np.c_[j,np.roll(j,-1),np.full(n,2*n),np.full(n,2*n)]],'p%d'%(i%5),80)
    specks(K,p,26 if K.q else 14,splash,.13,6)
    for s in (1,-1): patch(K,[(s*a,b) for a,b in ((.004,1.10),(.03,1.045),(.085,1.015),(.15,1.02),(.205,1.06),(.225,1.12),(.215,1.17),(.10,1.158))],.034,'linen','linen2',r=.0055)
    m=Ft(K,0,1.085,.050)
    with on(K,m):
        for s in (1,-1): K.blade(m@R('z',-s*80),.095,.040,'bow',.01,-.3,.3,.35,(6,5)); K.blade(m@R('z',s*158),.10,.022,'bow',.0,.0,.2,.3,(5,4))
        K.ball(m@S(1,1,.8),.022,'bow',10)
@piece('magpie-buttons','skin')
def buttons(K):
    K.ink('cloth','#3f8f94','cloth',True); K.ink('cloth2','#2f7378','cloth',True); cs=['#f4695c','#f7c531','#fffaf0','#4aa8ec','#9d84d8','#f291b8','#8cc49a']; [K.ink('b%d'%i,c,'shell') for i,c in enumerate(cs)]; gold(K); silver(K); K.ink('hole','#3a2f3a','plastic'); S0,M=waistcoat(K,0,0,.50,.26,.17,.0,neck=1.185); p=wear(K,M,.018,'cloth','cloth2'); trim(K,p,.0095,'cloth2',step=.026)
    rn=np.random.default_rng(5); names=['b%d'%i for i in range(7)]+['gold','silver']
    def dot(K,m,r,ink): a=np.arange(6)*np.pi/3; K.add(ap(m,np.c_[np.cos(a)*r,np.sin(a)*r,0*a]),np.array([[0,1,2,3],[0,3,4,5]]),ink)
    def one(K,m,i):
        r=[.036,.028,.043,.024,.032][i%5]; m=m@R('z',i*40); K.lathe([(r*.98,-.003),(r,.005),(r*.93,.011),(r*.74,.011),(r*.66,.007),(.001,.007)],m@R('x',90),names[(i*4)%9],[7,11,14][K.q])
        if K.q: [dot(K,m@T(a*r*.25,b*r*.25,.0078),r*.13,'hole') for a in (1,-1) for b in (1,-1)]
    specks(K,p,46 if K.q else 22,one,.10,7)
